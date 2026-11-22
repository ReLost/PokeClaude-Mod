import { test, expect } from '../tests/kit.ts'
import { MON_PET_LINES, OWN_WEIGHT, PET_LINES, petLineFor, PET_SLEEP_LINES, sleepPetLine, TYPE_PET_LINES } from './petlines.js'
import { MON_TYPES, TYPES } from './types.js'

const rolls = (...values: number[]) => () => values.shift() ?? 0

test('a mon draws from its own, its types\', and any mon\'s lines as one, its own a treat, never the last one twice', () => {
  // Pikachu's pool: its own lines OWN_WEIGHT times each, Electric's, then every mon's
  const own = MON_PET_LINES.pikachu.length * OWN_WEIGHT
  const pool = own + TYPE_PET_LINES.Electric.length + PET_LINES.length
  expect(petLineFor('pikachu', rolls(0))).toBe(MON_PET_LINES.pikachu[0])
  expect(TYPE_PET_LINES.Electric).toContain(petLineFor('raichu', rolls((own + 1) / pool)))
  expect(PET_LINES).toContain(petLineFor('pikachu', rolls(0.99)))
  // Its own come now and then, not a third of the time
  expect(own / pool).toBeLessThan(0.15)
  // Never the line it said last
  const first = petLineFor('gengar', rolls(0))
  expect(petLineFor('gengar', rolls(0))).not.toBe(first)
  // A whole evolution line shares them
  expect(petLineFor('charmeleon', rolls(0))).toBe(MON_PET_LINES.charmander[0])
})

test('a mon with none of its own draws from its types\' lines and any mon\'s, either type\'s', () => {
  expect(TYPE_PET_LINES.Grass).toContain(petLineFor('tangela', rolls(0)))
  expect(PET_LINES).toContain(petLineFor('tangela', rolls(0.99)))
  const both = [...TYPE_PET_LINES.Bug, ...TYPE_PET_LINES.Poison]
  expect(both).toContain(petLineFor('weedle', rolls(0.15)))
})

test('a sleeping mon says one of the sleeping lines, never the last one twice', () => {
  const first = sleepPetLine('abra', rolls(0))
  expect(PET_SLEEP_LINES).toContain(first)
  expect(sleepPetLine('abra', rolls(0))).not.toBe(first)
})

test('every mon with lines of its own is a mon of the Pokédex, every type one of the games\'', () => {
  for (const mon of Object.keys(MON_PET_LINES)) expect(MON_TYPES[mon]).toBeDefined()
  expect(Object.keys(TYPE_PET_LINES).toSorted()).toEqual([...TYPES].toSorted())
})
