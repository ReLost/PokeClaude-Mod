import { test, expect } from '../tests/kit.ts'
import { ANSWERED, HOUR, PANE, run, startedWith, toastsOf } from '../tests/helpers.ts'
import { bandErrand, drawErrandRow, errandRows } from './play/errandpane.js'
import { POSTERS_SHOWN, roomDecor, roomShows } from './roomdecor.js'
import { FRAME_ROWS } from './clients.js'
import { ROUTES } from './routes.js'
import { RUMOURS, rumourNow, rumoursOf, rumoursText } from './rumours.js'
import { S } from './state.js'
import { xpAt } from './levels.js'
import { dayKey } from './dates.js'

// The truck at Vermilion Harbor, and what's under it, Officer Jenny's Squirtle there taken already, as
// she would be shown in its place

const FULL = { value: 100, at: 0 }
const stats = () => ({ haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true } })
const VERMILION = ROUTES.findIndex((p) => p.name === 'Vermilion Harbor')
const at = (place: number) => ({ index: place, day: dayKey(HOUR) })
const saveAt = (place: number, extra: Record<string, any> = {}): Record<string, any> => ({ mon: 'haunter', showAll: true, stats: stats(), gyms: { surge: { at: 1 } }, route: at(place), errands: { giftSquirtle: { met: 1, done: 0, given: 1 } }, ...extra })

test('the truck stands at Vermilion Harbor once Surge is beaten, and the first look under it finds only a rusty bolt, for good, its turns counted from the save\'s own', { timeoutMs: 60000 }, async ($, on) => {
  const toasts = toastsOf(on)
  const saved = saveAt(VERMILION, { turnsTotal: 20000 })
  await startedWith($, on, saved, HOUR)
  const pane = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const drawn = JSON.stringify(await pane.drawn())
  expect(drawn).toContain('truck-look')
  expect(drawn).toContain('They say something hides under it')
  await pane.press({ key: 'truck-look', in: 'truck' })
  expect(saved.truck.looked).toBe(HOUR)
  // Before this session's first answered turn, the save's own count
  expect(saved.truck.from).toBe(20000)
  expect(toasts).toContain('🔩 Under the truck: a rusty bolt, and nothing else.')
  expect(saved.journal.some((e) => e.text === 'Looked under the truck at Vermilion Harbor: only a rusty bolt')).toBe(true)
  expect(JSON.stringify(await pane.drawn())).not.toContain('truck-look')
})

test('two looks at once in a session, as a double press, take one, and Mew with one in the box leaves 3 Rare Candy, not 6', { timeoutMs: 60000 }, async ($, on) => {
  const toasts = toastsOf(on)
  const saved = saveAt(VERMILION, { truck: { looked: 1, from: 500 }, turnsTotal: 2000 })
  saved.stats.mew = { xp: xpAt(30), food: FULL, happiness: FULL, caught: true }
  await startedWith($, on, saved, HOUR)
  const replies = await Promise.all([run($, 'truck'), run($, 'truck')])
  expect(Number.isFinite(saved.truck.found)).toBe(true)
  expect(saved.journal.filter((e) => e.text.startsWith('Mew played with')).length).toBe(1)
  expect(replies.filter((text) => text.includes('Something pink zipped out from under the truck')).length).toBe(1)
  expect(toasts.filter((text) => text.includes('Rare Candy')).length).toBe(1)
})

test('/pokemon truck answers what it found once, with no toast saying it again', { timeoutMs: 60000 }, async ($, on) => {
  const toasts = toastsOf(on)
  const saved = saveAt(VERMILION, { turnsTotal: 100 })
  await startedWith($, on, saved, HOUR)
  expect(await run($, 'truck')).toBe('🔩 Under the truck: a rusty bolt, and nothing else.')
  expect(toasts).not.toContain('🔩 Under the truck: a rusty bolt, and nothing else.')
  expect(await run($, 'truck')).toBe('No truck to look under at Vermilion Harbor today.')
})

test('no truck before Surge, nor at another place, nor in Cozy mode', () => {
  const node = (type: string) => (props: any) => ({ type, props })
  const elements = { Box: node('Box'), Text: node('Text'), Svg: node('Svg'), Client: node('Client') }
  Object.assign(S, { cozy: false, nowMs: HOUR, trip: null, placeTried: null, npcSaid: null, errandsHidden: {}, errands: {}, truck: { looked: null, from: null, found: null } })
  const shows = () => JSON.stringify(drawErrandRow(elements)).includes('truck-look')
  Object.assign(S, { gyms: { surge: { at: 1 } }, route: at(VERMILION) })
  expect(shows()).toBe(true)
  S.route = at(VERMILION - 1)
  expect(shows()).toBe(false)
  Object.assign(S, { gyms: {}, route: at(VERMILION) })
  expect(shows()).toBe(false)
  Object.assign(S, { gyms: { surge: { at: 1 } }, cozy: true })
  expect(shows()).toBe(false)
  S.cozy = false
  S.gyms = {}
})

test('with no one else at Vermilion Harbor, the band above the prompt shows the truck and its 🔍', () => {
  const node = (type: string) => (props: any) => ({ type, props })
  const elements = { Box: node('Box'), Text: node('Text'), Svg: node('Svg'), Client: node('Client') }
  Object.assign(S, { cozy: false, nowMs: HOUR, trip: null, placeTried: null, npcSaid: null, errandsHidden: { giftSquirtle: dayKey(HOUR), tradeFarfetchd: dayKey(HOUR) }, errands: {}, gyms: { surge: { at: 1 } }, route: at(VERMILION) })
  S.truck = { looked: null, from: null, found: null }
  const band = bandErrand(elements)
  expect(band.key).toBe('errand')
  expect(JSON.stringify(band.parts)).toContain('truck-look')
  // Its picture's height, or its name over its framed 🔍
  expect(band.rows).toBeGreaterThanOrEqual(2 + FRAME_ROWS)
  S.truck = { looked: 1, from: 0, found: null }
  expect(bandErrand(elements)).toBe(null)
  Object.assign(S, { errandsHidden: {}, gyms: {}, truck: { looked: null, from: null, found: null } })
})

test("the truck's row under the scene counts the rows its words wrap to in a narrow pane", () => {
  Object.assign(S, { cozy: false, nowMs: HOUR, trip: null, placeTried: null, npcSaid: null, errandsHidden: { giftSquirtle: dayKey(HOUR), tradeFarfetchd: dayKey(HOUR) }, errands: {}, gyms: { surge: { at: 1 } }, route: at(VERMILION) })
  S.truck = { looked: null, from: null, found: null }
  S.paneColumns = 120
  const wide = errandRows()
  S.paneColumns = 40
  // Its gap, its name, its bubble's edges, its words on three lines or more, and its framed 🔍
  expect(errandRows()).toBeGreaterThanOrEqual(2 + 2 + 3 + 1 + FRAME_ROWS)
  expect(errandRows()).toBeGreaterThan(wide)
  Object.assign(S, { errandsHidden: {}, gyms: {}, paneColumns: null })
})

test('in the terminal, /pokemon truck looks under it, and says so when no truck stands there', { timeoutMs: 60000 }, async ($, on) => {
  const saved = saveAt(VERMILION, { turnsTotal: 300 })
  await startedWith($, on, saved, HOUR)
  expect(await run($, 'truck')).toBe('🔩 Under the truck: a rusty bolt, and nothing else.')
  expect(saved.truck.from).toBe(300)
  expect(await run($, 'truck')).toBe('No truck to look under at Vermilion Harbor today.')
})

test('a backup restored leaves the count of turns past the save\'s own, and it begins again from it', { timeoutMs: 60000 }, async ($, on) => {
  const saved = saveAt(VERMILION, { truck: { looked: 1, from: 5000 }, turnsTotal: 100 })
  await startedWith($, on, saved, HOUR)
  expect(saved.truck).toEqual({ looked: 1, from: 100, found: null })
})

test('a session still counting the turns from before a backup was put back finds no Mew yet', { timeoutMs: 60000 }, async ($, on) => {
  const saved = saveAt(VERMILION, { truck: { looked: 1, from: 2000 }, turnsTotal: 5000 })
  await startedWith($, on, saved, HOUR)
  // A backup put back: the save counts fewer turns, this session still its own count from before
  saved.turnsTotal = 2100
  expect(await run($, 'truck')).toBe('No truck to look under at Vermilion Harbor today.')
  expect(saved.truck.found ?? null).toBeNull()
  expect(saved.stats.mew).toBeUndefined()
})

test('1500 answered turns after the bolt, something pink glimmers under the truck, and the look finds Mew for your box', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const saved = saveAt(VERMILION, { truck: { looked: 1, from: 500 }, turnsTotal: 1999 })
  const { clock } = await startedWith($, on, saved, HOUR)
  const pane = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(JSON.stringify(await pane.drawn())).not.toContain('truck-look')
  await $.turn.complete(ANSWERED)
  await clock.advance(1000)
  const drawn = JSON.stringify(await pane.drawn())
  expect(drawn).toContain('something pink glimmers under it')
  await pane.press({ key: 'truck-look', in: 'truck' })
  await clock.advance(1000)
  expect(Number.isFinite(saved.truck.found)).toBe(true)
  expect(saved.stats.mew.xp).toBe(xpAt(30))
  expect(JSON.stringify(await pane.drawn())).not.toContain('truck-look')
})

test('a Mew of yours that ran away comes back from under the truck', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const saved = saveAt(VERMILION, { truck: { looked: 1, from: 0 }, turnsTotal: 1600, dex: { mew: { seen: 1, caught: 1 } } })
  saved.stats.mew = { xp: xpAt(40), food: FULL, happiness: FULL, caught: true, ranAway: 1 }
  const { clock } = await startedWith($, on, saved, HOUR)
  const pane = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await $.turn.complete(ANSWERED)
  await clock.advance(1000)
  await pane.press({ key: 'truck-look', in: 'truck' })
  await clock.advance(1000)
  expect(saved.stats.mew.ranAway).toBeFalsy()
  expect(saved.bag?.['Rare Candy']).toBeUndefined()
})

test('with a Mew of your own, the one under the truck plays with your mon and leaves Rare Candy', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const toasts = toastsOf(on)
  const saved = saveAt(VERMILION, { truck: { looked: 1, from: 0 }, turnsTotal: 1600, dex: { mew: { seen: 1, caught: 1 } } })
  saved.stats.mew = { xp: xpAt(40), food: FULL, happiness: FULL, caught: true, parked: true }
  const { clock } = await startedWith($, on, saved, HOUR)
  const pane = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await $.turn.complete(ANSWERED)
  await clock.advance(1000)
  await pane.press({ key: 'truck-look', in: 'truck' })
  await clock.advance(1000)
  expect(toasts).toContain('✨ Something pink zipped out from under the truck: Mew! It played with Haunter a while, then flew off.')
  expect(saved.bag['Rare Candy']).toBe(3)
  expect(saved.stats.mew.xp).toBe(xpAt(40))
})

test('a Mew only shown as a guest in Free mode is none of yours: the one under the truck joins your box', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const saved = saveAt(VERMILION, { truck: { looked: 1, from: 0 }, turnsTotal: 1600 })
  saved.stats.mew = { guest: true }
  const { clock } = await startedWith($, on, saved, HOUR)
  const pane = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await $.turn.complete(ANSWERED)
  await clock.advance(1000)
  await pane.press({ key: 'truck-look', in: 'truck' })
  await clock.advance(1000)
  expect(saved.stats.mew.guest).toBeFalsy()
  expect(saved.stats.mew.xp).toBe(xpAt(30))
  expect(saved.bag?.['Rare Candy']).toBeUndefined()
  expect(saved.truck.found).toBeGreaterThan(0)
})

test('a look with no count of turns, as a broken save holds, counts them from the save\'s own as it loads: no Mew at once', { timeoutMs: 60000 }, async ($, on) => {
  const saved = saveAt(VERMILION, { truck: { looked: 1, from: null }, turnsTotal: 1600 })
  await startedWith($, on, saved, HOUR)
  expect(saved.truck).toEqual({ looked: 1, from: 1600, found: null })
  const pane = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(JSON.stringify(await pane.drawn())).not.toContain('truck-look')
})

test("the truck's photo goes up in your room once Mew is found, and is no secret told before", () => {
  const facts = { dex: {}, champion: false, bestRun: 0, trainerLevel: 1, toured: 0, visited: [], garden: false, towerBest: 0 }
  expect(roomDecor(facts).some((one) => one.key === 'poster-truck')).toBe(false)
  expect(roomDecor({ ...facts, truckPhoto: true }).find((one) => one.key === 'poster-truck')).toMatchObject({ poster: 'truck', have: 1, need: 1 })
  // The wall holds two: by itself the photo and the next earned, as set up no more than two
  const all = roomDecor({ ...facts, truckPhoto: true, champion: true, toured: 25 })
  expect(roomShows(all, { favorite: null }).posters).toEqual(['truck', 'league'])
  expect(roomShows(all, { favorite: null, setup: { posters: ['league', 'tour', 'truck'] } }).posters).toHaveLength(POSTERS_SHOWN)
})

test("Lenny's truck rumour waits for Surge, is stamped a myth at the bolt, then TRUE once Mew is found", () => {
  const truck = RUMOURS.find((r) => r.key === 'truck')
  S.gyms = {}
  expect(truck.ready()).toBe(false)
  // Without Surge, the next brought is the one after it
  const two = rumoursOf({ given: { gorochu: 1, magikarp: 1 }, checked: { gorochu: 2 }, at: 1 })
  expect(rumourNow(two, { now: 1e10, dex: {}, errands: {} }).brought.map((r) => r.key)).toEqual(['clefairy'])
  S.gyms = { surge: { at: 1 } }
  expect(truck.ready()).toBe(true)
  expect(rumourNow(two, { now: 1e10, dex: {}, errands: {} }).brought.map((r) => r.key)).toEqual(['truck'])
  const given = rumoursOf({ given: { gorochu: 1, magikarp: 2, truck: 3 }, checked: { gorochu: 4, magikarp: 4 }, at: 3 })
  expect(rumourNow(given, { now: 5, dex: {}, errands: {}, truck: { looked: null, found: null } })).toBe(null)
  const myth = rumourNow(given, { now: 5, dex: {}, errands: {}, truck: { looked: 5, found: null } })
  expect(myth.settled.verdict).toBe('myth')
  expect(rumoursText(myth.rumours)).toContain('🔴 MYTH · Mew under the truck')
  const later = rumourNow(myth.rumours, { now: 9, dex: {}, errands: {}, truck: { looked: 5, found: 9 } })
  expect(later.settled.verdict).toBe('true')
  expect(later.rumour.title).toBe('Mew under the truck')
  expect(later.rumours.restamped).toEqual({ truck: 9 })
  expect(later.again).toBe(true)
  const text = rumoursText(later.rumours)
  expect(text).toContain('🟢 TRUE · Mew under the truck')
  expect(text).toContain('only from official events')
  expect(rumourNow(later.rumours, { now: 10, dex: {}, errands: {}, truck: { looked: 5, found: 9 } })).toBe(null)
  // Mew found before Lenny stamped the bolt: TRUE at once, in one stamp
  const both = rumourNow(given, { now: 7, dex: {}, errands: {}, truck: { looked: 5, found: 6 } })
  expect(both.settled.verdict).toBe('true')
  // No MYTH stood to cross out
  expect(both.settled.stamped).toBe("Mew, under the truck, really?! Then it's TRUE, stamped!")
  expect(later.settled.stamped).toContain('crossing out MYTH')
  expect(both.again).toBeUndefined()
  expect(both.rumours.checked.truck).toBe(7)
  expect(both.rumours.restamped).toEqual({ truck: 7 })
  expect(rumourNow(both.rumours, { now: 8, dex: {}, errands: {}, truck: { looked: 5, found: 6 } })).toBe(null)
  // A restamp kept for one with no later verdict changes nothing
  expect(rumoursText(rumoursOf({ given: { gorochu: 1 }, checked: { gorochu: 2 }, restamped: { gorochu: 3 } }))).toContain("🔴 MYTH · Raichu's third stage")
  S.gyms = {}
})
