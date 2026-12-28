// The scenery of today's place, at the back of the band behind everything else: tufts of
// grass, the trees of a forest, a cave's rocks hanging from its roof, the waves of the sea, or an
// island's beach, from 1.5.0: sand with a palm, shells, and a starfish, sloping into the waves.
// From 1.6.2 also Danny's snowy slope, falling to the right, with peaks far behind.
// It never moves, so it's made once for a band's size and kept as a single stamp.

import { APRICORN_INKS } from './apricorns.js'
import { INKS, stamp } from './art.js'
import { scenePlace } from './past-art.js'
import { S } from './state.js'
import { skyOf } from './weather.js'

const TUFT = ['g.g', '.g.']
const TREE = ['..t..', '.ttt.', 'ttttt', '.ttt.', 'ttttt', '..b..']
const ROOF_ROCK = ['rrr', '.r.']
const PEBBLE = ['.r', 'rr']
const WAVE = ['.ww.', 'w..w']
// An Apricorn tree, its fruit in its color, one in the scenery of a Johto place that has one
const APRICORN_TREE = ['..aaa..', '.aafaa.', 'aaaaafa', 'afaaaaa', '.aaafa.', '..aaa..', '...k...', '...k...']
const APRICORN_TREE_AT = 0.6
const APRICORN_TREE_INKS = { dark: { a: 0x2f6a3a, k: 0x6a4a30 }, light: { a: 0x6aa874, k: 0xa08060 } }

// Each kind's art: the pieces, each with its row, from the top or from the ground, and how
// far apart they stand
const KINDS = {
  grass: [{ art: TUFT, ground: true, every: 13 }],
  forest: [{ art: TREE, ground: true, every: 31 }, { art: TUFT, ground: true, every: 17, from: 9 }],
  cave: [{ art: ROOF_ROCK, ground: false, every: 19 }, { art: PEBBLE, ground: true, every: 23, from: 7 }],
  haunted: [{ art: ROOF_ROCK, ground: false, every: 19 }, { art: PEBBLE, ground: true, every: 23, from: 7 }],
  water: [{ art: WAVE, ground: true, every: 9 }],
}

// Muted, so the mons stay what the eye goes to, by the theme
const COLORS = {
  dark: {
    grass: { g: 0x3f7a45 },
    forest: { t: 0x2c5a34, b: 0x6a4a30, g: 0x3f7a45 },
    cave: { r: 0x5a5a68 },
    haunted: { r: 0x6a4a8a },
    water: { w: 0x3a6ab0 },
    beach: { s: 0x6e6244, d: 0x5a5038, w: 0x3a6ab0, f: 0x6a8ac0, t: 0x6a4a30, p: 0x2c5a34, h: 0xa07a7a, a: 0xa8703a },
    snow: { w: 0xdfe8f2, i: 0xa8c8e4, m: 0x4c4852, n: 0x8a8e9c },
  },
  light: {
    grass: { g: 0x8cc890 },
    forest: { t: 0x7ab080, b: 0xa08060, g: 0x8cc890 },
    cave: { r: 0xb0b0bc },
    haunted: { r: 0xb49ad4 },
    water: { w: 0x8ab0e0 },
    beach: { s: 0xe8d8a8, d: 0xd0bc88, w: 0x8ab0e0, f: 0xb0c8ea, t: 0xa08060, p: 0x7ab080, h: 0xe0b0b0, a: 0xe0a060 },
    snow: { w: 0xd2e0ee, i: 0xa8c4e0, m: 0xd0c8cc, n: 0xe2e6ee },
  },
}

// An island's beach: sand two pixels deep to the shore, SHORE_AT of the way across, sloping a pixel
// down every SLOPE_EVERY columns into the sea, foam along its edge and waves beyond; a palm, a
// shell, and a starfish on the sand
export const SHORE_AT = 0.62
const SLOPE_EVERY = 6
const PALM = ['pp.p..pp', '.ppppp..', 'pp.pp.pp', 'p..t...p', '...t....', '...t....', '....t...', '....t...', '....t...', '...ttt..']
const SHELL = ['.h.', 'hhh']
const STAR = ['.a.', 'aaa', 'a.a']
const put = (rows, x, y, c) => {
  if (y >= 0 && y < rows.length && x >= 0 && x < rows[y].length) rows[y][x] = c
}
const art = (rows, x0, y0, lines) => lines.forEach((line, dy) => [...line].forEach((c, dx) => c !== '.' && put(rows, x0 + dx, y0 + dy, c)))
function drawBeach(rows, margin, columns, pixels) {
  const shore = margin + Math.floor(columns * SHORE_AT)
  const width = margin + columns
  const sandTop = (x) => pixels - 2 + Math.max(0, Math.floor((x - shore) / SLOPE_EVERY))
  for (let x = 0; x < width; x++) for (let y = sandTop(x); y < pixels; y++) put(rows, x, y, (x * 7 + y * 3) % 11 === 0 ? 'd' : 's')
  for (let x = shore; x < width; x += 5) put(rows, x, sandTop(x) - 1, 'f')
  for (let n = 0, x = shore + 4; x + 4 < width; n++, x += 9) art(rows, x + (n % 2) * 2, pixels - 4 - (n % 3), WAVE)
  art(rows, margin + 4, pixels - 2 - PALM.length, PALM)
  art(rows, Math.max(margin + 12, margin + Math.floor(columns * 0.2)), pixels - 2 - SHELL.length, SHELL)
  art(rows, margin + Math.floor(columns * 0.45), pixels - 2 - STAR.length, STAR)
}

// Danny's slope: its snow falling a pixel every SNOW_EVERY columns to the right, SNOW_LOW pixels deep at
// the right end, up to SNOW_RISE higher, and level left of there, as the backdrop left of the scene, its
// whole width level, carries it on; behind it whole peaks, snow on their tops
const SNOW_LOW = 3
const SNOW_RISE = 9
const SNOW_EVERY = 11
const PEAK_HALF = 19
const PEAK_EVERY = 44
export const snowTop = (x, columns, pixels) => pixels - SNOW_LOW - Math.min(SNOW_RISE, Math.floor((columns - 1 - x) / SNOW_EVERY))
function drawSlope(rows, margin, columns, pixels, level) {
  const width = margin + columns
  const topAt = (x) => (level ? pixels - SNOW_LOW - SNOW_RISE : snowTop(x - margin, columns, pixels))
  for (let peak = width - PEAK_HALF - 6; peak - PEAK_HALF >= 0; peak -= PEAK_EVERY) {
    const foot = topAt(peak + PEAK_HALF)
    const top = foot - Math.min(PEAK_HALF, foot - 6)
    for (let y = top; y < foot; y++) for (let x = peak - (y - top); x <= peak + (y - top); x++) put(rows, x, y, y < top + 4 ? 'n' : 'm')
  }
  for (let x = 0; x < width; x++) for (let y = topAt(x); y < pixels; y++) put(rows, x, y, (x * 7 + y * 5) % 23 === 0 ? 'i' : 'w')
}

// A place's mood in its sky, drawn over its scenery: snow drifting down at Seafoam, embers
// rising at Cinnabar, and sparks flashing at the Power Plant. A night mood darkens the sky
// itself, its stars and moon out all day, as scene.js draws it. Each kind every few columns,
// moving a pixel at most every MOOD_STEP_TICKS, made as one stamp a step.
const MOOD_STEP_TICKS = 8
const MOODS = {
  snow: { every: 5, color: { dark: 0xf4f8ff, light: 0x8aa0c0 } },
  embers: { every: 7, color: { dark: 0xf08a2a, light: 0xd8601a } },
  sparks: { every: 9, color: { dark: 0xffd54f, light: 0xe0a000 } },
}
const SPARK = ['m.m', '.m.', 'm.m']
// The last few made, the lead's strip and each buddy's row asking with their own sizes
const MADE_KEPT = 8
const kept = (made, key, make) => {
  if (!made.has(key)) {
    if (made.size >= MADE_KEPT) made.clear()
    made.set(key, make())
  }
  return made.get(key)
}
const moodsMade = new Map()
export function moodStamps(mood, columns, pixels, tick) {
  const kind = MOODS[mood]
  if (!kind) return []
  const step = Math.floor(tick / MOOD_STEP_TICKS)
  const theme = S.ink === INKS.light ? 'light' : 'dark'
  const key = mood + '|' + columns + '|' + pixels + '|' + theme + '|' + step
  return kept(moodsMade, key, () => moodOf(kind, mood, columns, pixels, step, theme))
}
function moodOf(kind, mood, columns, pixels, step, theme) {
  const rows = Array.from({ length: pixels }, () => Array(columns + 2).fill('.'))
  const put = (x, y, art) => art.forEach((line, dy) => [...line].forEach((c, dx) => c !== '.' && rows[y + dy]?.[x + dx] !== undefined && (rows[y + dy][x + dx] = c)))
  for (let x = 2; x < columns; x += kind.every) {
    if (mood === 'snow') put(x + ((Math.floor(step / 2) + x) % 2), ((step + x * 7) % (pixels + 2)) - 2, ['m'])
    else if (mood === 'embers') put(x, pixels - 1 - ((step + x * 5) % pixels), ['m'])
    else if ((step + x) % 6 === 0) put(x, (x * 3) % Math.max(1, pixels - 4), SPARK)
  }
  return [stamp(0, 0, rows.map((row) => row.join('')), { m: kind.color[theme] })]
}

// The sky of the hour, or night all day at a place whose mood is night
export const placeSky = (ms) => (scenePlace()?.mood === 'night' ? 'night' : skyOf(ms))

// A piece's column, nudged a little in turn, so a row of them doesn't look ruled
const NUDGES = [0, 3, -2, 4, -1, 2]

// The scenery for a kind of place, with the Apricorn tree of the color given or none, as one stamp
// over a band columns wide and pixels tall,
// and the margin left of it, the last few made kept for the next frames
const sceneriesMade = new Map()
export function sceneryStamp({ kind, tree = null }, margin, columns, pixels) {
  const theme = S.ink === INKS.light ? 'light' : 'dark'
  const key = kind + '|' + margin + '|' + columns + '|' + pixels + '|' + theme + '|' + tree
  return kept(sceneriesMade, key, () => sceneryOf({ kind, tree }, margin, columns, pixels, theme))
}
function sceneryOf({ kind, tree: apricorn }, margin, columns, pixels, theme) {
  const width = margin + columns
  const rows = Array.from({ length: pixels }, () => Array(width).fill('.'))
  for (const piece of KINDS[kind] ?? []) {
    const top = piece.ground ? pixels - piece.art.length : 0
    for (let n = 0; ; n++) {
      const x = (piece.from ?? 2) + n * piece.every + NUDGES[n % NUDGES.length]
      if (x + piece.art[0].length > width) break
      piece.art.forEach((line, dy) => {
        for (let dx = 0; dx < line.length; dx++) if (line[dx] !== '.' && top + dy >= 0) rows[top + dy][x + dx] = line[dx]
      })
    }
  }
  if (kind === 'beach') drawBeach(rows, margin, columns, pixels)
  if (kind === 'snow' || kind === 'snowtop') drawSlope(rows, margin, columns, pixels, kind === 'snowtop')
  if (apricorn) {
    const x = margin + Math.floor(columns * APRICORN_TREE_AT)
    const top = pixels - APRICORN_TREE.length
    APRICORN_TREE.forEach((line, dy) => [...line].forEach((c, dx) => {
      if (c !== '.' && top + dy >= 0 && x + dx < width) rows[top + dy][x + dx] = c
    }))
  }
  const fruit = apricorn ? { ...APRICORN_TREE_INKS[theme], f: APRICORN_INKS[apricorn][0] } : {}
  return stamp(-margin, 0, rows.map((row) => row.join('')), { ...(COLORS[theme][kind === 'snowtop' ? 'snow' : kind] ?? {}), ...fruit })
}
