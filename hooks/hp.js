import { difficultyOf } from './difficulty.js'
import { levelOf } from './records.js'
import { S } from './state.js'
import { isFainted } from './status.js'

// A mon's HP: its most grows with its level, it falls as wild mons hit it, and comes back in
// full over the difficulty's regenMs, twice as fast asleep. A record keeps it as hp =
// { value, at }, the HP at a time; a record without one is at full HP, and a fainted mon
// has none.

export const maxHpOf = (name) => 10 + 2 * levelOf(name)

// The HP a mon has at now
export function hpOf(name, now = S.nowMs) {
  const most = maxHpOf(name)
  const record = S.stats[name]
  if (!record) return most
  if (isFainted(name)) return 0
  if (!record.hp) return most
  const pace = (most / difficultyOf(S.difficulty).regenMs) * (record.asleep ? 2 : 1)
  return Math.min(most, record.hp.value + Math.max(0, now - record.hp.at) * pace)
}

// The mon's record with its HP set to value at now, kept between 0 and its most, and none
// kept at full
export function withHp(name, value, now = S.nowMs) {
  const { hp, ...record } = S.stats[name]
  const kept = Math.max(0, Math.min(maxHpOf(name), value))
  return kept >= maxHpOf(name) ? record : { ...record, hp: { value: kept, at: now } }
}

// The HP a wild mon's move takes from yours: a share of your mon's most HP for the move's
// power, softened by the difficulty, and in Indigo League scaled by how far the foe's level
// is over or under yours, at most twice and at least half. At least 1.
const HIT_SHARE = 0.15
export function foeDamage(name, power, foeLevel) {
  const level = difficultyOf(S.difficulty)
  const gap = level.levelGap ? Math.max(0.5, Math.min(2, foeLevel / Math.max(1, levelOf(name)))) : 1
  return Math.max(1, Math.round(maxHpOf(name) * HIT_SHARE * power * level.foeHit * gap))
}

// The HP line on a card, like "HP 34/70"
export const hpLine = (name) => 'HP ' + Math.floor(hpOf(name)) + '/' + maxHpOf(name)
