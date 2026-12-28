// Whether a mon is lost for good, has run away, or has fainted, read from its record alone. A file of
// its own, so any module may ask it without the rest status.js brings; status.js hands these on.

import { S } from './state.js'

export const isDead = (name) => Boolean(S.stats[name]?.dead)
export const hasRunAway = (name) => Boolean(S.stats[name]?.ranAway) && !isDead(name)
export const isGone = (name) => isDead(name) || hasRunAway(name)
export const isFainted = (name) => Boolean(S.stats[name]?.fainted) && !isGone(name)
