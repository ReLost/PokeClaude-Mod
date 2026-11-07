// You, the trainer, walking onto the mon's strip, standing beside it a while, and walking back
// out, as a friend's partner visits: once in the morning with a coffee and once in the evening
// with a torch, for a high five after a badge, waving at a legend caught, and cheering beside
// the mon through a battle with a trainer. Only the look made is drawn; there's nothing to press.

import { stamp } from './art.js'
import { visitorAt, visitTicks } from './friends.js'
import { SKINS, TRAINER_SIZE, trainerStamps } from './trainer-art.js'

// When the day's walks come: the morning's from 6 till noon, the evening's from 8 pm till midnight
export const WALKS = { coffee: [6, 12], torch: [20, 24] }
export const walkKindAt = (ms) => {
  const hour = new Date(ms).getHours()
  return Object.keys(WALKS).find((kind) => hour >= WALKS[kind][0] && hour < WALKS[kind][1]) ?? null
}

// How long each walk stands beside the mon: about 30 seconds for the day's walks, 5 for a high
// five, 8 for a wave, and a cheer for as long as its battle lasts, as play/trainerwalking.js
// ends it
export const WALK_STAY_TICKS = 600
export const STAYS = { coffee: WALK_STAY_TICKS, torch: WALK_STAY_TICKS, highfive: 100, wave: 160, cheer: Infinity }
const stayOf = (walk) => walk.stay ?? STAYS[walk.kind]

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
const HAPPY = ['highfive', 'wave', 'cheer']

// Where the walk stands at tick, as visitorAt walks a visit, or null once it's done
export const walkAt = (walk, tick) => visitorAt(tick - walk.start, width(), walk.stop, stayOf(walk))
export const walkDone = (walk, tick) => tick - walk.start > visitTicks(width(), walk.stop, stayOf(walk))
// The ticks from the walk's start till it stands beside the mon
export const walkInTicksOf = (walk) => visitTicks(width(), walk.stop, 0) / 2

// A hand raised at your right side, swung out and back every few ticks, in your skin's color
function raisedHand(look, x, y, tick) {
  const out = Math.floor(tick / 6) % 2 === 0
  return stamp(x + width() - (out ? 0 : 1), y + 3, ['s', 's'], { s: SKINS[look.skin][0] })
}

// The trainer and what they carry or how they cheer on a strip rows tall at tick, bobbing a
// pixel as they walk and hopping as they cheer, the one in front first
export function walkStamps(walk, look, rows, tick) {
  const at = walkAt(walk, tick)
  if (!at) return []
  const happy = HAPPY.includes(walk.kind) && at.staying
  const lift = !at.staying ? (Math.floor(tick / 4) % 2 === 0 ? 1 : 0) : happy && Math.floor(tick / 5) % 2 === 0 ? 2 : 0
  const y = rows * 2 - height() - lift
  const prop = PROPS[walk.kind]
  const held = prop ? [stamp(at.x + width() - 1, y + prop.dy, prop.rows, prop.colors)] : happy ? [raisedHand(look, at.x, y, tick)] : []
  return [...held, ...trainerStamps(look, 'small', at.x, y)]
}
