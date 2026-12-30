// The Orange Islands chapter in play (orange.js tells it): once you are Kanto's Champion, out of
// Cozy mode and before setting off for Johto, Professor Oak tells of Professor Ivy's call and the
// journey sails for Valencia Island with the next day of work. Each island, the first day there,
// has its word, Ivy giving the GS Ball on Valencia. Cissy's target practice and Danny's climb and sled
// race, the first parts of their trials, go on with each answered turn there. On an island of a trial
// its leader takes the Challenge button's place, as Red does on Mt. Silver, and the journey waits there
// till the trial is won, as play/gyms.js has it; Drake's Winner's Trophy on Pummelo ends the chapter, Lapras
// joining you, Oak's word bringing the S.S. Aqua Ticket, and the journey coming home the next day.

import { departed } from '../johto.js'
import { DANNY_STEPS, FIRST_TRIES, ISLAND_RIDE_MS, sledLead, stageDone } from '../orange.js'
import { displayName } from '../names.js'
import { nameOf } from '../records.js'
import { S } from '../state.js'
import { t } from '../i18n.js'
import { dayKey } from '../dates.js'
import { ORANGE_TOLD_KEY } from '../storekeys.js'
import { oakTells } from './guide.js'
import { tellIsland } from './islandlife.js'
import { changeOrange, islandToday, takeOnWhen, trialFoe, trialHow } from './islands.js'
import { orangeLeader } from '../gyms-orange.js'
import { note } from './journaling.js'
import { topLevel } from './gyms.js'
import { isChampion, runRegion } from './league.js'
import { ORANGE_NEWS } from './orangenews.js'
import { panesChanged } from './panes.js'
import { claimOnce } from './saving.js'
import { smallToast, toast } from './toasts.js'
import { bestOfType, shooter, tryOnce } from './trialpractice.js'

// Whether Ivy's call comes: a Kanto Champion, out of Cozy mode, not set sail nor off for Johto yet
// The call comes once today's place is kept, so the journey sails with the next day of work as
// Oak tells, and today's Kanto place isn't skipped
const canSail = () => !S.cozy && isChampion() && !departed() && S.orange.set === null && S.route?.day === dayKey(S.nowMs)

// Each island's word the first day there, a trial island's with how to take it on
const ARRIVALS = {
  'Tangelo Island': 'Tangelo Island: Tracey Sketchit, a Pokémon watcher, asks to come along and sketches every Pokémon he sees. Out at sea a young Lapras cries for help: Team Rocket is after it!',
  'Mikan Island': "Mikan Island: Cissy's trial waits here, the first of the Orange Crew's four. The young Lapras from Tangelo carries you now, island to island.",
  'Mandarin Island North': 'Mandarin Island North: the Pokémon here look dazed, as if someone put them under a spell.',
  'Sunburst Island': 'Sunburst Island: glassblowers shape glass by the sea, and a rare crystal Onix is said to live in the hills.',
  'Pinkan Island': 'Pinkan Island: every Pokémon here is pink from the berries it eats.',
  'Grapefruit Islands': "Grapefruit Islands: a Snorlax has eaten half the islands' fruit and sleeps in the grove.",
  'Navel Island': "Navel Island: a snowy peak rises over the sea, and Danny's trial at its top.",
  'Trovita Island': "Trovita Island: Rudy's trial waits out on the water, his little sister Mahri cheering him on from the shore.",
  'Kumquat Island': "Kumquat Island: a resort island, and Luana's trial.",
  'Shamouti Island': 'Shamouti Island: the islanders hold their festival of the three birds of fire, ice, and lightning, and sing of a guardian of the sea who calms them.',
  'Pummelo Island': "Pummelo Island: the Orange League's stadium. Drake waits for a trainer with all four badges.",
}
const VALENCIA = 'Valencia Island: Professor Ivy welcomes you to her lab and hands you a strange ball of gold and silver, the GS Ball. No one can open it. She asks you to take it to Kurt, a ball maker in Azalea Town, in Johto.'

// Whether Ivy's call or the word of the island the journey is at, its first day there, waits
const newIsland = () => {
  const island = islandToday()
  return island && !S.orange.arrived.includes(island.name) ? island : null
}
export const orangeDue = () => canSail() || newIsland() !== null
// Ivy's call for a Kanto Champion, then the word of the island the journey is at, as soon as due,
// one run at a time
export async function stepOrange($) {
  if (canSail()) await setSail($)
  const island = newIsland()
  if (island) await arrive($, island)
}

// The journey set to sail with the next day, then Ivy's call told once a save, so a session closed
// between the two never leaves the call claimed and the chapter unstarted
async function setSail($) {
  await changeOrange($, (orange) => ({ ...orange, set: orange.set ?? dayKey(S.nowMs) }))
  if (!(await claimOnce($, ORANGE_TOLD_KEY, Boolean, dayKey(S.nowMs)))) return
  note($, 'event', t('Set sail for the Orange Islands'))
  await oakTells($, ORANGE_NEWS)
  panesChanged()
  $.ui.invalidate('ui.render')
}

// An island's word, once, Valencia's with the GS Ball, and Oak's of what is particular to it
async function arrive($, island) {
  let first = false
  await changeOrange($, (orange) => {
    first = !orange.arrived.includes(island.name)
    return first ? { ...orange, arrived: [...orange.arrived, island.name], ...(island.name === 'Valencia Island' ? { ivy: S.nowMs } : {}) } : orange
  })
  if (!first) return
  S.islandRideUntil = S.nowMs + ISLAND_RIDE_MS
  const words = island.name === 'Valencia Island' ? t(VALENCIA) : t(ARRIVALS[island.name]) + (island.trial ? nextWords(island.trial) : '')
  toast($, island.icon + ' ' + words)
  note($, 'event', island.icon + ' ' + t('Reached {place}', { place: island.name }))
  await tellIsland($, island.name)
  panesChanged()
  $.ui.invalidate('ui.render')
}

// Each answered turn on a trial's island whose first part isn't done yet takes it a step on, as
// work does the rest of the mod: a shot at Cissy's targets, by your best Water mon, or Lapras,
// your ferry, with none, or on Navel Island a step up the peak, then its geyser frozen, and a stretch of
// the sled race down. Its end is told; a shot or a stretch, only in a word.
export async function trialTurn($) {
  const foe = trialFoe()
  // Not before the island's word, nor done already, nor in its battle, carried over from before 1.5.1
  if (!foe || !S.orange.arrived.includes(foe.island) || stageDone(foe.key) || S.wild?.trainer?.key === foe.key) return
  if (foe.key === 'cissy') return shoot($)
  if (foe.key !== 'danny') return
  const { steps, ice } = S.orange.stages.danny
  return steps < DANNY_STEPS ? climb($) : ice ? race($) : freeze($)
}
async function shoot($) {
  const { name } = shooter()
  const hit = tryOnce('cissy')
  let took = null
  await changeOrange($, (orange) => {
    const was = orange.stages.cissy
    if (was.shots >= FIRST_TRIES) return orange
    took = { shots: was.shots + 1, hits: was.hits + (hit ? 1 : 0) }
    return { ...orange, stages: { ...orange.stages, cissy: took } }
  })
  // Another session took the last shot meanwhile
  if (!took) return
  S.trialShotAt = S.tick
  smallToast($, '🎯 ' + (hit ? t("{name}'s Water Gun hits a target!", { name }) : t("{name}'s Water Gun misses.", { name })))
  if (took.shots >= FIRST_TRIES) {
    toast($, '🎯 ' + t('Target practice over: {hits} of {shots} hit. Cissy waits for your battle.', { hits: took.hits, shots: FIRST_TRIES }) + nextWords('cissy'))
    note($, 'gym', t("Target practice for Cissy's trial: {hits} of {shots} hit", { hits: took.hits, shots: FIRST_TRIES }))
  }
  panesChanged()
  $.ui.invalidate('ui.render')
}
async function climb($) {
  let top = false
  await changeOrange($, (orange) => {
    const was = orange.stages.danny
    if (was.steps >= DANNY_STEPS) return orange
    top = was.steps + 1 >= DANNY_STEPS
    return { ...orange, stages: { ...orange.stages, danny: { ...was, steps: was.steps + 1 } } }
  })
  if (top) {
    toast($, '⛰️ ' + t("You're at the top of Navel Island's peak! A geyser steams there: your best Ice mon freezes it next, for a sled race down with Danny."))
    note($, 'gym', t("Climbed Navel Island's peak for Danny's trial"))
  }
  panesChanged()
  $.ui.invalidate('ui.render')
}
// The geyser at the top frozen by your best Ice mon, or Lapras with none, its ice making two sleds
async function freeze($) {
  const helper = bestOfType('Ice')
  let froze = false
  await changeOrange($, (orange) => {
    const was = orange.stages.danny
    froze = !was.ice
    return froze ? { ...orange, stages: { ...orange.stages, danny: { ...was, ice: true } } } : orange
  })
  if (!froze) return
  S.geyser = { at: S.tick, mon: helper }
  toast($, '❄️ ' + t('{name} freezes the geyser, and its ice makes two sleds. The race down with Danny is on!', { name: helper ? nameOf(helper) : displayName('lapras') }))
  panesChanged()
  $.ui.invalidate('ui.render')
}
// A stretch of the race down, won by you or by Danny
async function race($) {
  const won = tryOnce('danny')
  let took = null
  let from = 0
  await changeOrange($, (orange) => {
    const was = orange.stages.danny
    from = sledLead()
    if (was.runs >= FIRST_TRIES) return orange
    took = { ...was, runs: was.runs + 1, wins: was.wins + (won ? 1 : 0) }
    return { ...orange, stages: { ...orange.stages, danny: took } }
  })
  // Another session ran the last stretch meanwhile
  if (!took) return
  S.sled = { at: S.tick, from }
  smallToast($, '🛷 ' + (won ? t('{name} takes this stretch!', { name: nameOf(S.mon) }) : t('Danny takes this stretch.')))
  if (took.runs >= FIRST_TRIES) {
    toast($, '🛷 ' + t('The race is run: {wins} of {runs} stretches won. Danny waits for your battle.', { wins: took.wins, runs: FIRST_TRIES }) + nextWords('danny'))
    note($, 'gym', t('Sled race with Danny: {wins} of {runs} stretches won', { wins: took.wins, runs: FIRST_TRIES }))
  }
  panesChanged()
  $.ui.invalidate('ui.render')
}
// What comes next once a trial's first part is done, after a space: the run of the Indigo Plateau
// under way, or how to take the trial on
const nextWords = (key) => takeOnWhen(orangeLeader(key), topLevel(), runRegion())
