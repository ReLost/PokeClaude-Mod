import { test, expect } from '../tests/kit.ts'
import { startedWith } from '../tests/helpers.ts'

const CAUGHT = { seen: 1, caught: 1 }
const evolveWithStone = async ($, on, saved: Record<string, any>) => {
  const { clock } = await startedWith($, on, saved, 0)
  expect((await $.command.run({ command: 'pokemon', args: 'evolve' })).text).toBe('You use a Thunder Stone on Pikachu.')
  await clock.advance(7100)
  expect(saved.mon).toBe('raichu')
}

test('a mon of a kind you have caught marks what it evolves into, though its record is older than the caught mark', { timeoutMs: 30000 }, async ($, on) => {
  const saved: Record<string, any> = { mon: 'pikachu', bag: { 'Thunder Stone': 1 }, dex: { pikachu: CAUGHT }, stats: { pikachu: { xp: 20 ** 3 } } }
  await evolveWithStone($, on, saved)
  expect(saved.dex.raichu).toMatchObject({ caught: expect.any(Number) })
})

test('a mon only shown, of a kind never caught, marks nothing as it evolves', { timeoutMs: 30000 }, async ($, on) => {
  const saved: Record<string, any> = { mon: 'pikachu', bag: { 'Thunder Stone': 1 }, dex: {}, stats: { pikachu: { xp: 20 ** 3 } } }
  await evolveWithStone($, on, saved)
  expect(saved.dex.raichu?.caught).toBeUndefined()
})

test('an evolution of a caught kind the Pokédex missed is marked as the save loads', { timeoutMs: 30000 }, async ($, on) => {
  const saved: Record<string, any> = {
    mon: 'kadabra', evolved: { dragonair: 'dragonite', abra: 'kadabra' },
    dex: { dragonair: CAUGHT }, stats: { dragonite: { xp: 60 ** 3 }, kadabra: { xp: 20 ** 3 } },
  }
  await startedWith($, on, saved, 0)
  expect(saved.dex.dragonite).toMatchObject({ caught: expect.any(Number) })
  expect(saved.dex.dragonite.catches).toBeUndefined()
  expect(saved.dex.kadabra?.caught).toBeUndefined()
})

test('a mon of a kind caught shiny marks what it evolves into shiny too, so it stays shiny on show', { timeoutMs: 30000 }, async ($, on) => {
  const saved: Record<string, any> = { mon: 'pikachu', variant: 'shiny', bag: { 'Thunder Stone': 1 }, dex: { pikachu: { ...CAUGHT, shiny: true } }, stats: { pikachu: { xp: 20 ** 3 } } }
  await evolveWithStone($, on, saved)
  expect(saved.dex.raichu).toMatchObject({ caught: expect.any(Number), shiny: true })
})

test('an evolution of a kind caught shiny the Pokédex missed is marked shiny as the save loads', { timeoutMs: 30000 }, async ($, on) => {
  const saved: Record<string, any> = { mon: 'raichu', evolved: { pikachu: 'raichu' }, dex: { pikachu: { ...CAUGHT, shiny: true } }, stats: { raichu: { xp: 20 ** 3 } } }
  await startedWith($, on, saved, 0)
  expect(saved.dex.raichu).toMatchObject({ shiny: true })
})
