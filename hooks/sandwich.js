// Mom's sandwich for a night owl: at the NIGHT_TURNS-th answered turn of a night, past midnight
// and before six, she leaves one on your desk with a note, once a night, and the first look at your
// room from six on finds it eaten, a little food for your mon; her next call after asks of it. Kept under
// momSandwich as { night, turns, left, eaten, told }: the night's day, its answered turns, when she
// left it, when it was eaten, and whether her call has asked of it.

import { dayKey } from './dates.js'

export const NIGHT_TURNS = 3
export const MORNING_HOUR = 6

const at = (v) => (Number.isFinite(v) ? v : null)
export const sandwichOf = (saved) => ({
  night: typeof saved?.night === 'string' ? saved.night : null,
  turns: Number.isInteger(saved?.turns) && saved.turns > 0 ? saved.turns : 0,
  left: at(saved?.left),
  eaten: at(saved?.eaten),
  told: saved?.told === true,
})

export const isNight = (ms) => new Date(ms).getHours() < MORNING_HOUR

// The night's record after an answered turn at now, a night's first starting its count afresh, one
// eaten that her call hasn't asked of yet kept for it, and whether she leaves the sandwich at it;
// null with nothing to count, as one still on the desk stays there till eaten, and one left
// tonight is all the night brings
const EMPTY_PLATE = { left: null, eaten: null, told: false }
export function nightTurned(sandwich, now) {
  const night = dayKey(now)
  if (onDesk(sandwich) || (sandwich.left !== null && dayKey(sandwich.left) === night)) return null
  const kept = sandwichNews(sandwich) ? { left: sandwich.left, eaten: sandwich.eaten, told: false } : EMPTY_PLATE
  const record = sandwich.night === night ? { ...sandwich, turns: sandwich.turns + 1 } : { night, turns: 1, ...kept }
  const leaves = record.turns >= NIGHT_TURNS
  return { record: leaves ? { ...record, ...EMPTY_PLATE, left: now } : record, leaves }
}

// On your desk: left, and not eaten yet
export const onDesk = (sandwich) => sandwich.left !== null && sandwich.eaten === null
// What her next call asks of: one she left, eaten, that it hasn't asked of yet
export const sandwichNews = (sandwich) => sandwich.left !== null && sandwich.eaten !== null && !sandwich.told
