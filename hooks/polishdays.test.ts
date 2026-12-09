import { test, expect, mock } from '../tests/kit.ts'
import { run, startedWith as startedAt, toastsOf } from '../tests/helpers.ts'
import { easterOf, EVENTS, eventOn, nextEvent } from './events.js'
import { BABIES } from './evolutions.js'
import { festiveStamps } from './festive.js'
import { SPRITES } from './frames.js'
import { PL } from './lang/pl.js'
import { S } from './state.js'

const at = (year: number, month: number, day: number, hour = 12) => new Date(year, month - 1, day, hour).getTime()
const named = (ms: number) => eventOn(ms, null)?.name ?? null
const PIDGEY_EGG = { mon: 'pidgey', key: 'pidgey', tier: 'common', variant: 'default', steps: 0, total: 300 }

// A session showing Haunter on the desktop at now, its meters half full, whose Bash calls work
async function startedWith($, on, now: number, extra: Record<string, unknown> = {}) {
  const half = { value: 50, at: now }
  const saved: Record<string, any> = { mon: 'haunter', events: true, wander: false, bugs: false, weather: false, stats: { haunter: { xp: 21333, food: half, happiness: half } }, ...extra }
  const toasts: string[] = []
  const clock = mock.clock(on, { now })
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
  on('session.surfaces', () => ({ value: ['terminal'] }))
  on('command.register', () => ({ value: undefined }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.close', () => ({ value: undefined }))
  on('ui.toast', ($, e) => {
    toasts.push(...e.text.split('\n'))
    return { value: undefined }
  })
  on('ui.log', () => ({ value: undefined }))
  on('ui.blit', () => ({ value: {} }))
  on('turn.complete', () => ({ text: '' }))
  on('agent.list', () => ({ value: [] }))
  on('tool.call', { tool: 'Bash' }, () => ({ result: { stdout: 'ok', stderr: '', interrupted: false } }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  return { saved, toasts, clock }
}

const bash = ($) => $.tool.call({ tool: 'Bash', command: 'ok' })

test('Fat Thursday and Dyngus Day move with Easter, 52 days before it and the day after, and Children\'s Day is Jun 1', () => {
  expect([2024, 2025, 2026, 2027].map(easterOf)).toEqual([[3, 31], [4, 20], [4, 5], [3, 28]])
  expect([at(2026, 2, 11), at(2026, 2, 12), at(2026, 2, 13), at(2026, 4, 5), at(2026, 4, 6), at(2026, 4, 7)].map(named)).toEqual([
    null, 'Fat Thursday', null, null, 'Dyngus Day', null,
  ])
  expect([at(2027, 2, 4), at(2027, 3, 29), at(2027, 6, 1), at(2027, 5, 31), at(2027, 6, 2)].map(named)).toEqual(['Fat Thursday', 'Dyngus Day', "Children's Day", null, null])
  // Its days as that year has them, for /pokemon event's until and from
  expect(eventOn(at(2026, 2, 12), null)).toMatchObject({ icon: '🍩', from: [2, 12], to: [2, 12] })
  expect(nextEvent(at(2027, 1, 20))).toMatchObject({ event: { name: 'Fat Thursday', from: [2, 4] } })
  expect(nextEvent(at(2026, 3, 1))).toMatchObject({ event: { name: 'April Fools' } })
  expect(nextEvent(at(2026, 4, 2))).toMatchObject({ event: { name: 'Dyngus Day', from: [4, 6] } })
  // On a day it shares with an older event, as 2025's Fat Thursday with Pokémon Day, the older wins
  expect(named(at(2025, 2, 27))).toBe('Pokémon Day')
})

test("each new event's mons come in the wild, Dyngus Day's shiny Water types twice as often, and each has its Polish", () => {
  const event = (name: string) => EVENTS.find((e) => e.name === name)
  expect(event('Fat Thursday').mons).toEqual(['slowpoke', 'jigglypuff', 'chansey', 'exeggcute', 'rattata'])
  expect(event('Dyngus Day')).toMatchObject({ shinyTypes: ['Water'], mons: ['squirtle', 'psyduck', 'poliwag', 'horsea', 'staryu', 'goldeen'] })
  // First forms of the families that grow up, none a special one nor a lone mon
  const first = event("Children's Day").mons
  expect(first).toEqual(expect.arrayContaining(['bulbasaur', 'caterpie', 'pikachu', 'eevee', 'magikarp']))
  for (const mon of ['ivysaur', 'tauros', 'dratini', 'snorlax', 'ditto']) expect(first).not.toContain(mon)
  expect(EVENTS.filter((e) => !Object.hasOwn(PL, e.name) || !Object.hasOwn(PL, e.about)).map((e) => e.name)).toEqual([])
  expect(PL['Fat Thursday']).toBe('Tłusty czwartek')
  expect(PL['{event} is on! {about}.']({ event: 'Dyngus Day', about: '…' })).toBe('Trwa Śmigus-dyngus! ….')
  expect(PL['{event} present']({ event: "Children's Day" })).toBe('Prezent na Dzień Dziecka')
})

test('on Fat Thursday every feed tosses a pączek, filling twice as much as a berry, the garden berries kept', async ($, on) => {
  const { saved, clock } = await startedWith($, on, at(2026, 2, 12), { bag: { 'Sitrus Berry': 1 } })
  expect(await run($, 'feed')).toBe('You toss Haunter a pączek 🍩')
  await clock.advance(10000)
  // A berry gives 20 food and 5 happiness, the pączek twice that
  expect(saved.stats.haunter.food.value).toBeGreaterThan(85)
  expect(saved.stats.haunter.happiness.value).toBeGreaterThan(57)
  expect(saved.bag).toEqual({ 'Sitrus Berry': 1 })
  expect(saved.feeds).toBe(1)
})

test('on Fat Thursday the scene shows its pączki, and on Dyngus Day water splashes across it', () => {
  S.eventsOn = true
  const drawn = (ms: number) => festiveStamps(40, 20, 15, ms, { upTo: 40, salt: 0 })
  expect(drawn(at(2026, 2, 12)).some((s) => s.colors.h === 0xfff4e0)).toBe(true)
  expect(drawn(at(2026, 4, 6)).filter((s) => s.colors.d === S.ink.rain)).toHaveLength(4)
  expect(drawn(at(2026, 4, 7))).toEqual([])
})

test("on Children's Day each step of an Egg counts twice", async ($, on) => {
  const { saved, clock } = await startedWith($, on, at(2026, 6, 1), { egg: PIDGEY_EGG })
  await bash($)
  await bash($)
  await clock.advance(30000)
  expect(saved.egg.steps).toBe(4)
})

// Each baby's sprite, fetched before and kept in the store
const FETCHED_BABIES = Object.fromEntries(BABIES.map((baby) => ['custom:' + baby, { gen: 2, sprite: SPRITES.pikachu, moves: ['Pound'] }]))

// Set off for Johto, so an Egg may hold a baby
const IN_JOHTO = { johto: { departed: '2026-05-01' } }

test("Children's Day's present is an Egg holding a gen 2 baby, an uncommon one", async ($, hooks) => {
  const saved: Record<string, any> = { events: true, journal: [], ...FETCHED_BABIES, ...IN_JOHTO }
  const toasts = toastsOf(hooks)
  const { clock } = await startedAt($, hooks, saved, at(2026, 6, 1))
  await clock.advance(1000)
  expect(saved.presents).toEqual([{ event: "Children's Day" }])
  expect(toasts).toContain("🎁 A Children's Day present came for you! /pokemon open opens it.")
  await run($, 'open')
  await clock.advance(3000)
  expect(BABIES).toContain(saved.egg?.mon)
  expect(saved.egg).toMatchObject({ key: saved.egg.mon, tier: 'uncommon', total: 500 })
  expect(saved.bag).toBeUndefined()
})

test("before Johto, Children's Day's present holds one of its items, no baby's Egg to tell of Johto early", async ($, hooks) => {
  const saved: Record<string, any> = { events: true, journal: [], presents: [{ event: "Children's Day" }], ...FETCHED_BABIES }
  const { clock } = await startedAt($, hooks, saved, at(2026, 6, 1))
  await run($, 'open')
  await clock.advance(3000)
  expect(saved.egg).toBeUndefined()
  expect(saved.eggsWaiting).toBeUndefined()
  expect(Object.keys(saved.bag ?? {}).some((item) => ['Soothe Bell', 'Rare Candy'].includes(item))).toBe(true)
})

test("with an Egg carried, Children's Day's baby Egg waits in line for it to hatch", async ($, hooks) => {
  const saved: Record<string, any> = { events: true, journal: [], egg: PIDGEY_EGG, presents: [{ event: "Children's Day" }], ...FETCHED_BABIES, ...IN_JOHTO }
  const toasts = toastsOf(hooks)
  const { clock } = await startedAt($, hooks, saved, at(2026, 6, 1))
  await run($, 'open')
  await clock.advance(3000)
  expect(saved.egg).toEqual(PIDGEY_EGG)
  expect(saved.eggsWaiting).toHaveLength(1)
  expect(BABIES).toContain(saved.eggsWaiting[0].mon)
  expect(saved.eggsWaiting[0]).toMatchObject({ tier: 'uncommon', steps: 0, total: 500 })
  expect(saved.bag).toBeUndefined()
  expect(toasts).toContain("An Egg was in the Children's Day present! It waits in line for the Egg you carry to hatch.")
  expect(await run($, 'bag')).toContain('1 Egg waits its turn, starting as the one you carry hatches.')
})
