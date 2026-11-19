// A Psychic mon's teleport: a ring of light over it that sinks to its feet, all of it above the
// ring gone and all below still there, till nothing is left, or, as it comes, rising from its
// feet to show it from the ground up. Only drawn: what comes and goes, and when, is the caller's.

import { dexKey } from './dex.js'
import { MON_TYPES } from './types.js'

// How long the ring takes to pass over the mon, about a second and a quarter
export const TELEPORT_TICKS = 25
const RING = 0xff6ad5
const RING_LIGHT = 0xffd6f4

// Whether a mon teleports, as every Psychic type does
export const teleports = (mon) => Boolean(MON_TYPES[dexKey(mon)]?.includes('Psychic'))

// The pixel row of the ring over a body { left, right, top, bottom } of strip pixels, done from
// 0 to 1: going, from just over its head down past its feet; coming, from its feet up
export const ringRow = (body, done, coming = false) => {
  const span = body.bottom - body.top + 2
  const f = coming ? 1 - done : done
  return Math.round(body.top - 1 + span * f)
}

// A body's pixels as the ring at row y has them, the ring itself drawn over them: a flat
// ellipse a pixel wider than the body each side, lighter on its near half
export function teleported(pixel, body, y) {
  const cx = (body.left + body.right) / 2
  const a = (body.right - body.left) / 2 + 1.5
  const b = 1.5
  return (x, py) => {
    const dx = (x - cx) / a
    if (Math.abs(dx) <= 1) {
      const dy = Math.round(b * Math.sqrt(1 - dx * dx))
      if (py === y + dy) return RING_LIGHT
      if (py === y - dy) return RING
    }
    return py < y ? null : pixel(x, py)
  }
}
