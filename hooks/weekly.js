// The week's tally, kept in the store from its Monday while it lasts, each finished day's
// tally added as the day ends: { week, days, turns, caught, hatched, evolved, dailies, badges, champions,
// levels: { mon: levels grown }, together: { mon: ms spent with you } }, days counting the
// ones worked. As the week ends its summary goes in the journal, like "Week: 5 days, 640
// turns, 9 caught. Dragonair +3 lv. Mon of the week: Dragonair, 12 h".

import { counted, endOfDay, partsText, tallyParts } from './journal.js'
import { hours } from './texts.js'
import { t } from './i18n.js'
import { dayKey } from './dates.js'

const SUMS = ['turns', 'caught', 'hatched', 'evolved', 'dailies', 'badges', 'champions']
// The mons that grew the most, as many as the summary names
const TOP_GROWN = 3
// The least time with you that makes a mon the mon of the week
const MON_OF_WEEK_MS = 60000

// The Monday of the week a day keyed like 2026-10-28 falls in, keyed the same
export function weekOf(day) {
  const [year, month, date] = day.split('-').map(Number)
  const at = new Date(year, month - 1, date)
  at.setDate(date - ((at.getDay() + 6) % 7))
  return dayKey(at.getTime())
}
// The week's Monday at midnight in local time, the week as weekOf keys it
export const mondayOf = (ms) => {
  const [year, month, date] = weekOf(dayKey(ms)).split('-').map(Number)
  return new Date(year, month - 1, date).getTime()
}

// The week with a finished day added, and the week before it, finished, when the day
// starts a new one. A week broken in the save starts over.
export function withDayWeeked(week, day) {
  const monday = weekOf(day.day)
  const kept = week && typeof week === 'object' && typeof week.week === 'string' ? week : null
  const finished = kept && kept.week !== monday ? kept : null
  const base = kept && !finished ? kept : { week: monday, days: 0, levels: {} }
  return {
    week: {
      ...base,
      days: (base.days ?? 0) + ((day.turns ?? 0) > 0 ? 1 : 0),
      ...Object.fromEntries(SUMS.map((f) => [f, (base[f] ?? 0) + (day[f] ?? 0)])),
      levels: summed(base.levels, day.levels),
      together: summed(base.together, day.together),
    },
    finished,
  }
}

// Two maps of counts by name added up, one broken in the save left out
function summed(base, day) {
  const sums = { ...base }
  for (const [name, count] of Object.entries(day ?? {})) if (Number.isFinite(count)) sums[name] = (Number.isFinite(sums[name]) ? sums[name] : 0) + count
  return sums
}

// The mon you spent the most time with in a week, like "Mon of the week: Dragonair, 12 h"
function monOfWeek(week, nameOf) {
  const [top] = Object.entries(week.together ?? {}).filter(([, ms]) => Number.isFinite(ms)).sort((a, b) => b[1] - a[1])
  return top && top[1] >= MON_OF_WEEK_MS ? t('Mon of the week: {mon}, {time}', { mon: nameOf(top[0]), time: hours(top[1]) }) : null
}

// A week's tally as the journal's entry at the end of its Sunday, or null for a week with
// nothing in it. Cozy mode leaves the mon of the week out.
export function weekSummary(week, nameOf, cozy = false) {
  const levels = Object.fromEntries(Object.entries(week.levels ?? {}).sort((a, b) => b[1] - a[1]).slice(0, TOP_GROWN))
  const { counts, grown } = tallyParts({ ...week, levels }, nameOf)
  if (counts.length + grown.length === 0) return null
  const dailies = week.dailies > 0 ? [t(week.dailies === 1 ? '{n} mon of the day' : '{n} mons of the day', { n: week.dailies })] : []
  const sunday = new Date(endOfDay(week.week))
  sunday.setDate(sunday.getDate() + 6)
  const text = t('Week: {parts}', { parts: partsText({ counts: [counted(week.days, 'day'), ...counts, ...dailies], grown }) })
  const top = cozy ? null : monOfWeek(week, nameOf)
  return { at: sunday.getTime(), kind: 'day', text: top ? text + '. ' + top : text }
}
