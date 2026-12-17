// Pickup's find as the scene draws it: beside the mon a mound of earth, clods flying up from
// it while it digs, and the item rising out of it to sit there a moment before it goes to the
// Bag, its picture in the mon's bubble the while.

import { stamp } from './art.js'
import { SPRITES } from './frames.js'
import { S } from './state.js'

// In ticks from the find: the whole of it, the digging the clods fly in, the item coming up
// out of the mound and gone into the Bag
const DIG_TICKS = 80
const CLOD_TICKS = 24
const RISES_AT = 16
const RISE_TICKS = 8
const GONE_AT = 72

const EARTH = { m: 0x8a5a30, n: 0x6a4020 }
const MOUND = ['.mnm.', 'mmnmm']
// A wave of clods every CLOD_WAVE ticks, each clod's columns a step of its arc, out and back down
const CLOD_WAVE = 8
const CLOD_STEPS = [-2, -1, 1, 2]

// The finds' pictures, five pixels by four for the bubble and the mound and three by three for
// a shrunk band's bubble: a berry in its color, a Potion's bottle, a Rare Candy, an
// evolution stone, or a star for anything else
const BERRY = { rows: ['.rgr.', 'rrrrr', '.rrr.', '..r..'], small: ['.g.', 'rrr', '.r.'] }
const BOTTLE = { rows: ['..c..', '.ppp.', 'ppwpp', '.ppp.'], small: ['.c.', 'ppp', '.p.'] }
const CANDY = { rows: ['w...w', 'wbbbw', 'wbBbw', 'w...w'], small: ['wbw', 'bBb', 'wbw'] }
const STONE = { rows: ['..s..', '.sSs.', 'sssss', '.sss.'], small: ['.s.', 'sSs', '.s.'] }
const STAR = { rows: ['..s..', 'sssss', '.sss.', '.s.s.'], small: ['.s.', 'sss', 's.s'] }
const BERRY_COLORS = { 'Oran Berry': 0x3a6ad8, 'Pecha Berry': 0xf090b0, 'Razz Berry': 0xd03040, 'Sitrus Berry': 0xe8d040 }
const STONE_COLORS = {
  'Moon Stone': [0x9a9488, 0xd8d0c0],
  'Thunder Stone': [0xe8d030, 0x58b048],
  'Water Stone': [0x4890e0, 0xa0d8f8],
  'Fire Stone': [0xe86030, 0xf8c040],
  'Leaf Stone': [0x58b048, 0x98e070],
  'Sun Stone': [0xf08030, 0xf8d848],
}
const POTION_COLORS = { Potion: 0x9050c0, 'Super Potion': 0xe8a030 }

export function digIcon(item) {
  if (BERRY_COLORS[item]) return { ...BERRY, colors: { r: BERRY_COLORS[item], g: 0x58a040 } }
  if (POTION_COLORS[item]) return { ...BOTTLE, colors: { p: POTION_COLORS[item], c: 0xc0c0c8, w: 0xffffff } }
  if (item === 'Rare Candy') return { ...CANDY, colors: { w: 0xf0f0f8, b: 0x5878d8, B: 0x98b8f8 } }
  if (STONE_COLORS[item]) return { ...STONE, colors: { s: STONE_COLORS[item][0], S: STONE_COLORS[item][1] } }
  return { ...STAR, colors: { s: 0xf0c830 } }
}

// The mon on show digs up item: the mound goes in front of it, on whichever side has room
export function startDig(item) {
  const width = SPRITES[S.mon]?.width ?? 0
  const right = S.x + width + 1
  const x = right + MOUND[0].length <= S.columns ? right : Math.max(0, S.x - 1 - MOUND[0].length)
  S.dig = { item, at: S.tick, x }
}

export const isDigging = () => S.dig !== null && S.tick - S.dig.at < DIG_TICKS

// The mound, the clods, and the item, in a scene pixels tall, the mound on its ground
export function digStamps(pixels) {
  if (!isDigging()) return []
  const age = S.tick - S.dig.at
  const top = pixels - MOUND.length
  const middle = S.dig.x + Math.floor(MOUND[0].length / 2)
  // The mound first, so the item rising behind it comes up out of the earth
  const stamps = [stamp(S.dig.x, top, MOUND, EARTH)]
  for (let wave = 0; wave * CLOD_WAVE < Math.min(age + 1, CLOD_TICKS); wave++) {
    const a = age - wave * CLOD_WAVE
    if (a < 0 || a >= CLOD_WAVE) continue
    const rise = Math.floor((a * (CLOD_WAVE - a)) / 4)
    for (const step of CLOD_STEPS) stamps.push(stamp(middle + Math.round((step * a) / 2), top - 1 - rise, ['n'], EARTH))
  }
  if (age >= RISES_AT && age < GONE_AT) {
    const icon = digIcon(S.dig.item)
    const up = Math.min(icon.rows.length, Math.floor(((age - RISES_AT) / RISE_TICKS) * icon.rows.length))
    stamps.push(stamp(S.dig.x, top - up, icon.rows, icon.colors))
  }
  return stamps
}
