import { test, expect } from '../tests/kit.ts'
import './register.js'
import { isFullMoon, moonAge, moonPick, moonStamp } from './moon.js'
import { noteFullMoon } from './play/spawning.js'
import { S } from './state.js'

// The moon in its real phase, Clefairy and Jigglypuff out more under a full one at night, and
// the Journal telling a full moon's night once

const at = (day: string, hour = 22) => new Date(day + 'T' + String(hour).padStart(2, '0') + ':00:00').getTime()
const lit = (ms: number) => moonStamp(0, ms, 1, 2).rows.join('|')

test('the moon shows its phase: dark at the new moon, lit on the right as it waxes, full, lit on the left as it wanes', () => {
  const age = moonAge(at('2026-11-09'))
  expect(Math.min(age, 29.53 - age)).toBeLessThan(1)
  expect(lit(at('2026-11-09'))).toBe('.dd.|dddd|dddd|.dd.')
  expect(lit(at('2026-11-17'))).toBe('.dm.|ddmm|ddmm|.dm.')
  expect(lit(at('2026-11-24'))).toBe('.mm.|mmmm|mmmm|.mm.')
  expect(lit(at('2026-12-01'))).toBe('.md.|mmdd|mmdd|.md.')
  expect([isFullMoon(at('2026-11-24')), isFullMoon(at('2026-11-17'))]).toEqual([true, false])
})

test('under a full moon at night, one wild mon in four is Clefairy or Jigglypuff; by day or on another night, none', () => {
  const any = () => true
  expect(moonPick(at('2026-11-24'), 'night', () => 0, any)).toMatchObject({ mon: 'clefairy' })
  expect(moonPick(at('2026-11-24'), 'night', () => 0.2, any)).toMatchObject({ mon: 'clefairy' })
  expect(moonPick(at('2026-11-24'), 'night', () => 0.3, any)).toBeNull()
  expect(moonPick(at('2026-11-24', 12), 'day', () => 0, any)).toBeNull()
  expect(moonPick(at('2026-11-17'), 'night', () => 0, any)).toBeNull()
  // Only the mons that come in the wild for you yet
  expect(moonPick(at('2026-11-24'), 'night', () => 0, (mon: string) => mon === 'jigglypuff')).toMatchObject({ mon: 'jigglypuff' })
})

test("a full moon's night is told in the Journal once, after midnight too, and not on another night", async () => {
  const data = new Map<string, any>()
  const $ = {
    store: { get: async (key: string) => data.get(key) ?? null, set: async (key: string, value: unknown) => void data.set(key, structuredClone(value)), delete: async (key: string) => void data.delete(key) },
    clock: { now: async () => S.nowMs },
    ui: { invalidate() {}, toast: async () => {}, log() {} },
    log: { error() {}, warn() {}, info() {} },
  }
  Object.assign(S, { moonTold: null, journalUnread: 0 })
  for (const ms of [at('2026-11-24', 22), at('2026-11-24', 23), at('2026-11-25', 2), at('2026-11-17', 22)]) {
    S.nowMs = ms
    await noteFullMoon($, ms)
  }
  await new Promise((done) => setTimeout(done, 50))
  const moons = (data.get('journal') ?? []).filter((entry: any) => entry.kind === 'moon')
  expect(moons.map((entry: any) => entry.text)).toEqual(['A full moon tonight. Clefairy and Jigglypuff come out under it.'])
  expect(data.get('fullMoon')).toBe('2026-11-24')
})
