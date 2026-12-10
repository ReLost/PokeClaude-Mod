// Professor Oak at dawn, as dawn.js has it, after each answered turn: a turn in the small hours
// marked, and from six his word and a line in the Journal, once a day by one session. From a few
// minutes past six, with nothing to tell, the session reads it no more that day; Cozy mode sets it
// aside.

import { beforeSmallHours, DAWN_NEWS, dawnNow, dawnOf, pastDawn } from '../dawn.js'
import { S } from '../state.js'
import { oakTells } from './guide.js'
import { note } from './journaling.js'
import { claimedAsRead } from './saving.js'
import { t } from '../i18n.js'
import { dayKey } from '../dates.js'
import { OAK_DAWN_CLAIM_KEY, OAK_DAWN_KEY } from '../storekeys.js'

// Settled only a few minutes past six, so a small-hours mark another session's turn is still
// writing then isn't missed
const SETTLE_AFTER_MS = 5 * 60 * 1000
let settledDay = null
export async function dawnTurn($) {
  const day = dayKey(S.nowMs)
  if (S.cozy || S.choosing || beforeSmallHours(S.nowMs) || settledDay === day) return
  const saved = await $.store.get(OAK_DAWN_KEY)
  const dawn = dawnOf(saved)
  const due = dawnNow(dawn, S.nowMs)
  if (due === 'early') return $.store.set(OAK_DAWN_KEY, { ...dawn, early: day })
  if (due !== 'tell') {
    if (pastDawn(S.nowMs - SETTLE_AFTER_MS)) settledDay = day
    return
  }
  if (!(await claimedAsRead($, OAK_DAWN_CLAIM_KEY, OAK_DAWN_KEY, saved))) return
  await $.store.set(OAK_DAWN_KEY, { ...dawn, told: day })
  settledDay = day
  await oakTells($, DAWN_NEWS + day)
  await note($, 'event', t('Worked through the night, and Professor Oak noticed at dawn'))
}
