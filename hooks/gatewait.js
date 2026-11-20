// How long the next gym's leader has waited on what else they ask, your best mon strong enough
// already: the journey's days of work counted under gateWait as { gym, days, day }, the day the
// last one counted, and from
// GATE_WAIT_DAYS on what they wait for comes to you. Kept apart so keyitems.js reads it with no
// cycle through gates.js.

import { S } from './state.js'

export const GATE_WAIT_DAYS = 7

// The wait as saved, made sound, with the journey's day last counted, or null
export const gateWaitOf = (saved) =>
  typeof saved?.gym === 'string' && Number.isInteger(saved.days) && saved.days > 0 ? { gym: saved.gym, days: saved.days, ...(typeof saved.day === 'string' ? { day: saved.day } : {}) } : null

// Whether a gym's leader has waited long enough that what they ask for comes to you
export const gateRushed = (gym) => S.gateWait?.gym === gym && S.gateWait.days >= GATE_WAIT_DAYS
