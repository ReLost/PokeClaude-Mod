// The tries of the trials' first parts: a shot at Cissy's targets, by your best Water mon, and from
// 1.6.2 a stretch of Danny's sled race, by the mon on show. The trial takes one with each answered turn
// (play/orange.js), a rematch all of them as it starts (play/challenges.js).

import { dexKey } from '../dex.js'
import { statNow } from '../meters.js'
import { displayName } from '../names.js'
import { FIRST_TRIES } from '../orange.js'
import { levelOf, nameOf } from '../records.js'
import { S } from '../state.js'
import { boxNames, isAway, isFainted, isHealing } from '../status.js'
import { MON_TYPES } from '../types.js'

// Your best mon of a type fit to help, neither fainted, healing, nor away, or null
export function bestOfType(type) {
  const fit = (name) => !isFainted(name) && !isHealing(name) && !isAway(name) && (MON_TYPES[dexKey(name)] ?? []).includes(type)
  return boxNames().filter(fit).sort((a, b) => levelOf(b) - levelOf(a))[0] ?? null
}
// The mon that shoots for you, and its level: your best Water mon, or Lapras, your ferry, with none
const LAPRAS_SHOOTS_AT = 40
export function shooter() {
  const best = bestOfType('Water')
  return best ? { name: nameOf(best), level: levelOf(best) } : { name: displayName('lapras'), level: LAPRAS_SHOOTS_AT }
}
// A shot hits more often the stronger the shooter, and a stretch of the race is won more often the
// happier the mon on the sled: one in three at worst, never every time
const CHANCES = {
  cissy: () => Math.min(0.95, 0.35 + shooter().level / 100),
  danny: () => 0.35 + (0.55 * statNow(S.mon, 'happiness')) / 100,
}
export const tryOnce = (key) => Math.random() < CHANCES[key]()
// The whole of a first part at once, as a rematch has it: how many of its tries succeed
export const practiceNow = (key) => Array.from({ length: FIRST_TRIES }, () => tryOnce(key)).filter(Boolean).length
