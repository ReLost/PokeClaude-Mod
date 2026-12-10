// Professor Oak at dawn: an answered turn in the small hours, from three, and another from six the
// same day, and his next news asks whether you've been here since yesterday, once a day. Kept under
// oakDawn as { early, told }: the day of the last turn in the small hours, and the day he last asked.

import { dayKey } from './dates.js'
import { t } from './i18n.js'

export const DAWN_NEWS = 'dawn:'
const SMALL_HOURS = 3
const MORNING_HOUR = 6
const DAWN_WORDS = "Wait... have you been here since yesterday?! Even I got some sleep. A proper meal now, and a nap later!"

const dayOf = (v) => (typeof v === 'string' ? v : null)
export const dawnOf = (saved) => ({ early: dayOf(saved?.early), told: dayOf(saved?.told) })

// What an answered turn at now does: 'early' marks a turn in the small hours, 'tell' has him ask,
// null nothing
export function dawnNow(dawn, now) {
  const hour = new Date(now).getHours()
  const day = dayKey(now)
  if (hour >= SMALL_HOURS && hour < MORNING_HOUR) return dawn.early === day ? null : 'early'
  return hour >= MORNING_HOUR && dawn.early === day && dawn.told !== day ? 'tell' : null
}
// Before the small hours, nothing to look at; from six, nothing more to mark
export const beforeSmallHours = (now) => new Date(now).getHours() < SMALL_HOURS
export const pastDawn = (now) => new Date(now).getHours() >= MORNING_HOUR

// His row for it, or null for other news
export const dawnNewsOf = (news) => (news.startsWith(DAWN_NEWS) ? { cozy: false, show: null, says: t(DAWN_WORDS) } : null)
