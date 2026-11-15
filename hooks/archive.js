// What the mod has counted and would otherwise throw away, kept under archive so a feature
// added later stands on the save's own history instead of counting from the day it arrives:
// every finished year, as the year in review tallies it, every finished month, tallied the
// same way, and marks, the first and last day of the things the save counts without dates, like
// pets and feeds, and reached, the day each Trainer level was first reached. Kept as
// { since, years, months, marks: { [what]: { first, last } }, reached: { [level]: day } },
// oldest first. Three years of months and twenty years are as far back as it goes, so it never
// grows without end; nothing here is shown anywhere yet.

// How many of each a save keeps. A month of full days comes to about 1.2 KB written out, as
// does a year, so this is some 66 KB at the most: the journal's 150 entries are about 22 KB,
// and every backup slot writes all the save's keys into the one file.
export const MONTHS_KEPT = 12 * 3
export const YEARS_KEPT = 20

const DAY = /^\d{4}-\d\d-\d\d$/
const LEVEL = /^[1-9]\d*$/
const isDay = (value) => typeof value === 'string' && DAY.test(value)
// The tallies kept, those broken in the save left out, oldest first and no more than keep
const listed = (saved, field, keep) =>
  (Array.isArray(saved) ? saved : [])
    .filter((tally) => tally && typeof tally === 'object' && (typeof tally[field] === 'string' || typeof tally[field] === 'number'))
    .sort((a, b) => (String(a[field]) < String(b[field]) ? -1 : String(a[field]) > String(b[field]) ? 1 : 0))
    .slice(-keep)

// The archive as saved, made sound
export function archiveOf(saved) {
  const ok = saved && typeof saved === 'object' && !Array.isArray(saved)
  const marks = ok && saved.marks && typeof saved.marks === 'object' && !Array.isArray(saved.marks) ? saved.marks : {}
  return {
    since: ok && isDay(saved.since) ? saved.since : null,
    years: listed(ok ? saved.years : null, 'year', YEARS_KEPT),
    months: listed(ok ? saved.months : null, 'month', MONTHS_KEPT),
    marks: Object.fromEntries(
      Object.entries(marks)
        .filter(([, mark]) => mark && isDay(mark.first) && isDay(mark.last))
        .map(([what, mark]) => [what, { first: mark.first, last: mark.last }]),
    ),
    reached: Object.fromEntries(Object.entries(ok && saved.reached && typeof saved.reached === 'object' ? saved.reached : {}).filter(([level, day]) => LEVEL.test(level) && isDay(day))),
  }
}

// A finished period kept, one of its own key already there replaced, the oldest let go
const withKept = (list, tally, field, keep) => listed([...list.filter((kept) => kept[field] !== tally[field]), tally], field, keep)
export const withYearKept = (archive, year) => ({ ...archive, years: withKept(archive.years, year, 'year', YEARS_KEPT) })
export const withMonthKept = (archive, month) => ({ ...archive, months: withKept(archive.months, month, 'month', MONTHS_KEPT) })

// The day a Trainer level was reached, kept as it was the first time: a save read again, or
// a level reached once more after a restore, never moves it
export const withReached = (archive, level, day) => (archive.reached[level] ? archive : { ...archive, reached: { ...archive.reached, [level]: day } })

// A thing the save counts without dates, marked on the day it happened: its first day kept for
// good, its last day moved on
export const withMark = (archive, what, day) => ({
  ...archive,
  marks: { ...archive.marks, [what]: { first: archive.marks[what]?.first ?? day, last: day } },
})
