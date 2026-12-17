import { test, expect } from '../tests/kit.ts'
import { ANSWERED, BAND, HOUR, startedWith, toastsOf } from '../tests/helpers.ts'
import { xpAt } from './levels.js'
import { S } from './state.js'
import { diaryLines } from './texts.js'

const FULL = { value: 100, at: 0 }

// A mon's diary counts the turns spent with you, on show or as a buddy: their time, the
// turns, and the days they fell on
test('the turns a mon is on show for go in its diary, a day counted once', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = { mon: 'haunter', wander: false, journal: [], stats: { haunter: { xp: xpAt(30), food: FULL, happiness: FULL } } }
  // Two minutes before midnight, so a short wait takes the last turn into the next day
  const { clock } = await startedWith($, on, saved, new Date(2026, 10, 1, 23, 58).getTime())
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  await clock.advance(1000)
  await $.turn.complete(ANSWERED)
  await $.turn.complete(ANSWERED)
  await clock.advance(3 * 60 * 1000)
  await $.turn.complete(ANSWERED)
  expect(saved.stats.haunter.together).toMatchObject({ ms: 3 * ANSWERED.durationMs, turns: 3, days: 2 })
  // The day's tally keeps the time too, for the mon of the week
  expect(saved.day.together).toEqual({ haunter: ANSWERED.durationMs })
})

test('the hours worked together earn a mon its ribbons, each told once, and Cozy mode tells none', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const toasts = toastsOf(on)
  const together = { ms: 10 * HOUR - 1000, turns: 500, days: 20, day: '2026-11-01' }
  const saved: Record<string, any> = { mon: 'haunter', wander: false, journal: [], stats: { haunter: { xp: xpAt(30), food: FULL, happiness: FULL, together } } }
  await startedWith($, on, saved, new Date(2026, 10, 1, 12).getTime())
  await $.turn.complete(ANSWERED)
  await $.turn.complete(ANSWERED)
  const told = '🎀 Haunter earned the Work Ribbon: 10 h of work together!'
  expect(toasts.filter((t) => t === told)).toHaveLength(1)
  expect(saved.journal.filter((e) => e.kind === 'ribbon').map((e) => e.text)).toEqual(['Haunter earned the Work Ribbon, 10 h of work together'])
})

test('the diary tells when you met and how long you have worked together', () => {
  const met = new Date(2026, 8, 3, 10).getTime()
  S.stats = { haunter: { xp: 1000, met, together: { ms: 41 * HOUR, turns: 212, days: 23, day: '2026-10-31' } } }
  expect(diaryLines('haunter', {})).toEqual(['Met on Sep 3, 2026', 'Together: 41 h of work over 23 days, 212 turns', '🎀 Work Ribbon', 'Caught in a Poké Ball'])
  S.stats.haunter.together.ms = 120 * HOUR
  expect(diaryLines('haunter', {}).at(-2)).toBe('🎀 Work Ribbon, Partner Ribbon, Best Friends Ribbon')
  // In Polish each a whole name of its own
  S.language = 'pl'
  expect(diaryLines('haunter', {}).at(-2)).toBe('🎀 Wstęga Pracy, Wstęga Partnera, Wstęga Najlepszych Przyjaciół')
  S.language = 'en'
  S.cozy = true
  expect(diaryLines('haunter', {})).toHaveLength(3)
  S.cozy = false
  // A mon caught since mons keep their ball tells it, one from before as a Poké Ball, a guest none
  S.stats.haunter.ball = 'Ultra Ball'
  expect(diaryLines('haunter', {}).at(-1)).toBe('Caught in an Ultra Ball')
  S.stats.haunter.ball = 'Moon Ball'
  expect(diaryLines('haunter', {}).at(-1)).toBe('Caught in a Moon Ball')
  S.stats.haunter = { guest: true }
  expect(diaryLines('haunter', {}).join()).not.toContain('Caught in')
})

test('a mon met before the diary was kept takes its date from the first catch of its family', () => {
  S.stats = { haunter: { xp: 1000 } }
  const dex = { gastly: { seen: 1, caught: new Date(2026, 6, 14).getTime() }, haunter: { seen: 2, caught: new Date(2026, 9, 1).getTime() } }
  expect(diaryLines('haunter', dex)).toEqual(['Met on Jul 14, 2026', 'Caught in a Poké Ball'])
})

test('a mon whose first catch evolved into one still in the box takes the last catch of its kind', () => {
  S.stats = { squirtle: { xp: 1000 }, blastoise: { xp: 90000 } }
  const dex = { squirtle: { seen: 1, caught: new Date(2026, 9, 18).getTime(), lastCaught: new Date(2026, 9, 30).getTime() }, blastoise: { seen: 2, caught: new Date(2026, 9, 25).getTime() } }
  expect(diaryLines('squirtle', dex)).toEqual(['Met on Oct 30, 2026', 'Caught in a Poké Ball'])
  expect(diaryLines('blastoise', dex)).toEqual(['Met on Oct 18, 2026', 'Caught in a Poké Ball'])
})

test('a few seconds together read as under a minute, and a diary a hand-edited save broke is left out', () => {
  S.stats = { abra: { xp: 1000, met: 0, together: { ms: 9000, turns: 1, days: 1, day: '2026-11-01' } }, kadabra: { xp: 1000, met: 0, together: 'garbage' } }
  expect(diaryLines('abra', {})[1]).toBe('Together: under a minute of work over 1 day, 1 turn')
  expect(diaryLines('kadabra', {})).toHaveLength(2)
})

test('a mon from a trade met you on the day it came', () => {
  S.stats = { kadabra: { xp: 1000, traded: { from: 'Ash', at: new Date(2026, 10, 1).getTime() } } }
  expect(diaryLines('kadabra', {})).toEqual(['Met on Nov 1, 2026', 'Caught in a Poké Ball'])
})
