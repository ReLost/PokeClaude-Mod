import { test, expect } from '../tests/kit.ts'
import { HOUR, PANE, run, startedWith } from '../tests/helpers.ts'
import { mount, startedWith as startedOnDesktop, textOf } from '../tests/desktop.ts'
import { oakNewsOf } from './play/guide.js'
import { typeQuizNewsOf, typeQuizOf, typeQuizTurn } from './play/typequiz.js'
import { matchup, TYPES } from './types.js'
import { dayKey } from './journal.js'
import { weekOf } from './weekly.js'
import { xpAt } from './levels.js'
import { S } from './state.js'

// Professor Oak's weekly type quiz: which of four types is super effective against one

const FULL = { value: 100, at: 0 }
const SAVE = { mon: 'haunter', showAll: true, stats: { haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true } } }
const TURN = { answer: 'ok', durationMs: 1000, isAborted: false, reason: 'answer' }
// A Monday and the Wednesday after it, at noon
const MONDAY = new Date(2026, 10, 30, 12).getTime()
const WEDNESDAY = new Date(2026, 11, 2, 12).getTime()

test('the week picks a type, one type super effective against it, and three that are not, the same all week', () => {
  for (const week of ['2026-11-30', '2026-12-07', '2026-12-14', '2026-12-21', '2027-01-04']) {
    const { type, answer, choices } = typeQuizOf(week)
    expect(TYPES).toContain(type)
    expect(choices).toHaveLength(4)
    expect(new Set(choices).size).toBe(4)
    expect(choices.filter((pick) => matchup([pick], [type]) > 1)).toEqual([answer])
    expect(typeQuizOf(week)).toEqual({ type, answer, choices })
    expect(typeQuizTurn(week)).toBeGreaterThanOrEqual(5)
    expect(typeQuizTurn(week)).toBeLessThanOrEqual(9)
  }
  // The question, its types to pick, then the answer, in English and in Polish
  const asked = typeQuizNewsOf('typequiz:Water:Fire,Grass,Rock,Normal')
  expect(asked.says).toMatch(/^Type quiz! Which type is super effective against Water Pokémon\?/)
  expect(asked.choices.map((c) => c.key)).toEqual(['oak-typequiz:Fire', 'oak-typequiz:Grass', 'oak-typequiz:Rock', 'oak-typequiz:Normal'])
  expect(typeQuizNewsOf('typequiz-answer:Water:Grass:missed')?.says).toBe("Last time's type quiz? Against Water Pokémon, Grass is super effective!")
  S.language = 'pl'
  expect(typeQuizNewsOf('typequiz:Water:Fire,Grass,Rock,Normal').says).toMatch(/^Quiz o typach! Który typ jest super skuteczny na Pokémony typu wodnego\?/)
  expect(typeQuizNewsOf('typequiz:Water:Fire,Grass,Rock,Normal').choices[1].label).toBe('Trawiasty')
  expect(typeQuizNewsOf('typequiz-answer:Water:Grass:right')?.says).toBe('Brawo! Na Pokémony typu wodnego super skuteczny jest typ trawiasty. Proszę, jagoda za bystry umysł.')
  S.language = 'en'
  // Broken news is none
  expect(typeQuizNewsOf('typequiz:Water:Fire,Grass')).toBeNull()
  expect(typeQuizNewsOf('typequiz:Fairy:Fire,Grass,Rock,Normal')).toBeNull()
  expect(typeQuizNewsOf('typequiz-answer:Water:Grass:maybe')).toBeNull()
})

test('a type quiz asked is never the news his queue drops', () => {
  const quiz = 'typequiz:Water:Fire,Grass,Rock,Normal'
  const left = oakNewsOf([quiz, 2, 3, 4, 5, 6, 7, 9, 10, 11])
  expect(left).toHaveLength(8)
  expect(left).toContain(quiz)
})

test('with debug on, /pokemon typequiz has Oak ask now, four types to pick in his row', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { ...SAVE, debug: true }
  const { clock } = await startedWith($, on, saved, HOUR)
  const view = await $.ui.mount({ ...PANE, requestId: 'pokemon', surface: 'desktop' })
  await clock.advance(100)
  expect(await run($, 'typequiz')).toBe('Professor Oak asks his type quiz now, in his row.')
  expect(saved.typeQuiz).toMatchObject({ asked: dayKey(HOUR), tried: true, choices: expect.arrayContaining([saved.typeQuiz.answer]) })
  await clock.advance(100)
  const drawn = JSON.stringify(await view.drawn())
  expect(drawn).toContain('Type quiz! Which type is super effective against')
  expect(drawn).toContain('oak-typequiz:' + saved.typeQuiz.answer)
})

test('a pick at the type quiz is answered, a right one with a berry, a mon still answering the mon quiz', { timeoutMs: 60000 }, async ($, on) => {
  const today = dayKey(HOUR)
  const saved: Record<string, any> = { ...SAVE, typeQuiz: { week: weekOf(today), turns: 6, type: 'Water', answer: 'Grass', choices: ['Fire', 'Grass', 'Rock', 'Normal'], asked: today } }
  const { clock } = await startedWith($, on, saved, HOUR)
  const view = await $.ui.mount({ ...PANE, requestId: 'pokemon', surface: 'desktop' })
  await clock.advance(100)
  expect(await run($, 'guess ghost')).toBe('Pick one of the types Professor Oak gave: Fire, Grass, Rock, Normal.')
  expect(await run($, 'guess pikachu')).toBe("Professor Oak has no Who's that Pokémon? waiting for you now.")
  expect(await run($, 'guess grass')).toBe('Right: against Water Pokémon, Grass is super effective!')
  expect(saved.typeQuiz.answered).toBe('right')
  expect(saved.typeQuizShelf).toEqual([{ week: weekOf(today), type: 'Water', answer: 'Grass', right: true }])
  expect(Object.keys(saved.bag ?? {}).some((item) => item.endsWith('Berry'))).toBe(true)
  expect(await run($, 'guess grass')).toBe('Professor Oak has no type quiz waiting for you now.')
  await clock.advance(100)
  expect(JSON.stringify(await view.drawn())).toContain('Correct! Against Water Pokémon, Grass is super effective.')
})

test("a type quiz asked under gen 1's chart, picked once Johto's has come, is asked anew under it, no pick judged by the old answer", { timeoutMs: 60000 }, async ($, on) => {
  const today = dayKey(HOUR)
  const quiz = { week: weekOf(today), turns: 6, type: 'Poison', answer: 'Bug', choices: ['Bug', 'Fire', 'Water', 'Normal'], chart: 'red-blue', asked: today }
  const saved: Record<string, any> = { ...SAVE, johto: { departed: today, starter: 'cyndaquil' }, typeQuiz: quiz }
  await startedWith($, on, saved, HOUR)
  expect(await run($, 'guess bug')).toBe("Johto's type chart changed the answer, so Professor Oak asks his type quiz anew in his row.")
  expect(saved.typeQuiz).toMatchObject({ week: quiz.week, chart: 'gold-silver', asked: today })
  expect(saved.typeQuiz.answered).toBeUndefined()
  expect(matchup([saved.typeQuiz.answer], [saved.typeQuiz.type])).toBeGreaterThan(1)
  expect(saved.typeQuizShelf ?? []).toEqual([])
  // One saved before the chart was kept is answered as it was asked
  saved.typeQuiz = { ...quiz, chart: undefined }
  expect(await run($, 'guess bug')).toBe('Right: against Poison Pokémon, Bug is super effective!')
})

test('a type quiz saved with broken types to pick has none to answer, and nothing breaks', { timeoutMs: 60000 }, async ($, on) => {
  const today = dayKey(HOUR)
  const saved: Record<string, any> = { ...SAVE, typeQuiz: { week: weekOf(today), turns: 6, type: 'Water', answer: 'Grass', choices: [null, 'Grass', 7, 'Rock'], asked: today } }
  await startedWith($, on, saved, HOUR)
  expect(await run($, 'guess grass')).toBe('Professor Oak has no type quiz waiting for you now.')
  expect(saved.bag?.['Oran Berry'] ?? null).toBeNull()
})

test('a type quiz left unanswered is told the next day, once, and put on the shelf', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const asked = dayKey(WEDNESDAY - 24 * 3600 * 1000)
  const saved: Record<string, any> = { ...SAVE, typeQuiz: { week: weekOf(asked), turns: 6, type: 'Water', answer: 'Grass', choices: ['Fire', 'Grass', 'Rock', 'Normal'], asked } }
  const { clock } = await startedWith($, on, saved, WEDNESDAY)
  await $.turn.complete({ turnId: 't', ...TURN })
  await clock.advance(2000)
  expect(saved.typeQuiz.revealed).toBe(true)
  expect(saved.typeQuizShelf).toEqual([{ week: weekOf(asked), type: 'Water', answer: 'Grass', right: false }])
  const told = () => JSON.stringify(saved.oakNews ?? []).split('typequiz-answer:Water:Grass:missed').length
  expect(told()).toBe(2)
  // Told and read, it isn't told again
  saved.oakNews = []
  await $.turn.complete({ turnId: 't2', ...TURN })
  await clock.advance(2000)
  expect(told()).toBe(1)
})

test('he asks from Wednesday, on its turn, not on Monday however many turns', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const ready = (now) => {
    const week = weekOf(dayKey(now))
    return { ...SAVE, turnsTotal: 100, typeQuiz: { week, from: 101 - typeQuizTurn(week) } }
  }
  const monday: Record<string, any> = ready(MONDAY)
  await startedWith($, on, monday, MONDAY)
  await $.turn.complete({ turnId: 't', ...TURN })
  expect(monday.typeQuiz.asked).toBeUndefined()
})

test('on Wednesday, its turn come, he asks the week’s question', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const week = weekOf(dayKey(WEDNESDAY))
  const saved: Record<string, any> = { ...SAVE, turnsTotal: 100, typeQuiz: { week, from: 101 - typeQuizTurn(week) } }
  const { clock } = await startedWith($, on, saved, WEDNESDAY)
  await $.turn.complete({ turnId: 't', ...TURN })
  await clock.advance(2000)
  expect(saved.typeQuiz).toMatchObject({ asked: dayKey(WEDNESDAY), ...typeQuizOf(week) })
  expect(JSON.stringify(saved.oakNews)).toContain('typequiz:' + typeQuizOf(week).type)
})

test("the Lab's shelf keeps the type quiz's answers by the mon quiz's, ✓ for a right pick", { timeoutMs: 60000 }, async ($, on) => {
  const typeQuizShelf = [
    { week: '2026-11-16', type: 'Fire', answer: 'Water', right: false },
    { week: '2026-11-23', type: 'Water', answer: 'Grass', right: true },
  ]
  await startedOnDesktop($, on, { tabsOpen: ['lab-quiz'], trainerLevel: 4, showAll: false, mode: 'trainer', typeQuizShelf })
  const lab = await mount($, 'lab', "Professor Oak's Lab", 80)
  const text = textOf(await lab.drawn())
  expect(JSON.stringify(await lab.drawn())).toContain('▾ 🧩 TYPE QUIZ')
  expect(text.indexOf('Grass against Water ✓')).toBeLessThan(text.indexOf('Water against Fire'))
  expect(text).toContain('Type quiz: right 1 of 2 so far.')
})
