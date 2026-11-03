import { test, expect } from '../tests/kit.ts'
import { run, startedWith } from '../tests/helpers.ts'
import { xpAt } from './levels.js'

const FULL = { value: 100, at: 0 }

test("debug's uncatch releases mons to the bin and has the Pokédex forget they were caught, seen only", async ($, on) => {
  const saved: Record<string, any> = {
    mon: 'pikachu',
    stats: { pikachu: { xp: xpAt(20), food: FULL, happiness: FULL, caught: true }, rapidash: { xp: xpAt(40), food: FULL, happiness: FULL, caught: true } },
    dex: { rapidash: { seen: 5, caught: 6, catches: 1, lastCaught: 6, shiny: true }, pidgey: { seen: 1, caught: 2 } },
  }
  await startedWith($, on, saved)
  expect(await run($, 'uncatch rapidash')).toMatch(/^Unknown option/)
  saved.debug = true
  const reply = await run($, 'uncatch Rapidash, pidgey zzz')
  expect(reply).toContain('/pokemon release undo rapidash brings it back within a week. The Pokédex has it as seen now.')
  expect(reply).toContain('Pidgey is not in your box. The Pokédex has it as seen now.')
  expect(reply).toContain('No mon "zzz".')
  expect(saved.stats.rapidash).toBeUndefined()
  expect(saved.released[0].mon).toBe('rapidash')
  expect(saved.dex.rapidash).toEqual({ seen: 5 })
  expect(saved.dex.pidgey).toEqual({ seen: 1 })
})
