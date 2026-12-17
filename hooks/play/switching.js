// Showing another mon: switching to it, /pokemon new fetching one, and leaving the band
// when the mon on show is gone.

import { autoEvolves } from '../autopilot.js'
import { resetBuddy } from '../buddy.js'
import { boxOf } from '../card.js'
import { CUSTOM_PREFIX, fetchMon, monsOfGen } from '../custom.js'
import { dexKey } from '../dex.js'
import { JOHTO_SPRITES } from '../frames-johto.js'
import { clampX, homeX, isHome } from '../layout.js'
import { park, unpark } from '../meters.js'
import { dueEvolution, knownMoves, levelOf, nameOf, readyToEvolve, settleHeal } from '../records.js'
import { addCustom, listMon, MONS } from '../sprites.js'
import { S } from '../state.js'
import { inBox, isAway, isFainted, isGone } from '../status.js'
import { dropEvolution } from './evolving.js'
import { fleeWild } from './battling.js'
import { endTrainerBattle } from './gyms.js'
import { refusesBall, walksOut } from './buddying.js'
import { fetchWithin, keepable, roomToFetch } from './fetching.js'
import { panesChanged } from './panes.js'
import { freshen, saveMon, saveRecords, withBallKept } from './saving.js'
import { t } from '../i18n.js'
import { DEX_KEY, VARIANT_KEY } from '../storekeys.js'

// The mon on show ran away or died, so the band shows the next one in the box: the
// highest level one still standing, else a fainted one. With none, the band is a line of
// text. Returns the mon it shows next, if any.
export async function leaveBand($, { save = true } = {}) {
  const gone = S.mon
  const next = Object.keys(S.stats)
    .filter((name) => name !== gone && MONS.includes(name) && inBox(name) && !isGone(name) && !isAway(name))
    .sort((a, b) => isFainted(a) - isFainted(b) || levelOf(b) - levelOf(a) || a.localeCompare(b))[0]
  S.attack = null
  S.food = null
  dropEvolution($)
  if (S.wild?.trainer && S.wild.phase !== 'fleeing') endTrainerBattle($)
  else if (S.wild) fleeWild($, true)
  if (next) await switchTo($, next, { save })
  S.sentCells = null
  $.ui.invalidate('ui.render')
  return next ?? null
}

// Show another mon, parking the one that leaves so its meters stop where they are
export async function switchTo($, asked, { save = true } = {}) {
  const wasHome = isHome()
  S.evolveDue = null
  const left = S.mon
  S.nowMs = await $.clock.now()
  // The mon shown now is looked at for an anniversary today at the next minute's check
  S.anniversariesOn = null
  // A buddy over for the mon shown before goes back to its row
  const visiting = S.buddies.find((b) => b.play?.away)
  if (visiting) {
    S.visitor = null
    resetBuddy(visiting)
  }
  await freshen($, [left, asked])
  settleHeal(asked)
  if (!S.firstShown.has(asked)) S.firstShown.set(asked, S.nowMs)
  // One with no record of its own comes as a guest, as only Free and Cozy mode show one
  const guest = !S.stats[asked]
  if (guest) S.stats[asked] = { guest: true }
  if (asked !== left) {
    park(left)
    unpark(asked)
  }
  // On show it has joined the party, so the ball it was caught in is kept for good, from 1.4.5
  const kept = withBallKept(S.stats[asked])
  const ballKept = kept !== S.stats[asked]
  S.stats[asked] = kept
  if (asked !== left || guest || ballKept) await saveRecords($, [...new Set([left, asked])].filter((name) => S.stats[name]))
  S.mon = asked
  S.evolveDue = dueEvolution()
  panesChanged()
  if (wasHome) S.x = homeX()
  clampX()
  if (save) await saveMon($)
  await keepVariantEarned($)
}

// Another mon put on show, the welcome's Pikachu walking out beside it rather than back in its
// ball: the words for that, or null when nothing refused
export async function showInstead($, asked) {
  const left = asked !== S.mon && refusesBall(S.mon) ? S.mon : null
  await switchTo($, asked)
  return left ? walksOut($, left) : null
}

// The mon on show as the mode has it: in Trainer mode one from the box, a guest or a mon with no
// record giving its place to the box's highest level mon, and in the others any; in Cozy mode,
// which evolves a mon on its own, one that waited at its level for you owes its evolution,
// played once it's idle, unless /pokemon stop held that one back. A level's evolution due in a
// mode that evolved it on its own waits again in one that doesn't. Whether another went on show.
export async function showForMode($) {
  if (S.choosing) return false
  if (!S.evolving && !autoEvolves()) S.evolveDue = dueEvolution()
  if (!S.trainerMode) {
    const record = S.stats[S.mon]
    const into = S.cozy && autoEvolves() && record && !record.evolveOwed ? readyToEvolve() : null
    if (into && record.evolveStopped !== into) {
      S.stats[S.mon] = { ...S.stats[S.mon], evolveOwed: into }
      await saveRecords($, [S.mon])
      S.evolveDue = dueEvolution()
    }
    return false
  }
  if (inBox(S.mon)) return false
  const [best] = boxOf({ stats: S.stats })
  if (!best) return false
  await switchTo($, best.name)
  return true
}

// In Trainer mode the mon on show is shiny only when one of its kind was caught or hatched
// shiny, and back in its colors otherwise
export async function keepVariantEarned($) {
  if (!S.trainerMode || S.variant !== 'shiny' || (await $.store.get(DEX_KEY))?.[dexKey(S.mon)]?.shiny) return
  S.variant = 'default'
  await $.store.set(VARIANT_KEY, S.variant)
}

// /pokemon new <mon> fetches a mon from any generation and shows it. "random" picks one
// from gen 2 to 5 you don't have yet, and "random gen3" or "gen3" one from that generation.
export async function newCommand($, wanted) {
  const genAsked = wanted.match(/^(?:random\s*)?gen\s*([1-5])$/)
  const random = wanted === 'random' || genAsked !== null
  let name = random ? '' : wanted.replace(/\s+/g, '_')
  let gen
  const get = (url, init) => fetchWithin($, url, init)
  if (!wanted) return { text: t('Name a mon to fetch, like /pokemon new mudkip, or try /pokemon new random or /pokemon new gen3.') }
  if (S.wild?.trainer) return { text: t('Finish the battle first.') }
  try {
    if (random) {
      gen = genAsked ? Number(genAsked[1]) : 2 + Math.floor(Math.random() * 4)
      const fresh = (await monsOfGen(get, gen)).filter((n) => !MONS.includes(n) && /^[a-z0-9_.-]+$/.test(n))
      if (fresh.length === 0) return { text: t('You already have every gen {gen} mon.', { gen }) }
      name = fresh[Math.floor(Math.random() * fresh.length)]
    } else if (MONS.includes(name)) {
      return { text: t('{name} is already here. /pokemon {key} shows it.', { name: nameOf(name), key: name }) }
    } else if (!/^[a-z0-9_.-]+$/.test(name)) {
      return { text: t('Unknown mon "{name}". Names are like mudkip or mr._mime.', { name: wanted }) }
    }
    // Gen 2's mons are bundled, kept out of MONS till Johto: one asked for comes as a fetched one
    // would, marked in the store so every session lists it, with no room in the save needed
    const bundled = Object.hasOwn(JOHTO_SPRITES, name)
    if (!bundled && !(await roomToFetch($))) {
      return { text: t('Your save is past 3 MiB, mostly mons fetched with /pokemon new, and holds 4 MiB at most, so no more can be fetched. Events still fetch the mons they need.') }
    }
    const entry = bundled ? { gen: 2 } : keepable(await fetchMon(get, name, gen))
    await $.store.set(CUSTOM_PREFIX + name, bundled ? { listed: true } : entry)
    if (bundled) listMon(name)
    else addCustom(name, entry)
    await switchTo($, name)
    $.ui.invalidate('ui.render')
    return { text: t('Fetched gen {gen} {name}. It knows {moves}. Now showing {variant} {name}.', { gen: entry.gen, name: nameOf(name), moves: knownMoves(name).map((m) => m.name).join(', '), variant: S.variant }) }
  } catch (err) {
    return { text: t("Couldn't fetch {name}", { name: name || t('a mon') }) + ': ' + (err?.message ?? String(err)) }
  }
}
