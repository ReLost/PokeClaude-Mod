import { test, expect } from '../tests/kit.ts'
import { ANSWERED, nodesOf, propsOf, run } from '../tests/helpers.ts'
import { mount, startedWith, textOf } from '../tests/desktop.ts'
import { labLook, labSvg } from './lab-art.js'
import { OAK_TIPS, tipOfDay } from './oaktips.js'
import { quizShelfOf } from './play/quiz.js'
import { weekOf } from './weekly.js'
import { dayKey } from './journal.js'
import { DEX } from './dex.js'
import { LAB_FRAME_TICKS, stepLab } from './play/labpane.js'
import { S } from './state.js'

// Professor Oak's Lab: a tab from Trainer Lv. 4, his lab drawn and moving gently, his tip of the
// day, his rating, the research desk, the quiz shelf, and his notes; Cozy mode sets it aside

const NOTE = { at: 0, kind: 'oak', text: 'Rain! It comes when a few commands fail close together.' }

test("the lab's picture blinks, steams, and flickers by its frame, each look kept once made", () => {
  // Never on the first frame, so the tab doesn't open on his eyes shut, and one frame in seven
  expect(labLook(0)).toEqual({ blink: false, steam: 0, lit: true })
  expect(labLook(3)).toEqual({ blink: true, steam: 0, lit: false })
  expect([...Array(14).keys()].filter((f) => labLook(f).blink)).toEqual([3, 10])
  expect(labSvg(0)).not.toBe(labSvg(1))
  expect(labSvg(0)).toBe(labSvg(30))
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
  const { opened, clock } = await startedWith($, on, { trainerLevel: 4, showAll: false, mode: 'trainer', paneButtons: true, dexRated: 25, oakNotes: [NOTE] })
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
  expect(shown).toContain("Professor Oak's Lab")
  expect(shown).toContain('Tip of the day')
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
  // The picture's source, found by its alt
  const sourceIn = (node) => (node?.props?.alt === 'Professor Oak in his lab' ? node.props.source : (node?.children ?? []).map(sourceIn).find(Boolean))
  const picture = async () => sourceIn(await tab.drawn())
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
  const { saved, clock } = await startedWith($, on, { trainerLevel: 10, showAll: false, mode: 'trainer', oakQuiz: { week, mon: 'pikachu', choices: ['pikachu', 'eevee', 'abra', 'zubat', 'oddish'], asked: dayKey(0) } })
  await run($, 'lab')
  const tab = await mount($, 'lab', "Professor Oak's Lab", 80)
  await clock.advance(100)
  expect(JSON.stringify(await tab.drawn())).toContain("Who's that Pokémon?")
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
  expect(saved.oakNews).toContain(4)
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
  const { saved, clock } = await startedWith($, on, { trainerLevel: 10, showAll: false, mode: 'trainer', quizShelf: [...weeks, { week, mon: 'eevee', right: false }], oakQuiz: { week, mon: 'eevee', choices: ['pikachu', 'eevee', 'abra', 'zubat', 'oddish'], asked: dayKey(0) } })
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
  Object.assign(S, { openTabs: new Set(['lab']), desktopOn: true, labFrames: 0, tick: 1000 * LAB_FRAME_TICKS, labDrawnAt: 0, labAskedAt: null })
  stepLab()
  expect(S.labFrames).toBe(1)
  S.tick += LAB_FRAME_TICKS
  stepLab()
  expect(S.labFrames).toBe(1)
  S.labDrawnAt = S.tick
  S.tick += LAB_FRAME_TICKS
  stepLab()
  expect(S.labFrames).toBe(2)
  // Below the Lab's level none at all
  Object.assign(S, { trainerLevel: 3, labDrawnAt: S.tick })
  S.tick += LAB_FRAME_TICKS
  stepLab()
  expect(S.labFrames).toBe(2)
})

test('the picture is drawn a whole number of CSS pixels a pixel', async ($, on) => {
  const { clock } = await startedWith($, on, { trainerLevel: 4, showAll: false, mode: 'trainer' })
  await run($, 'lab')
  const tab = await mount($, 'lab', "Professor Oak's Lab", 42)
  await clock.advance(100)
  const sizeIn = (node) => (node?.props?.alt === 'Professor Oak in his lab' ? [node.props.width, node.props.height] : (node?.children ?? []).map(sizeIn).find(Boolean))
  expect(sizeIn(await tab.drawn())).toEqual([318, 132])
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
  expect(saved.oakNews).toContain(4)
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
  const { clock } = await startedWith($, on, { trainerLevel: 10, showAll: false, mode: 'trainer', quizShelf: weeks, oakQuiz: { week, mon: 'eevee', choices: ['pikachu', 'eevee', 'abra', 'zubat', 'oddish'], asked: dayKey(0) } })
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
