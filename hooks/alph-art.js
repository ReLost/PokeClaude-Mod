// A panel's puzzle drawn: its mon's picture cut in 3 by 3 tiles, the gap left blank; and the Ruins
// of Alph about Professor Elm's tab
import { PUZZLE_SIDE } from './alph.js'
import { SPRITES } from './frames.js'
import { bigNpcArt } from './npc-art.js'
import { stampsSvg } from './paint.js'
import { COLORS } from './sprites.js'
import { letterSprite } from './unown-art.js'

// The panel's picture as the puzzle cuts it: its mon trimmed to what is drawn and centered in a
// square whose side splits in three, as wide a margin either side, so a mon drawn symmetric cuts
// into symmetric tiles; kept for each mon, as the tab draws it often
const squares = new Map()
function panelSquare(mon) {
  if (!squares.has(mon)) squares.set(mon, squareOf(mon))
  return squares.get(mon)
}
function squareOf(mon) {
  const rows = SPRITES[mon].variants.default.idle[0].rows
  const drawn = rows.map((row, y) => [y, row.search(/[^.]/), row.length - 1 - [...row].reverse().join('').search(/[^.]/)]).filter(([, left]) => left >= 0)
  const [top, bottom] = [drawn[0][0], drawn.at(-1)[0]]
  const [left, right] = [Math.min(...drawn.map(([, l]) => l)), Math.max(...drawn.map(([, , r]) => r))]
  const [width, height] = [right - left + 1, bottom - top + 1]
  let side = Math.ceil(Math.max(width, height) / PUZZLE_SIDE) * PUZZLE_SIDE
  if ((side - width) % 2 !== 0) side += PUZZLE_SIDE
  return { rows, colors: COLORS[mon].default, side, x: Math.floor((side - width) / 2) - left, y: Math.floor((side - height) / 2) - top }
}
// A tile's side in pixels, a third of the square's
export const tileSize = (mon) => panelSquare(mon).side / PUZZLE_SIDE
// Tile 1 to 8 as its part of the picture, from the top left across, 0 the gap
export function tileSvg(mon, tile) {
  const { rows, colors, side, x, y } = panelSquare(mon)
  const size = side / PUZZLE_SIDE
  const at = tile - 1
  return stampsSvg(tile === 0 ? [] : [{ rows, colors, x: x - (at % PUZZLE_SIDE) * size, y: y - Math.floor(at / PUZZLE_SIDE) * size }], size, size)
}
// The picture whole, as the tiles make it
export function panelSvg(mon) {
  const { rows, colors, side, x, y } = panelSquare(mon)
  return stampsSvg([{ rows, colors, x, y }], side, side)
}

// The Ruins of Alph about Professor Elm's tab: a gate of two columns under a lintel carved with
// Unown, Elm in its doorway, and the capital and base of the low columns beside the tab's sections
export const STONE = 0xc8b48a
export const STONE_LIGHT = 0xe0d0a8
export const STONE_SHADE = 0xb8a47a
export const STONE_DARK = 0x8a7650
const INKS = { '-': STONE_LIGHT, '=': STONE, '#': STONE_DARK, d: 0x2a2420, f: 0x3a322a, g: 0x5a8a3a }
export const GATE = [112, 78]
const CARVED_LETTERS = ['a', 'l', 'p', 'h']
// Rows of a picture of width by height, each spot as at(x, y) gives its ink, or '.'
const rowsOf = ([width, height], at) => Array.from({ length: height }, (_, y) => Array.from({ length: width }, (_, x) => at(x, y)).join(''))
const between = (v, from, to) => v >= from && v <= to
// A column's shaft across from left: lit on its left, fluted, shaded on its right
function shaft(x, left, width) {
  const at = x - left
  return at === 0 ? '-' : at === width - 1 || at % 4 === 3 ? '#' : '='
}
function gateInk(x, y) {
  if (y <= 1) return '-'
  if (y <= 21) return between(x, 2, 109) ? (y === 2 ? '-' : y === 21 ? '#' : '=') : '.'
  const columns = [[8, 14], [90, 14]]
  if (y <= 70 && between(x, 26, 85)) return y >= 66 ? 'f' : 'd'
  for (const [left, width] of columns) {
    if (y <= 25 && between(x, left - 4, left + width + 3)) return y === 22 ? '-' : y === 25 ? '#' : '='
    if (y <= 67 && between(x, left, left + width - 1)) return shaft(x, left, width)
    if (y <= 70 && between(x, left - 3, left + width + 2)) return y === 68 ? '-' : '='
  }
  if (y <= 70) return '.'
  if (y <= 73) return between(x, 2, 109) ? (y === 71 ? '-' : '=') : x < 3 || x > 108 ? 'g' : '.'
  return y === 74 ? '-' : '#'
}
// Drawn once, as nothing in it changes
let gate = null
export const gateSvg = () => (gate ??= drawGate())
function drawGate() {
  const [width, height] = GATE
  const glyphs = CARVED_LETTERS.map((letter) => letterSprite(letter).variants.default.idle[0].rows)
  const across = glyphs.reduce((sum, rows) => sum + rows[0].length, 0) + 6 * (glyphs.length - 1)
  let x = Math.floor((width - across) / 2)
  const carved = glyphs.map((rows) => {
    const at = { x, y: 4 + Math.floor((15 - rows.length) / 2) }
    x += rows[0].length + 6
    const colors = Object.fromEntries([...new Set(rows.join(''))].filter((ch) => ch !== '.').map((ch) => [ch, STONE_DARK]))
    return { ...at, rows, colors }
  })
  const elm = bigNpcArt('elm')
  return stampsSvg([{ x: 44, y: 37, ...elm }, ...carved, { x: 0, y: 0, rows: rowsOf(GATE, gateInk), colors: INKS }], width, height)
}
// The low columns' capital and base, as wide as their shaft and a little more
export const CAPITAL = [24, 6]
export const BASE = [24, 5]
let capital = null
let base = null
export const capitalSvg = () => (capital ??= stampsSvg([{ x: 0, y: 0, rows: rowsOf(CAPITAL, (x, y) => (y === CAPITAL[1] - 1 ? '#' : y === 0 ? '-' : between(x, 1, 22) ? '=' : '-')), colors: INKS }], ...CAPITAL))
export const baseSvg = () => (base ??= stampsSvg([{ x: 0, y: 0, rows: rowsOf(BASE, (x, y) => (y === 0 ? '-' : y === BASE[1] - 1 ? '#' : '=')), colors: INKS }], ...BASE))
