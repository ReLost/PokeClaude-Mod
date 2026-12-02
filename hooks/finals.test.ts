import { test, expect } from '../tests/kit.ts'
import { ANSWERED, startedWith, toastsOf } from '../tests/helpers.ts'
import { xpAt } from './levels.js'
import { finalFormOf, finalShare, finalsOf, encounterOf } from './dex.js'
import { lapsOf, ROUTES, withPlaces } from './routes.js'
import { journeyBars } from './play/journey.js'
import { S } from './state.js'

// After each pass of the whole map, the last forms of the evolution lines come in the wild now and then

test('the last forms of lines of two come from the first pass, of three from the second, more each pass up to a ceiling under a mon', () => {
  expect(finalsOf('rattata')).toEqual(['raticate'])
  expect(finalsOf('pidgeotto')).toEqual(['pidgeot'])
  expect(finalsOf('eevee')).toEqual(['vaporeon', 'jolteon', 'flareon'])
  // A form past the 151, as Golbat's Crobat, doesn't count; a mon alone in its line has none
  expect(finalsOf('zubat')).toEqual(['golbat'])
  expect(finalsOf('tauros')).toEqual([])
  // A special mon, as Gyarados of the downpour, never comes this way
  expect(finalsOf('magikarp')).toEqual([])
  expect([0, 1, 2, 3, 4, 9].map((passes) => finalShare('raticate', passes))).toEqual([0, 0.1, 0.3, 0.75, 0.75, 0.75])
  expect([0, 1, 2, 3, 4, 5, 9].map((passes) => finalShare('pidgeot', passes))).toEqual([0, 0, 0.1, 0.3, 0.5, 0.75, 0.75])
  expect(finalShare('hitmonlee', 5)).toBe(0)
})

test('a wild mon picked comes as the last form of its line as often as its share says, and asks nothing of chance when none can', () => {
  const rattata = { ...encounterOf('rattata'), variant: 'shiny' }
  let asked = 0
  const never = () => {
    asked += 1
    return 0
  }
  expect(finalFormOf(rattata, { passes: 0, dex: {} }, never)).toBe(rattata)
  expect(finalFormOf({ ...encounterOf('pidgey'), variant: 'default' }, { passes: 1, dex: {} }, never).mon).toBe('pidgey')
  expect(asked).toBe(0)
  // Its share of 0.75 against the Rattata: 3 in 7 of those that come
  const rolls = (...values: number[]) => () => values.shift() ?? 0
  expect(finalFormOf(rattata, { passes: 3, dex: {} }, rolls(0, 0.42))).toMatchObject({ mon: 'raticate', key: 'raticate', variant: 'shiny' })
  expect(finalFormOf(rattata, { passes: 3, dex: {} }, rolls(0, 0.43))).toBe(rattata)
  // A line of three's only once its middle form comes wild, as Ivysaur once Bulbasaur is caught
  const bulbasaur = { ...encounterOf('bulbasaur'), variant: 'default' }
  expect(finalFormOf(bulbasaur, { passes: 5, dex: {} }, never)).toBe(bulbasaur)
  expect(asked).toBe(0)
  expect(finalFormOf(bulbasaur, { passes: 5, dex: { bulbasaur: { seen: 1, caught: 1 } } }, rolls(0, 0, 0.9)).mon).toBe('venusaur')
  // Met at least at the level it evolves at
  expect(finalFormOf(rattata, { passes: 1, dex: {} }, rolls(0, 0)).level).toBeGreaterThanOrEqual(20)
})

test('the passes of the map: the tour the first, each after it counted anew, a save from before them read from its tour', () => {
  const all = new Set(ROUTES.map((_, i) => i))
  expect(lapsOf(undefined, all)).toEqual({ done: 1, places: [] })
  expect(lapsOf(null, new Set([0, 3]))).toEqual({ done: 0, places: [0, 3] })
  expect(lapsOf({ done: 2, places: [1, 'x', 99] }, all)).toEqual({ done: 2, places: [1] })
  const nearly = { done: 1, places: ROUTES.map((_, i) => i).slice(1) }
  expect(withPlaces(nearly, [0, 5])).toEqual({ done: 2, places: [5] })
  // A place of the pass under way already worked at changes nothing
  expect(withPlaces(nearly, [3])).toEqual(nearly)
  expect(withPlaces({ done: 0, places: [] }, [4, 4])).toEqual({ done: 0, places: [4] })
})

test("the Journey's Kanto bar shows the pass under way once one is made", () => {
  const was = { tourPasses: S.tourPasses, lapPlaces: S.lapPlaces, tourCount: S.tourCount }
  Object.assign(S, { tourPasses: 0, tourCount: 12 })
  expect(journeyBars().find((line) => line.startsWith('Kanto'))).toContain('12/25')
  Object.assign(S, { tourPasses: 1, lapPlaces: 7 })
  expect(journeyBars().find((line) => line.startsWith('Kanto'))).toMatch(/^Kanto ×2 .* 7\/25/)
  Object.assign(S, was)
})

test('a day at the last place of a pass makes another, told once, the next pass begun', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const toasts = toastsOf(on)
  const full = { value: 100, at: 0 }
  const all = ROUTES.map((_, i) => i)
  const saved: Record<string, any> = { mon: 'haunter', wander: false, journal: [], stats: { haunter: { xp: xpAt(30), food: full, happiness: full } }, tour: all, tourLaps: { done: 1, places: all.filter((i) => i !== 1) }, route: { index: 0, day: '2026-11-01' } }
  const { clock } = await startedWith($, on, saved, new Date(2026, 10, 1, 23, 58).getTime())
  await $.turn.complete(ANSWERED)
  await clock.advance(3 * 60 * 1000)
  await $.turn.complete(ANSWERED)
  expect(saved.route.index).toBe(1)
  expect(saved.tourLaps).toEqual({ done: 2, places: [] })
  expect(toasts.filter((line) => line.includes('A pass of the whole of Kanto made, 2 in all!'))).toHaveLength(1)
})

test("the next day's place alone begins the next pass, not the place that closed the last one again", { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const full = { value: 100, at: 0 }
  const saved: Record<string, any> = { mon: 'haunter', wander: false, journal: [], stats: { haunter: { xp: xpAt(30), food: full, happiness: full } }, tour: ROUTES.map((_, i) => i), tourLaps: { done: 2, places: [] }, route: { index: 1, day: '2026-11-02' } }
  const { clock } = await startedWith($, on, saved, new Date(2026, 10, 2, 23, 58).getTime())
  await $.turn.complete(ANSWERED)
  await clock.advance(3 * 60 * 1000)
  await $.turn.complete(ANSWERED)
  expect(saved.route.index).toBe(2)
  expect(saved.tourLaps).toEqual({ done: 2, places: [2] })
})
