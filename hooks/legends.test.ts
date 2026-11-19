import { test, expect } from '../tests/kit.ts'
import { BAND, run, startedWith, toastsOf } from '../tests/helpers.ts'
import { specialPick } from './events.js'
import { mapLegendSvg, mapSvg } from './map-art.js'
import { pityOf, placeLegend, ROUTES } from './routes.js'
import { countLegendMiss, legendCame, legendNear, legendRestDay, legendRows, legendsAwake, legendsFree, noteLegendMet } from './play/legends.js'
import { focusEnded, heatUp, rainBegan, takeBird } from './play/birds.js'
import { legendAheadOf } from './play/legendnews.js'
import { S } from './state.js'
import { isHot, testsFailed, testsPassed } from './weather.js'

// The legendary mons: the first round of Kanto letting two birds be caught, the hidden pity of the
// journey's days a legend didn't come on, Professor Oak's word the day before, and the Legend Radar

const NOON = new Date(2026, 10, 5, 12).getTime()
const SYNC_MS = 15000
const placeOf = (mon: string) => ROUTES.find((place) => place.legend === mon)
const indexOf = (mon: string) => ROUTES.findIndex((place) => place.legend === mon)
const caught = (...mons: string[]) => Object.fromEntries(mons.map((mon) => [mon, { seen: 1, caught: 1 }]))
// A store answering get and set, for the pity's own reads and writes
const storeOf = (saved: Record<string, any> = {}) => ({ saved, store: { get: async (key: string) => saved[key], set: async (key: string, value: unknown) => void (saved[key] = value) } })

test('the first round of Kanto lets two of the three birds be caught, the third coming once every place is worked a day at', () => {
  const was = S.tourCount
  try {
    S.tourCount = 12
    expect(placeLegend(caught('zapdos', 'articuno'), false, () => 0, placeOf('moltres'))).toBeNull()
    expect(placeLegend(caught('zapdos'), false, () => 0, placeOf('moltres'))).toBe('moltres')
    S.tourCount = ROUTES.length
    expect(placeLegend(caught('zapdos', 'articuno'), false, () => 0, placeOf('moltres'))).toBe('moltres')
  } finally {
    S.tourCount = was
  }
})

test('the legends sleep till the journey first works a day at a place one lives at, Mew alone coming before', () => {
  const was = S.toured
  try {
    const calm = { sleepy: false, turns: 1500, mewAt: 1500, snorlaxCame: false, dratiniCame: false, dex: {}, random: () => 0 }
    S.toured = new Set([0, 1, 2, indexOf('zapdos') - 1])
    expect(legendsAwake()).toBe(false)
    expect(specialPick({ ...calm, turns: 0, due: ['zapdos', 'moltres', 'articuno'], awake: legendsAwake() })).toBeNull()
    expect(specialPick({ ...calm, awake: legendsAwake() })?.mon).toBe('mew')
    // Mew due while the legends rest waits it out, coming once they're free
    expect(specialPick({ ...calm, awake: false, resting: true })).toBeNull()
    S.toured = new Set([0, 1, 2, indexOf('zapdos')])
    expect(legendsAwake()).toBe(true)
    expect(specialPick({ ...calm, turns: 0, due: ['zapdos'], awake: legendsAwake() })?.mon).toBe('zapdos')
  } finally {
    S.toured = was
  }
})

test('20 test runs passing in a row bring a heat wave once a day across the sessions, a failed run starting the count over', async () => {
  const was = { passStreak: S.passStreak, heatUntil: S.heatUntil, weatherOn: S.weatherOn, tick: S.tick, nowMs: S.nowMs }
  try {
    Object.assign(S, { passStreak: 0, heatUntil: 0, weatherOn: true, tick: 100, nowMs: NOON })
    for (let k = 0; k < 19; k++) expect(testsPassed()).toBe(false)
    testsFailed()
    for (let k = 0; k < 19; k++) testsPassed()
    expect(testsPassed()).toBe(true)
    const { saved, store } = storeOf()
    expect(await heatUp({ store })).toBe(true)
    expect(isHot()).toBe(true)
    expect(saved.heatDay).toBe('2026-11-05')
    // Another session, or this one again, the same day: no second heat wave
    S.heatUntil = 0
    expect(await heatUp({ store })).toBe(false)
    expect(isHot()).toBe(false)
  } finally {
    Object.assign(S, was)
  }
})

test("the day's first rain and focus session roll their birds once a day, a focus session only of an hour or more", async () => {
  const was = { nowMs: S.nowMs, birdsDue: S.birdsDue }
  const always = () => 0
  try {
    Object.assign(S, { nowMs: NOON })
    const { saved, store } = storeOf()
    await rainBegan({ store }, always)
    expect(saved.birdsDue).toEqual(['zapdos'])
    expect(saved.rainDay).toBe('2026-11-05')
    // The day's next rain rolls nothing, and the bird won still waits
    await rainBegan({ store }, always)
    expect(saved.birdsDue).toEqual(['zapdos'])
    await focusEnded({ store }, { until: NOON, minutes: 30 }, always)
    expect(saved.birdsDue).toEqual(['zapdos'])
    await focusEnded({ store }, { until: NOON, minutes: 60 }, always)
    expect(saved.birdsDue).toEqual(['zapdos', 'articuno'])
    expect(saved.focusDay).toBe('2026-11-05')
    saved.birdsDue = []
    await focusEnded({ store }, { until: NOON + 1, minutes: 120 }, always)
    expect(saved.birdsDue).toEqual([])
    // Cozy mode rolls no bird, a new day's rain and focus session there bringing none
    Object.assign(S, { cozy: true, nowMs: NOON + 24 * 3600 * 1000 })
    await rainBegan({ store }, always)
    await focusEnded({ store }, { until: NOON, minutes: 60 }, always)
    expect(saved.birdsDue).toEqual([])
    // A bird due is taken to show by one session alone
    saved.birdsDue = ['moltres']
    expect(await takeBird({ store }, 'moltres')).toBe(true)
    expect(await takeBird({ store }, 'moltres')).toBe(false)
    expect(saved.birdsDue).toEqual([])
  } finally {
    S.cozy = false
    Object.assign(S, was)
  }
})

test('after a legend comes, Mew too, the others rest five days of the journey, its pity starting over on the journey\'s day', async () => {
  const was = { legendRest: S.legendRest, toured: S.toured, route: S.route, nowMs: S.nowMs }
  try {
    Object.assign(S, { legendRest: 0, toured: new Set([indexOf('zapdos')]), route: { index: indexOf('zapdos'), day: '2026-11-04' }, nowMs: new Date(2026, 10, 4, 12).getTime() })
    const { saved, store } = storeOf({ legendLuck: { zapdos: { misses: 2, met: null, counted: '2026-10-01' } } })
    await legendCame({ store }, { key: 'mew' })
    expect(saved.legendRest).toEqual({ left: 6, counted: '2026-11-04' })
    expect(legendsFree()).toBe(false)
    S.legendRest = 0
    await legendCame({ store }, { key: 'zapdos', place: '⚡ Power Plant' })
    expect(saved.legendLuck.zapdos).toMatchObject({ misses: 0, met: '2026-11-04' })
    expect(saved.legendRest).toEqual({ left: 6, counted: '2026-11-04' })
    expect(legendsFree()).toBe(false)
    // The day it came counts not, nor a day counted already, as another session moving on with it
    await legendRestDay({ store }, '2026-11-04')
    await legendRestDay({ store }, '2026-11-05')
    await legendRestDay({ store }, '2026-11-05')
    expect(saved.legendRest).toEqual({ left: 5, counted: '2026-11-05' })
    // A day at Seafoam while they rest counts no miss
    await countLegendMiss({ store }, { index: indexOf('articuno'), day: '2026-11-05' }, {}, () => false)
    expect(saved.legendLuck.articuno).toBeUndefined()
    // Five whole days of the journey after the day it came, then free
    for (const day of ['2026-11-06', '2026-11-09', '2026-11-10', '2026-11-11']) await legendRestDay({ store }, day)
    expect(legendsFree()).toBe(false)
    await legendRestDay({ store }, '2026-11-12')
    expect(saved.legendRest).toEqual({ left: 0, counted: '2026-11-12' })
    expect(legendsFree()).toBe(true)
  } finally {
    Object.assign(S, was)
  }
})

test('a working session heats up after 20 test runs passing in a row, once a day, and a legend come rests the others', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  on('tool.call', () => ({ result: { stdout: '12 passed', stderr: '', interrupted: false } }))
  on('turn.start', ($, e) => ({ turnId: e.turnId }))
  const toasts = toastsOf(on)
  const saved: Record<string, any> = { mon: 'pikachu', debug: true, weather: true, stats: { pikachu: { xp: 8000, caught: true } }, tour: [indexOf('zapdos')] }
  const { clock } = await startedWith($, on, saved, NOON)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  await $.turn.start({ text: 'hi', turnId: 't' })
  for (let k = 0; k < 20; k++) await $.tool.call({ tool: 'Bash', command: 'npm test' })
  await clock.advance(1000)
  expect(saved.heatDay).toBe('2026-11-05')
  expect(saved.loreTold).toContain('heat')
  // 20 more the same day bring no second heat wave, nor Oak's word again
  const told = saved.oakNotes?.length ?? 0
  for (let k = 0; k < 20; k++) await $.tool.call({ tool: 'Bash', command: 'npm test' })
  await clock.advance(1000)
  expect(saved.oakNotes?.length ?? 0).toBe(told)
  // A legend come, as it walks in, rests the others five days of the journey
  expect(await run($, 'wild moltres')).toBe('A wild Moltres is on its way.')
  for (let k = 0; k < 8 && !toasts.some((line) => line.startsWith('⚡')); k++) await clock.advance(5000)
  expect(toasts.find((line) => line.startsWith('⚡'))).toMatch(/^⚡ A legendary Moltres \(Lv\. \d+\) appeared!/)
  expect(saved.legendRest.left).toBe(6)
})

test('while the legends rest, the Today strip tells none near and Oak tells none of tomorrow', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { mon: 'pikachu', stats: { pikachu: { xp: 8000, caught: true } }, dex: caught('mew'), legendRest: { left: 3, counted: '2026-11-05' }, route: { index: indexOf('zapdos') - 1, day: '2026-11-05' } }
  await startedWith($, on, saved, NOON)
  expect(await run($, 'today')).not.toContain('legendary')
  expect(saved.legendHinted).toBeUndefined()
  expect(saved.oakNews ?? []).not.toContain('legend-ahead:zapdos')
})

// A session raining, its failed calls coming close together, on the day given
async function rainOn($, on, day: number) {
  on('tool.call', { tool: 'Bash' }, () => ({ isError: true as const, result: 'Exit code 1', text: 'Exit code 1' }))
  on('turn.start', ($, e) => ({ turnId: e.turnId }))
  const saved: Record<string, any> = { mon: 'pikachu', weather: true, events: true, stats: { pikachu: { xp: 8000, caught: true } } }
  const { clock } = await startedWith($, on, saved, day)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  await $.turn.start({ text: 'hi', turnId: 't' })
  for (let k = 0; k < 4; k++) await $.tool.call({ tool: 'Bash', command: 'false' })
  await clock.advance(1000)
  return saved
}

test("the day's first rain rolls whether it brings Zapdos", { timeoutMs: 60000 }, async ($, on) => {
  expect((await rainOn($, on, NOON)).rainDay).toBe('2026-11-05')
})

test("Winter's snow, though it falls as rain does, rolls no Zapdos", { timeoutMs: 60000 }, async ($, on) => {
  expect((await rainOn($, on, new Date(2026, 11, 24, 12).getTime())).rainDay).toBeUndefined()
})

test('the heat and a focus session hold the third bird back in the first round of Kanto, as the rain does', () => {
  const calm = { sleepy: false, turns: 0, mewAt: 1000, snorlaxCame: false, dratiniCame: false, awake: true, random: () => 0 }
  expect(specialPick({ ...calm, due: ['moltres'], dex: caught('zapdos', 'articuno'), firstRound: true })).toBeNull()
  expect(specialPick({ ...calm, due: ['moltres'], dex: caught('zapdos', 'articuno'), firstRound: false })?.mon).toBe('moltres')
  expect(specialPick({ ...calm, due: ['articuno'], dex: caught('zapdos', 'moltres'), firstRound: true })).toBeNull()
})

test("the rain's bird is held back as its place's is", () => {
  const rain = { sleepy: false, turns: 0, mewAt: 1000, snorlaxCame: false, dratiniCame: false, due: ['zapdos'], awake: true, random: () => 0.9 }
  expect(specialPick({ ...rain, dex: caught('articuno', 'moltres'), firstRound: true })).toBeNull()
  expect(specialPick({ ...rain, dex: caught('articuno', 'moltres'), firstRound: false })?.mon).toBe('zapdos')
  expect(specialPick({ ...rain, dex: caught('articuno'), firstRound: true })?.mon).toBe('zapdos')
})

test("a place legend's odds rise by half for each day it didn't come on, three times them at most", () => {
  expect([pityOf(0), pityOf(1), pityOf(2), pityOf(4), pityOf(10)]).toEqual([1, 1.5, 2, 3, 3])
  const was = S.tourCount
  try {
    S.tourCount = 0
    // Before any legend caught, one in eight: 0.15 misses it, and comes with one day's pity
    expect(placeLegend({}, false, () => 0.15, placeOf('zapdos'))).toBeNull()
    expect(placeLegend({}, false, () => 0.15, placeOf('zapdos'), pityOf(1))).toBe('zapdos')
  } finally {
    S.tourCount = was
  }
})

test("a day of the journey at a legend's place it didn't come on counts once, a day it came, held back, or with the legends on a trip elsewhere not at all", async () => {
  const was = { trip: S.trip, league: S.league, storyBeats: S.storyBeats }
  try {
    Object.assign(S, { trip: null, league: { ...S.league, fame: [] } })
    const route = { index: indexOf('zapdos'), day: '2026-11-20' }
    const { saved, store } = storeOf()
    const $ = { store }
    await countLegendMiss($, route, {}, () => false)
    await countLegendMiss($, route, {}, () => false)
    expect(saved.legendLuck.zapdos.misses).toBe(1)
    await countLegendMiss($, { ...route, day: '2026-12-15' }, {}, () => false)
    expect(saved.legendLuck.zapdos.misses).toBe(2)
    // It came: the pity starts over, and that day counts as no miss
    await noteLegendMet($, 'zapdos', '2027-01-09')
    await countLegendMiss($, { ...route, day: '2027-01-09' }, {}, () => false)
    expect(saved.legendLuck.zapdos.misses).toBe(0)
    // Held back for the first round adds nothing
    await countLegendMiss($, { ...route, day: '2027-02-03' }, {}, () => true)
    expect(saved.legendLuck.zapdos.misses).toBe(0)
    // A trip's day counts while the legend still comes at the journey's place, and not once the
    // legends come on trips, the story won and the Hall of Fame reached
    S.trip = { index: 3, day: '2027-03-01' }
    await countLegendMiss($, { ...route, day: '2027-03-01' }, {}, () => false)
    expect(saved.legendLuck.zapdos.misses).toBe(1)
    await noteLegendMet($, 'zapdos', '2027-03-02')
    Object.assign(S, { storyBeats: [], league: { ...S.league, fame: [{ at: 1, team: [] }] }, trip: { index: 3, day: '2027-03-20' } })
    await countLegendMiss($, { ...route, day: '2027-03-20' }, {}, () => false)
    expect(saved.legendLuck.zapdos.misses).toBe(0)
    // A legend caught already counts nothing
    await countLegendMiss($, { ...route, day: '2027-04-01' }, caught('zapdos'), () => false)
    expect(saved.legendLuck.zapdos.misses).toBe(0)
  } finally {
    Object.assign(S, was)
  }
})

test("Professor Oak tells the day before the journey reaches a legend's place, naming it once seen", async ($, on) => {
  // The route saved yesterday, two places short: today's, as a session loading before its first
  // turn works it out, is the day before the Power Plant, and the hint is kept by today
  const saved: Record<string, any> = { mon: 'pikachu', stats: { pikachu: { xp: 8000, caught: true } }, route: { index: indexOf('zapdos') - 2, day: '2026-11-04' } }
  const { clock } = await startedWith($, on, saved, NOON)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  await clock.advance(1000)
  expect(saved.oakNews).toContain('legend-ahead:zapdos')
  expect(saved.legendHinted).toBe('2026-11-05')
  // Oak's word puts the legend's place on the trail
  expect(saved.legendTrail).toContain('zapdos')
  expect(saved.legendTrail).not.toContain(null)
  const was = S.legendDex
  try {
    S.legendDex = { seen: [], caught: [] }
    expect(legendAheadOf('legend-ahead:zapdos')?.says).toBe('Tomorrow the journey comes to ⚡ Power Plant. They say something legendary lives there…')
    S.legendDex = { seen: ['zapdos'], caught: [] }
    expect(legendAheadOf('legend-ahead:zapdos')?.says).toBe('Tomorrow the journey comes to ⚡ Power Plant, where Zapdos was seen. Keep working there, and it may come!')
  } finally {
    S.legendDex = was
  }
})

test('the Legend Radar comes with the first legendary mon met, told by Professor Oak on its own', { timeoutMs: 60000 }, async ($, on) => {
  const toasts = toastsOf(on)
  const saved: Record<string, any> = { mon: 'pikachu', stats: { pikachu: { xp: 8000, caught: true } }, keysTold: [] }
  const { clock } = await startedWith($, on, saved, NOON)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  saved.dex = { mew: { seen: 1, caught: 1 } }
  for (let k = 0; k < 6 && !saved.keysTold.includes('Legend Radar'); k++) await clock.advance(SYNC_MS)
  expect(toasts.filter((line) => line.startsWith('🔑'))).toContain('🔑 You got the Legend Radar with the first legendary mon you meet! Shows where the legendary mons live and when they may come: on the map, in the Pokédex, and in the Today strip.')
  expect(saved.oakNews).toContain('key:Legend Radar')
})

test('with the Legend Radar, the Today strip tells a legend near, and /pokemon dex lists the legends', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { mon: 'pikachu', stats: { pikachu: { xp: 8000, caught: true } }, dex: caught('mew'), route: { index: indexOf('zapdos'), day: '2026-11-05' } }
  await startedWith($, on, saved, NOON)
  expect(await run($, 'today')).toContain('⚡ Something legendary is near')
  const dex = await run($, 'dex')
  expect(dex).toContain('Legends:')
  // The journey at its place puts it on the trail, its place known, its name and its weather not yet,
  // and Oak's word of tomorrow's the next
  expect(saved.legendTrail).toEqual(['zapdos', 'articuno'])
  expect(dex).toContain('⚡ ??? · Power Plant today')
  expect(dex).toContain('❄️ ??? · Seafoam Islands the next day of work')
  expect(dex).not.toContain('in the rain')
  expect(dex).toContain('❔ ??? · Something legendary hides somewhere in Kanto')
  expect(dex).toContain('✨ Mew · caught ✓')
})

test("the radar's lines tell more as you learn more: a rumor, then the place, then the name and every way it comes", () => {
  const was = { route: S.route, nowMs: S.nowMs, cozy: S.cozy, league: S.league, legendTrail: S.legendTrail }
  try {
    Object.assign(S, { cozy: false, nowMs: NOON, route: { index: 11, day: '2026-11-05' }, league: { ...S.league, fame: [] }, legendTrail: ['articuno'] })
    const rows = legendRows({ zapdos: { seen: 1 }, mew: { seen: 1 } })
    expect(rows).toContain('⚡ Zapdos · seen · Power Plant in 7 days of work, or in the rain')
    expect(rows).toContain('❄️ ??? · Seafoam Islands in 8 days of work')
    expect(rows.filter((row) => row === '❔ ??? · Something legendary hides somewhere in Kanto')).toHaveLength(1)
    // Mewtwo's rumor hints at the Hall of Fame
    expect(rows).toContain('❔ ??? · It shows itself only to the very best trainers')
    // Mew's turns told as many, never as a count
    expect(rows).toContain('✨ Mew · seen · comes once in a great many answered turns')
    expect(legendRows({ mew: { seen: 1, caught: 1 } })).toContain('✨ Mew · caught ✓')
    // Mew, with no place to find, has a rumor of its own
    expect(legendRows({})).toContain('❔ ??? · They say it visits only the most persistent')
  } finally {
    Object.assign(S, was)
  }
})

test("the map marks a legend's place grey till met, in its color once seen, ticked once caught", () => {
  const marks: Record<number, any> = { [indexOf('zapdos')]: { mon: 'zapdos', state: 'seen' }, [indexOf('articuno')]: { mon: 'articuno', state: 'unseen' }, [indexOf('moltres')]: { mon: 'moltres', state: 'caught' } }
  const svg = mapSvg({}, { today: 0, legends: (i: number) => marks[i] ?? null })
  expect(svg).toContain('fill="#f2c230"')
  expect(svg).toContain('fill="#9a9ab0"/>')
  expect(svg).toContain('fill="#ff7a2f"')
  expect(svg).toContain('stroke="#ffffff" stroke-width="0.4"')
  // With no radar, no mark, and the map's legend tells it only with the radar
  expect(mapSvg({}, { today: 0 })).not.toContain('#f2c230')
  expect(mapLegendSvg(false)).not.toContain('A legendary mon lives there')
  expect(mapLegendSvg(true)).toContain('A legendary mon lives there')
  expect(legendNear()).toBeNull()
})
