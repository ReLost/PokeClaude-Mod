import { stamp } from './art.js'
import { rnd } from './effects/draw.js'
import { activeEvent } from './events.js'
import { S } from './state.js'
import { fireworksNow, isSnowing } from './weather.js'

// What an event dresses the scene in all day, past what its sky shows: a decoration on the
// ground, a few motes in the air, and a hat or glasses on the mon. Only drawn, and with
// /pokemon events off, never.

// Each event's things for the ground, scattered left of the mon's home, its motes, and its
// hat, or glasses over the mon's eyes. Art is rows of pixels by letter, '.' left clear.
const DRESS = {
  Halloween: {
    ground: [
      ['...g...', '.ooooo.', 'okoooko', 'ooooooo', '.okkko.'],
      ['..g..', '.ooo.', 'ooooo', '.ooo.'],
      ['.sss.', 'sssss', 'sdsds', 'sssss', 'sdsss', 'sssss'],
      ['..c..', '.yyy.', 'ooooo'],
      ['..g..', '.ooo.', 'oyoyo', 'ooooo', '.oyo.'],
    ],
    colors: { g: 0x4a7a2a, o: 0xf08a2a, k: 0x3a1a08, w: 0xd8ffe8, l: 0x6ad8a0, s: 0x8a8a96, d: 0x5a5a66, c: 0xf4f4f4, y: 0xffd54f },
    motes: wispStamps,
    hat: ['....k..', '...kk..', '..kkk..', '.kpppk.', 'kkkkkkk'],
    hatColors: { k: 0x3a2050, p: 0x8a4ad0 },
  },
  Winter: {
    ground: [
      ['..kkk..', '..kkk..', '.kkkkk.', '.wkwkw.', '..wnw..', '.wwwww.', 'wwwwwww', 'wwwkwww', '.wwwww.'],
      ['..y..', '..t..', '.ttt.', '..t..', '.ttt.', 'ttttt', '..b..'],
      ['.y.y.', '..y..', 'rryrr', 'rryrr', 'rryrr'],
      ['..www..', 'wwwwwww'],
    ],
    colors: { k: 0x2a2a3a, n: 0xf08a2a, t: 0x2e7d32, b: 0x6d4c41, r: 0xd83a3a, y: 0xffd54f },
    motes: flakeStamps,
    hat: ['......w', '....rr.', '..rrrr.', '.rrrrr.', 'wwwwwww'],
    hatColors: { r: 0xd83a3a, w: 0xf4f4f4 },
  },
  'New Year': {
    ground: [
      ['.g.', '.g.', '.b.', '.b.', 'bbb', 'bwb', 'bbb', 'bbb'],
      ['.r.', 'rrr', 'rwr', 'rrr', 'rrr', 'r.r'],
      ['c.m.g.c', '.g.c.m.'],
    ],
    colors: { b: 0x2e6b3a, g: 0xffd54f, w: 0xf4f4f4, r: 0xe53935, c: 0x4ad0e0, m: 0xe04ab0 },
    motes: partyStamps,
    hat: ['..y..', '..m..', '.ccc.', '.mmm.', 'ccccc'],
    hatColors: { y: 0xffd54f, m: 0xe04ab0, c: 0x4ad0e0 },
  },
  "Valentine's Day": {
    ground: [
      ['.r.r.', 'rrrrr', '.rrr.', '..g..', '.gg..', '..g..'],
      ['.r.r.', 'rrrrr', '.rrr.', '..r..'],
      ['wwwwww', 'wpwwpw', 'wwrrww', 'wwwwww'],
    ],
    colors: { r: 0xe0405a, g: 0x4a8a3a, p: 0xff8ab0, w: 0xf8f4f0 },
    motes: heartStamps,
    hat: ['pp.pp', 'ppkpp', 'pp.pp'],
    hatColors: { p: 0xff7aa8, k: 0xd0406a },
  },
  'Pokémon Day': {
    ground: [
      ['.kkk.', 'krrrk', 'kkwkk', 'kwwwk', '.kkk.'],
      ['ggggg', 'gnnng', 'gnnng', 'ggggg', 'gdgrg', 'ggggg'],
      ['rrr', 'kwk', 'www'],
    ],
    colors: { k: 0x2a2a2a, r: 0xe03a3a, w: 0xf4f4f4, g: 0x9aa0a6, n: 0x8bac0f, d: 0x4a4a52 },
    motes: partyStamps,
    hat: ['.rrrrr..', 'rrwwwrr.', 'rrrrrrrr'],
    hatColors: { r: 0xd83a3a, w: 0xf4f4f4 },
  },
  'April Fools': {
    ground: [
      ['.y..y.', 'yyyyyy', '.bbbb.'],
      ['.pppp.', 'pppppp', '.pp.pp'],
    ],
    colors: { y: 0xffe135, b: 0x8d6e1f, p: 0xff6fa8 },
    motes: () => [],
    glasses: true,
  },
  Birthday: {
    ground: [
      ['..y.y..', '..c.c..', 'wwwwwww', 'pwpwpwp', 'ppppppp'],
      ['.y.y.', '..y..', 'bbybb', 'bbybb', 'bbybb'],
      ['.r.', 'rrr', 'rrr', '.r.', '..w', '.w.', 'w..'],
      ['c.p.y', '.y.c.'],
    ],
    colors: { y: 0xffd54f, c: 0x6ab0ff, w: 0xf8f4f0, p: 0xff8ab0, r: 0xe53935, b: 0x42a5f5 },
    motes: balloonStamps,
    hat: ['..w..', '..p..', '.ppp.', '.yyy.', 'ppppp'],
    hatColors: { w: 0xf4f4f4, p: 0xff7aa8, y: 0xffd54f },
  },
  'Fat Thursday': {
    ground: [
      ['..kk..', '.hhhh.', 'bhhhhb', 'bBBBBb', '.bbbb.', 'pppppp'],
      ['.kk.', 'hhhh', 'bhBb', '.bb.'],
      ['.k..k.', 'hhhhhh', 'bBbbBb', 'pppppp'],
    ],
    colors: { k: 0xf08a2a, b: 0x8a4a1a, B: 0xd8963e, h: 0xfff4e0, p: 0xd8d8e0 },
    motes: () => [],
    hat: ['.ww.ww.', 'wwwwwww', '.wwwww.', '.wwwww.', '.ggggg.'],
    hatColors: { w: 0xf8f8f8, g: 0xc8c8d0 },
  },
  'Dyngus Day': {
    ground: [
      ['.k...k.', '..kkk..', 'bbbbbbb', 'bwwwwwb', '.bbbbb.', '.bbbbb.'],
      ['..www..', 'wwwwwww'],
    ],
    colors: { k: 0x9aa0a6, b: 0x1e88e5, w: 0x81d4fa },
    motes: splashStamps,
    hat: ['..yyy..', '.yyyyy.', 'yyyyyyy'],
    hatColors: { y: 0xffd54f },
  },
  "Children's Day": {
    ground: [
      ['.rry.', 'rryyb', 'wwybb', '.wbb.'],
      ['..w..', '.ww..', 'www..', 'bbbbb', '.bbb.'],
      ['gggg', 'gyyg', 'gggg'],
    ],
    colors: { r: 0xe53935, y: 0xffd54f, b: 0x42a5f5, w: 0xf4f4f4, g: 0x43a047 },
    motes: balloonStamps,
    hat: ['...w...', '..www..', '.wgwgw.', 'wwwwwww'],
    hatColors: { w: 0xf0ece0, g: 0x9a9aa0 },
  },
}

const dressOf = (ms) => DRESS[activeEvent(ms)?.name] ?? null
// The same for the Ranch, which lays the event's things and motes over its meadow and its hat on
// each mon
export const eventDress = dressOf

// The things on the ground, mixed, never the same twice running, some mirrored, with 8 to 17
// columns between, all of each short of upTo, laid out by the day and salt, so a row holds
// all day and comes out a little different the next, and the scene's isn't the backdrop's.
// Where the first drawn doesn't fit, one that does stands alone, so there's always one while
// any fits at all.
const daySeed = (ms) => new Date(ms).getFullYear() * 400 + new Date(ms).getMonth() * 32 + new Date(ms).getDate()
const mirrored = (art) => art.map((row) => [...row].reverse().join(''))
function scattered(pieces, upTo, seed) {
  if (pieces.length === 0) return []
  const placed = []
  let last = -1
  for (let x = 1 + Math.floor(rnd(seed, 0) * 4), k = 1; ; k++) {
    let pick = Math.floor(rnd(seed, k) * pieces.length)
    if (pick === last && pieces.length > 1) pick = (pick + 1) % pieces.length
    last = pick
    const art = rnd(seed, k, 1) < 0.5 ? mirrored(pieces[pick]) : pieces[pick]
    if (x + art[0].length > upTo) break
    placed.push([x, art])
    x += art[0].length + 8 + Math.floor(rnd(seed, k, 2) * 10)
  }
  if (placed.length > 0) return placed
  const fits = pieces.filter((art) => art[0].length + 1 <= upTo)
  return fits.length > 0 ? [[1, fits[Math.floor(rnd(seed, 0, 3) * fits.length)]]] : []
}

// The event's decorations and motes, behind the mon, for a strip of columns and pixels rows,
// its things on the ground scattered short of the column upTo, by the day and salt
export function festiveStamps(columns, pixels, tick, ms, { upTo, salt }) {
  const dress = dressOf(ms)
  if (!dress) return []
  const colors = activeEvent(ms).name === 'Winter' ? { ...dress.colors, w: S.ink.snow } : dress.colors
  const ground = scattered(dress.ground, upTo, daySeed(ms) + salt).map(([x, art]) => stamp(x, pixels - art.length, art, colors))
  return [...ground, ...dress.motes(columns, pixels, tick, ms, colors)]
}

// Halloween's will-o'-wisps: a few pale lights bobbing in the upper half, each drifting
// across slowly and going out a while now and then
const WISPS = [0.15, 0.55, 0.8]
const WISP_ART = ['w', 'l']
function wispStamps(columns, pixels, tick, ms, colors) {
  return WISPS.flatMap((share, k) => {
    if ((Math.floor(tick / 30) + k * 3) % 7 === 0) return []
    const x = (Math.round(share * columns) + Math.floor(tick / 40)) % columns
    const y = Math.floor(pixels / 4) + Math.round(2 * Math.sin(tick / 15 + k * 2))
    return [stamp(x, y, WISP_ART, colors)]
  })
}

// Winter's flakes, a handful falling slowly however dry the day, swaying a column either
// way, and none while the snow falls in earnest
const FLAKES = [0.1, 0.32, 0.5, 0.71, 0.9]
function flakeStamps(columns, pixels, tick, ms) {
  if (isSnowing(ms)) return []
  return FLAKES.map((share, k) => {
    const x = Math.round(share * columns) + (Math.floor((tick + k * 5) / 10) % 2)
    const y = (Math.floor(tick / 4) + k * 11) % (pixels + 1)
    return stamp(x, y, ['s'], { s: S.ink.snow })
  })
}

// A party's confetti strewn on the ground, and a spark twinkling somewhere in the sky now
// and then, a cross and then a dot, none while New Year's fireworks go up
const CONFETTI_COLORS = [0xff6a6a, 0xffd54f, 0x6ae0ff, 0xc89aff, 0x8ef07a]
const CONFETTI = [0.08, 0.17, 0.26, 0.41, 0.49, 0.63, 0.74]
function partyStamps(columns, pixels, tick, ms) {
  const confetti = CONFETTI.map((share, k) => stamp(Math.round(share * columns), pixels - 1 - (k % 2), ['c'], { c: CONFETTI_COLORS[k % CONFETTI_COLORS.length] }))
  return [...confetti, ...(fireworksNow(ms) ? [] : sparkStamps(columns, pixels, tick))]
}
const SPARK_TICKS = 30
const SPARK_SHOWN = 8
function sparkStamps(columns, pixels, tick) {
  const n = Math.floor(tick / SPARK_TICKS)
  const age = tick % SPARK_TICKS
  if (age >= SPARK_SHOWN) return []
  const x = 2 + ((n * 29) % Math.max(1, columns - 4))
  const y = 1 + ((n * 7) % Math.max(1, Math.floor(pixels / 3)))
  const c = { s: CONFETTI_COLORS[n % CONFETTI_COLORS.length] }
  return [age < SPARK_SHOWN / 2 ? stamp(x - 1, y - 1, ['.s.', 'sss', '.s.'], c) : stamp(x, y, ['s'], c)]
}

// Things rising through the air from the ground, each across a share of the strip, sideways
// a column and back as they go, a pixel every so many ticks: Valentine's hearts and
// birthday balloons
function risingStamps(columns, pixels, tick, { shares, art, ticks, colorsOf }) {
  return shares.map((share, k) => {
    const x = Math.round(share * columns) + (Math.floor((tick + k * 7) / 12) % 2)
    const y = pixels - ((Math.floor(tick / ticks) + k * 9) % (pixels + art.length))
    return stamp(x, y, art, colorsOf(k))
  })
}
const HEARTS = { shares: [0.12, 0.45, 0.78], art: ['p.p', 'ppp', '.p.'], ticks: 5, colorsOf: () => ({ p: 0xff8ab0 }) }
function heartStamps(columns, pixels, tick) {
  return risingStamps(columns, pixels, tick, HEARTS)
}
const BALLOON_COLORS = [0xff6a6a, 0x6ab0ff, 0xffd54f]
const BALLOONS = {
  shares: [0.2, 0.5, 0.82], art: ['bb', 'bb', '.s', '.s'], ticks: 6, colorsOf: (k) => ({ b: BALLOON_COLORS[k % BALLOON_COLORS.length], s: 0xc8c8c8 }),
}
function balloonStamps(columns, pixels, tick) {
  return risingStamps(columns, pixels, tick, BALLOONS)
}

// Dyngus Day's splashes: a handful of drops thrown across the strip in an arc every
// SPLASH_TICKS, from either side in turn, as buckets are on Easter Monday
const SPLASH_TICKS = 60
const SPLASH_DROPS = [[0, 0], [-2, 1], [-3, -1], [-5, 1]]
function splashStamps(columns, pixels, tick) {
  const span = columns + 6
  const along = Math.floor(((tick % SPLASH_TICKS) * span) / SPLASH_TICKS)
  const fromLeft = Math.floor(tick / SPLASH_TICKS) % 2 === 0
  const x = fromLeft ? along - 3 : columns + 2 - along
  const share = along / span
  const y = Math.round(pixels - 2 - 4 * (pixels - 3) * share * (1 - share))
  return SPLASH_DROPS.map(([dx, dy]) => stamp(x + (fromLeft ? dx : -dx), y + dy, ['d'], { d: S.ink.rain }))
}

// The event's hat on the mon's head: centered over its head's columns, as head gives them
// in the strip, and resting on the highest of its pixels under the hat. pixel is the mon's
// frame pixel at a column and row of its own, drawn from left and top. An event with
// glasses puts them over the eyes eyes() gives in the strip instead, none without them.
export function hatStamps(ms, { pixel, width, height, left, top, head, eyes }) {
  const dress = dressOf(ms)
  if (!dress) return []
  if (dress.glasses) return glassesStamps(eyes() ?? [])
  const hat = dress.hat
  const x = Math.round((head[0] + head[1]) / 2) - left - Math.floor(hat[0].length / 2)
  let rest = height
  for (let px = Math.max(0, x); px < Math.min(width, x + hat[0].length); px++) {
    for (let py = 0; py < rest; py++) if (pixel(px, py) !== null) rest = py
  }
  if (rest === height) return []
  return [stamp(left + x, top + rest - hat.length + 1, hat, dress.hatColors)]
}

// Dark lenses a pixel wider than each eye, [x, y, width, height] in the strip, a glint in
// the corner, and a bridge between neighbors
const GLASSES = { k: 0x1a1a24, h: 0x8a8aa0 }
function glassesStamps(eyes) {
  const sorted = eyes.toSorted((a, b) => a[0] - b[0])
  const lenses = sorted.map(([x, y, w, h]) => stamp(x - 1, y, Array.from({ length: h }, (_, r) => (r === 0 ? 'h' + 'k'.repeat(w + 1) : 'k'.repeat(w + 2))), GLASSES))
  const bridges = sorted.slice(1).flatMap(([x, y], i) => {
    const [px, py, pw] = sorted[i]
    const from = px + pw + 1
    return x - 1 > from ? [stamp(from, Math.min(y, py), ['k'.repeat(x - 1 - from)], GLASSES)] : []
  })
  return [...lenses, ...bridges]
}

// A wild mon's colors as an event shows them: April Fools turns each color's channels
// round, its red, green, and blue taken as green, blue, and red
const swapped = new Map()
export function wildColors(colors, ms) {
  if (!activeEvent(ms)?.swapColors) return colors
  return recolored(colors, (c) => ((c & 0xffff) << 8) | (c >> 16), swapped)
}

// How light a color is, from 0 to 1
export const lightOf = (c) => (((c >> 16) & 0xff) * 299 + ((c >> 8) & 0xff) * 587 + (c & 0xff) * 114) / 255000

// A palette, a list or a map of colors, with each color turned, the rest as it was, kept in
// cache for the next frame
export function recolored(colors, turn, cache) {
  if (!cache.has(colors)) {
    const each = (c) => (typeof c === 'number' && c <= 0xffffff ? turn(c) : c)
    cache.set(colors, Array.isArray(colors) ? colors.map(each) : Object.fromEntries(Object.entries(colors).map(([k, c]) => [k, each(c)])))
  }
  return cache.get(colors)
}
// The same onto a ramp of colors, darkest first, each color as light as it was
export const ramped = (colors, ramp, cache) => recolored(colors, (c) => ramp[Math.min(ramp.length - 1, Math.floor(lightOf(c) * ramp.length))], cache)
