// Professor Oak at dawn: the night worked through, an answered turn past midnight before three, one
// in the small hours, from three, and another from six to noon the same day, and his next news asks
// whether you've been here since yesterday, once a day; one up early, or asleep till late, never
// hears it. Kept under oakDawn as { late, early, told }: the day of the last turn past midnight
// before three, of the last in the small hours, and the day he last asked.

import { dayKey } from './dates.js'
import { t } from './i18n.js'

export const DAWN_NEWS = 'dawn:'
const SMALL_HOURS = 3
const MORNING_HOUR = 6
const NOON = 12
const DAWN_WORDS = "Wait... have you been here since yesterday?! Even I got some sleep. A proper meal now, and a nap later!"

const dayOf = (v) => (typeof v === 'string' ? v : null)
export const dawnOf = (saved) => ({ late: dayOf(saved?.late), early: dayOf(saved?.early), told: dayOf(saved?.told) })

// What an answered turn at now does: 'late' marks a turn past midnight, 'early' one in the small
// hours, 'tell' has him ask, null nothing
export function dawnNow(dawn, now) {
  const hour = new Date(now).getHours()
  const day = dayKey(now)
  if (hour < SMALL_HOURS) return dawn.late === day ? null : 'late'
  if (hour < MORNING_HOUR) return dawn.early === day ? null : 'early'
  return hour < NOON && dawn.late === day && dawn.early === day && dawn.told !== day ? 'tell' : null
}
// The part of the day at now, each with its own mark: past midnight, the small hours, the morning,
// and from noon nothing more to mark or tell
export const dawnPart = (now) => {
  const hour = new Date(now).getHours()
  return hour < SMALL_HOURS ? 'late' : hour < MORNING_HOUR ? 'early' : hour < NOON ? 'morning' : 'day'
}

// His row for it, or null for other news
export const dawnNewsOf = (news) => (news.startsWith(DAWN_NEWS) ? { cozy: false, show: null, says: t(DAWN_WORDS) } : null)
