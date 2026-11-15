import { test, expect } from '../tests/kit.ts'
import { run, startedWith, toastsOf } from '../tests/helpers.ts'
import { xpAt } from './levels.js'
import { ordinal } from './texts.js'

const FULL = { value: 100, at: 0 }
const NOON = new Date(2027, 9, 18, 12).getTime()
const YEAR_AGO = new Date(2026, 9, 18, 9).getTime()

test('a mon met before dates were kept gets the day the Pokédex gives it, written down for good', async ($, on) => {
  const saved: Record<string, any> = {
    mon: 'kadabra',
    dex: { abra: { seen: YEAR_AGO, caught: YEAR_AGO }, kadabra: { seen: NOON - 1000, caught: NOON - 1000 } },
    stats: { kadabra: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true }, pidgey: { xp: xpAt(10), caught: true, met: 123 } },
  }
  await startedWith($, on, saved, NOON - 86400000)
  expect(saved.stats.kadabra.met).toBe(YEAR_AGO)
  expect(saved.stats.pidgey.met).toBe(123)
})

test("a year to the day after you met it, the mon's anniversary is toasted, noted, and brings a Rare Candy, once", { timeoutMs: 60000 }, async ($, on) => {
  const toasts = toastsOf(on)
  const saved: Record<string, any> = { mon: 'haunter', journal: [],
    // The journey begun on another day, so only the mon's own comes
    journeyStart: YEAR_AGO - 40 * 24 * 60 * 60 * 1000, stats: { haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true, met: YEAR_AGO } } }
  const { clock } = await startedWith($, on, saved, NOON)
  await clock.advance(65000)
  expect(toasts).toContain('🎂 1 year with Haunter today, since Oct 18, 2026!')
  expect(saved.journal.map((e) => e.text)).toContain('1 year with Haunter today')
  expect(saved.bag?.['Rare Candy']).toBe(1)
  expect(saved.stats.haunter.celebrated).toBe(2027)
  await clock.advance(5 * 60000)
  expect(toasts.filter((t) => t.startsWith('🎂'))).toHaveLength(1)
  expect(await run($, 'bag')).toContain('Rare Candy')
})

test('Cozy mode celebrates with no Rare Candy', { timeoutMs: 60000 }, async ($, on) => {
  const toasts = toastsOf(on)
  const saved: Record<string, any> = { mon: 'haunter', mode: 'cozy', journal: [], stats: { haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true, met: YEAR_AGO } } }
  const { clock } = await startedWith($, on, saved, NOON)
  await clock.advance(65000)
  expect(toasts).toContain('🎂 1 year with Haunter today, since Oct 18, 2026!')
  expect(saved.bag?.['Rare Candy']).toBeUndefined()
})

test('/pokemon met sets the day you met a mon, in debug, for its anniversary', async ($, on) => {
  const saved: Record<string, any> = { mon: 'haunter', debug: true, stats: { haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true }, dragonite: { xp: xpAt(60), caught: true } } }
  await startedWith($, on, saved, NOON)
  expect(await run($, 'met dragonite 2026-10-21')).toBe('You met Dragonite on Oct 21, 2026.')
  expect(new Date(saved.stats.dragonite.met).toDateString()).toBe(new Date(2026, 9, 21).toDateString())
  expect(await run($, 'met dragonite 2026-02-30')).toBe('That day is no day you could have met it.')
  expect(await run($, 'met mew 2026-10-21')).toBe('No mew in your box.')
  expect(await run($, 'met dragonite')).toMatch(/^Name the mon and the day/)
})

test('/pokemon anniversary shows the celebration now in debug, writing nothing', async ($, on) => {
  const toasts = toastsOf(on)
  const saved: Record<string, any> = { mon: 'haunter', debug: true, journal: [], stats: { haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true, met: YEAR_AGO } } }
  await startedWith($, on, saved, NOON - 86400000)
  expect(await run($, 'anniversary')).toBe("Showing Haunter's anniversary as it will look, with no Rare Candy and no journal entry.")
  expect(toasts).toContain('🎂 1 year with Haunter today, since Oct 18, 2026!')
  expect(saved.bag?.['Rare Candy']).toBeUndefined()
  expect(saved.journal).toEqual([])
  expect(await run($, 'anniversary mew')).toBe('No mew in your box.')
})

// A Trainer level reached a year ago to the day, as the archive wrote it down
const REACHED = { since: '2026-01-01', months: [], years: [], marks: {}, reached: { 7: '2026-10-18', 12: '2026-10-18' } }

test('a year to the day since a Trainer level, Professor Oak says so once, the highest of the day', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { mon: 'haunter', journal: [], archive: REACHED,
    stats: { haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true, met: NOON } } }
  const { clock } = await startedWith($, on, saved, NOON)
  await clock.advance(65000)
  await clock.advance(2000)
  // The higher of the two levels falling today, and nothing of the lower. His queue empties as
  // he tells it, so what he said is read from his notes, which keep it.
  const notes = () => (saved.oakNotes ?? []).map((n: any) => n.text).join(' | ')
  expect(notes()).toContain('1 year since you reached Trainer Lv. 12')
  expect(notes()).not.toContain('Lv. 7')
  expect(saved.levelYears).toEqual({ 12: 2027 })
  // Said once in the year
  await clock.advance(5 * 60000)
  expect(notes().match(/Trainer Lv\. 12/g)).toHaveLength(1)
})

test('a focus under way holds the level anniversary back, as it holds every other drop-in', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { mon: 'haunter', journal: [], archive: REACHED,
    // A focus still running as the day turns
    focus: { until: NOON + 20 * 60 * 1000, minutes: 25 },
    stats: { haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true, met: NOON } } }
  const { clock } = await startedWith($, on, saved, NOON)
  await clock.advance(65000)
  await clock.advance(2000)
  expect(JSON.stringify(saved.oakNotes ?? [])).not.toContain('Trainer Lv. 12')
  // Nothing written down either, so a later day can still say it
  expect(saved.levelYears).toBeUndefined()
})

test('an anniversary is named by its ordinal, the teens with th', () => {
  expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 23, 101, 111].map(ordinal)).toEqual(['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st', '22nd', '23rd', '101st', '111th'])
})
