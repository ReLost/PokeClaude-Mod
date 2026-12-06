import { test, expect } from '../tests/kit.ts'
import { HOUR, PANE, run, startedWith } from '../tests/helpers.ts'
import { mixupNewsOf, mixupTurn, slipNews, sorryNews, wrongMon } from './play/mixups.js'
import { oakNewsOf } from './play/guide.js'
import { berryFor, quizNewsOf, quizOf, quizTurn } from './play/quiz.js'
import { MON_TYPES } from './types.js'
import { dayKey } from './journal.js'
import { weekOf } from './weekly.js'
import { xpAt } from './levels.js'

// Professor Oak's monthly slip of the name, and his weekly Who's that Pokémon?

const FULL = { value: 100, at: 0 }

test('once a month Oak calls you Blue or your mon by another kind of its type, and owns up to it in his next news', () => {
  expect(mixupNewsOf(slipNews(['you', 'Ash: the Great']))?.says).toBe('Ah, Blue! Good to see you working so hard. Keep it up!')
  expect(mixupNewsOf(sorryNews(['you', 'Ash: the Great']))?.says).toBe('Wait, did I call you Blue earlier? That is my grandson! Forgive me, Ash: the Great, so many trainers in my head.')
  expect(mixupNewsOf(slipNews(['mon', 'gengar', 'haunter']))?.says).toBe('How is your Haunter doing? Taking good care of it, I hope!')
  expect(mixupNewsOf(sorryNews(['mon', 'gengar', 'haunter']))?.says).toBe('Hm, Haunter? I meant Gengar, of course! Forgive an old professor, so many Pokémon in my head.')
  const wrong = wrongMon('gengar', '2026-11')
  expect(wrong).not.toBe('gengar')
  expect(MON_TYPES[wrong][0]).toBe(MON_TYPES.gengar[0])
  for (const month of ['2026-01', '2026-06', '2026-11']) expect(mixupTurn(month)).toBeGreaterThanOrEqual(20)
  expect(mixupNewsOf('call:x')).toBeNull()
})

test("Oak's quiz picks a mon the Pokédex has seen, and five names with it, the same all week", () => {
  const dex = { pikachu: { seen: 1 }, eevee: { seen: 1 }, gengar: { seen: 1, caught: 1 }, onix: { seen: 1 }, abra: { seen: 1 } }
  const week = '2026-11-09'
  const { mon, choices } = quizOf(week, dex)
  expect(Object.keys(dex)).toContain(mon)
  expect(choices).toHaveLength(5)
  expect(new Set(choices).size).toBe(5)
  expect(choices).toContain(mon)
  expect(quizOf(week, dex)).toEqual({ mon, choices })
  expect(quizTurn(week)).toBeGreaterThanOrEqual(11)
  expect(quizTurn(week)).toBeLessThanOrEqual(15)
  // The shadow and the names, then who it was
  const asked = quizNewsOf('quiz:' + mon + ':' + choices.join(','))
  expect(asked).toMatchObject({ cozy: false, picture: { mon, silhouette: true } })
  expect(asked.choices.map((c) => c.key)).toEqual(choices.map((key) => 'oak-quiz:' + key))
  expect(asked.says).toMatch(/^Who's that Pokémon\? Look at this shadow!/)
  expect(quizNewsOf('quiz-answer:pikachu:missed')).toMatchObject({ says: "Last time's Who's that Pokémon? It was Pikachu!", picture: { mon: 'pikachu', silhouette: false } })
  expect(quizNewsOf('quiz:pikachu:eevee')).toBeNull()
})

test("with debug on, /pokemon quiz has Oak ask now, a shadow and five names in his row", { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { debug: true, mon: 'haunter', showAll: true, stats: { haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true } } }
  const { clock } = await startedWith($, on, saved, HOUR)
  const view = await $.ui.mount({ ...PANE, requestId: 'pokemon', surface: 'desktop' })
  await clock.advance(100)
  expect(await run($, 'quiz')).toBe("Professor Oak asks Who's that Pokémon? now, in his row.")
  expect(saved.oakQuiz).toMatchObject({ asked: dayKey(HOUR), choices: expect.arrayContaining([saved.oakQuiz.mon]) })
  await clock.advance(100)
  const drawn = JSON.stringify(await view.drawn())
  expect(drawn).toContain("Who's that Pokémon? Look at this shadow!")
  expect(drawn).toContain('oak-quiz:' + saved.oakQuiz.mon)
  // The shadow in its own color
  expect(drawn).toContain('fill=\\"#4a4a5c\\"')
})

test("a guess at Oak's quiz is answered, a right one with a berry, and none after it", { timeoutMs: 60000 }, async ($, on) => {
  const today = dayKey(HOUR)
  const choices = ['eevee', 'pikachu', 'onix', 'abra', 'gengar']
  const saved: Record<string, any> = { mon: 'haunter', showAll: true, stats: { haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true } }, oakQuiz: { week: weekOf(today), turns: 12, mon: 'pikachu', choices, asked: today } }
  const { clock } = await startedWith($, on, saved, HOUR)
  const view = await $.ui.mount({ ...PANE, requestId: 'pokemon', surface: 'desktop' })
  await clock.advance(100)
  expect(await run($, 'guess mew')).toBe('Pick one of the names Professor Oak gave: Eevee, Pikachu, Onix, Abra, Gengar.')
  expect(await run($, 'guess pikachu')).toBe("Right, it's Pikachu!")
  expect(saved.oakQuiz.answered).toBe('right')
  expect(Object.keys(saved.bag ?? {}).some((item) => item.endsWith('Berry'))).toBe(true)
  expect(await run($, 'guess pikachu')).toBe("Professor Oak has no Who's that Pokémon? waiting for you now.")
  await clock.advance(100)
  expect(JSON.stringify(await view.drawn())).toContain("Correct! It's Pikachu!")
})

test("a quiz left unanswered is shown the next day, once, and a right guess's berry comes by the week", { timeoutMs: 60000 }, async ($, on) => {
  // Every berry comes up over a year of weeks, none picked by the week's length alone
  const weeks = Array.from({ length: 52 }, (_, i) => dayKey(new Date(2026, 0, 5 + 7 * i).getTime()))
  expect(new Set(weeks.map(berryFor)).size).toBeGreaterThan(2)
  on('turn.complete', () => ({ text: '' }))
  const asked = dayKey(HOUR - 24 * 60 * 60 * 1000)
  const saved: Record<string, any> = {
    mon: 'haunter', showAll: true, stats: { haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true } },
    oakQuiz: { week: weekOf(asked), turns: 12, mon: 'pikachu', choices: ['eevee', 'pikachu', 'onix', 'abra', 'gengar'], asked },
  }
  const { clock } = await startedWith($, on, saved, HOUR)
  await $.turn.complete({ turnId: 't', answer: 'ok', durationMs: 1000, isAborted: false, reason: 'answer' })
  await clock.advance(2000)
  expect(saved.oakQuiz.revealed).toBe(true)
  expect(JSON.stringify(saved.oakNews ?? [])).toContain('quiz-answer:pikachu:missed')
  // Shown once: a second turn adds no second telling
  const told = JSON.stringify(saved.oakNews ?? []).split('quiz-answer').length
  await $.turn.complete({ turnId: 't2', answer: 'ok', durationMs: 1000, isAborted: false, reason: 'answer' })
  await clock.advance(2000)
  expect(JSON.stringify(saved.oakNews ?? []).split('quiz-answer').length).toBe(told)
})

test('the session that made the slip is the one that owns up to it, with no restart in between', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const month = dayKey(HOUR).slice(0, 7)
  const saved: Record<string, any> = {
    mon: 'haunter', showAll: true, stats: { haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true } },
    turnsTotal: 100, oakMixup: { month, from: 101 - mixupTurn(month), told: false },
  }
  const { clock } = await startedWith($, on, saved, HOUR)
  // The turn his slip comes on
  await $.turn.complete({ turnId: 't1', answer: 'ok', durationMs: 1000, isAborted: false, reason: 'answer' })
  await clock.advance(2000)
  expect(saved.oakMixup.told).toBe(true)
  expect(JSON.stringify(saved.oakNews)).toContain('mixup:')
  expect(JSON.stringify(saved.oakNews)).not.toContain('mixup-sorry:')
  // His apology waits while the slip is still waiting to be told
  await $.turn.complete({ turnId: 't2', answer: 'ok', durationMs: 1000, isAborted: false, reason: 'answer' })
  await clock.advance(2000)
  expect(JSON.stringify(saved.oakNews)).not.toContain('mixup-sorry:')
  // Told, it leaves his queue, and the next turn of this same session brings the apology
  saved.oakNews = []
  await $.turn.complete({ turnId: 't3', answer: 'ok', durationMs: 1000, isAborted: false, reason: 'answer' })
  await clock.advance(2000)
  expect(JSON.stringify(saved.oakNews)).toContain('mixup-sorry:')
  expect(saved.oakMixup.sorry).toBeUndefined()
  // And once: a later turn adds no second one
  await $.turn.complete({ turnId: 't4', answer: 'ok', durationMs: 1000, isAborted: false, reason: 'answer' })
  await clock.advance(2000)
  expect(JSON.stringify(saved.oakNews).split('mixup-sorry').length).toBe(2)
})

test('a quiz asked and a slip made are never the news his queue drops, as the save counts them told', () => {
  const quiz = 'quiz:pikachu:eevee,pikachu,onix,abra,gengar'
  const slip = slipNews(['mon', 'gengar', 'haunter'])
  // The two oldest, with more waiting than his queue keeps: what is dropped is the plainer news
  const waiting = [quiz, slip, 2, 3, 4, 5, 6, 7, 9, 10]
  const left = oakNewsOf(waiting)
  expect(left).toHaveLength(8)
  expect(left).toContain(quiz)
  expect(left).toContain(slip)
  expect(left).not.toContain(2)
  expect(left).not.toContain(3)
  // Nothing else to drop: what is held stays, rather than the newest being thrown away
  const slips = ['haunter', 'gastly', 'abra', 'kadabra', 'alakazam', 'onix', 'eevee', 'pikachu', 'ditto', 'snorlax'].map((wrong) => slipNews(['mon', 'gengar', wrong]))
  expect(oakNewsOf(slips)).toHaveLength(slips.length)
})
