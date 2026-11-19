import { test, expect } from '../tests/kit.ts'
import { BAND, startedWith, toastsOf } from '../tests/helpers.ts'
import { oakNewsOf } from './play/guide.js'

const NOON = new Date(2026, 10, 5, 12).getTime()
const SYNC_MS = 15000
const MON = { mon: 'pikachu', stats: { pikachu: { xp: 8000, caught: true } } }
const badges = (...keys: string[]) => Object.fromEntries(keys.map((key) => [key, { at: 1 }]))
const keyToasts = (toasts: string[]) => toasts.filter((t) => t.startsWith('🔑'))

test('the key items a save already holds as it first meets the news are told already', { timeoutMs: 60000 }, async ($, on) => {
  const toasts = toastsOf(on)
  const saved: Record<string, any> = { ...MON, gyms: badges('brock', 'misty', 'surge', 'erika', 'koga') }
  const { clock } = await startedWith($, on, saved, NOON)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  await clock.advance(SYNC_MS)
  expect(saved.keysTold).toEqual(expect.arrayContaining(['Ultra Ball', 'HM Surf', 'Safari Pass', 'Good Rod']))
  expect(keyToasts(toasts)).toEqual([])
  expect(saved.oakNews).toBeUndefined()
})

test('a key item earned is told in a toast and by Professor Oak, his button opening the Bag once it is open', { timeoutMs: 60000 }, async ($, on) => {
  const toasts = toastsOf(on)
  const saved: Record<string, any> = { ...MON, gyms: badges('brock'), keysTold: [] }
  const { clock } = await startedWith($, on, saved, NOON)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  saved.gyms = badges('brock', 'misty')
  await clock.advance(SYNC_MS)
  expect(keyToasts(toasts)).toEqual(['🔑 You got the Great Ball with the second badge! Holds a mon half again as well as a Poké Ball.'])
  expect(saved.keysTold).toEqual(['Great Ball'])
  expect(saved.oakNews).toEqual(['key:Great Ball'])
  // Told once
  await clock.advance(SYNC_MS)
  expect(keyToasts(toasts)).toHaveLength(1)
})

test('several key items at once are told together, and the Bag still shut leaves Oak without a button', { timeoutMs: 60000 }, async ($, on) => {
  const toasts = toastsOf(on)
  const saved: Record<string, any> = { ...MON, showAll: false, trainerLevel: 3, gyms: badges('brock', 'misty', 'surge', 'erika'), keysTold: ['Great Ball', 'Good Rod'] }
  const { clock } = await startedWith($, on, saved, NOON)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  saved.gyms = badges('brock', 'misty', 'surge', 'erika', 'koga')
  await clock.advance(SYNC_MS)
  expect(keyToasts(toasts)).toEqual(['🔑 New key items: the Ultra Ball, HM Surf, and the Safari Pass! /pokemon bag tells what each does once it opens.'])
  expect(saved.oakNews).toEqual(['key:Ultra Ball|HM Surf|Safari Pass'])
})

test('Cozy mode tells only its balls, the rest waiting till it ends', { timeoutMs: 60000 }, async ($, on) => {
  const toasts = toastsOf(on)
  const saved: Record<string, any> = { ...MON, mode: 'cozy', gyms: badges('brock', 'misty', 'surge', 'erika'), keysTold: ['Great Ball', 'Good Rod'] }
  const { clock } = await startedWith($, on, saved, NOON)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  saved.gyms = badges('brock', 'misty', 'surge', 'erika', 'koga')
  await clock.advance(SYNC_MS)
  expect(keyToasts(toasts)).toEqual(['🔑 You got the Ultra Ball with the fifth badge! Holds a mon twice as well as a Poké Ball.'])
  expect(saved.keysTold).toEqual(['Great Ball', 'Good Rod', 'Ultra Ball'])
})

test('a rod past the Old Rod is told with its badge', { timeoutMs: 60000 }, async ($, on) => {
  const toasts = toastsOf(on)
  const saved: Record<string, any> = { ...MON, gyms: badges('brock', 'misty'), keysTold: ['Great Ball'] }
  const { clock } = await startedWith($, on, saved, NOON)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  saved.gyms = badges('brock', 'misty', 'surge')
  await clock.advance(SYNC_MS)
  expect(keyToasts(toasts)).toEqual(["🔑 You got the Good Rod with the third badge! A bite one time in two, the place's Water types."])
})

test("past eight of Oak's news, what a happening means goes first, then the oldest of any", () => {
  expect(oakNewsOf([2, 'lore:rain', 'key:Great Ball', 'lore:bug', 'lore:tired', 'travel', 'fame', 'badge:brock:1', 'badge:misty:2'])).toEqual([2, 'key:Great Ball', 'lore:bug', 'lore:tired', 'travel', 'fame', 'badge:brock:1', 'badge:misty:2'])
  expect(oakNewsOf([2, 3, 'travel', 'key:Great Ball', 'badge:brock:1', 'fame', 'badge:misty:2', 'badge:surge:3', 'badge:erika:4'])).toEqual([3, 'travel', 'key:Great Ball', 'badge:brock:1', 'fame', 'badge:misty:2', 'badge:surge:3', 'badge:erika:4'])
  // As saved before the list, and nonsense
  expect(oakNewsOf(4)).toEqual([4])
  expect(oakNewsOf(null)).toEqual([])
  expect(oakNewsOf(['lore:nothing', 'constructor', 99])).toEqual([])
})

test('the Bicycle is told by Professor Oak on its own, with how to put it away, and its helmet after it', { timeoutMs: 60000 }, async ($, on) => {
  const toasts = toastsOf(on)
  const saved: Record<string, any> = { ...MON, wildCaught: 0, keysTold: [], outfitsTold: [], streak: { best: 14, run: 14, last: '2026-11-05' } }
  const { clock } = await startedWith($, on, saved, NOON)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  saved.streak = { best: 15, run: 15, last: '2026-11-05' }
  await clock.advance(SYNC_MS)
  expect(keyToasts(toasts)).toEqual(['🔑 You got the Bicycle at a 15-day streak! Wild mons come every 15 to 30 minutes of work, not 20 to 40.'])
  for (let k = 0; k < 20 && !oakNewsOf(saved.oakNews).includes('lore:outfit:bicycle'); k++) await clock.advance(SYNC_MS)
  const news = oakNewsOf(saved.oakNews)
  expect(news).toContain('key:Bicycle')
  expect(news.indexOf('key:Bicycle')).toBeLessThan(news.indexOf('lore:outfit:bicycle'))
})
