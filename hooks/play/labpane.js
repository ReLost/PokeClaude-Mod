// Professor Oak's Lab, a tab from Trainer Lv. 4 that Cozy mode sets aside: his lab as a room with
// him walking about it, a visitor now and then, the hour and the weather in its window, his map of
// the research, the incubator, the mon he studies, and the corkboard of those he studied, with what
// the research grows there; the day's assignment, what to catch next, his tip
// of the day, his rating of your Pokédex and the next one, the ball registry, the research desk as the Pokédex's goals
// have it, the mon he studies (Lv. 6), his incubator (Lv. 8) and its helpers from your Box, the shelf of his Who's that Pokémon?
// mons, and his notes, newest first. Your trophies and his study of your week are in your room. In a terminal, the same in words but
// the picture, the shelf's mons, and the notes, which /pokemon oak lists.

import { DESKTOP_CELL_PX, TICK_MS } from '../constants.js'
import { SPRITES } from '../frames.js'
import { KURT_BALL_NAMES, workshopShown } from '../apricorns.js'
import { bagOf } from '../items.js'
import { hasItemIcon, itemSvg } from '../item-icons.js'
import { notedBall, shownBall } from '../texts.js'
import { counted, journalDays } from '../journal.js'
import { ballRegistry, catchAdvice, INCUBATOR_UPGRADES, labGrowth, labTrophies, SPECIMEN_MS, studiedDay, studiedOf } from '../labwork.js'
import { BOARD_MOST, LAB_SIZE, labRoom, labSpots, RESEARCH_PER_PIN } from '../lab-art.js'
import { isAway } from '../status.js'
import { partyMons } from '../team.js'
import { isRaining, skyOf } from '../weather.js'
import { andList, displayName } from '../names.js'
import { tipOfDay } from '../oaktips.js'
import { stillSvg } from '../paint.js'
import { researchFacts, researchFrom, researchGoals, researchHead, researchOf, researchOn } from '../research.js'
import { dexKey } from '../dex.js'
import { cellsOf, wrapLines } from '../cells.js'
import { visitNow } from '../routes.js'
import { S } from '../state.js'
import { CRYSTAL_BEAT, isWon } from '../story.js'
import { sketchable, sketchesOf, traceyHere, trialScenes } from '../sketch.js'
import { sketchCard, trialCard } from '../sketch-art.js'
import { roleFold, tabFold, tabFolds } from './folds.js'
import { oakNotesOf } from './guide.js'
import { assignmentView, boxNames, incubatorView, specimenView } from './labwork.js'
import { INCUBATOR_BOARD, INCUBATOR_JOB, incubatorRoles } from './incubatorwork.js'
import { pickHelper, pressHelpers, setHelperMode } from './jobwork.js'
import { isRolePress, roleCommand, roleLine, roleSection, roleWords } from './jobroles.js'
import { INCUBATOR_ROLES } from '../incubatorwork.js'
import { freshRoom, stepRoom, visitorLine } from './labroom.js'
import { isChampion } from './league.js'
import { variantOf } from '../ranch.js'
import { RATED_AT, ratingWords } from './oakreports.js'
import { boxSpot, frameUndrawn, pictureGrid, roomColumns, roomLayers, sectionBreak, tabChangedAlone } from './panes.js'
import { dexGrid } from '../pokedex.js'
import { quizShelfOf } from './quiz.js'
import { typeShelfOf } from './typequiz.js'
import { loreShelfLine, loreShelfOf } from './lorequiz.js'
import { isOpen } from '../trainerlevel.js'
import { itemName, t, typeName } from '../i18n.js'
import { dayKey, fullDate } from '../dates.js'
import { buttonsClient, FRAME_GOLD } from '../clients.js'
import { LAB_PANE_ID } from './paneids.js'
import { BAG_KEY, DEX_KEY, DEX_RATED_KEY, LORE_QUIZ_SHELF_KEY, OAK_NOTES_KEY, OAK_QUIZ_KEY, QUIZ_SHELF_KEY, RESEARCH_KEY, SKETCHES_KEY, SPECIMENS_KEY, TYPE_QUIZ_SHELF_KEY } from '../storekeys.js'

// The room moves on a frame every LAB_FRAME_TICKS while the tab is open, its people a step, its
// looks, as Oak's blink and the steam, a frame
export const LAB_FRAME_TICKS = 2000 / TICK_MS
// The shelf's mons, at this many CSS pixels a pixel, in cells this many columns wide
const SHELF_PX = 2
const SHELF_CELL_COLUMNS = 12
// The newest shown on the shelf, the rest counted, so the tab stays within what the desktop draws
const SHELF_SHOWN = 12
// His notes the Lab shows, the newest
const NOTES_SHOWN = 10
// The type quiz's answers shown, newest first
const TYPES_SHOWN = 4
const SHADOW = 0x4a4a5c

// Each frame while the tab is open on the desktop: the room moved on a step, and drawn again, the
// picture's alone, once what it shows has changed; random() as stepRoom takes it
export function stepLab(random = Math.random) {
  if (S.cozy || !S.desktopOn || !isOpen('lab') || !S.openTabs.has(LAB_PANE_ID) || S.tick % LAB_FRAME_TICKS !== 0) return
  const data = S.labHeld?.data
  if (!data) return
  S.labRoom ??= freshRoom()
  stepRoom(S.labRoom, roomOpen(data), random)
  // A frame asked for and not drawn yet holds the next back a while
  if (frameUndrawn(S.labDrawnAt, S.labAskedAt)) return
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
// Oak and a visitor where they stand, the incubator and its helpers at work, the mon on the
// examination table, and which of the mons shown are your shiny ones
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
    helpers: data.incubator ? INCUBATOR_ROLES.flatMap((role) => (S.incubatorWorking[role] ? [{ role, name: S.incubatorWorking[role], variant: variantOf(S.incubatorWorking[role]) }] : [])) : [],
    specimen: specimen && { name: specimen.name, variant: variantOf(specimen.name) },
    tracey: data.sketches && { sketch: data.sketches[0]?.key ?? null },
  }
}

// What the tab shows, read from the save: the day's tip, the rating, the ball registry, the research
// desk's lines, the shelf newest first, this week's quiz mon while it waits for a guess, and his
// notes
export async function labData($) {
  const now = await $.clock.now()
  const day = dayKey(now)
  const research = researchOn() ? researchFrom(await $.store.get(RESEARCH_KEY)) : null
  const quiz = await $.store.get(OAK_QUIZ_KEY)
  const saved = await $.store.get(DEX_KEY)
  const dex = saved && typeof saved === 'object' ? saved : {}
  const names = boxNames()
  const studied = studiedOf(await $.store.get(SPECIMENS_KEY)).toReversed()
  const facts = research ? await researchFacts($) : null
  const registry = { ...ballRegistry(names.map(shownBall)), old: names.some((name) => !notedBall(S.stats[name])) }
  return {
    now,
    assignment: await assignmentView($),
    advice: catchAdvice({ dex, place: visitNow(), names, bag: bagOf(await $.store.get(BAG_KEY)), now }),
    trophies: { ...labTrophies({ gyms: S.gyms, champion: isChampion(), dex, researched: S.researchedCount }), rack: registry.rack, crystal: isWon(S.story, CRYSTAL_BEAT) },
    registry,
    growth: labGrowth(S.researchedCount, dex, day),
    studied,
    // Each photo's kind's research as it stands, for its card
    photoResearch: studied.slice(0, BOARD_MOST).map((one) => (research ? researchHead(researchOf(dexKey(one.key), research[dexKey(one.key)], facts)) : null)),
    specimen: await specimenView($),
    incubator: await incubatorView($),
    incubatorRoles: isOpen('incubator') && !S.cozy ? await incubatorRoles($) : [],
    tip: tipOfDay(day, isOpen),
    rated: Number(await $.store.get(DEX_RATED_KEY)) || 0,
    caught: S.caughtCount,
    research: research ? researchGoals(research, facts) : [],
    shelf: quizShelfOf(await $.store.get(QUIZ_SHELF_KEY)).toReversed(),
    typeShelf: typeShelfOf(await $.store.get(TYPE_QUIZ_SHELF_KEY)).toReversed(),
    loreShelf: loreShelfOf(await $.store.get(LORE_QUIZ_SHELF_KEY)).toReversed(),
    waiting: quiz?.asked && !quiz.tried && !quiz.answered && !quiz.revealed && Object.hasOwn(SPRITES, quiz.mon) ? quiz.mon : null,
    notes: oakNotesOf(await $.store.get(OAK_NOTES_KEY)),
    // Tracey's sketchbook, newest first, while he's at the lab, and the kinds he can sketch
    sketches: traceyHere() ? sketchesOf(await $.store.get(SKETCHES_KEY)).toReversed() : null,
    sketchable: sketchable(dex).length,
    // and the scenes of the trials won
    trials: traceyHere() ? trialScenes() : [],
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

// Whether the registry shows Kurt's balls: once he gave his box, or one of them is in yours
const kurtRowShown = (kurt) => workshopShown() || kurt.length > 0
// The registry in a line, for the terminal: each ball and its count, most first, and the kinds of
// Kurt's held once his row shows
function registryLine({ counts, kurt }) {
  const balls = counts.map(({ ball, n }) => itemName(ball) + ' ' + n).join(', ')
  return '⚪ ' + balls + (kurtRowShown(kurt) ? ' · 🍑 ' + t("Kurt's balls in your Box: {n} of {all}", { n: kurt.length, all: KURT_BALL_NAMES.length }) : '')
}
// The ball registry, from 1.4.7, its frame gold once the rack hangs: the Box's mons by the ball each
// rests in, most first, a bar each of the most; under them, once Kurt gave his box or one of his
// balls is in it, his seven balls, those not in the Box faded, and the rack once all are; those of
// before the balls were noted said to count as Poké Balls
const REGISTRY_BAR = 12
const REGISTRY_BALL_PX = 18
function registryRows(elements, { counts, kurt, rack, old }) {
  const { Box, Svg, Text } = elements
  const icon = (ball, faded = false) => (hasItemIcon(ball) ? [Svg({ source: itemSvg(ball, { faded }), alt: faded ? t('{ball}, not in your Box yet', { ball: itemName(ball) }) : itemName(ball), width: REGISTRY_BALL_PX, height: REGISTRY_BALL_PX })] : [])
  const most = counts[0]?.n ?? 0
  const width = Math.max(0, ...counts.map(({ ball }) => cellsOf(itemName(ball)))) + 1
  const row = ({ ball, n }) =>
    Box({
      flexDirection: 'row',
      gap: 1,
      alignItems: 'center',
      children: [
        ...icon(ball),
        Box({ width, flexShrink: 0, children: [Text({ children: [itemName(ball)] })] }),
        Text({ color: FRAME_GOLD, children: ['■'.repeat(Math.max(1, Math.round((n / most) * REGISTRY_BAR)))] }),
        Text({ bold: true, children: [String(n)] }),
      ],
    })
  const total = counts.reduce((sum, { n }) => sum + n, 0)
  const kurtRows = kurtRowShown(kurt)
    ? [
        Text({ children: ['🍑 ' + t("Kurt's balls in your Box: {n} of {all}", { n: kurt.length, all: KURT_BALL_NAMES.length })] }),
        Box({ flexDirection: 'row', gap: 1, children: KURT_BALL_NAMES.flatMap((ball) => icon(ball, !kurt.includes(ball))) }),
        ...(rack ? [Text({ color: FRAME_GOLD, children: ['🏆 ' + t("Every ball of Kurt's in your Box! Professor Oak hangs a ball rack on his wall.")] })] : []),
      ]
    : []
  return [
    Text({ children: [counts.length === 1 ? t('Your Box holds one kind of ball: {ball}.', { ball: itemName(counts[0].ball) }) : t('{n} mons in your Box rest in {kinds} kinds of balls.', { n: total, kinds: counts.length })] }),
    ...counts.map(row),
    ...kurtRows,
    ...(old ? [Text({ dimColor: true, children: [t('Old mons, caught before their ball was noted, count as Poké Balls.')] })] : []),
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
// The lore quiz's questions with their answers, the newest LORE_SHOWN, ✓ for a right pick, and how many were right
const LORE_SHOWN = 4
const loreRightSoFar = (data) => t('Lore quiz: right {n} of {total} so far.', { n: data.loreShelf.filter((q) => q.right).length, total: data.loreShelf.length })
const loreShelfLines = (data) => [...data.loreShelf.slice(0, LORE_SHOWN).map((q) => loreShelfLine(q.question) + (q.right ? ' ✓' : '')), loreRightSoFar(data)]
const typeShelfLines = (data) => [
  ...data.typeShelf.slice(0, TYPES_SHOWN).map((q) => t('{answer} against {type}', { answer: typeName(q.answer), type: typeName(q.type, 'of') }) + (q.right ? ' ✓' : '')),
  rightSoFar(data),
]
// The mons he studied, the newest BOARD_MOST with their day and what he wrote, the rest counted
const studiedLines = (data) => [
  ...data.studied.slice(0, BOARD_MOST).map((one) => studiedDay(one) + ' · ' + t(one.note, { name: displayName(one.key) })),
  ...(data.studied.length > BOARD_MOST ? [t('And {n} studied before them.', { n: data.studied.length - BOARD_MOST })] : []),
]

// The words over each thing of the scene as the pointer rests on it, wrapped to CARD_COLUMNS, or
// narrower on a room drawn narrower, less the card's padding in touch-client.js: a photo's mon, its
// day, what he wrote of it and its research, a click opening its Pokédex entry; the rest what its
// section tells
export const LAB_PHOTO = 'lab-photo:'
export const LAB_SPOT = 'lab-spot:'
const CARD_COLUMNS = 44
const CARD_PADDING = 2
// What Oak does at each station
const OAK_AT = {
  desk: 'At his desk, writing up his research.',
  balls: 'By the Poké Balls, picking what to study next.',
  board: 'At his corkboard, pinning up a photo.',
  incubator: 'Checking on the incubator.',
  exam: 'At the examination table, with his specimen.',
  aquarium: 'Feeding the aquarium.',
  terrarium: 'Watering the terrarium.',
  telescope: 'At his telescope.',
}
// A visitor by name: Daisy, Mom, or a mon of your team
const visitorTitle = (visitor) => (visitor.mon ? '🐾 ' + t('{name}, of your team', { name: displayName(visitor.mon) }) : visitor.npc === 'mom' ? '👩 ' + t('Mom') : '👧 ' + t('Daisy'))
// A tank's kinds, or its words while it has none
const tankLine = (kinds, words, empty) => (kinds.length > 0 ? t(words, { mons: andList(kinds.map(displayName)) }) : t(empty))
const SPOT_CARDS = {
  photo: (data, i) => {
    const one = data.studied[i]
    const name = displayName(one.key)
    return ['📌 ' + name + ' · ' + studiedDay(one), '📝 ' + t(one.note, { name }), ...(data.photoResearch[i] ? [data.photoResearch[i]] : []), t('👆 A click opens its Pokédex entry.')]
  },
  board: (data) => [data.studied.length > 0 ? t('📌 His corkboard: the mons he studied, {n} so far.', { n: data.studied.length }) : t('📌 His corkboard waits for the mons he studies.')],
  rack: () => ['🏆 ' + t("Every ball of Kurt's in your Box! Professor Oak hangs a ball rack on his wall.")],
  tracey: (data) => ['✏️ ' + t("Tracey, Professor Oak's assistant"), data.sketches[0] ? t('His latest sketch: {mon}.', { mon: displayName(data.sketches[0].key) }) : t('His sketchbook waits for your Pokémon.')],
  crystal: () => ['💎 ' + t("A glass figurine of the Crystal Onix you met, made by Sunburst Island's glassblowers.")],
  wall: (data) => [t('🗺️ His map of Kanto: a pin for every {n} kinds researched.', { n: RESEARCH_PER_PIN }), ...ratingLines(data).map((line) => '📕 ' + line)],
  desk: (data) => ['🖥️ ' + t('His research desk'), ...assignmentLines(data).map((line) => '📋 ' + line), ...data.research],
  balls: (data) => ['🎯 ' + t('What to catch next'), ...data.advice],
  shelf: (data) => ['💡 ' + data.tip],
  incubator: (data) => ['🥚 ' + t('His incubator'), ...incubatorLines(data), ...data.incubatorRoles.map((view) => roleLine(INCUBATOR_BOARD, view)).filter(Boolean)],
  exam: (data) => ['🔍 ' + t('His examination table'), ...specimenLines(data)],
  aquarium: (data) => [tankLine(data.growth.aquarium, '🐟 The aquarium, with your Water kinds: {mons}.', '🐟 The aquarium, waiting for a Water kind of yours.')],
  terrarium: (data) => [tankLine(data.growth.terrarium, '🌿 The terrarium, with your Grass kinds: {mons}.', '🌿 The terrarium, waiting for a Grass kind of yours.')],
  telescope: () => [t('🔭 His telescope: on a clear night, now and then, a shooting star.')],
  oak: (data, i, room) => ['🧑‍🔬 ' + t('Professor Oak'), t(room.oak.nap ? 'Dozing at his desk. Shh!' : room.oak.walking || !OAK_AT[room.oak.target] ? 'On his way across the lab.' : OAK_AT[room.oak.target])],
  visitor: (data, i, room) => [visitorTitle(room.visitor), ...(visitorLine(room.visitor) ? [visitorLine(room.visitor)] : [])],
}
const wrapped = (width) => (line) => wrapLines(line.split(' '), (word) => cellsOf(word) + 1, width + 1).map((words) => words.join(' '))
// Oak's and a visitor's cards from the room as it steps, which knows where he's going and what the
// visitor says
function sceneSpots(data, scene, columns) {
  const room = S.labRoom ?? freshRoom()
  const width = Math.min(CARD_COLUMNS, Math.floor(roomColumns(columns, LAB_SIZE)) - CARD_PADDING)
  return labSpots(scene).map((spot) => {
    const press = spot.thing === 'photo' ? LAB_PHOTO + spot.photo + ':' + data.studied[spot.photo].key : LAB_SPOT + spot.thing
    return boxSpot(press, spot.box, LAB_SIZE, SPOT_CARDS[spot.thing](data, spot.photo, room).flatMap(wrapped(width)))
  })
}

// The tab in a terminal: the assignment, what to catch next, the tip, the rating, the research
// desk, the specimen and the incubator, and how full the shelf is
export function labText(data) {
  return [
    "🧪 " + t("Professor Oak's Lab"),
    ...assignmentLines(data).map((line) => '📋 ' + line),
    ...data.advice,
    '💡 ' + data.tip,
    ...ratingLines(data),
    ...(data.registry.counts.length > 0 ? [registryLine(data.registry)] : []),
    ...data.research,
    ...(isOpen('specimen') ? specimenLines(data) : []),
    ...(isOpen('specimen') && data.specimen?.until === null ? [t('/pokemon specimen send sends it.')] : []),
    ...(data.incubator ? incubatorLines(data) : []),
    ...data.incubatorRoles.flatMap((view) => roleWords(INCUBATOR_BOARD, view)),
    ...(data.sketches ? ['✏️ ' + sketchbookLine(data)] : []),
    t("Who's that Pokémon? shelf: {n} so far.", { n: data.shelf.length }),
    ...(data.typeShelf.length > 0 ? [rightSoFar(data)] : []),
    ...(data.loreShelf.length > 0 ? [loreRightSoFar(data)] : []),
    t('/pokemon oak lists his notes.'),
  ].join('\n')
}

// Tracey's sketchbook in words: how many of your kinds he has sketched
const sketchbookLine = (data) => t('{n} of the {total} kinds you have caught sketched, one a day of work.', { n: data.sketches.length, total: data.sketchable })

// The scenes of the Orange Crew's trials on their cards, each its trial and its day under it, as many
// to a row as the pane has room for
const TRIAL_PX = 2
const TRIALS_ACROSS = 3
const trialTitle = ({ key, raced }) =>
  ({ cissy: t("Cissy's targets"), danny: raced ? t('The race with Danny') : t("Danny's peak"), rudy: t('On the waves with Rudy'), luana: t('Two by two with Luana'), drake: t('The final with Drake') })[key]
function trialRows(elements, trials, columns) {
  if (trials.length === 0) return []
  const cards = trials.map((one) => {
    const { svg, size } = trialCard(one)
    return { key: 'trial-' + one.key, alt: trialTitle(one), svg, size: size.map((n) => n * TRIAL_PX), off: true, lines: [trialTitle(one), fullDate(new Date(one.at))] }
  })
  const room = Math.floor((columns * DESKTOP_CELL_PX) / (cards[0].size[0] + 2 * DESKTOP_CELL_PX))
  return [elements.Text({ bold: true, children: [t('The trials at sea')] }), pictureGrid(elements, cards, Math.max(1, Math.min(TRIALS_ACROSS, room)), 'lab-trial')]
}

// His sketchbook, the trials' scenes first, then the kinds, newest first, SKETCHES_SHOWN of them: each sketch on its card, its mon and its day
// under it, a wide one's card smaller, to fit the narrowest cell of the grid
const SKETCHES_SHOWN = 12
const SKETCH_PX = 2
const SKETCH_WIDEST = 72
function sketchbookRows(elements, data, columns) {
  const { Text } = elements
  const trials = trialRows(elements, data.trials, columns)
  if (data.sketches.length === 0) return [...trials, Text({ dimColor: true, children: [t('Nothing sketched yet. Tracey draws one of your kinds a day of work.')] })]
  const shown = data.sketches.slice(0, SKETCHES_SHOWN)
  const card = (one) => {
    const { svg, size } = sketchCard(one.key)
    const px = Math.min(SKETCH_PX, SKETCH_WIDEST / size[0])
    return { key: one.key, alt: t("Tracey's sketch of {mon}", { mon: displayName(one.key) }), svg, size: size.map((n) => Math.round(n * px)), off: true, lines: [displayName(one.key), studiedDay(one)] }
  }
  const more = data.sketches.length - shown.length
  return [
    ...trials,
    Text({ children: [sketchbookLine(data)] }),
    pictureGrid(elements, shown.map(card), Math.min(shown.length, dexGrid(columns, 0).across), 'lab-sketch'),
    ...(more > 0 ? [Text({ dimColor: true, children: [t('And {n} more on earlier pages.', { n: more })] })] : []),
  ]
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

// His notes by day, the newest NOTES_SHOWN, newest first, each with its time, the rest counted
function noteRows({ Box, Text }, data) {
  if (data.notes.length === 0) return [Text({ dimColor: true, children: [t('Nothing here yet.')] })]
  const older = Math.max(0, data.notes.length - NOTES_SHOWN)
  const days = journalDays(data.notes.slice(older), data.now).map(({ day, entries }) =>
    Box({ flexDirection: 'column', children: [Text({ bold: true, children: [day] }), ...entries.map((n) => Text({ children: [n.time + ' ' + n.text] }))] }),
  )
  return [...days, ...(older > 0 ? [Text({ dimColor: true, children: [t('And {n} older notes.', { n: older })] })] : [])]
}

// His research desk: what the research has come to, and the mons he studied in a frame of their
// own under it, folded under its title; none with neither
function deskRows(elements, data, columns) {
  const { Box, Text } = elements
  const studied = isOpen('specimen') ? studiedLines(data) : []
  if (data.research.length === 0 && studied.length === 0) return []
  const fold = studied.length > 0 ? [tabFold(elements, { name: 'lab-studied', title: '📌 ' + t('STUDIED MONS'), framed: true }, studied.map((line) => Text({ children: [line] })))] : []
  return [Box({ flexDirection: 'column', children: [sectionBreak(elements, '🔬 ' + t('RESEARCH DESK'), columns), ...data.research.map((line) => Text({ children: [line] })), ...fold] })]
}

// The incubator's helpers from your Box under it, each role in a frame of its own
const helperRows = (elements, data) =>
  data.incubatorRoles.length > 0
    ? [elements.Text({ bold: true, children: [t('🧑‍🔬 Helpers from your Box')] }), ...data.incubatorRoles.map((view) => roleSection(elements, INCUBATOR_BOARD, view, { open: Boolean(S.incubatorRegisterOpen[view.role]), sort: S.incubatorRegisterSort[view.role] ?? 'dex' }))]
    : []

// /pokemon incubator [fire|electric [auto|manual|none|<mon>|list [sort]]]: the incubator's helpers,
// a role's helpers picked so, one picked, none, or its register sorted as asked
export async function incubatorCommand($, typed) {
  const [role, ...rest] = typed.toLowerCase().split(' ')
  if (!role) return { text: (await incubatorRoles($)).flatMap((view) => roleWords(INCUBATOR_BOARD, view)).join('\n') }
  if (!INCUBATOR_ROLES.includes(role)) return { text: t('The incubator has two roles: {roles}.', { roles: INCUBATOR_ROLES.join(', ') }) }
  const acts = { view: async () => (await incubatorRoles($)).find((view) => view.role === role), setMode: (mode) => setHelperMode($, INCUBATOR_JOB, role, mode), pick: (name) => pickHelper($, INCUBATOR_JOB, role, name) }
  return roleCommand(INCUBATOR_BOARD, role, { asked: rest.join(' '), typed: typed.split(' ').slice(1).join(' ') }, acts)
}

// The Lab's own presses of the incubator's helpers: a role's helpers picked so, one picked, its
// register folded, or sorted
export const isIncubatorPress = (key) => isRolePress(INCUBATOR_BOARD, key)
export function pressIncubatorTab($, key) {
  return pressHelpers($, INCUBATOR_JOB, key, { folds: labFolds(), sortKey: 'incubatorRegisterSort' })
}

// A fold's rows, built only while it's open, as the Lab draws often
const whenOpen = (name, rows) => (S.tabsOpen.includes(name) ? rows() : [])
// The tab on the desktop, columns wide, the room a whole number of CSS pixels a pixel, and what a
// visitor says under it
export function labScreen(elements, data, columns) {
  const { Box, Text } = elements
  const scene = labScene(data)
  const room = labRoom(scene)
  S.labSent = room
  const said = visitorLine(S.labRoom?.visitor)
  return Box({
    flexDirection: 'column',
    gap: 1,
    paddingX: 1,
    children: [
      Box({ flexDirection: 'column', children: [roomLayers(elements, room, { alt: t('Professor Oak in his lab'), columns, size: LAB_SIZE, touch: { key: 'lab-spots', spots: sceneSpots(data, scene, columns) } }), ...(said ? [Text({ dimColor: true, children: [said] })] : [])] }),
      ...section(elements, '📋 ' + t("TODAY'S ASSIGNMENT"), assignmentLines(data), { columns }),
      ...section(elements, '🎯 ' + t('WHAT TO CATCH NEXT'), data.advice, { columns }),
      ...section(elements, '💡 ' + t('TIP OF THE DAY'), [data.tip], { columns }),
      Box({ flexDirection: 'column', children: [sectionBreak(elements, '📕 ' + t('POKÉDEX RATING'), columns), ...ratingLines(data).map((line) => Text({ children: [line] }))] }),
      ...(data.registry.counts.length === 0 ? [] : [tabFold(elements, { name: 'lab-balls', title: '⚪ ' + t('BALL REGISTRY'), framed: true, frame: data.registry.rack ? FRAME_GOLD : undefined }, whenOpen('lab-balls', () => registryRows(elements, data.registry)))]),
      ...(data.sketches ? [tabFold(elements, { name: 'lab-sketches', title: '✏️ ' + t("TRACEY'S SKETCHBOOK"), framed: true }, whenOpen('lab-sketches', () => sketchbookRows(elements, data, columns - 4)))] : []),
      ...deskRows(elements, data, columns),
      ...(isOpen('specimen') ? section(elements, '🔍 ' + t('SPECIMEN'), specimenLines(data), { columns, after: data.specimen?.until === null ? [buttonsClient(elements, 'specimen-send', [{ key: 'specimen-send', label: t('🔍 Send it to Professor Oak'), variant: 'primary', frame: FRAME_GOLD }])] : [] }) : []),
      ...(data.incubator ? section(elements, '🥚 ' + t('INCUBATOR'), incubatorLines(data), { columns, after: helperRows(elements, data) }) : []),
      // His quizzes, a frame each, folded under its title
      Box({
        flexDirection: 'column',
        gap: 1,
        children: [
          sectionBreak(elements, '🎓 ' + t('QUIZZES'), columns),
          tabFold(elements, { name: 'lab-shelf', title: '❓ ' + t("WHO'S THAT POKÉMON?"), framed: true }, whenOpen('lab-shelf', () => shelfRows(elements, data, columns - 4))),
          tabFold(elements, { name: 'lab-quiz', title: '🧩 ' + t('TYPE QUIZ'), framed: true }, whenOpen('lab-quiz', () => (data.typeShelf.length > 0 ? typeShelfLines(data).map((line) => Text({ children: [line] })) : [Text({ dimColor: true, children: [t('Nothing here yet. Professor Oak asks once a week, from Wednesday.')] })]))),
          tabFold(elements, { name: 'lab-lorequiz', title: '📚 ' + t('LORE QUIZ'), framed: true }, whenOpen('lab-lorequiz', () => (data.loreShelf.length > 0 ? loreShelfLines(data).map((line) => Text({ children: [line] })) : [Text({ dimColor: true, children: [t('Nothing here yet. Professor Oak asks once a week, from Friday.')] })]))),
        ],
      }),
      // What he kept from before, folded under its title in a frame of its own
      sectionBreak(elements, '🗄 ' + t('ARCHIVE'), columns),
      tabFold(elements, { name: 'lab-notes', title: '📜 ' + t('NOTES'), framed: true }, whenOpen('lab-notes', () => noteRows(elements, data))),
    ],
  })
}

// The Lab's folds, its sections and the incubator's registers, one open at a time
export function labFolds() {
  return { ...tabFolds(['lab-balls', 'lab-sketches', 'lab-studied', 'lab-shelf', 'lab-quiz', 'lab-lorequiz', 'lab-notes']), ...Object.fromEntries(INCUBATOR_ROLES.map((role) => [role, roleFold('incubatorRegisterOpen', role)])) }
}
