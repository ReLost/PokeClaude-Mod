// The archive's writes, as archive.js shapes it: the month's tally kept under month while it
// runs, folded from each finished day as the year's is, and each finished month and year put
// away for good. The writes go one at a time, each reading the archive anew, so two of them
// never drop one another's.

import { archiveOf, withMark, withMonthKept, withReached, withYearKept } from '../archive.js'
import { dayKey } from '../journal.js'
import { monthSummary } from '../history.js'
import { logSummary } from './journaling.js'
import { monthOfDay, withDayFolded } from '../periods.js'
import { S } from '../state.js'
import { ARCHIVE_KEY, FEEDS_KEY, LAST_YEAR_KEY, MONTH_KEY, PETS_KEY } from '../storekeys.js'

// Another session writing the archive between this one's read and its write would drop this
// one's change, so the write is read back, and a write that landed on top of it is made again
// over what the store holds then. Every change here is the same applied twice as applied once.
const TRIES = 2
let writes = Promise.resolve()
function change($, how) {
  const run = writes.then(async () => {
    for (let tries = 0; tries < TRIES; tries++) {
      const next = how(archiveOf(await $.store.get(ARCHIVE_KEY)))
      if (!next) return
      const mine = JSON.stringify(archiveOf(next))
      await $.store.set(ARCHIVE_KEY, next)
      if (JSON.stringify(archiveOf(await $.store.get(ARCHIVE_KEY))) === mine) return
    }
  })
  writes = run.catch(() => null)
  return run
}

// The archive started once, the year the save already kept as its last among its years, so what
// was counted before it is not lost either. since says from when the months count, which is
// from here on: a month before this one was never tallied and cannot be worked out now.
export async function keepArchive($) {
  // Not whether the archive is there, but whether it says from when it counts: a day folded
  // before this ever ran makes one without a since of its own
  if (archiveOf(await $.store.get(ARCHIVE_KEY)).since) return
  const lastYear = await $.store.get(LAST_YEAR_KEY)
  const sound = lastYear && typeof lastYear === 'object' && typeof lastYear.year === 'number' ? lastYear : null
  await change($, (archive) => ({ ...(sound ? withYearKept(archive, sound) : archive), since: dayKey(S.nowMs) }))
}

// A year the save has finished with, kept for good; one kept already stays as it is, as a backup
// of that year restored and folded again ends it anew with only what the backup held
export function keepYear($, year) {
  return change($, (archive) => (archive.years.some((kept) => kept.year === year.year) ? archive : withYearKept(archive, year)))
}

// A finished day folded into the month's tally, as play/journaling.js folds it into the year's.
// Today in a later month, the month is over and goes into the archive. A day a restored backup
// brings back, the month and the archive kept through a restore, is left out: one in the month's
// tally already, or of a month kept as finished, which it would otherwise replace with itself.
export async function foldMonth($, day, today) {
  const kept = await $.store.get(MONTH_KEY)
  // Marks a clock set ahead once left, past today, mark nothing
  const counted = typeof kept?.lastDay === 'string' && kept.lastDay >= day.day && kept.lastDay <= today
  const thisMonth = monthOfDay(today)
  if (counted || archiveOf(await $.store.get(ARCHIVE_KEY)).months.some((month) => month.month >= monthOfDay(day.day) && month.month <= thisMonth)) return
  const { tally, finished } = withDayFolded(kept, day, 'month', monthOfDay)
  const month = { ...tally, lastDay: day.day }
  const ended = finished ?? (monthOfDay(today) !== month.month ? month : null)
  if (ended) {
    await change($, (archive) => withMonthKept(archive, ended))
    if (!S.cozy && ended.turns > 0) await logSummary($, monthSummary(ended))
  }
  if (ended === month) await $.store.delete(MONTH_KEY)
  else await $.store.set(MONTH_KEY, month)
}

// The day a Trainer level was first reached, written once
export async function markReached($, level) {
  const seen = 'level:' + level
  if (S.marked.has(seen)) return
  const day = dayKey(S.nowMs)
  await change($, (archive) => (archive.reached[level] ? null : withReached(archive, level, day)))
  // Only now: a write refused is one this session tries again, and a level is reached once
  S.marked.add(seen)
}

// The day a thing the save counts without dates happened, written once a day at most: the first
// one is kept for good, and the last moves on
// Whether the save has ever petted a mon and fed one, as its counts have it
export async function caredOf($) {
  return { pet: Number(await $.store.get(PETS_KEY)) > 0, feed: Number(await $.store.get(FEEDS_KEY)) > 0 }
}

export async function markDay($, what) {
  // A pet or a feed, every one marked here, kept as done ever for a new trainer's first steps
  if (what in S.cared) S.cared = { ...S.cared, [what]: true }
  const day = dayKey(S.nowMs)
  const seen = what + ':' + day
  if (S.marked.has(seen)) return
  await change($, (archive) => (archive.marks[what]?.last === day ? null : withMark(archive, what, day)))
  S.marked.add(seen)
}
