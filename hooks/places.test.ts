import { test, expect } from '../tests/kit.ts'
import { RIBBONS, trainerStats } from './card.js'
import { dexInfoLines } from './dexinfo.js'
import { bobberStamps, isFishing } from './fishing.js'
import { reelIn } from './play/fishing.js'
import { placeFind, placeLegend, placeNamed, placeNow, placesOf, ROUTES } from './routes.js'
import { moodStamps } from './scenery.js'
import { S } from './state.js'
import { storyOf } from './stories.js'

const NOON = new Date(2026, 10, 2, 12).getTime()
const at = (name: string) => {
  S.cozy = false
  S.nowMs = NOON
  S.route = { index: ROUTES.findIndex((p) => p.name === name), day: '2026-11-02' }
}
// A random() giving the values in turn, then the last one
const rolls = (...values: number[]) => () => (values.length > 1 ? values.shift() : values[0])

test('a legendary mon comes at its place until caught, one in 8 before the first legend, one in 12 after', () => {
  at('Power Plant')
  expect(placeLegend({}, false, () => 0.12)).toBe('zapdos')
  expect(placeLegend({}, false, () => 0.13)).toBeNull()
  // A legendary caught, the odds fall to one in 12
  expect(placeLegend({ articuno: { seen: 1, caught: 1 } }, false, () => 0.12)).toBeNull()
  expect(placeLegend({ articuno: { seen: 1, caught: 1 } }, false, () => 0.08)).toBe('zapdos')
  // Caught, it comes no more
  expect(placeLegend({ zapdos: { seen: 1, caught: 1 } }, false, () => 0)).toBeNull()
  // Mewtwo waits for the Hall of Fame
  at('Cerulean Cave')
  expect(placeLegend({}, false, () => 0)).toBeNull()
  expect(placeLegend({}, true, () => 0)).toBe('mewtwo')
  // A place with none, and Cozy mode, bring none
  at('Route 1')
  expect(placeLegend({}, true, () => 0)).toBeNull()
  at('Power Plant')
  S.cozy = true
  expect(placeLegend({}, true, () => 0)).toBeNull()
  S.cozy = false
  expect(storyOf('zapdos', { place: '⚡ Power Plant', cwd: '/work/mod' })).toBe('Came at ⚡ Power Plant, in mod')
})

test("Pickup finds a place's item one time in three", () => {
  at('Mt. Moon')
  expect(placeFind(rolls(0.3, 0))).toBe('Moon Stone')
  expect(placeFind(() => 0.4)).toBeNull()
  at('Celadon City')
  expect(placeFind(rolls(0, 0.99))).toBe('Moon Stone')
  at('Route 1')
  expect(placeFind(() => 0)).toBeNull()
})

test('the Pokédex tells the places a mon is found at, but not in Cozy mode', () => {
  expect(placesOf('pikachu').map((p) => p.name)).toEqual(['Viridian Forest', 'Power Plant'])
  expect(placesOf('zapdos').map((p) => p.name)).toEqual(['Power Plant'])
  // An evolved form never comes wild, so it's found nowhere
  expect(placesOf('raichu')).toEqual([])
  S.cozy = false
  const lines = dexInfoLines({ pikachu: { seen: 1 } }, 'pikachu', () => null)
  expect(lines).toContain('Found at: 🌲 Viridian Forest, ⚡ Power Plant')
  S.cozy = true
  expect(dexInfoLines({ pikachu: { seen: 1 } }, 'pikachu', () => null).some((l) => l.startsWith('Found at'))).toBe(false)
  S.cozy = false
})

test('every place worked a day at earns the Kanto Tour Ribbon', () => {
  const tour = RIBBONS.find((r) => r.name === 'Kanto Tour')
  expect(tour.earned(trainerStats({ tour: ROUTES.map((_, i) => i).slice(1) }))).toBe(false)
  expect(tour.earned(trainerStats({ tour: [...ROUTES.map((_, i) => i), 3, 'x', 99] }))).toBe(true)
  expect(trainerStats({ tour: 'garbage' }).tour).toBe(0)
})

test('a tool call of a minute at a place to fish casts a line, its bobber on the band, and a bite brings a mon', async () => {
  at('Seafoam Islands')
  S.wild = null
  S.tick = 5000
  S.fishFrom = S.tick - 1199
  expect(isFishing()).toBe(false)
  S.fishFrom = S.tick - 1200
  expect(isFishing()).toBe(true)
  expect(bobberStamps(60, 16, S.tick)).toHaveLength(1)
  at('Route 1')
  expect(isFishing()).toBe(false)
  // Reeled in at Seafoam, a bite brings a Water-type wild mon of the place, hooked
  at('Seafoam Islands')
  const $ = { clock: { now: async () => NOON }, store: { get: async () => ({}) } }
  S.lastFishAt = -Infinity
  // As in a pane the scene fills, so any foe fits
  S.sceneFills = true
  S.buddies = []
  await reelIn($, () => 0)
  expect(S.fishFrom).toBeNull()
  expect(S.wild).toMatchObject({ fished: true })
  expect(ROUTES.find((p) => p.name === 'Seafoam Islands').mons).toContain(S.wild.mon)
  S.wild = null
})

test("a place's mood moves slowly, and a night one draws nothing of its own", () => {
  S.ink = { ...S.ink }
  const snow = moodStamps('snow', 60, 16, 0)
  expect(snow.length).toBeGreaterThan(0)
  expect(moodStamps('snow', 60, 16, 7)).toEqual(snow)
  expect(moodStamps('snow', 60, 16, 8)).not.toEqual(snow)
  expect(moodStamps('embers', 60, 16, 0).length).toBeGreaterThan(0)
  expect(moodStamps('night', 60, 16, 0)).toEqual([])
})

test('/pokemon place tries a place in the session, by its name however typed, the journey as it was', () => {
  at('Route 1')
  expect(placeNamed('pokemon tower')).toBe(ROUTES.findIndex((p) => p.name === 'Pokémon Tower'))
  expect(placeNamed("DIGLETT'S CAVE")).toBe(ROUTES.findIndex((p) => p.name === "Diglett's Cave"))
  expect(placeNamed('nowhere')).toBe(-1)
  S.placeTried = placeNamed('seafoam islands')
  expect(placeNow().name).toBe('Seafoam Islands')
  expect(S.route.index).toBe(0)
  S.placeTried = null
  expect(placeNow().name).toBe('Route 1')
})
