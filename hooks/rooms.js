// What the rooms drawn as tabs share, Professor Oak's Lab and your room in Pallet Town: a room seen
// from above and in front, ROOM_SIZE pixels, its back wall, side walls going in, and floor, each in
// one of the looks of WALL_INKS and FLOOR_INKS;
// the window's sky by the hour and the weather; a mon's sprite shrunk to fit; a sleeper's Zs; the
// PC's screen; the light over the room at dusk, dawn, and night; and the layers kept once made.

import { BIG_Z, SMALL_Z, stamp } from './art.js'
import { SPRITES } from './frames.js'
import { COLORS } from './sprites.js'

export const ROOM_SIZE = [160, 96]
const [W, H] = ROOM_SIZE
export const WALL_BOTTOM = 40
const SIDE = 14

// The hours the rooms' sleepers sleep, you in your bed and Professor Oak at his desk: from midnight
// till six
export const SLEEP_HOURS = [0, 6]
export const asleepAt = (hour) => hour >= SLEEP_HOURS[0] && hour < SLEEP_HOURS[1]

// A block of one ink, w by h
export const block = (w, h, ink) => Array.from({ length: h }, () => ink.repeat(w))
// The walls' looks: the wall W, its baseboard w, the side walls v, and a wallpaper's pattern P
// and h; the floors': the floor F and its seams or pattern f
export const WALL_INKS = {
  cream: { W: 0xe8dcc0, w: 0xd4c4a0, v: 0xd0bf98 },
  blue: { W: 0xc4d8ec, w: 0x9cb4d0, v: 0xb0c6de },
  mint: { W: 0xc8e4d0, w: 0xa0c4ac, v: 0xb4d4be },
  peach: { W: 0xf2d4bc, w: 0xd8b294, v: 0xe2c0a6 },
  lilac: { W: 0xdcd0ea, w: 0xb8aad0, v: 0xcabedc },
  stripes: { W: 0xf2efe6, w: 0x7a94b8, v: 0xd8dce6, P: 0x9cb8d8 },
  dots: { W: 0x34407a, w: 0x242c58, v: 0x2c3668, P: 0xf0e090 },
  balls: { W: 0xcfe0f0, w: 0x8aa4c4, v: 0xb8cce0, P: 0xd85050, h: 0x404048 },
}
export const FLOOR_INKS = {
  dark: { F: 0xb08050, f: 0x906838 },
  light: { F: 0xdcb47c, f: 0xbc945c },
  sand: { F: 0xccbc9c, f: 0xbeae8e },
  navy: { F: 0x6c84b0, f: 0x6078a4 },
  pink: { F: 0xdca4b4, f: 0xd098a8 },
  tiles: { F: 0xf0f0e8, f: 0x9cc0dc },
  tatami: { F: 0xd2ca8c, f: 0x5a6a3a },
}

export const ROOM_INKS = {
  ...WALL_INKS.cream,
  ...FLOOR_INKS.dark,
  K: 0x2a2a2a, R: 0xe03030, '1': 0xffffff,
  B: 0x7a4e2a, b: 0x5a3a20, T: 0xa0703a, t: 0x7a522a, G: 0xa8d8f0, g: 0xd8eef8,
  M: 0x3a3a48, S: 0x203040, L: 0x60d080, l: 0x40a060, C: 0x8a94a4, c: 0x6a3a1a, V: 0x7a8698,
  r: 0xc04848, y: 0xe0b040, n: 0x4878c0, p: 0x8a58a8, o: 0x58a058, k: 0xc89858, a: 0x5aa0d8, d: 0x6b4a2a,
}

// The wallpapers as the back wall shows them, facing you, and as the side walls do, seen from an
// angle, narrower across: the stripes' width and every how many pixels, the stars' columns, and a
// Poké Ball every step pixels, every other row of them half along
const PAPERS = {
  back: { stripe: [3, 8], stars: 9, ball: ['.PPP.', 'PPPPP', 'hhhhh', '11111', '.111.'], step: [12, 12] },
  side: { stripe: [2, 5], stars: 5, ball: ['.P.', 'PPP', 'hhh', '111', '.1.'], step: [7, 12] },
}
// The wall's ink at a spot of it, on the back wall or a side one: plain, or a wallpaper's stripes,
// stars, or Poké Balls
function wallAt(wall, x, y, face) {
  const paper = PAPERS[face]
  if (wall === 'stripes') return x % paper.stripe[1] < paper.stripe[0] ? 'P' : 'W'
  if (wall === 'dots') return (y % 8 === 3 && x % paper.stars === Math.floor(paper.stars / 2)) || (y % 8 === 7 && x % paper.stars === 0) ? 'P' : 'W'
  if (wall !== 'balls') return 'W'
  const [across, down] = paper.step
  const row = Math.floor(y / down)
  const ink = paper.ball[(y % down) - 3]?.[((x + (row % 2) * Math.floor(across / 2)) % across) - 1]
  return ink && ink !== '.' ? ink : 'W'
}
// The floor's ink at a spot of it, y from the wall's foot: planks with a seam every 16 pixels, a
// carpet's weave in short dashes every 6 rows, checkered tiles, or tatami mats in their borders.
// The weave keeps to runs, as each lone pixel costs the tab's SVG, sent whole with every frame: a
// pixel here and there made the floor alone 20 KB, the dashes 3.5 KB
function floorAt(floor, x, y) {
  if (floor === 'dark' || floor === 'light') return y % 6 === 5 || (x + Math.floor(y / 6) * 7) % 16 === 0 ? 'f' : 'F'
  if (floor === 'tiles') return (Math.floor(x / 8) + Math.floor(y / 6)) % 2 ? 'f' : 'F'
  if (floor === 'tatami') return y % 12 === 11 || (x + (Math.floor(y / 12) % 2) * 12) % 24 === 0 ? 'f' : 'F'
  return y % 6 === 2 && (x + Math.floor(y / 6) * 5) % 12 < 6 ? 'f' : 'F'
}
// The walls and the floor: the back wall with its baseboard, the side walls going in at the floor's
// corners, in their shade with a wallpaper's pattern as the back wall's, and the floor, kept once
// made for each look
const rooms = new Map()
export function roomRows(wall, floor) {
  const key = wall + ' ' + floor
  if (!rooms.has(key)) {
    rooms.set(
      key,
      Array.from({ length: H }, (_, y) =>
        Array.from({ length: W }, (_, x) => {
          const side = y < WALL_BOTTOM ? SIDE : SIDE - (y - WALL_BOTTOM)
          if (x < side || x >= W - side) return wallAt(wall, x, y, 'side') === 'W' ? 'v' : wallAt(wall, x, y, 'side')
          if (y < WALL_BOTTOM - 1) return wallAt(wall, x, y, 'back')
          if (y === WALL_BOTTOM - 1) return 'w'
          return floorAt(floor, x, y - WALL_BOTTOM)
        }).join(''),
      ),
    )
  }
  return rooms.get(key)
}
// Professor Oak's: cream walls and dark planks
export const ROOM = roomRows('cream', 'dark')

// The window's sky by the hour: day, dawn, dusk, or night with its stars, and the moon where the
// room shows it; rain falling past it in streaks
export const SKIES = { day: [0xa8d8f0, 0xd8eef8], dawn: [0xf0b080, 0xf8d8b0], dusk: [0xd07070, 0xf0a080], night: [0x182040, 0x283060] }
export const WINDOW_SIZE = [28, 22]
// The night's stars, scattered over the four panes as they fall, clear of the frame and the moon
const STARS = new Set(['9,1', '2,8', '11,6', '6,9', '17,2', '24,4', '20,8', '15,6', '26,9', '3,14', '10,13', '6,18', '12,20', '18,15', '24,13', '21,19', '16,20', '26,17'])
export function windowRows({ sky, rain, moon }) {
  const [w, h] = WINDOW_SIZE
  return Array.from({ length: h }, (_, y) =>
    Array.from({ length: w }, (_, x) => {
      if (y === 0 || y === h - 1 || x === 0 || x === w - 1 || x === w / 2 || y === h / 2) return 'B'
      if (rain && (x + y * 2) % 7 === 0) return 'V'
      if (sky === 'night' && STARS.has(x + ',' + y)) return '1'
      if (sky === 'night' && moon && x >= 4 && x <= 6 && y >= 3 && y <= 5) return 'y'
      return y < 4 ? 'g' : 'G'
    }).join(''),
  )
}
export const windowInks = (sky) => ({ ...ROOM_INKS, G: SKIES[sky][0], g: SKIES[sky][1] })

// A mon's frame, its first idle one unless another is given, shrunk to fit most pixels across and
// down, every so many pixels kept; and how many rows under its feet a frame leaves empty
export function shrunk(name, variant, most, rows = SPRITES[name].variants[variant].idle[0].rows) {
  const by = Math.max(1, Math.ceil(Math.max(rows.length, rows[0].length) / most))
  return { rows: rows.filter((_, y) => y % by === 0).map((row) => [...row].filter((_, x) => x % by === 0).join('')), colors: COLORS[name][variant] }
}
export const lift = (rows) => rows.length - 1 - rows.findLastIndex((row) => /[^.]/.test(row))

// A mon's frame shrunk to most, cropped to the pixels it shows, flipped to face right when asked,
// as the dojo's sparring and Kurt's forge's helper draw it
export function monRows(name, variant, { flip, most }) {
  const { rows, colors } = shrunk(name, variant, most)
  const shown = rows.slice(0, rows.length - lift(rows))
  const columns = shown.flatMap((row) => [...row].flatMap((ink, x) => (ink === '.' ? [] : [x])))
  const [left, right] = [Math.min(...columns), Math.max(...columns)]
  const cropped = shown.map((row) => row.slice(left, right + 1))
  return { rows: flip ? cropped.map((row) => [...row].reverse().join('')) : cropped, colors }
}

// A sleeper's Zs, as a sleeping mon's: small and big in turn, drifting up and out, two at a time,
// coming round every 8 frames
export const Z_INKS = { z: 0x6a6ac0 }
export const zsOver = (x, y, frame) =>
  [0, 2].map((lag) => {
    const step = (frame + lag) % 4
    const glyph = Math.floor((frame + lag) / 4) % 2 === lag / 2 ? SMALL_Z : BIG_Z
    return stamp(x + step, y - step * 3 - glyph.length, glyph, Z_INKS)
  })

// A PC on a desk, its screen in two looks
export const MONITOR = (lit) => [
  'MMMMMMMMMMMMMM',
  ...Array.from({ length: 8 }, (_, y) => 'M' + (y % 2 === 0 ? (lit ? 'SLLLLLSLLLSS' : 'SlllSSSllSSS') : (lit ? 'SSLLLSSSLLLS' : 'SSSllSSlllSS')) + 'M'),
  'MMMMMMMMMMMMMM',
  '.....MMMM.....',
  '...MMMMMMMM...',
]

// The gyms' badges, each in its gym's color, and the League's cup
export const BADGE_INKS = [0x9a9aa2, 0x4aa0e0, 0xf0a030, 0x60c060, 0xe070b0, 0xd0b040, 0xe04030, 0x70a050]
export const BADGE = ['.x.', 'xxx', '.x.']
export const CUP = ['yyyyy', '.yyy.', '..y..', '.yyy.']

// A layer kept once made, under key in made, up to KEPT_MOST of them. Every made is kept track
// of, so all of them can be forgotten at once, as a room drawn with Unown's old letter is.
const KEPT_MOST = 200
const allMade = new Set()
export const forgetKept = () => allMade.forEach((made) => made.clear())
export function kept(made, key, make) {
  allMade.add(made)
  if (!made.has(key)) {
    if (made.size >= KEPT_MOST) made.clear()
    made.set(key, make())
  }
  return made.get(key)
}
// The light over a room at dusk, dawn, and night, as SVG, or null by day
const LIGHTS = { night: ['#0a1030', 0.38], dawn: ['#ff9a40', 0.12], dusk: ['#ff9a40', 0.12] }
export function lightSvg(sky) {
  const light = LIGHTS[sky]
  return light ? '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '"><rect width="' + W + '" height="' + H + '" fill="' + light[0] + '" opacity="' + light[1] + '"/></svg>' : null
}
