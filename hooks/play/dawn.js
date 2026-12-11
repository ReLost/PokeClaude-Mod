// Professor Oak at dawn, as dawn.js has it, after each answered turn: a turn past midnight and one
// in the small hours marked, and from six his word and a line in the Journal, once a day by one
// session, an earlier day's word still unread giving way to it. Each part of the night marked, or
// a few minutes into it with nothing to mark or tell, the session reads it no more till the next;
// from noon not at all; Cozy mode sets it aside.

import { DAWN_NEWS, dawnNow, dawnOf, dawnPart } from '../dawn.js'
import { S } from '../state.js'
import { oakTellsAnew } from './guide.js'
import { note } from './journaling.js'
import { claimedAsRead } from './saving.js'
import { t } from '../i18n.js'
import { dayKey } from '../dates.js'
import { OAK_DAWN_CLAIM_KEY, OAK_DAWN_KEY } from '../storekeys.js'

// The morning settled only a few minutes in, so a small-hours mark another session's turn is still
// writing then isn't missed
const SETTLE_AFTER_MS = 5 * 60 * 1000
let settled = null
export async function dawnTurn($) {
  const day = dayKey(S.nowMs)
  const part = dawnPart(S.nowMs)
  const here = day + ' ' + part
  if (S.cozy || S.choosing || part === 'day' || settled === here) return
  const saved = await $.store.get(OAK_DAWN_KEY)
  const dawn = dawnOf(saved)
  const due = dawnNow(dawn, S.nowMs)
  if (due === 'late' || due === 'early') {
    settled = here
    return $.store.set(OAK_DAWN_KEY, { ...dawn, [due]: day })
  }
  if (due !== 'tell') {
    if (part !== 'morning' || dawnPart(S.nowMs - SETTLE_AFTER_MS) === part) settled = here
    return
  }
  if (!(await claimedAsRead($, OAK_DAWN_CLAIM_KEY, OAK_DAWN_KEY, saved))) return
  await $.store.set(OAK_DAWN_KEY, { ...dawn, told: day })
  settled = here
  await oakTellsAnew($, DAWN_NEWS + day, (news) => news.startsWith(DAWN_NEWS))
  await note($, 'event', t('Worked through the night, and Professor Oak noticed at dawn'))
}
