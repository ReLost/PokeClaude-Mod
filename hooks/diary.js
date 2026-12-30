// The mon's diary, from 1.6.0: a page for each day of work, written by the mon most on show that
// day, in its own voice (diarywords.js), as the day's tally is folded. Its facts are the tally's
// counts and its moments, a map kept for the day alone, like { 'lead:doduo': 114, 'new:haunter': 1,
// 'play:hide:gengar:doduo': 1, 'lost:Misty': 1 }. A page never tells of a project's name or a prompt.
// Saved as { written, pages }: the pages written ever, which turns the lines so days alike still
// read differently, and the last DIARY_MAX of them, oldest first, each { day, mon, place, night, lines,
// sign, drawn }, its words in the language they were written in, as the Journal's are. From 1.6.1 a page
// may have marks, what it tells of for later pages to remember, like ['lost:Misty', 'hatch:togepi'];
// hand, how its writer drew then, a step of diary-art.js's HANDS; note, { mon, line }, a buddy's word in
// its margin; and star, one you keep past the last DIARY_MAX.

import { longDay, sinceDay } from './dates.js'
import { dexKey } from './dex.js'
import { HAND_BEST, HAND_FIRST } from './diary-art.js'
import { GAMES, lineFor, WHAT } from './diarywords.js'
import { baseOf } from './egg.js'
import { babyOf, preEvolutionOf } from './evolutions.js'
import { counted } from './journal.js'
import { t } from './i18n.js'
import { displayName } from './names.js'
import { nameOf, ribbonsAt, togetherOf } from './records.js'
import { placeOfKey } from './routes.js'
import { S } from './state.js'
import { MON_TYPES } from './types.js'

export const DIARY_MAX = 90
// The pages kept by their stars beside those, at most
export const KEPT_MAX = 50
export const DIARY_TITLE = "The mon's diary"
export const NO_PAGES = "No pages yet. The mon most on show on a day of work writes about it, and the page is here once the next day's work begins."

// The journal's kinds of entry that are a moment for the diary, when they have a mon
export const MOMENT_KINDS = ['shiny', 'hatch', 'evolve', 'faint']

// The diary as saved, made sound
const DAY = /^\d{4}-(0[1-9]|1[0-2])-\d{2}$/
const isPage = (page) =>
  page && DAY.test(page.day) && typeof page.mon === 'string' && (page.place === null || typeof page.place === 'string') && Array.isArray(page.lines) && page.lines.every((line) => typeof line === 'string') && typeof page.sign === 'string' && Array.isArray(page.drawn)
const isNote = (note) => typeof note?.mon === 'string' && typeof note.line === 'string'
// What a page has from 1.6.1 on, each left out where it is saved wrong
const soundPage = ({ marks, hand, note, star, ...page }) => ({
  ...page,
  ...(Array.isArray(marks) ? { marks: marks.filter((mark) => typeof mark === 'string') } : {}),
  ...(Number.isInteger(hand) && hand >= 0 && hand <= HAND_BEST ? { hand } : {}),
  ...(isNote(note) ? { note } : {}),
  ...(star === true ? { star } : {}),
})
export function diaryOf(saved) {
  const pages = Array.isArray(saved?.pages) ? saved.pages.filter(isPage).map(soundPage) : []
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

// A mon as what it became by the end of the day
function grownOf(tally, mon) {
  const into = namesOf(tally, 'evolve').find((next) => beforeOf(next) === dexKey(mon))
  return into ? grownOf(tally, into) : mon
}

// The mons a day was spent with, the longest first, the mon on show now before its buddies
const togetherOn = (tally) => Object.entries(tally.together ?? {}).toSorted((a, b) => b[1] - a[1] || Number(b[0] === S.mon) - Number(a[0] === S.mon))

// The day's writer: the mon on show for the most turns, one that evolved along the way as what it
// became; for a day counted before 1.6.0, the one that worked the longest, the mon on show now
// before its buddies. Null for a day with none.
export function writerOf(tally) {
  const leads = new Map()
  for (const [mon, n] of momentsOf(tally, 'lead')) leads.set(grownOf(tally, mon), (leads.get(grownOf(tally, mon)) ?? 0) + n)
  const [most] = [...leads].toSorted((a, b) => b[1] - a[1]).concat(togetherOn(tally)).filter(([mon]) => Object.hasOwn(MON_TYPES, dexKey(mon)))
  return most ? most[0] : null
}

// What a day may be written about, the rare first: each topic of diarywords.js with its words, or
// null when the day had none of it, and with, the other mon it is about. Each is asked of the day and
// of the writer: its name, and isMe, whether a mon is itself.
const CAUGHT_MANY = 5
const WINS = ['badge', 'title', 'beat']
const beatenOn = (tally) => WINS.flatMap((what) => namesOf(tally, what))
const lostTo = (tally) => namesOf(tally, 'lost').filter((name) => !beatenOn(tally).includes(name))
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
    const [leader] = lostTo(day)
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
function topicsOf(day, self, written) {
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

// How well a mon draws by now: a step for each ribbon its hours at your side earned
const handOf = (mon) => ribbonsAt(togetherOf(mon)?.ms ?? 0).length

// Whether most of a day's turns were answered in the dark, from 20:00 to 6:00
function darkDay(tally) {
  const hours = Object.entries(tally.hours ?? {})
  const turnsIn = (some) => some.reduce((sum, [, n]) => sum + n, 0)
  return turnsIn(hours.filter(([hour]) => Number(hour) >= 20 || Number(hour) < 6)) * 2 > turnsIn(hours)
}

// The key of the place a day was spent at the most, on a trip its place, or null; a day from before
// 1.6.3 has the journey's alone
function placeKeyOf(tally) {
  const spent = namesOf(tally, 'at')
  const places = spent.length > 0 ? spent : Object.entries(tally.places ?? {}).toSorted((a, b) => b[1] - a[1]).map(([key]) => key)
  return places.find(placeOfKey) ?? null
}

// What a day leaves for later pages to remember: who won and who was beaten, and the first of what WHAT
// tells of
const isChampion = (tally) => RARE.champion(tally) !== null
const marksOf = (tally) => [
  ...(isChampion(tally) ? ['champion:'] : []),
  ...WINS.flatMap((what) => namesOf(tally, what).map((name) => what + ':' + name)),
  ...lostTo(tally).map((name) => 'lost:' + name),
  ...['shiny', 'hatch'].flatMap((what) => namesOf(tally, what).slice(0, 1).map((name) => what + ':' + name)),
]
const markOf = (mark) => [mark.slice(0, mark.indexOf(':')), mark.slice(mark.indexOf(':') + 1)]

// What a page remembers of the ones before it, as [topic, vars], or null: a trainer beaten who won the
// last time; a month, half a year, or a year to the day since something, but not of its writer's own
// line, which may be itself before it evolved; its writer back after BACK_DAYS; or its writer's run of
// pages come to a number worth a word. A page kept by its star long ago has others gone after it, so
// all but the days to the date go by the last DIARY_MAX, none missing among them.
const BACK_DAYS = 7
const RUNS = [3, 5]
const RUN_EVERY = 10
const isToTheDay = ({ months, exact }) => exact && (months === 1 || months === 6 || (months > 0 && months % 12 === 0))
function memoryOf(tally, { writer }, pages) {
  const recent = pages.slice(-DIARY_MAX)
  const ago = (page) => sinceDay(page.day, tally.day).words
  for (const leader of beatenOn(tally)) {
    const met = recent.findLast((page) => page.marks?.some((mark) => ['lost', ...WINS].includes(markOf(mark)[0]) && markOf(mark)[1] === leader))
    if (met?.marks.includes('lost:' + leader)) return ['again', { leader, ago: ago(met) }]
  }
  for (const page of pages.filter((one) => isToTheDay(sinceDay(one.day, tally.day)))) {
    const [what, who] = (page.marks ?? []).map(markOf).find(([key, name]) => Object.hasOwn(WHAT, key) && familyOf(name) !== familyOf(writer)) ?? []
    if (what) return ['ago', { ago: ago(page), what: t(WHAT[what], { leader: who, mon: nameOf(who) }) }]
  }
  const mine = recent.findLast((page) => page.mon === writer)
  if (mine && sinceDay(mine.day, tally.day).days >= BACK_DAYS) return ['back', { ago: ago(mine) }]
  const run = recent.length - recent.findLastIndex((page) => page.mon !== writer)
  return RUNS.includes(run) || run % RUN_EVERY === 0 ? ['streak', { pages: counted(run, 'page') }] : null
}

// Kinds that don't see eye to eye, in the games or the anime, by the first of their families
const RIVALS = [
  ['bulbasaur', 'charmander', 'squirtle'], ['chikorita', 'cyndaquil', 'totodile'], ['electabuzz', 'magmar'], ['mew', 'mewtwo'],
  ['lugia', 'hooh'], ['articuno', 'zapdos', 'moltres'], ['raikou', 'entei', 'suicune'], ['omanyte', 'kabuto'], ['scyther', 'pinsir', 'heracross'], ['nidoran_female', 'nidoran_male'],
  ['pidgey', 'spearow'], ['pikachu', 'meowth'], ['ekans', 'sandshrew'], ['gastly', 'abra'], ['magikarp', 'dratini'],
]
const isRival = (one, other) => RIVALS.some((kinds) => [one, other].every((mon) => kinds.some((kind) => familyOf(kind) === familyOf(mon))) && familyOf(one) !== familyOf(other))

// A buddy's word in the margin of every other page, { mon, line }, or null: the buddy out with the
// writer the longest that day, ones as long taking turns, on how a battle went, or on something else the
// page tells or the two of them are, by turns
const NOTE_EVERY = 2
function noteOf(tally, { writer, isMe }, { topics, night, written }) {
  if (written % NOTE_EVERY !== 0) return null
  const turn = written / NOTE_EVERY
  const buddies = togetherOn(tally).map(([mon, ms]) => [grownOf(tally, mon), ms]).filter(([mon]) => !isMe(mon) && Object.hasOwn(MON_TYPES, dexKey(mon)))
  const longest = buddies.filter(([, ms]) => ms === buddies[0][1])
  if (longest.length === 0) return null
  const [mon] = longest[turn % longest.length]
  const told = (topic) => topics.some(([one]) => one === topic)
  const battle = told('champion') || told('badge') ? ['noteWin'] : told('lost') ? ['noteLost'] : null
  const played = topics.some(([topic, vars]) => topic === 'play' && vars.with === mon)
  const others = [
    ...(played ? ['notePlay'] : []),
    ...(familyOf(mon) === familyOf(writer) ? ['noteKin'] : []),
    ...(isRival(mon, writer) ? ['noteRival'] : []),
    ...(night ? ['noteNight'] : []),
    'note',
  ]
  const words = battle ?? others
  return { mon, line: t(lineFor(dexKey(mon), words[turn % words.length], Math.floor(turn / words.length)), { mon: nameOf(writer) }) }
}

// A finished day's page, after so many written, or null for a day without a turn or a mon. How it
// begins, where it was while there is room for it, up to three things that happened, what it remembers of pages, the ones before it, and how it ends.
export function pageOf(tally, written, pages = []) {
  const writer = (tally.turns ?? 0) > 0 ? writerOf(tally) : null
  if (!writer) return null
  const self = { writer, isMe: selfOf(tally, writer) }
  const topics = topicsOf(tally, self, written)
  const memory = memoryOf(tally, self, pages)
  const night = darkDay(tally)
  const note = noteOf(tally, self, { topics, night, written })
  const place = placeKeyOf(tally)
  const words = [
    ['open', {}],
    ...(place && topics.length < TOPICS_AT_MOST ? [['place', { place: placeOfKey(place).name }]] : []),
    ...topics,
    ...(memory ? [memory] : []),
    ['close', { turns: counted(turnsOf(tally, writer), 'turn') }],
  ]
  const name = nameOf(writer)
  return {
    day: tally.day,
    mon: writer,
    place,
    night,
    lines: words.map(([topic, vars]) => lineOf(writer, topic, vars, written)),
    sign: t(lineFor(dexKey(writer), 'sign', written) ?? '{name}', { name }),
    drawn: [writer, ...topics.map(([, vars]) => vars.with).filter(Boolean).slice(0, 1)],
    marks: marksOf(tally),
    hand: handOf(writer),
    ...(note ? { note } : {}),
  }
}

// The diary with a finished day's page added, or null when that day has none, is written already, or
// comes before the newest page, as a day of a backup put back does. Pages of days after today, as a clock
// set wrong once leaves, are passed over, and one gives way once its day truly comes; with no today
// given, none are.
export function withPage(diary, tally, today) {
  const before = diary.pages.filter((page) => !(page.day > today))
  const page = before.at(-1)?.day >= tally.day ? null : pageOf(tally, diary.written, before)
  if (!page) return null
  const pages = [...diary.pages.filter((one) => one.day !== tally.day), page]
  const last = pages.filter((one) => !one.star).slice(-DIARY_MAX)
  return { written: diary.written + 1, pages: pages.filter((one) => one.star || last.includes(one)) }
}

// The diary with a day's page given its star or its star taken, or null for one more than it keeps, or
// for a page no longer there
export const keptOf = (diary) => diary.pages.filter((page) => page.star)
export function withStar(diary, day) {
  const page = diary.pages.find((one) => one.day === day)
  if (!page || (!page.star && keptOf(diary).length >= KEPT_MAX)) return null
  const { star, ...bare } = page
  return { ...diary, pages: diary.pages.map((one) => (one !== page ? one : star ? bare : { ...page, star: true })) }
}

// The hand a page was drawn in, the first pages' own for one from before 1.6.1
export const pageHand = (page) => page.hand ?? HAND_FIRST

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
  return ['📔 ' + longDay(page.day) + (where ? ' · ' + where : ''), ...page.lines, '— ' + page.sign, ...(page.note ? [t("{name}'s note: {line}", { name: nameOf(page.note.mon), line: page.note.line })] : []), '', t(diary.pages.length === 1 ? '{n} page in the diary.' : '{n} pages in the diary.', { n: diary.pages.length })].join('\n')
}
