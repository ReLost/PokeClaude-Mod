import { test, expect } from '../tests/kit.ts'
import { ANSWERED, BAND, paints, run, startedWith, toastsOf } from '../tests/helpers.ts'
import { WILD, wildWith } from './dex.js'
import { mapSpots, mapSvg } from './map-art.js'
import { foggedDetails, placeDetails, placeLine } from './ahead.js'
import { KANTO_COUNT, KANTO_ROUTES, nextPlaceIndex, ROADS, ROUTES, routeFor, wildPool } from './routes.js'
import { sceneryStamp } from './scenery.js'
import { S } from './state.js'
import { xpAt } from './levels.js'

// Kanto's roads, the map's own till you set sail for the Orange Islands
const KANTO_ROADS = ROADS.filter((road) => road.every((name) => KANTO_ROUTES.some((place) => place.name === name)))

const FULL = { value: 100, at: 0 }
const NOON = new Date(2026, 10, 2, 12).getTime()
const GRASS = 0x3f7a45

test('each day of work takes you to the next place, round again after the last', () => {
  expect(routeFor(null, NOON)).toEqual({ index: 0, day: '2026-11-02' })
  expect(routeFor({ index: 3, day: '2026-11-02' }, NOON)).toEqual({ index: 3, day: '2026-11-02' })
  expect(routeFor({ index: 3, day: '2026-10-30' }, NOON)).toEqual({ index: 4, day: '2026-11-02' })
  expect(routeFor({ index: ROUTES.length - 1, day: '2026-11-01' }, NOON).index).toBe(0)
  // A route a hand-edited save broke starts over
  expect(routeFor({ index: 99, day: '2026-11-01' }, NOON).index).toBe(0)
  expect(routeFor('garbage', NOON).index).toBe(0)
})

test("about half the wild mons that come by chance are today's place's, none in Cozy mode", () => {
  S.cozy = false
  S.nowMs = NOON
  S.route = { index: 3, day: '2026-11-02' }
  expect(wildPool(() => 0)).toEqual(['caterpie', 'weedle', 'pikachu'])
  expect(wildPool(() => 0, { caterpie: { caught: 1 }, weedle: { caught: 1 } })).toEqual(['caterpie', 'metapod', 'weedle', 'kakuna', 'pikachu'])
  expect(wildPool(() => 0.9)).toEqual(wildWith(WILD, {}))
  S.cozy = true
  expect(wildPool(() => 0)).toEqual(wildWith(WILD, {}))
  S.cozy = false
  S.route = null
  expect(wildPool(() => 0)).toEqual(wildWith(WILD, {}))
})

test("today's place tells which of its mons aren't caught yet, and the map marks it", () => {
  S.cozy = false
  S.nowMs = NOON
  S.route = { index: 3, day: '2026-11-02' }
  const dex = { caterpie: { seen: 1, caught: 1 }, metapod: { seen: 1, caught: 1 }, weedle: { seen: 1 } }
  expect(placeLine(dex)).toBe('Today: 🌲 Viridian Forest. Not caught here yet: Weedle, Kakuna, and Pikachu.')
  const svg = mapSvg(dex, { today: 3 })
  expect(svg).toContain('Viridian Forest')
  expect(svg).toContain("Diglett&#39;s Cave")
  expect(svg.match(/stroke="#ff6a6a"/g)).toHaveLength(1)
  // Every road joins two places of the routes, and every place is on one
  const names = ROUTES.map((p) => p.name)
  expect(ROADS.flat().every((name) => names.includes(name))).toBe(true)
  expect(names.every((name) => ROADS.flat().includes(name))).toBe(true)
  expect(svg.match(/<line /g)).toHaveLength(KANTO_ROADS.length)
  // A new day shows the next place already, before its first turn moves you on
  S.nowMs = new Date(2026, 10, 3, 9).getTime()
  expect(placeLine(dex)).toMatch(/^Today: 🌿 Route 3\./)
  // Only the mons that come in the wild count: Cerulean Cave's evolved forms are left out
  S.route = { index: 24, day: '2026-11-03' }
  expect(placeLine({})).toBe('Today: 🔮 Cerulean Cave. Not caught here yet: Kadabra, Golbat, and Chansey.')
  S.route = null
  expect(placeLine(dex)).toBe('Your journey starts at Route 1 with your next turn of work.')
})

test("a place's scenery is made once for a band's size, grass at the ground and a cave's rocks at its roof", () => {
  const grass = sceneryStamp({ kind: 'grass' }, 12, 48, 16)
  expect(sceneryStamp({ kind: 'grass' }, 12, 48, 16)).toBe(grass)
  // The margin left of the strip has scenery too
  expect(grass.x).toBe(-12)
  expect(grass.rows).toHaveLength(16)
  expect(grass.rows.every((row) => row.length === 60)).toBe(true)
  expect(grass.rows.slice(0, 14).every((row) => /^\.+$/.test(row))).toBe(true)
  expect(grass.rows[15]).toContain('g')
  const cave = sceneryStamp({ kind: 'cave' }, 12, 48, 16)
  expect(cave.rows[0]).toContain('r')
  expect(cave.rows[15]).toContain('r')
})

test('the first turn of a new day moves you on, told once, and the band shows the place', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const toasts = toastsOf(on)
  const saved: Record<string, any> = { mon: 'haunter', wander: false, journal: [], stats: { haunter: { xp: xpAt(30), food: FULL, happiness: FULL } } }
  const { clock, blits } = await startedWith($, on, saved, new Date(2026, 10, 1, 23, 58).getTime())
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  await $.turn.complete(ANSWERED)
  expect(saved.route).toEqual({ index: 0, day: '2026-11-01' })
  await $.turn.complete(ANSWERED)
  await clock.advance(3 * 60 * 1000)
  await $.turn.complete(ANSWERED)
  expect(saved.route).toEqual({ index: 1, day: '2026-11-02' })
  // Each place worked a day at counts toward the Kanto Tour
  expect(saved.tour).toEqual([0, 1])
  expect(toasts.filter((t) => t.includes(' Today you work by '))).toEqual([
    '🌿 Today you work by Route 1, and its wild Pokémon turn up more often.',
    '🌿 Today you work by Route 22, and its wild Pokémon turn up more often.',
  ])
  await clock.advance(1000)
  expect(paints(blits.at(-1), GRASS)).toBe(true)
  expect(await run($, 'map')).toContain('▶ 2.  Route 22          0/7    🌿')
})

test('Cozy mode stays where it is, with no scenery and no map', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = { mon: 'haunter', mode: 'cozy', wander: false, journal: [], route: { index: 4, day: '2026-10-01' }, stats: { haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true } } }
  const { clock, blits } = await startedWith($, on, saved, NOON)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  await $.turn.complete(ANSWERED)
  await clock.advance(1000)
  expect(saved.route).toEqual({ index: 4, day: '2026-10-01' })
  expect(paints(blits.at(-1), GRASS)).toBe(false)
  expect(await run($, 'map')).toBe('Routes and the map are set aside in Cozy mode. /pokemon mode trainer brings them back as they were.')
})

test("the map rings the next day's place faintly beside today's, the journey going round Kanto", () => {
  const dashed = (svg: string) => svg.match(/stroke-dasharray="0.9 0.7"/g)?.length ?? 0
  expect(dashed(mapSvg({}, { today: 0, next: 1 }))).toBe(1)
  expect(dashed(mapSvg({}, { today: 0 }))).toBe(0)
  Object.assign(S, { cozy: false, nowMs: 0, route: { index: ROUTES.length - 1, day: '1970-01-01' } })
  expect(nextPlaceIndex()).toBe(0)
  S.route = null
  expect(nextPlaceIndex()).toBe(-1)
})

test("a place's card tells its mons, caught ticked and seen named, and when the journey comes, the place ringed on the map", () => {
  Object.assign(S, { cozy: false, nowMs: 0, errands: {}, route: { index: 0, day: '1970-01-01' } })
  const dex = { pidgey: { seen: 1, caught: 1 }, rattata: { seen: 1 } }
  expect(placeDetails(0, dex)).toEqual({ title: ROUTES[0].icon + ' Route 1 · 1/2 caught', caught: 'Caught: Pidgey', missing: 'Missing: Rattata', complete: false, notes: ['The journey is here today.'] })
  expect(placeDetails(1, {}).caught).toBe('Caught: none yet')
  expect(placeDetails(1, {}).missing).toBe('Missing: ' + ROUTES[1].mons.map(() => '???').join(', '))
  expect(placeDetails(0, { pidgey: { caught: 1 }, rattata: { caught: 1 } }).missing).toBe('Every mon of it caught ✓')
  expect(placeDetails(1, {}).notes).toEqual(['The journey comes here the next day of work.'])
  expect(placeDetails(5, {}).notes[0]).toBe('The journey comes here in 5 days of work.')
  // The place picked is ringed in white on the map
  expect(mapSvg(dex, { today: 0, picked: 3 })).toContain('stroke="#ffffff"')
  expect(mapSvg(dex, { today: 0 })).not.toContain('stroke="#ffffff"')
  S.route = null
})

test('the map keeps places not worked at yet under fog, their names hidden and the roads between them faint, today\'s clear', () => {
  const known = (i: number) => i === 0
  const svg = mapSvg({}, { today: 3, known })
  // Pallet Town worked at and Viridian Forest today's are named; the rest are under fog
  expect(svg).toContain(ROUTES[0].name)
  expect(svg).toContain(ROUTES[3].name)
  expect(svg).not.toContain(ROUTES[5].name.replace(/'/g, '&#39;'))
  expect(svg.match(/>\?\?\?</g)).toHaveLength(KANTO_COUNT - 2)
  expect(svg.match(/fill="#9a9ab0" opacity="0.45"/g)).toHaveLength(KANTO_COUNT - 2)
  const clearName = (name: string) => [0, 3].includes(ROUTES.findIndex((p) => p.name === name))
  expect(svg.match(/<line [^>]*opacity="0.3"/g)).toHaveLength(KANTO_ROADS.filter(([a, b]) => !clearName(a) && !clearName(b)).length)
  // Every place worked at, no fog is left
  expect(mapSvg({}, { today: 3 })).not.toContain('???')
})

test("a place under fog is unnamed under the pointer too", () => {
  const spots = mapSpots((i: number) => i === 0)
  expect(spots[0].name).toBe(ROUTES[0].icon + ' ' + ROUTES[0].name)
  expect(spots.slice(1).every((spot) => spot.name === '???')).toBe(true)
})

test("a place under fog keeps its name and mons off its card, telling only when the journey comes there", () => {
  Object.assign(S, { cozy: false, nowMs: 0, errands: {}, route: { index: 0, day: '1970-01-01' } })
  expect(foggedDetails(5)).toEqual({ title: '???', caught: 'Under fog: not worked at yet.', missing: 'Work a day there to see what lives there.', complete: false, notes: ['The journey comes here in 5 days of work.'] })
  expect(foggedDetails(1).notes).toEqual(['The journey comes here the next day of work.'])
})
