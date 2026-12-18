// Kurt's workshop in Azalea Town, in pixels: its forge, its glow wider and its planks darker at
// night, Kurt by his bench, hammering the ball he is making on an anvil, dozing with no Apricorn to
// make one of, or studying the GS Ball set on it, a shelf of each ball he ever made, the helper
// working the fire, every other day, once Team Rocket is gone from the Slowpoke Well, a Slowpoke
// dozing in the open doorway, and while Kurt dozes or studies, his granddaughter by the bench.
import { APRICORN_COLORS, APRICORN_INKS, KURT_BALLS } from './apricorns.js'
import { BIG_Z, SMALL_Z, stamp } from './art.js'
import { leaderStamp } from './gym-art.js'
import { kept, monRows, Z_INKS } from './rooms.js'
import { stampsPaths, stampsSvg } from './svg.js'

// A fruit in the basket, 4 by 4: h its light, f its color, F its shade
const FRUIT = ['.hf.', 'hffF', 'ffFF', '.FF.']
// The basket's fruit, from 1.4.8, as held: up to four of the Apricorns in the box, each color once
// before any twice, the most held first, a tie in the colors' order; none with none held
export const BASKET_MOST = 4
export function basketOf(box) {
  const colors = APRICORN_COLORS.filter((color) => box[color] > 0).sort((a, b) => box[b] - box[a])
  const fruit = []
  for (let round = 0; fruit.length < BASKET_MOST && colors.some((color) => box[color] > round); round++) {
    for (const color of colors) if (box[color] > round && fruit.length < BASKET_MOST) fruit.push(color)
  }
  return fruit
}
// Where each fruit lies in the basket, the front one first, as the first stamp is drawn on top
const FRUIT_AT = [[43, 19], [37, 17], [41, 16], [45, 17]]
// The basket's fruit as stamps, each of its color
const fruitStamps = (basket) => basket.map((color, i) => stamp(...FRUIT_AT[i], FRUIT, { h: APRICORN_INKS[color][2], f: APRICORN_INKS[color][0], F: APRICORN_INKS[color][1] }))

// Kurt's workshop, 120 by 48: the planked wall and floor, the door at its left, shut or open on the
// town, its grass dotted by the season, and outside summer the season's petals, leaves, or snow on
// the shut door's window and on the floor before the door, a shelf for his balls, a workbench with a
// basket for Apricorns and a vice for his next ball, and, while Kurt isn't using it, his hammer, an
// anvil before Kurt, and the forge: a stone hood up the wall, a brick hearth with an arched mouth,
// embers and tongues of flame, sparks, its glow on the floor, wider at night, the bellows beside it
// and tongs hung by it; Kurt at the bench
export const WORKSHOP_SIZE = [120, 48]
const KURT_AT = [14, 24]
function workshopRows({ night, working, doorOpen, season }) {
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
  // The door at the left, framed: shut, its planks, a window up top, and its knob, or open, the sky
  // and the grass outside, the door's edge by its hinge
  rect(1, 7, 12, 23, 'B')
  if (doorOpen) {
    rect(2, 8, 10, 14, 'i')
    rect(2, 22, 10, 8, 'p')
    for (const [x, y] of DOOR_DOTS) put(x, y, 'P')
    rect(2, 8, 2, 22, 'L')
  } else {
    rect(2, 8, 10, 22, 'l')
    for (let x = 4; x < 12; x += 3) rect(x, 8, 1, 22, 'L')
    rect(4, 10, 6, 4, 'B')
    rect(5, 11, 4, 2, 'i')
    if (season !== 'summer') put(6, 11, season === 'winter' ? 'n' : 'P')
    put(10, 20, 'Q')
  }
  // Outside summer, the season blown in on the doorstep: petals, leaves, or snow
  if (season !== 'summer') for (const [x, y] of DOORSTEP_DOTS) put(x, y, 'P')
  // The shelf, its finished balls
  rect(24, 10, 46, 2, 'b')
  rect(24, 12, 46, 1, 'B')
  rect(27, 13, 2, 3, 'B')
  rect(65, 13, 2, 3, 'B')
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
  const [glowWide, glowTall] = night ? [34, 12] : [24, 8]
  for (let y = 34; y < 34 + glowTall + 2 && y < H; y++) {
    for (let x = MID - glowWide; x < W; x++) {
      const r = Math.hypot((x - MID) / glowWide, (y - 34) / glowTall)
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
  rect(56, 19, 8, 7, 'v')
  // The anvil on the floor before Kurt
  rect(27, 37, 8, 1, 'Q')
  rect(28, 38, 6, 1, 'q')
  rect(29, 39, 4, 2, 'Q')
  rect(28, 41, 6, 1, 'Q')
  if (!working) {
    rect(65, 24, 8, 2, 'B')
    rect(72, 21, 4, 5, 'v')
    rect(72, 21, 4, 1, 'n')
  }
  return cells.map((row) => row.join(''))
}
const WORKSHOP_INKS = {
  w: 0xc8a878, W: 0xa88858, f: 0x9a7a52, F: 0x7a5c3a, g: 0xc09060, G: 0x9a6c40,
  q: 0x8a8a90, Q: 0x5a5a62, r: 0xa04a34, s: 0xb85a40, m: 0x5a3026, R: 0x4a2018, x: 0x2a1410,
  j: 0x5a1a10, o: 0xe86a20, O: 0xc83a18, y: 0xf8b030, Y: 0xfff4c0,
  b: 0xb08048, B: 0x6a4a2a, k: 0x8a6a3a, K: 0xc8a060, l: 0x8a5a30, L: 0x6a4224, v: 0x6a6a74, V: 0x8a8a94, n: 0xf4f4f8, z: 0x313131,
  i: 0x9cc8e8,
}
// The grass outside the open door, dotted: a few flowers or leaves, or drifts of snow; and what the
// season blows in on the floor before it, and onto the shut door's window
const DOOR_DOTS = [[5, 29], [8, 29], [11, 23], [11, 25]]
const DOORSTEP_DOTS = [[2, 31], [4, 30], [5, 32], [7, 30], [9, 31], [11, 30], [12, 32], [14, 31]]
// The grass and its dots by the season, by day and by night: spring's blossom, summer's flowers,
// autumn's leaves, and winter's snow, the sky outside paler in winter
const SEASON_INKS = {
  spring: { p: 0x7ab858, P: 0xf0a0c0 },
  summer: { p: 0x6aa850, P: 0xf0d040 },
  autumn: { p: 0x9a8a40, P: 0xd0782a },
  winter: { p: 0xeef2f8, P: 0xc8d4e4, i: 0xc8d8e8 },
}
const SEASON_NIGHT_INKS = {
  spring: { p: 0x2a4a30, P: 0x8a5a70 },
  summer: { p: 0x2a4a30, P: 0x8a7a30 },
  autumn: { p: 0x4a4228, P: 0x7a4a28 },
  winter: { p: 0x8a94a8, P: 0x6a7488 },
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
// The night's darker planks and sky, and brighter glow
const NIGHT_INKS = { w: 0x8a7050, W: 0x6a5438, f: 0x6a5438, F: 0x50402a, g: 0xe8a050, G: 0xb87838, i: 0x283858 }
// The workshop's inks by the night and the season
const shopInks = (night, season) => ({ ...WORKSHOP_INKS, ...SEASON_INKS[season], ...(night ? { ...NIGHT_INKS, ...SEASON_NIGHT_INKS[season] } : {}) })
// A ball of Kurt's on the shelf, 5 by 5: t its top, m its mark, z its band, n its bottom
const SHELF_BALL = ['.tmt.', 'ttttt', 'zzzzz', 'nnnnn', '.nnn.']
const shelfInks = (ball) => ({ t: ball.top, m: ball.mark, z: 0x313131, n: 0xf4f4f8 })
// Kurt's next ball half made in the vice, its top half as on the anvil, none with none to make
const viceStamps = (vice) => KURT_BALLS.filter((ball) => ball.name === vice).map((ball) => stamp(58, 17, SHELF_BALL.slice(0, 4), shelfInks(ball)))
const shelfStamps = (shelf) => KURT_BALLS.flatMap((ball, k) => (shelf.includes(ball.name) ? [stamp(27 + k * 6, 5, SHELF_BALL, shelfInks(ball))] : []))
// Two looks taking turns, the first shown first and the second hidden till its turn
const SWING_S = 0.9
const shown = (on) => `<animate attributeName="opacity" values="${on ? '1;0' : '0;1'}" dur="${SWING_S}s" calcMode="discrete" repeatCount="indefinite"/>`
const HAMMER_INKS = { v: 0x6a6a74, B: 0x6a4a2a, Y: 0xfff4c0 }
const KURT_HAND = [25, 33]
// The hammer as pixels, its head's left top corner at head, and a spark under it when striking
function hammerStamp([hx, hy], spark) {
  const [ax, ay] = KURT_HAND
  const end = [hx + 1, hy + 2]
  const steps = Math.max(Math.abs(end[0] - ax), Math.abs(end[1] - ay))
  const handle = Array.from({ length: steps + 1 }, (_, i) => [Math.round(ax + ((end[0] - ax) * i) / steps), Math.round(ay + ((end[1] - ay) * i) / steps), 'B'])
  const head = [0, 1, 2, 3].flatMap((i) => [[hx + i, hy, 'v'], [hx + i, hy + 1, 'v']])
  const pixels = [...handle, ...head, ...(spark ? [[hx + 4, hy + 2, 'Y'], [hx + 5, hy + 1, 'Y']] : [])]
  const left = Math.min(...pixels.map(([x]) => x))
  const top = Math.min(...pixels.map(([, y]) => y))
  const rows = Array.from({ length: Math.max(...pixels.map(([, y]) => y)) - top + 1 }, () => Array(Math.max(...pixels.map(([x]) => x)) - left + 1).fill('.'))
  for (const [x, y, p] of pixels) rows[y - top][x - left] = p
  return stamp(left, top, rows.map((row) => row.join('')), HAMMER_INKS)
}
const inTurn = (first, second) => `<g>${shown(true)}${first}</g><g opacity="0">${shown(false)}${second}</g>`
// Kurt at work: the ball he is making on the anvil, and his hammer in his hand, its handle from his
// hand to its head, raised over the ball, then striking it with a spark, in turn
function workingPaths(making) {
  const ball = KURT_BALLS.find((one) => one.name === making) ?? KURT_BALLS[0]
  const [W, H] = WORKSHOP_SIZE
  const piece = stampsPaths([stamp(29, 33, SHELF_BALL.slice(0, 4), shelfInks(ball))], W, H)
  const up = stampsPaths([hammerStamp([27, 26], false)], W, H)
  const down = stampsPaths([hammerStamp([29, 30], true)], W, H)
  return piece + inTurn(up, down)
}
// Kurt studying the GS Ball, set whole on the anvil, gold over silver, a glint on it here and then
// there, in turn
const GS_INKS = { t: 0xe8b830, m: 0xfff0a0, z: 0x313131, n: 0xeef0f6 }
const GLINT = ['.Y.', 'YYY', '.Y.']
function studyPaths() {
  const [W, H] = WORKSHOP_SIZE
  const ball = stampsPaths([stamp(29, 32, SHELF_BALL, GS_INKS)], W, H)
  const glint = (x, y) => stampsPaths([stamp(x, y, GLINT, HAMMER_INKS)], W, H)
  return ball + inTurn(glint(33, 30), glint(27, 33))
}
// Kurt dozing: a small Z, then a big one higher up, in turn
function dozingPaths() {
  const [W, H] = WORKSHOP_SIZE
  const small = stampsPaths([stamp(25, 19, SMALL_Z, Z_INKS)], W, H)
  const big = stampsPaths([stamp(30, 14, BIG_Z, Z_INKS)], W, H)
  return inTurn(small, big)
}
// The Slowpoke back from the well, dozing in the open doorway, facing in, too big for it: what the
// door's frame hides of it left out, behind Kurt; and its Zs, small and big in turn, by the door
const SLOWPOKE_MOST = 24
const DOORWAY = [2, 12]
const DOORWAY_FOOT = 30
function slowpokeStamp() {
  const { rows, colors } = monRows('slowpoke', 'default', { flip: true, most: SLOWPOKE_MOST })
  const [left, right] = DOORWAY
  const hidden = Math.max(0, rows[0].length - (right - left))
  return stamp(left, DOORWAY_FOOT - rows.length, rows.map((row) => row.slice(hidden)), colors)
}
function slowpokeZs() {
  const [W, H] = WORKSHOP_SIZE
  const small = stampsPaths([stamp(11, 3, SMALL_Z, Z_INKS)], W, H)
  const big = stampsPaths([stamp(14, 0, BIG_Z, Z_INKS)], W, H)
  return inTurn(small, big)
}
// Kurt's granddaughter, from 1.4.6, 12 by 13: dark pigtails, an orange dress under a white apron,
// her hands before her; while Kurt dozes, polishing a ball of his in them, a glint on it here and
// then there, and while he studies the GS Ball, holding out a cup of tea to him, its steam rising
const GIRL = [
  '...hhhhhh...', '..hHhhhhHh..', 'hhhssssssshh', 'hh.skssks.hh', 'h..ssssss..h', '...ssmss....', '..DDDAADDD..',
  '.DDDDAADDDD.', '.DsAAAAAAsD.', '..DAAAAAAD..', '.DDdDDDDdDD.', '...ss..ss...', '...BB..BB...',
]
const GIRL_INKS = { h: 0x5a3020, H: 0x7a4830, s: 0xf2c8a0, k: 0x2a2a2a, m: 0xc05050, D: 0xe8783a, d: 0xb85828, A: 0xf4f0e6, B: 0x6a3a2a }
const GIRL_AT = { polishing: [47, 30], tea: [40, 30] }
const CUP = ['wwwww', 'wcccw', '.www.']
const CUP_INKS = { w: 0xf4f4f8, c: 0x9a6a3a }
const STEAM = [['.v.', 'v..', '.v.'], ['v..', '.v.', 'v..']]
const STEAM_INKS = { v: 0xe8e8f0 }
function granddaughterPaths(studying) {
  const [W, H] = WORKSHOP_SIZE
  const paths = (x, y, rows, inks) => stampsPaths([stamp(x, y, rows, inks)], W, H)
  if (studying) {
    const [x, y] = GIRL_AT.tea
    return paths(x, y, GIRL, GIRL_INKS) + paths(x - 3, y + 7, CUP, CUP_INKS) + inTurn(paths(x - 2, y + 2, STEAM[0], STEAM_INKS), paths(x - 2, y + 2, STEAM[1], STEAM_INKS))
  }
  const [x, y] = GIRL_AT.polishing
  return paths(x, y, GIRL, GIRL_INKS) + paths(x + 3, y + 6, SHELF_BALL, shelfInks(KURT_BALLS[0])) + inTurn(paths(x + 6, y + 4, GLINT, HAMMER_INKS), paths(x + 2, y + 7, GLINT, HAMMER_INKS))
}
// The workshop as SVG for its scene, { helper, night, making, dozing, shelf, studying, slowpoke,
// basket, vice, season }: the helper at the forge as { name, variant } or null, whether it is night,
// the ball Kurt is making or null, whether he dozes, the names of the balls he ever made, whether he
// studies the GS Ball, whether a Slowpoke dozes in the open door, from 1.4.8 the colors of the
// basket's fruit, the ball in the vice or null, and the season; Kurt at his bench in front, the first
// stamp drawn on top, the Slowpoke behind him, then the GS Ball, his work or his Zs, the Slowpoke's,
// his granddaughter by the bench while he dozes or studies, and the helper in front of all. Each kept
// once made.
const scenes = new Map()
export function workshopSvg({ helper = null, night = false, making = null, dozing = false, shelf = [], studying = false, slowpoke = false, basket = [], vice = null, season = 'summer' } = {}) {
  const key = [helper?.name, helper?.variant, night, making, dozing, shelf.join(','), studying, slowpoke, basket.join(','), vice, season].join('|')
  return kept(scenes, key, () => {
    const rows = workshopRows({ night, working: Boolean(making) && !studying, doorOpen: slowpoke, season })
    const shop = stampsSvg([leaderStamp('kurt', false, ...KURT_AT), ...(slowpoke ? [slowpokeStamp()] : []), ...shelfStamps(shelf), ...fruitStamps(basket), ...viceStamps(vice), stamp(0, 0, rows, shopInks(night, season))], ...WORKSHOP_SIZE)
    const more = (studying ? studyPaths() : making ? workingPaths(making) : dozing ? dozingPaths() : '') + (slowpoke ? slowpokeZs() : '') + (dozing || studying ? granddaughterPaths(studying) : '') + (helper ? helperPaths(helper) : '')
    return more ? shop.replace('</svg>', more + '</svg>') : shop
  })
}
