// Trainer mode's start: the three gen 1 starters to choose a partner from, and the
// birthday picker's day, moved a month or a day at a time.

import { TICK_MS } from './constants.js'

export const STARTERS = ['bulbasaur', 'charmander', 'squirtle']
// Pikachu, as Yellow gave it, a fourth to choose from once the empty spot under the starters'
// buttons is clicked SECRET_TAPS times

export const SECRET_STARTER = 'pikachu'
// A trainer named Ash wakes too late for the three, and Professor Oak holds out for a moment
// before owning up to the one left, which is Pikachu either way
export const OVERSLEPT_NAMES = ['ash', 'ash ketchum']
export const OVERSLEPT_TICKS = 6000 / TICK_MS
export const overslept = (name) => OVERSLEPT_NAMES.includes(String(name ?? '').trim().toLowerCase())
export const SECRET_TAPS = 5
// The move each starter shows off as you choose
export const SHOWN_MOVES = { bulbasaur: 'Vine Whip', charmander: 'Ember', squirtle: 'Water Gun', pikachu: 'Thunder Shock' }

// A leap year's month lengths, so Feb 29 can be picked
const daysIn = (month) => new Date(2024, month, 0).getDate()

// The day [month, day] moved by step months or days, the month going round the year and
// the day round its month, a day past the new month's end brought back to it
export function movedDay([month, day], part, step) {
  if (part === 'month') {
    const next = ((month - 1 + step + 12) % 12) + 1
    return [next, Math.min(day, daysIn(next))]
  }
  const days = daysIn(month)
  return [month, ((day - 1 + step + days) % days) + 1]
}
