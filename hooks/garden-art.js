// The Garden tab's picture, a garden seen from above and in front, GARDEN_SIZE pixels: the sky of the
// hour over a line of trees, the white fence, the corner of the house and the greenhouse, and on
// the grass the raised beds the garden has grown, the front row first, each with its plant at the
// stage it has grown to; a stepping-stone path and the watering can in front. Over it, moving on
// its own by SMIL so the tab never draws again for it, the helpers at work: the waterer by the
// first bed with drops falling on it, the seed picker in front stooping now and then, and the
// pollinator flying over the beds with pollen drifting down, sparkles over them all while all three
// work; the rain, and the night's light over all.

import { stamp } from './art.js'
import { GARDEN_BERRIES, stageOf } from './garden.js'
import { kept, lift, lightSvg, ROOM_SIZE, shrunk } from './rooms.js'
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
const inksFor = (sky) => ({ ...INKS, s: SKIES[sky][0], S: SKIES[sky][1] })
const rowsOf = (width, height, at) => Array.from({ length: height }, (_, y) => Array.from({ length: width }, (_, x) => at(x, y)).join(''))
const block = (x, y, w, h, ink) => stamp(x, y, rowsOf(w, h, () => ink), INKS)

// The sky over the trees, stars by night and clouds by day, and the grass under it all
const SKY_ROWS = 26
const STARS = new Set(['12,3', '30,8', '47,2', '66,6', '88,3', '104,9', '121,4', '140,7', '153,2', '22,11', '78,10', '133,12'])
const skyRows = (sky) => rowsOf(W, SKY_ROWS, (x, y) => (sky === 'night' && STARS.has(x + ',' + y) ? '1' : y < 5 ? 'S' : 's'))
const CLOUD = ['..cccc...', '.cccccCc.', 'cccccccCC', '.CCCCCCC.']
const TREES = rowsOf(W, 9, (x, y) => (y >= 4 + Math.round(3 * Math.sin(x / 5) + 2 * Math.sin(x / 2.3)) ? ((x + y) % 5 === 0 ? 'T' : 't') : '.'))
const GRASS = rowsOf(W, H - SKY_ROWS, (x, y) => ((x * 7 + y * 13) % 23 === 0 ? 'G' : (x * 3 + y * 5) % 31 === 0 ? 'h' : 'g'))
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
const STONES = [[6, 86], [28, 89], [50, 87], [72, 90], [94, 88], [116, 90], [138, 87]]
const STONE = ['.oooooo.', 'oooooooO', '.OOOOOO.']
const CAN = ['..mmmm...', '.m....m..', 'mmmmmmmmM', 'mmmmmmmM.', 'MMMMMMM..']
const CAN_AT = [146, 78]

// The beds' places, the front row's three first, then the back row's, each [x, top, width, soil
// rows, front rows]: a top of soil framed in boards over a front of planks
export const BEDS = [[62, 58, 36, 11, 5], [18, 58, 36, 11, 5], [106, 58, 36, 11, 5], [66, 40, 30, 8, 4], [28, 40, 30, 8, 4], [104, 40, 30, 8, 4]]
const bedStamps = ([x, top, w, soil, front]) => [
  block(x, top, w, 1, 'b'),
  stamp(x, top + 1, rowsOf(w, soil, (i, y) => (i === 0 || i === w - 1 ? 'b' : (i - 1 + y * 3) % 7 === 0 ? 'E' : 'd')), INKS),
  block(x, top + 1 + soil, w, 1, 'b'),
  stamp(x, top + 2 + soil, rowsOf(w, front, (i, y) => (y === Math.floor(front / 2) || i % 11 === 0 ? 'k' : 'B')), INKS),
]
// A plant stands mid-bed, its mound's foot on the bed's soil
const plantAt = ([x, top, w, soil]) => [x + Math.floor(w / 2) - PLOT_SIZE / 2, top + soil + 1 - (PLOT_SIZE - 1)]

// The back: everything that stays put, the beds the garden has and what grows on them, back row first
function backStamps(scene) {
  const inks = inksFor(scene.sky)
  const beds = BEDS.slice(0, scene.plots.length)
  const order = beds.map((bed, i) => i).sort((a, b) => beds[a][1] - beds[b][1])
  return [
    stamp(0, 0, skyRows(scene.sky), inks),
    ...(scene.sky === 'night' ? [] : [stamp(40, 4, CLOUD, INKS), stamp(92, 8, CLOUD, INKS)]),
    stamp(0, 17, TREES, INKS),
    stamp(0, SKY_ROWS, GRASS, INKS),
    stamp(0, 2, ROOF, INKS),
    block(0, 6, 26, 34, 'w'),
    block(25, 6, 1, 34, 'W'),
    stamp(6, 12, HOUSE_WINDOW, INKS),
    block(0, 39, 26, 1, 'W'),
    stamp(...GREENHOUSE_AT, GREENHOUSE_TOP, INKS),
    stamp(GREENHOUSE_AT[0], GREENHOUSE_AT[1] + GREENHOUSE_TOP.length, GREENHOUSE, INKS),
    block(GREENHOUSE_AT[0], 38, 31, 2, 'Q'),
    stamp(0, 25, FENCE, INKS),
    ...order.flatMap((i) => [...bedStamps(beds[i]), ...(scene.plots[i].berry ? [plantStamp(scene.plots[i], ...plantAt(beds[i]))] : [])]),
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
// centred
function monStamp(name, x, feet, { flip = false, centred = false } = {}) {
  const { rows, colors } = shrunk(name, 'default', HELPER_MOST)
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
function rainSvg(begin) {
  const d = rainTile.flatMap((row, y) => [...row].map((c, x) => (c === 'v' ? `M${x} ${y}h1v2h-1z` : ''))).join('')
  const fall = steps((i) => [0, (i * 2) % RAIN_TILE[1]])
  return `<defs><pattern id="garden-rain" width="${RAIN_TILE[0]}" height="${RAIN_TILE[1]}" patternUnits="userSpaceOnUse"><path fill="${hexOf(RAIN_INK)}" d="${d}"/></pattern></defs>${moving(fall, begin, `<rect x="0" y="-${RAIN_TILE[1]}" width="${W}" height="${H + RAIN_TILE[1]}" fill="url(#garden-rain)"/>`)}`
}
// What moves, over the back: the helpers working, as names in their roles, over the garden's beds,
// and the rain, begun begin seconds into its loop, or null with nothing moving
export function gardenMovingSvg({ workers, rain, beds = BEDS.length }, begin = 0) {
  const parts = [
    workers.water ? watererSvg(workers.water, begin) : '',
    workers.grass ? pickerSvg(workers.grass, begin) : '',
    workers.bug ? pollinatorSvg(workers.bug, begin, beds) : '',
    workers.water && workers.grass && workers.bug ? sparklesSvg(begin) : '',
    rain ? rainSvg(begin) : '',
  ].join('')
  return parts ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges">${parts}</svg>` : null
}

// The layers as SVG, each kept once made: the back, an empty front, and the light at dusk, dawn and night
const backs = new Map()
const EMPTY = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"></svg>`
export function gardenRoom(scene) {
  const backKey = JSON.stringify([scene.sky, scene.plots.map((plot) => plot.berry && plot.berry + stageOf(plot))])
  return { back: kept(backs, backKey, () => svgOf(backStamps(scene))), front: EMPTY, light: lightSvg(scene.sky) }
}
