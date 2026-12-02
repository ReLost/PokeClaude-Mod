import { test, expect } from '../tests/kit.ts'
import { ANSWERED, HOUR, run, startedWith } from '../tests/helpers.ts'
import { startedWith as startedOnDesktop } from '../tests/desktop.ts'
import { xpAt } from './levels.js'
import { itemNamed } from './items.js'
import { friendsOf, PAL_MOMENTS } from './ranchlife.js'
import { activeEvent, calendarEventOn } from './events.js'
import { fireworksNow } from './weather.js'
import { overdue } from './play/quiz.js'
import { S } from './state.js'
import { namesType, typeQuizOf } from './play/typequiz.js'
import { TYPES } from './types.js'
import { weekOf } from './weekly.js'

// What the whole-app audit of 0.94.2 found and fixed

const FULL = { value: 100, at: 0 }
const SAVE = { mon: 'haunter', showAll: true, stats: { haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true }, rattata: { xp: xpAt(10), food: FULL, happiness: FULL, caught: true } } }
const NOON = new Date(2026, 11, 1, 12).getTime()

test('an item typed as the Bag names it in Polish is found too', () => {
  expect(itemNamed('poké flet')).toBe('Poké Flute')
  expect(itemNamed('Skamieniałość Helix')).toBe('Helix Fossil')
  expect(itemNamed('rare candy')).toBe('Rare Candy')
  expect(itemNamed('nothing at all')).toBeNull()
  // Typed without its Polish letters too
  expect(itemNamed('skamienialosc helix')).toBe('Helix Fossil')
  const language = S.language
  S.language = 'pl'
  expect(namesType('walczacy')).toBe(true)
  expect(namesType('Walczący')).toBe(true)
  S.language = language
})

test("a mon's friends on the Ranch, those still in the box, worked out once for each pals", () => {
  S.stats = { abra: {}, pidgey: {}, rattata: {} }
  const pals = { 'abra+pidgey': PAL_MOMENTS, 'abra+rattata': PAL_MOMENTS - 1, 'pidgey+rattata': PAL_MOMENTS + 3, 'abra+zubat': PAL_MOMENTS }
  expect(friendsOf('abra', pals)).toEqual(['pidgey'])
  expect(friendsOf('pidgey', pals)).toEqual(['abra', 'rattata'])
  // One gone from the box since is no friend shown, but kept for when it's back
  S.stats = { abra: {}, rattata: {}, zubat: {} }
  expect(friendsOf('abra', pals)).toEqual(['zubat'])
})

test("a birthday on New Year's days leaves New Year's fireworks going up too", () => {
  const was = { birthday: S.birthday, eventsOn: S.eventsOn }
  Object.assign(S, { birthday: [12, 31], eventsOn: true })
  const night = new Date(2026, 11, 31, 23, 30).getTime()
  expect(activeEvent(night)?.name).toBe('Birthday')
  expect(calendarEventOn(night)?.name).toBe('New Year')
  expect(fireworksNow(night)).toBe(true)
  expect(fireworksNow(new Date(2026, 11, 31, 21, 30).getTime())).toBe(false)
  Object.assign(S, was)
})

test('a quiz left unanswered is told once a day has gone since it was asked, on another day', () => {
  const asked = new Date(2026, 11, 1, 23, 50).getTime()
  S.nowMs = asked + 20 * 60 * 1000
  expect(overdue({ asked: '2026-12-01', askedAt: asked }, '2026-12-02')).toBe(false)
  S.nowMs = asked + 25 * 60 * 60 * 1000
  expect(overdue({ asked: '2026-12-01', askedAt: asked }, '2026-12-03')).toBe(true)
  // One saved before the time was kept, the next day; never the same day
  expect(overdue({ asked: '2026-12-01' }, '2026-12-02')).toBe(true)
  expect(overdue({ asked: '2026-12-03', askedAt: asked }, '2026-12-03')).toBe(false)
})

test('/pokemon guess in Cozy mode says the quiz is set aside', { timeoutMs: 60000 }, async ($, on) => {
  await startedWith($, on, { ...SAVE, mode: 'cozy' }, NOON)
  expect(await run($, 'guess pikachu')).toContain('set aside in Cozy mode')
})

test('a save whose evolved is broken still lets a mon be shown', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { ...SAVE, evolved: 'garbage' }
  await startedWith($, on, saved, NOON)
  await run($, 'rattata')
  expect(saved.mon).toBe('rattata')
})

test('a count of Egg turns broken in the save counts on from 0, never NaN', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = { ...SAVE, eggTurns: 'garbage' }
  await startedWith($, on, saved, NOON)
  await $.turn.complete(ANSWERED)
  expect(saved.eggTurns).toBe(1)
})

test("a day's tally kept far ahead, as a clock set wrong once leaves, is today's, its counts kept", { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = { ...SAVE, day: { day: '2027-12-01', turns: 5, caught: 0, hatched: 0, evolved: 0, levels: {} } }
  await startedWith($, on, saved, NOON)
  await $.turn.complete(ANSWERED)
  expect(saved.day).toMatchObject({ day: '2026-12-01', turns: 6 })
})

test("a mon away at Professor Oak's Lab isn't released till it's back", { timeoutMs: 60000 }, async ($, on) => {
  const stats = { haunter: { xp: xpAt(40) }, rattata: { xp: xpAt(20) } }
  const { saved } = await startedOnDesktop($, on, { trainerLevel: 10, showAll: false, mode: 'trainer', stats, specimen: { name: 'rattata', until: NOON + HOUR, last: '2026-12-01' } }, {}, { now: NOON })
  await $.turn.complete(ANSWERED)
  expect(await run($, 'release rattata')).toContain("Professor Oak's Lab today")
  expect(saved.stats.rattata).toBeDefined()
})

test("a type quiz's answer for a type changes with the week, not always the same", () => {
  const answers = new Map()
  for (let k = 0; k < 520; k++) {
    const quiz = typeQuizOf('2026-W' + k)
    answers.set(quiz.type, new Set([...(answers.get(quiz.type) ?? []), quiz.answer]))
  }
  expect([...answers].filter(([type, seen]) => TYPES.includes(type) && seen.size > 1).length).toBeGreaterThan(5)
})

test("last week's quiz, asked late and not a day old, waits to be told rather than written over by this week's count", { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const sunday = new Date(2026, 10, 29, 20).getTime()
  const monday = new Date(2026, 10, 30, 9).getTime()
  const lastWeek = weekOf('2026-11-29')
  const quiz = { week: lastWeek, from: 0, turns: 12, mon: 'pikachu', choices: ['pikachu', 'abra', 'oddish', 'zubat', 'geodude'], asked: '2026-11-29', askedAt: sunday }
  const saved: Record<string, any> = { ...SAVE, oakQuiz: quiz }
  await startedWith($, on, saved, monday)
  await $.turn.complete(ANSWERED)
  expect(saved.oakQuiz).toMatchObject({ week: lastWeek, mon: 'pikachu' })
  expect(saved.oakQuiz.revealed ?? false).toBe(false)
})

test("last week's quiz a day old is told on this week's turn, and goes on the shelf", { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const sunday = new Date(2026, 10, 29, 20).getTime()
  const lastWeek = weekOf('2026-11-29')
  const quiz = { week: lastWeek, from: 0, turns: 12, mon: 'pikachu', choices: ['pikachu', 'abra', 'oddish', 'zubat', 'geodude'], asked: '2026-11-29', askedAt: sunday }
  const saved: Record<string, any> = { ...SAVE, oakQuiz: quiz }
  await startedWith($, on, saved, new Date(2026, 10, 30, 21).getTime())
  await $.turn.complete(ANSWERED)
  expect(saved.quizShelf).toEqual([{ week: lastWeek, mon: 'pikachu', right: false }])
})
