// The week's tally, kept in the store from its Monday while it lasts, each finished day's
// tally added as the day ends: { week, days, turns, caught, hatched, evolved, dailies, badges, champions,
// levels: { mon: levels grown } }, days counting the ones worked. As the week ends its
// summary goes in the journal, like "Week: 5 days, 640 turns, 9 caught. Dragonair +3 lv".

import { dayKey, endOfDay, partsText, tallyParts } from './journal.js'
import { plural } from './texts.js'

const SUMS = ['turns', 'caught', 'hatched', 'evolved', 'dailies', 'badges', 'champions']
// The mons that grew the most, as many as the summary names
const TOP_GROWN = 3

// The Monday of the week a day keyed like 2026-10-28 falls in, keyed the same
export function weekOf(day) {
  const [year, month, date] = day.split('-').map(Number)
  const at = new Date(year, month - 1, date)
  at.setDate(date - ((at.getDay() + 6) % 7))
  return dayKey(at.getTime())
}

// The week with a finished day added, and the week before it, finished, when the day
// starts a new one. A week broken in the save starts over.
export function withDayWeeked(week, day) {
  const monday = weekOf(day.day)
  const kept = week && typeof week === 'object' && typeof week.week === 'string' ? week : null
  const finished = kept && kept.week !== monday ? kept : null
  const base = kept && !finished ? kept : { week: monday, days: 0, levels: {} }
  const levels = { ...base.levels }
  for (const [name, grown] of Object.entries(day.levels ?? {})) levels[name] = (levels[name] ?? 0) + grown
  return {
    week: {
      ...base,
      days: (base.days ?? 0) + ((day.turns ?? 0) > 0 ? 1 : 0),
      ...Object.fromEntries(SUMS.map((f) => [f, (base[f] ?? 0) + (day[f] ?? 0)])),
      levels,
    },
    finished,
  }
}

// A week's tally as the journal's entry at the end of its Sunday, or null for a week with
// nothing in it
export function weekSummary(week, nameOf) {
  const levels = Object.fromEntries(Object.entries(week.levels ?? {}).sort((a, b) => b[1] - a[1]).slice(0, TOP_GROWN))
  const { counts, grown } = tallyParts({ ...week, levels }, nameOf)
  if (counts.length + grown.length === 0) return null
  const dailies = week.dailies > 0 ? [week.dailies + (week.dailies === 1 ? ' mon of the day' : ' mons of the day')] : []
  const sunday = new Date(endOfDay(week.week))
  sunday.setDate(sunday.getDate() + 6)
  return { at: sunday.getTime(), kind: 'day', text: 'Week: ' + partsText({ counts: [plural(week.days, 'day'), ...counts, ...dailies], grown }) }
}
