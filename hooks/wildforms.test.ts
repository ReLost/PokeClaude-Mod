import { test, expect } from '../tests/kit.ts'
import { WILD, wildWith } from './dex.js'
import { monOfDay } from './daily.js'
import { dexInfoLines } from './dexinfo.js'
import { tierEgg } from './egg.js'
import { ROUTES, wildOf, wildPool } from './routes.js'
import { S } from './state.js'

const NOON = new Date(2026, 10, 2, 12).getTime()
const DAY_MS = 24 * 60 * 60 * 1000
const MIDDLE = ['ivysaur', 'charmeleon', 'wartortle', 'metapod', 'kakuna', 'pidgeotto', 'nidorina', 'nidorino', 'golbat', 'gloom', 'poliwhirl', 'kadabra', 'machoke', 'weepinbell', 'graveler', 'haunter', 'dragonair']

test('a middle form of three comes in the wild only once its first form is caught', () => {
  const none = wildWith(WILD, {})
  for (const key of MIDDLE) expect(none).not.toContain(key)
  expect(none).toEqual(expect.arrayContaining(['bulbasaur', 'gastly', 'eevee', 'tauros', 'pikachu', 'magikarp']))
  const caught = wildWith(WILD, { bulbasaur: { seen: 1, caught: 1 }, gastly: { seen: 1 }, nidoran_female: { seen: 1, caught: 1 } })
  expect(caught).toEqual(expect.arrayContaining(['ivysaur', 'nidorina']))
  expect(caught).not.toContain('haunter')
})

test("a place's own mons wait the same way, and every place still has one with nothing caught", () => {
  S.cozy = false
  S.nowMs = NOON
  S.route = { index: ROUTES.findIndex((p) => p.name === 'Pokémon Tower'), day: '2026-11-02' }
  expect(wildPool(() => 0, {})).not.toContain('haunter')
  expect(wildPool(() => 0, { gastly: { seen: 1, caught: 1 } })).toContain('haunter')
  expect(wildPool(() => 0.7, {})).not.toContain('ivysaur')
  for (const place of ROUTES) expect(wildWith(wildOf(place), {}).length).toBeGreaterThan(0)
})

test('the mon of the day is never a middle form whose first form was not caught before the day', () => {
  for (let day = 0; day < 400; day++) expect(MIDDLE).not.toContain(monOfDay({}, NOON + day * DAY_MS))
  // A first form caught today keeps the day's mon what it was, its middle form waiting a day
  for (let day = 0; day < 400; day++) {
    const now = NOON + day * DAY_MS
    expect(monOfDay({ gastly: { seen: now, caught: now } }, now)).not.toBe('haunter')
  }
  const days = Array.from({ length: 400 }, (_, day) => monOfDay({ gastly: { seen: 1, caught: 1 } }, NOON + day * DAY_MS))
  expect(days).toContain('haunter')
})

test('Hitmonlee and Hitmonchan come only from the Karate Master and Eggs, Eevee in the wild too', () => {
  expect(WILD).not.toContain('hitmonlee')
  expect(WILD).not.toContain('hitmonchan')
  expect(WILD).toContain('eevee')
  expect(dexInfoLines({ hitmonlee: { seen: 1 } }, 'hitmonlee', () => null)).toContain('Given by the Karate Master at Route 5')
  const eggs = new Set(Array.from({ length: 100 }, (_, i) => tierEgg({}, 'rare', () => i / 100).mon))
  expect(eggs).toContain('hitmonlee')
  expect(eggs).toContain('hitmonchan')
})

test("the Pokédex tells a middle form's wait for its first form", () => {
  expect(dexInfoLines({ haunter: { seen: 1 } }, 'haunter', () => null)).toContain('Found in the wild, once you have caught Gastly')
  expect(dexInfoLines({ dragonair: { seen: 1 } }, 'dragonair', () => null)).toContain('Found in the wild, rarely, once you have caught Dratini')
  expect(dexInfoLines({ gastly: { seen: 1 } }, 'gastly', () => null)).toContain('Found in the wild')
})
