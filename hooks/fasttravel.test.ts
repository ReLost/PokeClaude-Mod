import { test, expect } from '../tests/kit.ts'
import { anotherSession, BAND, run, startedWith, toastsOf } from '../tests/helpers.ts'
import { keyOpening, ROUTES, whenWords } from './routes.js'
import { S } from './state.js'
import { dayKey } from './dates.js'

const NOON = new Date(2026, 10, 2, 12).getTime()
const at = (name: string) => ROUTES.findIndex((p) => p.name === name)
const route = (name: string) => ({ index: at(name), day: dayKey(NOON) })
const SYNC_MS = 15000

test("a trip goes only to a place you've worked a day at, the rest still to come on the journey", { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { mon: 'pikachu', travelOpen: true, route: route('Route 2'), tour: [at('Route 1'), at('Route 22'), at('Route 2')], stats: { pikachu: { xp: 8000, caught: true } } }
  await startedWith($, on, saved, NOON)
  expect(await run($, 'travel cerulean cave')).toBe("✈ 🔮 Cerulean Cave isn't on your map yet: the journey comes there in 22 days of work.")
  expect(await run($, 'travel route 22')).toMatch(/^✈ You fly to .* Route 22 for the day: its wild Pokémon and fishing, and the story and the errands waiting there, are yours till it ends\.$/)
})

test('Fast Travel opens the first time a place worked at holds someone to meet, Professor Oak telling it', { timeoutMs: 60000 }, async ($, on) => {
  const toasts = toastsOf(on)
  // The Trader of Route 2 never met there, the journey on at Route 3, your rival at Route 22 beaten
  const saved: Record<string, any> = { mon: 'pikachu', route: route('Route 3'), tour: [at('Route 1'), at('Route 22'), at('Route 2'), at('Viridian Forest'), at('Route 3')], errands: {}, story: { beats: { rival1: { step: 1, won: 1 } }, loot: [] }, stats: { pikachu: { xp: 8000, caught: true } } }
  const { clock } = await startedWith($, on, saved, NOON)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  await clock.advance(SYNC_MS)
  expect(saved.travelOpen).toBe(true)
  expect(saved.oakNews).toEqual(['travel'])
  expect(toasts.some((t) => t.startsWith('✈ Fast Travel is open! Someone waits for you at 🌿 Route 2.'))).toBe(true)
  expect(await run($, 'travel route 2')).toMatch(/^✈ You fly to/)
})

test("with nothing waiting at a place worked at, Fast Travel stays shut, and says when it opens", { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { mon: 'pikachu', route: route('Route 1'), tour: [at('Route 1')], errands: {}, stats: { pikachu: { xp: 8000, caught: true } } }
  const { clock } = await startedWith($, on, saved, NOON)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  await clock.advance(SYNC_MS)
  expect(saved.travelOpen).toBeUndefined()
  expect(await run($, 'travel route 22')).toBe("✈ Fast Travel opens the first time a place you've worked a day at holds something for you, or once you've worked a day at each of Kanto's 25 places: 1 so far.")
})

test('of the key items only the Silph Scope and the Safari Pass call you back, and a trip is offered only to a place worked at', () => {
  S.cozy = false
  S.showAll = false
  S.trainerLevel = null
  S.caughtCount = 151
  S.gyms = { a: {}, b: {}, c: {}, d: {}, e: {}, f: {} }
  expect(keyOpening(ROUTES[at('Safari Zone')], {})).toBe('Safari Pass')
  // Every mon it opens caught, it calls you back no more
  expect(keyOpening(ROUTES[at('Safari Zone')], Object.fromEntries(ROUTES[at('Safari Zone')].pass.map((k) => [k, { seen: 1, caught: 1 }])))).toBe(null)
  // Flash, Surf, and the rods are held, and call nobody back to a cave or the water
  expect(keyOpening(ROUTES[at('Mt. Moon')], {})).toBe(null)
  expect(keyOpening(ROUTES[at('Vermilion Harbor')], {})).toBe(null)
  S.gyms = {}
  S.caughtCount = 0
  expect(keyOpening(ROUTES[at('Safari Zone')], {})).toBe(null)
  S.travelOpen = true
  S.toured = new Set([at('Route 1')])
  expect(whenWords(3, 'Route 1')).toBe('in 3 days of work, or ✈ on a trip')
  expect(whenWords(3, 'Route 2')).toBe('in 3 days of work')
  // On a trip to Route 1 there's no flying there
  S.nowMs = NOON
  S.trip = { index: at('Route 1'), day: dayKey(NOON) }
  expect(whenWords(3, 'Route 1')).toBe('today, on your trip')
  // The day's trip taken, no other is offered
  expect(whenWords(3, 'Route 2')).toBe('in 3 days of work')
  S.trip = null
  S.travelOpen = false
  S.toured = new Set()
})

test("a beat missed at the place last worked at is carried over, not a reason to fly back, and tomorrow's place is a day away", { timeoutMs: 60000 }, async ($, on) => {
  // Route 22 worked at yesterday, your rival never met there; today the journey moves on
  const yesterday = { index: at('Route 22'), day: dayKey(NOON - 24 * 3600 * 1000) }
  const saved: Record<string, any> = { mon: 'pikachu', route: yesterday, tour: [at('Route 1'), at('Route 22')], errands: {}, stats: { pikachu: { xp: 8000, caught: true } }, sessions: anotherSession(NOON) }
  const { clock } = await startedWith($, on, saved, NOON)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  await clock.advance(SYNC_MS)
  expect(saved.travelOpen).toBeUndefined()
  saved.travelOpen = true
  await clock.advance(SYNC_MS)
  expect(await run($, 'travel viridian forest')).toMatch(/ Viridian Forest isn't on your map yet: the journey comes there in 1 day of work\.$/)
})
