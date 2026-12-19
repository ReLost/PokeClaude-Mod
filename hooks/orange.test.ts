import { test, expect } from '../tests/kit.ts'
import { ANSWERED, BAND, quickTools, startedWith, toastsOf } from '../tests/helpers.ts'
import { ORANGE_CREW } from './gyms-orange.js'
import { hasKey, KEY_ITEMS, keyItemsComing, keyItemsHeld } from './keyitems.js'
import { xpAt } from './levels.js'
import { mapSpots } from './map-art.js'
import { orangeOf } from './orange.js'
import { ORANGE_ISLANDS } from './routes-orange.js'
import { daysBetween, KANTO_COUNT, placeAfter, placesOf, ROUTES, tourCountOf, tourPlaces } from './routes.js'
import { S } from './state.js'
import { dayKey } from './dates.js'
import { rodWords } from './fishing.js'

const run = async ($, args: string) => (await $.command.run({ command: 'pokemon', args })).text
const FULL = { value: 100, at: 0 }
const DAY = 24 * 60 * 60 * 1000
const NOON = new Date(2026, 10, 2, 12).getTime()
const today = dayKey(NOON)
const KANTO_BADGES = Object.fromEntries(['brock', 'misty', 'surge', 'erika', 'koga', 'sabrina', 'blaine', 'giovanni'].map((k) => [k, { at: 1, mon: 'pikachu' }]))
const island = (name: string) => ROUTES.findIndex((p) => p.name === name)
const SAILING = { set: dayKey(NOON - 3 * DAY), ivy: NOON - 3 * DAY, arrived: ['Valencia Island', 'Tangelo Island'], crew: {} }
const TRIALS_WON = Object.fromEntries(['cissy', 'danny', 'rudy', 'luana'].map((k) => [k, { at: 1, mon: 'mewtwo' }]))

// Kanto's Champion at place today, with mon at level, the work tools quick
function champion(mon: string, level: number, place: number, extra: Record<string, any> = {}): Record<string, any> {
  return {
    mon, wander: false, journal: [], gyms: structuredClone(KANTO_BADGES), gymOpenTold: 'giovanni',
    league: { next: 0, run: [], fame: [{ at: NOON - 9 * DAY, team: [mon] }] },
    route: { index: place, day: today }, tour: [...Array(KANTO_COUNT).keys()],
    stats: { [mon]: { xp: xpAt(level), caught: true, food: FULL, happiness: FULL } },
    ...extra,
  }
}

async function started($, on, saved: Record<string, any>) {
  const toasts = toastsOf(on)
  quickTools(on)
  on('turn.complete', () => ({ text: '' }))
  const { clock } = await startedWith($, on, saved, NOON)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  await clock.advance(1000)
  return { toasts, clock }
}

// Work until done says so, or the work runs out
async function workUntil($, clock, done: () => boolean, rounds = 60) {
  for (let k = 0; k < rounds && !done(); k++) {
    await $.tool.call({ tool: 'Read', file_path: '/work/a.ts' })
    await $.turn.complete(ANSWERED)
    await clock.advance(8000)
  }
}

// S's chapter and Cozy flag as given, put back after
function withOrange(orange: Record<string, any> | null, fn: () => void, cozy = false) {
  const before = { orange: S.orange, cozy: S.cozy }
  try {
    S.orange = orangeOf(orange)
    S.cozy = cozy
    fn()
  } finally {
    Object.assign(S, before)
  }
}

test("the twelve islands follow Kanto's 25 places, unknown till you set sail: off the tour, the map, and where a mon lives", () => {
  expect(ROUTES).toHaveLength(KANTO_COUNT + ORANGE_ISLANDS.length)
  expect(ORANGE_ISLANDS).toHaveLength(12)
  expect(tourPlaces('kanto')).toHaveLength(KANTO_COUNT)
  expect(tourCountOf(new Set([0, 3, island('Mikan Island')]), 'kanto')).toBe(2)
  withOrange(null, () => {
    expect(mapSpots()).toHaveLength(KANTO_COUNT)
    expect(placeAfter(KANTO_COUNT - 1, 'kanto')).toBe(0)
    expect(placesOf('lapras').some((p) => p.orange)).toBe(false)
  })
  withOrange(SAILING, () => {
    expect(mapSpots()).toHaveLength(ROUTES.length)
    expect(mapSpots().at(-1)?.i).toBe(ROUTES.length - 1)
  })
  withOrange(SAILING, () => expect(mapSpots()).toHaveLength(KANTO_COUNT), true)
})

test('while you sail, the journey goes from any Kanto place to Valencia Island, island to island, and waits on a trial still to win', () => {
  withOrange(SAILING, () => {
    expect(placeAfter(5, 'kanto')).toBe(island('Valencia Island'))
    expect(placeAfter(island('Valencia Island'), 'kanto')).toBe(island('Tangelo Island'))
    expect(placeAfter(island('Mikan Island'), 'kanto')).toBe(island('Mikan Island'))
    expect(daysBetween(island('Mikan Island'), island('Sunburst Island'), 'kanto')).toBe(Infinity)
  })
  withOrange({ ...SAILING, crew: { cissy: { at: 1, mon: 'mewtwo' } } }, () => {
    expect(placeAfter(island('Mikan Island'), 'kanto')).toBe(island('Mandarin Island North'))
  })
  withOrange({ ...SAILING, crew: { ...TRIALS_WON, drake: { at: 1, mon: 'mewtwo' } } }, () => {
    expect(placeAfter(island('Pummelo Island'), 'kanto')).toBe(0)
    expect(placeAfter(KANTO_COUNT - 1, 'kanto')).toBe(0)
  })
})

test("the S.S. Aqua Ticket comes with the Winner's Trophy, a Champion told of Johto before keeping theirs, and Ivy's GS Ball rides in the Bag", () => {
  const before = { league: S.league, johtoTold: S.johtoTold }
  try {
    S.league = { next: 0, run: [], fame: [{ at: 1, team: ['mewtwo'] }] }
    S.johtoTold = false
    withOrange(SAILING, () => {
      expect(hasKey('aqua')).toBe(false)
      expect(hasKey('gsBall')).toBe(true)
    })
    withOrange({ ...SAILING, crew: { ...TRIALS_WON, drake: { at: 1, mon: 'mewtwo' } } }, () => expect(hasKey('aqua')).toBe(true))
    S.johtoTold = true
    withOrange(SAILING, () => expect(hasKey('aqua')).toBe(true))
    // A backup from before the Hall of Fame keeps the word of Johto, but gives no ticket
    S.league = { next: 0, run: [], fame: [] }
    withOrange(null, () => expect(KEY_ITEMS.aqua.earned()).toBe(false))
    // In Cozy mode a Champion's ticket is neither held nor still to come
    S.league = { next: 0, run: [], fame: [{ at: 1, team: ['mewtwo'] }] }
    S.johtoTold = false
    withOrange(null, () => expect([...keyItemsHeld().map((item) => item.name), ...keyItemsComing()].join()).not.toContain('Aqua'), true)
  } finally {
    Object.assign(S, before)
  }
})

test("a Kanto Champion not off for Johto hears of Professor Ivy's call once, and the chapter is saved as set today", { timeoutMs: 60000 }, async ($, on) => {
  const saved = champion('mewtwo', 70, 10)
  const { clock } = await started($, on, saved)
  await clock.advance(61000)
  expect(saved.orange).toMatchObject({ set: today, arrived: [], crew: {} })
  expect(saved.orangeTold?.value).toBe(today)
})

test('in Cozy mode no call comes and the islands stay unknown', { timeoutMs: 60000 }, async ($, on) => {
  const saved = champion('mewtwo', 70, 10, { mode: 'cozy' })
  const { clock } = await started($, on, saved)
  await clock.advance(61000)
  expect(saved.orange).toBeUndefined()
})

test("on Mikan Island /pokemon gym takes on Cissy's trial; won, it gives the Coral-Eye Badge and a Rare Candy", { timeoutMs: 300000 }, async ($, on) => {
  const saved = champion('mewtwo', 100, island('Mikan Island'), { orange: { ...SAILING, arrived: [...SAILING.arrived, 'Mikan Island'] } })
  const { toasts, clock } = await started($, on, saved)
  expect(await run($, 'gyms')).toContain('Cissy waits on Mikan Island for your trial today.')
  expect(await run($, 'gym')).toBe("You take Cissy's trial on Mikan Island! Mewtwo steps up.")
  await workUntil($, clock, () => Boolean(saved.orange?.crew?.cissy), 120)
  await clock.advance(1600)
  expect(saved.orange.crew.cissy).toMatchObject({ mon: 'mewtwo' })
  expect(saved.bag['Rare Candy']).toBeGreaterThanOrEqual(1)
  expect(toasts).toContain("You passed Cissy's trial and earned the Coral-Eye Badge! 🏅")
})

test('beating Drake on Pummelo Island wins the Orange League, and the young Lapras joins you, a guest Lapras making room', { timeoutMs: 300000 }, async ($, on) => {
  const arrived = ORANGE_ISLANDS.map((p) => p.name)
  const saved = champion('mewtwo', 100, island('Pummelo Island'), { orange: { ...SAILING, arrived, crew: structuredClone(TRIALS_WON) } })
  saved.stats.lapras = { xp: xpAt(20), caught: true, guest: true, food: FULL, happiness: FULL }
  const { toasts, clock } = await started($, on, saved)
  expect(await run($, 'gym')).toBe('You face Drake at the Orange League on Pummelo Island! Mewtwo steps up.')
  await workUntil($, clock, () => Boolean(saved.orange?.crew?.drake), 200)
  await clock.advance(1600)
  expect(saved.orange.crew.drake).toMatchObject({ mon: 'mewtwo' })
  expect(saved.stats.lapras.guest).toBeFalsy()
  expect(toasts).toContain("🏆 You beat Drake and won the Orange League! The Winner's Trophy is yours.")
  expect(toasts).toContain('The young Lapras who carried you through the islands wants to stay with you. It joined your box!')
})

test('the Orange Crew are five, the last the Winner’s Trophy', () => {
  expect(ORANGE_CREW.map((leader) => leader.key)).toEqual(['cissy', 'danny', 'rudy', 'luana', 'drake'])
  expect(ORANGE_CREW.at(-1)?.trophy).toBe(true)
})

test("the rods' places and /pokemon map keep the islands secret till you set sail", { timeoutMs: 60000 }, async ($, on) => {
  withOrange(null, () => expect(rodWords()).not.toContain('Valencia'))
  withOrange(SAILING, () => expect(rodWords()).toContain('Valencia Island'))
  await started($, on, champion('mewtwo', 70, 10, { league: { next: 0, run: [], fame: [] } }))
  const map = await run($, 'map')
  expect(map).toContain('25. Cerulean Cave')
  expect(map).not.toContain('Valencia')
  expect(map).not.toContain('26.')
})

test('the call claimed in a session closed before the chapter was saved still sets sail', { timeoutMs: 60000 }, async ($, on) => {
  const saved = champion('mewtwo', 70, 10, { orangeTold: { value: dayKey(NOON - DAY), by: 'gone' } })
  const { clock } = await started($, on, saved)
  await clock.advance(2000)
  expect(saved.orange?.set).toBe(today)
})

test('while you sail, /pokemon johto go waits for the islands to be behind you, the ticket held from before or not', { timeoutMs: 60000 }, async ($, on) => {
  const saved = champion('mewtwo', 70, island('Mikan Island'), { orange: structuredClone(SAILING), johtoTold: { value: dayKey(NOON - 9 * DAY), by: 'x' } })
  await started($, on, saved)
  expect(await run($, 'johto go')).toBe('⛵ Johto waits till your journey is home from the Orange Islands.')
  expect(await run($, 'johto')).toBe('⛵ Johto waits till your journey is home from the Orange Islands.')
  expect(await run($, 'johto intro')).toBe('⛵ Johto waits till your journey is home from the Orange Islands.')
  expect(saved.johto).toBeUndefined()
})

test("the call on a new day's first session waits for today's Kanto place, so the journey sails with the next day", { timeoutMs: 60000 }, async ($, on) => {
  const saved = champion('mewtwo', 70, 10, { route: { index: 10, day: dayKey(NOON - DAY) } })
  const { clock } = await started($, on, saved)
  await clock.advance(2000)
  expect(saved.orange).toBeUndefined()
  await $.turn.complete(ANSWERED)
  await clock.advance(2000)
  expect(saved.route).toEqual({ index: 11, day: today })
  expect(saved.orange?.set).toBe(today)
  expect(saved.orange?.arrived).toEqual([])
})
