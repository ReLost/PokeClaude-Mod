// Dates, as the mod keys and words them: a day's key like 2026-10-28, and a date or a month or a
// weekday in the language picked.

import { t } from './i18n.js'

export const pad2 = (n) => String(n).padStart(2, '0')
// Like "Oct 24", for a [month, day], in the language picked
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
// A month by its short name alone, like "Oct". Never take one back out of shortDate's words:
// Polish puts the day first, so the first word of a date there is the day.
export const monthWord = (month) => t(MONTHS[month - 1])
// The days of the week in the plural, by the number a Date gives them, counting from Sunday
const WEEKDAYS = ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays']
export const weekdayWord = (day) => t(WEEKDAYS[day])
export const shortDate = ([month, day]) => t('{month} {day}', { month: monthWord(month), day })
// Like "Oct 24, 2026", for a Date, or nothing for one that isn't a day: every date on screen
export const fullDate = (at) => (Number.isFinite(at.getTime()) ? t('{date}, {year}', { date: shortDate([at.getMonth() + 1, at.getDate()]), year: at.getFullYear() }) : '')

// A day's key, like 2026-10-28, in local time
export const dayKey = (at) => new Date(at).getFullYear() + '-' + pad2(new Date(at).getMonth() + 1) + '-' + pad2(new Date(at).getDate())
