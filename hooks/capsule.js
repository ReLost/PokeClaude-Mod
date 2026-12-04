// The time capsule: one day of work a month, picked by chance before it comes, kept in some
// detail for Celebi to take you back to a month later. A month aims at one of its weekdays, the
// same in every session with nothing saved, and the first day worked on or after it is the one
// kept: where the journey was, the mon on show, your trainer's look, the mons caught and when,
// the Pokédex, and, unless turned off, one sentence on the work of the day. That sentence is the
// only thing kept of the work: each session of the day names its topic in a short phrase, and
// the next day one small completion makes the phrases one sentence, the phrases then let go.

import { dayKey } from './journal.js'
import { hashBy, monthOfDay } from './periods.js'

const SEED = 7207
// How many days the capsule keeps, the oldest let go: two years of months
export const CAPSULE_KEPT = 24
// How many of the day's catches are kept, the first ones
export const CATCHES_KEPT = 12
// The turns of a session on the day after which it names its topic: early, then again later,
// as the work of a session is clearer by then
export const PHRASE_TURNS = [5, 25]
// The longest phrase and sentence kept, longer ones cut
const PHRASE_MOST = 80
const SENTENCE_MOST = 240
// Days after the day the sentence is still tried for, once a day, a failed completion tried again
// the next
export const SENTENCE_TRIES_DAYS = 7

// A day, like 2026-11-05, as the date of its midnight
export const dateOf = (day) => {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(y, m - 1, d)
}

// The weekdays of a month, like 2026-11, leaving out its last week so a day worked after the aim
// is still in the month
function weekdaysOf(month) {
  const [y, m] = month.split('-').map(Number)
  const days = []
  for (const at = new Date(y, m - 1, 1); at.getMonth() === m - 1; at.setDate(at.getDate() + 1)) {
    if (at.getDay() !== 0 && at.getDay() !== 6) days.push(dayKey(at))
  }
  return days.slice(0, -5)
}
// The day a month aims at
export function aimOf(month) {
  const days = weekdaysOf(month)
  return days[hashBy(month, SEED) % days.length]
}

// The capsule as saved: its days by date, each a record; one off the save starts empty
export const capsuleOf = (saved) => ({ days: saved?.days && typeof saved.days === 'object' ? saved.days : {} })

// The day kept for a month, if one is
const keptIn = (capsule, month) => Object.keys(capsule.days).find((day) => monthOfDay(day) === month) ?? null
// Whether a day worked is the one its month keeps: the day kept, or, none kept yet, any day on
// or after the aim
export function isCapsuleDay(capsule, day) {
  const kept = keptIn(capsule, monthOfDay(day))
  return kept ? kept === day : day >= aimOf(monthOfDay(day))
}

// What the day is like now, as kept: the place, the mon on show, its level and friendship, your
// trainer's look, and the Pokédex's count, over the day's record so far
export const withMoment = (record, moment) => ({ ...record, ...moment })

// A record with a session's phrase of its topic, cleaned to one short line, or as it was for an
// empty one
export function withPhrase(record, session, phrase) {
  const line = String(phrase ?? '').replace(/\s+/g, ' ').trim().replace(/^["'„“”]+|["'„“”.]+$/g, '').trim().slice(0, PHRASE_MOST)
  if (!line) return record
  return { ...record, phrases: { ...(record.phrases ?? {}), [session]: line } }
}

// The capsule with a day's record set, the oldest days past the most kept let go
export function withDay(capsule, day, record) {
  const days = { ...capsule.days, [day]: record }
  const kept = Object.keys(days).toSorted().slice(-CAPSULE_KEPT)
  return { days: Object.fromEntries(kept.map((key) => [key, days[key]])) }
}

// The mons caught on a day, as the Pokédex has them, the first ones, in their order
export function catchesOn(dex, day) {
  const on = (at) => typeof at === 'number' && dayKey(at) === day
  return Object.entries(dex ?? {})
    .flatMap(([mon, entry]) => {
      if (!entry || typeof entry !== 'object') return []
      const at = [entry.caught, entry.lastCaught].find(on)
      return at === undefined ? [] : [{ mon, at }]
    })
    .toSorted((a, b) => a.at - b.at)
    .slice(0, CATCHES_KEPT)
}

// Whether a past day's record still waits on its sentence: phrases kept, none made yet, and the
// day recent enough to try, counted in days, as a change of the clocks makes one 23 or 25 hours
export function sentenceDue(record, day, today) {
  if (!record?.phrases || Object.keys(record.phrases).length === 0 || record.sentence) return false
  return Math.round((dateOf(today) - dateOf(day)) / (24 * 60 * 60 * 1000)) <= SENTENCE_TRIES_DAYS && today > day
}

// The record with its sentence, cleaned to one line, the phrases let go
export function withSentence(record, sentence) {
  const { phrases, ...rest } = record
  const line = String(sentence ?? '').replace(/\s+/g, ' ').trim().replace(/^["'„“”]+|["'„“”]+$/g, '').trim().slice(0, SENTENCE_MOST)
  return line ? { ...rest, sentence: line } : rest
}
// The record past its tries, the phrases let go with no sentence made
export const withoutPhrases = ({ phrases, ...rest }) => rest

// The same day of the next month, or its last day for a day past the next month's end
export function monthAfter(day) {
  const at = dateOf(day)
  const next = new Date(at.getFullYear(), at.getMonth() + 1, 1)
  const last = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate()
  return dayKey(new Date(next.getFullYear(), next.getMonth(), Math.min(at.getDate(), last)))
}

// The day kept that Celebi takes you back to today: the latest not yet gone back to, a month on
// from it come, and none gone back to this month already, so a day comes back a month on, not
// behind the days kept before Celebi joined. visits are { on, day }: the day you went back on,
// and the day kept you went back to.
export function memoryDue(capsule, visits, today) {
  if (visits.some((visit) => monthOfDay(visit.on) === monthOfDay(today))) return null
  return Object.keys(capsule.days).toSorted().findLast((day) => !visits.some((visit) => visit.day === day) && monthAfter(day) <= today) ?? null
}
