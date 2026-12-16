// Kurt's workshop in Azalea Town, in pixels: its forge, the bench where Kurt works, a shelf of his
// balls, and the helper working the fire.
import { APRICORN_INKS } from './apricorns.js'
import { stamp } from './art.js'
import { leaderStamp } from './gym-art.js'
import { monRows } from './rooms.js'
import { stampsPaths, stampsSvg } from './svg.js'

// A fruit in the basket, 4 by 4: h its light, f its color, F its shade
const FRUIT = ['.hf.', 'hffF', 'ffFF', '.FF.']

// Kurt's workshop, 120 by 48: the planked wall and floor, a shelf of finished balls, a workbench
// with a basket of Apricorns, a half-made ball in its vice and a hammer, and the forge: a stone
// hood up the wall, a brick hearth with an arched mouth, embers and tongues of flame, sparks, its
// glow on the floor, the bellows beside it and tongs hung by it; Kurt at the bench
export const WORKSHOP_SIZE = [120, 48]
const KURT_AT = [14, 24]
function workshopRows() {
  const [W, H] = WORKSHOP_SIZE
  const cells = Array.from({ length: H }, () => Array(W).fill('.'))
  const put = (x, y, p) => {
    if (x >= 0 && x < W && y >= 0 && y < H) cells[y][x] = p
  }
  const rect = (x, y, w, h, p) => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) put(i, j, p)
  }
  const at = (x, y) => cells[y]?.[x]
  rect(0, 0, W, 30, 'w')
  for (let x = 0; x < W; x += 12) rect(x, 0, 1, 30, 'W')
  rect(0, 30, W, 18, 'f')
  for (let y = 33; y < H; y += 5) rect(0, y, W, 1, 'F')
  // The shelf, its finished balls
  rect(24, 10, 46, 2, 'b')
  rect(24, 12, 46, 1, 'B')
  rect(27, 13, 2, 3, 'B')
  rect(65, 13, 2, 3, 'B')
  const TINY = ['.ttt.', 'ttttt', 'zzzzz', 'nnnnn', '.nnn.']
  ;['a', 'c', 'e', 'd', 'p'].forEach((top, k) => TINY.forEach((row, j) => [...row].forEach((q, i) => q !== '.' && put(30 + k * 8 + i, 5 + j, q === 't' ? top : q))))
  // The forge's stone hood, narrowing up the wall
  const MID = 98
  for (let y = 0; y < 11; y++) {
    const half = 8 + Math.round((y / 10) * 8)
    for (let x = MID - half; x <= MID + half; x++) put(x, y, x === MID - half || x === MID + half || y % 5 === 4 || (x + (Math.floor(y / 5) % 2) * 5) % 10 === 0 ? 'Q' : 'q')
  }
  rect(MID - 17, 10, 35, 1, 'Q')
  // Its brick hearth, the mouth an arch, rimmed in darker brick
  const mouth = (x, y) => x >= 88 && x <= 108 && y >= 17 && y <= 31 && (y >= 26 || Math.hypot(x - MID, y - 26) <= 10)
  for (let y = 11; y < 33; y++) {
    for (let x = 82; x <= 114; x++) {
      if (mouth(x, y)) continue
      put(x, y, x === 82 || x === 114 ? 'R' : y % 4 === 2 || (x + (Math.floor(y / 4) % 2) * 4) % 8 === 0 ? 'm' : (x * 5 + y * 3) % 13 === 0 ? 's' : 'r')
    }
  }
  const NEAR = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1]]
  for (let y = 15; y < 32; y++) for (let x = 86; x <= 110; x++) if (!mouth(x, y) && NEAR.some(([dx, dy]) => mouth(x + dx, y + dy))) put(x, y, 'R')
  // Inside: the dark back, the flames, the embers, and sparks
  for (let y = 16; y < 32; y++) for (let x = 88; x <= 108; x++) if (mouth(x, y)) put(x, y, 'x')
  const FLAMES = [2, 4, 6, 5, 8, 6, 9, 11, 8, 12, 9, 11, 7, 9, 6, 7, 4, 5, 3, 2, 1]
  FLAMES.forEach((h, i) => {
    const x = 88 + i
    for (let t = 0; t < h; t++) {
      const y = 28 - t
      if (!mouth(x, y)) continue
      const r = t / h
      put(x, y, Math.abs(x - MID) < 4 && r < 0.3 ? 'Y' : r < 0.4 ? 'y' : r < 0.75 ? 'o' : 'O')
    }
  })
  for (let x = 88; x <= 108; x++) for (let y = 29; y <= 31; y++) put(x, y, (x * 3 + y * 7) % 5 === 0 ? 'o' : (x + y) % 3 === 0 ? 'O' : 'j')
  for (const [x, y] of [[93, 18], [101, 16], [97, 14], [104, 19], [95, 13]]) put(x, y, 'Y')
  // The hearth's stone ledge, and its glow on the floor, fading at its edge
  rect(84, 32, 29, 2, 'q')
  rect(84, 32, 29, 1, 'Q')
  for (let y = 34; y < 44; y++) {
    for (let x = 70; x < W; x++) {
      const r = Math.hypot((x - MID) / 24, (y - 34) / 8)
      if (r <= 0.5 || (r <= 1 && (x + y) % 2 === 0 && (r <= 0.75 || x % 2 === 0))) put(x, y, at(x, y) === 'F' ? 'G' : 'g')
    }
  }
  // The bellows, its nozzle at the hearth, and tongs hung on a peg
  const BELLOWS = ['..llll...', '.lllllll.', 'LLLLLLLLv', 'lllllllvv', '.lllllll.', '..LLLL...']
  BELLOWS.forEach((row, j) => [...row].forEach((q, i) => q !== '.' && put(72 + i, 26 + j, q)))
  rect(69, 26, 3, 1, 'B')
  rect(69, 31, 3, 1, 'B')
  put(78, 8, 'B')
  for (let y = 9; y < 21; y++) {
    put(y < 15 ? 78 : 77, y, 'v')
    put(y < 15 ? 78 : 79, y, y < 15 ? 'v' : 'V')
  }
  // The workbench, a basket of Apricorns on it, a half-made ball in its vice, and the hammer
  rect(30, 26, 44, 3, 'b')
  rect(30, 29, 44, 1, 'B')
  rect(32, 30, 3, 12, 'B')
  rect(69, 30, 3, 12, 'B')
  rect(36, 20, 14, 6, 'k')
  rect(37, 21, 12, 4, 'K')
  for (const [x, y, p] of [[37, 17, 'a'], [41, 16, 'c'], [45, 17, 'e'], [43, 19, 'd']]) FRUIT.forEach((row, j) => [...row].forEach((f, i) => f !== '.' && put(x + i, y + j, f === 'F' ? p.toUpperCase() : p)))
  rect(56, 19, 8, 7, 'v')
  rect(57, 17, 6, 4, 'n')
  rect(57, 17, 6, 2, 'a')
  rect(65, 24, 8, 2, 'B')
  rect(72, 21, 4, 5, 'v')
  rect(72, 21, 4, 1, 'n')
  return cells.map((row) => row.join(''))
}
const WORKSHOP_INKS = {
  w: 0xc8a878, W: 0xa88858, f: 0x9a7a52, F: 0x7a5c3a, g: 0xc09060, G: 0x9a6c40,
  q: 0x8a8a90, Q: 0x5a5a62, r: 0xa04a34, s: 0xb85a40, m: 0x5a3026, R: 0x4a2018, x: 0x2a1410,
  j: 0x5a1a10, o: 0xe86a20, O: 0xc83a18, y: 0xf8b030, Y: 0xfff4c0,
  b: 0xb08048, B: 0x6a4a2a, k: 0x8a6a3a, K: 0xc8a060, l: 0x8a5a30, L: 0x6a4224, v: 0x6a6a74, V: 0x8a8a94, n: 0xf4f4f8, z: 0x313131,
  a: APRICORN_INKS.Red[0], A: APRICORN_INKS.Red[1], c: APRICORN_INKS.Blue[0], C: APRICORN_INKS.Blue[1], d: APRICORN_INKS.Green[0], D: APRICORN_INKS.Green[1],
  e: APRICORN_INKS.Yellow[0], E: APRICORN_INKS.Yellow[1], p: APRICORN_INKS.Pink[0], h: 0xfff0e0,
}
// The helper at the forge, as { name, variant }, standing before the hearth facing its fire, its
// frame as large as it is drawn, as Steelix's fits the workshop's height, bobbing as it works
const HELPER_FEET = 46
const HELPER_AT = 80
const HELPER_MOST = 40
const BOB = '<animateTransform attributeName="transform" type="translate" values="0 0;0 -1" dur="1.6s" calcMode="discrete" repeatCount="indefinite"/>'
function helperPaths({ name, variant }) {
  const { rows, colors } = monRows(name, variant, { flip: true, most: HELPER_MOST })
  return `<g>${BOB}${stampsPaths([stamp(HELPER_AT - Math.floor(rows[0].length / 2), HELPER_FEET - rows.length, rows, colors)], ...WORKSHOP_SIZE)}</g>`
}
// The workshop as SVG, Kurt at his bench in front of it, the first stamp drawn on top, and its helper
// at the forge in front of all, or none; each kept once made
let workshop = null
const workshops = new Map()
export function workshopSvg(helper = null) {
  workshop ??= stampsSvg([leaderStamp('kurt', false, ...KURT_AT), stamp(0, 0, workshopRows(), WORKSHOP_INKS)], ...WORKSHOP_SIZE)
  if (!helper) return workshop
  const key = helper.name + '|' + helper.variant
  if (!workshops.has(key)) workshops.set(key, workshop.replace('</svg>', helperPaths(helper) + '</svg>'))
  return workshops.get(key)
}
