// What the Orange Islands have besides their trials, from 1.6.3, each done as you work
// (play/islandlife.js): the Snorlax asleep in Grapefruit's grove, eating a fruit an answer till it
// gets up, Shamouti's festival, three spheres to find and a song by the sea at evening, and a shell
// for each island reached, strung on the necklace in your room. Kept with the chapter, as orange.js
// has it, and set aside with it in Cozy mode.

import { TICK_MS } from './constants.js'
import { encounterOf } from './dex.js'
import { dayKey } from './dates.js'
import { SNORLAX_LEVEL } from './events.js'
import { FRUITS, islandsKnown, lately, pinkAt, SPHERES, trialHolds } from './orange.js'
import { ORANGE_ISLANDS } from './routes-orange.js'
import { visitNow } from './routes.js'
import { S } from './state.js'

// Whether a place is an island you have reached, its word told
const reachedIsland = (place) => islandsKnown() && Boolean(place?.orange) && S.orange.arrived.includes(place.name)

// Whether the grove's Snorlax is still to be met, or its battle to end, at a place
export const groveOn = (place) => reachedIsland(place) && Boolean(place.grove) && S.orange.snorlax.end === null
// Whether it lies in the scene there: till it comes to battle, and behind no other foe
export const groveShows = (place) => groveOn(place) && S.orange.snorlax.met === null && !S.wild
// Its fruit all eaten, it's up
export const snorlaxUp = () => S.orange.snorlax.eaten >= FRUITS
// The Snorlax coming to battle once it's up, at today's place, or null; none at a place debug only
// shows, which saves nothing
export function grovePick() {
  const place = S.placeTried === null ? visitNow() : null
  if (!groveOn(place) || !snorlaxUp() || S.orange.snorlax.met !== null) return null
  return { ...encounterOf('snorlax', SNORLAX_LEVEL), grove: true, place: place.icon + ' ' + place.name }
}

// Whether the festival's spheres are still to find, or its song to hear, at a place
export const festivalOn = (place) => reachedIsland(place) && Boolean(place.festival) && !S.orange.festival.seen
export const spheresFound = () => S.orange.festival.spheres >= SPHERES
// Whether the song may be heard at a place: the spheres found, at the festival from SONG_HOUR on,
// or on any island from the day after, so a day with no evening's work never misses it
const SONG_HOUR = 18
export function songDue(place) {
  if (!spheresFound() || S.orange.festival.seen || !reachedIsland(place)) return false
  return S.orange.festival.day !== dayKey(S.nowMs) || (Boolean(place.festival) && new Date(S.nowMs).getHours() >= SONG_HOUR)
}
// How long the song's scene plays, and whether it does now, and since when
export const SONG_TICKS = 12000 / TICK_MS
export const songShows = (place) => Boolean(place?.orange) && lately(S.songAt, SONG_TICKS) && !S.wild

// Whether an island reached has something of its own still to see or do, for Professor Oak to tell of
export const waitsAt = (place) => reachedIsland(place) && (pinkAt(place) || groveOn(place) || festivalOn(place) || trialHolds(place))

// The islands reached in turn, those whose shell your mon found already, and those still to give
const islandsReached = () => (islandsKnown() ? S.orange.arrived.filter((name) => ORANGE_ISLANDS.some((island) => island.name === name)) : [])
export const shellsFound = () => islandsReached().slice(0, S.orange.shells)
export const shellsDue = () => islandsReached().slice(S.orange.shells)
