import { test, expect } from '../tests/kit.ts'
import { MON_PET_LINES, PET_LINES, petLineFor, PET_SLEEP_LINES, sleepPetLine, TYPE_PET_LINES } from './petlines.js'
import { MON_TYPES, TYPES } from './types.js'

const rolls = (...values: number[]) => () => values.shift() ?? 0

test('a mon with lines of its own says them a third of the time, its types\' a third, and any mon\'s the rest', () => {
  expect(MON_PET_LINES.pikachu).toContain(petLineFor('pikachu', rolls(0.1, 0)))
  expect(TYPE_PET_LINES.Electric).toContain(petLineFor('pikachu', rolls(0.5, 0)))
  expect(PET_LINES).toContain(petLineFor('pikachu', rolls(0.9, 0)))
  // A whole evolution line shares them
  expect(petLineFor('raichu', rolls(0.1, 0))).toBe(MON_PET_LINES.pikachu[0])
})

test('a mon with none of its own says its types\' lines a third of the time, either type\'s', () => {
  expect(TYPE_PET_LINES.Grass).toContain(petLineFor('tangela', rolls(0.1, 0)))
  expect(PET_LINES).toContain(petLineFor('tangela', rolls(0.5, 0)))
  const both = [...TYPE_PET_LINES.Bug, ...TYPE_PET_LINES.Poison]
  expect(both).toContain(petLineFor('weedle', rolls(0.2, 0.99)))
})

test('every mon with lines of its own is a mon of the Pokédex, every type one of the games\'', () => {
  for (const mon of Object.keys(MON_PET_LINES)) expect(MON_TYPES[mon]).toBeDefined()
  expect(Object.keys(TYPE_PET_LINES).toSorted()).toEqual([...TYPES].toSorted())
  expect(PET_SLEEP_LINES).toContain(sleepPetLine(rolls(0)))
})
