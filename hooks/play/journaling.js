// Writing the journal: its entries one at a time, and the day's tally, folded into the
// year's and the week's as a day ends.

import { diaryOf, KEPT_MAX, MOMENT_KINDS, withPage, withStar } from '../diary.js'
import { t } from '../i18n.js'
import { daySummary, journalOf, seededJournal, tallyFor, withEntry, withTally } from '../journal.js'
import { nameOf } from '../records.js'
import { S } from '../state.js'
import { markId } from './sessions.js'
import { weekOf, weekSummary, withDayWeeked } from '../weekly.js'
import { foldMonth, keepYear } from './archiving.js'
import { withDayFolded } from '../periods.js'
import { seededYear, yearSummary } from '../yearly.js'
import { logOnce } from './errors.js'
import { openJournalPane, setDrawn, tabsChanged } from './panes.js'
import { keepWorkDay } from './labwork.js'
import { farAhead } from '../workdays.js'
import { dayKey } from '../dates.js'
import { DIARY_PANE_ID, JOURNAL_PANE_ID, YEAR_PANE_ID } from './paneids.js'
import { DAY_KEY, DEX_KEY, DIARY_KEY, JOURNAL_KEY, LAST_YEAR_KEY, WEEK_KEY, YEAR_KEY } from '../storekeys.js'

// Write what happened in the journal, as last saved by any session, and count it on the
// journal's tab until the tab is shown. kind picks its icon, and mon the one pictured.
async function logEvent($, kind, text, mon) {
  await logEntry($, { at: await $.clock.now(), kind, text, ...(mon ? { mon } : {}) })
}
async function logEntry($, entry) {
  const journal = withEntry(journalOf(await $.store.get(JOURNAL_KEY)), entry)
  await setDrawn($, JOURNAL_KEY, journal)
  countUnread($, [JOURNAL_PANE_ID, YEAR_PANE_ID])
}
// One more new thing in the Journal, counted on its tab till it is shown, the tabs showing it drawn
// again
function countUnread($, tabs) {
  S.journalUnread += 1
  tabsChanged(tabs)
  // Opened beside the entries' queue: a desktop slow to answer holds none of the entries after it
  if (S.journalOpen) openJournalPane($).catch((err) => logOnce($, err))
}

// Entries are written one after another, so two at once don't both read the journal
// before either writes it
let journalWrites = Promise.resolve()
// A summary of a day, a week, a month or a year, written as the entry it already is: behind
// whatever the journal is writing, and never counted as a journal event of its own, which would
// add a kind to the tally of the period the fold happens to land in.
export async function logSummary($, entry) {
  journalWrites = journalWrites.then(() => logEntry($, entry)).catch((err) => logOnce($, err))
  await journalWrites
}

export function note($, kind, text, mon = null) {
  journalWrites = journalWrites.then(() => logEvent($, kind, text, mon)).catch((err) => logOnce($, err))
  // The journal keeps its last JOURNAL_MAX entries alone, so the day counts what it wrote about.
  // Counted beside the journal's own writes, never inside them: a tally may fold the day before,
  // and the fold waits for those writes, so waiting for the tally from within would wait on itself.
  tallyLater($, 'kinds', kind, 1)
  if (mon && MOMENT_KINDS.includes(kind)) dayMoment($, kind, mon)
  return journalWrites
}

// Something of the day for the mon's diary, what it was and who it was with, like 'new' and
// 'haunter', counted in the day's tally: the journal's own last entries may not reach back a whole
// day of much work. Counted at once, so one just before midnight stays in its own day.
export function dayMoment($, what, who) {
  tally($, 'moments', what + ':' + who)
}

// One more of field in the day's tally, as last saved by any session, a map's field by
// name, like levels by the mon that grew; tallyAll adds several, each [field, name, count],
// in one write. The first tally of a new day writes the last one's summary in the journal
// and folds it into the year's.
let tallyWrites = Promise.resolve()
export function tally($, field, name = null, count = 1) {
  return tallyAll($, [[field, name, count]])
}
// The journal's writes asked for so far, done
export const journalSettled = () => journalWrites

export function tallyAll($, changes) {
  const all = [...taken(), ...changes]
  tallyWrites = tallyWrites.then(() => addTally($, all)).catch((err) => logOnce($, err))
  return tallyWrites
}
// What was gathered for a tally a moment later goes in now, as a session ending has no later; with
// nothing gathered nothing is written, the tallies under way waited for alone
export function tallyGathered($) {
  return waiting.length > 0 ? tallyAll($, []) : tallyWrites
}

// Counts that can wait: a burst of them, as a day's journal entries are, would read and write
// the day's tally once each, so they gather here and go in with the next tally, or in one of
// their own a moment later if none comes. The turn's own tally is never more than a turn away,
// so while a turn runs they wait for it, a minute at most: its calls' counts would else write
// the day's tally, the whole save with it, every ten seconds of a busy turn, and the tabs that
// show them look again only once a minute.
const GATHER_MS = 10000
const TURN_GATHERS = 6
let waiting = []
let gathering = false
let gathers = 0
function taken() {
  const changes = waiting
  waiting = []
  return changes
}
// A save loaded afresh counts for itself alone, so whatever was gathered for the one before it,
// in a session that read another save or a test that ran before this one, is let go
export function forgetWaiting() {
  waiting = []
  gathering = false
}
export function tallyLater($, field, name, count = 1) {
  waiting.push([field, name, count])
  if (gathering) return
  gathering = true
  gathers = 0
  gatherOn($)
}
function gatherOn($) {
  try {
    $.clock.after(GATHER_MS, () => {
      if (waiting.length > 0 && S.turnRunning && ++gathers < TURN_GATHERS) return gatherOn($)
      gathering = false
      if (waiting.length > 0) tallyAll($, [])
    })
  } catch {
    // Nothing to gather with, as in a caller whose $ keeps no clock: they go in at once
    gathering = false
    tallyAll($, [])
  }
}
// The first tally of a new day writes today's at once, the last day carried in it as unfolded
// with the session folding it, so another session's first tally, coming right after, finds
// today's and leaves the fold alone. Once folded it's taken off; a fold its session left
// unfinished, closed partway, is taken over by any session after FOLD_STALE_MS, so a day is
// never lost from the year's and the week's. A clock set back over midnight keeps adding to the
// later day, as the streak does; a day kept further ahead than tomorrow, as a clock set wrong once
// leaves, is today's, its counts kept.
const FOLD_STALE_MS = 60 * 1000
async function addTally($, changes) {
  const now = await $.clock.now()
  // This session's mark asked first, so nothing comes between the tally's read and its write
  const me = await markId($)
  const saved = await $.store.get(DAY_KEY)
  const kept = saved && typeof saved === 'object' && saved.day ? saved : null
  const ahead = kept && farAhead(kept.day, dayKey(now))
  let today = ahead ? { ...kept, day: dayKey(now) } : kept && dayKey(now) <= kept.day ? kept : { ...tallyFor(null, now), ...(kept ? { unfolded: kept } : {}) }
  const folds = Boolean(today.unfolded) && (today.unfolded === kept || !(now - today.foldAt < FOLD_STALE_MS))
  if (folds) today = { ...today, foldBy: me, foldAt: now }
  await $.store.set(DAY_KEY, changes.reduce((t, [field, name, count]) => withTally(t, field, name, count), today))
  if (!folds || (await $.store.get(DAY_KEY))?.foldBy !== me) return
  await foldPending($, today.unfolded, today.day)
  // Folded, the mark is taken off today's tally as it stands now
  const after = await $.store.get(DAY_KEY)
  if (after?.day !== today.day || after.foldBy !== me) return
  const { unfolded, foldBy, foldAt, ...rest } = after
  await $.store.set(DAY_KEY, rest)
}

// A finished day folded: its summary in the journal, and into the year's and the week's, today
// the day after it, a day before it never folded first, and one folded already left as it is
async function foldPending($, day, today) {
  const { unfolded, foldBy, foldAt, ...done } = day
  if (unfolded) await foldPending($, unfolded, done.day)
  // Each period by its own mark, and the diary by its pages: a fold another session took over, cut
  // short after the year, still has its page to write and its week and month to fold
  if (!(await foldedAlready($, done.day, today))) {
    await foldDay($, done, today)
    const summary = daySummary(done, nameOf)
    if (summary) await logSummary($, summary)
  }
  await writeDiary($, done).catch((err) => logOnce($, err))
  await foldWeek($, done, today)
  await foldMonth($, done, today)
  await keepWorkDay($, done)
}

// The star of a day's page in the diary pressed, whatever page came since: kept, or let go again, an old
// one then dropped only as the next page is written. Answers why not, for one more than it keeps. A
// day's fold under way is waited for, so its page isn't lost to a diary read before it.
export async function starPage($, day) {
  await tallyWrites
  const diary = diaryOf(await $.store.get(DIARY_KEY))
  const starred = withStar(diary, day)
  if (!starred) return diary.pages.some((page) => page.day === day) ? t('{n} pages are kept already, the most the diary holds. Take the star off one to keep this one.', { n: KEPT_MAX }) : null
  await setDrawn($, DIARY_KEY, starred)
  tabsChanged([DIARY_PANE_ID])
  return null
}

// The mon's page of a finished day in its diary, counted on the Journal's tab as an entry is, never
// in Cozy mode, which sets the diary aside
async function writeDiary($, day) {
  if (S.cozy) return
  const today = dayKey(await $.clock.now())
  const diary = withPage(diaryOf(await $.store.get(DIARY_KEY)), day, today)
  if (!diary) return
  await setDrawn($, DIARY_KEY, diary)
  countUnread($, [DIARY_PANE_ID])
}

// Whether a day is in the year's tally already, as its lastDay, or the last year's, says
async function foldedAlready($, day, today) {
  const years = [await $.store.get(YEAR_KEY), await $.store.get(LAST_YEAR_KEY)]
  return years.some((year) => typeof year?.lastDay === 'string' && year.lastDay >= day && year.lastDay <= today)
}

// A finished day folded into the year's tally, which starts, the first time, from the
// catches the Pokédex tells of. Today in a later year, the year is over: it's kept as the
// last year's, with its summary in the journal, and the next starts with today. A tally
// broken in the save is started over.
async function foldDay($, day, today) {
  const kept = await $.store.get(YEAR_KEY)
  const dex = await $.store.get(DEX_KEY)
  const start = typeof kept?.year === 'number' ? kept : seededYear(dex, Number(day.day.slice(0, 4)), day.day, await $.store.get(LAST_YEAR_KEY))
  const folded = withDayFolded(start, day)
  const year = { ...folded.tally, lastDay: day.day }
  const ended = folded.finished ?? (Number(today.slice(0, 4)) !== year.year ? year : null)
  if (ended) {
    // A year kept before as longer, as a backup restored across New Year folds it again from an
    // earlier day, stays as it was
    const before = await $.store.get(LAST_YEAR_KEY)
    if (!(before?.year === ended.year && typeof before.lastDay === 'string' && before.lastDay > ended.lastDay)) await $.store.set(LAST_YEAR_KEY, ended)
    await keepYear($, ended)
    await logSummary($, yearSummary(ended, dex, nameOf))
  }
  if (ended === year) await $.store.delete(YEAR_KEY)
  else await $.store.set(YEAR_KEY, year)
}

// A finished day folded into the week's tally. Today in a later week, the week is over, and
// its summary goes in the journal.
async function foldWeek($, day, today) {
  const kept = await $.store.get(WEEK_KEY)
  // A day in the week's tally already, as a fold taken over brings, goes in once
  if (kept?.week === weekOf(day.day) && typeof kept.lastDay === 'string' && kept.lastDay >= day.day && kept.lastDay <= today) return
  const folded = withDayWeeked(kept, day)
  const { finished } = folded
  const week = { ...folded.week, lastDay: day.day }
  const ended = [finished, weekOf(today) !== week.week ? week : null].filter(Boolean)
  for (const done of ended) {
    const summary = weekSummary(done, nameOf, S.cozy)
    if (!summary) continue
    await logSummary($, summary)
  }
  if (ended.includes(week)) await $.store.delete(WEEK_KEY)
  else await $.store.set(WEEK_KEY, week)
}

// A save from before the journal starts it with the first catch of each species in its Pokédex
export async function seedJournal($) {
  // A key never set reads as null from the engine
  if ((await $.store.get(JOURNAL_KEY)) != null) return
  const dex = await $.store.get(DEX_KEY)
  await $.store.set(JOURNAL_KEY, seededJournal(dex && typeof dex === 'object' ? dex : {}))
}
