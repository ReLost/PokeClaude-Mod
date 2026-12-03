import { test, expect } from '../tests/kit.ts'
import { PANE, startedWith } from '../tests/helpers.ts'
import { evolutionsOf } from './evolutions.js'
import { xpAt } from './levels.js'
import { dueEvolution } from './records.js'
import { S } from './state.js'
import { dayKey } from './journal.js'
import { JOHTO_ROUTES } from './routes-johto.js'
import { journeyDay, placeWild, tripLeft } from './routes.js'
import { matchup, MON_TYPES, typesNow } from './types.js'
import { JOHTO_DEX } from './dex.js'
import { dexPage, PAGE_BUDGET } from './pokedex.js'
import { diplomaLine } from './texts.js'
import { dexInfoLines } from './dexinfo.js'
import { nextToEarn } from './play/outfits.js'

const run = async ($, args: string) => (await $.command.run({ command: 'pokemon', args })).text
const FULL = { value: 100, at: 0 }
const DAY = 24 * 60 * 60 * 1000
const ONIX = { mon: 'onix', wander: false, stats: { onix: { xp: xpAt(32), caught: true, food: FULL, happiness: FULL } } }

// S as a unit test sets it for Cozy mode, put back after
async function inCozy(daysIn: number, check: () => void) {
  const before = { cozy: S.cozy, nowMs: S.nowMs, journeyStart: S.journeyStart, mon: S.mon, stats: S.stats }
  Object.assign(S, { cozy: true, nowMs: 100 * DAY, journeyStart: (100 - daysIn) * DAY })
  try {
    check()
  } finally {
    Object.assign(S, before)
  }
}

test("gen 2's mons met only in Johto stay out of the list and the scene till it opens, but /pokemon new brings one, in every session after", { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { mon: 'pikachu', wander: false, stats: { pikachu: { xp: xpAt(20), food: FULL, happiness: FULL } } }
  await startedWith($, on, saved, 0)
  const list = await run($, 'list')
  expect(list).toContain('steelix')
  expect(list).toContain('pichu')
  expect(list).not.toContain('lugia')
  expect(await run($, 'lugia')).toContain('Unknown option "lugia"')
  expect(await run($, 'new lugia')).toContain('Now showing')
  expect(saved['custom:lugia']).toEqual({ listed: true })
  expect(await run($, 'list')).toContain('lugia')
})

test('a gen 2 mon fetched before the mod had it is forgotten, one kept back till Johto staying shown', { timeoutMs: 60000 }, async ($, on) => {
  const fetched = { sprite: {}, moves: ['Tackle'] }
  const saved: Record<string, any> = { mon: 'pikachu', wander: false, stats: { pikachu: { xp: xpAt(20), food: FULL, happiness: FULL } }, 'custom:crobat': fetched, 'custom:lugia': fetched }
  const { clock } = await startedWith($, on, saved, 0)
  await clock.advance(1000)
  expect(saved['custom:crobat']).toBeUndefined()
  expect(saved['custom:lugia']).toEqual({ listed: true })
  expect(await run($, 'list')).toContain('lugia')
})

test('a Johto mon in the box stays your partner and in your party as a session starts, before Johto opens too', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { mon: 'chikorita', wander: false, partyPicks: ['chikorita', 'pikachu'], stats: { pikachu: { xp: xpAt(20), food: FULL, happiness: FULL, caught: true }, chikorita: { xp: xpAt(10), food: FULL, happiness: FULL, caught: true } } }
  await startedWith($, on, saved, 0)
  expect(await run($, '')).toMatch(/^Showing default Chikorita Lv\. 10/)
  expect(await run($, 'party')).toMatch(/^1 mon in your party, beside Chikorita:/)
})

test("Cozy mode has Gold and Silver's evolutions wait 60 days into the journey, and other modes never", async () => {
  await inCozy(59, () => expect(evolutionsOf('onix')).toEqual([]))
  await inCozy(60, () => expect(evolutionsOf('onix').map((e) => e.into)).toEqual(['steelix']))
  expect(evolutionsOf('gloom').map((e) => e.into)).toEqual(['vileplume', 'bellossom'])
})

test('an owed trade evolution whose item was taken plays even while Cozy mode has the rest wait', async () => {
  await inCozy(10, () => {
    Object.assign(S, { mon: 'onix', stats: { onix: { xp: xpAt(32), caught: true, evolveOwed: 'steelix', evolveHeld: 'Metal Coat' } } })
    expect(dueEvolution()).toBe('steelix')
    S.stats.onix = { xp: xpAt(32), caught: true, evolveOwed: 'steelix' }
    expect(dueEvolution()).toBeNull()
  })
})

test('in Cozy mode an Onix waits to become Steelix till 60 days from the day the journey began', { timeoutMs: 60000 }, async ($, on) => {
  await startedWith($, on, { ...structuredClone(ONIX), mode: 'cozy', journeyStart: 10 * DAY }, 69 * DAY)
  expect(await run($, 'evolve')).toBe("Onix doesn't evolve.")
})

test('in Cozy mode an Onix becomes Steelix 60 days from the day the journey began, no item needed', { timeoutMs: 60000 }, async ($, on) => {
  await startedWith($, on, { ...structuredClone(ONIX), mode: 'cozy', journeyStart: 10 * DAY }, 70 * DAY)
  expect(await run($, 'evolve')).toBe('Onix evolves without a Metal Coat, as Cozy mode lets it.')
})

test('your own Onix evolves with a Link Cable and a Metal Coat both, turned down without one, and /pokemon stop gives both back', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { ...structuredClone(ONIX), bag: { 'Link Cable': 1 } }
  const { clock } = await startedWith($, on, saved, 0)
  expect(await run($, 'evolve')).toBe('Onix needs a Metal Coat to evolve into Steelix. Items turn up from catches, fixed Bugs, Eggs, and unlocks.')
  saved.bag = { 'Link Cable': 1, 'Metal Coat': 1 }
  expect(await run($, 'evolve')).toBe('You trade Onix to a friend with a Metal Coat to hold, and they trade it right back.')
  expect(saved.bag).toEqual({})
  expect(await run($, 'stop')).toBe('Huh? Onix stopped evolving!')
  await clock.advance(1000)
  expect(saved.bag).toEqual({ 'Link Cable': 1, 'Metal Coat': 1 })
})

test("an Onix's own evolution cut short as the session ends gives its Link Cable and Metal Coat back", { timeoutMs: 60000 }, async ($, on) => {
  on('session.end', () => ({ sessionId: 's' }))
  const saved: Record<string, any> = { ...structuredClone(ONIX), bag: { 'Link Cable': 1, 'Metal Coat': 1 } }
  await startedWith($, on, saved, 0)
  expect(await run($, 'evolve')).toContain('Metal Coat to hold')
  await $.session.end({ reason: 'other' })
  expect(saved.bag).toEqual({ 'Link Cable': 1, 'Metal Coat': 1 })
  expect(saved.stats.steelix).toBeUndefined()
})

// Johto as a region: setting off, Elm's starter, Gold and Silver's rules, the journey there
const NOON = new Date(2026, 10, 2, 12).getTime()
const today = dayKey(NOON)
const yesterday = dayKey(NOON - DAY)
const CHAMPION = { next: 0, run: [], fame: [{ at: NOON - 2 * DAY, team: ['pikachu'] }] }
const champion = (extra: Record<string, any> = {}): Record<string, any> => ({ mon: 'pikachu', wander: false, league: structuredClone(CHAMPION), route: { index: 3, day: yesterday }, tour: [0, 1, 2, 3], stats: { pikachu: { xp: xpAt(60), caught: true, food: FULL, happiness: FULL } }, ...extra })
const sailed = (extra: Record<string, any> = {}) => champion({ johto: { departed: yesterday }, region: { name: 'johto', day: today, from: 'kanto' }, ...extra })
const placeAt = (name: string) => JOHTO_ROUTES.find((p) => p.name === name)

test('a Champion sets off for Johto with /pokemon johto go, the ship sailing the next day, and one not yet Champion is told to enter the Hall of Fame first', { timeoutMs: 60000 }, async ($, on) => {
  const saved = champion()
  await startedWith($, on, saved, NOON)
  expect(await run($, 'johto')).toContain('Johto waits!')
  expect(await run($, 'johto go')).toMatch(/^⛵ The S\.S\. Aqua sails for Johto with the next day/)
  expect(saved.johto).toEqual({ departed: today })
  expect(saved.region).toEqual({ name: 'johto', day: dayKey(NOON + DAY), from: 'kanto' })
  expect(await run($, 'johto go')).toBe("You've set off for Johto already.")
  // Till the ship sails, Elm has nothing for you
  expect(await run($, 'johto chikorita')).toBe('Professor Elm waits for you in New Bark Town, once the S.S. Aqua has sailed.')
})

test('one not yet Champion stays in Kanto', { timeoutMs: 60000 }, async ($, on) => {
  const saved = champion({ league: { next: 0, run: [], fame: [] } })
  await startedWith($, on, saved, NOON)
  expect(await run($, 'johto go')).toBe('The S.S. Aqua takes a Champion to Johto: enter the Hall of Fame first.')
  expect(saved.johto).toBeUndefined()
})

test("once the ship has sailed the journey is at New Bark Town, and Elm's pick gives a Lv. 5 starter, the rival running off with the one strong against it", { timeoutMs: 60000 }, async ($, on) => {
  const saved = sailed()
  await startedWith($, on, saved, NOON)
  const map = await run($, 'map')
  expect(map).toContain('Johto, a place for each day of work:')
  expect(map).toContain('Your journey starts at New Bark Town with your next turn of work.')
  expect(await run($, 'johto pikachu')).toBe("Pick one of Professor Elm's three: Chikorita, Cyndaquil, Totodile.")
  const picked = await run($, 'johto cyndaquil')
  expect(picked).toContain('Cyndaquil (Lv. 5) joined your box!')
  expect(picked).toContain('Totodile')
  expect(saved.johto.starter).toBe('cyndaquil')
  expect(saved.stats.cyndaquil.xp).toBe(xpAt(5))
  expect(await run($, 'johto totodile')).toBe('Professor Elm has no Pokémon waiting for you now.')
})

test("before setting off gen 2's kinds are not in the Pokédex, a Crobat had in Kanto too", { timeoutMs: 60000 }, async ($, on) => {
  await startedWith($, on, champion({ dex: { pikachu: { seen: 1, caught: 1 } } }), NOON)
  expect(await run($, 'dex crobat')).toContain("isn't in the Pokédex")
})

test("after setting off a Johto kind has its Pokédex entry, and research covers Kanto's kinds alone", { timeoutMs: 60000 }, async ($, on) => {
  const saved = sailed({ dex: { pikachu: { seen: 1, caught: 1 }, sentret: { seen: 1, caught: 1 } } })
  await startedWith($, on, saved, NOON)
  const entry = await run($, 'dex sentret')
  expect(entry).toContain('#161 Sentret')
  expect(entry).toContain('Caught')
  expect(await run($, 'research sentret')).toBe("Sentret is Johto's: Professor Oak's research covers Kanto's 151 kinds.")
})

test("in Johto a place worked at in Kanto is a trip away, and travel stay takes the journey back there for good", { timeoutMs: 60000 }, async ($, on) => {
  const saved = sailed({ johtoRoute: { index: 0, day: today }, johtoTour: [0] })
  await startedWith($, on, saved, NOON)
  expect(await run($, 'travel cerulean cave')).toContain("isn't on your map yet: you haven't worked a day there.")
  expect(await run($, 'travel stay route 22')).toMatch(/^🏠 Back in Kanto for good: the journey goes on from .*Route 22\./)
  expect(saved.region).toEqual({ name: 'kanto', day: today, from: 'johto' })
  expect(saved.route).toEqual({ index: 1, day: today })
  expect(await run($, 'map')).toContain('Kanto, a place for each day of work:')
})

test("on a trip to Kanto before Johto's first turn of work the map draws, and its button takes the journey back to the trip's place for good", { timeoutMs: 60000 }, async ($, on) => {
  const saved = sailed()
  const { clock } = await startedWith($, on, saved, NOON)
  expect(await run($, 'travel route 22')).toMatch(/^✈ You fly to .*Route 22 for the day/)
  const map = await $.ui.mount({ ...PANE, requestId: 'map', surface: 'desktop' })
  await clock.advance(100)
  const drawn = JSON.stringify(await map.drawn())
  expect(drawn).toContain('the story and the errands waiting there.')
  expect(drawn).toContain('🏠 Back to Kanto for good')
  await map.press({ key: 'travel-stay', in: 'travel-stay-map' })
  expect(saved.region).toEqual({ name: 'kanto', day: today, from: 'johto' })
  expect(saved.route).toEqual({ index: 1, day: today })
})

test("back in Kanto before Johto's first day of work, New Bark Town still takes the journey back to Johto", { timeoutMs: 60000 }, async ($, on) => {
  const saved = sailed({ johto: { departed: yesterday, starter: 'cyndaquil' }, dex: { pikachu: { seen: 1, caught: 1 }, sentret: { seen: 1, caught: 1 } } })
  await startedWith($, on, saved, NOON)
  expect(await run($, 'dex')).toContain('Johto: seen 1, caught 1 of 100.')
  expect(await run($, 'travel stay route 22')).toMatch(/^🏠 Back in Kanto for good/)
  expect(await run($, 'johto')).toContain('Your journey is back in Kanto: /pokemon travel <place> takes you to Johto for a day')
  expect(await run($, 'travel stay new bark town')).toMatch(/^⛵ Back in Johto for good: the journey goes on from .*New Bark Town\./)
  expect(saved.region).toEqual({ name: 'johto', day: today, from: 'kanto' })
  expect(saved.johtoTour).toEqual([0])
})

test('before the ship sails New Bark Town is no trip away', { timeoutMs: 60000 }, async ($, on) => {
  await startedWith($, on, champion({ johto: { departed: today }, region: { name: 'johto', day: dayKey(NOON + DAY), from: 'kanto' } }), NOON)
  expect(await run($, 'travel new bark town')).toContain("isn't on your map yet")
  expect(await run($, 'dex')).toContain('Johto: seen 0, caught 0 of 100.')
})

test("before setting off the terminal's Pokédex counts Kanto's alone", { timeoutMs: 60000 }, async ($, on) => {
  await startedWith($, on, champion(), NOON)
  expect(await run($, 'dex')).not.toContain('Johto:')
})

test("Elm's gift in Cozy mode is his starter on setting off, so he offers no other", { timeoutMs: 60000 }, async ($, on) => {
  const saved = champion({ elmStarter: { value: 'totodile', by: 'another' } })
  await startedWith($, on, saved, NOON)
  await run($, 'johto go')
  expect(saved.johto).toEqual({ departed: today, starter: 'totodile' })
})

test('once you have set off, Cozy mode sends no starter of its own, as Elm keeps his for the journey', { timeoutMs: 60000 }, async ($, on) => {
  const saved = sailed({ mode: 'cozy', journeyStart: NOON - 100 * DAY })
  const { clock } = await startedWith($, on, saved, NOON)
  await clock.advance(61000)
  expect(saved.elmStarter).toBeUndefined()
})

test("the journey's day, and a trip left, go by the region the journey is in", () => {
  const before = { cozy: S.cozy, nowMs: S.nowMs, route: S.route, johto: S.johto, regionMove: S.regionMove, johtoJourney: S.johtoJourney, travelOpen: S.travelOpen, tourCount: S.tourCount, trip: S.trip }
  try {
    Object.assign(S, { cozy: false, nowMs: NOON, route: { index: 3, day: dayKey(NOON - 5 * DAY) }, johto: { departed: dayKey(NOON - 6 * DAY), starter: null, rival: null }, regionMove: { name: 'johto', day: dayKey(NOON - 5 * DAY), from: 'kanto' }, travelOpen: false, tourCount: 4, trip: null })
    S.johtoJourney = { ...before.johtoJourney, route: { index: 2, day: yesterday }, tourCount: 3 }
    expect(journeyDay()).toBe(yesterday)
    // In Kanto with its Fast Travel shut, a trip waits on Johto: a place worked a day at there, and
    // New Bark Town once the ship has sailed
    S.regionMove = null
    expect(journeyDay()).toBe(dayKey(NOON - 5 * DAY))
    S.johto = { ...S.johto, departed: today }
    S.johtoJourney = { ...S.johtoJourney, toured: new Set() }
    expect(tripLeft()).toBe(false)
    S.johtoJourney = { ...S.johtoJourney, toured: new Set([2]) }
    expect(tripLeft()).toBe(true)
    S.johto = { ...S.johto, departed: yesterday }
    S.johtoJourney = { ...S.johtoJourney, toured: new Set() }
    expect(tripLeft()).toBe(true)
  } finally {
    Object.assign(S, before)
  }
})

test("Gold and Silver's rules start on setting off: the chart, Magnemite's Steel, and Dark and Steel among the types", () => {
  const before = S.johto
  try {
    S.johto = null
    expect(matchup(['Ghost'], ['Psychic'])).toBe(0)
    expect(MON_TYPES.magnemite).toEqual(['Electric'])
    expect(typesNow()).not.toContain('Steel')
    S.johto = { departed: today, starter: null, rival: null }
    expect(matchup(['Ghost'], ['Psychic'])).toBe(2)
    expect(matchup(['Bug'], ['Poison'])).toBe(0.5)
    expect(MON_TYPES.magnemite).toEqual(['Electric', 'Steel'])
    expect(typesNow()).toEqual(expect.arrayContaining(['Dark', 'Steel']))
  } finally {
    S.johto = before
  }
})

test("Johto's day and night mons come by the mod's clock", () => {
  const before = S.nowMs
  try {
    S.nowMs = NOON
    expect(placeWild(placeAt('Route 29'), {})).toContain('pidgey')
    expect(placeWild(placeAt('Route 29'), {})).not.toContain('hoothoot')
    S.nowMs = NOON + 10 * 60 * 60 * 1000
    expect(placeWild(placeAt('Route 29'), {})).toContain('hoothoot')
    expect(placeWild(placeAt('Route 29'), {})).not.toContain('pidgey')
  } finally {
    S.nowMs = before
  }
})

test("the Pokédex counts Kanto's, Johto's, or both, each with its own diploma", () => {
  const dex = Object.fromEntries(JOHTO_DEX.map((key) => [key, { seen: 1, caught: 1 }]))
  expect(dexPage(dex, 40, null, () => null, PAGE_BUDGET, { region: 'johto' }).head).toContain('caught 100 of 100')
  expect(dexPage(dex, 40, null, () => null, PAGE_BUDGET, { region: 'all' }).head).toContain('caught 100 of 251')
  expect(diplomaLine(dex, 'johto')).toContain('Professor Elm certifies that you caught all 100 kinds of the Johto Pokédex')
  expect(diplomaLine(dex)).toBeNull()
})

test("a Johto kind's Pokédex entry tells how to get it, and Dark and Steel's medal outfits wait for Gold and Silver's rules", () => {
  const before = { johto: S.johto, outfitFacts: S.outfitFacts }
  try {
    S.johto = { departed: today, starter: null, rival: null }
    const lines = (key: string) => dexInfoLines({ [key]: { seen: 1 } }, key, () => null).join(' ')
    expect(lines('sentret')).toContain('Found in the wild in Johto')
    expect(lines('heracross')).toContain('Found in the wild in Johto')
    expect(lines('chikorita')).toContain('A gift from Professor Elm, one of his three')
    S.outfitFacts = null
    expect(nextToEarn(99).map((o) => o.name)).toContain('The Dark color')
    S.johto = null
    expect(nextToEarn(99).map((o) => o.name)).not.toContain('The Dark color')
    expect(nextToEarn(99).map((o) => o.name)).not.toContain('The Steel color')
  } finally {
    Object.assign(S, before)
  }
})
