import { stamp } from './art.js'
import { lightOf } from './festive.js'
import { SPRITES } from './frames.js'
import { COLORS } from './sprites.js'
import { stampsSvg } from './svg.js'

// Tracey's pencil sketches, from 1.5.3: a mon's sprite drawn as a pencil would, its outline hard,
// its darker parts hatched, its lighter ones left as the paper; and each on a card of paper for his
// sketchbook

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

// A mon's sketch as rows in SKETCH_INKS' letters, its idle frame's outline a hard line, kept once made
const sketches = new Map()
export function sketchRows(name) {
  if (!sketches.has(name)) {
    const rows = SPRITES[name].variants.default.idle[0].rows
    const colors = COLORS[name].default
    const filled = (x, y) => rows[y] !== undefined && x >= 0 && x < rows[y].length && rows[y][x] !== '.'
    const edge = (x, y) => !filled(x - 1, y) || !filled(x + 1, y) || !filled(x, y - 1) || !filled(x, y + 1)
    sketches.set(name, rows.map((row, y) => [...row].map((ink, x) => (ink === '.' ? '.' : edge(x, y) ? 'L' : pencil(lightOf(colors[ink] ?? 0), x, y))).join('')))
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
