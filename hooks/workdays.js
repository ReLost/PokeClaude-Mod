// Days of work in a row, as the streak and the year in review count them: a weekday must
// follow the last day worked, while a weekend day counts when worked and is skipped when
// not, so a weekend off never breaks a run. Days are like 2026-10-28, in local time.

const SATURDAY = 6
const SUNDAY = 0
const dateOf = (day) => {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(y, m - 1, d)
}

// Whether a day worked carries on from last: every day between them a weekend
export function followsOn(last, day) {
  const at = dateOf(last)
  const end = dateOf(day)
  if (end <= at) return false
  for (at.setDate(at.getDate() + 1); at < end; at.setDate(at.getDate() + 1)) {
    if (at.getDay() !== SATURDAY && at.getDay() !== SUNDAY) return false
  }
  return true
}

// A streak, { run, best, last }, with a day of work added; the same streak for a day
// already in it
export const farAhead = (last, day) => Date.parse(last) - Date.parse(day) > 24 * 60 * 60 * 1000
// Whether a day saved is today still: today, or tomorrow, as a time zone moved west or a clock set
// back leaves; one further ahead, as a clock set wrong once leaves, is passed
export const dayStill = (saved, today) => saved === today || (typeof saved === 'string' && saved > today && !farAhead(saved, today))
export function withWorkday(streak, day) {
  const last = streak?.last ?? null
  // A day before the last one worked, as a time zone moved west or a clock set back leaves,
  // keeps the run as it was; a last day further ahead than tomorrow, as a clock set wrong once
  // leaves, is passed, a new run starting
  if (last === day || (last && day < last && !farAhead(last, day))) return streak
  const run = last && !farAhead(last, day) && followsOn(last, day) ? streak.run + 1 : 1
  return { run, best: Math.max(streak?.best ?? 0, run), last: day }
}

// The run as it stands on day: 0 once a weekday went by unworked since its last day
export const runOn = (streak, day) => (streak?.last && (streak.last === day || followsOn(streak.last, day)) ? streak.run : 0)

// What a run reaching so many days brings: an item for the bag, or the next Egg found shiny
const STREAK_REWARDS = [
  [5, 'Lucky Egg'],
  [10, 'Soothe Bell'],
  [20, 'Rare Candy'],
  [40, 'Link Cable'],
  [100, 'shiny Egg'],
]
export const rewardAt = (run) => STREAK_REWARDS.find(([days]) => days === run)?.[1] ?? null
