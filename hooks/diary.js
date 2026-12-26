// The mon's diary, from 1.6.0: a page for each day of work, written by the mon most on show that
// day, in its own voice (diarywords.js), as the day's tally is folded. Its facts are the tally's
// counts and its moments, a map kept for the day alone, like { 'lead:doduo': 114, 'new:haunter': 1,
// 'play:hide:gengar:doduo': 1, 'lost:Misty': 1 }. A page never tells of a project's name or a prompt.
// Saved as { written, pages }: the pages written ever, which turns the lines so days alike still
// read differently, and the last DIARY_MAX of them, oldest first, each { day, mon, place, night, lines,
// sign, drawn }, its words in the language they were written in, as the Journal's are.

import { longDay } from './dates.js'
import { dexKey } from './dex.js'
import { GAMES, lineFor } from './diarywords.js'
import { baseOf } from './egg.js'
import { babyOf, preEvolutionOf } from './evolutions.js'
import { counted } from './journal.js'
import { t } from './i18n.js'
import { displayName } from './names.js'
import { nameOf } from './records.js'
import { placeOfKey } from './routes.js'
import { S } from './state.js'
import { MON_TYPES } from './types.js'

export const DIARY_MAX = 90
export const DIARY_TITLE = "The mon's diary"
export const NO_PAGES = "No pages yet. The mon most on show on a day of work writes about it, and the page is here once the next day's work begins."

// The journal's kinds of entry that are a moment for the diary, when they have a mon
export const MOMENT_KINDS = ['shiny', 'hatch', 'evolve', 'faint']

// The diary as saved, made sound
const DAY = /^\d{4}-\d{2}-\d{2}$/
const isPage = (page) =>
  page && DAY.test(page.day) && typeof page.mon === 'string' && (page.place === null || typeof page.place === 'string') && Array.isArray(page.lines) && page.lines.every((line) => typeof line === 'string') && typeof page.sign === 'string' && Array.isArray(page.drawn)
export function diaryOf(saved) {
  const pages = Array.isArray(saved?.pages) ? saved.pages.filter(isPage) : []
  return { written: Number.isInteger(saved?.written) && saved.written >= 0 ? saved.written : pages.length, pages }
}

// A day's moments of one sort, as the names after it, the most counted first
const momentsOf = (tally, what) =>
  Object.entries(tally.moments ?? {})
    .filter(([key]) => key.startsWith(what + ':'))
    .toSorted((a, b) => b[1] - a[1])
    .map(([key, n]) => [key.slice(what.length + 1), n])
const namesOf = (tally, what) => momentsOf(tally, what).map(([name]) => name)

// What a mon evolves from, gen 2's babies too, and the first of its family, a baby where it has one
const beforeOf = (mon) => preEvolutionOf(mon) ?? babyOf(dexKey(mon))
const familyOf = (mon) => babyOf(baseOf(mon)) ?? baseOf(mon)

// Whether a mon is the writer, as it is or as it was before it evolved that day: a mon doesn't tell of
// itself as another
function selfOf(tally, writer) {
  const evolved = namesOf(tally, 'evolve').map(dexKey)
  const kinds = [dexKey(writer)]
  while (evolved.includes(kinds.at(-1)) && beforeOf(kinds.at(-1))) kinds.push(beforeOf(kinds.at(-1)))
  return (mon) => kinds.includes(dexKey(mon))
}

// The day's turns answered with the writer on show, or all of them for a day counted before 1.6.0
const turnsOf = (tally, writer) => momentsOf(tally, 'lead').reduce((sum, [mon, n]) => sum + (selfOf(tally, writer)(mon) ? n : 0), 0) || tally.turns

// The mons that joined the Box, but one told of already as out of an Egg or shiny
const joinedOf = (tally) => {
  const told = [...namesOf(tally, 'hatch'), ...namesOf(tally, 'shiny')]
  return namesOf(tally, 'new').filter((mon) => !told.includes(mon))
}

// The day's writer: the mon on show for the most turns, one that evolved along the way as what it
// became; for a day counted before 1.6.0, the one that worked the longest, the mon on show now
// before its buddies. Null for a day with none.
export function writerOf(tally) {
  const leads = new Map()
  const evolved = namesOf(tally, 'evolve')
  const grownInto = (mon) => {
    const into = evolved.find((next) => beforeOf(next) === dexKey(mon))
    return into ? grownInto(into) : mon
  }
  for (const [mon, n] of momentsOf(tally, 'lead')) leads.set(grownInto(mon), (leads.get(grownInto(mon)) ?? 0) + n)
  const together = Object.entries(tally.together ?? {}).toSorted((a, b) => b[1] - a[1] || Number(b[0] === S.mon) - Number(a[0] === S.mon))
  const [most] = [...leads].toSorted((a, b) => b[1] - a[1]).concat(together).filter(([mon]) => Object.hasOwn(MON_TYPES, dexKey(mon)))
  return most ? most[0] : null
}

// What a day may be written about, the rare first: each topic of diarywords.js with its words, or
// null when the day had none of it, and with, the other mon it is about. Each is asked of the day and
// of the writer: its name, and isMe, whether a mon is itself.
const CAUGHT_MANY = 5
const about = (mon) => (mon ? { mon: nameOf(mon), with: mon } : null)
const first = (mons, fits) => about(mons.find(fits))
const RARE = {
  // Kanto's or Johto's League, or the Orange League's trophy from Drake
  champion: (day) => (day.champions > 0 || namesOf(day, 'title').length > 0 ? {} : null),
  evolve: (day, { writer }) => (namesOf(day, 'evolve').includes(writer) ? { into: displayName(writer) } : null),
  badge: (day) => (namesOf(day, 'badge')[0] ? { leader: namesOf(day, 'badge')[0] } : null),
  shiny: (day, { isMe }) => first(namesOf(day, 'shiny'), (mon) => !isMe(mon)),
  // One beaten the same day is only beaten
  lost: (day) => {
    const beaten = ['badge', 'title', 'beat'].flatMap((what) => namesOf(day, what))
    const leader = namesOf(day, 'lost').find((name) => !beaten.includes(name))
    return leader ? { leader } : null
  },
  kin: (day, { writer, isMe }) => first(joinedOf(day), (mon) => !isMe(mon) && familyOf(mon) === familyOf(writer)),
  hatch: (day, { isMe }) => first(namesOf(day, 'hatch'), (mon) => !isMe(mon) && !namesOf(day, 'shiny').includes(mon)),
  evolved: (day, { isMe }) => first(namesOf(day, 'evolve'), (mon) => !isMe(mon)),
  new: (day, { writer, isMe }) => first(joinedOf(day), (mon) => !isMe(mon) && familyOf(mon) !== familyOf(writer)),
  faint: (day, { isMe }) => (namesOf(day, 'faint').some(isMe) ? {} : null),
}
const EVERYDAY = {
  grew: (day, { isMe }) => {
    const levels = Object.entries(day.levels ?? {}).reduce((sum, [mon, n]) => sum + (isMe(mon) ? n : 0), 0)
    return levels > 0 ? { levels: counted(levels, 'level') } : null
  },
  // A game kept as its name, the buddy, and the mon on show that played it
  play: (day, { isMe }) => {
    const [game, mon] = namesOf(day, 'play').map((key) => key.split(':')).find(([key, , lead]) => Object.hasOwn(GAMES, key) && isMe(lead)) ?? []
    return game ? { ...about(mon), game } : null
  },
  night: (day) => (['00', '01', '02', '03', '04'].some((hour) => day.hours?.[hour] > 0) ? {} : null),
  bugs: (day) => (day.bugsFixed > 0 ? {} : null),
  caught: (day) => (day.caught >= CAUGHT_MANY ? { caught: t('{n} caught', { n: day.caught }) } : null),
}
const TOPICS_AT_MOST = 3

// The topics of a day's page: its rare ones, then those of any day, which take turns as pages are
// written, so a day like the last still reads differently
function topicsOf(day, writer, written) {
  const self = { writer, isMe: selfOf(day, writer) }
  const found = (topics) => Object.entries(topics).map(([topic, find]) => [topic, find(day, self)]).filter(([, vars]) => vars)
  const common = found(EVERYDAY)
  const from = common.length > 0 ? written % common.length : 0
  return [...found(RARE), ...common.slice(from), ...common.slice(0, from)].slice(0, TOPICS_AT_MOST)
}

// A topic's line for this page, in the language picked. How a page ends is a turn ahead of how it
// begins, so a kind's own words come in one or the other.
function lineOf(writer, topic, vars, written) {
  const line = t(lineFor(dexKey(writer), topic, topic === 'close' ? written + 1 : written), vars)
  return vars.game ? t(GAMES[vars.game], vars) + ' ' + line : line
}

// Whether most of a day's turns were answered in the dark, from 20:00 to 6:00
function darkDay(tally) {
  const hours = Object.entries(tally.hours ?? {})
  const turnsIn = (some) => some.reduce((sum, [, n]) => sum + n, 0)
  return turnsIn(hours.filter(([hour]) => Number(hour) >= 20 || Number(hour) < 6)) * 2 > turnsIn(hours)
}

// The key of the place a day was worked at the most, or null
const placeKeyOf = (tally) =>
  Object.entries(tally.places ?? {})
    .filter(([key]) => placeOfKey(key))
    .toSorted((a, b) => b[1] - a[1])[0]?.[0] ?? null

// A finished day's page, after so many written, or null for a day without a turn or a mon. How it
// begins, where it was while there is room for it, up to three things that happened, and how it ends.
export function pageOf(tally, written) {
  const writer = (tally.turns ?? 0) > 0 ? writerOf(tally) : null
  if (!writer) return null
  const topics = topicsOf(tally, writer, written)
  const place = placeKeyOf(tally)
  const words = [
    ['open', {}],
    ...(place && topics.length < TOPICS_AT_MOST ? [['place', { place: placeOfKey(place).name }]] : []),
    ...topics,
    ['close', { turns: counted(turnsOf(tally, writer), 'turn') }],
  ]
  const name = nameOf(writer)
  return {
    day: tally.day,
    mon: writer,
    place,
    night: darkDay(tally),
    lines: words.map(([topic, vars]) => lineOf(writer, topic, vars, written)),
    sign: t(lineFor(dexKey(writer), 'sign', written) ?? '{name}', { name }),
    drawn: [writer, ...topics.map(([, vars]) => vars.with).filter(Boolean).slice(0, 1)],
  }
}

// The diary with a finished day's page added, or null when that day has none, is written already, or
// comes before the newest page, as a day of a backup put back does
export function withPage(diary, tally) {
  const page = diary.pages.at(-1)?.day >= tally.day ? null : pageOf(tally, diary.written)
  return page && { written: diary.written + 1, pages: [...diary.pages, page].slice(-DIARY_MAX) }
}

// Where a page's day was spent, like "🪸 Mikan Island", or nothing for a place not known
export function pagePlace(page) {
  const place = page.place === null ? null : placeOfKey(page.place)
  return place ? place.icon + ' ' + place.name : ''
}

// /pokemon diary's answer: the newest page in words, and how many there are
export function diaryText(diary) {
  const page = diary.pages.at(-1)
  if (!page) return t(NO_PAGES)
  const where = pagePlace(page)
  return ['📔 ' + longDay(page.day) + (where ? ' · ' + where : ''), ...page.lines, '— ' + page.sign, '', t(diary.pages.length === 1 ? '{n} page in the diary.' : '{n} pages in the diary.', { n: diary.pages.length })].join('\n')
}
