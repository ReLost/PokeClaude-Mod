import { BERRIES, BERRY, BERRY_SIZE, HEART_COLORS, HEART_SHINE, HEARTS, SMALL_BERRY, stamp } from './art.js'
import { attackPose, prepareAttack } from './attacks.js'
import { stepIdleAlert } from './bubble.js'
import {
  EAT_TICKS, FALL_TICKS, HEART_COUNT, HEART_GAP_TICKS, HEART_RISE_TICKS, HOP_TICKS, MOVE_TICKS, PET_TICKS, REST_TICKS, TICK_MS,
  YUM_TICKS,
} from './constants.js'
import { SPRITES } from './frames.js'
import { bandRows, clampX, edgeBehind, homeX, leadFloor, leadGround, leadWild, sledSpot, workTurnX } from './layout.js'
import { activeEvent } from './events.js'
import { DOZE_STAGE, isDozing, SLOW_STAGE, stepYawn } from './fatigue.js'
import { IDLE_MOVE_TICKS, stepIdleMove } from './idlemoves.js'
import { FEED_FOOD, FEED_HAPPINESS, NEEDY_BELOW, statNow } from './meters.js'
import { prunedParty } from './party.js'
import { FRIENDSHIP } from './records.js'
import { boxOf, COLORS, MONS } from './sprites.js'
import { S } from './state.js'
import { sawMove } from './research.js'
import {
  isAlerted,
  isAsleep,
  isBackingUp,
  isDown,
  isDrowsy,
  isFainted,
  isFlinching,
  isHopping,
  isPetted,
  isShaking,
  isTuckedIn,
  markActive,
} from './status.js'
import { ATTACK_GAP_MS, ATTACK_JITTER_MS, isAtBuddy } from './wild.js'

// The mon's moves along the strip each tick: wandering, pacing while Claude works,
// hopping, walking to a berry and eating it, enjoying a pet, flinching, and playing a move

// How far right of the sprite's left edge a berry lies when it sits under the middle of
// the body, which can be off the middle of the frame. An eating mon stands unmirrored.
function berryUnderBody() {
  const box = boxOf(SPRITES[S.mon].variants[S.variant].idle[0].rows, COLORS[S.mon][S.variant])
  return Math.round((box.left + box.right + 1 - BERRY_SIZE) / 2)
}

// Where the sprite stands to eat: with the berry in front of the middle of its body,
// kept inside the strip
function foodTarget() {
  return Math.max(leadFloor(), Math.min(homeX(), S.food.x - berryUnderBody()))
}

// The berry the mon waits for or eats, none while a buddy over still carries it in, so the mon
// goes home for the buddy as for any visit
const awaitedFood = () => (S.food?.carried && S.visitor?.buddy ? null : S.food)

// Where the idle sprite is headed, standing where it is for a berry still carried over to it.
// Pacing while working is handled in step().
function idleTarget() {
  if (awaitedFood()) return S.food.eatStart === null && !S.food.carried && berryLanded() ? foodTarget() : S.x
  if (isAsleep() || isHopping() || isPetted() || (trainerOver() && !inBattleWalk())) return S.x
  // A party mon or a friend's partner come out where it stands, it walks back right of them
  if (S.x < leadFloor()) return leadFloor()
  // A buddy come over to play finds it at home, the ball between them, or for hide-and-seek
  // where there's room behind it
  if (S.visitor?.buddy && !leadWild()) return S.visitor.leadAt ?? homeX()
  // In the race with Danny it rides its sled
  if (sledSpot() !== null) return sledSpot()
  if (leadWild() || !S.wander || isTuckedIn() || isDrowsy() || S.tiredness >= DOZE_STAGE) return homeX()
  return S.wanderTarget ?? S.x
}

// It paces while Claude works, unless a foe is on its way or a buddy has come to play, when it
// keeps home, or your trainer is over, when it stands where it is, or it rides its sled
const isPacing = () => S.working && !leadWild() && !S.visitor?.buddy && !trainerOver() && sledSpot() === null
// Your trainer on its strip, stood beside it from where it was, so it stays there, never walking
// over them to hide them behind it
const trainerOver = () => Boolean(S.trainerWalk && !S.trainerWalk.buddy)
// But for your cheer or your rod through a battle, there as long as it lasts: the mon off home
// for a berry or a move goes back, as it strikes only from there and a foe calling waits for it
const inBattleWalk = () => Boolean(leadWild()) && ['cheer', 'fish'].includes(S.trainerWalk?.kind)

export function isWalking() {
  if (S.attack || isAlerted() || isFlinching() || isDown() || S.leadStill) return false
  return awaitedFood() ? idleTarget() !== S.x : isPacing() || idleTarget() !== S.x
}

// A tool call that failed makes the mon wince: it shakes in place, then holds still
// with a sweat drop. Another failure starts it over, and a move or evolution ignores it.
export function flinch() {
  if (S.attack || isDown()) return
  markActive()
  S.flinchStart = S.tick
}

// A pixel to either side in turn while the flinch shakes, kept inside the strip
export function flinchJolt(baseX, width) {
  if (!isShaking()) return 0
  const side = Math.floor((S.tick - S.flinchStart) / 2) % 2 === 0 ? -1 : 1
  return Math.max(-baseX, Math.min(S.columns - width - baseX, side))
}

// Stop to enjoy it, hop, and send a stream of hearts up around the sprite
// Asleep, it stays asleep: the hearts still float up, but it doesn't hop
export function pet() {
  if (!isAsleep()) {
    markActive()
    S.hopStart = S.tick
  }
  S.petUntil = S.tick + PET_TICKS
  S.hearts.push(...newHearts(S.x, SPRITES[S.mon].width, leadGround() - 6))
}

// The hearts a pet sends up, one after the other, around a sprite width wide at x, from
// rows a little above lowest
export function newHearts(x, width, lowest) {
  return Array.from({ length: HEART_COUNT }, (_, k) => ({
    x: x - 2 + Math.floor(Math.random() * (width + 2)),
    y: lowest - Math.floor(Math.random() * 6),
    born: S.tick + k * HEART_GAP_TICKS,
    rows: HEARTS[k % HEARTS.length],
    colors: { p: HEART_COLORS[k % HEART_COLORS.length], h: HEART_SHINE },
  }))
}

// The hearts still on their way up
export const stillRising = (hearts) => hearts.filter((heart) => S.tick - heart.born <= (heart.y + heart.rows.length) * HEART_RISE_TICKS)

// The treat an event tosses in place of every berry, as Fat Thursday's pączek, or null
export const eventBerry = () => activeEvent(S.nowMs)?.berry ?? null
// How many berries' worth a berry fills, a treat's own worth or one
export const berryWorth = (berry) => berry?.worth ?? 1

// The berry name gets next, picked at random and kept until it's tossed, or the event's treat
export const nextBerry = (name) => eventBerry() ?? (S.nextBerries[name] ??= BERRIES[Math.floor(Math.random() * BERRIES.length)])

// The berry name gets now, and a new one picked for next time
export function takeBerry(name) {
  const berry = nextBerry(name)
  delete S.nextBerries[name]
  return berry
}

// Drop a random berry a few columns away, on whichever side has room, for the sprite to
// walk to. It lands where the sprite can stand over it, not so near an edge that the
// body would leave the strip.
export function feed(berry = takeBerry(S.mon)) {
  markActive()
  S.food = { x: dropColumn(S.x, SPRITES[S.mon].width, berrySpan()), born: S.tick, eatStart: null, berry, fills: null }
  S.wanderTarget = null
  return berry
}

// Where a berry drops for a mon at x, width columns wide, to walk to: a few columns to its right
// with room there, else to its left, within the span of columns it may lie at, as the mon's and
// a buddy's are
export function dropColumn(x, width, [lowest, highest]) {
  const gap = 3 + Math.floor(Math.random() * 6)
  const right = x + width + gap
  return Math.max(lowest, Math.min(highest, right <= highest ? right : x - gap - BERRY_SIZE))
}

// The columns a berry may lie at for the mon to stand over it, not so near an edge that its
// body would leave the strip
export function berrySpan() {
  const under = berryUnderBody()
  return [Math.max(leadFloor(), leadFloor() + under), Math.min(S.columns - BERRY_SIZE, homeX() + under)]
}

// A berry's top pixel row: falling a pixel every few ticks until it rests on ground, the
// pixel row under the scene, or out of sight over the scene while your trainer still carries
// it over
export const berryTop = (food, ground) => (food.carried ? -BERRY_SIZE : Math.min(ground - BERRY_SIZE, -BERRY_SIZE + Math.floor((S.tick - food.born) / FALL_TICKS)))

// A berry your trainer carried over, let go of: put down at x from top, your hand's height,
// falling the rest of the way, or with neither given dropped from the sky as any berry is
export function letGo(food, x = food.x, top = -BERRY_SIZE) {
  const { carried, ...rest } = food
  return { ...rest, x, born: S.tick - (top + BERRY_SIZE) * FALL_TICKS }
}
const foodTop = () => berryTop(S.food, bandRows() * 2)

// Whether column fx of a berry size pixels wide is eaten yet. Bites take a column at a
// time from either edge in turn, until the middle is gone too. A piece of the middle a mon
// shared, food.piece of the whole berry, comes with the rest eaten already: a half for one
// buddy, a quarter each for two, a column at least.
function bitten(food, fx, size) {
  const shared = food.piece ? size - Math.max(1, Math.round(size * food.piece)) : 0
  if (food.eatStart === null && shared === 0) return false
  const bites = shared + (food.eatStart === null ? 0 : Math.floor(((S.tick - food.eatStart) / EAT_TICKS) * size))
  return fx < Math.ceil(bites / 2) || size - 1 - fx < Math.floor(bites / 2)
}

// The ticks a berry takes to eat, a piece of one as much shorter as it is smaller
export const eatTicksOf = (food) => EAT_TICKS * (food.piece ?? 1)

// A berry's color at a column and pixel row of a scene whose ground is that pixel row, or null
export function berryPixel(food, ground, cx, py) {
  const fx = cx - food.x
  const fy = py - berryTop(food, ground)
  if (fx < 0 || fx >= BERRY_SIZE || fy < 0 || fy >= BERRY_SIZE || bitten(food, fx, BERRY_SIZE)) return null
  return food.berry.colors[(food.berry.rows ?? BERRY)[fy][fx]] ?? null
}

// The mon's berry's color at a strip column and pixel row, or null
export const foodPixel = (cx, py) => (S.food ? berryPixel(S.food, bandRows() * 2, cx, py) : null)

// The berry as a shrunk band draws it, in its own pixels: centred where the full-size one
// is, a scene column offset from the strip's, and falling and bitten as it is
export function smallBerryStamp(scale, offset) {
  const size = SMALL_BERRY.length
  const left = Math.round((offset + S.food.x + BERRY_SIZE / 2) * scale - size / 2)
  const top = Math.round((foodTop() + BERRY_SIZE) * scale) - size
  const rows = SMALL_BERRY.map((row) => [...row].map((ch, fx) => (bitten(S.food, fx, size) ? '.' : ch)).join(''))
  return stamp(left, top, rows, S.food.berry.colors)
}

// What a mon fed earns, paid once it has eaten the berry, times as much for one grown, fed
// marking it a feed for the counts, and the HP it gives back, as Shuckle's juice does
export const fedOwed = (name, times = 1, upTo = null, berry = null, heal = 0) => ({ name, food: FEED_FOOD * times, happiness: FEED_HAPPINESS * times, friendship: FRIENDSHIP.feed * times, upTo, fed: true, berry, heal })
const GARDEN_FEED = 2

// The buddies a berry is shared with: out, with no berry of their own, and not fainted
export const berrySharers = () =>
  S.buddies.filter((b) => b.shown && b.crew.length > 0 && !b.food && !b.attack && !isFainted(b.name) && !(isAtBuddy(S.wild) && S.wild.buddy === b.name))

// Walk to the berry once it lands, eat it, then hop with a "yum!". With a buddy out it eats
// its edges, half, and the middle drops to the buddies, as buddy.js gives it.
// The berry on the ground, so the mon sets off for it, not before
const berryLanded = () => foodTop() === bandRows() * 2 - BERRY_SIZE
function stepFood() {
  markActive()
  const landed = berryLanded()
  if (S.food.eatStart !== null) {
    // A full mon shares its berry all the same, the buddies filling as it doesn't
    const sharing = Boolean(S.food.fills || S.food.shareOnly) && berrySharers().length > 0
    if (S.tick - S.food.eatStart < (sharing ? EAT_TICKS / 2 : EAT_TICKS)) return
    const times = S.food.grown ? Math.max(GARDEN_FEED, berryWorth(S.food.berry)) : berryWorth(S.food.berry)
    if (S.food.fills) S.owed.push(fedOwed(S.food.fills, times, S.food.upTo, S.food.berry.name, S.food.berry.heal ?? 0))
    if (sharing) S.sharedBerry = { times, upTo: S.food.upTo, berry: S.food.berry }
    S.food = null
    S.yumUntil = S.tick + YUM_TICKS
    S.hopStart = S.tick
    return
  }
  if (!landed || S.tick % MOVE_TICKS !== 0) return
  const target = foodTarget()
  if (target === S.x) {
    S.food.eatStart = S.tick
    return
  }
  S.facing = target < S.x ? 'left' : 'right'
  S.x += S.facing === 'left' ? -1 : 1
  clampX()
}

// Each heart where it is now: rising a pixel every few ticks with a slight sway
export function heartStamps(hearts = S.hearts) {
  const out = []
  for (const heart of hearts) {
    const age = S.tick - heart.born
    if (age < 0) continue
    const sway = Math.floor(age / (HEART_RISE_TICKS * 3)) % 2
    out.push(stamp(heart.x + sway, heart.y - Math.floor(age / HEART_RISE_TICKS), heart.rows, heart.colors))
  }
  return out
}

// The tick a mon may next use a move at the foe: ATTACK_GAP_MS on, and up to ATTACK_JITTER_MS more
export const nextAttackTick = () => S.tick + Math.round((ATTACK_GAP_MS + Math.random() * ATTACK_JITTER_MS) / TICK_MS)

// Start one of the mon's moves, aimed at the roomier side. A move aimed ahead first
// backs the mon up to the edge behind it, so it plays with the whole strip ahead, the
// way it was tuned. A move on itself plays where the mon stands. The move takes over
// the body, so a hop in progress stops. A move at a foe plays from home, facing left at it.
export function startAttack(move, { foe = false } = {}) {
  markActive()
  clampX()
  S.wanderTarget = null
  S.hopStart = -HOP_TICKS
  const side = foe || S.x - leadFloor() >= homeX() - S.x ? 'left' : 'right'
  const seed = Math.floor(Math.random() * 0x7fffffff)
  const others = MONS.filter((name) => name !== S.mon)
  const aimed = attackPose(prepareAttack(move, { side, seed, x: S.x, home: homeX() }), 0).view === 'side'
  S.attack = { move, side, seed, start: S.tick, backing: !foe, swap: others[Math.floor(Math.random() * others.length)], atFoe: foe, landed: false }
  sawMove(S.mon, move)
  if (foe) S.wild = { ...S.wild, nextAttackAt: nextAttackTick() }
  if (foe || !aimed || S.x === edgeBehind(side)) playMove()
}

// Settle the move from where the mon stands now, and start it
function playMove() {
  const { move, side, seed } = S.attack
  Object.assign(S.attack, prepareAttack(move, { side, seed, x: S.x, home: homeX() }), { start: S.tick, backing: false })
}

// Back up a pixel a tick and start the move at the edge, hold still while it plays,
// then land wherever it left the mon
function stepAttack() {
  markActive()
  if (isBackingUp()) {
    S.x += Math.sign(edgeBehind(S.attack.side) - S.x)
    if (S.x === edgeBehind(S.attack.side)) playMove()
    return
  }
  if (S.tick - S.attack.start < S.attack.ticks) return
  if (S.attack.toX !== null) S.x = S.attack.toX
  S.facing = S.attack.side
  S.attack = null
  clampX()
}

// Pick the next spot to stroll to once the rest is over
function planWander() {
  if (leadWild() || !S.wander || S.working || S.wanderTarget !== null || S.tick < S.restUntil) return
  S.wanderTarget = leadFloor() + Math.floor(Math.random() * (homeX() - leadFloor() + 1))
}

// Advance the clock and move one column every few ticks: pacing while
// working, heading for the idle target otherwise
export function step() {
  S.tick += 1
  S.nowMs += TICK_MS
  S.hearts = stillRising(S.hearts)
  S.party = prunedParty(S.party, S.tick)
  // A party mon leaves the crew once its ball has popped
  if (S.crew.length > 0) S.crew = S.crew.filter((m) => S.party.some((ball) => ball.id === m.id))
  stepIdleAlert()
  stepYawn()
  // An idle move holds it where it stands till it's done
  if (stepIdleMove(standsIdle())) S.restUntil = Math.max(S.restUntil, S.tick + IDLE_MOVE_TICKS)
  if (isDown()) return
  if (S.attack) return stepAttack()
  // Calling you over, it stays awake and stands still, even with a berry to eat
  if (isAlerted()) return markActive()
  if (isFlinching()) return
  if (awaitedFood()) return stepFood()
  if (stepTrick()) return
  if (S.working) markActive()
  // A spot picked before the party mons came out, left of their columns, is given up
  if (S.wanderTarget !== null && S.wanderTarget < leadFloor()) S.wanderTarget = null
  planWander()
  hopForJoy()
  if (S.tick % moveTicks() !== 0) return

  if (isPacing()) {
    if (S.facing === 'left' && S.x <= leadFloor()) S.facing = 'right'
    else if (S.facing === 'right' && S.x >= workTurnX()) S.facing = 'left'
  } else {
    const target = idleTarget()
    if (target === S.x) {
      // Home for a buddy come to play, it turns to it
      if (S.visitor?.buddy) S.facing = 'left'
      if (S.wanderTarget !== null) {
        S.wanderTarget = null
        const pace = S.tiredness >= SLOW_STAGE ? TIRED_PACE : 1
        S.restUntil = S.tick + pace * (REST_TICKS[0] + Math.floor(Math.random() * (REST_TICKS[1] - REST_TICKS[0])))
      }
      return
    }
    S.facing = target < S.x ? 'left' : 'right'
  }
  S.x += S.facing === 'left' ? -1 : 1
  clampX()
}

// Standing about awake with nothing else going on, for an idle move: not walking, eating, playing
// a move or a trick, calling you, wincing, or evolving, with no foe, buddy, or trainer over
const standsIdle = () =>
  !isDown() && !S.attack && !S.food && !S.trick && !S.wild && !S.visitor && !S.evolving && !S.trainerWalk && !isAlerted() && !isFlinching() && !isAsleep() && !isDozing() && !isWalking()

// A trick, played where it stands once petting's over: a spin turns it about, a dance hops it
// from side to side, a flip hops it twice
const TRICK_TICKS = { spin: 24, dance: 48, flip: 2 * HOP_TICKS }
export function startTrick(name, at) {
  S.trick = { name, start: at }
}
function stepTrick() {
  const trick = S.trick
  if (!trick || S.tick < trick.start) return false
  const age = S.tick - trick.start
  if (age >= TRICK_TICKS[trick.name] || isAsleep()) {
    S.trick = null
    return false
  }
  if (trick.name === 'spin') S.facing = Math.floor(age / 3) % 2 === 0 ? 'right' : 'left'
  else if (trick.name === 'dance') {
    S.facing = Math.floor(age / 12) % 2 === 0 ? 'right' : 'left'
    if (age % 12 === 0) S.hopStart = S.tick
  } else if (age % HOP_TICKS === 0) S.hopStart = S.tick
  markActive()
  return true
}

const HUNGRY_MOVE_TICKS = 5
const HAPPY_FROM = 80
const JOY_HOP_TICKS = [400, 800]
// A tired mon walks this many times slower, and rests as many times longer
const TIRED_PACE = 2

// A hungry mon drags its feet, except on its way to a berry, and a tired one, as fatigue.js
// tires it, walks slower still
export function moveTicksFor(name) {
  const ticks = S.needsOn && statNow(name, 'food') < NEEDY_BELOW ? HUNGRY_MOVE_TICKS : MOVE_TICKS
  return name === S.mon && S.tiredness >= SLOW_STAGE ? ticks * TIRED_PACE : ticks
}
const moveTicks = () => moveTicksFor(S.mon)

// A happy mon hops for joy every 20 to 40 seconds while idle and awake. Given the tick
// its next hop was due at, or null, this is the tick it's due at now: null while it's
// busy, asleep, or not happy enough, and a new tick 20 to 40 seconds out once it has none.
export function nextJoyHop(name, at) {
  if (!S.needsOn || S.working || isAsleep() || statNow(name, 'happiness') < HAPPY_FROM) return null
  return at ?? S.tick + JOY_HOP_TICKS[0] + Math.floor(Math.random() * (JOY_HOP_TICKS[1] - JOY_HOP_TICKS[0]))
}

function hopForJoy() {
  S.joyHopAt = nextJoyHop(S.mon, S.joyHopAt)
  if (S.joyHopAt === null || S.tick < S.joyHopAt) return
  S.hopStart = S.tick
  S.joyHopAt = null
}
