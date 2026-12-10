import { test, expect } from '../tests/kit.ts'
import { run } from '../tests/helpers.ts'
import { startedWith } from '../tests/desktop.ts'
import { binderDue, binderOf, binderPage, CARD_DAYS } from './binder.js'
import { momCall } from './calls.js'
import { RUMOURS, rumourNow, rumoursOf } from './rumours.js'
import { bookRoom, roomPicture, roomSpots } from './room-art.js'
import { roomShows, roomDecor } from './roomdecor.js'
import { labTrophies } from './labwork.js'
import { DEFAULT_LOOK } from './trainer-art.js'

// Mom's card binder, sent once a Kadabra is caught, and Kadabra's card, which comes 20 days on

const DAY = 24 * 60 * 60 * 1000
const NOON = new Date(2026, 11, 1, 12).getTime()
const KADABRA = { abra: { seen: 1, caught: 1 }, kadabra: { seen: 1, caught: 1 } }
const always = (value: number) => () => value

test('the binder comes once a Kadabra is caught, and the card CARD_DAYS after it, once', () => {
  const none = binderOf(null)
  expect(none).toEqual({ sent: null, card: null, told: false })
  expect(binderDue(none, false, 0)).toBe(null)
  expect(binderDue(none, true, 0)).toBe('binder')
  const sent = { ...none, sent: 0 }
  expect(binderDue(sent, true, (CARD_DAYS - 1) * DAY)).toBe(null)
  expect(binderDue(sent, true, CARD_DAYS * DAY)).toBe('card')
  expect(binderDue({ ...sent, card: CARD_DAYS * DAY }, true, 99 * DAY)).toBe(null)
  expect(binderOf({ sent: 'x', card: NaN, told: 1 })).toEqual({ sent: null, card: null, told: false })
})

test("the binder's page: Abra's and Alakazam's pockets once caught, Kadabra's once its card came", () => {
  expect(binderPage({ sent: 0, card: null, told: false }, KADABRA)).toEqual(['✓ Abra', '· Kadabra: an empty pocket, its card withdrawn long ago', '· Alakazam: an empty pocket'])
  expect(binderPage({ sent: 0, card: 1, told: false }, { ...KADABRA, alakazam: { seen: 1, caught: 1 } })).toEqual(['✓ Abra', '✓ Kadabra: the card Mom found', '✓ Alakazam'])
})

test('with a Kadabra caught, Mom sends the binder for the bookcase, and the room says it', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock, toasts } = await startedWith($, on, { trainerLevel: 1, showAll: false, mode: 'trainer', dex: KADABRA }, {}, { now: NOON })
  await clock.advance(31000)
  expect(saved.kadabraBinder.sent).toBeGreaterThanOrEqual(NOON)
  expect(saved.kadabraBinder.card).toBe(null)
  expect(toasts.some((toast: string) => toast.includes('Mom sent you a card binder'))).toBe(true)
  expect(await run($, 'room')).toContain("📒 Mom's card binder: ✓ Abra · Kadabra: an empty pocket")
})

test('20 days on, the card comes by itself in her parcel', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock, toasts } = await startedWith($, on, { trainerLevel: 1, showAll: false, mode: 'trainer', dex: KADABRA, kadabraBinder: { sent: NOON - CARD_DAYS * DAY } }, {}, { now: NOON })
  await clock.advance(31000)
  expect(saved.kadabraBinder.card).toBeGreaterThanOrEqual(NOON)
  expect(toasts.some((toast: string) => toast.includes("Kadabra's card"))).toBe(true)
  expect(await run($, 'room')).toContain('✓ Kadabra: the card Mom found')
})

test('no binder without a Kadabra', { timeoutMs: 60000 }, async ($, on) => {
  const plain = await startedWith($, on, { trainerLevel: 1, showAll: false, mode: 'trainer', dex: { abra: { seen: 1, caught: 1 } } }, {}, { now: NOON })
  await plain.clock.advance(31000)
  expect(plain.saved.kadabraBinder).toBeUndefined()
})

test('in Cozy mode Mom sends no binder', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { trainerLevel: 1, showAll: false, mode: 'cozy', dex: KADABRA }, {}, { now: NOON })
  await clock.advance(31000)
  expect(saved.kadabraBinder).toBeUndefined()
})

test('the binder stands in the bookcase, the books stopping short of it, and a click finds it', () => {
  const decor = roomShows(roomDecor({ dex: {}, champion: false, bestRun: 0, trainerLevel: 1, toured: 0, visited: [], garden: false, towerBest: 0 }), { favorite: null })
  const trophies = labTrophies({ gyms: {}, champion: false, dex: {}, researched: 0 })
  const scene = { frame: 0, sky: 'day', rain: false, decor, trophies, books: Array(44).fill(0x808080), trainer: { look: DEFAULT_LOOK, at: 'tv' }, mon: { name: 'pikachu', variant: 'default', at: 'rug', asleep: false }, mom: false }
  expect(roomPicture({ ...scene, binder: true }).back).not.toBe(roomPicture(scene).back)
  expect(roomSpots({ ...scene, binder: true }).map((spot: { thing: string }) => spot.thing)).toContain('binder')
  expect(roomSpots(scene).map((spot: { thing: string }) => spot.thing)).not.toContain('binder')
  // Three books' room fewer with it
  expect(bookRoom(true)).toBe(bookRoom(false) - 3)
})

test('Mom asks after the card once it came, and with a Kadabra about, now and then her spoons are bent', () => {
  const facts = { wins: {}, hour: 12, month: 5, weekday: 2 }
  expect(momCall({ ...facts, cardNews: true }, always(0.9))).toContain('That Kadabra card sat in a shoebox')
  expect(momCall({ ...facts, kadabra: true }, always(0.1))).toContain('All the spoons in the kitchen are bent again')
  expect(momCall({ ...facts, kadabra: true }, always(0.9))).not.toContain('spoons')
  expect(momCall(facts, always(0.1))).not.toContain('spoons')
})

test('on a call after the card came Mom asks after it, marked said so it comes once', { timeoutMs: 60000 }, async ($, on) => {
  const { saved } = await startedWith($, on, { trainerLevel: 10, showAll: false, mode: 'trainer', dex: KADABRA, kadabraBinder: { sent: NOON - 30 * DAY, card: NOON - DAY } }, {}, { now: NOON })
  expect(await run($, 'call mom')).toContain('Did my parcel reach you?')
  expect(saved.kadabraBinder.told).toBe(true)
})

test("Lenny's rumour of the card no one printed is TRUE once the card came", () => {
  const rumour = RUMOURS.find((r) => r.key === 'kadabra')
  const given = rumoursOf({ given: { kadabra: 1 }, at: 1 })
  expect(rumourNow(given, { now: 2, dex: {}, errands: {}, binder: binderOf({ sent: 1 }) })).toBe(null)
  const visit = rumourNow(given, { now: 2, dex: {}, errands: {}, binder: binderOf({ sent: 1, card: 2 }) })
  expect(visit.rumour).toBe(rumour)
  expect(visit.settled.verdict).toBe('true')
})
