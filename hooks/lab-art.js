// Professor Oak's lab as the Lab tab's picture, LAB_SIZE pixels: a beige wall with a window, a
// bookshelf, the table with three Poké Balls, Oak himself, and his desk with its PC and a mug of
// coffee, on a plank floor. A frame number moves it gently: Oak blinks now and then, steam rises
// off the mug, and the PC's screen flickers. Each look is kept once made.

import { stamp } from './art.js'
import { bigNpcArt } from './npc-art.js'
import { stampsSvg } from './paint.js'

export const LAB_SIZE = [106, 44]
const FLOOR_Y = 32

// A block of one ink, w by h
const block = (w, h, ink) => Array.from({ length: h }, () => ink.repeat(w))
const INKS = {
  W: 0xe8dcc0, w: 0xd4c4a0, F: 0xb08050, f: 0x906838, K: 0x2a2a2a, R: 0xe03030, '1': 0xffffff,
  B: 0x7a4e2a, b: 0x5a3a20, T: 0xa0703a, t: 0x7a522a, G: 0xa8d8f0, g: 0xd8eef8,
  M: 0x3a3a48, S: 0x203040, L: 0x60d080, l: 0x40a060, C: 0x8a94a4, c: 0x6a3a1a, V: 0x7a8698,
  r: 0xc04848, y: 0xe0b040, n: 0x4878c0, p: 0x8a58a8, o: 0x58a058,
}

// The wall, its baseboard, and the planks
const WALL = [...block(LAB_SIZE[0], FLOOR_Y - 1, 'W'), 'w'.repeat(LAB_SIZE[0])]
const FLOOR = Array.from({ length: LAB_SIZE[1] - FLOOR_Y }, (_, y) => (y % 4 === 3 ? 'f' : 'F').repeat(LAB_SIZE[0]))

// The window, its frame and the sky with a glint
const WINDOW = [
  'BBBBBBBBBBBBBBBBBBBB',
  ...Array.from({ length: 12 }, (_, y) => 'B' + (y === 6 ? 'BBBBBBBBBBBBBBBBBB' : (y < 3 ? 'gg' : 'GG') + 'GGGGGGG' + 'B' + 'GGGGGGGG') + 'B'),
  'BBBBBBBBBBBBBBBBBBBB',
]

// The bookshelf: its frame, four shelves of books of many colors, some shorter than the rest
const SPINES = ['rrnnyy.ppoorrnn.yypp', 'nnoo.yyrrppnnoo.rryy', 'yyppnnrr.oonnyy.ppoo', 'oorr.nnyyppoo.rrnnyy']
const SHELF_ROWS = 7
const BOOKSHELF = [
  'B'.repeat(24),
  ...SPINES.flatMap((spines) => [
    ...Array.from({ length: SHELF_ROWS - 1 }, (_, y) => 'BB' + [...spines].map((c, x) => (c === '.' || (y === 0 && x % 3 === 0) ? 'b' : c)).join('') + 'BB'),
    'B'.repeat(24),
  ]),
  'BB' + 'b'.repeat(20) + 'BB',
]

// The table with its three Poké Balls, the starters waiting, and his desk, of the same shape
const BALL = ['.KKK.', 'KRRRK', 'KK1KK', 'K111K', '.KKK.']
const TABLE = ['T'.repeat(22), 't'.repeat(22), ...block(2, 9, 't').map((legs) => legs + '.'.repeat(18) + legs)]

// The PC on the desk, its screen in two looks, and the mug
const MONITOR = (lit) => [
  'MMMMMMMMMMMMMM',
  ...Array.from({ length: 8 }, (_, y) => 'M' + (y % 2 === 0 ? (lit ? 'SLLLLLSLLLSS' : 'SlllSSSllSSS') : (lit ? 'SSLLLSSSLLLS' : 'SSSllSSlllSS')) + 'M'),
  'MMMMMMMMMMMMMM',
  '.....MMMM.....',
  '...MMMMMMMM...',
]
const MUG = ['CCCC.', 'CccCC', 'CccC.', 'CCCC.']
// The steam's three looks, rising
const STEAM = [
  ['.V..', '..V.', '.V..', 'V...', '.V..', '..V.'],
  ['..V.', '.V..', 'V...', '.V..', '..V.', '....'],
  ['....', '..V.', '.V..', 'V...', '.V..', '..V.'],
]
// Oak blinking: his eyes' white and pupils gone to skin, a line left where they close
const blinking = (rows) => rows.map((row, y) => (y === 7 ? row.replaceAll('e', 's').replaceAll('k', 's') : row))

// The look a frame number shows: a blink one frame in BLINK_EVERY, at BLINK_AT, so the tab never
// opens on his eyes shut, the steam in turn, the screen lit every other frame
const BLINK_EVERY = 7
const BLINK_AT = 3
export const labLook = (frame) => ({ blink: frame % BLINK_EVERY === BLINK_AT, steam: frame % STEAM.length, lit: frame % 2 === 0 })

const svgs = new Map()
export function labSvg(frame) {
  const look = labLook(frame)
  const id = [look.blink, look.steam, look.lit].join(' ')
  if (!svgs.has(id)) {
    const oak = bigNpcArt('oak')
    const stamps = [
      stamp(97, 21, MUG, INKS),
      stamp(98, 14, STEAM[look.steam], INKS),
      stamp(82, 13, MONITOR(look.lit), INKS),
      stamp(56, 2, look.blink ? blinking(oak.rows) : oak.rows, oak.colors),
      ...[0, 7, 14].map((x) => stamp(31 + x, 20, BALL, INKS)),
      stamp(80, 25, TABLE, INKS),
      stamp(28, 25, TABLE, INKS),
      stamp(2, 4, BOOKSHELF, INKS),
      stamp(30, 4, WINDOW, INKS),
      stamp(0, FLOOR_Y, FLOOR, INKS),
      stamp(0, 0, WALL, INKS),
    ]
    svgs.set(id, stampsSvg(stamps, ...LAB_SIZE))
  }
  return svgs.get(id)
}
