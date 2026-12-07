// A panel's puzzle drawn: its mon's picture cut in 3 by 3 tiles, the gap left blank; and the low
// columns about Professor Elm's tab
import { PUZZLE_SIDE } from './alph.js'
import { SPRITES } from './frames.js'
import { COLORS } from './sprites.js'
import { stampsSvg } from './svg.js'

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

// The stone of the Ruins of Alph about Professor Elm's tab: the capital and base of the low
// columns beside the tab's sections
export const STONE = 0xc8b48a
export const STONE_LIGHT = 0xe0d0a8
export const STONE_SHADE = 0xb8a47a
export const STONE_DARK = 0x8a7650
const INKS = { '-': STONE_LIGHT, '=': STONE, '#': STONE_DARK }
// Rows of a picture of width by height, each spot as at(x, y) gives its ink, or '.'
const rowsOf = ([width, height], at) => Array.from({ length: height }, (_, y) => Array.from({ length: width }, (_, x) => at(x, y)).join(''))
const between = (v, from, to) => v >= from && v <= to
// The low columns' capital and base, as wide as their shaft and a little more
export const CAPITAL = [24, 6]
export const BASE = [24, 5]
let capital = null
let base = null
export const capitalSvg = () => (capital ??= stampsSvg([{ x: 0, y: 0, rows: rowsOf(CAPITAL, (x, y) => (y === CAPITAL[1] - 1 ? '#' : y === 0 ? '-' : between(x, 1, 22) ? '=' : '-')), colors: INKS }], ...CAPITAL))
export const baseSvg = () => (base ??= stampsSvg([{ x: 0, y: 0, rows: rowsOf(BASE, (x, y) => (y === 0 ? '-' : y === BASE[1] - 1 ? '#' : '=')), colors: INKS }], ...BASE))
