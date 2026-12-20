// The Orange Islands chapter, once you are Kanto's Champion: Professor Oak sends you to Professor
// Ivy on Valencia Island, and the journey sails the islands once, in order, staying on an island of
// a trial till its leader is beaten, then on Pummelo till Drake is, and comes home to Pallet Town's
// Route 1 the day after. Out of Cozy mode alone, as it is a journey. The store keeps it under
// orange as { set, ivy, arrived, crew, stages }: the day you set sail, when Ivy gave you the GS
// Ball, the islands whose word was told, each of the Orange Crew beaten, { [key]: { at, mon } },
// and, from 1.5.1, the first part of a trial done as you work: Cissy's target practice as
// { shots, hits } and Danny's climb as { steps }.

import { S } from './state.js'

// The chapter as saved, made sound
export function orangeOf(saved) {
  const s = saved && typeof saved === 'object' ? saved : {}
  const crew = s.crew && typeof s.crew === 'object' && !Array.isArray(s.crew) ? s.crew : {}
  const kept = Object.fromEntries(Object.entries(crew).filter(([, won]) => Number.isFinite(won?.at) && typeof won.mon === 'string'))
  const arrived = Array.isArray(s.arrived) ? s.arrived.filter((name) => typeof name === 'string') : []
  return { set: typeof s.set === 'string' ? s.set : null, ivy: Number.isFinite(s.ivy) ? s.ivy : null, arrived, crew: kept, stages: stagesOf(s.stages) }
}
// The trials' first parts as saved, made sound: counts from 0 to their most, none for a save from
// before 1.5.1
export const CISSY_SHOTS = 5
export const DANNY_STEPS = 10
const countIn = (n, most) => (Number.isInteger(n) ? Math.min(most, Math.max(0, n)) : 0)
function stagesOf(saved) {
  const s = saved && typeof saved === 'object' ? saved : {}
  const shots = countIn(s.cissy?.shots, CISSY_SHOTS)
  return { cissy: { shots, hits: Math.min(shots, countIn(s.cissy?.hits, CISSY_SHOTS)) }, danny: { steps: countIn(s.danny?.steps, DANNY_STEPS) } }
}
// Whether a trial's first part is done, or it has none
export const stageDone = (key) => (key === 'cissy' ? S.orange.stages.cissy.shots >= CISSY_SHOTS : key === 'danny' ? S.orange.stages.danny.steps >= DANNY_STEPS : true)

// Whether you set sail for the islands: from then they're on the map, the Gyms tab, and the lists
// of places
export const islandsKnown = () => !S.cozy && S.orange.set !== null
// Whether a place may be named or shown: an island only once you set sail, and any other
export const placeKnown = (place) => !place.orange || islandsKnown()
// One of the Orange Crew beaten, by key
export const crewWon = (key) => Boolean(S.orange.crew[key])
// The S.S. Aqua Ticket held from before the islands: a Champion told of Johto before setting sail,
// as before 1.5.0, the word's day kept as S.johtoTold (true for a word saved without one)
export const ticketKept = () => Boolean(S.johtoTold) && !(typeof S.johtoTold === 'string' && S.orange.set !== null && S.johtoTold > S.orange.set)
// The Orange League won, its Winner's Trophy yours
export const orangeChampion = () => crewWon('drake')
// The journey on the islands: from the day you set sail till Drake is beaten
export const sailing = () => islandsKnown() && !orangeChampion()
// Whether an island holds the journey on it, its trial still to win
export const trialHolds = (place) => Boolean(place?.trial) && !crewWon(place.trial)

// The young Lapras saved from Team Rocket on Tangelo Island carries you from Mikan Island on, waiting
// at the shore of each island. Reaching a new island, for ISLAND_RIDE_MS your mon rides over its
// back on the open sea, lifted ISLAND_RIDE_LIFT pixels, the band growing to hold them, as
// play/orange.js starts it in a session.
const FERRY_FROM = 'Mikan Island'
export const laprasFerries = () => sailing() && S.orange.arrived.includes(FERRY_FROM)
export const ISLAND_RIDE_MS = 60 * 1000
export const ISLAND_RIDE_LIFT = 18
const islandRide = () => laprasFerries() && S.islandRideUntil > S.nowMs
// Rudy's trial fought on the water, your mon on Lapras's back, while his mons are out
const seaTrial = () => S.wild?.trainer?.key === 'rudy' && S.wild.phase !== 'fleeing'
// Your mon on Lapras's back: reaching a new island, or in Rudy's trial
export const onLapras = () => islandRide() || seaTrial()
// The pixels the lead rides over the sea at a place the scene shows, an island while on Lapras,
// or 0
export const rideLift = (place) => (onLapras() && place?.orange ? ISLAND_RIDE_LIFT : 0)
