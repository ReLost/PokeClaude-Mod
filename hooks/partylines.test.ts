import { test, expect } from '../tests/kit.ts'
import { halvedLine } from './texts.js'

test('a long line splits in two at the space nearest its middle, a short one stays whole', () => {
  const evolve = '✨ Evolves into Golem with a Link Cable (one in your Bag), its button from Lv. 40'
  const [first, second] = halvedLine(evolve)
  expect(first + ' ' + second).toBe(evolve)
  expect(Math.abs(first.length - second.length)).toBeLessThan(10)
  expect(halvedLine('✨ Evolves into Ivysaur in 3 levels')).toEqual(['✨ Evolves into Ivysaur in 3 levels'])
  expect(halvedLine('x'.repeat(60))).toEqual(['x'.repeat(60)])
})
