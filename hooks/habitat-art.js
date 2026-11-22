// The Pokédex's habitats drawn: a strip of the place's scenery under its name, as the band's
// scenery draws a place, and the color the habitat's mons are framed in. Each habitat's pieces
// stand along the strip, some on its ground and some hanging from its top, a few apart.

import { INKS, stamp } from './art.js'
import { stampsSvg } from './paint.js'
import { S } from './state.js'

// The strip's height in pixels: two lines of the desktop at PIXEL_PX each
export const BANNER_PIXELS = 8

const TUFT = ['g.g', '.g.']
const FLOWER = ['.f.', 'fyf', '.g.']
const TREE = ['..t..', '.ttt.', 'ttttt', '.ttt.', 'ttttt', '..b..']
const REED = ['r..', 'r.r', 'r.r', 'rrr']
const WAVE = ['.ww.', 'w..w']
const ROOF_ROCK = ['rrr', '.r.']
const PEBBLE = ['.r', 'rr']
const PEAK = ['...s...', '..sss..', '.mmsmm.', 'mmmmmmm', 'mmmmmmm']
const CACTUS = ['.c.', '.cc', 'cc.', '.c.']
const BOULDER = ['.rr.', 'rrrr']
const HOUSE = ['.hhh.', 'hhhhh', 'bwbwb', 'bbbbb']
const TOWER = ['bb', 'wb', 'bb', 'bw', 'bb', 'bb']
const LAMP = ['l', 'l', 'l', 'l']
const SPARKLE = ['.y.', 'yyy', '.y.']
const PINE = ['..n..', '.ntn.', '.ttt.', 'nttnt', '..b..']
const FLAKE = ['n.n', '.n.', 'n.n']
const CONE = ['...L...', '..mLm..', '.mmmmm.', 'mmmLmmm', 'mmmmmmm']
const STEAM = ['.s.', 's.s']

// Each habitat's pieces: their art, where they stand (the ground, the top, or a row), and how
// far apart, from where
const PIECES = {
  grassland: [{ art: TUFT, at: 'ground', every: 9 }, { art: FLOWER, at: 'ground', every: 23, from: 5 }],
  forest: [{ art: TREE, at: 'ground', every: 15 }, { art: TUFT, at: 'ground', every: 11, from: 7 }],
  'waters-edge': [{ art: WAVE, at: 'ground', every: 7 }, { art: REED, at: 'ground', every: 19, from: 4 }],
  sea: [{ art: WAVE, at: 'ground', every: 7 }, { art: WAVE, at: 2, every: 11, from: 5 }],
  cave: [{ art: ROOF_ROCK, at: 'top', every: 13 }, { art: PEBBLE, at: 'ground', every: 17, from: 6 }],
  mountain: [{ art: PEAK, at: 'ground', every: 21 }, { art: PEBBLE, at: 'ground', every: 13, from: 9 }],
  'rough-terrain': [{ art: CACTUS, at: 'ground', every: 19 }, { art: BOULDER, at: 'ground', every: 13, from: 7 }],
  urban: [{ art: HOUSE, at: 'ground', every: 17 }, { art: TOWER, at: 'ground', every: 23, from: 8 }, { art: LAMP, at: 'ground', every: 29, from: 13 }],
  rare: [{ art: SPARKLE, at: 1, every: 13 }, { art: SPARKLE, at: 4, every: 17, from: 7 }],
  // The Ranch's snow and volcano, which no habitat of the Pokédex has
  snow: [{ art: PINE, at: 'ground', every: 13 }, { art: FLAKE, at: 1, every: 11, from: 6 }],
  volcano: [{ art: CONE, at: 'ground', every: 21 }, { art: STEAM, at: 1, every: 21, from: 3 }],
}

// Muted, so the mons stay what the eye goes to, by the theme; frame is the habitat's own color
const COLORS = {
  dark: {
    grassland: { g: 0x3f7a45, f: 0xc06a8a, y: 0xd8b84a, frame: 0x5a9a5e },
    forest: { t: 0x2c5a34, b: 0x6a4a30, g: 0x3f7a45, frame: 0x3f7a45 },
    'waters-edge': { w: 0x3a6ab0, r: 0x6a8a3a, frame: 0x4a8a9a },
    sea: { w: 0x3a6ab0, frame: 0x3a6ab0 },
    cave: { r: 0x5a5a68, frame: 0x6a6a7a },
    mountain: { m: 0x6a6a7a, s: 0xd8dce8, r: 0x5a5a68, frame: 0x8a8a9a },
    'rough-terrain': { c: 0x5a8a3a, r: 0x9a7a4a, frame: 0xb08a5a },
    urban: { h: 0x9a4a3a, b: 0x6a6a7a, w: 0xd8b84a, l: 0x8a8a9a, frame: 0x9a6a5a },
    rare: { y: 0xd8b84a, frame: 0xd8b84a },
    snow: { n: 0xc8d0dc, t: 0x2c5a34, b: 0x6a4a30, frame: 0x8aa0b8 },
    volcano: { m: 0x4a3a3a, L: 0xd8602a, s: 0xa8a8b0, frame: 0xb0503a },
  },
  light: {
    grassland: { g: 0x8cc890, f: 0xe0a0b8, y: 0xe8cc70, frame: 0x6aa86e },
    forest: { t: 0x7ab080, b: 0xa08060, g: 0x8cc890, frame: 0x5a9a62 },
    'waters-edge': { w: 0x8ab0e0, r: 0xa0b878, frame: 0x6a9aaa },
    sea: { w: 0x8ab0e0, frame: 0x5a8ac0 },
    cave: { r: 0xb0b0bc, frame: 0x8a8a9a },
    mountain: { m: 0xa8a8b4, s: 0xf0f2f8, r: 0xb0b0bc, frame: 0x8a8a9a },
    'rough-terrain': { c: 0x8ab070, r: 0xc8a878, frame: 0xb08a5a },
    urban: { h: 0xc88070, b: 0xa8a8b4, w: 0xe8cc70, l: 0xa8a8b4, frame: 0xa87a6a },
    rare: { y: 0xe0b840, frame: 0xc8a030 },
    snow: { n: 0xffffff, t: 0x7ab080, b: 0xa08060, frame: 0x8aa0b8 },
    volcano: { m: 0x8a7a72, L: 0xe8702a, s: 0xe0e0e8, frame: 0xc0604a },
  },
}

const theme = () => (S.ink === INKS.light ? 'light' : 'dark')
const hexOf = (color) => '#' + color.toString(16).padStart(6, '0')

// The color a habitat's mons are framed in, for the theme
export const habitatColor = (key) => hexOf((COLORS[theme()][key] ?? COLORS[theme()].rare).frame)

// A piece's column, nudged a little in turn, so a row of them doesn't look ruled
const NUDGES = [0, 3, -2, 4, -1, 2]

// The strip under a habitat's name as SVG, width pixels wide, the last few made kept
const made = new Map()
const MADE_KEPT = 12
export function habitatBanner(key, width) {
  const id = key + '|' + width + '|' + theme()
  if (!made.has(id)) {
    if (made.size >= MADE_KEPT) made.clear()
    made.set(id, bannerOf(key, width))
  }
  return made.get(id)
}
function bannerOf(key, width) {
  return stampsSvg([habitatScenery(key, 0, width, BANNER_PIXELS)], width, BANNER_PIXELS)
}

// A habitat's scenery as one stamp width pixels wide and height tall, from column x: its pieces
// along the ground or from the top, in the theme's colors, as the strip and the Ranch's zones
// draw it, the last few made kept, as the Ranch asks for its zones on every frame
const sceneries = new Map()
export function habitatScenery(key, x, width, height) {
  const id = key + '|' + x + '|' + width + '|' + height + '|' + theme()
  if (!sceneries.has(id)) {
    if (sceneries.size >= MADE_KEPT) sceneries.clear()
    sceneries.set(id, sceneryOf(key, x, width, height))
  }
  return sceneries.get(id)
}
function sceneryOf(key, x, width, height) {
  const rows = Array.from({ length: height }, () => Array(width).fill('.'))
  for (const piece of PIECES[key] ?? []) {
    const top = piece.at === 'ground' ? height - piece.art.length : piece.at === 'top' ? 0 : piece.at
    for (let n = 0; ; n++) {
      const left = (piece.from ?? 2) + n * piece.every + NUDGES[n % NUDGES.length]
      if (left + piece.art[0].length > width) break
      piece.art.forEach((line, dy) => {
        for (let dx = 0; dx < line.length; dx++) if (line[dx] !== '.' && top + dy >= 0 && top + dy < height) rows[top + dy][left + dx] = line[dx]
      })
    }
  }
  const { frame, ...inks } = COLORS[theme()][key] ?? {}
  return stamp(x, 0, rows.map((row) => row.join('')), inks)
}
