// Johto, gen 2's region, and when its mons come. Cozy mode, which has no journey there, has gen 2
// JOHTO_COZY_DAYS days into your journey, a step after Elm's Egg.

import { S } from './state.js'

export const JOHTO_COZY_DAYS = 60
const DAY_MS = 24 * 60 * 60 * 1000

// The whole days since your journey began, as kept under journeyStart, or -1 before it has
export const daysIntoJourney = (ms, journeyStart) => (Number.isFinite(journeyStart) ? Math.floor((ms - journeyStart) / DAY_MS) : -1)

// Whether gen 2 still waits: in Cozy mode, till JOHTO_COZY_DAYS days into your journey
export const johtoWaits = () => S.cozy && daysIntoJourney(S.nowMs, S.journeyStart) < JOHTO_COZY_DAYS
