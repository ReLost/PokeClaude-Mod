import { test, expect } from '../tests/kit.ts'
import { nodesOf } from '../tests/helpers.ts'
import { S } from './state.js'
import { pointsFor, ranchPerks } from './ranchlevel.js'
import { BERRY_EVERY_TICKS, BOND_TICKS, FRIEND_TICKS, RANCH_TURN_MS, ranchLight, oakVisit, trainerGone, trainerVisit, eggFound, favoriteSpot, favoriteWhere, nextOutOf, nightOwl, ranchNow, wakeAt, ranchSpots, ranchStamps, stepRanch, visitorComes, standable } from './ranch.js'
import { zoneAt } from './ranchlayout.js'
import { barnOf, decorOf, earnedExtras } from './ranchmeadow.js'
import { COLORS } from './sprites.js'
import { BERRIES } from './art.js'
import { favoriteBerryOf } from './records.js'
import { flies, LEGENDARY } from './dex.js'
import { run } from '../tests/helpers.ts'
import { pane, startedWith, STATS } from '../tests/buddy.ts'
import { BERRY_SOONER, campfireSize, FIND_MORE, friendsOf, JOB_SIGNS, JOB_WORDS, jobOf, jobsOut, PAL_MOMENTS, palKey, palsOf, visitorKind } from './ranchlife.js'
import { pairEgg, palsMoved, petOnRanch, registerRanch, saveRanch, stepRanchTab } from './play/ranch.js'
import { flushToasts } from './play/toasts.js'
import { journalSettled } from './play/journaling.js'
import { FRESH_BIOMES, kindsOf } from './terrain.js'
import { oakNoteOf } from './oaknotes.js'
import { PL } from './lang/pl.js'
import { DEX } from './dex.js'
import { SPRITES } from './frames.js'
import { DEFAULT_LOOK, TRAINER_SIZE, trainerStamps } from './trainer-art.js'
import { CAKE } from './scene.js'
import { TICK_MS } from './constants.js'
import { xpAt } from './levels.js'
import { RESTORED_AT_KEY } from './storekeys.js'

// Numbers from a seed, the same each run
const seeded = (seed = 1) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
const NOON = new Date(2026, 10, 20, 12).getTime()
const MIDNIGHT = NOON + 12 * 3600 * 1000
const SIZE = { width: 160, height: 100 }
const MINUTE_TICKS = 60000 / TICK_MS
// What the research saw of a kind since its last save
const saw = (key: string) => S.researchDue.filter((d: any) => d.key === key).map((d: any) => d.event)
const caught = (names: string[]) => Object.fromEntries(names.map((name) => [name, { xp: 125, caught: true, friendship: 100 }]))

function fresh(names: string[], extra: Record<string, unknown> = {}) {
  Object.assign(S, { stats: caught(names), mon: 'pikachu', buddies: [], ranch: null, tick: 0, ranchSeed: 3, ranchPoints: pointsFor(6), ranchKinds: [], ranchKept: null, ranchLastOut: {}, ranchInfo: false, ranchDigestShown: null, ranchLooked: null, ranchDrawnAt: null, ranchMeadowAt: null, ranchLookedSaved: null, ranchRead: true, ranchStatueTeam: false, ranchTip: null, ranchLevelsOpen: false, ranchBiomes: [...FRESH_BIOMES], ranchExtras: false, ranchHidden: [], ranchSentSvg: null, ranchSentLight: null, ranchCheer: null, ranchNew: null, ranchFonder: new Map(), ranchPals: {}, researchDue: [], nowMs: NOON, cozy: false, showAll: true, trainerLevel: null, trainerMode: false, toastsImportant: false, rainUntil: 0, rainbowUntil: 0, openTabs: new Set(), tabsDirty: new Set(), paneTrees: new Map(), ...extra })
  ranchNow(S.nowMs, SIZE, seeded(3))
}
// A save as the store keeps it, behind a $ with as much as the ranch reaches for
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
    session: { usage: async () => ({ context: { percent: 0 } }), surfaces: async () => [] },
    log: { error() {}, warn() {}, info() {} },
  }
  return { $, data, toasts }
}
const resident = (name: string) => S.ranch.residents.find((r: any) => r.name === name)
const settled = () => new Promise((done) => setTimeout(done, 20))
// The Ranch's tab drawn as the desktop asks, and the spots a click or a point lands on
async function drawRanch(saved: Record<string, unknown> = {}) {
  return nodesOf(await drawTab(saved)).find((n) => n.type === 'Client' && n.props.props?.spots)?.props.props.spots
}
async function drawTab(saved: Record<string, unknown> = {}) {
  let hook: any
  registerRanch((_event: string, _match: unknown, fn: any) => (hook = fn))
  const element = (type: string) => (props: Record<string, unknown>) => ({ type, props })
  const $ = { state: { get: async () => null }, store: { get: async (key: string) => saved[key] ?? null, set: async () => {} }, ui: { resolve: () => ({ Box: element('Box'), Client: element('Client'), Svg: element('Svg'), Text: element('Text') }) } }
  Object.assign(S, { openTabs: new Set(['ranch']), paneTrees: new Map(), tick: S.tick + 40 })
  return hook($, { requestId: 'ranch', surface: 'desktop', props: { bodyColumns: 40, scroll: { offset: 0, bodyRows: 30 } } })
}
// A mon's berry eaten where it stands, as the step has it, the events it asked for
function eat(name: string, random: () => number) {
  const eater = resident(name)
  S.ranch.events = []
  S.ranch.berry = { x: 30, y: 60, kind: 0 }
  Object.assign(eater, { x: 30, y: 60, mood: 'walk', berry: true, toBed: false, target: { x: 30, y: 60 } })
  S.tick += 4
  stepRanch(12, random)
  return S.ranch.events
}

test('the friendships saved are read whole, anything else left out', () => {
  expect(palsOf({ 'pidgey+rattata': 7.6, meowth: 3, 'abra+kadabra+alakazam': 2, 'eevee+zubat': -1, 'oddish+paras': 'many' })).toEqual({ 'pidgey+rattata': 7 })
  expect(palsOf(null)).toEqual({})
  expect(palsOf([1, 2])).toEqual({})
})

test('two mons a moment side by side count it toward their friendship as toward an Egg', () => {
  fresh(['pidgey', 'snorlax'])
  const [snorlax, pidgey] = ['snorlax', 'pidgey'].map(resident)
  Object.assign(snorlax, { mood: 'stand', x: 20, y: 60, target: { x: 20, y: 60 }, until: Infinity, berry: false })
  Object.assign(pidgey, { mood: 'stand', x: 20 + SPRITES.snorlax.width + 2, y: 60, until: Infinity, berry: false })
  pidgey.target = { x: pidgey.x, y: 60 }
  S.ranch.events = []
  S.tick = BOND_TICKS
  stepRanch(12, seeded(5))
  expect(S.ranch.events.filter((e: any) => e.kind === 'pal')).toEqual([{ kind: 'pal', pair: ['pidgey', 'snorlax'] }])
})

test('twenty moments, a minute apart, make two mons friends, told once and saved for every session', async () => {
  fresh(['pidgey', 'rattata', 'meowth'])
  const { $, data, toasts } = store()
  for (let k = 0; k < PAL_MOMENTS + 3; k++) {
    S.nowMs = NOON + k * 60000
    // Either way round the same two, and a minute's moment counted once across the sessions
    const pair = k % 2 === 0 ? ['pidgey', 'rattata'] : ['rattata', 'pidgey']
    S.ranch.events = [{ kind: 'pal', pair }, { kind: 'pal', pair }]
    await saveRanch($)
    if (k === PAL_MOMENTS - 2) expect(friendsOf('pidgey')).toEqual([])
  }
  await journalSettled()
  flushToasts($)
  expect(data.get('ranchPals')).toEqual({ 'pidgey+rattata': PAL_MOMENTS })
  expect(toasts.join('\n').split('🤝 Pidgey and Rattata became friends on the Ranch.').length - 1).toBe(1)
  // The Journal's own icon for it, none in its words
  expect((data.get('journal') as any[]).filter((e) => e.kind === 'friend').map((e) => e.text)).toEqual(['Pidgey and Rattata became friends on the Ranch.'])
  expect(friendsOf('pidgey')).toEqual(['rattata'])
  expect(friendsOf('rattata')).toEqual(['pidgey'])
  // Its card says so; one released from the box is no friend any more
  const spots = await drawRanch()
  expect(spots.find((s: any) => s.press === 'ranch-pet-pidgey').card).toContain('🤝 Friends with Rattata')
  expect(spots.find((s: any) => s.press === 'ranch-pet-meowth').card.some((line: string) => line.startsWith('🤝'))).toBe(false)
  delete S.stats.rattata
  expect(friendsOf('pidgey')).toEqual([])
})

test('a mon done standing seeks a friend out first, another only now and then', () => {
  const next = (pals: Record<string, number>) => {
    fresh(['ekans', 'rattata', 'meowth'], { ranchPals: pals })
    for (const r of S.ranch.residents) Object.assign(r, { mood: 'stand', until: Infinity, berry: false, target: { x: r.x, y: r.y } })
    const [ekans, rattata] = ['ekans', 'rattata'].map(resident)
    Object.assign(rattata, { x: 40, y: 70, target: { x: 40, y: 70 } })
    ekans.until = 0
    S.ranch.berry = null
    S.tick = 7
    // A roll over the odds of going to just any other, under twice them
    stepRanch(12, () => 0.3)
    return ekans.target
  }
  const beside = { x: 40 + SPRITES.rattata.width + 2, y: 70 }
  expect(next({})).not.toEqual(beside)
  expect(next({ 'ekans+rattata': PAL_MOMENTS })).toEqual(beside)
  // Moments short of a friendship make none
  expect(next({ 'ekans+rattata': PAL_MOMENTS - 1 })).not.toEqual(beside)
})

test("each mon's first type takes on a chore, one going into the barn no longer doing it", () => {
  Object.assign(S, { ranchPoints: pointsFor(6), cozy: false })
  expect(['bulbasaur', 'squirtle', 'voltorb', 'machop', 'geodude', 'onix', 'charmander', 'pidgey', 'abra'].map(jobOf)).toEqual(['bush', 'water', 'power', 'rocks', 'rocks', 'rocks', 'warm', null, null])
  expect([...jobsOut([{ name: 'oddish', mood: 'stand' }, { name: 'squirtle', mood: 'leave' }, { name: 'pidgey', mood: 'walk' }])]).toEqual(['bush'])
})

test('a grass mon tending the bush brings the berries sooner', () => {
  const sooner = Math.round(BERRY_EVERY_TICKS * ranchPerks(6).berryMinutes * BERRY_SOONER)
  for (const [names, drops] of [[['oddish', 'pidgey'], true], [['pidgey', 'rattata'], false]] as const) {
    fresh([...names])
    for (const r of S.ranch.residents) Object.assign(r, { mood: 'stand', until: Infinity })
    S.ranch.berry = null
    S.tick = sooner
    stepRanch(12, seeded(9))
    expect(S.ranch.berry !== null).toBe(drops)
  }
})

test('a water mon watering the meadow makes a berry bring a friendship more', () => {
  for (const [names, more] of [[['pidgey', 'squirtle'], 1], [['pidgey', 'rattata'], 0]] as const) {
    fresh([...names])
    const friend = eat('pidgey', () => 0.99).find((e: any) => e.kind === 'friend')
    expect(friend.amount).toBe(ranchPerks(6).berryFriendship + more)
  }
})

test('a rock mon moving the rocks turns up finds more often', () => {
  const roll = ranchPerks(6).findOdds * (1 + FIND_MORE) / 2
  for (const [names, finds] of [[['pidgey', 'geodude'], 1], [['pidgey', 'rattata'], 0]] as const) {
    fresh([...names])
    expect(eat('pidgey', () => roll).filter((e: any) => e.kind === 'find')).toHaveLength(finds)
  }
})

test('a fire mon warming the night makes the sleepers fonder of you then too, while the meadow is seen and dry', () => {
  for (const [names, seen, warmed, rain] of [[['pidgey', 'charmander'], true, true, 0], [['pidgey', 'charmander'], false, false, 0], [['pidgey', 'rattata'], true, false, 0], [['pidgey', 'charmander'], true, false, 1e9]] as const) {
    fresh([...names], { nowMs: MIDNIGHT, rainUntil: rain, weatherOn: true })
    S.ranch.events = []
    S.tick = FRIEND_TICKS
    stepRanch(0, seeded(4), true, seen)
    expect(S.ranch.events.some((e: any) => e.kind === 'friend' && e.time)).toBe(warmed)
  }
})

test('a tab left open overnight out of sight is warmed by no fire mon, so the save stays as it was', () => {
  for (const [drawnAgo, warmed] of [[0, true], [FRIEND_TICKS, false]] as const) {
    fresh(['pidgey', 'charmander'], { nowMs: MIDNIGHT, openTabs: new Set(['ranch']) })
    S.ranch.saving = true
    // Asked to draw again a moment before, as the meadow moves, and drawn or left undrawn
    S.tick = FRIEND_TICKS * 4 - 20
    S.ranchDrawnAt = S.tick - drawnAgo
    stepRanchTab(store().$, seeded(4))
    S.ranch.events = []
    S.tick = FRIEND_TICKS * 4
    stepRanchTab(store().$, seeded(4))
    expect(S.ranch.events.some((e: any) => e.kind === 'friend' && e.time)).toBe(warmed)
  }
})

test('an electric mon powering the barn makes every other minute a point more', async () => {
  fresh(['pidgey', 'voltorb'], { openTabs: new Set(['ranch']), ranchDrawnAt: 0, tick: 0 })
  // The minute's event says the barn is powered, as voltorb is out
  const { $ } = store()
  S.tick = MINUTE_TICKS
  S.ranchDrawnAt = S.tick
  S.ranch.events = []
  S.ranch.saving = true
  stepRanchTab($)
  expect(S.ranch.events.find((e: any) => e.kind === 'minute')).toEqual({ kind: 'minute', powered: true, every: 1 })
  // Two minutes, one even and one odd: a point more in one of them
  for (const powered of [true, false]) {
    const at = store()
    const before = S.ranchPoints
    for (const minute of [0, 1]) {
      S.nowMs = NOON + minute * 60000
      S.ranch.events = [{ kind: 'minute', powered }]
      await saveRanch(at.$)
    }
    expect(S.ranchPoints - before).toBe(powered ? 3 : 2)
  }
})

test("a mon's card says its chore, and now and then, standing at it, its sign shows over it", async () => {
  fresh(['oddish', 'pidgey'])
  const spots = await drawRanch()
  expect(spots.find((s: any) => s.press === 'ranch-pet-oddish').card).toContain(JOB_WORDS.bush)
  expect(spots.find((s: any) => s.press === 'ranch-pet-pidgey').card.some((line: string) => Object.values(JOB_WORDS).includes(line))).toBe(false)
  const oddish = resident('oddish')
  const signs = () => ranchStamps().filter((s: any) => s.rows === JOB_SIGNS.bush.rows).length
  Object.assign(oddish, { mood: 'stand', since: S.tick, heartUntil: 0 })
  expect(signs()).toBe(1)
  // Not always, nor over a heart, nor walking
  S.tick += 60
  expect(signs()).toBe(0)
  S.tick += 60
  oddish.heartUntil = S.tick + 10
  expect(signs()).toBe(0)
  oddish.heartUntil = 0
  oddish.mood = 'walk'
  expect(signs()).toBe(0)
})

test("a wild visitor is one of a zone's kinds none of those out, or none with all of them out", () => {
  const forest = kindsOf('forest')
  expect(visitorKind(['forest'], forest, () => 0)).toBeNull()
  const picked = visitorKind(['forest'], forest.slice(1), () => 0)
  expect(picked).toEqual({ zone: 'forest', name: forest[0] })
  expect(visitorKind(['meadow'], [], () => 0)?.zone).toBe('meadow')
})

test('a visitor walks in from a side, wanders a while, and leaves the way it came, at once as night comes', () => {
  fresh(['pidgey'])
  const random = seeded(11)
  visitorComes(S.ranch, 'rattata', 'meadow', random)
  const from = S.ranch.visitor.from
  expect(from < 0 || from >= S.ranch.width).toBe(true)
  let stood = false
  for (let k = 0; k < 6000 && S.ranch.visitor; k++) {
    S.tick++
    stepRanch(12, random)
    stood ||= S.ranch.visitor?.mood === 'stand'
  }
  expect(stood).toBe(true)
  expect(S.ranch.visitor).toBeNull()
  // Night come, it heads off at once
  visitorComes(S.ranch, 'rattata', 'meadow', random)
  S.tick++
  stepRanch(23, random)
  expect(S.ranch.visitor.mood).toBe('leave')
  expect(S.ranch.visitor.target.x).toBe(S.ranch.visitor.from)
})

test('a wild mon drops by only with the tab open, once in half an hour across the sessions, told and pointed at', async () => {
  {
    const random = () => 0
    fresh(['pidgey'], { openTabs: new Set(['ranch']), ranchDrawnAt: 0 })
    const { $, data, toasts } = store()
    S.ranch.saving = true
    S.tick = MINUTE_TICKS
    stepRanchTab($, random)
    await settled()
    await journalSettled()
    flushToasts($)
    const visitor = S.ranch.visitor
    expect(visitor).not.toBeNull()
    expect(toasts.join('\n')).toContain('dropped by the Ranch')
    expect((data.get('journal') as any[]).map((e) => e.kind)).toEqual(['wild'])
    // Pointed at in the tab, its card its own, never on the band
    expect(ranchSpots().filter((s: any) => s.visitor).map((s: any) => s.name)).toEqual([visitor.name])
    expect(ranchSpots(80).some((s: any) => s.name === visitor.name)).toBe(false)
    const spot = (await drawRanch()).find((s: any) => s.press === 'ranch-look-visitor')
    expect(spot.card.at(-1)).toBe('Just dropping by')
    expect(spot.card[0]).toContain(', wild')
    // Gone, no other comes in the same half hour, as another session took it
    S.ranch.visitor = null
    S.tick = MINUTE_TICKS * 2
    stepRanchTab($, random)
    await settled()
    expect(S.ranch.visitor).toBeNull()
    S.nowMs = NOON + 30 * 60000
    S.tick = MINUTE_TICKS * 3
    stepRanchTab($, random)
    await settled()
    expect(S.ranch.visitor).not.toBeNull()
    // The tab shut, it's gone, and none comes with the band alone
    S.openTabs = new Set()
    S.tick = MINUTE_TICKS * 4
    stepRanchTab($, random)
    expect(S.ranch.visitor).toBeNull()
    Object.assign(S, { ranchOnBand: true, paneShown: true, ranchBandDrawnAt: S.tick, nowMs: NOON + 60 * 60000 })
    S.tick = MINUTE_TICKS * 5
    stepRanchTab($, random)
    await settled()
    expect(S.ranch.visitor).toBeNull()
    S.ranchOnBand = false
  }
})

test('in the rain all but the water mons shelter by the barn, and the rain falls over the meadow', () => {
  fresh(['pidgey', 'psyduck'])
  for (const r of S.ranch.residents) Object.assign(r, { mood: 'stand', until: 0, berry: false })
  S.ranch.berry = null
  const dry = ranchStamps().length
  S.tick = 7
  S.rainUntil = S.tick + 10000
  stepRanch(12, () => 0.9)
  const [pidgey, psyduck] = ['pidgey', 'psyduck'].map(resident)
  expect(pidgey.shelter).toBe(true)
  expect(pidgey.target.y).toBeGreaterThan(barnOf(S.ranch.width).base)
  expect(pidgey.target.y).toBeLessThan(barnOf(S.ranch.width).base + 20)
  expect(psyduck.shelter).toBe(false)
  expect(ranchStamps().length).toBeGreaterThan(dry + 10)
  // The rain over, the sheltered go about their day, standing a while yet or not
  S.rainUntil = 0
  Object.assign(pidgey, { mood: 'stand', until: 1e9 })
  S.tick = 8
  stepRanch(12, () => 0.9)
  expect(pidgey.shelter).toBe(false)
  // A mon with a gag shelters rather than play it
  fresh(['meowth', 'pidgey'], { weatherOn: true })
  for (const r of S.ranch.residents) Object.assign(r, { mood: 'stand', until: 0, berry: false })
  S.ranch.berry = null
  S.ranch.berryTick = 1e9
  S.tick = 7
  S.rainUntil = S.tick + 10000
  stepRanch(12, () => 0)
  expect(resident('meowth').shelter).toBe(true)
  expect(resident('meowth').gagNext).toBeFalsy()
})

// Mons of the levels given, as the box keeps them
const atLevels = (levels: Record<string, number>) => Object.fromEntries(Object.entries(levels).map(([name, level]) => [name, { xp: xpAt(level), caught: true, friendship: 100 }]))

test('the fire mons warm the night once the Ranch has its campfire, at Lv. 5, but not put away in Extras', () => {
  for (const [level, warm] of [[4, null], [5, 'warm']] as const) {
    S.ranchPoints = pointsFor(level)
    expect(jobOf('charmander')).toBe(warm)
    expect(earnedExtras().includes('campfire')).toBe(warm !== null)
  }
  S.ranchHidden = ['campfire']
  expect(jobOf('charmander')).toBeNull()
  S.ranchHidden = []
})

test('the campfire burns bigger for a fire mon further evolved and higher in level, the mightiest out counting', () => {
  fresh(['pidgey'])
  S.stats = atLevels({ charmander: 10, charmeleon: 20, ponyta: 30, charizard: 40, rapidash: 60, pidgey: 60 })
  const size = (...names: string[]) => campfireSize(names.map((name) => ({ name, mood: 'stand' })))
  expect(size('pidgey')).toBeNull()
  expect(size('charmander')).toBe(0)
  expect(size('ponyta')).toBe(1)
  expect(size('charmeleon')).toBe(1)
  expect(size('charizard')).toBe(3)
  expect(size('rapidash')).toBe(3)
  // Past the biggest it burns no bigger
  S.stats.charizard.xp = xpAt(60)
  expect(size('charizard')).toBe(3)
  expect(size('charmander', 'ponyta', 'pidgey')).toBe(1)
  // One going into the barn lights it no more
  expect(campfireSize([{ name: 'charizard', mood: 'leave' }, { name: 'charmander', mood: 'stand' }])).toBe(0)
})

test('by night a fire mon out lights the campfire by the beds, flickering, none by day, put away, in the rain, or with no fire mon', () => {
  const flames = () => ranchStamps().filter((s: any) => s.colors?.r === 0xe04818 && s.colors?.y === 0xffe880)
  fresh(['charizard', 'pidgey'], { nowMs: MIDNIGHT })
  S.stats = atLevels({ charizard: 60, pidgey: 10 })
  const { width, height } = S.ranch
  const pit = decorOf(width, height).spots.get('campfire')
  const barn = barnOf(width)
  // Close to the beds, clear of the sleepers: below their feet, or past the last bed
  expect(Math.hypot((pit.left + pit.right) / 2 - (barn.door + 11), (pit.top + pit.base) / 2 - (barn.base + 13))).toBeLessThan(65)
  expect(pit.top >= barn.base + 19 || pit.right <= barn.door - 40 || pit.left >= barn.door + 62).toBe(true)
  S.tick = 0
  const [lit] = flames()
  expect(lit.rows).toHaveLength(9)
  expect(lit.y + lit.rows.length).toBe(pit.top + 1)
  S.tick = 6
  expect(flames()[0].rows).not.toEqual(lit.rows)
  S.nowMs = NOON
  expect(flames()).toEqual([])
  S.nowMs = MIDNIGHT
  S.ranchHidden = ['campfire']
  expect(flames()).toEqual([])
  S.ranchHidden = []
  Object.assign(S, { weatherOn: true, rainUntil: S.tick + 10000 })
  expect(flames()).toEqual([])
  S.rainUntil = 0
  S.ranch.residents = S.ranch.residents.filter((r: any) => r.name === 'pidgey')
  expect(flames()).toEqual([])
  // A small one for a young mon
  S.stats = atLevels({ charmander: 5, pidgey: 10 })
  S.ranch.residents[0].name = 'charmander'
  expect(flames()[0].rows).toHaveLength(3)
})

test('nothing else the levels bring stands on the campfire, at any seed', () => {
  for (let seed = 1; seed <= 12; seed++) {
    fresh(['pidgey'], { ranchSeed: seed, ranchPoints: pointsFor(10) })
    const { spots } = decorOf(S.ranch.width, S.ranch.height)
    const pit = spots.get('campfire')
    for (const [name, spot] of spots) if (name !== 'campfire') expect(spot.right <= pit.left || spot.left >= pit.right || spot.base <= pit.top || spot.top >= pit.base).toBe(true)
  }
})

test('a pair already friends standing closest leaves the moment to the closest two not yet friends, the Egg still theirs', () => {
  fresh(['pidgey', 'snorlax', 'rattata'], { ranchPals: { 'pidgey+snorlax': PAL_MOMENTS } })
  const [snorlax, pidgey, rattata] = ['snorlax', 'pidgey', 'rattata'].map(resident)
  const stand = (r: any, x: number) => Object.assign(r, { mood: 'stand', x, y: 60, target: { x, y: 60 }, until: Infinity, berry: false })
  stand(snorlax, 20)
  stand(pidgey, 20 + SPRITES.snorlax.width + 2)
  stand(rattata, pidgey.x + SPRITES.pidgey.width + 6)
  S.ranch.events = []
  S.tick = BOND_TICKS
  stepRanch(12, seeded(5))
  expect(S.ranch.events.filter((e: any) => e.kind === 'pal')).toEqual([{ kind: 'pal', pair: ['pidgey', 'rattata'] }])
  expect(S.ranch.bonds).toEqual({ 'pidgey+snorlax': 1 })
  // All of them friends, no moment counted for any
  S.ranchPals = { 'pidgey+snorlax': PAL_MOMENTS, 'pidgey+rattata': PAL_MOMENTS, 'rattata+snorlax': PAL_MOMENTS }
  S.ranch.events = []
  S.tick = BOND_TICKS * 2
  stepRanch(12, seeded(5))
  expect(S.ranch.events.filter((e: any) => e.kind === 'pal')).toEqual([])
})

test('a mon that evolves keeps its friends on the Ranch under its new name, the closer kept of two that meet', async () => {
  fresh(['pidgey'])
  const { $, data } = store({ ranchPals: { 'charmander+pidgey': PAL_MOMENTS, 'charmeleon+rattata': 9, 'charmander+rattata': 4, 'abra+pidgey': 3 } })
  await palsMoved($, 'charmander', 'charmeleon')
  expect(data.get('ranchPals')).toEqual({ 'charmeleon+pidgey': PAL_MOMENTS, 'charmeleon+rattata': 9, 'abra+pidgey': 3 })
  expect(S.ranchPals).toEqual(data.get('ranchPals'))
})

test('an evolution carries the Ranch friendships along', { timeoutMs: 60000 }, async ($, on) => {
  const stats = { ...structuredClone(STATS), charmander: { xp: 4913, food: { value: 90, at: 0 }, happiness: { value: 90, at: 0 }, caught: true } }
  const { saved, clock } = await startedWith($, on, { mon: 'charmander', showAll: true, stats, ranchPals: { 'charmander+rattata': PAL_MOMENTS } })
  await pane($, 'desktop', 60, 80)
  await clock.advance(2000)
  await run($, 'evolve')
  await clock.advance(20000)
  expect(saved.mon).toBe('charmeleon')
  expect(saved.ranchPals).toEqual({ 'charmeleon+rattata': PAL_MOMENTS })
})

test("an evolution's renaming and a friendship moment wait for each other, and neither writes over a restore", async () => {
  fresh(['charmander', 'pidgey', 'rattata'])
  const { $, data } = store({ ranchPals: { 'charmander+pidgey': 3, 'pidgey+rattata': 5 } })
  // The renaming's read slow to come back, the moment counted meanwhile
  const slow = $.store.get
  let first = true
  $.store.get = async (key: string) => {
    const value = await slow(key)
    if (key === 'ranchPals' && first) {
      first = false
      await new Promise((done) => setTimeout(done, 40))
    }
    return value
  }
  const moved = palsMoved($, 'charmander', 'charmeleon')
  S.ranch.events = [{ kind: 'pal', pair: ['pidgey', 'rattata'] }]
  const moment = saveRanch($)
  await Promise.all([moment, moved])
  expect(data.get('ranchPals')).toEqual({ 'charmeleon+pidgey': 3, 'pidgey+rattata': 6 })
  $.store.get = slow
  // A restore landing as the friendships are read: nothing renamed over it
  data.set(RESTORED_AT_KEY, { at: 1 })
  const get = $.store.get
  $.store.get = async (key: string) => {
    const value = await get(key)
    if (key === 'ranchPals') data.set(RESTORED_AT_KEY, { at: 2 })
    return value
  }
  await palsMoved($, 'pidgey', 'pidgeotto')
  expect(data.get('ranchPals')).toEqual({ 'charmeleon+pidgey': 3, 'pidgey+rattata': 6 })
})

test('a friendship moment never writes over a restore landing meanwhile', async () => {
  fresh(['pidgey', 'rattata'])
  const { $, data } = store({ ranchPals: { 'pidgey+rattata': 5 }, [RESTORED_AT_KEY]: { at: 1 } })
  const get = $.store.get
  $.store.get = async (key: string) => {
    const value = await get(key)
    // A restore lands as the friendships are read
    if (key === 'ranchPals') data.set(RESTORED_AT_KEY, { at: 2 })
    return value
  }
  S.ranch.events = [{ kind: 'pal', pair: ['pidgey', 'rattata'] }]
  await saveRanch($)
  expect(data.get('ranchPals')).toEqual({ 'pidgey+rattata': 5 })
})

test("the band's minutes, counted one in four, make every other one counted a point more when powered", async () => {
  fresh(['pidgey', 'voltorb'])
  const { $ } = store()
  // On the band alone, its minute event says it's counted in fours
  Object.assign(S, { openTabs: new Set(), ranchOnBand: true, paneShown: true, ranchBandDrawnAt: 0, tick: MINUTE_TICKS, nowMs: NOON })
  S.ranch.saving = true
  S.ranch.events = []
  stepRanchTab($, seeded(2))
  expect(S.ranch.events.find((e: any) => e.kind === 'minute')).toEqual({ kind: 'minute', powered: true, every: 4 })
  S.ranchOnBand = false
  const before = S.ranchPoints
  for (const minute of [0, 4, 8, 12]) {
    S.nowMs = NOON + minute * 60000
    S.ranch.events = [{ kind: 'minute', powered: true, every: 4 }]
    await saveRanch(store().$)
  }
  expect(S.ranchPoints - before).toBe(6)
})

test('the berries never come two sooner than the time between them, a grass mon going in', () => {
  fresh(['oddish', 'pidgey'])
  for (const r of S.ranch.residents) Object.assign(r, { mood: 'stand', until: Infinity })
  const sooner = Math.round(BERRY_EVERY_TICKS * ranchPerks(6).berryMinutes * BERRY_SOONER)
  const drop = (tick: number) => {
    S.ranch.berry = null
    S.tick = tick
    stepRanch(12, seeded(9))
    return S.ranch.berry !== null
  }
  expect(drop(sooner)).toBe(true)
  // Oddish gone in, the next on the plain count, not a moment after
  S.ranch.residents = S.ranch.residents.filter((r: any) => r.name !== 'oddish')
  const plain = BERRY_EVERY_TICKS * ranchPerks(6).berryMinutes
  const next = Math.ceil((sooner + 1) / plain) * plain
  expect(next - sooner).toBeLessThan(plain)
  expect(drop(next)).toBe(false)
  expect(drop(next + plain)).toBe(true)
})

test('Cozy mode, with no finds, has no rocks moved', () => {
  Object.assign(S, { ranchPoints: pointsFor(6), cozy: true })
  expect(['geodude', 'machop', 'bulbasaur'].map(jobOf)).toEqual([null, null, 'bush'])
  S.cozy = false
})

test('no legend ever drops by', () => {
  for (const zone of ['meadow', 'snow', 'volcano']) {
    for (let k = 0; k < 200; k++) expect(LEGENDARY).not.toContain(visitorKind([zone], [], seeded(k + 1))?.name)
  }
})

test('a visitor is drawn in its own colors, though your own of its kind is shiny, and hides behind tall things as the mons do', () => {
  fresh(['pidgey'], { ranchPoints: pointsFor(10) })
  S.stats.rattata = { xp: 125, caught: true, variant: 'shiny' }
  visitorComes(S.ranch, 'rattata', 'meadow', seeded(3))
  Object.assign(S.ranch.visitor, { x: 2, y: 40, mood: 'stand', since: S.tick })
  const colored = (colors: unknown) => ranchStamps().filter((s: any) => s.colors === colors).length
  expect(colored(COLORS.rattata.shiny)).toBe(0)
  expect(colored(COLORS.rattata.default)).toBe(1)
  // Behind a tall thing, the thing drawn again over it
  const { tall } = decorOf(S.ranch.width, S.ranch.height)
  const piece = tall.find((p: any) => p.base - p.top > 6)
  S.ranch.residents = []
  const over = () => ranchStamps().filter((s: any) => s.rows === piece.art && s.x === piece.left).length
  Object.assign(S.ranch.visitor, { x: piece.left, y: piece.base - 1 })
  expect(over()).toBe(1)
  Object.assign(S.ranch.visitor, { x: piece.left, y: piece.base + 30 })
  expect(over()).toBe(0)
})

test('a visitor moves with the meadow as it is resized, leaving by its side', () => {
  fresh(['pidgey'])
  // From the right, its side the new right edge
  visitorComes(S.ranch, 'rattata', 'meadow', () => 0.9)
  Object.assign(S.ranch.visitor, { x: 80, y: 60, mood: 'leave', target: { x: S.ranch.width, y: 60 } })
  ranchNow(S.nowMs, { width: 240, height: 100 }, seeded(3))
  expect(S.ranch.visitor).toMatchObject({ x: 120, from: 240, target: { x: 240, y: 60 } })
  // From the left, its side where it was, off the meadow
  visitorComes(S.ranch, 'rattata', 'meadow', () => 0.1)
  const from = S.ranch.visitor.from
  Object.assign(S.ranch.visitor, { x: 90, y: 60, mood: 'leave', target: { x: from, y: 60 } })
  ranchNow(S.nowMs, { width: 160, height: 100 }, seeded(3))
  expect(S.ranch.visitor).toMatchObject({ x: 60, from, target: { x: from, y: 60 } })
})

test('no visitor comes should the tab close while its visit is claimed', async () => {
  fresh(['pidgey'], { openTabs: new Set(['ranch']), ranchDrawnAt: 0 })
  const { $ } = store()
  S.ranch.saving = true
  S.tick = MINUTE_TICKS
  stepRanchTab($, () => 0)
  S.openTabs = new Set()
  await settled()
  expect(S.ranch.visitor ?? null).toBeNull()
})

test('the weather over the meadow keeps to the setting and to a meadow with mons out', () => {
  fresh(['pidgey'])
  S.rainbowUntil = S.tick + 1000
  const bands = () => ranchStamps().length
  const clear = (() => {
    S.rainbowUntil = 0
    const n = bands()
    S.rainbowUntil = S.tick + 1000
    return n
  })()
  expect(bands()).toBeGreaterThan(clear)
  S.weatherOn = false
  expect(bands()).toBe(clear)
  S.weatherOn = true
  S.ranch.residents = []
  expect(ranchStamps()).toEqual([])
  S.rainbowUntil = 0
})

test('the campfire stays where it stood as the levels after it come, and keeps off the beds where there is no room by them', () => {
  for (const [width, seed] of [[130, 16], [160, 4], [200, 16], [160, 7], [120, 2]]) {
    const at = (level: number) => {
      fresh(['pidgey'], { ranchSeed: seed, ranchPoints: pointsFor(level) })
      return decorOf(width, 90).spots.get('campfire')
    }
    const five = at(5)
    for (let level = 6; level <= 10; level++) expect(at(level)).toEqual(five)
  }
  // A meadow too narrow for a place by the beds
  for (let seed = 1; seed <= 10; seed++) {
    fresh(['pidgey'], { ranchSeed: seed, ranchPoints: pointsFor(5) })
    const barn = barnOf(96)
    const pit = decorOf(96, 90).spots.get('campfire')
    if (pit) expect(pit.top >= barn.base + 19 || pit.base <= barn.base).toBe(true)
  }
})

test('wherever the meadow lays it, the campfire stands close to where the mons sleep, never on their beds', () => {
  for (const [width, height] of [[110, 90], [160, 100], [260, 120]]) {
    for (let seed = 1; seed <= 15; seed++) {
      fresh(['pidgey'], { ranchSeed: seed, ranchPoints: pointsFor(10) })
      const barn = barnOf(width)
      const pit = decorOf(width, height).spots.get('campfire')
      expect(Math.hypot((pit.left + pit.right) / 2 - (barn.door + 11), (pit.top + pit.base) / 2 - (barn.base + 13))).toBeLessThan(65)
      // Clear of the sleepers: below their feet, or past the last bed
      expect(pit.top >= barn.base + 19 || pit.right <= barn.door - 40 || pit.left >= barn.door + 62).toBe(true)
    }
  }
})

// The mons in the order given, each standing still where it is
const inOrder = (names: string[]) => {
  S.ranch.residents = names.map(resident)
  for (const r of S.ranch.residents) Object.assign(r, { mood: 'stand', until: Infinity, berry: false, toBed: false, target: { x: r.x, y: r.y } })
}

test('friends sleep side by side, the bed beside one kept for its friend still up', () => {
  for (const [pals, beside] of [[{ 'pidgey+rattata': PAL_MOMENTS }, true], [{}, false]] as const) {
    fresh(['pidgey', 'meowth', 'rattata'], { nowMs: MIDNIGHT, ranchPals: pals })
    inOrder(['pidgey', 'meowth', 'rattata'])
    S.tick = 7
    stepRanch(23, seeded(4))
    const [pidgey, rattata] = ['pidgey', 'rattata'].map(resident)
    expect(Math.abs(pidgey.bed - rattata.bed) === 1).toBe(beside)
  }
  // A friend in bed already, the free bed nearest it, not the first free
  for (const [pals, bed] of [[{ 'pidgey+rattata': PAL_MOMENTS }, 2], [{}, 0]] as const) {
    fresh(['meowth', 'pidgey', 'rattata', 'abra'], { nowMs: MIDNIGHT, ranchPals: pals })
    inOrder(['meowth', 'pidgey', 'rattata', 'abra'])
    Object.assign(resident('meowth'), { toBed: true, bed: 1, mood: 'nap', until: Infinity })
    Object.assign(resident('pidgey'), { toBed: true, bed: 3, mood: 'nap', until: Infinity })
    S.tick = 7
    stepRanch(23, seeded(4))
    expect(resident('rattata').bed).toBe(bed)
  }
})

const NINE_PM = MIDNIGHT - 3 * 3600 * 1000
test('of an evening the mons gather round the campfire by turns, in pairs, or all at once, then go to bed', () => {
  const ways = new Set<string>()
  const starts = new Set<number>()
  for (let day = 0; day < 30; day++) {
    fresh(['charmander', 'pidgey', 'rattata', 'meowth'], { nowMs: NINE_PM + day * 24 * 3600 * 1000, ranchPals: { 'pidgey+rattata': PAL_MOMENTS } })
    stepRanch(21, seeded(4))
    const { way, times } = S.ranch.evening
    ways.add(way)
    const nine = S.nowMs
    for (const at of Object.values(times) as number[]) {
      expect(at).toBeGreaterThanOrEqual(nine)
      expect(at).toBeLessThan(nine + 60 * 60000)
    }
    starts.add(Math.min(...(Object.values(times) as number[])) - nine)
    if (way === 'all') expect(new Set(Object.values(times)).size).toBe(1)
    if (way === 'turns') expect(new Set(Object.values(times)).size).toBe(4)
    if (way === 'pairs') expect(times.pidgey).toBe(times.rattata)
    expect(Math.max(...starts)).toBeLessThanOrEqual(45 * 60000)
  }
  expect(ways).toEqual(new Set(['turns', 'pairs', 'all']))
  expect(starts.size).toBeGreaterThan(5)
  // Before its time none goes; by 21:59 each stands by the fire, and come night each goes to bed
  fresh(['charmander', 'pidgey', 'rattata', 'meowth'], { nowMs: NINE_PM })
  const pit = decorOf(S.ranch.width, S.ranch.height).spots.get('campfire')
  stepRanch(21, seeded(4))
  const first = Math.min(...(Object.values(S.ranch.evening.times) as number[]))
  expect(S.ranch.residents.filter((r: any) => r.atFire && S.nowMs < first)).toEqual([])
  S.nowMs = NINE_PM + 59 * 60000
  for (let k = 0; k < 3000; k++) {
    S.tick++
    stepRanch(21, seeded(k + 1))
  }
  for (const r of S.ranch.residents) {
    expect(r.atFire).toBe(true)
    expect(r.mood).toBe('stand')
    expect(Math.abs(r.y - pit.base)).toBeLessThanOrEqual(6)
    expect(Math.min(Math.abs(r.x + SPRITES[r.name].width - pit.left), Math.abs(r.x - pit.right))).toBeLessThan(60)
  }
  S.nowMs = MIDNIGHT
  S.tick++
  stepRanch(23, seeded(2))
  expect(S.ranch.residents.every((r: any) => r.toBed && !r.atFire)).toBe(true)
  // No fire mon out, or the campfire put away, no evening by it
  fresh(['pidgey', 'rattata'], { nowMs: NINE_PM + 59 * 60000 })
  stepRanch(21, seeded(4))
  expect(S.ranch.evening ?? null).toBeNull()
  fresh(['charmander', 'pidgey'], { nowMs: NINE_PM + 59 * 60000, ranchHidden: ['campfire'] })
  stepRanch(21, seeded(4))
  expect(S.ranch.evening ?? null).toBeNull()
  S.ranchHidden = []
})

test('a bigger campfire sends a spark or two up, a small one none', () => {
  const sparks = (level: number) => {
    fresh(['charmander', 'pidgey'], { nowMs: MIDNIGHT })
    S.stats = atLevels({ charmander: level, pidgey: 10 })
    let seen = 0
    for (let k = 0; k < 40; k++) {
      S.tick = 1000 + k
      seen += ranchStamps().filter((s: any) => s.rows.length === 1 && s.rows[0] === 's' && [0xffe880, 0xffb030].includes(s.colors.s)).length
    }
    return seen
  }
  expect(sparks(10)).toBe(0)
  expect(sparks(60)).toBeGreaterThan(10)
})

test("a mon goes to its favorite spot now and then, its card saying where it lies", async () => {
  fresh(['ekans', 'psyduck'])
  inOrder(['ekans', 'psyduck'])
  const ekans = resident('ekans')
  Object.assign(ekans, { until: 0 })
  S.tick = 7
  // A roll past the odds of going to another, under those of its favorite spot
  stepRanch(12, () => 0.3)
  expect(ekans.target).toEqual(favoriteSpot('ekans'))
  Object.assign(ekans, { mood: 'stand', until: 0 })
  S.tick = 8
  stepRanch(12, () => 0.5)
  expect(ekans.target).not.toEqual(favoriteSpot('ekans'))
  // The same spot every time
  expect(favoriteSpot('ekans')).toEqual(favoriteSpot('ekans'))
  fresh(['ekans', 'psyduck'], { caughtKinds: [], ranchBiomes: [...FRESH_BIOMES] })
  const spots = await drawRanch()
  expect(spots.find((s: any) => s.press === 'ranch-pet-psyduck').card.some((line: string) => line.startsWith('📍 Favorite spot: '))).toBe(true)
  expect(spots.find((s: any) => s.press === 'ranch-pet-ekans').card.some((line: string) => line.startsWith('📍 Favorite spot: '))).toBe(true)
})

test('the friendships made and the visitors are told among what happened since, and the friends listed under ⓘ', async () => {
  fresh(['pidgey', 'rattata'])
  const { $, data } = store({ ranchPals: { 'pidgey+rattata': PAL_MOMENTS - 1 } })
  S.ranchMeadowAt = null
  S.ranch.events = [{ kind: 'pal', pair: ['pidgey', 'rattata'] }]
  await saveRanch($)
  expect((data.get('ranchDigest') as any[]).at(-1)).toMatchObject({ friends: 1 })
  fresh(['pidgey', 'rattata'], { ranchLooked: NOON - 120000, ranchMeadowAt: -1000 })
  const told = JSON.stringify(await drawTab({ ranchDigest: [{ friends: 2, visitors: 1, at: NOON - 60000 }] }))
  expect(told).toContain('2 new friendships')
  expect(told).toContain('1 visitor')
  fresh(['pidgey', 'rattata', 'meowth'], { ranchInfo: true, ranchPals: { 'pidgey+rattata': PAL_MOMENTS, 'meowth+pidgey': 3 } })
  const info = JSON.stringify(await drawTab())
  expect(info).toContain('Pidgey 🤝 Rattata')
  expect(info).not.toContain('Meowth 🤝')
  S.ranchInfo = false
})

test('a visitor is told among what happened since', async () => {
  fresh(['pidgey'], { openTabs: new Set(['ranch']), ranchDrawnAt: 0, ranchMeadowAt: null })
  const { $, data } = store()
  S.ranch.saving = true
  S.tick = MINUTE_TICKS
  stepRanchTab($, () => 0)
  await settled()
  expect((data.get('ranchDigest') as any[]).at(-1)).toMatchObject({ visitors: 1 })
})

test('in the rain a water mon plays in it, never napping, hopping and splashing', () => {
  fresh(['psyduck', 'pidgey'], { rainUntil: 1e9 })
  inOrder(['psyduck', 'pidgey'])
  const psyduck = resident('psyduck')
  // Come to where it was going, a roll that would nap it
  Object.assign(psyduck, { mood: 'walk', target: { x: psyduck.x, y: psyduck.y } })
  S.tick = 8
  stepRanch(12, () => 0)
  expect(psyduck.mood).toBe('stand')
  // Off again three times as soon as the shortest stand, 200 ticks
  expect(psyduck.until - S.tick).toBeLessThan(100)
  // Hopping as it stands, splashing as it walks
  const top = (tick: number) => {
    S.tick = tick
    return ranchStamps().find((s: any) => s.colors === COLORS.psyduck.default).y
  }
  expect(top(24)).toBe(top(26) - 0)
  expect(top(24)).toBe(top(30) - 1)
  psyduck.mood = 'walk'
  const splashes = () => ranchStamps().filter((s: any) => s.colors?.s === 0x5ab4ff).length
  S.tick = 30
  expect(splashes()).toBe(1)
  S.rainUntil = 0
  expect(splashes()).toBe(0)
})

test('every other visitor, leaving by day, leaves a berry where it stood on the meadow', () => {
  for (const [roll, hour, left] of [[0.1, 12, true], [0.9, 12, false], [0.1, 23, false]] as const) {
    fresh(['pidgey'], { nowMs: hour === 12 ? NOON : MIDNIGHT })
    S.ranch.berry = null
    S.ranch.residents = []
    visitorComes(S.ranch, 'rattata', 'meadow', seeded(3))
    // Where it stands, on the meadow and out of the water
    const { width, height } = S.ranch
    const { inPond } = decorOf(width, height)
    const barn = barnOf(width)
    let at = null as any
    for (let y = barn.base + 10; !at && y < height; y++) for (let x = 0; !at && x < width - 20; x++) if (zoneAt((x + 4) / width, y / height) === 'meadow' && [-12, 0, 12].every((dx) => inPond(x + 4 + dx, y) > 1.3)) at = { x, y }
    Object.assign(S.ranch.visitor, { x: at.x - SPRITES.rattata.width / 2 + 4, y: at.y, mood: 'stand', until: S.tick, until2: Infinity })
    S.tick++
    stepRanch(hour, () => roll)
    expect(S.ranch.berry !== null).toBe(left)
    // As a berry dropped, the next no sooner than the time between them after it
    if (left) expect(S.ranch.berryTick).toBe(S.tick)
  }
})

test("a favorite spot is named by what it's nearest: the pond, a tree, a boulder, else its zone", () => {
  const where = (name: string) => {
    const seen = new Set<string>()
    for (let seed = 1; seed <= 40; seed++) {
      fresh(['pidgey', name], { ranchSeed: seed, ranchPoints: pointsFor(1) })
      seen.add(favoriteWhere(name))
    }
    return seen
  }
  expect(where('psyduck').has('pond')).toBe(true)
  expect(where('geodude').has('boulder')).toBe(true)
  expect(where('oddish').has('tree')).toBe(true)
  // A meadow mon by the water's edge
  expect(where('oddish').has('pond')).toBe(true)
  // Pidgey of the forest, out in the open
  expect(where('pidgey').has('forest')).toBe(true)
})

test("the campfire burns through the evening by it, and coming to it keeps each mon's time out of the barn", () => {
  fresh(['charmander', 'pidgey', 'rattata', 'meowth'], { nowMs: NINE_PM + 30 * 60000 })
  const flames = () => ranchStamps().filter((s: any) => s.colors?.r === 0xe04818 && s.colors?.y === 0xffe880).length
  expect(flames()).toBe(1)
  S.nowMs = NOON
  expect(flames()).toBe(0)
  // Out in this order, the turns go by it after the evening too
  fresh(['charmander', 'pidgey', 'rattata', 'meowth'], { nowMs: NINE_PM + 59 * 60000 })
  S.ranch.residents.forEach((r: any, k: number) => (r.since = k))
  const since = Object.fromEntries(S.ranch.residents.map((r: any) => [r.name, r.since]))
  for (let k = 0; k < 3000; k++) {
    S.tick++
    stepRanch(21, seeded(k + 1))
  }
  expect(S.ranch.residents.every((r: any) => r.atFire && r.mood === 'stand')).toBe(true)
  expect(Object.fromEntries(S.ranch.residents.map((r: any) => [r.name, r.since]))).toEqual(since)
})

test('round the campfire no two stand over each other, and the meadow resized they go to it anew', () => {
  fresh(['charmander', 'pidgey', 'rattata', 'meowth', 'abra', 'clefairy'], { nowMs: NINE_PM + 59 * 60000, ranchPoints: pointsFor(9) })
  stepRanch(21, seeded(3))
  const { spots } = S.ranch.evening
  const boxes = Object.entries(spots).map(([name, spot]: [string, any]) => ({ left: spot.x, right: spot.x + SPRITES[name].width, y: spot.y }))
  expect(boxes.length).toBe(S.ranch.residents.length)
  for (const a of boxes) for (const b of boxes) if (a !== b && a.y === b.y) expect(a.right <= b.left || b.right <= a.left).toBe(true)
  for (let k = 0; k < 3000; k++) {
    S.tick++
    stepRanch(21, seeded(k + 1))
  }
  ranchNow(S.nowMs, { width: 120, height: 90 }, seeded(2))
  for (let k = 0; k < 3000; k++) {
    S.tick++
    stepRanch(21, seeded(k + 1))
  }
  // Each with a place round it on the smaller meadow stands there; one with none goes about its evening
  const pit = decorOf(120, 90).spots.get('campfire')
  const placed = S.ranch.residents.filter((r: any) => S.ranch.evening.spots[r.name])
  expect(placed.length).toBeGreaterThan(2)
  for (const r of S.ranch.residents) {
    const spot = S.ranch.evening.spots[r.name]
    expect(r.atFire).toBe(Boolean(spot))
    if (!spot) continue
    expect([r.x, r.y]).toEqual([spot.x, spot.y])
    expect(Math.abs(r.y - pit.base)).toBeLessThanOrEqual(6)
  }
})

test('the Hall of Fame statues stand where they stood as the campfire comes', () => {
  const team = ['charizard', 'blastoise', 'venusaur', 'pikachu', 'snorlax', 'lapras']
  const statues = (level: number, seed: number, width: number) => {
    fresh(['pidgey'], { ranchSeed: seed, ranchPoints: pointsFor(level), league: { fame: [{ team, at: NOON }] }, ranchStatueTeam: false, cozy: false })
    return decorOf(width, 100).tall.filter((p: any) => p.brought === 'statues').map((p: any) => [p.name, p.left, p.top])
  }
  for (const width of [160, 200]) {
    for (let seed = 1; seed <= 20; seed++) {
      const before = statues(4, seed, width)
      expect(before.length).toBeGreaterThan(0)
      expect(statues(5, seed, width)).toEqual(before)
    }
  }
  Object.assign(S, { league: null })
})

test('those sheltering from the rain, crowded by the barn, count no moments together', () => {
  fresh(['pidgey', 'snorlax'], { rainUntil: 1e9 })
  const [snorlax, pidgey] = ['snorlax', 'pidgey'].map(resident)
  Object.assign(snorlax, { mood: 'stand', x: 20, y: 60, target: { x: 20, y: 60 }, until: Infinity, berry: false, shelter: true })
  Object.assign(pidgey, { mood: 'stand', x: 20 + SPRITES.snorlax.width + 2, y: 60, until: Infinity, berry: false, shelter: true })
  pidgey.target = { x: pidgey.x, y: 60 }
  S.ranch.events = []
  S.tick = BOND_TICKS
  stepRanch(12, seeded(5))
  expect(S.ranch.events.filter((e: any) => e.kind === 'pal')).toEqual([])
  expect(S.ranch.bonds).toEqual({})
  S.rainUntil = 0
})

test("a beach mon's favorite spot by the sea is never called the pond's", () => {
  let seaside = 0
  for (let seed = 1; seed <= 30; seed++) {
    fresh(['pidgey', 'tentacool'], { ranchSeed: seed, ranchPoints: pointsFor(10), ranchBiomes: ['beach'], caughtKinds: kindsOf('beach'), ranchHidden: [] })
    const spot = favoriteSpot('tentacool')
    const feet = { x: spot.x + SPRITES.tentacool.width / 2, y: spot.y }
    const { waters } = decorOf(S.ranch.width, S.ranch.height)
    const into = (zone: string) => Math.min(...waters.filter((w: any) => w.zone === zone).map((w: any) => w.into(feet.x, feet.y)))
    if (favoriteWhere('tentacool') === 'pond') expect(into('pond')).toBeLessThan(3)
    if (into('beach') < 3 && into('pond') >= 3) seaside++
  }
  expect(seaside).toBeGreaterThan(0)
  Object.assign(S, { ranchBiomes: [...FRESH_BIOMES], caughtKinds: [] })
})

test("a berry's points come once in the time between berries a grass mon tends, a visitor's its own", async () => {
  fresh(['pidgey'])
  const { $ } = store()
  const points = async (at: number, more: Record<string, unknown> = {}) => {
    const before = S.ranchPoints
    S.ranch.events = [{ kind: 'points', amount: 1, berry: true, at, ...more }]
    await saveRanch($)
    return S.ranchPoints - before
  }
  // Berries 45 seconds apart, as a grass mon brings them, each its point
  expect(await points(NOON)).toBe(1)
  expect(await points(NOON + 45000)).toBe(1)
  expect(await points(NOON + 90000)).toBe(1)
  // Another session's berry in the same while, none; a visitor's berry, its own
  expect(await points(NOON + 90000 + 5000)).toBe(0)
  expect(await points(NOON + 90000 + 6000, { visit: true })).toBe(1)
})

test('a grass mon coming out brings the next berry sooner, never later', () => {
  fresh(['pidgey', 'oddish'])
  for (const r of S.ranch.residents) Object.assign(r, { mood: 'stand', until: Infinity })
  const plain = BERRY_EVERY_TICKS * ranchPerks(6).berryMinutes
  const sooner = Math.round(plain * BERRY_SOONER)
  // The last berry on the plain count, oddish just out
  Object.assign(S.ranch, { berry: null, berryTick: plain })
  S.tick = plain + sooner - 1
  stepRanch(12, seeded(9))
  expect(S.ranch.berry).toBeNull()
  S.tick = plain + sooner
  stepRanch(12, seeded(9))
  expect(S.ranch.berry).not.toBeNull()
})

test('a wild visitor goes home in the rain, a water one stays, and leaves no berry behind the barn', () => {
  for (const [name, goes] of [['rattata', true], ['psyduck', false]] as const) {
    fresh(['pidgey'], { rainUntil: 1e9 })
    S.ranch.residents = []
    visitorComes(S.ranch, name, 'meadow', seeded(3))
    Object.assign(S.ranch.visitor, { mood: 'stand', until: S.tick + 1000, until2: Infinity })
    S.tick++
    stepRanch(12, () => 0.9)
    expect(S.ranch.visitor.mood === 'leave').toBe(goes)
  }
  S.rainUntil = 0
  // Up by the barn, its berry none
  fresh(['pidgey'])
  S.ranch.residents = []
  S.ranch.berry = null
  visitorComes(S.ranch, 'rattata', 'meadow', seeded(3))
  const barn = barnOf(S.ranch.width)
  Object.assign(S.ranch.visitor, { x: barn.door + 30, y: barn.base, mood: 'stand', until: S.tick, until2: Infinity })
  S.tick++
  stepRanch(12, () => 0.1)
  expect(S.ranch.berry).toBeNull()
})

test("a session told of friends it didn't know of yet spends no moment on them", async () => {
  fresh(['pidgey', 'rattata'], { ranchPals: {} })
  const { $ } = store({ ranchPals: { 'pidgey+rattata': PAL_MOMENTS } })
  S.ranch.events = [{ kind: 'pal', pair: ['pidgey', 'rattata'] }]
  await saveRanch($)
  expect(S.ranchPals).toEqual({ 'pidgey+rattata': PAL_MOMENTS })
})

// A mon of the ranch deciding where to go next, with a roll under the odds of its chore
function toChore(name: string, others: string[], extra: Record<string, unknown> = {}) {
  fresh([name, ...others], extra)
  inOrder([name, ...others])
  const r = resident(name)
  // Waking from a nap, so a gag of its own doesn't come first
  Object.assign(r, { mood: 'nap', until: 0 })
  S.tick = 7
  stepRanch(12, () => 0.1)
  return r
}
// Beside the thing, or, its sides no room, before it
const beside = (r: any, piece: any) =>
  (r.target.y === Math.min(S.ranch.height, piece.base) && (r.target.x + SPRITES[r.name].width + 1 === piece.left || r.target.x === piece.right + 1)) ||
  (r.target.y === Math.min(S.ranch.height, piece.base + 4) && r.target.x + SPRITES[r.name].width > piece.left - SPRITES[r.name].width && r.target.x < piece.right + 1)
const brought = (...names: string[]) => {
  const decor = decorOf(S.ranch.width, S.ranch.height)
  return [...decor.tall, ...decor.flat].find((piece: any) => names.includes(piece.brought))
}

test('now and then a mon goes to do its chore where it is done, and is at it a while, its leaves falling', () => {
  const oddish = toChore('oddish', ['pidgey'])
  expect(oddish.chore).toBe(true)
  expect(saw('oddish')).toEqual(['chore'])
  expect(beside(oddish, brought('bush', 'bigBush'))).toBe(true)
  // There, at it
  Object.assign(oddish, { x: oddish.target.x, y: oddish.target.y })
  S.tick = 8
  stepRanch(12, seeded(2))
  expect(oddish).toMatchObject({ mood: 'stand', working: true })
  const leaves = () => ranchStamps().filter((s: any) => s.colors?.l === 0x5cc85c).length
  expect(leaves()).toBe(2)
  // Its while over, it goes about its day again
  S.tick = oddish.until
  stepRanch(12, () => 0.9)
  expect(oddish.working).toBe(false)
  expect(leaves()).toBe(0)
  // One with no chore never goes to one
  expect(toChore('pidgey', ['rattata']).chore).toBeUndefined()
  expect(saw('pidgey')).not.toContain('chore')
})

test("each chore's place: the well, the barn or the windmill, a boulder, the campfire, the flower bed before the bush, else where it stands", () => {
  // The spot as the rule has it: beside the thing, left then right, else before it, middle, left,
  // right, all of the mon on the meadow and dry, else where it stands
  const ruled = (r: any, piece: any) => {
    const wide = SPRITES[r.name].width
    const { width, height } = S.ranch
    const sides = [piece.left - wide - 1, piece.right + 1].map((x: number) => ({ x: Math.round(x), y: Math.min(height, piece.base) }))
    const front = [(piece.left + piece.right - wide) / 2, piece.left - wide / 2, piece.right - wide / 2].map((x: number) => ({ x: Math.round(x), y: Math.min(height, piece.base + 4) }))
    return [...sides, ...front].find((spot) => spot.x >= 0 && spot.x <= width - wide && spot.y >= SPRITES[r.name].height && standable(r.name, spot)) ?? { x: r.x, y: r.y }
  }
  const at = (r: any, piece: any) => {
    expect(r.chore).toBe(true)
    expect(r.target).toEqual(ruled(r, piece))
  }
  at(toChore('squirtle', ['pidgey'], { ranchPoints: pointsFor(6) }), brought('well'))
  const door = (barn: any) => ({ left: barn.door - 3, right: barn.door + 3, top: barn.base, base: barn.base + 3 })
  at(toChore('voltorb', ['pidgey'], { ranchPoints: pointsFor(6) }), door(barnOf(S.ranch.width)))
  at(toChore('voltorb', ['pidgey'], { ranchPoints: pointsFor(10) }), brought('windmill'))
  at(toChore('charmander', ['pidgey'], { ranchPoints: pointsFor(6) }), brought('campfire'))
  at(toChore('oddish', ['pidgey'], { ranchPoints: pointsFor(3) }), brought('flowers'))
  // The rock mon by the boulder nearest its middle, over many meadows, never one cut off by the
  // fence, beside it as a side is free
  let sides = 0
  for (let seed = 1; seed <= 20; seed++) {
    for (const name of ['geodude', 'onix']) {
      const rock = toChore(name, ['pidgey'], { ranchSeed: seed })
      const boulders = decorOf(S.ranch.width, S.ranch.height).tall.filter((piece: any) => piece.art[0] === '..kkkk..' || piece.art[0] === '..XXX..')
      if (boulders.length === 0) continue
      const away = (piece: any) => Math.hypot((piece.left + piece.right) / 2 - (rock.x + SPRITES[name].width / 2), piece.base - rock.y)
      const nearest = boulders.reduce((x: any, y: any) => (away(x) <= away(y) ? x : y))
      at(rock, nearest)
      expect(rock.target.y).toBeGreaterThanOrEqual(SPRITES[name].height)
      if (rock.target.y === Math.min(S.ranch.height, nearest.base)) sides++
    }
  }
  expect(sides).toBeGreaterThan(5)
  // Its sides no room, as by the pond or the meadow's edge, before it
  let before = 0
  for (let seed = 1; seed <= 40; seed++) {
    fresh(['voltorb', 'pidgey'], { ranchSeed: seed, ranchPoints: pointsFor(10) })
    for (const size of [{ width: 200, height: 100 }, { width: 130, height: 90 }]) {
      ranchNow(S.nowMs, size, seeded(2))
      inOrder(['voltorb', 'pidgey'])
      const voltorb = resident('voltorb')
      Object.assign(voltorb, { mood: 'nap', until: 0 })
      S.tick += 7
      stepRanch(12, () => 0.1)
      const windmill = brought('windmill')
      const wide = SPRITES.voltorb.width
      const ok = (spot: any) => spot.x >= 0 && spot.x <= S.ranch.width - wide && standable('voltorb', spot)
      const sides = [windmill.left - wide - 1, windmill.right + 1].map((x: number) => ({ x, y: Math.min(S.ranch.height, windmill.base) }))
      const front = { x: Math.round((windmill.left + windmill.right - wide) / 2), y: Math.min(S.ranch.height, windmill.base + 4) }
      if (!sides.some(ok) && ok(front)) {
        expect(voltorb.target).toEqual(front)
        before++
      }
    }
  }
  expect(before).toBeGreaterThan(0)
  // The well put away, right where it stands
  const squirtle = toChore('squirtle', ['pidgey'], { ranchPoints: pointsFor(6), ranchHidden: ['well'] })
  expect(squirtle.target).toEqual({ x: squirtle.x, y: squirtle.y })
  S.ranchHidden = []
})

test('at its chore a mon shows it: drops, sparks, a pebble kicked as it hops, smoke and embers, its sign left out', () => {
  const at = (name: string, level = 6) => {
    fresh([name, 'pidgey'], { ranchPoints: pointsFor(level) })
    inOrder([name, 'pidgey'])
    Object.assign(resident(name), { mood: 'stand', working: true, since: 0, heartUntil: 0 })
    const colors = new Set<number>()
    for (let k = 0; k < 20; k++) {
      S.tick = 1000 + k
      for (const s of ranchStamps()) for (const [ink, c] of Object.entries(s.colors ?? {})) colors.add(s.rows.join('|') === 'pp' && ink === 'p' ? -1 : (c as number))
    }
    return colors
  }
  expect(at('squirtle').has(0x5ab4ff)).toBe(true)
  expect(at('voltorb').has(0xffd23c)).toBe(true)
  // The pebble, its own stamp
  expect(at('geodude').has(-1)).toBe(true)
  const fire = at('charmander')
  expect(fire.has(0xffb43c) && fire.has(0x9a9aa0)).toBe(true)
  // The rock mon hops as it works
  fresh(['geodude', 'pidgey'])
  inOrder(['geodude', 'pidgey'])
  const geodude = resident('geodude')
  Object.assign(geodude, { mood: 'stand', working: true })
  const top = (tick: number) => {
    S.tick = tick
    return ranchStamps().find((s: any) => s.colors === COLORS.geodude.default).y
  }
  expect(top(1600)).toBe(top(1608) - 2)
  // No chore sign over one at its chore
  Object.assign(geodude, { since: 1600, heartUntil: 0 })
  S.tick = 1600
  expect(ranchStamps().filter((s: any) => s.rows === JOB_SIGNS.rocks.rows)).toEqual([])
})

test('night, the evening by the fire, a berry, the land changed, or the meadow resized take a mon off its chore', () => {
  const working = (more: Record<string, unknown> = {}) => {
    fresh(['squirtle', 'charmander', 'pidgey'], { ranchPoints: pointsFor(6), ...more })
    inOrder(['squirtle', 'charmander', 'pidgey'])
    const squirtle = resident('squirtle')
    Object.assign(squirtle, { mood: 'stand', working: true, until: S.tick + 300 })
    return squirtle
  }
  let squirtle = working({ nowMs: MIDNIGHT })
  S.tick++
  stepRanch(23, seeded(2))
  expect([squirtle.toBed, squirtle.working]).toEqual([true, false])
  squirtle = working({ nowMs: NINE_PM + 59 * 60000 })
  Object.assign(squirtle, { mood: 'walk', working: false, chore: true })
  S.tick++
  stepRanch(21, seeded(2))
  expect([squirtle.atFire, squirtle.chore]).toEqual([true, false])
  squirtle = working()
  // Its favorite, so it is the one that goes
  S.ranch.berry = { x: squirtle.x, y: squirtle.y, kind: BERRIES.findIndex((b) => b.name === favoriteBerryOf('squirtle')) }
  S.tick++
  stepRanch(12, seeded(2))
  expect([squirtle.berry, squirtle.working]).toEqual([true, false])
  // The land changed
  squirtle = working()
  S.ranch.ground = 'another'
  ranchNow(S.nowMs, { width: S.ranch.width, height: S.ranch.height }, seeded(2))
  expect([squirtle.chore, squirtle.working]).toEqual([false, false])
  // Resized, it decides anew at once
  squirtle = working()
  ranchNow(S.nowMs, { width: 240, height: 110 }, seeded(2))
  expect([squirtle.chore, squirtle.working, squirtle.until <= S.tick]).toEqual([false, false, true])
})

test("the fire mon's smoke rises from the campfire, not its head", () => {
  const charmander = toChore('charmander', ['pidgey'], { ranchPoints: pointsFor(6) })
  const pit = brought('campfire')
  Object.assign(charmander, { x: charmander.target.x, y: charmander.target.y, mood: 'stand', working: true, chore: false, until: Infinity })
  const smoke = () => ranchStamps().filter((s: any) => s.rows.length === 1 && s.rows[0] === 's' && [0xffb43c, 0x9a9aa0].includes(s.colors.s))
  S.tick = 3000
  const [puff] = smoke()
  expect(puff.x).toBeGreaterThanOrEqual(pit.left)
  expect(puff.x).toBeLessThanOrEqual(pit.right)
  expect(puff.y).toBeLessThanOrEqual(pit.top)
})

test('no evening by the fire in the rain or snow, those by it off to shelter, nor anyone left stuck by it as the meadow shrinks', () => {
  fresh(['charmander', 'pidgey', 'rattata'], { nowMs: NINE_PM + 59 * 60000 })
  for (let k = 0; k < 3000; k++) {
    S.tick++
    stepRanch(21, seeded(k + 1))
  }
  expect(S.ranch.residents.every((r: any) => r.atFire)).toBe(true)
  S.rainUntil = 1e12
  S.tick++
  stepRanch(21, seeded(2))
  expect(S.ranch.residents.some((r: any) => r.atFire)).toBe(false)
  for (let k = 0; k < 400; k++) {
    S.tick++
    stepRanch(21, seeded(k + 3))
  }
  expect(S.ranch.residents.filter((r: any) => !r.shelter)).toEqual([])
  S.rainUntil = 0
  // Gathered, the meadow made too small for room round the fire: none stands frozen
  fresh(['charmander', 'pidgey', 'rattata', 'meowth', 'abra', 'clefairy', 'jigglypuff', 'oddish'], { nowMs: NINE_PM + 58 * 60000, ranchPoints: pointsFor(10) })
  ranchNow(S.nowMs, { width: 300, height: 120 }, seeded(2))
  for (let k = 0; k < 4000; k++) {
    S.tick++
    stepRanch(21, seeded(k + 1))
  }
  ranchNow(S.nowMs, { width: 100, height: 50 }, seeded(2))
  for (let k = 0; k < 200; k++) {
    S.tick++
    stepRanch(21, seeded(k + 9))
  }
  expect(S.ranch.residents.filter((r: any) => r.until === Infinity && !r.atFire)).toEqual([])
})

test('the ghosts and the bats stay up all night about the meadow, napping more by day', async () => {
  expect(['gastly', 'haunter', 'gengar', 'zubat', 'golbat', 'pidgey'].map(nightOwl)).toEqual([true, true, true, true, true, false])
  fresh(['gastly', 'pidgey'], { nowMs: MIDNIGHT })
  inOrder(['gastly', 'pidgey'])
  S.tick = 7
  stepRanch(23, seeded(2))
  const [gastly, pidgey] = ['gastly', 'pidgey'].map(resident)
  expect(pidgey.toBed).toBe(true)
  expect(gastly.toBed).toBe(false)
  // Come where it was going at night, a roll that would nap another, it stays up
  Object.assign(gastly, { mood: 'walk', target: { x: gastly.x, y: gastly.y } })
  S.tick = 8
  stepRanch(23, () => 0)
  expect(gastly.mood).toBe('stand')
  const card = async () => (await drawRanch()).find((s: any) => s.press === 'ranch-pet-gastly').card
  expect(await card()).toContain('🌙 Up all night')
  // By day a roll that would nap an owl leaves another standing
  for (const [name, napped] of [['gastly', true], ['pidgey', false]] as const) {
    fresh([name, 'rattata'])
    inOrder([name, 'rattata'])
    const r = resident(name)
    Object.assign(r, { mood: 'walk', target: { x: r.x, y: r.y } })
    S.tick = 8
    stepRanch(12, () => 0.4)
    expect(r.mood === 'nap').toBe(napped)
  }
})

test('of a morning each sleeper wakes at a time of its own, the sleepyheads last, yawning as it stretches', () => {
  const SIX = MIDNIGHT + 6 * 3600 * 1000
  const names = ['pidgey', 'rattata', 'meowth', 'abra', 'snorlax']
  fresh(names, { nowMs: SIX - 60000 })
  for (const name of names) {
    const at = wakeAt(name)
    expect(at).toBeGreaterThanOrEqual(SIX)
    expect(at).toBeLessThan(SIX + (name === 'snorlax' ? 36 : 16) * 60000)
  }
  expect(wakeAt('snorlax')).toBeGreaterThanOrEqual(SIX + 20 * 60000)
  expect(new Set(names.map(wakeAt)).size).toBeGreaterThan(2)
  // Asleep in its bed, it sleeps on till its time, then stands a moment yawning
  inOrder(names)
  for (const r of S.ranch.residents) Object.assign(r, { mood: 'nap', toBed: true, until: 0 })
  const pidgey = resident('pidgey')
  S.nowMs = wakeAt('pidgey') - 1000
  S.tick = 9
  stepRanch(6, seeded(2))
  expect(pidgey.mood).toBe('nap')
  S.nowMs = wakeAt('pidgey')
  S.tick = 10
  stepRanch(6, seeded(2))
  expect(pidgey).toMatchObject({ mood: 'stand', toBed: false })
  expect(ranchStamps().some((s: any) => s.rows.join() === '.z.,z.z,.z.')).toBe(true)
  expect(resident('snorlax').mood).toBe('nap')
})

test('an Egg found lies a while on the grass between the two that found it', async () => {
  fresh(['pidgey', 'rattata'])
  const [pidgey, rattata] = ['pidgey', 'rattata'].map(resident)
  Object.assign(pidgey, { x: 20, y: 60 })
  Object.assign(rattata, { x: 60, y: 70 })
  const eggs = () => ranchStamps().filter((s: any) => s.colors?.e === 0xf4ecd8).length
  expect(eggs()).toBe(0)
  eggFound(['pidgey', 'rattata'])
  expect(S.ranch.egg.y).toBe(70)
  expect(S.ranch.egg.x).toBeGreaterThan(20)
  expect(S.ranch.egg.x).toBeLessThan(70)
  expect(eggs()).toBe(1)
  S.tick += 200
  expect(eggs()).toBe(0)
  // As the Ranch hands it over
  S.ranch.egg = null
  S.stats = { pidgey: { xp: 8000, caught: true, friendship: 200 }, rattata: { xp: 8000, caught: true, friendship: 200 } }
  const { $ } = store({ stats: S.stats })
  expect(await pairEgg($, ['pidgey', 'rattata'])).toBe(true)
  expect(S.ranch.egg).not.toBeNull()
})

test('a mon runs to its favorite berry from wherever it is, twice as fast, and hops for joy eating it', () => {
  fresh(['squirtle', 'pidgey'])
  inOrder(['squirtle', 'pidgey'])
  const [squirtle, pidgey] = ['squirtle', 'pidgey'].map(resident)
  const loved = BERRIES.findIndex((b) => b.name === favoriteBerryOf('squirtle'))
  expect(BERRIES[loved].name).not.toBe(favoriteBerryOf('pidgey'))
  Object.assign(pidgey, { x: 40, y: 60 })
  Object.assign(squirtle, { x: 100, y: 60 })
  S.ranch.berry = { x: 42, y: 60, kind: loved }
  S.tick = 7
  stepRanch(12, seeded(2))
  expect(squirtle).toMatchObject({ berry: true, lovesBerry: true })
  expect(pidgey.berry).toBeFalsy()
  // Two pixels a step
  const before = squirtle.x
  let k = 0
  while (squirtle.x === before && k++ < 20) {
    S.tick++
    stepRanch(12, seeded(2))
  }
  expect(before - squirtle.x).toBe(2)
  // Eating it, it hops higher than over another berry
  Object.assign(squirtle, { mood: 'eat', until: Infinity })
  const top = () => {
    S.tick = 1600
    return ranchStamps().find((s: any) => s.colors === COLORS.squirtle.default).y
  }
  const glad = top()
  squirtle.lovesBerry = false
  expect(top() - glad).toBe(1)
})

test('the rain leaves puddles a while, none of snow, and a water mon goes and stands by one', () => {
  const puddles = () => ranchStamps().filter((s: any) => s.rows[0] === '.pppp.').length
  fresh(['squirtle', 'pidgey'])
  inOrder(['squirtle', 'pidgey'])
  expect(puddles()).toBe(0)
  S.rainUntil = 1e12
  S.tick = 7
  stepRanch(12, seeded(2))
  expect(puddles()).toBeGreaterThan(0)
  S.rainUntil = 0
  S.tick += 2399
  expect(puddles()).toBeGreaterThan(0)
  // A water mon deciding where to go, a roll under the odds, by a puddle
  const squirtle = resident('squirtle')
  Object.assign(squirtle, { mood: 'nap', until: 0 })
  stepRanch(12, () => 0.1)
  const spots = ranchStamps().filter((s: any) => s.rows[0] === '.pppp.')
  expect(spots.some((p: any) => squirtle.target.x === p.x + 7 && squirtle.target.y === p.y + 3)).toBe(true)
  S.tick += 2
  expect(puddles()).toBe(0)
  // Snow leaves none
  fresh(['squirtle', 'pidgey'], { nowMs: new Date(2026, 11, 24, 12).getTime() })
  S.rainUntil = 1e12
  S.tick = 7
  stepRanch(12, seeded(2))
  S.rainUntil = 0
  expect(puddles()).toBe(0)
})

// A mon's own stamp as drawn now, its rows one string, and the same turned the other way
const rowsOf = (name: string) => ranchStamps().find((s: any) => s.colors === COLORS[name].default).rows.join('|')
const turned = (rows: string) => rows.split('|').map((row) => [...row].reverse().join('')).join('|')
const stampsLike = (rows: string[]) => ranchStamps().filter((s: any) => s.rows.join('|') === rows.join('|'))
// Rolls one after another, the last kept
const rolls = (...values: number[]) => () => (values.length > 1 ? values.shift()! : values[0])
const ALERT_ROWS = ['e', 'e', 'e', '.', 'e']
const HEART_ROWS = ['h.h', 'hhh', '.h.']
// Where a mon's drawn feet are: under its lowest row with a pixel
const feetOf = (name: string) => {
  const s = ranchStamps().find((one: any) => one.colors === COLORS[name].default)
  return s.y + Math.max(...s.rows.map((row: string, k: number) => (/[^.]/.test(row) ? k : -1))) + 1
}

test('those standing look at a berry lying, a visitor, or the campfire lit, the near ones looking up with a "!" as it comes', () => {
  fresh(['rattata', 'ekans'])
  inOrder(['rattata', 'ekans'])
  const rattata = resident('rattata')
  Object.assign(rattata, { x: 40, y: 70 })
  S.tick = 1000
  const plain = rowsOf('rattata')
  expect(turned(plain)).not.toBe(plain)
  S.ranch.berry = { x: 90, y: 70, kind: 0 }
  expect(rowsOf('rattata')).toBe(turned(plain))
  S.ranch.berry = { x: 5, y: 70, kind: 0 }
  expect(rowsOf('rattata')).toBe(plain)
  S.ranch.berry = null
  visitorComes(S.ranch, 'pidgey', 'meadow', seeded(2))
  S.ranch.visitor.x = 100
  expect(rowsOf('rattata')).toBe(turned(plain))
  // Still off past the side it comes in from, not yet on the meadow
  S.ranch.visitor.x = S.ranch.width
  expect(rowsOf('rattata')).toBe(plain)
  // The campfire lit of an evening
  fresh(['rattata', 'charmander'], { nowMs: NINE_PM })
  inOrder(['rattata', 'charmander'])
  const pit = decorOf(S.ranch.width, S.ranch.height).spots.get('campfire')
  Object.assign(resident('rattata'), { x: Math.max(0, pit.left - 40), y: pit.base })
  S.tick = 1000
  const lit = rowsOf('rattata')
  S.nowMs = NOON
  expect(turned(rowsOf('rattata'))).toBe(lit)
  // A berry dropped, those standing within reach of it look up, those further off don't
  const dropped = () => {
    fresh(['rattata', 'ekans'])
    inOrder(['rattata', 'ekans'])
    S.ranch.berryTick = -1e9
    S.tick = 7
  }
  dropped()
  stepRanch(12, () => 0.5)
  const at = { ...S.ranch.berry }
  dropped()
  const [near, far] = ['rattata', 'ekans'].map(resident)
  Object.assign(near, { x: Math.max(0, at.x - 20), y: at.y })
  Object.assign(far, { x: at.x < 80 ? S.ranch.width - SPRITES.ekans.width : 0, y: at.y })
  stepRanch(12, () => 0.5)
  expect(S.ranch.berry).toMatchObject({ x: at.x, y: at.y })
  expect(near.alertUntil).toBeGreaterThan(S.tick)
  expect(far.alertUntil ?? 0).toBeLessThanOrEqual(S.tick)
  expect(stampsLike(ALERT_ROWS).length).toBe(1)
  // A visitor come to where it wanders, the same
  fresh(['rattata', 'ekans'])
  inOrder(['rattata', 'ekans'])
  visitorComes(S.ranch, 'pidgey', 'meadow', seeded(2))
  const v = S.ranch.visitor
  Object.assign(resident('rattata'), { x: v.target.x, y: v.target.y })
  Object.assign(resident('ekans'), { x: v.target.x < 80 ? S.ranch.width - SPRITES.ekans.width : 0, y: v.target.y })
  Object.assign(v, { x: v.target.x, y: v.target.y })
  S.tick = 8
  stepRanch(12, seeded(2))
  expect(v.mood).toBe('stand')
  expect(resident('rattata').alertUntil).toBeGreaterThan(S.tick)
  expect(resident('ekans').alertUntil ?? 0).toBeLessThanOrEqual(S.tick)
})

test('one come out of the barn by day is welcomed, its friend first, the two glad of each other; none at night or in the rain', () => {
  const names = ['rattata', 'ekans', 'eevee', 'mankey', 'vulpix', 'growlithe', 'ponyta', 'meowth', 'jigglypuff', 'clefairy', 'abra', 'psyduck']
  const comingOut = (more: Record<string, unknown> = {}, friendOf = true) => {
    fresh(names, more)
    inOrder(S.ranch.residents.map((r: any) => r.name))
    const out = S.ranch.residents.map((r: any) => r.name)
    const comer = nextOutOf(names.filter((n) => !out.includes(n)))
    S.ranch.berryTick = 1e9
    const [leaver, ...rest] = S.ranch.residents
    const door = barnOf(S.ranch.width)
    const away = (r: any) => Math.hypot(r.x - door.door, r.y - door.base)
    const far = rest.reduce((a: any, b: any) => (away(a) >= away(b) ? a : b))
    if (friendOf) S.ranchPals = { [palKey(comer, far.name)]: PAL_MOMENTS }
    Object.assign(leaver, { mood: 'leave', target: { x: leaver.x, y: leaver.y } })
    S.tick = 8
    stepRanch(new Date(S.nowMs).getHours(), seeded(2))
    return { comer, far, greeters: S.ranch.residents.filter((r: any) => r.greet === comer) }
  }
  const { comer, far, greeters } = comingOut()
  expect(S.ranch.residents.length).toBeLessThan(names.length)
  expect(resident(comer)).toMatchObject({ mood: 'stand', meetWith: far.name })
  expect(greeters.map((r: any) => r.name)).toContain(far.name)
  expect(greeters.length).toBeLessThanOrEqual(2)
  // The nearest come too, the friend left out
  const plain = comingOut({}, false)
  expect(plain.greeters.length).toBe(2)
  expect(plain.greeters.map((r: any) => r.name)).not.toContain(plain.far.name)
  // Beside it, glad of each other
  const again = comingOut()
  const friend = resident(again.far.name)
  for (let k = 0; k < 4000 && friend.mood === 'walk'; k++) {
    S.tick++
    stepRanch(12, seeded(k + 3))
  }
  expect(friend).toMatchObject({ mood: 'stand', meetWith: again.comer })
  expect(friend.heartUntil).toBeGreaterThan(S.tick)
  expect(resident(again.comer).heartUntil).toBeGreaterThan(S.tick)
  // None in the rain, nor at night by the night owls up
  expect(comingOut({ rainUntil: 1e12 }).greeters).toEqual([])
  fresh([...names, 'zubat'], { nowMs: MIDNIGHT })
  S.ranch.residents = S.ranch.residents.filter((r: any) => r.name !== 'zubat').slice(0, 3)
  const [leaver, other] = S.ranch.residents
  S.ranch.residents.push({ name: 'zubat', x: other.x, y: other.y, dir: 1, mood: 'stand', until: Infinity, since: 0, target: { x: other.x, y: other.y } })
  Object.assign(leaver, { mood: 'leave', target: { x: leaver.x, y: leaver.y } })
  S.tick = 8
  stepRanch(23, seeded(2))
  expect(S.ranch.residents.some((r: any) => r !== leaver && r.since === 8)).toBe(true)
  expect(S.ranch.residents.filter((r: any) => r.greet)).toEqual([])
})

test('two friends passing each other stop face to face a moment, a heart between them, not again soon, nor two that are not friends', () => {
  const passing = (pals: Record<string, number>) => {
    fresh(['rattata', 'ekans', 'eevee'], { ranchPals: pals })
    inOrder(['rattata', 'ekans', 'eevee'])
    const [rattata, ekans] = ['rattata', 'ekans'].map(resident)
    Object.assign(rattata, { x: 40, y: 70, mood: 'walk', target: { x: 120, y: 70 } })
    Object.assign(ekans, { x: 40 + SPRITES.rattata.width + 10, y: 72, mood: 'walk', target: { x: 0, y: 72 } })
    Object.assign(resident('eevee'), { x: 0, y: 30 })
    S.tick = 8
    stepRanch(12, seeded(2))
    return [rattata, ekans]
  }
  const [rattata, ekans] = passing({ [palKey('rattata', 'ekans')]: PAL_MOMENTS })
  expect(rattata).toMatchObject({ mood: 'stand', meetWith: 'ekans' })
  expect(ekans).toMatchObject({ mood: 'stand', meetWith: 'rattata' })
  const hearts = stampsLike(HEART_ROWS)
  expect(hearts.length).toBe(1)
  expect(hearts[0].x).toBeGreaterThan(rattata.x)
  expect(hearts[0].x).toBeLessThan(ekans.x + SPRITES.ekans.width)
  // Each looks at the other: the one on the left turned to its right
  const facing = rowsOf('rattata')
  const until = rattata.meetUntil
  rattata.meetUntil = 0
  expect(rowsOf('rattata')).toBe(turned(facing))
  rattata.meetUntil = until
  S.tick += 100
  expect(stampsLike(HEART_ROWS)).toEqual([])
  // Passing again soon, they walk on
  Object.assign(rattata, { mood: 'walk', target: { x: 120, y: 70 } })
  Object.assign(ekans, { mood: 'walk', x: rattata.x + SPRITES.rattata.width + 10, target: { x: 0, y: 72 } })
  S.tick = 108
  stepRanch(12, seeded(2))
  expect([rattata.mood, ekans.mood]).toEqual(['walk', 'walk'])
  S.tick = 8 + 6000
  stepRanch(12, seeded(2))
  expect([rattata.mood, ekans.mood]).toEqual(['stand', 'stand'])
  // Not friends, they walk on
  const [a, b] = passing({})
  expect([a.mood, b.mood]).toEqual(['walk', 'walk'])
})

test('the rain over, the mons it caught shake the drops off, not the water ones, nor long after; the snow over, the flakes, not the ice ones', () => {
  const after = (gap: number, more: Record<string, unknown> = {}) => {
    fresh(['rattata', 'squirtle'], more)
    inOrder(['rattata', 'squirtle'])
    S.rainUntil = 1e12
    S.tick = 7
    stepRanch(12, seeded(2))
    S.rainUntil = 0
    S.tick = 7 + gap
    stepRanch(12, seeded(2))
    return ['rattata', 'squirtle'].map((name) => (resident(name).shakeUntil ?? 0) > S.tick)
  }
  expect(after(1)).toEqual([true, false])
  const drops = ranchStamps().filter((s: any) => s.rows.join() === 's' && s.colors.s === 0x5ab4ff)
  expect(drops.length).toBe(4)
  // Side to side
  const rattata = resident('rattata')
  const xs = new Set([0, 1, 2, 3].map((k) => {
    S.tick = 8 + k
    return ranchStamps().find((s: any) => s.colors === COLORS.rattata.default).x
  }))
  expect([...xs].sort()).toEqual([rattata.x - 1, rattata.x + 1].sort())
  S.tick += 40
  expect(ranchStamps().find((s: any) => s.colors === COLORS.rattata.default).x).toBe(rattata.x)
  expect(after(100)).toEqual([true, false])
  expect(after(101)).toEqual([false, false])
  // The snow over, the flakes, the water ones too, not the ice ones
  const names = ['rattata', 'squirtle', 'jynx']
  fresh(names, { nowMs: new Date(2026, 11, 24, 12).getTime() })
  inOrder(names)
  S.rainUntil = 1e12
  S.tick = 7
  stepRanch(12, seeded(2))
  S.rainUntil = 0
  S.tick = 8
  stepRanch(12, seeded(2))
  expect(names.map((name) => (resident(name).shakeUntil ?? 0) > S.tick)).toEqual([true, true, false])
  expect(ranchStamps().filter((s: any) => s.rows.join() === 's' && s.colors.s === 0xf0f6ff).length).toBe(8)
})

test('now and then a sleeper dreams, of a friend or of its favorite berry, the z over it the while', () => {
  const DREAM_ROWS = ['.ooooo.', 'o.....o', 'o.....o', 'o.....o', '.ooooo.', 'o......']
  const ZZZ = ['zzz', '..z', '.z.', 'zzz']
  const night = (pals: Record<string, number>) => {
    fresh(['rattata', 'ekans'], { nowMs: MIDNIGHT, ranchPals: pals })
    inOrder(['rattata', 'ekans'])
    Object.assign(resident('rattata'), { mood: 'nap', toBed: true })
    const icons: string[] = []
    let dreaming = 0
    for (let tick = 0; tick < 800; tick++) {
      S.tick = tick
      const bubble = stampsLike(DREAM_ROWS).length
      expect(bubble + stampsLike(ZZZ).length).toBe(1)
      if (bubble === 0) continue
      dreaming++
      const icon = ranchStamps().find((s: any) => s.rows.join() === HEART_ROWS.join() || s.rows.join() === '.k.,bBb,.b.')
      icons.push(icon.rows.join() === HEART_ROWS.join() ? 'friend' : 'berry')
    }
    return { dreaming, kinds: [...new Set(icons)].sort() }
  }
  expect(night({})).toEqual({ dreaming: 240, kinds: ['berry'] })
  expect(night({ [palKey('rattata', 'ekans')]: PAL_MOMENTS })).toEqual({ dreaming: 240, kinds: ['berry', 'friend'] })
  // Each its own favorite berry's colors
  expect(favoriteBerryOf('rattata')).not.toBe(favoriteBerryOf('ekans'))
  for (const name of ['rattata', 'ekans']) {
    fresh(['rattata', 'ekans'], { nowMs: MIDNIGHT })
    inOrder(['rattata', 'ekans'])
    Object.assign(resident(name), { mood: 'nap', toBed: true })
    let berry: any
    for (let tick = 0; tick < 400 && !berry; tick++) {
      S.tick = tick
      berry = ranchStamps().find((s: any) => s.rows.join() === '.k.,bBb,.b.')
    }
    expect(berry.colors).toBe(BERRIES.find((b) => b.name === favoriteBerryOf(name))!.colors)
  }
})

test('two friends near each other play tag a while, the one it counting then running twice as fast, the caught one it next, glad of it after', () => {
  fresh(['rattata', 'ekans', 'eevee'], { ranchPals: { [palKey('rattata', 'ekans')]: PAL_MOMENTS } })
  inOrder(['rattata', 'ekans', 'eevee'])
  const [rattata, ekans] = ['rattata', 'ekans'].map(resident)
  Object.assign(rattata, { x: 10, y: 70, target: { x: 10, y: 70 }, mood: 'nap', until: 0 })
  Object.assign(ekans, { x: 40, y: 70, target: { x: 40, y: 70 } })
  Object.assign(resident('eevee'), { x: 0, y: 30 })
  S.tick = 8
  // A roll under the odds of tag
  stepRanch(12, () => 0.1)
  expect(rattata.tag).toMatchObject({ with: 'ekans', chasing: true })
  expect(ekans.tag).toMatchObject({ with: 'rattata', chasing: false })
  // It counts while the other runs off, away from it
  const start = rattata.x
  for (let k = 0; k < 39; k++) {
    S.tick++
    stepRanch(12, () => 0.1)
  }
  expect(rattata.x).toBe(start)
  expect(ekans.x).toBeGreaterThan(40)
  // Then twice as fast
  S.tick = 48
  stepRanch(12, () => 0.1)
  expect(Math.max(Math.abs(rattata.x - start), Math.abs(rattata.y - 70))).toBe(2)
  // Caught, the other is it, counting first
  let k = 0
  while (!ekans.tag?.chasing && k++ < 2000) {
    S.tick++
    stepRanch(12, () => 0.1)
  }
  expect(ekans.tag.chasing).toBe(true)
  expect(rattata.tag.chasing).toBe(false)
  expect(ekans.tag.wait).toBe(S.tick + 40)
  // Its time up, they stand glad of it
  S.tick = rattata.tag.until
  stepRanch(12, () => 0.1)
  for (const r of [rattata, ekans]) {
    expect(r.tag).toBeNull()
    expect(r.mood).toBe('stand')
    expect(r.heartUntil).toBeGreaterThan(S.tick)
  }
  // Not with one that isn't a friend, nor one too far off
  for (const [pals, x] of [[{}, 70], [{ [palKey('rattata', 'ekans')]: PAL_MOMENTS }, 150]] as const) {
    fresh(['rattata', 'ekans', 'eevee'], { ranchPals: pals })
    inOrder(['rattata', 'ekans', 'eevee'])
    Object.assign(resident('rattata'), { x: 30, y: 70, mood: 'nap', until: 0 })
    Object.assign(resident('ekans'), { x, y: 70 })
    S.tick = 8
    stepRanch(12, () => 0.1)
    expect(resident('rattata').tag ?? null).toBeNull()
  }
  // The rain calls it off
  fresh(['rattata', 'ekans'], { ranchPals: { [palKey('rattata', 'ekans')]: PAL_MOMENTS } })
  inOrder(['rattata', 'ekans'])
  Object.assign(resident('rattata'), { x: 30, y: 70, mood: 'nap', until: 0 })
  Object.assign(resident('ekans'), { x: 70, y: 70 })
  S.tick = 8
  stepRanch(12, () => 0.1)
  expect(resident('rattata').tag).toBeTruthy()
  S.rainUntil = 1e12
  S.tick = 9
  stepRanch(12, () => 0.1)
  expect([resident('rattata').tag, resident('ekans').tag]).toEqual([null, null])
})

test('the fliers fly up as they go, a shadow under them, and perch on the roof or a treetop, one to a perch', () => {
  expect(['pidgey', 'charizard', 'zubat', 'dragonite', 'doduo', 'gyarados', 'butterfree', 'scyther', 'rattata'].map(flies)).toEqual([true, true, true, true, false, false, false, false, false])
  fresh(['pidgey', 'spearow', 'rattata'])
  inOrder(['pidgey', 'spearow', 'rattata'])
  const pidgey = resident('pidgey')
  Object.assign(pidgey, { x: 10, y: 80, mood: 'walk', target: { x: 140, y: 80 } })
  const shadow = () => ranchStamps().filter((s: any) => [0x1a2a1c, 0x8aa88a].includes(s.colors?.s)).length
  const ground = feetOf('pidgey')
  expect(shadow()).toBe(0)
  for (let k = 0; k < 40; k++) {
    S.tick++
    stepRanch(12, seeded(2))
  }
  expect(pidgey.air).toBe(8)
  expect(ground - feetOf('pidgey')).toBe(8)
  expect(shadow()).toBe(1)
  // Landed, back on the ground
  Object.assign(pidgey, { mood: 'stand', until: Infinity })
  for (let k = 0; k < 20; k++) {
    S.tick++
    stepRanch(12, seeded(2))
  }
  expect(pidgey.air).toBe(0)
  // Deciding, a roll under the odds of perching: off to the barn's roof, up on it there
  Object.assign(pidgey, { until: 0 })
  S.tick++
  stepRanch(12, () => 0.1)
  const barn = barnOf(S.ranch.width)
  expect(pidgey.perch.key).toBe('barn')
  expect(saw('pidgey')).toEqual(['perch'])
  expect(pidgey.target).toEqual({ x: barn.door - Math.round(SPRITES.pidgey.width / 2), y: barn.base + 1 })
  for (let k = 0; k < 4000 && (pidgey.mood === 'walk' || pidgey.air !== pidgey.perch.high); k++) {
    S.tick++
    stepRanch(12, seeded(2))
  }
  // Sitting up there a while
  pidgey.until = Infinity
  for (let k = 0; k < 20; k++) {
    S.tick++
    stepRanch(12, seeded(2))
  }
  expect(pidgey.air).toBe(pidgey.perch.high)
  expect(pidgey.perch.high).toBeGreaterThan(8)
  expect(shadow()).toBe(0)
  // Drawn and pointed at up there
  expect(ranchSpots().find((s: any) => s.name === 'pidgey').bottom).toBeLessThan(barn.base / S.ranch.height)
  // Another flier never on the same perch
  const spearow = resident('spearow')
  Object.assign(spearow, { mood: 'stand', until: 0 })
  S.tick++
  stepRanch(12, () => 0.1)
  if (spearow.perch) expect(spearow.perch.key).not.toBe('barn')
})

test('a digger goes underground, sinking a row a tick, on below twice as fast, and comes up elsewhere, a mound where it went in and out', () => {
  fresh(['diglett', 'rattata'])
  inOrder(['diglett', 'rattata'])
  const diglett = resident('diglett')
  Object.assign(diglett, { until: 0 })
  const from = { x: diglett.x, y: diglett.y }
  S.tick = 8
  // A roll past the odds of its chore, moving the rocks, under those of digging
  stepRanch(12, () => 0.3)
  expect(diglett.mood).toBe('dig')
  expect(saw('diglett')).toEqual(['dig'])
  const mounds = () => ranchStamps().filter((s: any) => s.rows.join() === '.mm.,mMmm').length
  expect(mounds()).toBe(1)
  const tall = () => ranchStamps().find((s: any) => s.colors === COLORS.diglett.default)?.rows.length ?? 0
  const whole = tall()
  S.tick = 11
  expect(tall()).toBeLessThan(whole)
  // Under, it doesn't move till it's out of sight
  for (let t = 9; t < 8 + SPRITES.diglett.height; t++) {
    S.tick = t
    stepRanch(12, () => 0.3)
  }
  expect({ x: diglett.x, y: diglett.y }).toEqual(from)
  let k = 0
  while (diglett.mood === 'dig' && k++ < 4000) {
    S.tick++
    stepRanch(12, () => 0.3)
  }
  expect(diglett.mood).toBe('stand')
  expect({ x: diglett.x, y: diglett.y }).toEqual(diglett.target)
  expect(diglett.target).not.toEqual(from)
  expect(mounds()).toBe(2)
  // Coming up, a row a tick
  expect(tall()).toBe(0)
  S.tick += 8
  expect(tall()).toBeGreaterThan(0)
  expect(tall()).toBeLessThan(whole)
  S.tick += 2400
  expect(mounds()).toBe(0)
})

test('a ghost fades away and back somewhere else, at night now and then beside a sleeper, which wakes with a start and drops off again', () => {
  fresh(['gastly', 'rattata'])
  inOrder(['gastly', 'rattata'])
  const gastly = resident('gastly')
  // Napping, so no gag; a roll under the odds of fading
  Object.assign(gastly, { mood: 'nap', until: 0 })
  const from = { x: gastly.x, y: gastly.y }
  S.tick = 8
  stepRanch(12, () => 0.1)
  expect(gastly.mood).toBe('fade')
  expect(saw('gastly')).toEqual(['fade'])
  const pixels = () => ranchStamps().filter((s: any) => s.colors === COLORS.gastly.default).flatMap((s: any) => [...s.rows.join('')]).filter((c: string) => c !== '.').length
  S.tick = 18
  const half = pixels()
  for (let t = 9; t <= 48; t++) {
    S.tick = t
    stepRanch(12, () => 0.1)
  }
  expect(gastly.mood).toBe('stand')
  expect({ x: gastly.x, y: gastly.y }).toEqual(gastly.target)
  expect(gastly.target).not.toEqual(from)
  S.tick = 18
  expect(half).toBeLessThan(pixels())
  expect(half).toBeGreaterThan(0)
  // At night: no gag, then a fade and a scare
  fresh(['gastly', 'rattata'], { nowMs: MIDNIGHT })
  inOrder(['gastly', 'rattata'])
  const [ghost, sleeper] = ['gastly', 'rattata'].map(resident)
  Object.assign(sleeper, { mood: 'nap', toBed: true, x: 60, y: 60 })
  Object.assign(ghost, { until: 0 })
  S.tick = 8
  stepRanch(23, rolls(0.9, 0.1, 0.1, 0.5))
  expect(ghost.scare).toBe('rattata')
  for (let t = 9; t <= 48; t++) {
    S.tick = t
    stepRanch(23, seeded(2))
  }
  expect(sleeper).toMatchObject({ mood: 'stand', startled: true, meetWith: 'gastly' })
  expect(ghost.meetWith).toBe('rattata')
  expect(saw('gastly').filter((event) => event === 'scare')).toEqual(['scare'])
  expect(saw('rattata')).not.toContain('scare')
  expect(stampsLike(ALERT_ROWS).length).toBe(1)
  for (let t = 49; t <= 90; t++) {
    S.tick = t
    stepRanch(23, seeded(2))
  }
  expect(sleeper).toMatchObject({ mood: 'nap', startled: false, toBed: true })
})

test('the pond is alive: rings on its water, a mon in it leaping now and then, Magikarp most often, splashing one close by', () => {
  fresh(['magikarp', 'rattata', 'ekans'])
  inOrder(['magikarp', 'rattata', 'ekans'])
  S.ranch.berryTick = 1e9
  const magikarp = resident('magikarp')
  // Well in the pond's water
  const pond = decorOf(S.ranch.width, S.ranch.height).waters.find((w: any) => w.zone === 'pond')
  let deep: number[] = []
  for (let y = pond.box.top; y <= pond.box.base; y++) for (let x = pond.box.left; x <= pond.box.right; x++) if (pond.into(x, y) < 0.4 && deep.length === 0) deep = [x, y]
  Object.assign(magikarp, { x: Math.round(deep[0] - SPRITES.magikarp.width / 2), y: deep[1] })
  const rest = Math.max(...Array.from({ length: 240 }, (_, t) => ((S.tick = t), feetOf('magikarp'))))
  const highs = Array.from({ length: 480 }, (_, t) => ((S.tick = t), rest - feetOf('magikarp')))
  expect(Math.max(...highs)).toBe(7)
  // Twice in that while, up and down again each time
  expect(highs.filter((h) => h > 0).length).toBe(30)
  // Rings on the water, after a leap and here and there
  const rings = () => ranchStamps().filter((s: any) => s.rows[0].includes('l') && s.colors.l !== undefined && Object.keys(s.colors).length === 1).length
  expect(Array.from({ length: 160 }, (_, t) => ((S.tick = t), rings())).some((n) => n > 0)).toBe(true)
  // One close by splashed, shaking it off; one further off not
  const [near, far] = ['rattata', 'ekans'].map(resident)
  Object.assign(near, { x: magikarp.x + SPRITES.magikarp.width + 3, y: magikarp.y })
  Object.assign(far, { x: Math.min(S.ranch.width - SPRITES.ekans.width, magikarp.x + 60), y: magikarp.y })
  let wet = false
  for (let t = 0; t < 240 && !wet; t++) {
    S.tick = t
    stepRanch(12, seeded(2))
    wet = (near.shakeUntil ?? 0) > S.tick
  }
  expect(wet).toBe(true)
  // Each leap seen once, Magikarp's for its research
  expect(saw('magikarp').length).toBeGreaterThan(0)
  expect(saw('magikarp').every((event) => event === 'leap')).toBe(true)
  expect(near.alertUntil).toBeGreaterThan(S.tick)
  expect(far.shakeUntil ?? 0).toBeLessThanOrEqual(S.tick)
  // On dry ground no leap
  Object.assign(magikarp, { x: 30, y: 60 })
  expect(new Set(Array.from({ length: 240 }, (_, t) => ((S.tick = t), feetOf('magikarp')))).size).toBe(1)
})

test('snow falling by day, two mons build a snowman ball by ball, then go about the day, and it stands till the day is over, one a day', () => {
  const SNOWMAN = ['..D..', '.DDD.', '.nnn.', '.nLn.', 'nnnnn', 'nnnnn', '.nnn.']
  const WINTER = new Date(2026, 11, 24, 12).getTime()
  fresh(['rattata', 'ekans', 'eevee'], { nowMs: WINTER })
  inOrder(['rattata', 'ekans', 'eevee'])
  S.ranch.berryTick = 1e9
  const shown = () => ranchStamps().find((s: any) => SNOWMAN.join('|').endsWith(s.rows.join('|')) && s.rows.every((row: string) => row.length === 5))?.rows.length ?? 0
  expect(shown()).toBe(0)
  S.rainUntil = 1e12
  S.tick = 7
  stepRanch(12, seeded(2))
  const snowman = S.ranch.snowman
  expect(snowman.day).toBe(new Date(WINTER).toDateString())
  const builders = S.ranch.residents.filter((r: any) => r.building)
  expect(builders.length).toBeGreaterThan(0)
  expect(builders.length).toBeLessThanOrEqual(2)
  for (const b of builders) expect(b.shelter).toBe(false)
  expect(shown()).toBe(2)
  // At it, standing by it, while the others shelter
  for (let k = 0; k < 1200; k++) {
    S.tick++
    stepRanch(12, seeded(k + 2))
  }
  for (const b of builders) expect(b.mood).toBe('stand')
  for (const b of builders) expect(Math.abs(b.y - snowman.y)).toBe(0)
  expect(shown()).toBe(5)
  for (let k = 0; k < 1200; k++) {
    S.tick++
    stepRanch(12, seeded(k + 2))
  }
  expect(shown()).toBe(7)
  for (const b of builders) {
    expect(b.building).toBe(false)
    expect(b.heartUntil).toBeGreaterThan(S.tick - 20)
  }
  // The snow over, it stands; no second one that day
  S.rainUntil = 0
  S.tick += 100
  stepRanch(12, seeded(2))
  expect(shown()).toBe(7)
  S.rainUntil = 1e12
  S.tick++
  stepRanch(12, seeded(2))
  expect(S.ranch.snowman.start).toBe(snowman.start)
  // The next day, gone
  S.nowMs = WINTER + 24 * 3600 * 1000
  S.rainUntil = 0
  expect(shown()).toBe(0)
  // Rain, not snow, builds none
  fresh(['rattata', 'ekans', 'eevee'])
  S.rainUntil = 1e12
  S.tick = 7
  stepRanch(12, seeded(2))
  expect(S.ranch.snowman ?? null).toBeNull()
})

const NOTE_ROWS = '.nn,.n.,nn.'
test('those by the fire sing now and then, notes rising by them, none on the way to it or away from it', () => {
  fresh(['charmander', 'rattata'], { nowMs: NINE_PM })
  inOrder(['charmander', 'rattata'])
  const rattata = resident('rattata')
  Object.assign(rattata, { atFire: true })
  const notes = () => ranchStamps().filter((s: any) => s.rows.join() === NOTE_ROWS).length
  const over = () => Array.from({ length: 600 }, (_, t) => ((S.tick = t), notes()))
  const counts = over()
  expect(counts.filter((n) => n === 2).length).toBe(100)
  expect(counts.every((n) => n === 0 || n === 2)).toBe(true)
  Object.assign(rattata, { mood: 'walk' })
  expect(over().every((n) => n === 0)).toBe(true)
  Object.assign(rattata, { mood: 'stand', atFire: false })
  expect(over().every((n) => n === 0)).toBe(true)
})

test('of some evenings Jigglypuff by the fire sings its lullaby, the others hushed, and all fall asleep there, each going to its bed at a time of its own', () => {
  const names = ['jigglypuff', 'charmander', 'rattata']
  const evening = (seed: number, list = names) => {
    fresh(list, { nowMs: NINE_PM, ranchSeed: seed })
    S.tick = 8
    stepRanch(21, seeded(2))
    return S.ranch.evening
  }
  const plans = Array.from({ length: 30 }, (_, k) => evening(k + 1))
  // Some evenings none, though there'd be time for it
  const roomy = (p: any) => Math.max(...(Object.values(p.times) as number[])) + 15 * 60000 < NINE_PM + 3600000
  expect(plans.some((p: any) => p.lullabyAt === null && roomy(p))).toBe(true)
  const seed = plans.findIndex((p: any) => p.lullabyAt !== null) + 1
  expect(seed).toBeGreaterThan(0)
  for (const p of plans.filter((one: any) => one.lullabyAt !== null)) {
    const last = Math.max(...(Object.values(p.times) as number[]))
    expect(p.lullabyAt - last).toBeGreaterThanOrEqual(5 * 60000)
    expect(p.lullabyAt - last).toBeLessThanOrEqual(15 * 60000)
    expect(p.lullabyAt).toBeLessThan(NINE_PM + 3600000)
  }
  // None without Jigglypuff
  expect(Array.from({ length: 30 }, (_, k) => evening(k + 1, ['charmander', 'rattata', 'meowth']).lullabyAt).every((at) => at === null)).toBe(true)
  // All gathered by the fire, its time come, Jigglypuff sings, in pink, the others hushed
  const plan = evening(seed)
  for (const r of S.ranch.residents) {
    expect(plan.spots[r.name]).toBeTruthy()
    Object.assign(r, { ...plan.spots[r.name], atFire: true, mood: 'stand', until: Infinity, since: 0, target: plan.spots[r.name] })
  }
  S.ranch.berryTick = 1e9
  S.nowMs = plan.lullabyAt
  S.tick = 100
  stepRanch(21, seeded(2))
  expect(S.ranch.lullaby).toMatchObject({ singer: 'jigglypuff', start: 100 })
  expect(saw('jigglypuff')).toContain('lullaby')
  expect(S.researchDue.filter((d: any) => d.event === 'lullaby').length).toBe(1)
  const notes = () => ranchStamps().filter((s: any) => s.rows.join() === NOTE_ROWS)
  for (let t = 100; t < 200; t += 7) {
    S.tick = t
    expect(notes().length).toBe(2)
    expect(notes().every((n: any) => [0xff5f9e, 0xd8306e].includes(n.colors.n))).toBe(true)
  }
  for (let t = 101; t < 200; t++) {
    S.tick = t
    stepRanch(21, seeded(2))
  }
  expect(S.ranch.residents.every((r: any) => r.mood === 'stand')).toBe(true)
  // Done, all asleep there, each till a time of its own
  S.tick = 200
  stepRanch(21, seeded(2))
  for (const r of S.ranch.residents) {
    expect(r).toMatchObject({ mood: 'nap', atFire: true })
    expect(r.lulled - S.nowMs).toBeGreaterThanOrEqual(5 * 60000)
    expect(r.lulled - S.nowMs).toBeLessThanOrEqual(40 * 60000)
  }
  expect(new Set(S.ranch.residents.map((r: any) => r.lulled)).size).toBeGreaterThan(1)
  // Once an evening, Jigglypuff up by the fire again
  const jigglypuff = resident('jigglypuff')
  const lulled = jigglypuff.lulled
  Object.assign(jigglypuff, { mood: 'stand', lulled: null })
  S.tick = 300
  stepRanch(21, seeded(2))
  expect(S.ranch.lullaby.start).toBe(100)
  Object.assign(jigglypuff, { mood: 'nap', lulled })
  // One whose time comes of the evening goes to its bed and sleeps on there
  const [first, ...rest] = S.ranch.residents.filter((r: any) => r !== jigglypuff)
  first.lulled = S.nowMs
  S.tick = 301
  stepRanch(21, seeded(2))
  expect(first).toMatchObject({ mood: 'walk', toBed: true, atFire: false })
  expect(rest.every((r: any) => r.mood === 'nap' && r.atFire)).toBe(true)
  for (let k = 0; k < 6000 && first.mood === 'walk'; k++) {
    S.tick++
    stepRanch(21, seeded(k + 2))
  }
  expect(first).toMatchObject({ mood: 'nap', toBed: true })
  S.tick += 2000
  stepRanch(21, seeded(2))
  expect(first.mood).toBe('nap')
  // The others sleep on by the fire past 22:00, till theirs
  for (const r of [...rest, jigglypuff]) r.lulled = NINE_PM + 70 * 60000
  S.nowMs = NINE_PM + 65 * 60000
  S.tick++
  stepRanch(22, seeded(2))
  expect([...rest, jigglypuff].every((r: any) => r.mood === 'nap' && r.atFire && !r.toBed)).toBe(true)
  S.nowMs = NINE_PM + 70 * 60000
  S.tick++
  stepRanch(22, seeded(2))
  expect([...rest, jigglypuff].every((r: any) => r.mood === 'walk' && r.toBed && !r.atFire)).toBe(true)
})

test('one asleep by the fire, underground, or fading is never the one sent into the barn, the next out longest going instead', () => {
  for (const away of [{ mood: 'nap', lulled: Infinity }, { mood: 'dig', digAt: 0 }, { mood: 'fade', fadeAt: 0 }]) {
    fresh(['rattata', 'ekans', 'eevee', 'meowth', 'pidgey', 'oddish', 'jigglypuff'])
    const out = S.ranch.residents
    expect(out.length).toBeLessThan(7)
    out.forEach((r: any, k: number) => Object.assign(r, { since: k }))
    Object.assign(out[0], away)
    ranchNow(S.nowMs + RANCH_TURN_MS, SIZE, seeded(3))
    expect(out[0].mood).toBe(away.mood)
    expect(out[1].mood).toBe('leave')
  }
})

test('one underground or fading is let be by the night and the land changed till it is up or back', () => {
  fresh(['diglett', 'rattata'], { nowMs: MIDNIGHT })
  inOrder(['diglett', 'rattata'])
  const diglett = resident('diglett')
  Object.assign(diglett, { mood: 'dig', digAt: 8, target: favoriteSpot('diglett') })
  S.tick = 8
  stepRanch(23, seeded(2))
  expect(diglett.mood).toBe('dig')
  for (let k = 0; k < 4000 && diglett.mood === 'dig'; k++) {
    S.tick++
    stepRanch(23, seeded(2))
  }
  expect(diglett.mood).toBe('stand')
  // Up, it goes to bed
  S.tick++
  stepRanch(23, seeded(2))
  expect(diglett).toMatchObject({ mood: 'walk', toBed: true })
  // The land changed, on its way still, as is a ghost fading
  for (const [name, mood] of [['diglett', 'dig'], ['gastly', 'fade']]) {
    fresh([name, 'rattata'])
    inOrder([name, 'rattata'])
    Object.assign(resident(name), { mood, digAt: 0, fadeAt: 0, target: favoriteSpot(name) })
    S.ranch.ground = 'another'
    ranchNow(S.nowMs, SIZE, seeded(2))
    expect(resident(name).mood).toBe(mood)
  }
})

test('two water mons play no tag in the rain, as they would out of it', () => {
  for (const rain of [0, 1e12]) {
    fresh(['squirtle', 'psyduck'], { ranchPals: { [palKey('squirtle', 'psyduck')]: PAL_MOMENTS } })
    inOrder(['squirtle', 'psyduck'])
    S.ranch.berryTick = 1e9
    const [squirtle, psyduck] = ['squirtle', 'psyduck'].map(resident)
    Object.assign(squirtle, { mood: 'nap', until: 0 })
    Object.assign(psyduck, { x: squirtle.x + 15, y: squirtle.y })
    S.rainUntil = rain
    S.tick = 8
    // A roll past the odds of its chore, then one under those of tag
    stepRanch(12, rolls(0.9, 0.1))
    // Never called from what it was at, to stand anew where it stood
    expect([Boolean(squirtle.tag), psyduck.mood, psyduck.until]).toEqual(rain === 0 ? [true, 'walk', Infinity] : [false, 'stand', Infinity])
  }
})

test('one of the meadow running off in tag stays in front of the barn', () => {
  fresh(['rattata', 'ekans'])
  inOrder(['rattata', 'ekans'])
  S.ranch.berryTick = 1e9
  const barn = barnOf(S.ranch.width)
  const [rattata, ekans] = ['rattata', 'ekans'].map(resident)
  expect(barn.left).toBeGreaterThan(10 + SPRITES.rattata.width)
  const y = barn.base + 2
  Object.assign(rattata, { x: 40, y, mood: 'walk', target: { x: 40, y }, tag: { with: 'ekans', chasing: false, until: 1e9, wait: 0 } })
  Object.assign(ekans, { x: 60, y, mood: 'walk', target: { x: 60, y }, tag: { with: 'rattata', chasing: true, until: 1e9, wait: 1e9 } })
  S.tick = 8
  // A roll sending it up as far as it goes
  stepRanch(12, () => 0)
  expect(rattata.target.x).toBe(10)
  expect(rattata.target.y).toBe(barn.base + 1)
})

test('the snowman and the puddles keep off what the levels brought, at any seed', () => {
  const clear = (box: any, piece: any) => box.right <= piece.left || box.left >= piece.right || box.base <= piece.top || box.top >= piece.base
  const WINTER = new Date(2026, 11, 24, 12).getTime()
  let checked = 0
  for (let seed = 1; seed <= 24; seed++) {
    for (const nowMs of [NOON, WINTER]) {
      fresh(['rattata', 'ekans', 'eevee'], { ranchSeed: seed, ranchPoints: pointsFor(10), nowMs })
      inOrder(['rattata', 'ekans', 'eevee'])
      S.ranch.berryTick = 1e9
      S.rainUntil = 1e12
      S.tick = 7
      stepRanch(12, seeded(2))
      const { tall, flat } = decorOf(S.ranch.width, S.ranch.height)
      const brought = [...tall, ...flat].filter((piece: any) => piece.brought)
      const s = S.ranch.snowman
      const boxes = nowMs === WINTER ? (s?.x != null ? [{ left: s.x, right: s.x + 5, top: s.y - 7, base: s.y }] : []) : ranchStamps().filter((p: any) => p.rows[0] === '.pppp.').map((p: any) => ({ left: p.x, right: p.x + 6, top: p.y, base: p.y + 3 }))
      for (const box of boxes) for (const piece of brought) expect(clear(box, piece)).toBe(true)
      checked += boxes.length
    }
  }
  expect(checked).toBeGreaterThan(48)
})

test('one in bed from a night before gets up of an evening, as one gone to bed from the fire that evening does not', () => {
  fresh(['rattata', 'ekans', 'eevee'], { nowMs: NINE_PM + 10 * 60000 })
  inOrder(['rattata', 'ekans', 'eevee'])
  S.ranch.berryTick = 1e9
  const [rattata, ekans, eevee] = ['rattata', 'ekans', 'eevee'].map(resident)
  Object.assign(rattata, { mood: 'nap', toBed: true, until: 0 })
  Object.assign(ekans, { mood: 'nap', toBed: true, until: 0, earlyBed: new Date(NINE_PM).toDateString() })
  Object.assign(eevee, { mood: 'walk', toBed: true, target: { x: eevee.x + 20, y: eevee.y } })
  S.tick = 8
  stepRanch(21, seeded(2))
  expect(rattata).toMatchObject({ mood: 'stand', toBed: false })
  expect(ekans).toMatchObject({ mood: 'nap', toBed: true })
  expect(eevee.toBed).toBe(false)
  // The evening after, it too
  ekans.earlyBed = new Date(NINE_PM - 24 * 3600000).toDateString()
  S.tick++
  stepRanch(21, seeded(2))
  expect(ekans.mood).toBe('stand')
})

// Steps the ranch so many ticks on, at an hour, from a seed
const stepFor = (ticks: number, hour = 12, seed = 2) => {
  for (let k = 0; k < ticks; k++) {
    S.tick++
    stepRanch(hour, seeded(seed + k))
  }
}
const stampOf = (name: string) => ranchStamps().find((s: any) => s.colors === COLORS[name].default)
const firstRow = (rows: string[]) => rows.findIndex((row) => /[^.]/.test(row))
// Rolls given first, then a seed's
const thenSeeded = (first: number[], seed = 5) => {
  const rest = seeded(seed)
  return () => (first.length > 0 ? first.shift()! : rest())
}

test('a bat now and then naps by day hanging upside down under the eaves, at a corner of its own, and flies off after', () => {
  fresh(['zubat', 'golbat', 'rattata'])
  inOrder(['zubat', 'golbat', 'rattata'])
  S.ranch.berryTick = 1e9
  const barn = barnOf(S.ranch.width)
  const eave = barn.top + barn.art.findIndex((row: string) => row.includes('R'))
  const [zubat, golbat] = ['zubat', 'golbat'].map(resident)
  // Arrived somewhere, rolls under the odds of a nap and of the eaves
  for (const bat of [zubat, golbat]) Object.assign(bat, { mood: 'walk', target: { x: bat.x, y: bat.y } })
  S.tick = 8
  stepRanch(12, () => 0.1)
  expect(zubat).toMatchObject({ doing: 'roost', mood: 'walk', target: { x: barn.left + 1, y: barn.base + 1 } })
  expect(golbat.doing).toBe('roost')
  // The other corner, its wall's right end
  expect(golbat.target.x).toBe(barn.left + barn.art.find((row: string) => row.includes('R')).lastIndexOf('R') + 1 - SPRITES.golbat.width)
  let k = 0
  while ((zubat.mood !== 'nap' || zubat.air !== zubat.perch.high) && k++ < 4000) stepFor(1)
  expect(zubat.mood).toBe('nap')
  expect(saw('zubat')).toContain('roost')
  // Upside down, hanging from the eaves
  const hung = stampOf('zubat')
  expect(hung.y + firstRow(hung.rows)).toBe(eave)
  zubat.doing = null
  expect(stampOf('zubat').rows.join('|')).toBe(hung.rows.toReversed().join('|'))
  zubat.doing = 'roost'
  // Its nap over, off it flies
  zubat.until = S.tick + 1
  stepFor(2)
  expect(zubat.doing).toBeNull()
  // None by night, the bats up then
  fresh(['zubat', 'rattata'], { nowMs: MIDNIGHT })
  inOrder(['zubat', 'rattata'])
  Object.assign(resident('zubat'), { mood: 'walk', target: { x: resident('zubat').x, y: resident('zubat').y } })
  S.tick = 8
  stepRanch(23, () => 0.1)
  expect(resident('zubat').doing ?? null).toBeNull()
  // One still hanging there as night comes wakes as its nap is over
  Object.assign(resident('zubat'), { mood: 'nap', doing: 'roost', doingAt: 0, until: 0 })
  S.tick = 12
  stepRanch(23, seeded(2))
  expect(resident('zubat').mood).not.toBe('nap')
})

test('the Psychic ones now and then teleport to where they are going, the ring of light over them, Jynx not', () => {
  fresh(['abra', 'rattata'])
  inOrder(['abra', 'rattata'])
  S.ranch.berryTick = 1e9
  const abra = resident('abra')
  Object.assign(abra, { mood: 'nap', until: 0 })
  const from = { x: abra.x, y: abra.y }
  S.tick = 8
  stepRanch(12, () => 0.1)
  expect(abra.mood).toBe('blink')
  expect(saw('abra')).toEqual(['blink'])
  const ring = () => ranchStamps().some((s: any) => Object.values(s.colors).includes(0xff6ad5))
  S.tick = 18
  expect(ring()).toBe(true)
  for (let t = 9; t < 8 + 25; t++) {
    S.tick = t
    stepRanch(12, seeded(2))
  }
  expect({ x: abra.x, y: abra.y }).toEqual(from)
  S.tick = 8 + 25
  stepRanch(12, seeded(2))
  expect({ x: abra.x, y: abra.y }).toEqual(abra.target)
  for (let t = 34; t <= 8 + 50; t++) {
    S.tick = t
    stepRanch(12, seeded(2))
  }
  expect(abra.mood).toBe('stand')
  expect(ring()).toBe(false)
  // Psychic only second, never
  fresh(['jynx', 'rattata'])
  inOrder(['jynx', 'rattata'])
  Object.assign(resident('jynx'), { mood: 'nap', until: 0 })
  S.tick = 8
  stepRanch(12, () => 0.1)
  expect(resident('jynx').mood).not.toBe('blink')
})

test('Ditto now and then turns into the mon nearest it a while, in lavender, half there as it turns', () => {
  fresh(['ditto', 'rattata'])
  inOrder(['ditto', 'rattata'])
  S.ranch.berryTick = 1e9
  const ditto = resident('ditto')
  Object.assign(ditto, { mood: 'nap', until: 0 })
  S.tick = 8
  stepRanch(12, () => 0.1)
  expect(ditto.copyOf).toBe('rattata')
  expect(ditto.copyUntil - S.tick).toBeGreaterThanOrEqual(2400)
  const drawn = () => ranchStamps().find((s: any) => s.x === Math.round(ditto.x) && s.y <= ditto.y && s.colors !== COLORS.rattata.default && s.rows[0].length === SPRITES.rattata.width)
  S.tick = 100
  const copy = drawn()
  expect(copy).toBeTruthy()
  const lavender = Object.values(copy.colors as Record<string, number>).filter((ink) => typeof ink === 'number')
  expect(lavender.every((ink) => (ink >> 16) >= ((ink >> 8) & 255) && (ink & 255) >= ((ink >> 8) & 255))).toBe(true)
  // Half there as it turns
  const pixels = (st: any) => st.rows.join('').replace(/\./g, '').length
  S.tick = 10
  expect(pixels(drawn())).toBeLessThan(pixels(copy))
  // Itself again once its while is up
  S.tick = ditto.copyUntil
  expect(stampOf('ditto')).toBeTruthy()
})

test('Snorlax now and then lies down across the path for a long nap, snoring, and the others walk round it', () => {
  fresh(['snorlax', 'rattata'])
  inOrder(['snorlax', 'rattata'])
  S.ranch.berryTick = 1e9
  const snorlax = resident('snorlax')
  Object.assign(snorlax, { mood: 'nap', until: 0 })
  S.tick = 8
  stepRanch(12, () => 0.1)
  expect(snorlax.doing).toBe('path')
  const { pathMiddle } = decorOf(S.ranch.width, S.ranch.height)
  expect(Math.abs(snorlax.target.x + SPRITES.snorlax.width / 2 - pathMiddle(snorlax.target.y))).toBeLessThanOrEqual(1)
  Object.assign(snorlax, { x: snorlax.target.x, y: snorlax.target.y })
  S.tick = 12
  stepRanch(12, seeded(2))
  expect(snorlax.mood).toBe('nap')
  expect(snorlax.until - S.tick).toBeGreaterThanOrEqual(2400)
  // Snoring, a big z, its belly rising
  expect(stampsLike(['zzzz', '...z', '..z.', '.z..', 'zzzz']).length).toBe(1)
  expect(new Set(Array.from({ length: 60 }, (_, t) => ((S.tick = 100 + t), feetOf('snorlax')))).size).toBe(2)
  // One walking across its way goes round it
  const rattata = resident('rattata')
  const w = SPRITES.snorlax.width
  Object.assign(rattata, { x: Math.max(0, snorlax.x - 20), y: snorlax.y, mood: 'walk', target: { x: Math.min(S.ranch.width - SPRITES.rattata.width, snorlax.x + w + 10), y: snorlax.y } })
  let k = 0
  let crossed = false
  while ((rattata.x !== rattata.target.x || rattata.y !== rattata.target.y) && k++ < 4000) {
    S.tick++
    stepRanch(12, seeded(2))
    if (Math.abs(rattata.y - snorlax.y) <= 3 && rattata.x < snorlax.x + w && rattata.x + SPRITES.rattata.width > snorlax.x) crossed = true
  }
  expect(crossed).toBe(false)
  expect({ x: rattata.x, y: rattata.y }).toEqual(rattata.target)
  // Nor coming at it from behind, going to its front, out past its nearer end instead
  Object.assign(rattata, { x: snorlax.x + 4, y: snorlax.y - 14, mood: 'walk', target: { x: snorlax.x + 4, y: Math.min(S.ranch.height, snorlax.y + 10) } })
  k = 0
  crossed = false
  while ((rattata.x !== rattata.target.x || rattata.y !== rattata.target.y) && k++ < 4000) {
    S.tick++
    stepRanch(12, seeded(2))
    if (Math.abs(rattata.y - snorlax.y) <= 3 && rattata.x < snorlax.x + w && rattata.x + SPRITES.rattata.width > snorlax.x) crossed = true
  }
  expect(crossed).toBe(false)
  expect({ x: rattata.x, y: rattata.y }).toEqual(rattata.target)
  // Nor from behind to a spot by its far end, along behind it instead
  Object.assign(rattata, { x: snorlax.x + 4, y: snorlax.y - 8, mood: 'walk', target: { x: Math.min(S.ranch.width - SPRITES.rattata.width, snorlax.x + w + 6), y: snorlax.y } })
  k = 0
  crossed = false
  while ((rattata.x !== rattata.target.x || rattata.y !== rattata.target.y) && k++ < 4000) {
    S.tick++
    stepRanch(12, seeded(2))
    if (Math.abs(rattata.y - snorlax.y) <= 3 && rattata.x < snorlax.x + w && rattata.x + SPRITES.rattata.width > snorlax.x) crossed = true
  }
  expect(crossed).toBe(false)
  expect({ x: rattata.x, y: rattata.y }).toEqual(rattata.target)
  // Going where it lies, it waits beside it, still
  Object.assign(rattata, { x: Math.max(0, snorlax.x - SPRITES.rattata.width), y: snorlax.y, mood: 'walk', target: { x: snorlax.x + 2, y: snorlax.y } })
  const waits = new Set(Array.from({ length: 40 }, () => (S.tick++, stepRanch(12, seeded(2)), rattata.x + ',' + rattata.y)))
  expect(waits.size).toBe(1)
})

test('Slowpoke now and then fishes by the pond, its back to it, a bite splashing at its tail and a "!" only a while after', () => {
  const w = SPRITES.slowpoke.width
  const sides = new Set<number>()
  for (let seed = 1; seed <= 12; seed++) {
    fresh(['slowpoke', 'rattata'])
    inOrder(['slowpoke', 'rattata'])
    S.ranch.berryTick = 1e9
    Object.assign(resident('slowpoke'), { mood: 'nap', until: 0 })
    S.tick = 8
    // A roll past the odds of its chore, then one under those of fishing
    stepRanch(12, thenSeeded([0.9, 0.1], seed))
    const one = resident('slowpoke')
    expect(one.doing).toBe('fish')
    // On the shore, its tail over the water, whichever side that is
    const pond = decorOf(S.ranch.width, S.ranch.height).waters.find((water: any) => water.zone === 'pond')
    expect(pond.into(one.target.x + w / 2, one.target.y)).toBeGreaterThan(1)
    expect(pond.into(one.fishSide > 0 ? one.target.x + w + 2 : one.target.x - 2, one.target.y)).toBeLessThan(0.9)
    sides.add(one.fishSide)
  }
  expect([...sides].sort()).toEqual([-1, 1])
  const slowpoke = resident('slowpoke')
  Object.assign(slowpoke, { x: slowpoke.target.x, y: slowpoke.target.y })
  S.tick = 12
  expect(saw('slowpoke')).not.toContain('fish')
  stepRanch(12, seeded(2))
  expect(slowpoke).toMatchObject({ mood: 'stand' })
  expect(saw('slowpoke')).toContain('fish')
  // Its back to the water
  const facing = rowsOf('slowpoke')
  slowpoke.fishSide = -slowpoke.fishSide
  expect(rowsOf('slowpoke')).toBe(turned(facing))
  slowpoke.fishSide = -slowpoke.fishSide
  // A bite, then the "!" sixty ticks on
  const splashAt = Array.from({ length: 400 }, (_, t) => 12 + t).find((t) => ((S.tick = t), stampsLike(['d']).some((d: any) => d.colors.d === 0x5ab4ff)))!
  const alertAt = Array.from({ length: 400 }, (_, t) => 12 + t).find((t) => ((S.tick = t), stampsLike(ALERT_ROWS).length > 0))!
  expect(splashAt).toBeDefined()
  expect(alertAt - splashAt).toBe(60)
})

test('the fighting ones now and then spar with another near, stars flying, else punch a tree, its leaves falling', () => {
  fresh(['machop', 'mankey', 'rattata'])
  inOrder(['machop', 'mankey', 'rattata'])
  S.ranch.berryTick = 1e9
  const [machop, mankey] = ['machop', 'mankey'].map(resident)
  Object.assign(machop, { x: 40, y: 70, mood: 'nap', until: 0 })
  Object.assign(mankey, { x: 80, y: 70 })
  S.tick = 8
  // A roll past the odds of its chore, then one under those of training
  stepRanch(12, rolls(0.9, 0.1))
  expect(machop).toMatchObject({ doing: 'spar', with: 'mankey' })
  Object.assign(machop, { x: machop.target.x, y: machop.target.y })
  S.tick = 12
  stepRanch(12, seeded(2))
  expect(mankey).toMatchObject({ doing: 'spar', with: 'machop', meetWith: 'machop' })
  expect([saw('machop'), saw('mankey')].map((events) => events.filter((event) => event === 'spar').length)).toEqual([1, 1])
  expect(machop.until).toBe(mankey.until)
  const stars = Array.from({ length: 16 }, (_, t) => ((S.tick = 20 + t), stampsLike(['.s.', 'sss', '.s.']).length))
  expect(Math.max(...stars)).toBe(1)
  expect(new Set(Array.from({ length: 12 }, (_, t) => ((S.tick = 20 + t), feetOf('machop')))).size).toBe(2)
  // Alone, at the nearest tree
  fresh(['machop', 'rattata'])
  inOrder(['machop', 'rattata'])
  S.ranch.berryTick = 1e9
  const tree = decorOf(S.ranch.width, S.ranch.height).tall.find((piece: any) => piece.art[0] === '....ttt....')
  const alone = resident('machop')
  Object.assign(alone, { x: Math.max(0, tree.left - 30), y: tree.base, mood: 'nap', until: 0 })
  S.tick = 8
  stepRanch(12, rolls(0.9, 0.1))
  expect(alone.doing).toBe('train')
  expect(alone.tree).toMatchObject({ left: tree.left, top: tree.top })
  Object.assign(alone, { x: alone.target.x, y: alone.target.y })
  S.tick = 12
  stepRanch(12, seeded(2))
  const leaves = ranchStamps().filter((s: any) => s.colors.l === 0x5cc85c && s.rows.join() === 'l')
  expect(leaves.length).toBe(2)
  for (const leaf of leaves) expect(leaf.x >= tree.left && leaf.x < tree.right && leaf.y >= tree.top && leaf.y < tree.base).toBe(true)
  const xs = new Set(Array.from({ length: 12 }, (_, t) => ((S.tick = 24 + t), stampOf('machop').x)))
  expect([...xs].sort((a, b) => a - b)).toEqual([alone.x, alone.x + 1].sort((a, b) => a - b))
})

test('the grass ones now and then bask in the sun at midday, eyes shut, glints about them, none in the rain or of a morning', () => {
  const basking = (hour: number, rain = 0) => {
    fresh(['oddish', 'rattata'], { nowMs: new Date(2026, 10, 20, hour).getTime() })
    inOrder(['oddish', 'rattata'])
    S.ranch.berryTick = 1e9
    S.rainUntil = rain
    Object.assign(resident('oddish'), { mood: 'nap', until: 0 })
    S.tick = 8
    stepRanch(hour, rolls(0.9, 0.1))
    return resident('oddish').doing === 'bask'
  }
  expect(basking(9)).toBe(false)
  expect(basking(12, 1e12)).toBe(false)
  expect(basking(15)).toBe(false)
  expect(basking(11)).toBe(true)
  const oddish = resident('oddish')
  expect(oddish.until - S.tick).toBeGreaterThanOrEqual(600)
  const shut = rowsOf('oddish')
  const glints = () => ranchStamps().filter((s: any) => s.rows.join() === '.g.,ggg,.g.').length
  expect(glints()).toBe(1)
  oddish.doing = null
  expect(rowsOf('oddish')).not.toBe(shut)
  Object.assign(oddish, { mood: 'nap' })
  expect(rowsOf('oddish')).toBe(shut)
})

test('of one family out, the younger near now and then follow the one further evolved in a line as it walks off', () => {
  fresh(['charmeleon', 'charmander', 'rattata'])
  inOrder(['charmeleon', 'charmander', 'rattata'])
  S.ranch.berryTick = 1e9
  const [charmeleon, charmander] = ['charmeleon', 'charmander'].map(resident)
  Object.assign(charmeleon, { x: 60, y: 70, until: 0, dir: 1 })
  Object.assign(charmander, { x: 30, y: 70 })
  S.tick = 8
  // Rolls past its chore, a game, and a friend, under its favorite spot and following
  stepRanch(12, () => 0.3)
  expect(charmander).toMatchObject({ doing: 'follow', with: 'charmeleon', mood: 'walk' })
  let k = 0
  while ((charmeleon.mood === 'walk' || charmander.mood === 'walk') && k++ < 4000) {
    S.tick++
    stepRanch(12, seeded(2))
  }
  const behind = charmeleon.dir < 0 ? charmeleon.x + SPRITES.charmeleon.width + 2 : charmeleon.x - SPRITES.charmander.width - 2
  expect({ x: charmander.x, y: charmander.y }).toEqual({ x: behind, y: charmeleon.y })
  // The younger leads none
  fresh(['charmeleon', 'charmander', 'rattata'])
  inOrder(['charmeleon', 'charmander', 'rattata'])
  Object.assign(resident('charmander'), { x: 60, y: 70, until: 0 })
  Object.assign(resident('charmeleon'), { x: 30, y: 70 })
  S.tick = 8
  stepRanch(12, () => 0.3)
  expect(resident('charmeleon').doing ?? null).toBeNull()
})

test('now and then a friend near goes along to share a berry, eating with the one that went for it, fond of it too', () => {
  const share = (pals: Record<string, number>) => {
    fresh(['rattata', 'ekans', 'eevee'], { ranchPals: pals })
    inOrder(['rattata', 'ekans', 'eevee'])
    Object.assign(resident('rattata'), { x: 30, y: 70 })
    Object.assign(resident('ekans'), { x: 82, y: 70 })
    Object.assign(resident('eevee'), { x: 0, y: 30 })
    // A berry neither loves, so the one nearest goes for it
    const kind = BERRIES.findIndex((b) => b.name !== favoriteBerryOf('rattata') && b.name !== favoriteBerryOf('ekans'))
    S.ranch.berry = { x: 60, y: 70, kind, at: S.nowMs }
    S.ranch.berryTick = 1e9
    S.tick = 8
    stepRanch(12, () => 0.1)
  }
  share({})
  expect(resident('ekans').doing ?? null).toBeNull()
  share({ [palKey('rattata', 'ekans')]: PAL_MOMENTS })
  const [rattata, ekans] = ['rattata', 'ekans'].map(resident)
  expect(ekans).toMatchObject({ doing: 'share', with: 'rattata', mood: 'walk' })
  // There first, it waits for the other, then eats with it
  let k = 0
  while (rattata.mood !== 'eat' && k++ < 4000) {
    S.tick++
    stepRanch(12, seeded(2))
    if (rattata.mood !== 'eat' && ekans.doingAt != null) expect(ekans.mood).toBe('stand')
  }
  expect(ekans.mood).toBe('eat')
  expect(ekans.heartUntil).toBeGreaterThan(S.tick)
  const friendFor = (name: string) => S.ranch.events.filter((e: any) => e.kind === 'friend' && !e.time && e.names.join() === name)
  expect(friendFor('ekans').length).toBe(1)
  expect(friendFor('rattata').length).toBe(1)
  expect(S.ranch.events.filter((e: any) => e.kind === 'points').length).toBe(1)
  // Come once the other is eating, it eats with it at once
  share({ [palKey('rattata', 'ekans')]: PAL_MOMENTS })
  const late = resident('ekans')
  Object.assign(resident('rattata'), { mood: 'eat', berry: false, until: S.tick + 60 })
  S.ranch.berry = null
  Object.assign(late, { x: late.target.x, y: late.target.y })
  S.tick = 12
  stepRanch(12, seeded(2))
  expect(late.mood).toBe('eat')
})

test('now and then one starts a game of hide-and-seek: it counts, the others hide behind tall things, and it finds them one by one', () => {
  fresh(['rattata', 'ekans', 'eevee'])
  inOrder(['rattata', 'ekans', 'eevee'])
  S.ranch.berryTick = 1e9
  const tall = decorOf(S.ranch.width, S.ranch.height).tall.filter((piece: any) => piece.base - piece.top >= 8)
  const [rattata, ekans, eevee] = ['rattata', 'ekans', 'eevee'].map(resident)
  const first = tall[0]
  Object.assign(rattata, { x: Math.round(first.left), y: Math.min(S.ranch.height, first.base + 10), mood: 'nap', until: 0 })
  Object.assign(ekans, { x: rattata.x + 10, y: rattata.y })
  Object.assign(eevee, { x: rattata.x - 10 >= 0 ? rattata.x - 10 : rattata.x + 20, y: rattata.y })
  S.tick = 8
  stepRanch(12, () => 0.05)
  const game = S.ranch.seek
  expect(game.seeker).toBe('rattata')
  expect(game.hiders.length).toBeGreaterThan(0)
  expect(rattata.doing).toBe('count')
  expect(stampsLike(['c']).length).toBe(1)
  const hiders = game.hiders.map(resident)
  for (const h of hiders) expect(h.doing).toBe('hide')
  // Hidden behind them as it counts
  for (let t = 9; t < 8 + 199; t++) {
    S.tick = t
    stepRanch(12, seeded(t))
  }
  expect(rattata.doing).toBe('count')
  expect(stampsLike(['c.c.c']).length).toBe(1)
  // Peeking out now and then
  const peeks = new Set(Array.from({ length: 160 }, (_, t) => ((S.tick = 300 + t), stampOf(hiders[0].name).x)))
  expect(peeks.size).toBe(2)
  S.tick = 8 + 198
  for (const h of hiders) {
    expect(h.mood).toBe('stand')
    expect(ranchStamps().some((s: any) => s.y + s.rows.length === h.y + 1 && s.x <= h.x + SPRITES[h.name].width && s.x + s.rows[0].length >= h.x && !Object.values(COLORS).some((c: any) => c.default === s.colors))).toBe(true)
  }
  // Then seeks them out, each found jumping out, all glad of it at the end
  let k = 0
  while (S.ranch.seek && k++ < 3000) {
    S.tick++
    stepRanch(12, seeded(k))
  }
  expect(S.ranch.seek).toBeNull()
  for (const h of hiders) expect(h.alertUntil).toBeGreaterThan(8 + 200)
  for (const r of [rattata, ...hiders]) {
    expect(r.doing).toBeNull()
    expect(r.heartUntil).toBeGreaterThan(S.tick)
  }
  // The rain calls it off
  fresh(['rattata', 'ekans', 'eevee'])
  inOrder(['rattata', 'ekans', 'eevee'])
  Object.assign(resident('rattata'), { x: Math.round(first.left), y: Math.min(S.ranch.height, first.base + 10), mood: 'nap', until: 0 })
  Object.assign(resident('ekans'), { x: resident('rattata').x + 10, y: resident('rattata').y })
  S.tick = 8
  stepRanch(12, () => 0.05)
  expect(S.ranch.seek).toBeTruthy()
  S.rainUntil = 1e12
  S.tick = 9
  stepRanch(12, seeded(2))
  expect(S.ranch.seek).toBeNull()
  expect(resident('rattata').doing).toBeNull()
})

test('in the snow each mon walking leaves paw prints a while, none from one up in the air, none in the rain', () => {
  const WINTER = new Date(2026, 11, 24, 12).getTime()
  const prints = () => ranchStamps().filter((s: any) => s.rows.join() === 'p.p').length
  fresh(['rattata', 'pidgey'], { nowMs: WINTER })
  inOrder(['rattata', 'pidgey'])
  S.ranch.berryTick = 1e9
  // The day's snowman had, so none goes off to build one
  S.ranch.snowman = { day: new Date(WINTER).toDateString(), x: null, start: 0 }
  S.rainUntil = 1e12
  const [rattata, pidgey] = ['rattata', 'pidgey'].map(resident)
  Object.assign(rattata, { x: 10, y: 70, mood: 'walk', target: { x: 40, y: 70 } })
  Object.assign(pidgey, { x: 10, y: 90, mood: 'walk', target: { x: 60, y: 90 }, air: 8 })
  for (let k = 0; k < 120; k++) {
    S.tick++
    stepRanch(12, seeded(2))
  }
  // From x 10 to 40, a pair each third step, the first as it sets off
  expect(prints()).toBe(11)
  expect(ranchStamps().filter((s: any) => s.rows.join() === 'p.p').every((s: any) => s.y === 69)).toBe(true)
  // Gone a while after
  S.rainUntil = 0
  S.tick += 600
  expect(prints()).toBe(0)
  // Rain leaves none
  fresh(['rattata', 'pidgey'])
  inOrder(['rattata', 'pidgey'])
  S.rainUntil = 1e12
  Object.assign(resident('rattata'), { x: 10, y: 70, mood: 'walk', target: { x: 40, y: 70 } })
  for (let k = 0; k < 120; k++) {
    S.tick++
    stepRanch(12, seeded(2))
  }
  expect(prints()).toBe(0)
})

test('every other lullaby Jigglypuff, cross, scribbles on the sleepers by the fire in an ink that stands out, there till morning', () => {
  const names = ['jigglypuff', 'charmander', 'rattata', 'eevee']
  const DAY = 24 * 3600 * 1000
  const SCRIBBLE_ROWS = ['.kkkk.', '......', 'kk..kk', 'k.kk.k']
  const INKS = [0xff2a2a, 0xff3cf0, 0x22e8ff, 0x9dff1e]
  const ANGER_ROWS = ['.r.r.', 'rr.rr', '.....', 'rr.rr', '.r.r.']
  // An evening with its lullaby, all gathered by the fire, the song sung
  const sung = (day: number) => {
    for (let seed = 1; seed <= 30; seed++) {
      fresh(names, { nowMs: NINE_PM + day * DAY, ranchSeed: seed })
      S.tick = 8
      stepRanch(21, seeded(2))
      const plan = S.ranch.evening
      if (plan.lullabyAt === null || names.some((name) => !plan.spots[name])) continue
      for (const r of S.ranch.residents) Object.assign(r, { ...plan.spots[r.name], atFire: true, mood: 'stand', until: Infinity, since: 0, target: plan.spots[r.name] })
      S.ranch.berryTick = 1e9
      S.nowMs = plan.lullabyAt
      S.tick = 100
      stepRanch(21, seeded(2))
      S.tick = 200
      stepRanch(21, seeded(2))
      return resident('jigglypuff').doing === 'scribble'
    }
    throw new Error('no lullaby')
  }
  const days = Array.from({ length: 8 }, (_, day) => sung(day))
  expect(days.some(Boolean)).toBe(true)
  expect(days.some((cross) => !cross)).toBe(true)
  // On such an evening: the others asleep, Jigglypuff up, cross, off to the nearest
  sung(days.indexOf(true))
  const jigglypuff = resident('jigglypuff')
  const sleepers = S.ranch.residents.filter((r: any) => r !== jigglypuff)
  for (const r of sleepers) expect(r).toMatchObject({ mood: 'nap', atFire: true })
  expect(jigglypuff).toMatchObject({ mood: 'walk', atFire: true })
  const nearest = sleepers.reduce((a: any, b: any) => (Math.hypot(a.x - jigglypuff.x, a.y - jigglypuff.y) <= Math.hypot(b.x - jigglypuff.x, b.y - jigglypuff.y) ? a : b))
  expect(jigglypuff.with).toBe(nearest.name)
  expect(stampsLike(ANGER_ROWS).length).toBe(1)
  expect(stampsLike(SCRIBBLE_ROWS).length).toBe(0)
  // Beside each in turn a while, then asleep there too
  let k = 0
  const order: string[] = []
  let notes = 0
  while (S.ranch.lullaby.scribbling && k++ < 6000) {
    S.tick++
    stepRanch(21, seeded(k))
    if (jigglypuff.with && order.at(-1) !== jigglypuff.with) order.push(jigglypuff.with)
    if (k % 7 === 0) notes += ranchStamps().filter((one: any) => one.rows.join() === NOTE_ROWS).length
  }
  expect(order.length).toBe(sleepers.length)
  // Too cross to sing
  expect(notes).toBe(0)
  expect(jigglypuff).toMatchObject({ mood: 'nap', atFire: true, doing: null })
  expect(jigglypuff.lulled).toBeGreaterThan(S.nowMs)
  // Each with a mustache and a brow line, in the ink furthest from its own colors
  const marks = stampsLike(SCRIBBLE_ROWS)
  expect(marks.length).toBe(sleepers.length)
  const gap = (a: number, b: number) => Math.hypot(((a >> 16) & 255) - ((b >> 16) & 255), ((a >> 8) & 255) - ((b >> 8) & 255), (a & 255) - (b & 255))
  for (const r of sleepers) {
    const own = Object.values(COLORS[r.name].default as Record<string, number>).filter((ink) => typeof ink === 'number')
    const far = (ink: number) => Math.min(...own.map((c) => gap(ink, c)))
    const best = INKS.reduce((a, b) => (far(b) > far(a) ? b : a))
    const body = stampOf(r.name)
    const mark = marks.find((m: any) => m.x >= body.x && m.x < body.x + body.rows[0].length && m.y >= body.y && m.y < body.y + body.rows.length)
    expect(mark.colors.k).toBe(best)
  }
  expect(marks.find((m: any) => m.x >= stampOf('charmander').x && m.x < stampOf('charmander').x + SPRITES.charmander.width).colors.k).not.toBe(0xff2a2a)
  // Over its face, so drawn in front of it
  const all = ranchStamps()
  expect(all.indexOf(marks[0])).toBeLessThan(all.findIndex((one: any) => one.x <= marks[0].x && one.x + one.rows[0].length > marks[0].x && one.y <= marks[0].y && one.y + one.rows.length > marks[0].y && one.rows !== marks[0].rows))
  // Through the night, washed off as it wakes of a morning
  const charmander = resident('charmander')
  Object.assign(charmander, { lulled: null, atFire: false, toBed: true, mood: 'nap', until: 0 })
  S.nowMs = MIDNIGHT + 2 * 3600 * 1000 + days.indexOf(true) * DAY
  S.tick++
  stepRanch(2, seeded(2))
  expect(charmander.scribbled).toBeGreaterThan(S.nowMs)
  S.nowMs = MIDNIGHT + 7 * 3600 * 1000 + days.indexOf(true) * DAY - 1
  S.tick++
  stepRanch(6, seeded(2))
  expect(charmander.mood).toBe('stand')
  expect(charmander.scribbled).toBeNull()
  // One up all night, washed off by seven
  const rattata = resident('rattata')
  expect(rattata.scribbled).toBeGreaterThan(S.nowMs)
  S.nowMs = rattata.scribbled
  expect(stampsLike(SCRIBBLE_ROWS).some((m: any) => m.x >= stampOf('rattata').x && m.x < stampOf('rattata').x + SPRITES.rattata.width && m.y < stampOf('rattata').y + 30)).toBe(false)
})

test('its turn into the barn ends what a mon was at, so a follower goes in by the door, not behind its leader', () => {
  fresh(['charmeleon', 'charmander', 'rattata', 'eevee', 'meowth', 'pidgey', 'oddish'])
  const out = S.ranch.residents
  inOrder(out.map((r: any) => r.name))
  out.forEach((r: any, k: number) => Object.assign(r, { since: k + 1 }))
  const [charmeleon, charmander] = ['charmeleon', 'charmander'].map(resident)
  if (!charmander || !charmeleon) return
  charmander.since = 0
  Object.assign(charmeleon, { x: 60, y: 70, mood: 'walk', target: { x: 120, y: 70 }, dir: 1 })
  Object.assign(charmander, { x: 30, y: 70, mood: 'walk', doing: 'follow', with: 'charmeleon', target: { x: 40, y: 70 } })
  ranchNow(S.nowMs + RANCH_TURN_MS, SIZE, seeded(3))
  expect(charmander).toMatchObject({ mood: 'leave', doing: null })
  const door = { ...charmander.target }
  S.tick = 4
  stepRanch(12, seeded(2))
  expect(charmander.target).toEqual(door)
})

test('the scribbles show only on a face where it is: none on one fading, teleporting, or hanging upside down', () => {
  fresh(['gastly', 'zubat', 'rattata'])
  inOrder(['gastly', 'zubat', 'rattata'])
  const SCRIBBLE_ROWS = ['.kkkk.', '......', 'kk..kk', 'k.kk.k']
  const [gastly, zubat, rattata] = ['gastly', 'zubat', 'rattata'].map(resident)
  for (const r of [gastly, zubat, rattata]) r.scribbled = S.nowMs + 3600000
  S.tick = 50
  expect(stampsLike(SCRIBBLE_ROWS).length).toBe(3)
  Object.assign(gastly, { mood: 'fade', fadeAt: 40 })
  Object.assign(rattata, { mood: 'blink', fadeAt: 40 })
  Object.assign(zubat, { mood: 'nap', doing: 'roost', doingAt: 0 })
  expect(stampsLike(SCRIBBLE_ROWS).length).toBe(0)
})

test('a follower keeps behind its leader the way that one is going now, not the way it last went', () => {
  fresh(['charmeleon', 'charmander', 'rattata'])
  // The follower stepped first, its leader not yet turned
  inOrder(['charmander', 'charmeleon', 'rattata'])
  const [charmeleon, charmander] = ['charmeleon', 'charmander'].map(resident)
  Object.assign(charmeleon, { x: 60, y: 70, mood: 'walk', target: { x: 130, y: 70 }, dir: -1 })
  Object.assign(charmander, { x: 20, y: 70, mood: 'walk', doing: 'follow', with: 'charmeleon', target: { x: 20, y: 70 } })
  S.tick = 4
  stepRanch(12, seeded(2))
  expect(charmander.target.x).toBeLessThan(charmeleon.x)
})

test('a spar shows only while both are at it: the star and the hops stop as the other is called away', () => {
  fresh(['machop', 'mankey', 'rattata'])
  inOrder(['machop', 'mankey', 'rattata'])
  const [machop, mankey] = ['machop', 'mankey'].map(resident)
  Object.assign(machop, { x: 40, y: 70, mood: 'stand', doing: 'spar', doingAt: 0, with: 'mankey', until: Infinity })
  Object.assign(mankey, { x: 70, y: 70, mood: 'stand', doing: 'spar', doingAt: 0, with: 'machop', until: Infinity })
  const stars = () => Array.from({ length: 12 }, (_, t) => ((S.tick = 100 + t), stampsLike(['.s.', 'sss', '.s.']).length)).reduce((a, b) => a + b, 0)
  const hops = () => new Set(Array.from({ length: 12 }, (_, t) => ((S.tick = 100 + t), feetOf('machop')))).size
  expect(stars()).toBeGreaterThan(0)
  expect(hops()).toBe(2)
  Object.assign(mankey, { mood: 'walk', doing: null, target: { x: 140, y: 70 } })
  expect(stars()).toBe(0)
  expect(hops()).toBe(1)
})

test('the hiders of a game hide only where the one seeking can come to them, the meadow ones in front of the barn', () => {
  let checked = 0
  for (let seed = 1; seed <= 16; seed++) {
    fresh(['rattata', 'eevee', 'psyduck', 'meowth'], { ranchSeed: seed, ranchPoints: pointsFor(10) })
    const barn = barnOf(S.ranch.width)
    for (const piece of decorOf(S.ranch.width, S.ranch.height).tall) {
      fresh(['rattata', 'eevee', 'psyduck', 'meowth'], { ranchSeed: seed, ranchPoints: pointsFor(10) })
      inOrder(['rattata', 'eevee', 'psyduck', 'meowth'])
      S.ranch.berryTick = 1e9
      const at = { x: Math.max(0, Math.min(S.ranch.width - 20, Math.round(piece.left))), y: Math.min(S.ranch.height, piece.base + 4) }
      Object.assign(resident('rattata'), { ...at, mood: 'nap', until: 0 })
      for (const name of ['eevee', 'psyduck', 'meowth']) Object.assign(resident(name), { x: at.x + 6, y: at.y })
      S.tick = 8
      stepRanch(12, () => 0.05)
      if (!S.ranch.seek) continue
      for (const name of S.ranch.seek.hiders) {
        const h = resident(name)
        const spot = h.target
        if (name !== 'psyduck') expect(spot.y).toBeGreaterThan(barn.base)
        const fronts = [{ x: spot.x, y: Math.min(S.ranch.height, spot.y + 8) }, { x: Math.min(S.ranch.width - SPRITES.rattata.width, spot.x + SPRITES[name].width + 2), y: spot.y }, { x: Math.max(0, spot.x - SPRITES.rattata.width - 2), y: spot.y }]
        expect(fronts.some((f) => standable('rattata', f))).toBe(true)
        checked++
      }
    }
  }
  expect(checked).toBeGreaterThan(20)
})

test('by night the fire ones glow, a warm light about them, the others none, and none by day', () => {
  fresh(['charmander', 'rattata'], { nowMs: MIDNIGHT })
  inOrder(['charmander', 'rattata'])
  const charmander = resident('charmander')
  const circles = (hour: number) => [...(ranchLight(hour, S.ranch.width, S.ranch.height) ?? '').matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)"/g)]
  const glows = circles(23)
  expect(glows.length).toBe(2)
  for (const [, cx, cy] of glows) {
    expect(Number(cx)).toBe(charmander.x + SPRITES.charmander.width / 2)
    expect(Number(cy) < charmander.y && Number(cy) > charmander.y - SPRITES.charmander.height).toBe(true)
  }
  expect(circles(20).length).toBe(0)
  expect(ranchLight(12, S.ranch.width, S.ranch.height)).toBeNull()
  // None with no fire mon out
  fresh(['squirtle', 'rattata'], { nowMs: MIDNIGHT })
  expect(circles(23).length).toBe(0)
})

test('Drowzee and Hypno now and then swing a pendulum before one standing near, which sways and drops off to sleep as it ends', () => {
  fresh(['drowzee', 'rattata'])
  inOrder(['drowzee', 'rattata'])
  S.ranch.berryTick = 1e9
  const [drowzee, rattata] = ['drowzee', 'rattata'].map(resident)
  Object.assign(drowzee, { x: 20, y: 70, mood: 'nap', until: 0 })
  Object.assign(rattata, { x: 60, y: 70 })
  S.tick = 8
  // A roll past the odds of teleporting, then one under those of the pendulum
  stepRanch(12, rolls(0.9, 0.1))
  expect(drowzee).toMatchObject({ doing: 'hypno', with: 'rattata', mood: 'walk' })
  Object.assign(drowzee, { x: drowzee.target.x, y: drowzee.target.y })
  S.tick = 12
  stepRanch(12, seeded(2))
  expect(rattata).toMatchObject({ doing: 'entranced', with: 'drowzee', meetWith: 'drowzee' })
  S.tick = 20
  expect(stampsLike(['oo', 'oo']).length).toBe(1)
  expect(stampsLike(['.ss', 's.s', 'ss.']).length).toBe(1)
  expect(new Set(Array.from({ length: 20 }, (_, t) => ((S.tick = 20 + t), stampOf('rattata').x))).size).toBe(2)
  S.tick = rattata.until
  stepRanch(12, seeded(2))
  expect(rattata).toMatchObject({ mood: 'nap', doing: null })
})

test('the water ones standing about now and then blow bubbles, rising and popping, one close by hopping after them', () => {
  fresh(['squirtle', 'rattata'])
  inOrder(['squirtle', 'rattata'])
  const [squirtle, rattata] = ['squirtle', 'rattata'].map(resident)
  Object.assign(squirtle, { x: 40, y: 70 })
  Object.assign(rattata, { x: 40 + SPRITES.squirtle.width + 4, y: 70 })
  const bubbles = Array.from({ length: 500 }, (_, t) => ((S.tick = t), stampsLike(['.b.', 'b.b', '.b.']).filter((b: any) => b.colors.b === 0xa8e0ff).length))
  expect(bubbles.filter((n) => n > 0).length).toBeGreaterThan(30)
  expect(bubbles.filter((n) => n > 0).length).toBeLessThan(70)
  const when = bubbles.findIndex((n) => n > 0)
  expect(new Set(Array.from({ length: 10 }, (_, t) => ((S.tick = when + t), feetOf('rattata')))).size).toBe(2)
  const quiet = bubbles.findIndex((n, t) => t > when + 100 && n === 0)
  expect(new Set(Array.from({ length: 10 }, (_, t) => ((S.tick = quiet + t), feetOf('rattata')))).size).toBe(1)
  // None from one at something of its own
  squirtle.doing = 'bask'
  expect(Array.from({ length: 500 }, (_, t) => ((S.tick = t), stampsLike(['.b.', 'b.b', '.b.']).length)).every((n) => n === 0)).toBe(true)
})

test('a water mon now and then squirts a fire friend near, steam rising off it, the two glad of it as it ends', () => {
  const squirting = (pals: Record<string, number>) => {
    fresh(['squirtle', 'charmander', 'rattata'], { ranchPals: pals })
    inOrder(['squirtle', 'charmander', 'rattata'])
    S.ranch.berryTick = 1e9
    Object.assign(resident('squirtle'), { x: 20, y: 70, mood: 'nap', until: 0 })
    Object.assign(resident('charmander'), { x: 60, y: 70 })
    S.tick = 8
    // A roll past the odds of its chore, then under those of squirting
    stepRanch(12, rolls(0.9, 0.1))
    return resident('squirtle')
  }
  expect(squirting({}).doing ?? null).not.toBe('squirt')
  const squirtle = squirting({ [palKey('squirtle', 'charmander')]: PAL_MOMENTS })
  const charmander = resident('charmander')
  expect(squirtle).toMatchObject({ doing: 'squirt', with: 'charmander' })
  Object.assign(squirtle, { x: squirtle.target.x, y: squirtle.target.y })
  S.tick = 12
  stepRanch(12, seeded(2))
  expect(charmander).toMatchObject({ doing: 'steamed', with: 'squirtle' })
  S.tick = 20
  const drops = ranchStamps().filter((d: any) => d.rows.join() === 'd' && d.colors.d === 0x5ab4ff)
  expect(drops.length).toBe(3)
  for (const d of drops) expect(d.x >= squirtle.x && d.x <= charmander.x + SPRITES.charmander.width).toBe(true)
  expect(stampsLike(['.s.', 's.s']).filter((puff: any) => puff.colors.s === 0xd0d0d8).length).toBe(2)
  expect(stampsLike(HEART_ROWS).length).toBe(0)
  S.tick = squirtle.until - 10
  expect(stampsLike(HEART_ROWS).length).toBe(2)
})

test('a Nidoran pair keeps together: one walking off, the other follows it, a heart rising between them now and then', () => {
  fresh(['nidoran_male', 'nidoran_female', 'rattata'])
  inOrder(['nidoran_male', 'nidoran_female', 'rattata'])
  S.ranch.berryTick = 1e9
  const [male, female] = ['nidoran_male', 'nidoran_female'].map(resident)
  Object.assign(male, { x: 40, y: 70, until: 0 })
  Object.assign(female, { x: 40 + SPRITES.nidoran_male.width + 4, y: 70 })
  const hearts = Array.from({ length: 300 }, (_, t) => ((S.tick = 1000 + t), stampsLike(HEART_ROWS).length))
  expect(hearts.filter((n) => n === 1).length).toBe(50)
  expect(hearts.every((n) => n <= 1)).toBe(true)
  S.tick = 8
  // Rolls past a game and a friend, under its favorite spot and the other following
  stepRanch(12, () => 0.3)
  expect(female).toMatchObject({ doing: 'follow', with: 'nidoran_male' })
  expect([saw('nidoran_female'), saw('nidoran_male')].map((events) => events.filter((event) => event === 'mate').length)).toEqual([1, 1])
  // None with another, no Nidoran
  fresh(['nidoran_male', 'rattata', 'eevee'])
  inOrder(['nidoran_male', 'rattata', 'eevee'])
  Object.assign(resident('nidoran_male'), { x: 40, y: 70, until: 0 })
  Object.assign(resident('rattata'), { x: 70, y: 70 })
  S.tick = 8
  stepRanch(12, () => 0.3)
  expect(resident('rattata').doing ?? null).toBeNull()
})

test('Drowzee and Hypno now and then walk in their sleep of a night, eyes shut, a little way from their beds and back', () => {
  fresh(['drowzee', 'rattata'], { nowMs: MIDNIGHT })
  inOrder(['drowzee', 'rattata'])
  const drowzee = resident('drowzee')
  const bed = { x: drowzee.x, y: drowzee.y }
  Object.assign(drowzee, { mood: 'nap', toBed: true, until: 0, target: bed })
  let k = 0
  while (drowzee.doing !== 'sleepwalk' && k++ < 2400) {
    S.tick++
    stepRanch(23, () => 0.1)
  }
  expect(drowzee).toMatchObject({ doing: 'sleepwalk', mood: 'walk', toBed: true })
  expect(drowzee.target).not.toEqual(bed)
  const away = { ...drowzee.target }
  S.tick += 4 - (S.tick % 4)
  stepRanch(23, seeded(2))
  const near = (one: any) => one.x >= drowzee.x - 4 && one.x <= drowzee.x + SPRITES.drowzee.width + 4
  expect(stampsLike(['zzz', '..z', '.z.', 'zzz']).filter(near).length + ranchStamps().filter((z: any) => z.rows.length === 6 && z.rows[0] === '.ooooo.' && near(z)).length).toBe(1)
  k = 0
  while ((drowzee.doing || drowzee.mood !== 'nap') && k++ < 4000) {
    S.tick++
    stepRanch(23, seeded(2))
  }
  expect(drowzee).toMatchObject({ mood: 'nap', toBed: true, doing: null })
  // Back where it sleeps, not where it walked to
  expect({ x: drowzee.x, y: drowzee.y }).not.toEqual(away)
  // Not another kind
  fresh(['rattata', 'eevee'], { nowMs: MIDNIGHT })
  inOrder(['rattata', 'eevee'])
  Object.assign(resident('rattata'), { x: 60, y: 70, target: { x: 60, y: 70 }, mood: 'nap', toBed: true, until: 0 })
  let walked = false
  for (let t = 0; t <= 2400; t++) {
    S.tick++
    stepRanch(23, () => 0.1)
    walked ||= resident('rattata').doing === 'sleepwalk'
  }
  expect(walked).toBe(false)
})

test('your trainer drops by now and then in your look, the mons gathering round it glad of it, then off it goes', () => {
  fresh(['rattata', 'ekans', 'eevee'])
  inOrder(['rattata', 'ekans', 'eevee'])
  S.ranch.berryTick = 1e9
  let m = 0
  while (!S.ranch.trainer && m++ < 2000) {
    S.nowMs = NOON + m * 60000
    if (new Date(S.nowMs).getHours() >= 21 || new Date(S.nowMs).getHours() < 7) continue
    trainerVisit(S.ranch, DEFAULT_LOOK)
  }
  const t = S.ranch.trainer
  expect(t).toBeTruthy()
  expect([-TRAINER_SIZE[0], S.ranch.width]).toContain(t.x)
  const look = trainerStamps(DEFAULT_LOOK, 'small', 0, 0)[0].rows.join('|')
  expect(ranchStamps().some((one: any) => one.rows.join('|') === look)).toBe(true)
  let k = 0
  while (t.mood !== 'stand' && k++ < 4000) {
    S.tick++
    stepRanch(12, seeded(2))
  }
  expect(t.mood).toBe('stand')
  const gathered = S.ranch.residents.filter((r: any) => r.doing === 'trainer')
  expect(gathered.length).toBe(3)
  k = 0
  while (gathered.some((r: any) => r.mood !== 'stand') && t.mood === 'stand' && k++ < 4000) {
    S.tick++
    stepRanch(12, seeded(2))
  }
  S.tick += 60 - (S.tick % 60)
  expect(stampsLike(HEART_ROWS).length).toBe(3)
  // Its while over, off it goes, the mons about their day
  S.tick = t.until
  stepRanch(12, seeded(2))
  expect(t.mood).toBe('leave')
  expect(gathered.some((r: any) => r.doing === 'trainer')).toBe(false)
  k = 0
  while (S.ranch.trainer && k++ < 4000) {
    S.tick++
    stepRanch(12, seeded(2))
  }
  expect(S.ranch.trainer).toBeNull()
  // None at night, and gone with the tab
  fresh(['rattata', 'ekans'], { nowMs: MIDNIGHT })
  for (let n = 0; n < 300; n++) {
    S.nowMs = MIDNIGHT + n * 60000
    trainerVisit(S.ranch, DEFAULT_LOOK)
  }
  expect(S.ranch.trainer ?? null).toBeNull()
  fresh(['rattata', 'ekans'])
  S.ranch.trainer = { ...t, mood: 'stand', x: 40, until: Infinity }
  resident('rattata').doing = 'trainer'
  trainerGone(S.ranch)
  expect([S.ranch.trainer, resident('rattata').doing]).toEqual([null, null])
})

test('on your birthday a cake stands on the meadow, confetti falls, and the mons now and then party round it', () => {
  fresh(['rattata', 'ekans'], { birthday: [11, 20], eventsOn: true })
  inOrder(['rattata', 'ekans'])
  S.ranch.berryTick = 1e9
  const cakes = () => stampsLike(CAKE).length
  expect(cakes()).toBe(1)
  S.ranchCheer = null
  S.tick = 8
  const rattata = resident('rattata')
  Object.assign(rattata, { mood: 'nap', until: 0 })
  stepRanch(12, () => 0.1)
  expect(S.ranchCheer).toMatchObject({ start: 8 })
  expect(rattata.doing).toBe('party')
  Object.assign(rattata, { x: rattata.target.x, y: rattata.target.y })
  S.tick = 12
  stepRanch(12, seeded(2))
  expect(rattata).toMatchObject({ mood: 'stand', doing: 'party' })
  expect(new Set(Array.from({ length: 16 }, (_, t) => ((S.tick = 20 + t), feetOf('rattata')))).size).toBe(2)
  // Not the day before, though its party's on, nor with the events off
  fresh(['rattata', 'ekans'], { birthday: [11, 21] })
  expect(cakes()).toBe(0)
  fresh(['rattata', 'ekans'], { birthday: [11, 20], eventsOn: false })
  expect(cakes()).toBe(0)
  Object.assign(S, { birthday: null, eventsOn: true })
})

test('the calendar dresses the Ranch: its things on the meadow, its hat on each mon, its motes, and the fireworks at midnight waking the sleepers', () => {
  const HALLOWEEN = new Date(2026, 9, 28, 12).getTime()
  fresh(['rattata', 'ekans'], { nowMs: HALLOWEEN, eventsOn: true, birthday: null })
  inOrder(['rattata', 'ekans'])
  const witchHat = ['....k..', '...kk..', '..kkk..', '.kpppk.', 'kkkkkkk']
  expect(stampsLike(witchHat).length).toBe(2)
  const pumpkins = ranchStamps().filter((one: any) => one.colors.o === 0xf08a2a && one.rows.length >= 4)
  expect(pumpkins.length).toBeGreaterThan(0)
  expect(Array.from({ length: 60 }, (_, t) => ((S.tick = t), stampsLike(['w', 'l']).length)).some((n) => n > 0)).toBe(true)
  // The hat over the head, drawn in front of it
  const all = ranchStamps()
  const body = all.find((one: any) => one.colors === COLORS.rattata.default)
  const hat = all.find((one: any) => one.rows.join() === witchHat.join() && one.x >= body.x && one.x < body.x + body.rows[0].length)
  expect(all.indexOf(hat)).toBeLessThan(all.indexOf(body))
  expect(hat.y + hat.rows.length - 1).toBe(body.y + body.rows.findIndex((row: string) => /[^.]/.test(row)))
  // None with the events off
  fresh(['rattata', 'ekans'], { nowMs: HALLOWEEN, eventsOn: false })
  expect(stampsLike(witchHat).length).toBe(0)
  // Programmers' Day's bits falling down the meadow
  fresh(['rattata'], { nowMs: new Date(2026, 8, 13, 12).getTime(), eventsOn: true })
  expect(Array.from({ length: 40 }, (_, t) => ((S.tick = t), Math.max(-1, ...stampsLike(['bbb', 'b.b', 'bbb']).map((b: any) => b.y)))).some((y) => y > 5)).toBe(true)
  // New Year's midnight: the fireworks wake the sleepers, back to sleep after
  fresh(['rattata', 'ekans'], { nowMs: new Date(2026, 11, 31, 23, 55).getTime(), eventsOn: true })
  inOrder(['rattata', 'ekans'])
  for (const r of S.ranch.residents) Object.assign(r, { mood: 'nap', toBed: true, until: Infinity })
  S.tick = 8
  stepRanch(23, seeded(2))
  for (const r of S.ranch.residents) expect(r).toMatchObject({ mood: 'stand', watching: true })
  expect(Array.from({ length: 16 }, (_, t) => ((S.tick = 8 + t), ranchStamps().filter((f: any) => f.rows.join() === 'f').length)).some((n) => n > 0)).toBe(true)
  S.nowMs = new Date(2027, 0, 1, 0, 15).getTime()
  S.tick = 30
  stepRanch(0, seeded(2))
  for (const r of S.ranch.residents) expect(r).toMatchObject({ mood: 'nap', watching: false })
})

test('your trainer stops off the water and what the levels brought, the campfire and the statues too, at any seed', () => {
  const clear = (box: any, piece: any) => box.right <= piece.left || box.left >= piece.right || box.base <= piece.top || box.top >= piece.base
  let checked = 0
  for (let seed = 1; seed <= 12; seed++) {
    fresh(['rattata', 'ekans'], { ranchSeed: seed, ranchPoints: pointsFor(10) })
    const { tall, flat, inPond } = decorOf(S.ranch.width, S.ranch.height)
    const brought = [...tall, ...flat].filter((piece: any) => piece.brought)
    for (let m = 0; m < 600 && checked < seed * 4; m++) {
      S.nowMs = NOON + m * 60000
      S.ranch.trainer = null
      trainerVisit(S.ranch, DEFAULT_LOOK)
      const spot = S.ranch.trainer?.target
      if (!spot) continue
      const box = { left: spot.x, right: spot.x + TRAINER_SIZE[0], top: spot.y - TRAINER_SIZE[1], base: spot.y }
      for (const piece of brought) expect(clear(box, piece)).toBe(true)
      expect(inPond(spot.x + TRAINER_SIZE[0] / 2, spot.y)).toBeGreaterThan(1.2)
      checked++
    }
  }
  expect(checked).toBeGreaterThan(30)
})

test('a Nidoran mate follows at the end of the line its partner leads, not on top of one of its family', () => {
  fresh(['nidoking', 'nidorino', 'nidoqueen', 'rattata'])
  inOrder(['nidoking', 'nidorino', 'nidoqueen', 'rattata'])
  S.ranch.berryTick = 1e9
  const [nidoking, nidorino, nidoqueen] = ['nidoking', 'nidorino', 'nidoqueen'].map(resident)
  Object.assign(nidoking, { x: 60, y: 70, until: 0 })
  Object.assign(nidorino, { x: 30, y: 70 })
  Object.assign(nidoqueen, { x: 95, y: 70 })
  S.tick = 8
  // Rolls past a game and a friend, under its favorite spot, its family following, and its mate
  stepRanch(12, () => 0.3)
  expect(nidorino).toMatchObject({ doing: 'follow', with: 'nidoking' })
  expect(nidoqueen).toMatchObject({ doing: 'follow', with: 'nidorino' })
})

test('one still walking in its sleep as day comes wakes from it, about its day, not back to its bed', () => {
  fresh(['hypno', 'rattata'])
  inOrder(['hypno', 'rattata'])
  const hypno = resident('hypno')
  Object.assign(hypno, { x: 40, y: 70, mood: 'walk', toBed: true, doing: 'sleepwalk', doingAt: null, target: { x: 60, y: 70 } })
  S.tick = 4
  stepRanch(12, seeded(2))
  expect(hypno).toMatchObject({ toBed: false, doing: null })
})

test('in the Winter event its things on the meadow keep off the day\'s snowman, at any seed', () => {
  const clear = (a: any, b: any) => a.right <= b.left || a.left >= b.right || a.base <= b.top || a.top >= b.base
  const WINTER = new Date(2026, 11, 24, 12).getTime()
  let checked = 0
  for (let seed = 1; seed <= 24; seed++) {
    fresh(['rattata', 'ekans', 'eevee'], { ranchSeed: seed, nowMs: WINTER, eventsOn: true })
    inOrder(['rattata', 'ekans', 'eevee'])
    S.ranch.berryTick = 1e9
    S.rainUntil = 1e12
    S.tick = 7
    stepRanch(12, seeded(2))
    const snowman = S.ranch.snowman
    if (!snowman || snowman.x === null) continue
    const man = { left: snowman.x, right: snowman.x + 5, top: snowman.y - 7, base: snowman.y }
    const props = ranchStamps().filter((one: any) => one.colors.t === 0x2e7d32 || one.colors.r === 0xd83a3a || one.colors.k === 0x2a2a3a)
    for (const prop of props) expect(clear(man, { left: prop.x, right: prop.x + prop.rows[0].length, top: prop.y, base: prop.y + prop.rows.length })).toBe(true)
    checked += props.length
  }
  expect(checked).toBeGreaterThan(20)
})

test('no wild mon drops by while your trainer is on the meadow', async () => {
  fresh(['pidgey'], { openTabs: new Set(['ranch']), ranchDrawnAt: 0 })
  const { $ } = store()
  S.ranch.saving = true
  S.ranch.trainer = { x: 40, y: 60, target: { x: 40, y: 60 }, from: -12, mood: 'stand', wide: 12, look: DEFAULT_LOOK, until: Infinity }
  S.tick = MINUTE_TICKS
  stepRanchTab($, () => 0)
  await settled()
  expect(S.ranch.visitor ?? null).toBeNull()
  S.openTabs = new Set()
})

test('one visit in two Ditto turns into your trainer as it gathers round, in its lavender, itself again as your trainer goes', () => {
  fresh(['ditto', 'rattata', 'ekans'])
  inOrder(['ditto', 'rattata', 'ekans'])
  S.ranch.berryTick = 1e9
  const ditto = resident('ditto')
  const seen: boolean[] = []
  let copied: number | null = null
  for (let m = 0; m < 3000 && seen.length < 12; m++) {
    S.nowMs = NOON + m * 60000
    const hour = new Date(S.nowMs).getHours()
    if (hour >= 21 || hour < 7) continue
    for (const r of S.ranch.residents) Object.assign(r, { doing: null, copyTrainer: false, mood: 'stand', until: Infinity })
    S.ranch.trainer = null
    trainerVisit(S.ranch, DEFAULT_LOOK)
    const t = S.ranch.trainer
    if (!t) continue
    Object.assign(t, { x: t.target.x, y: t.target.y })
    S.tick += 4 - (S.tick % 4)
    stepRanch(12, seeded(2))
    if (ditto.doing !== 'trainer') continue
    seen.push(Boolean(ditto.copyTrainer))
    if (ditto.copyTrainer && copied === null) copied = S.nowMs
  }
  expect(seen.some(Boolean)).toBe(true)
  expect(seen.some((one) => !one)).toBe(true)
  // Drawn as your trainer, in lavender, Ditto itself not
  const look = trainerStamps(DEFAULT_LOOK, 'small', 0, 0)[0].rows.join('|')
  // Again the visit it turned on, its research seeing it there as your trainer
  S.researchDue = []
  S.nowMs = copied!
  for (const r of S.ranch.residents) Object.assign(r, { doing: null, copyTrainer: false, mood: 'stand', until: Infinity })
  S.ranch.trainer = null
  trainerVisit(S.ranch, DEFAULT_LOOK)
  Object.assign(S.ranch.trainer, { x: S.ranch.trainer.target.x, y: S.ranch.trainer.target.y })
  S.tick += 4 - (S.tick % 4)
  stepRanch(12, seeded(2))
  expect(ditto.copyTrainer).toBe(true)
  const shown = ranchStamps().filter((one: any) => one.rows.join('|') === look)
  {
    expect(shown.length).toBe(2)
    // Glad of it as the others are
    const copyAt = shown.find((one: any) => one.colors !== shown[0].colors || one === shown[1])
    const round = S.ranch.residents.filter((r: any) => r.doing === 'trainer')
    let k = 0
    while (round.some((r: any) => r.mood !== 'stand') && k++ < 1000) {
      S.tick++
      stepRanch(12, seeded(2))
    }
    expect(saw('ditto')).toEqual(['trainerCopy'])
    expect(round.filter((r: any) => r !== ditto).every((r: any) => saw(r.name).includes('trainer'))).toBe(true)
    S.tick += 60 - (S.tick % 60)
    expect(stampsLike(HEART_ROWS).length).toBe(round.length)
    expect(copyAt).toBeTruthy()
    const tinted = shown.find((one: any) => Object.values(one.colors as Record<string, number>).every((ink) => typeof ink !== 'number' || ((ink >> 16) >= ((ink >> 8) & 255) && (ink & 255) >= ((ink >> 8) & 255))))
    expect(tinted).toBeTruthy()
    expect(ranchStamps().some((one: any) => one.colors === COLORS.ditto.default)).toBe(false)
    // Your trainer gone, itself again
    S.tick = S.ranch.trainer.until
    stepRanch(12, seeded(2))
    expect(ditto.copyTrainer).toBe(false)
  }
})

test('now and then by day a gust blows across the meadow a few seconds, leaves and petals along it, the hats tugged its way', () => {
  const blown = () => ranchStamps().filter((one: any) => (one.rows.join() === 'l' && [0x5cc85c, 0x8ad86a, 0xff8ab0, 0xffd54f].includes(one.colors.l)) || one.rows.join() === 'sss').length
  fresh(['rattata', 'ekans'])
  inOrder(['rattata', 'ekans'])
  const minutes: number[] = []
  for (let m = 0; m < 600; m++) {
    S.nowMs = NOON - 4 * 3600000 + m * 60000 + 2000
    if (blown() > 0) minutes.push(m)
  }
  expect(minutes.length).toBeGreaterThan(20)
  expect(minutes.length).toBeLessThan(70)
  const gusty = NOON - 4 * 3600000 + minutes[0] * 60000
  S.nowMs = gusty + 2000
  expect(blown()).toBe(10)
  S.nowMs = gusty + 9000
  expect(blown()).toBe(0)
  S.nowMs = gusty + 2000
  S.rainUntil = 1e12
  expect(blown()).toBe(0)
  S.rainUntil = 0
  // None with the weather off
  S.weatherOn = false
  expect(blown()).toBe(0)
  S.weatherOn = true
  // The hats tugged its way, a pixel up, now and then
  const HALLOWEEN = new Date(2026, 9, 28, 8).getTime()
  fresh(['rattata', 'ekans'], { nowMs: HALLOWEEN, eventsOn: true, birthday: null })
  inOrder(['rattata', 'ekans'])
  const witchHat = ['....k..', '...kk..', '..kkk..', '.kpppk.', 'kkkkkkk']
  let windy = -1
  for (let m = 0; m < 600 && windy < 0; m++) {
    S.nowMs = HALLOWEEN + m * 60000 + 2000
    if (blown() > 0) windy = S.nowMs
  }
  expect(windy).toBeGreaterThan(0)
  S.tick = 0
  const hatAt = () => stampsLike(witchHat).map((hat: any) => hat.x + ',' + hat.y).sort().join(' ')
  const tugged = hatAt()
  S.nowMs = windy + 7000
  S.nowMs += 2000
  expect(hatAt()).not.toBe(tugged)
})

test('by night the moon shines on the pond in its phase, and the night owls up now and then go to its shore to look at it', () => {
  // A waxing moon three columns of four lit that night
  fresh(['gastly', 'rattata'], { nowMs: MIDNIGHT })
  inOrder(['gastly', 'rattata'])
  const moon = (ink = S.ink.moon) => ranchStamps().find((one: any) => one.colors.m === ink && one.rows.length === 4 && one.rows[0].length === 4)
  const shine = moon()
  expect(shine).toBeTruthy()
  expect(shine.rows.join('').replace(/\./g, '').length).toBeLessThan(12)
  const pond = decorOf(S.ranch.width, S.ranch.height).waters.find((w: any) => w.zone === 'pond')
  expect(pond.into(shine.x + 2, shine.y + 2)).toBeLessThan(1)
  // Shimmering
  expect(new Set(Array.from({ length: 40 }, (_, t) => ((S.tick = t), moon().rows.join()))).size).toBe(2)
  const gastly = resident('gastly')
  Object.assign(gastly, { mood: 'nap', until: 0 })
  S.tick = 8
  // A roll past the odds of fading, then one under those of the moon
  stepRanch(23, rolls(0.9, 0.1))
  expect(gastly.doing).toBe('moon')
  const w = SPRITES.gastly.width
  expect(pond.into(gastly.target.x + w / 2, gastly.target.y)).toBeGreaterThan(1.1)
  expect(Math.hypot(gastly.target.x + w / 2 - (shine.x + 2), gastly.target.y - (shine.y + 2))).toBeLessThan(30)
  Object.assign(gastly, { x: gastly.target.x, y: gastly.target.y })
  S.tick = 12
  stepRanch(23, seeded(2))
  expect(gastly).toMatchObject({ mood: 'stand', doing: 'moon' })
  // By day none, nor at a new moon, the owls not going to look; Halloween's orange at its full moon
  S.nowMs = NOON
  expect(moon()).toBeUndefined()
  fresh(['gastly', 'rattata'], { nowMs: new Date(2026, 11, 7, 0).getTime() })
  inOrder(['gastly', 'rattata'])
  expect(ranchStamps().some((one: any) => one.colors.m === S.ink.moon && one.rows.length === 4)).toBe(false)
  Object.assign(resident('gastly'), { mood: 'nap', until: 0 })
  S.tick = 8
  stepRanch(0, rolls(0.9, 0.1))
  expect(resident('gastly').doing ?? null).not.toBe('moon')
  fresh(['gastly', 'rattata'], { nowMs: new Date(2026, 9, 28, 23).getTime(), eventsOn: true, birthday: null })
  const full = moon(0xf08a2a)
  expect(full.rows.join('').replace(/\./g, '').length).toBeGreaterThanOrEqual(11)
  // On the pond, never the sea, at any seed with the beach
  let seas = 0
  for (let seed = 1; seed <= 20; seed++) {
    fresh(['gastly', 'tentacool'], { nowMs: MIDNIGHT, ranchSeed: seed, ranchPoints: pointsFor(10), ranchBiomes: ['beach'], caughtKinds: kindsOf('beach'), ranchHidden: [] })
    const { waters } = decorOf(S.ranch.width, S.ranch.height)
    if (!waters.some((water: any) => water.zone === 'beach')) continue
    seas++
    const one = moon()
    const ponds = waters.filter((water: any) => water.zone === 'pond')
    if (one) expect(Math.min(...ponds.map((water: any) => water.into(one.x + 2, one.y + 1)))).toBeLessThan(1)
  }
  expect(seas).toBeGreaterThan(0)
  Object.assign(S, { ranchBiomes: [...FRESH_BIOMES], caughtKinds: [] })
})

test("the Ranch's mons are seen for their kinds' research: a day out on it once a minute, its pet once a turn's time, and a favorite berry eaten", async () => {
  fresh(['squirtle', 'pidgey'], { openTabs: new Set(['ranch']), ranchDrawnAt: 0, ranchPals: { 'pidgey+squirtle': PAL_MOMENTS - 1 } })
  inOrder(['squirtle', 'pidgey'])
  const { $ } = store({ ranchPals: { 'pidgey+squirtle': PAL_MOMENTS - 1 } })
  S.ranch.saving = true
  S.tick = MINUTE_TICKS
  stepRanchTab($, () => 0.99)
  const days = () => S.researchDue.filter((d: any) => d.event === 'ranch')
  expect(days()).toEqual([{ key: 'squirtle', event: 'ranch', day: '2026-11-20' }, { key: 'pidgey', event: 'ranch', day: '2026-11-20' }])
  // Between the minutes none
  S.tick = MINUTE_TICKS + 1
  stepRanchTab($, () => 0.99)
  expect(days().length).toBe(2)
  // A pet, again at once not counted
  S.researchDue = []
  await petOnRanch($, 'squirtle')
  await petOnRanch($, 'squirtle')
  expect(saw('squirtle')).toEqual(['pet'])
  // Its favorite berry eaten, not another's
  const loved = BERRIES.findIndex((b) => b.name === favoriteBerryOf('squirtle'))
  for (const [name, kind] of [['squirtle', loved], ['pidgey', loved], ['squirtle', (loved + 1) % BERRIES.length]] as const) {
    S.researchDue = []
    const eater = resident(name)
    S.ranch.berry = { x: 30, y: 60, kind }
    Object.assign(eater, { x: 30, y: 60, mood: 'walk', berry: true, toBed: false, target: { x: 30, y: 60 } })
    S.tick += 4 - (S.tick % 4)
    S.ranch.events = []
    stepRanch(12, () => 0.99)
    expect(eater.mood).toBe('eat')
    // Counted with the berry's points, claimed once across the sessions
    await saveRanch($)
    expect(saw(name).includes('berry')).toBe(name === 'squirtle' && kind === loved)
  }
  // On the band alone, with no rewards, none
  S.researchDue = []
  S.ranch.berry = { x: 30, y: 60, kind: loved }
  Object.assign(resident('squirtle'), { x: 30, y: 60, mood: 'walk', berry: true, toBed: false, target: { x: 30, y: 60 } })
  S.ranch.events = []
  S.tick += 4 - (S.tick % 4)
  stepRanch(12, () => 0.99, false)
  await saveRanch($)
  expect(saw('squirtle')).not.toContain('berry')
})

test('Professor Oak heads home as Cozy mode sets the research aside mid-visit', () => {
  fresh(['pidgey', 'rattata'])
  inOrder(['pidgey', 'rattata'])
  S.ranch.berryTick = 1e9
  for (let m = 0; m < 3000 && !S.ranch.oak; m++) {
    S.nowMs = NOON + m * 60000
    const hour = new Date(S.nowMs).getHours()
    if (hour >= 21 || hour < 7) continue
    oakVisit(S.ranch)
  }
  expect(S.ranch.oak).not.toBeNull()
  S.cozy = true
  stepRanch(12, seeded(2))
  expect(S.ranch.oak === null || S.ranch.oak.mood === 'leave').toBe(true)
})

test('once the research shows, Professor Oak drops by now and then by day with his notebook, writing a while, never with your trainer, gone as the tab closes', async () => {
  const comes = (extra: Record<string, unknown> = {}) => {
    fresh(['pidgey', 'rattata'], extra)
    inOrder(['pidgey', 'rattata'])
    S.ranch.berryTick = 1e9
    for (let m = 0; m < 3000; m++) {
      S.nowMs = NOON + m * 60000
      const hour = new Date(S.nowMs).getHours()
      if (hour >= 21 || hour < 7) continue
      oakVisit(S.ranch)
      if (S.ranch.oak) return S.nowMs
    }
    return null
  }
  // Not in Cozy mode, nor before the research opens
  expect(comes({ cozy: true })).toBeNull()
  expect(comes({ trainerLevel: 3, showAll: false })).toBeNull()
  const at = comes()
  expect(at).not.toBeNull()
  const oak = S.ranch.oak
  expect(oak).toMatchObject({ mood: 'walk' })
  // By night, or with your trainer there, not at that same minute
  const visiting = S.ranch.oak
  S.ranch.oak = null
  S.ranch.trainer = { x: 0, y: 70, mood: 'stand' }
  oakVisit(S.ranch)
  expect(S.ranch.oak).toBeNull()
  S.ranch.trainer = null
  // A whole night of minutes, none of them bringing him
  for (let m = 0; m < 8 * 60; m++) {
    S.nowMs = MIDNIGHT - 2 * 3600000 + m * 60000
    oakVisit(S.ranch)
  }
  expect(S.ranch.oak).toBeNull()
  S.nowMs = at!
  S.ranch.oak = visiting
  // Your trainer never comes while he's there
  for (let m = 0; m < 600; m++) {
    S.nowMs = at! + m * 60000
    trainerVisit(S.ranch, DEFAULT_LOOK)
  }
  expect(S.ranch.trainer ?? null).toBeNull()
  S.nowMs = at!
  // At his spot, his notebook out, the pencil moving half the time
  const notebook = () => ranchStamps().filter((one: any) => one.colors?.n === 0x8a5a2a).length
  expect(notebook()).toBe(0)
  let k = 0
  while (oak.mood !== 'stand' && k++ < 4000) {
    S.tick++
    stepRanch(12, seeded(2))
  }
  expect(oak.mood).toBe('stand')
  expect({ x: oak.x, y: oak.y }).toEqual(oak.target)
  expect(notebook()).toBe(1)
  const pencil = Array.from({ length: 40 }, (_, t) => ((S.tick = 4000 + t), ranchStamps().filter((one: any) => one.colors?.p === 0x2a2a2a).length))
  // The pencil moving: on now, off then
  expect(pencil.filter((n) => n === 1).length).toBeGreaterThan(0)
  expect(pencil.filter((n) => n === 1).length).toBeLessThan(40)
  // His while over, off the way he came, and gone
  S.tick = oak.until
  stepRanch(12, seeded(2))
  expect(oak.mood).toBe('leave')
  expect(oak.target.x).toBe(oak.from)
  k = 0
  while (S.ranch.oak && k++ < 8000) {
    S.tick++
    stepRanch(12, seeded(2))
  }
  expect(S.ranch.oak).toBeNull()
  // The tab closed, he's gone at once
  S.ranch.oak = { ...oak, mood: 'stand' }
  Object.assign(S, { openTabs: new Set(), ranchOnBand: false })
  stepRanchTab(store().$)
  expect(S.ranch.oak).toBeNull()
})

test('no wild mon drops by in the rain, nor with Professor Oak or your trainer on the meadow, one come meanwhile keeping it off', async () => {
  const tries = async (extra: Record<string, unknown>, meanwhile = () => {}) => {
    fresh(['pidgey'], { openTabs: new Set(['ranch']), ranchDrawnAt: 0, weatherOn: true, rainUntil: 0, ...extra })
    const { $ } = store()
    S.ranch.saving = true
    S.tick = MINUTE_TICKS
    if (extra.oak) S.ranch.oak = extra.oak
    if (extra.trainer) S.ranch.trainer = extra.trainer
    stepRanchTab($, () => 0)
    meanwhile()
    await settled()
    return S.ranch.visitor ?? null
  }
  expect(await tries({})).not.toBeNull()
  expect(await tries({ rainUntil: 1e9 })).toBeNull()
  expect(await tries({ oak: { x: 0, y: 70, mood: 'stand', target: { x: 0, y: 70 }, from: -12 } })).toBeNull()
  expect(await tries({ trainer: { x: 0, y: 70, mood: 'stand' } })).toBeNull()
  expect(await tries({}, () => (S.ranch.trainer = { x: 0, y: 70, mood: 'stand' }))).toBeNull()
  expect(await tries({}, () => (S.ranch.oak = { x: 0, y: 70, mood: 'stand', target: { x: 0, y: 70 }, from: -12 }))).toBeNull()
})

test('the meadow resized sends Professor Oak off, and takes its mounds, hearts, and prints along', () => {
  fresh(['pidgey'])
  Object.assign(S.ranch, { oak: { x: 100, y: 70, mood: 'stand', target: { x: 100, y: 70 }, from: 160, wide: 12 }, mounds: [{ x: 80, y: 50, until: 1e9 }], hearts: [{ x: 40, y: 20, until: 1e9 }], prints: [{ x: 120, y: 90, until: 1e9 }], egg: { x: 60, y: 40, until: 1e9 } })
  ranchNow(S.nowMs, { width: 80, height: 50 }, seeded(3))
  expect(S.ranch.oak).toBeNull()
  expect([S.ranch.mounds[0], S.ranch.hearts[0], S.ranch.prints[0], S.ranch.egg]).toMatchObject([{ x: 40, y: 25 }, { x: 20, y: 10 }, { x: 60, y: 45 }, { x: 30, y: 20 }])
})

test("Professor Oak's notebook and pencil show over him, never under", () => {
  fresh(['pidgey'], { trainerLevel: null })
  S.ranch.oak = { x: 60, y: 80, mood: 'stand', target: { x: 60, y: 80 }, from: -12, wide: 12, until: Infinity }
  S.tick = 0
  const stamps = ranchStamps()
  const book = stamps.findIndex((one: any) => one.colors?.n === 0x8a5a2a)
  const pencil = stamps.findIndex((one: any) => one.colors?.p === 0x2a2a2a)
  const him = stamps.findIndex((one: any) => one.x === 60 && one.rows?.length > 10)
  expect(book).toBeGreaterThanOrEqual(0)
  expect(him).toBeGreaterThan(book)
  expect(him).toBeGreaterThan(pencil)
})

test('a mon lulled by the fire wakes should the clock be set back past its lullaby', () => {
  fresh(['pidgey', 'rattata'], { nowMs: NOON })
  const pidgey = resident('pidgey')
  Object.assign(pidgey, { mood: 'nap', atFire: true, until: Infinity, lulled: NOON + 24 * 3600000 })
  S.tick = 8
  stepRanch(12, () => 0.9)
  expect(pidgey.lulled).toBeNull()
  // One still within its lullaby sleeps on
  Object.assign(pidgey, { mood: 'nap', atFire: true, until: Infinity, lulled: NOON + 10 * 60000 })
  S.tick = 9
  stepRanch(12, () => 0.9)
  expect(pidgey.lulled).toBe(NOON + 10 * 60000)
})

test('the evening by the fire is laid out anew as the ground changes, its spots kept off what came', () => {
  fresh(['charmander', 'pidgey'], { nowMs: NINE_PM })
  stepRanch(21, seeded(4))
  const laid = S.ranch.evening
  expect(laid).toBeTruthy()
  S.tick++
  stepRanch(21, seeded(4))
  expect(S.ranch.evening).toBe(laid)
  // A biome put away or brought, the ground made anew
  S.ranchHidden = [...S.ranchHidden]
  S.tick++
  stepRanch(21, seeded(4))
  expect(S.ranch.evening).not.toBe(laid)
})

test('a younger one never follows into the water, staying where it is', () => {
  // A layout where the spot behind the one walking off lies in the water
  let found = false
  for (let seed = 1; seed <= 40 && !found; seed++) {
    fresh(['charmeleon', 'charmander', 'rattata'], { ranchSeed: seed })
    inOrder(['charmeleon', 'charmander', 'rattata'])
    S.ranch.berryTick = 1e9
    const [charmeleon, charmander] = ['charmeleon', 'charmander'].map(resident)
    const { width, height } = S.ranch
    Object.assign(charmeleon, { until: 0 })
    S.tick = 8
    stepRanch(12, () => 0.3)
    const heading = charmeleon.target
    const across = SPRITES.charmander.width
    const wetAt = (x: number, y: number) => x >= 0 && !standable('charmander', { x, y }) && decorOf(width, height).inPond(x + 4, y) < 1
    let wet = null as any
    for (let y = 20; !wet && y < height; y++) for (let x = 0; !wet && x < heading.x - across - 6; x++) if (wetAt(x, y)) wet = { x, y }
    if (!wet) continue
    found = true
    Object.assign(charmeleon, { x: wet.x + across + 2, y: wet.y, mood: 'stand', until: 0, target: null, doing: null })
    Object.assign(charmander, { x: wet.x + 4, y: wet.y + 1, mood: 'stand', until: 1e9, doing: null, target: null })
    S.tick = 16
    stepRanch(12, () => 0.3)
    expect(charmeleon.target).toEqual(heading)
    expect(charmander.doing ?? null).not.toBe('follow')
  }
  expect(found).toBe(true)
})

test('Professor Oak goes up to a mon out on dry land to observe it, a "!" over him and the mon looking up, its kind observed for its research', () => {
  let at = null as any
  for (let m = 0; m < 4000 && !at; m++) {
    fresh(['pidgey', 'rattata'])
    inOrder(['pidgey', 'rattata'])
    S.ranch.berryTick = 1e9
    for (const r of S.ranch.residents) Object.assign(r, { mood: 'stand', until: 1e9 })
    S.nowMs = NOON + m * 60000
    const hour = new Date(S.nowMs).getHours()
    if (hour >= 21 || hour < 7) continue
    oakVisit(S.ranch)
    if (S.ranch.oak?.watching) at = S.nowMs
  }
  expect(at).not.toBeNull()
  const oak = S.ranch.oak
  const watched = resident(oak.watching)
  // Beside it, at its feet's height
  expect(oak.target.y).toBe(watched.y)
  expect(Math.abs(oak.target.x - watched.x)).toBeLessThan(40)
  S.researchDue = []
  let k = 0
  while (oak.mood !== 'stand' && k++ < 4000) {
    S.tick++
    stepRanch(12, seeded(2))
  }
  expect(oak.mood).toBe('stand')
  expect(S.ranch.events.filter((e: any) => e.kind === 'oak')).toEqual([{ kind: 'oak', name: watched.name, minute: Math.floor(at / 60000) }])
  expect(oak.alertUntil).toBeGreaterThan(S.tick)
  expect(watched.alertUntil).toBeGreaterThan(S.tick)
})

test("what Professor Oak observed is seen for its research and noted in the Journal once across the sessions", async () => {
  fresh(['pikachu', 'rattata'])
  const { $, data } = store()
  S.researchDue = []
  S.ranch.events = [{ kind: 'oak', name: 'pikachu', minute: 123 }]
  await saveRanch($)
  await journalSettled()
  expect(S.researchDue).toMatchObject([{ key: 'pikachu', event: 'oak' }])
  const noted = (data.get('journal') as any[]).filter((e) => e.kind === 'research')
  expect(noted).toHaveLength(1)
  expect(noted[0].text).toMatch(/^📓 Professor Oak noted: (Pikachu|On the Ranch Pikachu|Where Pikachu)/)
  expect(noted[0].mon).toBe('pikachu')
  // Another session's the same visit: told no more
  S.ranch.events = [{ kind: 'oak', name: 'pikachu', minute: 123 }]
  await saveRanch($)
  await journalSettled()
  expect(S.researchDue).toHaveLength(1)
  expect((data.get('journal') as any[]).filter((e) => e.kind === 'research')).toHaveLength(1)
})

test("Professor Oak's lines: a favorite's own, its type's, or any mon's, each with its Polish", () => {
  expect(new Set(Array.from({ length: 12 }, (_, n) => oakNoteOf('magikarp', n)))).toContain('{name} leaps for no reason at all. Or for one I have not found yet.')
  expect(new Set(Array.from({ length: 12 }, (_, n) => oakNoteOf('gastly', n)))).toContain('{name} grins at me from the shade.')
  expect(new Set(Array.from({ length: 12 }, (_, n) => oakNoteOf('pidgey', n)))).not.toContain('{name} grins at me from the shade.')
  const lines = new Set(DEX.flatMap((key) => Array.from({ length: 12 }, (_, n) => oakNoteOf(key, n))))
  expect(lines.size).toBeGreaterThan(30)
  for (const line of lines) {
    expect(line).toContain('{name}')
    expect(PL[line]).toBeTruthy()
  }
})

test('Professor Oak observes a mon in the water from the shore, dry himself, the mon waiting for him and let go as he leaves', () => {
  let found = false
  for (let seed = 1; seed <= 30 && !found; seed++) {
    fresh(['psyduck', 'pidgey'], { ranchSeed: seed })
    inOrder(['psyduck', 'pidgey'])
    S.ranch.berryTick = 1e9
    const psyduck = resident('psyduck')
    const pidgey = resident('pidgey')
    const { width, height } = S.ranch
    // Psyduck in the pond, Pidgey off at the barn's door where no one stands by it
    let wet = null as any
    for (let y = 30; !wet && y < height; y++) for (let x = 0; !wet && x < width - 30; x++) if (decorOf(width, height).inPond(x + 6, y) < 0.7) wet = { x, y }
    if (!wet) continue
    Object.assign(psyduck, { x: wet.x, y: wet.y, mood: 'stand', until: 1e9 })
    Object.assign(pidgey, { mood: 'nap', until: 1e9 })
    for (let m = 0; m < 4000 && !S.ranch.oak; m++) {
      S.nowMs = NOON + m * 60000
      const hour = new Date(S.nowMs).getHours()
      if (hour >= 21 || hour < 7) continue
      oakVisit(S.ranch)
    }
    if (S.ranch.oak?.watching !== 'psyduck') continue
    found = true
    const oak = S.ranch.oak
    const [wide] = [12]
    // On dry ground by it, out of every water
    for (const dx of [0, wide / 2, wide]) expect(decorOf(width, height).waters.every((water: any) => water.into(oak.target.x + dx, oak.target.y) > 1.1)).toBe(true)
    expect(Math.abs(oak.target.y - psyduck.y)).toBeLessThanOrEqual(12)
    // It waits, through what would send it off
    expect(psyduck).toMatchObject({ watched: true, mood: 'stand', until: Infinity })
    let k = 0
    while (oak.mood !== 'stand' && k++ < 4000) {
      S.tick++
      stepRanch(12, seeded(2))
    }
    expect(oak.mood).toBe('stand')
    expect({ x: psyduck.x, y: psyduck.y }).toEqual({ x: wet.x, y: wet.y })
    // He goes, and it is let go
    oak.until = S.tick
    S.tick++
    stepRanch(12, seeded(2))
    expect(psyduck.watched).toBe(false)
  }
  expect(found).toBe(true)
})

test('the mon Professor Oak came for is let go as he leaves early, as the tab closes or the meadow is resized', () => {
  fresh(['pidgey', 'rattata'])
  inOrder(['pidgey', 'rattata'])
  for (const r of S.ranch.residents) Object.assign(r, { mood: 'stand', until: 1e9 })
  for (let m = 0; m < 4000 && !S.ranch.oak; m++) {
    S.nowMs = NOON + m * 60000
    const hour = new Date(S.nowMs).getHours()
    if (hour >= 21 || hour < 7) continue
    oakVisit(S.ranch)
  }
  const watched = resident(S.ranch.oak.watching)
  expect(watched.watched).toBe(true)
  ranchNow(S.nowMs, { width: 200, height: 120 }, seeded(3))
  expect(S.ranch.oak).toBeNull()
  expect(watched.watched).toBe(false)
})

test('an Egg shown near the edge stays on the meadow as it shrinks', () => {
  fresh(['pidgey'])
  S.ranch.egg = { x: SIZE.width - 6, y: 60, until: 1e9 }
  ranchNow(S.nowMs, { width: 60, height: 100 }, seeded(3))
  expect(S.ranch.egg.x).toBeLessThanOrEqual(60 - 4)
  expect(S.ranch.egg.x).toBeGreaterThanOrEqual(0)
})
