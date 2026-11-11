import { test, expect } from '../tests/kit.ts'
import { BAND, paints, run, startedWith } from '../tests/helpers.ts'
import { pane, startedWith as buddyStarted } from '../tests/buddy.ts'
import { BERRIES, BERRY_SIZE, PACZEK } from './art.js'
import { buddyRows, newBuddy, stepBuddies } from './buddy.js'
import { dayKey } from './journal.js'
import { bandRows, foeName, gapRightOf, homeX, isHome, wildAt } from './layout.js'
import { drawScene } from './band.js'
import { SPRITES } from './frames.js'
import { leavePane, sceneMoved } from './play/panes.js'
import { berryTop, isWalking, step } from './motion.js'
import { ROUTES } from './routes.js'
import { idleBox } from './sprites.js'
import { buddyFrame } from './scene.js'
import { S } from './state.js'
import { DEFAULT_LOOK, SKINS } from './trainer-art.js'
import { heldBerryTop, ROD_COLORS, STAYS, walkAt, walkInTicksOf, walkRows, walkStamps, walkWidth } from './trainerwalk.js'
import { callFeedWalk, callForCaught, callTrainerScene, callTrainerWalk, FEED_WALK_GAP_MS, FEED_WALK_ODDS, stepTrainerWalk } from './play/trainerwalking.js'
import { fishCommand, reelIn } from './play/fishing.js'
import { displayName } from './names.js'
import { isOnStage, stepWild } from './wild.js'

const MINUTE = 60 * 1000
// The feed walk's hour is kept for the session, so each test here feeds a day after the last
let day = 0
const nextDay = () => new Date(2026, 10, 10 + day++, 14).getTime()
// A clear strip with room beside the mon, a look made, and nothing on it
const clear = (more = {}) =>
  Object.assign(S, { nowMs: nextDay(), tick: 0, look: DEFAULT_LOOK, x: 30, columns: 60, mon: 'pikachu', visitor: null, wild: null, attack: null, evolving: null, trainerWalk: null, trainerCalls: [], walksHad: null, choosing: false, maxRows: Infinity, focusUntil: 0, cozy: false, bikeOn: false, weatherOn: false, rainUntil: 0, eventsOn: true, buddies: [], food: null, ...more })
const kinds = () => [...S.trainerCalls.map((c) => c.kind), ...(S.trainerWalk ? [S.trainerWalk.kind] : [])]
// Every color a walk's stamps paint
const colorsOf = (stamps) => new Set(stamps.flatMap((s) => s.rows.flatMap((row) => [...row].map((c) => s.colors[c]).filter((c) => c !== undefined))))
// A walk's stamps at tick, in front of the mons and behind them, on a strip 10 rows tall
const drawnWalk = (walk, tick) => [...walkStamps(walk, DEFAULT_LOOK, 10, tick, true), ...walkStamps(walk, DEFAULT_LOOK, 10, tick)]
// A walk's stamps stood ticks into its stay beside the mon
const standing = (walk, stood) => drawnWalk(walk, walkInTicksOf(walk) + stood)
const ROD = ROD_COLORS['Old Rod'].r
const FLOAT = 0xe03030
// The coffee's mug, by its letter, as the body paints the same white
const MUG = 0xf4f4f4
const hasMug = (stamps) => stamps.some((s) => s.colors.m === MUG)
const BUCKET = 0x1e88e5
const FAT_THURSDAY = new Date(2027, 1, 4, 9).getTime()
const DYNGUS_DAY = new Date(2027, 2, 29, 9).getTime()

// The feed walk's die, rolled so your trainer comes, and so they don't
const COMES = () => 0
const STAYS_AWAY = () => 0.99
// A berry tossed to the mon, falling from the sky as a feed drops it
const tossed = (berry = BERRIES[2]) => (S.food = { x: 44, born: S.tick, eatStart: null, berry, fills: 'pikachu', upTo: null })
// Squirtle out as a buddy in a row of its own, 60 columns wide, with a berry tossed it
function buddyFed() {
  S.stats = { ...S.stats, squirtle: { xp: 30000, caught: true } }
  const b = newBuddy('squirtle')
  Object.assign(b, { shown: true, columns: 60 })
  b.crew = [{ ...b.crew[0], x: 34, outAt: -100 }]
  b.food = { x: 46, born: S.tick, eatStart: null, berry: BERRIES[0], fills: 'squirtle', upTo: null }
  S.buddies = [b]
  return b
}
// Steps the walk to the tick you stand beside the one fed, the berry still in hand till then
function walkIn(food: () => any) {
  stepTrainerWalk()
  for (S.tick++; !walkAt(S.trainerWalk, S.tick).staying; S.tick++) {
    stepTrainerWalk()
    expect([food().carried, berryTop(food(), 40)]).toEqual([true, -BERRY_SIZE])
  }
}

// Your trainer's skin, as the tests' look has it, painted only while you're on the strip
const SKIN = SKINS[1][0]
// Whether the band paints a color in any frame from the frame seen on, over the next while
async function paintedSoon(clock, blits: string[], color: number, ms = 20000) {
  const seen = blits.length
  for (let left = ms; left > 0; left -= 500) await clock.advance(500)
  return blits.slice(seen).some((cells) => paints(cells, color))
}
// Feeds with /pokemon args, each berry eaten before the next, till a feed brings your trainer
// over, as comes sees within a few seconds, one feed in FEED_WALK_ODDS at random; whether they
// came in up to tries feeds
async function feedTillWalk($, clock, comes: (ms: number) => Promise<boolean>, args = 'feed', tries = 20) {
  for (let fed = 0, waited = 0; fed < tries && waited < 30 * tries; ) {
    if (!/^You toss/.test(await run($, args))) {
      waited++
      await clock.advance(1000)
      continue
    }
    fed++
    if (await comes(3000)) return true
  }
  return false
}

test('a feed you start now and then brings your trainer over, once an hour at most', { timeoutMs: 120000 }, async ($, on) => {
  const { clock, blits } = await startedWith($, on, { mon: 'pikachu', stats: { pikachu: { xp: 8000, caught: true } } }, new Date(2026, 10, 2, 14).getTime())
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  const comes = (ms: number) => paintedSoon(clock, blits, SKIN, ms)
  expect(await comes(3000)).toBe(false)
  expect(await feedTillWalk($, clock, comes)).toBe(true)
  // Gone again, and fed again within the hour, no second walk
  await clock.advance(30000)
  expect(await comes(3000)).toBe(false)
  expect(await feedTillWalk($, clock, comes, 'feed', 4)).toBe(false)
})

test('auto feed brings no walk, nor your own feed in Cozy mode, which keeps your trainer off the strip', { timeoutMs: 120000 }, async ($, on) => {
  const NEEDY = { value: 28, at: 0 }
  const saved: Record<string, any> = { mode: 'cozy', mon: 'abra', stats: { abra: { xp: 125, caught: true, food: NEEDY, happiness: NEEDY } } }
  const { clock, blits } = await startedWith($, on, saved, new Date(2026, 10, 2, 14).getTime())
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  const comes = (ms: number) => paintedSoon(clock, blits, SKIN, ms)
  expect(await comes(20000)).toBe(false)
  expect(saved.feeds).toBeGreaterThan(0)
  expect(await feedTillWalk($, clock, comes, 'feed', 6)).toBe(false)
})

test("a buddy fed by name can bring your trainer into the buddy's row, never into the mon's strip", { timeoutMs: 120000 }, async ($, on) => {
  const { blits, clock } = await buddyStarted($, on, { buddy: 'dratini' }, new Date(2026, 10, 2, 14).getTime())
  await pane($, 'terminal')
  await clock.advance(2000)
  // Whether the blits of key paint your skin over the next while
  const paintedIn = async (key: string, ms: number) => {
    const seen = blits.length
    for (let left = ms; left > 0; left -= 500) await clock.advance(500)
    return blits.slice(seen).some((e) => e.key === key && e.cells && paints(e.cells, SKIN))
  }
  const strip = 'pokemon'
  let inStrip = false
  const comes = async (ms: number) => {
    const seen = blits.length
    const came = await paintedIn('buddy-dratini', ms)
    inStrip ||= blits.slice(seen).some((e) => e.key === strip && e.cells && paints(e.cells, SKIN))
    return came
  }
  expect(await feedTillWalk($, clock, comes, 'feed dratini')).toBe(true)
  expect(inStrip).toBe(false)
  // Standing beside it the while it eats, still only in its row
  expect(await paintedIn(strip, 5000)).toBe(false)
})

test('the feed walk: you walk in with the berry in hand, none falling from the sky, and put it down in front of the mon as you arrive', () => {
  clear()
  tossed()
  callFeedWalk(null, COMES)
  expect(S.food.carried).toBe(true)
  walkIn(() => S.food)
  expect(S.trainerWalk).toMatchObject({ kind: 'feed', stop: 15, berry: BERRIES[2] })
  // Carried in, in hand
  expect(colorsOf(walkStamps(S.trainerWalk, S.look, 10, S.tick - 1)).has(BERRIES[2].colors.B)).toBe(true)
  stepTrainerWalk()
  // Put down from your hand at your right, the mon's side, falling the last few pixels to the ground
  const ground = bandRows() * 2
  expect(S.food).toMatchObject({ x: 15 + walkWidth() - 1, fills: 'pikachu' })
  expect(S.food.carried).toBeUndefined()
  expect(berryTop(S.food, ground)).toBe(heldBerryTop(bandRows()))
  S.tick += 20
  expect(berryTop(S.food, ground)).toBe(ground - BERRY_SIZE)
  // Your hand empty now, you stand by the mon a few seconds as it eats, and walk out
  let stood = 1
  for (; S.trainerWalk && S.tick < 2000; S.tick++) {
    stepTrainerWalk()
    if (!S.trainerWalk) continue
    expect(colorsOf(walkStamps(S.trainerWalk, S.look, 10, S.tick)).has(BERRIES[2].colors.B)).toBe(false)
    if (walkAt(S.trainerWalk, S.tick)?.staying) stood++
  }
  expect(S.trainerWalk).toBeNull()
  expect(stood).toBe(STAYS.feed - 20 + 1)
  // In the rain the umbrella comes along, the berry still in hand
  clear({ weatherOn: true, rainUntil: 1000, tick: 100 })
  const wet = colorsOf(standing({ kind: 'feed', start: 0, stop: 15, berry: BERRIES[0] }, 10))
  expect([wet.has(0xf0c838), wet.has(BERRIES[0].colors.B)]).toEqual([true, true])
})

test('a feed walk sent off, dropped, or never started still brings the berry, falling from the sky', () => {
  const comers = [() => (S.wild = { mon: 'pidgey', phase: 'entering' }), () => (S.visitor = { kind: 'friend' }), () => (S.maxRows = 5)]
  for (const come of comers) {
    clear()
    tossed()
    callFeedWalk(null, COMES)
    stepTrainerWalk()
    S.tick = 10
    stepTrainerWalk()
    expect(S.food.carried).toBe(true)
    come()
    S.tick = 11
    stepTrainerWalk()
    expect(S.food).toMatchObject({ x: 44, fills: 'pikachu' })
    expect(S.food.carried).toBeUndefined()
    // From the top of the sky, as any berry
    expect(berryTop(S.food, 40)).toBe(-BERRY_SIZE)
    // Walking back out with nothing in hand, or gone
    expect(S.trainerWalk?.berry ?? null).toBeNull()
  }
  // A wild mon coming before the walk could start: no walk, the berry falls
  clear()
  tossed()
  callFeedWalk(null, COMES)
  S.wild = { mon: 'pidgey', phase: 'entering' }
  stepTrainerWalk()
  expect([S.trainerWalk, S.trainerCalls, S.food.carried]).toEqual([null, [], undefined])
  S.wild = null
})

test('a feed brings your trainer one time in three, the hour shared by the mon and the buddies', () => {
  clear()
  tossed()
  // Missed by a hair: the berry falls as ever, and the hour is left unspent
  callFeedWalk(null, () => 1 / FEED_WALK_ODDS)
  expect([kinds(), S.food.carried]).toEqual([[], undefined])
  callFeedWalk(null, () => 1 / FEED_WALK_ODDS - 0.01)
  expect(kinds()).toEqual(['feed'])
  const first = S.nowMs
  S.trainerCalls = []
  delete S.food.carried
  // Within the hour neither the mon nor a buddy brings you again
  S.nowMs = first + FEED_WALK_GAP_MS - MINUTE
  callFeedWalk(null, COMES)
  const b = buddyFed()
  callFeedWalk(b, COMES)
  expect([kinds(), S.food.carried, b.food.carried]).toEqual([[], undefined, undefined])
  S.nowMs = first + FEED_WALK_GAP_MS
  callFeedWalk(b, COMES)
  expect(S.trainerCalls).toMatchObject([{ kind: 'feed', buddy: 'squirtle', berry: BERRIES[0] }])
  expect(b.food.carried).toBe(true)
})

test('never two trainers: a feed with a walk on brings no second, the berry falling as ever', () => {
  clear({ trainerWalk: { kind: 'coffee', start: 0, stop: 15 } })
  tossed()
  callFeedWalk(null, COMES)
  expect([kinds(), S.food.carried]).toEqual([['coffee'], undefined])
  // Bringing the mon its berry, a buddy fed an hour on brings none into its row
  clear()
  tossed()
  callFeedWalk(null, COMES)
  stepTrainerWalk()
  S.nowMs += FEED_WALK_GAP_MS
  const b = buddyFed()
  callFeedWalk(b, COMES)
  expect([kinds(), b.food.carried]).toEqual([['feed'], undefined])
  expect(S.trainerWalk.buddy).toBeUndefined()
})

test("a buddy's berry: you walk into its row, grown as tall as you, and put the berry down in front of it", () => {
  clear()
  const b = buddyFed()
  const rows = buddyRows(b)
  const lead = bandRows()
  callFeedWalk(b, COMES)
  walkIn(() => b.food)
  expect(S.trainerWalk).toMatchObject({ kind: 'feed', buddy: 'squirtle', stop: 34 - walkWidth() - 3 })
  expect(buddyRows(b)).toBe(Math.max(rows, walkRows()))
  expect(bandRows()).toBe(lead)
  // Drawn in the buddy's row
  const { at } = buddyFrame(b)
  const painted = Array.from({ length: buddyRows(b) * 2 }, (_, py) => Array.from({ length: 60 }, (_, cx) => at(cx, py))).flat()
  expect(painted).toContain(SKIN)
  stepTrainerWalk()
  expect(b.food).toMatchObject({ x: S.trainerWalk.stop + walkWidth() - 1, fills: 'squirtle' })
  expect(b.food.carried).toBeUndefined()
  // Gone, the row shrinks back
  for (; S.trainerWalk && S.tick < 2000; S.tick++) stepTrainerWalk()
  expect(buddyRows(b)).toBe(rows)
  // A row with no room to grow for you brings no walk
  clear()
  const tight = buddyFed()
  S.maxRows = bandRows() + 1 + buddyRows(tight)
  callFeedWalk(tight, COMES)
  expect([kinds(), tight.food.carried]).toEqual([[], undefined])
})

test('focus and the welcome keep the feed walk and the rod away, and leave the hour unspent', () => {
  for (const off of [{ focusUntil: Infinity }, { choosing: true }]) {
    clear(off)
    tossed()
    callFeedWalk(null, COMES)
    S.wild = { mon: 'magikarp', phase: 'calling', fished: 'Old Rod' }
    callTrainerScene('fish')
    stepTrainerWalk()
    expect([S.trainerCalls, S.trainerWalk, S.food.carried]).toEqual([[], null, undefined])
  }
  // The same hour, with focus off and the welcome done, the berry comes
  Object.assign(S, { focusUntil: 0, choosing: false, wild: null })
  callFeedWalk(null, COMES)
  expect(kinds()).toEqual(['feed'])
  // And a roll that misses brings none
  clear()
  tossed()
  callFeedWalk(null, STAYS_AWAY)
  expect(kinds()).toEqual([])
})

test("a catch a buddy makes in its row has you raise the ball in that row, a buddy over in the mon's strip leaving you be", () => {
  clear()
  const b = buddyFed()
  b.food = null
  callForCaught({ mon: 'mewtwo', to: 'buddy', buddy: 'squirtle' }, true)
  expect(S.trainerCalls).toMatchObject([{ kind: 'catch', buddy: 'squirtle', legend: true }])
  stepTrainerWalk()
  expect(S.trainerWalk).toMatchObject({ kind: 'catch', buddy: 'squirtle' })
  const walk = S.trainerWalk
  // Another buddy over in the mon's strip neither sends you off nor waits on you
  S.visitor = { mon: 'mew', variant: 'default', start: S.tick, stop: 5, stay: 60, buddy: 'mew', lead: 'pikachu', kind: 'cheer' }
  for (let k = 0; k < 20; k++, S.tick++) stepTrainerWalk()
  expect(S.trainerWalk).toBe(walk)
  // With no rows for you in its row, you raise it in the mon's strip
  clear({ maxRows: bandRows() })
  buddyFed().food = null
  callForCaught({ mon: 'mewtwo', to: 'buddy', buddy: 'squirtle' }, true)
  expect(S.trainerCalls[0].buddy).toBeUndefined()
})

test('your mon stands where it is while you are over, pacing or strolling, so it never walks over you', () => {
  clear({ working: true, wander: true, wanderTarget: 5, x: 30, lastActive: 0, restUntil: 0 })
  S.trainerWalk = { kind: 'catch', start: S.tick, stop: 15 }
  for (let k = 0; k < 60; k++) {
    step()
    expect(S.x).toBe(30)
  }
  expect(isWalking()).toBe(false)
  S.trainerWalk = null
})

test('a buddy stands where it is while you are over in its row, so it never walks over you, and strolls on once you go', () => {
  clear()
  const b = buddyFed()
  b.food = null
  b.crew = [{ ...b.crew[0], x: 34, target: 5, restUntil: 0 }]
  S.trainerWalk = { kind: 'catch', buddy: 'squirtle', start: S.tick, stop: 20 }
  for (let k = 0; k < 60; k++, S.tick++) {
    stepBuddies()
    expect(b.crew[0].x).toBe(34)
  }
  S.trainerWalk = null
  b.crew = [{ ...b.crew[0], target: 5, restUntil: 0 }]
  for (let k = 0; k < 60; k++, S.tick++) stepBuddies()
  expect(b.crew[0].x).toBeLessThan(34)
})

// A line out at a place to fish, reeled in with random giving roll
async function reeledAt(roll: number) {
  clear({ tick: 5000, sceneFills: true, lastFishAt: -Infinity, gyms: {}, claimedPick: null })
  S.route = { index: ROUTES.findIndex((p) => p.name === 'Seafoam Islands'), day: dayKey(S.nowMs) }
  S.fishFrom = S.tick - 1200
  const kept: Record<string, unknown> = {}
  const $ = { clock: { now: async () => S.nowMs }, store: { get: async (key: string) => kept[key] ?? {}, set: async (key: string, value: unknown) => void (kept[key] = value) } }
  await reelIn($, () => roll)
}

// Ticks on as the scene does, the mon, your walk, and the bite's mon, till the bite's mon has set
// off in or ticks have passed
function tickTillBiteSetsOff(ticks = 2000) {
  for (let k = 0; k < ticks && !isOnStage(S.wild); k++) {
    step()
    stepTrainerWalk()
    S.wild = stepWild(S.wild, { tick: S.tick, atHome: isHome() && !S.attack, at: wildAt(), stayTicks: 4800 }).wild
  }
}

test('a bite brings you over with a fishing rod, its line down to the water, till the bite is over', async () => {
  await reeledAt(0)
  expect(S.wild).toMatchObject({ fished: 'Old Rod' })
  expect(kinds()).toEqual(['fish'])
  expect(S.trainerCalls[0]).toMatchObject({ rod: 'Old Rod' })
  // Not before its mon has set off in
  stepTrainerWalk()
  expect(S.trainerWalk).toBeNull()
  tickTillBiteSetsOff()
  stepTrainerWalk()
  // The hooked mon taking the mon's left, you stand left of it, reeling it in, no more than a
  // quarter of you behind it
  expect(S.trainerWalk).toMatchObject({ kind: 'fish' })
  const hooked = wildAt().spot + idleBox(foeName(), S.wild.variant).left
  expect(S.trainerWalk.stop + (walkWidth() * 3) / 4).toBeLessThanOrEqual(hooked)
  const floats = new Set<number>()
  const start = S.tick
  for (; S.tick < start + 2000; S.tick++) {
    stepTrainerWalk()
    if (!walkAt(S.trainerWalk, S.tick)?.staying) continue
    const stamps = drawnWalk(S.trainerWalk, S.tick)
    expect([colorsOf(stamps).has(ROD), colorsOf(stamps).has(FLOAT)]).toEqual([true, true])
    floats.add(stamps.find((s) => s.colors.f === FLOAT).y)
  }
  // Still fishing as long as the bite lasts, the float bobbing, and pulled under at each tug
  expect(S.trainerWalk?.kind).toBe('fish')
  expect(floats.size).toBe(3)
  // Its mon gone, you walk back out
  S.wild = { ...S.wild, phase: 'fleeing' }
  for (; S.trainerWalk && S.tick < start + 4000; S.tick++) stepTrainerWalk()
  expect(S.trainerWalk).toBeNull()
  S.wild = null
})

test('a bite while the mon is off pacing on a wide strip lets it go home, so its mon walks in and you come with the rod', async () => {
  await reeledAt(0)
  Object.assign(S, { columns: 90, working: true, wander: true, lastActive: S.tick })
  S.x = homeX() - 25
  tickTillBiteSetsOff()
  expect(S.wild.phase).not.toBe('calling')
  expect(isHome()).toBe(true)
  for (let k = 0; k < 20 && !S.trainerWalk; k++) {
    step()
    stepTrainerWalk()
  }
  expect(S.trainerWalk).toMatchObject({ kind: 'fish' })
  S.wild = null
  S.trainerWalk = null
})

test('a bite shows a red "!" over the rod\'s tip as you arrive, the rod jerks up at each tug, and the rod is drawn in front of the mons', () => {
  clear()
  const walk = { kind: 'fish', start: 0, stop: 15, rod: 'Good Rod' }
  const alert = (stamps) => stamps.find((s) => s.colors.a === 0xff3d3d)
  const rod = (stamps) => stamps.find((s) => s.colors.r === ROD_COLORS['Good Rod'].r)
  expect([Boolean(alert(standing(walk, 0))), Boolean(alert(standing(walk, 30)))]).toEqual([true, false])
  // Over the tip, its top row, beside it
  const [shown, held] = [alert(standing(walk, 8)), rod(standing(walk, 8))]
  expect(shown.y + shown.rows.length).toBeLessThan(held.y)
  expect(Math.abs(shown.x - (held.x + held.rows[0].indexOf('r')))).toBeLessThanOrEqual(1)
  expect(rod(standing(walk, 2)).y).toBeLessThan(rod(standing(walk, 30)).y)
  expect(rod(standing(walk, 102)).y).toBe(rod(standing(walk, 2)).y)
  // The rod, its line, float, and "!" in front, your trainer behind
  const tick = walkInTicksOf(walk) + 8
  expect(colorsOf(walkStamps(walk, DEFAULT_LOOK, 10, tick, true)).has(ROD_COLORS['Good Rod'].r)).toBe(true)
  expect(colorsOf(walkStamps(walk, DEFAULT_LOOK, 10, tick)).has(ROD_COLORS['Good Rod'].r)).toBe(false)
  expect(walkStamps({ kind: 'coffee', start: 0, stop: 15 }, DEFAULT_LOOK, 10, tick, true)).toEqual([])
})

test('fishing in the rain, your trainer holds the yellow umbrella in the left hand, the rod in the right', () => {
  clear({ weatherOn: true, rainUntil: 1e9 })
  const walk = { kind: 'fish', start: 0, stop: 15, rod: 'Old Rod' }
  const behind = walkStamps(walk, DEFAULT_LOOK, 10, walkInTicksOf(walk) + 8)
  const umbrella = behind.find((s) => s.colors.u === 0xf0c838)
  const rod = walkStamps(walk, DEFAULT_LOOK, 10, walkInTicksOf(walk) + 8, true).find((s) => s.colors.r === ROD)
  expect(umbrella.x).toBeLessThan(rod.x)
  clear()
  expect(walkStamps(walk, DEFAULT_LOOK, 10, walkInTicksOf(walk) + 8).some((s) => s.colors.u === 0xf0c838)).toBe(false)
})

test('/pokemon fish, with debug on, hooks a bite now on the rod in hand or the one named, your trainer bringing that rod', async () => {
  // A bite a moment ago, so only the command could hook one now
  clear({ tick: 5000, columns: 120, sceneFills: true, lastFishAt: S.nowMs, gyms: {}, claimedPick: null })
  S.route = { index: ROUTES.findIndex((p) => p.name === 'Seafoam Islands'), day: dayKey(S.nowMs) }
  const kept: Record<string, unknown> = { debug: false }
  const $ = { clock: { now: async () => S.nowMs }, store: { get: async (key: string) => kept[key] ?? {}, set: async (key: string, value: unknown) => void (kept[key] = value) } }
  expect(await fishCommand($, '')).toBeNull()
  kept.debug = true
  expect((await fishCommand($, 'golden')).text).toMatch(/^Fish with which rod\?/)
  expect((await fishCommand($, 'super')).text).toBe(displayName(S.wild.mon) + ' bites on the Super Rod!')
  expect(S.wild).toMatchObject({ fished: 'Super Rod' })
  tickTillBiteSetsOff()
  stepTrainerWalk()
  expect(S.trainerWalk).toMatchObject({ kind: 'fish', rod: 'Super Rod' })
  const drawn = colorsOf(standing(S.trainerWalk, 20))
  expect([drawn.has(ROD_COLORS['Super Rod'].r), drawn.has(ROD)]).toEqual([true, false])
  expect((await fishCommand($, '')).text).toBe('A wild mon is already here.')
  S.wild = null
})

test("/pokemon fish says why nothing bites, Cozy mode, no room, or no wild mons at the place, and whose row a bite goes to", async () => {
  const fishing = (more = {}) => {
    clear({ tick: 5000, columns: 120, sceneFills: true, lastFishAt: S.nowMs, gyms: {}, claimedPick: null, placeTried: null, ...more })
    S.route = { index: ROUTES.findIndex((p) => p.name === 'Seafoam Islands'), day: dayKey(S.nowMs) }
  }
  const $ = { clock: { now: async () => S.nowMs }, store: { get: async (key: string) => (key === 'debug' ? true : {}), set: async () => {} } }
  fishing({ cozy: true })
  expect((await fishCommand($, '')).text).toBe('Fishing is set aside in Cozy mode.')
  // Neither the strip nor a buddy's row has the room
  fishing({ sceneFills: false, lastBodyColumns: 8 })
  expect((await fishCommand($, '')).text).toBe("Something bites, but neither the mon's strip nor a buddy's row has the room for it.")
  expect(S.wild).toBeNull()
  // No place with wild mons to be at
  fishing({ placeTried: ROUTES.length })
  expect((await fishCommand($, '')).text).toBe('Nothing bites here: no wild mons come at this place.')
  // With a buddy's row roomy too, a bite now and then goes there, no rod coming
  let toRow = null
  for (let k = 0; k < 60 && !toRow; k++) {
    fishing({ lastBodyColumns: 200 })
    const b = newBuddy('squirtle')
    Object.assign(b, { shown: true, columns: 120 })
    S.buddies = [b]
    S.stats = { ...S.stats, squirtle: { xp: 30000, caught: true } }
    const reply = (await fishCommand($, '')).text
    if (S.wild?.to === 'buddy') toRow = reply
    S.wild = null
  }
  expect(toRow).toMatch(/^[^ ].* bites on the Old Rod! It goes to Squirtle's row, where no rod comes\.$/)
  S.buddies = []
  S.placeTried = null
})

test('no bite, no rod, and a rod called with no bite on is let go', async () => {
  await reeledAt(0.99)
  expect([S.wild, kinds()]).toEqual([null, []])
  callTrainerScene('fish')
  stepTrainerWalk()
  expect([S.trainerCalls, S.trainerWalk]).toEqual([[], null])
  // A wild mon that wasn't hooked brings no rod either
  S.wild = { mon: 'pidgey', phase: 'entering' }
  callTrainerScene('fish')
  stepTrainerWalk()
  expect([S.trainerCalls, S.trainerWalk]).toEqual([[], null])
  S.wild = null
})

test("the rod comes ahead of a scene still waiting, and a bite in a buddy's row brings none", async () => {
  await reeledAt(0)
  S.trainerCalls = [{ kind: 'levelup', at: S.nowMs }, ...S.trainerCalls]
  tickTillBiteSetsOff()
  stepTrainerWalk()
  expect(S.trainerWalk).toMatchObject({ kind: 'fish' })
  expect(S.trainerCalls.map((c) => c.kind)).toEqual(['levelup'])
  // The same bite on a buddy's line, in its row
  Object.assign(S, { trainerWalk: null, trainerCalls: [], wild: { ...S.wild, to: 'buddy' } })
  callTrainerScene('fish')
  stepTrainerWalk()
  expect([S.trainerCalls, S.trainerWalk]).toEqual([[], null])
  S.wild = null
})

test("on Fat Thursday the day's walks bring a pączek, eaten a bite now and then, and a feed walk brings one", () => {
  const coffee = { kind: 'coffee', start: 0, stop: 15 }
  clear({ nowMs: FAT_THURSDAY })
  const pieceOf = (stamps) => stamps.find((s) => s.colors === PACZEK.colors)
  const held = pieceOf(standing(coffee, 20))
  expect(held).toBeDefined()
  expect(hasMug(standing(coffee, 20))).toBe(false)
  // Raised to the mouth now and then, a column gone with each bite, the last finishing it
  const mouth = pieceOf(standing(coffee, 140))
  expect(mouth.y).toBeLessThan(held.y)
  const left = (s) => s.rows.join('').replace(/\./g, '').length
  expect(left(pieceOf(standing(coffee, 160)))).toBeLessThan(left(held))
  expect(left(pieceOf(standing(coffee, 440)))).toBeGreaterThan(0)
  expect(pieceOf(standing(coffee, 590))).toBeUndefined()
  expect(pieceOf(standing({ ...coffee, kind: 'torch' }, 20))).toBeDefined()
  // A feed walk brings the pączek tossed, and the other walks keep their own
  expect(colorsOf(standing({ kind: 'feed', start: 0, stop: 15, berry: PACZEK }, 20)).has(PACZEK.colors.B)).toBe(true)
  expect(pieceOf(standing({ kind: 'highfive', start: 0, stop: 15 }, 20))).toBeUndefined()
  // Any other day, the coffee
  clear()
  expect(pieceOf(standing(coffee, 20))).toBeUndefined()
  expect(hasMug(standing(coffee, 20))).toBe(true)
})

test("on Dyngus Day a buddy out splashes you on a walk, you flinching, and with none out you splash the mon's feet from a bucket", () => {
  const coffee = { kind: 'coffee', start: 0, stop: 15 }
  const body = (stamps) => stamps.at(-1)
  clear({ nowMs: DYNGUS_DAY, buddies: [{ name: 'squirtle', shown: true, crew: [{ mon: 'squirtle', x: 40, outAt: 0, backAt: null, endAt: null }] }] })
  const splashed = Array.from({ length: 60 }, (_, stood) => standing(coffee, stood))
  expect(splashed.some((stamps) => colorsOf(stamps).has(S.ink.sweat))).toBe(true)
  // Flinching aside, away from the buddy, as the drops land, the coffee still in hand
  expect(new Set(splashed.map((stamps) => body(stamps).x)).size).toBe(2)
  expect(Math.min(...splashed.map((stamps) => body(stamps).x))).toBe(14)
  expect(hasMug(splashed[0])).toBe(true)
  // No buddy out, a bucket in place of the coffee, its water landing at the mon's feet, never
  // up at its face
  clear({ nowMs: DYNGUS_DAY })
  const splashing = Array.from({ length: 60 }, (_, stood) => standing(coffee, stood))
  expect(colorsOf(splashing[0]).has(BUCKET)).toBe(true)
  expect(hasMug(splashing[0])).toBe(false)
  const drops = splashing.flatMap((stamps) => stamps.filter((s) => s.colors.d === S.ink.sweat))
  expect(drops.length).toBeGreaterThan(0)
  expect(Math.max(...drops.map((s) => s.y))).toBeGreaterThanOrEqual(10 * 2 - 2)
  expect(new Set(splashing.map((stamps) => body(stamps).x)).size).toBe(1)
  // Walking in, nothing flies yet
  clear({ nowMs: DYNGUS_DAY })
  expect(colorsOf(walkStamps(coffee, DEFAULT_LOOK, 10, 1)).has(S.ink.sweat)).toBe(false)
})

// Calls a high five and steps the walks a few ticks, as play/ticking.js does
function highFiveCalled() {
  callTrainerScene('highfive')
  for (let k = 0; k < 5; k++) {
    S.tick++
    stepTrainerWalk()
  }
}

test('you walk in only where the band draws you whole: a band shrunk to fit or a small one in half blocks keeps the call waiting', () => {
  const was = { size: S.size, noImages: S.noImages, bandSurface: S.bandSurface }
  try {
    // Pikachu takes 11 rows, so a band of 10 shrinks to fit
    for (const band of [{ maxRows: 10 }, { maxRows: 20, size: 'small', noImages: true, bandSurface: 'terminal' }]) {
      clear({ crew: [], ...band })
      highFiveCalled()
      expect([S.trainerWalk, kinds()]).toEqual([null, ['highfive']])
      Object.assign(S, { maxRows: Infinity, size: 'large' })
      highFiveCalled()
      expect(S.trainerWalk?.kind).toBe('highfive')
    }
    // A small band the desktop scales whole draws you, small as the mon
    clear({ crew: [], maxRows: 20, size: 'small', noImages: true, bandSurface: 'desktop' })
    highFiveCalled()
    expect(S.trainerWalk?.kind).toBe('highfive')
  } finally {
    Object.assign(S, was)
  }
})

test("the day's walk is claimed only by a session whose band draws it, left to the others till then", async () => {
  const store: Record<string, any> = {}
  const $ = { store: { get: async (key) => store[key] ?? null, set: async (key, value) => (store[key] = value) } }
  clear({ crew: [], maxRows: 10, nowMs: new Date(2026, 10, 20, 8).getTime() })
  await callTrainerWalk($)
  expect([store.trainerWalks, kinds()]).toEqual([undefined, []])
  S.maxRows = Infinity
  await callTrainerWalk($)
  expect([store.trainerWalks, kinds()]).toEqual([{ coffee: dayKey(S.nowMs) }, ['coffee']])
})

test('the scene moving between the pane and the band sends you off at once, the berry you bring falling, the calls waiting kept', () => {
  const moves = [
    () => {
      S.paneShown = true
      leavePane({ ui: { invalidate: () => {} } })
    },
    () => sceneMoved(),
  ]
  for (const move of moves) {
    clear()
    tossed()
    callFeedWalk(null, COMES)
    stepTrainerWalk()
    S.tick = 10
    stepTrainerWalk()
    expect([S.trainerWalk?.kind, S.food.carried]).toEqual(['feed', true])
    callTrainerScene('highfive')
    move()
    expect(S.trainerWalk).toBeNull()
    S.tick = 11
    stepTrainerWalk()
    expect(S.food.carried).toBeUndefined()
    expect(berryTop(S.food, 40)).toBe(-BERRY_SIZE)
    // The high five still waiting comes once the strip is clear, as ever
    expect(S.trainerWalk?.kind).toBe('highfive')
  }
})

test('the band widens its strip for a big mon so you can walk in on its left, the desktop and the terminal alike; small sizes keep theirs', () => {
  const el = new Proxy({}, { get: (_, k) => (props) => ({ k, props }) })
  const was = { size: S.size, noImages: S.noImages }
  try {
    for (const surface of ['desktop', 'terminal']) {
      for (const mon of ['snorlax', 'charizard', 'gyarados', 'pikachu']) {
        clear({ crew: [], mon, size: 'large', noImages: true })
        S.stats = { ...S.stats, [mon]: { xp: 30000, caught: true } }
        drawScene(el, { surface, requestId: 'band' }, { maxRows: 20, bodyColumns: 120 })
        S.x = homeX()
        expect(S.columns).toBe(Math.max(40, SPRITES[mon].width + gapRightOf(mon) + walkWidth() + 4))
        highFiveCalled()
        expect(S.trainerWalk?.kind).toBe('highfive')
        // On its left, a gap from it
        expect(S.trainerWalk.stop + walkWidth() + 3).toBeLessThanOrEqual(S.x)
      }
      // A small band keeps the strip it had, and a band narrower than the strip takes what it has
      clear({ crew: [], mon: 'snorlax', size: 'small' })
      drawScene(el, { surface, requestId: 'band' }, { maxRows: 20, bodyColumns: 120 })
      expect(S.columns).toBe(40)
      clear({ crew: [], mon: 'snorlax', size: 'large' })
      drawScene(el, { surface, requestId: 'band' }, { maxRows: 20, bodyColumns: 44 })
      expect(S.columns).toBeLessThanOrEqual(44)
    }
  } finally {
    Object.assign(S, was)
  }
})
