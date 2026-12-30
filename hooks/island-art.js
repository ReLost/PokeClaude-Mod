// What the islands' own happenings (islandlife.js) draw on their beach, from 1.6.3, in the lead's
// scene: Snorlax by its pile of grapefruit, the festival's spheres, the shadow out at sea while its
// song drifts by, and the shells, whole for the room's list and as beads on its necklace.

import { ALERT_ICON, BIG_Z, SMALL_Z, stamp } from './art.js'
import { SPRITES } from './frames.js'
import { festivalOn, groveShows, snorlaxUp, SONG_TICKS, songShows } from './islandlife.js'
import { homeX, sizedAs } from './layout.js'
import { FRUITS, SPHERES } from './orange.js'
import { shrunk } from './rooms.js'
import { SHORE_AT } from './scenery.js'
import { COLORS, sleepingFrame } from './sprites.js'
import { S } from './state.js'

export function islandStamps(place, columns, pixels) {
  if (groveShows(place)) return groveStamps(pixels)
  if (songShows(place)) return songStamps(columns, pixels)
  return festivalOn(place) && !S.wild ? sphereStamps() : []
}

// Stamps with the pixels under covers, boxes of the scene, left out
export function cutUnder(stamps, covers) {
  const covered = (x, y) => covers.some((box) => x >= box.left && x < box.right && y >= box.top && y < box.base)
  return covers.length === 0 ? stamps : stamps.map((s) => ({ ...s, rows: s.rows.map((row, y) => [...row].map((ink, x) => (covered(s.x + x, s.y + y) ? '.' : ink)).join('')) }))
}

// Snorlax asleep beside the grapefruit left it, up once they're gone; on a narrow strip partly past
// its left edge, its fruit in front of it. On a strip lower than it by more than its ears, as a
// small mon's is, it's drawn smaller, so its head is always seen
const GROVE_ROOM = 72
const PAST_EDGE = -8
const EARS = 4
const UP = { ...ALERT_ICON, rows: ALERT_ICON.small.map((row) => row.repeat(2)) }
const FRUIT = ['.gg.', 'goOo', 'oooo', '.oo.']
const FRUIT_INKS = { g: 0x4a9a4a, o: 0xf08a3c, O: 0xffc890 }
const PILE = [[0, 0], [5, 0], [10, 0], [2, 4], [7, 4], [5, 8]]
const PILE_WIDTH = 14
const Z_INK = 0xb8c8ff
function groveStamps(pixels) {
  const own = SPRITES.snorlax.height
  const name = sizedAs('snorlax', pixels < own - EARS ? pixels : own)
  const { width, height, variants } = SPRITES[name]
  const x = Math.max(Math.round((PAST_EDGE * height) / own), homeX() - GROVE_ROOM)
  const top = pixels - height
  const colors = COLORS[name].default
  if (snorlaxUp()) return [stamp(x + width - 6, Math.max(1, top), UP.rows, UP.colors), stamp(x, top, variants.default.idle[0].rows, colors)]
  const beside = x + width
  const pile = beside + PILE_WIDTH < homeX() ? beside : Math.max(0, homeX() - PILE_WIDTH - 2)
  // Over its head, or beside it on a strip with no room above
  const zs = [stamp(x + width - 7, Math.max(5, top - 4), BIG_Z, { z: Z_INK }), stamp(x + width - 1, Math.max(1, top - 7), SMALL_Z, { z: Z_INK })]
  return [
    ...(Math.floor(S.tick / 20) % 3 > 0 ? zs : zs.slice(0, 1)),
    ...PILE.slice(0, FRUITS - S.orange.snorlax.eaten).map(([dx, dy]) => stamp(pile + dx, pixels - 2 - FRUIT.length - dy, FRUIT, FRUIT_INKS)),
    stamp(x, top, sleepingFrame(name, 'idle', 'default'), colors),
  ]
}

// The spheres of fire, ice, and lightning, grey till found
const SPHERE = ['.aaa.', 'abbaa', 'abaaa', 'aaaac', '.acc.']
const SPHERE_INKS = [{ a: 0xf06030, b: 0xffd080, c: 0xb03818 }, { a: 0x60b8f0, b: 0xf0fcff, c: 0x3878b8 }, { a: 0xf8d030, b: 0xfffce0, c: 0xb89010 }]
const UNFOUND = { a: 0x55555f, b: 0x70707c, c: 0x44444c }
const sphereStamps = () => Array.from({ length: SPHERES }, (_, k) => stamp(4 + k * 8, 2, SPHERE, k < S.orange.festival.spheres ? SPHERE_INKS[k] : UNFOUND))

// The song's notes drifting off your mon in the spheres' colors, and for the middle of it a great
// shadow far out, its foot behind the sea, past the shore where the strip has the room
const NOTE = ['.nn', '.n.', 'nn.', 'nn.']
const NOTE_SPOTS = [[6, 8], [14, 14], [20, 6]]
const DRIFT_TICKS = 12
const SHADOW = 0x34426c
const SHADOW_SIZE = 28
const SHADOW_FOOT = 3
function songStamps(columns, pixels) {
  const age = S.tick - S.songAt
  const drift = Math.floor(age / DRIFT_TICKS)
  const notes = NOTE_SPOTS.map(([dx, y], k) => stamp(homeX() - dx - (drift % 8), y - ((drift + k) % 4), NOTE, { n: SPHERE_INKS[(k + 2) % SPHERES].a }))
  if (age < SONG_TICKS / 5 || age > (SONG_TICKS * 4) / 5) return notes
  const { rows, colors } = shrunk('lugia', 'default', Math.min(SHADOW_SIZE, pixels - 1))
  const seen = rows.slice(0, -SHADOW_FOOT).map((row) => [...row].reverse().join(''))
  const x = Math.max(PAST_EDGE + 2, Math.min(Math.max(Math.floor(columns / 2) + 2, Math.floor(columns * SHORE_AT)), homeX() - seen[0].length - 4))
  return [...notes, stamp(x, pixels - 4 - seen.length, seen, Object.fromEntries(Object.keys(colors).map((ink) => [ink, SHADOW])))]
}

// Each island's shell, and its two main colors on the necklace's bead
const SHELLS = {
  'Valencia Island': [['..a..', '.aba.', 'ababa', 'babab', '.aaa.'], { a: 0xf4c8b0, b: 0xe09878 }],
  'Tangelo Island': [['...a.', '..aa.', '.aba.', 'aabb.', '.aaa.'], { a: 0xf0a050, b: 0xb86828 }],
  'Mikan Island': [['..a..', 'aaaaa', '.aba.', 'aa.aa', 'a...a'], { a: 0xf0b040, b: 0xffe090 }],
  'Mandarin Island North': [['.aaa.', 'abbba', 'ab.ba', 'abb..', '.aaa.'], { a: 0xc89060, b: 0xf0d0a0 }],
  'Sunburst Island': [['..b..', '.aba.', 'aabaa', '.aba.', '..b..'], { a: 0x5cb4dc, b: 0xc8ecf8 }],
  'Pinkan Island': [['.a.a.', 'ababa', 'abbba', '.aba.', '..a..'], { a: 0xf078a8, b: 0xfcc8dc }],
  'Grapefruit Islands': [['.aaa.', 'abcba', 'acbca', 'abcba', '.aaa.'], { a: 0xf08a3c, b: 0xffd0a0, c: 0xf86860 }],
  'Navel Island': [['..a..', 'a.b.a', '.bab.', 'a.b.a', '..a..'], { a: 0xa8ccec, b: 0x6090c8 }],
  'Trovita Island': [['....a', '..aba', '.aba.', 'aba..', 'aa...'], { a: 0x40a8a0, b: 0xa0e8d8 }],
  'Kumquat Island': [['.aaa.', 'aabaa', 'abbba', 'aabaa', '.a.a.'], { a: 0x88b040, b: 0xd8e890 }],
  'Shamouti Island': [['..b..', '.bbb.', 'aabaa', 'accca', '.aaa.'], { a: 0x5878d0, b: 0xb8c8f0, c: 0x90a8f0 }],
  'Pummelo Island': [['a.a.a', 'aaaaa', 'ababa', 'aaaaa', '.aaa.'], { a: 0xe8b828, b: 0xfff0a0 }],
}
export const SHELL_COUNT = Object.keys(SHELLS).length
export const SHELL_SIZE = 5
const NOT_FOUND = { a: 0x8a8a94, b: 0x70707c, c: 0x8a8a94 }
// An island's shell at x, y, in grey while it isn't found
export const shellStamp = (island, found, x, y) => stamp(x, y, SHELLS[island][0], found ? SHELLS[island][1] : NOT_FOUND)

// The necklace hanging in the box [x, y, w, h] with the islands' shells given, each a bead, spread
// evenly along the whole of its cord, so it grows from the left
const BEAD = ['.a.', 'aba', '.a.']
const CORD = 0xe8d8b0
const CORD_STEPS = 400
export function necklaceStamps(islands, [left, top, width, sag]) {
  if (islands.length === 0) return []
  const points = Array.from({ length: CORD_STEPS + 1 }, (_, k) => [left + (k / CORD_STEPS) * width, top + sag * (1 - ((2 * k) / CORD_STEPS - 1) ** 2)])
  const lengths = [0]
  for (let k = 1; k <= CORD_STEPS; k++) lengths.push(lengths[k - 1] + Math.hypot(points[k][0] - points[k - 1][0], points[k][1] - points[k - 1][1]))
  const along = (share) => points[lengths.findIndex((length) => length >= share * lengths[CORD_STEPS])]
  const beads = islands.map((island, i) => {
    const [x, y] = along((i + 0.5) / SHELL_COUNT)
    const { a, b } = SHELLS[island][1]
    return stamp(Math.round(x) - 1, Math.round(y), BEAD, { a, b })
  })
  const cord = new Map(points.map(([x, y]) => [Math.round(x) + ',' + Math.round(y), [Math.round(x), Math.round(y)]]))
  return [...beads, ...[...cord.values()].map(([x, y]) => stamp(x, y, ['c'], { c: CORD }))]
}
