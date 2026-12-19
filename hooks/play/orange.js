// The Orange Islands chapter in play (orange.js tells it): once you are Kanto's Champion, out of
// Cozy mode and before setting off for Johto, Professor Oak tells of Professor Ivy's call and the
// journey sails for Valencia Island with the next day of work. Each island, the first day there,
// has its word, Ivy giving the GS Ball on Valencia. On an island of a trial its leader takes the
// Challenge button's place, as Red does on Mt. Silver, and the journey waits there till the trial
// is won, as play/gyms.js has it; Drake's Winner's Trophy on Pummelo ends the chapter, Lapras
// joining you, Oak's word bringing the S.S. Aqua Ticket, and the journey coming home the next day.

import { departed } from '../johto.js'
import { ISLAND_RIDE_MS } from '../orange.js'
import { S } from '../state.js'
import { t } from '../i18n.js'
import { dayKey } from '../dates.js'
import { ORANGE_TOLD_KEY } from '../storekeys.js'
import { oakTells } from './guide.js'
import { changeOrange, islandToday, trialHow } from './islands.js'
import { orangeLeader } from '../gyms-orange.js'
import { note } from './journaling.js'
import { isChampion } from './league.js'
import { ORANGE_NEWS } from './orangenews.js'
import { panesChanged } from './panes.js'
import { claimOnce } from './saving.js'
import { toast } from './toasts.js'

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
  'Navel Island': "Navel Island: a snowy peak rises over the sea. Danny's trial starts with the climb.",
  'Trovita Island': "Trovita Island: Rudy's trial waits by the water's edge, his little sister Mahri cheering him on.",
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

// An island's word, once, Valencia's with the GS Ball
async function arrive($, island) {
  let first = false
  await changeOrange($, (orange) => {
    first = !orange.arrived.includes(island.name)
    return first ? { ...orange, arrived: [...orange.arrived, island.name], ...(island.name === 'Valencia Island' ? { ivy: S.nowMs } : {}) } : orange
  })
  if (!first) return
  S.islandRideUntil = S.nowMs + ISLAND_RIDE_MS
  const words = island.name === 'Valencia Island' ? t(VALENCIA) : t(ARRIVALS[island.name]) + (island.trial ? trialHow(orangeLeader(island.trial)) : '')
  toast($, island.icon + ' ' + words)
  note($, 'event', island.icon + ' ' + t('Reached {place}', { place: island.name }))
  panesChanged()
  $.ui.invalidate('ui.render')
}

