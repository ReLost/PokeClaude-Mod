// You, the trainer, walking onto the mon's strip, standing beside it a while, and walking back
// out, as a friend's partner visits: once in the morning with a coffee and once in the evening
// with a torch, for a high five after a badge, raising a Poké Ball over a catch worth it, a
// legend's with sparkles all around, hopping with sparkles at a Trainer level, and cheering
// beside the mon through a battle with a trainer. A ride crosses the strip on a bicycle without stopping, as a
// Fast Travel trip starts and ends, and once an afternoon with the Bicycle on. A feed you start
// now and then brings the berry over, put down in front of the mon or the buddy fed, and a bite
// on the line a fishing rod. Rain brings an umbrella, Winter a
// bobble hat, Fat Thursday a pączek to eat on the day's walks, and Dyngus Day water: a buddy
// out splashing you, or with none out a bucket of it for you to splash at the mon's feet. Only the
// look made is drawn; there's nothing to press.

import { ALERT_ICON, PACZEK, SMALL_BERRY, SPARKLE, stamp } from './art.js'
import { crewPhase } from './crew.js'
import { activeEvent } from './events.js'
import { SPRITES } from './frames.js'
import { visitorAt, visitTicks } from './friends.js'
import { BALL_COLORS } from './party.js'
import { idleBox } from './sprites.js'
import { S } from './state.js'
import { handFreed, inks, SKINS, TRAINER_SIZE, trainerStamps } from './trainer-art.js'
import { isRaining } from './weather.js'

// When the day's walks come: the morning's from 6 till noon, the evening's from 8 pm till
// midnight, and with the Bicycle on, the afternoon's ride between them
export const WALKS = { coffee: [6, 12], torch: [20, 24] }
export const DAY_WALKS = { ...WALKS, bike: [12, 20] }
export const walkKindAt = (ms, walks = WALKS) => {
  const hour = new Date(ms).getHours()
  return Object.keys(walks).find((kind) => hour >= walks[kind][0] && hour < walks[kind][1]) ?? null
}

// How long each walk stands beside the mon: about 30 seconds for the day's walks, 5 for a high
// five or a ball raised, 3 for a Trainer level's hops, 8 for a berry brought as the mon eats, a
// cheer for as long as its battle lasts and a rod for as long as its bite, as
// play/trainerwalking.js ends them, and a ride not at all
export const WALK_STAY_TICKS = 600
export const STAYS = { coffee: WALK_STAY_TICKS, torch: WALK_STAY_TICKS, highfive: 100, catch: 100, levelup: 60, feed: 160, cheer: Infinity, fish: Infinity, bike: 0, trip: 0 }
const stayOf = (walk) => walk.stay ?? STAYS[walk.kind]
// The rides: the afternoon's, and a Fast Travel trip's
export const isRide = (kind) => kind === 'bike' || kind === 'trip'

// The trainer's size read as drawn, never as this module loads, as trainer-art.js may still be
// loading then, the scene and the art importing each other
const width = () => TRAINER_SIZE[0]
export const walkWidth = width
const height = () => TRAINER_SIZE[1]
// The band rows the trainer needs to stand whole
export const walkRows = () => Math.ceil(height() / 2) + 1
// The columns between you and the mon you stand beside, and the columns a strip needs left of
// the mon for you to stand there, the gap kept and clear of the strip's left edge
export const WALK_GAP = 3
export const walkBeside = () => width() + WALK_GAP + 1

// What you carry, held in your right hand, at your right edge: a steaming mug, or a torch
// lighting the way ahead
const PROPS = {
  coffee: { dy: 5, rows: ['.w..', '..w.', 'mmm.', 'mmmm', 'mmm.'], colors: { w: 0xd8d8d8, m: 0xf4f4f4 } },
  torch: { dy: 8, rows: ['....LL', '.kkLLL', '.kkLLL', '....LL'], colors: { k: 0x3a3a44, L: 0xfff2a0 } },
}
// The walks that raise a hand and hop while they stand
const HAPPY = ['highfive', 'cheer']

// A yellow umbrella over the head in the rain, held in your left hand, in place of what you
// carry in your right
const UMBRELLA = { dx: -3, dy: -2, rows: ['...uuuuuuu...', '.uuuuuuuuuuu.', 'uUuUuUuUuUuUu', ...Array(8).fill('...U.........')], colors: { u: 0xf0c838, U: 0xc89a20 } }

// The berry a feed you start brought over in your right hand, small as the shrunk band draws
// one, or a pączek as Fat Thursday has it: k peel, h glaze, B dough, b crust
const HELD_BERRY = { dy: 8, rows: SMALL_BERRY }
const HELD_PACZEK = { dy: 7, rows: ['.kk.', 'hhhh', 'bBBb', '.bb.'] }
// The pixel row your hand holds the berry at on a strip rows tall, where it's put down from
export const heldBerryTop = (rows) => rows * 2 - height() + HELD_BERRY.dy

// Fat Thursday's pączek eaten on the day's walks: raised to the mouth for BITE_TICKS every
// BITE_EVERY as you stand, a column of it gone from the mouth's side with each bite, the last
// of BITES finishing it, your hand under it at the chest
const BITE_EVERY = 150
const BITE_TICKS = 15
const BITES = 3
const AT_MOUTH = { dx: 7, dy: 4 }
const MOUTH_HAND = { dx: 9, dy: 8 }

// Dyngus Day's water on the day's walks, every SPLASH_EVERY as you stand: drops flying an arc
// for SPLASH_FLIGHT ticks, then spraying where they land for SPRAY_TICKS. A buddy out throws
// them from its row below onto your head, and you flinch a pixel aside and up for FLINCH_TICKS;
// with none out you throw them from a bucket in the hand on the mon's side, in place of the
// coffee or the torch, swung up SWING pixels as you throw, the water arcing OVER_HEAD pixels
// over the mon's head to land at its feet on the far side: k its handle, B the pail, w the
// water in it. A drop is h its shine over d, spraying out and down where it lands.
const DROP = ['h', 'd']
const SPLASH_EVERY = 60
const SPLASH_FLIGHT = 12
const SPRAY_TICKS = 4
const FLINCH_TICKS = 8
const SPLASH_RISE = 3
const TRAIL = [0, 0.08, 0.16]
const SPRAY = [[-1, 0], [1, 0], [-2, 1], [2, 1]]
const BUCKET = { dy: 8, rows: ['.kkk.', 'k...k', 'BwwwB', 'BBBBB', '.BBB.'], colors: { k: 0x3a3a44, B: 0x1e88e5, w: 0x9ad4ff } }
const SWING = 2
const SWING_TICKS = 4
const OVER_HEAD = 3

// A fishing rod in your right hand through a bite, held up at the grip with its reel, its line
// hanging from the tip to the water at your right, the float on it bobbing: r the rod, g its
// grip, R the reel, f and w the float, in the colors of the rod in hand's Bag icon, the Old
// Rod's cane brown with no reel, the Good Rod's blue, and the Super Rod's gold with a red grip.
// ROD_REACH is the columns it takes right of you.
const ROD = { dx: 11, dy: 2, rows: ['...r', '...r', '..r.', '..r.', '.r..', '.g..', 'gR..'] }
export const ROD_COLORS = {
  'Old Rod': { r: 0x8c5a29, g: 0x4a3018, R: 0x4a3018 },
  'Good Rod': { r: 0x2a58a0, g: 0x1f2f58, R: 0x9090a4 },
  'Super Rod': { r: 0xc08a10, g: 0xb03434, R: 0xc0c0d0 },
}
export const ROD_REACH = 5
const LINE_DX = 15
const FLOAT = ['f', 'w']
const RIPPLE = ['b.b']
const BOB_TICKS = 10
// A tug on the line as you arrive and every TUG_EVERY after: the rod jerked up TUG_JERK pixels
// for TUG_TICKS, the float pulled under, and as you arrive the red "!" over the rod's tip for
// ALERT_TICKS
const TUG_EVERY = 100
const TUG_TICKS = 6
const TUG_JERK = 2
const ALERT_TICKS = 20

// A Poké Ball raised overhead in your right hand, the hand at your side taken up to it: H the
// hand, in skin or the mittens' color, j the sleeve
const RAISED_BALL = { dx: 9, dy: -3, rows: ['.RR.', 'RhhR', 'GBBG', '.WW.'] }
const RAISED_ARM = { dx: 10, dy: 1, rows: ['.H', '.H', '.j', '.j', '.j', '.j', '.j'] }

// A Trainer level's two hops, a pixel up and down a tick, and the sparkles twinkling around you
const HOP = [0, 1, 2, 3, 3, 2, 1, 0, 0, 0, 0, 0]
const HOPS = 2
const SPARK = ['.s.', 'sws', '.s.']
const SPARKS = [[-3, 1], [11, 3], [-2, 8], [12, 9]]
// A legend caught: sparkles all around you and the ball, more of them lit at once
const LEGEND_SPARKS = [[-4, -3], [3, -7], [13, -6], [16, 0], [-5, 4], [14, 6], [-3, 11], [12, 12], [5, -9], [-6, -1], [9, -10], [-1, -8], [17, -4], [18, 8], [-7, 8], [15, 13]]

// The bicycle you ride, its frame and its wheels, which turn as it goes, and the row of you
// that sits on its seat
const BIKE = ['...kkk........kk...', '....r.........r....', '....rrrrrrrrrrr....', '.....r.....r...r...', '......r...r.....r..', '...rrrrr.r.......r.', '........r..........']
const WHEEL = [
  ['..kkk..', '.k.g.k.', 'k..g..k', 'kgggggk', 'k..g..k', '.k.g.k.', '..kkk..'],
  ['..kkk..', '.k...k.', 'k.g.g.k', 'k..g..k', 'k.g.g.k', '.k...k.', '..kkk..'],
]
const BIKE_COLORS = { k: 0x3a3a44, r: 0xd03a2a, g: 0xa0a0ac }
const BIKE_WIDTH = BIKE[0].length
const BIKE_HEIGHT = 9
const WHEELS = [0, 12]
const SEAT_ROW = 11

// Where the walk stands at tick, as visitorAt walks a visit, or null once it's done; a ride
// crosses a column a tick, twice a walk's pace, from beyond the left edge to its stop, the
// strip's right edge, and is gone
const rideAt = (walk, tick) => {
  const x = -BIKE_WIDTH + tick - walk.start
  return x >= walk.stop ? null : { x, facing: 'right', staying: false }
}
export const walkAt = (walk, tick) => (isRide(walk.kind) ? rideAt(walk, tick) : visitorAt(tick - walk.start, width(), walk.stop, stayOf(walk)))
export const walkDone = (walk, tick) => (isRide(walk.kind) ? !rideAt(walk, tick) : tick - walk.start > visitTicks(width(), walk.stop, stayOf(walk)))
// The ticks from the walk's start till it stands beside the mon
export const walkInTicksOf = (walk) => visitTicks(width(), walk.stop, 0) / 2

// A hand raised at your right side, swung out and back every few ticks, in your skin's color
function raisedHand(look, x, y, tick) {
  const out = Math.floor(tick / 6) % 2 === 0
  return stamp(x + width() - (out ? 0 : 1), y + 3, ['s', 's'], { s: SKINS[look.skin][0] })
}

// How high a Trainer level's hops lift you, stood ticks into its stay
const hopLift = (stood) => (stood < HOP.length * HOPS ? HOP[stood % HOP.length] : 0)

// The trainer and what they carry or how they cheer on a strip rows tall at tick, bobbing a
// pixel as they walk and hopping as they cheer, the one in front first. Winter puts a bobble
// hat on in place of the cap, and rain an umbrella in hand in place of what's carried, a berry
// brought over still carried with it, or held in the left hand as a rod is in the right. Fat
// Thursday and Dyngus Day change the day's walks. With front, only what's drawn in front of the
// mons instead: the rod, its line, its float, and the "!", so a big mon hooked never hides them.
export function walkStamps(walk, look, rows, tick, front = false) {
  const at = walkAt(walk, tick)
  if (!at || (front && walk.kind !== 'fish')) return []
  const holiday = activeEvent(S.nowMs)?.name
  const worn = holiday === 'Winter' ? { ...look, cap: 'bobble' } : look
  if (isRide(walk.kind)) return rideStamps(worn, rows, at.x, tick)
  const stood = Math.max(0, tick - walk.start - walkInTicksOf(walk))
  const leveled = walk.kind === 'levelup' && at.staying
  const happy = HAPPY.includes(walk.kind) && at.staying
  const dayWalk = Object.hasOwn(WALKS, walk.kind)
  const splasher = dayWalk && at.staying && holiday === 'Dyngus Day' ? buddyOutAt(tick) : null
  const flinch = splasher !== null && isFlinching(stood) ? (splasher > at.x + width() / 2 ? -1 : 1) : 0
  const x = at.x + flinch
  const lift = (!at.staying ? (Math.floor(tick / 4) % 2 === 0 ? 1 : 0) : leveled ? hopLift(stood) : happy && Math.floor(tick / 5) % 2 === 0 ? 2 : 0) + (flinch ? 1 : 0)
  const y = rows * 2 - height() - lift
  const body = trainerStamps(worn, 'small', x, y)
  if (walk.kind === 'catch' && at.staying) return [...(walk.legend ? legendSparks(x, y, tick) : []), ...ballRaised(worn, x, y, walk.ball), ...handFreed(body, 'small', x, y)]
  const rain = isRaining()
  const umbrella = rain ? [propStamp(UMBRELLA, x, y)] : []
  if (walk.kind === 'fish') return front ? rodStamps(walk.rod, x, y, rows, { tick, stood, staying: at.staying }) : [...umbrella, ...body]
  const carried = rain && walk.kind !== 'feed' ? { held: [] } : carriedStamps(walk, look, { x, y, rows, stood, staying: at.staying, holiday, splashed: splasher !== null })
  const drops = splasher !== null ? splashDrops([splasher, rows * 2], [x + Math.floor(width() / 2), y], stood) : []
  const hand = happy || leveled ? [raisedHand(look, x, y, tick)] : []
  return [...(leveled ? sparkStamps(x, y, tick) : []), ...drops, ...carried.held, ...umbrella, ...hand, ...(carried.freed ? handFreed(body, 'small', x, y) : body)]
}

// A prop's stamp held by the trainer at x, y, at your right edge unless it says otherwise
const propStamp = (prop, x, y, colors = prop.colors) => stamp(x + (prop.dx ?? width() - 1), y + prop.dy, prop.rows, colors)

// What the walk carries in your right hand, and whether that hand is taken up from your side:
// the berry a feed brings, till it's put down, Fat Thursday's pączek in place of the coffee or
// the torch, eaten as you stand, Dyngus Day's bucket in place of them with no buddy out to
// splash you, or the walk's own prop
function carriedStamps(walk, look, { x, y, rows, stood, staying, holiday, splashed }) {
  if (walk.kind === 'feed') {
    if (!walk.berry) return { held: [] }
    const held = walk.berry.name === PACZEK.name ? HELD_PACZEK : HELD_BERRY
    return { held: [propStamp(held, x, y, walk.berry.colors)] }
  }
  const dayWalk = Object.hasOwn(WALKS, walk.kind)
  if (dayWalk && holiday === 'Fat Thursday') return paczekEaten(look, x, y, stood, staying)
  if (dayWalk && holiday === 'Dyngus Day' && !splashed) return { held: bucketThrown(x, y, rows, stood, staying) }
  const prop = PROPS[walk.kind]
  return { held: prop ? [propStamp(prop, x, y)] : [] }
}

// The pączek in hand, bitten as many times as it has been to the mouth, or at the mouth now,
// the hand under it and freed from your side, or gone once eaten
function paczekEaten(look, x, y, stood, staying) {
  const bites = Math.floor(stood / BITE_EVERY)
  if (bites >= BITES) return { held: [] }
  const rows = HELD_PACZEK.rows.map((row) => '.'.repeat(bites) + row.slice(bites))
  if (!staying || stood % BITE_EVERY < BITE_EVERY - BITE_TICKS) return { held: [propStamp({ ...HELD_PACZEK, rows }, x, y, PACZEK.colors)] }
  return { held: [stamp(x + AT_MOUTH.dx - bites, y + AT_MOUTH.dy, rows, PACZEK.colors), stamp(x + MOUTH_HAND.dx, y + MOUTH_HAND.dy, ['H'], { H: handInk(look) })], freed: true }
}

// The bucket in the hand on the mon's side, swung up as its water is thrown in an arc over the
// mon's head to land at its feet on the far side, within the strip
function bucketThrown(x, y, rows, stood, staying) {
  const box = idleBox(S.mon, S.variant)
  const toRight = S.x + Math.floor((box.left + box.right) / 2) >= x + width() / 2
  const across = BUCKET.rows[0].length
  const left = toRight ? x + width() : x - across
  const top = y + BUCKET.dy - (staying && stood % SPLASH_EVERY < SWING_TICKS ? SWING : 0)
  const bucket = stamp(left, top, BUCKET.rows, BUCKET.colors)
  if (!staying) return [bucket]
  const rim = [toRight ? left + across - 1 : left, top + 1]
  const feet = [toRight ? Math.min(S.columns - 2, S.x + box.right + 2) : Math.max(1, S.x + box.left - 2), rows * 2 - 2]
  const head = rows * 2 - (SPRITES[S.mon]?.height ?? 0) + box.top
  return [...splashDrops(rim, feet, stood, Math.ceil((rim[1] + feet[1]) / 2 - head + OVER_HEAD)), bucket]
}

// The middle column of a buddy out of its ball in its row below the strip, or null with none
function buddyOutAt(tick) {
  const out = S.buddies.find((b) => b.shown && b.crew[0] && crewPhase(b.crew[0], tick) === 'out')
  return out ? out.crew[0].x + Math.floor((SPRITES[out.name]?.width ?? 0) / 2) : null
}

// Splashed stood ticks into the stay: a moment after each splash lands
const isFlinching = (stood) => stood % SPLASH_EVERY >= SPLASH_FLIGHT && stood % SPLASH_EVERY < SPLASH_FLIGHT + FLINCH_TICKS

// The drops of a splash from one [x, y] to another, stood ticks into the stay: a few flying the
// arc, rising rise pixels over the line between, then spraying out where they land, and none
// till the next
function splashDrops(from, to, stood, rise = SPLASH_RISE) {
  const phase = stood % SPLASH_EVERY
  const drop = ([dx, dy]) => stamp(dx, dy, DROP, { h: S.ink.sweatShine, d: S.ink.sweat })
  if (phase < SPLASH_FLIGHT) {
    const shares = TRAIL.map((back) => phase / SPLASH_FLIGHT - back).filter((share) => share >= 0)
    return shares.map((share) => drop(arcAt(from, to, share, rise)))
  }
  const spread = phase - SPLASH_FLIGHT
  if (spread >= SPRAY_TICKS) return []
  return SPRAY.map(([dx, dy]) => drop([to[0] + dx * (1 + spread), to[1] + dy * (1 + spread) + spread]))
}
const arcAt = ([x0, y0], [x1, y1], share, rise) => [Math.round(x0 + (x1 - x0) * share), Math.round(y0 + (y1 - y0) * share - 4 * rise * share * (1 - share))]

// The rod named, the Old Rod with none, in hand and its line down to the water as you stand,
// the float bobbing a pixel every BOB_TICKS, tugged now and then, or reeled up short as you walk
const REELED_LINE = 2
function rodStamps(rod, x, y, rows, { tick, stood, staying }) {
  const ground = rows * 2 - 1
  const tugging = staying && stood % TUG_EVERY < TUG_TICKS
  const jerk = tugging ? TUG_JERK : 0
  const lineTop = y + ROD.dy - jerk
  const floatTop = !staying ? lineTop + REELED_LINE : tugging ? ground - 1 : ground - 3 + (Math.floor(tick / BOB_TICKS) % 2)
  const lineX = x + LINE_DX
  const alert = staying && stood < ALERT_TICKS ? [stamp(lineX, Math.max(0, lineTop - ALERT_ICON.small.length - 1), ALERT_ICON.small, ALERT_ICON.colors)] : []
  return [
    ...alert,
    stamp(lineX, floatTop, FLOAT, { f: 0xe03030, w: S.ink.ball }),
    ...(floatTop > lineTop ? [stamp(lineX, lineTop, Array(floatTop - lineTop).fill('l'), { l: S.ink.dots })] : []),
    ...(staying ? [stamp(lineX - 1, ground, RIPPLE, { b: S.ink.rain })] : []),
    propStamp(ROD, x, y - jerk, ROD_COLORS[rod] ?? ROD_COLORS['Old Rod']),
  ]
}

// Your hand's color: skin, or the mittens' color
const handInk = (look) => (look.extra === 'mittens' ? inks(look).c : inks(look).s)

// The ball held up over the head, in the colors of the one thrown (a Poké Ball's with none told),
// and the arm up to it
function ballRaised(look, x, y, ball) {
  const arm = { ...inks(look), H: handInk(look) }
  const held = ball ? { ...BALL_COLORS, R: ball.top, h: ball.mark } : BALL_COLORS
  return [stamp(x + RAISED_BALL.dx, y + RAISED_BALL.dy, RAISED_BALL.rows, held), stamp(x + RAISED_ARM.dx, y + RAISED_ARM.dy, RAISED_ARM.rows, arm)]
}

// A legend's sparkles, three in four lit at a time, turning over every few ticks
const legendSparks = (x, y, tick) => LEGEND_SPARKS.filter((_, i) => (i + Math.floor(tick / 3)) % 4 !== 0).map(([dx, dy]) => stamp(x + dx, y + dy, SPARK, SPARKLE))

// The sparkles around you, every other one lit in turn
const sparkStamps = (x, y, tick) => SPARKS.filter((_, i) => (i + Math.floor(tick / 4)) % 2 === 0).map(([dx, dy]) => stamp(x + dx, y + dy, SPARK, SPARKLE))

// You on the bicycle at x, sat on its seat, its wheels in front turning a spoke every other tick
function rideStamps(look, rows, x, tick) {
  const top = rows * 2 - BIKE_HEIGHT
  const wheel = WHEEL[Math.floor(tick / 2) % WHEEL.length]
  return [...WHEELS.map((dx) => stamp(x + dx, top + 2, wheel, BIKE_COLORS)), stamp(x, top, BIKE, BIKE_COLORS), ...trainerStamps(look, 'small', x + 1, top - SEAT_ROW)]
}
