import { recolored } from './festive.js'

// The Crystal Onix's glass, from 1.5.2: each of a sprite's colors turned to a pale blue as light
// as it was, the darkest the glass's edge, and a glint sweeping across it now and then

// The glass's blues, darkest first, its two darkest its edge
const GLASS = [0x2c5c7c, 0x3a7ea4, 0x5a9cbc, 0x7cc0dc, 0x94d4ec, 0xa8e4f4, 0xd8f6fc, 0xffffff]
const EDGE = GLASS.slice(0, 2)
const GLINT = 0xffffff
// How light a color is, from 0 to 1
const lightOf = (c) => (((c >> 16) & 0xff) * 299 + ((c >> 8) & 0xff) * 587 + (c & 0xff) * 114) / 255000
const glassed = new WeakMap()
export const glassColors = (colors) => recolored(colors, (c) => GLASS[Math.min(GLASS.length - 1, Math.floor(lightOf(c) * GLASS.length))], glassed)

// A glass pixel as drawn at x, y of its sprite on a tick: lit as the glint's two-pixel diagonal
// sweeps over it, a step a tick, once every SWEEP_EVERY ticks, its edge never
const SWEEP_EVERY = 120
const GLINT_WIDTH = 2
export function glinted(ink, x, y, tick) {
  const behind = (tick % SWEEP_EVERY) - (x + y)
  return ink !== null && !EDGE.includes(ink) && behind >= 0 && behind < GLINT_WIDTH ? GLINT : ink
}
