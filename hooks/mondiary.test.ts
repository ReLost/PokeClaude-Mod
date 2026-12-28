import { test, expect } from '../tests/kit.ts'
import { ANSWERED, PANE, startedWith } from '../tests/helpers.ts'
import { sinceDay } from './dates.js'
import { DIARY_MAX, diaryOf, diaryText, KEPT_MAX, pageOf, withPage, withStar, writerOf } from './diary.js'
import { crayon, drawingOf, printSvg } from './diary-art.js'
import { GAMES, OWN_WORDS, voiceOf, VOICES } from './diarywords.js'
import { SPRITES } from './frames.js'
import { xpAt } from './levels.js'
import { S } from './state.js'
import { MON_TYPES } from './types.js'

// The mon's diary: who writes a day's page, what it tells, and its tab

const worked = (more = {}) => ({ day: '2026-12-25', turns: 120, hours: { '10': 80, '11': 40 }, places: { '3': 120 }, moments: { 'lead:haunter': 120 }, ...more })
const inPolish = (fn: () => void) => {
  S.language = 'pl'
  try {
    fn()
  } finally {
    S.language = 'en'
  }
}

test('the mon on show for the most turns writes, one that evolved as what it became, an old day by its time together', () => {
  expect(writerOf(worked({ moments: { 'lead:haunter': 10, 'lead:doduo': 30 } }))).toBe('doduo')
  // Charmander's turns and Charmeleon's are one mon's
  expect(writerOf(worked({ moments: { 'lead:charmander': 20, 'lead:charmeleon': 15, 'lead:doduo': 30, 'evolve:charmeleon': 1 } }))).toBe('charmeleon')
  expect(writerOf({ day: '2026-12-25', turns: 3, together: { pidgey: 50, onix: 900 } })).toBe('onix')
  // A mon this version has no picture of, and a day without one, write nothing
  expect(writerOf(worked({ moments: { 'lead:not-a-mon': 9 } }))).toBe(null)
  expect(pageOf({ day: '2026-12-25', turns: 5 }, 0)).toBe(null)
  expect(pageOf(worked({ turns: 0 }), 0)).toBe(null)
})

test('a page tells the rare things first, three at most, the place only while there is room, and never of a project', () => {
  const plain = pageOf(worked(), 0)
  expect(plain.lines).toHaveLength(3)
  expect(plain.mon).toBe('haunter')
  expect(plain.night).toBe(false)
  const full = pageOf(worked({ projects: { 'secret-project': 9 }, caught: 65, levels: { haunter: 3 }, bugsFixed: 2, moments: { 'lead:haunter': 120, 'new:gastly': 1, 'new:pidgey': 1, 'lost:Misty': 2, 'badge:Brock': 1 } }), 0)
  expect(full.lines).toHaveLength(5)
  expect(full.lines[1]).toContain('Brock')
  expect(full.lines[2]).toContain('Misty')
  expect(full.lines[3]).toContain('Gastly')
  expect(full.drawn).toEqual(['haunter', 'gastly'])
  expect(JSON.stringify(full)).not.toContain('secret-project')
  // A leader lost to and then beaten the same day is only beaten
  const beaten = pageOf(worked({ moments: { 'lead:haunter': 120, 'lost:Misty': 2, 'badge:Misty': 1 } }), 0)
  expect(beaten.lines.filter((line: string) => line.includes('Misty'))).toHaveLength(1)
  // Drake gives a trophy, not a badge, so the day is a Champion's
  const drake = pageOf(worked({ moments: { 'lead:haunter': 120, 'lost:Drake': 1, 'title:Drake': 1 } }), 0)
  expect(drake.lines.some((line: string) => line.includes('Champions'))).toBe(true)
  expect(drake.lines.some((line: string) => line.includes('Drake'))).toBe(false)
  // Most of the day after dark
  expect(pageOf(worked({ hours: { '01': 90, '14': 20 } }), 0).night).toBe(true)
})

test('a mon never tells of itself as of another, nor claims a game, turns or levels not its own', () => {
  const page = (moments: Record<string, number>, more = {}) => pageOf(worked({ turns: 50, moments, ...more }), 0)
  // Caught, hatched or shiny, then on show the same day
  for (const what of ['new', 'shiny', 'hatch']) {
    const own = page({ 'lead:snorlax': 40, [what + ':snorlax']: 1 })
    expect(own.drawn).toEqual(['snorlax'])
    expect(own.lines).toHaveLength(3)
  }
  // Caught as Pichu, evolved twice: one evolution told, its levels together
  const grown = page({ 'lead:pichu': 5, 'lead:raichu': 30, 'new:pichu': 1, 'evolve:pikachu': 1, 'evolve:raichu': 1 }, { levels: { pikachu: 6, raichu: 1, onix: 9 } })
  expect(grown.mon).toBe('raichu')
  expect(grown.drawn).toEqual(['raichu'])
  expect(grown.lines.filter((line: string) => line.includes('volve'))).toHaveLength(1)
  expect(grown.lines.join()).toContain('7 levels')
  // A Pichu is family to a Pikachu, though no Kanto evolution
  expect(page({ 'lead:pikachu': 40, 'new:pichu': 1 }).lines.join()).toContain("that's family")
  // Another's game isn't the writer's
  expect(page({ 'lead:pikachu': 40, 'lead:doduo': 10, 'play:hide:gengar:doduo': 1 }).lines.join()).not.toContain('Gengar')
  expect(page({ 'lead:pikachu': 40, 'play:hide:gengar:pikachu': 1 }).lines.join()).toContain('Gengar')
  // Its own turns, and a shiny told once
  expect(pageOf(worked({ turns: 50, moments: { 'lead:pikachu': 40, 'lead:doduo': 10 } }), 0).lines.at(-1)).toContain('40 turns')
  expect(page({ 'lead:pikachu': 40, 'new:magikarp': 1, 'shiny:magikarp': 1 }).lines.filter((line: string) => line.includes('Magikarp'))).toHaveLength(1)
  // Lost to Lorelei in the morning, the League won by the evening
  expect(page({ 'lead:pikachu': 40, 'lost:Lorelei': 1, 'beat:Lorelei': 1 }, { champions: 1 }).lines.join()).not.toContain('Lorelei')
})

test('two like days in a row read differently, for every kind', () => {
  const day = { caught: 9, levels: {}, hours: { '01': 5, '10': 60 } }
  for (const mon of Object.keys(MON_TYPES)) {
    const same = worked({ ...day, moments: { ['lead:' + mon]: 60, ['play:hide:gengar:' + mon]: 1 } })
    for (let written = 0; written < 12; written++) {
      const [one, next] = [pageOf(same, written), pageOf(same, written + 1)]
      expect(one.lines[0]).not.toBe(next.lines[0])
      expect(one.lines.join()).not.toBe(next.lines.join())
      for (const line of one.lines) expect(line).not.toMatch(/[{}]|undefined/)
    }
  }
})

test('every voice has a line for every topic, every kind a voice, and each line fills in both languages', () => {
  const topics = Object.keys(VOICES.merry)
  for (const voice of Object.values(VOICES)) expect(Object.keys(voice)).toEqual(topics)
  for (const mon of Object.keys(MON_TYPES)) expect(Object.hasOwn(VOICES, voiceOf(mon))).toBe(true)
  for (const mon of Object.keys(OWN_WORDS)) expect(Object.hasOwn(MON_TYPES, mon)).toBe(true)
  const moments = ['new:onix', 'new:haunter', 'hatch:togepi', 'shiny:mew', 'evolve:raichu', 'faint:gastly', 'badge:Brock', 'lost:Misty', ...Object.keys(GAMES).map((game) => 'play:' + game + ':mew:')]
  const check = () => {
    for (const mon of ['gastly', 'doduo', 'snorlax', 'magikarp', 'dragonite', 'porygon', 'lapras'])
      for (const moment of [...moments, 'evolve:' + mon])
        for (let written = 0; written < 6; written++) for (const line of pageOf(worked({ moments: { ['lead:' + mon]: 9, [moment.startsWith('play:') ? moment + mon : moment]: 1 }, levels: { [mon]: 2 }, bugsFixed: 1, champions: written % 2 }), written).lines) expect(line).not.toMatch(/[{}]|undefined/)
  }
  check()
  inPolish(check)
})

test('a day gets one page, the last ones kept, and a diary saved wrong is made sound', () => {
  // Days in a row, by their keys
  const day = (i: number) => new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10)
  let diary = diaryOf(undefined)
  expect(diary).toEqual({ written: 0, pages: [] })
  for (let i = 0; i < DIARY_MAX + 5; i++) diary = withPage(diary, worked({ day: day(i) }))!
  expect(diary.pages).toHaveLength(DIARY_MAX)
  expect(diary.pages.at(-1).day).toBe(day(DIARY_MAX + 4))
  expect(diary.written).toBe(DIARY_MAX + 5)
  // Neither the same day again nor an older one, as a backup put back brings
  for (const i of [DIARY_MAX + 4, 2]) expect(withPage(diary, worked({ day: day(i) }))).toBe(null)
  // Days a clock set a year ahead left stop no page after it, nor are looked back at
  const ahead = diaryFrom([{ day: '2026-12-20' }, { day: '2027-12-20', moments: { 'lead:haunter': 9, 'lost:Misty': 1 } }])
  const right = withPage(ahead, worked({ day: '2026-12-21', moments: { 'lead:haunter': 9, 'badge:Misty': 1 } }), '2026-12-22')!
  expect(right.pages.map((page: any) => page.day)).toEqual(['2026-12-20', '2027-12-20', '2026-12-21'])
  expect(right.pages[2].lines.join()).not.toContain(' ago')
  expect(withPage(right, worked({ day: '2026-12-21' }), '2026-12-22')).toBe(null)
  expect(withPage(right, worked({ day: '2026-12-22' }), '2026-12-23')!.pages).toHaveLength(4)
  const [page] = diary.pages
  for (const wrong of [{ ...page, day: 'x' }, { ...page, day: '2026-99-99' }, { ...page, place: 3 }, { ...page, place: undefined }]) expect(diaryOf({ written: 1, pages: [wrong] }).pages).toEqual([])
  for (const wrong of [null, 'garbage', 7, [], { pages: 'garbage' }, { written: -1, pages: [null, 3, { day: 'a' }] }]) expect(diaryOf(wrong)).toEqual({ written: 0, pages: [] })
  expect(diaryText(diaryOf(null))).toContain('No pages yet')
})

// A diary of these days, one after another, each { day, ...the day's tally }
const diaryFrom = (days: any[], written = 0) => days.reduce((diary, day) => withPage(diary, worked(day)) ?? diary, { written, pages: [] })
const lastLines = (days: any[]) => diaryFrom(days).pages.at(-1).lines.join(' / ')

test('how long ago a day was, by the calendar', () => {
  const ago = (from: string, to: string) => sinceDay(from, to).words
  expect(ago('2026-12-25', '2026-12-26')).toBe('yesterday')
  expect(ago('2026-12-25', '2026-12-31')).toBe('6 days ago')
  expect(ago('2026-12-25', '2027-01-01')).toBe('a week ago')
  expect(ago('2026-12-25', '2027-01-10')).toBe('2 weeks ago')
  expect(ago('2026-12-25', '2027-01-25')).toBe('a month ago')
  expect(ago('2026-01-31', '2026-02-28')).toBe('4 weeks ago')
  expect(ago('2025-12-25', '2026-12-25')).toBe('a year ago')
  expect(ago('2024-06-01', '2026-12-25')).toBe('2 years ago')
  inPolish(() => {
    expect(ago('2026-12-25', '2027-01-10')).toBe('2 tygodnie temu')
    expect(ago('2026-07-25', '2026-12-25')).toBe('5 miesięcy temu')
  })
})

test('a page looks back at one thing before it at most: a loss made good, a day to the date, its writer back, or a run of pages', () => {
  const lost = { day: '2026-12-10', moments: { 'lead:doduo': 9, 'lost:Misty': 1 } }
  const won = { day: '2026-12-12', moments: { 'lead:haunter': 9, 'badge:Misty': 1 } }
  expect(lastLines([lost, won])).toMatch(/Misty[^/]* 2 days ago/)
  // Beaten since, lost to a day long gone, or someone else beaten: nothing made good
  expect(lastLines([lost, won, { ...won, day: '2026-12-14', moments: { 'lead:haunter': 9, 'beat:Misty': 1 } }])).not.toContain(' ago')
  expect(lastLines([lost, { ...won, moments: { 'lead:haunter': 9, 'badge:Brock': 1 } }])).not.toContain(' ago')
  // A month to the day since an Egg, but not the writer's own
  const egg = { day: '2026-11-25', moments: { 'lead:doduo': 9, 'hatch:togepi': 1 } }
  expect(lastLines([egg, {}])).toMatch(/a month ago Togepi came out of an Egg/)
  expect(lastLines([egg, { day: '2026-12-26' }])).not.toContain('Togepi')
  expect(lastLines([egg, { moments: { 'lead:togepi': 9 } }])).not.toContain('came out')
  // Its writer back after a week, with others' pages between, and not after a few days
  const doduo = (day: string) => ({ day, moments: { 'lead:doduo': 9 } })
  expect(lastLines([{ day: '2026-12-01' }, doduo('2026-12-02'), { day: '2026-12-09' }])).toContain('a week ago')
  expect(lastLines([{ day: '2026-12-01' }, doduo('2026-12-02'), { day: '2026-12-05' }])).not.toContain(' ago')
  // The 3rd, 5th and 10th page in a row, and none between
  const run = (n: number) => Array.from({ length: n }, (_, i) => ({ day: '2026-12-' + String(i + 1).padStart(2, '0') }))
  for (let n = 2; n <= 11; n++) expect(/\d+ pages in a row/.exec(lastLines([doduo('2026-11-30'), ...run(n)]))?.[0]).toBe([3, 5, 10].includes(n) ? n + ' pages in a row' : undefined)
  // Nor its writer as it was before it evolved
  expect(lastLines([egg, { moments: { 'lead:togetic': 9 } }])).not.toContain('came out')
  // Pages from before 1.6.1 have no marks, and are looked back at only by their writer
  const old = diaryFrom([{ ...lost, moments: { 'lead:haunter': 9, 'lost:Misty': 1 } }])
  delete old.pages[0].marks
  expect(withPage(old, worked(won))!.pages[1].lines.join()).not.toContain(' ago')
})

test('every other page has a word of the buddy out the longest, never of the writer, and every kind has one to say', () => {
  const day = (together: Record<string, number>, more = {}) => worked({ together: { haunter: 90, ...together }, ...more })
  expect(pageOf(day({ onix: 90, doduo: 20 }), 0).note.mon).toBe('onix')
  expect(pageOf(day({ onix: 90, doduo: 20 }), 1).note).toBeUndefined()
  expect(pageOf(day({}), 0).note).toBeUndefined()
  // Two out as long take turns; the writer as it was before it evolved is no buddy, one that evolved is what it became
  expect([0, 2, 4].map((written) => pageOf(day({ onix: 90, doduo: 90 }), written).note.mon)).toEqual(['onix', 'doduo', 'onix'])
  expect(pageOf(day({ gastly: 95, onix: 5 }, { moments: { 'lead:haunter': 9, 'evolve:haunter': 1 } }), 0).note.mon).toBe('onix')
  expect(pageOf(day({ onix: 90 }, { moments: { 'lead:haunter': 9, 'evolve:steelix': 1 } }), 0).note.mon).toBe('steelix')
  // A battle is spoken to first, family and rivals in their turn
  const word = (together: Record<string, number>, moments: Record<string, number>, written: number) => pageOf(day(together, { moments: { 'lead:haunter': 9, ...moments } }), written).note.line
  for (const written of [0, 2, 4]) {
    expect(word({ onix: 90 }, { 'badge:Brock': 1 }, written)).toBe(VOICES.sleepy.noteWin[0])
    expect(word({ onix: 90 }, { 'lost:Brock': 1 }, written)).toBe(VOICES.sleepy.noteLost[0])
  }
  expect(word({ gengar: 90 }, {}, 0)).toBe('I know old stories about Haunter. Just ask.')
  expect(word({ abra: 90 }, {}, 0)).toBe('Haunter wants a rematch. I want a blanket.')
  const check = () => {
    for (const mon of Object.keys(MON_TYPES))
      for (let written = 0; written < 16; written += 2)
        expect(pageOf({ ...worked({ together: { [mon]: 50 }, hours: { '01': 9 }, moments: { ['lead:' + (mon === 'onix' ? 'abra' : 'onix')]: 9, ['play:hide:' + mon + ':onix']: 1 } }) }, written).note.line).not.toMatch(/[{}]|undefined|null/)
  }
  check()
  inPolish(check)
})

test('a page keeps the hand its writer had, better with each ribbon, one from before in crayon', () => {
  const HOUR = 3600000
  const was = S.stats
  try {
    for (const [hours, hand] of [[0, 0], [9.9, 0], [10, 1], [50, 2], [100, 3], [300, 3]]) {
      S.stats = { haunter: { xp: xpAt(30), together: { ms: hours * HOUR, turns: 5, days: 1, day: null } } }
      expect(pageOf(worked(), 0).hand).toBe(hand)
    }
  } finally {
    S.stats = was
  }
  const drawings = [0, 1, 2, 3].map((hand) => drawingOf(['haunter', 'onix'], { night: false, kind: 'grass', hand }).svg)
  expect(new Set(drawings).size).toBe(4)
  expect(drawingOf(['haunter', 'onix'], { night: false, kind: 'grass' }).svg).toBe(drawings[1])
})

test('a star keeps a page past the last ones, up to so many, and taken off lets it go', () => {
  const day = (i: number) => new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10)
  let diary = diaryFrom([{ day: day(0) }, { day: day(1) }])
  diary = withStar(diary, day(0))
  expect(diary.pages.map((page: any) => page.star)).toEqual([true, undefined])
  for (let i = 2; i < DIARY_MAX + 10; i++) diary = withPage(diary, worked({ day: day(i) }))
  expect(diary.pages).toHaveLength(DIARY_MAX + 1)
  expect(diary.pages[0].day).toBe(day(0))
  expect(diaryOf(JSON.parse(JSON.stringify(diary)))).toEqual(diary)
  // Pages kept from long ago are in no run of the last ones, nor the last their writer wrote or a trainer was met on
  const dayOf = (i: number, mon: string, more = {}) => ({ day: day(i), moments: { ['lead:' + mon]: 9, ...more } })
  let long = diaryFrom([dayOf(0, 'doduo', { 'lost:Misty': 1 })])
  for (let i = 1; i < DIARY_MAX + 30; i++) {
    if (i < 10) long = withStar(long, day(i - 1))
    long = withPage(long, worked(dayOf(i, 'haunter')))
  }
  expect(long.pages).toHaveLength(DIARY_MAX + 9)
  expect(long.pages.at(-1).lines.join()).not.toContain('in a row')
  const met = withPage(long, worked(dayOf(DIARY_MAX + 30, 'doduo', { 'badge:Misty': 1 })))!.pages.at(-1)
  expect(met.lines.join()).not.toContain(' ago')
  // Off again, it stays till the next page is written
  const off = withStar(diary, day(0))
  expect(off.pages).toHaveLength(DIARY_MAX + 1)
  expect(withPage(off, worked({ day: day(DIARY_MAX + 10) }))!.pages).toHaveLength(DIARY_MAX)
  // Full, no other is kept, but one can still be let go; a day without a page has none
  for (const page of diary.pages.slice(1, KEPT_MAX)) diary = withStar(diary, page.day)
  expect(withStar(diary, diary.pages.at(-1).day)).toBe(null)
  expect(withStar(diary, day(0))).not.toBe(null)
  expect(withStar(diary, '2020-01-01')).toBe(null)
  // What 1.6.1 added is left out where saved wrong, the page kept
  const wrong = { ...diaryFrom([{}]).pages[0], marks: 'x', hand: 9, note: { mon: 3 }, star: 'yes' }
  const { marks, hand, note, star, ...bare } = wrong
  expect(diaryOf({ written: 1, pages: [wrong] }).pages).toEqual([bare])
})

test('every kind can be drawn in crayon and sign with a print', () => {
  for (const mon of Object.keys(SPRITES)) {
    for (const hand of [0, 1, 2, 3]) {
      const { rows, width } = crayon(mon, hand)
      expect(rows).toHaveLength(SPRITES[mon].height)
      expect(Math.max(...rows.map((row: string) => row.length))).toBeLessThanOrEqual(width)
    }
    expect(printSvg(mon)).toContain('<svg')
  }
  // The widest two side by side stay on the paper
  for (const pair of [['hooh', 'lugia'], ['steelix', 'gyarados']]) for (const hand of [0, 1, 2]) expect(12 + crayon(pair[0], hand).width + 10 + crayon(pair[1], hand).width).toBeLessThan(148)
  expect(drawingOf(['doduo', 'not-a-mon'], { night: true, kind: null }).svg).toContain('<svg')
})

test("a page a clock set a year ahead left stops none of the days after it", async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const ahead = diaryFrom([{ day: '2026-12-24' }, { day: '2027-12-20' }])
  const saved: Record<string, any> = { mon: 'haunter', stats: { haunter: { xp: xpAt(30), food: { value: 100, at: 0 }, happiness: { value: 100, at: 0 }, caught: true } }, day: { ...worked(), day: '2026-12-25', levels: {} }, diary: ahead }
  const { clock } = await startedWith($, on, saved, new Date(2026, 11, 26, 12).getTime())
  await $.turn.complete(ANSWERED)
  await clock.advance(1000)
  expect(saved.diary.pages.map((page: any) => page.day)).toEqual(['2026-12-24', '2027-12-20', '2026-12-25'])
})

test("the day's page comes with the next day's first answer, on its tab from the Journal's button, and none in Cozy mode", { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const FULL = { value: 100, at: 0 }
  const NOW = new Date(2026, 11, 26, 12).getTime()
  const tally = (day: string) => ({ ...worked(), day, caught: 0, hatched: 0, evolved: 0, levels: {} })
  const before = withPage(diaryOf(null), tally('2026-12-24'))
  const saved: Record<string, any> = { mon: 'haunter', showAll: true, stats: { haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true } }, day: tally('2026-12-25'), diary: before }
  const { clock } = await startedWith($, on, saved, NOW, undefined, undefined, () => on('ui.panes', () => ({ value: [{ id: 'journal' }, { id: 'diary' }] })))
  const tab = await $.ui.mount({ ...PANE, requestId: 'diary', surface: 'desktop' })
  const first = JSON.stringify(await tab.drawn())
  expect(first).toContain(before.pages[0].lines[0])
  expect(first).not.toContain('newest first')
  await $.turn.complete(ANSWERED)
  await clock.advance(1000)
  // The new day's own moments begin, the finished day's page is written, and no longer tally keeps its moments
  expect(saved.day).toMatchObject({ day: '2026-12-26', moments: { 'lead:haunter': 1 } })
  expect(saved.diary.pages.map((page) => page.day)).toEqual(['2026-12-24', '2026-12-25'])
  for (const key of ['week', 'month', 'year']) expect(saved[key]?.moments).toBeUndefined()
  expect(JSON.stringify(await tab.drawn())).toContain(saved.diary.pages[1].lines[0])
  await tab.press({ key: 'diary-next', in: 'diary-pager' })
  const older = JSON.stringify(await tab.drawn())
  expect(older).toContain('Page 2 of 2, newest first')
  expect(older).toContain(before.pages[0].lines[0])
  // Its star kept, shown alone when asked, and taken off, every page again
  expect(older).not.toContain('Kept ones')
  await tab.press({ key: 'diary-star:2026-12-24', in: 'diary-star' })
  await clock.advance(200)
  expect(saved.diary.pages.map((page) => page.star)).toEqual([true, undefined])
  await tab.press({ key: 'diary-kept', in: 'diary-shows' })
  const kept = JSON.stringify(await tab.drawn())
  expect(kept).toContain(before.pages[0].lines[0])
  expect(kept).not.toContain('newest first')
  await tab.press({ key: 'diary-star:2026-12-24', in: 'diary-star' })
  await clock.advance(200)
  expect(saved.diary.pages.map((page) => page.star)).toEqual([undefined, undefined])
  expect(JSON.stringify(await tab.drawn())).not.toContain('Kept ones')
  // The Journal's button opens it at the newest again
  const journal = await $.ui.mount({ ...PANE, requestId: 'journal', surface: 'desktop' })
  expect(JSON.stringify(await journal.drawn())).toContain("📔 The mon's diary")
  await journal.press({ key: 'diary-open', in: 'diary-open' })
  await clock.advance(200)
  expect(JSON.stringify(await tab.drawn())).toContain('Page 1 of 2, newest first')
  const run = async (args: string) => (await $.command.run({ command: 'pokemon', args })).text
  expect(await run('diary')).toContain('2 pages in the diary.')
  // Set aside in Cozy mode, and nothing written for a day folded in it
  await run('mode cozy')
  expect(await run('diary')).toContain('set aside in Cozy mode')
  saved.day = tally('2026-12-23')
  await $.turn.complete(ANSWERED)
  await clock.advance(1000)
  expect(saved.day.day).toBe('2026-12-26')
  expect(saved.diary.pages).toHaveLength(2)
})
