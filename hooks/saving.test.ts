import { test, expect } from '../tests/kit.ts'
import { HOUR, PANE, run, startedWith } from '../tests/helpers.ts'
import { xpAt } from './levels.js'
import { freshen, saveRecords } from './play/saving.js'
import { S } from './state.js'

const FULL = { value: 100, at: 0 }

// A store whose reads and writes each take a moment, as the engine's do, so two saves overlap
function slowStore(stats: Record<string, any>) {
  const store: Record<string, any> = { stats: structuredClone(stats) }
  const later = <T>(value: T) => new Promise<T>((resolve) => setTimeout(() => resolve(value), 5))
  return {
    store,
    $: {
      store: {
        get: (key: string) => later(structuredClone(store[key])),
        set: (key: string, value: any) => later(void (store[key] = structuredClone(value))),
      },
    },
  }
}

test('two saves of the records at once both land, a mon caught during one kept, none taken back to the store copy', async () => {
  const { $, store } = slowStore({ abra: { xp: 1 }, pidgey: { xp: 1 } })
  S.stats = { abra: { xp: 1 }, pidgey: { xp: 1 } }
  S.stats.abra = { xp: 50 }
  const first = saveRecords($, ['abra'])
  // While the first awaits the store: Pidgey grows, and a Rattata is caught
  S.stats.pidgey = { xp: 70 }
  const second = saveRecords($, ['pidgey'])
  S.stats.rattata = { xp: 8, caught: true }
  const third = saveRecords($, ['rattata'])
  await Promise.all([first, second, third])
  expect(store.stats).toEqual({ abra: { xp: 50 }, pidgey: { xp: 70 }, rattata: { xp: 8, caught: true } })
  expect(S.stats).toEqual(store.stats)
})

test('a fresh read of a mon waiting to be saved keeps its newer record, not the store copy', async () => {
  const { $, store } = slowStore({ abra: { xp: 1 } })
  S.stats = { abra: { xp: 30 } }
  const saving = saveRecords($, ['abra'])
  await freshen($, ['abra'])
  expect(S.stats.abra).toEqual({ xp: 30 })
  await saving
  expect(store.stats.abra).toEqual({ xp: 30 })
})

test('a store that reads as nothing is written with every record this session holds, never only the one saved', async () => {
  const { $, store } = slowStore({ abra: { xp: 1 }, pidgey: { xp: 1 } })
  store.stats = null
  S.stats = { abra: { xp: 5 }, pidgey: { xp: 9 } }
  await saveRecords($, ['abra'])
  expect(store.stats).toEqual({ abra: { xp: 5 }, pidgey: { xp: 9 } })
})

test('a fresh read issued before a save lands, and answered after, keeps the saved record, not the older one it read', async () => {
  const { $, store } = slowStore({ abra: { xp: 1 } })
  S.stats = { abra: { xp: 50 } }
  const saving = saveRecords($, ['abra'])
  await new Promise((resolve) => setTimeout(resolve, 2))
  await freshen($, ['abra'])
  await saving
  expect(S.stats.abra).toEqual({ xp: 50 })
  expect(store.stats.abra).toEqual({ xp: 50 })
})

test('a release waiting behind another save leaves no empty record in the session, and a failed save holds nothing back', async () => {
  const { $, store } = slowStore({ abra: { xp: 1 }, pidgey: { xp: 1 } })
  S.stats = { abra: { xp: 1 }, pidgey: { xp: 9 } }
  const first = saveRecords($, ['pidgey'])
  delete S.stats.abra
  const second = saveRecords($, ['abra'])
  await first
  expect('abra' in S.stats).toBe(false)
  await second
  expect(store.stats).toEqual({ pidgey: { xp: 9 } })
  // A read that fails leaves Pidgey to the store's copy on the next fresh read
  const get = $.store.get
  $.store.get = () => Promise.reject(new Error('read failed'))
  S.stats.pidgey = { xp: 20 }
  await saveRecords($, ['pidgey']).catch(() => null)
  $.store.get = get
  store.stats.pidgey = { xp: 30 }
  await freshen($, ['pidgey'])
  expect(S.stats.pidgey).toEqual({ xp: 30 })
})

test('a buddy released leaves the buddies, the party picks, and the agents it came out for', async ($, on) => {
  const stats = { haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true }, dratini: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true } }
  const saved: Record<string, any> = { mon: 'haunter', stats, buddies: ['dratini'], partyPicks: ['dratini'], partyAgents: { explore: 'dratini' }, showAll: true }
  const { clock } = await startedWith($, on, saved, HOUR)
  await $.ui.mount({ ...PANE, surface: 'desktop' })
  await clock.advance(3000)
  await run($, 'release dratini')
  expect(saved.stats.dratini).toBeUndefined()
  expect(saved.buddies).toEqual([])
  expect(saved.partyPicks).toEqual([])
  expect(saved.partyAgents).toEqual({})
})

test('a buddy revived comes back from the Pokémon Center once its time is up, not on show or not', { timeoutMs: 60000 }, async ($, on) => {
  const stats = { haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true }, dratini: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true, fainted: { ms: 0, at: HOUR } } }
  const saved: Record<string, any> = { mon: 'haunter', stats, buddies: ['dratini'], showAll: true, difficulty: 'pallet' }
  const { clock } = await startedWith($, on, saved, HOUR)
  await $.ui.mount({ ...PANE, surface: 'desktop' })
  await clock.advance(3000)
  expect(await run($, 'revive dratini')).toContain('Pokémon Center')
  expect(saved.stats.dratini.healing).toBeDefined()
  await clock.advance(2 * 60 * 1000)
  expect(saved.stats.dratini.healing).toBeUndefined()
  expect(saved.stats.dratini.fainted).toBeUndefined()
})

test('the faint clock is written every half minute, not every beat, as a day-long clock wants no finer grain', async ($, on) => {
  const stats = { charmeleon: { xp: xpAt(40), food: FULL, happiness: FULL, caught: true, fainted: { ms: 0, at: 0 } } }
  const saved: Record<string, any> = { mon: 'charmeleon', stats, showAll: true }
  const { clock } = await startedWith($, on, saved, HOUR)
  await $.ui.mount({ ...PANE, surface: 'desktop' })
  // The session's first look moves the clock whatever the hour reads
  await clock.advance(1000)
  const first = saved.stats.charmeleon.fainted.at
  expect(first).toBeGreaterThan(0)
  // Three beats pass without a write: at ten seconds each they are all inside the half minute
  await clock.advance(20 * 1000)
  expect(saved.stats.charmeleon.fainted.at).toBe(first)
  await clock.advance(20 * 1000)
  expect(saved.stats.charmeleon.fainted.at).toBeGreaterThan(first)
})

test('no evolution, and no item spent on one, for a mon that has fainted', async ($, on) => {
  const stats = { charmeleon: { xp: xpAt(40), food: FULL, happiness: FULL, caught: true, fainted: { ms: 0, at: HOUR } } }
  const saved: Record<string, any> = { mon: 'charmeleon', stats, showAll: true }
  await startedWith($, on, saved, HOUR)
  expect(await run($, 'evolve')).toMatch(/fainted|Pokémon Center/)
})
