// The scenery of today's place, at the back of the band behind everything else: tufts of
// grass, the trees of a forest, a cave's rocks hanging from its roof, or the waves of the sea.
// It never moves, so it's made once for a band's size and kept as a single stamp.

import { INKS, stamp } from './art.js'
import { S } from './state.js'

const TUFT = ['g.g', '.g.']
const TREE = ['..t..', '.ttt.', 'ttttt', '.ttt.', 'ttttt', '..b..']
const ROOF_ROCK = ['rrr', '.r.']
const PEBBLE = ['.r', 'rr']
const WAVE = ['.ww.', 'w..w']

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

// A piece's column, nudged a little in turn, so a row of them doesn't look ruled
const NUDGES = [0, 3, -2, 4, -1, 2]

// The scenery for a kind of place as one stamp over a band columns wide and pixels tall,
// and the margin left of it, the last made kept for the next frame
let made = { key: null, stamp: null }
export function sceneryStamp(kind, margin, columns, pixels) {
  const theme = S.ink === INKS.light ? 'light' : 'dark'
  const key = kind + '|' + margin + '|' + columns + '|' + pixels + '|' + theme
  if (made.key === key) return made.stamp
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
  made = { key, stamp: stamp(-margin, 0, rows.map((row) => row.join('')), COLORS[theme][kind] ?? {}) }
  return made.stamp
}
