import { test, expect } from '../tests/kit.ts'
import { BAND, startedWith } from '../tests/helpers.ts'
import { xpAt } from './levels.js'

const run = async ($, args: string) => (await $.command.run({ command: 'pokemon', args })).text
const FULL = { value: 100, at: 0 }

// The box keeps one mon of each kind, so no evolution may go into a kind it holds already,
// whose record it would take over
async function showing($, on, mon: string, level: number, extra: Record<string, any> = {}) {
  on('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = { mon, wander: false, journal: [], ...extra, stats: { [mon]: { xp: xpAt(level), food: FULL, happiness: FULL }, ...extra.stats } }
  const { clock } = await startedWith($, on, saved, 0)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  await clock.advance(1000)
  return { saved, clock }
}

test('a stone or trade evolution into a kind your box holds already is turned down, your mon and the item kept', { timeoutMs: 60000 }, async ($, on) => {
  const gengar = { xp: xpAt(60), caught: true, friendship: 200 }
  const { saved } = await showing($, on, 'haunter', 45, { stats: { gengar }, bag: { 'Link Cable': 1 } })
  expect(await run($, 'evolve')).toBe("Haunter can't evolve into Gengar: you have one already, and your box holds one of each kind. Trade or release yours first.")
  // In the party as it picks itself, its ball kept as a session starts
  expect(saved.stats.gengar).toEqual({ ...gengar, ball: 'Poké Ball', ballKept: true })
  expect(saved.bag['Link Cable']).toBe(1)
  expect(await run($, 'stats')).toContain('Can become Gengar by trade (you have one already)')
})

test('a level evolution into a kind your box holds already never starts', { timeoutMs: 60000 }, async ($, on) => {
  const dragonair = { xp: xpAt(50), caught: true, friendship: 255 }
  const { saved, clock } = await showing($, on, 'dratini', 40, { stats: { dragonair } })
  await clock.advance(20000)
  expect(saved.mon).toBe('dratini')
  expect(saved.stats.dragonair).toEqual({ ...dragonair, ball: 'Poké Ball', ballKept: true })
  expect(saved.stats.dratini).toBeDefined()
})
