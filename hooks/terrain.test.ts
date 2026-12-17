import { test, expect } from '../tests/kit.ts'
import './register.js'
import { S } from './state.js'
import { DEX } from './dex.js'
import { MONS } from './sprites.js'
import { SPRITES } from './frames.js'
import { BIOMES, biomeOfKind, earnedTerrain, FRESH_BIOMES, keptKinds, kindsOf, sizePool, sizesOf, stepsAt, terrainFrom, terrainNow } from './terrain.js'
import { placeBiomes, readRanchProgress, registerRanch } from './play/ranch.js'
import { ranchNow, spotFor, standable } from './ranch.js'
import { FIRST_SEED, freshPlaced, grewOnRanch, roomToGrow, stepsRoom, layoutOf, terrainOvals, zoneAt, zoneOf } from './ranchlayout.js'
import { decorOf, groundFrame } from './ranchmeadow.js'
import { changeSize, setSizesMode, setTerrain, terrainGrew } from './play/ranch.js'
import { pressButton } from './play/buttons.js'
import { flushToasts } from './play/toasts.js'
import { pointsFor } from './ranchlevel.js'

// The Ranch's terrain, grown from the kinds the Pokédex has caught

const seeded = (seed = 1) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
function fresh(extra: Record<string, unknown> = {}) {
  Object.assign(S, { stats: Object.fromEntries(MONS.slice(0, 20).map((name) => [name, { xp: 125, caught: true }])), mon: MONS[40], buddies: [], ranch: null, tick: 0, ranchSeed: FIRST_SEED, ranchPoints: pointsFor(3), ranchKinds: [], ranchKept: null, ranchHidden: [], caughtKinds: [], ranchBiomes: [...FRESH_BIOMES], ranchWaiting: [], cozy: false, showAll: true, trainerMode: false, ...extra })
}
function store(initial: Record<string, unknown> = {}) {
  const data = new Map(Object.entries(structuredClone(initial)))
  const toasts: string[] = []
  const $ = {
    store: {
      get: async (key: string) => (data.has(key) ? structuredClone(data.get(key)) : null),
      set: async (key: string, value: unknown) => void data.set(key, structuredClone(value)),
      delete: async (key: string) => void data.delete(key),
      keys: async () => [...data.keys()],
    },
    clock: { now: async () => S.nowMs, after: () => ({ cancel() {} }), every() {} },
    ui: { invalidate() {}, toast: async (text: unknown) => void toasts.push(String(text)), log() {} },
    state: { set: async () => {}, get: async () => null },
    session: { id: async () => 'me', usage: async () => ({ context: { percent: 0 } }), surfaces: async () => [] },
    log: { error() {}, warn() {}, info() {} },
  }
  return { $, data, toasts }
}
const overlap = (a: any, b: any) => ((a.cx - b.cx) / (a.rx * 1.3 + b.rx * 1.3)) ** 2 + ((a.cy - b.cy) / (a.ry * 1.3 + b.ry * 1.3)) ** 2 < 0.5

test('each kind lives in one biome, the first that holds it of those on the Ranch, the meadow the rest', () => {
  // Lapras is an Ice type of the sea: in the snow while it's there, on the beach without it, else at the pond
  expect(biomeOfKind('lapras')).toBe('snow')
  expect(biomeOfKind('lapras', ['beach'])).toBe('beach')
  expect(biomeOfKind('lapras', [])).toBe('pond')
  // Flareon is a Fire type of the city
  expect(biomeOfKind('flareon')).toBe('volcano')
  expect(biomeOfKind('flareon', ['city'])).toBe('city')
  expect(biomeOfKind('flareon', [])).toBe('meadow')
  expect(biomeOfKind('caterpie')).toBe('forest')
  const meadowKind = DEX.find((key) => !BIOMES.some((b) => kindsOf(b.key).includes(key)))!
  expect(biomeOfKind(meadowKind)).toBe('meadow')
  // Each kind counts toward one biome alone
  const counted = BIOMES.flatMap((b) => kindsOf(b.key))
  expect(new Set(counted).size).toBe(counted.length)
  expect(counted.every((key) => DEX.includes(key))).toBe(true)
  // Snow's five: it comes at two, and grows at three and four, its last step never waiting on Articuno
  expect(kindsOf('snow')).toHaveLength(5)
  expect(stepsAt('snow')).toEqual([2, 3, 4])
  expect(stepsAt('forest')).toEqual([Math.ceil(kindsOf('forest').length * 0.5), Math.ceil(kindsOf('forest').length * 0.85)])
})

test('the kinds caught bring the biomes and grow them; one is set back or turned off for every session', async () => {
  fresh({ caughtKinds: ['jynx', 'lapras', 'cloyster', ...kindsOf('forest')] })
  expect(earnedTerrain(S.caughtKinds).snow).toEqual({ n: 3, total: 5, steps: 2 })
  expect(terrainNow()).toEqual({ forest: 2, rocks: 0, pond: 0, snow: 1 })
  const { $, data } = store()
  await setTerrain($, 'snow', 'off')
  await setTerrain($, 'forest', 'start')
  expect(data.get('ranchHidden')).toEqual(['snow', 'grown:forest'])
  expect(terrainNow()).toEqual({ forest: 0, rocks: 0, pond: 0 })
  await setTerrain($, 'snow', 'grown')
  await setTerrain($, 'forest', 'grown')
  expect(data.get('ranchHidden')).toEqual([])
  expect(terrainNow()).toEqual({ forest: 2, rocks: 0, pond: 0, snow: 1 })
})

test('on layout after layout, the zones start clear of each other, keep clear of the path, grown or not, may grow over each other, and a biome coming or growing moves nothing else', () => {
  for (const seed of [FIRST_SEED, 2, 3, 5, 7, 11, 19, 29, 41, 53]) {
    fresh({ ranchSeed: seed })
    const start = terrainOvals()
    for (const key of Object.keys(start)) for (const other of Object.keys(start)) if (key !== other) expect(overlap(start[key], start[other])).toBe(false)
    S.caughtKinds = [...DEX]
    const all = terrainOvals()
    // Each where it was, the first three no smaller, every new one with a place on the ranch come
    for (const key of ['forest', 'rocks', 'pond']) {
      expect([all[key].cx, all[key].cy]).toEqual([start[key].cx, start[key].cy])
      expect(all[key].rx).toBeGreaterThanOrEqual(start[key].rx)
    }
    expect(FRESH_BIOMES.filter((key) => key in all)).toEqual(freshPlaced())
    // The beach a bay by the bottom edge, grown or not, the rest wherever there's room
    for (const oval of [start.beach, all.beach].filter(Boolean)) expect(oval.cy + oval.ry).toBeGreaterThanOrEqual(1)
    // Snow turned off: the forest just as big as with it
    S.ranchHidden = ['snow']
    const without = terrainOvals()
    expect(without.snow).toBeUndefined()
    expect(without.forest).toEqual(all.forest)
    // The path straight down clear of every zone
    const layout = layoutOf(seed)
    if (layout.bend === 0) for (const oval of Object.values(all) as any[]) expect(Math.abs(oval.cx - 0.47)).toBeGreaterThan(oval.rx)
  }
})

test("a mon of a biome come lives there, the beach's own may stand in its sea, and the rest keep out of it", () => {
  const seed = [3, 5, 7, 11, 19].find((s) => {
    fresh({ ranchSeed: s })
    return freshPlaced().includes('beach') && freshPlaced().includes('snow')
  })!
  fresh({ ranchSeed: seed, stats: { lapras: { xp: 125, caught: true }, staryu: { xp: 125, caught: true }, pidgey: { xp: 125, caught: true } }, mon: 'charmander' })
  expect(zoneOf('lapras')).toBe('pond')
  S.caughtKinds = [...DEX]
  expect(zoneOf('lapras')).toBe('snow')
  expect(zoneOf('staryu')).toBe('beach')
  ranchNow(0, { width: 200, height: 140 }, seeded(4))
  const { inPond } = decorOf(200, 140)
  const snow = terrainOvals().snow
  const random = seeded(9)
  for (let k = 0; k < 40; k++) {
    const spot = spotFor('lapras', random)
    expect(Math.hypot(spot.x / 200 - snow.cx, spot.y / 140 - snow.cy)).toBeLessThan(snow.rx * 3 + 0.1)
    const pidgey = spotFor('pidgey', random)
    expect([0, SPRITES.pidgey.width / 2, SPRITES.pidgey.width].every((dx) => inPond(pidgey.x + dx, pidgey.y) > 1.1)).toBe(true)
  }
  // The beach's sea, by the bottom edge, counts as water, for its own to stand in
  const beach = terrainOvals().beach
  expect(inPond(beach.cx * 200, 139)).toBeLessThan(1)
})

test('a catch that brings a biome or grows one is told once, in a toast and the Journal; none for one turned off, or with the Ranch shut', async () => {
  fresh({ showAll: true, caughtCount: 30 })
  // Every new biome placed already, as the levels gave them places
  const { $, toasts, data } = store({ ranchBiomes: [...FRESH_BIOMES] })
  const before = [...MONS.filter((key) => !kindsOf('snow').includes(key)).slice(0, 30), 'jynx']
  // Its coming is told as the Ranch's levels give it a place, not by the catch
  await terrainGrew($, before, [...before, 'lapras'], true)
  flushToasts($)
  expect(toasts.join().toLowerCase()).not.toContain('snow')
  // Grown once there, told, on a layout with room for it to grow
  const two = [...before, 'lapras']
  const all = [...before, ...kindsOf('snow')]
  S.ranchSeed = Array.from({ length: 60 }, (_, k) => k + 1).find((seed) => ((S.ranchSeed = seed), grewOnRanch('snow', two, all)))!
  await terrainGrew($, two, all, true)
  flushToasts($)
  expect(toasts.join()).toContain('❄️ The snow on the Ranch spread, with 5 of its 5 kinds caught')
  for (let k = 0; k < 20; k++) await new Promise((done) => setTimeout(done, 0))
  expect(JSON.stringify(data.get('journal'))).toContain('The snow on the Ranch spread')
  toasts.length = 0
  // Given no place yet, its growth isn't told
  S.ranchBiomes = []
  await terrainGrew($, two, all, true)
  flushToasts($)
  expect(toasts.join()).not.toContain('snow')
  S.ranchBiomes = [...FRESH_BIOMES]
  S.ranchSeed = FIRST_SEED
  toasts.length = 0
  S.ranchHidden = ['snow']
  await terrainGrew($, [...before, 'lapras'], [...before, 'lapras', 'cloyster'], true)
  flushToasts($)
  expect(toasts).toEqual([])
  // Shut, as in Trainer mode short of its species, nothing is told
  Object.assign(S, { ranchHidden: [], showAll: false, trainerMode: true, trainerLevel: 1, caughtCount: 3 })
  await terrainGrew($, [...before, 'lapras'], [...before, 'lapras', 'cloyster'], true)
  flushToasts($)
  expect(toasts).toEqual([])
})

test("how far one biome grows never hangs on another, and a biome coming moves none of the meadow's things outside it", () => {
  // Each grown in full alone, the rest stay as they start, over many layouts
  for (let seed = 1; seed <= 40; seed++) {
    fresh({ ranchSeed: seed, caughtKinds: [] })
    const plain = terrainOvals()
    for (const key of ['forest', 'rocks', 'pond']) {
      S.caughtKinds = [...kindsOf(key)]
      const grown = terrainOvals()
      for (const other of Object.keys(plain)) if (other !== key) expect(grown[other]).toEqual(plain[other])
      // And as big with any other grown too
      for (const other of ['forest', 'rocks', 'pond'].filter((k) => k !== key)) {
        S.caughtKinds = [...kindsOf(key), ...kindsOf(other)]
        expect(terrainOvals()[key]).toEqual(grown[key])
      }
    }
  }
  for (const seed of [FIRST_SEED, 3, 11, 29, 41]) {
    fresh({ ranchSeed: seed, ranchPoints: pointsFor(10) })
    const startKinds = [...kindsOf('forest').slice(0, 1)]
    S.caughtKinds = startKinds
    const before = terrainOvals()
    const levelBefore = Object.fromEntries([...decorOf(200, 140).tall, ...decorOf(200, 140).flat].filter((p: any) => p.brought).map((p: any) => [p.brought, [p.left, p.top]]))
    // The forest grown in full, and snow come
    S.caughtKinds = [...kindsOf('forest'), ...kindsOf('snow')]
    const after = terrainOvals()
    for (const key of ['rocks', 'pond']) expect(after[key]).toEqual(before[key])
    const levelAfter = Object.fromEntries([...decorOf(200, 140).tall, ...decorOf(200, 140).flat].filter((p: any) => p.brought).map((p: any) => [p.brought, [p.left, p.top]]))
    expect(levelAfter).toEqual(levelBefore)
    // Snow set off leaves every other oval as it was
    S.ranchHidden = ['snow']
    const without = terrainOvals()
    for (const key of Object.keys(without)) expect(without[key]).toEqual(after[key])
  }
})

test("the pond's mons keep to the pond and the beach's to the sea, neither wading into the other's water", () => {
  const seed = [FIRST_SEED, 3, 11, 29, 41].find((s) => {
    fresh({ ranchSeed: s })
    return freshPlaced().includes('beach')
  })!
  fresh({ ranchSeed: seed, caughtKinds: [...DEX], stats: { psyduck: { xp: 125, caught: true }, staryu: { xp: 125, caught: true } }, mon: 'charmander' })
  ranchNow(0, { width: 200, height: 140 }, seeded(4))
  const { waters } = decorOf(200, 140) as any
  const [lake, sea] = [waters.find((w: any) => w.zone === 'pond'), waters.find((w: any) => w.zone === 'beach')]
  const random = seeded(12)
  for (let k = 0; k < 60; k++) {
    const duck = spotFor('psyduck', random)
    expect([0, SPRITES.psyduck.width / 2, SPRITES.psyduck.width].every((dx) => sea.into(duck.x + dx, duck.y) > 1.1)).toBe(true)
    const star = spotFor('staryu', random)
    expect([0, SPRITES.staryu.width / 2, SPRITES.staryu.width].every((dx) => lake.into(star.x + dx, star.y) > 1.1)).toBe(true)
  }
  // Neither may stand in the other's water: a spot in the sea is the beach's mons' alone
  const beach = terrainOvals().beach
  const inSea = { x: Math.round(beach.cx * 200 - SPRITES.staryu.width / 2), y: 139 }
  expect(standable('staryu', inSea)).toBe(true)
  expect(standable('psyduck', { x: Math.round(beach.cx * 200 - SPRITES.psyduck.width / 2), y: 139 })).toBe(false)
  // The sea no wider than the beach where it meets the edge, on every layout with a beach
  for (const s of [FIRST_SEED, 3, 11, 29, 41, 53]) {
    fresh({ ranchSeed: s, caughtKinds: [...DEX] })
    const bay = terrainOvals().beach
    if (!bay) continue
    const water = (decorOf(200, 140) as any).waters.find((w: any) => w.zone === 'beach')
    const edge = bay.rx * Math.sqrt(Math.max(0, 1 - ((1 - bay.cy) / bay.ry) ** 2)) * 200
    for (let x = 0; x < 200; x++) if (water.into(x, 139) < 1) expect(Math.abs(x - bay.cx * 200)).toBeLessThanOrEqual(edge * 0.96 + 1)
  }
})

test('the terrain changing sends the mons out to their zones anew', () => {
  fresh({ stats: { lapras: { xp: 125, caught: true }, pidgey: { xp: 125, caught: true } }, mon: 'charmander' })
  ranchNow(0, { width: 200, height: 140 }, seeded(4))
  for (const r of S.ranch.residents) Object.assign(r, { mood: 'stand', target: null, until: 1e9 })
  S.caughtKinds = [...DEX]
  ranchNow(0, { width: 200, height: 140 }, seeded(5))
  for (const r of S.ranch.residents) expect(r.mood === 'walk' && r.target !== null).toBe(true)
})

test("a new biome not grown yet is on or off, on setting nothing back; nothing is told before the ranch's layout is known", async () => {
  fresh({ caughtKinds: ['jynx', 'lapras'] })
  const { $, data, toasts } = store()
  await setTerrain($, 'snow', 'off')
  await setTerrain($, 'snow', 'on')
  expect(data.get('ranchHidden')).toEqual([])
  S.caughtKinds = ['jynx', 'lapras', 'cloyster']
  expect(terrainNow().snow).toBe(1)
  // The layout not picked yet, as before the Ranch was first drawn, how any biome stands isn't known:
  // nothing told; once it is, the forest grown is
  Object.assign(S, { ranchSeed: null, caughtCount: 30 })
  const before = MONS.filter((key) => !kindsOf('snow').includes(key) && !kindsOf('forest').includes(key)).slice(0, 30)
  await terrainGrew($, [...before, 'jynx'], [...before, 'jynx', 'lapras', ...kindsOf('forest')], true)
  flushToasts($)
  expect(toasts).toEqual([])
  S.ranchSeed = FIRST_SEED
  await terrainGrew($, [...before, 'jynx'], [...before, 'jynx', ...kindsOf('forest')], true)
  flushToasts($)
  expect(toasts.join()).toContain('The forest on the Ranch grew')
})

test("the kinds caught read again the same keep their list, so nothing made from it is made anew and no mon is sent off for it", () => {
  fresh({ stats: { pidgey: { xp: 125, caught: true }, rattata: { xp: 125, caught: true } }, mon: 'charmander', caughtKinds: ['pidgey', 'rattata'] })
  const kinds = S.caughtKinds
  expect(keptKinds(kinds, { pidgey: { caught: 1 }, rattata: { caught: 2 }, spearow: { seen: 3 } })).toBe(kinds)
  expect(keptKinds(kinds, null)).toBe(kinds)
  expect(keptKinds(kinds, { pidgey: { caught: 1 } })).toEqual(['pidgey'])
  ranchNow(0, { width: 200, height: 140 }, seeded(4))
  for (const r of S.ranch.residents) Object.assign(r, { mood: 'nap', target: null, until: 1e9, berry: true })
  // A sync's new array of the same kinds sends no one off
  S.caughtKinds = [...kinds]
  ranchNow(0, { width: 200, height: 140 }, seeded(5))
  expect(S.ranch.residents.every((r: any) => r.mood === 'nap')).toBe(true)
  // A real change does, a berry it was after let go
  S.caughtKinds = [...DEX]
  ranchNow(0, { width: 200, height: 140 }, seeded(6))
  expect(S.ranch.residents.every((r: any) => r.mood === 'walk' && r.berry === false)).toBe(true)
})

test("the first layout's pond grows too, its water whole on the meadow", () => {
  fresh({ ranchSeed: FIRST_SEED, caughtKinds: [] })
  const start = terrainOvals().pond
  S.caughtKinds = [...kindsOf('pond')]
  const grown = terrainOvals().pond
  expect(grown.rx).toBeGreaterThan(start.rx)
  expect(grown.cx + grown.rx * 0.7).toBeLessThanOrEqual(1)
  expect(grown.cy + grown.ry * 0.7).toBeLessThanOrEqual(1)
})

test("the Ranch's Lv. 3, 5, 7, and 9 each give a new biome a place, the one earned first taking it, off as it comes, told, and kept in order", async () => {
  const dex: Record<string, unknown> = {}
  // Snow earned first, then the beach
  for (const [k, key] of kindsOf('snow').slice(0, 2).entries()) dex[key] = { caught: 100 + k }
  for (const [k, key] of kindsOf('beach').slice(0, stepsAt('beach')[0]).entries()) dex[key] = { caught: 500 + k }
  const caught = Object.keys(dex)
  fresh({ caughtKinds: caught, ranchBiomes: [], ranchPoints: pointsFor(2), ranchSeed: FIRST_SEED })
  const { $, data, toasts } = store({ dex })
  // Below Lv. 3: none
  await placeBiomes($)
  expect(S.ranchBiomes).toEqual([])
  expect(terrainNow().snow).toBeUndefined()
  // Lv. 3: snow, off
  S.ranchPoints = pointsFor(3)
  await placeBiomes($)
  expect(data.get('ranchBiomes')).toEqual(['snow'])
  expect(data.get('ranchHidden')).toContain('snow')
  flushToasts($)
  expect(toasts.join()).toContain('A new biome can come to the Ranch: ❄️ Snow. It starts off; turn it on in 🧺 Extras.')
  expect(terrainNow().snow).toBeUndefined()
  // Turned on, it stands
  S.ranchHidden = []
  data.set('ranchHidden', [])
  expect(terrainNow().snow).toBe(0)
  // Lv. 5: the beach, after it
  S.ranchPoints = pointsFor(5)
  await placeBiomes($)
  expect(data.get('ranchBiomes')).toEqual(['snow', 'beach'])
  expect(S.ranchHidden).toContain('beach')
  expect(S.ranchHidden).not.toContain('snow')
  // Another session's list read, the order kept
  fresh({ ranchBiomes: [], ranchSeed: null })
  await readRanchProgress(store({ ranchBiomes: ['beach', 'snow'], ranchProgress: { points: pointsFor(5), kinds: [] } }).$)
  expect(S.ranchBiomes).toEqual(['beach', 'snow'])
})

test("a save from before biomes waited for the Ranch's levels has them come anew as its level allows, off", async () => {
  const dex: Record<string, unknown> = {}
  for (const biome of ['snow', 'beach', 'city']) for (const [k, key] of kindsOf(biome).slice(0, stepsAt(biome)[0]).entries()) dex[key] = { caught: 100 * (biome.length) + k }
  fresh({ caughtKinds: Object.keys(dex), ranchBiomes: [...FRESH_BIOMES], ranchPoints: pointsFor(4), ranchSeed: FIRST_SEED, ranchHidden: [] })
  const { $, data } = store({ dex })
  await placeBiomes($)
  // Lv. 4 holds one place: one biome, off; the rest wait
  expect(S.ranchBiomes).toHaveLength(1)
  expect(data.get('ranchHidden')).toEqual(S.ranchBiomes)
  const placed = FRESH_BIOMES.filter((key) => key in terrainNow())
  expect(placed).toEqual([])
})

test("Extras says at what Ranch level a biome earned but given no place yet comes, and how the new ones come", async () => {
  fresh({ caughtKinds: [...kindsOf('snow'), ...kindsOf('beach')], ranchBiomes: ['snow'], ranchPoints: pointsFor(3), ranchSeed: FIRST_SEED, ranchExtras: true, openTabs: new Set(['ranch']), tabsDirty: new Set(), tick: 40, paneTrees: new Map() })
  let hook: any
  registerRanch((_event: string, _match: unknown, fn: any) => (hook = fn))
  const element = (type: string) => (props: Record<string, unknown>) => ({ type, props })
  const $ = { state: { get: async () => null }, store: { get: async () => null, set: async () => {} }, ui: { resolve: () => ({ Box: element('Box'), Client: element('Client'), Svg: element('Svg'), Text: element('Text') }) } }
  const words = JSON.stringify(await hook($, { requestId: 'ranch', surface: 'desktop', props: { bodyColumns: 40, scroll: { offset: 0, bodyRows: 30 } } }))
  expect(words).toContain("New biomes get a place at the Ranch's Lv. 3, 5, 7, and 9, off at first")
  expect(words).toContain('▾ 🌷 Decorations')
  expect(words).toContain('▾ 🗺️ Biomes')
  expect(words).toContain('🔒 Comes at Ranch Lv. 5')
  expect(words).toContain('"ranch-terrain:snow ')
  expect(words).not.toContain('"ranch-terrain:beach ')
})

// Two biomes' first kinds caught, the city's before the beach's, though the beach comes first in
// the list of them, and the snow on the Ranch already
function twoWaiting() {
  const dex: Record<string, unknown> = {}
  for (const [k, key] of kindsOf('snow').slice(0, 2).entries()) dex[key] = { caught: 10 + k }
  for (const [k, key] of kindsOf('city').slice(0, stepsAt('city')[0]).entries()) dex[key] = { caught: 100 + k }
  for (const [k, key] of kindsOf('beach').slice(0, stepsAt('beach')[0]).entries()) dex[key] = { caught: 500 + k }
  return dex
}

test('the biomes waiting for a place take their turns as they were earned, and Extras says each one\'s level so', async () => {
  const dex = twoWaiting()
  fresh({ caughtKinds: Object.keys(dex), ranchBiomes: [], ranchPoints: pointsFor(3), ranchSeed: FIRST_SEED, ranchExtras: true, openTabs: new Set(['ranch']), tabsDirty: new Set(), tick: 40, paneTrees: new Map() })
  expect(freshPlaced()).toEqual(expect.arrayContaining(['snow', 'beach', 'city']))
  const { $, data } = store({ dex, ranchBiomes: ['snow'] })
  await placeBiomes($)
  expect(S.ranchWaiting).toEqual(['city', 'beach'])
  let hook: any
  registerRanch((_event: string, _match: unknown, fn: any) => (hook = fn))
  const element = (type: string) => (props: Record<string, unknown>) => ({ type, props })
  const drawing = { state: { get: async () => null }, store: { get: async () => null, set: async () => {} }, ui: { resolve: () => ({ Box: element('Box'), Client: element('Client'), Svg: element('Svg'), Text: element('Text') }) } }
  const words = JSON.stringify(await hook(drawing, { requestId: 'ranch', surface: 'desktop', props: { bodyColumns: 40, scroll: { offset: 0, bodyRows: 30 } } }))
  expect(words).toContain('"🏙️ City","bold":true,"color":"' + groundFrame('city') + '"},{"text":"🔒 Comes at Ranch Lv. 5"')
  expect(words).toContain('"🌊 Beach","bold":true,"color":"' + groundFrame('beach') + '"},{"text":"🔒 Comes at Ranch Lv. 7"')
  // Lv. 5 places the city, as said
  S.ranchPoints = pointsFor(5)
  await placeBiomes($)
  expect(data.get('ranchBiomes')).toEqual(['snow', 'city'])
  expect(S.ranchWaiting).toEqual(['beach'])
})

test('a new biome is told once across the sessions placing it at once, and put away before it is placed, so it is never drawn on', async () => {
  const dex = twoWaiting()
  fresh({ caughtKinds: Object.keys(dex), ranchBiomes: [], ranchPoints: pointsFor(3), ranchSeed: FIRST_SEED })
  const { $, data, toasts } = store({ dex })
  // Toasts other tests left waiting gone first
  flushToasts($)
  toasts.length = 0
  // Another session claims the telling between this one's claim and its read back
  const set = $.store.set
  const placedAsHidden: unknown[] = []
  $.store.set = async (key: string, value: unknown) => {
    if (key === 'ranchHidden') placedAsHidden.push([...S.ranchBiomes])
    await set(key, value)
    if (key === 'ranchBiomesTold') await set(key, { value: (value as any).value, by: 'other' })
  }
  await placeBiomes($)
  expect(placedAsHidden).toEqual([[]])
  expect(data.get('ranchBiomes')).toEqual(['snow'])
  expect(S.ranchBiomes).toEqual(['snow'])
  expect(data.get('ranchHidden')).toContain('snow')
  flushToasts($)
  expect(toasts.join()).not.toContain('A new biome can come')
  expect(data.get('journal')).toBeUndefined()
  // A restore begun before it was put away: nothing placed, so nothing stands on unasked
  fresh({ caughtKinds: Object.keys(dex), ranchBiomes: [], ranchPoints: pointsFor(3), ranchSeed: FIRST_SEED })
  const later = store({ dex })
  const get = later.$.store.get
  let checks = 0
  later.$.store.get = async (key: string) => (key === 'restoredAt' ? (checks++ === 0 ? null : { restoring: S.nowMs }) : get(key))
  await placeBiomes(later.$)
  expect(later.data.get('ranchBiomes')).toBeUndefined()
  expect(S.ranchBiomes).toEqual([])
  flushToasts(later.$)
  expect(later.toasts.join()).not.toContain('A new biome can come')
})

test("Extras offers a zone's sizes only where its room on the layout lets it grow", async () => {
  const forest = kindsOf('forest')
  const seed = Array.from({ length: 80 }, (_, k) => k + 1).find((k) => ((S.ranchSeed = k), !roomToGrow('forest')))!
  const roomy = Array.from({ length: 80 }, (_, k) => k + 1).find((k) => ((S.ranchSeed = k), roomToGrow('forest')))!
  expect(seed).toBeDefined()
  expect(roomy).toBeDefined()
  let hook: any
  registerRanch((_event: string, _match: unknown, fn: any) => (hook = fn))
  const element = (type: string) => (props: Record<string, unknown>) => ({ type, props })
  const $ = { state: { get: async () => null }, store: { get: async () => null, set: async () => {} }, ui: { resolve: () => ({ Box: element('Box'), Client: element('Client'), Svg: element('Svg'), Text: element('Text') }) } }
  const draw = async (ranchSeed: number, tick: number) => {
    fresh({ caughtKinds: [...forest], ranchBiomes: [], ranchSeed, ranchExtras: true, openTabs: new Set(['ranch']), tabsDirty: new Set(), tick, paneTrees: new Map() })
    return JSON.stringify(await hook($, { requestId: 'ranch', surface: 'desktop', props: { bodyColumns: 40, scroll: { offset: 0, bodyRows: 30 } } }))
  }
  expect(await draw(seed, 40)).not.toContain('ranch-terrain:forest ')
  expect(await draw(roomy, 80)).toContain('ranch-terrain:forest ')
})

test("a zone's sizes are offered only where its room lets it grow half a step at least, so the choice shows", () => {
  for (let seed = 1; seed <= 80; seed++) {
    fresh({ ranchSeed: seed, caughtKinds: [] })
    const start = terrainOvals().forest.rx
    S.caughtKinds = [...kindsOf('forest')]
    const grown = terrainOvals().forest.rx
    expect(grown / start >= 1.075 - 1e-9).toBe(roomToGrow('forest'))
  }
})

test("the steps the biomes grew make a pool, and sizes set by hand give each its steps in turn, no more than the pool holds", () => {
  const caught = [...kindsOf('forest'), ...kindsOf('pond').slice(0, stepsAt('pond')[0])]
  const hidden: string[] = []
  // The forest two steps, the pond one, the rocks none: three to share
  expect(sizePool(caught, [])).toBe(3)
  expect(terrainFrom(caught, hidden, [], { rocks: 2, forest: 2 })).toEqual({ pond: 0, rocks: 2, forest: 1 })
  // Given less, the rest free; a start size flag means nothing by hand
  expect(terrainFrom(caught, ['grown:forest'], [], { forest: 1 })).toEqual({ pond: 0, rocks: 0, forest: 1 })
  expect(terrainFrom(caught, ['grown:forest'], [])).toEqual({ pond: 1, rocks: 0, forest: 0 })
  // As saved: whole steps, none below nothing, off without points
  expect(sizesOf({ manual: true, points: { forest: 1.7, rocks: -3, pond: 'x' } })).toEqual({ manual: true, points: { snow: 0, volcano: 0, beach: 0, city: 0, pond: 0, rocks: 0, forest: 1 } })
  expect(sizesOf({ manual: true })).toEqual({ manual: false, points: null })
  expect(sizesOf(null)).toEqual({ manual: false, points: null })
  // A new biome turned off frees its points, never another's: the snow's step given the rocks stays
  const withSnow = [...kindsOf('forest'), ...kindsOf('snow').slice(0, stepsAt('snow')[1])]
  const hand = { snow: 0, rocks: 1, forest: 2 }
  expect(terrainFrom(withSnow, [], ['snow'], hand)).toEqual({ snow: 0, pond: 0, rocks: 1, forest: 2 })
  expect(terrainFrom(withSnow, ['snow'], ['snow'], hand)).toEqual({ pond: 0, rocks: 1, forest: 2 })
  // More given than the pool holds, the one given the most gives a step back first
  expect(terrainFrom(caught, hidden, [], { pond: 2, rocks: 1, forest: 0 })).toEqual({ pond: 2, rocks: 1, forest: 0 })
  expect(terrainFrom(caught, hidden, [], { pond: 2, rocks: 0, forest: 2 })).toEqual({ pond: 2, rocks: 0, forest: 1 })
  expect(terrainFrom(caught, hidden, [], { pond: 2, rocks: 1, forest: 1 })).toEqual({ pond: 1, rocks: 1, forest: 1 })
  // Alike, the last of them in the biomes' order
  expect(terrainFrom(caught, hidden, [], { pond: 2, rocks: 2, forest: 0 })).toEqual({ pond: 2, rocks: 1, forest: 0 })
})

test("by hand, the Extras share the pool out with − and +, each biome as big as its room allows, and a catch brings a point rather than growing one; Cozy mode keeps the Pokédex's", async () => {
  // A layout with room for the forest's two steps and the rocks' one
  const seed = Array.from({ length: 120 }, (_, k) => k + 1).find((k) => ((S.ranchSeed = k), stepsRoom('forest') === 2 && stepsRoom('rocks') >= 1))!
  expect(seed).toBeDefined()
  const caught = [...kindsOf('forest')]
  fresh({ ranchSeed: seed, caughtKinds: caught, ranchBiomes: [], ranchHidden: [], ranchSizes: { manual: false, points: null }, ranchExtras: true, openTabs: new Set(['ranch']), tabsDirty: new Set(), tick: 40, paneTrees: new Map(), cozy: false })
  const { $, data, toasts } = store({})
  let hook: any
  registerRanch((_event: string, _match: unknown, fn: any) => (hook = fn))
  const element = (type: string) => (props: Record<string, unknown>) => ({ type, props })
  const drawing = { state: { get: async () => null }, store: { get: async () => null, set: async () => {} }, ui: { resolve: () => ({ Box: element('Box'), Client: element('Client'), Svg: element('Svg'), Text: element('Text') }) } }
  const draw = async () => {
    S.paneTrees = new Map()
    S.tick += 40
    return JSON.stringify(await hook(drawing, { requestId: 'ranch', surface: 'desktop', props: { bodyColumns: 40, scroll: { offset: 0, bodyRows: 30 } } }))
  }
  expect(await draw()).toContain('"ranch-now:ranch-sizes:auto"')
  // By hand: each as big as it stood, the forest's two steps, none free
  // As the radio button's press has it
  await pressButton($, 'ranch-sizes:manual')
  expect(data.get('ranchSizes')).toMatchObject({ manual: true, points: { forest: 2, rocks: 0, pond: 0 } })
  expect(terrainNow()).toMatchObject({ forest: 2, rocks: 0 })
  let words = await draw()
  expect(words).toContain('Points to share: 0 of 2')
  expect(words).toContain('"key":"ranch-grow:forest -"')
  expect(words).not.toContain('"key":"ranch-grow:rocks +"')
  // A step from the forest to the rocks
  await pressButton($, 'ranch-grow:forest -')
  expect((await draw())).toContain('Points to share: 1 of 2')
  await changeSize($, 'rocks', 1)
  expect(terrainNow()).toMatchObject({ forest: 1, rocks: 1 })
  // None free, none more; nor below nothing
  await changeSize($, 'rocks', 1)
  await changeSize($, 'pond', -1)
  expect(data.get('ranchSizes').points).toMatchObject({ forest: 1, rocks: 1, pond: 0 })
  words = await draw()
  expect(words).toContain('Points to share: 0 of 2')
  expect(words).not.toContain('"key":"ranch-grow:rocks +"')
  // A catch that would grow the pond brings a point to share, the pond as it was
  flushToasts($)
  toasts.length = 0
  Object.assign(S, { caughtCount: 30, showAll: true })
  const more = [...caught, ...kindsOf('pond').slice(0, stepsAt('pond')[0])]
  await terrainGrew($, caught, more, true)
  S.caughtKinds = more
  flushToasts($)
  expect(toasts.join()).toContain('Your Pokédex earned the Ranch a biome point: share it out in 🧺 Extras.')
  expect(toasts.join()).not.toContain('The pond on the Ranch grew')
  expect(terrainNow().pond).toBe(0)
  expect(await draw()).toContain('Points to share: 1 of 3')
  // The forest's room holds two steps: a point free can't make it three
  await changeSize($, 'rocks', -1)
  await changeSize($, 'forest', 1)
  await changeSize($, 'forest', 1)
  expect(data.get('ranchSizes').points).toMatchObject({ forest: 2, rocks: 0 })
  // Saved past the pool, as a restore leaves, a step taken back frees a point, none coming back
  data.set('ranchSizes', { manual: true, points: { forest: 2, rocks: 2, pond: 2 } })
  S.ranchSizes = sizesOf(data.get('ranchSizes'))
  await changeSize($, 'pond', -1)
  const kept = data.get('ranchSizes').points
  expect(kept.forest + kept.rocks + kept.pond).toBe(2)
  expect(await draw()).toContain('Points to share: 1 of 3')
  data.set('ranchSizes', { manual: true, points: { forest: 2, rocks: 0, pond: 0 } })
  S.ranchSizes = sizesOf(data.get('ranchSizes'))
  // By the Pokédex again: grown by themselves, the points kept for next time
  await setSizesMode($, 'auto')
  expect(terrainNow()).toMatchObject({ forest: 2, pond: 1 })
  expect(data.get('ranchSizes')).toMatchObject({ manual: false, points: { forest: 2, rocks: 0 } })
  // Each section folds by its title, for every session, the other as it was; one opened shuts the
  // other, one section open at a time
  expect(await draw()).toContain('Flower bed')
  await pressButton($, 'ranch-fold:decor')
  expect(data.get('ranchFolded')).toEqual(['decor'])
  words = await draw()
  expect(words).toContain('▸ 🌷 Decorations')
  expect(words).not.toContain('Flower bed')
  expect(words).toContain('ranch-sizes')
  await pressButton($, 'ranch-fold:decor')
  expect(data.get('ranchFolded')).toEqual(['biomes'])
  expect(await draw()).toContain('Flower bed')
  await pressButton($, 'ranch-fold:biomes')
  expect(data.get('ranchFolded')).toEqual(['decor'])
  // Cozy mode has the Pokédex's sizes, and no choice of them, the biomes' section open
  S.ranchSizes = sizesOf({ manual: true, points: { rocks: 1 } })
  expect(await draw()).toContain('ranch-sizes')
  S.cozy = true
  expect(terrainNow()).toMatchObject({ forest: 2, rocks: 0 })
  expect(await draw()).not.toContain('ranch-sizes')
  S.cozy = false
})

test('a biome may grow over its neighbors, up to four steps by hand and two by the Pokédex, but never over the path', () => {
  const all = [...kindsOf('forest'), ...kindsOf('rocks'), ...kindsOf('pond'), ...kindsOf('snow')]
  const most = { manual: true, points: { forest: 4, rocks: 4, pond: 4, snow: 4, volcano: 0, beach: 0, city: 0 } }
  for (let seed = 1; seed <= 40; seed++) {
    fresh({ ranchSeed: seed, caughtKinds: all, ranchBiomes: freshPlaced().includes('snow') ? ['snow'] : [], ranchHidden: [], ranchSizes: { manual: false, points: null } })
    S.ranchSeed = seed
    expect(stepsRoom('forest')).toBeLessThanOrEqual(4)
    // Every zone at the most it may, by the Pokédex and by hand, the path down from the barn still
    // the meadow's
    for (const sizes of [{ manual: false, points: null }, most]) {
      S.ranchSizes = sizes
      S.caughtKinds = [...all]
      const bend = layoutOf(seed).bend
      for (let k = 0; k <= 20; k++) {
        const down = 0.05 + (k / 20) * 0.95
        expect(zoneAt(0.47 + bend * down * down, down)).toBe('meadow')
      }
    }
  }
})

for (const [how, sizes] of [['set by hand', { manual: true, points: { forest: 4, rocks: 4, pond: 4 } }], ['grown by the Pokédex', { manual: false, points: null }]] as const) test('where two biomes ' + how + ' meet, the smaller is on top', () => {
  const kinds = [...kindsOf('forest'), ...kindsOf('rocks'), ...kindsOf('pond'), ...FRESH_BIOMES.flatMap((key) => kindsOf(key))]
  const grid = Array.from({ length: 60 * 60 }, (_, k) => [((k % 60) + 0.5) / 60, (Math.floor(k / 60) + 0.5) / 60])
  let shared = 0
  for (let seed = 1; seed <= 200 && shared === 0; seed++) {
    fresh({ ranchSeed: seed, caughtKinds: kinds, ranchHidden: [], ranchSizes: sizes })
    for (const key of FRESH_BIOMES.filter((k) => freshPlaced().includes(k))) {
      S.ranchBiomes = [key]
      // Where one of the first three grown by hand lies, with the new one off
      S.ranchHidden = [key]
      S.caughtKinds = [...kinds]
      const under = grid.map(([x, y]) => zoneAt(x, y))
      S.ranchHidden = []
      S.caughtKinds = [...kinds]
      const ovals = terrainOvals()
      // The new one on, smaller: the ground they share is its own
      const meet = grid.filter(([x, y], k) => under[k] !== 'meadow' && zoneAt(x, y) === key)
      if (meet.length === 0) continue
      shared = meet.length
      const big = under[grid.indexOf(meet[0])]
      expect(ovals[key].rx * ovals[key].ry).toBeLessThan(ovals[big].rx * ovals[big].ry)
      break
    }
  }
  expect(shared).toBeGreaterThan(0)
})

test("a zone offered its sizes always has a step of room to grow by hand, so the size it stands at is kept", () => {
  const keys = ['forest', 'rocks', 'pond', ...FRESH_BIOMES]
  let offered = 0
  for (let seed = 1; seed <= 80; seed++) {
    S.ranchSeed = seed
    for (const key of keys.filter(roomToGrow)) {
      offered++
      expect(stepsRoom(key)).toBeGreaterThanOrEqual(1)
    }
  }
  expect(offered).toBeGreaterThan(0)
})
