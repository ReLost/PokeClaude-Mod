import { test, expect, mock } from '../tests/kit.ts'
import { run, working } from '../tests/helpers.ts'
import { cardHtml } from './card.js'
import { displayName } from './names.js'
import { withDayFolded } from './periods.js'
import { seededYear, yearLines, yearText, yearView } from './yearly.js'
import { S } from './state.js'
import { t } from './i18n.js'

const day = (date: string, extra: Record<string, any> = {}) => ({ day: date, turns: 0, caught: 0, hatched: 0, evolved: 0, levels: {}, ...extra })

test('a finished day folds into the year: counts summed, maps merged, the busiest day and the best run of days kept', () => {
  let year = null
  for (const d of [
    day('2026-11-01', { turns: 10, caught: 2, workMs: 3600000, tools: { Read: 5 }, projects: { 'my-app': 10 }, levels: { gengar: 2 } }),
    day('2026-11-02', { turns: 30, tools: { Read: 1, Bash: 9 }, levels: { gengar: 1, pidgey: 4 } }),
    day('2026-11-03', { turns: 5 }),
    day('2026-11-05', { turns: 1, rains: 2 }),
  ]) year = withDayFolded(year, d).tally
  expect(year).toMatchObject({
    year: 2026, since: '2026-11-01', days: 4, turns: 46, caught: 2, workMs: 3600000, rains: 2,
    tools: { Read: 6, Bash: 9 }, projects: { 'my-app': 10 }, levels: { gengar: 3, pidgey: 4 },
    bestDay: { day: '2026-11-02', turns: 30 }, streak: { best: 3, run: 1, last: '2026-11-05' },
  })
  // A day with no turn counts for nothing but its tallies
  expect(withDayFolded(year, day('2026-11-06', { caught: 1 })).tally).toMatchObject({ days: 4, caught: 3, streak: { run: 1 } })
})

test('a day of a new year starts its tally and hands back the year it ends', () => {
  const old = withDayFolded(null, day('2026-12-31', { turns: 3 })).tally
  const { tally, finished } = withDayFolded(old, day('2027-01-01', { turns: 2 }))
  expect(finished).toBe(old)
  expect(tally).toMatchObject({ year: 2027, since: '2027-01-01', turns: 2, streak: { best: 1 } })
})

test('a year starts from the catches of it the Pokédex tells, and the view folds today in', () => {
  const at = (m: number, d: number, y = 2026) => new Date(y, m - 1, d).getTime()
  const dex = {
    pidgey: { seen: at(3, 1), caught: at(3, 1), catches: 3, lastCaught: at(10, 1) },
    gastly: { seen: at(2, 1, 2025), caught: at(2, 1, 2025), catches: 2, lastCaught: at(10, 2) },
    porygon: { seen: at(10, 3), caught: at(10, 3), catches: 1, shiny: true, story: 'Came when…' },
    rattata: { seen: at(10, 4) },
  }
  expect(seededYear(dex, 2026, '2026-10-29')).toMatchObject({ caught: 5, shiny: 1, specials: { porygon: 1 } })
  const view = yearView({ dex, day: day('2026-10-29', { turns: 4, caught: 1 }) }, 2026)
  expect(view).toMatchObject({ since: '2026-10-29', caught: 6, turns: 4, days: 1 })
  expect(yearView({ dex, day: day('2026-10-29') }, 2025)).toBe(null)
})

test('/pokemon year tells the year in rows, a partial year since when it was counted', () => {
  const view = withDayFolded(null, day('2026-10-29', {
    turns: 61, caught: 3, workMs: 2 * 3600000, levels: { gengar: 2 }, tools: { Read: 1203, 'skill:translate': 4, mcp__github__search: 2 },
    projects: { 'my-app': 60, 'side-project': 1 }, specials: { snorlax: 1 }, rains: 1, bugsFixed: 2,
  })).tally
  const dex = { gengar: { seen: 1, caught: new Date(2026, 9, 29).getTime() } }
  expect(yearText(view, dex, displayName)).toBe([
    '2026 in review (counted since Oct 29):',
    '  Mons      3 caught, 1 new species',
    '  Favorite  Gengar, +2 levels',
    '  Work      61 turns over 1 day, 2 h with Claude',
    '  Streak    1 day in a row; busiest Oct 29, 61 turns',
    '  Tools     Read 1,203 · translate (skill) 4 · search (github) 2',
    '  Projects  my-app 60 · side-project 1',
    '  Specials  Snorlax',
    '  Weather   1 rain, 2 Bugs fixed',
  ].join('\n'))
})

test("the year's labels pad to the longest in the language picked and two more, in Polish too", () => {
  const view = withDayFolded(null, day('2026-10-29', { turns: 61, caught: 3, levels: { gengar: 2 }, tools: { Read: 12 }, projects: { 'my-app': 60 }, specials: { snorlax: 1 }, rains: 1 })).tally
  const dex = { gengar: { seen: 1, caught: new Date(2026, 9, 29).getTime() } }
  S.language = 'pl'
  try {
    const labels = ['Mons', 'Favorite', 'Work', 'Streak', 'Tools', 'Projects', 'Specials', 'Weather'].map((label) => t(label))
    const width = Math.max(...labels.map((label) => label.length)) + 2
    const lines = yearLines(view, dex, displayName)
    expect(lines.map((line) => line.slice(0, width))).toEqual(labels.map((label) => label.padEnd(width)))
    for (const line of lines) expect(line[width]).not.toBe(' ')
    expect(yearText(view, dex, displayName).split('\n').slice(1)).toEqual(lines.map((line) => '  ' + line))
  } finally {
    S.language = 'en'
  }
})

test('an answered turn tallies its time, project, and tools, and the next day folds the last into the year', async ($, hooks) => {
  hooks('turn.complete', () => ({ text: '' }))
  // The day before the tests' clock, as a session left it
  const saved: Record<string, any> = { day: day('1969-12-31', { turns: 7, tools: { Bash: 2 } }) }
  await working($, hooks, saved)
  await $.tool.call({ tool: 'Read', file_path: '/work/a.ts' })
  await $.tool.call({ tool: 'Skill', skill: 'translate' })
  await $.turn.complete({ turnId: 't', answer: 'ok', durationMs: 90000, isAborted: false, reason: 'answer' })
  expect(saved.day).toMatchObject({ day: '1970-01-01', turns: 1, workMs: 90000, projects: { work: 1 }, tools: { 'skill:translate': 1 } })
  expect(saved.day.tools.Read).toBeGreaterThanOrEqual(1)
  // 1969 ended, so its tally is the last year's, told in the journal
  expect(saved.lastYear).toMatchObject({ year: 1969, turns: 7, tools: { Bash: 2 } })
  expect(saved.year).toBeUndefined()
  expect(saved.journal.some((e) => e.kind === 'year' && e.text.startsWith('1969 in review: '))).toBe(true)
  expect(await run($, 'year')).toMatch(/^1970 in review \(counted since Jan 1\)|^1970 in review:/)
})

test("a year's tally broken in the save starts over, rather than ending as a year gone by", async ($, hooks) => {
  hooks('turn.complete', () => ({ text: '' }))
  // The day before the tests' clock, as a session left it
  const saved: Record<string, any> = { year: [], day: day('1969-12-31', { turns: 2 }) }
  await working($, hooks, saved)
  await $.turn.complete({ turnId: 't', answer: 'ok', durationMs: 1000, isAborted: false, reason: 'answer' })
  expect(saved.lastYear).toMatchObject({ year: 1969, turns: 2 })
  expect(await run($, 'year')).toMatch(/^1970 in review/)
})

test('the year in review opens behind the mon\'s pane once, the first desktop session from Dec 31 on', async ($, on) => {
  const saved: Record<string, any> = { mon: 'haunter', lastYear: withDayFolded(null, day('2026-11-02', { turns: 9 })).tally }
  const opened: string[] = []
  const clock = mock.clock(on, { now: new Date(2027, 0, 3, 12).getTime() })
  on('store.get', ($, e) => ({ value: saved[e.key] }))
  on('store.set', ($, e) => {
    saved[e.key] = structuredClone(e.value)
    return { value: undefined }
  })
  on('store.keys', () => ({ value: Object.keys(saved) }))
  on('store.delete', ($, e) => {
    delete saved[e.key]
    return { value: undefined }
  })
  on('env.get', () => ({ value: undefined }))
  on('session.start', () => ({ cwd: '/' }))
  on('session.surfaces', () => ({ value: ['terminal', 'desktop'] }))
  on('command.register', () => ({ value: undefined }))
  on('ui.open', ($, e) => {
    opened.push(e.id)
    return { value: { isPlaced: true } }
  })
  on('ui.close', () => ({ value: undefined }))
  on('ui.toast', () => ({ value: undefined }))
  on('ui.log', () => ({ value: undefined }))
  on('ui.blit', () => ({ value: {} }))
  on('agent.list', () => ({ value: [] }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await clock.advance(100)
  expect(opened).toContain('year')
  expect(opened.at(-1)).toBe('pokemon')
  expect(saved.yearShown).toBe(2026)
  const view = await $.ui.mount({
    plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'year',
    props: { title: '2026 in review', isFocused: false, bodyColumns: 60, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} },
  })
  const texts: string[] = []
  const walk = (n) => {
    if (typeof n === 'string') return texts.push(n)
    if (n && typeof n === 'object') for (const c of n.children ?? n.props?.children ?? []) walk(c)
  }
  walk(await view.drawn())
  expect(texts).toContain('2026 in review (counted since Nov 2)')
  expect(texts).toContain('Work')
  expect(texts.some((t) => t.includes('9 turns over 1 day'))).toBe(true)
  opened.length = 0
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await clock.advance(100)
  expect(opened).not.toContain('year')
})

test('the Trainer Card shows the year so far, its mons and its work apart, the projects worked on left off it', () => {
  const at = new Date(2026, 10, 2, 12).getTime()
  const html = cardHtml({ day: day('2026-11-02', { turns: 9, caught: 2, projects: { 'secret-project': 9 } }) }, at)
  expect(html).not.toContain('secret-project')
  expect(html).not.toContain('Projects')
  expect(html).toContain('2026 in review (counted since Nov 2)')
  expect(html).toContain('<div><h3>Mons</h3><dl><dt>Caught</dt><dd>2</dd>')
  expect(html).toContain('<div><h3>Work</h3><dl><dt>Turns</dt><dd>9 turns over 1 day</dd><dt>Time</dt><dd>0 min with Claude</dd>')
  expect(cardHtml({}, at)).not.toContain('in review')
})
