// A legendary mon's coming, as the scene shows it: a flash to white over the whole scene, a
// shake, and sparkles in the legend's color twinkling round it a while after

import { stamp } from './art.js'
import { LEGEND_COLORS } from './map-art.js'
import { S } from './state.js'

const FLASH_TICKS = 6
const SHAKE_TICKS = 12
const SPARKLE_TICKS = 40
const STAR = ['.s.', 'sws', '.s.']
const WHITE = 0xffffff

// The ticks since the wild legend came, or null with none come
export const legendSince = () => (Number.isInteger(S.wild?.legendAt) ? S.tick - S.wild.legendAt : null)
const within = (since, ticks) => since !== null && since >= 0 && since < ticks

// How far to white the scene is mixed: most as it comes, none once the flash is over
export const legendFlash = (since) => (within(since, FLASH_TICKS) ? 0.85 * (1 - since / FLASH_TICKS) : 0)

// The scene's shake, a column either way every other tick
export const legendShake = (since) => (within(since, SHAKE_TICKS) ? [Math.floor(since / 2) % 2 === 0 ? -1 : 1, 0] : [0, 0])

// Sparkles round the legend's box in its color, half of them lit at a time
export function legendSparkles(since, mon, body) {
  if (!within(since, SPARKLE_TICKS) || !body) return []
  const colors = { s: parseInt((LEGEND_COLORS[mon] ?? '#ffffff').slice(1), 16), w: WHITE }
  const middle = Math.round((body.left + body.right) / 2)
  const spots = [[body.left - 4, body.top], [body.right + 2, body.top + 2], [body.left - 3, body.bottom - 3], [body.right + 1, body.bottom - 4], [middle - 1, body.top - 4]]
  return spots.filter((_, i) => (i + Math.floor(since / 3)) % 2 === 0).map(([x, y]) => stamp(x, Math.max(0, y), STAR, colors))
}
