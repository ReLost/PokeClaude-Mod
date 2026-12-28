import { stamp, stampPixel } from './art.js'
import { lightOf } from './festive.js'
import { SPRITES } from './frames.js'
import { leaderStamp } from './gym-art.js'
import { COLORS } from './sprites.js'
import { stampsSvg } from './svg.js'

// Tracey's pencil sketches, from 1.5.3: a mon's sprite drawn as a pencil would, its outline hard,
// its darker parts hatched, its lighter ones left as the paper; and each on a card of paper for his
// sketchbook. From 1.6.2 also a scene of each of the Orange Crew's trials won.

export const PAPER = 0xf3ead6
export const SKETCH_INKS = { L: 0x4a3c30, M: 0x8a7864, S: 0xc4b49a, P: PAPER }

// The pencil a pixel takes by how light it is and where it falls: the darkest a hard line, the
// darker ones hatched, the lighter ones lightly, the lightest the paper
function pencil(light, x, y) {
  if (light < 0.25) return 'L'
  if (light < 0.5) return (x + y) % 2 === 0 ? 'M' : 'S'
  if (light < 0.75) return (x + y) % 3 === 0 ? 'S' : 'P'
  return 'P'
}

// A picture in pencil as rows in SKETCH_INKS' letters, pixelAt giving a pixel's { color, edge }, or null
// for an empty one: its edges the ink given, or a hard line, the rest by the pencil
const inPencil = (pixelAt, width, height) =>
  Array.from({ length: height }, (_, y) =>
    Array.from({ length: width }, (_, x) => {
      const pixel = pixelAt(x, y)
      return pixel === null ? '.' : (pixel.edge ?? pencil(lightOf(pixel.color), x, y))
    }).join(''),
  )

// A mon's sketch, its idle frame's outline a hard line, kept once made
const sketches = new Map()
export function sketchRows(name) {
  if (!sketches.has(name)) {
    const rows = SPRITES[name].variants.default.idle[0].rows
    const colors = COLORS[name].default
    const filled = (x, y) => rows[y] !== undefined && x >= 0 && x < rows[y].length && rows[y][x] !== '.'
    const edge = (x, y) => !filled(x - 1, y) || !filled(x + 1, y) || !filled(x, y - 1) || !filled(x, y + 1)
    sketches.set(name, inPencil((x, y) => (filled(x, y) ? { color: colors[rows[y][x]] ?? 0, edge: edge(x, y) ? 'L' : null } : null), rows[0].length, rows.length))
  }
  return sketches.get(name)
}

// A sketch on its card of paper, the card's size in pixels, kept once made
const CARD_EDGE = 2
const cards = new Map()
export function sketchCard(name) {
  if (!cards.has(name)) {
    const { width, height } = SPRITES[name]
    const size = [width + CARD_EDGE * 2, height + CARD_EDGE * 2]
    const paper = Array.from({ length: size[1] }, () => 'P'.repeat(size[0]))
    cards.set(name, { svg: stampsSvg([stamp(CARD_EDGE, CARD_EDGE, sketchRows(name), SKETCH_INKS), stamp(0, 0, paper, SKETCH_INKS)], ...size), size })
  }
  return cards.get(name)
}

// The scenes of the Orange Crew's trials, each a card as big, a few stamps over one another, the first
// in front: the mon that won on the left, the leader on the right, and between them what the trial was
const SCENE_SIZE = [76, 48]
const GROUND = 43
const LINE = { L: 0x000000, w: 0xffffff, m: 0x909090 }
const ground = stamp(2, GROUND + 1, ['L'.repeat(16) + '.' + 'L'.repeat(18) + '.' + 'L'.repeat(16) + '.' + 'L'.repeat(18)], LINE)
const sea = stamp(0, GROUND + 1, ['..LLLL.', 'LL....L'].map((row) => row.repeat(11).slice(0, SCENE_SIZE[0])), LINE)
const BUOY = ['.L.', 'LwL', '.L.', 'LLL']
const CUP = [
  '..LLLLLLLLLLL..', 'LLLwwwwwwwwwLLL', 'L.LwwwwwwwwmL.L', 'L.LwwwwwwwwmL.L', '.LLwwwwwwwmmLL.', '...LwwwwwwmL...', '....LwwwwmL....',
  '.....LwwmL.....', '......LmL......', '......LmL......', '.....LwwmL.....', '....LwwwwmL....', '...LLLLLLLLL...',
]
const PEAK = Array.from({ length: 36 }, (_, y) => '.'.repeat(18 - Math.floor(y / 2)) + (y < 9 ? 'w' : 'm').repeat(Math.floor(y / 2) * 2 + 1) + '.'.repeat(18 - Math.floor(y / 2)))
const sled = (x, width) => stamp(x, GROUND, ['L'.repeat(width), '.L' + '.'.repeat(width - 4) + 'L.'], LINE)
const monStamp = (name, x, bottom) => (Object.hasOwn(SPRITES, name) ? [stamp(x, bottom - SPRITES[name].height, SPRITES[name].variants.default.idle[0].rows, COLORS[name].default)] : [])
const LAPRAS_ROWS = 18
const SCENES = {
  cissy: ({ mon }) => [...monStamp(mon, 2, GROUND), ...[0, 1, 2].map((k) => stamp(47 + k * 5, 24 + (k % 2) * 4, BUOY, LINE)), sea],
  danny: ({ mon, raced }) => [...monStamp(mon, 3, GROUND), ...(raced ? [sled(1, 28), sled(55, 20)] : []), stamp(25, GROUND - PEAK.length + 1, PEAK, LINE), ground],
  rudy: ({ mon }) => [...monStamp(mon, 10, 32), ...monStamp('lapras', 7, 26 + SPRITES.lapras.height).map((one) => ({ ...one, rows: one.rows.slice(0, LAPRAS_ROWS) })), sea],
  luana: ({ mon, buddy }) => [...monStamp(mon, 1, GROUND), ...(buddy ? monStamp(buddy, 27, GROUND) : []), ground],
  drake: ({ mon }) => [...monStamp(mon, 2, GROUND), stamp(40, 25, CUP, LINE), ground],
}
// A trial's scene sketched, { key, mon, buddy, raced }: its leader, the mon that won it, at Luana's the
// buddy beside it, and whether Danny's race was run. A leader, small, has a softer outline, so the face
// shows. Kept once made.
const LEADER_AT = [62, GROUND - 17]
const scenes = new Map()
export function trialCard(trial) {
  const id = [trial.key, trial.mon, trial.buddy, trial.raced].join(' ')
  if (!scenes.has(id)) {
    const layers = [leaderStamp(trial.key, false, ...LEADER_AT), ...SCENES[trial.key](trial)]
    const topAt = (x, y) => layers.findIndex((layer) => stampPixel(layer, x, y) !== null)
    const pixelAt = (x, y) => {
      const top = topAt(x, y)
      if (top < 0) return null
      const color = stampPixel(layers[top], x, y)
      const edge = [[-1, 0], [1, 0], [0, -1], [0, 1]].some(([dx, dy]) => topAt(x + dx, y + dy) !== top)
      return { color, edge: !edge ? null : top === 0 && lightOf(color) >= 0.25 ? 'M' : 'L' }
    }
    const paper = Array.from({ length: SCENE_SIZE[1] }, () => 'P'.repeat(SCENE_SIZE[0]))
    scenes.set(id, { svg: stampsSvg([stamp(0, 0, inPencil(pixelAt, ...SCENE_SIZE), SKETCH_INKS), stamp(0, 0, paper, SKETCH_INKS)], ...SCENE_SIZE), size: SCENE_SIZE })
  }
  return scenes.get(id)
}
