// The dojo by the gym, seen from the front as the garden is: the gym with its sign, a sandbag on a
// post, and the sand field, under the sky of the hour; and the training partner sparring with its
// trainee on the field, through a round of beats picked anew each minute, each with its own sparks,
// dust, and sweat
import { stamp } from './art.js'
import { block, kept, lift, lightSvg, ROOM_SIZE, shrunk, SKIES } from './rooms.js'
import { stampsPaths, stampsSvg } from './svg.js'

export const DOJO_SIZE = ROOM_SIZE
const [W, H] = DOJO_SIZE

const INKS = {
  k: 0x26262e, w: 0xf4f6f8, x: 0xdde4ec, X: 0xb8c4d0, r: 0xd8503a, R: 0xa83a28, d: 0x4a5a72, D: 0x34405a,
  y: 0xffd54f, b: 0x8a5a2a, s: 0xc0392b, S: 0x8e2a20, g: 0x7cc45a, h: 0x6aa84f, H: 0x5a9a44, t: 0xe0c48a, T: 0xc8a86a,
}
const WINDOW_INKS = { day: 0x9ad4f0, dawn: 0xf8d8b0, dusk: 0xf0c890, night: 0xffe08a }
const BALL = ['..kkkk..', '.krrrrk.', 'krrrrrrk', 'kkkwwkkk', 'kwwkkwwk', '.kwwwwk.', '..kkkk..']
const LETTERS = {
  G: ['kkkk.', 'k....', 'k.kkk', 'k...k', 'kkkkk'],
  Y: ['k...k', '.k.k.', '..k..', '..k..', '..k..'],
  M: ['k...k', 'kk.kk', 'k.k.k', 'k...k', 'k...k'],
}
const SIGN = [
  'k'.repeat(21),
  'k' + 'y'.repeat(19) + 'k',
  ...[0, 1, 2, 3, 4].map((row) => 'ky' + ['G', 'Y', 'M'].map((letter) => LETTERS[letter][row].replaceAll('.', 'y')).join('y') + 'yk'),
  'k' + 'y'.repeat(19) + 'k',
  'k'.repeat(21),
]
const BAG = ['..bb..', '..bb..', '.kkkk.', 'kssssk', 'ksSSsk', 'kssssk', 'ksSSsk', 'kssssk', '.kkkk.']
const STARS = [[12, 3], [30, 8], [47, 2], [88, 3], [104, 9], [121, 4], [140, 7], [153, 2], [78, 10], [133, 12]]
const box = (x, y, w, h, ink) => stamp(x, y, block(w, h, ink), INKS)
const framed = (x, y, w, h, ink) => [box(x, y, w, h, 'k'), box(x + 1, y + 1, w - 2, h - 2, ink)]

// The gym and its field under the sky, stamps drawn in order, the last on top
function backStamps(sky) {
  const [high, low] = SKIES[sky]
  return [
    stamp(0, 0, block(W, 14, 'a'), { a: high }),
    stamp(0, 14, block(W, 16, 'a'), { a: low }),
    ...(sky === 'night' ? STARS.map(([x, y]) => stamp(x, y, ['w'], INKS)) : []),
    box(0, 22, W, 10, 'h'),
    box(100, 18, 30, 14, 'H'),
    box(128, 16, 32, 16, 'H'),
    box(0, 30, W, 66, 'g'),
    ...framed(78, 57, 82, 36, 't'),
    box(79, 58, 80, 1, 'T'),
    // The gym: its walls, the shade at their foot, the roof, its Poké Ball, the sign, the door, and
    // the windows, lit warm by night
    ...framed(4, 18, 62, 44, 'x'),
    box(5, 50, 60, 11, 'X'),
    ...framed(2, 10, 66, 8, 'r'),
    box(3, 15, 64, 2, 'R'),
    stamp(31, 3, BALL, INKS),
    stamp(25, 23, SIGN, INKS),
    ...framed(25, 36, 20, 26, 'd'),
    box(34, 37, 2, 25, 'D'),
    ...windowStamps(sky),
    // The sandbag on its post, by the field
    box(68, 40, 9, 2, 'b'),
    box(75, 40, 2, 32, 'b'),
    stamp(68, 42, BAG, INKS),
  ]
}
const backs = new Map()
const EMPTY = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"></svg>`
// The windows, lit by night over the dark the light lays on the rest, as the garden's lantern is
const windowStamps = (sky) => [8, 50].map((x) => stamp(x, 32, block(12, 9, 'a'), { a: WINDOW_INKS[sky] }))
const glows = new Map()
export function dojoRoom(sky) {
  const back = kept(backs, sky, () => stampsSvg([...backStamps(sky)].reverse(), W, H))
  return { back, front: EMPTY, light: lightSvg(sky), glow: sky === 'night' ? kept(glows, sky, () => stampsSvg(windowStamps(sky), W, H)) : null }
}

// The round: BEATS beats of BEAT_STEPS steps each, STEP_S seconds a step, the partner on the left
// facing its trainee on the right, their feet on the field; a trainee drawn up to TRAINEE_MOST pixels,
// so the biggest kinds aren't halved, moved left as far as it needs to fit, and the partner with it
const BEAT_STEPS = 8
const BEATS = 6
const STEPS = BEAT_STEPS * BEATS
const STEP_S = 0.25
export const ROUND_S = STEPS * STEP_S
const PARTNER_MOST = 32
const TRAINEE_MOST = 48
const FEET = 88
const PARTNER_X = 104
const TRAINEE_X = 142
const GAP = 4
// The farthest right a beat moves the trainee, kept inside the picture
const TRAINEE_REACH = 3

const SPARK_INKS = { y: 0xffd54f, Y: 0xffb300, w: 0xfffbe8, o: 0xff8a3d, O: 0xe8562a, u: 0xd8d0c0, U: 0xb0a898, l: 0xffffff, c: 0x6ec6ff, p: 0xf06292 }
const BIG_STAR = ['y...y...y', '.y..y..y.', '..yyYyy..', '..yYwYy..', 'yyYwwwYyy', '..yYwYy..', '..yyYyy..', '.y..y..y.', 'y...y...y']
const SMALL_STAR = ['..y..', '.yYy.', 'yYwYy', '.yYy.', '..y..']
const SPARKS = ['O..o..O', '.o.O.o.', '..oOo..', 'oOOwOOo', '..oOo..', '.o.O.o.', 'O..o..O']
const DUST = ['..uu..uu.', '.uUuuuUuu', 'uuUuuUuUu', '.uu.uuu..']
const SPEED = ['llll....', '...lllll', 'llllll..', '..llllll', 'lllll...']
const SWEAT = ['.c.', 'ccc', 'ccc', '.c.']
const HEART = ['.pp.pp.', 'ppppppp', 'ppppppp', '.ppppp.', '..ppp..', '...p...']
const SHIELD = ['.ll', 'l..', 'l..', 'l..', 'l..', 'l..', 'l..', 'l..', '.ll']

// The stage two mons of these sizes, [tall, wide] each, spar on: where each stands, the trainee as
// far right as fits, its beats' steps right too, the partner GAP short of it at most
function stageOf(partner, trainee) {
  const tx = Math.min(TRAINEE_X, W - 2 - TRAINEE_REACH - Math.ceil(trainee[1] / 2))
  const px = Math.min(PARTNER_X, tx - Math.ceil(trainee[1] / 2) - Math.ceil(partner[1] / 2) - GAP)
  return { partner, trainee, px, tx }
}
// Where the two meet, between the partner's right edge and the trainee's left, a particle of width
// wide centred there; how high the trainee's top is, and its middle
const contact = (stage, wide) => Math.round((stage.px + stage.partner[1] / 2 + stage.tx - stage.trainee[1] / 2) / 2 - wide / 2)
const topOf = (stage) => FEET - stage.trainee[0]
const middleOf = (stage) => FEET - Math.round(stage.trainee[0] / 2)

// Each beat, step by step from 0 to BEAT_STEPS - 1: how far the partner and its trainee move, and the
// particles shown, each { rows, at: [x, y], from, to, fall } over its steps, falling a pixel a step
// when it falls, on the stage given
const BEAT_MOVES = {
  jab: (stage) => ({
    partner: (i) => [i === 2 || i === 3 ? 5 : 0, 0],
    trainee: (i) => [i === 3 || i === 4 ? 2 : 0, 0],
    particles: [{ rows: BIG_STAR, at: [contact(stage, 9), Math.min(middleOf(stage) - 5, FEET - 10)], from: 2, to: 3 }],
  }),
  kick: (stage) => ({
    partner: (i) => [i >= 2 && i <= 4 ? 4 : 0, i === 1 || i === 2 ? -3 : 0],
    trainee: (i) => [i === 4 || i === 5 ? 3 : 0, 0],
    particles: [{ rows: SPARKS, at: [contact(stage, 7) + 2, FEET - 14], from: 3, to: 4 }, { rows: DUST, at: [stage.px - 5, FEET - 4], from: 4, to: 5 }],
  }),
  dodge: (stage) => ({
    partner: (i) => [i >= 2 && i <= 4 ? 6 : 0, 0],
    trainee: (i) => [0, i >= 2 && i <= 4 ? -6 : 0],
    particles: [
      { rows: SPEED, at: [stage.px - Math.round(stage.partner[1] / 2) - 3, FEET - Math.round(stage.partner[0] / 2) - 2], from: 2, to: 4 },
      { rows: DUST, at: [stage.tx - 4, FEET - 4], from: 5, to: 6 },
    ],
  }),
  counter: (stage) => ({
    partner: (i) => [i === 3 || i === 4 ? -2 : 0, 0],
    trainee: (i) => [i === 2 || i === 3 ? -5 : 0, 0],
    particles: [{ rows: SMALL_STAR, at: [contact(stage, 5) - 4, Math.min(FEET - Math.round(stage.partner[0] / 2) - 2, FEET - 7)], from: 2, to: 3 }],
  }),
  // Three stars down the trainee, spread over its height and kept above its feet
  flurry: (stage) => ({
    partner: (i) => [i >= 1 && i <= 6 ? (i % 2 === 1 ? 4 : 2) : 0, 0],
    trainee: (i) => [i >= 2 && i <= 6 ? 1 : 0, 0],
    particles: [1, 3, 5].map((step, k) => ({ rows: SMALL_STAR, at: [contact(stage, 5) + 2 * k - 1, Math.min(topOf(stage) + Math.round(((k + 1) * stage.trainee[0]) / 4) - 2, FEET - 6)], from: step, to: step + 1 })),
  }),
  block: (stage) => ({
    partner: (i) => [i === 2 || i === 3 ? 5 : 0, 0],
    trainee: () => [0, 0],
    particles: [{ rows: SHIELD, at: [stage.tx - Math.round(stage.trainee[1] / 2) - 3, Math.min(middleOf(stage) - 5, FEET - 9)], from: 2, to: 4 }],
  }),
  breather: (stage) => ({
    partner: (i) => [0, i % 4 === 1 ? 1 : 0],
    trainee: (i) => [0, i % 4 === 3 ? 1 : 0],
    particles: [
      { rows: SWEAT, at: [Math.min(stage.tx + Math.round(stage.trainee[1] / 2) - 2, W - SWEAT[0].length), topOf(stage) + 2], from: 1, to: 5, fall: true },
      { rows: SWEAT, at: [stage.px - Math.round(stage.partner[1] / 2), FEET - stage.partner[0] + 4], from: 3, to: 6, fall: true },
    ],
  }),
}
// A heart over them both on a breather, for a partner with the friendly knack
const heartOf = (stage) => ({ rows: HEART, at: [contact(stage, 7), Math.max(1, Math.min(FEET - stage.partner[0], topOf(stage)) - 4)], from: 2, to: 6 })

// The round's beats, picked from one seed by a small generator so a minute's round is the same in
// every session drawing it: never two breathers in a row, nor a breather first. The seed is mixed
// first, as minutes one apart would otherwise open alike for hours.
function mixed(seed) {
  let h = seed >>> 0
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b)
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
  return (h ^ (h >>> 16)) >>> 0
}
export function roundOf(seed) {
  let state = mixed(seed) || 1
  const next = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 2 ** 32
  }
  const kinds = Object.keys(BEAT_MOVES)
  const beats = []
  while (beats.length < BEATS) {
    const kind = kinds[Math.floor(next() * kinds.length)]
    if (kind === 'breather' && (beats.length === 0 || beats.at(-1) === 'breather')) continue
    beats.push(kind)
  }
  return beats
}

// A mon's frame as drawn here: shrunk to most, cropped to the pixels it shows, flipped to face right
// when asked; and its size, [tall, wide]
function monRows(name, variant, { flip, most }) {
  const { rows, colors } = shrunk(name, variant, most)
  const shown = rows.slice(0, rows.length - lift(rows))
  const columns = shown.flatMap((row) => [...row].flatMap((ink, x) => (ink === '.' ? [] : [x])))
  const [left, right] = [Math.min(...columns), Math.max(...columns)]
  const cropped = shown.map((row) => row.slice(left, right + 1))
  return { rows: flip ? cropped.map((row) => [...row].reverse().join('')) : cropped, colors }
}
const sizeOf = (rows) => [rows.length, rows[0].length]
const smilMoves = (steps, begin) => `<animateTransform attributeName="transform" type="translate" values="${steps.map(([x, y]) => x + ' ' + y).join(';')}" dur="${ROUND_S}s" begin="${begin}s" calcMode="discrete" repeatCount="indefinite"/>`
const smilShown = (shown, begin) => `<animate attributeName="opacity" values="${shown.map((on) => (on ? 1 : 0)).join(';')}" dur="${ROUND_S}s" begin="${begin}s" calcMode="discrete" repeatCount="indefinite"/>`
const paths = (stamps) => stampsPaths([...stamps].reverse(), W, H)

// The partner and its trainee sparring through the round the seed picks, as { name, variant } each,
// the friendly knack's hearts with { friendly }, begun begin seconds into the round
export function sparringSvg({ partner, trainee, friendly = false, seed }, begin = 0) {
  const left = monRows(partner.name, partner.variant, { flip: true, most: PARTNER_MOST })
  const right = monRows(trainee.name, trainee.variant, { flip: false, most: TRAINEE_MOST })
  const stage = stageOf(sizeOf(left.rows), sizeOf(right.rows))
  const beats = roundOf(seed).map((kind) => ({ kind, ...BEAT_MOVES[kind](stage) }))
  const along = (pick) => Array.from({ length: STEPS }, (_, i) => pick(beats[Math.floor(i / BEAT_STEPS)], i % BEAT_STEPS))
  const mon = (rows, x, steps) => `<g>${smilMoves(steps, begin)}${paths([stamp(x - Math.floor(rows.rows[0].length / 2), FEET - rows.rows.length, rows.rows, rows.colors)])}</g>`
  const particles = beats.flatMap((beat, b) => [...beat.particles, ...(friendly && beat.kind === 'breather' ? [heartOf(stage)] : [])].map((particle) => ({ ...particle, beat: b })))
  const drawn = particles.map(({ rows, at, from, to, fall, beat }) => {
    const shown = Array.from({ length: STEPS }, (_, i) => Math.floor(i / BEAT_STEPS) === beat && i % BEAT_STEPS >= from && i % BEAT_STEPS <= to)
    const falls = fall ? `<g>${smilMoves(Array.from({ length: STEPS }, (_, i) => [0, Math.max(0, (i % BEAT_STEPS) - from)]), begin)}` : '<g>'
    return `<g opacity="0">${smilShown(shown, begin)}${falls}${paths([stamp(at[0], at[1], rows, SPARK_INKS)])}</g></g>`
  })
  const body = mon(left, stage.px, along((beat, i) => beat.partner(i))) + mon(right, stage.tx, along((beat, i) => beat.trainee(i))) + drawn.join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges">${body}</svg>`
}
