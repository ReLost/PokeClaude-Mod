// The couriers in your room as drawn: their perch by the bed's foot, a mailbox on its post,
// its flag up as one brought something today, and the one flying, sitting on its perch, off out of
// the window, and back with a letter it posts, in a loop of its own over the room's picture, as the
// Ruins' helpers move over theirs.
import { stamp } from './art.js'
import { lift, ROOM_SIZE, shrunk } from './rooms.js'
import { stampsPaths } from './svg.js'

const [W, H] = ROOM_SIZE
const INKS = { r: 0xc04848, R: 0x902c2c, T: 0xa0703a, t: 0x7a522a, b: 0x3a2412, w: 0xf4f4f4, g: 0xb8b8c8 }
// The perch, its bar where the courier's feet stand, and the mailbox on its post, its slot where a
// letter goes in
const PERCH = ['ttTTTTTTTTTTtt', 'tttttttttttttt', ...Array.from({ length: 17 }, () => '......Tt......'), '...TTTTTTTT...', '..tttttttttt..']
const PERCH_AT = [140, 75]
const FEET = [147, 75]
const BOX = ['.rrrrrr.', 'rrrrrrrr', 'RRRRRRRR', 'TTTTTTTT', 'TbbbbbbT', 'TTTTTTTT', 'TTTTTTTT', 'TTTTTTTT', 'tttttttt']
const BOX_AT = [148, 81]
const SLOT = [150, 83]
const FLAG = ['rrr', '.rr', '..t', '..t', '..t', '..t']
const LETTER = ['wwwww', 'wgwgw', 'wwgww', 'wwwww']
// The window it flies out of and back in at, as room-art.js has it
const OUT = [54, 16]

// The perch and the mailbox on its right, its flag up or not, as the room's front draws them
export const perchStamps = (flag) => [stamp(...PERCH_AT, PERCH, INKS), stamp(...BOX_AT, BOX, INKS), ...(flag ? [stamp(BOX_AT[0] + BOX[0].length - 2, BOX_AT[1] - 3, FLAG, INKS)] : [])]

// The loop, in quarter-second steps: on its perch, bobbing; out through the window; away; back with
// a letter; the letter posted; on its perch again
const LOOP_S = 24
const STEPS = 96
const LETTER_HOME = [FEET[0] - 2, FEET[1] + 1]
const toward = (from, to, k) => [Math.round(from[0] + (to[0] - from[0]) * k), Math.round(from[1] + (to[1] - from[1]) * k)]
const flapped = (at, i) => [at[0] - FEET[0], at[1] - FEET[1] + (i % 2 ? -1 : 0)]
function stepAt(i) {
  if (i < 40) return { bird: [0, i % 8 < 4 ? 0 : -1], letter: null }
  if (i < 48) return { bird: flapped(toward(FEET, OUT, (i - 40) / 7), i), letter: null }
  if (i < 72) return { bird: null, letter: null }
  if (i < 80) {
    const at = toward(OUT, FEET, (i - 72) / 7)
    return { bird: flapped(at, i), letter: [at[0] - 2, at[1] + 1] }
  }
  if (i < 88) return { bird: [0, 0], letter: toward(LETTER_HOME, SLOT, (i - 80) / 7) }
  return { bird: [0, i % 8 < 4 ? 0 : -1], letter: null }
}
const STEPPED = Array.from({ length: STEPS }, (_, i) => stepAt(i))
const moves = (list, begin) => `<animateTransform attributeName="transform" type="translate" values="${list.map(([x, y]) => x + ' ' + y).join(';')}" dur="${LOOP_S}s" begin="${begin}s" calcMode="discrete" repeatCount="indefinite"/>`
const shown = (list, begin) => `<animate attributeName="opacity" values="${list.map((on) => (on ? 1 : 0)).join(';')}" dur="${LOOP_S}s" begin="${begin}s" calcMode="discrete" repeatCount="indefinite"/>`

// The one flying as it sits on its perch: its picture, and where it stands, kept within the room, a
// wide one short of the right wall
function seated(mon) {
  const { rows, colors } = shrunk(mon, 'default', 32)
  const height = rows.length - lift(rows)
  return { rows, colors, height, left: Math.min(FEET[0] - Math.floor(rows[0].length / 2), W - rows[0].length), top: FEET[1] - height + 1 }
}

// What a click on the perch lands on, as [x, y, width, height]: the perch and the mailbox, and the
// one flying sitting on it, as far as it's drawn
export function perchBoxes(mon) {
  const perch = [PERCH_AT[0], PERCH_AT[1], BOX_AT[0] + BOX[0].length - PERCH_AT[0], PERCH.length]
  if (!mon) return [perch]
  const { rows, height, left, top } = seated(mon)
  const inked = rows.filter((row) => /[^.]/.test(row))
  const first = rows.findIndex((row) => /[^.]/.test(row))
  const from = Math.min(...inked.map((row) => row.search(/[^.]/)))
  const to = Math.max(...inked.map((row) => row.length - [...row].reverse().join('').search(/[^.]/)))
  return [perch, [left + from, top + first, to - from, height - first]]
}

// The one flying as an SVG over the whole room, its loop begun where now has it, a tall one at the
// window short of the top
export function courierSvg(mon, nowS) {
  const begin = -(nowS % LOOP_S).toFixed(2)
  const { rows, colors, left, top } = seated(mon)
  const bird = stampsPaths([stamp(left, top, rows, colors)], W, H)
  const letter = stampsPaths([stamp(...LETTER_HOME, LETTER, INKS)], W, H)
  const birdPart = `<g opacity="0">${shown(STEPPED.map((s) => s.bird), begin)}<g>${moves(STEPPED.map((s) => (s.bird ? [s.bird[0], Math.max(s.bird[1], -top)] : [0, 0])), begin)}${bird}</g></g>`
  const letterPart = `<g opacity="0">${shown(STEPPED.map((s) => s.letter), begin)}<g>${moves(STEPPED.map((s) => (s.letter ? [s.letter[0] - LETTER_HOME[0], s.letter[1] - LETTER_HOME[1]] : [0, 0])), begin)}${letter}</g></g>`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges">${birdPart}${letterPart}</svg>`
}
