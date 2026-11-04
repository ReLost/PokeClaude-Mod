// Writing the journal: its entries one at a time, and the day's tally, folded into the
// year's and the week's as a day ends.

import { daySummary, journalOf, seededJournal, tallyFor, withEntry, withTally } from '../journal.js'
import { nameOf } from '../records.js'
import { S } from '../state.js'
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
async function addTally($, changes) {
  const now = await $.clock.now()
  const saved = await $.store.get('day')
  const today = tallyFor(saved, now)
  if (saved && saved !== today && typeof saved === 'object' && saved.day) {
    const summary = daySummary(saved, nameOf)
    if (summary) {
      journalWrites = journalWrites.then(() => logEntry($, summary)).catch((err) => logOnce($, err))
      await journalWrites
    }
    await foldDay($, saved, today.day)
    await foldWeek($, saved, today.day)
  }
  await $.store.set('day', changes.reduce((t, [field, name, count]) => withTally(t, field, name, count), today))
}

// A finished day folded into the year's tally, which starts, the first time, from the
// catches the Pokédex tells of. Today in a later year, the year is over: it's kept as the
// last year's, with its summary in the journal, and the next starts with today. A tally
// broken in the save is started over.
async function foldDay($, day, today) {
  const kept = await $.store.get('year')
  const dex = await $.store.get('dex')
  const start = typeof kept?.year === 'number' ? kept : seededYear(dex, Number(day.day.slice(0, 4)), day.day)
  const folded = withDayFolded(start, day)
  const ended = folded.finished ?? (Number(today.slice(0, 4)) !== folded.year.year ? folded.year : null)
  if (ended) {
    await $.store.set('lastYear', ended)
    journalWrites = journalWrites.then(() => logEntry($, yearSummary(ended, dex, nameOf))).catch((err) => logOnce($, err))
    await journalWrites
  }
  if (ended === folded.year) await $.store.delete('year')
  else await $.store.set('year', folded.year)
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
