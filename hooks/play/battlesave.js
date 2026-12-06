// A trainer battle kept through a restart: as it starts and as each of the trainer's mons goes
// down, the store keeps it under battleOn as { by, at, key, index, challenger, before }, the
// session fighting it, when, the trainer's key, which of their mons is out, a rematch's or the
// Battle Tower's trainer as made for it, and the mons out before it. It goes as the battle
// ends, won, lost, or given up. A session starting within KEEP_MS picks it up, as long as the
// one that fought it is gone or is itself, restarted; later, it is let go, never a loss.

import { TICK_MS } from '../constants.js'
import { S } from '../state.js'
import { markId } from './sessions.js'
import { BATTLE_ON_KEY, SESSIONS_KEY } from '../storekeys.js'

export const KEEP_MS = 60 * 60 * 1000
// A session not seen for this long is gone, as sessions.js has it
const GONE_MS = 90 * 1000

// The kept battle made sound, or null for none
export function battleOnOf(saved) {
  const ok = saved && typeof saved === 'object' && !Array.isArray(saved)
  if (!ok || typeof saved.by !== 'string' || typeof saved.key !== 'string' || !Number.isFinite(saved.at) || !Number.isInteger(saved.index) || saved.index < 0) return null
  const challenger = saved.challenger && typeof saved.challenger === 'object' && saved.challenger.key === saved.key && Array.isArray(saved.challenger.team) ? saved.challenger : null
  const before = saved.before && typeof saved.before === 'object' && typeof saved.before.mon === 'string' && Array.isArray(saved.before.buddies) ? saved.before : null
  return { by: saved.by, at: saved.at, key: saved.key, index: saved.index, challenger, before }
}

// How often a battle under way writes where it stands, its start aside: a mon downed sooner
// than this keeps the place the last write kept, so one mon at most is fought again on a resume
const BATTLE_WRITE_TICKS = 20000 / TICK_MS
let wroteAt = -Infinity

// The battle with trainer kept, its mon index out now
export async function keepBattle($, trainer, index) {
  if (index > 0 && S.tick - wroteAt < BATTLE_WRITE_TICKS) return
  wroteAt = S.tick
  const challenger = S.challenger?.key === trainer.key ? S.challenger : null
  await $.store.set(BATTLE_ON_KEY, { by: await markId($), at: S.nowMs, key: trainer.key, index, challenger, before: S.battleBefore })
}

// The battle kept let go, once this session's battle with key ended; another battle's record,
// as the next one begun meanwhile writes, stays as it is
export async function dropBattle($, key) {
  const kept = battleOnOf(await $.store.get(BATTLE_ON_KEY))
  if (kept && kept.key === key && kept.by === (await markId($))) await $.store.delete(BATTLE_ON_KEY)
  waiting = false
  wroteAt = -Infinity
}

// Whether a battle is kept that this session may take over once the session that fought it is
// counted gone, so the trainer's timer tries again rather than leaving it till the next start
let waiting = false
export const resumeWaiting = () => waiting
export const resumeLater = () => {
  waiting = true
}

// The battle kept, if this session may pick it up now: young enough, and its session gone or
// this one. One too old is let go.
export async function battleToResume($) {
  waiting = false
  const kept = battleOnOf(await $.store.get(BATTLE_ON_KEY))
  if (!kept) return null
  if (S.nowMs - kept.at >= KEEP_MS) {
    await $.store.delete(BATTLE_ON_KEY)
    return null
  }
  const me = await markId($)
  const marks = await $.store.get(SESSIONS_KEY)
  const owner = marks && typeof marks === 'object' ? marks[kept.by] : null
  const alive = kept.by !== me && typeof owner?.at === 'number' && S.nowMs - owner.at < GONE_MS
  waiting = alive
  return alive ? null : { ...kept, by: me }
}
