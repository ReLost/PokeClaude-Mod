import { DEX, isCaught } from './dex.js'
import { displayName } from './names.js'
import { pagesWithin } from './pages.js'
import { ROUTES } from './routes.js'
import { pad2, shortDate } from './texts.js'
import { MAP_FIELDS, MAX_FIELDS } from './periods.js'
import { t } from './i18n.js'

// The journal: what happened to your mons, kept in the store, oldest first, JOURNAL_MAX
// entries at most. Each entry is { at, kind, text, mon? }, mon the one to picture by it.

export const JOURNAL_MAX = 150

// Each kind's icon, beside the time in the pane and the command's list
const JOURNAL_ICONS = {
  egg: '🥚', hatch: '🐣', catch: '◓', shiny: '✨', level: '🔼', evolve: '🌀', friend: '💗', unlock: '🏅',
  bug: '🐛', wild: '🌿', fled: '💨', rested: '😴', faint: '💫', runaway: '🏃', lost: '🕯️', item: '🎒', day: '📅', event: '🎉', moon: '🌕', year: '🏆', quest: '📜', tm: '💿', garden: '🌱', gym: '🏟', trade: '🔁', ribbon: '🎀', errand: '💬', gift: '🤝', trainer: '⚔️', buddy: '☆', oak: '👴', letter: '✉️',
}

// The journal pane's filters, by the kinds each shows, All showing every entry
export const JOURNAL_FILTERS = {
  All: null,
  Eggs: ['egg', 'hatch'],
  Catches: ['catch', 'shiny', 'wild', 'fled', 'bug', 'event', 'moon', 'trade', 'gift'],
  Growth: ['level', 'evolve', 'friend', 'rested', 'faint', 'runaway', 'lost', 'tm', 'ribbon', 'buddy'],
  Unlocks: ['unlock', 'item', 'quest', 'garden', 'gym', 'errand', 'trainer'],
  Days: ['day', 'year'],
  Letters: ['letter'],
  Oak: ['oak'],
}
export const filteredJournal = (journal, filter) => (JOURNAL_FILTERS[filter] ? journal.filter((e) => JOURNAL_FILTERS[filter].includes(e.kind)) : journal)

// The saved journal's entries, leaving out any that aren't one
export const journalOf = (saved) => (Array.isArray(saved) ? saved.filter((e) => e && typeof e.at === 'number' && typeof e.text === 'string') : [])

// The journal with entry in its place by time, as a day's summary comes after the day
export const withEntry = (journal, entry) => [...journal, entry].toSorted((a, b) => a.at - b.at).slice(-JOURNAL_MAX)

// A journal for a save from before it, from the Pokédex: each species' first catch
export function seededJournal(dex) {
  return DEX.filter((key) => isCaught(dex[key]))
    .map((key) => ({ at: dex[key].caught, kind: dex[key].shiny ? 'shiny' : 'catch', text: t(dex[key].shiny ? 'Caught a shiny {mon}' : 'Caught a wild {mon}', { mon: displayName(key) }), mon: key }))
    .sort((a, b) => a.at - b.at)
    .slice(-JOURNAL_MAX)
}

const clockTime = (at) => pad2(new Date(at).getHours()) + ':' + pad2(new Date(at).getMinutes())
const dayStart = (at) => new Date(at).setHours(0, 0, 0, 0)

// Today, Yesterday, or the date, as of now
function dayLabel(at, now) {
  const days = Math.round((dayStart(now) - dayStart(at)) / (24 * 60 * 60 * 1000))
  if (days === 0) return t('Today')
  if (days === 1) return t('Yesterday')
  const date = new Date(at)
  return shortDate([date.getMonth() + 1, date.getDate()]) + (date.getFullYear() === new Date(now).getFullYear() ? '' : ', ' + date.getFullYear())
}

// The entries newest first under the day each fell on, each with its time and icon
export function journalDays(entries, now) {
  const days = []
  for (const entry of entries.toReversed()) {
    const day = dayLabel(entry.at, now)
    if (days.at(-1)?.day !== day) days.push({ day, entries: [] })
    days.at(-1).entries.push({ ...entry, time: clockTime(entry.at), icon: JOURNAL_ICONS[entry.kind] ?? '•' })
  }
  return days
}

// The day's tally, kept in the store while the day lasts: { day, turns, caught, hatched,
// evolved, levels: { mon: levels grown } } and for the year in review, as yearly.js folds
// it, workMs, shiny, rains, bugsFixed, and maps of tools, projects, and specials counted by
// name, and for the week's, together: { mon: ms spent with you }, and places: { index of a
// route's place: turns there }. Day like 2026-10-28 in local time.
export const dayKey = (at) => new Date(at).getFullYear() + '-' + pad2(new Date(at).getMonth() + 1) + '-' + pad2(new Date(at).getDate())
export const tallyFor = (saved, at) =>
  saved && typeof saved === 'object' && saved.day === dayKey(at) ? saved : { day: dayKey(at), turns: 0, caught: 0, hatched: 0, evolved: 0, levels: {} }
// Not counts but marks of the day: when its work began, the earliest of them, and when it last
// went on, the latest, whatever order the turns of several sessions settle in. The day's span,
// from the one to the other, is worked out as the day folds.
const FIRST_FIELD = 'firstAt'
const LAST_FIELD = 'lastAt'
export const withTally = (tally, field, name, count) =>
  field === FIRST_FIELD
    ? { ...tally, [field]: Number.isFinite(tally[field]) ? Math.min(tally[field], count) : count }
    : field === LAST_FIELD
      ? { ...tally, [field]: Number.isFinite(tally[field]) ? Math.max(tally[field], count) : count }
      : MAX_FIELDS.includes(field)
        ? { ...tally, [field]: Math.max(Number(tally[field]) || 0, Number(count) || 0) }
      : MAP_FIELDS.includes(field)
        ? { ...tally, [field]: { ...tally[field], [name]: (tally[field]?.[name] ?? 0) + count } }
        : { ...tally, [field]: (tally[field] ?? 0) + count }

// A count and its word in the language picked, like "1 turn" or "3 turns", as texts.js's plural
export const counted = (n, word) => t('{n} ' + word + (n === 1 ? '' : 's'), { n })

// A tally in words, its counts like "120 turns", "3 caught" and its levels like
// "Dragonair +2 lv", as the day's and the week's summaries put it
export function tallyParts(tally, nameOf) {
  const counts = [
    tally.turns > 0 && counted(tally.turns, 'turn'),
    tally.caught > 0 && t('{n} caught', { n: tally.caught }),
    tally.hatched > 0 && t('{n} hatched', { n: tally.hatched }),
    tally.evolved > 0 && counted(tally.evolved, 'evolution'),
    tally.badges > 0 && counted(tally.badges, 'badge'),
    tally.champions > 0 && '🏆 Hall of Fame' + (tally.champions > 1 ? ' ×' + tally.champions : ''),
  ].filter(Boolean)
  const grown = Object.entries(tally.levels ?? {}).map(([name, levels]) => t('{mon} +{n} lv', { mon: nameOf(name), n: levels }))
  return { counts, grown }
}
// The parts as one line, like "120 turns, 3 caught. Dragonair +2 lv"
export const partsText = ({ counts, grown }) => [counts.join(', '), grown.join(', ')].filter(Boolean).join('. ')

// The last moment of a day keyed like 2026-10-28, when its summary is written
export function endOfDay(day) {
  const [year, month, date] = day.split('-').map(Number)
  return new Date(year, month - 1, date, 23, 59, 59).getTime()
}

// A day's tally as the journal's entry at the end of that day, like "Day at 🌲 Viridian
// Forest: 120 turns, 3 caught, 1 hatched. Dragonair +2 lv", or null for a day with nothing in it
export function daySummary(tally, nameOf) {
  const parts = tallyParts(tally, nameOf)
  if (parts.counts.length + parts.grown.length === 0) return null
  const place = dayPlace(tally)
  return { at: endOfDay(tally.day), kind: 'day', text: place ? t('Day at {place}: {parts}', { place: place.icon + ' ' + place.name, parts: partsText(parts) }) : t('Day: {parts}', { parts: partsText(parts) }) }
}

// The place of the routes a day was worked at the most, or null
function dayPlace(tally) {
  const [top] = Object.entries(tally.places ?? {}).filter(([i, turns]) => ROUTES[i] && Number.isFinite(turns)).sort((a, b) => b[1] - a[1])
  return top ? ROUTES[top[0]] : null
}

// /pokemon journal's answer: the latest count entries, by day
export function journalText(journal, now, count = 20) {
  if (journal.length === 0) return t('Your journal is empty. What happens to your mons shows up here.')
  const shown = journal.slice(-count)
  const lines = journalDays(shown, now).flatMap(({ day, entries }) => [day + ':', ...entries.map((e) => '  ' + e.time + ' ' + e.icon + ' ' + e.text)])
  const older = journal.length > shown.length ? [t('…and {n} older entries.', { n: journal.length - shown.length })] : []
  return [t('Journal, latest first:'), ...lines, ...older].join('\n')
}

// The pane's rows for a page's frame (its count, the arrows, and the gaps), and for an
// entry with its day's line shared out among a few
const AROUND_ENTRIES_ROWS = 6
const ENTRY_ROWS = 3

// The journal pane's page: newest first, as many entries as rows fit and their pictures'
// characters within budget, with the page count. page past the last is the last.
export function journalPage(journal, rows, page, sizeOf, budget) {
  const fit = Math.max(1, Math.floor((rows - AROUND_ENTRIES_ROWS) / ENTRY_ROWS))
  const pages = pagesWithin(journal.toReversed(), fit, sizeOf, budget)
  const at = Math.min(Math.max(0, page), pages.length - 1)
  return { page: at, pages: pages.length, entries: pages[at].toReversed() }
}
