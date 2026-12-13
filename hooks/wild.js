import { TELEPORT_TICKS } from './teleport.js'
import { TIERS } from './dex.js'
import { rnd } from './effects/draw.js'
import { letterFor } from './unown.js'

// A wild mon's visit, kept as plain data. The home mon walks home while the foe is
// calling, then the foe walks in from the scene's left edge, stands facing the home mon
// in battle, and walks back off the way it came when it flees. A thrown ball holds it
// in the throw phase until it's caught or breaks free. A function that moves the visit on
// returns a new wild, or null once it's gone, and leaves its input alone.

const WILD_LEFT = 2
const WILD_GAP = 8
export const WILD_STAY_MS = 4 * 60 * 1000
// How long a worn out foe waits for a ball
export const WORN_OUT_MS = 90 * 1000
// The fewest milliseconds between the home mon's moves at the foe, and the most added at random
export const ATTACK_GAP_MS = 6000
export const ATTACK_JITTER_MS = 2000
// Main turns that may end before an uncaught foe leaves
export const WILD_TURNS = 4
// How many times longer than those a wild mon worth the catch stays: a legend three times, a
// shiny twice, and half again a kind still to catch or not in the box, the mon of the day, one
// of the story's or a reason's, an event's, the full moon's, one Professor Elm's line called, or
// one a courier was sent to find; the most of what it is
const STAY_LEGEND = 3
const STAY_SHINY = 2
const STAY_RARE = 1.5
const RARE_MARKS = ['newKind', 'daily', 'story', 'event', 'moon', 'called', 'scouted']
// A ghost no one can tell stays as any wild mon does, so its stay gives nothing away
export const stayScale = (wild) =>
  wild.ghost ? 1 : Math.max(1, wild.tier === 'legendary' ? STAY_LEGEND : 1, wild.variant === 'shiny' ? STAY_SHINY : 1, RARE_MARKS.some((mark) => wild[mark]) ? STAY_RARE : 1)
// Its stay waiting for a fight and its wait for a ball once worn out, in ticks, and its turns
export const stayTicksOf = (wild, tickMs) => Math.round((WILD_STAY_MS * stayScale(wild)) / tickMs)
export const wornOutTicksOf = (wild, tickMs) => Math.round((WORN_OUT_MS * stayScale(wild)) / tickMs)
export const wildTurnsOf = (wild) => Math.round(WILD_TURNS * stayScale(wild))
const WALK_TICKS = 2
// A walk in or out longer than this many columns, across a scene a wide pane widened, takes
// strides as long as it needs to take no longer than this one would
const WALK_SPAN = 60
const MAX_HP = 100
const MAX_CHARGE = 2
// A hit jolts the foe a pixel to either side in turn, and blinks it, in 2-tick phases
const JOLT_TICKS = 12
const BLINK_TICKS = 8
const WAKE_TICKS = 30
export const HP_BAR = 12
const HP_COLORS = [[0.5, 0x48c858], [0.2, 0xe8c030], [0, 0xe04040]]

// How long each stage of a throw takes, in ticks. The drop's length depends on how far
// the ball falls, and wobble takes shake ticks per shake.
export const THROW_TICKS = { arc: 14, open: 3, bounce: 4, shake: 12, caught: 20, breakout: 7 }

// An Unown comes as one of the letters open at the Ruins of Alph, by its seed, or yours come back
// as the letter it showed
export const newWild = (pick, seed) => ({
  ...pick,
  ...(pick.mon === 'unown' ? { letter: pick.letter ?? letterFor(seed) } : {}),
  seed,
  throws: 0,
  throw: null,
  phase: 'calling',
  walked: 0,
  x: 0,
  leaveAt: null,
  hp: MAX_HP,
  maxHp: MAX_HP,
  charge: 0,
  nextAttackAt: 0,
  hitAt: null,
  turns: 0,
})

// Work done while the foe is in battle, or held in a ball, banks a move, up to MAX_CHARGE
// A foe asleep, as Snorlax comes, banks none.
export const chargedWild = (wild) =>
  (wild?.phase === 'battle' || wild?.phase === 'throw') && !wild.asleep ? { ...wild, charge: Math.min(MAX_CHARGE, wild.charge + 1) } : wild

// A worn out foe is a sure catch. Otherwise the odds grow from 0 at full HP to its tier's best.
// A foe with a catchScale, like a mon that ran away from you, is that much harder to hold.
const catchChance = (wild) => (wild.hp === 0 ? 1 : TIERS[wild.tier].catch * (1 - wild.hp / wild.maxHp)) * (wild.catchScale ?? 1)

// The times the ball rocks before it clicks shut, or before the foe breaks out
const shakesFor = (chance, caught) => (caught ? 3 : Math.min(3, Math.floor(chance * 4)))

// Throw a ball, rolling its outcome up front. drop is how many pixels it falls from the foe to the
// ground, and boost how much better than a Poké Ball the ball holds, Infinity for a sure one.
export function thrownWild(wild, tick, drop, boost = 1) {
  const throws = wild.throws + 1
  const chance = boost === Infinity ? 1 : Math.min(1, catchChance(wild) * boost)
  const caught = rnd(wild.seed, throws) < chance
  return { ...wild, phase: 'throw', throws, throw: { start: tick, caught, shakes: shakesFor(chance, caught), drop } }
}

// Which stage of the throw plays at tick, and the ticks since it began. Past the last, 'done'.
export function throwStage(thrown, tick) {
  let t = tick - thrown.start
  const stages = [
    ['arc', THROW_TICKS.arc],
    ['open', THROW_TICKS.open],
    ['drop', thrown.drop + THROW_TICKS.bounce],
    ['wobble', THROW_TICKS.shake * thrown.shakes],
    thrown.caught ? ['caught', THROW_TICKS.caught] : ['breakout', THROW_TICKS.breakout],
  ]
  for (const [stage, ticks] of stages) {
    if (t < ticks) return { stage, t }
    t -= ticks
  }
  return { stage: 'done', t }
}

// What a move takes off the foe: a share of its HP by tier, or by its own hits as a gym
// leader's mon has them, 0.8 to 1.2 of it by roll, and half again for a power 2 move
export const damageOf = (wild, power, roll) => (wild.maxHp / (wild.hits ?? TIERS[wild.tier].hits)) * (0.8 + 0.4 * roll) * (power >= 2 ? 1.5 : 1)

export const foeJolt = (wild, tick) =>
  wild.hitAt !== null && tick - wild.hitAt < JOLT_TICKS ? (Math.floor((tick - wild.hitAt) / 2) % 2 === 0 ? -1 : 1) : 0

// A foe just woken hops, a "!" beside it, for WAKE_TICKS
export const isWaking = (wild, tick) => wild.wokeAt !== undefined && tick - wild.wokeAt < WAKE_TICKS
export const wakeHop = (wild, tick) => (isWaking(wild, tick) && Math.floor((tick - wild.wokeAt) / 3) % 2 === 0 ? -2 : 0)

export const foeBlinks = (wild, tick) => wild.hitAt !== null && tick - wild.hitAt < BLINK_TICKS && Math.floor((tick - wild.hitAt) / 2) % 2 === 1

// The HP bar as stamp rows and colors: filled from the left in green, yellow, or red by
// what's left, the rest in empty
export function hpBar(wild, empty, width = HP_BAR) {
  const share = wild.hp / wild.maxHp
  const filled = Math.ceil(share * width)
  const color = HP_COLORS.find(([above]) => share > above)?.[1] ?? HP_COLORS[2][1]
  return { rows: ['f'.repeat(filled) + 'e'.repeat(width - filled)], colors: { f: color, e: empty }, width }
}

// Drawn in the scene, from walking in to walking off
export const isOnStage = (wild) => wild !== null && wild.phase !== 'calling'

// A visit to the buddy's row rather than the home mon's strip
export const isAtBuddy = (wild) => wild?.to === 'buddy'

// Here to fight: walking in, standing, or held in a ball for now
export const isHere = (wild) => wild !== null && ['entering', 'battle', 'throw'].includes(wild.phase)

// The strip columns a battle takes: WILD_LEFT, the foe's body, the gap, and homeSpan, from
// the home mon's body to the strip's right edge. foe is the box of the foe's idle frame.
export const battleColumns = (homeSpan, foe) => WILD_LEFT + foe.right - foe.left + 1 + WILD_GAP + homeSpan

// The strip column of the foe's frame when its body stands WILD_GAP columns left of homeLeft
export const foeSpotX = (homeLeft, foe) => homeLeft - WILD_GAP - foe.right - 1

// Where the foe's frame is now. It enters from just past the scene's left edge, offLeft,
// so it starts out of sight however wide the strip grows meanwhile.
export function foeX(wild, { spot, offLeft }) {
  if (wild.phase === 'entering') return Math.min(spot, offLeft + wild.walked)
  if (wild.phase === 'fleeing') return wild.x
  return spot
}

// Walk off from where it is. One still calling hasn't shown up, so it just goes.
export function fleeingWild(wild, at) {
  if (wild.phase === 'calling') return null
  if (wild.phase === 'fleeing') return wild
  return { ...wild, phase: 'fleeing', x: foeX(wild, at) }
}

// One tick of the visit, with the event it reached: 'arrived' when the foe takes its
// spot, 'timeout' when it leaves for want of a fight, 'caught' when the ball clicks shut,
// 'brokefree' when the foe breaks out, and 'gone' once it's out of sight or in the ball.
// at holds spot and offLeft as foeX takes them, and stayTicks is how long it waits for a fight.
export function stepWild(wild, { tick, atHome, at, stayTicks }) {
  const moves = tick % WALK_TICKS === 0
  const stride = Math.max(1, Math.ceil((at.spot - at.offLeft) / WALK_SPAN))
  if (wild.phase === 'calling') return { wild: atHome ? { ...wild, phase: 'entering', walked: 0 } : wild }
  if (wild.phase === 'entering') {
    // A sleeping foe doesn't walk in: it's lying across the way already
    if (!moves && !wild.asleep) return { wild }
    const next = { ...wild, walked: wild.asleep ? at.spot - at.offLeft : wild.walked + stride }
    if (at.offLeft + next.walked < at.spot) return { wild: next }
    return { wild: { ...next, phase: 'battle', leaveAt: tick + stayTicks }, event: 'arrived' }
  }
  if (wild.phase === 'battle') {
    if (tick < wild.leaveAt) return { wild }
    return { wild: fleeingWild(wild, at), event: 'timeout' }
  }
  if (wild.phase === 'throw') {
    const { stage } = throwStage(wild.throw, tick)
    if (stage === throwStage(wild.throw, tick - 1).stage) return { wild }
    if (stage === 'caught' || stage === 'breakout') return { wild, event: stage === 'caught' ? 'caught' : 'brokefree' }
    if (stage !== 'done') return { wild }
    if (wild.throw.caught) return { wild: null, event: 'gone' }
    return { wild: { ...wild, phase: 'battle', throw: null, leaveAt: tick + stayTicks } }
  }
  // One teleporting away stands where it was till its ring has passed over it
  if (wild.teleportAt != null) return tick - wild.teleportAt >= TELEPORT_TICKS ? { wild: null, event: 'gone' } : { wild }
  if (!moves) return { wild }
  if (wild.x - stride <= at.offLeft) return { wild: null, event: 'gone' }
  return { wild: { ...wild, x: wild.x - stride } }
}
