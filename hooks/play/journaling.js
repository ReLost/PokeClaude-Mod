// Writing the journal: its entries one at a time, and the day's tally, folded into the
// year's and the week's as a day ends.

import { dayKey, daySummary, journalOf, seededJournal, tallyFor, withEntry, withTally } from '../journal.js'
import { nameOf } from '../records.js'
import { S } from '../state.js'
import { markId } from './sessions.js'
import { weekOf, weekSummary, withDayWeeked } from '../weekly.js'
import { seededYear, withDayFolded, yearSummary } from '../yearly.js'
import { logOnce } from './errors.js'
import { JOURNAL_PANE_ID, openJournalPane, tabsChanged, YEAR_PANE_ID } from './panes.js'

// Write what happened in the journal, as last saved by any session, and count it on the
// journal's tab until the tab is shown. kind picks its icon, and mon the one pictured.
async function logEvent($, kind, text, mon) {
  await logEntry($, { at: await $.clock.now(), kind, text, ...(mon ? { mon } : {}) })
}
async function logEntry($, entry) {
  const journal = journalOf(await $.store.get('journal'))
  await $.store.set('journal', withEntry(journal, entry))
  S.journalUnread += 1
  tabsChanged([JOURNAL_PANE_ID, YEAR_PANE_ID])
  if (S.journalOpen) await openJournalPane($)
}

// Entries are written one after another, so two at once don't both read the journal
// before either writes it
let journalWrites = Promise.resolve()
export function note($, kind, text, mon = null) {
  journalWrites = journalWrites.then(() => logEvent($, kind, text, mon)).catch((err) => logOnce($, err))
  return journalWrites
}

// One more of field in the day's tally, as last saved by any session, a map's field by
// name, like levels by the mon that grew; tallyAll adds several, each [field, name, count],
// in one write. The first tally of a new day writes the last one's summary in the journal
// and folds it into the year's.
let tallyWrites = Promise.resolve()
export function tally($, field, name = null, count = 1) {
  return tallyAll($, [[field, name, count]])
}
export function tallyAll($, changes) {
  tallyWrites = tallyWrites.then(() => addTally($, changes)).catch((err) => logOnce($, err))
  return tallyWrites
}
// The first tally of a new day writes today's at once, the last day carried in it as unfolded
// with the session folding it, so another session's first tally, coming right after, finds
// today's and leaves the fold alone. Once folded it's taken off; a fold its session left
// unfinished, closed partway, is taken over by any session after FOLD_STALE_MS, so a day is
// never lost from the year's and the week's. A clock set back over midnight keeps adding to the
// later day, as the streak does.
const FOLD_STALE_MS = 60 * 1000
async function addTally($, changes) {
  const now = await $.clock.now()
  const saved = await $.store.get('day')
  const kept = saved && typeof saved === 'object' && saved.day ? saved : null
  const me = await markId($)
  let today = kept && dayKey(now) <= kept.day ? kept : { ...tallyFor(null, now), ...(kept ? { unfolded: kept } : {}) }
  const folds = Boolean(today.unfolded) && (today.unfolded === kept || !(now - today.foldAt < FOLD_STALE_MS))
  if (folds) today = { ...today, foldBy: me, foldAt: now }
  await $.store.set('day', changes.reduce((t, [field, name, count]) => withTally(t, field, name, count), today))
  if (!folds || (await $.store.get('day'))?.foldBy !== me) return
  await foldPending($, today.unfolded, today.day)
  // Folded, the mark is taken off today's tally as it stands now
  const after = await $.store.get('day')
  if (after?.day !== today.day || after.foldBy !== me) return
  const { unfolded, foldBy, foldAt, ...rest } = after
  await $.store.set('day', rest)
}

// A finished day folded: its summary in the journal, and into the year's and the week's, today
// the day after it, a day before it never folded first, and one folded already left as it is
async function foldPending($, day, today) {
  const { unfolded, foldBy, foldAt, ...done } = day
  if (unfolded) await foldPending($, unfolded, done.day)
  if (await foldedAlready($, done.day)) return
  const summary = daySummary(done, nameOf)
  if (summary) {
    journalWrites = journalWrites.then(() => logEntry($, summary)).catch((err) => logOnce($, err))
    await journalWrites
  }
  await foldDay($, done, today)
  await foldWeek($, done, today)
}

// Whether a day is in the year's tally already, as its lastDay, or the last year's, says
async function foldedAlready($, day) {
  const years = [await $.store.get('year'), await $.store.get('lastYear')]
  return years.some((year) => typeof year?.lastDay === 'string' && year.lastDay >= day)
}

// A finished day folded into the year's tally, which starts, the first time, from the
// catches the Pokédex tells of. Today in a later year, the year is over: it's kept as the
// last year's, with its summary in the journal, and the next starts with today. A tally
// broken in the save is started over.
async function foldDay($, day, today) {
  const kept = await $.store.get('year')
  const dex = await $.store.get('dex')
  const start = typeof kept?.year === 'number' ? kept : seededYear(dex, Number(day.day.slice(0, 4)), day.day, await $.store.get('lastYear'))
  const folded = withDayFolded(start, day)
  const year = { ...folded.year, lastDay: day.day }
  const ended = folded.finished ?? (Number(today.slice(0, 4)) !== year.year ? year : null)
  if (ended) {
    await $.store.set('lastYear', ended)
    journalWrites = journalWrites.then(() => logEntry($, yearSummary(ended, dex, nameOf))).catch((err) => logOnce($, err))
    await journalWrites
  }
  if (ended === year) await $.store.delete('year')
  else await $.store.set('year', year)
}

// A finished day folded into the week's tally. Today in a later week, the week is over, and
// its summary goes in the journal.
async function foldWeek($, day, today) {
  const { week, finished } = withDayWeeked(await $.store.get('week'), day)
  const ended = [finished, weekOf(today) !== week.week ? week : null].filter(Boolean)
  for (const done of ended) {
    const summary = weekSummary(done, nameOf, S.cozy)
    if (!summary) continue
    journalWrites = journalWrites.then(() => logEntry($, summary)).catch((err) => logOnce($, err))
    await journalWrites
  }
  if (ended.includes(week)) await $.store.delete('week')
  else await $.store.set('week', week)
}

// A save from before the journal starts it with the first catch of each species in its Pokédex
export async function seedJournal($) {
  // A key never set reads as null from the engine
  if ((await $.store.get('journal')) != null) return
  const dex = await $.store.get('dex')
  await $.store.set('journal', seededJournal(dex && typeof dex === 'object' ? dex : {}))
}
