// The Garden tab's picture, a garden seen from above and in front, GARDEN_SIZE pixels: the sky of the
// hour over a line of trees, the white fence, the corner of the house and the greenhouse, and on
// the grass the raised beds the garden has grown, the front row first, each with its plant at the
// stage it has grown to; a stepping-stone path and the watering can in front. The season dresses
// it: blossom in spring, red leaves in autumn, snow in winter; a heat wave cracks the beds' soil;
// the greenhouse grows once the garden is grown in full, glowing in winter; the scarecrow stands
// by the back row once Mom sent it, your mon sits on the bench by the house, and the Apricorn
// trees planted rise over the fence among the trees behind, as grown as they are. Over it, moving on
// its own by SMIL so the tab never draws again for it, the helpers at work: the waterer by the
// first bed with drops falling on it, the seed picker in front stooping now and then, and the
// pollinator flying over the beds with pollen drifting down, sparkles over them all while those
// three work, and the night watch on the fence between the back beds, its lantern lit at dusk and
// by night; your mon on the bench, bobbing or asleep; a wild visitor by a plant in flower, or hovering
// over it; the Spearow that snatched a berry circling; the rain or the snow, and the night's light
// over all.

import { APRICORN_INKS } from './apricorns.js'
import { stamp } from './art.js'
import { GARDEN_BERRIES, stageOf } from './garden.js'
import { kept, lift, lightSvg, ROOM_SIZE, shrunk, zsOver } from './rooms.js'
import { sleepingFrame } from './sprites.js'
import { hexOf, stampsPaths, stampsSvg } from './svg.js'

export const GARDEN_SIZE = ROOM_SIZE
const [W, H] = GARDEN_SIZE

// A plant's picture at each stage, 16x16, standing on its mound: d soil, E its shade, l its light,
// g leaf, G dark leaf, f petal, y flower's heart, b the berry's rim, B its body, h its shine
const PLOT_SIZE = 16
const STAGES = [
  [
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '.......EE.......',
    '...lldddddddll..',
    '.ldddEddddEdddl.',
    'ddEdddddEdddddEd',
  ],
  [
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '......gg.gg.....',
    '.....gGGgGGg....',
    '......ggGgg.....',
    '........G.......',
    '........G.......',
    '...lldddddddll..',
    '.ldddEddddEdddl.',
    'ddEdddddEdddddEd',
  ],
  [
    '................',
    '................',
    '................',
    '......gggg......',
    '....ggGgggGg....',
    '...gGgggGgggg...',
    '..gggGgggggGgg..',
    '..gGggggGgggGg..',
    '..ggggGgggGggg..',
    '...gGgggggggG...',
    '....ggGgGgggg...',
    '......ggGg......',
    '.......GG.......',
    '...lldddddddll..',
    '.ldddEddddEdddl.',
    'ddEdddddEdddddEd',
  ],
  [
    '................',
    '................',
    '................',
    '......gfyf......',
    '....ggGgfgGg....',
    '...gGgggGggfyf..',
    '..fyfGgggggGfg..',
    '..gfggggGgggGg..',
    '..ggggGgfyfGgg..',
    '...gGgggfggfG...',
    '....ggGgGgfyf...',
    '......ggGg......',
    '.......GG.......',
    '...lldddddddll..',
    '.ldddEddddEdddl.',
    'ddEdddddEdddddEd',
  ],
  [
    '................',
    '................',
    '................',
    '......gggg......',
    '....gbbgggGbbg..',
    '...gbhBbGggbhBb.',
    '..ggbBBbggGbBBb.',
    '..gGgbbgGbbgbbg.',
    '..ggggGgbhBbGgg.',
    '...gbbggbBBbG...',
    '...bhBbgGbbgg...',
    '...bBBbggGg.....',
    '....bb.GG.......',
    '...lldddddddll..',
    '.ldddEddddEdddl.',
    'ddEdddddEdddddEd',
  ],
]
// The plant's inks, its mound left out, as the bed's soil is under it
const PLANT_INKS = { g: 0x58a040, G: 0x3a7a2a, f: 0xf06292, y: 0xffeb3b }
const plantStamp = (plot, x, y) => {
  const { b, B, h } = GARDEN_BERRIES[plot.berry].colors
  return stamp(x, y, STAGES[stageOf(plot)], { ...PLANT_INKS, b, B, h })
}

const INKS = {
  s: 0x9fd8ff, S: 0xc8ecff, c: 0xffffff, C: 0xe3f2fd, '1': 0xffffff,
  t: 0x3f7f3a, T: 0x2e6130,
  p: 0xf2efe6, P: 0xc9c3b4,
  w: 0xe8d8b8, W: 0xcbb994, r: 0xc0504d, R: 0x8e3634, n: 0x6fa8dc, N: 0x3d6f9e,
  q: 0xbfe6e8, Q: 0x8a9aa0,
  g: 0x6fbf4a, G: 0x58a040, h: 0x82cc5c,
  d: 0x7a5230, E: 0x5a3a20,
  b: 0xb07a45, B: 0x9a6a3a, k: 0x6e4a26,
  o: 0xb0aca4, O: 0x8d8981,
  m: 0x90a4ae, M: 0x607d8b,
}
const SKIES = { day: [0x9fd8ff, 0xc8ecff], dawn: [0xf0b080, 0xf8d8b0], dusk: [0xd07070, 0xf0a080], night: [0x182040, 0x283060] }
// The season's inks over the summer's: the trees' leaves, the grass, and what lies on it, f and y
// its dots, blossom and flowers in spring, fallen leaves in autumn, and snow over all in winter
const SEASON_INKS = {
  spring: { t: 0x4f9a45, T: 0x3a7a38, f: 0xf8bbd0, y: 0xfff59d },
  summer: {},
  autumn: { t: 0xd0782a, T: 0xa04a20, f: 0xe8b030, y: 0xc0502a, g: 0x8aa848, G: 0x6e8c3a, h: 0x9cb454 },
  winter: { t: 0x2e5a3a, T: 0x22442c, f: 0xffffff, y: 0xdde8f0, g: 0xf4f8fc, G: 0xdde8f0, h: 0xe8f0f6 },
}
const inksFor = (sky, season = 'summer') => ({ ...INKS, s: SKIES[sky][0], S: SKIES[sky][1], ...SEASON_INKS[season] })
const rowsOf = (width, height, at) => Array.from({ length: height }, (_, y) => Array.from({ length: width }, (_, x) => at(x, y)).join(''))
const block = (x, y, w, h, ink) => stamp(x, y, rowsOf(w, h, () => ink), INKS)

// The sky over the trees, stars by night and clouds by day, and the grass under it all
const SKY_ROWS = 26
const STARS = new Set(['12,3', '30,8', '47,2', '66,6', '88,3', '104,9', '121,4', '140,7', '153,2', '22,11', '78,10', '133,12'])
const skyRows = (sky) => rowsOf(W, SKY_ROWS, (x, y) => (sky === 'night' && STARS.has(x + ',' + y) ? '1' : y < 5 ? 'S' : 's'))
const CLOUD = ['..cccc...', '.cccccCc.', 'cccccccCC', '.CCCCCCC.']
const treeTop = (x) => 4 + Math.round(3 * Math.sin(x / 5) + 2 * Math.sin(x / 2.3))
const TREES = rowsOf(W, 9, (x, y) => (y >= treeTop(x) ? ((x + y) % 5 === 0 ? 'T' : 't') : '.'))
const GRASS = rowsOf(W, H - SKY_ROWS, (x, y) => ((x * 7 + y * 13) % 23 === 0 ? 'G' : (x * 3 + y * 5) % 31 === 0 ? 'h' : 'g'))
// What the season lays over the trees and the grass: blossom and flowers, fallen leaves, or the
// snow on the treetops; summer lays nothing
const TREE_DOTS = rowsOf(W, 9, (x, y) => (y >= treeTop(x) && (x * 5 + y * 11) % 9 === 0 ? 'f' : '.'))
const TREE_SNOW = rowsOf(W, 9, (x, y) => (y === treeTop(x) || (y === treeTop(x) + 1 && x % 3 === 0) ? 'f' : '.'))
const GRASS_DOTS = rowsOf(W, H - SKY_ROWS, (x, y) => ((x * 11 + y * 17) % 41 === 0 ? 'f' : (x * 13 + y * 7) % 47 === 0 ? 'y' : '.'))
function seasonStamps(season, inks) {
  if (season === 'spring' || season === 'autumn') return [stamp(0, 17, TREE_DOTS, inks), stamp(0, SKY_ROWS, GRASS_DOTS, inks)]
  if (season === 'winter') return [stamp(0, 17, TREE_SNOW, inks)]
  return []
}
// The fence, a picket every six pixels on two rails
const FENCE = rowsOf(W, 13, (x, y) => {
  if (y === 0) return x % 6 === 1 ? 'p' : '.'
  if (y === 4 || y === 9) return 'p'
  if (x % 6 < 3) return x % 6 === 2 ? 'P' : 'p'
  return y === 5 || y === 10 ? 'P' : '.'
})
// The corner of the house, its roof and window, and the greenhouse's panes
const ROOF = ['rrrrrrrrrrrrrrrrrrrrrrrr....', 'RRRRRRRRRRRRRRRRRRRRRRRRRr..', 'rrrrrrrrrrrrrrrrrrrrrrrrrrr.', 'RRRRRRRRRRRRRRRRRRRRRRRRRRRR']
const HOUSE_WINDOW = ['NNNNNNNNNN', 'NnnnnNnnnN', 'NnnnnNnnnN', 'NnnnnNnnnN', 'NNNNNNNNNN', 'NnnnnNnnnN', 'NnnnnNnnnN', 'NNNNNNNNNN']
const GREENHOUSE_AT = [124, 8]
const GREENHOUSE_TOP = ['......QQQQQQQQQQQQQQQQQQQQQQQQ', '....QQqqqqqqqqqqqqqqqqqqqqqqqQ', '..QQqqqqqqQqqqqqqqqQqqqqqqqqqQ', 'QQqqqqqqqqQqqqqqqqqQqqqqqqqqqQ']
const GREENHOUSE = rowsOf(31, 26, (x, y) => ([0, 10, 19, 29].includes(x) || (y % 9 === 8 && x < 30) ? (x === 30 ? '.' : 'Q') : x === 30 ? '.' : 'q'))
// The greenhouse at work: seedlings on a shelf over the fence, its panes green with what grows in
// them, and glowing warm in winter
const GLASS_GREEN = 0xcfeec0
const GLASS_GLOW = 0xfff0b0
const SEEDLINGS = rowsOf(29, 6, (x, y) => ([0, 9, 10, 18, 19].includes(x) || y < 4 - ((x * 5) % 4) ? '.' : (x + y) % 2 === 0 ? 'G' : 'g'))
const SEEDLING_INKS = { g: 0x58a040, G: 0x2e6130 }
// Snow on the roof and the beds' top boards in winter
const SNOW = 0xffffff
// The scarecrow by the back row: straw hat, sack face, red shirt, blue trousers, on its pole
const SCARECROW = [
  '....yyy....', '...yyyyy...', '.YYYYYYYYY.', '...sssss...', '...sKsKs...', '...sssss...',
  'kkrrrrrrrkk', 'y.rrrrrrr.y', '..rrRrrrr..', '..rrrrRrr..', '..nnnnnnn..', '..nn...nn..',
  '.....k.....', '.....k.....', '.....k.....', '.....k.....', '.....k.....', '.....k.....', '....kkk....',
]
const SCARECROW_INKS = { y: 0xe0c060, Y: 0xb08a30, s: 0xd8c090, K: 0x3a2a1a, k: 0x6e4a26, r: 0xc0504d, R: 0x8e3634, n: 0x6fa8dc }
const SCARECROW_AT = [140, 35]
// The bench by the house, where your mon sits
const BENCH = [
  'kBBBBBBBBBBBBBBBBBBk', 'kbbbbbbbbbbbbbbbbbbk', 'k..................k',
  'BBBBBBBBBBBBBBBBBBBB', 'bbbbbbbbbbbbbbbbbbbb', '.k................k.', '.k................k.',
]
const BENCH_AT = [2, 46]
const STONES = [[6, 86], [28, 89], [50, 87], [72, 90], [94, 88], [116, 90], [138, 87]]
const STONE = ['.oooooo.', 'oooooooO', '.OOOOOO.']
const CAN = ['..mmmm...', '.m....m..', 'mmmmmmmmM', 'mmmmmmmM.', 'MMMMMMM..']
const CAN_AT = [146, 78]

// The garden's Apricorn trees over the fence, each at its place in the line of trees, the first
// planted the leftmost, at each stage apricorns.js's treeStage gives, 1 a sapling to 4 bearing
// fruit, its crown the wider the older
const ORCHARD_AT = [28, 82, 102]
const ORCHARD_FOOT = 37
const CROWNS = { 1: [7, 6], 2: [11, 10], 3: [15, 14], 4: [15, 14] }
// Its height at each stage, from the crown's top to its foot
const TREE_TALL = { 1: 20, 2: 25, 3: 29, 4: 29 }
const FRUIT_AT = [[3, 5], [9, 3], [6, 8], [11, 7], [2, 9], [8, 11]]
// w the winter's snow on its crown
const TREE_INKS = { L: 0x4f9a3a, D: 0x2f6e28, k: 0x7a5030, K: 0x553820, f: 0xfff0f4, w: 0xffffff }
// A Green Apricorn's fruit a lighter green, to stand out on the leaves
const FRUIT_ON_LEAVES = { Green: [0xb8dc40, 0x86a828, 0xf0ffb0] }
// A tree's rows, tall in all: a round of leaves darker to the lower right, snowed on top in winter,
// on a trunk down behind the fence; L and D its leaves, k and K its bark, f its blossom, a its
// fruit, A the fruit's shade, h its shine
function apricornTreeRows(stage, tall, snow) {
  const [w, h] = CROWNS[stage]
  const [cx, cy] = [(w - 1) / 2, (h - 1) / 2]
  const leaf = (x, y) => ((x - cx) / (w / 2)) ** 2 + ((y - cy) / (h / 2)) ** 2 <= 1
  const fruit = (x, y) => stage === 4 && FRUIT_AT.some(([fx, fy]) => x - fx >= 0 && x - fx < 2 && y - fy >= 0 && y - fy < 2)
  const crown = rowsOf(w, h, (x, y) => {
    if (!leaf(x, y)) return '.'
    if (snow && !leaf(x, y - 1)) return 'w'
    if (fruit(x, y)) return FRUIT_AT.some(([fx, fy]) => fx === x && fy === y) ? 'h' : (y + x) % 2 === 0 ? 'A' : 'a'
    if (stage === 3 && (x * 7 + y * 5) % 11 === 0) return 'f'
    return (x - cx) / w + (y - cy) / h > 0.2 ? 'D' : 'L'
  })
  const trunk = rowsOf(w, tall - h, (x) => (x === Math.floor(cx) - 1 || x === Math.floor(cx) ? 'k' : x === Math.floor(cx) + 1 ? 'K' : '.'))
  return [...crown, ...trunk]
}
// The garden's trees, as { color, stage }, each in its place, its crown centred over the widest's
// and its foot behind the fence, snowed on in winter
function orchardStamps(trees, snow) {
  return trees.map(({ color, stage }, i) => {
    const [a, A, h] = FRUIT_ON_LEAVES[color] ?? APRICORN_INKS[color]
    const left = ORCHARD_AT[i] + Math.floor((CROWNS[4][0] - CROWNS[stage][0]) / 2)
    return stamp(left, ORCHARD_FOOT - TREE_TALL[stage], apricornTreeRows(stage, TREE_TALL[stage], snow), { ...TREE_INKS, a, A, h })
  })
}

// The beds' places, the front row's three first, then the back row's, each [x, top, width, soil
// rows, front rows]: a top of soil framed in boards over a front of planks
export const BEDS = [[62, 58, 36, 11, 5], [18, 58, 36, 11, 5], [106, 58, 36, 11, 5], [66, 40, 30, 8, 4], [28, 40, 30, 8, 4], [104, 40, 30, 8, 4]]
// soil, cracked dry in a heat wave, the top board under snow in winter
const DRY_SOIL = { d: 0xa07c50, E: 0x5a3a20 }
const CRACKS = ['....E.......E.....', '....E......E......', '...E.EE...E.......', 'EEE....E..E....EE.', '.......E.E...EE...', '.......EE...E.....', '........E..E......', '...EE...E.E.......', '.....E..E.........', '......EE.E........', '.........E........']
const soilAt = (dry) => (i, y) => (dry ? CRACKS[y % CRACKS.length][i % CRACKS[0].length] : (i - 1 + y * 3) % 7 === 0 ? 'E' : 'd')
const bedStamps = ([x, top, w, soil, front], { dry, snow }) => [
  stamp(x, top, rowsOf(w, 1, () => 'b'), snow ? { b: SNOW } : INKS),
  stamp(x, top + 1, rowsOf(w, soil, (i, y) => (i === 0 || i === w - 1 ? 'b' : soilAt(dry)(i, y))), dry ? { ...INKS, ...DRY_SOIL } : INKS),
  block(x, top + 1 + soil, w, 1, 'b'),
  stamp(x, top + 2 + soil, rowsOf(w, front, (i, y) => (y === Math.floor(front / 2) || i % 11 === 0 ? 'k' : 'B')), INKS),
]
// A plant stands mid-bed, its mound's foot on the bed's soil
const plantAt = ([x, top, w, soil]) => [x + Math.floor(w / 2) - PLOT_SIZE / 2, top + soil + 1 - (PLOT_SIZE - 1)]

// The back: everything that stays put, the beds the garden has and what grows on them, back row
// first, dressed for the season, the heat and what the garden has come to
function backStamps(scene) {
  const season = scene.season ?? 'summer'
  const inks = inksFor(scene.sky, season)
  const snow = season === 'winter'
  const glass = scene.glass ? { ...INKS, q: snow ? GLASS_GLOW : GLASS_GREEN } : INKS
  const beds = BEDS.slice(0, scene.plots.length)
  const order = beds.map((bed, i) => i).sort((a, b) => beds[a][1] - beds[b][1])
  return [
    stamp(0, 0, skyRows(scene.sky), inks),
    ...(scene.sky === 'night' ? [] : [stamp(40, 4, CLOUD, INKS), stamp(92, 8, CLOUD, INKS)]),
    stamp(0, 17, TREES, inks),
    stamp(0, SKY_ROWS, GRASS, inks),
    ...seasonStamps(season, inks),
    ...orchardStamps(scene.trees ?? [], snow),
    stamp(0, 2, ROOF, snow ? { r: SNOW, R: 0xdde8f0 } : INKS),
    block(0, 6, 26, 34, 'w'),
    block(25, 6, 1, 34, 'W'),
    stamp(6, 12, HOUSE_WINDOW, INKS),
    block(0, 39, 26, 1, 'W'),
    stamp(...GREENHOUSE_AT, GREENHOUSE_TOP, glass),
    stamp(GREENHOUSE_AT[0], GREENHOUSE_AT[1] + GREENHOUSE_TOP.length, GREENHOUSE, glass),
    ...(scene.glass ? [stamp(GREENHOUSE_AT[0] + 1, 18, SEEDLINGS, SEEDLING_INKS), block(GREENHOUSE_AT[0] + 1, 24, 29, 1, 'k')] : []),
    block(GREENHOUSE_AT[0], 38, 31, 2, 'Q'),
    stamp(0, 25, FENCE, INKS),
    stamp(...BENCH_AT, BENCH, INKS),
    ...(scene.scarecrow ? [stamp(...SCARECROW_AT, SCARECROW, SCARECROW_INKS)] : []),
    ...order.flatMap((i) => [...bedStamps(beds[i], { dry: scene.dry, snow }), ...(scene.plots[i].berry ? [plantStamp(scene.plots[i], ...plantAt(beds[i]))] : [])]),
    ...STONES.map(([x, y]) => stamp(x, y, STONE, INKS)),
    stamp(...CAN_AT, CAN, INKS),
  ]
}
// Stamps drawn in order, the last on top, as stampsSvg has the first on top
const svgOf = (stamps) => stampsSvg([...stamps].reverse(), W, H)

// The helpers at work, each moving through a loop of MOVE_STEPS steps over MOVE_LOOP_S seconds, in
// whole pixels: the waterer bobbing as it sprays, drops falling on the first bed; the seed picker
// stooping now and then; the pollinator flying a figure over the beds, pollen drifting under it
export const MOVE_LOOP_S = 8
const MOVE_STEPS = 32
const HELPER_MOST = 32
const smilMoves = (steps, begin) => `<animateTransform attributeName="transform" type="translate" values="${steps.map(([x, y]) => x + ' ' + y).join(';')}" dur="${MOVE_LOOP_S}s" begin="${begin}s" calcMode="discrete" repeatCount="indefinite"/>`
const smilShown = (shown, begin) => `<animate attributeName="opacity" values="${shown.map((on) => (on ? 1 : 0)).join(';')}" dur="${MOVE_LOOP_S}s" begin="${begin}s" calcMode="discrete" repeatCount="indefinite"/>`
const moving = (steps, begin, inner) => `<g>${smilMoves(steps, begin)}${inner}</g>`
const twinkling = (shown, begin, inner) => `<g opacity="0">${smilShown(shown, begin)}${inner}</g>`
const steps = (at) => Array.from({ length: MOVE_STEPS }, (_, i) => at(i))
const paths = (stamps) => stampsPaths([...stamps].reverse(), W, H)
// A helper's picture standing with its feet on a row, its left edge at x, or its middle at x when
// centred, shrunk to most pixels
function monStamp(name, x, feet, { flip = false, centred = false, most = HELPER_MOST } = {}) {
  const { rows, colors } = shrunk(name, 'default', most)
  const height = rows.length - lift(rows)
  const left = centred ? x - Math.floor(rows[0].length / 2) : x
  return stamp(left, feet - height, rows.slice(0, height).map((row) => (flip ? [...row].reverse().join('') : row)), colors)
}
const DROPS = { w: 0x4fc3f7, W: 0x0288d1 }
const POLLEN = { y: 0xffeb3b, Y: 0xffc107 }
const SPARK = { s: 0xfff59d, S: 0xffd54f }
const DROP = ['w', 'W']
const MOTE = ['y']
const SPARKLE = ['.s.', 'sSs', '.s.']
// The waterer stands left of the front row's first bed on the left, the drops falling over its plant
const WATERER_AT = [2, 76]
const DROPS_OVER = [[27, 49], [32, 47], [37, 50], [42, 48], [30, 52], [40, 52]]
const DROP_FALL = 5
function watererSvg(name, begin) {
  const mon = paths([monStamp(name, ...WATERER_AT)])
  const drops = DROPS_OVER.map(([x, y], k) => moving(steps((i) => [0, ((i + k * 3) % DROP_FALL)]), begin, paths([stamp(x, y, DROP, DROPS)])))
  return moving(steps((i) => [0, i % 4 === 0 ? 1 : 0]), begin, mon) + drops.join('')
}
// The seed picker stands in front of the front row, between the middle bed's plant and the right
// one's, so even a tall one hides neither, stooping a pixel every few steps
const PICKER_AT = [102, 92]
const pickerSvg = (name, begin) => moving(steps((i) => [0, i % 8 < 2 ? 1 : 0]), begin, paths([monStamp(name, ...PICKER_AT, { flip: true, centred: true })]))
// The pollinator flies a wide loop over the beds, over the back row once there is one, else over
// the front, its pollen drifting down after it
const FLIGHT = steps((i) => [Math.round(30 * Math.sin((i / MOVE_STEPS) * 2 * Math.PI)), Math.round(4 * Math.sin((i / MOVE_STEPS) * 4 * Math.PI))])
const POLLINATOR_AT = [72, 40]
const POLLINATOR_LOW = 12
const FRONT_ROW_BEDS = 3
function pollinatorSvg(name, begin, beds) {
  const [x, high] = POLLINATOR_AT
  const feet = beds > FRONT_ROW_BEDS ? high : high + POLLINATOR_LOW
  const mon = moving(FLIGHT, begin, paths([monStamp(name, x, feet)]))
  const pollen = [0, 5, 11, 17, 23, 29].map((lag) => moving(steps((i) => [FLIGHT[(i + MOVE_STEPS - 3) % MOVE_STEPS][0] + (lag % 7) - 3, FLIGHT[(i + MOVE_STEPS - 3) % MOVE_STEPS][1] + ((i + lag) % 8)]), begin, paths([stamp(x + 8, feet + 2, MOTE, POLLEN)])))
  return mon + pollen.join('')
}
// Sparkles over the garden while all three work, each twinkling in its own turn
const SPARKLES = [[48, 34], [96, 30], [140, 46], [56, 54], [120, 56]]
const sparklesSvg = (begin) => SPARKLES.map(([x, y], k) => twinkling(steps((i) => (i + k * 6) % MOVE_STEPS < 4), begin, paths([stamp(x, y, SPARKLE, SPARK)]))).join('')
// The rain's streaks falling over the garden, a tile of them moved down a step at a time
const RAIN_TILE = [20, 8]
const RAIN_INK = 0x9ab0d0
const rainTile = rowsOf(...RAIN_TILE, (x, y) => ((x * 3 + y * 7) % 20 === 0 ? 'v' : '.'))
// In winter the snow, its flakes a pixel each, white, falling a step at a time
function rainSvg(begin, snow) {
  const d = rainTile.flatMap((row, y) => [...row].map((c, x) => (c === 'v' ? `M${x} ${y}h1v${snow ? 1 : 2}h-1z` : ''))).join('')
  const fall = steps((i) => [0, (snow ? i : i * 2) % RAIN_TILE[1]])
  return `<defs><pattern id="garden-rain" width="${RAIN_TILE[0]}" height="${RAIN_TILE[1]}" patternUnits="userSpaceOnUse"><path fill="${hexOf(snow ? SNOW : RAIN_INK)}" d="${d}"/></pattern></defs>${moving(fall, begin, `<rect x="0" y="-${RAIN_TILE[1]}" width="${W}" height="${H + RAIN_TILE[1]}" fill="url(#garden-rain)"/>`)}`
}
// Your mon on the bench, its middle at the bench's, sitting on the seat: bobbing now and then, or
// asleep with its Zs drifting up
const BENCH_MOST = 22
const SEAT = [BENCH_AT[0] + 10, BENCH_AT[1] + 4]
function benchSvg({ name, variant, asleep }, begin) {
  const { rows, colors } = shrunk(name, variant, BENCH_MOST, asleep ? sleepingFrame(name, 'idle', variant) : undefined)
  const height = rows.length - lift(rows)
  const left = SEAT[0] - Math.floor(rows[0].length / 2)
  const mon = paths([stamp(left, SEAT[1] - height, rows.slice(0, height), colors)])
  if (!asleep) return moving(steps((i) => [0, i % 16 === 5 ? -1 : 0]), begin, mon)
  const zs = [0, 4].map((frame) => twinkling(steps((i) => Math.floor(i / 4) % 2 === frame / 4), begin, paths(zsOver(left + rows[0].length - 2, SEAT[1] - height + 2, frame))))
  return mon + zs.join('')
}
// A wild visitor by the plant of the bed it visits, standing on the soil at its right, at the
// front bed's left, facing it, as the seed picker stands at its right, or one that flies hovering
// over it, bobbing; each at its full size
const GUEST_MOST = 30
const GUEST_LEFT = [0]
function guestSvg({ mon, flies, bed }, begin) {
  const [x, y] = plantAt(BEDS[bed])
  const width = shrunk(mon, 'default', GUEST_MOST).rows[0].length
  const shown = flies ? monStamp(mon, x + PLOT_SIZE / 2, y + 3, { centred: true, most: GUEST_MOST })
    : GUEST_LEFT.includes(bed) ? monStamp(mon, x + 3 - width, y + PLOT_SIZE, { most: GUEST_MOST, flip: true })
    : monStamp(mon, x + PLOT_SIZE - 3, y + PLOT_SIZE, { most: GUEST_MOST })
  return moving(steps((i) => [0, flies ? Math.round(2 * Math.sin((i / MOVE_STEPS) * 4 * Math.PI)) : i % 12 === 7 ? -1 : 0]), begin, paths([shown]))
}
// The Spearow that snatched a berry, circling high over the garden
const SPEAROW_MOST = 22
const SPEAROW_AT = [96, 24]
const CIRCLE = steps((i) => [Math.round(40 * Math.cos((i / MOVE_STEPS) * 2 * Math.PI)), Math.round(6 * Math.sin((i / MOVE_STEPS) * 2 * Math.PI))])
// The night watch sits on the fence between the back row's first two beds, rising a pixel now and
// then, its lantern on the post beside it, lit and glowing at dusk and by night
// clear of the lantern even at its widest
const WATCH_AT = [58, 27]
// As tall as the tallest watcher's sprite, so none is shrunk to half
const WATCH_MOST = 26
const LANTERN = ['..k..', '.kkk.', 'kyYyk', 'kYwYk', 'kyYyk', '.kkk.']
const LANTERN_AT = [71, 19]
const LANTERN_INKS = { k: 0x3a2a1a, y: 0x8a7a50, Y: 0x6e5e40, w: 0x9a8a60 }
const LANTERN_LIT = { k: 0x3a2a1a, y: 0xffd54f, Y: 0xffb300, w: 0xfff8e0 }
// A soft glow around it, fading out before it reaches the watcher
const GLOW = `<defs><radialGradient id="lantern-glow"><stop offset="0" stop-color="#ffd54f" stop-opacity="0.45"/><stop offset="1" stop-color="#ffd54f" stop-opacity="0"/></radialGradient></defs><circle cx="${LANTERN_AT[0] + 2}" cy="${LANTERN_AT[1] + 3}" r="10" fill="url(#lantern-glow)"/>`
const watchSvg = (name, begin) => moving(steps((i) => [0, i % 16 < 4 ? -1 : 0]), begin, paths([monStamp(name, ...WATCH_AT, { centred: true, most: WATCH_MOST })]))
// The lantern as a layer of its own, over the night's light so it shines through it, lit or not
const LANTERNS = Object.fromEntries([false, true].map((lit) => [lit, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges">${lit ? GLOW : ''}${paths([stamp(...LANTERN_AT, LANTERN, lit ? LANTERN_LIT : LANTERN_INKS)])}</svg>`]))
export const lanternSvg = (lit) => LANTERNS[lit]
const spearowSvg = (begin) => moving(CIRCLE, begin, paths([monStamp('spearow', ...SPEAROW_AT, { centred: true, most: SPEAROW_MOST })]))

// What moves, over the back: your mon on the bench, as its name, variant and whether asleep, the
// helpers working, as names in their roles, over the garden's beds, a wild
// visitor as { mon, flies, bed }, the Spearow, and the rain or the snow, begun begin seconds into its loop, or null with
// nothing moving
export function gardenMovingSvg({ workers, rain, snow = false, beds = BEDS.length, bench = null, guest = null, spearow = false }, begin = 0) {
  const parts = [
    bench ? benchSvg(bench, begin) : '',
    guest ? guestSvg(guest, begin) : '',
    workers.water ? watererSvg(workers.water, begin) : '',
    workers.grass ? pickerSvg(workers.grass, begin) : '',
    workers.bug ? pollinatorSvg(workers.bug, begin, beds) : '',
    workers.night ? watchSvg(workers.night, begin) : '',
    workers.water && workers.grass && workers.bug ? sparklesSvg(begin) : '',
    spearow ? spearowSvg(begin) : '',
    rain ? rainSvg(begin, snow) : '',
  ].join('')
  return parts ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges">${parts}</svg>` : null
}

// The layers as SVG, each kept once made: the back, an empty front, and the light at dusk, dawn and night
const backs = new Map()
const EMPTY = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"></svg>`
export function gardenRoom(scene) {
  const backKey = JSON.stringify([scene.sky, scene.season, scene.dry, scene.glass, scene.scarecrow, scene.plots.map((plot) => plot.berry && plot.berry + stageOf(plot)), scene.trees])
  return { back: kept(backs, backKey, () => svgOf(backStamps(scene))), front: EMPTY, light: lightSvg(scene.sky) }
}
