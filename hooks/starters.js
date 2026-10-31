// Trainer mode's start: the three gen 1 starters to choose a partner from, and the
// birthday picker's day, moved a month or a day at a time.

export const STARTERS = ['bulbasaur', 'charmander', 'squirtle']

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
