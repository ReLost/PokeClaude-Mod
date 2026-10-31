import { test, expect } from '../tests/kit.ts'
import { crewLanes, joinCrew, stepCrew } from './crew.js'

const box = () => ({ left: 0, right: 9 })
const step = (crew, lanes, tick) =>
  stepCrew(crew, { tick, lanes, width: 40, ready: () => true, boxOf: box, moveTicks: 2, flinchTicks: 4, rand: () => 0.5 }).crew

test('a party mon resting where the next ball opens makes way for it, so the ball never waits on its rest', () => {
  let crew = joinCrew(joinCrew([], 'a', ['charmander'], () => 'default'), 'b', ['pikachu'], () => 'default')
  const lanes = crewLanes(crew, box, 40)
  const middle = (id) => lanes.get(id).lo + Math.floor((lanes.get(id).hi - lanes.get(id).lo) / 2)
  // Charmander has been out a long while and rests on the middle of Pikachu's lane for ages
  crew = crew.map((m) => (m.id === 'a' ? { ...m, x: middle('b'), outAt: -1000, restUntil: 100000 } : m))
  let tick = 0
  while (tick < 200 && crew.find((m) => m.id === 'b').outAt === null) crew = step(crew, lanes, ++tick)
  const [charmander, pikachu] = crew
  expect(pikachu.outAt).not.toBeNull()
  expect(pikachu.x).toBe(middle('b'))
  expect(charmander.x).toBeLessThan(middle('b') - 9)
})

test('a party mon standing just past where the next ball opens, with no room left there, walks into its own lane and the ball opens', () => {
  const wide = () => ({ left: -6, right: 5 })
  let crew = joinCrew(joinCrew([], 'm', ['charmander'], () => 'default'), 'w', ['pikachu'], () => 'default')
  const lanes = crewLanes(crew, wide, 64)
  const middle = lanes.get('w').lo + Math.floor((lanes.get('w').hi - lanes.get('w').lo) / 2)
  crew = crew.map((m) => (m.id === 'm' ? { ...m, x: middle + 5, outAt: -1000, restUntil: 0 } : m))
  let tick = 0
  while (tick < 400 && crew.find((m) => m.id === 'w').outAt === null) {
    crew = stepCrew(crew, { tick: ++tick, lanes, width: 64, ready: () => true, boxOf: wide, moveTicks: 2, flinchTicks: 4, rand: () => 0.5 }).crew
  }
  expect(crew.find((m) => m.id === 'w').outAt).not.toBeNull()
  // Its body and gap now end left of the new mon's body
  expect(crew.find((m) => m.id === 'm').x + 5 + 3).toBeLessThan(middle - 6)
})
