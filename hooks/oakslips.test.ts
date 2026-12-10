import { test, expect } from '../tests/kit.ts'
import { HOUR, startedWith } from '../tests/helpers.ts'
import { mixupNewsOf, rumourSlip, rumourSorry } from './play/mixups.js'
import { dexInfoLines } from './dexinfo.js'
import { xpAt } from './levels.js'

// Professor Oak takes a Marill for Pikablu and a Raichu for one that evolves into Gorochu, and
// owns up to each

const FULL = { value: 100, at: 0 }
const CAUGHT = { seen: 1, caught: 1 }
const turn = (turnId: string) => ({ turnId, answer: 'ok', durationMs: 1000, isAborted: false, reason: 'answer' })
const saveWith = (extra: Record<string, unknown>) => ({ mon: 'haunter', showAll: true, stats: { haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true } }, ...extra })

test('his slips and apologies are news told in Cozy mode too', () => {
  expect(mixupNewsOf(rumourSlip('pikablu'))).toEqual({ cozy: true, show: null, says: 'A blue Pikachu! The Pikablu from the rumours, at last! Wait till I tell the other professors!' })
  expect(mixupNewsOf(rumourSorry('pikablu'))?.says).toContain("Pikachu's Vacation")
  expect(mixupNewsOf(rumourSlip('gorochu'))?.says).toContain('into a mighty Gorochu')
  expect(mixupNewsOf(rumourSorry('gorochu'))?.says).toContain('1997 test version of Gold and Silver')
  expect(mixupNewsOf(rumourSorry('gorochu'))?.cozy).toBe(true)
  expect(mixupNewsOf(rumourSlip('nothing'))).toBe(null)
})

test("the Pokédex tells the old rumours of Marill and Raichu once caught; Porygon's keeps its own", () => {
  expect(dexInfoLines({ marill: CAUGHT }, 'marill', () => null)).toContain('🔵 Once taken for a blue Pikachu, called Pikablu')
  expect(dexInfoLines({ raichu: CAUGHT }, 'raichu', () => null)).toContain('⚡ Once meant to evolve into Gorochu, cut from the games')
  expect(dexInfoLines({ marill: { seen: 1 } }, 'marill', () => null).join(' ')).not.toContain('🔵')
  expect(dexInfoLines({ porygon: CAUGHT }, 'porygon', () => null)).toContain('📺 Its 1997 TV episode was never shown again')
})

test('with a Marill caught, a turn brings his slip, and once it is told, the next his apology, once', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = saveWith({ dex: { marill: CAUGHT } })
  const { clock } = await startedWith($, on, saved, HOUR)
  await $.turn.complete(turn('t1'))
  await clock.advance(2000)
  expect(saved.oakSlips).toEqual({ pikablu: 'slip' })
  expect(saved.oakNews).toContain(rumourSlip('pikablu'))
  // His apology waits while the slip waits to be told
  await $.turn.complete(turn('t2'))
  await clock.advance(2000)
  expect(saved.oakNews).not.toContain(rumourSorry('pikablu'))
  saved.oakNews = []
  await $.turn.complete(turn('t3'))
  await clock.advance(2000)
  expect(saved.oakSlips).toEqual({ pikablu: 'sorry' })
  expect(saved.oakNews).toContain(rumourSorry('pikablu'))
  saved.oakNews = []
  await $.turn.complete(turn('t4'))
  await clock.advance(2000)
  expect(saved.oakNews).not.toContain(rumourSlip('pikablu'))
  expect(saved.oakNews).not.toContain(rumourSorry('pikablu'))
})

test('with both caught, one slip at a time: Pikablu owned up to, then Gorochu', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = saveWith({ dex: { marill: CAUGHT, raichu: CAUGHT }, oakSlips: { pikablu: 'sorry' } })
  const { clock } = await startedWith($, on, saved, HOUR)
  await $.turn.complete(turn('t1'))
  await clock.advance(2000)
  expect(saved.oakSlips).toEqual({ pikablu: 'sorry', gorochu: 'slip' })
  expect(saved.oakNews).toContain(rumourSlip('gorochu'))
})

test("a slip not owned up to yet comes before a new one: Gorochu's apology before Pikablu's slip", { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = saveWith({ dex: { marill: CAUGHT, raichu: CAUGHT }, oakSlips: { gorochu: 'slip' } })
  const { clock } = await startedWith($, on, saved, HOUR)
  await $.turn.complete(turn('t1'))
  await clock.advance(2000)
  expect(saved.oakSlips).toEqual({ gorochu: 'sorry' })
  expect(saved.oakNews).toContain(rumourSorry('gorochu'))
  expect(saved.oakNews).not.toContain(rumourSlip('pikablu'))
})

test('in Cozy mode too', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = saveWith({ mode: 'cozy', dex: { raichu: CAUGHT } })
  const { clock } = await startedWith($, on, saved, HOUR)
  await $.turn.complete(turn('t1'))
  await clock.advance(2000)
  expect(saved.oakSlips).toEqual({ gorochu: 'slip' })
})

test('no slip without a Marill or a Raichu caught', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = saveWith({ dex: { marill: { seen: 1 }, raichu: { seen: 1 } } })
  const { clock } = await startedWith($, on, saved, HOUR)
  await $.turn.complete(turn('t1'))
  await clock.advance(2000)
  expect(saved.oakSlips).toBeUndefined()
})
