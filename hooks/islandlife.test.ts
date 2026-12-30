import { test, expect } from '../tests/kit.ts'
import { ANSWERED, BAND, quickTools, startedWith, toastsOf } from '../tests/helpers.ts'
import { catchAdvice } from './labwork.js'
import { chainPick } from './play/chaining.js'
import { changeOrange } from './play/islands.js'
import { tellIsland } from './play/islandlife.js'
import { pageOf, withPage, withStar } from './diary.js'
import { kurtAhead } from './play/apricorns.js'
import { drawingOf } from './diary-art.js'
import { detailLines } from './play/roompane.js'
import { grovePick, shellsDue, shellsFound, SONG_TICKS, songDue } from './islandlife.js'
import { homeX } from './layout.js'
import { islandNews, islandNewsOf } from './play/orangenews.js'
import { cutUnder, islandStamps, necklaceStamps, SHELL_COUNT } from './island-art.js'
import { KANTO_COUNT, ROUTES } from './routes.js'
import { lightOf } from './festive.js'
import { newWild } from './wild.js'
import { ORANGE_ISLANDS } from './routes-orange.js'
import { orangeOf, pinkAt } from './orange.js'
import { pinkColors } from './pink.js'
import { placeDetails, placeLine } from './ahead.js'
import { roomSpots } from './room-art.js'
import { S } from './state.js'
import { xpAt } from './levels.js'
import { dayKey } from './dates.js'

const run = async ($, args: string) => (await $.command.run({ command: 'pokemon', args })).text
const FULL = { value: 100, at: 0 }
const DAY = 24 * 60 * 60 * 1000
const NOON = new Date(2026, 10, 2, 12).getTime()
const island = (name: string) => ROUTES.findIndex((p) => p.name === name)
const NAMES = ORANGE_ISLANDS.map((one) => one.name)
const upTo = (name: string) => NAMES.slice(0, NAMES.indexOf(name) + 1)
const KANTO_BADGES = Object.fromEntries(['brock', 'misty', 'surge', 'erika', 'koga', 'sabrina', 'blaine', 'giovanni'].map((k) => [k, { at: 1, mon: 'pikachu' }]))
const TRIALS_WON = Object.fromEntries(['cissy', 'danny', 'rudy', 'luana'].map((k) => [k, { at: 1, mon: 'mewtwo' }]))

// A save sailing the islands, its journey at name today, the islands up to it reached and their shells
// found unless more says otherwise
function sailingAt(name: string, more: Record<string, any> = {}, ms = NOON): Record<string, any> {
  const arrived = upTo(name)
  return {
    mon: 'blastoise', wander: false, journal: [], gyms: structuredClone(KANTO_BADGES), gymOpenTold: 'giovanni',
    league: { next: 0, run: [], fame: [{ at: NOON - 20 * DAY, team: ['blastoise'] }] },
    route: { index: island(name), day: dayKey(ms) }, tour: [...Array(KANTO_COUNT).keys()],
    // Sunburst Island's Crystal Onix met already, so it takes no encounter's place
    story: { beats: { crystal: { step: 0, won: 1 }, tangelo: { step: 0, won: 1 }, mandarin: { step: 0, won: 1 } }, loot: [] },
    orange: { set: dayKey(NOON - 12 * DAY), ivy: NOON - 12 * DAY, arrived, crew: TRIALS_WON, stages: {}, shells: arrived.length, ...more },
    stats: { blastoise: { xp: xpAt(70), caught: true, food: FULL, happiness: FULL } },
    dex: { blastoise: { seen: 1, caught: 1 }, pikachu: { seen: 1, caught: 1 } }, showAll: true,
  }
}

async function started($, on, saved: Record<string, any>, ms = NOON, drawn = true) {
  const toasts = toastsOf(on)
  quickTools(on)
  on('turn.complete', () => ({ text: '' }))
  on('turn.start', ($, e) => ({ turnId: e.turnId }))
  const { clock } = await startedWith($, on, saved, ms)
  if (drawn) await $.ui.mount({ ...BAND, surface: 'terminal' })
  await clock.advance(1000)
  if (saved.wildAt) await $.turn.start({ text: 'hi', turnId: 't' })
  const answer = async () => {
    await $.turn.complete(ANSWERED)
    await clock.advance(1000)
  }
  return { toasts, clock, answer }
}

// S as sailing at a place, put back after
function at(name: string, fn: () => void, { orange = {}, cozy = false, wild = null, ms = NOON }: Record<string, any> = {}) {
  const before = { orange: S.orange, cozy: S.cozy, wild: S.wild, nowMs: S.nowMs, route: S.route, placeTried: S.placeTried, songAt: S.songAt, tick: S.tick, catchChain: S.catchChain, columns: S.columns }
  try {
    Object.assign(S, { cozy, wild, nowMs: ms, placeTried: null, songAt: null, orange: orangeOf(sailingAt(name, orange).orange), route: { index: island(name), day: dayKey(ms) } })
    fn()
  } finally {
    Object.assign(S, before)
  }
}

test('the islands’ happenings saved out of range are kept sound, and a save from before them starts at nothing', () => {
  expect(orangeOf(null)).toMatchObject({ snorlax: { eaten: 0, met: null, end: null }, festival: { spheres: 0, day: null, seen: false }, shells: 0 })
  const broken = orangeOf({ snorlax: { eaten: 99, met: 'x', end: 'lost' }, festival: { spheres: -2, day: 5, seen: 'yes' }, shells: 40 })
  expect(broken).toMatchObject({ snorlax: { eaten: 6, met: null, end: null }, festival: { spheres: 0, day: null, seen: false }, shells: 12 })
})

test('on Pinkan Island all are pink, as light as they were, out of Cozy mode and there alone', () => {
  const colors = { a: 0x000000, b: 0x808080, c: 0xffffff }
  const pink = pinkColors(colors)
  expect(Object.values(pink).every((c: number) => c >> 16 > ((c >> 8) & 255))).toBe(true)
  expect(lightOf(pink.a)).toBeLessThan(lightOf(pink.b))
  expect(lightOf(pink.b)).toBeLessThan(lightOf(pink.c))
  at('Pinkan Island', () => {
    expect(pinkAt(ROUTES[island('Pinkan Island')])).toBe(true)
    expect(pinkAt(ROUTES[island('Sunburst Island')])).toBe(false)
    expect(placeLine({})).toContain('protected')
    expect(placeDetails(island('Pinkan Island'), {}).notes.join(' ')).toContain('protected')
    // A shiny chain waits, as none of its kind can be caught there
    S.catchChain = { key: 'paras', n: 20 }
    expect(chainPick({}, () => 0)).toBe(null)
  })
  at('Pinkan Island', () => expect(pinkAt(ROUTES[island('Pinkan Island')])).toBe(false), { cozy: true })
})

test('a page of Pinkan Island in the diary keeps its mons pink', () => {
  const page = { night: false, kind: 'beach' }
  const [pink, plain] = [drawingOf(['blastoise'], { ...page, pink: true }).svg, drawingOf(['blastoise'], page).svg]
  expect(pink).not.toBe(plain)
  expect(drawingOf(['blastoise'], page).svg).toBe(plain)
})

// Work in a running turn till done says so, or the work runs out
async function workUntil($, clock, done: () => boolean, rounds = 60) {
  for (let k = 0; k < rounds && !done(); k++) {
    await $.tool.call({ tool: 'Read', file_path: '/work/a.ts' })
    await clock.advance(9000)
  }
}

test("a ball at a pink mon bounces back unspent, told by Officer Jenny; worn out it goes home, counting for the day's quests, uncaught", { timeoutMs: 240000 }, async ($, on) => {
  const quests = { day: dayKey(NOON), list: [{ kind: 'catch', goal: 3, done: 0 }, { kind: 'wornOut', goal: 1, done: 0 }, { kind: 'pets', goal: 3, done: 0 }] }
  const saved: Record<string, any> = { ...sailingAt('Pinkan Island'), quests, questing: true, debug: true, apricorns: { balls: { 'Level Ball': 3 } } }
  const { toasts, clock } = await started($, on, saved)
  expect(await run($, 'wild paras pink')).toContain('on its way')
  await clock.advance(10000)
  expect(toasts.some((words) => words.includes('Officer Jenny protects them'))).toBe(true)
  expect(await run($, 'catch')).toContain('Your ball flies back into your hand! Officer Jenny')
  await workUntil($, clock, () => toasts.some((words) => words.includes('trots back to its berries')))
  expect(toasts.some((words) => words.includes('The pink Paras has had enough and trots back to its berries'))).toBe(true)
  await clock.advance(5000)
  expect(saved.stats.paras).toBeUndefined()
  expect(saved.apricorns.balls['Level Ball']).toBe(3)
  expect(saved.quests.list.slice(0, 2).map((q) => q.done)).toEqual([1, 1])
  expect(await run($, 'catch')).toContain('no wild')
})

test("a wild mon by chance on Pinkan Island comes pink", { timeoutMs: 240000 }, async ($, on) => {
  const saved: Record<string, any> = { ...sailingAt('Pinkan Island'), wildAt: { at: NOON - 1000, by: 'other' } }
  const { toasts, clock } = await started($, on, saved)
  const came = () => toasts.some((words) => /appeared/.test(words))
  // By chance one a reason brings may come first, as the mon of the day, in its own colors
  for (let k = 0; k < 6 && !toasts.some((words) => words.includes("pink from Pinkan's berries")); k++) {
    await workUntil($, clock, came, 30)
    if (toasts.some((words) => words.includes("pink from Pinkan's berries"))) break
    toasts.length = 0
    await run($, 'run')
    await clock.advance(5000)
    saved.wildAt = { at: NOON - 1000, by: 'other' }
  }
  expect(toasts.some((words) => words.includes("pink from Pinkan's berries"))).toBe(true)
})

test("Grapefruit's Snorlax eats a fruit an answer, then gets up and comes to battle once; got away, a basket is left", { timeoutMs: 240000 }, async ($, on) => {
  const saved: Record<string, any> = { ...sailingAt('Grapefruit Islands', { snorlax: { eaten: 4 } }), bag: {} }
  const { toasts, clock, answer } = await started($, on, saved)
  await answer()
  expect(saved.orange.snorlax).toMatchObject({ eaten: 5, met: null, end: null })
  expect(toasts.some((words) => words.includes('in its sleep: 1 left'))).toBe(true)
  await answer()
  expect(saved.orange.snorlax.eaten).toBe(6)
  await $.turn.start({ text: 'hi', turnId: 't' })
  const came = () => toasts.some((words) => /Snorlax \(Lv\. \d+\) appeared/.test(words))
  await workUntil($, clock, came)
  expect(came()).toBe(true)
  expect(saved.orange.snorlax).toMatchObject({ eaten: 6, met: expect.any(Number), end: null })
  await run($, 'run')
  await clock.advance(5000)
  expect(saved.orange.snorlax.end).toBe('basket')
  expect(saved.bag).toMatchObject({ 'Sitrus Berry': 2, 'Oran Berry': 2 })
  expect(toasts.filter((words) => words.includes('basket of fruit'))).toHaveLength(1)
  await answer()
  expect(saved.bag).toMatchObject({ 'Sitrus Berry': 2, 'Oran Berry': 2 })
})

test("the grove's Snorlax caught ends it with no basket", { timeoutMs: 240000 }, async ($, on) => {
  const saved: Record<string, any> = { ...sailingAt('Grapefruit Islands', { snorlax: { eaten: 6 } }), bag: {} }
  const { toasts, clock } = await started($, on, saved)
  await $.turn.start({ text: 'hi', turnId: 't' })
  await workUntil($, clock, () => toasts.some((words) => words.includes('is worn out')))
  await run($, 'catch')
  await clock.advance(20000)
  expect(saved.stats.snorlax).toMatchObject({ caught: true })
  expect(saved.dex.snorlax.story).toContain('Came at 🍊 Grapefruit Islands')
  expect(saved.orange.snorlax.end).toBe('caught')
  expect(toasts.some((words) => words.includes('basket of fruit'))).toBe(false)
})

test('a battle its session closed on ends with the basket an hour later', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { ...sailingAt('Grapefruit Islands', { snorlax: { eaten: 6, met: NOON - 2 * 60 * 60 * 1000 } }), bag: {} }
  const { answer } = await started($, on, saved)
  await answer()
  expect(saved.orange.snorlax.end).toBe('basket')
})

test("the grove's Snorlax waits for a session that draws its strip, one drawing none never ending it", { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { ...sailingAt('Grapefruit Islands', { snorlax: { eaten: 6 } }), bag: {} }
  const { answer } = await started($, on, saved, NOON, false)
  await answer()
  expect(saved.orange.snorlax.end ?? null).toBe(null)
})

test('the song waits till your mon is off Lapras on a new island, so its scene is seen', { timeoutMs: 120000 }, async ($, on) => {
  const festival = { spheres: 3, day: dayKey(NOON - DAY), seen: false }
  const saved = sailingAt('Pummelo Island', { festival, arrived: upTo('Shamouti Island') })
  const { clock, answer } = await started($, on, saved)
  await answer()
  await answer()
  expect(saved.orange.arrived).toContain('Pummelo Island')
  expect(saved.orange.festival.seen).toBe(false)
  await clock.advance(61000)
  await answer()
  expect(saved.orange.festival.seen).toBe(true)
})

test('two changes to the chapter at once both stay', async () => {
  const saved = sailingAt('Sunburst Island', { shells: 4 })
  const before = S.orange
  const store = { get: async (key: string) => structuredClone(saved[key]), set: async (key: string, value: unknown) => void (saved[key] = value) }
  const $ = { store } as any
  await Promise.all([changeOrange($, (orange) => ({ ...orange, shells: 5 })), changeOrange($, (orange) => ({ ...orange, arrived: [...orange.arrived, 'Pinkan Island'] }))])
  S.orange = before
  expect(saved.orange.shells).toBe(5)
  expect(saved.orange.arrived).toContain('Pinkan Island')
})

test('a Sky courier finds none of Pinkan Island for you', { timeoutMs: 60000 }, async ($, on) => {
  const HOUR = 60 * 60 * 1000
  const base = sailingAt('Pinkan Island')
  const saved = { ...base, stats: { ...base.stats, pidgeot: { xp: xpAt(40), caught: true } }, courierWork: { roles: { flying: { helper: 'pidgeot', auto: false, helpers: { pidgeot: { dug: 0, at: 0, total: 60 * HOUR } } } } } }
  await started($, on, saved)
  expect(await run($, 'courier scout')).toContain('protected')
  expect(await run($, 'courier scout paras')).toContain('protected')
})

test("no one sends you catching Pinkan Island's own: not Oak's advice, a courier, nor Kurt's picks", () => {
  at('Pinkan Island', () => {
    const [line] = catchAdvice({ dex: {}, place: ROUTES[island('Pinkan Island')], names: [], bag: {}, now: NOON })
    expect(line).toContain('protected')
    expect(line).not.toContain('Paras')
    // Rhyhorn lives on Pinkan alone of the three islands ahead
    expect(kurtAhead().wants.some((wild) => wild.mon === 'rhyhorn')).toBe(false)
  })
})

test("Shamouti's spheres are found one an answer, the song waiting for evening", { timeoutMs: 120000 }, async ($, on) => {
  const saved = sailingAt('Shamouti Island')
  const { toasts, answer } = await started($, on, saved)
  for (let k = 0; k < 5; k++) await answer()
  expect(saved.orange.festival).toMatchObject({ spheres: 3, day: dayKey(NOON), seen: false })
  expect(['fire', 'ice', 'lightning'].every((of) => toasts.some((words) => words.includes('sphere of ' + of)))).toBe(true)
  expect(toasts.some((words) => words.includes('something huge'))).toBe(false)
})

test('the song is heard once, from 18:00', { timeoutMs: 120000 }, async ($, on) => {
  const saved = sailingAt('Shamouti Island', { festival: { spheres: 3, day: dayKey(NOON), seen: false } })
  const { toasts, answer } = await started($, on, saved, new Date(2026, 10, 2, 18, 5).getTime())
  await answer()
  expect(saved.orange.festival.seen).toBe(true)
  await answer()
  expect(toasts.filter((words) => words.includes('something huge rises from the sea'))).toHaveLength(1)
})

test('the song waits for evening at Shamouti, comes on any island the day after, and never on the mainland', () => {
  const festival = { spheres: 3, day: dayKey(NOON), seen: false }
  const place = (name: string) => ROUTES[island(name)]
  at('Shamouti Island', () => {
    expect(songDue(place('Shamouti Island'))).toBe(false)
    S.nowMs = new Date(2026, 10, 2, 18, 5).getTime()
    expect(songDue(place('Shamouti Island'))).toBe(true)
  }, { orange: { festival } })
  at('Pummelo Island', () => {
    expect(songDue(place('Pummelo Island'))).toBe(false)
    S.nowMs = NOON + DAY
    expect(songDue(place('Pummelo Island'))).toBe(true)
    expect(songDue(ROUTES[0])).toBe(false)
  }, { orange: { festival } })
  at('Pummelo Island', () => expect(songDue(place('Pummelo Island'))).toBe(false), { orange: { festival }, cozy: true, ms: NOON + DAY })
})

test('the shells of the islands already sailed come at once with Oak’s word of them, then one an island, the last told as the whole', { timeoutMs: 120000 }, async ($, on) => {
  const saved = sailingAt('Mandarin Island North', { shells: undefined })
  const { toasts, answer } = await started($, on, saved)
  await answer()
  expect(saved.orange.shells).toBe(4)
  expect(toasts.filter((words) => words.includes('kept 4 shells'))).toHaveLength(1)
  expect(JSON.stringify(saved.oakNews ?? '') + JSON.stringify(saved.oakNotes ?? '')).toContain('orange:shells')
  await answer()
  expect(saved.orange.shells).toBe(4)
})

// A store alone, as the steps of the chapter and Oak's queue read and write it
const storeOf = (kept: Record<string, any>) => ({ store: { get: async (key: string) => kept[key] ?? null, set: async (key: string, value: any) => void (kept[key] = value) } })

test('Oak’s word of an island comes first of all he has to tell, once, the last island’s dropped', async () => {
  const kept: Record<string, any> = { orange: orangeOf({ set: 1, arrived: NAMES }), oakNews: [7, islandNews('Pinkan Island')] }
  const $: any = storeOf(kept)
  await new Promise<void>((done, failed) =>
    at('Pummelo Island', () => {
      S.oakNews = kept.oakNews
      Promise.all([tellIsland($, 'Pummelo Island'), tellIsland($, 'Pummelo Island')]).then(() => done(), failed)
    }),
  )
  expect(kept.oakNews).toEqual([islandNews('Pummelo Island'), 7])
  expect(kept.orange.told).toEqual(['Pummelo Island'])
})

test('an island reached before has Oak’s word at an answered turn while it waits, and only then', { timeoutMs: 120000 }, async ($, on) => {
  const saved = sailingAt('Grapefruit Islands')
  const { answer } = await started($, on, saved)
  await answer()
  await answer()
  expect(saved.orange.told).toEqual(['Grapefruit Islands'])
  expect(JSON.stringify(saved.oakNews ?? '') + JSON.stringify(saved.oakNotes ?? '')).toContain('orange:island:Grapefruit')
})

test('a place only debug shows moves nothing on', () => {
  at('Grapefruit Islands', () => {
    expect(grovePick()?.mon).toBe('snorlax')
    S.placeTried = island('Grapefruit Islands')
    expect(grovePick()).toBe(null)
    S.placeTried = null
  }, { orange: { snorlax: { eaten: 6 } } })
})

test('what lies under a bubble is cut away, and Snorlax fits a low strip whole', () => {
  const [cut] = cutUnder([{ x: 0, y: 0, rows: ['aaaa', 'aaaa'], colors: {} }], [{ left: 1, right: 3, top: 0, base: 1 }])
  expect(cut.rows).toEqual(['a..a', 'aaaa'])
  for (const pixels of [14, 18, 22, 26, 28, 32])
    at('Grapefruit Islands', () => {
      const mon = islandStamps(ROUTES[island('Grapefruit Islands')], 40, pixels).at(-1)
      expect(mon.y).toBeGreaterThanOrEqual(-4)
      expect(mon.y + mon.rows.length).toBe(pixels)
    })
})

test('a trip’s day is told in the diary as spent there, and a false page gives way once its day comes', () => {
  const pinkan = String(island('Pinkan Island'))
  const tally = { day: '2027-01-10', turns: 9, places: { 0: 9 }, moments: { 'lead:blastoise': 9, ['at:' + pinkan]: 9 }, hours: { 12: 9 } }
  expect(pageOf(tally, 0).place).toBe(pinkan)
  expect(pageOf({ ...tally, moments: { 'lead:blastoise': 9 } }, 0).place).toBe('0')
  const wrong = { ...pageOf(tally, 0), lines: ['wrong'] }
  const diary = withPage({ written: 1, pages: [wrong] }, tally, '2026-12-29')
  expect(diary.pages).toHaveLength(1)
  expect(withStar(diary, '2027-01-10').pages[0].lines).not.toEqual(['wrong'])
})

test('the necklace holds the shells found, hides in Cozy mode, and has its section and its place on the door', () => {
  at('Sunburst Island', () => {
    expect(shellsFound()).toEqual(upTo('Mandarin Island North'))
    expect(shellsDue()).toEqual(['Sunburst Island'])
    const lines = detailLines({ trophies: { shells: shellsFound() } }, 'necklace')
    expect(lines[0]).toContain('4 of 12')
    expect(lines).toHaveLength(13)
    expect(lines.filter((line: string) => line.includes('???'))).toHaveLength(8)
  }, { orange: { shells: 4 } })
  at('Sunburst Island', () => expect(shellsFound()).toEqual([]), { cozy: true })
  expect(SHELL_COUNT).toBe(ORANGE_ISLANDS.length)
  expect(necklaceStamps([], [15, 6, 20, 25])).toEqual([])
  const beads = necklaceStamps(NAMES, [15, 6, 20, 25]).slice(0, 12)
  for (let k = 1; k < beads.length; k++) expect(beads[k].x >= beads[k - 1].x).toBe(true)
  const scene = (more: Record<string, any>) => ({ decor: { plushes: [], posters: [] }, trophies: { fossils: [], legends: [], shells: ['Valencia Island'] }, books: [], ...more })
  const things = roomSpots(scene({})).map((spot: { thing: string }) => spot.thing)
  expect(things.indexOf('necklace')).toBeLessThan(things.lastIndexOf('door'))
  // The bare door inside its loop keeps the door's click
  expect(things.indexOf('door')).toBeLessThan(things.indexOf('necklace'))
  const quiet = roomSpots(scene({ quiet: true })).map((spot: { thing: string }) => spot.thing)
  expect(quiet.indexOf('door')).toBeLessThan(quiet.indexOf('necklace'))
})

test('each island with something of its own has Oak tell of it, and every island its scene drawn at any width', () => {
  for (const name of ['Tangelo Island', 'Mikan Island', 'Mandarin Island North', 'Sunburst Island', 'Pinkan Island', 'Grapefruit Islands', 'Navel Island', 'Trovita Island', 'Kumquat Island', 'Shamouti Island', 'Pummelo Island'])
    expect(islandNewsOf(islandNews(name)).says.length).toBeGreaterThan(40)
  expect(islandNews('Valencia Island')).toBe(null)
  expect(islandNewsOf('orange:island:Nowhere')).toBe(null)
  for (const columns of [30, 40, 60, 90, 120, 200]) {
    for (const eaten of [0, 3, 6]) at('Grapefruit Islands', () => {
      S.columns = columns
      const stamps = islandStamps(ROUTES[island('Grapefruit Islands')], columns, 40)
      expect(stamps.length).toBeGreaterThan(0)
      expect(stamps.every((s) => Number.isFinite(s.x) && Number.isFinite(s.y))).toBe(true)
    }, { orange: { snorlax: { eaten } } })
    at('Shamouti Island', () => {
      Object.assign(S, { columns, tick: 1000, songAt: 1000 - SONG_TICKS / 2 })
      const stamps = islandStamps(ROUTES[island('Shamouti Island')], columns, 40)
      expect(stamps).toHaveLength(4)
      expect(stamps.at(-1).x + stamps.at(-1).rows[0].length).toBeLessThanOrEqual(Math.max(homeX(), 26))
    }, { orange: { festival: { spheres: 3, day: 'x', seen: true } } })
  }
  // A foe on the strip has the beach to itself
  at('Grapefruit Islands', () => expect(islandStamps(ROUTES[island('Grapefruit Islands')], 120, 40)).toEqual([]), { wild: newWild({ mon: 'oddish', key: 'oddish', variant: 'default', tier: 'common', level: 9 }, 1) })
})
