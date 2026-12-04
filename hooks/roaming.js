// The legendary beasts of the Burned Tower, Raikou, Entei, and Suicune: woken once the Johto journey
// has worked a day there, each roams Johto after, a place of its own each day, the same in every
// session, Mt. Silver aside. One comes at the place it roams to that day at a place legend's later
// odds, its first meeting fleeing at once, as in Gold and Silver. Cozy mode, with no journey, sets
// them aside with the other legends.

import { departed, touredJohto } from './johto.js'
import { dayKey } from './journal.js'
import { hashBy } from './periods.js'
import { LATER_LEGEND_ODDS, tourPlaces } from './routes.js'
import { S } from './state.js'

export const ROAMERS = ['raikou', 'entei', 'suicune']
const SEED = 2511

// Whether the beasts roam: once you set off and the journey has worked a day at the Burned Tower
export const roamersFree = () => !S.cozy && departed() && touredJohto('Burned Tower')
// A beast's place on a day, out of Johto's tour
export function roamPlace(mon, day) {
  const places = tourPlaces('johto')
  return places[hashBy(day + mon, SEED) % places.length]
}
// The beasts roaming at a place, by its name, today
export const roamersAt = (name) => (roamersFree() ? ROAMERS.filter((mon) => roamPlace(mon, dayKey(S.nowMs)).name === name) : [])
// Whether a beast flees at once: met for the first time, never seen before as the dex has it
export const fleesFirst = (mon, dex) => ROAMERS.includes(mon) && !(dex?.[mon] && typeof dex[mon] === 'object')
// A beast that comes at a place now, uncaught as the dex has it, when its odds come up, or null
export const roamerPick = (place, caught, random) => roamersAt(place?.name).find((mon) => !caught(mon) && random() < LATER_LEGEND_ODDS) ?? null
