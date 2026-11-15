import { test, expect } from '../tests/kit.ts'
import { historyLines, monthsWith, monthsSince, monthSummary, startedBefore, windowOf } from './history.js'
import { S } from './state.js'

// What the archive remembers, as the Trainer Card tells it

const NOW = new Date(2026, 10, 20).getTime()
const month = (key: string, turns: number, more: Record<string, unknown> = {}) => ({
  month: key, since: key + '-01', days: 20, turns, workMs: 0, caught: 0, shiny: 0, hatched: 0, evolved: 0, rains: 0, bugsFixed: 0,
  levels: {}, tools: {}, projects: {}, specials: {}, together: {}, places: {}, hours: {}, kinds: {}, bestDay: null, streak: { best: 0, run: 0, last: null },
  ...more,
})

const save = {
  archive: {
    since: '2026-09-01',
    years: [],
    months: [month('2026-09', 800), month('2026-10', 1000, { bestDay: { day: '2026-10-14', turns: 140 } })],
    marks: {},
    reached: { 7: '2026-09-20', 12: '2026-10-30' },
  },
  month: month('2026-11', 1200, { bestDay: { day: '2026-11-02', turns: 160 } }),
  // The year holds the hours of every day folded into it, so the section reads them there
  year: { year: 2026, turns: 3000, hours: { '10': 300, '21': 500 } },
  // The journey was already going when the counting began
  journeyStart: new Date(2026, 6, 1).getTime(),
} as any

test('a count says when it began only while that is worth saying', () => {
  // The journey was going before the count, and the count is young: worth a word
  expect(startedBefore(new Date(2026, 6, 1).getTime(), '2026-09-01', NOW)).toBe(true)
  // Begun after it, or with no journey kept: nothing to own up to
  expect(startedBefore(new Date(2026, 9, 1).getTime(), '2026-09-01', NOW)).toBe(false)
  expect(startedBefore(undefined, '2026-09-01', NOW)).toBe(false)
  // A season on, the numbers stand for themselves
  expect(startedBefore(new Date(2026, 6, 1).getTime(), '2026-09-01', new Date(2027, 0, 15).getTime())).toBe(false)
  // With no hour of its own the count keeps quiet rather than guessing at one
  expect(startedBefore(new Date(2026, 6, 1).getTime(), '2026-09-01', 0)).toBe(false)
  expect(startedBefore(new Date(2026, 6, 1).getTime(), '2026-09-01', undefined as any)).toBe(false)
})

test('the month running is counted with the ones kept, and never twice', () => {
  expect(monthsWith(save).map((m) => m.month)).toEqual(['2026-09', '2026-10', '2026-11'])
  // A month already put away and still running is the running one
  expect(monthsWith({ archive: { months: [month('2026-11', 5)] }, month: month('2026-11', 9) } as any).map((m) => m.turns)).toEqual([9])
  expect(monthsWith({} as any)).toEqual([])
})

test('the section says the month against the last, the bars, the hours, the firsts, the levels and the busiest day', () => {
  S.language = 'en'
  S.nowMs = NOW
  const lines = historyLines(save)
  const words = Object.fromEntries(lines.map((l) => [l.id, l.words]))
  expect(words['history:month']).toBe('📈 Nov: 1200 turns, +20% on Oct')
  expect(words['history:bars']).toContain('Sep to Nov')
  // The bars stand against the busiest month, not against each other, so a quiet month still
  // reads as the share of work it was
  expect(words['history:bars']).toContain('▅▆█')
  // The hours are summed over every month and named in order
  // Work at 10 and at 21 is a day that runs from one to the other, not two separate peaks
  expect(words['history:hours']).toBe('🕐 Mostly at work between 10:00 and 22:00')
  // The section is about the work: nothing in it claims a first the archive only happened to see
  expect(lines.filter((l) => l.id.startsWith('history:first'))).toEqual([])
  expect(words['history:level:12']).toBe('🎓 Trainer Lv. 12 · Oct 30')
  // The levels come newest first, and only so many
  expect(lines.filter((l) => l.id.startsWith('history:level')).map((l) => l.id)).toEqual(['history:level:12', 'history:level:7'])
  expect(words['history:best']).toBe('⭐ Busiest day: Nov 2, 160 turns')
  // The day at hand is a candidate of its own, as the tallies take it in only once it ends
  const today = { ...save, day: { day: '2026-11-16', turns: 400, hours: { '10': 400 } } }
  expect(Object.fromEntries(historyLines(today).map((l) => [l.id, l.words]))['history:best']).toBe('⭐ Busiest day: Nov 16, 400 turns')
  // And its hours are summed with the years', so today's work shows the day it is had
  expect(Object.fromEntries(historyLines(today).map((l) => [l.id, l.words]))['history:hours']).toBe('🕐 Mostly at work between 10:00 and 22:00')
  const began = save.journeyStart
  expect(monthsSince('2026-09-01', began, NOW)).toBe('Months counted since Sep 1')
  // A journey begun after the counting has nothing to miss, so the line stays away
  expect(monthsSince('2026-09-01', new Date(2026, 9, 1).getTime(), NOW)).toBeNull()
  expect(monthsSince('2026-09-01', undefined, NOW)).toBeNull()
  // And once a season of months stands behind it, it stops explaining itself
  expect(monthsSince('2026-09-01', began, new Date(2027, 0, 15).getTime())).toBeNull()
  // With no hour to measure the season against, and with no day counted from, nothing is said
  expect(monthsSince('2026-09-01', began, undefined as any)).toBeNull()
  expect(monthsSince(null, began, NOW)).toBeNull()
})

test('the busiest day is the busiest of every tally that keeps one, the years among them', () => {
  S.language = 'en'
  // The archive's months know of a 160-turn day; the year, counting long before the archive
  // began, knows of a far bigger one, and the Trainer Card has been showing it all along
  const older = { ...save, year: { year: 2026, bestDay: { day: '2026-11-01', turns: 189 } } }
  const words = Object.fromEntries(historyLines(older).map((l) => [l.id, l.words]))
  expect(words['history:best']).toBe('⭐ Busiest day: Nov 1, 189 turns')
  // A year with no busier day of its own leaves the months' to stand
  const quiet = { ...save, lastYear: { year: 2025, bestDay: { day: '2025-03-04', turns: 12 } } }
  expect(Object.fromEntries(historyLines(quiet).map((l) => [l.id, l.words]))['history:best']).toBe('⭐ Busiest day: Nov 2, 160 turns')
})

test('the work the section is about: the best month, the days of the week, and the pace of a day', () => {
  S.language = 'en'
  const worked = {
    ...save,
    year: { year: 2026, turns: 3000, workMs: 90 * 3600000, days: 18, hours: { '10': 300 }, weekdays: { '1': 100, '2': 400, '3': 250, '4': 50 } },
  }
  const words = Object.fromEntries(historyLines(worked).map((l) => [l.id, l.words]))
  // October's 1000 beats September's 800 and November's 1200 is the month still running
  expect(words['history:topmonth']).toBe('📅 Best month: Nov, 1200 turns')
  expect(words['history:weekday']).toBe('📆 Most often on Tuesdays')
  expect(words['history:pace']).toBe('⏱ 5 h a day, over 18 days of work')
  // The day at hand stays out of the average till it is done, so a morning's half hour never
  // pulls it down; its weekday still counts among the days of the week
  const today = { ...worked, day: { day: '2026-11-16', turns: 40, workMs: 2 * 3600000, weekdays: { '0': 900 } } }
  const now = Object.fromEntries(historyLines(today).map((l) => [l.id, l.words]))
  expect(now['history:pace']).toBe('⏱ 5 h a day, over 18 days of work')
  expect(now['history:weekday']).toBe('📆 Most often on Sundays')
  // One month alone is no best month, and a save that has not worked has no pace
  expect(historyLines({ ...save, archive: { ...save.archive, months: [] } }).some((l) => l.id === 'history:topmonth')).toBe(false)
  expect(historyLines(save).some((l) => l.id === 'history:pace')).toBe(false)
  // A week not yet come round says nothing of its busiest day: one day alone always is
  const fresh = { ...worked, year: { ...worked.year, weekdays: { '0': 900 } } }
  expect(historyLines(fresh).map((l) => l.id)).not.toContain('history:weekday')
})

test('what the work cost: the calls, the turns you stopped, the span of a day, the tokens', () => {
  S.language = 'en'
  const worked = {
    ...save,
    year: {
      year: 2026, turns: 1650, days: 17, workMs: 90 * 3600000, spanMs: 160 * 3600000, spanDays: 17, spanWorkMs: 90 * 3600000,
      tokensIn: 9000000, tokensOut: 400000, tokensCache: 31000000,
      models: { 'claude-opus-5': 1500, 'claude-sonnet-5-5': 150 },
      calls: { done: 12800, failed: 390, denied: 24, refused: 6, stopped: 40 },
      ends: { answer: 1600, aborted: 44, error: 6 },
    },
  }
  const words = Object.fromEntries(historyLines(worked).map((l) => [l.id, l.words]))
  // A call you turned down is not a call that broke: the two are counted apart
  // The calls cut short with their turn are named, rather than left to lower the share unsaid
  expect(words['history:calls']).toBe('🔧 13260 tool calls · 97% went through · 40 cut short · 30 you turned down')
  expect(words['history:ends']).toBe('✋ 44 you stopped · 6 broke off')
  // The span is the day end to end, and what of it was not work is the breaks: the hours of work
  // are the pace line's to give, so the two never set two figures for them side by side
  expect(words['history:span']).toBe('⏳ A day of work runs 9 h, 4 h of it breaks')
  expect(words['history:tokens']).toBe('🧮 40,400,000 tokens · 78% from the cache')
  // Writing the cache is input read in too: it counts in the whole and in what the share is of
  const written = { ...worked, year: { ...worked.year, tokensCacheWrite: 10000000 } }
  expect(Object.fromEntries(historyLines(written).map((l) => [l.id, l.words]))['history:tokens']).toBe('🧮 50,400,000 tokens · 62% from the cache')
  // Days counted before spans were kept do not water the span down
  const older = { ...worked, year: { ...worked.year, days: 30, workMs: 200 * 3600000, spanMs: 8 * 3600000, spanDays: 1, spanWorkMs: 5 * 3600000 } }
  expect(Object.fromEntries(historyLines(older).map((l) => [l.id, l.words]))['history:span']).toBe('⏳ A day of work runs 8 h, 3 h of it breaks')
  // The day at hand, half done, leaves the average as it stands till it folds
  const today = { ...older, day: { day: '2026-11-16', turns: 10, firstAt: Date.UTC(2026, 10, 16, 9), lastAt: Date.UTC(2026, 10, 16, 10), spanWorkMs: 3600000 } }
  expect(Object.fromEntries(historyLines(today).map((l) => [l.id, l.words]))['history:span']).toBe('⏳ A day of work runs 8 h, 3 h of it breaks')
  // Several sessions at once can do more work than the day spans: no breaks to speak of, none said
  const busy = { ...older, year: { ...older.year, spanWorkMs: 11 * 3600000 } }
  expect(Object.fromEntries(historyLines(busy).map((l) => [l.id, l.words]))['history:span']).toBe('⏳ A day of work runs 8 h')
  expect(words['history:model']).toBe('🤖 Mostly claude-opus-5')
  // A save that has none of it says none of it
  const bare = historyLines(save).map((l) => l.id)
  for (const id of ['history:calls', 'history:ends', 'history:span', 'history:tokens', 'history:model']) expect(bare).not.toContain(id)
  // Turns that all answered leave nothing to say about how they ended
  const clean = { ...worked, year: { ...worked.year, ends: { answer: 1600 } } }
  expect(historyLines(clean).map((l) => l.id)).not.toContain('history:ends')
})

test('the working window is the fewest hours side by side that hold most of the turns', () => {
  // The day the window was built for: flat from 13:00 on, so no two hours stand out, and the
  // window says where the day begins and ends instead
  const day = { '12': 1, '13': 5, '14': 6, '15': 10, '16': 8, '17': 5, '18': 7, '19': 6, '20': 6 }
  expect(windowOf(day)).toEqual({ start: 14, length: 7 })
  // Round past midnight, for work that runs into the night
  expect(windowOf({ '22': 30, '23': 40, '0': 20, '1': 10, '13': 2 })).toEqual({ start: 22, length: 3 })
  // Too few turns to say anything about you rather than about chance
  expect(windowOf({ '0': 1, '15': 1 })).toBeNull()
  expect(windowOf({})).toBeNull()
  // Hours as the store keeps them, two figures, and as a test may write them, one
  expect(windowOf({ '09': 40, 14: 60 })).toEqual(windowOf({ 9: 40, '14': 60 }))
})

test('the runs: the longest without an error, as time and as calls, and the most errors in a row', () => {
  S.language = 'en'
  const ran = { ...save, year: { year: 2026, bestCleanMs: 3 * 3600000, bestOkRun: 412, bestFailRun: 7 } }
  const words = Object.fromEntries(historyLines(ran).map((l) => [l.id, l.words]))
  expect(words['history:clean']).toBe('🛡 Longest without an error: 3 h of work, 412 calls in a row')
  expect(words['history:failrun']).toBe('❌ Most errors in a row: 7')
  // The day at hand counts for the bests, as no year holds it yet
  const today = { ...ran, day: { day: '2026-11-16', turns: 10, bestOkRun: 500 } }
  expect(Object.fromEntries(historyLines(today).map((l) => [l.id, l.words]))['history:clean']).toBe('🛡 Longest without an error: 3 h of work, 500 calls in a row')
  // One failed call alone is no run of them
  const once = { ...save, year: { year: 2026, bestFailRun: 1 } }
  expect(historyLines(once).map((l) => l.id)).not.toContain('history:failrun')
})

test('a save with nothing counted yet says nothing, and one month alone has nothing to compare', () => {
  expect(historyLines({} as any)).toEqual([])
  expect(monthsSince(null, Date.now(), NOW)).toBeNull()
  const one = { archive: { months: [] }, month: month('2026-11', 10) } as any
  expect(historyLines(one).map((l) => l.id)).toEqual([])
})

test("a month put away reads as the Journal's own line, at the month's own end", () => {
  S.language = 'en'
  const summary = monthSummary(month('2026-10', 1240, { days: 18, caught: 9, workMs: 42 * 3600000 }))
  expect(summary.text).toBe('Oct in review: 18 days, 1240 turns, 9 caught, 42 h')
  // It sits at the end of the month it sums up, not at the hour the fold ran, and it is a
  // summary of the same kind as the week's, so the Days filter holds it
  expect(summary.kind).toBe('day')
  expect(new Date(summary.at).getMonth()).toBe(9)
  expect(new Date(summary.at).getDate()).toBe(31)
  // A month with nothing caught says nothing of it
  expect(monthSummary(month('2026-10', 5)).text).toBe('Oct in review: 20 days, 5 turns')
})

test('the History reads as Polish in the Polish version, months by name and hours in the order of the day', () => {
  const save = {
    journeyStart: new Date(2026, 7, 1).getTime(),
    archive: {
      since: '2026-09-01',
      months: [month('2026-09', 300), month('2026-10', 500)],
      marks: {},
      reached: {},
    },
    month: month('2026-11', 600),
    year: { year: 2026, turns: 1400, hours: { 9: 40, 14: 60 } },
  } as any
  S.language = 'pl'
  try {
    const words = Object.fromEntries(historyLines(save).map((l) => [l.id, l.words]))
    // A month's name is its own word, never the first word of a date: Polish puts the day first
    expect(words['history:month']).toContain('lis')
    expect(words['history:month']).not.toContain('1:')
    expect(words['history:bars']).toContain('wrz')
    expect(words['history:bars']).toContain('lis')
    expect(monthSummary(month('2026-10', 5)).text).toContain('paź')
    // The busiest hours run in the order of the day, each two figures wide
    // The working window, from the first busy hour to the end of the last
    expect(words['history:hours']).toBe('🕐 Pracujesz głównie między 09:00 a 15:00')
  } finally {
    S.language = 'en'
  }
})
