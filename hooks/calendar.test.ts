import { test, expect } from '../tests/kit.ts'
import { run, startedWith, toastsOf, working } from '../tests/helpers.ts'
import { cardHtml } from './card.js'
import { dexText } from './texts.js'
import { giftEgg } from './egg.js'
import { disguised, eventOn, EVENTS } from './events.js'
import { wildColors } from './festive.js'
import { S } from './state.js'

const at = (month: number, day: number, year = 2027) => new Date(year, month - 1, day, 12).getTime()
const named = (ms: number, birthday = null) => eventOn(ms, birthday)?.name ?? null
const PIDGEY_EGG = { mon: 'pidgey', key: 'pidgey', tier: 'common', variant: 'default', steps: 0, total: 300 }
const HALLOWEEN = EVENTS.find((e) => e.name === 'Halloween')

test("the Trainer Card's and the graveyard's dates are the day where you are, as a moment past midnight is", () => {
  const pastMidnight = new Date(2027, 0, 2, 0, 30).getTime()
  expect(cardHtml({}, pastMidnight)).toContain('on Jan 2, 2027.')
  expect(dexText({}, null, [{ mon: 'onix', level: 30, at: pastMidnight }])).toContain('Onix, Lv. 30, on Jan 2, 2027')
})

test("the calendar has Valentine's Day, Pokémon Day, and April Fools, each a day long", () => {
  expect([at(2, 13), at(2, 14), at(2, 15), at(2, 27), at(2, 28), at(4, 1), at(4, 2)].map((ms) => named(ms))).toEqual([
    null, "Valentine's Day", null, 'Pokémon Day', null, 'April Fools', null,
  ])
})

test('your birthday is an event of its own from the day before to the day after, ahead of any other', () => {
  expect([at(3, 10), at(3, 11), at(3, 12), at(3, 13), at(3, 14)].map((ms) => named(ms, [3, 12]))).toEqual([null, 'Birthday', 'Birthday', 'Birthday', null])
  expect(named(at(3, 12))).toBe(null)
  expect(named(at(2, 14), [2, 14])).toBe('Birthday')
  expect(eventOn(at(3, 12), [3, 12])).toMatchObject({ icon: '🎂', from: [3, 11], to: [3, 13] })
  // Its Egg holds a rare base form
  expect(eventOn(at(3, 12), [3, 12]).gifts.eggs).toEqual(['hitmonlee', 'hitmonchan', 'chansey', 'kangaskhan', 'scyther', 'pinsir', 'tauros', 'eevee'])
  // Across a month's end and the year's, and a leap day's birthday in a year without one
  expect([at(2, 28), at(3, 1), at(3, 2), at(3, 3)].map((ms) => named(ms, [3, 1]))).toEqual(['Birthday', 'Birthday', 'Birthday', null])
  expect([at(12, 31, 2026), at(1, 1), at(1, 2), at(1, 3)].map((ms) => named(ms, [1, 1]))).toEqual(['Birthday', 'Birthday', 'Birthday', null])
  expect([at(2, 27), at(2, 28), at(3, 1), at(3, 2), at(3, 3)].map((ms) => named(ms, [2, 29]))).toEqual(["Pokémon Day", 'Birthday', 'Birthday', 'Birthday', null])
})

test("an event's Egg holds one of its mons not caught yet, any of them once all are", () => {
  const caught = { gastly: { seen: 1, caught: 1 } }
  // The first draw picks the mon, the second whether it's shiny
  const draws = (...values: number[]) => () => values.shift() ?? 0.5
  expect(giftEgg(['gastly', 'zubat'], caught, draws(0, 0.5))).toEqual({ mon: 'zubat', key: 'zubat', tier: 'common', variant: 'default', steps: 0, total: 300 })
  expect(giftEgg(['zubat'], {}, draws(0, 0)).variant).toBe('shiny')
  expect(giftEgg(['gastly'], caught, () => 0).mon).toBe('gastly')
  expect(giftEgg(['eevee'], {}, () => 0)).toMatchObject({ tier: 'rare', total: 800 })
})

test("an event's present comes once a year, announced already or not, and waits wrapped until opened", async ($, hooks) => {
  const saved: Record<string, any> = { events: true, journal: [], eventSeen: 'Halloween 2026' }
  const toasts = toastsOf(hooks)
  const { clock } = await startedWith($, hooks, saved, at(10, 30, 2026))
  await clock.advance(1000)
  expect(saved.presents).toEqual([{ event: 'Halloween' }])
  expect(saved.eventGift).toBe('Halloween 2026')
  expect(toasts).toContain('🎁 A Halloween present came for you! /pokemon open opens it.')
  expect(saved.bag).toBeUndefined()
  expect(await run($, 'open')).toBe('You untie the ribbon...')
  expect(await run($, 'open')).toBe('The present is opening already!')
  await clock.advance(3000)
  expect(saved.presents).toEqual([])
  // An Egg of its mons, or one of its items
  const egg = saved.egg && HALLOWEEN.gifts.eggs.includes(saved.egg.mon)
  const item = Object.keys(saved.bag ?? {}).filter((i) => HALLOWEEN.gifts.items.includes(i)).length === 1
  expect(egg !== item).toBe(true)
  await $.session.start({ cwd: '/work', surface: 'terminal', isInteractive: true })
  await clock.advance(1000)
  expect(saved.presents).toEqual([])
  expect(await run($, 'open')).toBe('You have no present to open. Each event brings one, once a year.')
})

// Halloween's mons are all common, so with an Egg carried its present never holds one
test("with an Egg carried an event's present holds one of its items in place of a common Egg", async ($, hooks) => {
  const saved: Record<string, any> = { events: true, journal: [], egg: PIDGEY_EGG, presents: [{ event: 'Halloween' }] }
  const toasts = toastsOf(hooks)
  const { clock } = await startedWith($, hooks, saved, at(10, 30, 2026))
  await run($, 'open')
  await clock.advance(3000)
  expect(saved.egg).toEqual(PIDGEY_EGG)
  expect(saved.eggsWaiting).toBeUndefined()
  expect(Object.keys(saved.bag)).toHaveLength(1)
  expect(HALLOWEEN.gifts.items).toContain(Object.keys(saved.bag)[0])
  expect(toasts.some((t) => t.includes('in the Halloween present'))).toBe(true)
})

test("with debug on, /pokemon present wraps a present for the event named, leaving the year's own due", async ($, hooks) => {
  const saved: Record<string, any> = { events: false, journal: [], debug: true }
  await startedWith($, hooks, saved, at(10, 30, 2026))
  expect(await run($, 'present win')).toBe('🎁 A Winter present came for you! /pokemon open opens it.')
  expect(await run($, 'present birthday')).toBe('🎁 A Birthday present came for you! /pokemon open opens it.')
  expect(saved.presents).toEqual([{ event: 'Winter' }, { event: 'Birthday' }])
  expect(saved.eventGift).toBeUndefined()
  expect(await run($, 'present easter')).toMatch(/^Unknown event "easter"\. Pick one of New Year, Halloween/)
})

test('a present left opening when its session closed opens as the next one starts', async ($, hooks) => {
  const saved: Record<string, any> = { events: false, journal: [], egg: PIDGEY_EGG, presents: [{ event: 'Halloween', opening: true }, { event: 'Birthday' }] }
  const { clock } = await startedWith($, hooks, saved, at(10, 30, 2026))
  await clock.advance(3000)
  expect(saved.presents).toEqual([{ event: 'Birthday' }])
  expect(Object.keys(saved.bag)).toHaveLength(1)
})

test('a present another session finished opening while this one opened it too gives nothing twice', async ($, hooks) => {
  const saved: Record<string, any> = { events: false, journal: [], egg: PIDGEY_EGG, presents: [{ event: 'Winter', opening: true }] }
  const { clock } = await startedWith($, hooks, saved, at(10, 30, 2026))
  saved.presents = []
  saved.bag = { Potion: 1 }
  await clock.advance(3000)
  expect(saved.bag).toEqual({ Potion: 1 })
  expect(saved.presents).toEqual([])
})

test('a present another session marked as its own opening while this one opened it is left to that one', async ($, hooks) => {
  const saved: Record<string, any> = { events: false, journal: [], egg: PIDGEY_EGG, presents: [{ event: 'Winter' }] }
  const { clock } = await startedWith($, hooks, saved, at(10, 30, 2026))
  expect(await run($, 'open')).toBe('You untie the ribbon...')
  expect(saved.presents[0].opening).toEqual(expect.any(String))
  // Another session's mark is written over this one's before the lid flies off
  saved.presents = [{ event: 'Winter', opening: 'another-session' }]
  saved.bag = { Potion: 1 }
  await clock.advance(3000)
  expect(saved.bag).toEqual({ Potion: 1 })
  expect(saved.presents).toEqual([{ event: 'Winter', opening: 'another-session' }])
})

test('on April Fools Ditto hides as every third wild mon, and the wild mons wear swapped colors', () => {
  const pick = { mon: 'pidgey' }
  expect(disguised(pick, () => 0.2)).toBe(pick)
  expect(disguised(pick, () => 0.2, 1 / 3)).toEqual({ mon: 'pidgey', ditto: true })
  S.eventsOn = true
  const colors = { a: 0x112233, b: 0x01000000 }
  expect(wildColors(colors, at(4, 1))).toEqual({ a: 0x223311, b: 0x01000000 })
  expect(wildColors(colors, at(4, 2))).toBe(colors)
})

test('/pokemon birthday saves the day month first, tells it, and forgets it with off', async ($, hooks) => {
  const saved: Record<string, any> = {}
  await working($, hooks, saved)
  expect(await run($, 'birthday')).toBe('No birthday saved. /pokemon birthday 12-03 saves Dec 3.')
  expect(await run($, 'birthday 2-30')).toBe('Give the day month first, like /pokemon birthday 12-03 for Dec 3.')
  expect(await run($, 'birthday 2-29')).toBe("Birthday saved: Feb 29. From the day before to the day after there's a party, and a present for you. 🎂")
  expect(saved.birthday).toEqual([2, 29])
  expect(await run($, 'birthday')).toBe('Your birthday is Feb 29. 🎂')
  expect(await run($, 'birthday off')).toBe('Birthday forgotten.')
  expect(saved.birthday).toBeUndefined()
})

test('a session starting on your birthday wishes you a happy one with a present, once a year', async ($, hooks) => {
  // The tests' clock starts on Jan 1, 1970, New Year's Day, which a birthday wins over, New
  // Year's own present coming too. An Egg carried makes the present an item.
  const saved: Record<string, any> = { events: true, birthday: [1, 1], journal: [], egg: PIDGEY_EGG }
  const { toasts } = await working($, hooks, saved)
  expect(toasts).toContain('🎂 Birthday is on! Happy birthday! A party for three days, and a present for you.')
  expect(toasts).toContain('🎁 A Birthday present came for you! /pokemon open opens it.')
  expect(saved.presents).toEqual([{ event: 'Birthday' }, { event: 'New Year' }])
  await $.session.start({ cwd: '/work', surface: 'terminal', isInteractive: true })
  expect(saved.presents).toEqual([{ event: 'Birthday' }, { event: 'New Year' }])
})

test("on Valentine's Day a pet grows friendship twice as much", async ($, hooks) => {
  const saved: Record<string, any> = {
    events: true, mon: 'golbat', stats: { golbat: { xp: 22 ** 3, friendship: 100, food: { value: 90, at: 0 }, happiness: { value: 40, at: 0 } } },
  }
  const { clock } = await startedWith($, hooks, saved, at(2, 14))
  await run($, 'pet')
  await clock.advance(5000)
  // A pet is 3 points, and 6 that day
  expect(saved.stats.golbat.friendship).toBe(106)
})

test("the Trainer Card names your birthday when it's the day", () => {
  expect(cardHtml({ birthday: [3, 12] }, at(3, 12))).toContain('Trainer Card · 🎂 Birthday')
  expect(cardHtml({ birthday: [3, 12] }, at(3, 14))).not.toContain('Birthday')
})
