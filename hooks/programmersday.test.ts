import { test, expect } from '../tests/kit.ts'
import { run, startedWith, toastsOf } from '../tests/helpers.ts'
import { fetchMon, LATER_GENS } from './custom.js'
import { EVENTS, eventOn, eventPick, giftsOf, twiceAsShiny } from './events.js'
import { PL } from './lang/pl.js'
import { eventName } from './lang/events-pl.js'
import { displayName } from './names.js'
import { skyStamps } from './weather.js'

const at = (year: number, month: number, day: number, hour = 12) => new Date(year, month - 1, day, hour).getTime()
const named = (ms: number) => eventOn(ms, null)?.name ?? null
const DAY = EVENTS.find((event) => event.name === "Programmers' Day")

test("Programmers' Day falls on the year's 256th day, September 13th, a leap year's 12th", () => {
  expect([at(2026, 9, 12), at(2026, 9, 13), at(2026, 9, 14)].map(named)).toEqual([null, "Programmers' Day", null])
  expect([at(2028, 9, 11), at(2028, 9, 12), at(2028, 9, 13)].map(named)).toEqual([null, "Programmers' Day", null])
  expect(eventName("Programmers' Day")).toBe('Dzień Programisty')
  expect(Object.hasOwn(PL, DAY.about)).toBe(true)
})

test("on Programmers' Day the Porygon line turns up, its shinies twice as often, and its present is an item", () => {
  expect(DAY.mons).toEqual(['porygon', 'porygon2', 'porygonz'])
  expect(DAY.mons).toContain(eventPick(DAY, () => 0.1, () => true).mon)
  for (const mon of DAY.mons) expect(twiceAsShiny(DAY, mon)).toBe(true)
  // Normal types besides the Porygon line come as ever
  expect(twiceAsShiny(DAY, 'snorlax')).toBe(false)
  expect(displayName('porygonz')).toBe('Porygon-Z')
  expect(giftsOf("Programmers' Day")).toEqual({ items: ['Link Cable', 'Rare Candy'], eggs: [] })
})

test("Programmers' Day's bits fall down the sky all day, and on no other day", () => {
  expect(skyStamps(40, at(2026, 9, 13, 12), 0)).toHaveLength(5)
  expect(skyStamps(40, at(2026, 9, 13, 23), 0).length).toBeGreaterThan(5)
  expect(skyStamps(40, at(2026, 9, 14, 12), 0)).toEqual([])
})

test('a mon past gen 1 is looked for in gen 2 first, then on to gen 5, Porygon-Z in its folder named porygonZ', async () => {
  const asked: string[] = []
  const get = async (url: string) => {
    asked.push(url)
    return { ok: false, status: 404, text: '{}', headers: {} }
  }
  await expect(fetchMon(get, 'porygonz', LATER_GENS)).rejects.toThrow('No mon named "porygonz" in generations 2, 3, 4, 5.')
  expect(asked.map((url) => url.match(/gen(\d)/)?.[1])).toEqual(['2', '3', '4', '5'])
  expect(asked.every((url) => url.includes('/porygonZ/'))).toBe(true)
})

test("a session open as Programmers' Day begins says so past midnight, as one starting that day would", async ($, on) => {
  on('http.fetch', () => {
    throw new Error('offline')
  })
  const toasts = toastsOf(on)
  const { clock } = await startedWith($, on, { mon: 'pikachu', mode: 'trainer', events: true, stats: { pikachu: { xp: 125, caught: true } } }, at(2026, 9, 12, 23) + 58 * 60 * 1000)
  await clock.advance(30 * 1000)
  expect(toasts.some((toast) => toast.includes("Programmers' Day is on!"))).toBe(false)
  await clock.advance(3 * 60 * 1000)
  expect(toasts.some((toast) => toast.includes("Programmers' Day is on!"))).toBe(true)
  expect(await run($, 'event')).toContain("Programmers' Day")
})
