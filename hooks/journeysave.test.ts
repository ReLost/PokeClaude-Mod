import { test, expect } from '../tests/kit.ts'
import { startedWith, toastsOf } from '../tests/helpers.ts'
import { reportNewsOf } from './play/oakreports.js'
import { battleOnOf } from './play/battlesave.js'
import { xpAt } from './levels.js'

// The journey's anniversary, and a trainer battle kept through a restart

const FULL = { value: 100, at: 0 }
const NOW = new Date(2026, 10, 13, 12).getTime()
const MINUTE = 60 * 1000
const stats = () => ({ haunter: { xp: xpAt(40), food: FULL, happiness: FULL, caught: true, met: new Date(2025, 10, 13, 9).getTime() } })

test("Professor Oak sums up the journey on its anniversary: the years and all it came to", () => {
  expect(reportNewsOf('journey:1:4000:97:8:2:3:15')).toEqual({
    cozy: true,
    show: null,
    says: "🎂 1 year since your journey began! Since then: answered turns 4000, kinds caught 97 of 151, badges 8 of 8, Trainer Lv. 15, Champion × 2, legends caught: 3. Here's to the next year!",
  })
  expect(reportNewsOf('journey:2:10:5:0:0:0:2').says).toBe("🎂 2 years since your journey began! Since then: answered turns 10, kinds caught 5 of 151, badges 0 of 8, Trainer Lv. 2. Here's to the next year!")
})

test("a year on from the day you met your first mon, the journey's day comes once: Oak's sum, the Journal, and three Rare Candies", { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { mon: 'haunter', showAll: true, turnsTotal: 4000, stats: stats() }
  const toasts = toastsOf(on)
  const { clock } = await startedWith($, on, saved, NOW)
  // The anniversaries are looked at once a minute
  await clock.advance(61000)
  // The day it began kept for good, from the first mon met
  expect(saved.journeyStart).toBe(new Date(2025, 10, 13, 9).getTime())
  expect(saved.journeyCelebrated).toBe(2026)
  expect(saved.journal.some((e) => e.kind === 'event' && e.text === '1 year since your journey began')).toBe(true)
  // Three for the journey, and one for the first mon's own anniversary, the same day
  expect(saved.bag['Rare Candy']).toBe(4)
  // Toasts close together go out as one group a moment later
  await clock.advance(5000)
  expect(toasts).toContain('🎁 3 Rare Candies for the anniversary of your journey!')
  // Oak's sum, waiting or told and kept in his notes
  expect(JSON.stringify([saved.oakNews, saved.oakNotes])).toMatch(/journey:1:4000:|1 year since your journey began! Since then: answered turns 4000/)
})

test('a battle kept is read back sound, and a broken one is none', () => {
  expect(battleOnOf({ by: 'a', at: 5, key: 'brock', index: 1, challenger: null, before: { mon: 'haunter', buddies: [], run: null } })).toEqual({ by: 'a', at: 5, key: 'brock', index: 1, challenger: null, before: { mon: 'haunter', buddies: [], run: null } })
  expect(battleOnOf({ by: 'a', at: 5, key: 'brock', index: -1 })).toBeNull()
  expect(battleOnOf('brock')).toBeNull()
  // A challenger for another trainer is left out
  expect(battleOnOf({ by: 'a', at: 5, key: 'rematch-brock', index: 0, challenger: { key: 'rematch-misty', team: [] } }).challenger).toBeNull()
})

test('a trainer battle a restart broke off goes on within the hour, the trainer sending out the mon they had out', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { mon: 'haunter', showAll: true, stats: stats(), battleOn: { by: 'gone-session', at: NOW - 10 * MINUTE, key: 'brock', index: 1, challenger: null, before: { mon: 'haunter', buddies: [], run: null } } }
  const toasts = toastsOf(on)
  const { clock } = await startedWith($, on, saved, NOW)
  await clock.advance(1000)
  expect(toasts).toContain('Leader Brock: the battle goes on.')
  expect(saved.battleOn).toMatchObject({ key: 'brock', index: 1, at: NOW })
  expect(saved.battleOn.by).not.toBe('gone-session')
})

test('a battle broken off over an hour ago is let go, and one whose session is still open is left to it', { timeoutMs: 60000 }, async ($, on) => {
  const old: Record<string, any> = { mon: 'haunter', showAll: true, stats: stats(), battleOn: { by: 'gone-session', at: NOW - 61 * MINUTE, key: 'brock', index: 1 } }
  const toasts = toastsOf(on)
  const first = await startedWith($, on, old, NOW)
  await first.clock.advance(1000)
  expect(old.battleOn).toBeUndefined()
  expect(toasts).not.toContain('Leader Brock: the battle goes on.')
})

test('a battle whose session is still open is left to it', { timeoutMs: 60000 }, async ($, on) => {
  const kept = { by: 'open-session', at: NOW - 5 * MINUTE, key: 'brock', index: 1 }
  const saved: Record<string, any> = { mon: 'haunter', showAll: true, stats: stats(), battleOn: kept, sessions: { 'open-session': { at: NOW - 10000, place: 'work' } } }
  const toasts = toastsOf(on)
  const { clock } = await startedWith($, on, saved, NOW)
  await clock.advance(1000)
  expect(toasts).not.toContain('Leader Brock: the battle goes on.')
  expect(saved.battleOn).toEqual(kept)
})

test('a rematch broken off resumes with the trainer it was with, not the gym leader as they first were', { timeoutMs: 60000 }, async ($, on) => {
  const challenger = { key: 'rematch-brock', rematch: 'brock', title: 'Leader', leader: 'Brock', portraits: ['brock'], type: 'Rock', team: [['golem', 50], ['onix', 50]], says: 'Again!', beaten: 'Well fought!', wins: 'Not this time.' }
  const saved: Record<string, any> = {
    mon: 'haunter', showAll: true, stats: stats(), gyms: { brock: { at: 1 } },
    battleOn: { by: 'gone-session', at: NOW - 5 * MINUTE, key: 'rematch-brock', index: 1, challenger, before: { mon: 'haunter', buddies: [], run: null } },
  }
  const toasts = toastsOf(on)
  const { clock } = await startedWith($, on, saved, NOW)
  await clock.advance(1000)
  expect(toasts).toContain('Leader Brock: the battle goes on.')
  // The rematch's own team, at its own levels, not the gym's first one
  expect(saved.battleOn).toMatchObject({ key: 'rematch-brock', index: 1 })
})
