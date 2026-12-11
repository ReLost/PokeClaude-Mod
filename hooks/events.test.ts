import { test, expect } from '../tests/kit.ts'
import { LONG_THOUGHT_MS, plainPick } from './play/spawning.js'
import { S } from './state.js'
import { ROUTES, wildOf } from './routes.js'
import { onceADay } from './play/birds.js'
import { APPEARED, HOUR, MINUTE, run, working } from '../tests/helpers.ts'
import { DEX, SPECIAL, WILD } from './dex.js'
import { newEgg } from './egg.js'
import { isWaking, stepWild, wakeHop } from './wild.js'
import {
  disguised, encounterPick, EVENTS, eventOn, eventPick, isLaprasTime, nextEvent, revealedDitto, SPECIAL_HOW, specialPick, twiceAsShiny,
} from './events.js'
import { dayKey } from './dates.js'

const on = (month: number, day: number, hour = 12) => new Date(2026, month - 1, day, hour).getTime()
const named = (ms: number) => eventOn(ms)?.name ?? null
const HALLOWEEN = EVENTS.find((e) => e.name === 'Halloween')
const CALM = { raining: false, snowing: false, sleepy: false, turns: 0, mewAt: 1000, dex: {}, snorlaxCame: false, awake: true, random: () => 0 }

test('the calendar has Halloween, Winter, and New Year, New Year winning the day it shares with Winter', () => {
  expect([on(10, 23), on(10, 24), on(10, 28), on(11, 1), on(11, 2)].map(named)).toEqual([null, 'Halloween', 'Halloween', 'Halloween', null])
  expect([on(12, 19), on(12, 20), on(12, 30), on(12, 31), on(1, 1), on(1, 2)].map(named)).toEqual([null, 'Winter', 'Winter', 'New Year', 'New Year', null])
  expect(nextEvent(on(11, 5))).toMatchObject({ event: { name: 'Winter' } })
})

test('an event\'s mons take half the encounters, and its types\' shinies come twice as often', () => {
  expect(HALLOWEEN.mons).toContain(eventPick(HALLOWEEN, () => 0.1, () => true).mon)
  expect(eventPick(HALLOWEEN, () => 0.9, () => true)).toBe(null)
  expect(eventPick(null, () => 0.1, () => true)).toBe(null)
  // A mon with no sprite yet, like Winter's Delibird before it's fetched, isn't picked
  const winter = EVENTS.find((e) => e.name === 'Winter')
  for (let k = 0; k < 50; k++) expect(eventPick(winter, Math.random, (mon) => mon !== 'delibird')?.mon ?? 'none').not.toBe('delibird')
  expect(twiceAsShiny(HALLOWEEN, 'gastly')).toBe(true)
  expect(twiceAsShiny(HALLOWEEN, 'pidgey')).toBe(false)
})

test('the legendaries and Snorlax come only of their conditions, each legendary until caught', () => {
  expect(specialPick(CALM)).toBe(null)
  expect(specialPick({ ...CALM, sleepy: true })).toMatchObject({ mon: 'snorlax', asleep: true })
  expect(specialPick({ ...CALM, sleepy: true, snorlaxCame: true })).toBe(null)
  expect(specialPick({ ...CALM, turns: 1000 })).toMatchObject({ mon: 'mew', tier: 'legendary', level: 50 })
  // The weather's legendaries take the place of the encounter due while it holds
  expect(encounterPick(CALM)).toBe(null)
  // The day's first rain, rolled to bring Zapdos, brings it as a moment does
  expect(specialPick({ ...CALM, due: ['zapdos'] })).toMatchObject({ mon: 'zapdos', tier: 'legendary', level: 50 })
  expect(encounterPick({ ...CALM, raining: true })).toBe(null)
  // Winter's snow brings no bird now, nor the fireworks
  expect(encounterPick({ ...CALM, raining: true, snowing: true })).toBe(null)
  // A heat wave brings Moltres, and a focus session's end Articuno, till caught
  expect(specialPick({ ...CALM, due: ['moltres'] })).toMatchObject({ mon: 'moltres', tier: 'legendary', level: 50 })
  expect(specialPick({ ...CALM, due: ['articuno'] })?.mon).toBe('articuno')
  expect(specialPick({ ...CALM, due: ['moltres'], dex: { moltres: { seen: 1, caught: 1 } } })).toBe(null)
  expect(encounterPick({ ...CALM, raining: true, dex: { zapdos: { seen: 1, caught: 1 } } })).toBe(null)
  const allButMewtwo = Object.fromEntries(DEX.filter((key) => key !== 'mewtwo').map((key) => [key, { seen: 1, caught: 1 }]))
  expect(encounterPick({ ...CALM, dex: allButMewtwo })?.mon).toBe('mewtwo')
})

test('a session that starts during an event says so once, and /pokemon event tells about it', async ($, hooks) => {
  // The tests' clocks start on New Year's Day 1970
  const saved: Record<string, any> = { events: true, journal: [] }
  const { toasts } = await working($, hooks, saved)
  expect(toasts).toContain('🎆 New Year is on! Fire types turn up more often, and fireworks light the sky around midnight.')
  // New Year began the day before, on Dec 31, 1969, and is said under that year once
  expect(saved.eventSeen).toBe('New Year 1969')
  expect(await run($, 'event')).toBe('🎆 New Year, until Jan 1: Fire types turn up more often, and fireworks light the sky around midnight.')
  expect(await run($, 'events')).toBe('Events are off.')
  expect(await run($, 'event')).toBe('Events are off. /pokemon events turns them back on.')
})

// Minutes of the scene, played tick by tick, take close to the kit's 30 s on a busy machine
test('a nearly full context brings a sleeping Snorlax, which only a compact or the Poké Flute wakes', { timeoutMs: 90000 }, async ($, hooks) => {
  hooks('session.usage', () => ({ value: { startedAt: 0, context: { window: 1000, tokens: 960, percent: 96 }, rateLimits: [] } }))
  const saved: Record<string, any> = { wildCaught: 1, bag: { 'Poké Flute': 1 } }
  const { toasts, clock, read } = await working($, hooks, saved)
  await clock.advance(6000)
  await read()
  await clock.advance(MINUTE)
  expect(toasts.find((t) => t.includes('Snorlax'))).toBe(
    'A wild Snorlax (Lv. 30) appeared! It is fast asleep, blocking the way. /compact, or a Poké Flute, would wake it.',
  )
  expect(await run($, 'catch')).toBe('The wild Snorlax is fast asleep. /compact, or a Poké Flute from your bag, would wake it.')
  // Asleep, it stays past the minutes a foe waits for a fight
  for (let k = 0; k < 6; k++) await clock.advance(MINUTE)
  expect(await run($, 'catch')).toContain('fast asleep')
  expect(await run($, 'use poke flute')).toBe('You play the Poké Flute.')
  expect(toasts).toContain('The wild Snorlax hears the Poké Flute and wakes up! It looks ready for a fight.')
  expect(await run($, 'catch')).toBe('You threw a Poké Ball!')
  // The flute plays on
  expect(saved.bag).toEqual({ 'Poké Flute': 1 })
})

test("Mew due waits out the legends' rest another session saved, read as saved, and comes once it's over", async ($, hooks) => {
  hooks('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = { wildCaught: 1, turnsTotal: 1500, mewAt: 1500 }
  const { toasts, clock, read } = await working($, hooks, saved)
  const mew = () => toasts.filter((t) => t.startsWith('⚡ A legendary Mew'))
  // Another session's legend came as this one started, its rest saved
  saved.legendRest = { left: 6, counted: '2026-01-01' }
  await read()
  await clock.advance(MINUTE)
  expect(mew()).toEqual([])
  saved.legendRest = { left: 0, counted: '2026-01-07' }
  await read()
  await clock.advance(MINUTE)
  expect(mew()).toEqual(['⚡ A legendary Mew (Lv. 50) appeared!'])
})

test("in Cozy mode, with no journey, the calendar's days count the legends' rest down, so Mew still comes", async ($, hooks) => {
  hooks('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = { wildCaught: 1, mode: 'cozy', mon: 'pikachu', stats: { pikachu: { xp: 8000, caught: true } }, turnsTotal: 1499, legendRest: { left: 1, counted: '1969-12-31' } }
  const { toasts, clock, read } = await working($, hooks, saved)
  await $.turn.complete({ turnId: 't', answer: 'ok', durationMs: 1000, isAborted: false, reason: 'answer' })
  expect(saved.legendRest.left).toBe(0)
  await $.turn.start({ text: 'hi', turnId: 't2' })
  await read()
  await clock.advance(MINUTE)
  expect(toasts.filter((t) => t.startsWith('⚡ A legendary Mew'))).toEqual(['⚡ A legendary Mew (Lv. 50) appeared!'])
})

test('the 1500th answered turn brings Mew', async ($, hooks) => {
  hooks('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = { wildCaught: 1, turnsTotal: 1499 }
  const { toasts, clock, read } = await working($, hooks, saved)
  await $.turn.complete({ turnId: 't', answer: 'ok', durationMs: 1000, isAborted: false, reason: 'answer' })
  expect(saved.turnsTotal).toBe(1500)
  await $.turn.start({ text: 'hi', turnId: 't2' })
  await read()
  await clock.advance(MINUTE)
  expect(toasts.filter((t) => APPEARED.test(t) || t.startsWith('⚡ A legendary Mew'))).toEqual(['⚡ A legendary Mew (Lv. 50) appeared!'])
  expect(saved.mewAt).toBe(3000)
})

test('the rarer mons come for a reason: a new tool, a long thought, an old file, clean work, a downpour, a Friday', () => {
  const zapdosCaught = { zapdos: { seen: 1, caught: 1 } }
  expect(specialPick({ ...CALM, newTool: true })?.mon).toBe('porygon')
  expect(specialPick({ ...CALM, longThought: true })?.mon).toBe('abra')
  expect(['omanyte', 'kabuto', 'aerodactyl']).toContain(specialPick({ ...CALM, oldFile: true })?.mon)
  expect(specialPick({ ...CALM, clean: true })?.mon).toBe('dratini')
  expect(specialPick({ ...CALM, clean: true, dratiniCame: true })).toBe(null)
  expect(encounterPick({ ...CALM, raining: true, downpour: true, dex: zapdosCaught })?.mon).toBe('gyarados')
  expect(encounterPick({ ...CALM, laprasTime: true })?.mon).toBe('lapras')
  expect(encounterPick({ ...CALM, laprasTime: true, random: () => 0.5 })).toBe(null)
  expect(isLaprasTime(new Date(2026, 9, 30, 16).getTime())).toBe(true)
  expect(isLaprasTime(new Date(2026, 9, 30, 11).getTime())).toBe(false)
  expect(isLaprasTime(new Date(2026, 9, 29, 16).getTime())).toBe(false)
  for (const key of ['porygon', 'abra', 'dratini', 'omanyte', 'kabuto', 'aerodactyl', 'lapras', 'gyarados', 'ditto']) expect(WILD).not.toContain(key)
})

test('Ditto hides as another mon until a ball gives it away', () => {
  const pick = { mon: 'pidgey', variant: 'shiny', key: 'pidgey', tier: 'common', level: 5 }
  expect(disguised(pick, () => 0.5)).toBe(pick)
  const hiding = disguised(pick, () => 0.01)
  expect(hiding).toMatchObject({ mon: 'pidgey', ditto: true })
  expect(revealedDitto(hiding)).toMatchObject({ mon: 'ditto', key: 'ditto', variant: 'default', ditto: false })
})

test('the first use of a new MCP tool brings Porygon, and the same tool again brings nothing', async ($, hooks) => {
  hooks('tool.call', { tool: 'mcp__docs__search' }, () => ({ result: 'ok' }))
  const saved: Record<string, any> = { wildCaught: 1 }
  const { toasts, clock } = await working($, hooks, saved)
  await $.tool.call({ tool: 'mcp__docs__search', query: 'x' })
  await clock.advance(MINUTE)
  expect(saved.toolsSeen).toEqual(['mcp__docs__search'])
  expect(toasts.filter((t) => APPEARED.test(t))).toEqual([expect.stringMatching(/^A wild Porygon \(Lv\. \d+\) appeared!$/)])
  expect(saved.porygonDay).toBe(dayKey(HOUR))
})

test('Porygon comes once a day at most, a second new tool the same day bringing none', async ($, hooks) => {
  hooks('tool.call', { tool: 'mcp__docs__search' }, () => ({ result: 'ok' }))
  hooks('tool.call', { tool: 'mcp__docs__fetch' }, () => ({ result: 'ok' }))
  const saved: Record<string, any> = { wildCaught: 1, porygonDay: dayKey(HOUR) }
  const { toasts, clock } = await working($, hooks, saved)
  await $.tool.call({ tool: 'mcp__docs__search', query: 'x' })
  await clock.advance(MINUTE)
  await $.tool.call({ tool: 'mcp__docs__fetch', query: 'y' })
  await clock.advance(MINUTE)
  expect(saved.toolsSeen).toEqual(['mcp__docs__search', 'mcp__docs__fetch'])
  expect(toasts.some((t) => t.startsWith('A wild Porygon'))).toBe(false)
})

test('before the first wild catch a new MCP tool brings no Porygon yet, the first wild mon a plain one of the place', async ($, hooks) => {
  hooks('tool.call', { tool: 'mcp__docs__search' }, () => ({ result: 'ok' }))
  // On Route 1, as a partner chosen today starts there
  const saved: Record<string, any> = { route: { index: 0, day: dayKey(HOUR) } }
  const { toasts, clock } = await working($, hooks, saved)
  await $.tool.call({ tool: 'mcp__docs__search', query: 'x' })
  await clock.advance(MINUTE)
  expect(toasts.some((t) => t.startsWith('A wild Porygon'))).toBe(false)
  // The first wild mon comes a minute into the work, one of Route 1's own
  for (let k = 0; k < 4 && !toasts.some((t) => APPEARED.test(t)); k++) {
    await $.tool.call({ tool: 'Read', file_path: '/work/a.ts' })
    await clock.advance(MINUTE)
  }
  // Shiny now and then, as any wild mon may be
  expect(toasts.filter((t) => APPEARED.test(t))).toEqual([expect.stringMatching(/^A (shiny )?wild (Pidgey|Rattata) \(Lv\. \d+\) appeared!$/)])
})

test("a moment's mon held back before the first catch waits for the usual pace after it, none walking in over Lv. 2", { timeoutMs: 60000 }, async ($, hooks) => {
  hooks('tool.call', { tool: 'mcp__docs__search' }, () => ({ result: 'ok' }))
  const saved: Record<string, any> = { route: { index: 0, day: dayKey(HOUR) }, autoCatch: true, showAll: false }
  const { toasts, clock } = await working($, hooks, saved)
  await $.tool.call({ tool: 'mcp__docs__search', query: 'x' })
  for (let k = 0; k < 40 && !toasts.some((t) => t.startsWith('Gotcha!')); k++) {
    await $.tool.call({ tool: 'Read', file_path: '/work/a.ts' })
    await clock.advance(10000)
  }
  expect(toasts.some((t) => t.startsWith('Gotcha!'))).toBe(true)
  // Ten minutes of work on, its Porygon still waits
  for (let k = 0; k < 30; k++) {
    await $.tool.call({ tool: 'Read', file_path: '/work/a.ts' })
    await clock.advance(20000)
  }
  expect(toasts.some((t) => t.startsWith('A wild Porygon'))).toBe(false)
})

test("the plain wild mon before the first catch is always one of today's place", () => {
  const was = { route: S.route, cozy: S.cozy, placeTried: S.placeTried, nowMs: S.nowMs, trip: S.trip }
  try {
    Object.assign(S, { route: { index: 0, day: dayKey(HOUR) }, cozy: false, placeTried: null, nowMs: HOUR, trip: null })
    const here = wildOf(ROUTES[0])
    for (let k = 0; k < 200; k++) expect(here).toContain(plainPick({}).key)
  } finally {
    Object.assign(S, was)
  }
})

test('every mon that comes only of its condition tells it in the Pokédex, and none comes from an Egg', () => {
  expect(Object.keys(SPECIAL_HOW).toSorted()).toEqual([...SPECIAL].toSorted())
  for (let k = 0; k < 300; k++) expect(SPECIAL).not.toContain(newEgg({}, Math.random).key)
})

test('a sleeping Snorlax lies across the way already, and once woken hops for a moment', () => {
  const at = { spot: 20, offLeft: -30 }
  const asleep = { mon: 'snorlax', phase: 'entering', walked: 0, asleep: true }
  const { wild, event } = stepWild(asleep, { tick: 1, atHome: true, at, stayTicks: 100 })
  expect(event).toBe('arrived')
  expect(wild.phase).toBe('battle')
  // An awake foe walks in a step at a time
  expect(stepWild({ ...asleep, asleep: false }, { tick: 2, atHome: true, at, stayTicks: 100 }).wild.phase).toBe('entering')
  const woken = { ...wild, asleep: false, wokeAt: 10 }
  expect(isWaking(woken, 10)).toBe(true)
  expect(wakeHop(woken, 10)).toBe(-2)
  expect(isWaking(woken, 40)).toBe(false)
  expect(isWaking(wild, 10)).toBe(false)
})

test("Abra waits for a long think without a break, and comes once a day at most", async () => {
  // Three minutes, as a minute passes on most turns with extended thinking
  expect(LONG_THOUGHT_MS).toBe(3 * 60 * 1000)
  const saved: Record<string, any> = {}
  const $ = { store: { get: async (key: string) => saved[key], set: async (key: string, value: unknown) => void (saved[key] = value) }, session: { id: async () => 'one' } }
  expect(await onceADay($, 'abraDay')).toBe(true)
  expect(await onceADay($, 'abraDay')).toBe(false)
  saved.abraDay = '2000-01-01'
  expect(await onceADay($, 'abraDay')).toBe(true)
})
