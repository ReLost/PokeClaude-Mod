import { test, expect } from '../tests/kit.ts'
import { HOUR, PANE, run, startedWith } from '../tests/helpers.ts'
import { AWAY_DAYS, awayDays, welcomeBack } from './play/awayback.js'
import { oldestMeeting, rememberLines } from './play/remembering.js'
import { reportNewsOf } from './play/oakreports.js'
import { S } from './state.js'
import { dayKey } from './journal.js'
import { xpAt } from './levels.js'

// Coming back after days away, and someone who remembers where you met

const FULL = { value: 100, at: 0 }
const DAY = 24 * 60 * 60 * 1000
const MON = { haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true } }

test('the days away count whole days from the mark the last session left, and never run backwards', () => {
  const now = new Date(2026, 10, 15, 12).getTime()
  expect(awayDays(now - 3 * DAY, now)).toBe(3)
  expect(awayDays(now - 3 * DAY + 1000, now)).toBe(2)
  expect(awayDays(undefined, now)).toBe(0)
  // A clock set back leaves a mark in the future, which is no absence
  expect(awayDays(now + DAY, now)).toBe(0)
  expect(AWAY_DAYS).toBe(3)
})

test("Professor Oak's word for a return says the days, and the garden only when something ripened", () => {
  expect(reportNewsOf('away:4:0')?.says).toBe('👋 Welcome back! 4 days since you were last here, and your mon has been waiting.')
  expect(reportNewsOf('away:3:1')?.says).toContain('1 berry ripened in your garden')
  expect(reportNewsOf('away:3:2')?.says).toContain('2 berries ripened in your garden')
  // Cozy mode hears it too, and a broken one is no news at all
  expect(reportNewsOf('away:4:0')?.cozy).toBe(true)
  expect(reportNewsOf('away:4')).toBeNull()
})

test('a session starting after three days away is met with a heart and a word, once a day', { timeoutMs: 60000 }, async ($, on) => {
  const now = HOUR + 10 * DAY
  const saved: Record<string, any> = {
    mon: 'haunter', showAll: true, stats: MON,
    seenAt: now - 4 * DAY,
    garden: { plots: [{ berry: 'oran', water: 400 }, { berry: null, water: 0 }, { berry: null, water: 0 }] },
  }
  const { clock } = await startedWith($, on, saved, now)
  await clock.advance(200)
  expect(JSON.stringify(saved.oakNews ?? [])).toContain('away:4:')
  expect(saved.awayTold).toBe(dayKey(now))
})

test('a session starting after a day away is met with nothing', { timeoutMs: 60000 }, async ($, on) => {
  const now = HOUR + 10 * DAY
  const saved: Record<string, any> = { mon: 'haunter', showAll: true, stats: MON, seenAt: now - DAY }
  const { clock } = await startedWith($, on, saved, now)
  await clock.advance(200)
  expect(JSON.stringify(saved.oakNews ?? [])).not.toContain('away:')
  expect(saved.awayTold).toBeUndefined()
})

test('the oldest meeting is the one remembered, once each and not two in a month', () => {
  const now = new Date(2027, 0, 1).getTime()
  const errands = {
    dig: { met: now - 200 * DAY, done: 1 },
    eevee: { met: now - 300 * DAY, done: 1 },
    dojo: { met: now - 10 * DAY, done: 0 },
  }
  // The longest ago goes first, and one met last week is too fresh to be remembered
  expect(oldestMeeting(errands, {}, now)?.key).toBe('eevee')
  expect(oldestMeeting(errands, { eevee: '2026-12-20' }, now)).toBeNull()
  // Once a month between them: a word said long ago lets the next one come
  expect(oldestMeeting(errands, { eevee: '2026-10-01' }, now)?.key).toBe('dig')
})

test('what they say names where and when you met, and what you have come to', () => {
  const now = new Date(2027, 0, 1).getTime()
  const [first, then] = rememberLines('dig', 6, 5)
  expect(first).toContain('Mt. Moon')
  expect(first).toContain('6 months ago')
  expect(then).toContain('5 of the eight badges')
  // With no badges yet, a word that still fits
  expect(rememberLines('dig', 6, 0)[1]).toContain('most trainers skip')
})

// The session state this test drives, put back as it was: the next test to be written here
// starts from the state the mod loads, not from this one's haunter and its glad heart
function heldState() {
  const { nowMs, mon, stats, choosing, gladUntil, hopStart, tick, focusUntil } = S
  const was = { nowMs, mon, stats, choosing, gladUntil, hopStart, tick, focusUntil }
  return () => Object.assign(S, was)
}

test('the mon hops and keeps a heart up as you come back, and the garden is counted', async () => {
  const put = heldState()
  const now = new Date(2026, 10, 15, 12).getTime()
  const data = new Map<string, unknown>(Object.entries({
    seenAt: now - 5 * DAY,
    garden: { plots: [{ berry: 'oran', water: 400 }, { berry: 'oran', water: 400 }, { berry: null, water: 0 }] },
  }))
  const $ = {
    store: {
      get: async (key: string) => (data.has(key) ? structuredClone(data.get(key)) : null),
      set: async (key: string, value: unknown) => void data.set(key, structuredClone(value)),
      delete: async (key: string) => void data.delete(key),
      keys: async () => [...data.keys()],
    },
    clock: { now: async () => now, after: () => ({ cancel() {} }), every() {} },
    ui: { invalidate() {}, toast: async () => {}, log() {} },
    session: { id: async () => 'here', usage: async () => ({ context: { percent: 0 } }), surfaces: async () => [] },
    log: { error() {}, warn() {}, info() {} },
  }
  try {
    S.nowMs = now
    S.mon = 'haunter'
    S.stats = { haunter: { xp: 1, caught: true } } as any
    S.choosing = false
    S.gladUntil = 0
    S.tick = 100
    S.focusUntil = 0
    await welcomeBack($ as any)
    // A heart over it for a while, and a hop as you arrive
    expect(S.gladUntil).toBeGreaterThan(S.tick)
    expect(S.hopStart).toBe(S.tick)
    // Five days, and the two ripe berries of the three plots
    expect(JSON.stringify(data.get('oakNews'))).toContain('away:5:2')
    expect(data.get('awayTold')).toBe('2026-11-15')
    // Said once: a second start the same day adds nothing
    data.set('oakNews', [])
    await welcomeBack($ as any)
    expect(JSON.stringify(data.get('oakNews'))).toBe('[]')
  } finally {
    put()
  }
})

test('a session opened inside a focus is left in peace, and the welcome waits for another', async () => {
  const put = heldState()
  const now = new Date(2026, 10, 15, 12).getTime()
  const data = new Map<string, unknown>(Object.entries({ seenAt: now - 5 * DAY }))
  const $ = {
    store: {
      get: async (key: string) => (data.has(key) ? structuredClone(data.get(key)) : null),
      set: async (key: string, value: unknown) => void data.set(key, structuredClone(value)),
      delete: async (key: string) => void data.delete(key),
      keys: async () => [...data.keys()],
    },
    clock: { now: async () => now, after: () => ({ cancel() {} }), every() {} },
    ui: { invalidate() {}, toast: async () => {}, log() {} },
    session: { id: async () => 'here', usage: async () => ({ context: { percent: 0 } }), surfaces: async () => [] },
    log: { error() {}, warn() {}, info() {} },
  }
  try {
    S.nowMs = now
    S.mon = 'haunter'
    S.stats = { haunter: { xp: 1, caught: true } } as any
    S.choosing = false
    S.gladUntil = 0
    S.hopStart = 0
    S.tick = 100
    // A focus still running: nothing drops by, as nothing else does either
    S.focusUntil = now + 20 * 60 * 1000
    await welcomeBack($ as any)
    expect(S.gladUntil).toBe(0)
    expect(data.get('oakNews') ?? null).toBeNull()
    // And nothing is written down, so the next session that day says it instead
    expect(data.get('awayTold') ?? null).toBeNull()
    S.focusUntil = 0
    await welcomeBack($ as any)
    expect(JSON.stringify(data.get('oakNews'))).toContain('away:5:0')
    expect(S.gladUntil).toBeGreaterThan(S.tick)
  } finally {
    put()
  }
})
