// The research tasks saved: what was seen since added once a minute, the save's own tasks kept at
// their best, and a species researched or with every tier reached told. The first save of the
// research reads all the save knows already, telling none of it. Professor Oak tells of the research
// as a mon of the Pokédex is first opened, or the command first asked.

import { TICK_MS } from '../constants.js'
import { DEX, dexKey, inPokedex } from '../dex.js'
import { NIGHT } from '../ranch.js'
import { dailyTrimmed, perfectKeys, RESEARCH_MILESTONES, researchedKeys, researchFacts, toldCount, untold, withTold, researchFrom, researchLines, researchOf, researchOn, researchSaw, researchSummary, shinyWay, withBest, withDue } from '../research.js'
import { displayName } from '../names.js'
import { MONS } from '../sprites.js'
import { S } from '../state.js'
import { isRaining } from '../weather.js'
import { t } from '../i18n.js'
import { note } from './journaling.js'
import { oakExplains } from './lore.js'
import { panesChanged, tabsChanged } from './panes.js'
import { claimed, restoreMark, restoreSettled } from './saving.js'
import { smallToast } from './toasts.js'
import { giveBundle, giveOrOwe } from './bag.js'
import { STONES } from '../items.js'
import { logOnce } from './errors.js'
import { checkAssignment } from './labwork.js'
import { dayKey } from '../dates.js'
import { DEX_PANE_ID } from './paneids.js'
import { RESEARCH_CLAIM_KEY, RESEARCH_KEY } from '../storekeys.js'

export const RESEARCH_TICKS = 60000 / TICK_MS

// What was seen saved with the research as last saved by any session, the best of the save's own
// tasks kept, and what that changed told. This session's saves go one after another, and each reads
// the research again just before it writes, worked out anew from it should another session have
// saved it meanwhile, so no ★ is told, nor rewarded, twice.
let settling = Promise.resolve()
export function settleResearch($, ending = false) {
  const settled = settling.then(() => settleNow($, ending))
  settling = settled.catch(() => {})
  return settled
}
const SETTLE_TRIES = 3
async function settleNow($, ending) {
  const due = S.researchDue.splice(0)
  if (!(await restoreSettled($))) return
  const mark = await restoreMark($)
  const facts = await researchFacts($)
  for (let tries = 0; tries < SETTLE_TRIES; tries++) {
    const stored = await $.store.get(RESEARCH_KEY)
    // One of the wrong kind, or holding no kind's research, read as none yet
    const saved = researchFrom(stored)
    const raw = Object.keys(saved).length > 0 ? stored : null
    const best = withBest(withDue(dailyTrimmed(saved, dayKey(S.nowMs)), due), facts)
    // What reached its ★ or ⭐ since, told as the research shows, the first save's all at once,
    // quietly; while it doesn't show, it waits to be told
    const fresh = untold(best)
    // As the session ends, in the little time it has, none told, left for the next session to tell
    // and reward, so none is marked told with its reward cut short
    const next = (!raw || researchOn()) && !(ending && raw) ? withTold(best, fresh) : best
    countResearched(next)
    if (raw && JSON.stringify(next) === JSON.stringify(saved)) return showResearch(saved)
    // A restore landed since: nothing written over it
    if (mark === null || mark !== (await restoreMark($))) return
    // Of two sessions saving at once, one: the other reads again what that one saved
    const unchanged = async () => JSON.stringify(await $.store.get(RESEARCH_KEY)) === JSON.stringify(stored)
    if (!(await unchanged()) || !(await claimed($, RESEARCH_CLAIM_KEY)) || !(await unchanged())) continue
    await saveResearch($, { raw, saved, next, fresh, ending })
    if (!ending) await checkAssignment($, next, facts)
    return
  }
  // Saved over by others each time: what was seen waits for the next
  S.researchDue.unshift(...due)
}
async function saveResearch($, { raw, saved, next, fresh, ending }) {
  await $.store.set(RESEARCH_KEY, next)
  showResearch(next)
  if (raw && researchOn() && !ending) await tellResearch($, fresh, [toldCount(saved), toldCount(next)])
}
// The Pokédex drawn again only as what it shows changed, as saved here or by another session: a ★,
// a ⭐, or the mon opened
let shownLast = null
function showResearch(research) {
  const shown = JSON.stringify([researchedKeys(research), perfectKeys(research), research[S.dexPicked] ?? null])
  if (shown !== shownLast) tabsChanged([DEX_PANE_ID])
  shownLast = shown
}
// How many kinds are researched, as the Oval Charm asks, the panes drawn again as it comes or goes
export function countResearched(research) {
  const count = researchedKeys(research).length
  if (count >= DEX.length !== S.researchedCount >= DEX.length) panesChanged()
  S.researchedCount = count
}

// What a kind's ★ and ⭐ say of its shinies, by how it comes: more often for one that comes wild, at
// all for a special one, nothing for one that never comes wild
const RESEARCHED_WORDS = {
  wild: '🔬 {name} is researched! Its Pokédex entry shows a ★, and its shinies come twice as often.',
  special: '🔬 {name} is researched! Its Pokédex entry shows a ★, and one may come shiny now.',
  none: '🔬 {name} is researched! Its Pokédex entry shows a ★.',
}
const PERFECT_WORDS = {
  wild: '⭐ Every research task of {name} done! Its shinies come four times as often.',
  special: '⭐ Every research task of {name} done! It comes shiny three times as often.',
  none: '⭐ Every research task of {name} done!',
}

// Each species researched and not told yet, told with a toast and in the Journal, a Rare Candy with
// it, and with every tier reached, an evolution stone with it, each owed till the Bag opens, one
// after another. More than a few at once, as the research opens or Cozy mode is left, are told in one
// toast and one line of the Journal, their items given together, so the Journal keeps the rest of
// its days. A count of them Professor Oak speaks of, told by him.
const TOLD_ONE_BY_ONE = 3
async function tellResearch($, { done, perfect }, [was, now]) {
  for (const at of RESEARCH_MILESTONES.filter((at) => was < at && now >= at)) oakExplains($, 'research' + at).catch((err) => logOnce($, err))
  const stones = perfect.map(() => STONES[Math.floor(Math.random() * STONES.length)])
  if (done.length + perfect.length > TOLD_ONE_BY_ONE) return tellMany($, { done, perfect }, stones)
  for (const key of done) {
    smallToast($, t(RESEARCHED_WORDS[shinyWay(key)], { name: displayName(key) }))
    note($, 'research', t('Researched {name}', { name: displayName(key) }), key)
    await giveOrOwe($, 'Rare Candy', t('for researching {name}', { name: displayName(key) }), true)
  }
  for (const [i, key] of perfect.entries()) {
    smallToast($, t(PERFECT_WORDS[shinyWay(key)], { name: displayName(key) }))
    note($, 'research', t('Every research task of {name} done', { name: displayName(key) }), key)
    await giveOrOwe($, stones[i], t('for every research task of {name}', { name: displayName(key) }), true)
  }
}
async function tellMany($, { done, perfect }, stones) {
  const names = (keys) => keys.map(displayName).join(', ')
  if (done.length > 0) {
    const words = t('🔬 {n} kinds researched: {names}!', { n: done.length, names: names(done) })
    smallToast($, words)
    note($, 'research', words)
  }
  if (perfect.length > 0) {
    const words = t('⭐ Every research task done for {n} kinds: {names}!', { n: perfect.length, names: names(perfect) })
    smallToast($, words)
    note($, 'research', words)
  }
  const items = {}
  for (const item of [...done.map(() => 'Rare Candy'), ...stones]) items[item] = (items[item] ?? 0) + 1
  await giveBundle($, items, t('for your research'))
}

// A wild mon caught: at night, in the rain, and where, each a task of its research
export function sawCaught(mon, place) {
  if (NIGHT(new Date(S.nowMs).getHours())) researchSaw(mon, 'night')
  if (isRaining()) researchSaw(mon, 'rain')
  if (place) researchSaw(mon, 'place', { place })
}
// The mons out on the Ranch, a day on it each, counted once a day
export function sawOnRanch(names, day) {
  for (const name of names) researchSaw(name, 'ranch', { day })
}

// /pokemon research [mon]: a mon's tasks, or the research in short, read fresh with what was seen
// since saved
export async function researchCommand($, wanted) {
  oakExplains($, 'research').catch((err) => logOnce($, err))
  await settleResearch($)
  const facts = await researchFacts($)
  const research = researchFrom(await $.store.get(RESEARCH_KEY))
  if (!wanted) return { text: researchSummary(research, facts).join('\n') }
  if (!MONS.includes(wanted)) return { text: t('Unknown mon "{mon}". See /pokemon list for every mon.', { mon: wanted }) }
  const key = dexKey(wanted)
  if (!inPokedex(key)) return { text: t("{name} isn't in the Pokédex. Only gen 1 mons appear in the wild.", { name: displayName(wanted) }) }
  if (!DEX.includes(key)) return { text: t("{name} is Johto's: Professor Oak's research covers Kanto's {n} kinds.", { name: displayName(key), n: DEX.length }) }
  if (!facts.dex[key]) return { text: t('{name}: not seen yet, so its research waits.', { name: displayName(key) }) }
  return { text: [displayName(key), ...researchLines(researchOf(key, research[key], facts))].join('\n') }
}
