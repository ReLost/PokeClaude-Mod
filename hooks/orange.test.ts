import { test, expect } from '../tests/kit.ts'
import { ANSWERED, BAND, quickTools, startedWith, toastsOf } from '../tests/helpers.ts'
import { ORANGE_CREW } from './gyms-orange.js'
import { hasKey, KEY_ITEMS, keyItemsComing, keyItemsHeld } from './keyitems.js'
import { xpAt } from './levels.js'
import { mapSpots } from './map-art.js'
import { placeStamps } from './scene.js'
import { COLORS } from './sprites.js'
import { onSled, orangeOf, rideLift, ticketKept } from './orange.js'
import { sledSpot, homeX } from './layout.js'
import { isAsleep } from './status.js'
import { APRICORN_INKS } from './apricorns.js'
import { rematchOf } from './challenges.js'
import { trialTimes } from './trials.js'
import { waitingPartner } from './gyms-orange.js'
import { foggedDetails } from './ahead.js'
import { orangeLeader } from './gyms-orange.js'
import { foeHits, trainerHits } from './gyms.js'
import { startWords, trialHow } from './play/islands.js'
import { ORANGE_ISLANDS } from './routes-orange.js'
import { JOHTO_ROUTES } from './routes-johto.js'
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
    // Nor is Ivy's GS Ball shown in Cozy mode
    withOrange(SAILING, () => expect(keyItemsHeld().map((item) => item.name)).not.toContain('GS Ball'), true)
    // A Champion told of Johto the very day the call came keeps the ticket; one told later earned it
    S.johtoTold = SAILING.set
    withOrange(SAILING, () => expect(ticketKept()).toBe(true))
    S.johtoTold = dayKey(NOON)
    withOrange(SAILING, () => expect(ticketKept()).toBe(false))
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
  expect(await run($, 'gyms')).toContain('Cissy waits on Mikan Island for your trial today. Target practice comes first')
  expect(await run($, 'gym')).toBe('Target practice comes first: your best Water mon takes a shot with each answer, 0 of 5 so far.')
  await workUntil($, clock, () => saved.orange?.stages?.cissy?.shots === 5, 10)
  expect(saved.orange.stages.cissy.hits).toBeLessThanOrEqual(5)
  expect(toasts.some((x) => x.startsWith('🎯 Target practice over: '))).toBe(true)
  expect(await run($, 'gyms')).toContain('🎯 Target practice: ')
  // The practice's end in the Journal, and what it brings said as the battle starts
  const { hits } = saved.orange.stages.cissy
  expect(saved.journal.filter((e: any) => e.text === "Target practice for Cissy's trial: " + hits + ' of 5 hit')).toHaveLength(1)
  const brings = hits > 0 ? hits + " of 5 targets hit: Cissy's mons fall in " + 6 * hits + '% fewer hits.' : "No target hit, so Cissy's mons are at full strength."
  expect(await run($, 'gym')).toBe("You take Cissy's trial on Mikan Island! Mewtwo steps up. 🎯 " + brings)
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
  expect(await run($, 'gym')).toBe('You face Drake at the Orange League on Pummelo Island! Mewtwo steps up, your Party behind it.')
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

test('the trials saved before 1.5.1 start their first parts at nothing, and counts out of range are kept to theirs', () => {
  const foot = { steps: 0, ice: false, runs: 0, wins: 0 }
  expect(orangeOf(SAILING).stages).toEqual({ cissy: { shots: 0, hits: 0 }, danny: foot })
  expect(orangeOf({ ...SAILING, stages: { cissy: { shots: 9, hits: 7 }, danny: { steps: -3 } } }).stages).toEqual({ cissy: { shots: 5, hits: 5 }, danny: foot })
  expect(orangeOf({ ...SAILING, stages: { cissy: { shots: 2, hits: 4 }, danny: { steps: 'x' } } }).stages).toEqual({ cissy: { shots: 2, hits: 2 }, danny: foot })
  // A save at the top from before 1.6.2 finds the geyser next; no race is run before it freezes, nor short of the top
  expect(orangeOf({ ...SAILING, stages: { danny: { steps: 10 } } }).stages.danny).toEqual({ ...foot, steps: 10 })
  expect(orangeOf({ ...SAILING, stages: { danny: { steps: 10, runs: 3, wins: 2 } } }).stages.danny).toEqual({ ...foot, steps: 10 })
  expect(orangeOf({ ...SAILING, stages: { danny: { steps: 4, ice: true, runs: 3, wins: 2 } } }).stages.danny).toEqual({ ...foot, steps: 4 })
  expect(orangeOf({ ...SAILING, stages: { danny: { steps: 10, ice: true, runs: 3, wins: 9 } } }).stages.danny).toEqual({ steps: 10, ice: true, runs: 3, wins: 3 })
  // The best of the rematches' first parts, none for a save without them
  expect(orangeOf(SAILING).bests).toEqual({ cissy: 0, danny: 0 })
  expect(orangeOf({ ...SAILING, bests: { cissy: 9, danny: 'x' } }).bests).toEqual({ cissy: 5, danny: 0 })
})

test("Cissy's mons take fewer hits for each target hit, and on the water Rudy's take fewer from Electric and Grass, more from Fire", () => {
  const cissy = orangeLeader('cissy')
  const rudy = orangeLeader('rudy')
  const fighter = { name: 'mewtwo', level: 100 }
  const near = (a: number, b: number) => expect(Math.abs(a - b)).toBeLessThan(1e-9)
  withOrange({ ...SAILING, stages: { cissy: { shots: 5, hits: 5 } } }, () => {
    near(trainerHits(cissy, 'seadra', 56, fighter), foeHits('seadra', 56, 'mewtwo', 100) * 0.7)
  })
  withOrange(SAILING, () => expect(trainerHits(cissy, 'seadra', 56, fighter)).toBe(foeHits('seadra', 56, 'mewtwo', 100)))
  near(trainerHits(rudy, 'starmie', 60, { name: 'pikachu', level: 60 }), foeHits('starmie', 60, 'pikachu', 60) * 0.8)
  near(trainerHits(rudy, 'starmie', 60, { name: 'charizard', level: 60 }), foeHits('starmie', 60, 'charizard', 60) * 1.25)
  expect(trainerHits(rudy, 'starmie', 60, { name: 'mewtwo', level: 60 })).toBe(foeHits('starmie', 60, 'mewtwo', 60))
})

test("a trial's battle starts with what its practice or the sea brings the mon on show, and nothing where they bring none", () => {
  const was = S.mon
  const words = (key: string, mon: string, stages = {}) => {
    let said = ''
    withOrange({ ...SAILING, stages }, () => {
      S.mon = mon
      said = startWords(orangeLeader(key))
    })
    return said
  }
  try {
    expect(words('cissy', 'mewtwo', { cissy: { shots: 5, hits: 5 } })).toBe(" 🎯 5 of 5 targets hit: Cissy's mons fall in 30% fewer hits.")
    expect(words('cissy', 'mewtwo', { cissy: { shots: 5, hits: 0 } })).toBe(" 🎯 No target hit, so Cissy's mons are at full strength.")
    expect(words('rudy', 'pikachu')).toBe(" 🌊 On the water Rudy's mons fall to Pikachu in 20% fewer hits.")
    expect(words('rudy', 'charizard')).toBe(" 🌊 On the water Rudy's mons take 25% more hits from Charizard.")
    expect(words('rudy', 'mewtwo')).toBe('')
    expect(words('luana', 'pikachu')).toBe('')
    const raced = (runs: number, wins: number) => ({ danny: { steps: 10, ice: true, runs, wins } })
    expect(words('danny', 'mewtwo', raced(5, 3))).toBe(" 🛷 3 of 5 stretches of the race won: Danny's mons fall in 18% fewer hits.")
    expect(words('danny', 'mewtwo', raced(5, 0))).toBe(" 🛷 No stretch of the race won, so Danny's mons are at full strength.")
  } finally {
    S.mon = was
  }
})

test("Danny's battle waits at the top of Navel Island's peak, a step up with each answer", { timeoutMs: 120000 }, async ($, on) => {
  const arrived = [...SAILING.arrived, 'Mikan Island', 'Mandarin Island North', 'Sunburst Island', 'Pinkan Island', 'Grapefruit Islands', 'Navel Island']
  const saved = champion('mewtwo', 100, island('Navel Island'), { orange: { ...SAILING, arrived, crew: { cissy: { at: 1, mon: 'mewtwo' } } } })
  const { toasts, clock } = await started($, on, saved)
  expect(await run($, 'gym')).toBe("The climb up Navel Island's peak comes first, a step with each answer: 0% of the way so far.")
  await workUntil($, clock, () => saved.orange?.stages?.danny?.steps === 4, 10)
  expect(await run($, 'gyms')).toContain('40% of the way so far.')
  await workUntil($, clock, () => saved.orange?.stages?.danny?.steps === 10, 10)
  expect(toasts).toContain("⛰️ You're at the top of Navel Island's peak! A geyser steams there: your best Ice mon freezes it next, for a sled race down with Danny.")
  expect(await run($, 'gym')).toBe("The geyser at the top of Navel Island's peak comes first: your best Ice mon freezes it with your next answer, for a sled race down.")
  expect(saved.journal.filter((e: any) => e.text === "Climbed Navel Island's peak for Danny's trial")).toHaveLength(1)
  // No Ice mon in the box, so Lapras freezes it
  await workUntil($, clock, () => saved.orange?.stages?.danny?.ice === true, 3)
  expect(toasts).toContain('❄️ Lapras freezes the geyser, and its ice makes two sleds. The race down with Danny is on!')
  expect(await run($, 'gym')).toBe('The sled race down with Danny comes first, a stretch with each answer, the happier your mon the faster: 0 of 5 run, 0 won.')
  await workUntil($, clock, () => saved.orange?.stages?.danny?.runs === 5, 10)
  const { wins } = saved.orange.stages.danny
  expect(toasts).toContain('🛷 The race is run: ' + wins + ' of 5 stretches won. Danny waits for your battle. /pokemon gym takes it on.')
  expect(await run($, 'gyms')).toContain('🛷 Sled race: ' + wins + ' of 5 stretches won.')
  expect(saved.journal.filter((e: any) => e.text === 'Sled race with Danny: ' + wins + ' of 5 stretches won')).toHaveLength(1)
  const brings = wins > 0 ? wins + " of 5 stretches of the race won: Danny's mons fall in " + 6 * wins + '% fewer hits.' : "No stretch of the race won, so Danny's mons are at full strength."
  expect(await run($, 'gym')).toBe("You take Danny's trial on Navel Island! Mewtwo steps up. 🛷 " + brings)
})

test("Luana's double battle waits for a buddy, and Rudy's is fought on Lapras's back", { timeoutMs: 120000 }, async ($, on) => {
  const arrived = ORANGE_ISLANDS.slice(0, 10).map((p) => p.name)
  const before = { cissy: { at: 1, mon: 'mewtwo' }, danny: { at: 1, mon: 'mewtwo' } }
  const saved = champion('mewtwo', 100, island('Trovita Island'), { orange: { ...SAILING, arrived, crew: before } })
  const { clock } = await started($, on, saved)
  expect(await run($, 'gyms')).toContain("🌊 Rudy's trial is fought out on the water")
  expect(await run($, 'gym')).toBe("You take Rudy's trial out on the water, on Lapras's back! Mewtwo steps up.")
  await workUntil($, clock, () => Boolean(saved.orange?.crew?.rudy), 200)
  expect(saved.orange.crew.rudy).toBeTruthy()
  // Out of the plugin's own state: the sea under Rudy's battle, and Luana's words with no buddy
  const kept = { wild: S.wild, route: S.route, buddies: S.buddies }
  try {
    withOrange({ ...SAILING, arrived, crew: before }, () => {
      S.wild = { trainer: { key: 'rudy', index: 0 }, phase: 'battle' }
      expect(rideLift(ROUTES[island('Trovita Island')])).toBe(18)
      S.wild = null
      expect(rideLift(ROUTES[island('Trovita Island')])).toBe(0)
    })
    withOrange({ ...SAILING, arrived, crew: { ...before, rudy: { at: 1, mon: 'mewtwo' } } }, () => {
      S.route = { index: island('Kumquat Island'), day: today }
      S.buddies = []
      expect(trialHow(orangeLeader('luana'))).toBe(" Luana's is a double battle: pick a buddy in the Party tab first.")
    })
  } finally {
    Object.assign(S, kept)
  }
})

test("the more games your mon and its buddy played, the fewer hits Luana's mons take, up to 30% fewer, in her trial and a rematch", () => {
  const kept = { buddies: S.buddies, pairBonds: S.pairBonds, stats: S.stats, mon: S.mon }
  const luana = orangeLeader('luana')
  const near = (bond: number, times: number) => {
    S.pairBonds = { 'doduo+gengar': bond }
    for (const foe of [luana, rematchOf(luana, 90)]) expect(Math.abs(trialTimes(foe, 'doduo') - times)).toBeLessThan(1e-9)
  }
  try {
    Object.assign(S, { mon: 'doduo', stats: { doduo: {}, gengar: {} }, buddies: [{ name: 'gengar' }] })
    near(0, 1)
    near(19, 0.81)
    near(400, 0.7)
    S.pairBonds = { 'doduo+gengar': 19 }
    expect(startWords(luana)).toBe(" 🤝 Doduo and Gengar have a bond of 19: Luana's mons fall in 19% fewer hits.")
    // Another of your mons has no bond with it yet, and with no buddy fit there is none
    expect(trialTimes(luana, 'pikachu')).toBe(1)
    S.stats = { doduo: {}, gengar: { fainted: true } }
    expect(trialTimes(luana, 'doduo')).toBe(1)
  } finally {
    Object.assign(S, kept)
  }
})

test('in the race your mon rides a sled over the snow, giving way while Danny leads, and the slope goes with a foe on the strip', () => {
  const kept = { route: S.route, nowMs: S.nowMs, wild: S.wild, sled: S.sled, geyser: S.geyser, tick: S.tick, mon: S.mon, columns: S.columns, x: S.x, working: S.working, lastActive: S.lastActive, stats: S.stats }
  const navel = ROUTES[island('Navel Island')]
  const at = (danny: Record<string, any>, crew = {}) => {
    S.orange = orangeOf({ ...SAILING, crew, stages: { danny: { steps: 10, ice: true, ...danny } } })
  }
  try {
    withOrange(SAILING, () => {
      Object.assign(S, { route: { index: island('Navel Island'), day: today }, nowMs: NOON, wild: null, sled: null, geyser: null, tick: 5000, mon: 'doduo', columns: 120 })
      at({ ice: false })
      expect([onSled(navel), sledSpot()]).toEqual([false, null])
      at({ runs: 2, wins: 2 })
      expect([rideLift(navel), sledSpot()]).toEqual([4, homeX()])
      expect(placeStamps(120, 50, 0, 'lead').length).toBeGreaterThan(5)
      at({ runs: 2, wins: 0 })
      expect(sledSpot()).toBe(homeX() - 22)
      // Its sled is its home then, so it still falls asleep there
      Object.assign(S, { x: sledSpot(), working: false, lastActive: -100000, stats: { doduo: {} } })
      expect(isAsleep()).toBe(true)
      // A battle on the strip, or another place, has no slope
      S.wild = { phase: 'battle' }
      expect(onSled(navel)).toBe(false)
      S.wild = null
      expect(onSled(ROUTES[island('Mikan Island')])).toBe(false)
      // The geyser first, as it freezes; the race's end shows a moment
      S.geyser = { at: 4990, mon: null }
      expect(onSled(navel)).toBe(false)
      expect(placeStamps(120, 50, 0, 'lead').some((one: { colors: unknown }) => one.colors === COLORS.lapras.default)).toBe(true)
      // On the narrowest strip Lapras stands partly past its left edge, its beam still reaching the geyser
      S.columns = 40
      expect(placeStamps(40, 50, 0, 'lead').some((one: { colors: unknown }) => one.colors === COLORS.lapras.default)).toBe(true)
      S.geyser = null
      // No room there for Danny's sled, so your mon keeps its place while he leads
      at({ runs: 2, wins: 0 })
      expect(sledSpot()).toBe(homeX())
      S.columns = 120
      at({ runs: 5, wins: 3 })
      S.sled = { at: 4990, from: 0 }
      expect(onSled(navel)).toBe(true)
      S.sled = { at: 1000, from: 0 }
      expect(onSled(navel)).toBe(false)
      at({ runs: 3, wins: 3 }, { danny: { at: 1, mon: 'mewtwo' } })
      expect(onSled(navel)).toBe(false)
    })
  } finally {
    Object.assign(S, kept)
  }
})

test("once Drake is beaten the Orange Crew take rematches, Cissy's shots all at once, Rudy's on the water, the badges and the trophy as they were", { timeoutMs: 300000 }, async ($, on) => {
  const drake = { drake: { at: 1, mon: 'mewtwo' } }
  const orange = { ...SAILING, arrived: ORANGE_ISLANDS.map((p) => p.name), crew: { ...structuredClone(TRIALS_WON), ...drake }, stages: { cissy: { shots: 5, hits: 1 }, danny: { steps: 10 } } }
  const saved = champion('mewtwo', 100, 3, { orange, trainerLevel: 10, showAll: false, trainerXp: 5000 })
  const { toasts, clock } = await started($, on, saved)
  expect(await run($, 'rematch')).toContain('Cissy')
  expect(await run($, 'rematch luana')).toBe("Luana's is a double battle: /pokemon buddy <mon> picks one first.")
  const said = await run($, 'rematch cissy')
  expect(said).toContain('A rematch! ')
  expect(said).toMatch(/🎯 (\d of 5 targets hit: Cissy's mons fall in \d+% fewer hits\.|No target hit)/)
  const hits = Number(/🎯 (\d) of 5/.exec(said)?.[1] ?? 0)
  expect(saved.orange.bests?.cissy ?? 0).toBe(hits > 1 ? hits : 0)
  expect(said.includes('⭐ Your best yet!')).toBe(hits > 1)
  await workUntil($, clock, () => saved.rematches?.cissy?.wins === 1, 120)
  await clock.advance(1600)
  expect(saved.rematches.cissy.wins).toBe(1)
  expect(saved.orange.crew.cissy).toEqual({ at: 1, mon: 'mewtwo' })
  expect(toasts.some((x) => x.startsWith('You won the rematch with ') && x.includes('Cissy'))).toBe(true)
  await clock.advance(10000)
  expect(await run($, 'rematch cissy')).toContain('Come back tomorrow.')
  expect(await run($, 'rematch rudy')).toContain('A rematch! ')
})

test("a rematch keeps its trial's way through a save, its own shots counted, and Drake's its party but no trophy", () => {
  const cissy = JSON.parse(JSON.stringify({ ...rematchOf(orangeLeader('cissy'), 90), practice: 4 }))
  withOrange({ ...SAILING, stages: { cissy: { shots: 5, hits: 1 } } }, () => {
    expect(Math.abs(trialTimes(cissy, 'mewtwo') - 0.76)).toBeLessThan(1e-9)
    expect(startWords(cissy)).toBe(" 🎯 4 of 5 targets hit: Cissy's mons fall in 24% fewer hits.")
  })
  const drake = rematchOf(orangeLeader('drake'), 90)
  expect([drake.party, drake.trophy, drake.badge]).toEqual([true, undefined, undefined])
  // Words of a rematch's own, not those of the trial first won
  for (const leader of ORANGE_CREW) expect(rematchOf(leader, 90).says === leader.says).toBe(false)
  const kept = { wild: S.wild, challenger: S.challenger }
  try {
    // Out on the water wherever you are, and Luana's next mon the one made for the rematch
    S.wild = { trainer: { key: 'rematch-rudy', index: 0 }, phase: 'battle' }
    expect(rideLift(ROUTES[3])).toBe(18)
    S.challenger = rematchOf(orangeLeader('luana'), 90)
    S.wild = { trainer: { key: 'rematch-luana', index: 0 }, phase: 'battle' }
    expect(waitingPartner()).toBe(S.challenger.team[1][0])
    expect(rideLift(ROUTES[3])).toBe(0)
  } finally {
    Object.assign(S, kept)
  }
})

test("a rematch with Rudy at a place with an Apricorn tree has the open sea alone, the tree back after it", () => {
  const kept = { wild: S.wild, regionMove: S.regionMove, placeTried: S.placeTried, johtoJourney: S.johtoJourney, trainerLevel: S.trainerLevel, nowMs: S.nowMs, mon: S.mon, cozy: S.cozy }
  const at = (name: string) => JOHTO_ROUTES.findIndex((place: { name: string }) => place.name === name)
  const treeShown = () => placeStamps(120, 50, 0, 'lead').some((one: { colors: Record<string, number> }) => one.colors.f === APRICORN_INKS.Green[0])
  try {
    Object.assign(S, {
      wild: null, regionMove: { name: 'johto', day: dayKey(NOON - DAY), from: 'kanto' }, placeTried: at('Route 29'), trainerLevel: null, nowMs: NOON, mon: 'doduo', cozy: false,
      johtoJourney: { ...S.johtoJourney, toured: new Set([at('Azalea Town')]) },
    })
    expect(treeShown()).toBe(true)
    S.wild = { trainer: { key: 'rematch-rudy', index: 0 }, phase: 'walkin' }
    expect(rideLift(null)).toBe(18)
    expect(treeShown()).toBe(false)
  } finally {
    Object.assign(S, kept)
  }
})

test('Lapras shows only while it carries your mon: on the ride to an island, not at the shore after it', () => {
  const kept = { route: S.route, nowMs: S.nowMs, islandRideUntil: S.islandRideUntil, wild: S.wild }
  const shown = () => placeStamps(90, 40, 0, 'lead').filter((one: { colors: unknown }) => one.colors === COLORS.lapras.default).length
  try {
    withOrange({ ...SAILING, arrived: ['Valencia Island', 'Tangelo Island', 'Mikan Island'] }, () => {
      Object.assign(S, { route: { index: island('Mikan Island'), day: today }, nowMs: NOON, islandRideUntil: NOON + 1000, wild: null })
      expect(shown()).toBe(1)
      S.islandRideUntil = NOON
      expect(shown()).toBe(0)
    })
  } finally {
    Object.assign(S, kept)
  }
})

test("against Drake a mon that can't fight on gives its place to the next of the Party", { timeoutMs: 300000 }, async ($, on) => {
  const arrived = ORANGE_ISLANDS.map((p) => p.name)
  const saved = champion('magikarp', 60, island('Pummelo Island'), { orange: { ...SAILING, arrived, crew: structuredClone(TRIALS_WON) } })
  saved.stats.magikarp.hp = { value: 1, at: NOON }
  saved.stats.mewtwo = { xp: xpAt(100), caught: true, food: FULL, happiness: FULL }
  const { toasts, clock } = await started($, on, saved)
  expect(await run($, 'gym')).toBe('You face Drake at the Orange League on Pummelo Island! Magikarp steps up, your Party behind it.')
  await workUntil($, clock, () => Boolean(saved.orange?.crew?.drake), 300)
  await clock.advance(1600)
  expect(toasts).toContain("Magikarp can't fight on! Mewtwo steps in.")
  expect(saved.orange.crew.drake).toBeTruthy()
})

test("an island sailed past is one a trip takes you back to, the islands still ahead wait on their trials", () => {
  const kept = S.route
  try {
    withOrange({ ...SAILING, arrived: [...SAILING.arrived, 'Mikan Island', 'Mandarin Island North', 'Sunburst Island'], crew: { cissy: { at: 1, mon: 'mewtwo' } } }, () => {
      S.route = { index: island('Sunburst Island'), day: today }
      expect(foggedDetails(island('Tangelo Island')).notes[0]).toBe('The journey sailed here once; a trip takes you back.')
      expect(foggedDetails(island('Kumquat Island')).notes[0]).toBe('The journey comes here once the trials before it are won.')
    })
  } finally {
    S.route = kept
  }
})
