import { test, expect } from '../tests/kit.ts'
import { ANSWERED, nodesOf, propsOf, run } from '../tests/helpers.ts'
import { mount, startedWith, STATS, textOf } from '../tests/desktop.ts'
import { CART_INKS, CART_RISE_MOST, CART_ROOM, cartStamps } from './icecart.js'
import { ICE_CREAM_FRIENDSHIP, ICE_CREAM_MOST, ICE_JOBS, iceWorkOf, SCOOP_MS, scoopsMade, seasonPace } from './icework.js'
import { PET_HAPPINESS } from './meters.js'
import { FRIENDSHIP } from './records.js'
import { decorOf, overlaps, theme } from './ranchmeadow.js'
import { S } from './state.js'

// The ice cream stand on the Ranch: Ice mons from your Box serving at a cart on the meadow, now and
// then making an Ice Cream for the Bag, which the next pet you give takes first

const HOUR = 60 * 60 * 1000
const FED = { food: { value: 90, at: 0 }, happiness: { value: 90, at: 0 } }
const WINTER_NOON = new Date(1970, 0, 1, 12).getTime()
const SUMMER_NOON = new Date(1970, 6, 1, 12).getTime()
const BASE = { route: { index: 0, day: '1970-01-01' }, trainerLevel: 10, mode: 'free', showAll: true, partyPicks: [], specimen: { last: '1970-01-01' } }
const SUMMER = { ...BASE, route: { index: 0, day: '1970-07-01' }, specimen: { last: '1970-07-01' } }
const withMons = (mons: Record<string, number>) => ({ stats: { ...STATS, ...Object.fromEntries(Object.entries(mons).map(([name, xp]) => [name, { xp, ...FED }])) } })
const buttonsOf = (tree, prefix: string) => propsOf(nodesOf(tree).find((n) => n.type === 'Client' && propsOf(n).props?.buttons?.some((b) => b.key.startsWith(prefix))) ?? { props: { props: { buttons: [] } } }).props.buttons
const FRESH = { helper: null, auto: true, helpers: {} }
const nearlyMade = (progress = SCOOP_MS - 1, total = 0) => ({ roles: { ice: FRESH }, made: { progress, total } })
async function turn($, clock) {
  await clock.advance(30000)
  await $.turn.complete(ANSWERED)
}

test('an Ice Cream comes for each four hours of work at the pace, sooner in summer, later in winter, a quarter sooner with the brisk knack', () => {
  const never = () => 1
  expect([seasonPace('summer'), seasonPace('spring'), seasonPace('autumn'), seasonPace('winter')]).toEqual([4 / 3, 1, 1, 2 / 3])
  expect(scoopsMade({ progress: 0, work: SCOOP_MS, name: 'seel', season: 'spring', room: 5, random: never })).toEqual({ progress: 0, scoops: 1 })
  expect(scoopsMade({ progress: 0, work: 3 * HOUR, name: 'seel', season: 'summer', room: 5, random: never })).toEqual({ progress: 0, scoops: 1 })
  expect(scoopsMade({ progress: 0, work: 3 * HOUR, name: 'seel', season: 'winter', room: 5, random: never })).toEqual({ progress: 2 * HOUR, scoops: 0 })
  // Shellder is brisk
  expect(scoopsMade({ progress: 0, work: 2 * HOUR, name: 'shellder', season: 'spring', room: 5, random: never })).toEqual({ progress: 2.5 * HOUR, scoops: 0 })
  expect(scoopsMade({ progress: SCOOP_MS - 1, work: 2, name: 'seel', season: 'spring', room: 5, random: never })).toEqual({ progress: 1, scoops: 1 })
  // Seel is generous: now and then two at once, never past the room the Bag has
  expect(scoopsMade({ progress: SCOOP_MS - 1, work: 1, name: 'seel', season: 'spring', room: 5, random: () => 0 })).toEqual({ progress: 0, scoops: 2 })
  expect(scoopsMade({ progress: SCOOP_MS - 1, work: 1, name: 'seel', season: 'spring', room: 1, random: () => 0 })).toEqual({ progress: SCOOP_MS - 1, scoops: 1 })
  expect(scoopsMade({ progress: SCOOP_MS - 1, work: 1, name: 'shellder', season: 'spring', room: 5, random: () => 0 }).scoops).toBe(1)
  // With the Bag full, the work holds a moment short of the next
  expect(scoopsMade({ progress: 0, work: 9 * HOUR, name: 'seel', season: 'spring', room: 0, random: never })).toEqual({ progress: SCOOP_MS - 1, scoops: 0 })
  expect(scoopsMade({ progress: 0, work: HOUR, name: 'seel', season: 'spring', room: 0, random: never })).toEqual({ progress: HOUR, scoops: 0 })
  expect(ICE_JOBS.ice.can('delibird') && ICE_JOBS.ice.can('smoochum') && ICE_JOBS.ice.can('lapras') && !ICE_JOBS.ice.can('pikachu')).toBe(true)
})

test("the stand's work as saved: sound, a later version's fields kept, the work toward the next short of one", () => {
  const saved = { later: 1, made: { progress: 5, total: 3, extra: 'x' }, roles: { ice: { helper: 'seel', auto: false, helpers: { seel: { dug: 5, at: 1, total: 9 }, pidgey: { dug: 1, at: 1 } } } } }
  expect(iceWorkOf(saved)).toEqual({ later: 1, made: { progress: 5, total: 3, extra: 'x' }, roles: { ice: { helper: 'seel', auto: false, helpers: { seel: { dug: 5, at: 1, total: 9 } } } } })
  expect(iceWorkOf(null)).toEqual({ roles: { ice: FRESH }, made: { progress: 0, total: 0 } })
  expect(iceWorkOf({ made: { progress: -4, total: 'a' } }).made).toEqual({ progress: 0, total: 0 })
  expect(iceWorkOf({ made: { progress: SCOOP_MS * 3, total: 2.5 } }).made).toEqual({ progress: SCOOP_MS - 1, total: 2 })
  expect(iceWorkOf({ made: [1] }).made).toEqual({ progress: 0, total: 0 })
})

test('an Ice mon of your Box serves by your work, the work toward the next Ice Cream growing, the rest as they were', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...SUMMER, ...withMons({ seel: 1000, pidgey: 1000 }) }, {}, { now: SUMMER_NOON })
  await turn($, clock)
  expect(saved.iceWork.roles.ice.helpers.seel.dug).toBeGreaterThan(0)
  // Seel at 1.4 times your pace as a Novice, a third more in summer
  expect(Math.abs(saved.iceWork.made.progress - saved.iceWork.roles.ice.helpers.seel.dug * 1.4 * (4 / 3))).toBeLessThan(2)
  expect(saved.iceWork.roles.ice.helpers.pidgey).toBeUndefined()
  expect(saved.iceCream).toBeUndefined()
})

test('an Ice Cream made goes to the Bag, told in the Journal, the first ever with a small toast', async ($, on) => {
  const { saved, clock, toasts } = await startedWith($, on, { ...BASE, ...withMons({ shellder: 1000 }), iceWork: nearlyMade() }, {}, { now: WINTER_NOON })
  await turn($, clock)
  expect(saved.iceCream.count).toBe(1)
  expect(saved.iceWork.made.total).toBe(1)
  expect(saved.iceWork.made.progress).toBeLessThan(SCOOP_MS)
  expect((saved.journal ?? []).map((e) => e.text)).toContain('🍦 Shellder made an Ice Cream at the stand')
  expect(toasts).toContain('🍦 Shellder made an Ice Cream at the stand! The next time you pet your mon, it gets one.')
})

test('a later Ice Cream comes with no toast', async ($, on) => {
  const { saved, clock, toasts } = await startedWith($, on, { ...BASE, ...withMons({ shellder: 1000 }), iceWork: nearlyMade(SCOOP_MS - 1, 4) }, {}, { now: WINTER_NOON })
  await turn($, clock)
  expect(saved.iceWork.made.total).toBe(5)
  expect(toasts.some((t) => t.includes('Ice Cream'))).toBe(false)
})

test('with the Bag holding five, the stand makes none, its work held a moment short of the next', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...BASE, ...withMons({ shellder: 1000 }), iceCream: { count: ICE_CREAM_MOST }, iceWork: nearlyMade() }, {}, { now: WINTER_NOON })
  await turn($, clock)
  expect(saved.iceCream.count).toBe(ICE_CREAM_MOST)
  expect(saved.iceWork.made).toEqual({ progress: SCOOP_MS - 1, total: 0 })
  expect(await run($, 'icecream')).toContain('🍦 The Bag holds 5 Ice Creams, so the stand waits till a pet takes one.')
})

test('a pet you give takes an Ice Cream first: twice the happiness and a little more friendship', async ($, on) => {
  const stats = { ...STATS, haunter: { ...STATS.haunter, friendship: 100, happiness: { value: 10, at: WINTER_NOON } } }
  const { saved, clock } = await startedWith($, on, { ...BASE, stats, iceCream: { count: 2 } }, {}, { now: WINTER_NOON })
  expect(await run($, 'pet')).toMatch(/ ♥ Haunter gets an Ice Cream 🍦 from the stand too!$/)
  await clock.advance(5000)
  expect(saved.iceCream.count).toBe(1)
  expect(saved.stats.haunter.friendship).toBe(100 + FRIENDSHIP.pet + ICE_CREAM_FRIENDSHIP)
  expect(saved.stats.haunter.happiness.value).toBeGreaterThanOrEqual(10 + 2 * PET_HAPPINESS - 1)
  // The next pet, its hearts gone, takes the next
  expect(await run($, 'pet')).toContain('gets an Ice Cream')
  await clock.advance(5000)
  expect(saved.iceCream.count).toBe(0)
  expect(await run($, 'pet')).not.toContain('Ice Cream')
})

test('no second Ice Cream goes while the first one is still being enjoyed', async ($, on) => {
  const stats = { ...STATS, haunter: { ...STATS.haunter, happiness: { value: 10, at: 0 } } }
  const { saved, clock } = await startedWith($, on, { ...BASE, stats, iceCream: { count: 3 } }, {}, { now: WINTER_NOON })
  await run($, 'pet')
  expect(await run($, 'pet')).not.toContain('Ice Cream')
  await clock.advance(5000)
  expect(saved.iceCream.count).toBe(2)
})

test('a mon as happy as can be takes no Ice Cream', async ($, on) => {
  const stats = { ...STATS, haunter: { ...STATS.haunter, happiness: { value: 100, at: WINTER_NOON } } }
  const { saved, clock } = await startedWith($, on, { ...BASE, stats, iceCream: { count: 3 } }, {}, { now: WINTER_NOON })
  expect(await run($, 'pet')).toContain('is already as happy as can be')
  await clock.advance(5000)
  expect(saved.iceCream.count).toBe(3)
})

test('the Bag tells what an Ice Cream is for, and /pokemon use sends it to the next pet', async ($, on) => {
  await startedWith($, on, { ...BASE, iceCream: { count: 1 } }, {}, { now: WINTER_NOON })
  expect(await run($, 'use ice cream')).toBe('The Ice Cream goes to your mon the next time you pet it: /pokemon pet.')
  expect(await run($, 'bag')).toContain('Ice Cream')
})

test('in Cozy mode the stand is set aside: no one serves, the Bag keeps its Ice Cream from a pet', async ($, on) => {
  const stats = { ...STATS, seel: { xp: 1000, ...FED }, haunter: { ...STATS.haunter, happiness: { value: 10, at: 0 } } }
  const { saved, clock } = await startedWith($, on, { ...BASE, mode: 'cozy', stats, iceCream: { count: 1 } }, {}, { now: WINTER_NOON })
  await turn($, clock)
  expect(saved.iceWork).toBeUndefined()
  expect(await run($, 'icecream')).toContain('Cozy mode')
  expect(await run($, 'pet')).not.toContain('Ice Cream')
  expect(saved.iceCream.count).toBe(1)
})

test("the stand's Ice Cream is kept apart from the Bag, so a version before it, writing the Bag, never drops it", async ($, on) => {
  const stats = { ...STATS, haunter: { ...STATS.haunter, happiness: { value: 10, at: WINTER_NOON } } }
  const { saved } = await startedWith($, on, { ...BASE, stats, bag: { Potion: 1 }, iceCream: { count: 2 } }, {}, { now: WINTER_NOON })
  expect(await run($, 'bag')).toContain('Ice Cream')
  // A 1.0.0 session beside writes the Bag with the items it knows
  saved.bag = { Potion: 2 }
  expect(await run($, 'pet')).toContain('gets an Ice Cream')
  expect(saved.iceCream.count).toBe(1)
  expect(saved.bag).toEqual({ Potion: 2 })
})

test('Ice Cream in the Bag itself, as the stand once put it there, moves apart with nothing lost', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...BASE, ...withMons({ shellder: 1000 }), bag: { 'Ice Cream': 2, Potion: 1, Later: 4 }, iceCream: { count: 1 } }, {}, { now: WINTER_NOON })
  await turn($, clock)
  expect(saved.bag).toEqual({ Potion: 1, Later: 4 })
  expect(saved.iceCream.count).toBe(3)
  expect(await run($, 'icecream')).toContain('3/5 in the Bag')
})

test('before the Ranch opens no one serves, and /pokemon icecream says it opens with it', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...BASE, mode: 'trainer', showAll: false, ...withMons({ seel: 1000 }) }, {}, { now: WINTER_NOON })
  await turn($, clock)
  expect(saved.iceWork).toBeUndefined()
  expect(await run($, 'icecream')).toBe('🔒 The ice cream stand opens with the Ranch, at 20 species caught: 0/20 so far.')
})

test('/pokemon icecream tells the servers and the next Ice Cream, picks one, and lists the register', async ($, on) => {
  const { saved } = await startedWith($, on, { ...SUMMER, ...withMons({ seel: 1000, delibird: 1000 }) }, {}, { now: SUMMER_NOON })
  const told = await run($, 'icecream')
  expect(told).toContain('🍦 Ice cream stand · ')
  expect(told).toContain('🍦 Next Ice Cream: 0% · 0/5 in the Bag · Summer: they come sooner.')
  expect(await run($, 'icecream list')).toContain('❄️ frost · 🧊 chill · 😴 rest · 🎯 knack')
  expect(await run($, 'icecream delibird')).toBe('Delibird serves at the stand now.')
  expect(saved.iceWork.roles.ice).toMatchObject({ helper: 'delibird', auto: false })
  expect(await run($, 'icecream pikachu')).toContain("can't serve at the stand now")
  expect(await run($, 'icecream none')).toContain('🚫 No server: /pokemon icecream auto')
})

test('with no Ice mon the stand tells what could serve, with no Ice Cream line', async ($, on) => {
  await startedWith($, on, { ...BASE }, {}, { now: WINTER_NOON })
  const told = await run($, 'icecream')
  expect(told).toContain('Seel, Shellder, Jynx, Lapras, Swinub, Sneasel, Delibird, or Articuno')
  expect(told).not.toContain('Next Ice Cream')
})

test("the Ranch's 🍦 opens the stand's frame over the meadow, closing the Extras, and closes it again", async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...BASE, ...withMons({ seel: 1000 }) }, {}, { now: WINTER_NOON })
  await turn($, clock)
  const ranch = await mount($, 'ranch', 'Ranch', 90)
  expect(buttonsOf(await ranch.drawn(), 'ranch-stand').map((b) => b.label)).toEqual(['🍦'])
  await ranch.press({ key: 'ranch-extras', in: 'ranch-extras' })
  await ranch.press({ key: 'ranch-stand', in: 'ranch-stand' })
  await clock.advance(100)
  const open = await ranch.drawn()
  expect(buttonsOf(open, 'ranch-stand').map((b) => b.label)).toEqual(['🍦 Close'])
  expect(buttonsOf(open, 'ranch-extras').map((b) => b.label)).toEqual(['🧺'])
  expect(textOf(open)).toContain('🍦 Ice cream stand · ')
  expect(textOf(open)).toContain('Serving now: Seel')
  expect(textOf(open)).toContain('🍦 Next Ice Cream: ')
  expect(buttonsOf(open, 'ranch-ice-mode:ice:').map((b) => b.label)).toEqual(['● 🔄 Take turns by themselves', '○ ✋ Picked by hand', '○ 🚫 No helper'])
  await ranch.press({ key: 'ranch-ice-mode:ice:none', in: 'ranch-ice-mode-ice' })
  await clock.advance(100)
  expect(saved.iceWork.roles.ice).toMatchObject({ helper: null, auto: false })
  await ranch.press({ key: 'ranch-stand', in: 'ranch-stand' })
  await clock.advance(100)
  expect(textOf(await ranch.drawn())).not.toContain('🍦 Ice cream stand · ')
})

test('in Cozy mode the Ranch has no 🍦', async ($, on) => {
  await startedWith($, on, { ...BASE, mode: 'cozy', ...withMons({ seel: 1000 }) }, {}, { now: WINTER_NOON })
  const ranch = await mount($, 'ranch', 'Ranch', 90)
  expect(buttonsOf(await ranch.drawn(), 'ranch-stand')).toEqual([])
})

test('the cart stands on the meadow while one serves, its server behind the counter', async ($, on) => {
  // Others of the Box out on the meadow, as with none of them it shows no meadow at all
  const { clock } = await startedWith($, on, { ...BASE, ...withMons({ seel: 1000, pidgey: 1000, rattata: 1000 }) }, {}, { now: WINTER_NOON })
  await turn($, clock)
  const ranch = await mount($, 'ranch', 'Ranch', 90)
  const svgs = nodesOf(await ranch.drawn()).filter((n) => n.type === 'Svg').map((n) => propsOf(n).source).join('')
  expect(svgs.toLowerCase()).toContain(CART_INKS[theme()].H.toString(16))
})

test('a server evolving serves on as what it became, its work with it', { timeoutMs: 60000 }, async ($, on) => {
  const stats = { ...STATS, seel: { xp: 50000, caught: true, ...FED, evolveOwed: 'dewgong' } }
  const ice = { helper: 'seel', auto: false, helpers: { seel: { dug: 0, at: 0, total: 50 } } }
  const { saved, clock } = await startedWith($, on, { ...BASE, stats, mon: 'seel', iceWork: { roles: { ice } } }, {}, { now: WINTER_NOON })
  await clock.advance(30000)
  expect(saved.stats.dewgong).toBeDefined()
  expect(saved.iceWork.roles.ice).toMatchObject({ helper: 'dewgong', helpers: { dewgong: { total: 50 } } })
})

test("a server's rank reached is told in the Journal", async ($, on) => {
  const ice = { ...FRESH, helpers: { seel: { dug: 0, at: WINTER_NOON, total: 20 * HOUR - 10000 } } }
  const { saved, clock } = await startedWith($, on, { ...BASE, ...withMons({ seel: 1000 }), iceWork: { roles: { ice } } }, {}, { now: WINTER_NOON })
  await turn($, clock)
  expect((saved.journal ?? []).map((e) => e.text)).toContain('🍦 Seel rises to Scooper at the ice cream stand!')
})

test("the cart's room on the meadow is clear of the barn and of what the Ranch's levels bring, and drawn whole", () => {
  const was = { ranchSeed: S.ranchSeed, ranchPoints: S.ranchPoints, showAll: S.showAll }
  Object.assign(S, { showAll: true })
  try {
    // 200 by 100 with seeds 1 and 10, where the cart's seed alone finds no room, looked for row by row
    for (const [width, height, seeds] of [[216, 100, [1, 7, 42]], [320, 120, [1, 7, 42]], [260, 100, [1, 7, 42]], [200, 100, [1, 10]]] as const) {
      for (const seed of seeds) {
        S.ranchSeed = seed
        const { spots, barn } = decorOf(width, height, {})
        const cart = spots.get('icecart')
        expect(cart).toBeDefined()
        expect(cart.right - cart.left).toBe(CART_ROOM[0].length)
        expect(overlaps(cart, { left: barn.left, right: barn.right, top: 0, base: barn.base })).toBe(false)
        for (const [name, spot] of spots) if (name !== 'icecart') expect(overlaps(cart, spot)).toBe(false)
      }
    }
  } finally {
    Object.assign(S, was)
  }
  const server = { rows: ['aaaa', 'aaaa', 'aaaa', 'aaaa', 'aaaa', 'aaaa'], colors: { a: 0x123456 } }
  const stamps = cartStamps({ left: 10, base: 40, server })
  // The counter first, over the server behind it, the parasol over its head
  expect(stamps).toHaveLength(4)
  expect(stamps[0].y + stamps[0].rows.length - 1).toBe(40)
  expect(stamps[1].y + stamps[1].rows.length).toBeGreaterThan(stamps[0].y)
  expect(stamps[2].y + stamps[2].rows.length).toBeLessThanOrEqual(stamps[1].y)
  expect(cartStamps({ left: 10, base: 40, snow: true })[1].rows[0]).toContain('n')
  expect(cartStamps({ left: 10, base: 40 })).toHaveLength(3)
  // A server as tall as Articuno sinks behind the counter, cut off above its wheels, and the cart
  // stays within its room's rows, its sprite within its room's columns
  const tall = { rows: Array.from({ length: 30 }, () => 'a'.repeat(29)), colors: { a: 0x123456 } }
  const drawn = cartStamps({ left: 10, base: 40, server: tall })
  const [top, bottom] = [Math.min(...drawn.map((s) => s.y)), Math.max(...drawn.map((s) => s.y + s.rows.length - 1))]
  expect(bottom - top + 1).toBeLessThanOrEqual(CART_ROOM.length)
  expect(drawn[1].y + drawn[1].rows.length).toBeLessThanOrEqual(drawn[0].y + drawn[0].rows.length)
  expect(drawn[1].x).toBeGreaterThanOrEqual(10 - (CART_ROOM[0].length - 20) / 2)
  // Its eyes marked down to row 19, it shows to the row past them over the counter, the parasol
  // standing as much higher over its room
  const eyed = cartStamps({ left: 10, base: 40, server: { ...tall, eyesBottom: 19 } })
  expect(eyed[0].y - eyed[1].y).toBe(20)
  expect(eyed[2].y + eyed[2].rows.length).toBeLessThanOrEqual(eyed[1].y)
  expect(40 - eyed[2].y + 1).toBeGreaterThan(CART_ROOM.length)
  // Eyes lower than the parasol may rise sink it behind the counter, as do beds over the cart
  const deep = cartStamps({ left: 10, base: 40, server: { ...tall, eyesBottom: 27 } })
  expect(40 - deep[2].y + 1).toBe(CART_ROOM.length + CART_RISE_MOST)
  const under = cartStamps({ left: 10, base: 40, server: { ...tall, eyesBottom: 19 }, rise: 2 })
  expect(40 - under[2].y + 1).toBe(CART_ROOM.length + 2)
})

test("pointing at the cart tells what the stand is, who serves, and its next Ice Cream; a click opens its frame", async ($, on) => {
  const { clock } = await startedWith($, on, { ...BASE, ...withMons({ jynx: 30000, pidgey: 1000, rattata: 1000 }) }, {}, { now: WINTER_NOON })
  await turn($, clock)
  const ranch = await mount($, 'ranch', 'Ranch', 90)
  await clock.advance(1100)
  const layer = nodesOf(await ranch.drawn()).find((n) => n.type === 'Client' && propsOf(n).props?.spots)
  const stand = propsOf(layer).props.spots.find((s) => s.press === 'ranch-look-stand')
  expect(stand.card).toEqual([
    '🍦 Ice cream stand',
    'Jynx serves here',
    'Ice mons from your Box make Ice Cream here while you work.',
    'The next time you pet your mon, it gets one: twice the happiness.',
    expect.stringContaining('🍦 Next Ice Cream: '),
    'Click to see its servers',
  ])
  await ranch.post({ press: 'ranch-look-stand' }, { in: layer.key ?? propsOf(layer).key })
  await clock.advance(100)
  expect(textOf(await ranch.drawn())).toContain('Serving now: Jynx')
})
