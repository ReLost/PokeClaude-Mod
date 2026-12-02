// Professor Oak's Lab, a tab from Trainer Lv. 4 that Cozy mode sets aside: his lab as a room with
// him walking about it, a visitor now and then, the hour and the weather in its window, your
// trophies, the incubator, the mon he studies, and the corkboard of those he studied, with what the
// research grows there; the day's assignment, what to catch next, his tip
// of the day, his rating of your Pokédex and the next one, the research desk as the Pokédex's goals
// have it, the mon he studies (Lv. 6), his incubator (Lv. 8), his study of your week, the shelf of
// his Who's that Pokémon? mons, and his notes, newest first. In a terminal, the same in words but
// the picture, the shelf's mons, and the notes, which /pokemon oak lists.

import { DESKTOP_CELL_PX, TICK_MS } from '../constants.js'
import { SPRITES } from '../frames.js'
import { bagOf } from '../items.js'
import { counted, dayKey, journalDays, tallyFor } from '../journal.js'
import { catchAdvice, INCUBATOR_UPGRADES, labGrowth, labTrophies, SPECIMEN_MS, studiedOf, workDaysKept, workLines, workWeeks } from '../labwork.js'
import { BOARD_MOST, LAB_SIZE, labRoom } from '../lab-art.js'
import { isAway } from '../status.js'
import { partyMons } from '../team.js'
import { isRaining, skyOf } from '../weather.js'
import { displayName } from '../names.js'
import { tipOfDay } from '../oaktips.js'
import { stillSvg } from '../paint.js'
import { researchFacts, researchFrom, researchGoals, researchOn } from '../research.js'
import { visitNow } from '../routes.js'
import { runOn } from '../workdays.js'
import { S } from '../state.js'
import { buttonsClient } from './buttons.js'
import { oakNotesOf } from './guide.js'
import { assignmentView, boxNames, incubatorView, specimenView } from './labwork.js'
import { freshRoom, stepRoom, visitorLine } from './labroom.js'
import { isChampion } from './league.js'
import { variantOf } from '../ranch.js'
import { RATED_AT, ratingWords } from './oakreports.js'
import { LAB_PANE_ID, sectionBreak, tabChangedAlone } from './panes.js'
import { quizShelfOf } from './quiz.js'
import { typeShelfOf } from './typequiz.js'
import { isOpen } from '../trainerlevel.js'
import { t, typeName } from '../i18n.js'

// The room moves on a frame every LAB_FRAME_TICKS while the tab is open, its people a step, its
// looks, as Oak's blink and the steam, a frame, drawn at most LAB_PX CSS pixels a pixel
export const LAB_FRAME_TICKS = 2000 / TICK_MS
const LAB_UNSEEN_TICKS = 60000 / TICK_MS
const LAB_PX = 4
// The shelf's mons, at this many CSS pixels a pixel, in cells this many columns wide
const SHELF_PX = 2
const SHELF_CELL_COLUMNS = 12
// The newest shown on the shelf, the rest counted, so the tab stays within what the desktop draws
const SHELF_SHOWN = 12
// The type quiz's answers shown, newest first
const TYPES_SHOWN = 4
const SHADOW = '#4a4a5c'

// Each frame while the tab is open on the desktop: the room moved on a step, and drawn again, the
// picture's alone, once what it shows has changed; random() as stepRoom takes it
export function stepLab(random = Math.random) {
  if (S.cozy || !S.desktopOn || !isOpen('lab') || !S.openTabs.has(LAB_PANE_ID) || S.tick % LAB_FRAME_TICKS !== 0) return
  const data = S.labHeld?.data
  if (!data) return
  S.labRoom ??= freshRoom()
  stepRoom(S.labRoom, roomOpen(data), random)
  // A frame asked for and not drawn yet, as the desktop leaves a tab out of sight undrawn, holds the
  // next back, till LAB_UNSEEN_TICKS let go of it
  if ((S.labDrawnAt ?? -Infinity) < (S.labAskedAt ?? -Infinity) && S.tick - S.labAskedAt < LAB_UNSEEN_TICKS) return
  const room = labRoom(labScene(data))
  if (room.back === S.labSent?.back && room.front === S.labSent?.front && room.light === S.labSent?.light) return
  S.labSent = room
  S.labFrames += 1
  S.labAskedAt = S.tick
  tabChangedAlone(LAB_PANE_ID)
}

// The stations the room has open, the mons of your team that can drop by, not on show, a buddy,
// nor away, and whether there's an aquarium to watch
const specimenOn = (data) => (data.specimen?.until != null ? data.specimen : null)
function roomOpen(data) {
  const growth = data.growth
  const open = ['desk', 'balls', 'board', ...(data.incubator ? ['incubator'] : []), ...(specimenOn(data) ? ['exam'] : []), ...(growth.aquarium ? ['aquarium'] : []), ...(growth.terrarium ? ['terrarium'] : []), ...(growth.telescope ? ['telescope'] : [])]
  const teamMons = partyMons().filter((name) => name !== S.mon && !S.buddies.some((b) => b.name === name) && !isAway(name) && SPRITES[name])
  return { open, teamMons, aquarium: Boolean(growth.aquarium) }
}
// What the picture shows now: the hour and the weather, the trophies, the growths, the corkboard,
// Oak and a visitor where they stand, the incubator, the mon on the examination table, and which of
// the mons shown are your shiny ones
function labScene(data) {
  const room = S.labRoom ?? freshRoom()
  const specimen = specimenOn(data)
  const { oak, visitor } = room
  const board = data.studied.slice(0, BOARD_MOST).map((one) => one.key)
  const shown = [...board, ...(data.growth.aquarium ?? []), ...(data.growth.terrarium ?? []), ...(visitor?.mon ? [visitor.mon] : [])]
  return {
    frame: Math.floor(S.tick / LAB_FRAME_TICKS),
    sky: skyOf(S.nowMs),
    rain: isRaining(),
    trophies: data.trophies,
    growth: data.growth,
    board,
    shiny: [...new Set(shown.filter((name) => variantOf(name) === 'shiny'))],
    oak: { npc: 'oak', x: oak.x, y: oak.y, walking: oak.walking, nap: oak.nap },
    visitor: visitor && { ...(visitor.mon ? { mon: visitor.mon } : { npc: visitor.npc }), x: visitor.x, y: visitor.y, walking: visitor.walking },
    incubator: data.incubator && { egg: data.incubator.egg, share: data.incubator.share ?? 0, level: data.incubator.level },
    specimen: specimen && { name: specimen.name, variant: variantOf(specimen.name) },
  }
}

// What the tab shows, read from the save: the day's tip, the rating, the research desk's lines,
// the shelf newest first, this week's quiz mon while it waits for a guess, and his notes
export async function labData($) {
  const now = await $.clock.now()
  const day = dayKey(now)
  const research = researchOn() ? researchFrom(await $.store.get('research')) : null
  const quiz = await $.store.get('oakQuiz')
  const saved = await $.store.get('dex')
  const dex = saved && typeof saved === 'object' ? saved : {}
  const names = boxNames()
  // The week of work: the days kept, and today's as it stands
  // The week of work: the days kept, the one before today too while it waits for today's first turn
  // to be folded, and today's as it stands
  const tally = await $.store.get('day')
  const unfolded = typeof tally?.day === 'string' && tally.day < day ? workDaysKept(await $.store.get('workDays'), tally.day, tally) : await $.store.get('workDays')
  const days = workDaysKept(unfolded, day, tallyFor(tally, now))
  return {
    now,
    assignment: await assignmentView($),
    advice: catchAdvice({ dex, place: visitNow(), names, bag: bagOf(await $.store.get('bag')), now }),
    work: workLines(workWeeks(days, day), runOn(S.streak, day)),
    trophies: labTrophies({ gyms: S.gyms, champion: isChampion(), dex, researched: S.researchedCount }),
    growth: labGrowth(S.researchedCount, dex, day),
    studied: studiedOf(await $.store.get('specimens')).toReversed(),
    specimen: await specimenView($),
    incubator: await incubatorView($),
    tip: tipOfDay(day, isOpen),
    rated: Number(await $.store.get('dexRated')) || 0,
    caught: S.caughtCount,
    research: research ? researchGoals(research, await researchFacts($)) : [],
    shelf: quizShelfOf(await $.store.get('quizShelf')).toReversed(),
    typeShelf: typeShelfOf(await $.store.get('typeQuizShelf')).toReversed(),
    waiting: quiz?.asked && !quiz.tried && !quiz.answered && !quiz.revealed && Object.hasOwn(SPRITES, quiz.mon) ? quiz.mon : null,
    notes: oakNotesOf(await $.store.get('oakNotes')),
  }
}
// The same kept between the picture's frames, read again only once the tab is drawn for another
// reason: its draws counted, less those the frames made
export async function labDataHeld($) {
  const key = S.paneVersion + ' ' + ((S.tabDraws.get(LAB_PANE_ID) ?? 0) - S.labFrames)
  if (S.labHeld?.key !== key) S.labHeld = { key, data: await labData($) }
  return S.labHeld.data
}

// His rating of your Pokédex, the latest, and the next one ahead, in lines: by the kinds caught as
// well as the rating saved, which a catch passing a step runs ahead of a while, a rating saved
// off its steps, as a broken save may hold, as none at all
function ratingLines({ rated, caught }) {
  const told = RATED_AT.includes(rated) ? rated : 0
  const reached = RATED_AT.filter((n) => n <= Math.max(told, caught)).at(-1) ?? 0
  const next = RATED_AT.find((n) => n > reached)
  return [
    reached > 0 ? '“' + ratingWords(reached) + '”' : t('No rating yet: Professor Oak rates your Pokédex at {n} kinds caught.', { n: RATED_AT[0] }),
    ...(next && reached > 0 ? [t('Next rating at {n} kinds: {left} to go.', { n: next, left: next - caught })] : []),
  ]
}

// The day's assignment, done or how far; the mon he studies or asks for; and his incubator's Egg
const assignmentLines = (data) => (data.assignment ? [data.assignment.done ? '✓ ' + t('Done for today: {line}', { line: data.assignment.line }) : data.assignment.line] : [])
const clockOf = (ms) => new Date(ms).toTimeString().slice(0, 5)
// A share as a bar of BAR cells
const BAR = 10
const barOf = (share) => '█'.repeat(Math.round(share * BAR)) + '░'.repeat(BAR - Math.round(share * BAR))
// How far a day of study has come
const studied = (data) => Math.min(1, Math.max(0, 1 - (data.specimen.until - Math.max(data.now, S.nowMs)) / SPECIMEN_MS))
const specimenLines = (data) =>
  !data.specimen
    ? [t('Nobody at the Lab today. Every few days Professor Oak borrows a mon of your Box.')]
    : data.specimen.until === null
      ? [t('Professor Oak would like to study {name} for a day.', { name: displayName(data.specimen.name) })]
      : [t('{name} is at the Lab, back at {time}.', { name: displayName(data.specimen.name), time: clockOf(data.specimen.until) }), '🔍 ' + barOf(studied(data)) + ' ' + t('{n}% of the day of study', { n: Math.floor(studied(data) * 100) })]
// Its level, and the next upgrade and the kinds researched it takes
const incubatorLevel = (data) =>
  '⚙️ ' + t('Incubator Lv. {n}/{most}', { n: data.incubator.level, most: INCUBATOR_UPGRADES.length }) + (data.incubator.next ? ' · ' + t('next at {n} kinds researched: {what}', { n: data.incubator.next.at, what: t(data.incubator.next.words) }) : '')
const incubatorLines = (data) => [...incubatorWarmth(data), incubatorLevel(data)]
const incubatorWarmth = (data) =>
  data.incubator.egg
    ? ['🥚 ' + barOf(data.incubator.share) + ' ' + (data.incubator.share >= 1 ? t('Ready: it comes to you once you carry no Egg.') : t('Warm, {n}% of the way', { n: Math.floor(data.incubator.share * 100) }))]
    : [t('Empty: an Egg waiting goes in, or one of his own in {turns}.', { turns: counted(data.incubator.turns, 'turn') })]
// The type quiz's answers, the newest TYPES_SHOWN, ✓ for a right pick, and how many were right
const rightSoFar = (data) => t('Type quiz: right {n} of {total} so far.', { n: data.typeShelf.filter((q) => q.right).length, total: data.typeShelf.length })
const typeShelfLines = (data) => [
  ...data.typeShelf.slice(0, TYPES_SHOWN).map((q) => t('{answer} against {type}', { answer: typeName(q.answer), type: typeName(q.type, 'of') }) + (q.right ? ' ✓' : '')),
  rightSoFar(data),
]
// The mons he studied, the newest BOARD_MOST with their day and what he wrote, the rest counted
const studiedLines = (data) => [
  ...data.studied.slice(0, BOARD_MOST).map((one) => one.day.slice(5).split('-').reverse().join('.') + ' · ' + t(one.note, { name: displayName(one.key) })),
  ...(data.studied.length > BOARD_MOST ? [t('And {n} studied before them.', { n: data.studied.length - BOARD_MOST })] : []),
]

// The tab in a terminal: the assignment, what to catch next, the tip, the rating, the research
// desk, the specimen and the incubator, the week, and how full the shelf is
export function labText(data) {
  return [
    "🧪 " + t("Professor Oak's Lab"),
    ...assignmentLines(data).map((line) => '📋 ' + line),
    ...data.advice,
    '💡 ' + data.tip,
    ...ratingLines(data),
    ...data.research,
    ...(isOpen('specimen') ? specimenLines(data) : []),
    ...(isOpen('specimen') && data.specimen?.until === null ? [t('/pokemon specimen send sends it.')] : []),
    ...(data.incubator ? incubatorLines(data) : []),
    ...data.work,
    t("Who's that Pokémon? shelf: {n} so far.", { n: data.shelf.length }),
    ...(data.typeShelf.length > 0 ? [rightSoFar(data)] : []),
    t('/pokemon oak lists his notes.'),
  ].join('\n')
}

// The shelf: each mon shown, with ✓ for a right guess, and this week's while it waits as a shadow
function shelfRows(elements, data, columns) {
  const { Box, Svg, Text } = elements
  const tiles = [
    ...(data.waiting ? [{ mon: data.waiting, shade: SHADOW, alt: t("Who's that Pokémon?"), line: '???' }] : []),
    ...data.shelf.slice(0, SHELF_SHOWN - (data.waiting ? 1 : 0)).map((q) => ({ mon: q.mon, shade: null, alt: displayName(q.mon), line: displayName(q.mon) + (q.right ? ' ✓' : '') })),
  ]
  const more = Math.max(0, data.shelf.length + (data.waiting ? 1 : 0) - SHELF_SHOWN)
  if (tiles.length === 0) return [Text({ dimColor: true, children: [t('Nothing on the shelf yet. Professor Oak asks once a week.')] })]
  const across = Math.max(1, Math.floor(columns / SHELF_CELL_COLUMNS))
  const cell = (tile) =>
    Box({
      width: SHELF_CELL_COLUMNS,
      flexDirection: 'column',
      alignItems: 'center',
      children: [
        Svg({ source: stillSvg(tile.mon, 'default', tile.shade), alt: tile.alt, width: SPRITES[tile.mon].width * SHELF_PX, height: SPRITES[tile.mon].height * SHELF_PX }),
        Text({ dimColor: true, wrap: 'truncate', children: [tile.line] }),
      ],
    })
  const rows = []
  for (let i = 0; i < tiles.length; i += across) rows.push(Box({ key: 'shelf-' + i / across, flexDirection: 'row', alignItems: 'flex-end', children: tiles.slice(i, i + across).map(cell) }))
  return [Box({ flexDirection: 'column', gap: 1, children: rows }), ...(more > 0 ? [Text({ dimColor: true, children: [t('And {n} more from earlier weeks.', { n: more })] })] : [])]
}

// A section of lines under its title, and what goes under them; none with no lines
function section(elements, title, lines, { columns, after = [] }) {
  const { Box, Text } = elements
  if (lines.length === 0) return []
  return [Box({ flexDirection: 'column', children: [sectionBreak(elements, title, columns), ...lines.map((line) => Text({ children: [line] })), ...after] })]
}

// His notes by day, newest first, each with its time
function noteRows({ Box, Text }, data) {
  if (data.notes.length === 0) return [Text({ dimColor: true, children: [t('Nothing here yet.')] })]
  return journalDays(data.notes, data.now).map(({ day, entries }) =>
    Box({ flexDirection: 'column', children: [Text({ bold: true, children: [day] }), ...entries.map((n) => Text({ children: [n.time + ' ' + n.text] }))] }),
  )
}

// The tab on the desktop, columns wide, the room a whole number of CSS pixels a pixel, and what a
// visitor says under it
export function labScreen(elements, data, columns) {
  const { Box, Svg, Text } = elements
  const px = Math.max(1, Math.min(LAB_PX, Math.floor((columns * DESKTOP_CELL_PX) / LAB_SIZE[0])))
  const [width, height] = LAB_SIZE.map((n) => n * px)
  // The room in its layers, as the Ranch is drawn: the back, what moves over it, and the night's light
  const room = labRoom(labScene(data))
  S.labSent = room
  const alt = t('Professor Oak in his lab')
  const over = (source) => Box({ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, children: [Svg({ source, alt, width, height })] })
  const said = visitorLine(S.labRoom?.visitor)
  return Box({
    flexDirection: 'column',
    gap: 1,
    paddingX: 1,
    children: [
      Text({ bold: true, children: ['🧪 ' + t("Professor Oak's Lab")] }),
      Box({ flexDirection: 'column', children: [Box({ flexDirection: 'column', position: 'relative', children: [Svg({ source: room.back, alt, width, height }), over(room.front), ...(room.light ? [over(room.light)] : [])] }), ...(said ? [Text({ dimColor: true, children: [said] })] : [])] }),
      ...section(elements, '📋 ' + t("TODAY'S ASSIGNMENT"), assignmentLines(data), { columns }),
      ...section(elements, '🎯 ' + t('WHAT TO CATCH NEXT'), data.advice, { columns }),
      Box({ flexDirection: 'column', children: [Text({ bold: true, children: ['💡 ' + t('Tip of the day')] }), Text({ children: [data.tip] })] }),
      Box({ flexDirection: 'column', children: [sectionBreak(elements, '📕 ' + t('POKÉDEX RATING'), columns), ...ratingLines(data).map((line) => Text({ children: [line] }))] }),
      ...(data.research.length > 0 ? [Box({ flexDirection: 'column', children: [sectionBreak(elements, '🔬 ' + t('RESEARCH DESK'), columns), ...data.research.map((line) => Text({ children: [line] }))] })] : []),
      ...(isOpen('specimen') ? section(elements, '🔍 ' + t('SPECIMEN'), specimenLines(data), { columns, after: data.specimen?.until === null ? [buttonsClient(elements, 'specimen-send', [{ key: 'specimen-send', label: t('🔍 Send it to Professor Oak'), variant: 'primary' }])] : [] }) : []),
      ...(data.incubator ? section(elements, '🥚 ' + t('INCUBATOR'), incubatorLines(data), { columns }) : []),
      ...(isOpen('specimen') ? section(elements, '📌 ' + t('STUDIED MONS'), studiedLines(data), { columns }) : []),
      ...section(elements, '📊 ' + t('TRAINER RESEARCH'), data.work, { columns }),
      Box({ flexDirection: 'column', gap: 1, children: [sectionBreak(elements, '❓ ' + t("WHO'S THAT POKÉMON?"), columns), ...shelfRows(elements, data, columns)] }),
      Box({ flexDirection: 'column', children: [sectionBreak(elements, '🧩 ' + t('TYPE QUIZ'), columns), ...(data.typeShelf.length > 0 ? typeShelfLines(data).map((line) => Text({ children: [line] })) : [Text({ dimColor: true, children: [t('Nothing here yet. Professor Oak asks once a week, from Wednesday.')] })])] }),
      Box({ flexDirection: 'column', gap: 1, children: [sectionBreak(elements, '📜 ' + t('NOTES'), columns), ...noteRows(elements, data)] }),
    ],
  })
}
