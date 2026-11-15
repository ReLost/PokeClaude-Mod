import { TICK_MS } from './constants.js'
import { isHome } from './layout.js'
import { S } from './state.js'
import { isDown } from './status.js'
import { isAtBuddy, isOnStage } from './wild.js'

// Tiredness: how full this session's context is, shown by the mon. Past each of TIRED_AT,
// as a share of the context window, it tires a stage more: it yawns now and then, then
// walks and rests slower, then dozes off whenever it's idle. It's only how the mon looks:
// its meters, sleep, and XP go on as ever. Compacting, or a /clear, wakes it refreshed.

const TIRED_AT = [60, 80, 95]
// The stage at which it walks and rests at half pace, and the one at which it dozes
export const SLOW_STAGE = 2
export const DOZE_STAGE = 3
// How often the context is read, and how long a yawn keeps the eyes shut
export const TIREDNESS_TICKS = 5000 / TICK_MS
export const YAWN_TICKS = 1500 / TICK_MS
// The ticks between yawns at each stage, the least and the most
const YAWN_GAPS = [null, [400, 800], [200, 400], [200, 400]]

// The stage for a context percent full
export const tirednessOf = (percent) => TIRED_AT.filter((at) => percent >= at).length

export const isYawning = () => S.tick < S.yawnUntil

// Dozing, it sleeps at home while Claude isn't working, as it would after five quiet minutes,
// but not with a foe awake in front of it, one a Poké Flute woke among them
const facingFoe = () => isOnStage(S.wild) && !S.wild.asleep && !isAtBuddy(S.wild)
export const isDozing = () => S.tiredness >= DOZE_STAGE && !S.working && isHome() && !isDown() && !facingFoe()

// A tired mon yawns every so often, more often the more tired it is
export function stepYawn() {
  const gaps = YAWN_GAPS[S.tiredness]
  if (!gaps) return
  if (S.nextYawnAt === null) S.nextYawnAt = S.tick + gaps[0] + Math.floor(Math.random() * (gaps[1] - gaps[0]))
  if (S.tick < S.nextYawnAt) return
  S.yawnUntil = S.tick + YAWN_TICKS
  S.nextYawnAt = null
}
