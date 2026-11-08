// You, the trainer, walking onto the mon's strip, standing beside it a while, and walking back
// out, as a friend's partner visits: once in the morning with a coffee and once in the evening
// with a torch, for a high five after a badge, raising a Poké Ball over a catch worth it, a
// legend's with sparkles all around, hopping with sparkles at a Trainer level, and cheering
// beside the mon through a battle with a trainer. A ride crosses the strip on a bicycle without stopping, as a
// Fast Travel trip starts and ends, and once an afternoon with the Bicycle on. Rain brings an
// umbrella, and Winter a bobble hat. Only the look made is drawn; there's nothing to press.

import { SPARKLE, stamp } from './art.js'
import { activeEvent } from './events.js'
import { visitorAt, visitTicks } from './friends.js'
import { BALL_COLORS } from './party.js'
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
// five or a ball raised, 3 for a Trainer level's hops, a cheer for as long as its battle lasts,
// as play/trainerwalking.js ends it, and a ride not at all
export const WALK_STAY_TICKS = 600
export const STAYS = { coffee: WALK_STAY_TICKS, torch: WALK_STAY_TICKS, highfive: 100, catch: 100, levelup: 60, cheer: Infinity, bike: 0, trip: 0 }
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
// hat on in place of the cap, and rain an umbrella in hand in place of a coffee or a torch.
export function walkStamps(walk, look, rows, tick) {
  const at = walkAt(walk, tick)
  if (!at) return []
  const worn = activeEvent(S.nowMs)?.name === 'Winter' ? { ...look, cap: 'bobble' } : look
  if (isRide(walk.kind)) return rideStamps(worn, rows, at.x, tick)
  const leveled = walk.kind === 'levelup' && at.staying
  const happy = HAPPY.includes(walk.kind) && at.staying
  const lift = !at.staying ? (Math.floor(tick / 4) % 2 === 0 ? 1 : 0) : leveled ? hopLift(tick - walk.start - walkInTicksOf(walk)) : happy && Math.floor(tick / 5) % 2 === 0 ? 2 : 0
  const y = rows * 2 - height() - lift
  const body = trainerStamps(worn, 'small', at.x, y)
  if (walk.kind === 'catch' && at.staying) return [...(walk.legend ? legendSparks(at.x, y, tick) : []), ...ballRaised(worn, at.x, y, walk.ball), ...handFreed(body, 'small', at.x, y)]
  const rain = isRaining()
  const prop = rain ? UMBRELLA : PROPS[walk.kind]
  const held = prop ? [stamp(at.x + (prop.dx ?? width() - 1), y + prop.dy, prop.rows, prop.colors)] : []
  const hand = happy || leveled ? [raisedHand(look, at.x, y, tick)] : []
  return [...(leveled ? sparkStamps(at.x, y, tick) : []), ...held, ...hand, ...body]
}

// The ball held up over the head, in the colors of the one thrown (a Poké Ball's with none told),
// and the arm up to it
function ballRaised(look, x, y, ball) {
  const colors = inks(look)
  const arm = { ...colors, H: look.extra === 'mittens' ? colors.c : colors.s }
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
