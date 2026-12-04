// Johto, gen 2's region, and when its mons come. Cozy mode, which has no journey there, has gen 2
// JOHTO_COZY_DAYS days into your journey, a step after Elm's Egg.

import { JOHTO_ROUTES } from './routes-johto.js'
import { S } from './state.js'

export const JOHTO_COZY_DAYS = 60
const DAY_MS = 24 * 60 * 60 * 1000

// The whole days since your journey began, as kept under journeyStart, or -1 before it has
export const daysIntoJourney = (ms, journeyStart) => (Number.isFinite(journeyStart) ? Math.floor((ms - journeyStart) / DAY_MS) : -1)

// Professor Elm's three, and the one your rival takes from his lab, the one strong against yours
export const ELM_STARTERS = ['chikorita', 'cyndaquil', 'totodile']
export const RIVAL_TAKES = { chikorita: 'cyndaquil', cyndaquil: 'totodile', totodile: 'chikorita' }
export const ELM_STARTER_LINES = { chikorita: ['chikorita', 'bayleef', 'meganium'], cyndaquil: ['cyndaquil', 'quilava', 'typhlosion'], totodile: ['totodile', 'croconaw', 'feraligatr'] }
// Professor Oak's news of Elm's call, as his queue keeps it
export const ELM_NEWS = 'elm:starter'
// And his word of Johto waiting, once you are Champion
export const JOHTO_WAITS_NEWS = 'johto:waits'

// Setting off for Johto, as kept under johto: the day you did, and Elm's starter you picked and the
// one your rival took once you have, or null before
export function johtoOf(saved) {
  if (typeof saved?.departed !== 'string') return null
  const starter = ELM_STARTERS.includes(saved.starter) ? saved.starter : null
  return { departed: saved.departed, starter, rival: starter ? RIVAL_TAKES[starter] : null }
}
// Whether you set off for Johto
export const departed = () => Boolean(S.johto?.departed)
// Whether a day of work was spent at a Johto place, by its name
export const touredJohto = (name) => S.johtoJourney.toured.has(JOHTO_ROUTES.findIndex((place) => place.name === name))

// Whether gen 2 still waits: in Cozy mode, till JOHTO_COZY_DAYS days into your journey, unless
// you set off for Johto before
export const johtoWaits = () => S.cozy && !departed() && daysIntoJourney(S.nowMs, S.journeyStart) < JOHTO_COZY_DAYS

// Gold and Silver's rules, their type chart, Magnemite's Steel, and Dark and Steel among the
// types the medals, the quiz, and the filters go by: from setting off for Johto, and in Cozy
// mode once gen 2 no longer waits, as it did in the games
export const goldSilver = () => departed() || (S.cozy && !johtoWaits())
