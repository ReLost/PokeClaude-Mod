import { test, expect } from '../tests/kit.ts'
import { HOUR, run, startedWith, toastsOf } from '../tests/helpers.ts'
import { BERRIES } from './art.js'
import { mimicLead } from './buddy.js'
import { xpAt } from './levels.js'
import { fedOwed } from './motion.js'
import { favoriteBerryOf, tricksOf } from './records.js'
import { S } from './state.js'

const FULL = { value: 100, at: 0 }

test('a mon learns its tricks as it grows fond of you: the spin at 120, the dance at 170, the flip at 220', () => {
  S.stats = { abra: { xp: 1, friendship: 119 } }
  expect(tricksOf('abra')).toEqual([])
  S.stats.abra.friendship = 120
  expect(tricksOf('abra')).toEqual(['spin'])
  S.stats.abra.friendship = 255
  expect(tricksOf('abra')).toEqual(['spin', 'dance', 'flip'])
})

test("each kind has a favorite berry of its own, the same every time, and a feed carries its berry's kind", () => {
  expect(BERRIES.map((b) => b.name)).toContain(favoriteBerryOf('pikachu'))
  expect(favoriteBerryOf('pikachu')).toBe(favoriteBerryOf('pikachu'))
  expect(new Set(['abra', 'pikachu', 'haunter', 'dratini', 'onix', 'eevee'].map(favoriteBerryOf)).size).toBeGreaterThan(1)
  expect(fedOwed('abra', 1, null, 'oran berry')).toMatchObject({ name: 'abra', fed: true, berry: 'oran berry' })
})

test('a buddy may copy a move used out of battle, but not Transform', () => {
  S.mimic = null
  mimicLead({ name: 'Transform', effect: 'transform' })
  expect(S.mimic).toBe(null)
  mimicLead({ name: 'Tackle', effect: 'tackle' })
  expect(S.mimic?.move.name).toBe('Tackle')
})

test('a pet that makes a mon fond enough teaches it a trick, told in a toast and the journal', async ($, on) => {
  const toasts = toastsOf(on)
  const saved: Record<string, any> = { mon: 'haunter', journal: [], stats: { haunter: { xp: xpAt(30), food: FULL, happiness: { value: 50, at: 0 }, caught: true, friendship: 118 } } }
  const { clock } = await startedWith($, on, saved, HOUR)
  await run($, 'pet')
  await clock.advance(8000)
  expect(toasts).toContain('🎩 Haunter learned a trick: the spin! Pet it now and then to see it.')
  expect(saved.journal.map((e) => e.text)).toContain('Haunter learned a trick: the spin')
  expect(await run($, 'stats')).toContain('Tricks      the spin')
})
