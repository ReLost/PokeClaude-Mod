// The Trainer Card's Work rhythm: how your work spreads over time. The months come from the
// archive, the month against the one before and each as a bar; everything else from the years
// the save keeps and the day at hand, as they were counting long before the archive began: the
// hours and the days of the week you work, the pace and the span of a day, how the calls and the
// turns went, the runs, the tokens, the Trainer levels and the busiest day. Nothing here is
// counted for the card; this only reads. Cozy mode, which sets the journey's reckoning aside,
// leaves the whole section out.

import { archiveOf } from './archive.js'
import { dayKey } from './journal.js'
import { hours, monthWord, shortDate, weekdayWord } from './texts.js'
import { t } from './i18n.js'

// A big number with its thousands apart, as the card writes them
const count = (n) => Number(n ?? 0).toLocaleString('en-US')

// How many months the bars show, and how many of each list
const BARS = 12
const LEVELS_SHOWN = 4
// The working window holds this share of the turns, and is told only once there are this many:
// below it the hours say more about chance than about you
const WINDOW_SHARE = 0.8
const WINDOW_LEAST_TURNS = 20
// The day of the week is told once this many of them have work on them: one day alone is always
// the busiest of the week
const WEEKDAYS_LEAST = 4
const BAR = ['▁', '▂', '▃', '▄', '▅', '▆', '▇', '█']
// A month with no turn at all: not the lowest bar, which a month of one turn earns, but a gap
const NO_BAR = '·'

// A month key like 2026-11 as its month's name, already in the language picked
const monthName = (key) => monthWord(Number(key.slice(5, 7)))
// The last moment of that month, for the entry that sums it up to sit at its own end
const monthEnd = (key) => new Date(Number(key.slice(0, 4)), Number(key.slice(5, 7)), 0, 23, 59, 59).getTime()
// A day key as the card says it
const dayWords = (day) => shortDate([Number(day.slice(5, 7)), Number(day.slice(8, 10))])

// The months the archive kept with the one still running, oldest first
export function monthsWith(save, archive = archiveOf(save.archive)) {
  const kept = archive.months
  const now = save.month && typeof save.month === 'object' && typeof save.month.month === 'string' ? save.month : null
  return now ? [...kept.filter((m) => m.month !== now.month), now] : kept
}

// The month running against the one before it, or null with nothing to compare
function monthLine(months) {
  if (months.length < 2) return null
  const [before, now] = months.slice(-2)
  const turns = Number(now.turns) || 0
  const was = Number(before.turns) || 0
  const by = Math.round((Math.abs(turns - was) / (was || 1)) * 100)
  const change = by === 0 ? t('about the same') : t(turns >= was ? '+{n}%' : '-{n}%', { n: by })
  const words = was === 0 ? t('{turns} turns so far', { turns }) : t('{turns} turns, {change} on {month}', { turns, change, month: monthName(before.month) })
  return { id: 'history:month', words: '📈 ' + monthName(now.month) + ': ' + words }
}

// The turns of each month as bars, the tallest full
function barsLine(months) {
  const last = months.slice(-BARS)
  if (last.length < 2) return null
  const top = Math.max(...last.map((m) => Number(m.turns) || 0))
  if (top === 0) return null
  const bars = last.map((m) => ((Number(m.turns) || 0) === 0 ? NO_BAR : BAR[Math.min(BAR.length - 1, Math.floor(((Number(m.turns) || 0) / top) * (BAR.length - 1)))])).join('')
  return { id: 'history:bars', words: '📊 ' + bars + ' · ' + t('{from} to {to}', { from: monthName(last[0].month), to: monthName(last.at(-1).month) }) }
}

// The years that count, each once: the archive's, the save's last, and the one running, the
// later preferred where two hold the same year. A year holds the days already folded into it,
// and so do the months beside it, so anything summed must read the years alone or count twice.
function everyYear(save, archive) {
  const years = new Map()
  for (const year of [...archive.years, save.lastYear, save.year]) if (year && Number.isFinite(year.year)) years.set(year.year, year)
  return [...years.values()]
}

// The day at hand, which no month or year holds yet, as a tally of its own
const dayNow = (save) => (save.day && typeof save.day === 'object' && typeof save.day.day === 'string' ? save.day : null)

// Every tally a line reads: the years and the day at hand, each day in exactly one of them
const tallies = (save, archive) => [...everyYear(save, archive), dayNow(save)].filter(Boolean)

// The fewest hours of the day, side by side and round past midnight, that hold WINDOW_SHARE of
// the turns, as { start, length }, the busier of two as long, or null on too few turns. Two
// separate busiest hours read as a span whenever they sit side by side, and say nothing of when
// the day of work begins and ends, which is what a span is for.
export function windowOf(byHour) {
  const turns = new Array(24).fill(0)
  for (const [hour, n] of Object.entries(byHour ?? {})) {
    const h = Number(hour)
    if (Number.isInteger(h) && h >= 0 && h < 24) turns[h] += Number(n) || 0
  }
  const total = turns.reduce((sum, n) => sum + n, 0)
  if (total < WINDOW_LEAST_TURNS) return null
  for (let length = 1; length < 24; length++) {
    let best = null
    for (let start = 0; start < 24; start++) {
      let held = 0
      for (let i = 0; i < length; i++) held += turns[(start + i) % 24]
      if (held >= total * WINDOW_SHARE && (!best || held > best.held)) best = { start, length, held }
    }
    if (best) return { start: best.start, length: best.length }
  }
  return null
}

// When the day of work mostly happens, over the years and the day at hand: the archive's months
// hold the same days the years do, so summing both would count each twice
function rhythmLine(save, archive) {
  const window = windowOf(summed(save, archive, 'hours'))
  if (!window) return null
  const at = (hour) => String(hour % 24).padStart(2, '0') + ':00'
  return { id: 'history:hours', words: '🕐 ' + t('Mostly at work between {from} and {to}', { from: at(window.start), to: at(window.start + window.length) }) }
}

// The day each Trainer level was reached, the newest first
function levelLines(reached) {
  return Object.entries(reached)
    .sort((a, b) => Number(b[0]) - Number(a[0]))
    .slice(0, LEVELS_SHOWN)
    .map(([level, day]) => ({ id: 'history:level:' + level, words: '🎓 ' + t('Trainer Lv. {level}', { level: Number(level) }) + ' · ' + dayWords(day) }))
}

// What one map of the years and the day at hand adds up to, by its key
function summed(save, archive, field) {
  const all = {}
  for (const tally of tallies(save, archive)) for (const [key, n] of Object.entries(tally[field] ?? {})) all[key] = (all[key] ?? 0) + n
  return all
}

// The days of the week the most turns were answered on
function weekdayLine(save, archive) {
  const days = Object.entries(summed(save, archive, 'weekdays')).filter(([, n]) => n > 0)
  if (days.length < WEEKDAYS_LEAST) return null
  const [top] = days.sort((a, b) => b[1] - a[1])
  return top ? { id: 'history:weekday', words: '📆 ' + t('Most often on {day}', { day: weekdayWord(Number(top[0])) }) } : null
}

// The hours of work a day of work comes to, over the days already finished: the day at hand,
// counted as a whole day from its first turn, would pull the average down each morning and let
// it climb back through the day for no change in how you work
function paceLine(save, archive) {
  const ms = finished(save, archive, 'workMs')
  const days = finished(save, archive, 'days')
  return ms > 0 && days > 0 ? { id: 'history:pace', words: '⏱ ' + t('{time} a day, over {days} days of work', { time: hours(ms / days), days, n: days }) } : null
}

// What one count of the finished days alone comes to, for the averages
function finished(save, archive, field) {
  return everyYear(save, archive).reduce((sum, tally) => sum + (Number(tally[field]) || 0), 0)
}

// What one count of the years and the day at hand comes to
function added(save, archive, field) {
  return tallies(save, archive).reduce((sum, tally) => sum + (Number(tally[field]) || 0), 0)
}

// The highest one best of the years and the day at hand reached
function highest(save, archive, field) {
  return Math.max(0, ...tallies(save, archive).map((tally) => Number(tally[field]) || 0))
}

// The longest the work went on without a failed call: as time at the work, and as calls in a row
function cleanLine(save, archive) {
  const ms = highest(save, archive, 'bestCleanMs')
  const run = highest(save, archive, 'bestOkRun')
  if (ms === 0 && run === 0) return null
  const parts = [...(ms > 0 ? [t('{time} of work', { time: hours(ms) })] : []), ...(run > 0 ? [t('{n} calls in a row', { n: run })] : [])]
  return { id: 'history:clean', words: '🛡 ' + t('Longest without an error: {parts}', { parts: parts.join(', ') }) }
}

// The most calls that failed one after another; one alone is no run
function failRunLine(save, archive) {
  const run = highest(save, archive, 'bestFailRun')
  return run > 1 ? { id: 'history:failrun', words: '❌ ' + t('Most errors in a row: {n}', { n: run }) } : null
}

// How the tool calls went: the share that did not, and the times you were asked and said no
function callsLine(save, archive) {
  const calls = summed(save, archive, 'calls')
  const all = Object.values(calls).reduce((sum, n) => sum + n, 0)
  if (all === 0) return null
  const stopped = calls.stopped ?? 0
  const said = (calls.denied ?? 0) + (calls.refused ?? 0)
  const parts = [
    t('{n}% went through', { n: Math.round(((calls.done ?? 0) / all) * 100) }),
    ...(stopped > 0 ? [t('{n} cut short', { n: stopped })] : []),
    ...(said > 0 ? [t('{n} you turned down', { n: said })] : []),
  ]
  return { id: 'history:calls', words: '🔧 ' + t('{n} tool calls', { n: all }) + ' · ' + parts.join(' · ') }
}

// The turns you stopped partway, and the ones that died on an error
function endsLine(save, archive) {
  const ends = summed(save, archive, 'ends')
  const stopped = ends.aborted ?? 0
  const broke = (ends.error ?? 0) + (ends.refusal ?? 0)
  if (stopped === 0 && broke === 0) return null
  const parts = [...(stopped > 0 ? [t('{n} you stopped', { n: stopped })] : []), ...(broke > 0 ? [t('{n} broke off', { n: broke })] : [])]
  return { id: 'history:ends', words: '✋ ' + parts.join(' · ') }
}

// How long a day of work runs from its first turn to its last, and how much of that was the time
// between turns: the breaks and the thinking away from the keyboard. The hours of work themselves
// are the pace line's to give, once, so the two never set two figures for them side by side. Over
// the finished days that had a span, as the pace is.
const LEAST_BREAK_MS = 60 * 1000
function spanLine(save, archive) {
  const span = finished(save, archive, 'spanMs')
  const work = finished(save, archive, 'spanWorkMs')
  const days = finished(save, archive, 'spanDays')
  if (span === 0 || days === 0) return null
  // Several sessions at once can do more work than the hours the day spans, so no less than none
  const breaks = Math.max(0, span - work) / days
  const words = breaks >= LEAST_BREAK_MS ? t('A day of work runs {span}, {breaks} of it breaks', { span: hours(span / days), breaks: hours(breaks) }) : t('A day of work runs {span}', { span: hours(span / days) })
  return { id: 'history:span', words: '⏳ ' + words }
}

// What the turns cost, and how much of it came back from the cache rather than being read anew
function tokenLine(save, archive) {
  const read = added(save, archive, 'tokensIn')
  const wrote = added(save, archive, 'tokensOut')
  const cached = added(save, archive, 'tokensCache')
  const cacheWrite = added(save, archive, 'tokensCacheWrite')
  const input = read + cached + cacheWrite
  if (input + wrote === 0) return null
  // The share of what was read in that came back from the cache, of all that was read in
  const share = cached > 0 ? ' · ' + t('{n}% from the cache', { n: Math.round((cached / input) * 100) }) : ''
  return { id: 'history:tokens', words: '🧮 ' + t('{n} tokens', { n: count(input + wrote) }) + share }
}

// The model that answered the most turns, named as the API reports it
function modelLine(save, archive) {
  const [top] = Object.entries(summed(save, archive, 'models')).sort((a, b) => b[1] - a[1])
  return top ? { id: 'history:model', words: '🤖 ' + t('Mostly {model}', { model: top[0] }) } : null
}

// The month of the most turns, of the ones the archive keeps and the one running
function topMonthLine(months) {
  const best = months.filter((m) => (Number(m.turns) || 0) > 0).sort((a, b) => Number(b.turns) - Number(a.turns))[0]
  return best && months.length > 1 ? { id: 'history:topmonth', words: '📅 ' + t('Best month: {month}, {turns} turns', { month: monthName(best.month), turns: Number(best.turns), n: Number(best.turns) }) } : null
}

// The busiest day of every tally that keeps one: the months the archive holds and the one
// running, and the years, the archive's and the save's own. The years were counting long before
// the archive began, so without them a save older than the archive would be told its busiest day
// was one of the handful the archive has seen, while its Trainer Card knew better all along.
function bestLine(save, archive, months) {
  const today = dayNow(save)
  const best = [...months, ...everyYear(save, archive)]
    .map((tally) => tally?.bestDay)
    .concat(today ? [{ day: today.day, turns: Number(today.turns) || 0 }] : [])
    .filter((day) => day && typeof day.day === 'string' && Number.isFinite(day.turns) && day.turns > 0)
    .sort((a, b) => b.turns - a.turns)[0]
  return best ? { id: 'history:best', words: '⭐ ' + t('Busiest day: {date}, {turns} turns', { date: dayWords(best.day), turns: best.turns }) } : null
}

// The whole section, each line { id, words }, the id for the card's ✨ while it is new
export function historyLines(save, archive = archiveOf(save.archive)) {
  const months = monthsWith(save, archive)
  return [
    monthLine(months),
    barsLine(months),
    topMonthLine(months),
    rhythmLine(save, archive),
    weekdayLine(save, archive),
    paceLine(save, archive),
    spanLine(save, archive),
    callsLine(save, archive),
    cleanLine(save, archive),
    failRunLine(save, archive),
    endsLine(save, archive),
    tokenLine(save, archive),
    modelLine(save, archive),
    ...levelLines(archive.reached),
    bestLine(save, archive, months),
  ].filter(Boolean)
}

// Since when the months count, for a line under the section: said only where the journey began
// before the counting did, as the months of a save that started after it are all there are.
// The day comes from the card, which read it off the archive once for the whole of its numbers.
export const monthsSince = (since, began, now) =>
  since && startedBefore(began, since, now) ? t('Months counted since {date}', { date: dayWords(since) }) : null

// How long a count explains itself: a note that the numbers start from a certain day is worth
// reading while they are new, and is only furniture once there is a season of them behind it
const EXPLAIN_DAYS = 90
const DAY_MS = 24 * 60 * 60 * 1000

// Whether a count should still say when it began: the journey was already going when it did, so
// there is something missing to own up to, and it began recently enough for that to matter. The
// hour comes from the caller, as everything else here comes from the save it is handed; without
// one there is nothing to measure the season against, so the count says nothing.
export const startedBefore = (began, since, now) =>
  beganBefore(began, since) && Number.isFinite(now) && now > 0 && now - Date.parse(since + 'T12:00:00') < EXPLAIN_DAYS * DAY_MS

// Whether the journey was already going when a count began, so what that count calls a first is
// only the first it happened to see
export const beganBefore = (began, since) => Number.isFinite(began) && typeof since === 'string' && dayKey(began) < since

// A month put away, as the Journal's entry at the month's own end, like the week's and the
// year's: "Oct in review: 18 days, 1,240 turns, 9 caught, 42 h". The week's kind is the day's,
// and so is this one's, so the Days filter holds all three.
export function monthSummary(month) {
  const parts = [
    t('{n} days', { n: month.days }),
    t('{n} turns', { n: month.turns }),
    ...(month.caught > 0 ? [t('{n} caught', { n: month.caught })] : []),
    ...(month.workMs > 0 ? [hours(month.workMs)] : []),
  ]
  return { at: monthEnd(month.month), kind: 'day', text: t('{month} in review: {parts}', { month: monthName(month.month), parts: parts.join(', ') }) }
}
