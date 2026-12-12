// The Ruins of Alph as Professor Elm's tab's picture, RUINS_SIZE pixels, seen from above and in
// front: the sky and far hills, a grass field crossed by dirt paths, the Research Center with Elm
// at its door, the four chambers carved with the panels' mons (Kabuto, Omastar, Aerodactyl, and
// Ho-Oh, the biggest), dark till their panel wakes and lit after, a niche open once its wall's word
// is read; the dig site, its pit as deep as the layer dug; the inner chamber's entrance in the grass,
// sealed till the 26 letters are in, then open, glowing gold below once ! and ? are too; and the
// letters you caught floating over the grass, or now and then lined up into a word in the sky.
// It's drawn as a back layer that changes slowly, a front layer of what moves, a light over both
// at night, and the chambers' glow over that, each kept once made; a helper digging at the dig site,
// and a reader floating by the Ho-Oh chamber with two of the letters circling it, are a picture of
// their own between the back and the front, moving by themselves.

import { stamp } from './art.js'
import { luma } from './effects/draw.js'
import { SPRITES } from './frames.js'
import { HOENN_SPRITES } from './frames-hoenn.js'
import { bigNpcArt } from './npc-art.js'
import { kept, lift, lightSvg, shrunk } from './rooms.js'
import { addSprite } from './sprites.js'
import { hexOf, stampsPaths, stampsSvg } from './svg.js'
import { letterKey } from './unown-art.js'

export const RUINS_SIZE = [160, 96]
const [W, H] = RUINS_SIZE

const INKS = {
  S: 0xa8d8f0, s: 0xd8eef8, H: 0x6a9a5a, j: 0x58884a,
  G: 0x88c060, g: 0x6aa848, h: 0xa8d878, z: 0x5f9440,
  p: 0xdcc89a, P: 0xc4ac7c,
  '-': 0xe0d0a8, '=': 0xc8b48a, '#': 0x8a7650, k: 0x6a5a3a,
  d: 0x2a2420, Y: 0xfff0a0, O: 0xf0c050, o: 0xe0b040,
  R: 0xb05040, r: 0x8a3a30, W: 0xf0e6cc, w: 0xd8c8a4, B: 0x7a4e2a, b: 0x5a3a20, A: 0xa8d8f0, '1': 0xffffff,
  u: 0x9a7448, U: 0x6a4a2a, c: 0x9aa2b0, C: 0x707888, n: 0x4878c0, q: 0xd8b878, V: 0x9ab0d0, v: 0x40306a,
}
const SKIES = { day: [0xa8d8f0, 0xd8eef8, 0x6a9a5a], dawn: [0xf0b080, 0xf8d8b0, 0x6a8a5a], dusk: [0xd07070, 0xf0a080, 0x5a7a4a], night: [0x182040, 0x283060, 0x2a4030] }
const inksFor = (sky) => ({ ...INKS, S: SKIES[sky][0], s: SKIES[sky][1], H: SKIES[sky][2] })

// Rows of a picture of width by height, each spot as at(x, y) gives its ink, or '.'
const rowsOf = (width, height, at) => Array.from({ length: height }, (_, y) => Array.from({ length: width }, (_, x) => at(x, y)).join(''))
const inside = (x, y, [left, top, right, bottom]) => x >= left && x <= right && y >= top && y <= bottom

// The paths: one along the field under the back row, one up from the foot of the picture, and one
// to each door
const SKY_BOTTOM = 16
const PATHS = [[10, 46, 152, 50], [76, 50, 83, 95], [19, 42, 25, 46], [67, 42, 73, 46], [101, 42, 107, 46], [135, 42, 141, 46], [129, 50, 135, 58], [70, 76, 76, 80]]
const STARS = new Set(['12,3', '30,8', '47,2', '66,6', '88,3', '104,9', '121,4', '140,7', '153,2', '22,11', '78,10', '133,12'])
function fieldInk(sky) {
  return (x, y) => {
    if (y < SKY_BOTTOM) {
      if (sky === 'night' && STARS.has(x + ',' + y)) return '1'
      const hill = 12 + Math.round(2 * Math.sin(x / 9) + Math.sin(x / 4))
      if (y >= hill) return (x + y) % 5 === 0 ? 'j' : 'H'
      return y < 4 ? 's' : 'S'
    }
    const path = PATHS.find((rect) => inside(x, y, rect))
    if (path) return inside(x, y, [path[0] + 1, path[1] + 1, path[2] - 1, path[3] - 1]) || path[3] - path[1] < 3 ? 'p' : 'P'
    if ((x * 7 + y * 13) % 29 === 0) return 'g'
    if ((x * 11 + y * 5) % 37 === 0) return 'h'
    return 'G'
  }
}

// A chamber: a stone hut seen from above and in front, its top slab lit, its front of blocks,
// its panel's mon carved over the door, gold once the panel is awake; its door dark, or glowing
// once awake; a niche open on its side with something gold in it once its word is read; and its
// shadow on the grass
export const CHAMBERS = [
  { mon: 'kabuto', at: [56, 16], size: [30, 28] },
  { mon: 'omastar', at: [90, 16], size: [30, 28] },
  { mon: 'aerodactyl', at: [124, 16], size: [30, 28] },
  { mon: 'hooh', at: [112, 56], size: [40, 32] },
]
const SLAB = 6
// Cracks down a chamber's front, each from x, y for so many rows, stepping right every other row
const CRACKS = [[4, 7, 6], [21, 13, 5]]
const DOOR = [10, 11]
function chamberInk([w, h], { awake, read }) {
  const doorLeft = Math.floor((w - DOOR[0]) / 2)
  const doorTop = h - DOOR[1]
  return (x, y) => {
    if (y < SLAB) return y === 0 || y === SLAB - 1 || x === 0 || x === w - 1 ? '#' : '-'
    const dx = x - doorLeft
    const dy = y - doorTop
    const arch = dy === 0 ? dx >= 2 && dx < DOOR[0] - 2 : dy === 1 ? dx >= 1 && dx < DOOR[0] - 1 : dy >= 2 && dx >= 0 && dx < DOOR[0]
    if (dy >= 0 && arch) {
      if (!awake) return 'd'
      const edge = Math.min(dx, DOOR[0] - 1 - dx, dy)
      return edge === 0 ? 'O' : 'Y'
    }
    if (read && x >= w - 6 && x <= w - 3 && y >= SLAB + 4 && y <= SLAB + 8) return x === w - 5 && y === SLAB + 7 ? 'o' : 'd'
    if (x === 0) return '-'
    if (x === w - 1) return '#'
    if (CRACKS.some(([cx, cy, n]) => y - cy >= 0 && y - cy < n && x === cx + Math.floor((y - cy) / 2))) return 'k'
    const block = Math.floor((y - SLAB) / 5)
    if ((y - SLAB) % 5 === 4) return '#'
    return (x + (block % 2) * 5) % 10 === 0 ? '#' : '='
  }
}
function chamberStamps({ mon, at: [x, y], size }, state) {
  const [w, h] = size
  const carving = shrunk(mon, 'default', w > 30 ? 16 : 11)
  const carved = carving.rows.map((row) => row.replace(/[^.]/g, state.awake ? 'o' : 'k'))
  const cw = carved[0].length
  const doorTop = h - DOOR[1]
  const cy = y + SLAB + Math.max(1, Math.floor((doorTop - SLAB - carved.length) / 2))
  const shadow = rowsOf(4, h - 4, () => 'z')
  return [
    stamp(x + Math.floor((w - cw) / 2), cy, carved, INKS),
    stamp(x, y, rowsOf(w, h, chamberInk(size, state)), INKS),
    stamp(x + w, y + 4, shadow, INKS),
    stamp(x + 2, y + h, rowsOf(w, 2, () => 'z'), INKS),
  ]
}
// The Research Center's windows lit, over the night's light, shining about Elm where he stands
// before one
const WINDOWS_LIT = [[4, 3, 15, 10], [29, 3, 36, 8]]
const litWindowStamps = () => WINDOWS_LIT.map(([l, t, r, b]) => {
  const [left, top] = [CENTER_AT[0] + l, CENTER_AT[1] + 10 + t]
  const lit = (x, y) => (x === 0 || y === 0 || x === r - l || y === b - t || x === (r - l) / 2 || (l === 4 && x === 5) || (l === 4 && y === 3) ? 'b' : 'Y')
  return stamp(left, top, rowsOf(r - l + 1, b - t + 1, (x, y) => (elmBefore(left + x, top + y) ? '.' : lit(x, y))), INKS)
})
// Professor Elm at the Research Center, and whether he stands over a pixel of the picture
const elmAt = (elm) => [CENTER_AT[0] + 30, 52 - elm.rows.length]
function elmBefore(x, y) {
  const elm = bigNpcArt('elm')
  const [left, top] = elmAt(elm)
  return elm.colors[elm.rows[y - top]?.[x - left]] != null
}
// A chamber's door glowing, drawn again over the night's light so it shines through
function doorGlow({ at: [x, y], size: [w, h] }) {
  const left = x + Math.floor((w - DOOR[0]) / 2)
  const top = y + h - DOOR[1]
  return [stamp(left, top, rowsOf(DOOR[0], DOOR[1], (dx, dy) => (dy === 0 && (dx < 2 || dx >= DOOR[0] - 2)) || (dy === 1 && (dx < 1 || dx >= DOOR[0] - 1)) ? '.' : Math.min(dx, DOOR[0] - 1 - dx, dy) === 0 ? 'O' : 'Y'), INKS)]
}

// The Research Center: a red roof, cream walls, a window, and its door
const CENTER_AT = [2, 10]
const CENTER = [
  ...rowsOf(40, 10, (x, y) => (y === 9 ? 'r' : (x + y * 3) % 6 === 0 ? 'r' : 'R')),
  ...rowsOf(40, 24, (x, y) => {
    if (y === 23) return 'w'
    if (inside(x, y, [4, 3, 15, 10])) return x === 4 || x === 15 || y === 3 || y === 10 || x === 9 || y === 6 ? '1' : 'A'
    if (inside(x, y, [19, 10, 26, 23])) return x === 25 && y === 17 ? 'o' : x === 19 || x === 26 || y === 10 ? 'b' : 'B'
    if (inside(x, y, [29, 3, 36, 8])) return x === 29 || x === 36 || y === 3 || y === 8 ? '1' : 'A'
    return 'W'
  }),
]

// The dig site: posts and a rope about it, the pit, a pile of dirt with a shovel stuck in it, and
// a bucket
const DIG_AT = [0, 54]
const [DIG_W, DIG_H] = [72, 42]
const DIG = rowsOf(DIG_W, DIG_H, (x, y) => {
  const post = (x <= 1 || x >= DIG_W - 2) && (y <= 6 || y >= DIG_H - 7)
  if (post) return 'B'
  if ((y === 2 || y === DIG_H - 5) && x > 1 && x < DIG_W - 2) return 'q'
  if ((x === 0 || x === DIG_W - 1) && y > 6 && y < DIG_H - 7) return 'q'
  return '.'
})
// The pit, its rim lit, and on its back wall a band for each layer dug through down to the one
// dug, whose floor it has: sand, clay, bedrock cracked here and there, and the ancient floor's
// tiles marked in gold; a ladder down into it from the bedrock on, and a lantern on a post by it
// on the ancient floor, lit at night
const PIT = [8, 9, 56, 35]
const BAND = 3
const PIT_INKS = {
  r: 0xc8a878, x: 0x2a2028, s: 0x5a5a62, g: 0xe8c860,
  a: 0xe8d098, A: 0xd0b070, e: 0xc07848, E: 0x985a34, k: 0x9a9aa4, K: 0x74747e, t: 0x9c8cc0, T: 0x7a6aa0,
  w: 0x8a5a30, W: 0x6a4020, L: 0x4a3a2a, Y: 0xfff0a0, y: 0xf0c050,
}
const STRATA = [['a', 'A'], ['e', 'E'], ['k', 'K'], ['t', 'T']]
const CRACKED = 2
const TILED = 3
function floorInk(layer, x, y, wallBottom) {
  const [floor, speck] = [STRATA[layer][1], STRATA[layer][0]]
  if (layer === TILED) return (x - PIT[0]) % 6 === 0 || (y - wallBottom) % 4 === 0 ? speck : (x * 3 + y * 5) % 29 === 0 ? 'g' : floor
  if ((x * 5 + y * 3) % 23 === 0) return 's'
  return (x + 2 * y) % 9 === 0 ? speck : floor
}
function pitRows(layer) {
  const [l, t, r, b] = PIT
  const wallBottom = t + 1 + BAND * (layer + 1)
  const band = (y) => Math.floor((y - t - 2) / BAND)
  return rowsOf(r + 1, b + 1, (x, y) => {
    if (!inside(x, y, PIT) || ((x < l + 3 || x > r - 3) && (y < t + 2 || y > b - 2))) return '.'
    if (y <= t + 1) return 'r'
    if (x <= l + 1 || x >= r - 1) return y <= wallBottom ? STRATA[band(y)][1] : 'x'
    if (y > wallBottom) return floorInk(layer, x, y, wallBottom)
    if ((y - t - 2) % BAND === 0) return STRATA[band(y)][0]
    return band(y) === CRACKED && (x * 7 + y) % 11 === 0 ? 'x' : STRATA[band(y)][1]
  })
}
const ladderRows = (layer) => rowsOf(5, BAND * (layer + 1) + 6, (x, y) => (x === 0 || x === 4 ? 'w' : y % 3 === 1 ? 'W' : '.'))
const LANTERN = ['LLL', 'LYL', 'LyL', '.L.', '.W.', '.W.', '.W.', '.W.', '.W.', 'WWW']
const LANTERN_LIT = ['..y..', '.LLL.', 'yLYLy', '.LYL.', '..L..']
const pitStamps = (layer, mosaic = []) => [
  ...(layer >= CRACKED ? [stamp(DIG_AT[0] + PIT[0] + 3, DIG_AT[1] + PIT[1], ladderRows(layer), PIT_INKS)] : []),
  ...(layer >= TILED ? [stamp(DIG_AT[0] + PIT[2] + 3, DIG_AT[1] + PIT[1] - 2, LANTERN, PIT_INKS), ...mosaicStamps(mosaic)] : []),
  stamp(...DIG_AT, pitRows(layer), PIT_INKS),
]
const lanternGlow = () => [stamp(DIG_AT[0] + PIT[2] + 2, DIG_AT[1] + PIT[1] - 3, LANTERN_LIT, PIT_INKS)]

// The mosaic on the ancient floor, its pieces uncovered shown on the pit's floor: an Unown eye
// between waves, a sun at each end, a gold band above and below, in pieces of MOSAIC_PIECE pixels,
// six across, two down, numbered along each row
export const MOSAIC_SIZE = [42, 10]
export const MOSAIC_PIECE = [7, 5]
const MOSAIC_AT = [DIG_AT[0] + PIT[0] + 3, DIG_AT[1] + PIT[1] + 15]
const MOSAIC_INKS = { g: 0xe8c860, G: 0xb8902c, k: 0x2a2440, w: 0xf4f0e0, y: 0xf8d860, r: 0xc05a30, t: 0x3a9a9a, T: 0x2a7070, c: 0xe8d8b0, h: 0x5a5070, H: 0x4a4060 }
function mosaicInk(x, y) {
  const [w, h] = MOSAIC_SIZE
  const middle = (h - 1) / 2
  if (y === 0 || y === h - 1) return x % 2 === 0 ? 'g' : 'G'
  const eye = ((x - (w - 1) / 2) / 7) ** 2 + ((y - middle) / 3.6) ** 2
  if (eye <= 1) {
    if (((x - (w - 1) / 2) / 2.2) ** 2 + ((y - middle) / 2.2) ** 2 <= 1) return x === w / 2 - 1 && y === 3 ? 'w' : 'k'
    return eye > 0.72 ? 'k' : 'w'
  }
  const sun = [3.5, w - 4.5].find((at) => Math.abs(x - at) + Math.abs(y - middle) <= 3)
  if (sun !== undefined) return Math.abs(x - sun) + Math.abs(y - middle) <= 1 ? 'y' : 'r'
  const wave = (x + (y < h / 2 ? 0 : 3)) % 6
  if ((y === 2 || y === h - 3) && wave < 3) return 't'
  if ((y === 3 || y === h - 4) && wave >= 2 && wave < 5) return 'T'
  return 'c'
}
const pieceAt = (x, y) => Math.floor(y / MOSAIC_PIECE[1]) * (MOSAIC_SIZE[0] / MOSAIC_PIECE[0]) + Math.floor(x / MOSAIC_PIECE[0])
// The pieces uncovered in their colors, the rest as hidden, or left out
const mosaicRows = (pieces, hidden) => rowsOf(...MOSAIC_SIZE, (x, y) => (pieces.includes(pieceAt(x, y)) ? mosaicInk(x, y) : hidden ? ((x + y) % 2 ? 'h' : 'H') : '.'))
const mosaicStamps = (pieces) => (pieces.length > 0 ? [stamp(...MOSAIC_AT, mosaicRows(pieces, false), MOSAIC_INKS)] : [])
// The mosaic alone, as the dig's section shows it, the pieces still hidden in shadow
const mosaics = new Map()
export const mosaicSvg = (pieces) => kept(mosaics, pieces.join(' '), () => stampsSvg([stamp(0, 0, mosaicRows(pieces, true), MOSAIC_INKS)], ...MOSAIC_SIZE))
const PILE = ['....uu....', '..uuuuu...', '.uuuUuuuu.', 'uuuuuuuuuu']
const SHOVEL = ['..b', '.b.', '.b.', 'b..', 'CC.', 'CC.']
const BUCKET = ['nnnnn', 'n...n', '.nnn.', '.nnn.']

// A helper digging at the dig site, as a picture of its own the desktop moves by SMIL, so the tab
// never draws again for it: a stroke a second, dirt thrown off to either side, then down into the
// ground, a mound of dirt running along under the pit and back, and up again with a hop. Each
// step lasts DIG_LOOP_S / DIG_STEPS seconds, in whole pixels.
const DIG_LOOP_S = 8
const DIG_STEPS = 32
const HELPER_MOST = 32
// Where its feet stand, mid-pit; it's cut off below, so going down it sinks into the ground
const DIG_FEET = [DIG_AT[0] + 30, DIG_AT[1] + 31]
// Fresh dirt, lighter than the pit's, so the mound and the specks show against it
const DIRT_INKS = { d: 0xe0c490, m: 0xb88c58, M: 0x7a5430 }
const MOUND = ['...ddd...', '.ddmmmdd.', 'MmmmmmmmM']
const MOUND_TRAVEL = [0, 0, 0, 4, 8, 12, 16, 16, 12, 8, 4, 0]
const DIGS = 16
const SINKS = 3
const UNDER_UNTIL = 27
// The steps of a stroke: the helper dips a pixel, and a speck flies off each side in turn
const stroke = (i) => [0, i % 4 === 1 ? 1 : 0]
const SPECK_ARC = [[-4, -3], [-7, -6], [-10, -4], [-11, -1]]
function helperSteps(height) {
  return Array.from({ length: DIG_STEPS }, (_, i) => {
    if (i < DIGS) return stroke(i)
    if (i < DIGS + SINKS) return [0, Math.ceil(((i - DIGS + 1) * (height + 1)) / SINKS)]
    if (i < UNDER_UNTIL) return [0, height + 1]
    if (i === UNDER_UNTIL) return [0, Math.ceil(height / 2)]
    if (i === UNDER_UNTIL + 1) return [0, -2]
    return stroke(i)
  })
}
const underground = (i) => i >= DIGS && i <= UNDER_UNTIL
const digging = (i) => i < DIGS || i > UNDER_UNTIL + 1
const moundSteps = () => Array.from({ length: DIG_STEPS }, (_, i) => (underground(i) ? [MOUND_TRAVEL[i - DIGS], i % 2] : [0, 0]))
// A speck's flight: along the arc while digging, one side or the other, every stroke
const speckSteps = (side, lag) => Array.from({ length: DIG_STEPS }, (_, i) => SPECK_ARC[(i + lag) % SPECK_ARC.length].map((d, k) => (k === 0 ? d * side : d)))
const speckShown = (lag) => Array.from({ length: DIG_STEPS }, (_, i) => digging(i) && (i + lag) % SPECK_ARC.length !== SPECK_ARC.length - 1)
const smilMoves = (steps, begin) => `<animateTransform attributeName="transform" type="translate" values="${steps.map(([x, y]) => x + ' ' + y).join(';')}" dur="${DIG_LOOP_S}s" begin="${begin}s" calcMode="discrete" repeatCount="indefinite"/>`
const smilShown = (shown, begin) => `<animate attributeName="opacity" values="${shown.map((on) => (on ? 1 : 0)).join(';')}" dur="${DIG_LOOP_S}s" begin="${begin}s" calcMode="discrete" repeatCount="indefinite"/>`
// The helper's picture, begun begin seconds into its loop (0 or less)
function digParts(mon, begin) {
  const { rows, colors } = shrunk(mon, 'default', HELPER_MOST)
  const height = rows.length - lift(rows)
  const [cx, feet] = DIG_FEET
  const helper = stampsPaths([stamp(cx - Math.floor(rows[0].length / 2), feet - height, rows, colors)], W, H)
  const mound = stampsPaths([stamp(cx - Math.floor(MOUND[0].length / 2), feet - MOUND.length + 1, MOUND, DIRT_INKS)], W, H)
  const speck = (side, lag) => `<g opacity="0">${smilShown(speckShown(lag), begin)}<g>${smilMoves(speckSteps(side, lag), begin)}${stampsPaths([stamp(cx, feet - 3, ['d'], DIRT_INKS)], W, H)}</g></g>`
  return (
    `<defs><clipPath id="ruins-dig"><rect x="0" y="0" width="${W}" height="${feet + 1}"/></clipPath></defs>` +
    `<g clip-path="url(#ruins-dig)"><g>${smilMoves(helperSteps(height), begin)}${helper}</g></g>` +
    `<g opacity="0">${smilShown(Array.from({ length: DIG_STEPS }, (_, i) => underground(i) && i >= DIGS + SINKS - 1), begin)}<g>${smilMoves(moundSteps(), begin)}${mound}</g></g>` +
    speck(-1, 0) +
    speck(1, 2)
  )
}

// A reader floating on the grass between the path and the Ho-Oh chamber, as a picture of its own
// the desktop moves by SMIL as the digger's: rising and sinking a few pixels in a purple aura over
// a ring with Unown's eye at its middle, its dots lit in turn, two sparkles and two of the letters
// you caught circling it, passing behind it on the far side. Each step lasts READ_LOOP_S /
// READ_STEPS seconds.
const READ_LOOP_S = 6
const READ_STEPS = 12
const READER_MOST = 24
const READ_AT = [97, 75]
const READ_RISE = 4
const READ_BOB = [0, -1, -2, -3, -2, -1]
const AURA_INKS = { k: 0x6a3aa0, a: 0xd8a0ff, A: 0x9058d0, w: 0xffffff, p: 0xe8c8ff }
const RING = [['....AaAaAaA....', '.aA.........Aa.', 'A......k......A', '.aA.........Aa.', '....AaAaAaA....'], ['....aAaAaAa....', '.Aa.........aA.', 'a......k......a', '.Aa.........aA.', '....aAaAaAa....']]
const SPARK = ['.p.', 'pwp', '.p.']
const ORBIT_LETTER_MOST = 12
// The rows around a sprite's edge, at most far pixels off it, every other one at that far
function auraRows(rows, far) {
  const h = rows.length
  const w = rows[0].length
  const at = (y, x) => (y >= 0 && y < h && x >= 0 && x < w ? rows[y][x] : '.')
  const near = (y, x, d) => {
    for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++) if (Math.abs(dy) + Math.abs(dx) <= d && at(y + dy, x + dx) !== '.') return true
    return false
  }
  return rowsOf(w + 4, h + 4, (xx, yy) => {
    const [x, y] = [xx - 2, yy - 2]
    if (at(y, x) !== '.') return '.'
    if (near(y, x, 1)) return far === 1 ? 'a' : '.'
    return far === 2 && near(y, x, 2) && (x + y) % 2 === 0 ? 'A' : '.'
  })
}
// A place on the ellipse round the reader's middle, a twelfth of the way round a step, and whether
// it's on the far side, behind the reader
function orbitAt(step, middle) {
  const angle = (2 * Math.PI * step) / READ_STEPS
  return { x: Math.round(READ_AT[0] + 22 * Math.cos(angle)), y: Math.round(middle + 9 * Math.sin(angle)), behind: Math.sin(angle) < -0.01 }
}
const readShown = (shown, begin) => `<animate attributeName="opacity" values="${shown.map((on) => (on ? 1 : 0)).join(';')}" dur="${READ_LOOP_S}s" begin="${begin}s" calcMode="discrete" repeatCount="indefinite"/>`
const readMoves = (steps, begin) => `<animateTransform attributeName="transform" type="translate" values="${steps.map(([x, y]) => x + ' ' + y).join(';')}" dur="${READ_LOOP_S}s" begin="${begin}s" calcMode="discrete" repeatCount="indefinite"/>`
const readSteps = (f) => Array.from({ length: READ_STEPS }, (_, i) => f(i))
function readerParts(mon, letters, begin) {
  const { rows, colors } = shrunk(mon, 'default', READER_MOST)
  const height = rows.length - lift(rows)
  const [x, y] = [READ_AT[0] - Math.floor(rows[0].length / 2), READ_AT[1] - READ_RISE - height]
  const middle = READ_AT[1] - READ_RISE - Math.ceil(height / 2)
  const paths = (stamps) => stampsPaths(stamps, W, H)
  const shownWhen = (on, inner) => `<g opacity="0">${readShown(readSteps(on), begin)}${inner}</g>`
  const ring = RING.map((rowsAt, n) => shownWhen((i) => i % 2 === n, paths([stamp(READ_AT[0] - 7, READ_AT[1] - 3, rowsAt, AURA_INKS)]))).join('')
  const reader = `<g>${readMoves(readSteps((i) => [0, READ_BOB[i % READ_BOB.length]]), begin)}${paths([stamp(x - 2, y - 2, auraRows(rows, 1), AURA_INKS)])}${shownWhen((i) => i % 2 === 0, paths([stamp(x - 2, y - 2, auraRows(rows, 2), AURA_INKS)]))}${paths([stamp(x, y, rows, colors)])}</g>`
  // Each letter at its place on the ellipse, its far side drawn under the reader, its near side over
  const letter = (glyph, lag, behind) => {
    const shape = shrunk(letterKey(glyph), 'default', ORBIT_LETTER_MOST)
    const home = orbitAt(0, middle)
    const placed = paths([stamp(home.x - Math.floor(shape.rows[0].length / 2), home.y - Math.floor(shape.rows.length / 2), shape.rows, shape.colors)])
    const step = (i) => orbitAt(i + lag, middle)
    return `<g opacity="0">${readShown(readSteps((i) => step(i).behind === behind), begin)}<g>${readMoves(readSteps((i) => [step(i).x - home.x, step(i).y - home.y]), begin)}${placed}</g></g>`
  }
  const circling = (behind) => letters.slice(0, CIRCLING).map((glyph, n) => letter(glyph, (n * READ_STEPS) / CIRCLING, behind)).join('')
  const spark = (lag) => `<g>${readMoves(readSteps((i) => { const at = orbitAt(2 * (i + lag) + 1, middle - 6); return [at.x - READ_AT[0], at.y - middle] }), begin)}${paths([stamp(READ_AT[0] - 1, middle - 1, SPARK, AURA_INKS)])}</g>`
  return ring + circling(true) + reader + circling(false) + spark(0) + spark(READ_STEPS / 4)
}
// The helpers' picture over the whole scene, the digger's and the reader's, each begun where now
// has its loop, or null with neither; letters those the reader has circling it
export function movingSvg({ digger, reader, letters }, nowS) {
  if (!digger && !reader) return null
  const begun = (loopS) => -(nowS % loopS).toFixed(2)
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges">` +
    (digger ? digParts(digger, begun(DIG_LOOP_S)) : '') +
    (reader ? readerParts(reader, letters, begun(READ_LOOP_S)) : '') +
    '</svg>'
  )
}
// How many of the letters circle a reader instead of floating at their places
export const CIRCLING = 2

// The letters you caught, floating over the grass at these places, each bobbing up and down in
// turn, its top kept in the picture; with a reader, the first CIRCLING of them circle it instead
const FLOATS = [[84, 64], [98, 71], [72, 15], [136, 15], [110, 56], [144, 54], [46, 15], [100, 15]]
// With a reader, the first CIRCLING circle it, and the one in the way of their circle floats in the sky
const AROUND_READER = { 4: [20, 15] }
export const FLOATING_MOST = FLOATS.length
const BOB = [0, -1, -2, -1]
// The front's frames, as the letters bob, each kept
const FRAMES = BOB.length
// Every Unown sprite drawn whole, the tallest 18 pixels
const LETTER_MOST = 18
function floatStamps(letters, frame, reader) {
  return letters.slice(0, FLOATS.length).flatMap((letter, i) => {
    if (reader && i < CIRCLING) return []
    const { rows, colors } = shrunk(letterKey(letter), 'default', LETTER_MOST)
    const [x, y] = (reader && AROUND_READER[i]) || FLOATS[i]
    return [stamp(x, Math.max(y, rows.length - Math.min(...BOB)) - rows.length + BOB[(frame + i) % BOB.length], rows, colors)]
  })
}
// A word the letters line up into, still: its first row centred in the sky, a second centred under
// the buildings, each letter on its row's middle, a pixel apart, all in shiny colors for a shiny one
const WORD_ROWS = [{ middle: 9, centre: W / 2 }, { middle: 62, centre: 78 }]
const LETTER_GAP = 1
function wordStamps({ rows, shiny }) {
  return rows.flatMap((row, r) => {
    const { middle, centre } = WORD_ROWS[r]
    const glyphs = [...row].map((glyph) => shrunk(letterKey(glyph), shiny ? 'shiny' : 'default', LETTER_MOST))
    let x = Math.round(centre - (glyphs.reduce((sum, glyph) => sum + glyph.rows[0].length, 0) + LETTER_GAP * (glyphs.length - 1)) / 2)
    return glyphs.map(({ rows: lines, colors }) => {
      const at = x
      x += lines[0].length + LETTER_GAP
      return stamp(at, middle - Math.floor(lines.length / 2), lines, colors)
    })
  })
}

// Stones fallen from the ruins, lying in the grass
const RUBBLE = [['.-=.', '-==#', '=##.'], ['-=', '=#'], ['.--=.', '-===#', '.=##.']]
const RUBBLE_AT = [[48, 38, 0], [88, 40, 1], [154, 42, 2], [104, 92, 0], [70, 52, 1], [44, 92, 2]]
// The inner chamber's entrance in the grass between the paths: a stone frame, sealed by a slab with
// Unown's eye carved in it; open, steps going down into the dark, darker each one, the slab laid
// aside; done, a gold glow at the foot of the steps
const ENTRANCE_AT = [84, 78]
const ENTRANCE = [22, 13]
export const INNER_DOOR = { at: ENTRANCE_AT, size: ENTRANCE }
const STEPS = ['=', 'k', 'U']
function entranceInk(state) {
  const [w, h] = ENTRANCE
  return (x, y) => {
    if (x <= 1 || x >= w - 2 || y <= 1 || y >= h - 2) return y === 0 || (y === 1 && x > 0 && x < w - 1) ? '-' : x === w - 1 || y === h - 1 ? '#' : '='
    const [ix, iy] = [x - 2, y - 2]
    if (state === 'sealed') {
      const ring = Math.hypot((ix - 8.5) / 1.6, iy - 4)
      if (ring < 1.2) return 'd'
      if (Math.abs(ring - 3) < 0.6) return 'k'
      return ix % 9 === 8 ? '#' : '='
    }
    const step = Math.floor(iy / 2)
    if (state === 'done' && iy >= 7 && Math.abs(ix - 8.5) < 4) return iy === 8 ? 'Y' : 'O'
    if (step >= STEPS.length) return state === 'done' ? 'v' : 'd'
    if (iy % 2 === 1) return step === 0 ? '#' : 'd'
    return STEPS[step]
  }
}
const SLAB_ASIDE = rowsOf(5, 9, (x, y) => (x === 4 || y === 8 ? '#' : y === 0 ? '-' : '='))
function entranceStamps(state) {
  const [x, y] = ENTRANCE_AT
  const [w, h] = ENTRANCE
  return [stamp(x, y, rowsOf(w, h, entranceInk(state)), INKS), ...(state === 'sealed' ? [] : [stamp(x + w + 1, y + 3, SLAB_ASIDE, INKS)]), stamp(x + 2, y + h, rowsOf(w, 1, () => 'z'), INKS)]
}
// Open, a glow up the steps at night, over the night's light
const entranceGlow = () => [stamp(ENTRANCE_AT[0] + 6, ENTRANCE_AT[1] + 9, rowsOf(10, 2, (x, y) => (y === 0 ? 'O' : 'Y')), INKS)]

function backStamps(scene) {
  const inks = inksFor(scene.sky)
  return [
    ...entranceStamps(scene.inner),
    ...RUBBLE_AT.map(([x, y, kind]) => stamp(x, y, RUBBLE[kind], INKS)),
    ...CHAMBERS.flatMap((chamber) => chamberStamps(chamber, scene.chambers[chamber.mon] ?? {})),
    stamp(DIG_AT[0] + 58, DIG_AT[1] + 30, PILE, INKS),
    stamp(DIG_AT[0] + 62, DIG_AT[1] + 24, SHOVEL, INKS),
    stamp(DIG_AT[0] + 2, DIG_AT[1] + 30, BUCKET, INKS),
    ...pitStamps(scene.layer, scene.mosaic),
    stamp(...DIG_AT, DIG, INKS),
    stamp(...CENTER_AT, CENTER, INKS),
    stamp(CENTER_AT[0] + 40, CENTER_AT[1] + 12, rowsOf(3, 22, () => 'z'), INKS),
    stamp(0, 0, rowsOf(W, H, fieldInk(scene.sky)), inks),
  ]
}
// Rain streaks, moving down a quarter of their spacing each frame, so the four frames kept come
// round whole
const RAIN_EVERY = 40
const rainAt = (x, y, frame) => (x * 3 + y * 5 + (FRAMES - 1 - (frame % FRAMES)) * (RAIN_EVERY / FRAMES)) % RAIN_EVERY < 2
// On a night of the full moon: the moon high in the sky in its halo, and the letters going round
// it, across the sky in a wave, evenly apart, a step left each frame and in again from the right,
// passing behind the moon, each with a pale edge of moonlight
const MOON_AT = [W / 2 - 6, 3]
const MOON = ['....mmmm....', '..mmmmmmmm..', '.mmmmmmMMmm.', '.mmmmmmMMmm.', 'mmmMmmmmmmmm', 'mmMMmmmmmmmm', 'mmmmmmmmmMmm', 'mmmmmmmmmmmm', '.mmmmMmmmmm.', '.mmmmmmmmmm.', '..mmmmmmmm..', '....mmmm....']
// Cut at the sky's foot, off the chambers' roofs
const HALO = rowsOf(18, SKY_BOTTOM - (MOON_AT[1] - 3), (x, y) => ((x - 8.5) ** 2 + (y - 8.5) ** 2 <= 81 ? 'h' : '.'))
const MOON_INKS = { m: 0xfff8d8, M: 0xe8e0b8, h: 0x3a4a80, e: 0xb8c8f0 }
const PARADE_STEP = 4
// The way round, wider than the scene by a letter each side, so each goes out of sight whole
const PARADE_OFF = 16
const PARADE_SPAN = W + 2 * PARADE_OFF
const PARADE_FRAMES = PARADE_SPAN / PARADE_STEP
const EDGE_STEPS = [[0, 1], [0, -1], [1, 0], [-1, 0]]
const moonlit = (rows) => rowsOf(rows[0].length + 2, rows.length + 2, (x, y) => {
  const at = (yy, xx) => rows[yy - 1]?.[xx - 1] ?? '.'
  return at(y, x) === '.' && EDGE_STEPS.some(([dy, dx]) => at(y + dy, x + dx) !== '.') ? 'e' : '.'
})
function paradeStamps(letters, frame) {
  const shown = letters.slice(0, FLOATS.length)
  const letterStamps = shown.flatMap((letter, i) => {
    const { rows, colors } = shrunk(letterKey(letter), 'default', LETTER_MOST)
    const x = ((Math.round((i * PARADE_SPAN) / shown.length) - (frame % PARADE_FRAMES) * PARADE_STEP) % PARADE_SPAN + PARADE_SPAN) % PARADE_SPAN - PARADE_OFF
    // On the wave, kept in the sky, off the chambers' roofs, as far as the letter's height lets it
    const y = Math.min(Math.max(1, Math.round(4 + 3 * Math.sin((x / W) * 4 * Math.PI))), Math.max(0, SKY_BOTTOM - rows.length))
    return [stamp(x, y, rows, colors), stamp(x - 1, y - 1, moonlit(rows), MOON_INKS)]
  })
  return [stamp(...MOON_AT, MOON, MOON_INKS), ...letterStamps, stamp(MOON_AT[0] - 3, MOON_AT[1] - 3, HALO, MOON_INKS)]
}
const lettersStamps = (scene) => (scene.word ? wordStamps(scene.word) : scene.moon ? paradeStamps(scene.letters, scene.frame) : floatStamps(scene.letters, scene.frame, scene.reader))
function frontStamps(scene) {
  const elm = bigNpcArt('elm')
  return [...lettersStamps(scene), stamp(...elmAt(elm), elm.rows, elm.colors)]
}
// The rain over the front, its streaks drawn once in a tile and the tile repeated over the scene:
// they come round every 40 pixels across and every 8 down, as rainAt has them
const RAIN_TILE = [RAIN_EVERY, RAIN_EVERY / 5]
function rainOver(svg, frame) {
  let d = ''
  for (let y = 0; y < RAIN_TILE[1]; y++) for (let x = 0; x < RAIN_TILE[0]; x++) if (rainAt(x, y, frame)) d += `M${x} ${y}h1v1h-1z`
  const tile = `<defs><pattern id="ruins-rain" width="${RAIN_TILE[0]}" height="${RAIN_TILE[1]}" patternUnits="userSpaceOnUse"><path fill="${hexOf(INKS.V)}" d="${d}"/></pattern></defs>`
  return svg.replace('</svg>', `${tile}<rect width="${W}" height="${H}" fill="url(#ruins-rain)"/></svg>`)
}
// The layers as SVG: the back, the front, the light at dusk, dawn, and night, and the awake
// chambers' glow over that light, at night and dusk alone
const backs = new Map()
const fronts = new Map()
const glows = new Map()
export function ruinsRoom(scene) {
  const backKey = JSON.stringify([scene.sky, scene.chambers, scene.layer, scene.inner, scene.mosaic])
  const frontKey = JSON.stringify([scene.sky, scene.rain, scene.frame % (scene.moon && !scene.word ? PARADE_FRAMES : FRAMES), scene.letters, scene.word, scene.moon, scene.reader])
  const glowKey = JSON.stringify([scene.sky, CHAMBERS.filter((chamber) => scene.chambers[chamber.mon]?.awake).map((chamber) => chamber.mon), scene.layer >= TILED, scene.inner !== 'sealed'])
  return {
    back: kept(backs, backKey, () => stampsSvg(backStamps(scene), W, H)),
    front: kept(fronts, frontKey, () => (scene.rain ? rainOver(stampsSvg(frontStamps(scene), W, H), scene.frame) : stampsSvg(frontStamps(scene), W, H))),
    light: lightSvg(scene.sky),
    glow: kept(glows, glowKey, () => {
      const glow = glowStamps(scene)
      return glow.length ? stampsSvg(glow, W, H) : null
    }),
  }
}
// What shines over the night's light: the awake chambers' doors at dusk and night, and the
// Research Center's windows, the dig's lantern, and the inner chamber's steps open at night
function glowStamps(scene) {
  const dark = scene.sky === 'night' || scene.sky === 'dusk'
  const night = scene.sky === 'night'
  return [
    ...(dark ? CHAMBERS.filter((chamber) => scene.chambers[chamber.mon]?.awake).flatMap(doorGlow) : []),
    ...(night ? litWindowStamps() : []),
    ...(night && scene.layer >= TILED ? lanternGlow() : []),
    ...(night && scene.inner !== 'sealed' ? entranceGlow() : []),
  ]
}

// A chamber's wall, as clicking its door shows it: blocks of stone with its word carved in Unown,
// each letter you caught in its colors and the rest dark in the stone
export const WALL_SIZE = [160, 34]
const WORD_GAP = 4
const walls = new Map()
export const wallSvg = (word, caught) => kept(walls, word + ' ' + caught.join(''), () => stampsSvg(wallStamps(word, caught), ...WALL_SIZE))
function wallStamps(word, caught) {
  const glyphs = [...word.toLowerCase()].map((ch) => (ch === '-' ? { dash: true, w: 7 } : { ch, ...shrunk(letterKey(ch), 'default', LETTER_MOST) }))
  const across = glyphs.reduce((sum, g) => sum + (g.dash ? g.w : g.rows[0].length), 0) + WORD_GAP * (glyphs.length - 1)
  let x = Math.floor((WALL_SIZE[0] - across) / 2)
  const stamps = glyphs.map((g) => {
    const at = x
    x += (g.dash ? g.w : g.rows[0].length) + WORD_GAP
    if (g.dash) return stamp(at, 16, ['kkkkkkk', 'kkkkkkk'], INKS)
    const lit = caught.includes(g.ch)
    return stamp(at, 10, lit ? g.rows : g.rows.map((row) => row.replace(/[^.]/g, 'k')), lit ? g.colors : INKS)
  })
  return [...stamps, stamp(0, 0, blocks(...WALL_SIZE), INKS)]
}
// A wall's blocks of stone, width by height
const blocks = (w, h) => rowsOf(w, h, (wx, wy) => (wy === 0 || wy === h - 1 ? '#' : wy % 8 === 7 || (wx + (Math.floor(wy / 8) % 2) * 9) % 18 === 0 ? '#' : wy % 8 === 0 ? '-' : '='))
// A picture with its empty rows and columns cut away
function trimmed({ rows, colors }) {
  const used = rows.flatMap((row, y) => (/[^.]/.test(row) ? [y] : []))
  const cols = [...rows[0]].flatMap((_, x) => (rows.some((row) => row[x] !== '.') ? [x] : []))
  return { rows: rows.slice(used[0], used.at(-1) + 1).map((row) => row.slice(cols[0], cols.at(-1) + 1)), colors }
}

// The inner chamber's wall, as clicking its entrance shows it: two niches over a stone sealed with
// Unown's eye cut big in it, the ! and the ? each lit in its niche once caught, and with both in,
// the stone gone and the relief behind it: a southern land between two seas, Groudon on it with
// its volcano behind, Kyogre rising from the sea, Rayquaza above them, each carved in its own color
export const INNER_SIZE = [160, 68]
const NICHE = [17, 19]
const NICHES = [['!', [61, 3]], ['?', [82, 3]]]
const RELIEF = [8, 24, 144, 42]
const RELIEF_INKS = { ...INKS, F: 0xd8a838, e: 0xd8c8a4, E: 0xc4b088, l: 0x9a7a4a, L: 0x7a5a32, m: 0x5a4a3a, f: 0xd06030, n: 0x3a6ab0, N: 0x6a9ad8, i: 0xb8d8f0 }
// Each mon's light and dark, its colors' light ones taking the first
const TINTS = { groudon: [0xc05838, 0x803020], kyogre: [0x90b8f0, 0x1a2a70], rayquaza: [0x70c070, 0x1e5a2a] }
const LIGHT_LUMA = 110
function carvedMon(mon, most) {
  const key = 'relief_' + mon
  if (!SPRITES[key]) addSprite(key, HOENN_SPRITES[mon], false)
  const { rows, colors } = trimmed(shrunk(key, 'default', most))
  const [light, dark] = TINTS[mon]
  return { rows, colors: Object.fromEntries(Object.entries(colors).map(([ink, c]) => [ink, luma(c) > LIGHT_LUMA ? light : dark])) }
}
// The relief's ground: its gold frame, the stone sky, the land on the left with the volcano, and
// the sea on the right
const SHORE = 26
function reliefInk(w, h) {
  return (x, y) => {
    if (x === 0 || y === 0 || x === w - 1 || y === h - 1) return 'F'
    const coast = 70 + Math.round(3 * Math.sin(y / 2))
    const peak = Math.abs(x - 40)
    if (y >= 10 + peak && y < SHORE && peak < 16) return y <= 12 + peak && peak < 3 ? 'f' : (x + y) % 5 === 0 ? 'm' : 'L'
    if (y >= SHORE && x < coast) return (x * 3 + y) % 7 === 0 ? 'L' : 'l'
    if (y >= SHORE - 2 && x >= coast) return (x + 3 * Math.floor(y / 2)) % 8 < 2 ? 'N' : (x + y) % 11 === 0 ? 'i' : 'n'
    return (x * 7 + y * 3) % 37 === 0 ? 'E' : 'e'
  }
}
function reliefStamps([x, y, w, h]) {
  const ray = carvedMon('rayquaza', 40)
  const gro = carvedMon('groudon', 32)
  const kyo = carvedMon('kyogre', 32)
  const kyoAt = [x + 98, y + h - kyo.rows.length - 4]
  const waves = rowsOf(kyo.rows[0].length + 4, 4, (wx, wy) => ((wx + 3 * wy) % 8 < 2 ? 'N' : 'n'))
  return [
    stamp(kyoAt[0] - 2, y + h - 7, waves, RELIEF_INKS),
    stamp(x + Math.floor((w - ray.rows[0].length) / 2), y + 1, ray.rows, ray.colors),
    stamp(x + 34, y + h - gro.rows.length - 2, gro.rows, gro.colors),
    stamp(...kyoAt, kyo.rows, kyo.colors),
    stamp(x, y, rowsOf(w, h, reliefInk(w, h)), RELIEF_INKS),
  ]
}
function sealedStamps([x, y, w, h]) {
  const [cx, cy] = [w / 2, h / 2]
  return [stamp(x, y, rowsOf(w, h, (sx, sy) => {
    if (sx === 0 || sy === 0 || sx === w - 1 || sy === h - 1) return '#'
    const ring = Math.hypot((sx - cx) / 1.5, sy - cy)
    if (ring < 3) return 'd'
    if (Math.abs(ring - 9) < 0.8 || Math.abs(ring - 13) < 0.5) return 'k'
    if (Math.abs(sx - cx) < 0.6 && ring > 13.5) return '#'
    return (sx * 7 + sy * 3) % 41 === 0 ? 'k' : '='
  }), INKS)]
}
function nicheStamps(sign, [x, y], lit) {
  const [w, h] = NICHE
  const glyph = trimmed(shrunk(letterKey(sign), 'default', LETTER_MOST))
  const [gx, gy] = [x + Math.floor((w - glyph.rows[0].length) / 2), y + h - 2 - glyph.rows.length]
  const back = rowsOf(w, h, (nx, ny) => (ny < 2 && (nx < 2 - ny || nx >= w - 2 + ny) ? '.' : nx === 0 || ny === 0 || (ny === 1 && nx === 1) ? '#' : nx === w - 1 || ny === h - 1 ? '-' : lit ? 'U' : 'd'))
  return [stamp(gx, gy, lit ? glyph.rows : glyph.rows.map((row) => row.replace(/[^.]/g, 'k')), lit ? glyph.colors : INKS), stamp(x, y, back, INKS)]
}
const inners = new Map()
export const innerWallSvg = (caught) =>
  kept(inners, caught.join(''), () => {
    const whole = NICHES.every(([sign]) => caught.includes(sign))
    const stamps = [...NICHES.flatMap(([sign, at]) => nicheStamps(sign, at, caught.includes(sign))), ...(whole ? reliefStamps(RELIEF) : sealedStamps(RELIEF))]
    return stampsSvg([...stamps, stamp(0, 0, blocks(...INNER_SIZE), INKS)], ...INNER_SIZE)
  })
