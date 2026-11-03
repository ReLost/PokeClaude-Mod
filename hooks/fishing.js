// Fishing: on a day at a place with water to fish, Claude's tool calls running FISH_TICKS or
// longer cast a line, its bobber floating on the band, and as the calls end something may
// bite, as play/fishing.js has it.

import { stamp } from './art.js'
import { TICK_MS } from './constants.js'
import { placeNow, ROUTES } from './routes.js'
import { S } from './state.js'
import { andList } from './texts.js'
import { isAsleep, isDown, isTuckedIn } from './status.js'
import { focusOn } from './focus.js'

const FISH_TICKS = 60000 / TICK_MS
// The least time between two bites
export const FISH_GAP_MS = 10 * 60 * 1000

// The rod in hand, by the gym badges won: the Old Rod from the start, the Good Rod with the
// third, the Super Rod with the sixth. Each bites more often, the Old Rod mostly hooking a
// Magikarp, and the Super Rod now and then a Dratini, as in the Safari Zone.
export const RODS = [
  { name: 'Old Rod', badges: 0, bite: 1 / 3, special: ['magikarp', 2 / 3], does: 'a bite one time in three, mostly a Magikarp' },
  { name: 'Good Rod', badges: 3, bite: 1 / 2, special: null, does: "a bite one time in two, the place's Water types" },
  { name: 'Super Rod', badges: 6, bite: 2 / 3, special: ['dratini', 1 / 8], does: 'a bite two times in three, now and then a Dratini' },
]
const BADGE_WORDS = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth']
export const rodNow = () => RODS.findLast((rod) => Object.keys(S.gyms).length >= rod.badges)

// What the rod in hand does, for the Bag: what it hooks, where it fishes, and the next one
export function rodWords() {
  const rod = rodNow()
  const next = RODS.find((r) => r.badges > rod.badges)
  const places = andList(ROUTES.filter((place) => place.fishing).map((place) => place.icon + ' ' + place.name))
  const does = rod.does[0].toUpperCase() + rod.does.slice(1)
  return does + ', at ' + places + ' on a tool call of a minute or more.' + (next ? ' The ' + next.name + ' comes with the ' + BADGE_WORDS[next.badges] + ' badge.' : '')
}
export const rodText = () => '🎣 ' + rodNow().name + ': ' + rodWords()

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
  !focusOn() &&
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
