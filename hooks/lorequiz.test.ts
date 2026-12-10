import { test, expect } from '../tests/kit.ts'
import { HOUR, PANE, run, startedWith } from '../tests/helpers.ts'
import { mount, startedWith as startedOnDesktop, textOf } from '../tests/desktop.ts'
import { LORE_QUESTIONS } from './lorequestions.js'
import { loreQuizNewsOf, loreQuizOf, loreQuizTurn } from './play/lorequiz.js'
import { PL } from './lang/pl.js'
import { weekOf } from './weekly.js'
import { xpAt } from './levels.js'
import { S } from './state.js'
import { dayKey } from './dates.js'

// Professor Oak's weekly lore quiz: a question on Pokémon's own history, three answers to pick

const FULL = { value: 100, at: 0 }
const SAVE = { mon: 'haunter', showAll: true, stats: { haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true } } }
const TURN = { answer: 'ok', durationMs: 1000, isAborted: false, reason: 'answer' }
// A Thursday and the Friday after it, at noon
const THURSDAY = new Date(2026, 11, 10, 12).getTime()
const FRIDAY = new Date(2026, 11, 11, 12).getTime()
const IDS = Object.keys(LORE_QUESTIONS)
const weeksFrom = (monday: Date, n: number) => Array.from({ length: n }, (_, i) => dayKey(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 7 * i, 12).getTime()))

// Answers the same in Polish: names, kept as the games have them, and years
const SAME_IN_POLISH = ['Rhydon', 'Bulbasaur', 'Mew', 'Clefairy', 'Eevee', 'Bill', 'Silph Co.', 'Satoru Iwata', 'Shigeru Miyamoto', 'Junichi Masuda', '26', '28', '10', 'Sudowoodo', 'Snorlax', 'Bonsly', 'Munchlax', 'Wynaut', 'Pokérus', 'Ho-Oh', 'Lugia', 'Pokémon Snap', 'Pokémon Stadium', 'Hey You, Pikachu!', 'Mewtwo Strikes Back', 'The Power of One']

test('every question and answer has its Polish, names and years as they are', () => {
  expect(Object.values(LORE_QUESTIONS).filter((one) => !Object.hasOwn(PL, one.q))).toEqual([])
  const answers = Object.values(LORE_QUESTIONS).flatMap((one) => [one.right, ...one.wrong])
  expect(answers.filter((text) => !Object.hasOwn(PL, text) && !SAME_IN_POLISH.includes(text))).toEqual([])
  // Kept as they are, none has a Polish of its own anywhere, as Red once took the card frame's 'Czerwony'
  expect(SAME_IN_POLISH.filter((text) => Object.hasOwn(PL, text))).toEqual([])
  expect(Object.values(LORE_QUESTIONS).every((one) => one.wrong.length === 2 && !one.wrong.includes(one.right))).toBe(true)
})

test('any run of as many weeks as there are questions asks each once, the answers in an order of the week, the same all week', () => {
  for (const start of [new Date(2026, 0, 5), new Date(2026, 11, 7), new Date(2024, 2, 4), new Date(2031, 5, 16)]) {
    const weeks = weeksFrom(start, IDS.length)
    expect(new Set(weeks.map((week) => loreQuizOf(week).question)).size).toBe(IDS.length)
  }
  for (const week of weeksFrom(new Date(2026, 11, 7), 12)) {
    const { question, order } = loreQuizOf(week)
    expect([...order].sort()).toEqual([0, 1, 2])
    expect(loreQuizOf(week)).toEqual({ question, order })
    expect(loreQuizTurn(week)).toBeGreaterThanOrEqual(3)
    expect(loreQuizTurn(week)).toBeLessThanOrEqual(7)
  }
  // Not always in the same place
  expect(new Set(weeksFrom(new Date(2026, 0, 5), 12).map((week) => loreQuizOf(week).order.indexOf(0))).size).toBeGreaterThan(1)
})

test('his row asks the question with its answers to pick, and tells the answer, in English and in Polish', () => {
  const asked = loreQuizNewsOf('lorequiz:rhydon:1,0,2')
  expect(asked.says).toBe('Lore quiz! Which Pokémon is number 1 on the list Red and Blue keep inside the game? Pick your answer below.')
  expect(asked.choices).toEqual([
    { key: 'oak-lorequiz:rhydon:a', label: 'Bulbasaur' },
    { key: 'oak-lorequiz:rhydon:b', label: 'Rhydon' },
    { key: 'oak-lorequiz:rhydon:c', label: 'Mew' },
  ])
  expect(loreQuizNewsOf('lorequiz-answer:snorlax:missed')?.says).toBe("Last time's lore quiz? What wakes the Snorlax blocking the road? The Poké Flute!")
  S.language = 'pl'
  expect(loreQuizNewsOf('lorequiz-answer:pocket:right')?.says).toBe('Brawo! Czego skrótem jest nazwa „Pokémon”? Pocket Monsters. Proszę, jagoda za bystry umysł.')
  S.language = 'en'
  expect(loreQuizNewsOf('lorequiz:nothing:0,1,2')).toBeNull()
  expect(loreQuizNewsOf('lorequiz:rhydon:0,0,2')).toBeNull()
  expect(loreQuizNewsOf('lorequiz-answer:rhydon:maybe')).toBeNull()
})

test('a pick at the lore quiz is answered, a right one with a berry, a mon still answering the mon quiz', { timeoutMs: 60000 }, async ($, on) => {
  const today = dayKey(HOUR)
  const saved: Record<string, any> = { ...SAVE, loreQuiz: { week: weekOf(today), turns: 4, question: 'rhydon', order: [1, 0, 2], asked: today } }
  const { clock } = await startedWith($, on, saved, HOUR)
  const view = await $.ui.mount({ ...PANE, requestId: 'pokemon', surface: 'desktop' })
  await clock.advance(100)
  expect(await run($, 'guess pikachu')).toBe("Professor Oak has no Who's that Pokémon? waiting for you now.")
  expect(await run($, 'guess B')).toBe('Right: Rhydon!')
  expect(saved.loreQuiz.answered).toBe('right')
  expect(saved.loreQuizShelf).toEqual([{ week: weekOf(today), question: 'rhydon', right: true }])
  expect(Object.keys(saved.bag ?? {}).some((item) => item.endsWith('Berry'))).toBe(true)
  expect(await run($, 'guess b')).toBe('Professor Oak has no lore quiz waiting for you now.')
  await clock.advance(100)
  expect(JSON.stringify(await view.drawn())).toContain('Correct! Which Pokémon is number 1')
})

test('a wrong pick gets the answer and no berry', { timeoutMs: 60000 }, async ($, on) => {
  const today = dayKey(HOUR)
  const saved: Record<string, any> = { ...SAVE, loreQuiz: { week: weekOf(today), turns: 4, question: 'rhydon', order: [1, 0, 2], asked: today } }
  await startedWith($, on, saved, HOUR)
  expect(await run($, 'guess a')).toBe('Not quite: Rhydon.')
  expect(saved.loreQuiz.answered).toBe('wrong')
  expect(saved.loreQuizShelf).toEqual([{ week: weekOf(today), question: 'rhydon', right: false }])
  expect(Object.keys(saved.bag ?? {}).some((item) => item.endsWith('Berry'))).toBe(false)
})

test('he asks from Friday, on its turn, not on Thursday', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const week = weekOf(dayKey(THURSDAY))
  const thursday: Record<string, any> = { ...SAVE, turnsTotal: 100, loreQuiz: { week, from: 101 - loreQuizTurn(week) } }
  await startedWith($, on, thursday, THURSDAY)
  await $.turn.complete({ turnId: 't', ...TURN })
  expect(thursday.loreQuiz.asked).toBeUndefined()
})

test('on Friday, its turn come, he asks the week’s question', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const week = weekOf(dayKey(FRIDAY))
  const saved: Record<string, any> = { ...SAVE, turnsTotal: 100, loreQuiz: { week, from: 101 - loreQuizTurn(week) } }
  const { clock } = await startedWith($, on, saved, FRIDAY)
  await $.turn.complete({ turnId: 't', ...TURN })
  await clock.advance(2000)
  expect(saved.loreQuiz).toMatchObject({ asked: dayKey(FRIDAY), ...loreQuizOf(week) })
  expect(JSON.stringify(saved.oakNews)).toContain('lorequiz:' + loreQuizOf(week).question)
})

test('while his type quiz waits for its answer, the lore quiz waits a turn after it', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const week = weekOf(dayKey(FRIDAY))
  const saved: Record<string, any> = { ...SAVE, turnsTotal: 100, typeQuiz: { week, asked: dayKey(FRIDAY) }, loreQuiz: { week, from: 101 - loreQuizTurn(week) } }
  const { clock } = await startedWith($, on, saved, FRIDAY)
  await $.turn.complete({ turnId: 't1', ...TURN })
  await clock.advance(2000)
  expect(saved.loreQuiz.asked).toBeUndefined()
  saved.typeQuiz = { ...saved.typeQuiz, answered: 'right' }
  await $.turn.complete({ turnId: 't2', ...TURN })
  await clock.advance(2000)
  expect(saved.loreQuiz.asked).toBe(dayKey(FRIDAY))
})

test("a quiz's row left with no quiz behind it, as a backup put back may leave, holds the lore quiz back none, and /pokemon guess with none waiting clears a lore row left", { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const week = weekOf(dayKey(FRIDAY))
  const saved: Record<string, any> = { ...SAVE, turnsTotal: 100, oakNews: ['typequiz:Water:Fire,Grass,Rock,Normal'], loreQuiz: { week, from: 101 - loreQuizTurn(week) } }
  const { clock } = await startedWith($, on, saved, FRIDAY)
  await $.turn.complete({ turnId: 't1', ...TURN })
  await clock.advance(2000)
  expect(saved.loreQuiz.asked).toBe(dayKey(FRIDAY))
  saved.loreQuiz = { ...saved.loreQuiz, answered: 'right' }
  await clock.advance(10000)
  await run($, 'guess a')
  expect(saved.oakNews.some((news: string) => news.startsWith('lorequiz:'))).toBe(false)
})

test('in a terminal an answer ending in its own stop gets no second one', () => {
  S.wordsFor = 'terminal'
  try {
    expect(loreQuizNewsOf('lorequiz:bill:0,2,1')!.says.endsWith('c) Professor Oak.')).toBe(true)
    expect(loreQuizNewsOf('lorequiz:bill:0,1,2')!.says.endsWith('c) Silph Co.')).toBe(true)
  } finally {
    S.wordsFor = null
  }
})

test('in a terminal his row lists the answers apart, as some have commas of their own', () => {
  S.wordsFor = 'terminal'
  const says = loreQuizNewsOf('lorequiz:eeveeGold:0,1,2')?.says
  S.wordsFor = null
  expect(says).toContain('a) Two, Espeon and Umbreon; b) Just one, Espeon; c) Three, Espeon, Umbreon and Leafeon.')
})

test('set aside in Cozy mode', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const week = weekOf(dayKey(FRIDAY))
  const saved: Record<string, any> = { ...SAVE, mode: 'cozy', turnsTotal: 100, loreQuiz: { week, from: 101 - loreQuizTurn(week) } }
  const { clock } = await startedWith($, on, saved, FRIDAY)
  await $.turn.complete({ turnId: 't', ...TURN })
  await clock.advance(2000)
  expect(saved.loreQuiz.asked).toBeUndefined()
})

test("the Lab's shelf keeps the lore quiz's questions with their answers, ✓ for a right pick", { timeoutMs: 60000 }, async ($, on) => {
  const loreQuizShelf = [
    { week: '2026-11-16', question: 'snorlax', right: false },
    { week: '2026-11-23', question: 'rhydon', right: true },
  ]
  await startedOnDesktop($, on, { tabsOpen: ['lab-lorequiz'], trainerLevel: 4, showAll: false, mode: 'trainer', loreQuizShelf })
  const lab = await mount($, 'lab', "Professor Oak's Lab", 80)
  const text = textOf(await lab.drawn())
  expect(JSON.stringify(await lab.drawn())).toContain('▾ 📚 LORE QUIZ')
  expect(text.indexOf('Rhydon ✓')).toBeLessThan(text.indexOf('The Poké Flute'))
  expect(text).toContain('Lore quiz: right 1 of 2 so far.')
})

test('a question left unanswered is told the next day: on the shelf, not right, its row gone, the answer in his row, and a pick after answers none', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const week = weekOf(dayKey(FRIDAY))
  const saved: Record<string, any> = { ...SAVE, oakNews: ['lorequiz:rhydon:1,0,2'], loreQuiz: { week, turns: 4, question: 'rhydon', order: [1, 0, 2], asked: dayKey(FRIDAY) } }
  const { clock } = await startedWith($, on, saved, FRIDAY + 24 * HOUR)
  await $.turn.complete({ turnId: 't1', ...TURN })
  await clock.advance(2000)
  expect(saved.loreQuiz.revealed).toBe(true)
  expect(saved.loreQuizShelf).toEqual([{ week, question: 'rhydon', right: false }])
  expect(saved.oakNews).not.toContain('lorequiz:rhydon:1,0,2')
  expect(saved.oakNews).toContain('lorequiz-answer:rhydon:missed')
  expect(await run($, 'guess b')).toBe('Professor Oak has no lore quiz waiting for you now.')
  expect(saved.loreQuizShelf).toHaveLength(1)
})

test("the Lab's shelf shows the newest 4 questions, and counts the right ones of all", { timeoutMs: 60000 }, async ($, on) => {
  const loreQuizShelf = ['snorlax', 'rhydon', 'bill', 'snap', 'pokerus'].map((question, i) => ({ week: dayKey(new Date(2026, 10, 2 + 7 * i, 12).getTime()), question, right: i === 0 }))
  await startedOnDesktop($, on, { tabsOpen: ['lab-lorequiz'], trainerLevel: 4, showAll: false, mode: 'trainer', loreQuizShelf })
  const text = textOf(await (await mount($, 'lab', "Professor Oak's Lab", 80)).drawn())
  expect(text).toContain('Pokérus')
  expect(text).not.toContain('The Poké Flute')
  expect(text).toContain('Lore quiz: right 1 of 5 so far.')
})

test("a button left from a question gone answers none, its row going, and the one asked now still waits", { timeoutMs: 60000 }, async ($, on) => {
  const today = dayKey(HOUR)
  // His row still shows an older question's buttons
  const saved: Record<string, any> = { ...SAVE, oakNews: ['lorequiz:snorlax:0,1,2'], loreQuiz: { week: weekOf(today), turns: 4, question: 'rhydon', order: [1, 0, 2], asked: today } }
  const { clock } = await startedWith($, on, saved, HOUR)
  const pane = await $.ui.mount({ ...PANE, requestId: 'pokemon', surface: 'desktop' })
  await clock.advance(100)
  expect(JSON.stringify(await pane.drawn())).toContain('oak-lorequiz:snorlax:a')
  await pane.press({ key: 'oak-lorequiz:snorlax:a', in: 'oak-quiz' })
  expect(saved.loreQuiz.answered).toBeUndefined()
  // Its row goes with it
  expect(saved.oakNews).not.toContain('lorequiz:snorlax:0,1,2')
  expect(await run($, 'guess b')).toBe('Right: Rhydon!')
})
