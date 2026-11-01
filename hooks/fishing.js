// Fishing: on a day at a place with water to fish, Claude's tool calls running FISH_TICKS or
// longer cast a line, its bobber floating on the band, and as the calls end something may
// bite, as play/fishing.js has it.

import { stamp } from './art.js'
import { TICK_MS } from './constants.js'
import { placeNow } from './routes.js'
import { S } from './state.js'
import { isAsleep, isDown, isTuckedIn } from './status.js'

const FISH_TICKS = 60000 / TICK_MS
// The least time between two bites
export const FISH_GAP_MS = 10 * 60 * 1000

// A tool call starting casts the line, unless one already did
export function castLine() {
  S.fishFrom ??= S.tick
}

// A line out long enough at a place to fish, with no wild mon on the scene nor one on its
// way, the mon awake and up, and the last bite long enough ago
export const isFishing = () =>
  S.fishFrom !== null &&
  S.tick - S.fishFrom >= FISH_TICKS &&
  Boolean(placeNow()?.fishing) &&
  !S.wild &&
  !S.claimedPick &&
  !isTuckedIn() &&
  !isAsleep() &&
  !isDown() &&
  S.nowMs - S.lastFishAt >= FISH_GAP_MS

// The bobber, red over the theme's ball white, bobbing on a ripple near the strip's right end
const BOBBER = ['.r.', 'rwr', '.w.', 'b.b']
const BOB_TICKS = 10
export function bobberStamps(columns, pixels, tick) {
  if (!isFishing()) return []
  const bob = Math.floor(tick / BOB_TICKS) % 2
  return [stamp(Math.max(0, columns - 10), pixels - BOBBER.length - bob, BOBBER, { r: 0xe03030, w: S.ink.ball, b: S.ink.rain })]
}
