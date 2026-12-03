// The trainer you play as, in pixels, put together from parts in layers: a gender's body with
// its clothes cut as a top, a hairstyle, a cap, a backpack and what hangs on it, something worn
// over it all, and a pin, each part's colors picked from a palette. Two sizes: 24 by 34 for
// the Trainer Card and the creator, drawn as the big trainers are, and 12 by 17 for the scene,
// as the small ones are. A row half as wide as its picture is its left half, the right one
// mirrored from it. A top, and mittens, repaint the body's own pixels by where they fall, so one
// pattern fits both genders and both sizes.
//
// Letters: s skin, S skin in shadow, e an eye's white, k eyes, belt and shoes, m mouth, h hair,
// H its light, c the cap, d its brim or band, w white, j the jacket, J its shade, t the shirt
// or zip, p trousers or skirt, P their shade, b the backpack, B its straps, M a patch on them,
// and fixed ones: y gold, q and Q khaki, o and O goggles, G glasses, x red, n a tie, K Team
// Rocket's black, N a ninja's mask, v and V a medium's robe, L and l a lab coat, z and Z camo,
// u and U a map, R a cape, and 1 to 3 a shiny cap's colors.

import { stamp } from './art.js'
import { stampsSvg } from './paint.js'

export const TRAINER_SIZE = [12, 17]
export const BIG_TRAINER_SIZE = [24, 34]

const mirrored = (width) => (rows) => rows.map((row) => (row.length === width ? row : row + [...row].reverse().join('')))
const big = mirrored(24)
const small = mirrored(12)
const blank = (size, n) => Array(n).fill(size === 'big' ? '............' : '......')

// The face, the same for every body, under the hair and the cap
const BIG_FACE = big([
  '............', '............', '............', '............',
  '.......sssss', '.....sssssss', '....sshhhsss',
  '....ssseksssssseksss....', '....ssskksssssskksss....', '.....sssssssSssssss.....', '.....sssssss',
  '.......ssssmmssss.......', '.......Sssss', '........Ssss',
])
const SMALL_FACE = small(['......', '......', '..ssss', '..skks', '..ssss', '...sssmss...', '....ss'])

// Each gender's body under the face: a jacket open on a shirt and jeans, or a jacket and a
// skirt with boots
const BUILDS = {
  boy: {
    big: big([
      '.....jjjjjtt', '...jjjjjjjtt', '...jjjjjjjtt', '..Jjjjjjjjtt', '.sJjjjjjjjtt', 'ssJjjjjjjjtt', 'ssJjjjjjjjtt', '.sJjjjjjjjtt',
      '....kkkkkkkk', '....pppppppp', '....pppppppp', '....pppppppp', '....ppppppp.', '....ppppP...', '....ppppP...', '....pppP....',
      '....pppP....', '....pppP....', '....kkkk....', '.....kk.....',
    ]),
    small: small(['..jjjt', '.jjjjt', 'sjjjjt', 'sjjjjt', '..pppp', '..pppp', '..ppp.', '..pp..', '..pp..', '..kk..']),
  },
  girl: {
    big: big([
      '......jjjjtt', '....jjjjjjtt', '....jjjjjjtt', '...Jjjjjjjtt', '..sJjjjjjjtt', '.ssJjjjjjjtt', '.ss.jjjjjjtt', '.s..jjjjjjtt',
      '.....kkkkkkk', '.....ppppppp', '....pppppppp', '...ppppppppp', '...PPPPPPPPP', '......ssss..', '......sssS..', '......sssS..',
      '......ssss..', '......kkkk..', '......kkkk..', '.......kk...',
    ]),
    small: small(['...jjt', '..jjjt', '.sjjjt', '.sjjjt', '..pppp', '.ppppp', '...ss.', '...ss.', '...kk.', '...kk.']),
  },
}

// Where the body's parts fall, by size: the torso's rows, the rows under it, and the middle two
// columns
const TORSO = { big: [14, 21], small: [7, 10] }
const MIDDLE = { big: [11, 12], small: [5, 6] }
const inTorso = (size, y) => y >= TORSO[size][0] && y <= TORSO[size][1]
const belowTorso = (size, y) => y > TORSO[size][1]
const isCloth = (c) => c === 'j' || c === 'J' || c === 't'

// Each top, as it repaints the body's pixel c at x, y: none for the jacket as drawn
const TOPS = {
  jacket: null,
  // A sweater closed over the shirt, as your rival wears
  sweater: (c, x, y, size) => (inTorso(size, y) && c === 't' ? 'j' : c),
  // A shirt and two straps in the jacket's color, as Misty wears
  suspenders: (c, x, y, size) => {
    if (!inTorso(size, y) || !isCloth(c)) return c
    const straps = size === 'big' ? [7, 16] : [3, 8]
    return straps.includes(x) ? 'j' : 't'
  },
  // Camouflage over the jacket and the trousers, as Lt. Surge wears
  camo: (c, x, y, size) => {
    if (!(inTorso(size, y) && isCloth(c)) && !(belowTorso(size, y) && (c === 'p' || c === 'P'))) return c
    return (x * 3 + y * 5) % 7 < 2 ? 'z' : (x + 2 * y) % 5 === 0 ? 'Z' : c === 't' ? 'j' : c
  },
  // A kimono closed in a V of white, a red sash at the waist, as Erika wears
  kimono: (c, x, y, size) => {
    if (!inTorso(size, y) || !isCloth(c)) return c
    const [top, bottom] = TORSO[size]
    if (y >= bottom - (size === 'big' ? 1 : 0)) return 'x'
    const [left, right] = MIDDLE[size]
    const span = size === 'big' ? 4 : 1
    const open = span - (y - top)
    return open >= 0 && (x === left - open || x === right + open) ? 'w' : 'j'
  },
  // A suit and a tie, as Giovanni wears
  suit: (c, x, y, size) => (inTorso(size, y) && c === 't' && y > TORSO[size][0] && MIDDLE[size].includes(x) ? 'n' : c),
  // Team Rocket's black, a red R on the chest
  rocket: (c, x, y, size) => {
    const r = size === 'big' ? ['xx.', 'x.x', 'xx.', 'x.x', 'x.x'] : ['x', 'x']
    const [rx, ry] = size === 'big' ? [13, 15] : [7, 8]
    if (inTorso(size, y) && isCloth(c)) return r[y - ry]?.[x - rx] === 'x' ? 'x' : 'K'
    return belowTorso(size, y) && (c === 'p' || c === 'P') ? 'K' : c
  },
  // A medium's robe down to the feet
  robe: (c, x, y, size) => {
    if (inTorso(size, y) && isCloth(c)) return c === 'J' ? 'V' : 'v'
    if (belowTorso(size, y) && 'pPsS'.includes(c)) return c === 'P' || c === 'S' ? 'V' : 'v'
    return c
  },
  // A white lab coat, open on a shirt in the jacket's color, its tails over the hips
  labcoat: (c, x, y, size) => {
    if (inTorso(size, y) && isCloth(c)) return c === 't' ? 'j' : c === 'J' ? 'l' : 'L'
    const tails = size === 'big' ? 3 : 1
    const outer = size === 'big' ? x <= 7 || x >= 16 : x <= 3 || x >= 8
    return belowTorso(size, y) && y <= TORSO[size][1] + tails && outer && 'pPk'.includes(c) ? 'L' : c
  },
  // A researcher's field coat in khaki, open on the shirt, a pocket each side, its tails to the knees
  fieldcoat: (c, x, y, size) => {
    const bottom = TORSO[size][1]
    if (inTorso(size, y) && isCloth(c)) return c === 't' ? 't' : size === 'big' && y >= bottom - 2 && y < bottom && (x === 8 || x === 15) ? 'Q' : c === 'J' ? 'Q' : 'q'
    const tails = size === 'big' ? 5 : 2
    const outer = size === 'big' ? x <= 8 || x >= 15 : x <= 4 || x >= 7
    return belowTorso(size, y) && y <= bottom + tails && outer && 'pPk'.includes(c) ? 'q' : c
  },
  // Professor Oak's own: a long white lab coat, its tails to the knees, over a red shirt
  oakcoat: (c, x, y, size) => {
    const bottom = TORSO[size][1]
    if (inTorso(size, y) && isCloth(c)) return c === 't' ? 'R' : c === 'J' ? 'l' : 'L'
    const tails = size === 'big' ? 5 : 2
    const outer = size === 'big' ? x <= 8 || x >= 15 : x <= 4 || x >= 7
    return belowTorso(size, y) && y <= bottom + tails && outer && 'pPk'.includes(c) ? 'L' : c
  },
  // An Ace Trainer's jacket, a white sash from the shoulder to the hip
  ace: (c, x, y, size) => {
    if (!inTorso(size, y) || !isCloth(c)) return c
    const from = size === 'big' ? 5 + (y - TORSO.big[0]) * 2 : 2 + (y - TORSO.small[0]) * 2
    return x === from || x === from + 1 ? 'w' : c === 't' ? 'j' : c
  },
}

// Each hairstyle in front of the face, and what of it falls behind the body
const HAIRS = {
  short: {
    big: { front: big(['........hhhh', '......hhhHHh', '.....hhhHhhh', '....hhhhhhhh', '...hhhhhhh..', '...hh.......', '...h........']) },
    small: { front: small(['...hhh', '.hhhhh', '..h...']) },
  },
  spiky: {
    big: { front: big(['....h..h..h.', '....hh.hh.hh', '...hhhhhhhhh', '..hhhhHhhhhh', '..hhhhhhh...', '...hhh......', '...h........']) },
    small: { front: small(['.h.h.h', '.hhhhh', '..h...']) },
  },
  long: {
    big: {
      front: big(['.......hhhhh', '.....hhHHhhh', '....hhHhhhhh', '...hhhhhhhhh', '...hhhhhhhh.', '...hhh......', ...Array(8).fill('...hh.......')]),
      back: big([...Array(4).fill('............'), ...Array(15).fill('..hhhh......')]),
    },
    small: { front: small(['...hhh', '.hhhhh', '.hh...', '.h....', '.h....', '.h....']), back: small([...Array(6).fill('......'), ...Array(4).fill('.h....')]) },
  },
  ponytail: {
    big: {
      front: big(['........hhhh', '......hhhHHh', '.....hhhHhhh', '....hhhhhhhh', '...hhhhhhhh.', '...hh.......']),
      back: big([
        '............', '............', '............', '...................hhh..', '...................hHhh.', '....................hhh.',
        ...Array(7).fill('....................hhh.'), '.....................hh.', '.....................h..',
      ]),
    },
    small: { front: small(['...hhh', '.hhhhh', '.h....']), back: small(['......', '.........hh.', '..........hh', '..........hh', '..........h.', '..........h.']) },
  },
  bob: {
    big: { front: big(['.......hhhhh', '.....hhHHhhh', '....hhHhhhhh', '...hhhhhhhhh', '...hhhhhhhh.', '...hhh......', ...Array(5).fill('...hh.......'), '...hhh......']) },
    small: { front: small(['...hhh', '.hhhhh', '.hh...', '.h....', '.hh...']) },
  },
  // Earned: tousled, braided down the front, a side ponytail as Misty's, long and straight as
  // Sabrina's, and bald with tufts at the sides as Blaine's
  messy: {
    big: { front: big(['.....h.hh.h.', '....hhhhhhhh', '...hhHhhhhhh', '..hhhhhhhhhh', '..h.hhhhh.h.', '...hh.h.....', '...h........']) },
    small: { front: small(['..h.hh', '.hhhhh', '.h.h..']) },
  },
  braids: {
    big: {
      front: big([
        '.......hhhhh', '.....hhHHhhh', '....hhHhhhhh', '...hhhhhhhhh', '...hhhhhhhh.', '...hh.......', '...hh.......', '...hh.......', '...hh.......',
        '..hHh.......', '..hhh.......', '..hHh.......', '..hhh.......', '..hHh.......', '..hhh.......', '..hHh.......', '...h........',
      ]),
    },
    small: { front: small(['...hhh', '.hhhhh', '.h....', '.h....', '.h....', '.H....', '.h....', '.H....']) },
  },
  side: {
    big: {
      front: big(['........hhhh', '......hhhHHh', '.....hhhHhhh', '....hhhhhhhh', '...hhhhhhhh.', '...hh.......']),
      back: ['........................', '..hhh...................', '.hhhh...................', '.hHhh...................', '..hhh...................', '..hhh...................', '...hh...................'],
    },
    small: { front: small(['...hhh', '.hhhhh', '.h....']), back: ['............', '.hh.........', 'hhh.........', '.hh.........'] },
  },
  straight: {
    big: {
      front: big(['.......hhhhh', '.....hhhhhhh', '....hhhhhhhh', '...hhhhhhhhh', '...hHhhhhhhh', '...hHh......', ...Array(8).fill('...hH.......')]),
      back: big([...Array(4).fill('............'), ...Array(22).fill('..hhhh......')]),
    },
    small: { front: small(['...hhh', '.hhhhh', '.hh...', '.hh...', '.hh...', '.hh...']), back: small([...Array(6).fill('......'), ...Array(6).fill('.h....')]) },
  },
  bald: {
    big: { front: big(['............', '............', '.........sss', '.......sssss', '...hhsssssss', '...hh.......', '...hh.......']) },
    small: { front: small(['......', '...sss', '.h....']) },
  },
}

// Each cap, over the hair: a cap with its white front and brim, a beanie with its band, and a
// wide-brimmed hat, and those earned along the way
const CAPS = {
  none: { big: [], small: [] },
  cap: {
    big: big(['........cccc', '......cccccw', '.....ccccwww', '....cccccwww', '...ccccccccc', '..dddddddddd']),
    small: small(['...ccw', '..cccc', '.ddddd']),
  },
  beanie: {
    big: big(['..........dd', '.......ccccc', '.....ccccccc', '....cccccccc', '...ddddddddd', '...ddddddddd']),
    small: small(['...ccc', '..cccc', '..dddd']),
  },
  hat: {
    big: big(['........cccc', '.......ccccc', '......cccccc', '.....ddddddd', 'cccccccccccc', '.ccccccccccc']),
    small: small(['...ccc', '..dddd', 'cccccc']),
  },
  // The Champion's cap with its gold front, and the Safari's khaki helmet
  champion: {
    big: big(['........cccc', '......cccccy', '.....ccccyyy', '....cccccyyy', '...ccccccccc', '..yyyyyyyyyy']),
    small: small(['...ccy', '..cccc', '.yyyyy']),
  },
  safari: {
    big: big(['.........qqq', '.......qqqqq', '......qqqqqq', '.....qqqqqqq', '....QQQQQQQQ', '.qqqqqqqqqqq']),
    small: small(['...qqq', '..QQQQ', 'qqqqqq']),
  },
  // A cap shining in a shiny's colors, a bike helmet with its vents, a fisher's bucket hat, an
  // explorer's hat, and the year's: a witch's hat, a bobble hat, and a party hat
  shiny: {
    big: big(['........cccc', '......ccccc1', '.....cccc122', '....ccccc123', '...ccccccccc', '..dddddddddd']),
    small: small(['...cc1', '..cccc', '.ddddd']),
  },
  helmet: {
    big: big(['........cccc', '......cccwcc', '.....ccwccwc', '....cccccccc', '...ccccccccc', '...ddddddddd']),
    small: small(['...cwc', '..cccc', '..dddd']),
  },
  fisher: {
    big: big(['............', '.......ccccc', '......cccccc', '......dddddd', '....cccccccc', '..cccccccccc']),
    small: small(['...ccc', '..dddd', '.ccccc']),
  },
  explorer: {
    big: big(['........c.cc', '.......ccccc', '......cccccc', '......dddddd', 'cccccccccccc', '............']),
    small: small(['...c.c', '..dddd', 'cccccc']),
  },
  witch: {
    big: big(['...........c', '..........cc', '.........ccc', '........dddd', '.....ccccccc', 'cccccccccccc']),
    small: small(['.....c', '...ddd', 'cccccc']),
  },
  bobble: {
    big: big(['..........ww', '.......ccccc', '.....ccccccc', '....cccccccc', '...ddddddddd', '...ddddddddd']),
    small: small(['.....w', '..cccc', '..dddd']),
  },
  party: {
    big: big(['...........y', '..........cc', '.........ycc', '........cccc', '.......yyyyy', '......cccccc']),
    small: small(['.....y', '....cc', '...yyy']),
  },
}

// What's worn over it all: goggles on the forehead, glasses, a scarf in the cap's color, a
// headband, a ninja's mask, a moustache in the hair's color, or mittens in the cap's color,
// which paint the hands
const EXTRAS = {
  none: { big: [], small: [] },
  goggles: {
    big: big(['............', '............', '............', '............', '...OOOOOOOOO', '....OoooO...', '....OOOOO...']),
    small: small(['......', '.OOOOO', '..OoO.']),
  },
  // Sunglasses, their dark lenses catching the light
  glasses: {
    big: big([...blank('big', 6), '......GGGG..', '......GoNGGG', '......GNNG..', '.......GG...']),
    small: small([...blank('small', 3), '..GNNG']),
  },
  scarf: {
    big: [...big([...blank('big', 13), '......cccccc', '.....ccccccc']), '...............dd.......', '...............dd.......'],
    small: [...small([...blank('small', 6), '..cccc']), '........c...'],
  },
  // A researcher's round glasses, a ring round each eye, its rims in a color of their own
  specs: {
    big: big([...blank('big', 6), '.......gg...', '......g..ggg', '......g..g..', '.......gg...']),
    small: small([...blank('small', 3), '..g..g']),
  },
  headband: {
    big: big([...blank('big', 4), '...xxxxxxxxx']),
    small: small([...blank('small', 2), '.xxxxx']),
  },
  mask: {
    big: big([...blank('big', 9), '.....NNNNNNN', '.....NNNNNNN', '.......NNNNN', '.......NNNNN', '........NNNN']),
    small: small([...blank('small', 4), '..NNNN', '...NNN', '....NN']),
  },
  moustache: {
    big: big([...blank('big', 10), '........hhhh', '........h...']),
    small: small([...blank('small', 4), '...hhh']),
  },
  mittens: { big: [], small: [], paint: (c, x, y, size) => (inTorso(size, y) && (c === 's' || c === 'S') ? 'c' : c) },
}

// A pin on the chest: a heart, or a Poké Ball
const PINS = {
  none: { big: [], small: [] },
  heart: {
    big: [...blank('big', 16).map((r) => r + r), '.....x.x................', '.....xxx................', '......x.................'],
    small: [...blank('small', 8).map((r) => r + r), '..x.........'],
  },
  ball: {
    big: [...blank('big', 16).map((r) => r + r), '.....xx.................', '.....ww.................'],
    small: [...blank('small', 8).map((r) => r + r), '..x.........', '..w.........'],
  },
  master: {
    big: [...blank('big', 16).map((r) => r + r), '.....vv.................', '.....ww.................'],
    small: [...blank('small', 8).map((r) => r + r), '..v.........', '..w.........'],
  },
}

// The backpack: behind the body, showing over the shoulders, and its straps in front, and what
// it may carry: a patch for the Pokédex on its strap, a map, a Link Cable across the chest, or
// in its place the Champion's cape, a gold clasp at the neck
const PACK = {
  big: { back: big([...Array(13).fill('............'), ...Array(9).fill('.bbbbbbbbbbb')]), straps: big([...Array(15).fill('............'), ...Array(6).fill('......B.....')]) },
  small: { back: small([...Array(6).fill('......'), ...Array(5).fill('.bbbbb')]), straps: small([...Array(8).fill('......'), ...Array(3).fill('...B..')]) },
}
const PATCH = {
  big: [...blank('big', 17).map((r) => r + r), '......MM................', '......MM................'],
  small: [...blank('small', 8).map((r) => r + r), '...M........'],
}
const PACK_STYLES = {
  plain: {},
  bronze: { front: PATCH, patch: 0xc07a3a },
  silver: { front: PATCH, patch: 0xc8ccd4 },
  gold: { front: PATCH, patch: 0xe8c030 },
  map: {
    back: {
      big: [...blank('big', 9).map((r) => r + r), '...................uu...', '..................uUu...', '..................uuu...', '..................uUu...'],
      small: [...blank('small', 5).map((r) => r + r), '.........uu.', '.........uu.'],
    },
  },
  // A magnifying glass by the right hand, its glass catching the light
  lens: {
    front: {
      big: [...blank('big', 12).map((r) => r + r), '.....................OO.', '....................OooO', '....................OooO', '.....................OO.', '......................Q.', '......................Q.'],
      small: [...blank('small', 6).map((r) => r + r), '..........OO', '..........Oo', '..........Q.'],
    },
  },
  cable: {
    front: {
      big: Array.from({ length: 22 }, (_, y) => (y < 14 ? '.'.repeat(24) : '.'.repeat(6 + Math.floor((y - 14) * 1.5)) + 'OO').padEnd(24, '.').slice(0, 24)),
      small: Array.from({ length: 11 }, (_, y) => (y < 7 ? '.'.repeat(12) : '.'.repeat(3 + (y - 7) * 2) + 'O').padEnd(12, '.').slice(0, 12)),
    },
  },
  cape: {
    cape: true,
    front: { big: big([...blank('big', 14), '..........yy']), small: small([...blank('small', 7), '.....y']) },
    back: { big: big([...blank('big', 13), ...Array(17).fill('.RRRRRRRRRRR')]), small: small([...blank('small', 6), ...Array(8).fill('.RRRRR')]) },
  },
}

// The palettes each part picks from, a color and its shade
export const SKINS = [[0xf2c9a0, 0xc99a70], [0xe7b98e, 0xb88a5e], [0xc68e5e, 0x9a6a40], [0x8d5a3a, 0x6a4028]]
export const HAIR_COLORS = [[0x6a4428, 0x8a6038], [0x2a2a30, 0x50505a], [0xe0b848, 0xf4d878], [0xc0482a, 0xe07050], [0x3a5ab0, 0x6080d0], [0xd870a0, 0xf098c0], [0xb8b8bc, 0xe4e4e8]]
// The types' colors, for a gold Type Medal's clothes
export const TYPE_COLORS = {
  Normal: 0xa8a878, Fire: 0xf08030, Water: 0x6890f0, Grass: 0x78c850, Electric: 0xf8d030, Ice: 0x98d8d8, Fighting: 0xc03028, Poison: 0xa040a0,
  Ground: 0xe0c068, Flying: 0xa890f0, Psychic: 0xf85888, Bug: 0xa8b820, Rock: 0xb8a038, Ghost: 0x705898, Dragon: 0x7038f8,
  Dark: 0x705848, Steel: 0xb8b8d0,
}
export const shade = (color) => [16, 8, 0].reduce((sum, at) => sum + (Math.round(((color >> at) & 255) * 0.72) << at), 0)
export const typeColorKey = (type) => type.toLowerCase() + 'Type'
export const CLOTHES = {
  red: [0xd03a2a, 0x9a2a20],
  blue: [0x3a5ab0, 0x2a4080],
  green: [0x3a9a4a, 0x2a7034],
  yellow: [0xe8c030, 0xb8902a],
  purple: [0x7a4ab0, 0x583488],
  black: [0x3a3a44, 0x24242c],
  white: [0xe8e8ec, 0xb8b8c0],
  orange: [0xe8803a, 0xb85e28],
  // Earned: the Safari outfit's khaki, the Trainer levels' pink, teal, grey, gold, and silver,
  // and their neon and pastels,
  // and a type's color for its gold Type Medal
  khaki: [0xc8b078, 0x9a8458],
  pink: [0xf08cb4, 0xc06a90],
  teal: [0x2ab0a0, 0x1a8478],
  grey: [0x8a8a92, 0x66666e],
  gold: [0xd8b030, 0xa8841a],
  silver: [0xc8ccd4, 0x9a9ea8],
  // And the Trainer levels past the Challenge's: neon, then pastels
  lime: [0x9ae03a, 0x6aa828],
  magenta: [0xe83ab0, 0xb02a86],
  cyan: [0x3ad8e8, 0x28a4b0],
  mint: [0xa8e8c8, 0x7ab89a],
  lavender: [0xc8b4e8, 0x9a88b8],
  peach: [0xf8c8a8, 0xc89a7a],
  ...Object.fromEntries(Object.entries(TYPE_COLORS).map(([type, color]) => [typeColorKey(type), [color, shade(color)]])),
}

export const CLOTHES_KEYS = Object.keys(CLOTHES)

// A look's colors by letter
export function inks(look) {
  const [skin, skinShade] = SKINS[look.skin]
  const [hair, hairLight] = HAIR_COLORS[look.hairColor]
  const [cap, capShade] = CLOTHES[look.capColor]
  const [jacket, jacketShade] = CLOTHES[look.jacket]
  const [legs, legsShade] = CLOTHES[look.legs]
  const [pack, packShade] = CLOTHES[look.pack]
  const [rims] = CLOTHES[look.specsColor]
  return {
    s: skin, S: skinShade, e: 0xffffff, k: 0x2a2a2a, m: 0xb05040, h: hair, H: hairLight,
    c: cap, d: capShade, w: 0xf4f4f4, j: jacket, J: jacketShade, t: 0xf0f0f0, p: legs, P: legsShade, b: pack, B: packShade,
    M: PACK_STYLES[look.packStyle].patch ?? packShade,
    y: 0xe8c030, q: 0xd8c08a, Q: 0x9a8458, o: 0x80c8e8, O: 0x3a3a44, G: 0x2a2a30, x: 0xd03a3a, n: 0x8a1a2a, K: 0x2a2a30, N: 0x3a3a5a,
    v: 0x6a3a8a, V: 0x4a2a6a, L: 0xf2f2f2, l: 0xc8c8d0, z: 0x4a5a2a, Z: 0x8a7a4a, u: 0xe8d8a8, U: 0xb89a68, R: 0xb82a2a,
    1: 0xe85050, 2: 0xe8d040, 3: 0x50a0e8, g: rims,
  }
}

// The body's rows as the look wears them: its eyes squinting, if so, and repainted by its top
// and by mittens
function bodyRows(look, size) {
  const face = size === 'big' ? BIG_FACE : SMALL_FACE
  const top = TOPS[look.top]
  const mittens = EXTRAS[look.extra].paint
  const squint = look.eyes === 'squint' && size === 'big'
  return [...face, ...BUILDS[look.build][size]].map((row, y) =>
    [...row]
      .map((c, x) => {
        let painted = squint && y === 7 && (c === 'e' || c === 'k') ? 's' : c
        if (top) painted = top(painted, x, y, size)
        return mittens ? mittens(painted, x, y, size) : painted
      })
      .join(''),
  )
}

// A look's stamps at x, y, the one in front first, as stampsSvg and the scene read them
export function trainerStamps(look, size, x = 0, y = 0) {
  const colors = inks(look)
  const at = (rows) => stamp(x, y, rows, colors)
  const hair = HAIRS[look.hair][size]
  const cap = CAPS[look.cap][size]
  // A cap hides the hair's top, down to its brim, the hair at the sides showing under it
  const front = hair.front.map((row, y) => (y < cap.length - 1 ? '.'.repeat(row.length) : row))
  const pack = PACK_STYLES[look.packStyle]
  const straps = pack.cape ? [] : PACK[size].straps
  const packBack = pack.cape ? pack.back[size] : PACK[size].back
  const carried = !pack.cape && pack.back ? pack.back[size] : []
  return [PINS[look.pin][size], EXTRAS[look.extra][size], cap, front, pack.front?.[size] ?? [], straps, bodyRows(look, size), hair.back?.length ? hair.back : [], carried, packBack]
    .filter((rows) => rows.length > 0)
    .map(at)
}

// The hands as the body holds them at its sides, by size, the box each falls in either build,
// and a look's stamps at x, y with the right one, or the left too, taken away, for a pose that
// raises them: skin, or mittens. Only the big trainer has a left hand to free.
const HANDS = { right: { big: { x: [21, 23], y: [18, 21] }, small: { x: [10, 11], y: [9, 10] } }, left: { big: { x: [0, 2], y: [18, 21] } } }
export function handFreed(stamps, size, x = 0, y = 0, side = 'right') {
  const freed = side === 'left' ? handFreed(stamps, size, x, y) : stamps
  const box = HANDS[side][size]
  const inBox = (px, py) => px >= x + box.x[0] && px <= x + box.x[1] && py >= y + box.y[0] && py <= y + box.y[1]
  return freed.map((s) => ({ ...s, rows: s.rows.map((row, ry) => [...row].map((c, rx) => ('sSc'.includes(c) && inBox(s.x + rx, s.y + ry) ? '.' : c)).join('')) }))
}

const svgs = new Map()
// The most looks kept drawn, a session rolling many in the creator starting the keep over
const SVGS_KEPT = 200
// A look as SVG, big or small, kept once made
export function trainerSvg(look, size = 'big') {
  const id = size + ' ' + JSON.stringify(look)
  if (!svgs.has(id)) {
    if (svgs.size >= SVGS_KEPT) svgs.clear()
    const [width, height] = size === 'big' ? BIG_TRAINER_SIZE : TRAINER_SIZE
    svgs.set(id, stampsSvg(trainerStamps(look, size), width, height))
  }
  return svgs.get(id)
}

// The look a save starts with before any is made, and fills a part missing from a saved one
export const DEFAULT_LOOK = {
  build: 'boy', skin: 1, eyes: 'open', hair: 'spiky', hairColor: 1, cap: 'cap', capColor: 'red', top: 'jacket', jacket: 'blue', legs: 'blue', pack: 'yellow', packStyle: 'plain', extra: 'none', specsColor: 'yellow', pin: 'none',
}

// The parts the creator picks, in its order: each one's key in a look, its title, and its
// choices as [value, label], the first colors as swatches
const SWATCHES = { red: '🟥', blue: '🟦', green: '🟩', yellow: '🟨', purple: '🟪', black: '⬛', white: '⬜', orange: '🟧', khaki: '🟫' }
const colorLabel = (key) => SWATCHES[key] ?? (key.endsWith('Type') ? key.slice(0, -4)[0].toUpperCase() + key.slice(1, -4) : key[0].toUpperCase() + key.slice(1))
const colorChoices = CLOTHES_KEYS.map((key) => [key, colorLabel(key)])
const titled = (keys, names = {}) => keys.map((key) => [key, names[key] ?? key[0].toUpperCase() + key.slice(1)])
export const LOOK_PARTS = [
  ['build', 'Gender', [['boy', 'Boy'], ['girl', 'Girl']]],
  ['skin', 'Skin', [[0, 'Fair'], [1, 'Light'], [2, 'Tan'], [3, 'Dark']]],
  ['eyes', 'Eyes', titled(['open', 'squint'])],
  ['hair', 'Hair', titled(Object.keys(HAIRS))],
  ['hairColor', 'Hair color', [[0, '🟫'], [1, '⬛'], [2, '🟨'], [3, '🟥'], [4, '🟦'], [5, '🩷'], [6, 'Grey']]],
  ['cap', 'Cap', titled(Object.keys(CAPS))],
  ['capColor', 'Cap color', colorChoices],
  ['top', 'Top', titled(Object.keys(TOPS))],
  ['jacket', 'Top color', colorChoices],
  ['legs', 'Legs', colorChoices],
  ['pack', 'Color', colorChoices],
  ['packStyle', 'Carries', titled(Object.keys(PACK_STYLES))],
  ['extra', 'Extra', titled(Object.keys(EXTRAS), { glasses: 'Sunglasses' })],
  ['specsColor', 'Glasses color', colorChoices],
  ['pin', 'Pin', titled(Object.keys(PINS))],
]

// The outfits earned along the way, and the choices each one opens. The Trainer levels open
// hairstyles, colors, glasses, and a scarf; each gym's leader a part of their look; the story,
// the collection, the journey, the year's days, and friends the rest.
const COLOR_PARTS = ['capColor', 'jacket', 'legs', 'pack', 'specsColor']
const colors = (...keys) => keys.flatMap((key) => COLOR_PARTS.map((part) => part + ':' + key))
export const OUTFITS = {
  hairstyles: ['hair:messy', 'hair:braids'],
  brights: colors('pink', 'teal', 'grey'),
  glasses: ['extra:glasses'],
  scarf: ['extra:scarf'],
  metals: colors('gold', 'silver'),
  neon: colors('lime', 'magenta', 'cyan'),
  masterpin: ['pin:master'],
  pastels: colors('mint', 'lavender', 'peach'),
  brock: ['eyes:squint'],
  misty: ['hair:side', 'top:suspenders'],
  surge: ['top:camo'],
  erika: ['top:kimono', 'extra:headband'],
  koga: ['extra:mask'],
  sabrina: ['hair:straight'],
  blaine: ['hair:bald', 'extra:moustache'],
  giovanni: ['top:suit'],
  goggles: ['extra:goggles'],
  hideout: ['top:rocket'],
  tower: ['top:robe'],
  silph: ['top:labcoat'],
  research: ['top:fieldcoat'],
  research50: ['extra:specs'],
  research100: ['packStyle:lens'],
  research151: ['top:oakcoat'],
  rival: ['top:sweater'],
  champion: ['cap:champion', 'packStyle:cape'],
  safari: ['cap:safari', ...colors('khaki')],
  dex50: ['packStyle:bronze'],
  dex100: ['packStyle:silver'],
  dex151: ['packStyle:gold'],
  shiny: ['cap:shiny'],
  bicycle: ['cap:helmet'],
  fisher: ['cap:fisher'],
  tour: ['cap:explorer', 'packStyle:map'],
  ace: ['top:ace'],
  halloween: ['cap:witch'],
  winter: ['cap:bobble', 'extra:mittens'],
  birthday: ['cap:party'],
  anniversary: ['pin:ball'],
  friendship: ['pin:heart'],
  trade: ['packStyle:cable'],
  ...Object.fromEntries(Object.keys(TYPE_COLORS).map((type) => ['medal' + type, colors(typeColorKey(type))])),
}
const OPENED_BY = Object.fromEntries(Object.entries(OUTFITS).flatMap(([outfit, choices]) => choices.map((choice) => [choice, outfit])))

// Whether a part's choice is one an outfit opens
export const isOutfitChoice = (part, value) => Object.hasOwn(OPENED_BY, part + ':' + value)

// A part's choices with the outfits worn open, the rest of the outfits' left out
export const choicesOpen = (part, choices, worn) => choices.filter(([value]) => !OPENED_BY[part + ':' + value] || worn.includes(OPENED_BY[part + ':' + value]))

// A look picked at random from the choices open with the outfits given, by rand, a function
// giving a number in [0, 1)
export function randomLook(rand, worn = []) {
  return Object.fromEntries(
    LOOK_PARTS.map(([part, , choices]) => {
      const open = choicesOpen(part, choices, worn)
      return [part, open[Math.floor(rand() * open.length)][0]]
    }),
  )
}

// A saved look, each part as saved when it's one of its choices and the default's when not, or
// null with none saved
export function lookOf(saved) {
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return null
  return Object.fromEntries(LOOK_PARTS.map(([part, , choices]) => [part, choices.some(([value]) => value === saved[part]) ? saved[part] : DEFAULT_LOOK[part]]))
}

// A part's value as a button key carries it, a number for the parts picked by number
export function partValue(part, typed) {
  const choice = LOOK_PARTS.find(([key]) => key === part)?.[2].find(([value]) => String(value) === typed)
  return choice ? choice[0] : undefined
}
