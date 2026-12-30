// The Orange Islands chapter, once you are Kanto's Champion: Professor Oak sends you to Professor
// Ivy on Valencia Island, and the journey sails the islands once, in order, staying on an island of
// a trial till its leader is beaten, then on Pummelo till Drake is, and comes home to Pallet Town's
// Route 1 the day after. Out of Cozy mode alone, as it is a journey. The store keeps it under
// orange as { set, ivy, arrived, crew, stages }: the day you set sail, when Ivy gave you the GS
// Ball, the islands whose word was told, each of the Orange Crew beaten, { [key]: { at, mon } },
// and, from 1.5.1, the first part of a trial done as you work: Cissy's target practice as
// { shots, hits } and Danny's climb as { steps }, with from 1.6.2 his geyser frozen and the sled race
// down, as { ice, runs, wins }. From 1.6.2 also bests, the most targets hit and stretches won in a
// rematch, by leader. From 1.6.3 also snorlax, the one in Grapefruit's grove, as { eaten, met, end }:
// its fruit eaten, when it came to battle, and how that ended, 'caught' or 'basket'; festival,
// Shamouti's, as { spheres, day, seen }: the spheres found, the day the last one was, and whether
// its song was heard; shells, how many of the islands reached gave theirs; and told, the islands
// Professor Oak told what is particular to.

import { TICK_MS } from './constants.js'
import { ORANGE_ISLANDS } from './routes-orange.js'
import { S } from './state.js'

// The chapter as saved, made sound
export function orangeOf(saved) {
  const s = saved && typeof saved === 'object' ? saved : {}
  const crew = s.crew && typeof s.crew === 'object' && !Array.isArray(s.crew) ? s.crew : {}
  const kept = Object.fromEntries(Object.entries(crew).filter(([, won]) => Number.isFinite(won?.at) && typeof won.mon === 'string'))
  const names = (list) => (Array.isArray(list) ? list.filter((name) => typeof name === 'string') : [])
  return { set: typeof s.set === 'string' ? s.set : null, ivy: Number.isFinite(s.ivy) ? s.ivy : null, arrived: names(s.arrived), told: names(s.told), crew: kept, stages: stagesOf(s.stages), snorlax: snorlaxOf(s.snorlax), festival: festivalOf(s.festival), shells: countIn(s.shells, ORANGE_ISLANDS.length), bests: { cissy: countIn(s.bests?.cissy, FIRST_TRIES), danny: countIn(s.bests?.danny, FIRST_TRIES) } }
}
// The trials' first parts as saved, made sound: counts from 0 to their most, none for a save from
// before 1.5.1, and for the race before 1.6.2. FIRST_TRIES is the shots at Cissy's targets, and the
// stretches of the race with Danny.
export const FIRST_TRIES = 5
export const DANNY_STEPS = 10
const countIn = (n, most) => (Number.isInteger(n) ? Math.min(most, Math.max(0, n)) : 0)
function stagesOf(saved) {
  const s = saved && typeof saved === 'object' ? saved : {}
  const shots = countIn(s.cissy?.shots, FIRST_TRIES)
  // No geyser is frozen short of the top, nor any race run before it is
  const steps = countIn(s.danny?.steps, DANNY_STEPS)
  const ice = steps >= DANNY_STEPS && s.danny?.ice === true
  const runs = ice ? countIn(s.danny?.runs, FIRST_TRIES) : 0
  return { cissy: { shots, hits: Math.min(shots, countIn(s.cissy?.hits, FIRST_TRIES)) }, danny: { steps, ice, runs, wins: Math.min(runs, countIn(s.danny?.wins, FIRST_TRIES)) } }
}
// The grove's Snorlax and the festival as saved, made sound, not begun for a save from before 1.6.3.
// FRUITS is how many it eats before it gets up, and SPHERES how many the festival asks for.
export const FRUITS = 6
export const SPHERES = 3
const ENDS = ['caught', 'basket']
const snorlaxOf = (saved) => ({ eaten: countIn(saved?.eaten, FRUITS), met: Number.isFinite(saved?.met) ? saved.met : null, end: ENDS.includes(saved?.end) ? saved.end : null })
const festivalOf = (saved) => ({ spheres: countIn(saved?.spheres, SPHERES), day: typeof saved?.day === 'string' ? saved.day : null, seen: saved?.seen === true })
// The tries of a trial's first part made so far and how many succeeded, or none for a trial without one
export function orangeFirst(key) {
  const { cissy, danny } = S.orange.stages
  if (key === 'cissy') return { tries: cissy.shots, hits: cissy.hits }
  return key === 'danny' ? { tries: danny.runs, hits: danny.wins } : { tries: 0, hits: 0 }
}
// The best a first part has come to, in the trial or a rematch
export const orangeBest = (key) => Math.max(orangeFirst(key).hits, S.orange.bests[key] ?? 0)
// Whether a trial's first part is done, or it has none
export const stageDone = (key) => !['cissy', 'danny'].includes(key) || orangeFirst(key).tries >= FIRST_TRIES

// Whether you set sail for the islands: from then they're on the map, the Gyms tab, and the lists
// of places
export const islandsKnown = () => !S.cozy && S.orange.set !== null
// Whether a place may be named or shown: an island only once you set sail, and any other
export const placeKnown = (place) => !place.orange || islandsKnown()
// Whether all are pink at a place, from Pinkan Island's berries, its wild mons protected, as
// PROTECTED tells
export const pinkAt = (place) => !S.cozy && Boolean(place?.pink)
export const PROTECTED = '🌸 The pink Pokémon here are protected: battle them, but a ball only comes flying back.'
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

// The young Lapras saved from Team Rocket on Tangelo Island carries you from Mikan Island on, shown
// only while it does. Reaching a new island, for ISLAND_RIDE_MS your mon rides over its back on the
// open sea, lifted ISLAND_RIDE_LIFT pixels, the band growing to hold them, as
// play/orange.js starts it in a session.
const FERRY_FROM = 'Mikan Island'
const laprasFerries = () => sailing() && S.orange.arrived.includes(FERRY_FROM)
export const ISLAND_RIDE_MS = 60 * 1000
export const ISLAND_RIDE_LIFT = 18
const islandRide = () => laprasFerries() && S.islandRideUntil > S.nowMs
// Rudy's trial or, from 1.6.2, a rematch with him, fought on the water wherever you are, your mon on
// Lapras's back, while his mons are out
const seaTrial = () => ['rudy', 'rematch-rudy'].includes(S.wild?.trainer?.key) && S.wild.phase !== 'fleeing'
// Your mon on Lapras's back at a place the scene shows: reaching a new island, or in Rudy's battle
export const onLapras = (place) => (islandRide() && Boolean(place?.orange)) || seaTrial()

// Danny's snowy slope, from 1.6.2, shown at his island while nothing fights there: for GEYSER_TICKS as
// the geyser at the top is frozen, S.geyser telling when and by which mon, and through the sled race
// down, till SLED_ENDS ticks after its last stretch
const GEYSER_TICKS = 8000 / TICK_MS
const SLED_ENDS = 12000 / TICK_MS
export const lately = (at, ticks) => Number.isFinite(at) && S.tick - at < ticks
const onSlope = (place) => place?.trial === 'danny' && !crewWon('danny') && !S.wild && S.orange.stages.danny.ice
export const geyserShows = (place) => onSlope(place) && lately(S.geyser?.at, GEYSER_TICKS)
export const onSled = (place) => onSlope(place) && !geyserShows(place) && (!stageDone('danny') || lately(S.sled?.at, SLED_ENDS))
// How far ahead of Danny you are in the race, stretches won less those lost, below 0 while he leads
export function sledLead() {
  const { runs, wins } = S.orange.stages.danny
  return 2 * wins - runs
}

// The pixels the lead rides over the ground at a place the scene shows: over the sea on Lapras, over
// the snow on its sled, or 0
const SLED_LIFT = 4
export const rideLift = (place) => (onLapras(place) ? ISLAND_RIDE_LIFT : onSled(place) ? SLED_LIFT : 0)
