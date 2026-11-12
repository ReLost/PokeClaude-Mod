// The trainer's emblem, a picture that grows with each Trainer level: a Poké Ball, a Great
// Ball, then an Ultra Ball, a wreath of bronze, silver, and gold around it, a ribbon under
// it, a star over it, sparkles, and at Lv. 10 a Master Ball with all of them; past it, a gold rim
// round the ball, a halo, gems in the wreath, and at the top level rainbow sparkles. All eight
// gym badges won put a crown in the star's place, and becoming Champion a green laurel around
// the whole.

import { stamp } from './art.js'
import { stampsSvg } from './paint.js'

export const EMBLEM_WIDTH = 22
export const EMBLEM_HEIGHT = 24
const CENTER = [11, 12]
const BALL_RADIUS = 6.2
const WREATH = [7.6, 9.4]
const LAUREL = [9.6, 11]
const HALO = [10, 10.9]
// The sparkles' colors at the top level, one each round the emblem
const RAINBOW = ['1', '2', '3', '4', '5', '6']
const RAINBOW_COLORS = { 1: 0xff5252, 2: 0xffa726, 3: 0xffee58, 4: 0x66bb6a, 5: 0x42a5f5, 6: 0xab47bc }

// The ball each level holds, its top and its marks' colors
const BALLS = {
  poke: { T: 0xe53935 },
  great: { T: 0x1e88e5, R: 0xe53935 },
  ultra: { T: 0x45454f, R: 0xfdd835 },
  master: { T: 0x7b1fa2, R: 0xf48fb1 },
}
const WREATHS = { bronze: { L: 0xcd7f32, D: 0x8c5523 }, silver: { L: 0xd0d0d8, D: 0x80808c }, gold: { L: 0xffd54f, D: 0xc79a00 } }
// What each level adds, in order: its ball, its wreath, and the ribbon, star, and sparkles
const TIERS = [
  { ball: 'poke' },
  { ball: 'great' },
  { ball: 'ultra' },
  { ball: 'ultra', wreath: 'bronze' },
  { ball: 'ultra', wreath: 'silver' },
  { ball: 'ultra', wreath: 'gold' },
  { ball: 'ultra', wreath: 'gold', ribbon: true },
  { ball: 'ultra', wreath: 'gold', ribbon: true, star: true },
  { ball: 'ultra', wreath: 'gold', ribbon: true, star: true, sparkles: true },
  { ball: 'master', wreath: 'gold', ribbon: true, star: true, sparkles: true },
  ...[11, 12, 13, 14, 15, 16, 17, 18, 19, 20].map((level) => ({
    ball: 'master', wreath: 'gold', ribbon: true, star: true, sparkles: true,
    rim: level >= 12, halo: level >= 15, gems: level >= 18, rainbow: level >= 20,
  })),
]

const RIBBON = [[9, 20], [8, 21], [9, 21], [7, 22], [8, 22], [7, 23]]
const STAR = [[10, 0], [11, 0], [9, 1], [10, 1], [11, 1], [12, 1], [10, 2], [11, 2]]
// A crown's points, its band under them, and its jewel
const CROWN = [[8, 0], [10, 0], [11, 0], [13, 0], [8, 1], [9, 1], [10, 1], [11, 1], [12, 1], [13, 1], [8, 2], [9, 2], [10, 2], [11, 2], [12, 2], [13, 2]]
const JEWEL = [[10, 1], [11, 1]]
const SPARKLES = [[2, 4], [19, 5], [1, 15], [20, 14], [4, 1], [17, 1]]
// The ball's shine, on its top's left
const SHINE = [[8, 8], [7, 9]]

// The emblem at a level as rows of letters: o outline, T the ball's top, R its marks, h its
// shine, W white, L and D the wreath's leaves, r and q the ribbon, S the star or the crown,
// whose jewel is r too, X a sparkle, G and g the laurel's leaves; past Lv. 10, K the ball's gold
// rim, A the halo, J and j the wreath's gems, and 1 to 6 the rainbow's sparkles
function emblemRows(level, crowned, laurel) {
  const leveled = TIERS[Math.max(1, Math.min(TIERS.length, level)) - 1]
  const tier = crowned ? { ...leveled, star: false, crown: true } : leveled
  const grid = Array.from({ length: EMBLEM_HEIGHT }, () => Array(EMBLEM_WIDTH).fill('.'))
  const at = (x, y) => Math.hypot(x + 0.5 - CENTER[0], y + 0.5 - CENTER[1])
  for (let y = 0; y < EMBLEM_HEIGHT; y++) {
    for (let x = 0; x < EMBLEM_WIDTH; x++) {
      const d = at(x, y)
      if (tier.halo && d > HALO[0] && d < HALO[1] && y + 0.5 < CENTER[1] - 4) grid[y][x] = 'A'
      if (laurel && d > LAUREL[0] && d < LAUREL[1] && y + 0.5 > CENTER[1] - 6 && !(y > 19 && Math.abs(x + 0.5 - CENTER[0]) < 4)) grid[y][x] = (x + 2 * y) % 3 === 0 ? 'g' : 'G'
      if (tier.wreath && d > WREATH[0] && d < WREATH[1] && y + 0.5 > CENTER[1] - 3 && Math.abs(x + 0.5 - CENTER[0]) > 1.5) grid[y][x] = tier.gems && (2 * x + y) % 7 === 0 ? (x < CENTER[0] ? 'J' : 'j') : (x + y) % 3 === 0 ? 'D' : 'L'
      if (d > BALL_RADIUS) continue
      const dy = y + 0.5 - CENTER[1]
      grid[y][x] = d > BALL_RADIUS - 1 ? (tier.rim ? 'K' : 'o') : Math.abs(dy) < 1 ? 'o' : dy < 0 ? 'T' : 'W'
      // The ball's marks: two spots on its top either side
      if (dy < -1 && dy > -4 && Math.abs(Math.abs(x + 0.5 - CENTER[0]) - 3) < 1 && tier.ball !== 'poke') grid[y][x] = 'R'
      if (d < 2.3) grid[y][x] = d > 1.3 ? 'o' : 'W'
    }
  }
  const put = (cells, letter) => cells.forEach(([x, y]) => (grid[y][x] = letter))
  put(SHINE, 'h')
  if (tier.ribbon) {
    put(RIBBON, 'r')
    put(RIBBON.map(([x, y]) => [EMBLEM_WIDTH - 1 - x, y]), 'q')
  }
  if (tier.star) put(STAR, 'S')
  if (tier.crown) {
    put(CROWN, 'S')
    put(JEWEL, 'r')
  }
  if (tier.sparkles && !tier.rainbow) put(SPARKLES, 'X')
  if (tier.rainbow) SPARKLES.forEach(([x, y], i) => (grid[y][x] = RAINBOW[i]))
  const colors = { o: 0x16161a, h: 0xffffff, W: 0xf5f5f5, r: 0xd32f2f, q: 0xa52222, S: 0xffeb3b, X: 0xffffff, G: 0x43a047, g: 0x2e7d32, K: 0xffc83d, A: 0xfff3b0, J: 0x4fc3f7, j: 0xe040fb, ...RAINBOW_COLORS, ...BALLS[tier.ball], ...(tier.wreath ? WREATHS[tier.wreath] : {}) }
  return { rows: grid.map((row) => row.join('')), colors }
}

// The emblem as SVG, crowned for all eight badges and laureled for a Champion, or as a grey
// silhouette for a level not reached yet; kept once made
const svgs = new Map()
export function emblemSvg(level, locked = false, crowned = false, laurel = false) {
  const id = level + ' ' + locked + ' ' + crowned + ' ' + laurel
  if (!svgs.has(id)) {
    const { rows, colors } = emblemRows(level, crowned, laurel)
    const shown = locked ? Object.fromEntries(Object.keys(colors).map((k) => [k, 0x6a6a74])) : colors
    svgs.set(id, stampsSvg([stamp(0, 0, rows, shown)], EMBLEM_WIDTH, EMBLEM_HEIGHT))
  }
  return svgs.get(id)
}
