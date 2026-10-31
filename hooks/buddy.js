import { BERRY_SIZE } from './art.js'
import { prepareAttack } from './attacks.js'
import { EAT_TICKS, FLINCH_TICKS, MOVE_TICKS, PET_TICKS } from './constants.js'
import { cheerCrew, CREW_GAP, crewLanes, crewPhase, joinCrew, stepCrew } from './crew.js'
import { SPRITES } from './frames.js'
import { bandRows } from './layout.js'
import { meterColumns } from './meters.js'
import { berryTop, fedOwed, moveTicksFor, newHearts, nextAttackTick, nextJoyHop, stillRising, takeBerry } from './motion.js'
import { idleBox, MONS, rowsOf } from './sprites.js'
import { S } from './state.js'
import { isAsleep, isGone } from './status.js'
import { crewVariant } from './team.js'
import { battleColumns, foeSpotX, isAtBuddy, isOnStage } from './wild.js'

// The buddies: mons from the box picked with /pokemon buddy, each drawn in a row of its
// own under the lead, one under the other while the pane has room. Each is a crew of one,
// as in crew.js: it comes out of its ball in a flash, strolls its row, and hops along with
// the lead. Petted, it holds still with hearts rising around it; fed, it walks to the
// berry, eats it, and hops, as the lead does. It sleeps while the lead does, hops for joy
// when happy, and drags its feet when hungry. Now and then a wild mon comes to one's row
// instead of the lead's strip: it goes home to the row's right end and fights it with its
// own moves, as the lead does. A buddy never evolves, and earns a share of the lead's XP.

// The level a mon needs to become a buddy, and the share of the lead's XP each buddy earns
export const BUDDY_LEVEL = 30
export const BUDDY_XP_SHARE = 0.1

const boxOf = (m) => idleBox(m.mon, m.variant)

// The buddy picked as name, or undefined
export const buddyNamed = (name) => S.buddies.find((b) => b.name === name)

// A buddy that can show: in the box, still around, and not the mon on show
export const canShowBuddy = (b) => b.name !== S.mon && MONS.includes(b.name) && Boolean(S.stats[b.name]) && !isGone(b.name)

// The buddy a wild mon came to, while its visit is to a buddy's row
export const visitedBuddy = () => (isAtBuddy(S.wild) ? (buddyNamed(S.wild.buddy) ?? null) : null)

// A wild mon in the buddy's row, from walking in to walking off
const foeInRow = (b) => isOnStage(S.wild) && visitedBuddy() === b

// The buddy's rows, as tall as its sprite, and as the foe in its row
export const buddyRows = (b) => Math.max(rowsOf(b.name), foeInRow(b) ? rowsOf(S.wild.mon) : 0)

// It sleeps where it stands while the lead sleeps, unless it has a berry to eat
export const isBuddyAsleep = (b) => isAsleep() && b.food === null

// Puts a buddy back in its ball, to come out again the next time its row shows
export function resetBuddy(b) {
  b.crew = joinCrew([], 'buddy-' + b.name, [b.name], (name) => crewVariant(name, null))
  b.food = null
  b.hearts = []
  b.attack = null
  b.sentCells = null
  b.sentSvg = null
  b.cheeredAt = S.hopStart
  b.joyHopAt = null
  return b
}

// A buddy for the mon picked as name, in its ball, its row not drawn yet
export const newBuddy = (name) => resetBuddy({ name, shown: false, columns: 0, drawnRows: 0, svgFrame: 0 })

// The buddy's idle box, in the colors it shows in
const homeBox = (b) => (b.crew[0] ? boxOf(b.crew[0]) : idleBox(b.name, crewVariant(b.name, null)))

// The frame columns the buddy may stand at in its row, as crew.js gives a mon alone. Its
// home, where it stands to fight, is the last of them, at the row's right end.
export function buddyReach(b) {
  const box = homeBox(b)
  return { lo: -box.left, hi: b.columns - CREW_GAP - 1 - box.right }
}
export const buddyHomeX = (b) => buddyReach(b).hi

// The row columns a battle with this foe takes: the foe's room, the foe, the gap, and
// the buddy's body at home with the gap past it
export function buddyBattleNeeds(b, foe, foeVariant) {
  const box = homeBox(b)
  return battleColumns(box.right - box.left + 1 + CREW_GAP, idleBox(foe, foeVariant))
}

// The foe's spot facing the visited buddy at home, and the column just out of sight past
// the row's left edge
export function buddyWildAt() {
  const b = visitedBuddy()
  return { spot: foeSpotX(buddyHomeX(b) + homeBox(b).left, idleBox(S.wild.mon, S.wild.variant)), offLeft: -SPRITES[S.wild.mon].width }
}

// Whether a battle with this foe fits a buddy's row: the row shows, the battle is no wider
// than the row can grow beside its meters, and the pane still has the rows for every row
// shown, this one grown as tall as the foe, each under a row between
export function buddyBattleFits(b, foe, foeVariant) {
  if (!b.shown || !canShowBuddy(b)) return false
  const room = S.lastBodyColumns - meterColumns() - 1
  const rowsWithFoe = (o) => (o === b ? Math.max(rowsOf(b.name), rowsOf(foe)) : buddyRows(o))
  const rows = S.buddies.filter((o) => o.shown).reduce((sum, o) => sum + 1 + rowsWithFoe(o), 0)
  return buddyBattleNeeds(b, foe, foeVariant) <= room && bandRows() + rows <= S.maxRows
}

// Standing at home, out of its ball and done with any move, so a foe can walk in or be fought
export function isBuddyHome(b) {
  const m = b.crew[0]
  return Boolean(m) && crewPhase(m, S.tick) === 'out' && m.x === buddyHomeX(b) && !b.attack
}

// How far right of its frame's left edge a berry lies under the middle of its body
function berryUnder(b) {
  const box = homeBox(b)
  return Math.round((box.left + box.right + 1 - BERRY_SIZE) / 2)
}

// It stands where it is for a few more ticks, past any spot it was walking to
const held = (m, ticks) => ({ ...m, target: null, restUntil: Math.max(m.restUntil, S.tick + ticks) })

// Petted, it holds still with hearts rising around it, and hops unless it's asleep
export function petBuddy(b) {
  const m = b.crew[0]
  if (!m) return
  b.hearts.push(...newHearts(m.x, SPRITES[m.mon].width, buddyRows(b) * 2 - 6))
  b.crew = [{ ...held(m, PET_TICKS), hopAt: isBuddyAsleep(b) ? m.hopAt : S.tick }]
}

// Fed, a random berry drops a few columns from it, on whichever side has room, where it
// can stand over it. Returns the berry.
export function feedBuddy(b) {
  const berry = takeBerry(b.name)
  const m = b.crew[0]
  if (!m) return berry
  const { lo, hi } = buddyReach(b)
  const under = berryUnder(b)
  const gap = 3 + Math.floor(Math.random() * 6)
  const lowest = lo + under
  const highest = Math.min(b.columns - BERRY_SIZE, hi + under)
  const right = m.x + SPRITES[m.mon].width + gap
  b.food = { x: Math.max(lowest, Math.min(highest, right <= highest ? right : m.x - gap - BERRY_SIZE)), born: S.tick, eatStart: null, berry }
  return berry
}

// Once the berry lands it walks over, eats it bite by bite, then hops. A berry that fills
// its meters pays them once eaten, as the mon's does.
function stepFood(b, m) {
  const food = b.food
  if (food.eatStart !== null) {
    if (S.tick - food.eatStart < EAT_TICKS) return held(m, 1)
    if (food.fills) S.owed.push(fedOwed(food.fills, 1, food.upTo))
    b.food = null
    return { ...held(m, 1), hopAt: S.tick }
  }
  const ground = buddyRows(b) * 2
  if (berryTop(food, ground) !== ground - BERRY_SIZE || crewPhase(m, S.tick) !== 'out') return held(m, 1)
  const { lo, hi } = buddyReach(b)
  const target = Math.max(lo, Math.min(hi, food.x - berryUnder(b)))
  if (m.x !== target) return { ...m, target }
  b.food = { ...food, eatStart: S.tick }
  return held(m, 1)
}

// A happy buddy hops for joy now and then, by its own happiness, as the lead does
function hopForJoy(b, m) {
  b.joyHopAt = nextJoyHop(m.mon, b.joyHopAt)
  if (b.joyHopAt === null || S.tick < b.joyHopAt) return m
  b.joyHopAt = null
  return { ...m, hopAt: S.tick }
}

// While a foe is on its way or here to fight, it walks home and stands there facing it
function goHome(b, m) {
  const home = buddyHomeX(b)
  return m.x === home ? held(m, 1) : { ...m, target: home }
}

// A move at the foe in its row, from home and facing it, as the lead's moves at a foe are
// set up in motion.js. It plays where the buddy stands, so it needs a move that reaches
// ahead, as foeMoves picks.
export function startBuddyAttack(b, move) {
  const seed = Math.floor(Math.random() * 0x7fffffff)
  const prepared = prepareAttack(move, { side: 'left', seed, x: buddyHomeX(b), home: buddyHomeX(b) })
  b.attack = { ...prepared, move, start: S.tick, atFoe: true, landed: false }
  S.wild = { ...S.wild, nextAttackAt: nextAttackTick() }
}

// One tick of a buddy across its row: out of its ball first, then strolling it, going for
// its berry, hopping for joy and along when the lead hops, asleep where it stands, or at
// home facing a foe, holding still while its move plays
function stepBuddy(b) {
  if (!b.shown || b.crew.length === 0) return
  b.hearts = stillRising(b.hearts)
  const m = b.crew[0]
  const facing = visitedBuddy() === b && S.wild.phase !== 'fleeing'
  if (b.attack) {
    if (S.tick - b.attack.start >= b.attack.ticks) b.attack = null
    b.crew = [held(m, 1)]
  } else if (b.food) b.crew = [stepFood(b, m)]
  else if (isBuddyAsleep(b)) b.crew = [held(m, 1)]
  else if (facing) b.crew = [goHome(b, m)]
  else b.crew = [hopForJoy(b, m)]
  if (S.hopStart > b.cheeredAt) {
    b.cheeredAt = S.hopStart
    if (!b.attack) b.crew = cheerCrew(b.crew, S.tick)
  }
  // It goes for a berry, or home to face a foe, at full pace, however hungry
  const moveTicks = b.food || facing ? MOVE_TICKS : moveTicksFor(b.name)
  const lanes = crewLanes(b.crew, boxOf, b.columns)
  b.crew = stepCrew(b.crew, {
    tick: S.tick, lanes, width: b.columns, ready: () => true, boxOf, moveTicks, flinchTicks: FLINCH_TICKS, rand: Math.random,
  }).crew
}

export function stepBuddies() {
  for (const b of S.buddies) stepBuddy(b)
}
