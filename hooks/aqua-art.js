// The S.S. Aqua at sea, for the banner that calls you to Johto: an evening sky, the sun going down
// behind Johto's coast and its Tin Tower to the west, and the ship heading there, rocking on the
// waves while they roll by. The desktop draws it in a frame of its own, where its SMIL moves it,
// so the tab never draws again for it.

import { stamp } from './art.js'
import { stampsPaths } from './paint.js'

export const AQUA_SIZE = [160, 44]
const [WIDTH, HEIGHT] = AQUA_SIZE
const HORIZON = 26
// The waves' pattern repeats every WAVE_TILE pixels, so a layer moved that far looks as it began
const WAVE_TILE = 16

// The sky's bands, top down, each to the row before the next one's, a checker of both on the row
// they meet
const SKY = [[0, 0x283878], [5, 0x3c4c98], [10, 0x6a5cb0], [15, 0xb070a8], [19, 0xe89878], [23, 0xf8c880]]
const SEA = [[HORIZON, 0x58a0d0], [29, 0x3880c0], [35, 0x2868a8]]
const COLORS = {
  S: 0xf8e8a0, T: 0xf8d070, H: 0x6a5088, J: 0x3a2858, Y: 0xf8d070, G: 0xf8d880,
  w: 0x90d0f0, W: 0xd8f0f8, o: 0x283048, v: 0x283048, p: 0xe8e8f0,
}

// Rows of one key, width wide
const blank = (width = WIDTH) => '.'.repeat(width)
const put = (row, x, key) => (x < 0 || x >= row.length ? row : row.slice(0, x) + key + row.slice(x + 1))

// The sky and the sea's bands as a stamp of their own colors
function bands() {
  const rows = []
  const colors = {}
  const all = [...SKY, ...SEA]
  all.forEach(([, color], i) => (colors[String.fromCharCode(65 + i)] = color))
  for (let y = 0; y < HEIGHT; y++) {
    const i = all.findLastIndex(([top]) => top <= y)
    const key = String.fromCharCode(65 + i)
    const met = i > 0 && all[i][0] === y && y !== HORIZON
    rows.push(met ? [...blank()].map((_, x) => ((x + y) % 2 === 0 ? String.fromCharCode(64 + i) : key)).join('') : key.repeat(WIDTH))
  }
  return stamp(0, 0, rows, colors)
}

// The sun on the horizon, its rim darker, and its light on the water under it
function sun() {
  const [cx, cy, r] = [44, HORIZON, 9]
  const rows = []
  for (let y = 0; y < HEIGHT; y++) {
    let row = blank()
    for (let x = cx - r; x <= cx + r; x++) {
      const d = Math.hypot(x - cx, y - cy)
      if (y < HORIZON && d <= r) row = put(row, x, d > r - 1.5 ? 'T' : 'S')
      // The glitter: short dashes under it, narrower the nearer they come
      if (y > HORIZON && y % 2 === 0 && Math.abs(x - cx) <= 10 - (y - HORIZON) / 2 && (x + y * 3) % 5 < 2) row = put(row, x, 'G')
    }
    rows.push(row)
  }
  return stamp(0, 0, rows, COLORS)
}

// Johto's coast: far hills, near ones, and the Tin Tower's tiers on them, two windows lit
const TOWER = [
  '......J......',
  '.....JJJ.....',
  '...JJJJJJJ...',
  '.....JYJ.....',
  '....JJJJJ....',
  '..JJJJJJJJJ..',
  '....JJYJJ....',
  '...JJJJJJJ...',
  '.JJJJJJJJJJJ.',
  '...JJJJJJJ...',
  '..JJJJJJJJJ..',
  'JJJJJJJJJJJJJ',
  '..JJJJJJJJJ..',
  '..JJJJJJJJJ..',
]
function coast() {
  const hill = (x, far) => (far ? 6 + 3 * Math.sin(x / 9) + 2 * Math.sin(x / 4 + 1) - x / 14 : 4 + 2 * Math.sin(x / 6 + 2) - x / 12)
  const rows = Array.from({ length: HEIGHT }, () => blank())
  for (let x = 0; x < 90; x++) {
    for (const far of [true, false]) {
      const top = Math.round(HORIZON - hill(x, far))
      for (let y = top; y < HORIZON; y++) rows[y] = put(rows[y], x, far ? 'H' : 'J')
    }
  }
  const [tx, ty] = [16, HORIZON - 4 - TOWER.length]
  TOWER.forEach((line, i) => [...line].forEach((key, j) => key !== '.' && (rows[ty + i] = put(rows[ty + i], tx + j, key))))
  return stamp(0, 0, rows, COLORS)
}

// Two gulls over the sea
const GULL = ['vv.vv', '..v..']
const gulls = () => [stamp(70, 7, GULL, COLORS), stamp(79, 11, GULL, COLORS)]

// The S.S. Aqua, its bow to the west: o outline, w white, d windows, a its aqua stripe, n the navy
// under it, r and y its funnel's bands
const SHIP = [
  '..................................oooo..........',
  '..................................orro..........',
  '..................................oyyo..........',
  '..................................owwo..........',
  '......................oooooooooooooowwooooo.....',
  '......................owdwdwdwdwdwdwwwwdwdo.....',
  '......................owwwwwwwwwwwwwwwwwwwo.....',
  '...........oooooooooooooooooooooooooooooooooo...',
  '...........owdwdwdwdwdwdwdwdwdwdwdwdwdwdwdwdo...',
  '...........owwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwo...',
  'ooooooooooooooooooooooooooooooooooooooooooooooo.',
  '.owwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwo.',
  '..owwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwo.',
  '...oaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaao.',
  '....onnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnno.',
  '.....onnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnno.',
  '......oooooooooooooooooooooooooooooooooooooooo..',
]
const SHIP_AT = [92, 22]
const SHIP_COLORS = { o: 0x283048, w: 0xf8f8f8, d: 0x405070, a: 0x30b0c8, n: 0x284890, r: 0xd04040, y: 0xe8c040 }
const PUFF = ['.p.', 'ppp', '.p.']

// A band of waves, a tile wider than the picture so it can roll one along: crests every tile at
// the rows given, each crest as long as its row's
function waves(rows, key) {
  const wide = WIDTH + WAVE_TILE
  const lines = Array.from({ length: HEIGHT }, () => blank(wide))
  for (const [y, shift, long] of rows) {
    for (let x = 0; x < wide; x++) {
      const at = (x + shift) % WAVE_TILE
      if (at < long) lines[y] = put(lines[y], x, at === 0 || at === long - 1 ? 'w' : key)
    }
  }
  return stamp(0, 0, lines, COLORS)
}
const FAR_WAVES = [[28, 3, 3], [31, 11, 4], [33, 6, 3]]
const NEAR_WAVES = [[36, 2, 5], [38, 10, 6], [40, 5, 5], [42, 13, 7]]

// One rolling loop of a layer: a pixel at a time, WAVE_TILE steps to the tile it began at
const roll = (seconds) => {
  const values = Array.from({ length: WAVE_TILE }, (_, i) => -i + ' 0').join(';')
  return `<animateTransform attributeName="transform" type="translate" values="${values}" dur="${seconds}s" calcMode="discrete" repeatCount="indefinite"/>`
}
// The ship rocking a pixel down and back, and a puff of smoke rising from its funnel as it fades
const ROCK = '<animateTransform attributeName="transform" type="translate" values="0 0;0 1;0 1;0 0" dur="2.4s" calcMode="discrete" repeatCount="indefinite"/>'
const puff = (delay) =>
  `<g opacity="0"><animateTransform attributeName="transform" type="translate" values="0 0;1 -1;2 -2;3 -3;4 -4;5 -5" dur="3s" begin="${delay}s" calcMode="discrete" repeatCount="indefinite"/>` +
  `<animate attributeName="opacity" values="1;0.85;0.7;0.5;0.3;0" dur="3s" begin="${delay}s" calcMode="discrete" repeatCount="indefinite"/>` +
  stampsPaths([stamp(SHIP_AT[0] + 35, SHIP_AT[1] - 4, PUFF, COLORS)], WIDTH, HEIGHT) + '</g>'

// The banner as SVG, made once
let made = null
export function aquaBannerSvg() {
  if (made) return made
  const still = stampsPaths([...gulls(), coast(), sun(), bands()], WIDTH, HEIGHT)
  const far = stampsPaths([waves(FAR_WAVES, 'w')], WIDTH + WAVE_TILE, HEIGHT)
  const ship = stampsPaths([stamp(SHIP_AT[0], SHIP_AT[1], SHIP, SHIP_COLORS)], WIDTH, HEIGHT)
  const near = stampsPaths([waves(NEAR_WAVES, 'W')], WIDTH + WAVE_TILE, HEIGHT)
  made =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}" shape-rendering="crispEdges">` +
    still +
    `<g>${roll(4)}${far}</g>` +
    `<g>${ROCK}${ship}${puff(0)}${puff(1.5)}</g>` +
    `<g>${roll(2.5)}${near}</g>` +
    '</svg>'
  return made
}
