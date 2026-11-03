import { test, expect } from '../tests/kit.ts'
import { ANSWERED, startedWith } from '../tests/helpers.ts'
import { dropFor } from './items.js'
import { pickUp } from './play/bag.js'
import { S } from './state.js'
import { weekOf, weekSummary, withDayWeeked } from './weekly.js'

const NAME = (name: string) => name[0].toUpperCase() + name.slice(1)
// A Wednesday, the week from Monday Oct 26
const WEDNESDAY = new Date(2026, 9, 28, 12, 0).getTime()

test('a week runs Monday to Sunday, adds up the days that end in it, and sums itself up with the mons that grew most', () => {
  expect(['2026-10-26', '2026-10-28', '2026-11-01'].map(weekOf)).toEqual(['2026-10-26', '2026-10-26', '2026-10-26'])
  expect(weekOf('2026-11-02')).toBe('2026-11-02')
  let { week, finished } = withDayWeeked(null, { day: '2026-10-26', turns: 100, caught: 2, levels: { dragonair: 1, pikachu: 2 } })
  expect(finished).toBeNull()
  ;({ week } = withDayWeeked(week, { day: '2026-10-27', turns: 0, levels: {} }))
  ;({ week } = withDayWeeked(week, { day: '2026-10-28', turns: 50, caught: 1, hatched: 1, dailies: 1, levels: { dragonair: 2, abra: 1, pidgey: 1 } }))
  expect(week).toMatchObject({ week: '2026-10-26', days: 2, turns: 150, caught: 3, hatched: 1, dailies: 1, levels: { dragonair: 3, pikachu: 2, abra: 1, pidgey: 1 } })
  expect(weekSummary(week, NAME)).toEqual({
    at: new Date(2026, 10, 1, 23, 59, 59).getTime(),
    kind: 'day',
    text: 'Week: 2 days, 150 turns, 3 caught, 1 hatched, 1 mon of the day. Dragonair +3 lv, Pikachu +2 lv, Abra +1 lv',
  })
  // A day of the next week finishes this one, and a week kept broken starts over
  expect(withDayWeeked(week, { day: '2026-11-02', turns: 5, levels: {} }).finished).toBe(week)
  expect(withDayWeeked('garbage', { day: '2026-11-02', turns: 5, levels: {} }).week).toMatchObject({ week: '2026-11-02', days: 1, turns: 5 })
  expect(weekSummary({ week: '2026-10-26', days: 0, levels: {} }, NAME)).toBeNull()
})

test('the week names the mon you spent the most time with, but not in Cozy mode', () => {
  let { week } = withDayWeeked(null, { day: '2026-10-26', turns: 100, levels: {}, together: { dragonair: 3 * 3600000, pikachu: 1800000 } })
  ;({ week } = withDayWeeked(week, { day: '2026-10-27', turns: 80, levels: {}, together: { pikachu: 4 * 3600000, abra: 'garbage' } }))
  expect(week.together).toEqual({ dragonair: 3 * 3600000, pikachu: 4.5 * 3600000 })
  expect(weekSummary(week, NAME).text).toBe('Week: 2 days, 180 turns. Mon of the week: Pikachu, 5 h')
  expect(weekSummary(week, NAME, true).text).toBe('Week: 2 days, 180 turns')
  // A few seconds together make no mon of the week
  expect(weekSummary({ week: '2026-10-26', days: 1, turns: 1, together: { abra: 5000 } }, NAME).text).toBe('Week: 1 day, 1 turn')
})

test("the first answered turn of a new week writes the last week's summary in the journal, after its last day's", async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const sunday = { day: '2026-10-25', turns: 4, caught: 1, hatched: 0, evolved: 0, levels: { abra: 1 } }
  const week = { week: '2026-10-19', days: 5, turns: 300, caught: 6, hatched: 1, evolved: 0, dailies: 2, levels: { abra: 4 } }
  const saved: Record<string, any> = { journal: [], day: sunday, week }
  await startedWith($, on, saved, WEDNESDAY)
  await $.turn.complete(ANSWERED)
  expect(saved.journal.filter((e) => e.kind === 'day').map((e) => e.text)).toEqual([
    'Day: 4 turns, 1 caught. Abra +1 lv',
    'Week: 6 days, 304 turns, 7 caught, 1 hatched, 2 mons of the day. Abra +5 lv',
  ])
  expect(saved.week).toBeUndefined()
})

test('Pickup digs up mostly berries and Potions, now and then something better', () => {
  const found = new Set(Array.from({ length: 400 }, () => dropFor('pickup', 'common', Math.random)))
  expect([...found].every((item) => ['Oran Berry', 'Pecha Berry', 'Razz Berry', 'Sitrus Berry', 'Potion', 'Super Potion', 'Rare Candy'].includes(item))).toBe(true)
  expect(found.has('Oran Berry') && found.has('Potion')).toBe(true)
})

test('once every 50 answered turns the mon digs up an item into the bag, and never in Cozy mode', async () => {
  // Run here on the module's state, with a fake $
  const saved: Record<string, any> = {}
  const toasts: string[] = []
  const $ = {
    store: { get: async (key) => saved[key], set: async (key, value) => void (saved[key] = value) },
    ui: { toast: (text) => void toasts.push(text), invalidate: () => {}, log: () => {} },
    // A toast's grouping window closes at once here
    clock: { now: async () => WEDNESDAY, after: (ms, fn) => (fn(), { cancel: () => {} }) },
  }
  Object.assign(S, { mon: 'abra', stats: { abra: { xp: 125 } }, showAll: true, cozy: false, tick: 10 })
  for (const turns of [1, 24, 26, 49, 50, 100]) await pickUp($, turns)
  expect(saved.bag).toBeUndefined()
  await pickUp($, 25)
  await pickUp($, 75)
  const found = Object.keys(saved.bag)
  expect(Object.values(saved.bag).reduce((sum: number, n) => sum + (n as number), 0)).toBe(2)
  expect(toasts).toHaveLength(2)
  expect(toasts[0]).toMatch(/^You found an? .+ that Abra dug up! \/pokemon bag holds it\.$/)
  expect(found.every((item) => ['Oran Berry', 'Pecha Berry', 'Razz Berry', 'Sitrus Berry', 'Potion', 'Super Potion', 'Rare Candy'].includes(item))).toBe(true)
  expect(S.hopStart).toBe(10)
  S.cozy = true
  await pickUp($, 125)
  expect(toasts).toHaveLength(2)
  S.cozy = false
})
