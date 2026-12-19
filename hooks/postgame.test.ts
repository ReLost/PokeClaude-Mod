import { test, expect } from '../tests/kit.ts'
import { HOUR, PANE, run, startedWith, working } from '../tests/helpers.ts'
import { beatOpen, dueBeats, inMainStory, storyBeats, storyOf } from './story.js'
import { trophiesOf, trophyLines, withBattle } from './trophies.js'
import { LETTER_TEXTS, letterOf, letterPhase, letterTurn } from './letters.js'
import { legendsOnTrips } from './play/legends.js'
import { xpAt } from './levels.js'
import { S } from './state.js'
import { dayKey } from './dates.js'

// After the Hall of Fame: Team Rocket's return, the Trainer Card's trophy case, and your rival
// Blue's weekly letters

const BEATS = storyBeats('charmander')
const FULL = { value: 100, at: 0 }
const mainWon = () => storyOf({ beats: Object.fromEntries(BEATS.filter(inMainStory).map((b) => [b.key, { step: b.trainers.length, won: 1 }])) })

test("Team Rocket's return opens only once you are in the Hall of Fame, after Silph Co., each beat on its place's day in turn", () => {
  const was = S.league
  try {
    expect(BEATS.filter((b) => !inMainStory(b) && !b.johto && !b.orange).map((b) => [b.key, b.at])).toEqual([['return1', 'Celadon City'], ['return2', 'Cinnabar Mansion'], ['return3', 'Route 23']])
    const story = mainWon()
    const [first, second] = BEATS.filter((b) => b.fame)
    S.league = { next: 0, run: [], fame: [] }
    expect(beatOpen(story, first, 8)).toBe(false)
    S.league = { next: 0, run: [], fame: [{ at: 1, team: ['charizard'] }] }
    expect(beatOpen(story, first, 8)).toBe(true)
    expect(beatOpen(story, second, 8)).toBe(false)
    expect(dueBeats(story, BEATS, { places: ['Celadon City'], badges: 8, today: '2026-11-13' }).map((d) => d.trainer.key)).toEqual(['return1-1'])
    // Giovanni waits last, at a level above the Champion's
    const boss = BEATS.find((b) => b.key === 'return3').trainers[0]
    expect([boss.leader, Math.max(...boss.team.map(([, level]) => level))]).toEqual(['Giovanni', 65])
  } finally {
    S.league = was
  }
})

test("legends come on trips once the story before the Hall of Fame is won, Team Rocket's return aside", () => {
  const was = { league: S.league, story: S.story, storyBeats: S.storyBeats }
  try {
    Object.assign(S, { league: { next: 0, run: [], fame: [{ at: 1, team: [] }] }, story: mainWon(), storyBeats: BEATS })
    expect(legendsOnTrips()).toBe(true)
  } finally {
    Object.assign(S, was)
  }
})

test('the trophy case counts the Plateau and rematches won from now on, and the longest run of wins, a loss ending the run', () => {
  let trophies = trophiesOf(null)
  trophies = withBattle(trophies, { key: 'lorelei', league: true, rematch: null }, true, '2026-11-13')
  trophies = withBattle(trophies, { key: 'rematch-brock', league: false, rematch: 'brock' }, true, '2026-11-14')
  trophies = withBattle(trophies, { key: 'bruno', league: true, rematch: null }, false, '2026-11-14')
  trophies = withBattle(trophies, { key: 'lorelei', league: true, rematch: null }, true, '2026-11-15')
  expect(trophies).toEqual({
    since: '2026-11-13',
    league: { lorelei: { wins: 2, first: '2026-11-13', last: '2026-11-15' } },
    rematch: { brock: { first: '2026-11-14', last: '2026-11-14' } },
    streak: 1, best: 2, bestAt: '2026-11-14',
  })
  // A broken save keeps what is sound
  expect(trophiesOf({ since: 'soon', league: { lance: { wins: 'x' }, bruno: { wins: 1, first: '2026-11-01', last: '2026-11-02' } }, best: -3 })).toEqual({
    since: null, league: { bruno: { wins: 1, first: '2026-11-01', last: '2026-11-02' } }, rematch: {}, streak: 0, best: 0, bestAt: null,
  })
})

test('the trophy case shows what the save kept before it, the Hall of Fame, rematches, the Battle Tower, and Team Rocket stopped, with its own counts', () => {
  const save = {
    league: { fame: [{ at: new Date(2026, 10, 1, 12).getTime(), team: [] }, { at: new Date(2026, 10, 9, 12).getTime(), team: [] }] },
    rematches: { brock: { day: '2026-11-10', wins: 2 } },
    tower: { best: 7, runs: 3 },
    trophies: { since: '2026-11-13', league: { lorelei: { wins: 1, first: '2026-11-13', last: '2026-11-13' } }, streak: 2, best: 2, bestAt: '2026-11-13' },
    story: { beats: { return3: { step: 1, won: new Date(2026, 10, 14, 12).getTime() } } },
  }
  const lines = trophyLines(save)
  expect(lines.map((l) => l.id)).toEqual(['trophy:fame', 'trophy:league', 'trophy:rematch', 'trophy:tower', 'trophy:streak', 'trophy:rocket'])
  expect(lines.map((l) => l.words)).toEqual([
    '🏆 Hall of Fame × 2 · first Nov 1, 2026 · last Nov 9, 2026',
    '🎖 Elite Four and Champion: Lorelei × 1',
    '🔁 Rematches: Brock × 2',
    '🗼 Battle Tower · best streak 7 · runs 3',
    '🔥 Longest run of wins: 2 · Nov 13, 2026',
    '🚀 Team Rocket stopped for good · Nov 14, 2026',
  ])
  expect(trophyLines({})).toEqual([])
})

test("your rival's letter comes on the week's 6th to 10th answered turn, the same week the same letter, as the story stands", () => {
  const weeks = Array.from({ length: 30 }, (_, i) => dayKey(new Date(2026, 0, 5 + 7 * i).getTime()))
  for (const week of weeks) expect(letterTurn(week)).toBeGreaterThanOrEqual(6)
  for (const week of weeks) expect(letterTurn(week)).toBeLessThanOrEqual(10)
  expect(new Set(weeks.map(letterTurn)).size).toBeGreaterThan(1)
  expect([letterPhase({ champion: false, rocketBack: false }), letterPhase({ champion: true, rocketBack: false }), letterPhase({ champion: true, rocketBack: true })]).toEqual(['road', 'champion', 'rocket'])
  const letter = letterOf('2026-11-09', 'road', 8)
  expect(letterOf('2026-11-09', 'road', 8)).toEqual(letter)
  expect(LETTER_TEXTS).toContain(letter.text)
  expect(letter.n).toBe(8)
  expect(new Set(weeks.map((week) => letterOf(week, 'road', 2).text)).size).toBeGreaterThan(2)
})

test('with debug on, /pokemon letter has your rival write one into the Journal, signed, with a small toast', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { debug: true, mon: 'haunter', story: { beats: { rival1: { step: 1, won: 1 } } }, stats: { haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true } } }
  const { toasts } = await working($, on, saved)
  expect(await run($, 'letter')).toBe('Your rival Blue wrote you a letter, in the Journal.')
  const letters = saved.journal.filter((e) => e.kind === 'letter')
  expect(letters).toHaveLength(1)
  expect(letters[0].text).toMatch(/ — Blue$/)
  expect(toasts.some((line) => line.startsWith('✉️ A letter from your rival Blue'))).toBe(true)
})

test('your rival drops by with his letter, his picture and the letter over the scene for a moment', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { debug: true, mon: 'haunter', showAll: true, story: { beats: { rival1: { step: 1, won: 1 } } }, stats: { haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true } } }
  const { clock } = await startedWith($, on, saved, HOUR)
  const view = await $.ui.mount({ ...PANE, requestId: 'pokemon', surface: 'desktop' })
  await clock.advance(100)
  await run($, 'letter')
  await clock.advance(100)
  const letter = saved.journal.find((e) => e.kind === 'letter').text.replace(/ — Blue$/, '')
  const drawn = JSON.stringify(await view.drawn())
  expect(drawn).toContain('Rival Blue')
  expect(drawn).toContain('✉️')
  expect(drawn).toContain(JSON.stringify(letter).slice(1, 40))
  // Twelve seconds on he is gone, the letter kept in the Journal
  await clock.advance(13000)
  expect(JSON.stringify(await view.drawn())).not.toContain('Rival Blue')
})

test('a trainer battle won goes into the trophy case, its run of wins counted', { timeoutMs: 120000 }, async ($, on) => {
  const saved: Record<string, any> = { debug: true, mon: 'haunter', bag: {}, story: { beats: {} }, stats: { haunter: { xp: xpAt(40), food: FULL, happiness: FULL, caught: true } } }
  const { clock, toasts } = await working($, on, saved)
  expect(await run($, 'story rocket1')).toBe('You meet Team Rocket Grunt.')
  await clock.advance(10000)
  for (let k = 0; k < 40 && !toasts.some((line) => line.startsWith('You beat Team Rocket Grunt!')); k++) {
    await $.tool.call({ tool: 'Read', file_path: '/work/a.ts' })
    await clock.advance(9000)
  }
  await clock.advance(1000)
  expect(saved.trophies).toMatchObject({ streak: 1, best: 1, since: expect.stringMatching(/^\d{4}-\d\d-\d\d$/) })
})
