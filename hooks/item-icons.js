// Each item's picture for the bag: the PokéAPI sprites in items-art.js, and the Link Cable,
// the gyms' TMs, and the fishing rods, which have none there, drawn here in their style.

import { stamp } from './art.js'
import { BERRY_ITEMS, berryIcon } from './garden.js'
import { GYMS, tmItem } from './gyms.js'
import { ITEM_ART } from './items-art.js'
import { ballNamed } from './keyitems.js'
import { stampsSvg } from './paint.js'

// o outline, w shine, g grey, d dark grey, p cable, q cable's light side
const LINK_CABLE = {
  rows: [
    '..ooooo.............',
    '..owwgo.............',
    '..owggo.............',
    '..oggdo.............',
    '..odddo.............',
    '...oqpo.............',
    '...oqpo.............',
    '..oqqpo.............',
    '.oqqpo..............',
    '.oqpo.........ooooo.',
    '.oqpo.........owwgo.',
    '.oqpo.........owggo.',
    '.oqqpo........oggdo.',
    '..oqqpo.......odddo.',
    '...oqqpo.......oqpo.',
    '....oqqpoo....oqqpo.',
    '.....ooqqppoooqqpo..',
    '.......ooqqqqqqpo...',
    '.........oooooo.....',
  ],
  colors: { o: 0x313131, w: 0xefefff, g: 0xb5b5c5, d: 0x7b7b8c, p: 0x8c63c5, q: 0xb59cef },
}

// A TM: a disc with a hole, a shine at its top left and a shade at its bottom right, in the
// color of its leader's type
const TM_SIZE = 17
const TM_TINTS = { Rock: 0xb8a058, Water: 0x5890e8, Electric: 0xf0c830, Grass: 0x68c050, Poison: 0xa058c0, Psychic: 0xf06898, Fire: 0xf07830, Ground: 0xc89850 }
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
      if (c === 't' && x + y < m + 2 && d > m - 3 && d < m - 1.5) c = 's'
      row += c
    }
    rows.push(row)
  }
  return { rows, colors: { o: O, t: top, w: 0xf4f4f8, s: 0xffffff, k: marks.color ?? top } }
}
const tinted = (name, at) => ball(ballNamed(name).top, { at, color: ballNamed(name).mark })
const great = tinted('Great Ball', (x, y) => y >= 3 && y <= 5 && (x === 3 || x === 4 || x === 11 || x === 12))
const ultra = tinted('Ultra Ball', (x, y) => (x === 3 || x === 4 || x === 11 || x === 12) && y >= 2 && y <= 6)
const master = tinted('Master Ball', (x, y) => (y === 4 && (x === 3 || x === 12)) || (y >= 3 && y <= 5 && x >= 6 && x <= 9 && (x === 6 || x === 9 || y === 3)))

const ITEMFINDER = {
  rows: [
    '...........oo...',
    '..........oro...',
    '.........oo.....',
    '....oooooooo....',
    '...oddddddddo...',
    '...odggggggdo...',
    '...odgllllgdo...',
    '...odgllllgdo...',
    '...odggggggdo...',
    '...oddddddddo...',
    '...odxoddxodo...',
    '...oddddddddo...',
    '...odxoddxodo...',
    '...oddddddddo...',
    '....oooooooo....',
    '................',
  ],
  colors: { o: O, d: 0x9090a4, g: 0x2a4a2a, l: 0x8ef07a, r: 0xe03030, x: 0x5a5a6a },
}
const REPEL = {
  rows: [
    '.....oooooo.....',
    '.....oyyyyo.....',
    '....oooooooo....',
    '....owppppvo....',
    '...owpppppvvo...',
    '...owppppppvo...',
    '...owpwwwwpvo...',
    '...owpwppwpvo...',
    '...owpwwwwpvo...',
    '...owppppppvo...',
    '...owppppppvo...',
    '...owppppppvo...',
    '...owppppppvo...',
    '...oppppppvvo...',
    '....oooooooo....',
    '................',
  ],
  colors: { o: O, y: 0xf0c830, p: 0x9a5ad0, v: 0x6a3a98, w: 0xd8b8f8 },
}
const SAFARI_PASS = {
  rows: [
    '................',
    '................',
    '.oooooooooooooo.',
    '.ogggggggggggdo.',
    '.ogwwgggggggggo.',
    '.owwwwgddddddgo.',
    '.owwwwgggggggg..',
    '.ogwwgddddddgo..',
    '.oggggggggggggo.',
    '.oggggdddddgggo.',
    '.ogggggggggggdo.',
    '.oooooooooooooo.',
    '................',
    '................',
    '................',
    '................',
  ],
  colors: { o: O, g: 0x58b048, d: 0x2a7a2a, w: 0xf4f4e0 },
}
// A bicycle: two wheels, grey rims round dark tires, and a red frame from hub to seat to bars
function bicycle() {
  const N = 16
  const g = Array.from({ length: N }, () => Array(N).fill('.'))
  const put = (x, y, c) => x >= 0 && x < N && y >= 0 && y < N && (g[y][x] = c)
  for (const [cx, cy] of [[3.5, 11], [12.5, 11]]) {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const d = Math.hypot(x + 0.5 - cx - 0.5, y + 0.5 - cy - 0.5)
      if (d < 3.6 && d >= 2.6) put(x, y, 'o')
      else if (d < 2.6 && d >= 1.7) put(x, y, 'g')
    }
    put(Math.round(cx), cy, 'd')
  }
  const line = (x0, y0, x1, y1, c) => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))
    for (let i = 0; i <= n; i++) put(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), c)
  }
  line(4, 11, 7, 6, 'r')
  line(7, 6, 12, 6, 'r')
  line(7, 6, 8, 11, 'r')
  line(4, 11, 8, 11, 'r')
  line(8, 11, 12, 6, 'r')
  line(12, 6, 13, 11, 'r')
  line(11, 3, 12, 6, 'r')
  put(10, 3, 'o'); put(11, 3, 'o'); put(12, 3, 'o')
  put(6, 5, 'o'); put(7, 5, 'o'); put(8, 5, 'o')
  return { rows: g.map((r) => r.join('')), colors: { o: O, r: 0xe03030, g: 0xb8b8c8, d: 0x5a5a6a } }
}
const BICYCLE = bicycle()
// The fossils of the errands: the Helix's spiral, the Dome's ridged shell, and the Old Amber
// with a speck of something inside
const HELIX_FOSSIL = {
  rows: [
    '................', '.....oooooo.....', '...ooLLLLLLoo...', '..oLLddddddLLo..', '.oLLdLLLLLLdLLo.', '.oLdLLddddLLdLo.', 'oLLdLdLLLLdLdLLo', 'oLdLdLLooLLdLdLo',
    'oLdLdLLLLdLLdLLo', 'oLdLLddddLLdLLo.', '.oLdLLLLLLdLLo..', '.oLLddddddLLo...', '..oLLLLLLLLo....', '...ooLLLLoo.....', '.....oooo.......', '................',
  ],
  colors: { o: O, L: 0xd8b080, d: 0x8a5a30 },
}
const DOME_FOSSIL = {
  rows: [
    '................', '................', '................', '.....oooooo.....', '...ooLLLLLLoo...', '..oLLLdLLdLLLo..', '.oLLLdLLLLdLLLo.', '.oLLdLLLLLLdLLo.',
    'oLLLdLLLLLLdLLLo', 'oLLdLLLLLLLLdLLo', 'oddddddddddddddo', 'oLLLLLLLLLLLLLLo', '.oooooooooooooo.', '................', '................', '................',
  ],
  colors: { o: O, L: 0xb89870, d: 0x6a5038 },
}
const OLD_AMBER = {
  rows: [
    '................', '.......oo.......', '......oAAo......', '.....oAwAAo.....', '....oAwAAAAo....', '...oAwAAAAAAo...', '...oAAAAAAAAo...', '..oAAAAddAAAAo..',
    '..oAAAdkkdAAAo..', '..oAAAAddAAAAo..', '..oAAAAAAAAADo..', '...oAAAAAAADo...', '....oAAAAADo....', '.....oooooo.....', '................', '................',
  ],
  colors: { o: O, A: 0xf0a030, w: 0xffe0a0, D: 0xc07018, d: 0xb06818, k: 0x3a2a1a },
}

const ITEM_ICONS = {
  ...ITEM_ART,
  'Link Cable': LINK_CABLE,
  ...RODS,
  'Great Ball': great,
  'Ultra Ball': ultra,
  'Master Ball': master,
  'HM Surf': tmIcon('Water'),
  'HM Flash': tmIcon('Electric'),
  Itemfinder: ITEMFINDER,
  'Super Repel': REPEL,
  'Safari Pass': SAFARI_PASS,
  Bicycle: BICYCLE,
  'Helix Fossil': HELIX_FOSSIL,
  'Dome Fossil': DOME_FOSSIL,
  'Old Amber': OLD_AMBER,
  ...Object.fromEntries(BERRY_ITEMS.map((berry) => [berry, berryIcon(berry)])),
  ...Object.fromEntries(GYMS.map((gym) => [tmItem(gym), tmIcon(gym.type)])),
}

// An item's picture as SVG, kept once made, since the bag draws them all at a time
const itemSvgs = new Map()
export function itemSvg(item) {
  if (!itemSvgs.has(item)) {
    const { rows, colors } = ITEM_ICONS[item]
    itemSvgs.set(item, stampsSvg([stamp(0, 0, rows, colors)], rows[0].length, rows.length))
  }
  return itemSvgs.get(item)
}
