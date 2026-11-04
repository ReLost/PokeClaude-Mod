import { test, expect } from '../tests/kit.ts'
import { HOUR, run, startedWith, toastsOf } from '../tests/helpers.ts'
import { xpAt } from './levels.js'
import { knownMoves, moveLabel, moveLevels } from './records.js'
import { S } from './state.js'
import { nextTm, withToolCalls } from './tms.js'

const FULL = { value: 100, at: 0 }
const names = (name: string) => knownMoves(name).map((m) => m.name)

test('a mon knows its first two moves from the start and learns the rest before it evolves', () => {
  expect(moveLevels('charmander')).toEqual([0, 0, 9, 12])
  S.stats = { charmander: { xp: xpAt(5) } }
  expect(names('charmander')).toEqual(['Ember', 'Scratch'])
  S.stats.charmander = { xp: xpAt(9) }
  expect(names('charmander')).toEqual(['Ember', 'Scratch', 'Growl'])
  S.stats.charmander = { xp: xpAt(12) }
  expect(names('charmander')).toEqual(['Ember', 'Scratch', 'Growl', 'Smokescreen'])
})

test('an evolved mon starts over with its own first moves, and one no level evolves learns its last in 25 levels', () => {
  S.stats = { charmeleon: { xp: xpAt(16) } }
  expect(names('charmeleon')).toEqual(['Flamethrower', 'Slash'])
  expect(Math.max(...moveLevels('charmeleon'))).toBeLessThan(36)
  expect(Math.max(...moveLevels('pikachu'))).toBeLessThan(5 + 25)
  expect(moveLevels('rattata')).toEqual([0, 0])
})

test('a move a TM taught early is known at once and not learned again by level', () => {
  S.stats = { charmander: { xp: xpAt(5), learned: ['Smokescreen'] } }
  expect(names('charmander')).toEqual(['Ember', 'Scratch', 'Smokescreen'])
  S.stats.charmander = { xp: xpAt(12), learned: ['Smokescreen'] }
  expect(names('charmander')).toEqual(['Ember', 'Scratch', 'Growl', 'Smokescreen'])
})

test('a level that teaches a move toasts it and notes it in the journal, the attack list naming only what it knows', async ($, on) => {
  const toasts = toastsOf(on)
  const stats = { charmander: { xp: xpAt(8), food: FULL, happiness: FULL, caught: true } }
  const saved: Record<string, any> = { mon: 'charmander', stats, bag: { 'Rare Candy': 1 }, showAll: true }
  const { clock } = await startedWith($, on, saved, HOUR)
  expect(await run($, 'attack list')).toBe('Charmander knows Ember, Scratch.')
  expect(await run($, 'attack growl')).toContain('doesn\'t know "growl"')
  await run($, 'use rare candy')
  expect(toasts).toContain('Charmander learned Growl!')
  await clock.advance(1000)
  expect(JSON.stringify(saved.journal)).toContain('Charmander learned Growl')
  expect(await run($, 'attack list')).toBe('Charmander knows Ember, Scratch, Growl.')
})

test('calls counted toward a TM stop counting, and drop, once the mon learns that move by level', () => {
  const { record } = withToolCalls({ xp: 1, tm: { Swift: 20, Psychic: 5 } }, { Read: 1 }, ['Swift'])
  expect(record.tm).toEqual({ Psychic: 6 })
})

test("a move's own picture details never read as a teacher, and the next TM skips a move learned by level", () => {
  S.stats = { bulbasaur: { xp: xpAt(30), tm: { Swift: 30, Psychic: 12 } } }
  expect(knownMoves('bulbasaur').map(moveLabel).join(', ')).not.toContain('(from')
  expect(nextTm(S.stats.bulbasaur, ['Swift'])).toEqual({ move: 'Psychic', calls: 12 })
})
