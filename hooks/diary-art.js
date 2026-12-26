import { stamp } from './art.js'
import { dexKey } from './dex.js'
import { lightOf } from './festive.js'
import { SPRITES } from './frames.js'
import { COLORS } from './sprites.js'
import { stampsSvg } from './svg.js'
import { MON_TYPES } from './types.js'

// The mon's drawings in its diary, from 1.6.0: itself and a mon of the day in crayon, on a scribbled
// ground under a sun or a moon, and the print it signs with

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

// A mon in crayon: its outline and its darkest parts in one dark crayon, '!', each other color laid
// on in slanted strokes with the paper showing between them, a few rows a pixel off, as a paw shakes
const SHAKE = [0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 1, 1]
const DARK = 0.2
const drawn = new Map()
export function crayon(name) {
  if (!drawn.has(name)) {
    const { rows } = SPRITES[name].variants.default.idle[0]
    const colors = COLORS[name].default
    const main = mainColorOf(name)
    const filled = (x, y) => rows[y]?.[x] !== undefined && rows[y][x] !== '.'
    const edge = (x, y) => !filled(x - 1, y) || !filled(x + 1, y) || !filled(x, y - 1) || !filled(x, y + 1)
    const strokes = (row, y) => [...row].map((ink, x) => (ink === '.' ? '.' : edge(x, y) || lightOf(colors[ink] ?? 0) < DARK ? '!' : (x + y) % 4 === 0 ? '.' : ink)).join('')
    drawn.set(name, {
      rows: rows.map((row, y) => '.'.repeat(SHAKE[y % SHAKE.length]) + strokes(row, y)),
      inks: { ...Object.fromEntries(Object.entries(colors).map(([ink, color]) => [ink, each(color, (part) => part * 0.8 + 55)])), '!': each(main, (part) => part * (lightOf(main) > 0.6 ? 0.45 : 0.6)) },
      width: SPRITES[name].width + 1,
    })
  }
  return drawn.get(name)
}

// The sky over a drawing and the ground under it by a place's kind, in crayon too
const SUN = ['s...s...s', '.s..s..s.', '...sss...', '..sssss..', 'sssssssss', '..sssss..', '...sss...', '.s..s..s.', 's...s...s']
const MOON = ['..mmm', '.mm..', 'mm...', 'mm...', '.mm..', '..mmm']
const SKY = { s: 0xf0b020, m: 0x8a84c0 }
const GROUNDS = { grass: 0x6aa04a, forest: 0x3f7a3a, cave: 0x8a7a6a, haunted: 0x7a6a9a, water: 0x5a9ad0, beach: 0xd8b060 }
const ZIGZAG = ['g...', '.g.g', '..g.']
const PICTURE_WIDTH = 148
const PICTURE_LEAST = 34
const [LEFT, BETWEEN, SKY_ROOM, UNDER] = [12, 10, 16, 5]

// A page's drawing: the mons side by side, those whose picture is held, as { svg, size } in pixels
export function drawingOf(mons, { night, kind }) {
  const parts = mons.map(dexKey).filter((name) => Object.hasOwn(SPRITES, name)).map(crayon)
  const height = Math.max(PICTURE_LEAST, ...parts.map((part) => part.rows.length + UNDER + 3))
  const spots = parts.map((_, i) => LEFT + parts.slice(0, i).reduce((sum, part) => sum + part.width + BETWEEN, 0))
  const ground = ZIGZAG.map((row) => row.repeat(PICTURE_WIDTH / 4))
  const stamps = [
    ...parts.map((part, i) => stamp(spots[i], height - UNDER - part.rows.length, part.rows, part.inks)),
    stamp(PICTURE_WIDTH - SKY_ROOM, 2, night ? MOON : SUN, SKY),
    stamp(0, height - UNDER + 1, ground, { g: GROUNDS[kind] ?? GROUNDS.grass }),
  ]
  return { svg: stampsSvg(stamps, PICTURE_WIDTH, height), size: [PICTURE_WIDTH, height] }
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
