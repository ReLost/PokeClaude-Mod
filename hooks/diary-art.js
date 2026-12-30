import { stamp } from './art.js'
import { dexKey } from './dex.js'
import { lightOf } from './festive.js'
import { SPRITES } from './frames.js'
import { pinkColors } from './pink.js'
import { COLORS } from './sprites.js'
import { stampsSvg } from './svg.js'
import { MON_TYPES } from './types.js'

// The mon's drawings in its diary, from 1.6.0: itself and a mon of the day in crayon, on a scribbled
// ground under a sun or a moon, in a hand that grows with your time together, and the print it signs
// with

// A color's red, green and blue each changed by change, as a color again
const each = (color, change) => [16, 8, 0].reduce((sum, bits) => sum * 256 + Math.min(255, Math.round(change((color >> bits) & 255))), 0)
const strong = (color) => {
  const parts = [16, 8, 0].map((bits) => (color >> bits) & 255)
  return Math.max(...parts) - Math.min(...parts)
}

// The color a mon is mostly of, a lively one counting for more than a grey
const PLAIN = 12
const mainColors = new Map()
function mainColorOf(name) {
  if (!mainColors.has(name)) {
    const colors = COLORS[name].default
    const counts = {}
    for (const ink of SPRITES[name].variants.default.idle[0].rows.join('')) if (ink !== '.') counts[ink] = (counts[ink] ?? 0) + strong(colors[ink] ?? 0) + PLAIN
    mainColors.set(name, colors[Object.entries(counts).toSorted((a, b) => b[1] - a[1])[0][0]] ?? 0)
  }
  return mainColors.get(name)
}

// How a mon draws, its hand growing with the hours at your side as its ribbons do, from 1.6.1: a
// scribble in one crayon, crayon strokes as a paw shakes, steady ones closer together, and at last
// its colors laid on in full. gap is how far apart the paper shows between strokes, 0 for never, and
// wash how a color pales.
const HANDS = [
  { scribble: true },
  { gap: 4, shakes: true, wash: (part) => part * 0.8 + 55 },
  { gap: 8, wash: (part) => part * 0.88 + 30 },
  { gap: 0, wash: (part) => part },
]
export const HAND_BEST = HANDS.length - 1
export const HAND_FIRST = 1

// A mon in crayon: its outline and its darkest parts in one dark crayon, '!', each other color laid
// on in slanted strokes with the paper showing between them, a few rows a pixel off, as a paw shakes.
// Scribbled, it is its outline, gone over twice here and there, and its small marks, as its eyes, with
// a few loose strokes, '~', inside.
const SHAKE = [0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 1, 1]
const WOBBLE = [0, 0, 1, 1, 1, 2, 2, 2, 1, 1]
const DARK = 0.2
const SMALL_MARK = 0.07
const drawn = new Map()
export function crayon(name, hand = HAND_FIRST) {
  const key = name + ':' + hand
  if (!drawn.has(key)) {
    const main = mainColorOf(name)
    const dark = each(main, (part) => part * (lightOf(main) > 0.6 ? 0.45 : 0.6))
    drawn.set(key, HANDS[hand].scribble ? scribbled(name, dark) : colored(name, dark, HANDS[hand]))
  }
  return drawn.get(key)
}

// Whether a spot of a picture is on its outline
const outlineOf = (rows) => {
  const filled = (x, y) => rows[y]?.[x] !== undefined && rows[y][x] !== '.'
  return (x, y) => !filled(x - 1, y) || !filled(x + 1, y) || !filled(x, y - 1) || !filled(x, y + 1)
}

function colored(name, dark, { gap, shakes, wash }) {
  const { rows } = SPRITES[name].variants.default.idle[0]
  const colors = COLORS[name].default
  const edge = outlineOf(rows)
  const strokes = (row, y) => [...row].map((ink, x) => (ink === '.' ? '.' : edge(x, y) || lightOf(colors[ink] ?? 0) < DARK ? '!' : gap > 0 && (x + y) % gap === 0 ? '.' : ink)).join('')
  return {
    rows: rows.map((row, y) => '.'.repeat(shakes ? SHAKE[y % SHAKE.length] : 0) + strokes(row, y)),
    inks: { ...Object.fromEntries(Object.entries(colors).map(([ink, color]) => [ink, each(color, wash)])), '!': dark },
    width: SPRITES[name].width + 1,
  }
}

function scribbled(name, dark) {
  const { rows } = SPRITES[name].variants.default.idle[0]
  const edge = outlineOf(rows)
  const inks = [...rows.join('')].filter((ink) => ink !== '.')
  const count = {}
  for (const ink of inks) count[ink] = (count[ink] ?? 0) + 1
  const mark = (ink, x, y) => (ink === '.' ? '.' : edge(x, y) || count[ink] < inks.length * SMALL_MARK ? '!' : (x + 2 * y) % 7 === 0 ? '~' : '.')
  const twice = (row, y) => row.replace(/!(?=[.~]|$)/g, (one, x) => ((x * 7 + y * 3) % 5 === 0 ? '!!' : one)).slice(0, SPRITES[name].width + 1)
  return {
    rows: rows.map((row, y) => '.'.repeat(WOBBLE[y % WOBBLE.length]) + twice([...row].map((ink, x) => mark(ink, x, y)).join(''), y)),
    inks: { '!': dark, '~': each(dark, (part) => part * 0.6 + 100) },
    width: SPRITES[name].width + 3,
  }
}

// The sky over a drawing and the ground under it by a place's kind, in crayon too, and by a scribble
// both in its one pencil
const SUN = ['s...s...s', '.s..s..s.', '...sss...', '..sssss..', 'sssssssss', '..sssss..', '...sss...', '.s..s..s.', 's...s...s']
const MOON = ['..mmm', '.mm..', 'mm...', 'mm...', '.mm..', '..mmm']
const SKY = { s: 0xf0b020, m: 0x8a84c0 }
const PENCIL = 0x8a7a6a
const GROUNDS = { grass: 0x6aa04a, forest: 0x3f7a3a, cave: 0x8a7a6a, haunted: 0x7a6a9a, water: 0x5a9ad0, beach: 0xd8b060 }
const ZIGZAG = ['g...', '.g.g', '..g.']
const LOOSE = ['g..gg...g..gg.g.', '.gg..ggg.gg..g.g']
const PICTURE_WIDTH = 148
const PICTURE_LEAST = 34
const [LEFT, BETWEEN, SKY_ROOM, UNDER] = [12, 10, 16, 5]

// What a steady hand has time for on the ground beside the mons, and the best of friends your desk,
// with the work of the day on its screen and a mug steaming, and a heart
const TUFT = ['f...f', '.f.f.', '..f..']
const FLOWER = ['.p.', 'pyp', '.p.', '.f.']
const HEART = ['.h.h.', 'hhhhh', 'hhhhh', '.hhh.', '..h..']
const DESK = [
  '..kkkkkkkkkkkkkk.......',
  '..kccccccccccccck......',
  '..kcwwwwwccccccck......',
  '..kccccccccccccck......',
  '..kcwwwccyyyccck.......',
  '..kccccccccccccck......',
  '..kcwwwwwwwccccck.s....',
  '..kkkkkkkkkkkkkkk..s...',
  '.......kkk.....s..s....',
  '.....kkkkkkk...rrrr....',
  '...............rrrrr...',
  'bbbbbbbbbbbbbbbrrrrbbbb',
  'bBBBBBBBBBBBBBBBBBBBBBb',
  'bbbbbbbbbbbbbbbbbbbbbbb',
  ...Array(5).fill('.bb.................bb.'),
]
const DESK_INKS = { k: 0x4a4450, c: 0x9fd0e8, w: 0xffffff, y: 0xf0b020, s: 0xb8a898, r: 0xd86a5a, b: 0x8a5a34, B: 0xb8824e }
const [DESK_ROOM, HEART_ROOM, DESK_LEAST] = [DESK[0].length + 3, 8, 40]

// The ground's little things after the mons, up to where the desk or the paper's edge is
const flowersOf = (from, to, floor, green) =>
  [from + 8, from + 18, from + 26]
    .filter((x) => x + TUFT[0].length <= to)
    .map((x, i) => (i === 1 ? stamp(x, floor - TUFT.length, TUFT, { f: green }) : stamp(x, floor - FLOWER.length, FLOWER, { p: i === 0 ? 0xe06a7a : 0x7a8ae0, y: 0xf0c040, f: green })))

// A page's drawing by its writer's hand: the mons side by side, those whose picture is held, as
// { svg, size } in pixels, the paper wider where the desk wouldn't fit beside them; the mons pink on a
// page of Pinkan Island's
export function drawingOf(mons, { night, kind, pink = false, hand = HAND_FIRST }) {
  const drawnIn = (part) => (pink ? { ...part, inks: pinkColors(part.inks) } : part)
  const parts = mons.map(dexKey).filter((name) => Object.hasOwn(SPRITES, name)).map((name) => drawnIn(crayon(name, hand)))
  const best = hand === HAND_BEST
  const spots = parts.map((_, i) => LEFT + parts.slice(0, i).reduce((sum, part) => sum + part.width + BETWEEN, 0))
  const end = parts.length > 0 ? spots.at(-1) + parts.at(-1).width : LEFT
  const width = best ? Math.max(PICTURE_WIDTH, Math.ceil((end + HEART_ROOM + DESK_ROOM) / 4) * 4) : PICTURE_WIDTH
  const height = Math.max(best ? DESK_LEAST : PICTURE_LEAST, ...parts.map((part) => part.rows.length + UNDER + 3))
  const floor = height - UNDER
  const loose = HANDS[hand].scribble === true
  const green = loose ? PENCIL : GROUNDS[kind] ?? GROUNDS.grass
  const ground = loose ? LOOSE.map((row) => row.repeat(Math.ceil(width / row.length)).slice(0, width)) : ZIGZAG.map((row) => row.repeat(width / 4))
  const stamps = [
    ...parts.map((part, i) => stamp(spots[i], floor - part.rows.length, part.rows, part.inks)),
    stamp(width - (best ? SUN[0].length : SKY_ROOM), 2, night ? MOON : SUN, loose ? { s: PENCIL, m: PENCIL } : SKY),
    ...(best ? [stamp(width - DESK_ROOM, floor - DESK.length, DESK, DESK_INKS), stamp(end + 1, Math.max(1, floor - 30), HEART, { h: 0xe0607a })] : []),
    ...(hand > HAND_FIRST ? flowersOf(end, best ? width - DESK_ROOM : width, floor + 1, green) : []),
    stamp(0, floor + 1, ground, { g: green }),
  ]
  return { svg: stampsSvg(stamps, width, height), size: [width, height] }
}

// The print a mon signs with, by its type, in the dark crayon of its outline, seen on paper for a
// pale mon too
const PRINTS = {
  paw: ['.x.x.', 'x.x.x', '.....', '.xxx.', 'xxxxx', '.x.x.'],
  bird: ['..x..', '..x..', 'x.x.x', '.xxx.', '..x..', '..x..'],
  claw: ['x.x.x', 'x.x.x', '.....', '.xxx.', '.xxx.', '..x..'],
  ghost: ['.xxx.', 'xxxxx', 'x.x.x', 'xxxxx', 'xxxxx', 'x.x.x'],
  splash: ['..x..', '.x.x.', '..x..', 'x...x', '.x.x.', 'x...x'],
  bolt: ['..xx.', '.xx..', 'xxxx.', '..xx.', '.xx..', '.x...'],
  leaf: ['...xx', '.xxxx', 'xxxx.', 'xxx..', '.x...', 'x....'],
}
const TYPE_PRINTS = { Ghost: 'ghost', Flying: 'bird', Water: 'splash', Grass: 'leaf', Fire: 'claw', Dragon: 'claw', Ground: 'claw', Rock: 'claw', Steel: 'claw', Ice: 'claw', Electric: 'bolt', Bug: 'leaf', Poison: 'splash' }
// A flying mon signs with a bird's foot, but one that is a dragon, a fish, or a bug first
const BIRD_TYPES = ['Normal', 'Fire', 'Ice', 'Electric', 'Psychic', 'Flying', 'Rock', 'Steel']
export const PRINT_SIZE = [5, 6]
export function printSvg(mon) {
  const name = dexKey(mon)
  const types = MON_TYPES[name] ?? []
  const print = TYPE_PRINTS[types.includes('Flying') && BIRD_TYPES.includes(types[0]) ? 'Flying' : types[0]] ?? 'paw'
  return stampsSvg([stamp(0, 0, PRINTS[print], { x: Object.hasOwn(SPRITES, name) ? crayon(name).inks['!'] : 0x8a7864 })], ...PRINT_SIZE)
}
