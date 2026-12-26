// Eggs in play: found every so many turns or at the day care, walked with tool calls,
// hatched with /pokemon hatch, the mon in it joining the box.

import { isAuto } from '../autopilot.js'
import { canShowBuddy } from '../buddy.js'
import { TICK_MS } from '../constants.js'
import {
  canBreed, DAYCARE_FRIENDSHIP, DAYCARE_TURNS, daycareEgg, EGG_TURNS, eggOf, eggsWaitingOf, eggWords, HATCH_TICKS, newEgg, nextWaiting,
} from '../egg.js'
import { goldSilver } from '../johto.js'
import { BABIES } from '../evolutions.js'
import { isCaught } from '../dex.js'
import { activeEvent } from '../events.js'
import { dropFor } from '../items.js'
import { step } from '../motion.js'
import { andList, displayName } from '../names.js'
import { friendshipOf, fromAnotherTrainer, nameOf } from '../records.js'
import { S } from '../state.js'
import { hasKey } from '../keyitems.js'
import { isOpen } from '../trainerlevel.js'
import { giveItem } from './bag.js'
import { keepCaught } from './battling.js'
import { markDay } from './archiving.js'
import { logOnce } from './errors.js'
import { loreTold, oakExplains } from './lore.js'
import { trainerIdOf } from './gifting.js'
import { dayMoment, note, tally } from './journaling.js'
import { tip } from './tips.js'
import { countUp, restoreSettled } from './saving.js'
import { markId } from './sessions.js'
import { toast } from './toasts.js'
import { bySurface } from '../surface.js'
import { t } from '../i18n.js'
import { DAYCARE_TURNS_KEY, DEX_KEY, EGGS_WAITING_KEY, EGG_KEY, EGG_TURNS_KEY, HATCHED_KEY, SHINY_EGG_DUE_KEY } from '../storekeys.js'

// The Egg as last saved by any session
export async function savedEgg($) {
  return eggOf(await $.store.get(EGG_KEY))
}

// The Eggs waiting in line as last saved by any session
export async function savedWaiting($) {
  return eggsWaitingOf(await $.store.get(EGGS_WAITING_KEY))
}

// Whether an Egg of mon is carried or waiting in line
export async function eggKept($, mon) {
  return (await savedEgg($))?.mon === mon || (await savedWaiting($)).some((egg) => egg?.mon === mon)
}

// The line without one Egg taken from it, the first like it: two alike may wait, as Eggs carry no id
export function withoutEgg(waiting, egg) {
  const at = waiting.findIndex((other) => JSON.stringify(other) === JSON.stringify(egg))
  return waiting.filter((_, k) => k !== at)
}

// Every EGG_TURNS answered turns while no Egg is carried, the mon on show finds one, and
// every DAYCARE_TURNS of them spent together, the Day Care pair finds one of their own. An Egg
// waiting in line, as one a restore brought back or a hatch whose session closed partway leaves,
// starts first.
export async function eggTurn($) {
  if (S.cozy || !isOpen('eggs') || (await savedEgg($)) || (await nextEggStarts($))) return
  const pair = daycarePair()
  const together = pair ? (Number(await $.store.get(DAYCARE_TURNS_KEY)) || 0) + 1 : 0
  const turns = (Number(await $.store.get(EGG_TURNS_KEY)) || 0) + 1
  if (together >= DAYCARE_TURNS || turns >= EGG_TURNS) {
    const saved = await $.store.get(DEX_KEY)
    const dex = saved && typeof saved === 'object' ? saved : {}
    if (turns >= EGG_TURNS && together < DAYCARE_TURNS) return foundEgg($, newEgg(dex, Math.random, goldSilver()), t('{name} found an Egg!', { name: nameOf(S.mon) }))
    const masuda = pair.some(fromAnotherTrainer(await trainerIdOf($)))
    await foundEgg($, daycareEgg(pair, Math.random, { dex, masuda }), t('Your Day Care pair, {pair}, found an Egg!', { pair: andList(pair.map(nameOf)) }))
    return oakExplains($, 'daycare')
  }
  await $.store.set(EGG_TURNS_KEY, turns)
  if (pair) await $.store.set(DAYCARE_TURNS_KEY, together)
}

// An Egg as it comes: a streak of 100 days of work makes the next Egg shiny, spent once that Egg is
// written
export async function madeEgg($, found) {
  return (await $.store.get(SHINY_EGG_DUE_KEY)) === true ? { ...found, variant: 'shiny' } : found
}
export async function shinyDueSpent($) {
  if ((await $.store.get(SHINY_EGG_DUE_KEY)) === true) await $.store.delete(SHINY_EGG_DUE_KEY)
}

// An Egg come your way, carried at once
export async function foundEgg($, found, text) {
  const egg = await madeEgg($, found)
  await $.store.set(EGG_TURNS_KEY, 0)
  await $.store.set(DAYCARE_TURNS_KEY, 0)
  // One carried meanwhile, as the incubator's handed over while a sprite was fetched, keeps its
  // place, this one in line
  if (await savedEgg($)) return lineUp($, egg, text)
  S.egg = egg
  await $.store.set(EGG_KEY, egg)
  await shinyDueSpent($)
  toast($, text + ' ' + t('It hatches as you work, a step for each tool call that works.'))
  tip($, 'egg', t(bySurface('The Egg hatches by itself as you work. Once it is ready, press Hatch, or /pokemon hatch, and Auto hatch in Settings hatches it for you.', 'The Egg hatches by itself as you work. Once it is ready, /pokemon hatch hatches it, and /pokemon autohatch hatches it for you.')))
  note($, 'egg', text)
  $.ui.invalidate('ui.render')
}

// An uncommon or rare Egg given, as Professor Oak's or a present's, waits in line while one is
// carried, else is carried at once. The line is read again just before it's written, so another
// session's Egg put in meanwhile stays, and nothing goes in over a save a restore is writing back
// or brought back since.
export async function givenEgg($, found, text) {
  if (!(await savedEgg($))) return foundEgg($, found, text)
  return lineUp($, await madeEgg($, found), text)
}
async function lineUp($, egg, text) {
  if (!(await restoreSettled($))) return
  const waiting = [...(await savedWaiting($)), egg]
  await $.store.set(EGGS_WAITING_KEY, waiting)
  await shinyDueSpent($)
  S.eggsWaiting = waiting.length
  toast($, text + ' ' + t('It waits in line for the Egg you carry to hatch.'))
  note($, 'egg', text)
  $.ui.invalidate('ui.render')
}

// With no Egg carried, the next Egg waiting starts: carried, then taken out of the line as read
// again, so two sessions starting it at once start it once. Answers whether one started.
async function nextEggStarts($) {
  // One carried already, as a turn or a gift may have started meanwhile, keeps its place
  if (await savedEgg($)) return false
  const next = nextWaiting(await savedWaiting($))
  if (!next || !(await restoreSettled($))) return false
  S.egg = next
  await $.store.set(EGG_KEY, next)
  const left = withoutEgg(await savedWaiting($), next)
  await $.store.set(EGGS_WAITING_KEY, left)
  S.eggsWaiting = left.length
  toast($, t('The next Egg waiting starts to hatch as you work.'))
  note($, 'egg', t('The next Egg waiting starts to hatch as you work.'))
  $.ui.invalidate('ui.render')
  return true
}

// The Day Care pair: the first two buddies out that both like you enough and can breed
export function daycarePair() {
  const pair = S.buddies.filter((b) => canShowBuddy(b) && canBreed(b.name) && friendshipOf(b.name) >= DAYCARE_FRIENDSHIP).slice(0, 2)
  return pair.length === 2 ? pair.map((b) => b.name) : null
}

// A tool call that works is a step for the Egg. Steps are counted here and saved every
// EGG_SAVE_TICKS, as a turn ends, and as soon as they make the Egg ready, so a run of tool
// calls costs one write. The last step leaves it ready, and it waits for the Hatch button or
// /pokemon hatch.
export const EGG_SAVE_TICKS = 5000 / TICK_MS
export async function eggStep($) {
  if (!S.egg || S.egg.hatching || S.egg.ready || S.hatching) return
  // An event like Children's Day counts each step more than once, and the Oval Charm every other
  // step twice
  const twice = hasKey('oval') && (S.ovalTwice = !S.ovalTwice)
  const steps = (activeEvent(S.nowMs)?.eggSteps ?? 1) * (twice ? 2 : 1)
  S.eggSteps += steps
  S.egg = { ...S.egg, steps: S.egg.steps + steps }
  S.eggSteppedAt = S.tick
  // The Egg's row is the pane's and the band's: a step draws those, not every tab, a busy turn's
  // hundreds of tool calls each a step
  S.tabsDirty.add('main')
  if (S.egg.steps >= S.egg.total) await saveEggSteps($)
}

// The steps counted here, added to the Egg as last saved by any session, one save at a time, so
// two never add their steps to the same Egg as read
let savingSteps = Promise.resolve()
export function saveEggSteps($) {
  const run = savingSteps.then(() => saveStepsNow($))
  savingSteps = run.catch(() => null)
  return run
}
async function saveStepsNow($) {
  // Cozy mode keeps the steps counted before it in memory, for another mode to save
  if (S.eggSteps === 0 || S.cozy) return
  const steps = S.eggSteps
  S.eggSteps = 0
  const egg = await savedEgg($)
  // Steps from before a restore don't walk the Egg it brought back
  if (!egg || egg.hatching || egg.ready || !(await restoreSettled($))) return
  const next = { ...egg, steps: Math.min(egg.total, egg.steps + steps) }
  if (next.steps >= next.total) {
    next.ready = true
    toast($, t('The Egg is ready to hatch!') + (isAuto('hatch') ? '' : ' ' + t(bySurface('Press Hatch, or /pokemon hatch.', '/pokemon hatch hatches it.'))))
    note($, 'egg', t('The Egg is ready to hatch'))
  }
  if (!S.hatching) S.egg = next
  await $.store.set(EGG_KEY, next)
  S.tabsDirty.add('main')
}

// The Egg's hatch claimed for this session: marked with its id and when, and read back, so of
// two sessions hatching it at once only one does, and never over an Egg a restore brought back.
// Answers the Egg claimed, or null.
export async function claimHatch($, egg) {
  if (!(await restoreSettled($))) return null
  const me = await markId($)
  await $.store.set(EGG_KEY, { ...egg, hatching: me, hatchAt: S.nowMs })
  const saved = await savedEgg($)
  return saved?.hatching === me ? saved : null
}
// A hatch claimed longer ago than a hatch takes, as one whose session closed partway leaves,
// is anyone's to take over
const HATCH_STALE_MS = 60 * 1000
export const hatchStale = (egg) => !Number.isFinite(egg.hatchAt) || S.nowMs - egg.hatchAt >= HATCH_STALE_MS

// The Egg ready, as last saved by any session, starts hatching, claimed so no other session
// hatches it too
export async function hatchCommand($) {
  const egg = await savedEgg($)
  if (!egg) return { text: t('You have no Egg. {name} finds one now and then as you work.', { name: nameOf(S.mon) }) }
  if (S.hatching || (egg.hatching && !hatchStale(egg))) return { text: t('The Egg is hatching already!') }
  if (!egg.ready) return { text: t("The Egg isn't ready yet.") + ' ' + eggWords(egg, null) }
  const claimed = await claimHatch($, egg)
  if (!claimed) return { text: t('The Egg is hatching already!') }
  S.egg = claimed
  S.hatching = { start: S.tick }
  $.ui.invalidate('ui.render')
  return { text: t('Oh? The Egg is hatching!') }
}

// The Egg cracks for HATCH_TICKS, then the mon in it joins the box as a catch does, and
// shows in the Egg's row for HATCHED_TICKS, longer the rarer it is
const HATCHED_TICKS = { common: 100, uncommon: 130, rare: 170 }
export function stepHatch($) {
  if (S.hatched && S.tick >= S.hatched.until) {
    S.hatched = null
    $.ui.invalidate('ui.render')
  }
  if (!S.hatching || S.tick - S.hatching.start < HATCH_TICKS) return
  const egg = S.egg
  S.hatching = null
  // Set aside meanwhile, as Cozy mode another session chose takes it, it hatches once it's back
  if (!egg) return
  S.egg = null
  S.hatched = { mon: egg.mon, variant: egg.variant, until: S.tick + (HATCHED_TICKS[egg.tier] ?? HATCHED_TICKS.common) }
  hatchEgg($, egg).catch((err) => logOnce($, err))
}

// Whether a baby just hatched, and kept, is a save's first: caught this once, no other baby caught,
// and Elm's word of it not told yet, as a save older than his word has babies caught already
const FIRST_BABY = 'first-baby'
async function isFirstBaby($, mon) {
  if (S.cozy || !BABIES.includes(mon) || (await loreTold($, FIRST_BABY))) return false
  const saved = await $.store.get(DEX_KEY)
  const dex = saved && typeof saved === 'object' ? saved : {}
  return dex[mon]?.catches === 1 && BABIES.every((baby) => baby === mon || !isCaught(dex[baby]))
}

// The helpers that warmed an Egg in Professor Oak's incubator, as the Journal says of it, or nothing
function warmedWords(egg) {
  const mons = (Array.isArray(egg.warmedBy) ? egg.warmedBy : []).filter((name) => typeof name === 'string').map(nameOf)
  return mons.length > 0 ? ' · ' + t("warmed in Professor Oak's incubator by {mons}", { mons: andList(mons) }) : ''
}

// A mon out of an Egg, kept as keepCaught answered, counted and told: headline says it hatched,
// by its name, a shiny's said so, and then whether it joined the box; the first baby of a save
// said so in the Journal, and Professor Elm calls of it
export async function hatchTold($, egg, kept, headline) {
  const firstBaby = await isFirstBaby($, egg.mon).catch((err) => {
    logOnce($, err)
    return false
  })
  await countUp($, HATCHED_KEY)
  await markDay($, 'hatch')
  const name = egg.variant === 'shiny' ? t('shiny {name}', { name: displayName(egg.mon) }) : displayName(egg.mon)
  const joined = kept === 'back' ? t('{name} is back in your box.', { name: nameOf(egg.mon) }) : kept === 'known' ? t("{name} is in your box already, so it's marked in your Pokédex.", { name: displayName(egg.mon) }) : t('It joined your box.')
  toast($, headline(name) + ' ' + joined)
  note($, 'hatch', t(firstBaby ? 'A {name} hatched from the Egg, your first baby Pokémon' : 'A {name} hatched from the Egg', { name }) + warmedWords(egg), egg.mon)
  if (egg.variant === 'shiny') dayMoment($, 'shiny', egg.mon)
  tally($, 'hatched')
  if (firstBaby) oakExplains($, FIRST_BABY).catch((err) => logOnce($, err))
}

// The mon kept before the Egg goes, so a save failing between them loses no mon. The Egg goes
// only while it is still the one hatching here, not one a restore brought back meanwhile, and
// then the next Egg waiting in line starts.
async function hatchEgg($, egg) {
  const kept = await keepCaught($, egg)
  const gone = (await savedEgg($))?.hatching === (await markId($))
  if (gone) await $.store.delete(EGG_KEY)
  await hatchTold($, egg, kept, (name) => t('Congratulations! A {name} hatched from the Egg!', { name }))
  await giveItem($, dropFor('hatch', egg.tier, Math.random), t("in the Egg's shell"))
  if (gone) await nextEggStarts($)
  $.ui.invalidate('ui.render')
}
