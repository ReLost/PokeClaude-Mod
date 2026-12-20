import { test, expect } from '../tests/kit.ts'
import { ANSWERED, nodesOf, propsOf, run } from '../tests/helpers.ts'
import { clientIn, mount, startedWith, textOf } from '../tests/desktop.ts'
import { cellsOf } from './cells.js'
import { LAB_SIZE, labLook, labSpots, STATIONS } from './lab-art.js'
import { roomColumns } from './play/panes.js'
import { NOTHING_GROWN, roomOf, SCENE } from '../tests/labscene.ts'
import { glassColors, glinted } from './glass.js'
import { OAK_TIPS, tipOfDay } from './oaktips.js'
import { quizShelfOf } from './play/quiz.js'
import { weekOf } from './weekly.js'
import { DEX } from './dex.js'
import { LAB_FRAME_TICKS, stepLab } from './play/labpane.js'
import { freshRoom, stepRoom, visitorLine } from './play/labroom.js'
import { S } from './state.js'
import { dayKey } from './dates.js'

// Professor Oak's Lab: a tab from Trainer Lv. 4, his lab a room he walks about, his tip of the
// day, his rating, the research desk, the quiz shelf, and his notes; Cozy mode sets it aside

const NOTE = { at: 0, kind: 'oak', text: 'Rain! It comes when a few commands fail close together.' }
const NOON = new Date(2026, 11, 1, 12).getTime()
const OPEN = { open: ['desk', 'balls', 'board'], teamMons: [], aquarium: false }

test("the lab's picture blinks, steams, and flickers by its frame, each look kept once made", () => {
  // Never on the first frame, so the tab doesn't open on his eyes shut, and one frame in seven
  expect(labLook(0)).toEqual({ blink: false, steam: 0, lit: true })
  expect(labLook(3)).toEqual({ blink: true, steam: 0, lit: false })
  expect([...Array(14).keys()].filter((f) => labLook(f).blink)).toEqual([3, 10])
  expect(roomOf({ frame: 0 }).front).not.toBe(roomOf({ frame: 1 }).front)
  expect(roomOf({ frame: 0 }).front).toBe(roomOf({ frame: 60 }).front)
  // Fish swim on past the looks' round, so with an aquarium each frame is its own
  const fish = { ...NOTHING_GROWN, aquarium: ['magikarp'] }
  expect(roomOf({ frame: 0, growth: fish }).front).not.toBe(roomOf({ frame: 60, growth: fish }).front)
})

test('the room by day and by night: its window, the light over it, and Oak asleep at his desk', () => {
  expect(roomOf().light).toBeNull()
  expect(roomOf({ sky: 'night' }).light).not.toBeNull()
  expect(roomOf({ sky: 'night' }).back).not.toBe(roomOf().back)
  expect(roomOf({ rain: true }).back).not.toBe(roomOf().back)
  expect(roomOf({ oak: { ...SCENE.oak, nap: true } }).front).not.toBe(roomOf().front)
  // The moon and a shooting star now and then once the telescope is in, on a clear night
  const telescope = { ...NOTHING_GROWN, telescope: true }
  expect(roomOf({ sky: 'night', growth: telescope }).front).not.toBe(roomOf({ growth: telescope }).front)
  expect(roomOf({ sky: 'night', growth: telescope, rain: true }).front).toBe(roomOf({ growth: telescope, rain: true }).front)
  expect(roomOf({ sky: 'night', growth: telescope, frame: 5 }).front).toBe(roomOf({ growth: telescope, frame: 5 }).front)
  expect(roomOf({ sky: 'night' }).front).toBe(roomOf().front)
})

test('what the research grows in the room, and the corkboard of the mons he studied', () => {
  expect(roomOf({ growth: { ...NOTHING_GROWN, aquarium: ['magikarp'] } }).front).not.toBe(roomOf().front)
  expect(roomOf({ growth: { ...NOTHING_GROWN, terrarium: ['oddish'] } }).front).not.toBe(roomOf().front)
  expect(roomOf({ growth: { ...NOTHING_GROWN, telescope: true } }).back).not.toBe(roomOf().back)
  expect(roomOf({ board: ['abra'] }).back).not.toBe(roomOf().back)
  // A kind the art doesn't know has no photo
  expect(roomOf({ board: ['missingno'] }).back).toBe(roomOf().back)
  // Your shiny ones shown shiny, on the board, in the tanks, and visiting
  expect(roomOf({ board: ['abra'], shiny: ['abra'] }).back).not.toBe(roomOf({ board: ['abra'] }).back)
  const tanks = { ...NOTHING_GROWN, aquarium: ['magikarp'], terrarium: ['oddish'] }
  expect(roomOf({ growth: tanks, shiny: ['magikarp'] }).front).not.toBe(roomOf({ growth: tanks }).front)
  expect(roomOf({ growth: tanks, shiny: ['oddish'] }).front).not.toBe(roomOf({ growth: tanks }).front)
  // Oak's Zs asleep come round as his other looks do, never swapped by a frame kept from before
  const napping = { ...SCENE.oak, nap: true }
  expect(roomOf({ oak: napping, frame: 4 }).front).not.toBe(roomOf({ oak: napping, frame: 64 }).front)
  const pikachu = { mon: 'pikachu', x: 12, y: 94, walking: false }
  expect(roomOf({ visitor: pikachu, shiny: ['pikachu'] }).front).not.toBe(roomOf({ visitor: pikachu }).front)
})

test('Oak walks a few pixels a step to his next station, stays a while from his coming, and walks to his desk to nap in the night', () => {
  S.nowMs = NOON
  const room = freshRoom()
  // His while at the desk up at once, the next station the first open other than it
  stepRoom(room, OPEN, () => 0)
  expect(room.oak.target).toBe('balls')
  stepRoom(room, OPEN, () => 0.5)
  expect(room.oak).toMatchObject({ x: STATIONS.desk[0] - 4, walking: true })
  let steps = 1
  while (room.oak.walking) {
    stepRoom(room, OPEN, () => 0.5)
    steps += 1
  }
  expect([room.oak.x, room.oak.y]).toEqual(STATIONS.balls)
  expect(steps).toBe(18)
  // His while there counted in steps from his coming however long the walk: 10 to 25 of them,
  // 17 here
  for (let i = 0; i < 17; i++) stepRoom(room, OPEN, () => 0.5)
  expect(room.oak.target).toBe('balls')
  stepRoom(room, OPEN, () => 0.5)
  expect(room.oak.target).toBe('board')
  // A station gone, as the exam table once the mon is back, sends him back to his desk
  room.oak.target = 'exam'
  stepRoom(room, OPEN, () => 0.5)
  expect(room.oak.target).toBe('desk')
  // Deep in the night he walks to his desk, and naps once there
  room.oak.x = STATIONS.balls[0]
  S.nowMs = new Date(2026, 11, 1, 0, 10).getTime()
  stepRoom(room, OPEN, () => 0.5)
  expect(room.oak).toMatchObject({ x: STATIONS.balls[0] + 4, nap: false, walking: true })
  for (let i = 0; i < 30; i++) stepRoom(room, OPEN, () => 0.5)
  expect(room.oak).toMatchObject({ x: STATIONS.desk[0], y: STATIONS.desk[1], nap: true })
  // Up again at six
  S.nowMs = new Date(2026, 11, 1, 6).getTime()
  stepRoom(room, OPEN, () => 0.5)
  expect(room.oak.nap).toBe(false)
})

test('a visitor walks in, says a word while in, stays a while from coming in, and goes; a mon of your team only while it can come', () => {
  S.nowMs = NOON
  const room = freshRoom()
  stepRoom(room, OPEN, () => 0)
  expect(room.visitor).toMatchObject({ npc: 'daisy', walking: true })
  // Nothing said while walking in, off the picture at first
  expect(visitorLine(room.visitor)).toBeNull()
  let steps = 0
  while (room.visitor.walking) {
    stepRoom(room, OPEN, () => 0.5)
    steps += 1
  }
  expect(steps).toBe(9)
  expect(visitorLine(room.visitor)).toBe('💬 Daisy: Grandpa, you forgot your lunch again!')
  // In for 20 steps from coming in, then out by the door
  for (let i = 0; i < 20; i++) stepRoom(room, OPEN, () => 0.5)
  expect(room.visitor).toMatchObject({ leaving: false })
  stepRoom(room, OPEN, () => 0.5)
  expect(room.visitor).toMatchObject({ leaving: true })
  expect(visitorLine(room.visitor)).toBeNull()
  for (let i = 0; i < 10; i++) stepRoom(room, OPEN, () => 0.5)
  expect(room.visitor).toBeNull()
  expect(visitorLine(null)).toBeNull()
  // The last of the kinds is the team's mon, watching the fish when there are any; with none to
  // send, the last is Mom
  const randoms = (...values) => () => values.shift() ?? 0.5
  room.oak.until = Infinity
  const team = { ...OPEN, teamMons: ['pikachu'], aquarium: true }
  stepRoom(room, team, randoms(0, 0.9, 0, 0.1))
  expect(room.visitor).toMatchObject({ mon: 'pikachu', line: 'Pikachu watches the fish in the aquarium.' })
  stepRoom(room, team, () => 0.5)
  expect(room.visitor).toMatchObject({ mon: 'pikachu' })
  // Put on show, picked as a buddy, or away meanwhile, it's gone from here at once
  stepRoom(room, OPEN, () => 0.5)
  expect(room.visitor).toBeNull()
  stepRoom(room, OPEN, randoms(0, 0.9, 0))
  expect(room.visitor).toMatchObject({ npc: 'mom' })
})

test("the tip of the day is the same all day, and another the next", () => {
  expect(tipOfDay('2026-11-30')).toBe(tipOfDay('2026-11-30'))
  expect(tipOfDay('2026-11-30')).not.toBe(tipOfDay('2026-12-01'))
  expect(OAK_TIPS.map((tip) => tip.text)).toContain(tipOfDay('2026-11-30'))
})

test("a tip of a feature not open yet waits for it", () => {
  const locked = new Set(OAK_TIPS.filter((tip) => tip.opens).map((tip) => tip.text))
  const days = [...Array(60).keys()].map((d) => new Date(2026, 10, 1 + d, 12).toISOString().slice(0, 10))
  for (const day of days) expect(locked.has(tipOfDay(day, () => false))).toBe(false)
  expect(days.some((day) => locked.has(tipOfDay(day)))).toBe(true)
})

test('the quiz shelf keeps only the weeks it should', () => {
  expect(quizShelfOf(null)).toEqual([])
  expect(quizShelfOf([{ week: '2026-11-23', mon: 'pikachu', right: true }, { week: 3, mon: 'pikachu' }, { week: '2026-11-30', mon: 'nobody' }, null, { week: '2026-11-16', mon: 'eevee', right: 'yes' }])).toEqual([
    { week: '2026-11-23', mon: 'pikachu', right: true },
    { week: '2026-11-16', mon: 'eevee', right: false },
  ])
})

test("the Lab opens at Trainer Lv. 4, its 🧪 in the pane's corner then and not before", async ($, on) => {
  await startedWith($, on, { trainerLevel: 3, showAll: false, mode: 'trainer', paneButtons: true })
  expect(await run($, 'lab')).toContain('🔒 That opens at Trainer Lv. 4.')
  const view = await mount($, 'pokemon', 'Pokémon', 110)
  expect(JSON.stringify(await view.drawn())).not.toContain('open-lab')
})

test('at Lv. 4 the corner has the Lab, and /pokemon lab opens it with his tip, rating, research desk, shelf, and notes', async ($, on) => {
  const { opened, clock } = await startedWith($, on, { tabsOpen: ['lab-studied', 'lab-shelf', 'lab-quiz', 'lab-notes'], trainerLevel: 4, showAll: false, mode: 'trainer', paneButtons: true, dexRated: 25, oakNotes: [NOTE] })
  const view = await mount($, 'pokemon', 'Pokémon', 110)
  expect(JSON.stringify(await view.drawn())).toContain('open-lab')
  const said = await run($, 'lab')
  expect(said).toContain('💡 ' + tipOfDay(dayKey(0), (feature) => !['bag', 'garden', 'quests', 'buddies'].includes(feature)))
  expect(said).toContain('25 kinds! Your Pokédex is filling up nicely.')
  expect(said).toContain('Next rating at 50 kinds:')
  expect(opened).toContain('lab')
  const tab = await mount($, 'lab', "Professor Oak's Lab", 80)
  await clock.advance(100)
  const shown = textOf(await tab.drawn())
  // The tab's own title names it, so the tab doesn't again
  expect(shown).not.toContain("🧪 Professor Oak's Lab")
  expect(shown).toContain('TIP OF THE DAY')
  expect(shown).toContain('POKÉDEX RATING')
  expect(shown).toContain('RESEARCH DESK')
  expect(shown).toContain('Nothing on the shelf yet.')
  expect(shown).toContain(NOTE.text)
})

test('the picture moves on as the Lab stays open', { timeoutMs: 60000 }, async ($, on) => {
  const { clock } = await startedWith($, on, { trainerLevel: 4, showAll: false, mode: 'trainer' })
  await mount($, 'pokemon', 'Pokémon', 110)
  await run($, 'lab')
  const tab = await mount($, 'lab', "Professor Oak's Lab", 80)
  // The picture's layers' sources, found by their alt
  const sourcesIn = (node) => (node?.props?.alt === 'Professor Oak in his lab' ? [node.props.source] : (node?.children ?? []).flatMap(sourcesIn))
  const picture = async () => sourcesIn(await tab.drawn()).join('')
  await clock.advance(100)
  const first = await picture()
  expect(first).toBeTruthy()
  await clock.advance(2100)
  expect(await picture()).not.toBe(first)
})

test("his 📜 Notes opens his Lab", async ($, on) => {
  const { opened, clock } = await startedWith($, on, { trainerLevel: 10, showAll: false, mode: 'trainer', oakNotes: [NOTE], oakNews: ['lore:bug'] })
  const view = await mount($, 'pokemon', 'Pokémon', 110)
  await clock.advance(1000)
  await view.press({ key: 'oak-notes', in: 'oak' })
  expect(opened).toContain('lab')
})

test("a quiz mon goes on the shelf once guessed, with its ✓ for a right guess, and the Lab shows it", async ($, on) => {
  const week = weekOf(dayKey(0))
  const { saved, clock } = await startedWith($, on, { tabsOpen: ['lab-studied', 'lab-shelf', 'lab-quiz', 'lab-notes'], trainerLevel: 10, showAll: false, mode: 'trainer', oakQuiz: { week, mon: 'pikachu', choices: ['pikachu', 'eevee', 'abra', 'zubat', 'oddish'], asked: dayKey(0) } })
  await run($, 'lab')
  const tab = await mount($, 'lab', "Professor Oak's Lab", 80)
  await clock.advance(100)
  expect(JSON.stringify(await tab.drawn())).toContain("Who's that Pokémon?")
  // The shadow in its own color
  expect(JSON.stringify(await tab.drawn())).toContain('fill=\\"#4a4a5c\\"')
  await run($, 'guess pikachu')
  expect(saved.quizShelf).toEqual([{ week, mon: 'pikachu', right: true }])
  await clock.advance(6000)
  expect(textOf(await tab.drawn())).toContain('Pikachu ✓')
})

test('a guess missed goes on the shelf when he shows it the next day', async ($, on) => {
  const week = weekOf(dayKey(0))
  const { saved } = await startedWith($, on, { trainerLevel: 10, showAll: false, mode: 'trainer', oakQuiz: { week, mon: 'eevee', choices: ['pikachu', 'eevee', 'abra', 'zubat', 'oddish'], asked: dayKey(-24 * 60 * 60 * 1000) } })
  await $.turn.complete(ANSWERED)
  expect(saved.quizShelf).toEqual([{ week, mon: 'eevee', right: false }])
})

test('Cozy mode sets the Lab aside: no button, and /pokemon lab says so', async ($, on) => {
  await startedWith($, on, { trainerLevel: 10, showAll: false, mode: 'cozy', paneButtons: true })
  expect(await run($, 'lab')).toContain('set aside in Cozy mode')
  const view = await mount($, 'pokemon', 'Pokémon', 110)
  expect(JSON.stringify(await view.drawn())).not.toContain('open-lab')
})

test('a save already past Lv. 4 hears of the Lab from Oak once, as it first loads after', async ($, on) => {
  const { saved } = await startedWith($, on, { trainerLevel: 10, showAll: false, mode: 'trainer', labTold: false })
  expect(saved.labTold).toBe(true)
  // In words of its own, as no level's news comes before it
  expect(saved.oakNews).toContain('lab')
})

test("Lv. 4's own word tells of the Lab with the Eggs, so Oak's queue still holds levels 2 to 4", async ($, on) => {
  const { saved } = await startedWith($, on, { trainerLevel: 1, showAll: false, mode: 'trainer', wildCaught: 1, turnsTotal: 150 })
  await $.turn.complete(ANSWERED)
  expect(saved.trainerLevel).toBe(4)
  expect(saved.oakNews).toEqual(['unlock:box', 'unlock:dex', 'unlock:party', 'unlock:card', 'unlock:friends', 'unlock:gyms', 'unlock:phone', 4])
})

test('a Lv. 4 reached in Cozy mode tells of the Lab once Cozy ends, and no load tells it again', async ($, on) => {
  const { saved } = await startedWith($, on, { trainerLevel: 4, showAll: false, mode: 'cozy', cozyLevels: [4], labTold: false })
  expect(saved.labTold).toBe(false)
  await run($, 'mode trainer')
  await $.turn.complete(ANSWERED)
  expect(saved.oakNews).toContain('cozylevels:4')
  expect(saved.labTold).toBe(true)
})

test('in Cozy mode /pokemon lab says it is set aside, whatever the level', async ($, on) => {
  await startedWith($, on, { trainerLevel: 2, showAll: false, mode: 'cozy' })
  expect(await run($, 'lab')).toContain('set aside in Cozy mode')
})

test('the rating never shows null, and follows the kinds caught past a step not yet told', async ($, on) => {
  await startedWith($, on, { trainerLevel: 4, showAll: false, mode: 'trainer', dexRated: 7 })
  const said = await run($, 'lab')
  expect(said).not.toContain('null')
  expect(said).toContain('No rating yet')
})

test('the shelf shows the newest 12, the rest counted, and a right guess made elsewhere still earns its ✓', async ($, on) => {
  const weeks = [...Array(15).keys()].map((i) => ({ week: '2026-0' + (1 + Math.floor(i / 4)) + '-1' + (i % 4), mon: 'pikachu', right: false }))
  const week = weekOf(dayKey(0))
  const { saved, clock } = await startedWith($, on, { tabsOpen: ['lab-studied', 'lab-shelf', 'lab-quiz', 'lab-notes'], trainerLevel: 10, showAll: false, mode: 'trainer', quizShelf: [...weeks, { week, mon: 'eevee', right: false }], oakQuiz: { week, mon: 'eevee', choices: ['pikachu', 'eevee', 'abra', 'zubat', 'oddish'], asked: dayKey(0) } })
  await run($, 'guess eevee')
  expect(saved.quizShelf.at(-1)).toEqual({ week, mon: 'eevee', right: true })
  await run($, 'lab')
  const tab = await mount($, 'lab', "Professor Oak's Lab", 80)
  await clock.advance(100)
  const shown = textOf(await tab.drawn())
  expect(shown).toContain('Eevee ✓')
  expect(shown).toContain('And 4 more from earlier weeks.')
  // Eevee and the 11 newest of the rest, 12 in all
  expect(JSON.stringify(await tab.drawn()).match(/"alt":"Pikachu"/g)).toHaveLength(11)
})

test("this week's quiz shown before the shelf kept them goes on it at the next turn, and a try-out stays off", async ($, on) => {
  const week = weekOf(dayKey(0))
  const { saved } = await startedWith($, on, { trainerLevel: 10, showAll: false, mode: 'trainer', oakQuiz: { week, mon: 'abra', choices: ['pikachu', 'eevee', 'abra', 'zubat', 'oddish'], asked: dayKey(0), answered: 'right' } })
  await $.turn.complete(ANSWERED)
  expect(saved.quizShelf).toEqual([{ week, mon: 'abra', right: true }])
})

test('a quiz tried by the debug command stays off the shelf', async ($, on) => {
  const { saved } = await startedWith($, on, { trainerLevel: 10, showAll: false, mode: 'trainer', debug: true })
  await run($, 'quiz')
  await run($, 'guess ' + saved.oakQuiz.mon)
  expect(saved.oakQuiz.answered).toBe('right')
  expect(saved.quizShelf ?? []).toEqual([])
})

test("a quiz tried by the debug command, still waiting for its guess, isn't the shelf's shadow", async ($, on) => {
  await startedWith($, on, { trainerLevel: 10, showAll: false, mode: 'trainer', debug: true })
  await run($, 'quiz')
  const tab = await mount($, 'lab', "Professor Oak's Lab", 80)
  expect(JSON.stringify(await tab.drawn())).not.toContain('#4a4a5c')
})

test("a frame of the picture asked for and not drawn, as a tab out of sight isn't, holds the next back a while", async ($, on) => {
  await startedWith($, on, { trainerLevel: 4, showAll: false, mode: 'trainer' })
  const data = { growth: NOTHING_GROWN, studied: [], trophies: SCENE.trophies, incubator: null, specimen: null }
  const later = LAB_FRAME_TICKS * 5
  Object.assign(S, { openTabs: new Set(['lab']), desktopOn: true, labFrames: 0, tick: 1000 * later, nowMs: NOON, labDrawnAt: 0, labAskedAt: null, labHeld: { key: '', data }, labRoom: null, labSent: null })
  // No visitor walking in meanwhile
  const random = () => 0.5
  stepLab(random)
  expect(S.labFrames).toBe(1)
  // A step a frame, none between
  const step = S.labRoom.step
  S.tick += 5
  stepLab(random)
  expect(S.labRoom.step).toBe(step)
  S.tick += later - 5
  stepLab(random)
  expect(S.labFrames).toBe(1)
  S.labDrawnAt = S.tick
  S.tick += later
  stepLab(random)
  expect(S.labFrames).toBe(2)
  // Oak staying at his desk, nothing new to show, nothing asked for
  S.labDrawnAt = S.tick
  Object.assign(S.labRoom.oak, { x: STATIONS.desk[0], y: STATIONS.desk[1], target: 'desk', until: Infinity })
  stepLab(random)
  expect(S.labFrames).toBe(3)
  S.labDrawnAt = S.tick
  stepLab(random)
  expect(S.labFrames).toBe(3)
  // Below the Lab's level none at all
  Object.assign(S, { trainerLevel: 3, labDrawnAt: S.tick })
  S.tick += later
  stepLab(random)
  expect(S.labFrames).toBe(3)
})

test('the mons he studied listed at his research desk in a frame of their own, newest first with their day and his note, the rest counted', async ($, on) => {
  const specimens = Array.from({ length: 10 }, (_, i) => ({ key: i === 9 ? 'abra' : 'rattata', day: '2026-11-' + String(10 + i), note: '{name} was a perfect patient.' }))
  await startedWith($, on, { tabsOpen: ['lab-studied', 'lab-shelf', 'lab-quiz', 'lab-notes'], trainerLevel: 6, showAll: false, mode: 'trainer', specimens: [...specimens, { key: 'pidgey', day: 'never', note: 'made up' }, { key: 'constructor', day: '2026-11-25', note: '{name} was a perfect patient.' }] })
  const tab = await mount($, 'lab', "Professor Oak's Lab", 80)
  const text = textOf(await tab.drawn())
  expect(JSON.stringify(await tab.drawn())).toContain('▾ 📌 STUDIED MONS')
  expect(text).toContain('Nov 19 · Abra was a perfect patient.')
  expect(text.indexOf('Nov 19 · ')).toBeLessThan(text.indexOf('Nov 18 · '))
  expect(text).not.toContain('Nov 11 · ')
  expect(text).toContain('And 2 studied before them.')
  expect(text).not.toContain('made up')
  expect(text).not.toContain('25.11')
})

test('the Lab keeps his quizzes in a section of their own, a frame each, and only his notes in the archive, in a frame too', async ($, on) => {
  const specimens = [{ key: 'abra', day: '2026-11-19', note: '{name} was a perfect patient.' }]
  await startedWith($, on, { tabsOpen: ['lab-studied', 'lab-shelf'], trainerLevel: 6, showAll: false, mode: 'trainer', specimens })
  const drawn = await (await mount($, 'lab', "Professor Oak's Lab", 80)).drawn()
  const text = textOf(drawn)
  // Each frame's title, the ball registry's under the rating, the studied mons' under the desk, the
  // quizzes' under their own section
  const frames = nodesOf(drawn).filter((n) => n.type === 'Box' && propsOf(n).borderStyle === 'round' && propsOf(n).borderColor === 'inactive')
  const titles = frames.map((n) => nodesOf(n).find((c) => c.type === 'Client')?.props?.props?.buttons?.[0]?.label).filter(Boolean)
  expect(titles).toEqual(['▸ ⚪ BALL REGISTRY', '▾ 📌 STUDIED MONS', "▾ ❓ WHO'S THAT POKÉMON?", '▸ 🧩 TYPE QUIZ', '▸ 📚 LORE QUIZ', '▸ 📜 NOTES'])
  const json = JSON.stringify(drawn)
  expect(json).toContain('RESEARCH DESK')
  expect(json.indexOf('RESEARCH DESK')).toBeLessThan(json.indexOf('STUDIED MONS'))
  expect(json.indexOf('STUDIED MONS')).toBeLessThan(json.indexOf('QUIZZES'))
  expect(json.indexOf('QUIZZES')).toBeLessThan(json.indexOf('TYPE QUIZ'))
  expect(json.indexOf('LORE QUIZ')).toBeLessThan(json.indexOf('ARCHIVE'))
  expect(json.indexOf('ARCHIVE')).toBeLessThan(json.indexOf('NOTES'))
  expect(text).toContain('Nov 19 · Abra was a perfect patient.')
})

test("the pointer on a thing of the Lab's room tells of it, and a click on a photo opens its mon's Pokédex entry", { timeoutMs: 60000 }, async ($, on) => {
  const specimens = [{ key: 'abra', day: '2026-11-19', note: '{name} was a perfect patient.' }, { key: 'rattata', day: '2026-11-20', note: '{name} tried to eat my notebook.' }]
  const dex = { abra: { seen: 1, caught: 1 }, rattata: { seen: 1, caught: 1 } }
  // A filter that hides it, as studied mons are caught, shows every kind again for it
  const { opened, clock, saved } = await startedWith($, on, { trainerLevel: 6, showAll: false, mode: 'trainer', specimens, dex, dexShow: 'missing' }, {}, { now: NOON })
  const tab = await mount($, 'lab', "Professor Oak's Lab", 80)
  const spots = (await clientIn(tab, 'lab-spots')).props.spots
  const of = (press: string) => spots.find((spot) => spot.press === press)
  // The newest photo first
  const photo = of('lab-photo:0:rattata').card
  expect(photo.slice(0, 2)).toEqual(['📌 Rattata · Nov 20', '📝 Rattata tried to eat my notebook.'])
  expect(photo[2]).toStartWith('🔬 Research Lv. ')
  expect(photo.at(-1)).toBe('👆 A click opens its Pokédex entry.')
  expect(of('lab-photo:1:abra').card[0]).toBe('📌 Abra · Nov 19')
  expect(of('lab-spot:desk').card[0]).toBe('🖥️ His research desk')
  expect(of('lab-spot:balls').card[0]).toBe('🎯 What to catch next')
  expect(of('lab-spot:shelf').card[0]).toStartWith('💡 ')
  expect(of('lab-spot:board').card.join(' ')).toBe('📌 His corkboard: the mons he studied, 2 so far.')
  expect(of('lab-spot:telescope')).toBeUndefined()
  // Oak, in front of the stations, says what he's doing
  expect(spots[0].press).toBe('lab-spot:oak')
  expect(spots[0].card[0]).toBe('🧑‍🔬 Professor Oak')
  expect(spots[0].card[1]).toMatch(/^(At |By |Checking|Feeding|Watering|On his way|Dozing)/)
  // Every card's line wrapped to fit
  expect(spots.every((spot) => spot.card.every((line: string) => cellsOf(line) <= 44))).toBe(true)
  // A photo before the corkboard it hangs on, so the photo takes the pointer
  expect(spots.findIndex((spot) => spot.press === 'lab-photo:0:rattata')).toBeLessThan(spots.findIndex((spot) => spot.press === 'lab-spot:board'))
  await tab.resize({ columns: 80, rows: 24, in: 'lab-spots' })
  const spot = of('lab-photo:0:rattata')
  const x = Math.floor(((spot.left + spot.right) / 2) * 80)
  const y = Math.floor(((spot.top + spot.bottom) / 2) * 24)
  for (const type of ['down', 'up']) await tab.pointer({ type, x, y, button: 'left', in: 'lab-spots' })
  await clock.advance(100)
  expect(opened).toContain('pokedex')
  const pokedex = await mount($, 'pokedex', 'Pokédex', 80)
  expect(saved.dexShow).toBe('all')
  expect(textOf(await pokedex.drawn())).toContain('#019 Rattata')
  expect(textOf(await pokedex.drawn())).toContain('🔬 Research Lv. ')
})

test('Oak and a visitor stand in front of the stations behind them, each a spot of their own over where they are drawn', () => {
  const scene = { ...SCENE, visitor: { npc: 'daisy', x: 30, y: 70, walking: false } }
  const spots = labSpots(scene)
  expect(spots.slice(0, 2).map((spot) => spot.thing)).toEqual(['oak', 'visitor'])
  const [x, y, wide, tall] = spots[0].box
  expect([x, y + tall]).toEqual([SCENE.oak.x, SCENE.oak.y])
  expect(wide).toBeGreaterThan(0)
  // Oak at his desk is over the desk, and takes the pointer first
  const desk = spots.find((spot) => spot.thing === 'desk').box
  expect(x < desk[0] + desk[2] && x + wide > desk[0]).toBe(true)
  expect(labSpots({ ...SCENE, visitor: { mon: 'not-a-mon', x: 30, y: 70 } }).map((spot) => spot.thing)).not.toContain('visitor')
})

test("on a narrow tab the Lab's cards are wrapped to the room as drawn, not cut", async ($, on) => {
  const specimens = [{ key: 'rattata', day: '2026-11-20', note: '{name} tried to eat my notebook.' }]
  await startedWith($, on, { trainerLevel: 6, showAll: false, mode: 'trainer', specimens, dex: { rattata: { seen: 1, caught: 1 } } }, {}, { now: NOON })
  const tab = await mount($, 'lab', "Professor Oak's Lab", 50)
  const room = Math.floor(roomColumns(50, LAB_SIZE))
  expect(room).toBeLessThan(46)
  const spots = (await clientIn(tab, 'lab-spots')).props.spots
  expect(spots.every((spot) => spot.card.every((line: string) => cellsOf(line) <= room - 2))).toBe(true)
})

test('the picture is drawn a whole number of CSS pixels a pixel', async ($, on) => {
  const { clock } = await startedWith($, on, { trainerLevel: 4, showAll: false, mode: 'trainer' })
  await run($, 'lab')
  const tab = await mount($, 'lab', "Professor Oak's Lab", 42)
  await clock.advance(100)
  const sizeIn = (node) => (node?.props?.alt === 'Professor Oak in his lab' ? [node.props.width, node.props.height] : (node?.children ?? []).map(sizeIn).find(Boolean))
  expect(sizeIn(await tab.drawn())).toEqual([320, 192])
})

test("the Lab's 🧪 stands in the corner, framed in gold till its tab opens, never on the top row, and the Pokédex opens it too", async ($, on) => {
  const { opened, clock } = await startedWith($, on, { trainerLevel: 4, showAll: false, mode: 'trainer', paneButtons: true, optionsSeen: [] })
  const view = await mount($, 'pokemon', 'Pokémon', 110)
  const lab = async () => nodesOf(await view.drawn()).find((n) => n.type === 'Client' && propsOf(n).key === 'lab-corner')
  expect(propsOf(await lab()).props.buttons[0]).toMatchObject({ key: 'open-lab', label: '🧪', frame: 'warning' })
  expect(propsOf(nodesOf(await view.drawn()).find((n) => n.type === 'Client' && propsOf(n).key === 'card')).props.buttons.map((b) => b.key)).not.toContain('open-lab')
  await view.press({ key: 'open-lab', in: 'lab-corner' })
  expect(opened).toContain('lab')
  await clock.advance(100)
  expect(propsOf(await lab()).props.buttons[0].frame).toBeUndefined()
  const dex = await mount($, 'pokedex', 'Pokédex', 110)
  await clock.advance(100)
  opened.length = 0
  await dex.press({ key: 'open-lab', in: 'dex-lab' })
  expect(opened).toContain('lab')
})

test("a save past Lv. 4 whose Cozy levels hold the Lab's is told it by that level's word alone", async ($, on) => {
  // Lv. 4 kept by Cozy mode: no 'lab' at load, level 4's word once its levels are told
  const { saved } = await startedWith($, on, { trainerLevel: 4, showAll: false, mode: 'trainer', cozyLevels: [4], labTold: false })
  expect(saved.oakNews ?? []).not.toContain('lab')
  await $.turn.complete(ANSWERED)
  expect(saved.oakNews).toContain('cozylevels:4')
  expect(saved.labTold).toBe(true)
})

test("Cozy levels past the Lab's leave it to be told, not marked told", async ($, on) => {
  const { saved } = await startedWith($, on, { trainerLevel: 5, showAll: false, mode: 'cozy', cozyLevels: [5], labTold: false })
  await run($, 'mode trainer')
  await $.turn.complete(ANSWERED)
  expect(saved.labTold).not.toBe(true)
})

test("the 🧪's gold frame goes once the Lab's tab shows, however it opened", async ($, on) => {
  const { clock } = await startedWith($, on, { trainerLevel: 4, showAll: false, mode: 'trainer', optionsSeen: [] })
  const view = await mount($, 'pokemon', 'Pokémon', 110)
  const lab = async () => propsOf(nodesOf(await view.drawn()).find((n) => n.type === 'Client' && propsOf(n).key === 'lab-corner')).props.buttons[0]
  expect((await lab()).frame).toBe('warning')
  // A tab the desktop kept open, drawn with no press
  const tab = await mount($, 'lab', "Professor Oak's Lab", 80)
  await tab.drawn()
  await clock.advance(100)
  expect((await lab()).frame).toBeUndefined()
})

test('a narrow pane keeps the 🧪 in its corner, the corner wrapping onto more lines', async ($, on) => {
  await startedWith($, on, { trainerLevel: 4, showAll: false, mode: 'trainer' })
  const view = await mount($, 'pokemon', 'Pokémon', 20)
  const drawn = JSON.stringify(await view.drawn())
  expect(drawn).toContain('lab-corner')
  // The corner's column of lines, the innermost Box holding the 🧪 that stands its rows one over another
  const kids = (n: any) => n.children ?? propsOf(n).children ?? []
  const corner = nodesOf(await view.drawn()).filter((n) => n.type === 'Box' && propsOf(n).flexDirection === 'column' && propsOf(n).alignItems === 'flex-end' && JSON.stringify(n).includes('lab-corner')).at(-1)
  expect(kids(corner).length).toBeGreaterThan(1)
})

test("the day's tip stays as levels open, unless it was itself waiting for one", () => {
  const all = () => true
  const none = () => false
  const days = [...Array(60).keys()].map((d) => new Date(2026, 0, 1 + d, 12).toISOString().slice(0, 10))
  const open = days.filter((day) => !OAK_TIPS.find((tip) => tip.text === tipOfDay(day, all)).opens)
  expect(open.length).toBeGreaterThan(0)
  for (const day of open) expect(tipOfDay(day, none)).toBe(tipOfDay(day, all))
})

test("the shelf keeps prototype names out, and counts this week's shadow within its 12", async ($, on) => {
  expect(quizShelfOf([{ week: '2026-11-23', mon: 'constructor' }, { week: '2026-11-16', mon: 'toString' }])).toEqual([])
  const weeks = [...Array(15).keys()].map((i) => ({ week: '2026-0' + (1 + Math.floor(i / 4)) + '-1' + (i % 4), mon: 'pikachu', right: false }))
  const week = weekOf(dayKey(0))
  const { clock } = await startedWith($, on, { tabsOpen: ['lab-studied', 'lab-shelf', 'lab-quiz', 'lab-notes'], trainerLevel: 10, showAll: false, mode: 'trainer', quizShelf: weeks, oakQuiz: { week, mon: 'eevee', choices: ['pikachu', 'eevee', 'abra', 'zubat', 'oddish'], asked: dayKey(0) } })
  await run($, 'lab')
  const tab = await mount($, 'lab', "Professor Oak's Lab", 80)
  await clock.advance(100)
  const drawn = JSON.stringify(await tab.drawn())
  expect(drawn.match(/"alt":"Pikachu"/g)).toHaveLength(11)
  expect(textOf(await tab.drawn())).toContain('And 4 more from earlier weeks.')
})

test("a Lv. 4 Lab shows the day's first open tip, not one waiting for a feature", async ($, on) => {
  // A day whose tip waits for the Bag, the Garden, quests, or buddies
  const days = [...Array(120).keys()].map((d) => new Date(2026, 0, 1 + d, 12))
  const day = days.find((d) => OAK_TIPS.find((tip) => tip.text === tipOfDay(dayKey(d.getTime()))).opens)
  await startedWith($, on, { trainerLevel: 4, showAll: false, mode: 'trainer' }, {}, { now: day.getTime() })
  const said = await run($, 'lab')
  expect(said).not.toContain(tipOfDay(dayKey(day.getTime())))
  expect(said).toContain('💡 ' + tipOfDay(dayKey(day.getTime()), (feature) => !['bag', 'garden', 'quests', 'buddies'].includes(feature)))
})

test('the rating follows the kinds caught past a step not told yet', async ($, on) => {
  const dex = Object.fromEntries(DEX.slice(0, 26).map((key) => [key, { seen: 1, caught: 1 }]))
  await startedWith($, on, { trainerLevel: 4, showAll: false, mode: 'trainer', dex, dexRated: 10 })
  const said = await run($, 'lab')
  expect(said).toContain('25 kinds! Your Pokédex is filling up nicely.')
  expect(said).toContain('Next rating at 50 kinds: 24 to go.')
})

test('a broken rating saved off its steps is no rating at all', async ($, on) => {
  await startedWith($, on, { trainerLevel: 4, showAll: false, mode: 'trainer', dexRated: 5000 })
  const said = await run($, 'lab')
  expect(said).not.toContain('Every one of the 151')
  expect(said).toContain('No rating yet')
})

test("a save under Lv. 4, Cozy or not, is marked told, its level's own word to tell of the Lab", async ($, on) => {
  const { saved } = await startedWith($, on, { trainerLevel: 3, showAll: false, mode: 'cozy', labTold: false })
  expect(saved.labTold).toBe(true)
  expect(saved.oakNews ?? []).not.toContain('lab')
})

test("a save whose level 4 word still waits is told of the Lab there alone", async ($, on) => {
  const { saved } = await startedWith($, on, { trainerLevel: 10, showAll: false, mode: 'trainer', labTold: false, oakNews: [4] })
  expect(saved.labTold).toBe(true)
  expect(saved.oakNews).not.toContain('lab')
  expect(saved.oakNews).toContain(4)
  // His notes keep the Lab's own words, as level 4's were kept before it came
  expect((saved.oakNotes ?? []).some((n) => n.text.includes("Lab"))).toBe(true)
})

test("the 🧪's words move right to fit the pane rather than being cut, ending over it where they fit", async ($, on) => {
  const { clock } = await startedWith($, on, { trainerLevel: 4, showAll: false, mode: 'trainer', language: 'pl' })
  const view = await mount($, 'pokemon', 'Pokémon', 40)
  await view.post({ hover: 'corner-lab', over: true }, { in: 'lab-corner' })
  await clock.advance(100)
  const words = 'Laboratorium Prof. Oaka'
  const over = nodesOf(await view.drawn()).find((n) => n.type === 'Box' && propsOf(n).position === 'absolute' && JSON.stringify(n).includes(words))
  // 23 cells in a 40-column pane: their end moved right from over the 🧪, 17 from the right as
  // counted, to 15
  expect(propsOf(over).right).toBe(40 - 2 - words.length - 17)
  // As wide as the room left of their end, so the pane's left edge cuts none of them
  expect(propsOf(over).width).toBe(40 - 2 - (40 - 2 - words.length))
})

test("once you've met the Crystal Onix, its glass figurine stands atop the bookshelf, told under the pointer", () => {
  const trophies = { ...SCENE.trophies, crystal: true }
  expect(labSpots({ ...SCENE, trophies }).map((spot) => spot.thing)).toContain('crystal')
  expect(labSpots(SCENE).map((spot) => spot.thing)).not.toContain('crystal')
  expect(roomOf({ trophies }).back).not.toBe(roomOf().back)
  // Its glass: black the deepest blue, white still white, the edge never lit by a glint
  const glass = glassColors({ a: 0x000000, b: 0xffffff })
  expect(glass).toEqual({ a: 0x2c5c7c, b: 0xffffff })
  for (let tick = 0; tick < 100; tick++) expect(glinted(0x2c5c7c, 3, 4, tick)).toBe(0x2c5c7c)
  expect(Array.from({ length: 100 }, (_, tick) => glinted(0x94d4ec, 3, 4, tick))).toContain(0xffffff)
})
