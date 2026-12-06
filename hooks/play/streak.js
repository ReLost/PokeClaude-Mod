// The streak in play: each answered turn marks its day worked, shared by every session, and a
// run reaching a reward's days brings it.

import { dayKey } from '../journal.js'
import { S } from '../state.js'
import { rewardAt, withWorkday } from '../workdays.js'
import { giveOrOwe } from './bag.js'
import { claimed } from './saving.js'
import { note } from './journaling.js'
import { smallToast } from './toasts.js'
import { logOnce } from './errors.js'
import { oakExplains } from './lore.js'
import { t } from '../i18n.js'
import { SHINY_EGG_DUE_KEY, STREAK_CLAIM_KEY, STREAK_KEY } from '../storekeys.js'

// Mark the day of now worked. The first answered turn of a day carrying a run to a reward's
// days gives it: an item, or a shiny Egg as the next one found.
export async function markWorked($, now) {
  const saved = await $.store.get(STREAK_KEY)
  const streak = saved && typeof saved === 'object' ? saved : null
  const next = withWorkday(streak, dayKey(now))
  // Once a run is on, Professor Oak tells that weekends never break it, once a save
  if (!S.streakLoreAsked && next?.run >= 2) {
    S.streakLoreAsked = true
    oakExplains($, 'streak').catch((err) => logOnce($, err))
  }
  if (next === streak) return
  await $.store.set(STREAK_KEY, next)
  S.streak = next
  S.streakBest = Number(next.best) || 0
  // A reward the first time a run reaches its days, a run started over reaching them again
  // bringing none, so a day missed now and then is never worth it
  const before = Number(streak?.best) || 0
  const reward = next.run > before ? rewardAt(next.run) : null
  // Two sessions carrying the run on together give its reward once
  if (!reward || !(await claimed($, STREAK_CLAIM_KEY))) return
  const days = t('{n} days of work in a row', { n: next.run })
  if (reward === 'shiny Egg') {
    await $.store.set(SHINY_EGG_DUE_KEY, true)
    smallToast($, '🔥 ' + t('{days}! The next Egg you find will be shiny.', { days }))
    note($, 'unlock', t('{days}: the next Egg will be shiny', { days }))
    return
  }
  await giveOrOwe($, reward, t('for {days}', { days }))
}
