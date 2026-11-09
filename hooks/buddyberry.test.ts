import { test, expect } from '../tests/kit.ts'
import { BERRY_SIZE } from './art.js'
import { FEED_DROP, newBuddy, stepBuddies, visitBerryAt } from './buddy.js'
import { SPRITES } from './frames.js'
import { walkInTicks } from './friends.js'
import { bandRows, homeX } from './layout.js'
import { berrySpan, berryTop, isWalking } from './motion.js'
import { idleBox } from './sprites.js'
import { S } from './state.js'
import { DEFAULT_LOOK } from './trainer-art.js'
import { leavePane } from './play/panes.js'
import { berryBrought } from './play/pokemon.js'
import { stepTrainerWalk } from './play/trainerwalking.js'

// A hungry Pikachu at home, and Squirtle, a buddy, set off to bring it a berry: over in the
// strip, walking in to its stop, or still in its row, the berry made now as auto feed makes it
const STOP = 10
async function berryOnItsWay(away = true) {
  Object.assign(S, { nowMs: new Date(2026, 10, 2, 14).getTime(), tick: 0, lastActive: 0, look: DEFAULT_LOOK, mon: 'pikachu', columns: 60, visitor: null, wild: null, attack: null, evolving: null, trainerWalk: null, trainerCalls: [], food: null, buddyCall: null, playIn: 1e9, focusUntil: 0, choosing: false, maxRows: Infinity, eventsOn: false, working: false })
  S.stats = { ...S.stats, pikachu: { xp: 8000, caught: true, food: { value: 10, at: S.nowMs }, happiness: { value: 90, at: S.nowMs } }, squirtle: { xp: 30000, caught: true, food: { value: 90, at: S.nowMs }, happiness: { value: 90, at: S.nowMs } } }
  S.x = homeX()
  const b = newBuddy('squirtle')
  Object.assign(b, { shown: true, columns: 60 })
  const { variant } = b.crew[0]
  S.buddies = [b]
  if (away) {
    b.play = { kind: 'feed', away: true }
    b.crew = []
    S.visitor = { mon: 'squirtle', variant, start: 0, stop: STOP, stay: 60, buddy: 'squirtle', lead: 'pikachu', kind: 'feed' }
  } else {
    b.crew = [{ ...b.crew[0], x: 30, outAt: -100 }]
    b.play = { kind: 'feed', away: false, x: null, since: 0 }
  }
  await berryBrought({}, 50)
  return b
}
const tick = () => {
  S.tick++
  stepBuddies()
  stepTrainerWalk()
}

test('a buddy bringing the mon a berry carries it in, none falling from the sky, and puts it down in front of the mon', async () => {
  await berryOnItsWay()
  expect(S.food).toMatchObject({ carried: true, fills: 'pikachu', upTo: 50 })
  const putAt = walkInTicks(SPRITES.squirtle.width, STOP) + FEED_DROP
  while (S.tick < putAt - 1) {
    tick()
    expect([S.food.carried, berryTop(S.food, bandRows() * 2)]).toEqual([true, -BERRY_SIZE])
  }
  tick()
  // Put down from over its head, falling the rest of the way, where the mon walks to eat it
  const held = visitBerryAt(S.visitor, bandRows())
  const [lowest, highest] = berrySpan()
  expect(S.food.carried).toBeUndefined()
  expect(S.food).toMatchObject({ x: Math.max(lowest, Math.min(highest, held.x)), fills: 'pikachu', upTo: 50 })
  expect(berryTop(S.food, bandRows() * 2)).toBe(held.top)
  S.tick += 40
  expect(berryTop(S.food, bandRows() * 2)).toBe(bandRows() * 2 - BERRY_SIZE)
  // The visit over, the berry stays for the mon, the only one
  const berry = S.food
  for (let k = 0; k < 400 && S.visitor; k++) tick()
  expect(S.visitor).toBeNull()
  expect(S.food).toBe(berry)
})

test('a visit cut short lets the berry fall from the sky, so the feed is never lost', async () => {
  // Over in the strip, a foe coming sends the buddy back
  await berryOnItsWay()
  tick()
  tick()
  S.wild = { mon: 'pidgey', phase: 'entering' }
  tick()
  expect(S.visitor).toBeNull()
  expect(S.food).toMatchObject({ fills: 'pikachu', upTo: 50 })
  expect(S.food.carried).toBeUndefined()
  expect(berryTop(S.food, bandRows() * 2)).toBe(-BERRY_SIZE)
  // Still in its row, it stays there
  const b = await berryOnItsWay(false)
  tick()
  expect(S.food.carried).toBe(true)
  S.wild = { mon: 'pidgey', phase: 'entering' }
  tick()
  expect(b.play).toBeNull()
  expect(S.food.carried).toBeUndefined()
  S.wild = null
  // Still in its row as the pane is left, out of sight, it lets the berry go too, and with nothing
  // to bring stays in its row once the pane is back, no berry told as brought
  const stranded = await berryOnItsWay(false)
  tick()
  S.paneShown = true
  leavePane({ ui: { invalidate: () => {} } })
  tick()
  expect(S.food.carried).toBeUndefined()
  expect(stranded.play).toBeNull()
  stranded.shown = true
  S.buddyVisits = []
  for (let k = 0; k < 400; k++) tick()
  expect([S.visitor, S.buddyVisits]).toEqual([null, []])
  // Over in the strip, berry in hand, as the pane is left: the visit ends there, the berry falls
  // from the sky, and nothing is paid or told
  const over = await berryOnItsWay()
  tick()
  S.paneShown = true
  S.owed = []
  S.buddyVisits = []
  leavePane({ ui: { invalidate: () => {} } })
  expect([S.visitor, over.play]).toEqual([null, null])
  tick()
  expect(S.food).toMatchObject({ fills: 'pikachu', upTo: 50 })
  expect(S.food.carried).toBeUndefined()
  expect(berryTop(S.food, bandRows() * 2)).toBe(-BERRY_SIZE)
  for (let k = 0; k < 400; k++) tick()
  expect([S.visitor, S.owed, S.buddyVisits]).toEqual([null, [], []])
})

test("a buddy coming over waits at its row's end while your trainer is on the strip, and comes once you walk out", async () => {
  const b = await berryOnItsWay(false)
  S.food = null
  b.play = { kind: 'cheer', away: false, x: null, since: 0 }
  S.trainerWalk = { kind: 'catch', start: S.tick, stop: 5 }
  const walk = S.trainerWalk
  for (let k = 0; k < 2000 && S.trainerWalk; k++) {
    tick()
    expect(S.visitor).toBeNull()
    if (S.trainerWalk) expect(S.trainerWalk.stay).toBe(walk.stay)
  }
  expect(S.trainerWalk).toBeNull()
  for (let k = 0; k < 200 && !S.visitor; k++) tick()
  expect(S.visitor).toMatchObject({ buddy: 'squirtle', kind: 'cheer' })
})

test('with no room over their heads, the buddy holds the berry in front of its body, clear of its face', async () => {
  await berryOnItsWay()
  const own = idleBox('squirtle', S.visitor.variant)
  const rows = Math.ceil(SPRITES.squirtle.height / 2)
  const held = visitBerryAt(S.visitor, rows)
  const top = rows * 2 - SPRITES.squirtle.height
  expect(held.x).toBe(STOP + own.right + 1)
  expect(held.top).toBeGreaterThan(top + own.top)
  expect(held.top + BERRY_SIZE).toBeLessThanOrEqual(top + own.bottom + 1)
  // With the rows, over both their heads
  expect(visitBerryAt(S.visitor, 30).top + BERRY_SIZE).toBeLessThan(60 - SPRITES.squirtle.height + own.top)
})

test('the mon goes home for a buddy bringing its berry, and waits where it stands for your trainer bringing one', async () => {
  await berryOnItsWay()
  S.x = homeX() - 8
  expect(isWalking()).toBe(true)
  S.visitor = null
  expect(isWalking()).toBe(false)
})
