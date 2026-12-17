// Each item's picture for the bag: the PokéAPI sprites in items-art.js, and the Link Cable,
// the gyms' TMs, and the fishing rods, which have none there, drawn here in their style.

import { stamp } from './art.js'
import { GYMS, tmItem, otherTmItems } from './gyms.js'
import { JOHTO_GYMS } from './gyms-johto.js'
import { APRICORN_COLORS, APRICORN_INKS, apricornItem } from './apricorns.js'
import { ITEM_ART } from './items-art.js'
import { ballNamed } from './keyitems.js'
import { stampsSvg } from './svg.js'

// A Link Cable coiled, its two plugs up: o outline, w shine, g grey, d dark grey, p cable, q
// its light side
const LINK_CABLE = {
  rows: [
    '..oooo....oooo..',
    '..owgo....owgo..',
    '..oggo....oggo..',
    '..oddo....oddo..',
    '...oqo....oqo...',
    '...oqo....oqo...',
    '..oqpo....oqpo..',
    '.oqpo......oqpo.',
    '.oqpo......oqpo.',
    'oqpo........oqpo',
    'oqpo........oqpo',
    'oqpo........oqpo',
    '.oqpo......oqpo.',
    '..oqppo..oqppo..',
    '...ooqqppqqoo...',
    '.....oooooo.....',
  ],
  colors: { o: 0x313131, w: 0xefefff, g: 0xb5b5c5, d: 0x7b7b8c, p: 0x8c63c5, q: 0xb59cef },
}

// A TM: a disc with a hole, a shine at its top left and a shade at its bottom right, in the
// color of its leader's type
const TM_SIZE = 17
const TM_TINTS = { Normal: 0xc8c0a8, Rock: 0xb8a058, Water: 0x5890e8, Electric: 0xf0c830, Grass: 0x68c050, Poison: 0xa058c0, Psychic: 0xf06898, Fire: 0xf07830, Ground: 0xc89850 }
function tmIcon(type) {
  const middle = (TM_SIZE - 1) / 2
  const pixel = (x, y) => {
    const far = Math.hypot(x - middle, y - middle)
    if (far > middle + 0.4 || far < 1.5) return '.'
    if (far > middle - 0.6 || far < 2.5) return 'o'
    if (x + y < middle + 2 && far > 3.5) return 'w'
    return x + y > 3 * middle - 2 && far > 3.5 ? 'd' : 'c'
  }
  const rows = Array.from({ length: TM_SIZE }, (_, y) => Array.from({ length: TM_SIZE }, (_, x) => pixel(x, y)).join(''))
  const tint = TM_TINTS[type]
  const shaded = (((tint >> 16) * 0.7) << 16) | ((((tint >> 8) & 0xff) * 0.7) << 8) | ((tint & 0xff) * 0.7)
  return { rows, colors: { o: 0x313131, w: 0xefefff, c: tint, d: shaded } }
}

// The fishing rods, a tier each: a wooden Old Rod with a hook, a blue Good Rod and a gold
// Super Rod, each with a reel and a bobber, the Super Rod's tip sparkling. o outline, a and b
// the pole's shade and light, g and h its grip, r and m the reel, l the line, x and w the
// bobber, k the hook, n a cane's node, s a sparkle
const RODS = {
  'Old Rod': {
    rows: [
      '..................',
      '.............ooo..',
      '............oaabl.',
      '...........onabbl.',
      '..........oaanbol.',
      '.........oaabbo.l.',
      '........oaabbo..l.',
      '.......oanbbo...l.',
      '......oaabno....l.',
      '.....oaabbo.....l.',
      '....oanbbo......k.',
      '...oaabno.......k.',
      '..ohhbbo.......kk.',
      '.ohhggo........k.k',
      'ohhggo..........k.',
      'hhggo.............',
      'hggo..............',
      'ooo...............',
    ],
    colors: { o: 0x313131, a: 0x8c5a29, b: 0xd2a05a, n: 0x5a3a18, h: 0x4a3018, g: 0x7b5229, l: 0xd0d0de, k: 0xa8a8b8 },
  },
  'Good Rod': {
    rows: [
      '..................',
      '.............ooo..',
      '............oaabl.',
      '...........oaabbl.',
      '..........oaabbol.',
      '.........oaabbo.l.',
      '........oaabbo..l.',
      '.......oaabbo...l.',
      '......oaabbo....l.',
      '.....oaabbo.....l.',
      '....oaabbo.....oo.',
      '...oaarro.....oxxo',
      '..ohhrrrro....oxxo',
      '.ohhgrmmro....owwo',
      'ohhggrrrro....owwo',
      'hhggoorro......oo.',
      'hggo..oo..........',
      'ooo...............',
    ],
    colors: { o: 0x313131, a: 0x2a58a0, b: 0x7aaaf0, h: 0x1f2f58, g: 0x40548a, r: 0x9090a4, m: 0xe8e8f4, l: 0xd0d0de, x: 0xe03030, w: 0xf4f4f8 },
  },
  'Super Rod': {
    rows: [
      '...............s..',
      '.............osws.',
      '............oaasl.',
      '...........oaabbl.',
      '..........oaabbol.',
      '.........oaabbo.l.',
      '........oaabbo..l.',
      '.......oaabbo...l.',
      '......oaabbo....l.',
      '.....oaabbo.....l.',
      '....oaabbo.....oo.',
      '...oaarro.....oxxo',
      '..ohhrrrro....oxxo',
      '.ohhgrmmro....owwo',
      'ohhggrrrro....owwo',
      'hhggoorro......oo.',
      'hggo..oo..........',
      'ooo...............',
    ],
    colors: { o: 0x313131, a: 0xc08a10, b: 0xffe066, h: 0x6a1a1a, g: 0xb03434, r: 0xc0c0d0, m: 0xffffff, l: 0xd0d0de, x: 0xe03030, w: 0xf4f4f8, s: 0xfff2a0 },
  },
}

// The key items: the balls drawn round with their marks, the HMs as discs like the TMs, and
// the Itemfinder, the Super Repel, the Safari Pass, and the Bicycle drawn here
const O = 0x313131
// A ball: its top in a color with its own marks, a white bottom, a band and a button
function ball(top, marks = {}) {
  const N = 16
  const m = (N - 1) / 2
  const rows = []
  for (let y = 0; y < N; y++) {
    let row = ''
    for (let x = 0; x < N; x++) {
      const d = Math.hypot(x - m, y - m)
      const button = Math.hypot(x - m, y - m) < 2.2
      let c = '.'
      if (d <= m + 0.5) c = d > m - 0.6 ? 'o' : y < m - 0.5 ? 't' : y > m + 0.5 ? 'w' : 'o'
      if (button) c = Math.hypot(x - m, y - m) < 1.3 ? 'w' : 'o'
      if (c === 't' && marks.at?.(x, y)) c = 'k'
      if (c === 't' && marks.at2?.(x, y)) c = 'K'
      if (c === 't' && x + y < m + 2 && d > m - 3 && d < m - 1.5) c = 's'
      row += c
    }
    rows.push(row)
  }
  return { rows, colors: { o: O, t: top, w: 0xf4f4f8, s: 0xffffff, k: marks.color ?? top, K: marks.color2 ?? top } }
}
const tinted = (name, at, more = {}) => ball(ballNamed(name).top, { at, color: ballNamed(name).mark, ...more })
// The Poké Ball plain, its red top unmarked, from 1.4.5 for the Box card of a mon caught in one
const poke = tinted('Poké Ball', () => false)
const great = tinted('Great Ball', (x, y) => y >= 3 && y <= 5 && (x === 3 || x === 4 || x === 11 || x === 12))
const ultra = tinted('Ultra Ball', (x, y) => (x === 3 || x === 4 || x === 11 || x === 12) && y >= 2 && y <= 6)
// The GS Ball: a gold top with a darker gold band, a silver bottom
const GS = ball(0xe8b830, { at: (x, y) => y === 5 && x >= 3 && x <= 12, color: 0xb88a20 })
const GS_BALL = { ...GS, colors: { ...GS.colors, w: 0xc8ccd8 } }
const master = tinted('Master Ball', (x, y) => (y === 4 && (x === 3 || x === 12)) || (y >= 3 && y <= 5 && x >= 6 && x <= 9 && (x === 6 || x === 9 || y === 3)))

// Kurt's balls, each its top and marks as apricorns.js colors them, a second mark color on two
const KURT_BALL_ICONS = {
  'Level Ball': tinted('Level Ball', (x, y) => y >= 4 && y <= 5, { at2: (x, y) => y === 3 && x >= 6 && x <= 9, color2: 0xf0c830 }),
  'Lure Ball': tinted('Lure Ball', (x, y) => (y === 2 || y === 4) && x >= 5 && x <= 10),
  'Moon Ball': tinted('Moon Ball', (x, y) => (x === 4 && y >= 3 && y <= 5) || (x === 5 && (y === 2 || y === 6)) || (x === 6 && y === 2)),
  'Friend Ball': tinted('Friend Ball', (x, y) => (x >= 7 && x <= 8 && y >= 1 && y <= 6) || (y === 4 && x >= 4 && x <= 11)),
  'Love Ball': tinted('Love Ball', (x, y) => (y === 2 && (x === 6 || x === 9)) || (y === 3 && x >= 5 && x <= 10) || (y === 4 && x >= 6 && x <= 9) || (y === 5 && x >= 7 && x <= 8)),
  'Heavy Ball': tinted('Heavy Ball', (x, y) => y === 3 || y === 5),
  'Fast Ball': tinted('Fast Ball', (x, y) => y >= 3 && y <= 5 && (x <= 4 || x >= 11), { at2: (x, y) => y === 2 && x >= 6 && x <= 9, color2: 0xf0b020 }),
}

// An Apricorn: a round fruit in its color, light on its upper left and shaded on its lower right,
// a pale cap round its stem on top, and a little leaf; o the outline, c its color, C its shade, h
// its light, p the cap, s the stem, l the leaf
function apricornIcon([color, shade, light]) {
  const rows = []
  for (let y = 0; y < 16; y++) {
    let row = ''
    for (let x = 0; x < 16; x++) {
      const d = Math.hypot(x - 7.5, y - 9.5)
      let p = '.'
      if (d <= 6.1) p = d > 5 ? 'o' : x + y > 20 ? 'C' : 'c'
      if (p === 'c' && Math.hypot(x - 5, y - 7.5) < 1.3) p = 'h'
      if (p !== '.' && p !== 'o' && y <= 5 && x >= 5 && x <= 10) p = 'p'
      if ((x === 7 || x === 8) && y >= 2 && y <= 4) p = y === 2 ? 'o' : 's'
      if ((y === 2 && x >= 9 && x <= 11) || (y === 1 && x >= 10 && x <= 11)) p = 'l'
      row += p
    }
    rows.push(row)
  }
  return { rows, colors: { o: O, c: color, C: shade, h: light, p: 0xf0e0b0, s: 0x6a4a2a, l: 0x4aa040 } }
}
const APRICORN_ICONS = Object.fromEntries(APRICORN_COLORS.map((color) => [apricornItem(color), apricornIcon(APRICORN_INKS[color])]))

// The Itemfinder: a screen of green dots, a blinking red light up its antenna, and buttons; w
// its light edge, d its body, e its shade, L and l the screen, x a button
const ITEMFINDER = {
  rows: [
    '..........ooo...',
    '..........oRo...',
    '...........o....',
    '...ooooooooooo..',
    '..owwwwwwwwwweo.',
    '..owoooooooooeo.',
    '..owoLlLlLlLoeo.',
    '..owolLlLlLloeo.',
    '..owoLlLlLlLoeo.',
    '..owoooooooooeo.',
    '..owddddddddeeo.',
    '..owdxodxodxdeo.',
    '..owddddddddeeo.',
    '..owdxodxodxdeo.',
    '..oeeeeeeeeeeeo.',
    '...ooooooooooo..',
  ],
  colors: { o: O, w: 0xd8d8e4, d: 0x9090a4, e: 0x5a5a6a, L: 0x8ef07a, l: 0x4aa040, x: 0x3a3a48, R: 0xe03030 },
}
// The Super Repel: a spray can, its gold nozzle, a label with a red band; w its shine, p and v
// its body and shade, k the label's rim
const REPEL = {
  rows: [
    '......oooo......',
    '.....oYYyyo.....',
    '.....oyyyyo.....',
    '....oooooooo....',
    '...owppppppvo...',
    '...owppppppvo...',
    '...owpppppvvo...',
    '...okkkkkkkko...',
    '...okWWWWWWko...',
    '...okWRRRRWko...',
    '...okWWWWWWko...',
    '...okkkkkkkko...',
    '...owppppppvo...',
    '...owpppppvvo...',
    '...ovvvvvvvvo...',
    '....oooooooo....',
  ],
  colors: { o: O, Y: 0xf8e070, y: 0xd0a020, w: 0xd8b8f8, p: 0x9a5ad0, v: 0x6a3a98, k: 0x4a2a6a, W: 0xf4f4f8, R: 0xe03030 },
}
// The Safari Pass: a green card with a photo and lines of print; L its light edge, D its shade
const SAFARI_PASS = {
  rows: [
    '................',
    '................',
    '.oooooooooooooo.',
    '.oLLLLLLLLLLLLo.',
    '.oLwwwwLgggggDo.',
    '.oLwkkwLgYYYgDo.',
    '.oLwkkwLgggggDo.',
    '.oLwwwwLgYYYYDo.',
    '.oLLLLLLgggggDo.',
    '.ogggggggggggDo.',
    '.oDDDDDDDDDDDDo.',
    '.oooooooooooooo.',
    '................',
    '................',
    '................',
    '................',
  ],
  colors: { o: O, L: 0x8fd878, g: 0x58b048, D: 0x2a7a2a, w: 0xf4f4e0, k: 0x5a3a20, Y: 0xf4f4e0 },
}
// A bicycle: two wheels, dark tires round grey rims and spokes, a red frame from hub to seat to
// bars with its light side, a brown seat, and black grips
function bicycle() {
  const N = 16
  const g = Array.from({ length: N }, () => Array(N).fill('.'))
  const put = (x, y, c) => x >= 0 && x < N && y >= 0 && y < N && (g[y][x] = c)
  for (const cx of [3, 12]) {
    const cy = 11
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const d = Math.hypot(x - cx, y - cy)
      if (d < 4.4 && d >= 3.5) put(x, y, 'o')
      else if (d < 3.5 && d >= 2.5) put(x, y, 't')
      else if (d < 2.5 && d >= 1.8) put(x, y, 'g')
      else if (d < 1.8 && (x === cx || y === cy)) put(x, y, 's')
    }
    put(cx, cy, 'd')
  }
  const line = (x0, y0, x1, y1, c) => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))
    for (let i = 0; i <= n; i++) put(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), c)
  }
  line(3, 11, 6, 6, 'r')
  line(6, 6, 11, 6, 'R')
  line(6, 6, 7, 11, 'r')
  line(3, 11, 7, 11, 'r')
  line(7, 11, 11, 6, 'r')
  line(11, 6, 12, 11, 'r')
  line(10, 3, 11, 6, 'r')
  put(4, 5, 'b'); put(5, 5, 'b'); put(6, 5, 'b'); put(7, 5, 'b')
  put(9, 3, 'k'); put(10, 3, 'o'); put(11, 3, 'k')
  return { rows: g.map((r) => r.join('')), colors: { o: O, t: 0x3a3a48, g: 0xb8b8c8, s: 0x8a8a9a, d: 0x5a5a6a, r: 0xd02828, R: 0xff6a5a, b: 0x7a4a28, k: 0x202028 } }
}
const BICYCLE = bicycle()
// The fossils of the errands: the Helix's spiral, the Dome's ridged shell, and the Old Amber
// with a speck of something inside, each lit at its top left and shaded at its bottom right
const lit = (art, body) => ({
  ...art,
  rows: art.rows.map((row, y) => [...row].map((c, x) => (c !== body ? c : x + y < 11 ? 'W' : x + y > 19 ? 'M' : c)).join('')),
})
const HELIX_FOSSIL = {
  rows: [
    '................', '.....oooooo.....', '...ooLLLLLLoo...', '..oLLddddddLLo..', '.oLLdLLLLLLdLLo.', '.oLdLLddddLLdLo.', 'oLLdLdLLLLdLdLLo', 'oLdLdLLooLLdLdLo',
    'oLdLdLLLLdLLdLLo', 'oLdLLddddLLdLLo.', '.oLdLLLLLLdLLo..', '.oLLddddddLLo...', '..oLLLLLLLLo....', '...ooLLLLoo.....', '.....oooo.......', '................',
  ],
  colors: { o: O, L: 0xd8b080, d: 0x8a5a30, W: 0xf0d4a8, M: 0xb08858 },
}
const DOME_FOSSIL = {
  rows: [
    '................', '................', '................', '.....oooooo.....', '...ooLLLLLLoo...', '..oLLLdLLdLLLo..', '.oLLLdLLLLdLLLo.', '.oLLdLLLLLLdLLo.',
    'oLLLdLLLLLLdLLLo', 'oLLdLLLLLLLLdLLo', 'oddddddddddddddo', 'oLLLLLLLLLLLLLLo', '.oooooooooooooo.', '................', '................', '................',
  ],
  colors: { o: O, L: 0xb89870, d: 0x6a5038, W: 0xd8c0a0, M: 0x947858 },
}
const OLD_AMBER = {
  rows: [
    '................', '.......oo.......', '......oAAo......', '.....oAwAAo.....', '....oAwAAAAo....', '...oAwAAAAAAo...', '...oAAAAAAAAo...', '..oAAAAddAAAAo..',
    '..oAAAdkkdAAAo..', '..oAAAAddAAAAo..', '..oAAAAAAAAADo..', '...oAAAAAAADo...', '....oAAAAADo....', '.....oooooo.....', '................', '................',
  ],
  colors: { o: O, A: 0xf0a030, w: 0xffe0a0, D: 0xc07018, d: 0xb06818, k: 0x3a2a1a, W: 0xf8c060, M: 0xd88820 },
}

// The berries, 16x16, each its own shape as in the games: o outline, g leaf, G dark leaf, s
// stem, h shine, L light, B body, D shade
const BERRY_LEAVES = { o: 0x313131, g: 0x58a040, G: 0x3a7a2a, s: 0x7a5230 }
const BERRY_ICONS = {
  'Oran Berry': { rows: [
    '......gg.gg.....',
    '.....gGGgGGg....',
    '......ggsgg.....',
    '....oooosoooo...',
    '...oLLLBBBBDDo..',
    '..oLhhLBBBBBDDo.',
    '..oLhLBBBBBBBDo.',
    '.oLLBBBBBDBBBDDo',
    '.oLBBBBBDDDBBBDo',
    '.oBBBBBBBDBBBBDo',
    '.oBBBBBBBBBBBDDo',
    '..oBBBBBBBBBDDo.',
    '..oDBBBBBBBDDDo.',
    '...oDDBBBDDDDo..',
    '....ooDDDDDoo...',
    '......ooooo.....',
  ], colors: { ...BERRY_LEAVES, h: 0xe6ecff, L: 0x9fb4ff, B: 0x4a63d8, D: 0x2c3f9e } },
  'Pecha Berry': { rows: [
    '.......gg.......',
    '......gGGg......',
    '...ooo.gg.ooo...',
    '..oLLLo..oBBBo..',
    '.oLhhLBooBBBBDo.',
    '.oLhLBBBBBBBBDo.',
    '.oLLBBBBBBBBBDo.',
    '.oLBBBBBBBBBBDo.',
    '.oBBBBBBBBBBDDo.',
    '..oBBBBBBBBBDo..',
    '..oBBBBBBBBDDo..',
    '...oBBBBBBDDo...',
    '....oBBBBDDo....',
    '.....oBBDDo.....',
    '......oDDo......',
    '.......oo.......',
  ], colors: { ...BERRY_LEAVES, h: 0xfff0f6, L: 0xffd1e3, B: 0xf48fb1, D: 0xc2477a } },
  'Razz Berry': { rows: [
    '....g..gg..g....',
    '....gGgGGgGg....',
    '.....gGGGGg.....',
    '....ooBBBBoo....',
    '...oBhBDBhBDo...',
    '..oBhhBDBBBDBo..',
    '..oBBDBBhBDBBo..',
    '..oDBBBDBBBBDo..',
    '..oBhBDBBhBDBo..',
    '...oBBBDBBDBo...',
    '...oDBhBBDBDo...',
    '....oBBBDBBo....',
    '....oDBBBDDo....',
    '.....oBDBDo.....',
    '......oDDo......',
    '.......oo.......',
  ], colors: { ...BERRY_LEAVES, h: 0xff9ec4, B: 0xd81b60, D: 0x8e1240 } },
  'Sitrus Berry': { rows: [
    '........s.......',
    '......ggsgg.....',
    '.....gGGsGGg....',
    '....oooBBBooo...',
    '...oLLBBBBBBDo..',
    '..oLhLBBBDBBBDo.',
    '..oLhBBBDBBBBDo.',
    '.oLBBBBBDBBBBBDo',
    '.oBBBBBDBBBBBBDo',
    '.oBBBBBDBBBBBDDo',
    '.oDBBBBBDBBBBDDo',
    '..oBBBBBDBBBDDo.',
    '..oDBBBBBDBDDDo.',
    '...oDDBBBBDDDo..',
    '....ooDDDDDoo...',
    '......ooooo.....',
  ], colors: { ...BERRY_LEAVES, h: 0xfffde7, L: 0xfff59d, B: 0xfdd835, D: 0xc9a400 } },
}

// The Silph Scope: goggles, their lenses on a red bridge; w their shine, L and D the glass, k
// the strap
const SILPH_SCOPE = {
  rows: [
    '................',
    '................',
    '................',
    '................',
    '..oooo....oooo..',
    '.oLwwLo..oLwwLo.',
    'kowLLLoRRowLLLok',
    'koLLLLoRRoLLLLok',
    '.oLLLDo..oLLLDo.',
    '.oLLDDo..oLLDDo.',
    '..oooo....oooo..',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  colors: { o: O, w: 0xe8fbff, L: 0x7fd8e8, D: 0x3a8aa8, R: 0xd03030, k: 0x3a3a48 },
}

// The Oval Charm: an oval in pink on a little chain, a shine at its top left; k the chain, P and
// D the charm and its shade, w the shine
const OVAL_CHARM = {
  rows: [
    '................',
    '.......kk.......',
    '......k..k......',
    '.......kk.......',
    '......oooo......',
    '....ooPPPPoo....',
    '...oPwwPPPPPo...',
    '...oPwPPPPPPo...',
    '..oPPPPPPPPPPo..',
    '..oPPPPPPPPPPo..',
    '..oPPPPPPPPDPo..',
    '...oPPPPPPDDo...',
    '...oPPPPPDDDo...',
    '....ooPPDDoo....',
    '......oooo......',
    '................',
  ],
  colors: { o: O, k: 0x8a8a92, P: 0xf0a0c0, D: 0xc8708e, w: 0xffffff },
}

// The Legend Radar: a grey hand-held box, a red light up its antenna, a round green screen with a
// ring, a sweep up to the right, and a gold blip; w its light edge, d its body, e its shade, G
// and g the screen and its ring, S the sweep, Y the blip
function legendRadar() {
  const rows = []
  for (let y = 0; y < 16; y++) {
    let row = ''
    for (let x = 0; x < 16; x++) {
      let c = '.'
      if (y <= 1 && x === 11) c = y === 0 ? 'R' : 'o'
      else if (y >= 2 && x >= 2 && x <= 13) {
        c = y === 2 || y === 15 || x === 2 || x === 13 ? 'o' : x === 3 || y === 3 ? 'w' : x === 12 || y === 14 ? 'e' : 'd'
        const d = Math.hypot(x - 7.5, y - 8.5)
        if (d <= 4.6) c = d > 3.9 ? 'o' : Math.abs(d - 2.2) < 0.5 ? 'g' : 'G'
        if (d <= 3.9 && x >= 8 && Math.abs(x - 7.5 - (8.5 - y)) < 0.6) c = 'S'
        if (x === 6 && y === 7) c = 'Y'
      }
      row += c
    }
    rows.push(row)
  }
  return { rows, colors: { o: O, w: 0xd8d8e4, d: 0x9090a4, e: 0x5a5a6a, G: 0x1e5a2a, g: 0x3c8a48, S: 0x8ef07a, Y: 0xf2c230, R: 0xe03030 } }
}
const LEGEND_RADAR = legendRadar()

// Bill's S.S. Ticket: a cream ticket under a blue band with the line's white mark, its words in
// grey and a red tear line
const SS_TICKET = {
  rows: [
    '................', '................', '................', '.oooooooooooooo.',
    '.oBBBBBBBBBBBBo.', '.oBwwBBBBBBBBBo.', '.oBBBBBBBBBBBBo.', '.owwwwwwwwwwwwo.',
    '.owkkkkwwwwRwwo.', '.owwwwwwwwwRwwo.', '.owkkkwwwwwRwwo.', '.owwwwwwwwwRwwo.',
    '.oooooooooooooo.', '................', '................', '................',
  ],
  colors: { o: O, B: 0x3a68c0, w: 0xf4f0e0, k: 0x8a8a9a, R: 0xd03030 },
}
// The S.S. Aqua's ticket to Johto: Bill's ticket, its band the sea's aqua
const SS_AQUA_TICKET = { ...SS_TICKET, colors: { ...SS_TICKET.colors, B: 0x30b0c8 } }
// The Secret Key: a golden key, its ring on the left, its shaft and teeth to the right
const SECRET_KEY = {
  rows: [
    '................', '................', '................', '..oooo..........',
    '.oYYYYo.........', 'oYYooYYo........', 'oYo..oYoooooooo.', 'oYo..oYYYYYYYYo.',
    'oYYooYYoooYoYoo.', '.oYYYYo..oYoYo..', '..oooo....o.o...', '................',
    '................', '................', '................', '................',
  ],
  colors: { o: O, Y: 0xe8c040 },
}

// The SecretPotion: a Potion's bottle, its medicine green
const SECRET_POTION = { ...ITEM_ART.Potion, colors: { ...ITEM_ART.Potion.colors, h: 0xc8f0a0, i: 0x2a6a3a, j: 0x4aa060, k: 0x7ccc84 } }
// Shuckle's Berry Juice: a Potion's bottle of orange juice
const BERRY_JUICE_ICON = { ...ITEM_ART.Potion, colors: { ...ITEM_ART.Potion.colors, h: 0xffe2a8, i: 0xb85a10, j: 0xe88a2a, k: 0xf2b050 } }
// The ice cream stand's Ice Cream: a pink scoop on a waffle cone
const ICE_CREAM_ICON = {
  rows: [
    '................', '.....oooooo.....', '....offffffo....', '...offhfffffo...',
    '...ofhffffffo...', '...offfffffFo...', '...oFfffffFFo...', '....oooooooo....',
    '....oCcCcCco....', '.....oCcCco.....', '.....ocCcCo.....', '......oCco......',
    '......ocCo......', '.......oo.......', '................', '................',
  ],
  colors: { o: 0x313131, f: 0xf4a0c0, F: 0xd87098, h: 0xfff0f6, C: 0xe0a860, c: 0xb87830 },
}

// A wing: a feather up to the right, its quill white from the tip at the lower left, its vane
// colored by how far up it is, a band of colors each its stretch of the length, outlined; o the
// outline, q the quill
function wing(bands) {
  const keys = 'abcdefg'.slice(0, bands.length)
  // Along the feather from its tip (0) to its top (1), and across it
  const fill = (x, y) => {
    const along = (x - 1 + (14 - y)) / 24
    const across = (x - 1 - (14 - y)) / 2
    if (along < 0 || along > 1) return null
    if (along < 0.2) return Math.abs(across) < 0.5 ? 'q' : null
    const half = 3 * Math.sin((Math.PI * (along - 0.2)) / 0.8) ** 0.6
    if (Math.abs(across) > half) return null
    return Math.abs(across) < 0.5 ? 'q' : keys[Math.min(keys.length - 1, Math.floor(((along - 0.2) / 0.8) * keys.length))]
  }
  const vane = (x, y) => (fill(x, y) ?? 'q') !== 'q'
  const rows = []
  for (let y = 0; y < 16; y++) {
    let row = ''
    for (let x = 0; x < 16; x++) row += fill(x, y) ?? (vane(x, y - 1) || vane(x, y + 1) || vane(x - 1, y) || vane(x + 1, y) ? 'o' : '.')
    rows.push(row)
  }
  return { rows, colors: { o: O, q: 0xffffff, ...Object.fromEntries(bands.map((color, i) => [keys[i], color])) } }
}
// The Silver Wing in silver shades, and the Rainbow Wing in seven colors
const SILVER_WING = wing([0x9aa4b8, 0xb8c2d4, 0xd4dce8, 0xc4ccdc])
const RAINBOW_WING = wing([0xe03030, 0xf08a28, 0xf2d030, 0x48b848, 0x3078e0, 0x5a48c8, 0xa848c0])

const ITEM_ICONS = {
  ...ITEM_ART,
  'GS Ball': GS_BALL,
  'Silver Wing': SILVER_WING,
  'Rainbow Wing': RAINBOW_WING,
  'Link Cable': LINK_CABLE,
  ...RODS,
  'Poké Ball': poke,
  'Great Ball': great,
  'Ultra Ball': ultra,
  'Master Ball': master,
  ...KURT_BALL_ICONS,
  ...APRICORN_ICONS,
  'HM Surf': tmIcon('Water'),
  'HM Flash': tmIcon('Electric'),
  'HM Cut': tmIcon('Normal'),
  'HM Whirlpool': tmIcon('Water'),
  'HM Strength': tmIcon('Normal'),
  SecretPotion: SECRET_POTION,
  'Berry Juice': BERRY_JUICE_ICON,
  'Ice Cream': ICE_CREAM_ICON,
  'S.S. Ticket': SS_TICKET,
  'S.S. Aqua Ticket': SS_AQUA_TICKET,
  'Secret Key': SECRET_KEY,
  Itemfinder: ITEMFINDER,
  'Super Repel': REPEL,
  'Safari Pass': SAFARI_PASS,
  Bicycle: BICYCLE,
  'Silph Scope': SILPH_SCOPE,
  'Oval Charm': OVAL_CHARM,
  'Legend Radar': LEGEND_RADAR,
  'Helix Fossil': lit(HELIX_FOSSIL, 'L'),
  'Dome Fossil': lit(DOME_FOSSIL, 'L'),
  'Old Amber': lit(OLD_AMBER, 'A'),
  ...BERRY_ICONS,
  ...Object.fromEntries([...GYMS, ...JOHTO_GYMS].map((gym) => [tmItem(gym), tmIcon(gym.type)])),
  ...Object.fromEntries(otherTmItems().map(({ item, type }) => [item, tmIcon(type)])),
}

// Whether an item has a picture of its own
export const hasItemIcon = (item) => Object.hasOwn(ITEM_ICONS, item)
// An item's picture's size in pixels, [width, height]
export const itemSize = (item) => [ITEM_ICONS[item].rows[0].length, ITEM_ICONS[item].rows.length]

// An item's picture as SVG, kept once made, since the bag draws them all at a time; faded, each ink
// a dark grey of its own lightness, as for a ball not yet held
const itemSvgs = new Map()
const fadedInk = (ink) => {
  const grey = Math.round((((ink >> 16) & 0xff) * 0.3 + ((ink >> 8) & 0xff) * 0.59 + (ink & 0xff) * 0.11) * 0.45 + 30)
  return (grey << 16) | (grey << 8) | grey
}
export function itemSvg(item, { faded = false } = {}) {
  const key = faded ? 'faded ' + item : item
  if (!itemSvgs.has(key)) {
    const { rows, colors } = ITEM_ICONS[item]
    const inks = faded ? Object.fromEntries(Object.entries(colors).map(([mark, ink]) => [mark, fadedInk(ink)])) : colors
    itemSvgs.set(key, stampsSvg([stamp(0, 0, rows, inks)], rows[0].length, rows.length))
  }
  return itemSvgs.get(key)
}
