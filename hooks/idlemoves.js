import { dexKey } from './dex.js'
import { stamp } from './art.js'
import { TICK_MS } from './constants.js'
import { S } from './state.js'
import { MON_TYPES } from './types.js'

// Idle moves: now and then, while the mon on show stands idle, a few seconds of a flourish of
// one of its types drawn around it, a mon of two types picking one at random each time: embers
// for a Fire, bubbles rising for a Water, leaves drifting down for a Grass, crackles for an
// Electric, a Ghost fading to half and back, a shimmer ring rising round a Psychic, snowflakes
// for an Ice, a bubble popping for a Poison, a puff of dust for a Rock or a Ground, a feather
// for a Flying, a buzz of dots for a Bug, an aura for a Dragon, a heart or a note for a Normal,
// a Fighting's quick punches, wisps of shadow curling up for a Dark, and a glint for a Steel.
// Calm, they play in Cozy mode and through focus too. Motion.js says when the mon stands idle,
// and scene.js draws the move around it.

// The idle ticks between moves, at random between the two, and how long a move plays
export const IDLE_GAP_TICKS = [60000 / TICK_MS, 120000 / TICK_MS]
export const IDLE_MOVE_TICKS = 3000 / TICK_MS

const nextGap = (rand) => IDLE_GAP_TICKS[0] + Math.floor(rand() * (IDLE_GAP_TICKS[1] - IDLE_GAP_TICKS[0] + 1))

// One tick of the idle moves, idle saying whether the mon stands idle this tick: the gap counts
// down only while it does, and once it runs out a move of one of its types plays; anything else
// it does stops the move. True as a move starts.
export function stepIdleMove(idle, rand = Math.random) {
  if (!idle) {
    S.idleMove = null
    return false
  }
  if (S.idleMove && S.tick - S.idleMove.start < IDLE_MOVE_TICKS) return false
  S.idleMove = null
  S.idleMoveIn ??= nextGap(rand)
  S.idleMoveIn -= 1
  if (S.idleMoveIn > 0) return false
  S.idleMoveIn = nextGap(rand)
  const types = MON_TYPES[dexKey(S.mon)] ?? ['Normal']
  S.idleMove = { type: types[Math.floor(rand() * types.length)], start: S.tick, seed: Math.floor(rand() * 0x7fffffff) }
  return true
}

// The idle move playing now, or null
export const idleMoveNow = () => (S.idleMove && S.tick - S.idleMove.start < IDLE_MOVE_TICKS ? S.idleMove : null)

const ageOf = (move) => S.tick - move.start

// How far a Ghost has faded, 0 in full sight to half gone and back
export const idleFade = (move) => (move.type === 'Ghost' ? 0.5 * Math.sin((Math.PI * ageOf(move)) / IDLE_MOVE_TICKS) : 0)

// A Fighting's punch-shake: a pixel to either side in turn at first, then a pixel forward, the
// way it faces, as each punch lands
const SHAKE_UNTIL = 10
const PUNCHES = [14, 26, 38]
const PUNCH_TICKS = 4
const punching = (age) => PUNCHES.some((at) => age >= at && age < at + PUNCH_TICKS)
export function idleJolt(move, facing) {
  if (move.type !== 'Fighting') return 0
  const age = ageOf(move)
  if (age < SHAKE_UNTIL) return Math.floor(age / 2) % 2 === 0 ? -1 : 1
  return punching(age) ? (facing === 'left' ? -1 : 1) : 0
}

// A number below n from a move's seed and k, the same every tick, for where its pieces start
const roll = (seed, k, n) => (Math.imul(seed ^ Math.imul(k + 1, 0x9e3779b1), 0x85ebca6b) >>> 0) % Math.max(1, n)

// The stamps of count pieces, one every apart ticks, each shown for life ticks, from what at
// gives piece k t ticks into its life
function pieces(age, count, apart, life, at) {
  const out = []
  for (let k = 0; k < count; k++) {
    const t = age - k * apart
    if (t >= 0 && t < life) out.push(...at(k, t))
  }
  return out
}

const EMBER_COLORS = { y: 0xffe066, o: 0xff8c1a, r: 0xd2401a }
const BUBBLE = ['.b.', 'b.b', '.b.']
const POPPED = ['b.b', '...', 'b.b']
const BUBBLE_COLORS = { b: 0x8fd4ff }
const LEAVES = [['.gl', 'gg.'], ['lg.', '.gg']]
const LEAF_COLORS = { g: 0x4caf50, l: 0x9be07a }
const CRACKLES = [['.y', 'yw', 'y.'], ['y.', 'wy', '.y']]
const CRACKLE_COLORS = { y: 0xffe83a, w: 0xfffbe0 }
const RING_COLORS = [{ p: 0xc58cff }, { p: 0xead2ff }]
const FLAKE = ['.w.', 'wcw', '.w.']
const FLAKE_COLORS = { w: 0xe6f6ff, c: 0x8fd0f0 }
const POISON_STAGES = [['p'], ['.p.', 'php', '.p.'], ['.pp.', 'ph.p', 'p..p', '.pp.'], ['p..p', '....', '....', 'p..p']]
const POISON_COLORS = { p: 0xb05cd6, h: 0xe6b8f5 }
const DUSTS = [['.d.', 'ddd'], ['.dd.', 'dddd'], ['d..d', '.dd.']]
const DUST_COLORS = { Ground: { d: 0xc9a46a }, Rock: { d: 0xa39a8e } }
const FEATHERS = [['...ff.', '..ffff', '.ffqf.', '.fqff.', 'fqf...', 'q.....'], ['.ff...', 'ffff..', '.fqff.', '.ffqf.', '...fqf', '.....q']]
const FEATHER_COLORS = { f: 0xbfe0f5, q: 0x5a7a90 }
const BUZZ_COLORS = { d: 0xd8d27a }
const AURA_COLORS = { a: 0x8a6cff, b: 0xc4b2ff }
const HEART = ['h.h', 'hhh', '.h.']
const NOTE = ['.nn', '.n.', 'nn.']
const CHEER_COLORS = { h: 0xff7aa8, n: 0xffd54f }
const IMPACT = ['s.s', '.s.', 's.s']
const IMPACT_COLORS = { s: 0xfff0a0 }
const WISPS = [['ss'], ['.s', 's.'], ['..m', '.s.', 's..'], ['m..', '.m.', '..m']]
const WISP_COLORS = { s: 0x3c2e4a, m: 0x7a5c8a }
const GLINTS = [['w'], ['.w.', 'wsw', '.w.'], ['..w..', '..s..', 'wsssw', '..s..', '..w..']]
const GLINT_COLORS = { w: 0xffffff, s: 0xc8d4e0 }

// A flat ring rx by ry, dotted, the dots moved along by phase, as its half behind a body and
// its half in front, each one row of art per pixel row
const rings = new Map()
function ringRows(rx, ry, phase) {
  const key = rx + ',' + ry + ',' + phase
  if (rings.has(key)) return rings.get(key)
  const blank = () => Array.from({ length: 2 * ry + 1 }, () => Array(2 * rx + 1).fill('.'))
  const [back, front] = [blank(), blank()]
  for (let k = 0; k < 64; k++) {
    const x = Math.round(rx * Math.cos((k * Math.PI) / 32))
    const y = Math.round(ry * Math.sin((k * Math.PI) / 32))
    if ((x + rx + phase) % 3 !== 0) (y < 0 ? back : front)[y + ry][x + rx] = 'p'
  }
  const rows = [back.map((r) => r.join('')), front.map((r) => r.join(''))]
  rings.set(key, rows)
  return rows
}

// The left column of a piece width wide just beside a body, on a side and up to 3 columns out by
// seed and k
const beside = (b, seed, k, width) => ((k + seed) % 2 === 0 ? b.left - width - roll(seed, k, 3) : b.right + 1 + roll(seed, k, 3))

// A puff of dust at both feet, spreading as it fades, twice
const dust = (colors) => (age, b) => ({
  over: pieces(age, 2, 30, 24, (k, t) => {
    const stage = Math.min(DUSTS.length - 1, Math.floor(t / 8))
    const art = DUSTS[stage]
    const y = b.bottom + 1 - art.length
    return [stamp(b.left - art[0].length - stage, y, art, colors), stamp(b.right + 1 + stage, y, art, colors)]
  }),
})

// What each type draws age ticks into its move around a body, its box in strip pixels, seed
// placing its pieces: stamps over the mon, and behind it
const DRAWS = {
  Fire: (age, b, seed) => ({
    over: pieces(age, 6, 7, 24, (k, t) => [
      stamp(beside(b, seed, k, 1) + (Math.floor(t / 4) % 2), b.top + Math.floor(b.h / 3) + roll(seed, k + 8, Math.ceil(b.h / 2)) - Math.floor(t / 3), t < 12 ? ['y', 'o'] : t < 18 ? ['o'] : ['r'], EMBER_COLORS),
    ]),
  }),
  Water: (age, b, seed) => ({
    over: pieces(age, 3, 14, 30, (k, t) => [
      stamp(beside(b, seed, k, BUBBLE[0].length) + (Math.floor(t / 5) % 2), b.top + Math.floor(b.h / 2) + roll(seed, k + 8, Math.ceil(b.h / 3)) - Math.floor(t / 3), t < 6 ? ['b'] : t < 26 ? BUBBLE : POPPED, BUBBLE_COLORS),
    ]),
  }),
  Grass: (age, b, seed) => ({
    over: pieces(age, 2, 22, 38, (k, t) => {
      const sway = Math.floor(t / 6) % 2
      return [stamp(((k + seed) % 2 === 0 ? b.right + 1 : b.left - 3) + sway, b.top - 4 + Math.floor(t / 3), LEAVES[sway], LEAF_COLORS)]
    }),
  }),
  Electric: (age, b, seed) => ({
    over: pieces(age, 4, 14, 10, (k, t) =>
      t % 4 === 3
        ? []
        : [
            stamp(b.left - 3, b.top + roll(seed, k, b.h - 3), CRACKLES[Math.floor(t / 2) % 2], CRACKLE_COLORS),
            stamp(b.right + 2, b.top + roll(seed, k + 8, b.h - 3), CRACKLES[(Math.floor(t / 2) + 1) % 2], CRACKLE_COLORS),
          ],
    ),
  }),
  Psychic: (age, b) => {
    const rx = Math.ceil(b.w / 2) + 2
    const ry = 2
    const [back, front] = ringRows(rx, ry, Math.floor(age / 3) % 3)
    const x = Math.floor((b.left + b.right) / 2) - rx
    const y = b.bottom - Math.round((b.h * age) / IDLE_MOVE_TICKS) - ry
    const colors = RING_COLORS[Math.floor(age / 4) % 2]
    return { over: [stamp(x, y, front, colors)], under: [stamp(x, y, back, colors)] }
  },
  Ice: (age, b, seed) => ({
    over: pieces(age, 3, 12, 36, (k, t) => [stamp(b.left - 2 + roll(seed, k, b.w + 2) + (Math.floor(t / 6) % 2), b.top - 5 + Math.floor(t / 3), FLAKE, FLAKE_COLORS)]),
  }),
  Poison: (age, b, seed) => ({
    over: pieces(age, 2, 28, 30, (k, t) => {
      const art = POISON_STAGES[t < 6 ? 0 : t < 14 ? 1 : t < 24 ? 2 : 3]
      return [stamp((k + seed) % 2 === 0 ? b.right - 1 : b.left - 3, b.top + 2 - Math.floor(t / 6) - art.length, art, POISON_COLORS)]
    }),
  }),
  Ground: dust(DUST_COLORS.Ground),
  Rock: dust(DUST_COLORS.Rock),
  Flying: (age, b, seed) => {
    const sway = Math.floor(age / 8) % 2
    const x = (seed % 2 === 0 ? b.right + 1 : b.left - FEATHERS[0][0].length) + sway
    return { over: [stamp(x, Math.min(b.bottom - 2, b.top - 6 + Math.floor(age / 3)), FEATHERS[sway], FEATHER_COLORS)] }
  },
  Bug: (age, b) => {
    const rx = Math.min(5, Math.ceil(b.w / 2) + 1)
    const dots = [0, 1, 2].map((k) => (age * 0.7 + (k * 2 * Math.PI) / 3) % (2 * Math.PI))
    const at = (a) => stamp(Math.round((b.left + b.right) / 2 + rx * Math.cos(a)), Math.round(b.top - 1 + 2 * Math.sin(a)), ['d'], BUZZ_COLORS)
    return { over: dots.filter((a) => Math.sin(a) >= 0).map(at), under: dots.filter((a) => Math.sin(a) < 0).map(at) }
  },
  Dragon: (age, b) => ({
    over: [0, 1, 2, 3].map((k) => {
      const out = Math.floor((age + k) / 3) % 2
      const x = k % 2 === 0 ? b.left - 2 - out : b.right + 1 + out
      return stamp(x, b.bottom - ((age + k * 5) % (b.h + 4)), ['b', 'a'], AURA_COLORS)
    }),
  }),
  Normal: (age, b, seed) =>
    age >= 48 ? {} : { over: [stamp(b.right + 1 + (Math.floor(age / 8) % 2), Math.max(0, b.top + 2 - Math.floor(age / 6)), seed % 2 === 0 ? HEART : NOTE, CHEER_COLORS)] },
  Fighting: (age, b, seed, facing) =>
    punching(age) ? { over: [stamp(facing === 'left' ? b.left - 4 : b.right + 2, b.top + Math.floor(b.h / 3), IMPACT, IMPACT_COLORS)] } : {},
  Dark: (age, b, seed) => ({
    over: pieces(age, 3, 14, 28, (k, t) => {
      const art = WISPS[Math.min(WISPS.length - 1, Math.floor(t / 7))]
      return [stamp(beside(b, seed, k, 3), b.bottom + 1 - art.length - Math.floor(t / 4), art, WISP_COLORS)]
    }),
  }),
  Steel: (age, b, seed) => ({
    over: pieces(age, 6, 10, 10, (k, t) => {
      const art = GLINTS[t < 2 ? 0 : t < 4 ? 1 : t < 7 ? 2 : 1]
      const half = Math.floor(art.length / 2)
      return [stamp(b.left + roll(seed, k, b.w) - half, b.top + roll(seed, k + 8, Math.ceil(b.h / 2)) - half, art, GLINT_COLORS)]
    }),
  }),
}

// What an idle move draws this tick around a body, its box { left, right, top, bottom } in
// strip pixels, the mon facing facing: { over, under }, stamps in front of the mon and behind it
export function idleStamps(move, body, facing) {
  const box = { ...body, w: body.right - body.left + 1, h: body.bottom - body.top + 1 }
  const drawn = DRAWS[move.type]?.(ageOf(move), box, move.seed, facing) ?? {}
  return { over: drawn.over ?? [], under: drawn.under ?? [] }
}
