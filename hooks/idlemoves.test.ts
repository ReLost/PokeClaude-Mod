import { test, expect } from '../tests/kit.ts'
import { drawScene } from './band.js'
import { IDLE_GAP_TICKS, IDLE_MOVE_TICKS, idleMoveNow, stepIdleMove } from './idlemoves.js'
import { homeX, bandRows, sceneColumns } from './layout.js'
import { step } from './motion.js'
import { frameNow } from './scene.js'
import { S } from './state.js'
import { TYPES } from './types.js'

const elements = new Proxy({}, { get: (_, k) => (props) => ({ k, props }) })

// The lead on show at home, awake, out of a wild mon's way, with no move, berry, or friend
function standing(mon) {
  Object.assign(S, { mon, variant: 'default', stats: { [mon]: { xp: 1000 } }, nowMs: new Date(2026, 5, 15, 12).getTime(), weatherOn: false })
  Object.assign(S, { wild: null, visitor: null, attack: null, food: null, trick: null, evolving: null, trainerWalk: null, working: false, wander: false })
  Object.assign(S, { idleMove: null, idleMoveIn: null, tick: 5000, lastActive: 5000, flinchStart: -1000, alertUntil: 0, hopStart: -1000, wanderTarget: null })
  drawScene(elements, { surface: 'desktop', requestId: 'idle' }, { maxRows: 60, bodyColumns: 80, fill: true })
  S.x = homeX()
}

// Every pixel of the scene as drawn now, at full size
function pixels() {
  const { at } = frameNow(true)
  const out: (number | null)[] = []
  for (let py = 0; py < bandRows() * 2; py++) for (let cx = 0; cx < sceneColumns(); cx++) out.push(at(cx, py))
  return out
}

// Left as found, for the tests after
function cleared() {
  Object.assign(S, { idleMove: null, idleMoveIn: null, wander: true })
}

test('an idle move comes once the mon has stood idle the gap, 1 to 2 minutes, plays for a few seconds, and only idle ticks count', () => {
  standing('charmander')
  const early = () => 0
  for (let k = 1; k < IDLE_GAP_TICKS[0]; k++) {
    S.tick += 1
    expect(stepIdleMove(true, early)).toBe(false)
    // Busy ticks don't count down
    if (k % 100 === 0) expect(stepIdleMove(false, early)).toBe(false)
  }
  expect(S.idleMove).toBe(null)
  S.tick += 1
  expect(stepIdleMove(true, early)).toBe(true)
  expect(S.idleMove).toMatchObject({ type: 'Fire', start: S.tick })
  expect(IDLE_GAP_TICKS).toEqual([1200, 2400])
  // It plays on for its few seconds, and then the next gap counts down
  for (let k = 1; k < IDLE_MOVE_TICKS; k++) {
    S.tick += 1
    expect(stepIdleMove(true, early)).toBe(false)
    expect(idleMoveNow()).not.toBe(null)
  }
  S.tick += 1
  expect(idleMoveNow()).toBe(null)
  stepIdleMove(true, early)
  expect(S.idleMove).toBe(null)
  expect(S.idleMoveIn).toBe(IDLE_GAP_TICKS[0] - 1)
  // The longest gap is 2 minutes
  S.idleMoveIn = null
  stepIdleMove(true, () => 0.9999)
  expect(S.idleMoveIn).toBe(IDLE_GAP_TICKS[1] - 1)
  cleared()
})

test('anything else the mon does stops an idle move at once', () => {
  standing('charmander')
  S.idleMoveIn = 1
  expect(stepIdleMove(true, () => 0)).toBe(true)
  S.tick += 5
  stepIdleMove(false)
  expect(S.idleMove).toBe(null)
  expect(idleMoveNow()).toBe(null)
  cleared()
})

test('a mon of two types picks one of them at random for each idle move', () => {
  standing('bulbasaur')
  const picked = (r: number) => {
    S.idleMove = null
    S.idleMoveIn = 1
    stepIdleMove(true, () => r)
    return S.idleMove.type
  }
  expect(picked(0)).toBe('Grass')
  expect(picked(0.49)).toBe('Grass')
  expect(picked(0.5)).toBe('Poison')
  expect(picked(0.99)).toBe('Poison')
  standing('pikachu')
  expect(picked(0.99)).toBe('Electric')
  cleared()
})

test('no idle move comes in a battle, with a buddy over, eating, fainted, asleep, or walking, and one does standing idle, holding it still', () => {
  standing('pikachu')
  const tried = (set: () => void) => {
    standing('pikachu')
    set()
    S.idleMoveIn = 1
    step()
    return S.idleMove
  }
  expect(tried(() => (S.wild = { mon: 'pidgey', variant: 'default', phase: 'battle' }))).toBe(null)
  expect(tried(() => (S.visitor = { mon: 'dratini', variant: 'default', start: S.tick, stop: 0, stay: 200, buddy: 'dratini', kind: 'play', game: 'ball' }))).toBe(null)
  expect(tried(() => (S.food = { x: 0, born: S.tick, eatStart: S.tick, berry: { name: 'Oran Berry', colors: {} } }))).toBe(null)
  expect(tried(() => (S.stats.pikachu.fainted = true))).toBe(null)
  expect(tried(() => (S.stats.pikachu.asleep = true))).toBe(null)
  expect(tried(() => (S.attack = { move: 'Thunder Shock', start: S.tick, ticks: 100, backing: false }))).toBe(null)
  expect(tried(() => (S.evolving = { from: 'pikachu', into: 'raichu' }))).toBe(null)
  expect(tried(() => (S.x = homeX() - 10))).toBe(null)
  // Standing at home, awake, with nothing on, it plays, and rests where it stands till it's done
  expect(tried(() => {})).toMatchObject({ type: 'Electric' })
  expect(S.restUntil).toBeGreaterThanOrEqual(S.tick + IDLE_MOVE_TICKS)
  // Focus on, idle moves are calm enough to play all the same
  expect(tried(() => (S.focusUntil = S.nowMs + 60000))).toMatchObject({ type: 'Electric' })
  S.focusUntil = 0
  cleared()
})

test("each type's idle move draws around the mon, gen 2's Dark and Steel too, a Ghost fading and a Fighting's punch shaking it", () => {
  standing('pikachu')
  const plain = pixels()
  for (const type of [...TYPES, 'Dark', 'Steel']) {
    S.idleMove = { type, start: S.tick - 15, seed: 7 }
    const drawn = pixels()
    expect({ type, same: drawn.every((c, i) => c === plain[i]) }).toEqual({ type, same: false })
    if (type === 'Ghost') expect(drawn.filter((c) => c !== null).length).toBeLessThan(plain.filter((c) => c !== null).length)
  }
  // Done, nothing more is drawn
  S.idleMove = { type: 'Fire', start: S.tick - IDLE_MOVE_TICKS, seed: 7 }
  expect(pixels()).toEqual(plain)
  cleared()
})
