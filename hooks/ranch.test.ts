import { test, expect } from '../tests/kit.ts'
import { cornerButton, placedButtons } from './play/buttons.js'
import { mount, startedWith } from '../tests/desktop.ts'
import { BAND, nodesOf, propsOf } from '../tests/helpers.ts'
import { INKS, stampPixel } from './art.js'
import { COLORS } from './sprites.js'
import { pointsFor, ranchPerks } from './ranchlevel.js'
import { PET_SLEEP_LINES } from './petlines.js'
import { flushToasts } from './play/toasts.js'
import { BERRY_EVERY_TICKS, BOND_TICKS, EGG_BONDS, FRIEND_TICKS, RANCH_SPECIES, RANCH_TURN_MS, nextOutOf, standable, ranchBandSvg, ranchCandidates, ranchLight, ranchNow, ranchSights, ranchSpots, ranchStamps, ranchSvg, spotFor, stepRanch } from './ranch.js'
import { FIRST_SEED, SPILL, layoutOf, ranchZones, zoneAt, zoneOf } from './ranchlayout.js'
import { barnOf, fameTeam, decorOf, decorStamps, earnedExtras, groundFrame, groundRows, groundWaiting, ranchBackSvg } from './ranchmeadow.js'
import Touch from './touch-client.js'
import { S } from './state.js'
import { stepCozyRanch } from './play/ranch.js'
import { addRanchPoints, ensureRanchSeed, findInGrass, pairEgg, petOnRanch, ranchBand, ranchPhoto, readRanchProgress, registerRanch, saveRanch, stepRanchTab, pointAtRanchButton, ranchTabMoved, setStatues, toggleRanchExtras, toggleRanchInfo, toggleRanchLevels } from './play/ranch.js'
import { todayUnfolded } from './play/guide.js'
import { loreOf } from './play/lore.js'
import { pressButton, stepClients } from './play/buttons.js'
import { DESKTOP_LINE_PX } from './constants.js'
import { birthdayCommand } from './play/spawning.js'
import { markDex } from './play/saving.js'
import { DEX } from './dex.js'
import { TICK_MS } from './constants.js'
import { FRESH_BIOMES, kindsOf } from './terrain.js'
import { SPRITES } from './frames.js'
import { JOB_WORDS } from './ranchlife.js'
import { fullDate } from './dates.js'
import { FRAME_ROWS } from './clients.js'
import { RESTORED_AT_KEY } from './storekeys.js'

const MONS = ['bulbasaur', 'charmander', 'squirtle', 'pidgey', 'rattata', 'geodude', 'psyduck', 'oddish', 'abra']
const stats = Object.fromEntries(MONS.map((name) => [name, { xp: 125, caught: true }]))
// Mons with no chore, so the Ranch goes its plain ways
const CHORELESS = Object.fromEntries(['pidgey', 'rattata', 'abra', 'meowth', 'clefairy', 'jigglypuff'].map((name) => [name, { xp: 125, caught: true }]))
// A card's lines, the chore's said last aside
const choreless = (card: string[]) => card.filter((line) => !Object.values(JOB_WORDS).includes(line))
// A seeded roll, so a run is the same every time
const seeded = (seed = 1) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646

// The ranch as most tests here have it: at Lv. 6, six mons out, a berry every minute
const TESTED_LEVEL = 6
const RANCH_SIZE = ranchPerks(TESTED_LEVEL).seats
function fresh(extra: Record<string, unknown> = {}) {
  Object.assign(S, { stats: structuredClone(stats), mon: 'pikachu', buddies: [], ranch: null, tick: 0, ranchSeed: null, ranchPoints: pointsFor(TESTED_LEVEL), ranchKinds: [], ranchKept: null, ranchLastOut: {}, ranchInfo: false, ranchDigestShown: null, ranchLooked: null, ranchDrawnAt: null, ranchMeadowAt: null, ranchLookedSaved: null, ranchRead: true, ranchStatueTeam: false, ranchTip: null, ranchLevelsOpen: false, ranchBiomes: [...FRESH_BIOMES], ranchExtras: false, ranchHidden: [], ranchSentSvg: null, ranchSentLight: null, ranchCheer: null, ranchNew: null, ranchFonder: new Map(), nowMs: NOON, ...extra })
}

test('the ranch has a few mons of the box out at once, never the one on show nor a buddy', () => {
  fresh({ mon: 'bulbasaur', buddies: [{ name: 'charmander' }] })
  const ranch = ranchNow(0, { width: 120, height: 100 }, seeded())
  expect(ranch.residents).toHaveLength(RANCH_SIZE)
  const names = ranch.residents.map((r) => r.name)
  expect(names).not.toContain('bulbasaur')
  expect(names).not.toContain('charmander')
  expect(new Set(names).size).toBe(RANCH_SIZE)
  expect(ranchCandidates()).toHaveLength(MONS.length - 2)
})

test('in its turn the mon out longest walks off to the barn, and another of the box comes out', () => {
  fresh()
  const random = seeded(7)
  const first = ranchNow(0, { width: 120, height: 100 }, random).residents.map((r) => r.name)
  ranchNow(RANCH_TURN_MS, { width: 120, height: 100 }, random)
  expect(S.ranch.residents.filter((r) => r.mood === 'leave')).toHaveLength(1)
  for (let k = 0; k < 4000 && S.ranch.residents.some((r) => r.mood === 'leave'); k++) {
    S.tick++
    stepRanch(12, random)
  }
  const now = S.ranch.residents.map((r) => r.name)
  expect(now).toHaveLength(RANCH_SIZE)
  expect(now.filter((name) => !first.includes(name))).toHaveLength(1)
})

test('mons walk, stand, and nap by day, and sleep through the night', () => {
  fresh()
  const random = seeded(3)
  ranchNow(0, { width: 120, height: 100 }, random)
  const moods = new Set<string>()
  for (let k = 0; k < 6000; k++) {
    S.tick++
    stepRanch(12, random)
    for (const r of S.ranch.residents) moods.add(r.mood)
  }
  expect(moods).toContain('walk')
  expect(moods).toContain('stand')
  expect(moods).toContain('nap')
  // At night each one walks to its bed in front of the barn, the beds in two rows, and sleeps there
  for (let k = 0; k < 3000; k++) {
    S.tick++
    stepRanch(23, random)
  }
  expect(S.ranch.residents.every((r) => r.mood === 'nap')).toBe(true)
  const barn = barnOf(120)
  // In the back row or the front one, further forward only as a tall mon needs to show whole
  for (const r of S.ranch.residents) expect([barn.base + 8, barn.base + 18, SPRITES[r.name].height]).toContain(r.y)
  for (const r of S.ranch.residents) expect(r.y).toBeGreaterThanOrEqual(SPRITES[r.name].height)
  expect(new Set(S.ranch.residents.map((r) => r.x + ',' + r.y)).size).toBe(RANCH_SIZE)
  // One taking its turn at night, the one come out lies down in the bed left free, none sharing
  ranchNow(RANCH_TURN_MS, { width: 120, height: 100 }, random)
  for (let k = 0; k < 6000; k++) {
    S.tick++
    stepRanch(23, random)
  }
  expect(S.ranch.residents.every((r) => r.mood === 'nap')).toBe(true)
  expect(new Set(S.ranch.residents.map((r) => r.bed)).size).toBe(RANCH_SIZE)
  expect(new Set(S.ranch.residents.map((r) => r.x + ',' + r.y)).size).toBe(RANCH_SIZE)
  // The meadow drawn at another size, they move to their beds in it, none left lying on the barn
  ranchNow(RANCH_TURN_MS, { width: 120, height: 50 }, random)
  for (let k = 0; k < 3000; k++) {
    S.tick++
    stepRanch(23, random)
  }
  for (const r of S.ranch.residents) expect(r.y).toBeGreaterThan(barn.base)
  ranchNow(RANCH_TURN_MS, { width: 120, height: 100 }, random)
  // Morning come, they get up and go about their day
  for (let k = 0; k < 3000; k++) {
    S.tick++
    stepRanch(12, random)
  }
  expect(S.ranch.residents.some((r) => r.toBed)).toBe(false)
  expect(S.ranch.residents.some((r) => r.y !== barn.base + 8 && r.y !== barn.base + 18)).toBe(true)
})

test('the meadow draws its mons, and each has a spot to click within the meadow', () => {
  fresh()
  ranchNow(0, { width: 120, height: 100 }, seeded(5))
  const before = ranchSvg()
  expect(before).toContain('viewBox="0 0 120 100"')
  // A mon moved, the same frame of it otherwise, moves in the picture
  S.tick++
  for (const r of S.ranch.residents) r.since++
  S.ranch.residents[0].x += 7
  expect(ranchSvg()).not.toBe(before)
  const spots = ranchSpots()
  expect(spots).toHaveLength(RANCH_SIZE)
  for (const s of spots) expect(s.left >= 0 && s.right <= 1 && s.left < s.right && s.top >= 0 && s.bottom <= 1 && s.top < s.bottom).toBe(true)
  // The nearest first, as a click goes to the first spot it lands in
  expect(spots.map((s) => s.bottom)).toEqual(spots.map((s) => s.bottom).toSorted((a, b) => b - a))
})

test('the Box opens the ranch, which shows its mons, and a click on one pets it', async ($, on) => {
  const { opened, toasts, clock } = await startedWith($, on, { mon: 'pikachu', mode: 'free', stats: { ...stats, pikachu: { xp: 125, caught: true } } })
  const box = await mount($, 'box', 'Box')
  await box.press({ key: 'open-ranch', in: 'open-ranch' })
  expect(opened).toContain('ranch')
  const ranch = await mount($, 'ranch', 'Ranch')
  const tree = await ranch.drawn()
  expect(JSON.stringify(tree)).toContain('The Ranch')
  const spots = nodesOf(tree).find((n) => n.type === 'Client' && propsOf(n).props?.spots)
  const { spots: list } = propsOf(spots).props
  // A ranch new to the save starts at Lv. 1, and behind its mons the barn shows its badge cases' card
  expect(list.filter((spot: any) => spot.press.startsWith('ranch-pet-'))).toHaveLength(ranchPerks(1).seats)
  expect(list.at(-1)).toMatchObject({ press: 'ranch-look-badges', card: ['🏅 Badges: 0 / 8'] })
  // The pointer over one shows who it is: its name and level, its friendship, the zone it lives in,
  // its favorite spot, and how long till its turn in the barn
  expect(choreless(list[0].card)).toHaveLength(5)
  expect(list[0].card[0]).toMatch(/, Lv\. \d+$/)
  expect(list[0].card[1]).toMatch(/^Friendship \d+\/\d+, /)
  expect(list[0].card[2]).toMatch(/^\S+ (Meadow|Forest|Rocks|Pond|Snow|Volcano|Beach|City)$/u)
  // The kit's clock starts in the small hours, all asleep
  expect(list[0].card[3]).toMatch(/^📍 Favorite spot: /u)
  expect(list[0].card[4]).toMatch(/^(Back in the barn in about \d+ min|Asleep here till 6:00)$/)
  await ranch.post({ press: list[0].press }, { in: spots.key ?? propsOf(spots).key })
  expect(toasts.some((t) => t.endsWith(' ♥'))).toBe(true)
  // Petted, it grew fonder of you there today, as its card says
  await clock.advance(100)
  const again = propsOf(nodesOf(await ranch.drawn()).find((n) => n.type === 'Client' && propsOf(n).props?.spots)).props.spots
  expect(choreless(again.find((spot: any) => spot.press === list[0].press).card).at(-1)).toBe('❤ Fonder of you today')
})

test('the ranch waits for the Box, opened at Trainer Lv. 2', async ($, on) => {
  await startedWith($, on, { mon: 'pikachu', mode: 'trainer', showAll: false, trainerLevel: 1, stats: { pikachu: { xp: 125, caught: true } } })
  const ranch = await mount($, 'ranch', 'Ranch')
  expect(JSON.stringify(await ranch.drawn())).toContain('🔒 The Ranch opens with your Box')
})

test('each mon lives in the area of its habitat, walking there every which way, the band showing their zones side by side', () => {
  expect(['pidgey', 'bulbasaur', 'psyduck', 'geodude', 'abra'].map(zoneOf)).toEqual(['forest', 'meadow', 'pond', 'rocks', 'meadow'])
  fresh()
  // The forest, the rocks, and the pond where the player's layout has them, the meadow down the middle
  const layout = layoutOf()
  expect(['forest', 'rocks', 'pond'].map((key) => zoneAt(layout[key].cx, layout[key].cy))).toEqual(['forest', 'rocks', 'pond'])
  expect(zoneAt(0.47, 0.6)).toBe('meadow')
  const random = seeded(11)
  ranchNow(0, { width: 160, height: 100 }, random)
  const zones = ranchZones(S.ranch.residents, 160)
  expect(zones.map((z) => z.key)).toEqual(['forest', 'meadow', 'pond', 'rocks'].filter((k) => zones.some((z) => z.key === k)))
  expect(zones.reduce((sum, z) => sum + z.width, 0)).toBe(160)
  // A mon of each area on a row of any width: the spans still fill it, none of them past its end
  const kinds = Object.keys(SPRITES)
  const ofEach = [...new Set(kinds.map(zoneOf))].map((zone) => ({ name: kinds.find((n) => zoneOf(n) === zone) }))
  for (let width = 1; width <= 40; width++) {
    const narrow = ranchZones(ofEach, width)
    expect(narrow.every((z) => z.width >= 0 && z.x + z.width <= width)).toBe(true)
    expect(narrow.reduce((sum, z) => sum + z.width, 0)).toBe(width)
  }
  // Standing on its own, a mon is mostly in its own area or a little past it, a visit to another aside; the ranch's mons
  // up and down the meadow too
  const depths = new Set<number>()
  const alone = (r) => S.ranch.residents.every((o) => o === r || o.y !== r.y)
  let [home, away] = [0, 0]
  for (let k = 0; k < 6000; k++) {
    S.tick++
    stepRanch(12, random)
    for (const r of S.ranch.residents) depths.add(r.y)
    for (const r of S.ranch.residents.filter((r) => r.mood === 'stand' && alone(r))) nearZone(r.x + SPRITES[r.name].width / 2, r.y, 160, 100, zoneOf(r.name)) ? home++ : away++
  }
  expect(depths.size).toBeGreaterThan(10)
  expect(home).toBeGreaterThan(away * 3)
  // The meadow's mons stand in front of the barn, never on it
  for (const r of S.ranch.residents.filter((r) => zoneOf(r.name) === 'meadow' && r.mood !== 'walk')) expect(r.y).toBeGreaterThan(barnOf(160).base)
})

test('by day a berry drops now and then, and the mon nearest walks over and eats it', () => {
  fresh({ stats: structuredClone(CHORELESS) })
  const random = seeded(13)
  ranchNow(0, { width: 120, height: 100 }, random)
  S.tick = BERRY_EVERY_TICKS - 1
  let ate = false
  for (let k = 0; k < 3000 && !ate; k++) {
    S.tick++
    stepRanch(12, random)
    if (S.tick === BERRY_EVERY_TICKS) expect(S.ranch.berry).not.toBeNull()
    ate = S.ranch.residents.some((r) => r.mood === 'eat')
  }
  expect(ate).toBe(true)
  expect(S.ranch.berry).toBeNull()
  // None at night
  S.tick = BERRY_EVERY_TICKS * 3 - 1
  S.tick++
  stepRanch(23, random)
  expect(S.ranch.berry).toBeNull()
  // Each drops on the meadow, in front of the barn, out of the water
  const { inPond } = decorOf(120, 100)
  for (let k = 1; k <= 200; k++) {
    S.ranch.berry = null
    S.ranch.residents = []
    // Each a drop of its own, whenever the last one came
    S.ranch.berryTick = undefined
    S.tick = BERRY_EVERY_TICKS * k
    stepRanch(12, random)
    const { x, y } = S.ranch.berry
    expect(y).toBeGreaterThan(barnOf(120).base)
    expect(zoneAt((x + 3) / 120, y / 100)).toBe('meadow')
    expect(inPond(x + 3, y)).toBeGreaterThan(1)
  }
})

test('a mon with a gag plays it now and then to its nearest neighbor, as a team mon plays it to yours', { timeoutMs: 60000 }, () => {
  fresh({ stats: Object.fromEntries(['psyduck', 'magikarp', 'gengar', 'pidgey'].map((name) => [name, { xp: 125, caught: true }])) })
  const random = seeded(3)
  ranchNow(0, { width: 160, height: 100 }, random)
  const played = new Set<string>()
  for (let k = 0; k < 6000; k++) {
    S.tick++
    stepRanch(12, random)
    for (const r of S.ranch.residents.filter((r) => r.mood === 'gag')) played.add(r.name)
  }
  // Pidgey has no gag of its own, so it never plays one
  expect(played.has('pidgey')).toBe(false)
  expect([...played].length).toBeGreaterThan(1)
})

test('time on the ranch and a berry eaten ask for friendship, and an eater now and then turns up an item', () => {
  fresh({ stats: structuredClone(CHORELESS) })
  const random = seeded(17)
  ranchNow(0, { width: 120, height: 100 }, random)
  S.ranch.events = []
  S.tick = FRIEND_TICKS - 1
  S.tick++
  stepRanch(12, random)
  expect(S.ranch.events[0]).toEqual({ kind: 'friend', names: S.ranch.residents.map((r) => r.name), amount: 1, time: true })
  S.ranch.events = []
  // Each berry eaten makes the eater a little fonder, and now and then turns up an item
  S.ranch.events = []
  const eater = S.ranch.residents[0]
  for (let k = 0; k < 600; k++) {
    S.ranch.berry = { x: 30, y: 50, kind: 0 }
    Object.assign(eater, { x: 30, y: 50, mood: 'walk', berry: true, toBed: false, target: { x: 30, y: 50 } })
    S.tick = 4 * (k + 1) + 4000
    stepRanch(12, random)
    expect(S.ranch.berry).toBeNull()
  }
  const fonder = S.ranch.events.filter((e) => e.kind === 'friend' && !e.time)
  expect(fonder).toHaveLength(600)
  expect(fonder.every((e) => e.amount === ranchPerks(TESTED_LEVEL).berryFriendship && e.names.join() === eater.name)).toBe(true)
  const finds = S.ranch.events.filter((e) => e.kind === 'find').length
  expect(finds).toBeGreaterThan(3)
  expect(finds).toBeLessThan(60)
})

test('two mons standing side by side for a while ask for an Egg, the moments counted afresh after', () => {
  fresh({ stats: { pidgey: { xp: 125, caught: true }, snorlax: { xp: 125, caught: true } } })
  const random = seeded(19)
  ranchNow(0, { width: 120, height: 100 }, random)
  const [snorlax, pidgey] = ['snorlax', 'pidgey'].map((name) => S.ranch.residents.find((r) => r.name === name))
  // Kept standing, though a berry dropped sends one of them off to it: pidgey so far to the right of snorlax, a wide
  // mon, so their left edges are far apart however close they stand
  const stood = (gap: number, tick: number) => {
    Object.assign(snorlax, { mood: 'stand', x: 20, y: 60, target: { x: 20, y: 60 }, until: Infinity, berry: false })
    Object.assign(pidgey, { mood: 'stand', x: 20 + SPRITES.snorlax.width + gap, y: 60, target: null, until: Infinity, berry: false })
    pidgey.target = { x: pidgey.x, y: 60 }
    S.tick = tick
    stepRanch(12, random)
  }
  // Too far apart to be side by side, no moment counts
  expect(SPRITES.snorlax.width).toBeGreaterThan(20)
  stood(30, BOND_TICKS)
  expect(S.ranch.bonds).toEqual({})
  // As one come to stand beside another stands, a couple of pixels off its side, each counts
  for (let k = 2; k <= EGG_BONDS + 1; k++) stood(2, k * BOND_TICKS)
  expect(S.ranch.events.filter((e) => e.kind === 'egg')).toEqual([{ kind: 'egg', pair: ['pidgey', 'snorlax'] }])
  expect(S.ranch.bonds['pidgey+snorlax']).toBe(0)
})

test('a mon petted on the ranch grows fonder of you, saved, once for its time out', async ($, on) => {
  const fond = Object.fromEntries(MONS.map((name) => [name, { xp: 125, caught: true, friendship: 100 }]))
  const { saved } = await startedWith($, on, { mon: 'pikachu', mode: 'free', stats: { ...fond, pikachu: { xp: 125, caught: true } } })
  const box = await mount($, 'box', 'Box')
  await box.press({ key: 'open-ranch', in: 'open-ranch' })
  const ranch = await mount($, 'ranch', 'Ranch')
  const tree = await ranch.drawn()
  const spots = nodesOf(tree).find((n) => n.type === 'Client' && propsOf(n).props?.spots)
  const first = propsOf(spots).props.spots[0].press
  const name = first.slice('ranch-pet-'.length)
  await ranch.post({ press: first }, { in: spots.key ?? propsOf(spots).key })
  expect(saved.stats[name].friendship).toBe(103)
  // Clicked again and again, it enjoys it, but grows no fonder for it
  await ranch.post({ press: first }, { in: spots.key ?? propsOf(spots).key })
  await ranch.post({ press: first }, { in: spots.key ?? propsOf(spots).key })
  expect(saved.stats[name].friendship).toBe(103)
})

// A save as the store keeps it, behind a $ with as much as the ranch's gifts reach for
function store(initial: Record<string, unknown> = {}) {
  const data = new Map(Object.entries(structuredClone(initial)))
  const $ = {
    store: {
      get: async (key: string) => (data.has(key) ? structuredClone(data.get(key)) : null),
      set: async (key: string, value: unknown) => void data.set(key, structuredClone(value)),
      delete: async (key: string) => void data.delete(key),
      keys: async () => [...data.keys()],
    },
    clock: { now: async () => S.nowMs, after: () => ({ cancel() {} }), every() {} },
    ui: { invalidate() {}, toast: async () => {}, log() {} },
    state: { set: async () => {}, get: async () => null },
    session: { usage: async () => ({ context: { percent: 0 } }), surfaces: async () => [] },
    log: { error() {}, warn() {}, info() {} },
  }
  return { $, data }
}
const NOON = new Date(2026, 10, 20, 12).getTime()

test('the grass turns up three items a day at most at Lv. 7, none in Cozy mode nor before the Bag opens', async () => {
  fresh({ nowMs: NOON, cozy: false, showAll: true, ranchPoints: pointsFor(7) })
  const { $, data } = store()
  for (let k = 0; k < 5; k++) await findInGrass($, 'pidgey')
  expect(data.get('ranchFinds')).toMatchObject({ n: 3 })
  expect(Object.values(data.get('bag') as Record<string, number>).reduce((n, c) => n + c, 0)).toBe(3)
  const cozy = store()
  Object.assign(S, { cozy: true })
  await findInGrass(cozy.$, 'pidgey')
  expect(cozy.data.get('bag')).toBeUndefined()
  Object.assign(S, { cozy: false, showAll: false, trainerLevel: 2 })
  const shut = store()
  await findInGrass(shut.$, 'pidgey')
  expect(shut.data.get('bag')).toBeUndefined()
  Object.assign(S, { showAll: true })
})

test('a ranch pair finds an Egg only fond of you, able to breed, none carried nor waiting, once a day', async () => {
  const fond = { xp: 125, caught: true, friendship: 160 }
  fresh({ nowMs: NOON, cozy: false, showAll: true, egg: null, stats: { pidgey: fond, rattata: fond, mew: fond, oddish: { xp: 125, caught: true, friendship: 100 } } })
  // Not fond enough, or a legend, no Egg
  const cold = store()
  await pairEgg(cold.$, ['pidgey', 'oddish'])
  await pairEgg(cold.$, ['pidgey', 'mew'])
  expect(cold.data.get('egg')).toBeUndefined()
  // One waiting in line starts first
  const queued = store({ eggsWaiting: [{ mon: 'rattata', key: 'rattata', tier: 'common', variant: 'default', steps: 0, total: 300 }] })
  await pairEgg(queued.$, ['pidgey', 'rattata'])
  expect(queued.data.get('egg')).toBeUndefined()
  // Fond and free, an Egg of one of their families, and no second the same day
  const { $, data } = store()
  await pairEgg($, ['pidgey', 'rattata'])
  expect(['pidgey', 'rattata']).toContain((data.get('egg') as any)?.mon)
  data.delete('egg')
  S.egg = null
  await pairEgg($, ['pidgey', 'rattata'])
  expect(data.get('egg')).toBeUndefined()
})

test('a mon walked off to the barn with none left to take its place leaves the meadow all the same', () => {
  const seven = MONS.slice(0, RANCH_SIZE + 1)
  fresh({ stats: Object.fromEntries(seven.map((name) => [name, { xp: 125, caught: true }])) })
  const random = seeded(23)
  ranchNow(0, { width: 120, height: 100 }, random)
  ranchNow(RANCH_TURN_MS, { width: 120, height: 100 }, random)
  // The one that would have come out goes on show meanwhile
  const spare = seven.find((name) => !S.ranch.residents.some((r) => r.name === name))
  S.mon = spare
  for (let k = 0; k < 4000 && S.ranch.residents.some((r) => r.mood === 'leave'); k++) {
    S.tick++
    stepRanch(12, random)
  }
  expect(S.ranch.residents.some((r) => r.mood === 'leave')).toBe(false)
  expect(S.ranch.residents).toHaveLength(RANCH_SIZE - 1)
})

test('the ranch moving on draws its own tab again, not the pane of the mon on show', () => {
  fresh()
  ranchNow(0, { width: 120, height: 100 }, seeded(29))
  Object.assign(S, { openTabs: new Set(['ranch']), tabsDirty: new Set(), ranchSentSvg: null, tick: 30, ranchDrawnAt: 30 })
  stepRanchTab({})
  expect([...S.tabsDirty]).toEqual(['ranch'])
  // Out of sight, the desktop no longer drawing it, once a second only, and the frame asked for
  // at 30 never drawn holds the next back till a second has gone by
  Object.assign(S, { tabsDirty: new Set(), ranchDrawnAt: 0, tick: 33 })
  stepRanchTab({})
  expect([...S.tabsDirty]).toEqual([])
  S.tick = 40
  stepRanchTab({})
  expect([...S.tabsDirty]).toEqual([])
  S.tick = 60
  stepRanchTab({})
  expect([...S.tabsDirty]).toEqual(['ranch'])
})

// The Ranch's tab drawn as the desktop asks, with elements that answer their props
async function drawRanch(bodyColumns = 40, bodyRows = 30, saved: Record<string, unknown> = {}, surface = 'desktop') {
  let hook: any
  registerRanch((_event: string, _match: unknown, fn: any) => (hook = fn))
  const element = (type: string) => (props: Record<string, unknown>) => ({ type, props })
  const $ = { state: { get: async () => null }, store: { get: async (key: string) => saved[key] ?? null, set: async () => {} }, ui: { resolve: () => ({ Box: element('Box'), Client: element('Client'), Svg: element('Svg'), Text: element('Text') }) } }
  return hook($, { requestId: 'ranch', surface, props: { bodyColumns, scroll: { offset: 0, bodyRows } } })
}
const spotsOf = (tree: unknown) => nodesOf(tree).find((n) => n.type === 'Client' && n.props.props?.spots)?.props.props.spots

test('an empty ranch, none of the box free to come out, is drawn once, not on every frame', async () => {
  fresh({ stats: {}, showAll: true, openTabs: new Set(['ranch']), tabsDirty: new Set(), ranchSentSvg: null, tick: 30, paneTrees: new Map() })
  expect(JSON.stringify(await drawRanch())).toContain('No mon of your box')
  stepRanchTab({})
  expect([...S.tabsDirty]).toEqual([])
})

test('the spots a click lands on change once a second at most, however the mons walk', async () => {
  fresh({ showAll: true, openTabs: new Set(['ranch']), tabsDirty: new Set(), tick: 40, paneTrees: new Map() })
  ranchNow(0, { width: 160, height: 100 }, seeded(31))
  const first = spotsOf(await drawRanch())
  expect(first.filter((spot: any) => spot.press.startsWith('ranch-pet-'))).toHaveLength(RANCH_SIZE)
  for (const r of S.ranch.residents) r.x += 12
  Object.assign(S, { tick: 45, paneTrees: new Map() })
  expect(spotsOf(await drawRanch())).toBe(first)
  Object.assign(S, { tick: 60, paneTrees: new Map() })
  expect(spotsOf(await drawRanch())).not.toEqual(first)
})

test('the meadow fills the tab under its words, however tall the tab is', async () => {
  fresh({ showAll: true, openTabs: new Set(['ranch']), tabsDirty: new Set(), tick: 40, paneTrees: new Map() })
  const heightOf = (tree: unknown) => nodesOf(tree).find((n) => n.type === 'Svg')?.props.height
  const tall = heightOf(await drawRanch(40, 60))
  S.paneTrees = new Map()
  const short = heightOf(await drawRanch(40, 40))
  expect(tall - short).toBe(20 * 16)
  expect(short).toBeGreaterThan(160)
})

test('a mon put on show leaves the ranch as it moves on, its tab drawn or not', () => {
  fresh({ openTabs: new Set(['ranch']), tabsDirty: new Set(), tick: 1, nowMs: 0, ranchDrawnAt: null })
  ranchNow(0, { width: 120, height: 100 }, seeded(37))
  const shown = S.ranch.residents[0].name
  S.mon = shown
  S.tick = 21
  stepRanchTab({})
  expect(S.ranch.residents.map((r) => r.name)).not.toContain(shown)
})

// A gag at the point it steps over to the mon it plays to, against the mon standing as it is
function gagAgainstStanding(others: { name: string, x: number }[]) {
  fresh({ stats: Object.fromEntries(['gastly', ...others.map((o) => o.name)].map((name) => [name, { xp: 125, caught: true }])), mon: 'pikachu', x: 0, tick: 1000 })
  ranchNow(0, { width: 160, height: 100 }, seeded(41))
  S.ranch.residents = [
    { name: 'gastly', x: 60, y: 60, dir: 1, mood: 'stand', target: { x: 60, y: 60 }, until: Infinity, since: 0 },
    ...others.map((o) => ({ name: o.name, x: o.x, y: 60, dir: 1, mood: 'stand', target: { x: o.x, y: 60 }, until: Infinity, since: 0 })),
  ]
  const draw = (mood: string) => {
    S.tick++
    for (const r of S.ranch.residents) r.since = S.tick - 10
    Object.assign(S.ranch.residents[0], { mood, gagStart: S.tick - 175 })
    return ranchSvg()
  }
  return [draw('stand'), draw('gag')]
}

test('a gag steps over to the neighbor it plays to, and alone on the meadow the mon stays put', () => {
  const [standing, toRight] = gagAgainstStanding([{ name: 'pidgey', x: 130 }])
  expect(toRight).not.toBe(standing)
  const [standing2, toLeft] = gagAgainstStanding([{ name: 'pidgey', x: 0 }])
  expect(toLeft).toBe(standing2)
  const [standing3, alone] = gagAgainstStanding([])
  expect(alone).toBe(standing3)
  // Alone, it starts none
  Object.assign(S.ranch.residents[0], { mood: 'stand', until: 0 })
  const random = seeded(43)
  for (let k = 0; k < 3000; k++) {
    S.tick++
    stepRanch(12, random)
    expect(S.ranch.residents[0].mood).not.toBe('gag')
  }
})

test('time on the ranch grows friendship once a span, however many sessions have it open', async () => {
  const record = { xp: 125, caught: true, friendship: 100 }
  fresh({ nowMs: NOON, stats: { pidgey: { ...record } } })
  ranchNow(0, { width: 120, height: 100 }, seeded(47))
  const span = Math.floor(NOON / (FRIEND_TICKS * TICK_MS))
  const { $, data } = store({ stats: { pidgey: record }, ranchFriend: span })
  S.ranch.events = [{ kind: 'friend', names: ['pidgey'], amount: 1, time: true }]
  await saveRanch($)
  expect((data.get('stats') as any)?.pidgey.friendship ?? 100).toBe(100)
  data.set('ranchFriend', span - 1)
  S.ranch.events = [{ kind: 'friend', names: ['pidgey'], amount: 1, time: true }]
  await saveRanch($)
  expect((data.get('stats') as any).pidgey.friendship).toBe(101)
  expect((data.get('ranchFriend') as any).value).toBe(span)
})

test("a ranch pair's Egg goes in line behind one carried since, never over it", async () => {
  const fond = { xp: 125, caught: true, friendship: 160 }
  fresh({ nowMs: NOON, cozy: false, showAll: true, egg: null, stats: { pidgey: fond, rattata: fond } })
  const carried = { mon: 'rattata', key: 'rattata', tier: 'common', variant: 'default', steps: 10, total: 300 }
  const { $, data } = store()
  // The Egg read as none at first, another session's carried by the time it's given
  const get = $.store.get
  let eggReads = 0
  $.store.get = async (key: string) => (key === 'egg' && eggReads++ > 0 ? structuredClone(carried) : get(key))
  await pairEgg($, ['pidgey', 'rattata'])
  expect(data.get('egg')).toBeUndefined()
  expect((data.get('eggsWaiting') as any[]).map((egg) => egg.mon)).toEqual([expect.stringMatching(/pidgey|rattata/)])
})

test('first steps leave the Today strip folded while focus keeps it quiet, as set by hand otherwise', () => {
  const was = { focusUntil: S.focusUntil, nowMs: S.nowMs }
  try {
    Object.assign(S, { nowMs: NOON, focusUntil: 0 })
    expect(todayUnfolded(null, [])).toBe(true)
    S.focusUntil = NOON + 60000
    expect(todayUnfolded(null, [])).toBe(false)
    expect(todayUnfolded(true, [])).toBe(true)
  } finally {
    Object.assign(S, was)
  }
})

test('a birthday answered is saved even if the first wild mon then fails to come', async () => {
  fresh({ nowMs: NOON, trainerLevel: 1, wild: null, askBirthday: true, birthday: null, cozy: false })
  const { $, data } = store({ askBirthday: true })
  const get = $.store.get
  $.store.get = async (key: string) => {
    if (key === 'dex') throw new Error('store hiccup')
    return get(key)
  }
  await birthdayCommand($, '07-29')
  expect(data.get('birthday')).toEqual([7, 29])
  expect(data.has('askBirthday')).toBe(false)
})

test("one of the ranch's gifts gone wrong as it is saved never drops the rest", async () => {
  const record = { xp: 125, caught: true, friendship: 100 }
  fresh({ nowMs: NOON, cozy: false, showAll: true, stats: { pidgey: { ...record } } })
  ranchNow(0, { width: 120, height: 100 }, seeded(53))
  const { $, data } = store({ stats: { pidgey: record } })
  const get = $.store.get
  $.store.get = async (key: string) => {
    if (key === 'ranchFinds') throw new Error('store hiccup')
    return get(key)
  }
  S.ranch.events = [{ kind: 'find', name: 'pidgey' }, { kind: 'friend', names: ['pidgey'], amount: 2 }]
  await saveRanch($)
  expect((data.get('stats') as any).pidgey.friendship).toBe(102)
})

test("the Ranch's 📌 button puts it on the band while your mon is in the pane, a click there petting a mon", async ($, on) => {
  const { saved, toasts, clock } = await startedWith($, on, { mon: 'pikachu', mode: 'free', stats: { ...stats, pikachu: { xp: 125, caught: true } } })
  await mount($, 'pokemon', 'Pokémon')
  const band = await $.ui.mount({ ...BAND, surface: 'desktop' })
  const ranch = await mount($, 'ranch', 'Ranch')
  await clock.advance(100)
  expect(JSON.stringify(await band.drawn())).not.toContain('The Ranch')
  await ranch.press({ key: 'ranch-band', in: 'ranch-band' })
  await clock.advance(100)
  expect(saved.ranchOnBand).toBe(true)
  const tree = await band.drawn()
  expect(JSON.stringify(tree)).toContain('The Ranch')
  const spots = nodesOf(tree).find((n) => n.type === 'Client' && propsOf(n).props?.spots)
  const list = propsOf(spots).props.spots
  expect(list).toHaveLength(ranchPerks(1).seats)
  // The band is short: no card, a click petting all the same
  expect(list.every((spot: any) => spot.card.length === 0)).toBe(true)
  await band.post({ press: list[0].press }, { in: spots.key ?? propsOf(spots).key })
  expect(toasts.some((t) => t.endsWith(' ♥'))).toBe(true)
  // Its mons as big as the mon on show is there: a band of a few rows draws it no taller
  const short = await $.ui.mount({ ...BAND, requestId: 'band-short', surface: 'desktop', props: { ...BAND.props, maxRows: 6, scroll: { offset: 0, bodyRows: 6 } } })
  const heightOf = async (view: any) => propsOf(nodesOf(await view.drawn()).find((n) => n.type === 'Svg')).height
  expect(await heightOf(short)).toBeLessThan(await heightOf(band))
  expect(await heightOf(short)).toBeLessThanOrEqual(6 * 2 * 7.92 + 2)
  // Pressed again, it's off the band
  await ranch.press({ key: 'ranch-band', in: 'ranch-band' })
  await clock.advance(100)
  expect(saved.ranchOnBand).toBe(false)
  expect(JSON.stringify(await band.drawn())).not.toContain('The Ranch')
})

test('on the band alone the ranch moves and is drawn again, but gives nothing but a point of time now and then', async () => {
  fresh({ openTabs: new Set(), tabsDirty: new Set(), ranchOnBand: true, paneShown: true, ranchBandDrawnAt: 0, ranchDrawnAt: null, nowMs: NOON, tick: 0, ranchPoints: 0 })
  const { $, data } = store()
  ranchNow(0, { width: 120, height: 100 }, seeded(59))
  const before = S.ranch.residents.map((r) => r.x).join()
  // Twelve minutes of the band alone
  for (let k = 1; k <= 12 * 60 * 20; k++) {
    Object.assign(S, { tick: k, nowMs: NOON + k * TICK_MS })
    stepRanchTab($)
    if (k % 1200 === 0) for (let w = 0; w < 5; w++) await new Promise((done) => setTimeout(done, 0))
  }
  expect(S.ranch.residents.map((r) => r.x).join()).not.toBe(before)
  // No friendship, finds, nor Eggs, but a point for one minute in four
  expect(data.has('stats')).toBe(false)
  expect(data.has('ranchFinds')).toBe(false)
  expect((data.get('ranchProgress') as any).points).toBe(3)
  expect(S.ranch.bonds).toEqual({})
  // Its moves draw the band, not the tab
  S.tabsDirty = new Set()
  for (let k = 1; k <= 200; k++) {
    S.tick++
    stepRanchTab($)
  }
  expect(S.tabsDirty.has('ranchband')).toBe(true)
  expect(S.tabsDirty.has('ranch')).toBe(false)
  // The mon back on the band, the ranch stands still there
  Object.assign(S, { paneShown: false, tabsDirty: new Set() })
  const still = S.ranch.residents.map((r) => r.x).join()
  for (let k = 1; k <= 200; k++) {
    S.tick++
    stepRanchTab({})
  }
  expect(S.ranch.residents.map((r) => r.x).join()).toBe(still)
  expect([...S.tabsDirty]).toEqual([])
})

const caughtDex = (keys: string[]) => Object.fromEntries(keys.map((key) => [key, { seen: 1, caught: 1 }]))

test('past the Box the Ranch waits for its species count, said on its locked button and in its tab', async ($, on) => {
  const { opened, toasts } = await startedWith($, on, { mon: 'pikachu', mode: 'trainer', showAll: false, trainerLevel: 2, stats: { ...stats, pikachu: { xp: 125, caught: true } }, dex: caughtDex(MONS) })
  const box = await mount($, 'box', 'Box')
  const button = nodesOf(await box.drawn()).find((n) => n.type === 'Client' && propsOf(n).props?.buttons?.some((b: any) => b.key === 'open-ranch'))
  expect(propsOf(button).props.buttons[0].label).toBe(`🔒 Ranch · ${MONS.length}/${RANCH_SPECIES} species`)
  // Pressed, it says how far off the Ranch is, opening no tab
  await box.press({ key: 'open-ranch', in: 'open-ranch' })
  expect(opened).not.toContain('ranch')
  expect(toasts.at(-1)).toContain(`🔒 The Ranch opens at ${RANCH_SPECIES} species caught`)
  const ranch = await mount($, 'ranch', 'Ranch')
  expect(JSON.stringify(await ranch.drawn())).toContain(`🔒 The Ranch opens at ${RANCH_SPECIES} species caught: ${MONS.length}/${RANCH_SPECIES} so far.`)
})

test('in Cozy mode the Ranch opens with the Box, no count to reach, and Professor Oak tells it once, without finds or Eggs', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { mon: 'pikachu', mode: 'cozy', showAll: false, trainerLevel: 2, stats: { ...stats, pikachu: { xp: 125, caught: true } }, dex: caughtDex(MONS) })
  const ranch = await mount($, 'ranch', 'Ranch')
  const drawn = JSON.stringify(await ranch.drawn())
  expect(drawn).not.toContain('🔒')
  expect(drawn).toContain('The Ranch')
  await clock.advance(11000)
  expect(saved.loreTold).toContain('ranchCozy')
  expect(saved.loreTold).not.toContain('ranch')
  const told = JSON.stringify(saved.oakNews ?? null) + JSON.stringify(saved.oakNotes ?? null)
  expect(told).toContain('lore:ranchCozy')
})
// Cozy mode's words for the Ranch leave out the finds and Eggs it sets aside
test("Professor Oak's Cozy words for the Ranch say how it opened and what it gives there", async () => {
  const says = String(loreOf('ranchCozy').says)
  expect(says).toContain('Your Box opened the Ranch too!')
  expect(says).not.toMatch(/item|Egg/)
  expect(loreOf('ranchCozy').cozy).toBe(true)
})

test("the catch that reaches the Ranch's count has Professor Oak tell it once", async () => {
  fresh({ nowMs: NOON, cozy: false, showAll: false, trainerMode: true, trainerLevel: 2, caughtCount: RANCH_SPECIES - 1 })
  const { $, data } = store({ dex: caughtDex(DEX.slice(0, RANCH_SPECIES - 1)) })
  await markDex($, DEX[RANCH_SPECIES - 1], { seen: NOON, caught: NOON })
  expect(S.caughtCount).toBe(RANCH_SPECIES)
  for (let k = 0; k < 5; k++) await new Promise((done) => setTimeout(done, 0))
  expect(data.get('loreTold')).toEqual(['ranch'])
  const journal = JSON.stringify(data.get('journal') ?? null)
  expect(journal).toContain('The Ranch opened at')
  // One more past it tells nothing more
  await markDex($, DEX[RANCH_SPECIES], { seen: NOON, caught: NOON })
  expect(JSON.stringify(data.get('journal') ?? null).split('The Ranch opened at').length).toBe(2)
})

test('a meadow drawn at a new size takes its mons along, each where it was in it', () => {
  fresh()
  ranchNow(0, { width: 100, height: 100 }, seeded(61))
  const before = S.ranch.residents.map((r) => [r.x, r.y])
  ranchNow(0, { width: 200, height: 50 })
  const scaled = before.map(([x, y]) => ({ x: Math.round(x * 2), y: Math.round(y / 2) }))
  const stayed = S.ranch.residents.filter((r, k) => standable(r.name, scaled[k]))
  expect(stayed.length).toBeGreaterThan(3)
  for (const r of stayed) expect({ x: r.x, y: r.y }).toEqual(scaled[S.ranch.residents.indexOf(r)])
  expect([S.ranch.width, S.ranch.height]).toEqual([200, 50])
})

test('the nearer mon is drawn over the one behind it, and the band shows them in a row', () => {
  fresh({ stats: { pidgey: { xp: 125, caught: true }, rattata: { xp: 125, caught: true } }, tick: 500 })
  ranchNow(0, { width: 120, height: 100 }, seeded(67))
  const [a, b] = S.ranch.residents
  Object.assign(a, { x: 40, y: 50, mood: 'stand', until: Infinity, since: 0 })
  Object.assign(b, { x: 44, y: 60, mood: 'stand', until: Infinity, since: 0 })
  // The first stamp a pixel has wins: the nearer mon's comes before the one behind's
  const order = () => ranchStamps().filter((stamp) => stamp.colors === COLORS.pidgey.default || stamp.colors === COLORS.rattata.default).map((stamp) => stamp.x)
  expect(order()).toEqual([44, 40])
  Object.assign(a, { y: 60 })
  Object.assign(b, { y: 50 })
  expect(order()).toEqual([40, 44])
  // The band's row: as wide as asked, as tall as its row of mons, and the same either way round
  expect(ranchBandSvg(80)).toContain('viewBox="0 0 80 40"')
})

test("a spot may span a share of the picture's height too, a click going to the first one it is in", () => {
  const posted: unknown[] = []
  let pointer: (e: Record<string, unknown>) => void = () => {}
  const surface = {
    elements: { Box: (props: unknown) => props, Text: (props: unknown) => props },
    state: null as any, columns: 100, rows: 200,
    setState(next: any) { surface.state = next }, onPointer: (fn: typeof pointer) => (pointer = fn), post: (e: unknown) => posted.push(e),
  }
  const spots = [{ press: 'front', left: 0.2, right: 0.4, top: 0.5, bottom: 0.8, card: [] }, { press: 'back', left: 0.2, right: 0.4, top: 0.1, bottom: 0.6, card: [] }]
  Touch({ spots, rows: 10 }, surface)
  const click = (x: number, y: number) => {
    pointer({ type: 'down', button: 'left', x, y })
    pointer({ type: 'up', button: 'left', x, y })
  }
  click(30, 2)
  click(30, 6)
  click(30, 9)
  expect(posted).toEqual([{ press: 'back' }, { press: 'front' }])
  // A spot with no top nor bottom spans the whole height, as before
  posted.length = 0
  Touch({ spots: [{ press: 'row', left: 0, right: 1, card: [] }] }, surface)
  click(50, 150)
  expect(posted).toEqual([{ press: 'row' }])
  // A picture asked for 200 columns but squeezed into the 100 the region has, as a narrow pane does,
  // is drawn half as tall too: a mon drawn at half its rows down is found there, not further down
  posted.length = 0
  Touch({ spots, rows: 10, columns: 200 }, surface)
  click(30, 3)
  expect(posted).toEqual([{ press: 'front' }])
  posted.length = 0
  click(30, 1)
  expect(posted).toEqual([{ press: 'back' }])
  // The rows the region was laid out at over the picture go first, as a desktop whose lines are
  // taller than asked draws the same picture in fewer of them: a mon three quarters down is found
  // there, however many rows the picture was asked to take
  posted.length = 0
  surface.rows = 7
  Touch({ spots, rows: 10, columns: 100 }, surface)
  click(30, 4)
  expect(posted).toEqual([{ press: 'front' }])
  posted.length = 0
  click(30, 1)
  expect(posted).toEqual([{ press: 'back' }])
  surface.rows = 200
  // The spot under the pointer kept by its press: the spots made again in another order, as mons
  // walk past each other, its card stays the one pointed at, and a press across it pets that one
  const cards = [{ press: 'a', left: 0, right: 0.5, card: ['A'] }, { press: 'b', left: 0.5, right: 1, card: ['B'] }]
  surface.state = null
  Touch({ spots: cards }, surface)
  pointer({ type: 'move', x: 75, y: 0 })
  const drawn = JSON.stringify(Touch({ spots: [cards[1], cards[0]] }, surface))
  expect(drawn).toContain('"B"')
  expect(drawn).not.toContain('"A"')
  posted.length = 0
  pointer({ type: 'down', button: 'left', x: 75, y: 0 })
  Touch({ spots: [cards[0], cards[1]] }, surface)
  pointer({ type: 'up', button: 'left', x: 75, y: 0 })
  expect(posted).toEqual([{ press: 'b' }])
})

test("the meadow has its things: the fence, the barn, trees in the forest, the pond's water, the same each time", () => {
  fresh()
  ranchNow(0, { width: 200, height: 120 }, seeded(71))
  const svg = ranchBackSvg()
  // The barn's red, the pond's water, the trees' leaves, the path, the trails, in either theme
  for (const colors of [['#9a3a32', '#c85a4a'], ['#2a5a8e', '#7aaee0'], ['#2f6a3a', '#6aaa70'], ['#6a5a42', '#b89c6c'], ['#54483a', '#c8b690']]) expect(colors.some((c) => svg.includes(`fill="${c}"`))).toBe(true)
  const decor = decorOf(200, 120)
  expect(decorOf(200, 120)).toBe(decor)
  expect(decor.tall.length).toBeGreaterThan(2)
  // None stands on the barn, and the forest's trees stand in the forest
  const barn = barnOf(200)
  for (const piece of decor.tall) expect(piece.base <= barn.top || piece.top >= barn.base || piece.right <= barn.left || piece.left >= barn.left + 24).toBe(true)
  for (const piece of decor.tall.filter((p) => p.art.length === 11)) expect(nearZone((piece.left + piece.right) / 2, piece.base - 1, 200, 120, 'forest')).toBe(true)
  // Nor on each other
  for (const a of decor.tall) for (const b of decor.tall) if (a !== b) expect(a.left >= b.right || b.left >= a.right || a.top >= b.base || b.top >= a.base).toBe(true)
})

test("a mon's turn done, it goes into the barn's door, and the next comes out of it", () => {
  fresh()
  const random = seeded(73)
  ranchNow(0, { width: 160, height: 100 }, random)
  ranchNow(RANCH_TURN_MS, { width: 160, height: 100 }, random)
  const leaver = S.ranch.residents.find((r) => r.mood === 'leave')
  const door = barnOf(160)
  expect(leaver.target.y).toBe(door.base + 1)
  expect(Math.abs(leaver.target.x + Math.round(SPRITES[leaver.name].width / 2) - door.door)).toBeLessThanOrEqual(1)
  const before = S.ranch.residents.map((r) => r.name)
  for (let k = 0; k < 4000 && S.ranch.residents.every((r) => before.includes(r.name)); k++) {
    S.tick++
    stepRanch(12, random)
  }
  const newcomer = S.ranch.residents.find((r) => !before.includes(r.name))
  expect([newcomer.y, newcomer.x + Math.round(SPRITES[newcomer.name].width / 2)]).toEqual([door.base + 1, door.door])
})

test('a mon behind a tree stands hidden by it, one in front of it in full view', () => {
  fresh({ stats: { pidgey: { xp: 125, caught: true } }, tick: 900 })
  ranchNow(0, { width: 200, height: 120 }, seeded(79))
  const tree = decorOf(200, 120).tall.find((p) => p.art.length === 11)
  const pidgey = S.ranch.residents[0]
  const leaves = (svg: string) => (svg.match(/fill="#(2f6a3a|6aaa70)"/g) ?? []).length
  const drawnAt = (y: number) => {
    S.tick++
    Object.assign(pidgey, { x: tree.left + 1, y, mood: 'stand', until: Infinity, since: S.tick - 10 })
    return ranchSvg()
  }
  // Behind it, the tree drawn again over the mon; in front, the background's tree alone
  expect(leaves(drawnAt(tree.base - 2))).toBeGreaterThan(leaves(drawnAt(tree.base + 6)))
})

test("a mon of the meadow, however small, stands in front of the barn, never on it", () => {
  fresh({ stats: { oddish: { xp: 125, caught: true } } })
  const random = seeded(83)
  ranchNow(0, { width: 160, height: 60 }, random)
  let highest = Infinity
  for (let k = 0; k < 20000; k++) {
    S.tick++
    stepRanch(12, random)
    if (S.ranch.residents[0].mood !== 'walk') highest = Math.min(highest, S.ranch.residents[0].y)
  }
  expect(highest).toBeGreaterThan(barnOf(160).base)
})

// The ranch with two mons, the first ready to choose what it does next, the second standing still
function twoOut(first: string, second: string) {
  fresh({ stats: { [first]: { xp: 125, caught: true }, [second]: { xp: 125, caught: true } }, tick: 1 })
  ranchNow(0, { width: 160, height: 100 }, seeded(89))
  const [a, b] = [first, second].map((name) => S.ranch.residents.find((r) => r.name === name))
  Object.assign(a, { x: 10, y: 40, mood: 'stand', target: { x: 10, y: 40 }, until: 0 })
  Object.assign(b, { x: 100, y: 70, mood: 'stand', target: { x: 100, y: 70 }, until: Infinity })
  return [a, b]
}

test('a mon with a gag walks up beside its neighbor, on its left at the same depth, before it plays it', () => {
  const [gastly, pidgey] = twoOut('gastly', 'pidgey')
  const always = () => 0.1
  for (let k = 0; k < 2000 && gastly.mood !== 'gag'; k++) {
    S.tick++
    stepRanch(12, always)
  }
  expect(gastly.mood).toBe('gag')
  expect([gastly.x + SPRITES.gastly.width + 2, gastly.y]).toEqual([pidgey.x, pidgey.y])
})

test('now and then a mon done standing goes to stand by another of the ranch', () => {
  const [ekans, rattata] = twoOut('ekans', 'rattata')
  S.tick++
  stepRanch(12, () => 0.1)
  expect(ekans.mood).toBe('walk')
  expect(ekans.target).toEqual({ x: rattata.x + SPRITES.rattata.width + 2, y: rattata.y })
  // Up from its bed in the morning, it keeps to what it chose
  Object.assign(ekans, { mood: 'nap', toBed: true, until: 0, x: 10, y: 40 })
  for (let k = 0; k < 2; k++) {
    S.tick++
    stepRanch(12, () => 0.1)
  }
  expect(ekans.target).toEqual({ x: rattata.x + SPRITES.rattata.width + 2, y: rattata.y })
})

// Whether a point of the meadow lies in a zone or no more than SPILL pixels past its edges, a pixel either way
// for the row a mon's feet stand on
function nearZone(x: number, y: number, width: number, height: number, key: string) {
  const reach = SPILL + 1
  for (let dx = -reach; dx <= reach; dx++) for (let dy = -reach; dy <= reach; dy++) if (zoneAt((x + dx) / width, (y + dy) / height) === key) return true
  return false
}

test("the zones' grounds meet over a winding border, mixing near it, and only near it", () => {
  const [width, height] = [200, 120]
  fresh({ ranchSeed: 1 })
  const rows = groundRows(width, height)
  const groundAt = (x: number, y: number) => ({ f: 'forest', m: 'meadow', p: 'pond', r: 'rocks' })[rows[y][x]]
  // Along each row over the forest's side nearer the path, how much of the stretch about it shows the forest's ground,
  // and how often the ground changes
  const forest = layoutOf(1).forest
  const side = Math.round((forest.cx < 0.47 ? forest.cx + forest.rx : forest.cx - forest.rx) * width)
  const from = Math.max(0, Math.min(width - 40, side - 20))
  const meadows: number[] = []
  let mixed = 0
  for (let y = Math.max(0, Math.round((forest.cy - forest.ry * 0.7) * height)); y < Math.min(height, (forest.cy + forest.ry * 0.7) * height) && meadows.length < 52; y++) {
    const row = Array.from({ length: 40 }, (_, k) => groundAt(from + k, y))
    meadows.push(row.filter((zone) => zone === 'forest').length)
    if (row.filter((zone, k) => k > 0 && zone !== row[k - 1]).length > 1) mixed++
  }
  expect(meadows.length).toBeGreaterThan(24)
  // The border winds: taken four rows at a time, the forest reaches further in some than in others
  const fours = Array.from({ length: Math.floor(meadows.length / 4) }, (_, k) => meadows.slice(k * 4, k * 4 + 4).reduce((sum, n) => sum + n, 0) / 4)
  expect(Math.max(...fours) - Math.min(...fours)).toBeGreaterThan(5)
  expect(mixed).toBeGreaterThan(meadows.length / 2)
  // Further than SPILL from any border, the ground is its area's own
  for (let y = 0; y < height; y += 3) {
    for (let x = 0; x < width; x += 3) {
      const own = zoneAt(x / width, y / height)
      if ([-SPILL - 1, SPILL + 1].every((d) => zoneAt((x + d) / width, y / height) === own && zoneAt(x / width, (y + d) / height) === own)) expect(groundAt(x, y)).toBe(own)
    }
  }
  // Each player's ground is their own
  fresh({ ranchSeed: 2 })
  expect(groundRows(width, height)).not.toEqual(rows)
})

test("the meadow's things spill a little past their zones' edges, never into the water, reeds about the pond further out", () => {
  fresh()
  const decor = decorOf(200, 120)
  const trees = decor.tall.filter((p) => p.art.length === 11)
  expect(trees.some((tree) => zoneAt((tree.left + tree.right) / 2 / 200, (tree.base - 1) / 120) !== 'forest')).toBe(true)
  const reeds = decor.flat.filter((p) => p.right - p.left === 3 && p.base - p.top === 4)
  expect(reeds.some((reed) => decor.inPond(reed.left + 1, reed.base) > 1.6)).toBe(true)
  // The tall things and the flowers, tufts, and pebbles all stand clear of the water and its shore
  const lilies = decor.flat.filter((p) => p.right - p.left === 4 && p.base - p.top === 2)
  for (const piece of [...decor.tall, ...decor.flat.filter((p) => !reeds.includes(p) && !lilies.includes(p))]) {
    expect([piece.left, piece.right].every((x) => [piece.top, piece.base].every((y) => decor.inPond(x, y) > 1.3))).toBe(true)
  }
})

test("a mon's spot of its own is now and then a little past its zone, but never in the water nor on the barn, but for the pond's own", () => {
  // A wide meadow and narrow ones, where the forest's and the rocks' sides come close to the barn
  for (const [width, height, seed] of [[160, 100, 23], [100, 80, 41], [80, 60, 53]]) {
    const barn = barnOf(width)
    const { inPond } = decorOf(width, height)
    fresh()
    ranchNow(0, { width, height }, seeded(seed))
    const random = seeded(seed + 6)
    for (const name of ['pidgey', 'bulbasaur', 'psyduck', 'geodude', 'diglett']) {
      const w = SPRITES[name].width
      let over = 0
      for (let k = 0; k < 400; k++) {
        const { x, y } = spotFor(name, random)
        if (zoneAt((x + w / 2) / width, y / height) !== zoneOf(name)) over++
        expect(nearZone(x + w / 2, y, width, height, zoneOf(name))).toBe(true)
        if (zoneOf(name) !== 'pond') for (const dx of [0, w / 2, w]) expect(inPond(x + dx, y)).toBeGreaterThan(1)
        expect(y > barn.base || x >= barn.left + 24 || x + w <= barn.left).toBe(true)
      }
      expect(over).toBeGreaterThan(0)
    }
  }
})

test("each player's ranch has a layout of its own, from their seed: the forest, the rocks, and the pond clear of the barn's path and of each other", () => {
  const seen = new Set<string>()
  let first = 0
  for (let seed = 1; seed <= 300; seed++) {
    const layout = layoutOf(seed)
    expect(layoutOf(seed)).toBe(layout)
    const ovals = ['forest', 'rocks', 'pond'].map((key) => layout[key])
    for (const o of ovals) expect(Math.abs(o.cx - 0.47)).toBeGreaterThanOrEqual(o.rx * (1 + o.bulges[0] + o.bulges[2]) + 0.06)
    for (const a of ovals) for (const b of ovals) if (a !== b) expect(((a.cx - b.cx) / (a.rx + b.rx)) ** 2 + ((a.cy - b.cy) / (a.ry + b.ry)) ** 2).toBeGreaterThan(1)
    if (layout.forest.cx === 0.16 && layout.rocks.cx === 0.84) first++
    // The pond's water whole on the meadow, below the fence
    expect(layout.pond.cx - layout.pond.rx >= 0 && layout.pond.cx + layout.pond.rx <= 1 && layout.pond.cy - layout.pond.ry >= 0.05 && layout.pond.cy + layout.pond.ry <= 1).toBe(true)
    seen.add(JSON.stringify(ovals.map((o) => [Math.round(o.cx * 4), Math.round(o.cy * 3)])))
  }
  expect(first).toBeLessThan(3)
  expect(seen.size).toBeGreaterThan(40)
  // FIRST_SEED keeps the ranch's first layout
  expect(layoutOf(FIRST_SEED).forest).toMatchObject({ cx: 0.16, cy: 0.28 })
  // Each zone bulges and dips round its edge, no plain oval
  fresh({ ranchSeed: 12 })
  const bulgy = layoutOf(12).forest
  let off = 0
  for (let k = 0; k < 72; k++) {
    const a = (k / 72) * 2 * Math.PI
    for (const scale of [0.95, 1.05]) {
      const [fx, fy] = [bulgy.cx + Math.cos(a) * bulgy.rx * scale, bulgy.cy + Math.sin(a) * bulgy.ry * scale]
      if (fx >= 0 && fx <= 1 && fy >= 0 && fy <= 1 && (zoneAt(fx, fy) === 'forest') !== (scale < 1)) off++
    }
  }
  expect(off).toBeGreaterThan(4)
  // The zones, the meadow's things, and its ground follow the seed
  fresh({ ranchSeed: 77 })
  const layout = layoutOf(77)
  expect(zoneAt(layout.pond.cx, layout.pond.cy)).toBe('pond')
  const decor = decorOf(200, 120)
  expect(Math.abs(decor.pond.cx - layout.pond.cx * 200)).toBeLessThan(1)
  fresh({ ranchSeed: 78 })
  expect(decorOf(200, 120)).not.toBe(decor)
})

test("off the path, trails go into the forest, to the pond's shore, and, broken off here and there, up to the rocks", () => {
  const allDashes: number[] = []
  for (const seed of [1, 5, 9]) {
    fresh({ ranchSeed: seed })
    const layout = layoutOf(seed)
    const { path, pathMiddle, trails, ends, forks, inPond, tall, flat } = decorOf(200, 120)
    expect(trails).toHaveLength(3)
    const [forest, pond, rocks] = trails
    const near = (pixels: number[][], x: number, y: number, reach: number) => pixels.some(([px, py]) => Math.hypot(px - x, py - y) <= reach)
    // Into the forest past its middle, reaching the path
    expect(near(forest, layout.forest.cx * 200, layout.forest.cy * 120, 8)).toBe(true)
    expect(forest.some(([x, y]) => Math.abs(x - pathMiddle(y)) <= 6)).toBe(true)
    // To the pond's shore, not into the water
    expect(Math.min(...pond.map(([x, y]) => inPond(x, y)))).toBeLessThan(2.2)
    // Up to the rocks, broken off in dashes long and short
    expect(near(rocks, layout.rocks.cx * 200, layout.rocks.cy * 120, 6)).toBe(true)
    const dashes = piecesOf(rocks)
    expect(dashes.length).toBeGreaterThan(2)
    expect(new Set(dashes).size).toBeGreaterThan(2)
    allDashes.push(...dashes)
    // How many of some pixels are in a square of four of them, as a trail wider than a pixel's are
    const blocky = (pixels: number[][]) => {
      const set = new Set(pixels.map(([x, y]) => x + ',' + y))
      return pixels.filter(([x, y]) => [[0, 0], [-1, 0], [0, -1], [-1, -1]].some(([dx, dy]) => [0, 1].every((i) => [0, 1].every((j) => set.has(x + dx + i + ',' + (y + dy + j)))))).length / pixels.length
    }
    // Whole and wide all the way, into the forest too, till it thins out into the ground at its end, pixel by pixel
    const fromEnd = (px: number[]) => Math.hypot(px[0] - ends[0].x, px[1] - ends[0].y)
    const before = forest.filter((px) => fromEnd(px) > 12)
    expect(piecesOf(before)).toHaveLength(1)
    expect(blocky(before)).toBeGreaterThan(0.8)
    expect(forest.filter((px) => fromEnd(px) < 5).length).toBeLessThan(forest.filter((px) => fromEnd(px) >= 12 && fromEnd(px) < 17).length * 0.6)
    expect(forest.some((px) => fromEnd(px) < 5)).toBe(true)
    // Forks off it in the forest and off the rocks' trail in the rocks, a faint track a pixel wide and broken off
    expect(piecesOf(forks).length).toBeGreaterThan(2)
    expect(blocky(forks)).toBeLessThan(0.35)
    for (const [x, y] of forks) expect(nearZone(x, y, 200, 120, 'forest') || nearZone(x, y, 200, 120, 'rocks')).toBe(true)
    // Nothing stands on the path nor a trail
    const trodden = new Set([...path, ...trails.flat(), ...forks].map(([x, y]) => x + ',' + y))
    for (const piece of [...tall, ...flat.filter((p) => !(p.right - p.left === 3 && p.base - p.top === 4) && !(p.right - p.left === 4 && p.base - p.top === 2))]) {
      for (let y = piece.top; y < piece.base; y++) for (let x = piece.left; x < piece.right; x++) expect(trodden.has(x + ',' + y)).toBe(false)
    }
  }
  // Its dashes long and short, as a noise breaks it, no even pattern
  const middle = allDashes.toSorted((a, b) => a - b)[Math.floor(allDashes.length / 2)]
  expect(Math.max(...allDashes)).toBeGreaterThan(middle * 2)
})

// The sizes of the runs of pixels touching each other, a pixel's eight neighbors
function piecesOf(pixels: number[][]) {
  const left = new Set(pixels.map(([x, y]) => x + ',' + y))
  const sizes: number[] = []
  for (const start of [...left]) {
    if (!left.has(start)) continue
    left.delete(start)
    const queue = [start]
    let size = 0
    while (queue.length > 0) {
      const [x, y] = queue.pop()!.split(',').map(Number)
      size++
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
        const key = x + dx + ',' + (y + dy)
        if (left.delete(key)) queue.push(key)
      }
    }
    sizes.push(size)
  }
  return sizes
}

test('a trail bends on its way, rather than running straight with a wiggle', () => {
  let most = 0
  for (let seed = 1; seed <= 12; seed++) {
    fresh({ ranchSeed: seed })
    const forest = layoutOf(seed).forest
    const barn = barnOf(200)
    const end = { x: forest.cx * 200, y: forest.cy * 120 }
    const { trails, pathMiddle } = decorOf(200, 120)
    const trail = trails[0]
    const fromPath = (px: number[]) => Math.abs(px[0] - pathMiddle(px[1]))
    const [sx, sy] = trail.reduce((a, b) => (fromPath(a) <= fromPath(b) ? a : b))
    const start = { x: sx, y: sy }
    const length = Math.hypot(end.x - start.x, end.y - start.y)
    // Up to the forest, its forks inside left out
    for (const [x, y] of trail.filter(([x, y]) => zoneAt(x / 200, y / 120) !== 'forest')) {
      const along = ((x - start.x) * (end.x - start.x) + (y - start.y) * (end.y - start.y)) / length
      if (along > 0 && along < length) most = Math.max(most, Math.abs((x - start.x) * (end.y - start.y) - (y - start.y) * (end.x - start.x)) / length)
    }
  }
  expect(most).toBeGreaterThan(6)
})

test("a player's ranch layout is picked the first time the ranch shows, and kept in the save", async ($, on) => {
  const { saved } = await startedWith($, on, { mon: 'pikachu', mode: 'free', stats: { ...stats, pikachu: { xp: 125, caught: true } } })
  expect(saved.ranchSeed).toBeUndefined()
  const ranch = await mount($, 'ranch', 'Ranch')
  await ranch.drawn()
  expect(Number.isInteger(saved.ranchSeed) && saved.ranchSeed > 0).toBe(true)
})

test('a seed already in the save is kept as it is, one gone wrong made anew', async ($, on) => {
  const { saved } = await startedWith($, on, { mon: 'pikachu', mode: 'free', ranchSeed: 4242, stats: { pikachu: { xp: 125, caught: true } } })
  await (await mount($, 'ranch', 'Ranch')).drawn()
  expect(saved.ranchSeed).toBe(4242)
  const { $: other, data } = store({ ranchSeed: 'garbage' })
  fresh()
  await ensureRanchSeed(other)
  const made = S.ranchSeed
  expect(Number.isInteger(made) && made > 0).toBe(true)
  expect(data.get('ranchSeed')).toBe(made)
  // One another session picked first is the one taken, the first layout's too
  fresh()
  await ensureRanchSeed(store({ ranchSeed: FIRST_SEED }).$)
  expect(S.ranchSeed).toBe(FIRST_SEED)
})

test('with debug on, the Ranch has buttons to lay it out from a new seed, or as it was first', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { mon: 'pikachu', mode: 'free', debug: true, ranchSeed: 4242, stats: { ...stats, pikachu: { xp: 125, caught: true } } })
  const ranch = await mount($, 'ranch', 'Ranch')
  expect(JSON.stringify(await ranch.drawn())).toContain('🎲 New layout')
  await ranch.press({ key: 'ranch-layout-new', in: 'ranch-layout' })
  await clock.advance(100)
  expect(saved.ranchSeed).not.toBe(4242)
  expect(Number.isInteger(saved.ranchSeed) && saved.ranchSeed > 0).toBe(true)
  await ranch.press({ key: 'ranch-layout-first', in: 'ranch-layout' })
  await clock.advance(100)
  expect(saved.ranchSeed).toBe(FIRST_SEED)
})

test('with debug off, the Ranch has no buttons to lay it out afresh', async ($, on) => {
  await startedWith($, on, { mon: 'pikachu', mode: 'free', stats: { ...stats, pikachu: { xp: 125, caught: true } } })
  const ranch = await mount($, 'ranch', 'Ranch')
  const drawn = JSON.stringify(await ranch.drawn())
  expect(drawn).toContain('"ranch-band"')
  expect(drawn).not.toContain('New layout')
})

test('a trail leaves the path at an angle of its own: square off it, slanting, or sharply', () => {
  // A tall meadow, so few trails meet its ends on their way
  const slants: number[] = []
  for (let seed = 1; seed <= 20; seed++) {
    fresh({ ranchSeed: seed })
    const layout = layoutOf(seed)
    const { trails, pathMiddle } = decorOf(200, 400)
    const door = barnOf(200).door
    const fromPath = (px: number[]) => Math.abs(px[0] - pathMiddle(px[1]))
    for (const [trail, oval] of [[trails[0], layout.forest], [trails[2], layout.rocks]] as const) {
      const across = Math.abs(oval.cx * 200 - door)
      if (across < 30) continue
      const [, y] = trail.reduce((a, b) => (fromPath(a) <= fromPath(b) ? a : b))
      slants.push(Math.abs(y - oval.cy * 400) / across)
    }
  }
  expect(slants.length).toBeGreaterThan(15)
  expect(Math.min(...slants)).toBeLessThan(0.2)
  expect(Math.max(...slants)).toBeGreaterThan(0.6)
  expect(slants.some((slant) => slant > 0.25 && slant < 0.55)).toBe(true)
  // No one angle most of them leave at
  for (let from = 0; from < 1; from += 0.1) expect(slants.filter((slant) => slant >= from && slant < from + 0.2).length).toBeLessThan(slants.length * 0.45)
})

test('the path, the trails, and their forks are drawn, each pixel in its own ink', () => {
  for (const seed of [2, 3]) {
    fresh({ ranchSeed: seed })
    const { path, trails, forks, inPond, pathMiddle } = decorOf(200, 120)
    const stamps = decorStamps(200, 120)
    const inks = stamps[0].colors
    const drawn = ([x, y]: number[]) => stamps.map((s) => stampPixel(s, x, y)).find((c) => c !== null)
    // The forks, and the trails' pixels of the path's ink off the path itself, clear of the water
    const offPath = trails.flat().filter(([x, y, ink]) => ink === 'd' && Math.abs(x - pathMiddle(y)) > 8 && inPond(x, y) > 1.5)
    expect(offPath.length).toBeGreaterThan(0)
    for (const pixels of [path, forks, offPath]) expect(pixels.filter((px) => drawn(px) === inks[px[2]]).length).toBeGreaterThan(pixels.length * 0.9)
  }
})

test("a trail's ink mixes into the path's near it, pixel by pixel, the trail's own further off", () => {
  // The inks a trail's pixels have at each whole number of pixels off the path's middle
  const byOff = new Map<number, Set<string>>()
  for (let seed = 1; seed <= 6; seed++) {
    fresh({ ranchSeed: seed })
    const { trails, pathMiddle } = decorOf(200, 120)
    for (const [x, y, ink] of trails.flat()) {
      const off = Math.floor(Math.abs(x - pathMiddle(y)))
      byOff.set(off, (byOff.get(off) ?? new Set()).add(ink))
    }
  }
  // Near the path, both at the same distance, mixed; further off, the trail's own
  expect([5, 6, 7, 8, 9, 10].filter((off) => byOff.get(off)?.size === 2).length).toBeGreaterThan(2)
  for (const [off, inks] of byOff) if (off > 24) expect([...inks]).toEqual(['e'])
})

test('the path from the barn bends off toward a bottom corner the zones leave free, clear of them, or runs straight with none free', () => {
  const bends: number[] = []
  for (let seed = 1; seed <= 300; seed++) {
    fresh({ ranchSeed: seed })
    const { bend } = layoutOf(seed)
    bends.push(bend)
    if (bend === 0) continue
    expect(Math.abs(bend)).toBeGreaterThanOrEqual(0.2)
    expect(Math.abs(bend)).toBeLessThanOrEqual(0.4)
    for (let k = 0; k <= 20; k++) expect(zoneAt(0.47 + bend * (k / 20) ** 2, k / 20)).toBe('meadow')
  }
  expect(bends.filter((bend) => bend < 0).length).toBeGreaterThan(30)
  expect(bends.filter((bend) => bend > 0).length).toBeGreaterThan(30)
  expect(bends.filter((bend) => bend === 0).length).toBeGreaterThan(30)
  expect(layoutOf(FIRST_SEED).bend).toBe(0)
  // The path drawn as bent, on the meadow all the way
  const seed = [...Array(300).keys()].map((k) => k + 1).find((k) => Math.abs(layoutOf(k).bend) > 0.3)!
  fresh({ ranchSeed: seed })
  const { path } = decorOf(200, 120)
  const bottom = path.filter(([, y]) => y === 119).map(([x]) => x)
  const middle = (Math.min(...bottom) + Math.max(...bottom)) / 2
  expect(Math.abs(middle - (barnOf(200).door + layoutOf(seed).bend * 200))).toBeLessThan(4)
  expect(path.filter(([x, y]) => zoneAt(x / 200, y / 120) === 'meadow').length).toBeGreaterThan(path.length * 0.98)
  // As wide every way where it runs aslant: more pixels across a row at the bottom than at the top
  expect(bottom.length).toBeGreaterThan(path.filter(([, y]) => y === barnOf(200).base).length)
})

test('a mon off to play its gag, or on its way to bed, sent to a berry or left be: the gag forgotten, the eater whole on the meadow', () => {
  const [gastly, pidgey] = twoOut('gastly', 'pidgey')
  Object.assign(gastly, { mood: 'walk', gagNext: true, target: { x: 60, y: 60 } })
  S.ranch.berry = { x: 12, y: 42, kind: 0 }
  S.tick = 7
  stepRanch(12, seeded(3))
  expect([gastly.berry, gastly.gagNext]).toEqual([true, false])
  // A berry at the meadow's right edge: the eater stands whole on the meadow
  Object.assign(gastly, { berry: false, x: 150, y: 40, target: { x: 150, y: 40 } })
  S.ranch.berry = { x: 160 - 6, y: 42, kind: 0 }
  S.tick = 11
  stepRanch(12, seeded(3))
  expect(gastly.berry).toBe(true)
  expect(gastly.target.x).toBeLessThanOrEqual(160 - SPRITES.gastly.width)
  // One on its way to bed is left to it, the other going for the berry
  Object.assign(gastly, { berry: false, toBed: true, mood: 'walk' })
  S.tick = 13
  stepRanch(23, seeded(3))
  S.tick = 14
  Object.assign(pidgey, { mood: 'stand', until: Infinity, toBed: false })
  Object.assign(gastly, { toBed: true, mood: 'walk', berry: false })
  stepRanch(12, seeded(3))
  expect(gastly.berry).toBe(false)
})

test('on the band a mon at the meadow\'s right edge stands whole at the row\'s', () => {
  fresh({ stats: { pidgey: { xp: 125, caught: true } } })
  ranchNow(0, { width: 200, height: 100 }, seeded(5))
  const pidgey = S.ranch.residents[0]
  const w = SPRITES.pidgey.width
  pidgey.x = 200 - w
  expect(ranchSpots(80)[0].left * 80 + w).toBeLessThanOrEqual(80 + 2)
  pidgey.x = 0
  expect(ranchSpots(80)[0].left).toBe(0)
})

test('the tab draws the ground once and the mons over it, the ground the same frame after frame', async () => {
  fresh({ showAll: true, openTabs: new Set(['ranch']), tabsDirty: new Set(), tick: 40, paneTrees: new Map() })
  const svgs = async () => nodesOf(await drawRanch()).filter((n) => n.type === 'Svg').map((n) => n.props.source)
  const first = await svgs()
  expect(first).toHaveLength(2)
  expect(first[0]).toBe(ranchBackSvg())
  for (let k = 0; k < 40; k++) {
    S.tick++
    stepRanch(12, seeded(9))
  }
  S.paneTrees = new Map()
  const later = await svgs()
  expect(later[0]).toBe(first[0])
  expect(later[1]).not.toBe(first[1])
  // The mons' layer the smaller of the two
  expect(later[1].length).toBeLessThan(later[0].length)
})

test('the tab\'s ⓘ shows, in the meadow\'s place, what the ranch gives, Cozy mode\'s the friendship alone, at night why all lie still, and who comes out next', async () => {
  const words = async () => JSON.stringify(await drawRanch())
  const meadowHeight = async () => nodesOf(await drawRanch()).find((n) => n.type === 'Svg')?.props.height
  // Folded, the tab keeps to its title, its level, and two rows for what the next level brings
  fresh({ showAll: true, cozy: false, ranchInfo: false, ranchExtras: false, openTabs: new Set(['ranch']), tabsDirty: new Set(), tick: 40, paneTrees: new Map(), nowMs: NOON })
  expect(await words()).not.toContain('may find an item or an Egg')
  expect(await words()).toMatch(/"height":2,"overflow":"hidden","children":\[\{"type":"Text","props":\{"dimColor":true,"children":\["At Lv\. \d+:/)
  expect(await words()).toContain('"ranch-info"')
  const height = await meadowHeight()
  toggleRanchInfo()
  S.paneTrees = new Map()
  expect(await words()).toContain('may find an item or an Egg')
  expect(await words()).toContain('"Next out of the barn"')
  expect(await words()).not.toContain('They sleep by the barn')
  expect(await meadowHeight()).toBeUndefined()
  // The Extras take the meadow's place from it, and back, the meadow as tall as it was
  toggleRanchExtras()
  expect(S.ranchInfo).toBe(false)
  toggleRanchExtras()
  S.paneTrees = new Map()
  expect(await meadowHeight()).toBe(height)
  // What happened since takes the two rows a while, wrapping, the meadow as tall as ever
  S.ranchDigestShown = { line: 'Since you last looked: ' + 'a very long list, '.repeat(20) + '.', until: S.tick + 100 }
  S.paneTrees = new Map()
  expect(await words()).toContain('"height":2,"overflow":"hidden","children":[{"type":"Text","props":{"dimColor":true,"children":["Since you last looked: ')
  expect(await meadowHeight()).toBe(height)
  fresh({ showAll: true, cozy: true, ranchInfo: true, openTabs: new Set(['ranch']), tabsDirty: new Set(), tick: 40, paneTrees: new Map(), nowMs: NOON })
  expect(await words()).toContain('they grow fonder of you.')
  expect(await words()).not.toContain('Egg')
  fresh({ showAll: true, cozy: false, ranchInfo: true, openTabs: new Set(['ranch']), tabsDirty: new Set(), tick: 40, paneTrees: new Map(), nowMs: NOON + 11 * 3600 * 1000 })
  expect(await words()).toContain('They sleep by the barn till 6:00.')
})

test('only the last few sizes of the meadow keep their things made, as a pane dragged passes through many', () => {
  fresh()
  const first = decorOf(100, 60)
  expect(decorOf(100, 60)).toBe(first)
  for (let k = 1; k <= 5; k++) decorOf(100 + k, 60)
  expect(decorOf(100, 60)).not.toBe(first)
})

test('a save that fails to answer leaves the layout for the next draw, and two asking at once pick one seed', async () => {
  fresh()
  const down = store()
  down.$.store.get = async () => {
    throw new Error('store down')
  }
  await ensureRanchSeed(down.$)
  expect(S.ranchSeed).toBeNull()
  const { $, data } = store()
  let sets = 0
  const set = $.store.set
  $.store.set = async (key: string, value: unknown) => {
    sets++
    return set(key, value)
  }
  await Promise.all([ensureRanchSeed($), ensureRanchSeed($)])
  expect(sets).toBe(1)
  expect(data.get('ranchSeed')).toBe(S.ranchSeed)
})

test("Professor Oak's word of the Ranch going wrong never keeps the catch from being saved", async () => {
  fresh({ nowMs: NOON, cozy: false, showAll: false, trainerMode: true, trainerLevel: 2, caughtCount: RANCH_SPECIES - 1 })
  const { $, data } = store({ dex: caughtDex(DEX.slice(0, RANCH_SPECIES - 1)) })
  const set = $.store.set
  $.store.set = async (key: string, value: unknown) => {
    if (key === 'loreTold' || key === 'oakNews') throw new Error('store down')
    return set(key, value)
  }
  await markDex($, DEX[RANCH_SPECIES - 1], { seen: NOON, caught: NOON })
  expect(Object.keys(data.get('dex') as object)).toHaveLength(RANCH_SPECIES)
  for (let k = 0; k < 5; k++) await new Promise((done) => setTimeout(done, 0))
})

test('a mon asleep on the ranch, petted, answers in its sleep', async () => {
  fresh({ stats: { pidgey: { xp: 125, caught: true, friendship: 100 } }, nowMs: NOON })
  ranchNow(0, { width: 120, height: 100 }, seeded(5))
  const { $ } = store({ stats: { pidgey: { xp: 125, caught: true, friendship: 100 } } })
  const said: string[] = []
  $.ui.toast = async (text: unknown) => void said.push(JSON.stringify(text))
  S.ranch.residents[0].mood = 'nap'
  await petOnRanch($, 'pidgey')
  // What an earlier toast's window holds back goes out now
  flushToasts($)
  expect(PET_SLEEP_LINES.some((line) => said.join().includes(line))).toBe(true)
})

test('too short a band for the ranch is left as it is, the ranch not kept moving for it; drawn, it keeps what other plugins draw there', async () => {
  fresh({ showAll: true, ranchOnBand: true, paneShown: true, ranchBandDrawnAt: 5, tick: 40, ranchSeed: 3 })
  ranchNow(0, { width: 120, height: 100 }, seeded(5))
  const element = (type: string) => (props: Record<string, unknown>) => ({ type, props })
  const $ = { state: { get: async () => null }, store: { get: async () => null, set: async () => {} }, ui: { resolve: () => ({ Box: element('Box'), Client: element('Client'), Svg: element('Svg'), Text: element('Text') }) } }
  const theirs = { type: 'Text', props: { children: ['another plugin'] } }
  const draw = (bodyRows: number) => ranchBand($, { surface: 'desktop', props: { bodyColumns: 60, scroll: { offset: 0, bodyRows } } }, async () => theirs)
  expect(await draw(1)).toBe(theirs)
  expect(S.ranchBandDrawnAt).toBeNull()
  const drawn = await draw(12)
  expect(S.ranchBandDrawnAt).toBe(40)
  expect(nodesOf(drawn).some((n) => n.type === 'Svg')).toBe(true)
  expect(JSON.stringify(drawn)).toContain('another plugin')
})

test('a tall mon in the back row of beds lies further forward, so all of it shows', () => {
  fresh({ stats: { onix: { xp: 125, caught: true }, snorlax: { xp: 125, caught: true } } })
  const random = seeded(31)
  ranchNow(0, { width: 160, height: 100 }, random)
  for (let k = 0; k < 3000; k++) {
    S.tick++
    stepRanch(23, random)
  }
  const back = S.ranch.residents.find((r) => r.bed === 0)
  expect(back.mood).toBe('nap')
  expect(SPRITES[back.name].height).toBeGreaterThan(barnOf(160).base + 8)
  expect(back.y).toBe(SPRITES[back.name].height)
})

test('dragged through sizes, the meadow keeps the ground it has till a size holds, then has it made anew', () => {
  fresh()
  ranchNow(0, { width: 200, height: 120 }, seeded(71))
  S.tick = 100
  const first = ranchBackSvg()
  // A size changed once, long after the last, is made at once
  S.tick = 300
  ranchNow(0, { width: 210, height: 120 }, seeded(71))
  const once = ranchBackSvg()
  expect(once).not.toBe(first)
  // Changed again at once, as a drag goes on, the ground stays till the size holds
  S.tick = 302
  ranchNow(0, { width: 220, height: 120 }, seeded(71))
  expect(ranchBackSvg()).toBe(once)
  expect(groundWaiting()).toBe(false)
  S.tick = 302 + 500 / TICK_MS
  expect(groundWaiting()).toBe(true)
  const held = ranchBackSvg()
  expect(held).not.toBe(once)
  expect(ranchBackSvg()).toBe(held)
  expect(groundWaiting()).toBe(false)
})

test('a meadow frame asked for and not drawn yet holds the next back, and one drawn lets the next go', async () => {
  fresh({ showAll: true, openTabs: new Set(['ranch']), tabsDirty: new Set(), tabDraws: new Map(), tick: 40, paneTrees: new Map(), nowMs: NOON, motion: 'balanced' })
  await drawRanch()
  S.ranch.saving = true
  const $ = { store: { get: async () => null, set: async () => {} } }
  const asked = () => S.tabDraws.get('ranch') ?? 0
  // The mons move every frame, but the desktop draws none of them
  for (let k = 0; k < 19; k++) {
    S.tick++
    stepRanchTab($)
  }
  expect(asked()).toBe(1)
  await drawRanch()
  for (let k = 0; k < 6; k++) {
    S.tick++
    stepRanchTab($)
  }
  expect(asked()).toBe(2)
})

// A ranch at a level, the gyms open, the badges won, and the Hall of Fame as given
function grownTo(level: number, extra: Record<string, unknown> = {}) {
  fresh({ ranchPoints: pointsFor(level), ranchSeed: 3, showAll: true, trainerMode: false, cozy: false, gyms: {}, league: { next: 0, run: [], fame: [] }, ranchHidden: [], ...extra })
}

test('the barn grows with the ranch: bigger at Lv. 4, a silo by it from Lv. 7, a weathervane over it at Lv. 10, its door and base staying put', () => {
  const barns = [1, 4, 7, 10].map((level) => {
    grownTo(level)
    return barnOf(200)
  })
  expect(barns.map((b) => b.right - b.left)).toEqual([26, 32, 38, 38])
  expect(barns.map((b) => b.base)).toEqual([15, 19, 19, 19])
  expect(new Set(barns.map((b) => b.door)).size).toBe(1)
  expect(barns[3].top).toBeLessThan(barns[2].top)
  expect(barns[3].art.slice(0, 2).join('')).toContain('y')
  expect(barns[2].art.join('')).not.toContain('y')
  // The path and the trails where they were before the barn grew
  const ways = (level: number) => {
    grownTo(level)
    const { path, trails } = decorOf(200, 140)
    return JSON.stringify([path, trails])
  }
  expect(ways(10)).toBe(ways(1))
})

test("the barn's cases show the badges won, each in its slot, the rest empty; Cozy mode and cases put away have windows", () => {
  grownTo(1, { gyms: { brock: 1, koga: 1 } })
  const cases = barnOf(200).art.join('')
  expect(cases).toContain('1')
  expect(cases).toContain('5')
  expect(cases).not.toMatch(/[2-46-8]/)
  expect(cases).toContain('z')
  for (const extra of [{ cozy: true }, { ranchHidden: ['badges'] }]) {
    grownTo(1, { gyms: { brock: 1, koga: 1 }, ...extra })
    const plain = barnOf(200).art.join('')
    expect(plain).not.toMatch(/[1-8z]/)
    expect(plain).toContain('WW')
  }
  // With the gyms still shut, no cases either
  grownTo(1, { showAll: false, trainerMode: true, trainerLevel: 1 })
  expect(barnOf(200).art.join('')).not.toContain('z')
})

test("the first Hall of Fame team stands in stone down the path, each kind once, the rest of the meadow as it stood but what gives way to it", () => {
  // The first layout, its path straight down, room either side of it
  grownTo(6, { ranchSeed: FIRST_SEED })
  const plain = decorOf(200, 140)
  grownTo(6, { ranchSeed: FIRST_SEED, league: { next: 0, run: [], fame: [{ at: NOON, team: ['charizard', 'pikachu', 'charizard', 'lapras'] }, { at: NOON + 1, team: ['mew'] }] } })
  const fame = decorOf(200, 140)
  const statues = fame.tall.filter((p: any) => p.brought === 'statues')
  expect(statues).toHaveLength(3)
  for (const statue of statues) {
    expect(statue.top).toBeGreaterThan(barnOf(200).base)
    // In stone, light, mid, and shadowed by its colors, its own dark lines carved in, so who it is shows
    expect(statue.art.join('')).toMatch(/^[.kKjJqZ]+$/)
    expect(new Set(statue.art.join('').replace(/[.KqZ]/g, '')).size).toBeGreaterThan(1)
    // Its outline and carved lines in an ink of their own, darker than a boulder's
    expect(statue.art.join('')).toContain('Z')
    // The outline: the top row's stone all of it, and each row's ends
    expect(statue.art[0].replace(/\./g, '')).toMatch(/^Z+$/)
    for (const row of statue.art.slice(0, -2)) expect(row.replace(/\./g, '').slice(-1)).toBe('Z')
  }
  // Either side of the path, by turns
  expect(statues.some((s: any) => s.right < fame.pathMiddle(s.base))).toBe(true)
  expect(statues.some((s: any) => s.left > fame.pathMiddle(s.base))).toBe(true)
  const overlap = (a: any, b: any) => a.left < b.right && b.left < a.right && a.top < b.base && b.top < a.base
  const kept = (d: any) => [...d.tall, ...d.flat].filter((p) => !p.brought).map((p) => [p.left, p.top].join())
  const now = new Set(kept(fame))
  for (const piece of [...plain.tall, ...plain.flat].filter((p: any) => !p.brought)) {
    expect(now.has([piece.left, piece.top].join()) || statues.some((s: any) => overlap(piece, s))).toBe(true)
  }
  for (const piece of [...fame.tall, ...fame.flat].filter((p: any) => p.brought !== 'statues')) expect(statues.some((s: any) => overlap(piece, s))).toBe(false)
  expect(earnedExtras()).toContain('statues')
  // Their card behind the mons
  ranchNow(0, { width: 200, height: 140 }, seeded(3))
  expect(ranchSights().map((s) => s.what)).toEqual(['statues', 'badges'])
  // Cozy mode, or put away, has none
  for (const extra of [{ cozy: true }, { ranchHidden: ['statues'] }]) {
    grownTo(6, { league: { next: 0, run: [], fame: [{ at: NOON, team: ['charizard'] }] }, ...extra })
    expect(decorOf(200, 140).tall.some((p: any) => p.brought === 'statues')).toBe(false)
  }
})

test('the cards of the barn and the statues come after the mons in the tab, and say the badges and the team', async () => {
  grownTo(6, { gyms: { brock: 1 }, league: { next: 0, run: [], fame: [{ at: NOON, team: ['charizard', 'pikachu'] }] }, openTabs: new Set(['ranch']), tabsDirty: new Set(), tick: 4000, paneTrees: new Map() })
  const spots = spotsOf(await drawRanch(100, 60))
  const looks = spots.filter((spot: any) => spot.press.startsWith('ranch-look-'))
  expect(spots.slice(-2)).toEqual(looks)
  expect(looks.find((spot: any) => spot.press === 'ranch-look-badges').card).toEqual(['🏅 Badges: 1 / 8', 'Boulder Badge'])
  const statues = looks.find((spot: any) => spot.press === 'ranch-look-statues').card
  expect(statues[0]).toBe('🗿 Hall of Fame')
  expect(statues.at(-1)).toBe('Charizard and Pikachu')
})

// Whether a mon of the ranch has its feet somewhere it may not be: on the barn, or, but a pond
// or a beach mon, in the water
function standsWrong(name: string, spot: { x: number, y: number }) {
  const { width, height } = S.ranch
  const barn = barnOf(width)
  const w = SPRITES[name].width
  const onBarn = spot.y <= barn.base && spot.x < barn.right && spot.x + w > barn.left
  const wet = !['pond', 'beach'].includes(zoneOf(name)) && [0, w / 2, w].some((dx) => decorOf(width, height).inPond(spot.x + dx, spot.y) <= 1.1)
  return onBarn || wet
}

test('day and night, on meadows big and small, no mon heads for the barn or, but the pond\'s own, into the water: not to a spot, a bed, nor beside a friend', () => {
  for (const [width, height, seed] of [[200, 140, 3], [120, 90, 11], [90, 70, 29], [70, 60, 47]]) {
    fresh({ ranchSeed: seed, stats: Object.fromEntries(['psyduck', 'magikarp', 'pidgey', 'rattata', 'geodude', 'oddish', 'pikachu', 'bulbasaur'].map((name) => [name, { xp: 125, caught: true }])), mon: 'charmander' })
    ranchNow(0, { width, height }, seeded(seed))
    const random = seeded(seed + 1)
    for (let k = 0; k < 4000; k++) {
      S.tick++
      stepRanch(k < 2000 ? 12 : 23, random)
      for (const r of S.ranch.residents) if (r.target && r.mood !== 'leave') expect(standsWrong(r.name, r.target)).toBe(false)
    }
  }
  // Eight beds a night on small meadows of many layouts, the pond now and then up by the barn
  for (let seed = 1; seed <= 60; seed++) {
    fresh({ ranchSeed: seed, ranchPoints: pointsFor(10), stats: Object.fromEntries(['pidgey', 'rattata', 'geodude', 'oddish', 'pikachu', 'bulbasaur', 'eevee', 'meowth', 'jigglypuff'].map((name) => [name, { xp: 125, caught: true }])), mon: 'charmander' })
    ranchNow(0, { width: 90, height: 70 }, seeded(seed))
    const random = seeded(seed + 1)
    for (let k = 0; k < 200; k++) {
      S.tick++
      stepRanch(23, random)
    }
    for (const r of S.ranch.residents) if (r.toBed) expect(standsWrong(r.name, r.target)).toBe(false)
  }
})

test('a meadow drawn smaller moves a mon it put on the barn or past an edge to where it may stand', () => {
  fresh()
  ranchNow(0, { width: 200, height: 140 }, seeded(5))
  const r = S.ranch.residents.find((one) => zoneOf(one.name) === 'meadow') ?? S.ranch.residents[0]
  Object.assign(r, { x: 100, y: 24, mood: 'stand', toBed: false })
  ranchNow(0, { width: 200, height: 50 }, seeded(5))
  expect(standsWrong(r.name, r)).toBe(false)
  expect(r.x).toBeLessThanOrEqual(200 - SPRITES[r.name].width)
})

test('ⓘ\'s words in the meadow\'s place draw again for nothing the mons do, the Extras over the meadow as it moves, and night minutes earn nothing', () => {
  fresh({ showAll: true, openTabs: new Set(['ranch']), tabsDirty: new Set(), tick: 30, ranchDrawnAt: 30, ranchSentSvg: null, ranchInfo: true, ranchOnBand: false, paneShown: false, nowMs: NOON })
  ranchNow(0, { width: 120, height: 100 }, seeded(29))
  stepRanchTab({})
  expect([...S.tabsDirty]).toEqual([])
  // The Extras over the meadow: it moves, drawn again
  Object.assign(S, { ranchInfo: false, ranchExtras: true, tabsDirty: new Set() })
  stepRanchTab({})
  expect([...S.tabsDirty]).toContain('ranch')
  S.ranchExtras = false
  // A minute's tick by night pushes no minute
  Object.assign(S, { nowMs: NOON + 11 * 3600 * 1000, tick: 1200 * 50, ranchDrawnAt: 1200 * 50 })
  S.ranch.events = []
  S.ranch.saving = true
  stepRanchTab({})
  expect(S.ranch.events.some((event: any) => event.kind === 'minute')).toBe(false)
  Object.assign(S, { nowMs: NOON, tick: 1200 * 51, ranchDrawnAt: 1200 * 51 })
  stepRanchTab({})
  expect(S.ranch.events.some((event: any) => event.kind === 'minute')).toBe(true)
  // With no mon able to come out, the minutes earn nothing
  S.ranch.events = []
  Object.assign(S, { stats: {}, tick: 1200 * 52, ranchDrawnAt: 1200 * 52 })
  stepRanchTab({})
  expect(S.ranch.residents).toEqual([])
  expect(S.ranch.events.some((event: any) => event.kind === 'minute')).toBe(false)
})

test("the Extras list sets the terrain: a biome grown back to its start size or grown, a new one not grown yet on or off", async () => {
  fresh({ showAll: true, openTabs: new Set(['ranch']), tabsDirty: new Set(), tick: 4000, paneTrees: new Map(), ranchExtras: true, ranchHidden: [], ranchSeed: FIRST_SEED, caughtKinds: ['jynx', 'lapras', ...kindsOf('forest')] })
  const shown = JSON.stringify(await drawRanch(100, 60))
  expect(shown).toContain('ranch-terrain:snow on')
  expect(shown).not.toContain('ranch-terrain:snow start')
  expect(shown).toContain('ranch-terrain:forest start')
  expect(shown).toContain('ranch-terrain:forest grown')
  // Each biome framed and named in its ground's hue, brighter on the dark theme, darker on the light
  expect(shown).toContain('"frame":"' + groundFrame('snow') + '"')
  expect(shown).toContain('"color":"' + groundFrame('forest') + '"')
  expect(groundFrame('forest')).toBe(S.ink === INKS.light ? '#2e8a3a' : '#5cbf60')
  S.ranchExtras = false
})

test('the turns go round fairly: the one off the meadow longest comes out next, the time each went in saved for every session', async () => {
  const many = Object.fromEntries(DEX.filter((key) => SPRITES[key]).slice(0, 16).map((name) => [name, { xp: 125, caught: true }]))
  for (let seed = 1; seed <= 12; seed++) {
    fresh({ stats: structuredClone(many), nowMs: NOON })
    const random = seeded(seed)
    const first = ranchNow(0, { width: 120, height: 100 }, random).residents.map((r) => r.name)
    // Those in the barn went in one after another, the first of them longest ago, in no order of the box's
    const pool = ranchCandidates().filter((name) => !first.includes(name)).sort(() => random() - 0.5)
    pool.forEach((name, k) => (S.ranchLastOut[name] = NOON - (pool.length - k) * 60000))
    expect(nextOutOf(pool)).toBe(pool[0])
    ranchNow(RANCH_TURN_MS, { width: 120, height: 100 }, random)
    for (let k = 0; k < 4000 && S.ranch.residents.some((r) => r.mood === 'leave'); k++) {
      S.tick++
      stepRanch(12, random)
    }
    const came = S.ranch.residents.map((r) => r.name).filter((name) => !first.includes(name))
    expect(came).toEqual([pool[0]])
  }
  // The one gone in is told, and saved, a later time saved by another session kept over it
  const out = S.ranch.events.find((e: any) => e.kind === 'out')
  expect(out).toMatchObject({ at: NOON })
  const { $, data } = store({ ranchLastOut: { [out.name]: NOON + 5, abra: 3 } })
  S.nowMs = NOON + 10
  S.ranch.events = [out, { ...out, name: 'zubat' }]
  await saveRanch($)
  // Abra, of another session's box maybe, kept
  expect(data.get('ranchLastOut')).toEqual({ [out.name]: NOON + 5, abra: 3, zubat: NOON })
  // None out before, they come out in an order of the player's own, not the box's
  const firsts = new Set([1, 2, 3, 4, 5].map((seed) => {
    fresh({ stats: structuredClone(many), nowMs: NOON, ranchSeed: seed })
    return ranchNow(0, { width: 120, height: 100 }, seeded(1)).residents.map((r) => r.name).sort().join()
  }))
  expect(firsts.size).toBeGreaterThan(1)
  expect([...firsts]).not.toContain(ranchCandidates().slice(0, RANCH_SIZE).sort().join())
})

test("another session's turns and level are read with this one's: each mon's later time, and the level reached cheered here too", async () => {
  fresh({ nowMs: NOON, ranchLastOut: { pidgey: NOON, rattata: NOON - 5000 }, ranchPoints: 0, ranchHidden: [] })
  // Read as a session starts, its level not known till then and no meadow out yet, no confetti
  const { $ } = store({ ranchProgress: { points: pointsFor(3), kinds: [] }, ranchLastOut: { pidgey: NOON - 9000, rattata: NOON, abra: 7 } })
  await readRanchProgress($)
  expect(S.ranchLastOut).toEqual({ pidgey: NOON, rattata: NOON, abra: 7 })
  expect(S.ranchCheer).toBeNull()
  ranchNow(0, { width: 160, height: 100 }, seeded(2))
  const before = ranchStamps().length
  const later = store({ ranchProgress: { points: pointsFor(4), kinds: [] }, ranchNew: { name: ranchPerks(4).decor.at(-1), at: NOON - 1000 } })
  await readRanchProgress(later.$)
  expect(S.ranchCheer.until).toBeGreaterThan(S.tick)
  expect(S.ranchNew).toEqual({ name: ranchPerks(4).decor.at(-1), at: NOON - 1000 })
  // Confetti over the meadow, gone once its time is up
  expect(ranchStamps().length).toBeGreaterThanOrEqual(before + 36)
  S.tick = S.ranchCheer.until
  expect(ranchStamps().length).toBeLessThan(before + 36)
})

test('a level reached here cheers, and what it brought shines on the meadow a day, saved for every session', async () => {
  const level = ranchPerks(2).decor.length > ranchPerks(1).decor.length ? 2 : 3
  fresh({ nowMs: NOON, ranchPoints: pointsFor(level - 1), ranchHidden: [], showAll: true, cozy: true })
  ranchNow(0, { width: 200, height: 140 }, seeded(5))
  const { $, data } = store({ ranchProgress: { points: pointsFor(level - 1), kinds: [] } })
  await addRanchPoints($, pointsFor(level) - pointsFor(level - 1))
  const brought = ranchPerks(level).decor.at(-1)
  expect(S.ranchCheer).not.toBeNull()
  expect(S.ranchNew).toMatchObject({ name: brought, at: NOON })
  await new Promise((done) => setTimeout(done, 0))
  expect(data.get('ranchNew')).toMatchObject({ name: brought, at: NOON })
  // A twinkle over it, but for a beat now and then, and none past the day
  S.ranchCheer = null
  const shining = (tick: number) => ((S.tick = tick), ranchStamps().length)
  const lit = shining(10)
  expect(shining(0)).toBe(lit - 1)
  S.nowMs = NOON + 25 * 3600 * 1000
  expect(shining(10)).toBe(lit - 1)
})

test('what happened on the ranch is kept, and told over the meadow once its tab is looked at again, a while', async () => {
  fresh({ nowMs: NOON, cozy: false, showAll: true, ranchPoints: pointsFor(3), openTabs: new Set(['ranch']), tabsDirty: new Set(), tick: 40, paneTrees: new Map() })
  ranchNow(0, { width: 120, height: 100 }, seeded(9))
  const { $, data } = store({ ranchProgress: { points: pointsFor(3), kinds: [] } })
  await addRanchPoints($, 4, ['pidgey'])
  const gained = (data.get('ranchProgress') as any).points - pointsFor(3)
  expect(gained).toBeGreaterThan(4)
  expect(data.get('ranchDigest')).toEqual([{ points: gained, kinds: 1, at: NOON }])
  // Entries since it was last looked at are summed; older ones are left out
  const since = NOON - 60000
  const digest = [{ points: 99, at: since - 1 }, { points: 5, at: since + 1 }, { berries: 1, at: since + 2 }, { berries: 1, at: since + 3 }, { finds: ['Potion', 'Antidote'], at: since + 4 }, { eggs: 1, at: since + 5 }, { kinds: 1, at: since + 6 }]
  Object.assign(S, { ranchLooked: since, ranchMeadowAt: S.tick - 1000 })
  const words = JSON.stringify(await drawRanch(40, 30, { ranchDigest: digest }))
  // What matters most first, as the row is cut to fit
  expect(words).toContain('Since you last looked: an Egg, found: Potion / Antidote, 1 new kind, 2 berries eaten, and +5 pts.')
  expect(S.ranchLooked).toBe(NOON)
  // Drawn again soon after, nothing new is told; the line stays its while, then goes
  S.paneTrees = new Map()
  expect(JSON.stringify(await drawRanch(40, 30, { ranchDigest: digest }))).toContain('Since you last looked')
  S.tick = S.ranchDigestShown.until
  stepRanchTab({})
  expect(S.ranchDigestShown).toBeNull()
  S.paneTrees = new Map()
  expect(JSON.stringify(await drawRanch(40, 30, { ranchDigest: digest }))).not.toContain('Since you last looked')
  // Nothing happened since, nothing is told
  Object.assign(S, { ranchLooked: NOON, ranchMeadowAt: S.tick - 1000, paneTrees: new Map() })
  expect(JSON.stringify(await drawRanch(40, 30, { ranchDigest: digest }))).not.toContain('Since you last looked')
})

test("the light over the meadow follows the hour: night's dark, dusk's and dawn's warmth, none by day, and fireflies at night", () => {
  fresh({ nowMs: NOON })
  expect(ranchLight(12, 160, 100)).toBeNull()
  expect(ranchLight(23, 160, 100)).toContain('#0a1030')
  expect(ranchLight(3, 160, 100)).toContain('#0a1030')
  expect(ranchLight(20, 160, 100)).toContain('#ff9a40')
  expect(ranchLight(6, 160, 100)).toContain('#ff9a40')
  // The fireflies glow over the night's dark, blinking, never at dusk
  const flies = (hour: number) => Math.max(...Array.from({ length: 20 }, (_, k) => ((S.tick = k * 9), (ranchLight(hour, 160, 100)!.match(/<rect /g) ?? []).length - 1)))
  expect(flies(23)).toBeGreaterThan(2)
  expect(flies(20)).toBe(0)
  const blinks = new Set(Array.from({ length: 20 }, (_, k) => ((S.tick = k * 9), ranchLight(23, 160, 100))))
  expect(blinks.size).toBeGreaterThan(1)
})

test("the Ranch's 📷 saves the meadow, its ground and its mons, as a page", async () => {
  fresh({ nowMs: NOON, ranchPoints: pointsFor(4) })
  const { $ } = store() as any
  expect((await ranchPhoto($)).text).toBe('Open the Ranch first.')
  ranchNow(0, { width: 120, height: 100 }, seeded(4))
  const files = new Map<string, string>()
  $.env = { get: async (name: string) => (name === 'USERPROFILE' ? 'C:/home' : undefined) }
  $.fs = { exists: async () => true, mkdir: async () => {}, write: async (path: string, text: string) => void files.set(path, text) }
  $.process = { run: async () => ({ exitCode: 0 }), spawn: async () => ({ exitCode: 0 }) }
  $.platform = { os: async () => 'windows' }
  await ranchPhoto($)
  const [page] = [...files.values()]
  expect(page).toContain(ranchBackSvg())
  expect(page).toContain(ranchSvg())
  expect(page).toContain('🏡 The Ranch, Lv. 4 · ')
  // At night, its light too
  S.nowMs = NOON + 11 * 3600 * 1000
  files.clear()
  await ranchPhoto($)
  expect([...files.values()][0]).toContain('#0a1030')
})

test('the 🏡 by the pane\'s 📷 and 🎧 shows once the Ranch is open, and opens its tab', () => {
  const elements = { Client: (props: any) => ({ type: 'Client', props }) } as any
  fresh({ showAll: true, cozy: true })
  expect(placedButtons().corner).toContain('ranch')
  expect(JSON.stringify(cornerButton(elements, 'ranch'))).toContain('"open-ranch"')
  fresh({ showAll: false, cozy: false, mode: 'trainer', trainerLevel: 1 })
  expect(placedButtons().corner).not.toContain('ranch')
})

test("a mon's card says it stays out while none of the box waits in the barn, as no turn comes", () => {
  const few = Object.fromEntries(MONS.slice(0, RANCH_SIZE).map((name) => [name, { xp: 125, caught: true }]))
  fresh({ stats: few, nowMs: NOON, showAll: true, openTabs: new Set(['ranch']), tabsDirty: new Set(), tick: 40, paneTrees: new Map() })
  ranchNow(NOON, { width: 160, height: 100 }, seeded(3))
  return drawRanch().then((tree) => {
    const cards = spotsOf(tree).filter((spot: any) => spot.press.startsWith('ranch-pet-')).map((spot: any) => choreless(spot.card).at(-1))
    expect(cards.length).toBe(RANCH_SIZE)
    expect(new Set(cards)).toEqual(new Set(['Stays out while none waits in the barn']))
  })
})

test('the fireflies blinking draw the tab again, the mons lying still, but not an empty ranch', () => {
  fresh({ nowMs: NOON + 11 * 3600 * 1000, tick: 600 })
  ranchNow(S.nowMs, { width: 160, height: 100 }, seeded(3))
  const light = ranchLight(23, 160, 100)
  Object.assign(S, { ranchSentSvg: ranchSvg(), ranchSentLight: light })
  expect(ranchTabMoved()).toBe(false)
  S.ranchSentLight = light + ' '
  expect(ranchTabMoved()).toBe(true)
  // None out, the tab says so in words, the light not drawn
  S.ranch.residents = []
  S.ranchSentSvg = ranchSvg()
  expect(ranchTabMoved()).toBe(false)
})

test('only a friendship that rose marks a mon fonder of you today, one already at the most left as it was', async () => {
  fresh({ nowMs: NOON, stats: { pidgey: { xp: 125, caught: true, friendship: 255 }, rattata: { xp: 125, caught: true, friendship: 100 } } })
  ranchNow(0, { width: 120, height: 100 }, seeded(47))
  const { $ } = store({ stats: { pidgey: { xp: 125, caught: true, friendship: 255 }, rattata: { xp: 125, caught: true, friendship: 100 } } })
  S.ranch.events = [{ kind: 'friend', names: ['pidgey', 'rattata'], amount: 1 }]
  await saveRanch($)
  expect(S.ranchFonder.has('rattata')).toBe(true)
  expect(S.ranchFonder.has('pidgey')).toBe(false)
})

test("a read of another session's points waits for this one's own, so it never takes back what was just earned", async () => {
  fresh({ nowMs: NOON, ranchPoints: pointsFor(3), ranchHidden: [] })
  const { $, data } = store({ ranchProgress: { points: pointsFor(3), kinds: [] } })
  // The first read of the points, as from another session's sync, answers late, after this one's write
  const get = $.store.get
  let reads = 0
  $.store.get = async (key: string) => {
    const value = await get(key)
    if (key === 'ranchProgress' && reads++ === 0) await new Promise((done) => setTimeout(done, 30))
    return value
  }
  const reading = readRanchProgress($)
  const earning = addRanchPoints($, 50)
  await Promise.all([earning, reading])
  expect(S.ranchPoints).toBe(pointsFor(3) + 50)
  expect((data.get('ranchProgress') as any).points).toBe(pointsFor(3) + 50)
})

test('what happens a few minutes apart goes in one entry, a new one once the tab was looked at, and only the desktop looks', async () => {
  fresh({ nowMs: NOON, cozy: false, showAll: true, ranchPoints: pointsFor(3), ranchLooked: NOON - 1000, openTabs: new Set(['ranch']), tabsDirty: new Set(), tick: 40, paneTrees: new Map() })
  const { $, data } = store({ ranchProgress: { points: pointsFor(3), kinds: [] } })
  // What happens while this session's meadow is looked at is seen as it happens, none noted
  S.ranchMeadowAt = S.tick
  await addRanchPoints($, 1)
  expect(data.get('ranchDigest')).toBeUndefined()
  S.ranchMeadowAt = S.tick - 10000
  await addRanchPoints($, 2)
  S.nowMs = NOON + 60000
  await addRanchPoints($, 3)
  expect(data.get('ranchDigest')).toEqual([{ points: 5, at: NOON + 60000 }])
  // Looked at since, in the same quarter hour, the next goes in an entry of its own
  S.ranchLooked = NOON + 61000
  S.nowMs = NOON + 120000
  await addRanchPoints($, 4)
  expect((data.get('ranchDigest') as any[]).map((e) => e.points)).toEqual([5, 4])
  // Another session's look saved since counts too
  data.set('ranchLooked', NOON + 130000)
  S.nowMs = NOON + 140000
  await addRanchPoints($, 2)
  expect((data.get('ranchDigest') as any[]).map((e) => e.points)).toEqual([5, 4, 2])
  // A quarter of an hour on, a new entry
  S.nowMs = NOON + 16 * 60000
  await addRanchPoints($, 1)
  expect((data.get('ranchDigest') as any[]).map((e) => e.points)).toEqual([5, 4, 2, 1])
  S.nowMs = NOON + 120000
  // A draw on another surface looks at nothing
  ranchNow(S.nowMs, { width: 120, height: 100 }, seeded(2))
  await drawRanch(40, 30, {}, 'terminal')
  expect(S.ranchLooked).toBe(NOON + 61000)
  await drawRanch(40, 30, {})
  expect(S.ranchLooked).toBe(NOON + 120000)
})

test('at night, all asleep, no turns are taken and no friendship of time asked for, the card saying so', async () => {
  // No fire mon out to warm the night
  fresh({ stats: Object.fromEntries(Object.entries(structuredClone(stats)).filter(([name]) => name !== 'charmander')), nowMs: NOON + 11 * 3600 * 1000, showAll: true, openTabs: new Set(['ranch']), tabsDirty: new Set(), tick: 40, paneTrees: new Map() })
  const random = seeded(7)
  ranchNow(0, { width: 120, height: 100 }, random)
  S.ranch.events = []
  ranchNow(RANCH_TURN_MS * 3, { width: 120, height: 100 }, random)
  expect(S.ranch.residents.filter((r) => r.mood === 'leave')).toHaveLength(0)
  for (let k = 0; k < FRIEND_TICKS + 1; k++) {
    S.tick++
    stepRanch(23, random)
  }
  expect(S.ranch.events.filter((e: any) => e.kind === 'friend')).toEqual([])
  const cards = spotsOf(await drawRanch()).filter((spot: any) => spot.press.startsWith('ranch-pet-')).map((spot: any) => choreless(spot.card).at(-1))
  expect(new Set(cards)).toEqual(new Set(['Asleep here till 6:00']))
  // Morning come, the turn waiting is taken
  S.nowMs = NOON
  ranchNow(RANCH_TURN_MS * 3, { width: 120, height: 100 }, random)
  expect(S.ranch.residents.filter((r) => r.mood === 'leave')).toHaveLength(1)
})

test("a mon's time is kept as it comes out, so those out as a session ends wait their turn in the next", () => {
  fresh({ nowMs: NOON })
  ranchNow(0, { width: 120, height: 100 }, seeded(3))
  const out = S.ranch.residents.map((r) => r.name)
  expect(out.every((name) => S.ranchLastOut[name] === NOON)).toBe(true)
  expect(S.ranch.events.filter((e: any) => e.kind === 'out').map((e: any) => e.name).sort()).toEqual([...out].sort())
  // A new session, its mons out before: those in the barn come out first
  const lastOut = { ...S.ranchLastOut }
  fresh({ nowMs: NOON + RANCH_TURN_MS / 2, ranchLastOut: lastOut })
  const next = ranchNow(0, { width: 120, height: 100 }, seeded(4)).residents.map((r) => r.name)
  const waited = ranchCandidates().filter((name) => !out.includes(name))
  expect(next.filter((name) => waited.includes(name))).toHaveLength(Math.min(waited.length, RANCH_SIZE))
})

test("a mon's card counts its place in the turns, says one on its way in is going, and the kept one stays", async () => {
  fresh({ nowMs: NOON, showAll: true, openTabs: new Set(['ranch']), tabsDirty: new Set(), tick: 40, paneTrees: new Map(), ranchPoints: pointsFor(6) })
  ranchNow(NOON, { width: 160, height: 100 }, seeded(3))
  S.ranch.residents.forEach((r, k) => (r.since = k))
  const card = async () => Object.fromEntries(spotsOf(await drawRanch()).filter((spot: any) => spot.press.startsWith('ranch-pet-')).map((spot: any) => [spot.press.slice(10), choreless(spot.card).at(-1)]))
  const [first, second] = S.ranch.residents.map((r) => r.name)
  const cards = await card()
  expect(cards[first]).toBe('Back in the barn in about 10 min')
  expect(cards[second]).toBe('Back in the barn in about 20 min')
  // The first off to the barn: going, and the next the first in line
  S.ranch.residents[0].mood = 'leave'
  S.paneTrees = new Map()
  S.tick += 40
  const after = await card()
  expect(after[first]).toBe('On its way into the barn')
  expect(after[second]).toBe('Back in the barn in about 10 min')
  // Kept for good from Lv. 5
  S.ranchKept = second
  S.paneTrees = new Map()
  S.tick += 40
  expect((await card())[second]).toBe('🏡 Kept on the Ranch for good')
})

test("the busy line pushes the meadow down rather than shrinking it, so its things stay where they stand", async () => {
  fresh({ showAll: true, openTabs: new Set(['ranch']), tabsDirty: new Set(), tick: 40, paneTrees: new Map(), clientsFaulted: false })
  const height = async () => nodesOf(await drawRanch()).find((n) => n.type === 'Svg')?.props.height
  const calm = await height()
  S.clientsFaulted = true
  S.paneTrees = new Map()
  S.tick += 40
  expect(await height()).toBe(calm)
  S.clientsFaulted = false
})

test("the Extras or ⓘ's words looked at tell nothing of what happened and look at no meadow; a new session tells only what came after the last look saved", async () => {
  fresh({ nowMs: NOON, showAll: true, openTabs: new Set(['ranch']), tabsDirty: new Set(), tick: 40, paneTrees: new Map(), ranchInfo: true, ranchLooked: NOON - 120000, ranchMeadowAt: -1000 })
  ranchNow(NOON, { width: 160, height: 100 }, seeded(3))
  const digest = [{ points: 7, at: NOON - 60000 }]
  expect(JSON.stringify(await drawRanch(40, 30, { ranchDigest: digest }))).not.toContain('Since you last looked')
  expect(S.ranchLooked).toBe(NOON - 120000)
  // Back on the meadow it's told
  S.ranchInfo = false
  S.paneTrees = new Map()
  expect(JSON.stringify(await drawRanch(40, 30, { ranchDigest: digest }))).toContain('Since you last looked: +7 pts.')
  // A session started anew, the look another saved after it: nothing told
  fresh({ nowMs: NOON, showAll: true, openTabs: new Set(['ranch']), tabsDirty: new Set(), tick: 40, paneTrees: new Map(), ranchLooked: null })
  ranchNow(NOON, { width: 160, height: 100 }, seeded(3))
  expect(JSON.stringify(await drawRanch(40, 30, { ranchDigest: digest, ranchLooked: NOON - 30000 }))).not.toContain('Since you last looked')
})

test("the meadow's look is saved for the sessions after once a minute while looked at, the later kept", () => {
  fresh({ nowMs: NOON, showAll: true, openTabs: new Set(['ranch']), tabsDirty: new Set(), tick: 40, paneTrees: new Map(), ranchLooked: NOON })
  ranchNow(NOON, { width: 160, height: 100 }, seeded(3))
  const { $, data } = store({ ranchLooked: NOON - 5000 })
  const until = async (done: () => boolean) => {
    for (let k = 0; k < 50 && !done(); k++) await new Promise((next) => setTimeout(next, 0))
  }
  stepRanchTab($)
  return until(() => data.get('ranchLooked') === NOON).then(async () => {
    expect(data.get('ranchLooked')).toBe(NOON)
    expect(S.ranchLookedSaved).toBe(NOON)
    data.set('ranchLooked', NOON + 999)
    S.ranchLooked = NOON + 70000
    stepRanchTab($)
    await until(() => data.get('ranchLooked') === NOON + 70000)
    expect(data.get('ranchLooked')).toBe(NOON + 70000)
    // A later look another session saved stays, unless it's ahead of the clock
    data.set('ranchLooked', NOON + 100000)
    S.ranchLooked = NOON + 140000
    S.nowMs = NOON + 145000
    stepRanchTab($)
    await until(() => data.get('ranchLooked') === NOON + 140000)
    expect(data.get('ranchLooked')).toBe(NOON + 140000)
    // One saved ahead of the clock, as a clock set back leaves, is written over
    data.set('ranchLooked', NOON + 999999)
    S.ranchLooked = NOON + 210000
    S.nowMs = NOON + 215000
    stepRanchTab($)
    await until(() => data.get('ranchLooked') === NOON + 210000)
    expect(data.get('ranchLooked')).toBe(NOON + 210000)
    // A later one, not ahead of the clock, stays
    data.set('ranchLooked', NOON + 999999)
    S.ranchLooked = NOON + 280000
    S.nowMs = NOON + 2000000
    stepRanchTab($)
    await until(() => false)
    expect(data.get('ranchLooked')).toBe(NOON + 999999)
  })
})

test("a failed note of what happened never costs the level, the Egg, or the berry's points", async () => {
  const level = 3
  fresh({ nowMs: NOON, ranchPoints: pointsFor(level - 1), ranchHidden: [], showAll: true, cozy: true, ranchMeadowAt: null })
  ranchNow(0, { width: 200, height: 140 }, seeded(5))
  const { $, data } = store({ ranchProgress: { points: pointsFor(level - 1), kinds: [] } }) as any
  const set = $.store.set
  $.store.set = async (key: string, value: unknown) => (key === 'ranchDigest' ? Promise.reject(new Error('disk')) : set(key, value))
  $.log = { error() {}, warn() {}, info() {} }
  await addRanchPoints($, pointsFor(level) - pointsFor(level - 1))
  expect(S.ranchPoints).toBe(pointsFor(level))
  expect(S.ranchCheer).not.toBeNull()
  expect((data.get('ranchProgress') as any).points).toBe(pointsFor(level))
})

test("the session's first read of the ranch's level cheers for nothing, and an older shine read never takes a newer one's place", async () => {
  fresh({ nowMs: NOON, ranchPoints: 0, ranchHidden: [], ranchRead: false, ranchNew: { name: 'well', at: NOON } })
  ranchNow(0, { width: 160, height: 100 }, seeded(2))
  const { $ } = store({ ranchProgress: { points: pointsFor(5), kinds: [] }, ranchNew: { name: 'bench', at: NOON - 5000 } })
  await readRanchProgress($)
  expect(S.ranchCheer).toBeNull()
  expect(S.ranchNew).toEqual({ name: 'well', at: NOON })
})

test("ⓘ's words and the Extras are asked to draw again now and then, and while not drawn count as the band does", () => {
  fresh({ nowMs: NOON + 60000, showAll: true, openTabs: new Set(['ranch']), tabsDirty: new Set(), tick: 1000, paneTrees: new Map(), ranchInfo: true, ranchLookedSaved: Infinity, ranchDrawnAt: 0 })
  ranchNow(S.nowMs, { width: 160, height: 100 }, seeded(3))
  S.ranch.events = []
  stepRanchTab({})
  expect([...S.tabsDirty]).toContain('ranch')
  // Not drawn since it was asked, out of sight: a minute off the band's beat earns nothing
  S.tick = 1200
  S.ranch.saving = true
  stepRanchTab({})
  expect(S.ranch.events.filter((e: any) => e.kind === 'minute')).toEqual([])
  // Drawn as asked, in sight: the minute counts
  S.ranchDrawnAt = 2201
  S.tick = 2400
  S.nowMs = NOON + 2 * 60000 + 60000
  stepRanchTab({})
  expect(S.ranch.events.filter((e: any) => e.kind === 'minute')).toHaveLength(1)
})

test('looked at again with nothing new, a line of what happened still on show stays its while', async () => {
  fresh({ nowMs: NOON, showAll: true, openTabs: new Set(['ranch']), tabsDirty: new Set(), tick: 400, paneTrees: new Map(), ranchLooked: NOON, ranchMeadowAt: -1000 })
  ranchNow(NOON, { width: 160, height: 100 }, seeded(3))
  S.ranchDigestShown = { line: 'Since you last looked: +3 pts.', until: S.tick + 1000 }
  expect(JSON.stringify(await drawRanch(40, 30, { ranchDigest: [] }))).toContain('Since you last looked: +3 pts.')
  expect(S.ranchDigestShown).not.toBeNull()
})

test("the times the mons came out are saved in one write a batch, the later of each kept", async () => {
  fresh({ nowMs: NOON })
  ranchNow(0, { width: 120, height: 100 }, seeded(3))
  const { $, data } = store({ ranchLastOut: { pidgey: NOON + 9, ghost: 4 } }) as any
  const set = $.store.set
  const writes: string[] = []
  $.store.set = async (key: string, value: unknown) => (writes.push(key), set(key, value))
  S.nowMs = NOON + 10
  S.ranch.events = [{ kind: 'out', name: 'pidgey', at: NOON }, { kind: 'out', name: 'rattata', at: NOON }, { kind: 'out', name: 'abra', at: NOON }]
  await saveRanch($)
  expect(writes.filter((key) => key === 'ranchLastOut')).toHaveLength(1)
  // The later kept, none dropped, not even one of another session's box
  expect(data.get('ranchLastOut')).toEqual({ pidgey: NOON + 9, ghost: 4, rattata: NOON, abra: NOON })
})

test('a look that told what happened is saved at the next step', async () => {
  fresh({ nowMs: NOON, showAll: true, openTabs: new Set(['ranch']), tabsDirty: new Set(), tick: 400, paneTrees: new Map(), ranchLooked: NOON - 60000, ranchLookedSaved: NOON - 1000, ranchMeadowAt: -1000 })
  ranchNow(NOON, { width: 160, height: 100 }, seeded(3))
  await drawRanch(40, 30, { ranchDigest: [{ points: 3, at: NOON - 30000 }] })
  expect(S.ranchDigestShown).not.toBeNull()
  expect(S.ranchLookedSaved).toBeNull()
})

test("an empty read of the ranch's points, as a lost store file gives, puts back the points this session holds rather than starting over", async () => {
  fresh({ nowMs: NOON, ranchPoints: pointsFor(6), ranchKinds: ['pidgey'], ranchHidden: [] })
  const { $, data } = store({})
  await addRanchPoints($, 1)
  expect((data.get('ranchProgress') as any).points).toBe(pointsFor(6) + 1)
  expect((data.get('ranchProgress') as any).kinds).toEqual(['pidgey'])
  expect(S.ranchPoints).toBe(pointsFor(6) + 1)
})

test("a restore landing while points are added is never written over", async () => {
  fresh({ nowMs: NOON, ranchPoints: pointsFor(6), ranchHidden: [], restoredSeen: null })
  const { $, data } = store({ ranchProgress: { points: pointsFor(6), kinds: [] } }) as any
  const get = $.store.get
  let landed = false
  $.store.get = async (key: string) => {
    const value = await get(key)
    if (key === 'ranchProgress' && !landed) {
      landed = true
      data.set(RESTORED_AT_KEY, NOON + 5)
      data.set('ranchProgress', { points: 10, kinds: [] })
    }
    return value
  }
  await addRanchPoints($, 1)
  expect((data.get('ranchProgress') as any).points).toBe(10)
})

test("points another session wrote from the same read over this one's are added to anew, and its level told by one session alone", async () => {
  fresh({ nowMs: NOON, ranchPoints: 100, ranchHidden: [] })
  const { $, data } = store({ ranchProgress: { points: 100, kinds: [], seq: 4 } }) as any
  const set = $.store.set
  let other = false
  $.store.set = async (key: string, value: unknown) => {
    await set(key, value)
    // Another session, reading the same points, writes its own two right after
    if (key === 'ranchProgress' && !other) {
      other = true
      await set(key, { points: 102, kinds: [], seq: 5, by: 'other' })
    }
  }
  await addRanchPoints($, 1)
  expect((data.get('ranchProgress') as any).points).toBe(103)
  // A level another session told already: confetti here, no toast, Journal, nor shine saved
  fresh({ nowMs: NOON, ranchPoints: pointsFor(2), ranchHidden: [], ranchCheer: null })
  const told = store({ ranchProgress: { points: pointsFor(2), kinds: [] }, ranchLevelTold: { value: 3, by: 'other' } }) as any
  await addRanchPoints(told.$, pointsFor(3) - pointsFor(2))
  expect(S.ranchCheer).not.toBeNull()
  expect(told.data.get('ranchNew')).toBeUndefined()
  expect(told.data.get('journal')).toBeUndefined()
})

test("a time or a look ahead of the clock, as a clock set back leaves, is none: that mon comes out soon, and what happened is told", async () => {
  fresh({ nowMs: NOON, ranchLastOut: { abra: NOON + 24 * 3600 * 1000, pidgey: NOON - 1000, rattata: NOON - 2000 } })
  expect(nextOutOf(['pidgey', 'rattata', 'abra'])).toBe('abra')
  // Read from the save, one ahead isn't taken
  fresh({ nowMs: NOON, ranchLastOut: {} })
  await readRanchProgress(store({ ranchLastOut: { abra: NOON + 99999, pidgey: NOON - 5 } }).$)
  expect(S.ranchLastOut).toEqual({ pidgey: NOON - 5 })
  // A look saved ahead silences nothing
  fresh({ nowMs: NOON, showAll: true, openTabs: new Set(['ranch']), tabsDirty: new Set(), tick: 400, paneTrees: new Map(), ranchLooked: null, ranchMeadowAt: -1000 })
  ranchNow(NOON, { width: 160, height: 100 }, seeded(3))
  expect(JSON.stringify(await drawRanch(40, 30, { ranchDigest: [{ points: 4, at: NOON - 60000 }], ranchLooked: NOON + 3600000 }))).toContain('Since you last looked: +4 pts.')
})

test('with no mon able to come out, what happened is neither told nor taken as looked at', async () => {
  fresh({ nowMs: NOON, stats: {}, showAll: true, openTabs: new Set(['ranch']), tabsDirty: new Set(), tick: 400, paneTrees: new Map(), ranchLooked: NOON - 60000, ranchMeadowAt: -1000 })
  const words = JSON.stringify(await drawRanch(40, 30, { ranchDigest: [{ points: 4, at: NOON - 30000 }] }))
  expect(words).toContain('No mon of your box')
  expect(S.ranchDigestShown).toBeNull()
  expect(S.ranchLooked).toBe(NOON - 60000)
})

test("a berry's points are claimed by when it dropped, so two eaten in the same minute of the clock both count", async () => {
  fresh({ nowMs: NOON + 70000, ranchPoints: pointsFor(4), ranchHidden: [] })
  ranchNow(0, { width: 120, height: 100 }, seeded(3))
  const { $, data } = store({ ranchProgress: { points: pointsFor(4), kinds: [] } })
  S.ranch.events = [{ kind: 'points', amount: 1, berry: true, at: NOON + 2000 }, { kind: 'points', amount: 1, berry: true, at: NOON + 62000 }]
  await saveRanch($)
  expect((data.get('ranchProgress') as any).points).toBe(pointsFor(4) + 2)
  // The same berry claimed twice, as two sessions dropping one in the same minute, counts once
  S.ranch.events = [{ kind: 'points', amount: 1, berry: true, at: NOON + 63000 }]
  await saveRanch($)
  expect((data.get('ranchProgress') as any).points).toBe(pointsFor(4) + 2)
  // A berry dropped is stamped with when
  S.ranch.berry = null
  for (let k = 0; k < BERRY_EVERY_TICKS * 2 && !S.ranch.berry; k++) {
    S.tick++
    stepRanch(12, seeded(k + 1))
  }
  expect(S.ranch.berry?.at).toBe(S.nowMs)
})

test("the times the mons came out are left as they are while a restore is written back", async () => {
  fresh({ nowMs: NOON })
  ranchNow(0, { width: 120, height: 100 }, seeded(3))
  const { $, data } = store({ [RESTORED_AT_KEY]: { restoring: NOON } })
  S.ranch.events = [{ kind: 'out', name: 'pidgey', at: NOON }]
  await saveRanch($)
  expect(data.get('ranchLastOut')).toBeUndefined()
})

test("an Egg the ranch's pair finds earns the ranch its points", async () => {
  const fond = { xp: 125, caught: true, friendship: 160 }
  fresh({ nowMs: NOON, cozy: false, showAll: true, egg: null, ranchPoints: pointsFor(3), ranchHidden: [], stats: { pidgey: fond, rattata: fond } })
  ranchNow(0, { width: 120, height: 100 }, seeded(3))
  const { $, data } = store({ ranchProgress: { points: pointsFor(3), kinds: [] } })
  S.ranch.events = [{ kind: 'egg', pair: ['pidgey', 'rattata'] }]
  await saveRanch($)
  expect(data.get('egg')).toBeTruthy()
  expect((data.get('ranchProgress') as any).points).toBe(pointsFor(3) + 25)
})

test('a plain meadow, its mons as sent, is not asked to draw again on the beat the Extras and ⓘ are', () => {
  fresh({ nowMs: NOON, showAll: true, openTabs: new Set(['ranch']), tabsDirty: new Set(), tick: 1000, paneTrees: new Map(), ranchInfo: false, ranchExtras: false, ranchLookedSaved: Infinity, ranchDrawnAt: 999 })
  ranchNow(S.nowMs, { width: 160, height: 100 }, seeded(3))
  for (const r of S.ranch.residents) Object.assign(r, { mood: 'nap', target: null, until: 1e9 })
  S.ranch.events = []
  S.ranch.saving = true
  stepRanch(12, seeded(1), true)
  Object.assign(S, { ranchSentSvg: ranchSvg(), ranchSentLight: null, tabsDirty: new Set() })
  stepRanchTab({})
  expect([...S.tabsDirty]).toEqual([])
})

test("with debug on, the layout buttons have a row of their own under the title's, the meadow shorter for it, so the title row stays in the tab", async () => {
  fresh({ showAll: true, openTabs: new Set(['ranch']), tabsDirty: new Set(), tick: 40, paneTrees: new Map(), probe: false })
  const tab = (tree: unknown) => nodesOf(tree).find((n) => n.type === 'Box' && n.props.paddingX === 1)
  const height = (tree: unknown) => nodesOf(tree).find((n) => n.type === 'Svg')?.props.height
  const plain = await drawRanch(90)
  S.probe = true
  S.paneTrees = new Map()
  S.tick += 40
  const debug = await drawRanch(90)
  expect(JSON.stringify(tab(debug).props.children[0])).not.toContain('ranch-layout')
  expect(JSON.stringify(tab(debug).props.children[1])).toContain('ranch-layout')
  // None with debug off; with it, the framed row, the row between, and debug's DEBUG row under the tab
  expect(tab(plain).props.children[1].props.height).toBe(2)
  // The meadow the rows left: the title's framed row, the gap, the two rows of words, the gap,
  // and the 📷's two
  expect(height(plain) / DESKTOP_LINE_PX).toBe(30 - (1 + FRAME_ROWS + 1 + 2 + 1 + 2))
  expect(tab(debug).props.children.length).toBe(tab(plain).props.children.length + 1)
  expect((height(plain) - height(debug)) / DESKTOP_LINE_PX).toBe(1 + FRAME_ROWS + 1 + 1)
  expect(tab(debug).props.minHeight).toBe(tab(plain).props.minHeight - 1)
  S.probe = false
})

test("a title row button's tip is told in the row under it while the pointer is over it, the button as wide as ever", async ($, on) => {
  const { clock } = await startedWith($, on, { mon: 'pikachu', mode: 'free', stats: { ...stats, pikachu: { xp: 125, caught: true } } })
  const ranch = await mount($, 'ranch', 'Ranch')
  const band = () => ranch.drawn().then((tree: unknown) => propsOf(nodesOf(tree).find((n) => n.type === 'Client' && JSON.stringify(n).includes('"ranch-band"'))).props)
  const props = await band()
  expect(props.hoverKey).toBe('ranch-tip:band')
  expect(props.buttons.every((b: any) => b.tip === undefined)).toBe(true)
  await ranch.post({ hover: 'ranch-tip:band', over: true }, { in: 'ranch-band' })
  await clock.advance(100)
  expect(JSON.stringify(await ranch.drawn())).toContain('The Ranch on the band while your mon is in the pane')
  await ranch.post({ hover: 'ranch-tip:band', over: false }, { in: 'ranch-band' })
  await clock.advance(100)
  expect(JSON.stringify(await ranch.drawn())).not.toContain('The Ranch on the band while your mon is in the pane')
})

test("the corner's 📷, 📞, 🧪, and 🏡 tell their words over the corner while the pointer is over one, so no button beside them moves", async ($, on) => {
  const { clock } = await startedWith($, on, { mon: 'pikachu', mode: 'free', stats: { ...stats, pikachu: { xp: 125, caught: true } } })
  const view = await mount($, 'pokemon', 'Pokémon')
  const client = (key: string) => view.drawn().then((tree: unknown) => propsOf(nodesOf(tree).find((n) => n.type === 'Client' && JSON.stringify(n).includes('"' + key + '"'))).props)
  const clientKeys = { photo: 'photo', phone: 'phone', 'open-lab': 'lab-corner', 'open-ranch': 'ranch-corner' }
  for (const [key, hover, words] of [['photo', 'corner-photo', 'Photo of the scene'], ['phone', 'corner-phone', 'Phone'], ['open-lab', 'corner-lab', "Professor Oak's Lab"], ['open-ranch', 'corner-ranch', 'The Ranch']]) {
    const props = await client(key)
    expect(props.hoverKey).toBe(hover)
    expect(props.buttons.every((b: any) => b.tip === undefined && !b.tipBefore)).toBe(true)
    await view.post({ hover, over: true }, { in: clientKeys[key] })
    await clock.advance(100)
    expect(JSON.stringify(await view.drawn())).toContain('"' + words + '"')
    // Hung from its own button's box, ending over it, however wide the desktop draws the buttons
    // after it
    const kids = (n: any) => n.children ?? propsOf(n).children ?? []
    const holder = nodesOf(await view.drawn()).find((n) => n.type === 'Box' && kids(n).some((c: any) => propsOf(c).position === 'absolute' && JSON.stringify(c).includes('"' + words + '"')))
    expect(propsOf(kids(holder)[0]).key).toContain(clientKeys[key])
    expect(propsOf(kids(holder)[1]).right).toBe(0)
    await view.post({ hover, over: false }, { in: clientKeys[key] })
    await clock.advance(100)
    expect(JSON.stringify(await view.drawn())).not.toContain('"' + words + '"')
  }
})

test("the Ranch's 📷 stands in the corner under the meadow, not in its title row, its words over it while the pointer is", async () => {
  fresh({ showAll: true, openTabs: new Set(['ranch']), tabsDirty: new Set(), tick: 40, paneTrees: new Map(), probe: false, ranchTip: null })
  const tab = (tree: unknown) => nodesOf(tree).find((n) => n.type === 'Box' && n.props.paddingX === 1)
  const tree = await drawRanch()
  const children = tab(tree).props.children
  expect(JSON.stringify(children[0])).not.toContain('ranch-photo')
  // At the tab's very bottom: last, pushed down, the tab as tall as its rows
  const below = JSON.stringify(children.at(-1))
  expect(below).toContain('ranch-photo')
  expect(children.at(-1).props.flexGrow).toBe(1)
  expect(tab(tree).props.minHeight).toBe(30)
  expect(below).not.toContain('Photo of the Ranch')
  pointAtRanchButton('photo', true)
  S.paneTrees = new Map()
  S.tick += 40
  expect(JSON.stringify(tab(await drawRanch()).props.children.at(-1))).toContain('Photo of the Ranch')
  // Not told in the row under the title, as that row's buttons' tips are
  expect(JSON.stringify(tab(await drawRanch()).props.children[1])).not.toContain('Photo of the Ranch')
  pointAtRanchButton('photo', false)
})

test("the statues stand as Extras sets them: the Hall of Fame's winners, its whole team kept since 0.91, or none", async () => {
  const league = { next: 0, run: [], fame: [{ at: NOON, team: ['charizard', 'charizard'] }, { at: NOON + 1, team: ['mew'], party: ['blastoise', 'pikachu', 'venusaur'] }] }
  fresh({ showAll: true, cozy: false, league, ranchHidden: [], ranchStatueTeam: false })
  expect(fameTeam()).toEqual(['charizard'])
  S.ranchStatueTeam = true
  expect(fameTeam()).toEqual(['blastoise', 'pikachu', 'venusaur'])
  // None kept yet: its winners, and Extras says so
  fresh({ showAll: true, cozy: false, league: { next: 0, run: [], fame: [{ at: NOON, team: ['charizard'] }] }, ranchHidden: [], ranchStatueTeam: true, ranchExtras: true, openTabs: new Set(['ranch']), tabsDirty: new Set(), tick: 40, paneTrees: new Map() })
  expect(fameTeam()).toEqual(['charizard'])
  const words = JSON.stringify(await drawRanch())
  expect(words).toContain('"ranch-now:ranch-show:statues team"')
  expect(words).toContain('"ranch-show:statues winners"')
  expect(words).toContain('"ranch-show:statues off"')
  expect(words).toContain('The whole team stands from your next Hall of Fame on')
  // The radio chosen as set
  const chosen = (tree: string) => [...tree.matchAll(/"key":"ranch-now:ranch-show:statues (\w+)","label":"● /g)].map((m) => m[1])
  expect(chosen(words)).toEqual(['team'])
  S.ranchHidden = ['statues']
  S.paneTrees = new Map()
  S.tick += 40
  expect(chosen(JSON.stringify(await drawRanch()))).toEqual(['off'])
  // With a party kept, no waiting line
  Object.assign(S, { ranchHidden: [], league: { next: 0, run: [], fame: [{ at: NOON, team: ['charizard'], party: ['charizard', 'pikachu'] }] }, paneTrees: new Map() })
  S.tick += 40
  expect(JSON.stringify(await drawRanch())).not.toContain('The whole team stands from your next Hall of Fame on')
  // Chosen, saved for every session; off puts them away
  const { $, data } = store({ ranchHidden: [] })
  await setStatues($, 'winners')
  expect(data.get('ranchStatueTeam')).toBe(false)
  expect(S.ranchStatueTeam).toBe(false)
  await setStatues($, 'team')
  expect(data.get('ranchStatueTeam')).toBe(true)
  await setStatues($, 'off')
  expect(data.get('ranchHidden')).toContain('statues')
  expect(data.get('ranchStatueTeam')).toBe(true)
  // Winners or the team bring them back
  await setStatues($, 'winners')
  expect(data.get('ranchHidden')).not.toContain('statues')
  // Read in another session, either way, the tabs drawn anew
  fresh({ ranchStatueTeam: false })
  const version = S.paneVersion
  await readRanchProgress(store({ ranchStatueTeam: true }).$)
  expect(S.ranchStatueTeam).toBe(true)
  expect(S.paneVersion).toBeGreaterThan(version)
  await readRanchProgress(store({ ranchStatueTeam: false }).$)
  expect(S.ranchStatueTeam).toBe(false)
  // A party with no mon to draw falls back to the winners
  Object.assign(S, { ranchStatueTeam: true, league: { next: 0, run: [], fame: [{ at: NOON, team: ['charizard'], party: ['constructor', 7, 'nosuchmon'] }] } })
  expect(fameTeam()).toEqual(['charizard'])
  S.ranchStatueTeam = false
})

test("the title row's 📌 and 🧺 are icons alone, so the row fits the tab, the 📌 framed gold while on the band, their words told under the row", async () => {
  fresh({ showAll: true, openTabs: new Set(['ranch']), tabsDirty: new Set(), tick: 40, paneTrees: new Map(), ranchOnBand: false, ranchTip: null })
  const client = (tree: unknown, key: string) => nodesOf(tree).find((n) => n.type === 'Client' && n.props.key?.includes(key))?.props.props.buttons[0]
  let tree = await drawRanch()
  expect(client(tree, 'ranch-band')).toMatchObject({ label: '📌', frame: 'inactive' })
  expect(client(tree, 'ranch-extras')).toMatchObject({ label: '🧺' })
  S.ranchOnBand = true
  pointAtRanchButton('band', true)
  S.paneTrees = new Map()
  S.tick += 40
  tree = await drawRanch()
  expect(client(tree, 'ranch-band').frame).toBe('warning')
  expect(JSON.stringify(tree)).toContain('📌 Take off the band: The Ranch on the band while your mon is in the pane')
  pointAtRanchButton('band', false)
  S.ranchOnBand = false
})

test("the title row's ⓘ, 📌, and 🧺 all tell their tips under the row, and moving from one to another keeps the one now under the pointer", async () => {
  fresh({ showAll: true, openTabs: new Set(['ranch']), tabsDirty: new Set(), tick: 40, paneTrees: new Map(), ranchTip: null, ranchInfo: false, ranchExtras: false })
  const tab = (tree: unknown) => nodesOf(tree).find((n) => n.type === 'Box' && n.props.paddingX === 1)
  const tree = await drawRanch(90)
  for (const [key, hover] of [['ranch-info', 'info'], ['ranch-band', 'band'], ['ranch-extras', 'extras']]) {
    const client = nodesOf(tree).find((n) => n.type === 'Client' && n.props.key?.includes(key))
    expect(client.props.props.hoverKey).toBe('ranch-tip:' + hover)
    expect(client.props.props.buttons.every((b: any) => b.tip === undefined)).toBe(true)
  }
  const row = async () => {
    S.paneTrees = new Map()
    S.tick += 40
    return JSON.stringify(tab(await drawRanch(90)).props.children[1])
  }
  pointAtRanchButton('info', true)
  expect(await row()).toContain('What the Ranch is, and what earns its points')
  // Onto the 🧺, the ⓘ's leave told after: the 🧺's tip stays
  pointAtRanchButton('extras', true)
  pointAtRanchButton('info', false)
  expect(await row()).toContain('Show or put away what the Ranch earned')
  pointAtRanchButton('extras', false)
  expect(await row()).not.toContain('Show or put away what the Ranch earned')
})

test("on a tab too narrow for the title row's icons they have a row of their own under it, the meadow shorter for it", async () => {
  fresh({ showAll: true, openTabs: new Set(['ranch']), tabsDirty: new Set(), tick: 40, paneTrees: new Map(), probe: false })
  const tab = (tree: unknown) => nodesOf(tree).find((n) => n.type === 'Box' && n.props.paddingX === 1)
  const height = (tree: unknown) => nodesOf(tree).find((n) => n.type === 'Svg')?.props.height
  const wide = await drawRanch(90)
  S.paneTrees = new Map()
  S.tick += 40
  const narrow = await drawRanch(40)
  expect(JSON.stringify(tab(wide).props.children[0])).toContain('ranch-extras')
  expect(JSON.stringify(tab(narrow).props.children[0])).not.toContain('ranch-extras')
  expect(JSON.stringify(tab(narrow).props.children[1])).toContain('ranch-extras')
  expect((height(wide) - height(narrow)) / DESKTOP_LINE_PX).toBe(1 + 1 + FRAME_ROWS)
})

test("Clients drawn anew forget the pointer over them, so no tip sticks", () => {
  Object.assign(S, { clientsFaulted: true, clientsRedrawnAt: -1e9, clientsWait: 1, tick: 5000, cornerHover: 'photo', ranchTip: 'band', focusHover: true })
  stepClients({ ui: { invalidate() {} } })
  expect(S.cornerHover).toBeNull()
  expect(S.ranchTip).toBeNull()
})

test("with none of the box free to come out, the tab keeps its title row and says so in the meadow's place, no 📷 under it", async () => {
  fresh({ stats: {}, showAll: true, openTabs: new Set(['ranch']), tabsDirty: new Set(), tick: 40, paneTrees: new Map() })
  const words = JSON.stringify(await drawRanch())
  expect(words).toContain('"ranch-info"')
  expect(words).toContain('No mon of your box can come out right now')
  expect(words).not.toContain('ranch-photo')
})

test("the tab as tall as its rows less the busy line's, so the 📷 stays in sight while the buttons are paused", async () => {
  fresh({ showAll: true, openTabs: new Set(['ranch']), tabsDirty: new Set(), tick: 40, paneTrees: new Map(), clientsFaulted: true })
  const tab = (tree: unknown) => nodesOf(tree).find((n) => n.type === 'Box' && n.props.paddingX === 1)
  expect(tab(await drawRanch(40, 30)).props.minHeight).toBe(30 - 2)
  S.clientsFaulted = false
})

test("the statues' card names the ones standing, by the names you gave them, on the day of the entry they stand for", async () => {
  const party = ['blastoise', 'pikachu']
  fresh({ showAll: true, cozy: false, ranchHidden: [], ranchStatueTeam: true, ranchPoints: pointsFor(6), stats: { ...structuredClone(stats), blastoise: { xp: 125, caught: true, nickname: 'Shelly' }, pikachu: { xp: 125, caught: true } }, gyms: {}, league: { next: 0, run: [], fame: [{ at: NOON, team: ['charizard'] }, { at: NOON + 86400000 * 40, team: ['mew'], party }] }, openTabs: new Set(['ranch']), tabsDirty: new Set(), tick: 40, paneTrees: new Map() })
  ranchNow(NOON, { width: 200, height: 260 }, seeded(5))
  const card = spotsOf(await drawRanch(40, 60)).find((spot: any) => spot.press === 'ranch-look-statues')?.card
  expect(card).toBeTruthy()
  expect(card.join(' ')).toContain('Shelly')
  expect(card.join(' ')).not.toContain('Charizard')
  expect(card[1]).not.toBe(fullDate(new Date(NOON)))
})

test("the meadow's spots know the columns it was asked to take, so a click still lands on a mon drawn squeezed in a narrow pane", async () => {
  fresh({ showAll: true, openTabs: new Set(['ranch']), tabsDirty: new Set(), tick: 40, paneTrees: new Map() })
  const spots = nodesOf(await drawRanch(40, 30)).find((n) => n.type === 'Client' && n.props.props?.spots)
  expect(spots.props.props.columns).toBe(38)
})

test("ⓘ's words stand as a table of a label and what it says, what earns points a table of its own, and a folded list of what the levels hold: those reached said, the rest hinted", async () => {
  fresh({ showAll: true, cozy: false, ranchInfo: true, ranchLevelsOpen: false, ranchPoints: pointsFor(3), openTabs: new Set(['ranch']), tabsDirty: new Set(), tick: 40, paneTrees: new Map(), nowMs: NOON })
  const draw = async () => {
    S.paneTrees = new Map()
    S.tick += 40
    return drawRanch()
  }
  const tree = await draw()
  const labels = nodesOf(tree).filter((n) => n.type === 'Box' && n.props.width === 22).map((n) => n.props.children[0].props.children[0])
  expect(labels).toEqual(['Next level', 'The Ranch', 'Points', 'Next out of the barn'])
  const words = JSON.stringify(tree)
  expect(words).toContain('"A find"')
  expect(words).toContain('"25 pts"')
  expect(words).toContain('"1 pt, a quarter as fast on the band"')
  // Folded, no level listed; unfolded, Lv. 2 and 3 said, 4 on hinted
  expect(words).toContain('▸ What the levels hold')
  expect(words).not.toContain('Somewhere to sit')
  // Opened, it shuts the Extras' sections, one fold of the Ranch open at a time, as saved by any
  // session read first
  const sets: Record<string, unknown> = {}
  const store$ = { store: { get: async () => ['decor'], set: async (key: string, value: unknown) => { sets[key] = value } } }
  await toggleRanchLevels(store$)
  expect(sets).toEqual({ ranchFolded: ['decor', 'biomes'] })
  const open = JSON.stringify(await draw())
  expect(open).toContain('▾ What the levels hold')
  expect(open).toContain('🌷 a flower bed and 5 mons out at once')
  expect(open).toContain(', and a place for a new biome')
  expect(open).not.toContain('Somewhere to sit and watch')
  expect(open).toContain('🫐 Something sweet to snack on, and the barn stretches')
  expect(open).toContain('🌬 The wind gets to work, the barn is crowned, one more comes out, and the grass is at its most generous')
  expect(open).toContain('the grass may hide what changes a mon, one more comes out, and the land stirs')
  expect(open).toContain('"italic":true')
  // Cozy mode's, without the finds and Eggs it leaves out
  S.cozy = true
  const cozy = JSON.stringify(await draw())
  expect(cozy).not.toContain('"A find"')
  expect(cozy).not.toContain('"An Egg"')
  expect(cozy).toContain('🌬 The wind gets to work, the barn is crowned, and one more comes out')
  // Shut, it leaves the others be
  delete sets.ranchFolded
  await toggleRanchLevels(store$)
  expect(sets).toEqual({})
  expect(JSON.stringify(await draw())).not.toContain('The wind gets to work')
  S.ranchFolded = []
})

test('an Extras choice already made, pressed again, writes nothing', async () => {
  Object.assign(S, { ranchHidden: ['flowers'], ranchStatueTeam: false })
  const { $, data } = store({ ranchHidden: ['flowers'] }) as any
  const writes: string[] = []
  const set = $.store.set
  $.store.set = async (key: string, value: unknown) => {
    writes.push(key)
    await set(key, value)
  }
  for (const key of ['ranch-now:ranch-show:flowers off', 'ranch-now:ranch-show:statues winners', 'ranch-now:ranch-terrain:forest grown']) await pressButton($, key)
  expect(writes).toEqual([])
  expect(data.get('ranchHidden')).toEqual(['flowers'])
})

test("Professor Oak's Cozy words for the Ranch are looked for once a save, and never told to one who heard of the Ranch already", async () => {
  fresh({ nowMs: NOON, cozy: true, showAll: false, trainerMode: false, trainerLevel: 2, choosing: false, cozyRanchTold: false, tick: 0 })
  const { $, data } = store({ loreTold: ['ranch'] }) as any
  let reads = 0
  const get = $.store.get
  $.store.get = async (key: string) => {
    if (key === 'loreTold') reads++
    return get(key)
  }
  for (let k = 0; k < 4; k++) {
    S.tick = k * 200
    stepCozyRanch($)
    for (let w = 0; w < 5; w++) await new Promise((done) => setTimeout(done, 0))
  }
  // Told of the Ranch at its count before: nothing more, and looked at once
  expect(data.get('loreTold')).toEqual(['ranch'])
  expect(reads).toBe(1)
  // A save loaded anew looks again
  Object.assign(S, { cozyRanchTold: false, tick: 800 })
  data.set('loreTold', [])
  stepCozyRanch($)
  for (let w = 0; w < 10; w++) await new Promise((done) => setTimeout(done, 0))
  expect(data.get('loreTold')).toEqual(['ranchCozy'])
})
