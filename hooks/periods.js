import { withWorkday } from './workdays.js'

// Things kept by the period they fall in: a whole number from a period's key, so every session
// picks the same thing for the same week or month with nothing saved; and a finished day folded
// into the tally of its period, which the year in review and the months kept both count with,
// the same fields either way.

// Each caller gives its own seed, so two picks from one period never fall together.
export const hashBy = (period, seed) => [...period].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) % 100003, seed)

// A day keyed like 2026-11-13 as the year it falls in, or as its month
export const yearOfDay = (day) => Number(day.slice(0, 4))
export const monthOfDay = (day) => day.slice(0, 7)

// A period's tally: since, the day counting began, and days, the days with a turn, beside the
// day tally's own fields summed and its maps merged; bestDay, the day of the most turns; and
// streak, the days of work in a row as workdays.js counts them, the best run, the current one,
// and its last day. together, places, hours and kinds are kept for the save's own history: how
// long each mon was with you, where you walked, which hours of the day and which days of the
// week you worked, and what the journal wrote about, which it keeps only its last JOURNAL_MAX
// entries of.
// Shared with journal.js, whose withTally adds into these as maps rather than counts
export const MAP_FIELDS = ['levels', 'tools', 'projects', 'specials', 'together', 'places', 'hours', 'weekdays', 'calls', 'ends', 'models', 'efforts', 'kinds']
// A day's moments, by name, like { 'new:haunter': 1 }, are the day's alone, for the mon's diary: no
// period folds them in
export const DAY_MAPS = ['moments']
const COUNT_FIELDS = ['turns', 'workMs', 'tokensIn', 'tokensOut', 'tokensCache', 'tokensCacheWrite', 'caught', 'shiny', 'hatched', 'evolved', 'rains', 'bugsFixed', 'battlesWon', 'battlesLost']
// The bests of a run, which a day keeps as the highest it reached and a period as the highest of
// its days, never added up: the longest work without a failed call, the most calls in a row that
// went through, and the most that failed in a row
export const MAX_FIELDS = ['bestCleanMs', 'bestOkRun', 'bestFailRun']
// How many tools and projects a tally keeps, the most used
const MAP_KEEP = 30

export const emptyTally = (field, key, since) => ({
  [field]: key, since, days: 0, ...Object.fromEntries(COUNT_FIELDS.map((f) => [f, 0])), ...Object.fromEntries(MAX_FIELDS.map((f) => [f, 0])), ...Object.fromEntries(MAP_FIELDS.map((f) => [f, {}])),
  bestDay: null, streak: { best: 0, run: 0, last: null },
})

export const merged = (a = {}, b = {}) => {
  const all = { ...a }
  for (const [k, n] of Object.entries(b)) all[k] = (all[k] ?? 0) + n
  return Object.fromEntries(Object.entries(all).sort((x, y) => y[1] - x[1]).slice(0, MAP_KEEP))
}

// The tally with a finished day folded in, field naming the period it keeps and keyOf reading
// that period from a day. A day of a later period starts that period's tally, and the one it
// ends comes back as finished. A tally broken in the save starts over.
export function withDayFolded(kept, day, field = 'year', keyOf = yearOfDay) {
  const key = keyOf(day.day)
  const sound = kept && typeof kept === 'object' && kept[field] !== undefined ? kept : null
  const finished = sound && sound[field] !== key ? sound : null
  const base = sound && !finished ? sound : emptyTally(field, key, day.day)
  const worked = (day.turns ?? 0) > 0
  const tally = {
    ...base,
    days: base.days + (worked ? 1 : 0),
    ...Object.fromEntries(COUNT_FIELDS.map((f) => [f, (base[f] ?? 0) + (day[f] ?? 0)])),
    ...Object.fromEntries(MAP_FIELDS.map((f) => [f, merged(base[f], day[f])])),
    ...Object.fromEntries(MAX_FIELDS.map((f) => [f, Math.max(Number(base[f]) || 0, Number(day[f]) || 0)])),
    bestDay: worked && day.turns > (base.bestDay?.turns ?? 0) ? { day: day.day, turns: day.turns } : base.bestDay,
    streak: worked ? withWorkday(base.streak, day.day) : base.streak,
  }
  return { tally, finished }
}
