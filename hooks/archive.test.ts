import { test, expect } from '../tests/kit.ts'
import './register.js'
import { S } from './state.js'
import { note, tally } from './play/journaling.js'
import { keepArchive, markDay, markReached } from './play/archiving.js'
import { archiveOf, MONTHS_KEPT, withMark, withMonthKept, withReached, withYearKept } from './archive.js'
import { withDayFolded } from './periods.js'
import { withTally } from './journal.js'

// The archive: what the mod counts kept for good, so a feature added later has history to stand
// on. Nothing of it is shown anywhere yet.

function store(initial: Record<string, unknown> = {}) {
  const data = new Map(Object.entries(structuredClone(initial)))
  const $ = {
    store: {
      get: async (key: string) => (data.has(key) ? structuredClone(data.get(key)) : null),
      set: async (key: string, value: unknown) => void data.set(key, structuredClone(value)),
      delete: async (key: string) => void data.delete(key),
      keys: async () => [...data.keys()],
    },
    clock: { now: async () => S.nowMs, after: () => ({ cancel() {} }), every() {} },
    ui: { invalidate() {}, toast: async () => {}, log() {} },
    session: { usage: async () => ({ context: { percent: 0 } }), surfaces: async () => [] },
    log: { error() {}, warn() {}, info() {} },
  }
  return { $, data }
}

const year = (n: number) => ({ year: n, since: n + '-01-01', days: 10, turns: 100 * n })
const month = (key: string) => ({ month: key, since: key + '-01', days: 3, turns: 30 })

test('the archive made sound: tallies in order, the broken ones left out, marks with both their days', () => {
  expect(archiveOf(null)).toEqual({ since: null, years: [], months: [], marks: {}, reached: {} })
  expect(archiveOf({ since: 'soon', years: 'none', months: {}, marks: 7, reached: 'never' })).toEqual({ since: null, years: [], months: [], marks: {}, reached: {} })
  const saved = {
    since: '2026-11-13',
    years: [year(2027), null, { days: 1 }, year(2025)],
    months: [month('2026-02'), month('2026-01')],
    marks: { pet: { first: '2026-01-01', last: '2026-11-13' }, feed: { first: 'never', last: '2026-11-13' } },
    reached: { 12: '2026-05-03', 13: 'one day', bad: '2026-05-03' },
  }
  const made = archiveOf(saved)
  expect(made.years.map((y) => y.year)).toEqual([2025, 2027])
  expect(made.months.map((m) => m.month)).toEqual(['2026-01', '2026-02'])
  expect(made.marks).toEqual({ pet: { first: '2026-01-01', last: '2026-11-13' } })
  expect(made.reached).toEqual({ 12: '2026-05-03' })
})

test('a period kept replaces the one of its own key, and the oldest go once there are too many', () => {
  const started = archiveOf(null)
  const kept = withYearKept(withYearKept(started, year(2026)), year(2027))
  expect(kept.years.map((y) => y.year)).toEqual([2026, 2027])
  // The same year again, counted further, stands in its place rather than beside it
  const again = withYearKept(kept, { ...year(2026), turns: 999 })
  expect(again.years.map((y) => [y.year, y.turns])).toEqual([[2026, 999], [2027, 202700]])
  // Ten years of months, and the eleventh year's first drops the oldest
  let full = started
  for (let i = 0; i < MONTHS_KEPT + 1; i++) full = withMonthKept(full, month(String(2000 + Math.floor(i / 12)) + '-' + String((i % 12) + 1).padStart(2, '0')))
  expect(full.months).toHaveLength(MONTHS_KEPT)
  expect(full.months[0].month).toBe('2000-02')
})

test('a mark keeps the first day for good and moves the last one on', () => {
  const marked = withMark(withMark(archiveOf(null), 'pet', '2026-01-01'), 'pet', '2026-11-13')
  expect(marked.marks.pet).toEqual({ first: '2026-01-01', last: '2026-11-13' })
  expect(withMark(marked, 'feed', '2026-11-13').marks).toMatchObject({ pet: { first: '2026-01-01' }, feed: { first: '2026-11-13', last: '2026-11-13' } })
})

test("a finished day folds into the month's tally, and the month it ends is kept for good", async () => {
  const yesterday = {
    day: '2026-11-30', turns: 120, caught: 2, hatched: 0, evolved: 0, levels: { gengar: 2 },
    together: { gengar: 3600000 }, places: { 3: 2 }, hours: { '09': 40, 22: 80 }, kinds: { evolve: 1, catch: 2 }, battlesWon: 3, battlesLost: 1,
  }
  const { $, data } = store({ day: { day: '2026-12-01', turns: 3, caught: 0, hatched: 0, evolved: 0, levels: {}, unfolded: yesterday } })
  S.markId = 'here'
  S.nowMs = new Date(2026, 11, 1, 9).getTime()
  await tally($, 'turns')
  const kept = data.get('archive') as any
  expect(kept.months).toHaveLength(1)
  expect(kept.months[0]).toMatchObject({ month: '2026-11', since: '2026-11-30', days: 1, turns: 120, caught: 2, levels: { gengar: 2 }, bestDay: { day: '2026-11-30', turns: 120 } })
  // What the week used to be the last to keep, and what the journal would drop, stays with the month
  expect(kept.months[0]).toMatchObject({ together: { gengar: 3600000 }, places: { 3: 2 }, hours: { '09': 40, 22: 80 }, kinds: { evolve: 1, catch: 2 }, battlesWon: 3, battlesLost: 1 })
  // The month it ended is over, so nothing is left counting for it
  expect(data.get('month')).toBeUndefined()
  // And December's own tally starts with the day that opened it
  S.nowMs = new Date(2026, 11, 2, 9).getTime()
  await tally($, 'turns')
  expect(data.get('month')).toMatchObject({ month: '2026-12', days: 1, turns: 4 })
  expect((data.get('archive') as any).months).toHaveLength(1)
})

test("a month that ends is summed up in the Journal, at its own last day", async () => {
  const yesterday = {
    day: '2026-11-30', turns: 120, caught: 2, hatched: 0, evolved: 0, levels: {},
    together: {}, places: {}, hours: {}, kinds: {}, workMs: 2 * 3600000, days: 1,
  }
  const { $, data } = store({ day: { day: '2026-12-01', turns: 3, caught: 0, hatched: 0, evolved: 0, levels: {}, unfolded: yesterday } })
  S.markId = 'here'
  S.cozy = false
  S.nowMs = new Date(2026, 11, 1, 9).getTime()
  await tally($, 'turns')
  const journal = (data.get('journal') as any[]) ?? []
  const summed = journal.find((e) => typeof e.text === 'string' && e.text.includes('in review'))
  expect(summed?.text).toBe('Nov in review: 1 days, 120 turns, 2 caught, 2 h')
  // It sits at the end of the month it sums up, not at the hour the fold happened to run
  expect(new Date(summed.at).getMonth()).toBe(10)
  expect(new Date(summed.at).getDate()).toBe(30)
  // And it is a summary, not a journal event, so it adds no kind to the new month's counts
  expect((data.get('month') as any)?.kinds ?? {}).toEqual({})
})

test("the day's marks are its earliest start and its latest end, whatever order the turns settle in", () => {
  let day: any = { day: '2026-11-15' }
  // A later turn settles first, as another session's may
  day = withTally(day, 'firstAt', null, 1000)
  day = withTally(day, 'lastAt', null, 5000)
  day = withTally(day, 'firstAt', null, 400)
  day = withTally(day, 'lastAt', null, 3000)
  expect(day.firstAt).toBe(400)
  expect(day.lastAt).toBe(5000)
})

test('a best of a run folds as the highest of the days, never their sum', () => {
  const day = (d: string, bestOkRun: number) => ({ day: d, turns: 5, bestOkRun, bestFailRun: 2, bestCleanMs: 1000 })
  const first = withDayFolded(null, day('2026-11-02', 40), 'month', (d: string) => d.slice(0, 7)).tally
  const second = withDayFolded(first, day('2026-11-03', 25), 'month', (d: string) => d.slice(0, 7)).tally
  expect(second.bestOkRun).toBe(40)
  expect(second.bestFailRun).toBe(2)
  expect(second.bestCleanMs).toBe(1000)
  const third = withDayFolded(second, day('2026-11-04', 90), 'month', (d: string) => d.slice(0, 7)).tally
  expect(third.bestOkRun).toBe(90)
})

test('the archive starts with the year the save already kept, and starts only once', async () => {
  const { $, data } = store({ lastYear: { ...year(2025), bestDay: { day: '2025-06-01', turns: 300 } } })
  S.nowMs = new Date(2026, 10, 13, 9).getTime()
  await keepArchive($)
  expect(data.get('archive')).toMatchObject({ since: '2026-11-13', years: [{ year: 2025, turns: 202500 }], months: [] })
  // Started, it is left as it is, whatever a later session finds in lastYear
  data.set('lastYear', year(2026))
  await keepArchive($)
  expect((data.get('archive') as any).years.map((y: any) => y.year)).toEqual([2025])
})

test('what the save counts without dates is marked once a day, its first day kept', async () => {
  const { $, data } = store({})
  S.marked = new Set()
  S.nowMs = new Date(2026, 10, 13, 9).getTime()
  await markDay($, 'pet')
  await markDay($, 'pet')
  await markDay($, 'feed')
  expect((data.get('archive') as any).marks).toEqual({ pet: { first: '2026-11-13', last: '2026-11-13' }, feed: { first: '2026-11-13', last: '2026-11-13' } })
  S.nowMs = new Date(2026, 10, 20, 9).getTime()
  await markDay($, 'pet')
  expect((data.get('archive') as any).marks.pet).toEqual({ first: '2026-11-13', last: '2026-11-20' })
})

test('the day a Trainer level was reached is kept as it was the first time', async () => {
  const { $, data } = store({})
  S.marked = new Set()
  S.nowMs = new Date(2026, 10, 13, 9).getTime()
  await markReached($, 12)
  S.marked = new Set()
  S.nowMs = new Date(2027, 0, 1, 9).getTime()
  await markReached($, 12)
  await markReached($, 13)
  expect((data.get('archive') as any).reached).toEqual({ 12: '2026-11-13', 13: '2027-01-01' })
  // And a day already kept is never moved, whatever is asked
  expect(withReached(archiveOf(data.get('archive')), 12, '2028-01-01').reached[12]).toBe('2026-11-13')
})

test('a journal entry on a new day, the day before it still to fold, settles rather than hanging', async () => {
  const yesterday = { day: '2026-11-30', turns: 120, caught: 2, hatched: 0, evolved: 0, levels: {} }
  const { $, data } = store({ day: { day: '2026-12-01', turns: 3, caught: 0, hatched: 0, evolved: 0, levels: {}, unfolded: yesterday } })
  S.markId = 'here'
  S.nowMs = new Date(2026, 11, 1, 9).getTime()
  const settled = await Promise.race([
    note($, 'catch', 'a Gengar joined your box', 'gengar').then(() => 'written'),
    new Promise((resolve) => setTimeout(() => resolve('hung'), 4000)),
  ])
  expect(settled).toBe('written')
  expect((data.get('journal') as any[]).some((e) => e.kind === 'catch')).toBe(true)
  // Its kind waited for a tally of its own rather than writing the day's on its own account
  expect((data.get('day') as any).kinds).toBeUndefined()
  // And the day before it folds all the same, once the tallies behind it settle, the kind
  // waiting going in with them
  await tally($, 'turns', null, 0)
  expect((data.get('day') as any).kinds).toEqual({ catch: 1 })
  expect((data.get('archive') as any).months).toHaveLength(1)
})

test('a change another session wrote over is made again over theirs, so neither is lost', async () => {
  const { $, data } = store({})
  S.marked = new Set()
  S.nowMs = new Date(2026, 10, 13, 9).getTime()
  // Another session's write lands between this one's write and its read-back, once
  const wrote = $.store.set
  let over = false
  $.store.set = async (key: string, value: unknown) => {
    await wrote(key, value)
    if (key !== 'archive' || over) return
    over = true
    data.set('archive', { since: null, years: [], months: [], marks: { feed: { first: '2026-11-13', last: '2026-11-13' } }, reached: {} })
  }
  await markDay($, 'pet')
  expect((data.get('archive') as any).marks).toEqual({
    feed: { first: '2026-11-13', last: '2026-11-13' },
    pet: { first: '2026-11-13', last: '2026-11-13' },
  })
})
