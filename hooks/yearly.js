import { isCaught } from './dex.js'
import { displayName } from './names.js'
import { toolLabel } from './stories.js'
import { hours, shortDate } from './texts.js'
import { counted } from './journal.js'
import { t } from './i18n.js'
import { withWorkday } from './workdays.js'

// The year in review: each finished day's tally, as journal.js keeps it, folded into the
// year's, kept in the store as 'year', and the year before as 'lastYear' once a new one
// starts. Counting began with this feature, so a year's tally says since when; the catches
// before that are read from the Pokédex.

// A year's tally: since, the day counting began, and days, the days with a turn, beside the
// day tally's own fields summed and its maps merged; bestDay, the day of the most turns; and
// streak, the days of work in a row as workdays.js counts them, the best run, the current
// one, and its last day
const MAP_FIELDS = ['levels', 'tools', 'projects', 'specials']
const COUNT_FIELDS = ['turns', 'workMs', 'caught', 'shiny', 'hatched', 'evolved', 'rains', 'bugsFixed']
// How many tools and projects a year keeps, the most used
const MAP_KEEP = 30

const yearOfDay = (day) => Number(day.slice(0, 4))
const emptyYear = (year, since) => ({
  year, since, days: 0, ...Object.fromEntries(COUNT_FIELDS.map((f) => [f, 0])), ...Object.fromEntries(MAP_FIELDS.map((f) => [f, {}])),
  bestDay: null, streak: { best: 0, run: 0, last: null },
})

const merged = (a = {}, b = {}) => {
  const all = { ...a }
  for (const [k, n] of Object.entries(b)) all[k] = (all[k] ?? 0) + n
  return Object.fromEntries(Object.entries(all).sort((x, y) => y[1] - x[1]).slice(0, MAP_KEEP))
}

// The year's tally with a finished day folded in. A day of a later year starts that year's
// tally, and the one it ends comes back as finished.
export function withDayFolded(year, day) {
  const dayYear = yearOfDay(day.day)
  const finished = year && year.year !== dayYear ? year : null
  const base = year && !finished ? year : emptyYear(dayYear, day.day)
  const worked = (day.turns ?? 0) > 0
  const tally = {
    ...base,
    days: base.days + (worked ? 1 : 0),
    ...Object.fromEntries(COUNT_FIELDS.map((f) => [f, (base[f] ?? 0) + (day[f] ?? 0)])),
    ...Object.fromEntries(MAP_FIELDS.map((f) => [f, merged(base[f], day[f])])),
    bestDay: worked && (day.turns > (base.bestDay?.turns ?? 0)) ? { day: day.day, turns: day.turns } : base.bestDay,
    streak: worked ? withWorkday(base.streak, day.day) : base.streak,
  }
  return { year: tally, finished }
}

// A year's tally to start counting on the day since: the catches of that year before since
// the Pokédex tells, every catch of a mon first caught then if none came later, else its
// first, the shinies first caught then, and the special mons whose story it keeps. The
// catches from since on come with the days' tallies. A year after one counted, as lastYear,
// is counted from its first day, whenever its first tally comes.
export function seededYear(dex, yearNumber, firstDay, lastYear = null) {
  const since = lastYear?.year === yearNumber - 1 ? yearNumber + '-01-01' : firstDay
  const [y, m, d] = since.split('-').map(Number)
  const before = (at) => typeof at === 'number' && new Date(at).getFullYear() === yearNumber && at < new Date(y, m - 1, d).getTime()
  const entries = Object.entries(dex && typeof dex === 'object' ? dex : {}).filter(([, e]) => isCaught(e))
  const first = entries.filter(([, e]) => before(e.caught))
  const again = entries.filter(([, e]) => !before(e.caught) && e.caught < e.lastCaught && before(e.lastCaught))
  const year = emptyYear(yearNumber, since)
  year.caught = first.reduce((sum, [, e]) => sum + (e.lastCaught === undefined || before(e.lastCaught) ? (e.catches ?? 1) : 1), 0) + again.length
  year.shiny = first.filter(([, e]) => e.shiny).length
  year.specials = Object.fromEntries(first.filter(([, e]) => typeof e.story === 'string').map(([key]) => [key, 1]))
  return year
}

// The year yearNumber as far as it's counted: its tally with today's folded in while today
// is in it, or the last year's. Null for a year with nothing kept.
export function yearView(save, yearNumber) {
  const kept = [save.year, save.lastYear].find((y) => y && typeof y === 'object' && y.year === yearNumber) ?? null
  const day = save.day && typeof save.day === 'object' && typeof save.day.day === 'string' ? save.day : null
  if (!day || yearOfDay(day.day) !== yearNumber) return kept
  return withDayFolded(kept ?? seededYear(save.dex, yearNumber, day.day, save.lastYear), day).year
}

// The mons first caught in yearNumber, in Pokédex order, as the Pokédex has them
export const newSpecies = (dex, yearNumber) =>
  Object.entries(dex && typeof dex === 'object' ? dex : {})
    .filter(([, e]) => isCaught(e) && new Date(e.caught).getFullYear() === yearNumber)
    .map(([key]) => key)

const top = (map, n = 3) => Object.entries(map ?? {}).sort((a, b) => b[1] - a[1]).slice(0, n)
const dayText = (day) => shortDate(day.slice(5).split('-').map(Number))
const sinceText = (view) => (view.since.endsWith('-01-01') ? '' : t(' (counted since {date})', { date: dayText(view.since) }))

// The mon that grew the most levels in the year, with how many, or null
export function favoriteOf(view) {
  const [best] = top(view.levels, 1)
  return best ? { name: best[0], levels: best[1] } : null
}

// The year's facts, each in words or null with nothing to tell, for the rows below. nameOf
// names a mon of the box, its nickname if it has one.
function yearFacts(view, dex, nameOf) {
  const fresh = newSpecies(dex, view.year).length
  const favorite = favoriteOf(view)
  return {
    fresh: fresh > 0 ? t('{n} new species', { n: fresh }) : null,
    favorite: favorite ? nameOf(favorite.name) + ', +' + counted(favorite.levels, 'level') : null,
    turns: t('{turns} over {days}', { turns: counted(view.turns, 'turn'), days: counted(view.days, 'day') }),
    hours: t('{time} with Claude', { time: hours(view.workMs) }),
    streak: view.streak.best > 0 ? t('{days} in a row', { days: counted(view.streak.best, 'day') }) : null,
    busiest: view.bestDay ? dayText(view.bestDay.day) + ', ' + counted(view.bestDay.turns, 'turn') : null,
    tools: top(view.tools).map(([tool, n]) => toolLabel(tool).short + ' ' + n.toLocaleString('en-US')).join(' · ') || null,
    projects: top(view.projects).map(([name, n]) => name + ' ' + n).join(' · ') || null,
    specials: Object.keys(view.specials ?? {}).map(displayName).join(', ') || null,
    weather: [counted(view.rains, 'rain'), view.bugsFixed > 0 && t(view.bugsFixed === 1 ? '{n} Bug fixed' : '{n} Bugs fixed', { n: view.bugsFixed })].filter(Boolean).join(', '),
  }
}

// The year's rows, label and value, for /pokemon year and its pane
export function yearRows(view, dex, nameOf) {
  const f = yearFacts(view, dex, nameOf)
  return [
    ['Mons', [t('{n} caught', { n: view.caught }), f.fresh, view.shiny > 0 && t('{n} shiny', { n: view.shiny }), view.hatched > 0 && t('{n} hatched', { n: view.hatched }), view.evolved > 0 && counted(view.evolved, 'evolution')].filter(Boolean).join(', ')],
    f.favorite && ['Favorite', f.favorite],
    ['Work', f.turns + ', ' + f.hours],
    f.streak && ['Streak', f.streak + (f.busiest ? t('; busiest {day}', { day: f.busiest }) : '')],
    f.tools && ['Tools', f.tools],
    f.projects && ['Projects', f.projects],
    f.specials && ['Specials', f.specials],
    ['Weather', f.weather],
  ].filter(Boolean)
}

// The year's rows in two groups, its mons and its work, a fact a row, for the Trainer Card,
// which is made to be shared, so the projects worked on stay off it
export function yearGroups(view, dex, nameOf) {
  const f = yearFacts(view, dex, nameOf)
  const rows = (pairs) => pairs.filter(([, value]) => value)
  return [
    ['Mons', rows([['Caught', [view.caught, f.fresh].filter(Boolean).join(', ')], ['Shiny', view.shiny], ['Hatched', view.hatched], ['Evolved', view.evolved], ['Favorite', f.favorite], ['Specials', f.specials]])],
    ['Work', rows([['Turns', f.turns], ['Time', f.hours], ['Streak', f.streak], ['Busiest', f.busiest], ['Tools', f.tools], ['Weather', f.weather]])],
  ]
}

// The year's rows as lines, each label padded to the longest in the language picked and two
// more, for /pokemon year and its pane
export function yearLines(view, dex, nameOf) {
  const rows = yearRows(view, dex, nameOf).map(([label, value]) => [t(label), value])
  const width = Math.max(...rows.map(([label]) => label.length)) + 2
  return rows.map(([label, value]) => label.padEnd(width) + value)
}

export const yearTitle = (view) => t('{year} in review', { year: view.year }) + sinceText(view)

// /pokemon year's answer
export function yearText(view, dex, nameOf) {
  if (!view) return t('Nothing counted for this year yet. Finish a turn to start.')
  return [yearTitle(view) + ':', ...yearLines(view, dex, nameOf).map((line) => '  ' + line)].join('\n')
}

// The journal's entry as a year ends, at its last second, like "2026 in review: 120 caught,
// 30 new species. 2,400 turns over 200 days. Favorite: Gengar"
export function yearSummary(view, dex, nameOf) {
  const rows = Object.fromEntries(yearRows(view, dex, nameOf))
  const text = [rows.Mons, rows.Work, rows.Favorite && t('Favorite: {mon}', { mon: rows.Favorite })].filter(Boolean).join('. ')
  return { at: new Date(view.year, 11, 31, 23, 59, 59).getTime(), kind: 'year', text: t('{year} in review: {text}', { year: view.year, text }) }
}
