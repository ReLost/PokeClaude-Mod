// Professor Oak's lab as the Lab tab's picture, LAB_SIZE pixels: a beige wall with a window, a
// bookshelf, the table with three Poké Balls, Oak himself, and his desk with its PC and a mug of
// coffee, on a plank floor. A frame number moves it gently: Oak blinks now and then, steam rises
// off the mug, and the PC's screen flickers. Your trophies stand about it, as labwork.js's
// labTrophies has them. Each look is kept once made.

import { stamp } from './art.js'
import { bigNpcArt } from './npc-art.js'
import { EGG, eggColors } from './egg.js'
import { SPRITES } from './frames.js'
import { stampsSvg } from './paint.js'
import { COLORS } from './sprites.js'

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

// The trophies: the badges in a case over the PC, each in its gym's color, an empty slot for one
// to win; the League's cup and the fossils caught on top of the bookshelf; a gem for each legend
// caught between the bookshelf and the window; and the Pokédex's posters left of Oak, bronze,
// silver, and gold at so many kinds caught, and blue with a star once enough are researched
const BADGE_INKS = [0x9a9aa2, 0x4aa0e0, 0xf0a030, 0x60c060, 0xe070b0, 0xd0b040, 0xe04030, 0x70a050]
const BADGE = ['.x.', 'xxx', '.x.']
const BADGE_CASE = ['B'.repeat(17), ...block(15, 7, 'b').map((row) => 'B' + row + 'B'), 'B'.repeat(17)]
const CUP = ['yyyyy', '.yyy.', '..y..', '.yyy.']
const FOSSILS = [
  { rows: ['hhh.', 'h.h.', 'hhhh'], colors: { h: 0xc8a060 } },
  { rows: ['.dd.', 'dddd', 'd..d'], colors: { d: 0x8a6a40 } },
  { rows: ['.aa', 'aaa', 'aa.'], colors: { a: 0xe09030 } },
]
const GEM = ['.g.', 'ggg', '.g.']
const LEGEND_INKS = [0x80c8f0, 0xf0d040, 0xf08030, 0xa080c0, 0xf0a0c0]
const POSTER = (mark) => ['ppppp', 'p111p', 'p1' + mark + '1p', 'p111p', 'ppppp']
const POSTER_INKS = [0xc08040, 0xc0c0c8, 0xe0b040]
function trophyStamps(trophies) {
  if (!trophies) return []
  const { badges, champion, fossils, legends, posters, research } = trophies
  return [
    ...badges.flatMap((won, i) => (won ? [stamp(85 + (i % 4) * 4, 3 + Math.floor(i / 4) * 4, BADGE, { x: BADGE_INKS[i] })] : [])),
    stamp(84, 2, BADGE_CASE, INKS),
    ...(champion ? [stamp(4, 0, CUP, INKS)] : []),
    ...fossils.flatMap((caught, i) => (caught ? [stamp(11 + i * 5, 1, FOSSILS[i].rows, FOSSILS[i].colors)] : [])),
    ...legends.flatMap((caught, i) => (caught ? [stamp(26, 6 + i * 5, GEM, { g: LEGEND_INKS[i] })] : [])),
    ...posters.flatMap((up, i) => (up ? [stamp(50, 4 + i * 6, POSTER('r'), { ...INKS, p: POSTER_INKS[i] })] : [])),
    ...(research ? [stamp(50, 22, POSTER('y'), { ...INKS, p: INKS.n })] : []),
  ]
}

const svgs = new Map()
export function labSvg(frame, trophies = null) {
  const look = labLook(frame)
  const id = [look.blink, look.steam, look.lit, JSON.stringify(trophies)].join(' ')
  if (!svgs.has(id)) {
    const oak = bigNpcArt('oak')
    const stamps = [
      ...trophyStamps(trophies),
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

// The mon Professor Oak studies, on his examination table, a magnifier passing over it a step a
// frame: SPECIMEN_MARGIN pixels about it, the table under it
const SPECIMEN_MARGIN = 6
const MAGNIFIER = ['.CCC..', 'C1..C.', 'C...C.', 'C...C.', '.CCC..', '....c.', '.....c']
const specimenSvgs = new Map()
export function specimenSvg(name, variant, frame) {
  const { width, height, variants } = SPRITES[name]
  const step = frame % 3
  const id = [name, variant, step].join(' ')
  if (!specimenSvgs.has(id)) {
    const w = width + SPECIMEN_MARGIN * 2
    const table = ['T'.repeat(w), 't'.repeat(w), ...block(2, 3, 't').map((legs) => '..' + legs + '.'.repeat(w - 8) + legs + '..')]
    const glassX = SPECIMEN_MARGIN + Math.round((step * (width - MAGNIFIER[0].length)) / 2)
    const stamps = [
      stamp(glassX, Math.max(0, Math.round(height / 3)), MAGNIFIER, INKS),
      stamp(SPECIMEN_MARGIN, 1, variants[variant].idle[0].rows, COLORS[name][variant]),
      stamp(0, height + 1, table, INKS),
    ]
    specimenSvgs.set(id, stampsSvg(stamps, w, height + 1 + table.length))
  }
  return specimenSvgs.get(id)
}
export const specimenSize = (name) => [SPRITES[name].width + SPECIMEN_MARGIN * 2, SPRITES[name].height + 6]

// His incubator: a glass dome on a metal base, the Egg in it on a heating pad that glows brighter
// every other frame, a gauge on the base filled as far as its warmth has come, and a light that
// turns green once it's ready; empty, the dome stands bare. Each upgrade adds to it, by its level:
// a blue lamp, brass feet, a brass rim, a gold star, and a gold dome.
export const INCUBATOR_SIZE = [24, 25]
const DOME_R = 11
const GAUGE = 16
const incubatorSvgs = new Map()
export function incubatorSvg(egg, share, frame, level = 0) {
  const filled = Math.round(Math.min(1, share) * GAUGE)
  const glow = frame % 2 === 0
  const id = [JSON.stringify(egg && eggColors(egg)), filled, glow, level].join(' ')
  if (!incubatorSvgs.has(id)) {
    const [w] = INCUBATOR_SIZE
    const dome = Array.from({ length: DOME_R + 2 }, (_, y) => {
      const half = Math.floor(Math.sqrt(Math.max(0, DOME_R * DOME_R - (DOME_R - y) * (DOME_R - y))))
      const from = 12 - half
      return '.'.repeat(Math.max(0, from)) + (half > 0 ? 'G' + 'g'.repeat(Math.max(0, half * 2 - 2)) + 'G' : '') + '.'.repeat(Math.max(0, w - from - Math.max(2, half * 2)))
    })
    const pad = '.'.repeat(6) + 'h'.repeat(12) + '.'.repeat(6)
    const base = [
      (level >= 3 ? 'y' : 'M').repeat(w),
      'M' + 'm'.repeat(w - 2) + 'M',
      'Mm' + (filled >= GAUGE ? 'LL' : 'rr') + 'm' + (level >= 1 ? 'nn' : 'mm') + 'm'.repeat(w - 13) + (level >= 4 ? 'mym' : 'mmm') + 'mmM',
      'Mm' + 'm'.repeat(w - 8) + (level >= 4 ? 'yyy' : 'mmm') + 'mmM',
      'Mmmm' + 'y'.repeat(filled) + 'b'.repeat(GAUGE - filled) + 'mmmM',
      'Mmmm' + 'y'.repeat(filled) + 'b'.repeat(GAUGE - filled) + 'mmmM',
      'M' + 'm'.repeat(w - 2) + 'M',
      'M'.repeat(w),
    ]
    const stamps = [
      ...(egg ? [stamp(9, DOME_R + 2 - EGG.length, EGG, eggColors(egg))] : []),
      stamp(0, DOME_R + 2, [pad, pad], { h: glow ? 0xf09040 : 0xc06030 }),
      stamp(0, 0, dome, level >= 5 ? { ...INKS, G: 0xe0b040 } : INKS),
      ...(level >= 2 ? [stamp(2, DOME_R + 12, ['yy', 'yy'], INKS), stamp(w - 4, DOME_R + 12, ['yy', 'yy'], INKS)] : []),
      stamp(0, DOME_R + 4, base, { ...INKS, M: 0x707888, m: 0x9aa2b0, r: 0xc04848, L: 0x60d080, y: 0xf0b040, b: 0x3a3a48 }),
    ]
    incubatorSvgs.set(id, stampsSvg(stamps, w, INCUBATOR_SIZE[1]))
  }
  return incubatorSvgs.get(id)
}

