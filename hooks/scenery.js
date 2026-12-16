// The scenery of today's place, at the back of the band behind everything else: tufts of
// grass, the trees of a forest, a cave's rocks hanging from its roof, or the waves of the sea.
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
  dark: { grass: { g: 0x3f7a45 }, forest: { t: 0x2c5a34, b: 0x6a4a30, g: 0x3f7a45 }, cave: { r: 0x5a5a68 }, haunted: { r: 0x6a4a8a }, water: { w: 0x3a6ab0 } },
  light: { grass: { g: 0x8cc890 }, forest: { t: 0x7ab080, b: 0xa08060, g: 0x8cc890 }, cave: { r: 0xb0b0bc }, haunted: { r: 0xb49ad4 }, water: { w: 0x8ab0e0 } },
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
  if (apricorn) {
    const x = margin + Math.floor(columns * APRICORN_TREE_AT)
    const top = pixels - APRICORN_TREE.length
    APRICORN_TREE.forEach((line, dy) => [...line].forEach((c, dx) => {
      if (c !== '.' && top + dy >= 0 && x + dx < width) rows[top + dy][x + dx] = c
    }))
  }
  const fruit = apricorn ? { ...APRICORN_TREE_INKS[theme], f: APRICORN_INKS[apricorn][0] } : {}
  return stamp(-margin, 0, rows.map((row) => row.join('')), { ...(COLORS[theme][kind] ?? {}), ...fruit })
}
