// The Ranch's meadow behind its mons: the barn, growing with the ranch's level, its badge cases,
// the fence, the path and the trails off it, the things the zones and the ranch's levels bring and
// where each stands, the Hall of Fame's statues, and the ground under it all, drawn once for its
// size and kept while it's being resized. It stands on ranchlayout.js's layout; the mons on it are
// ranch.js's.

import { INKS, stamp } from './art.js'
import { TICK_MS } from './constants.js'
import { SPRITES } from './frames.js'
import { JOHTO_SPRITES } from './frames-johto.js'
import { COLORS } from './sprites.js'
import { S } from './state.js'
import { isOpen } from './trainerlevel.js'
import { RANCH_LEVEL_MOST, ranchLevel, ranchPerks } from './ranchlevel.js'
import { GYMS } from './gyms.js'
import { terrainNow } from './terrain.js'
import { grownOvals, heightOf, homeOf, layoutOf, ovalBox, PATH_AT, pathAt, seeded, SPILL, startOvals, terrainOvals, widthOf, zoneIn, zonePixels } from './ranchlayout.js'
import { hexOf, stampsSvg } from './svg.js'
import { CART_RISE_MOST, CART_ROOM } from './icecart.js'

// How far apart the beds in front of the barn are, along each of their two rows
export const BED_STEP = 20
export const theme = () => (S.ink === INKS.light ? 'light' : 'dark')

// The barn grows with the ranch's level: a barn, a bigger one with a hayloft door from Lv. 4, a
// silo beside it from Lv. 7, and a weathervane on its roof at Lv. 10
const BARN_STAGES = [
  { from: 1, wide: 26, roof: 4, wall: 9 },
  { from: 4, wide: 32, roof: 6, wall: 11, loft: true },
  { from: 7, wide: 32, roof: 6, wall: 11, loft: true, silo: true },
  { from: 10, wide: 32, roof: 6, wall: 11, loft: true, silo: true, vane: true },
]
export const barnStage = () => BARN_STAGES.findLast((stage) => stage.from <= ranchLevel())
const BARN_DOOR = ['WDDDDW', 'WDWWDW', 'WDDDDW', 'WDWWDW', 'WDDDDW']
// A badge case either side of the door, its slots a to d the badges in the gyms' order, four a
// case: a badge won in its color, one still to win an empty slot
const BADGE_CASE = ['qqqqqqq', 'qaaqbbq', 'qaaqbbq', 'qqqqqqq', 'qccqddq', 'qccqddq', 'qqqqqqq']
const SILO_WIDE = 6
export const VANE = ['.yyyy', '..p..']
// The barn's top, a weathervane over it in the rows above, so its base stays put. The meadow is
// laid out from LAYOUT_BASE, the old barn's base, and keeps clear of the room the barn grown
// biggest takes from the start, so a barn growing moves none of the paths and things on it.
const BARN_TOP = 2
export const LAYOUT_BASE = 14
const BARN_ROOM = { wide: BARN_STAGES.at(-1).wide + SILO_WIDE, base: BARN_TOP + BARN_STAGES.at(-1).roof + BARN_STAGES.at(-1).wall }
const put = (row, at, text) => row.slice(0, at) + text + row.slice(at + text.length)
// The barn of a stage as pixel rows, badges the eight won or not for its cases, or null for its
// windows instead, as Cozy mode, with no gyms, has it
function barnRows({ wide, roof, wall, loft, silo, vane }, badges) {
  const centered = (inner) => '.'.repeat((wide - inner.length) / 2) + inner + '.'.repeat((wide - inner.length) / 2)
  const rows = []
  for (let i = 0; i < roof; i++) {
    const across = Math.round((wide * (i + 1)) / roof)
    rows.push(centered('o'.repeat(across + ((wide - across) % 2))))
  }
  // The hayloft's door in the gable
  if (loft) for (const y of [roof - 3, roof - 2]) rows[y] = put(rows[y], wide / 2 - 1, 'DD')
  const doorAt = (wide - BARN_DOOR[0].length) / 2
  const side = doorAt - 1
  const sides = [1 + Math.floor((side - BADGE_CASE[0].length) / 2), doorAt + BARN_DOOR[0].length + Math.floor((side - BADGE_CASE[0].length) / 2)]
  for (let y = 0; y < wall; y++) {
    let row = '.' + 'R'.repeat(wide - 2) + '.'
    const up = wall - 1 - y
    if (up < BARN_DOOR.length) row = put(row, doorAt, BARN_DOOR[BARN_DOOR.length - 1 - up])
    else if (up === BARN_DOOR.length) row = put(row, doorAt + 1, 'WWWW')
    if (badges && y >= 1 && y <= BADGE_CASE.length) {
      sides.forEach((at, k) => {
        const slots = BADGE_CASE[y - 1].replace(/[abcd]/g, (slot) => {
          const n = k * 4 + 'abcd'.indexOf(slot)
          return badges[n] ? String(n + 1) : 'z'
        })
        row = put(row, at, slots)
      })
    } else if (!badges && (y === 1 || y === 2)) for (const at of sides) row = put(row, at + 2, 'WW')
    rows.push(row)
  }
  const withSilo = silo
    ? rows.map((row, y) => row + (y === 0 ? '.oooo.' : y === 1 ? 'o'.repeat(SILO_WIDE) : (y % 3 === 0 ? 'K' : 'k').repeat(SILO_WIDE)))
    : rows
  if (!vane) return withSilo
  const across = withSilo[0].length
  const lead = Math.floor((wide - VANE[0].length) / 2)
  return [...VANE.map((line) => ('.'.repeat(lead) + line).padEnd(across, '.')), ...withSilo]
}

// The badges' colors in their cases, the gyms' order, and an empty slot's
const BADGE_INKS = {
  1: 0x9a9aa6, 2: 0x4a90e0, 3: 0xf0b020, 4: 0xa070d8, 5: 0xe070b0, 6: 0xd8c040, 7: 0xe04030, 8: 0x50a050,
}
const EMPTY_SLOT = { dark: 0x2a2228, light: 0x5a4636 }

// Which of the things the ranch earned are put away, under ranchHidden, the grown berry bush by
// the young one's name, the badge cases as 'badges' and the statues as 'statues'
export const extraOf = (decor) => (decor === 'bigBush' ? 'bush' : decor)
export const hidden = (extra) => S.ranchHidden.includes(extra)
// The badge cases on the barn, once the gyms are open, but in Cozy mode, which has none
const casesEarned = () => !S.cozy && isOpen('gyms')
// The Hall of Fame's statues: the mons that won the first one's battles, or, as Extras sets, the
// whole team of the first one that kept it (entries from before 0.91 have none, so its winners);
// only names of mons that can be drawn, a list with none falling back to the winners
const drawable = (names) => [...new Set(Array.isArray(names) ? names : [])].filter((name) => typeof name === 'string' && Object.hasOwn(SPRITES, name))
const partyEntry = () => S.league?.fame?.find((entry) => drawable(entry.party).length > 0) ?? null
export const fameParty = () => (partyEntry() ? drawable(partyEntry().party) : null)
// The entry the statues stand for, its day on their card
export const fameEntry = () => (S.ranchStatueTeam && partyEntry()) || S.league?.fame?.[0] || null
export const fameTeam = () => (S.cozy ? [] : drawable(fameEntry() === partyEntry() && S.ranchStatueTeam ? fameEntry()?.party : fameEntry()?.team))
// Every extra earned, each once, as the tab lists them to show or put away
export const earnedExtras = () => [...new Set(ranchPerks().decor.map(extraOf)), ...(casesEarned() ? ['badges'] : []), ...(fameTeam().length > 0 ? ['statues'] : [])]
const shownDecor = () => ranchPerks().decor.filter((decor) => !hidden(extraOf(decor)))
export const shownBadges = () => (casesEarned() && !hidden('badges') ? GYMS.map((gym) => Boolean(S.gyms[gym.key])) : null)
const shownTeam = () => (hidden('statues') ? [] : fameTeam())
// All that changes what stands on the meadow, for the layers made once per look
export const meadowLook = (terrain = terrainNow()) => [barnStage().from, shownBadges()?.map(Number).join('') ?? '-', shownDecor().join(), shownTeam().join(), JSON.stringify(terrain)].join('|')

// The meadow's things, in pixel art: a tree and a bush, flowers and tufts, reeds and lilies, a
// boulder and a pebble
export const TREE = [
  '....ttt....',
  '..ttttttt..',
  '.ttTtttttt.',
  'ttttttTtttt',
  'tTttttttttt',
  'ttttTtttTtt',
  '.tttttttTt.',
  '..ttttttt..',
  '....bbb....',
  '....bbb....',
  '....bbb....',
]
const BUSH = ['..ttt..', '.ttTtt.', 'ttttttt', '.tTttt.']
const TUFT = ['g.g', '.g.']
const FLOWERS = [['.f.', 'fyf', '.g.'], ['.y.', 'yfy', '.g.']]
const REED = ['r..', 'r.r', 'r.r', 'rrr']
const LILY = ['.vv.', 'vvvv']
export const BOULDER = ['..kkkk..', '.kkkkkk.', 'kkKkkkkk', 'kkkkkKkk', '.KKKKKK.']
const PEBBLE = ['.k', 'kK']
// What the ranch's levels bring to its meadow: a flower bed, a bench, a berry bush and the bush
// grown, a campfire's ring of stones and logs, a well, a beehive on its post, a scarecrow, and a
// windmill
const FLOWER_BED = ['.f..y..f.', 'fyf.fyf.y', '.g.g.g.g.', 'ddddddddd']
const BENCH = ['pppppppp', 'qqqqqqqq', '.q....q.', '.q....q.']
export const FIRE_PIT = ['.k.p.q.k.', 'kKqpqpqKk', '.kKkKkKk.']
const BERRY_BUSH = ['..ttt..', '.tuTut.', 'tutttut', '.tTuTt.', '..b.b..']
const BIG_BUSH = ['...ttt...', '.ttuttut.', 'tutTtutut', 'ttutuTutt', '.tutttut.', '...b.b...']
const WELL = ['.oooooo.', 'oooooooo', '.p....p.', '.p....p.', '.p.ww.p.', 'kKkkkKkk', 'kkKkkkKk', '.kkkkkk.']
const BEEHIVE = ['..yyy..', '.yoyoy.', 'yyyyyyy', 'yoyoyoy', '.yyyyy.', '...p...', '...p...', '...p...']
const SCARECROW = ['...ooo...', '..ooooo..', 'ooooooooo', '...yWy...', '...yyy...', 'pRRRRRRRp', 'p.RRRRR.p', '...RRR...', '...p.p...', '...p.p...', '...p.p...', '...p.p...']
const WINDMILL = [
  'W.........W',
  '.W.......W.',
  '..W.....W..',
  '...WoooW...',
  '....oDo....',
  '...WoooW...',
  '..W.ppp.W..',
  '.W..ppp..W.',
  'W..ppppp..W',
  '...ppppp...',
  '...ppqpp...',
  '..pppqppp..',
  '..ppqqqpp..',
  '..ppqDqpp..',
  '..ppqDqpp..',
]
// Each by the name its level gives it, and whether a mon behind it stands hidden by it
const LEVEL_DECOR = {
  flowers: { art: FLOWER_BED, tall: false },
  bench: { art: BENCH, tall: false },
  bush: { art: BERRY_BUSH, tall: false },
  bigBush: { art: BIG_BUSH, tall: false },
  campfire: { art: FIRE_PIT, tall: false },
  well: { art: WELL, tall: true },
  hive: { art: BEEHIVE, tall: true },
  scarecrow: { art: SCARECROW, tall: true },
  windmill: { art: WINDMILL, tall: true },
  // The ice cream stand's cart, its room kept whether the stand serves or not, drawn with the mons
  icecart: { art: CART_ROOM, tall: true },
}
// The new biomes' things: snowy pines, a snowman, and ice on the snow; lava rocks, cracks of lava,
// and steam on the volcano; houses, lampposts, and paving stones in the city; palms and shells on
// the beach
export const SNOW_PINE = ['....n....', '...nnn...', '..ntttn..', '...ttt...', '.nttttnn.', '..ttttt..', 'nttttttnn', '....b....', '....b....']
export const SNOWMAN = ['..D..', '.DDD.', '.nnn.', '.nLn.', 'nnnnn', 'nnnnn', '.nnn.']
const ICE = ['.iiii.', 'iiIiii', '.iiii.']
export const LAVA_ROCK = ['..XXX..', '.XXLXX.', 'XXXXLXX', 'XLXXXXX', '.XXXXX.']
const LAVA = ['LL.L', '.LLL', 'L.LL']
const STEAM = ['.W.', 'W.W', '.W.']
export const HOUSE = ['..RRRR..', '.RRRRRR.', 'RRRRRRRR', '.hhhhhh.', '.hYhhDh.', '.hhhhDh.']
const LAMP = ['YYY', '.c.', '.c.', '.c.', '.c.', 'ccc']
export const PALM = ['.aa.aa.', 'aaaaaaa', 'a.aba.a', '...b...', '...b...', '..b....', '..b....']
const SHELL = ['.HH.', 'HHHH']
const PAVE = ['hh.', '.hh']
// Each new biome's things, how many of the zone's pixels to one, and whether a mon behind it
// stands hidden by it
const BIOME_DECOR = {
  snow: [{ art: SNOW_PINE, per: 600, high: true }, { art: SNOWMAN, per: 4000, high: true }, { art: ICE, per: 500 }],
  volcano: [{ art: LAVA_ROCK, per: 600, high: true }, { art: LAVA, per: 350 }, { art: STEAM, per: 900 }],
  city: [{ art: HOUSE, per: 1800, high: true }, { art: LAMP, per: 900, high: true }, { art: PAVE, per: 140 }],
  beach: [{ art: PALM, per: 900, high: true }, { art: SHELL, per: 300 }],
}
// Their colors by the theme, muted as the ground is
export const DECOR_INKS = {
  dark: {
    t: 0x2f6a3a, T: 0x24522c, b: 0x5a3e28, g: 0x4a8a50, f: 0xc06a8a, y: 0xd8b84a, w: 0x2a5a8e, l: 0x4a7ab0, s: 0x6a5e42, r: 0x6a8a3a,
    v: 0x3a7a46, k: 0x6a6a76, K: 0x4a4a56, p: 0x7a5a3a, q: 0x6a4a2e, d: 0x6a5a42, e: 0x54483a, u: 0x4a63d8, R: 0x9a3a32, W: 0xd8d0c0, D: 0x4a2a1e, o: 0x5a3a2a,
    n: 0xc8d0dc, i: 0x6a9ac0, I: 0xb8d4ea, L: 0xd8602a, X: 0x2a2020, Y: 0xd8c060, c: 0x6a6a76, h: 0xb8a888, a: 0x3a8a4a, H: 0xd08a9a,
    j: 0x8e8e9a, J: 0x58586a, Z: 0x2e2e3a,
  },
  light: {
    t: 0x6aaa70, T: 0x4a8a52, b: 0x8a6a48, g: 0x7ab880, f: 0xe08aa8, y: 0xd8a428, w: 0x7aaee0, l: 0xd8ecfc, s: 0xd8c8a0, r: 0x8aa868,
    v: 0x6aa878, k: 0xa8a8b0, K: 0x88888f, p: 0xa8845a, q: 0x94704a, d: 0xb89c6c, e: 0xc8b690, u: 0x2c3f9e, R: 0xc85a4a, W: 0xf8f4ec, D: 0x7a4a32, o: 0x8a5a3a,
    n: 0xffffff, i: 0x8ab8e0, I: 0xe0f0fc, L: 0xe8702a, X: 0x5a4a46, Y: 0xf0d870, c: 0x8a8a94, h: 0xe8dcc0, a: 0x5aaa6a, H: 0xe8a0b0,
    j: 0xc8c8d0, J: 0x909098, Z: 0x55555f,
  },
}
// A mon of the team that first entered the Hall of Fame as a statue: its first idle frame at half
// its size in stone, its outline darker, on a plinth of its own; inside, its colors as stone, light,
// mid, or shadowed by how bright they are, its own dark lines carved in, so who it is shows
const NEXT_TO = [[1, 0], [-1, 0], [0, 1], [0, -1]]
// How bright a color is, 0 to 1, and below what the sprite's own dark lines count
const brightness = (color) => (0.299 * ((color >> 16) & 255) + 0.587 * ((color >> 8) & 255) + 0.114 * (color & 255)) / 255
const LINE_BELOW = 0.22
function stoneOf(colors) {
  if (colors.filter((c) => brightness(c) < LINE_BELOW).length >= 2) return 'Z'
  const mean = colors.reduce((n, c) => n + brightness(c), 0) / colors.length
  return mean > 0.62 ? 'j' : mean > 0.38 ? 'k' : 'J'
}
function statueRows(name) {
  const rows = SPRITES[name].variants.default.idle[0].rows
  const palette = COLORS[name].default
  const colorAt = (x, y) => {
    const ch = rows[y]?.[x]
    return ch === undefined || ch === '.' ? null : palette[ch] ?? 0
  }
  const half = Array.from({ length: Math.ceil(rows.length / 2) }, (_, y) =>
    Array.from({ length: Math.ceil(rows[0].length / 2) }, (_, x) => [0, 1].flatMap((dy) => [0, 1].map((dx) => colorAt(2 * x + dx, 2 * y + dy))).filter((c) => c !== null)))
  const across = half[0].map((_, x) => half.some((row) => row[x].length > 0))
  const body = half.filter((row) => row.some((cell) => cell.length > 0)).map((row) => row.slice(across.indexOf(true), across.lastIndexOf(true) + 1))
  const on = (x, y) => (body[y]?.[x]?.length ?? 0) > 0
  const stone = body.map((row, y) => row.map((cell, x) => (cell.length === 0 ? '.' : NEXT_TO.some(([dx, dy]) => !on(x + dx, y + dy)) ? 'Z' : stoneOf(cell))).join(''))
  const wide = stone[0].length + 2
  return [...stone.map((row) => '.' + row + '.'), 'K'.repeat(wide), 'q'.repeat(wide)]
}

// The fence's posts along the back, and down the sides, so many pixels apart
const POST_EVERY = 8
const SIDE_POST_EVERY = 10
const FENCE_ROWS = 5

// The barn at the back of the meadow, a little off its middle: its left, its base, the rows its
// feet stand on, and its door's middle
let barnMade = { key: null, art: null }
export function barnOf(width) {
  const stage = barnStage()
  const badges = shownBadges()
  const key = stage.from + '|' + (badges?.map(Number).join('') ?? '-')
  if (barnMade.key !== key) barnMade = { key, art: barnRows(stage, badges) }
  const { art } = barnMade
  // On the narrowest meadow, the silo kept on it, the door moved along with the barn
  const middle = Math.round(width * 0.47)
  const left = Math.max(0, Math.min(middle - stage.wide / 2, width - art[0].length))
  const top = BARN_TOP - (stage.vane ? VANE.length : 0)
  return { left, top, right: left + art[0].length, base: top + art.length, door: left + stage.wide / 2, art }
}

export const overlaps = (a, b, pad = 1) => a.left < b.right + pad && b.left < a.right + pad && a.top < b.base + pad && b.top < a.base + pad

// A trail through some points, so many pixels wide: from each to the next a curve bending off to
// one side or the other as the seed has it, winding a little on its way; its pixels, one little
// trodden broken off wherever a noise along it dips, its gaps long and short
const TRAIL_BEND = 0.2
const BREAK_CELL = 6
const BREAK_BELOW = 0.45
function trailPixels(points, wide, broken, random) {
  const pixels = new Set()
  const breaks = Math.floor(random() * 100000)
  let along = 0
  for (let i = 0; i + 1 < points.length; i++) {
    const [from, to] = [points[i], points[i + 1]]
    const length = Math.max(1, Math.hypot(to.x - from.x, to.y - from.y))
    const [nx, ny] = [-(to.y - from.y) / length, (to.x - from.x) / length]
    const control = (share) => {
      const bend = (random() * 2 - 1) * length * TRAIL_BEND
      return { x: from.x + (to.x - from.x) * share + nx * bend, y: from.y + (to.y - from.y) * share + ny * bend }
    }
    const [a, b] = [control(1 / 3), control(2 / 3)]
    const steps = Math.ceil(length * 1.5)
    for (let k = 0; k <= steps; k++, along++) {
      const t = k / steps
      const u = 1 - t
      const curve = (p, q, r, s) => u * u * u * p + 3 * u * u * t * q + 3 * u * t * t * r + t * t * t * s
      const sway = Math.sin(t * Math.PI * 3) * Math.min(1.5, length / 20) * Math.sin(t * Math.PI)
      const x = Math.round(curve(from.x, a.x, b.x, to.x) + nx * sway)
      const y = Math.round(curve(from.y, a.y, b.y, to.y) + ny * sway)
      if (broken && noiseAt(along, 0, BREAK_CELL, breaks) < BREAK_BELOW) continue
      for (let dx = 0; dx < wide; dx++) for (let dy = 0; dy < wide; dy++) pixels.add(x + dx + ',' + (y + dy))
    }
  }
  return [...pixels].map((p) => p.split(',').map(Number))
}

// How far a trail's angle off the path may slant, as much down or up the path as across it at
// most; and how many pixels off the path's middle its edge is, and how many past that its ink
// mixes into a trail's
const TRAIL_SLANT = 1
const PATH_HALF = 3
const PATH_BLEND = 10
// How many pixels before its end a trail thins out into the ground, pixel by pixel
const END_FADE = 10
// How far the path winds aside so many rows down from the barn; its middle on a row of the
// meadow, bent aside as the layout has it; and its half width there, wider across where it runs
// aslant, so it's as wide every way
const pathWiggle = (row) => Math.round(Math.sin(row / 9) * 2)
const pathMiddleOf = (barn, y, width, height, bend) => barn.door - 2.5 + pathWiggle(y - LAYOUT_BASE) + (pathAt(bend, y / height) - PATH_AT) * width
const pathHalfOf = (y, width, height, bend) => PATH_HALF * Math.hypot(1, (2 * bend * width * y) / (height * height))

// A whole number of a text, the same each time, for a seed
// mixed so near texts give far numbers, as a seed's first draw follows it closely
export const idOf = (text) => {
  let id = [...text].reduce((h, char) => Math.imul(h ^ char.charCodeAt(0), 16777619) >>> 0, 2166136261)
  id = Math.imul(id ^ (id >>> 15), 2246822507) >>> 0
  return Math.imul(id ^ (id >>> 13), 3266489909) >>> 0
}

// The beach's sea, as decorOf has its waters: a flat strip along the meadow's bottom edge, under the
// beach, as deep across most of it, tapering at its ends, its shore line rippling
function seaOf(beach, width, height) {
  // As wide as the beach is where it meets the edge, so no water lies past its sand
  const edge = beach.rx * Math.sqrt(Math.max(0, 1 - ((1 - beach.cy) / beach.ry) ** 2))
  const [middle, half] = [beach.cx * width, Math.max(beach.rx * 0.4, edge) * width * 0.95]
  const deep = Math.max(3, beach.ry * height * 0.5)
  const shoreAt = (x) => {
    const across = Math.abs(x - middle) / half
    return across >= 1 ? 0 : deep * Math.min(1, (1 - across) * 4) + Math.sin(x / 3.1) * 0.8
  }
  return {
    zone: 'beach',
    into: (x, y) => {
      const up = shoreAt(x)
      if (up <= 0) return 9
      const fromShore = height - y - up
      return fromShore <= 0 ? 0.5 : 1 + fromShore / 3
    },
    box: { left: Math.floor(middle - half - 1), right: Math.ceil(middle + half + 1), top: Math.floor(height - deep - 3), base: height },
    glint: (x, y) => (y + Math.floor(x / 7)) % 3 === 0 && x % 7 < 3,
  }
}

// The meadow's things for its size and layout: the tall ones, a mon behind which stands hidden
// by them, each with its stamp and its box (left, right, top, base), the flat ones under the
// mons, the pond's water, and the paths, the one from the barn's door to the front and trails
// off it, narrower and paler, into the forest, to the pond's shore, and, little trodden and
// broken off here and there, up to the rocks, with forks of faint track off them in the forest
// and the rocks, each pixel of them with its ink, the path's mixed in near the path, each thinning
// out into the ground at its end; scattered
// over their zones and a little past their edges from a seed of the size and layout, clear of
// the barn, the paths, the water, and each other
const DECORS_KEPT = 4
const LEVEL_DECOR_TRIES = 300
// The first place on the meadow, row by row, a step at a time, where art of this size fits
const CART_STEP = 2
function cartRoom(art, width, height, fitsAt) {
  for (let top = LAYOUT_BASE + 2; top + art.length <= height; top += CART_STEP) {
    for (let left = 0; left + art[0].length <= width; left += CART_STEP) {
      const at = { left, right: left + art[0].length, top, base: top + art.length }
      if (fitsAt(at)) return at
    }
  }
  return null
}
const decors = new Map()
export function decorOf(width, height, terrain = terrainNow()) {
  const seed = S.ranchSeed ?? 1
  const key = width + '|' + height + '|' + seed + '|' + meadowLook(terrain)
  if (decors.has(key)) return decors.get(key)
  const random = seeded(((width * 7919 + height * 104729 + seed) % 2147483646) + 1)
  const layout = { ...layoutOf(seed), ...grownOvals(seed, terrain) }
  const barn = barnOf(width)
  const pathMiddle = (y) => pathMiddleOf(barn, y, width, height, layout.bend)
  const pathHalf = (y) => pathHalfOf(y, width, height, layout.bend)
  const path = []
  for (let y = LAYOUT_BASE; y < height; y++) {
    for (let x = Math.round(pathMiddle(y) - pathHalf(y)); x < Math.round(pathMiddle(y) + pathHalf(y)); x++) if (x >= 0 && x < width) path.push([x, y, 'd'])
  }
  const room = barn.door - BARN_STAGES.at(-1).wide / 2
  const taken = [{ left: room, right: room + BARN_ROOM.wide, top: 0, base: BARN_ROOM.base + 2 }]
  const tall = []
  const flat = []
  // The pond's water, an oval in the middle of its zone, a shore about it, and the beach's sea, a
  // flat strip along the meadow's bottom edge, as deep across most of the beach, its ends tapering,
  // its shore rippling: each with how far into it a point lies, below 1 in it, the box it takes,
  // and its glints, the pond's dotted, the sea's in rows like waves; inPond how far into either
  const pond = { cx: layout.pond.cx * width, cy: layout.pond.cy * height, rx: layout.pond.rx * width * 0.7, ry: layout.pond.ry * height * 0.7 }
  const lake = {
    zone: 'pond',
    into: (x, y) => ((x - pond.cx) / pond.rx) ** 2 + ((y - pond.cy) / pond.ry) ** 2,
    box: { left: Math.floor(pond.cx - pond.rx - 1), right: Math.ceil(pond.cx + pond.rx + 1), top: Math.floor(pond.cy - pond.ry - 1), base: Math.ceil(pond.cy + pond.ry + 1) },
    glint: (x, y) => (x + 2 * y) % 13 === 0,
  }
  // A smaller zone on top of the pond or the beach, where they meet, has no water under it
  const zones = grownOvals(seed, terrain)
  const dry = (water) => ({ ...water, into: (x, y) => (['meadow', water.zone].includes(zoneIn(zones, x / width, y / height)) ? water.into(x, y) : 9) })
  const waters = (layout.beach ? [lake, seaOf(layout.beach, width, height)] : [lake]).map(dry)
  // Nor its reeds and lilies
  const pondsOwn = (x, y) => ['meadow', 'pond'].includes(zoneIn(zones, x / width, y / height))
  const inPond = (x, y) => Math.min(...waters.map((water) => water.into(x, y)))
  const wet = (spot) => [spot.left, spot.right].some((x) => [spot.top, spot.base].some((y) => inPond(x, y) <= 1.3))
  // The trails, each leaving the path from its middle at an angle of its own, square off it, a
  // little slanting, or sharply, down the path from where it goes or up it: through the forest's
  // middle and on past it, to the pond's shore, and to the middle of the rocks, with forks of faint
  // track, a pixel wide and broken off, from the forest's and the rocks' middles
  const offPath = (to) => {
    const slant = Math.abs(to.x - barn.door) * random() * TRAIL_SLANT * (random() < 0.5 ? -1 : 1)
    const y = Math.round(Math.min(height - 3, Math.max(BARN_ROOM.base + 4, to.y + slant)))
    return { x: Math.round(pathMiddle(y)), y }
  }
  const middle = (oval) => ({ x: oval.cx * width, y: oval.cy * height })
  // A trail's pixels thinning out over the last few before its end, ever fewer of them kept
  const faded = (pixels, end) => pixels.filter(([x, y]) => hashOf(x + 3, y + 11) * END_FADE < Math.hypot(x - end.x, y - end.y))
  const forksOf = (oval, count) =>
    Array.from({ length: count }, () => {
      const [round, out] = [random() * 2 * Math.PI, 0.4 + random() * 0.4]
      const end = { x: (oval.cx + Math.cos(round) * oval.rx * out) * width, y: (oval.cy + Math.sin(round) * oval.ry * out) * height }
      return faded(trailPixels([middle(oval), end], 1, true, random), end)
    }).flat()
  const forest = middle(layout.forest)
  const into = { x: Math.max(3, Math.min(width - 6, forest.x + Math.sign(forest.x - barn.door) * layout.forest.rx * width * 0.5)), y: forest.y }
  const toPond = offPath({ x: pond.cx, y: pond.cy })
  const away = Math.max(1, Math.hypot((toPond.x - pond.cx) / pond.rx, (toPond.y - pond.cy) / pond.ry))
  const shore = { x: pond.cx + ((toPond.x - pond.cx) / away) * 1.3, y: pond.cy + ((toPond.y - pond.cy) / away) * 1.3 }
  // Each pixel kept once and on the meadow, with its ink: the path's near the path, fewer of them
  // the further off, mixing into the trail's own
  const inkAt = (x, y) => (hashOf(x, y) * PATH_BLEND < PATH_BLEND - (Math.abs(x - pathMiddle(y)) - pathHalf(y)) ? 'd' : 'e')
  const inked = (pixels) =>
    [...new Set(pixels.map((p) => p.join(',')))]
      .map((p) => p.split(',').map(Number))
      .filter(([x, y]) => x >= 0 && x < width && y >= FENCE_ROWS && y < height)
      .map(([x, y]) => [x, y, inkAt(x, y)])
  const ends = [into, shore, middle(layout.rocks)]
  const trails = [
    trailPixels([offPath(forest), forest, into], 3, false, random),
    trailPixels([toPond, shore], 3, false, random),
    trailPixels([offPath(ends[2]), ends[2]], 2, true, random),
  ].map((pixels, k) => inked(faded(pixels, ends[k])))
  const forks = inked([...forksOf(layout.forest, 2), ...forksOf(layout.rocks, 1)])
  const trodden = new Set([...path, ...trails.flat(), ...forks].map(([x, y]) => x + ',' + y))
  const onTrail = (spot) => {
    for (let y = spot.top - 1; y <= spot.base; y++) for (let x = spot.left - 1; x <= spot.right; x++) if (trodden.has(x + ',' + y)) return true
    return false
  }
  // So many of a thing over a zone and a little past its edges, each where nothing else stands
  // Each thing of each zone from a seed of its own, of the size, the layout, the zone, and the thing,
  // so a zone growing or a biome coming reshuffles that zone's things alone
  const scatter = (zone, art, perPixels, list) => {
    const random = seeded((idOf([zone, art.join(), seed, width, height].join(' ')) % 2147483646) + 1)
    const box = zone === 'meadow' ? { left: 0, right: width, top: 0, base: height } : ovalBox(layout[zone], width, height, SPILL)
    const room = { w: box.right - box.left - art[0].length, h: box.base - box.top - art.length }
    if (room.w <= 0 || room.h <= 0) return
    const count = Math.max(1, Math.round(zonePixels(zone, width, height) / perPixels))
    for (let tries = 0, placed = 0; placed < count && tries < count * 10; tries++) {
      const left = box.left + Math.round(random() * room.w)
      const top = Math.max(FENCE_ROWS, box.top + Math.round(random() * room.h))
      const spot = { left, right: left + art[0].length, top, base: top + art.length }
      if (spot.base > height || !homeOf(zone, (spot.left + spot.right) / 2, spot.base - 1, width, height)) continue
      if (wet(spot) || onTrail(spot) || taken.some((other) => overlaps(spot, other))) continue
      taken.push(spot)
      list.push({ art, ...spot })
      placed++
    }
  }
  scatter('forest', TREE, 520, tall)
  scatter('forest', BUSH, 900, flat)
  scatter('forest', TUFT, 300, flat)
  scatter('rocks', BOULDER, 700, tall)
  scatter('rocks', PEBBLE, 260, flat)
  scatter('meadow', FLOWERS[0], 700, flat)
  scatter('meadow', FLOWERS[1], 900, flat)
  scatter('meadow', TUFT, 420, flat)
  // The new biomes' things, those on the ranch
  for (const [zone, things] of Object.entries(BIOME_DECOR)) if (layout[zone]) for (const { art, per, high } of things) scatter(zone, art, per, high ? tall : flat)
  scatter('pond', REED, 500, flat)
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * 2 * Math.PI
    const x = Math.round(pond.cx + Math.cos(a) * (pond.rx + 1)) - 1
    const y = Math.round(pond.cy + Math.sin(a) * (pond.ry + 1))
    if (k % 3 !== 1 && y < height && pondsOwn(x + 1, y - 1)) flat.push({ art: REED, left: x, top: y - REED.length, right: x + 3, base: y })
  }
  for (const [dx, dy] of [[-0.4, -0.2], [0.3, 0.25], [0.1, -0.45]]) {
    const x = Math.round(pond.cx + dx * pond.rx)
    const y = Math.round(pond.cy + dy * pond.ry)
    if (pondsOwn(x + 2, y + 1)) flat.push({ art: LILY, left: x, top: y, right: x + 4, base: y + 2 })
  }
  // What the ranch's levels brought, on the meadow in front of the barn, each from a seed of its
  // own, so each stays where it stood as the next comes, and the rest of the meadow's things too
  // The beds in front of the barn, kept clear of the tall things, so none hides a sleeper
  const beds = { left: barn.door - BED_STEP * 3, right: barn.door + BED_STEP * 3 + 30, top: LAYOUT_BASE, base: BARN_ROOM.base + 19 }
  // What the levels bring stands clear of the barn and of each other alone, on the meadow as the
  // zones start, so nothing the terrain does moves it; a tree or a tuft where it stands gives way
  const starting = startOvals(seed)
  const fits = (spot, high, strict) =>
    spot.left >= 0 && spot.right <= width && spot.base <= height && (!strict || zoneIn(starting, (spot.left + spot.right) / 2 / width, (spot.base - 1) / height) === 'meadow') &&
    !(high && overlaps(spot, beds, 0)) && !wet(spot) && !onTrail(spot) && ![taken[0], ...placed].some((other) => overlaps(spot, other))
  // Each placed whether shown or put away, and the grown bush on the young one's footprint, so a
  // thing put away or grown moves none of the rest; those of the levels to come too, where they
  // will stand, so the campfire, placed last, never stands where one of them comes
  const placed = []
  const earned = []
  const now = ranchPerks().decor
  const shownAs = (name) => (now.includes(name) ? name : name === 'bigBush' && now.includes('bush') ? 'bush' : null)
  const spots = new Map()
  const start = JSON.stringify(terrain) === '{}'
  // The campfire, come after some of the rest, placed last, so none of them moves for it: as near
  // where the mons sleep as there's room, in front of their beds, its flames clear of the sleepers,
  // or beside them, else where its seed puts it
  const order = (list) => [...list.filter((name) => name !== 'campfire'), ...list.filter((name) => name === 'campfire')]
  // The ice cream stand's cart after them all, so none of them moves for it
  const placing = [...order(ranchPerks(RANCH_LEVEL_MOST).decor), 'icecart']
  // Clear of the Hall of Fame's avenue of statues down the path from the beds, as wide as a statue
  // either side of it, a statue standing by the path where its base is, so none of them moves for it
  const onAvenue = (spot) =>
    spot.base > beds.base + 1 &&
    Array.from({ length: spot.base - spot.top + STATUE_TALL + 1 }, (_, k) => spot.top + k).some((y) => spot.right >= pathMiddle(y) - pathHalf(y) - 3 - STATUE_WIDE && spot.left <= pathMiddle(y) + pathHalf(y) + 3 + STATUE_WIDE)
  const byBeds = nearBeds(barn, width).filter((spot) => !onAvenue(spot))
  for (const { name, tall: high } of placing.map((name) => ({ name, ...LEVEL_DECOR[name] }))) {
    // The grown bush takes the young one's seed, so it grows where that one stood
    const seededAs = name === 'bigBush' ? 'bush' : name
    const place = seeded((idOf([seededAs, seed, width, height].join(' ')) % 2147483646) + 1)
    const young = name === 'bigBush' ? LEVEL_DECOR.bush.art : LEVEL_DECOR[name].art
    // Where it stands on the ranch as its terrain starts, kept while it still fits, as a zone grown
    // since may have brought its trail or its water there
    const first = start ? null : decorOf(width, height, {}).spots.get(seededAs)
    let spot = (first && fits(first, high, false) ? first : null) ?? (name === 'campfire' ? (byBeds.find((at) => fits(at, high, false)) ?? null) : null)
    // On the meadow first, then, a small meadow full, anywhere it fits
    for (const strict of [true, false]) {
      for (let tries = 0; !spot && tries < LEVEL_DECOR_TRIES; tries++) {
        const left = Math.round(place() * (width - young[0].length))
        const top = LAYOUT_BASE + 2 + Math.round(place() * Math.max(0, height - LAYOUT_BASE - 2 - young.length))
        const at = { left, right: left + young[0].length, top, base: top + young.length }
        // The campfire, low as it is, kept off the beds and the avenue all the same, and the ice
        // cream stand's cart off the avenue, so the statues never move for it
        if (fits(at, high || name === 'campfire', strict) && !((name === 'campfire' || name === 'icecart') && onAvenue(at))) spot = at
      }
      if (spot) break
    }
    // The cart, as big as it is, its seed finding it no room, looked for row by row
    if (!spot && name === 'icecart') spot = cartRoom(young, width, height, (at) => fits(at, high, false) && !onAvenue(at))
    if (!spot) continue
    // The rows its parasol may rise over its room, short of the beds over it, so it hides no sleeper
    if (name === 'icecart') spot = { ...spot, rise: overlaps({ ...spot, top: spot.top - CART_RISE_MOST }, beds, 0) ? Math.max(0, spot.top - beds.base) : CART_RISE_MOST }
    placed.push(spot)
    spots.set(seededAs, spot)
    // One of a level to come, its place kept for it
    const as = shownAs(name)
    if (!as) continue
    earned.push(spot)
    if (hidden(extraOf(as))) continue
    // The grown bush over the young one's spot, its base and middle where that one's were
    const { art } = LEVEL_DECOR[as]
    const [dx, dy] = [Math.floor((art[0].length - young[0].length) / 2), art.length - young.length]
    const drawn = { left: spot.left - dx, right: spot.left - dx + art[0].length, top: spot.top - dy, base: spot.top - dy + art.length }
    ;(high ? tall : flat).push({ art, ...drawn, brought: as })
  }
  // The Hall of Fame's statues down the path from the beds, an avenue, by turns either side of it,
  // a pair at a time, each at the first spot down the path clear of the barn, the beds, the water,
  // the trails, and what the levels brought, on the other side should its own have none; a tree
  // or a tuft standing there gives way to it, so the rest of the meadow stays as it stood
  const statues = []
  const cart = spots.get('icecart')
  const clearFor = (at) =>
    at.left >= 0 && at.right <= width && at.base <= height && !overlaps(at, beds, 0) && !overlaps(at, taken[0]) && !wet(at) && !onTrail(at) && ![...earned, ...statues, ...(cart ? [cart] : [])].some((other) => overlaps(at, other))
  let below = beds.base + 2
  shownTeam().forEach((name, k) => {
    const art = statueRows(name)
    for (const right of k % 2 === 1 ? [true, false] : [false, true]) {
      for (let base = below + art.length; base <= height; base++) {
        const edge = right ? pathMiddle(base) + pathHalf(base) + 2 : pathMiddle(base) - pathHalf(base) - 2 - art[0].length
        const at = { left: Math.round(edge), right: Math.round(edge) + art[0].length, top: base - art.length, base }
        if (!clearFor(at)) continue
        statues.push({ art, ...at, brought: 'statues', name })
        if (k % 2 === 1) below = base + 2
        return
      }
    }
  })
  // A tree or a tuft where the cart stands gives way to it too, the stand open or not
  const brought = [...tall, ...flat, ...statues, ...(cart ? [{ ...cart, brought: 'icecart' }] : [])].filter((piece) => piece.brought)
  const givesWay = (piece) => !piece.brought && brought.some((thing) => overlaps(piece, thing, 0))
  const standing = [...tall.filter((piece) => !givesWay(piece)), ...statues]
  const made = { barn, path, pathMiddle, pond, waters, inPond, spots, trails, ends, forks, tall: standing.sort((a, b) => b.base - a.base), flat: flat.filter((piece) => !givesWay(piece)) }
  // The last few sizes kept, as a pane dragged wider passes through many
  if (decors.size >= DECORS_KEPT) decors.delete(decors.keys().next().value)
  decors.set(key, made)
  return made
}

// The meadow's things as stamps in the theme's colors, the first a pixel has winning: the fence
// and the barn, the tall things nearest first, the flat ones, the pond's water with its sandy
// shore, the path, and the trails off it
export function decorStamps(width, height) {
  const inks = DECOR_INKS[theme()]
  const { barn, path, waters, trails, forks, tall, flat } = decorOf(width, height)
  const at = (piece) => stamp(piece.left, piece.top, piece.art, inks)
  const trailStamp = (pixels) => {
    const left = Math.min(...pixels.map(([x]) => x))
    const top = Math.min(...pixels.map(([, y]) => y))
    const rows = Array.from({ length: Math.max(...pixels.map(([, y]) => y)) - top + 1 }, () => Array(Math.max(...pixels.map(([x]) => x)) - left + 1).fill('.'))
    for (const [x, y, ink] of pixels) rows[y - top][x - left] = ink
    return stamp(left, top, rows.map((row) => row.join('')), inks)
  }
  const fence = Array.from({ length: FENCE_ROWS }, (_, y) =>
    Array.from({ length: width }, (_, x) => (x % POST_EVERY < 2 ? 'p' : y === 1 || y === 3 ? 'q' : '.')).join(''))
  const side = Array.from({ length: height - FENCE_ROWS }, (_, y) => (y % SIDE_POST_EVERY < 4 ? 'pp' : '.q'))
  // Each water, the pond's and the beach's sea, with its glints and its sandy shore
  const waterStamp = ({ into, box, glint }) => {
    const rows = []
    for (let y = box.top; y <= box.base; y++) {
      let row = ''
      for (let x = box.left; x <= box.right; x++) {
        const d = into(x, y)
        row += d <= 0.8 ? (glint(x, y) ? 'l' : 'w') : d <= 1 ? 'w' : d <= 1.25 ? 's' : '.'
      }
      rows.push(row)
    }
    return stamp(box.left, box.top, rows, inks)
  }
  return [
    stamp(barn.left, barn.top, barn.art, { ...inks, ...BADGE_INKS, z: EMPTY_SLOT[theme()] }),
    stamp(0, 0, fence, inks),
    stamp(0, FENCE_ROWS, side, inks),
    stamp(width - 2, FENCE_ROWS, side.map((row) => [...row].reverse().join('')), inks),
    ...tall.map(at),
    ...flat.map(at),
    ...waters.map(waterStamp),
    ...[path, ...trails, forks].filter((pixels) => pixels.length > 0).map(trailStamp),
  ]
}

// The tall things a mon stands behind, hidden by them, so drawn with the mons in the frame, in
// the order of where they stand
export function hidingAny(residents, width, height) {
  return decorOf(width, height).tall.filter((piece) =>
    residents.some((r) => r.y < piece.base && r.y > piece.top && r.y - heightOf(r.name) < piece.base && r.x < piece.right && r.x + widthOf(r.name) > piece.left))
}

// The ground of each area, a muted color of its own by the theme, so the mons stay what the eye
// goes to; the whole of it with the meadow's things made once a size, theme, and layout, as SVG paths the
// frames draw over
const GROUND = {
  dark: { f: 0x22382a, m: 0x2c4630, p: 0x22405a, r: 0x3c3c46, n: 0x56606e, v: 0x2e2424, c: 0x4e463c, b: 0x76683f },
  light: { f: 0xa4c8a6, m: 0xbcdcb4, p: 0xaccaea, r: 0xccc8c4, n: 0xeef2f6, v: 0x8e7e76, c: 0xd6ccbc, b: 0xe8dcb0 },
}
const GROUND_INK = { forest: 'f', meadow: 'm', pond: 'p', rocks: 'r', snow: 'n', volcano: 'v', city: 'c', beach: 'b' }
// Each biome's frame and name in the Extras, from 1.4.5: its ground's hue, bright enough to stand
// out against the pane, darker on the light theme
const GROUND_FRAME = {
  dark: { forest: 0x5cbf60, rocks: 0xa8a8b8, pond: 0x4aa0f0, snow: 0xb0e0ff, volcano: 0xf06030, beach: 0xf0c858, city: 0xd0b088 },
  light: { forest: 0x2e8a3a, rocks: 0x6a6a7a, pond: 0x2a78c8, snow: 0x4a8ac0, volcano: 0xc8401a, beach: 0xb08818, city: 0x8a6a40 },
}
// A biome's frame color as "#rrggbb"
export const groundFrame = (area) => hexOf(GROUND_FRAME[theme()][area])
export const hashOf = (x, y) => {
  const h = Math.imul(Math.imul(x, 374761393) + Math.imul(y, 668265263), 1274126177)
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296
}
// A smooth noise over the meadow from a seed, 0 to 1, its rises a cell apart
const smooth = (t) => t * t * (3 - 2 * t)
function noiseAt(x, y, cell, seed) {
  const [gx, gy] = [Math.floor(x / cell), Math.floor(y / cell)]
  const [tx, ty] = [smooth(x / cell - gx), smooth(y / cell - gy)]
  const at = (i, j) => hashOf(gx + i + seed, gy + j + seed * 3)
  const top = at(0, 0) + (at(1, 0) - at(0, 0)) * tx
  const bottom = at(0, 1) + (at(1, 1) - at(0, 1)) * tx
  return top + (bottom - top) * ty
}
// The area a pixel of the ground shows: the one its place lies in, moved by a noise of the
// player's seed, a slow one for bays and points and a quicker one for the ragged bits, so the
// borders wind, and by a jitter of its own so near a border the two grounds mix, ever less of
// the next one further in; all of it no more than SPILL pixels
const BEND = [6, 3]
const JITTER = 5
function groundAt(x, y, width, height, seed, ovals) {
  const bend = (k) => (noiseAt(x, y, 20, seed + k) * 2 - 1) * BEND[0] + (noiseAt(x, y, 7, seed + k + 101) * 2 - 1) * BEND[1]
  const jitter = (k) => (hashOf(x + k, y) * 2 - 1) * JITTER
  return zoneIn(ovals, (x + bend(0) + jitter(0)) / width, (y + bend(5003) + jitter(7777)) / height)
}
// The ground's pixels, row by row, each the ink of the area it shows; the noise is worked out
// near the borders alone, a spot further from every one of them than the noise reaches, SPILL
// pixels across and down at once, being its zone's own whatever it comes to
const SETTLED = Math.ceil(SPILL * Math.SQRT2)
export function groundRows(width, height) {
  const seed = S.ranchSeed ?? 1
  // Each oval as a plain one within its every dip, and one about its every bulge, so most spots
  // are settled with no angle to work out
  const ovals = terrainOvals()
  const plain = Object.keys(ovals).map((key) => {
    const [oval, bulge] = [ovals[key], ovals[key].bulges[0] + ovals[key].bulges[2]]
    const radii = (scale, grow) => [Math.max(0.001, oval.rx * width * scale + grow), Math.max(0.001, oval.ry * height * scale + grow)]
    return { key, x: oval.cx * width, y: oval.cy * height, inner: radii(1 - bulge, -SETTLED), outer: radii(1 + bulge, SETTLED) }
  })
  const settled = (x, y) => {
    for (const { key, x: cx, y: cy, inner, outer } of plain) {
      if (((x - cx) / inner[0]) ** 2 + ((y - cy) / inner[1]) ** 2 < 1) return key
      if (((x - cx) / outer[0]) ** 2 + ((y - cy) / outer[1]) ** 2 <= 1) return null
    }
    return 'meadow'
  }
  return Array.from({ length: height }, (_, y) => Array.from({ length: width }, (_, x) => GROUND_INK[settled(x, y) ?? groundAt(x, y, width, height, seed, ovals)]).join(''))
}

// The meadow's ground and things as SVG, at its size: the layer its mons are drawn over, made
// once a size, theme, and layout. While the tab is dragged, one size after another, the ground
// made last stays, fitted to the new one, until a size has held for SIZE_SETTLE_TICKS, as
// groundWaiting tells the step to draw it then; a size changed once is made at once.
const SIZE_SETTLE_TICKS = 500 / TICK_MS
let ground = { key: null, look: null, svg: null }
let sizing = { size: null, at: 0, ranch: null, dragged: false }
const sinceSized = () => S.tick - sizing.at
export function ranchBackSvg() {
  const { width, height } = S.ranch
  const size = width + '|' + height
  if (size !== sizing.size) {
    const dragged = sizing.ranch === S.ranch && sinceSized() >= 0 && sinceSized() < SIZE_SETTLE_TICKS
    sizing = { size, at: S.tick, ranch: S.ranch, dragged }
  }
  const look = theme() + '|' + (S.ranchSeed ?? 1) + '|' + meadowLook()
  const key = size + '|' + look
  const resizing = sizing.dragged && ground.look === look && sinceSized() < SIZE_SETTLE_TICKS
  if (ground.key !== key && !resizing) ground = { key, look, svg: stampsSvg([...decorStamps(width, height), stamp(0, 0, groundRows(width, height), GROUND[theme()])], width, height) }
  return ground.svg
}
export const groundWaiting = () => ground.key !== null && ground.key !== sizing.size + '|' + ground.look && sinceSized() >= SIZE_SETTLE_TICKS

// The spots for the campfire nearest the beds, nearest first: a row in front of them, low enough
// that its tallest flames stay clear of the sleepers' feet, and a row beside them, at their
// depth, none where a sleeper lies, as many mons as the Ranch ever has out
const FIRE_FRONT = 26
const FIRE_BESIDE = 11
function nearBeds(barn, width) {
  const wide = FIRE_PIT[0].length
  const most = ranchPerks(RANCH_LEVEL_MOST).seats
  const first = barn.door - Math.round((Math.ceil(most / 2) * BED_STEP) / 2)
  const sleepers = { left: first, right: first + Math.floor((most - 1) / 2) * BED_STEP + BED_STEP / 2 + SLEEPER_WIDE, top: 0, base: barn.base + 19 }
  const middle = { x: (sleepers.left + sleepers.right) / 2, y: barn.base + 13 }
  const spots = []
  for (const top of [barn.base + FIRE_FRONT, barn.base + FIRE_BESIDE]) {
    for (let left = 0; left <= width - wide; left++) {
      const spot = { left, right: left + wide, top, base: top + FIRE_PIT.length }
      if (!overlaps(spot, sleepers, 0)) spots.push(spot)
    }
  }
  const away = (spot) => Math.hypot((spot.left + spot.right) / 2 - middle.x, (spot.top + spot.base) / 2 - middle.y)
  return spots.sort((a, b) => away(a) - away(b))
}
// As wide as the widest sleeper may be, so a spot beside them clears the last bed's, and the
// widest statue, at half a sprite's width on its plinth: Kanto's widest, so a bigger gen 2 mon, as
// Steelix is, reaches a little past its room, as a mon fetched with /pokemon new does
const KANTO_SPRITES = Object.keys(SPRITES).filter((name) => !Object.hasOwn(JOHTO_SPRITES, name)).map((name) => SPRITES[name])
const WIDEST = Math.max(...KANTO_SPRITES.map((sprite) => sprite.width))
const SLEEPER_WIDE = WIDEST + 2
const STATUE_WIDE = Math.ceil(WIDEST / 2) + 2
const STATUE_TALL = Math.ceil(Math.max(...KANTO_SPRITES.map((sprite) => sprite.height)) / 2) + 2
