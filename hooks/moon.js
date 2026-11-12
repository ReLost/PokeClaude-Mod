// The moon as it really is tonight: its phase from a new moon known to the minute, drawn in the
// night sky lit on its right as it waxes and on its left as it wanes, the rest of its disc in
// shadow. Around a full moon, at night, Clefairy and Jigglypuff come out more, as they do in the
// games under it, and the Journal says so once a night.

import { stamp } from './art.js'
import { encounterOf } from './dex.js'
import { dayKey } from './journal.js'

const DAY_MS = 24 * 60 * 60 * 1000
const SYNODIC_DAYS = 29.530588853
const NEW_MOON_AT = Date.UTC(2000, 0, 6, 18, 14)
const FULL_AGE = SYNODIC_DAYS / 2
// How far from the full moon's moment a night still counts as a full moon
const FULL_WITHIN_DAYS = 1

// The moon's age in days since the last new moon, 0 up to SYNODIC_DAYS
export const moonAge = (ms) => ((((ms - NEW_MOON_AT) / DAY_MS) % SYNODIC_DAYS) + SYNODIC_DAYS) % SYNODIC_DAYS
// Its lit share, 0 at a new moon and 1 at a full one
export const moonLit = (ms) => (1 - Math.cos((2 * Math.PI * moonAge(ms)) / SYNODIC_DAYS)) / 2
export const isFullMoon = (ms) => Math.abs(moonAge(ms) - FULL_AGE) <= FULL_WITHIN_DAYS

// The disc, its pixels lit by column: from the right while it waxes, from the left as it wanes
const DISC = ['.xx.', 'xxxx', 'xxxx', '.xx.']
export const MOON_WIDTH = DISC[0].length
export function moonStamp(x, ms, lit, shade) {
  const columns = Math.round(moonLit(ms) * MOON_WIDTH)
  const waxing = moonAge(ms) < FULL_AGE
  const litAt = (c) => (waxing ? c >= MOON_WIDTH - columns : c < columns)
  const rows = DISC.map((row) => [...row].map((ch, c) => (ch === '.' ? '.' : litAt(c) ? 'm' : 'd')).join(''))
  return stamp(x, 0, rows, { m: lit, d: shade })
}

// The mons a full moon brings out, and how often one of them is the wild mon that comes
const MOON_MONS = ['clefairy', 'jigglypuff']
const MOON_SHARE = 1 / 4
export const isMoonNight = (ms, sky) => sky === 'night' && isFullMoon(ms)
export function moonPick(ms, sky, random, available) {
  if (!isMoonNight(ms, sky) || random() >= MOON_SHARE) return null
  const mons = MOON_MONS.filter(available)
  return mons.length > 0 ? encounterOf(mons[Math.floor(random() * mons.length)]) : null
}

// The night a full moon is told for: the evening's day, so the hours after midnight are the
// same night
export function moonNight(ms) {
  const at = new Date(ms)
  if (at.getHours() < 12) at.setDate(at.getDate() - 1)
  return dayKey(at.getTime())
}
