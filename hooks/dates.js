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
// A day's key in words, like "Friday, Dec 25"
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
export function longDay(day) {
  const [year, month, date] = day.split('-').map(Number)
  return t(DAYS[new Date(year, month - 1, date).getDay()]) + ', ' + shortDate([month, date])
}
// How long before the day to a day was, both by their keys: { days, months, exact, words }, months whole
// ones by the calendar, exact on the same day of a month, and words like "3 days ago" or "a month ago"
export function sinceDay(day, to) {
  const [from, until] = [day, to].map((key) => key.split('-').map(Number))
  const days = Math.round((Date.UTC(until[0], until[1] - 1, until[2]) - Date.UTC(from[0], from[1] - 1, from[2])) / 86400000)
  const months = (until[0] - from[0]) * 12 + until[1] - from[1] - (until[2] < from[2] ? 1 : 0)
  const some = (n, one, many) => t(n === 1 ? one : many, { n })
  const words =
    months >= 12 ? some(Math.floor(months / 12), 'a year ago', '{n} years ago')
    : months >= 1 ? some(months, 'a month ago', '{n} months ago')
    : days >= 7 ? some(Math.floor(days / 7), 'a week ago', '{n} weeks ago')
    : some(days, 'yesterday', '{n} days ago')
  return { days, months, exact: from[2] === until[2], words }
}
// Like "Oct 24, 2026", for a Date, or nothing for one that isn't a day: every date on screen
export const fullDate = (at) => (Number.isFinite(at.getTime()) ? t('{date}, {year}', { date: shortDate([at.getMonth() + 1, at.getDate()]), year: at.getFullYear() }) : '')

// A day's key, like 2026-10-28, in local time
export const dayKey = (at) => new Date(at).getFullYear() + '-' + pad2(new Date(at).getMonth() + 1) + '-' + pad2(new Date(at).getDate())
