import { test, expect } from '../tests/kit.ts'
import { mount, startedWith } from '../tests/desktop.ts'
import { clickSpot, nodesOf } from '../tests/helpers.ts'
import './register.js'
import { S } from './state.js'
import { MONS } from './sprites.js'
import { STONES } from './items.js'
import { BERRIES } from './art.js'
import { BERRY_EVERY_TICKS, ranchNow, RANCH_TURN_MS, stepRanch } from './ranch.js'
import { decorOf, earnedExtras } from './ranchmeadow.js'
import { levelWords, pointsFor, RANCH_LEVEL_MOST, RANCH_POINTS, RANCH_STEP_POINTS, ranchLevelOf, ranchPerks } from './ranchlevel.js'
import { addRanchPoints, findInGrass, keepOnRanch, petOnRanch, registerRanch, saveRanch, showExtra } from './play/ranch.js'
import { favoriteBerryOf } from './records.js'
import { flushToasts } from './play/toasts.js'

// Numbers from a seed, the same each run
const seeded = (seed = 1) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
const NOON = new Date(2026, 10, 20, 12).getTime()
const caught = (names: string[]) => Object.fromEntries(names.map((name) => [name, { xp: 125, caught: true, friendship: 100 }]))

function fresh(level: number, extra: Record<string, unknown> = {}) {
  Object.assign(S, { stats: caught(MONS.slice(0, 20)), mon: MONS[30], buddies: [], ranch: null, tick: 0, ranchSeed: 3, ranchPoints: pointsFor(level), ranchKinds: [], ranchKept: null, nowMs: NOON, cozy: false, showAll: true, trainerMode: false, ...extra })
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
const settled = async () => {
  for (let k = 0; k < 10; k++) await new Promise((done) => setTimeout(done, 0))
}

test('each level costs more than the one before, and brings what the table says, the ranch starting plainer than it grows', () => {
  expect([1, 2, 3, 10].map(pointsFor)).toEqual([0, RANCH_STEP_POINTS, RANCH_STEP_POINTS * 3, RANCH_STEP_POINTS * 45])
  expect([0, RANCH_STEP_POINTS - 1, RANCH_STEP_POINTS, RANCH_STEP_POINTS * 3 - 1, RANCH_STEP_POINTS * 3, 1e9].map(ranchLevelOf)).toEqual([1, 1, 2, 2, 3, RANCH_LEVEL_MOST])
  expect(ranchPerks(1)).toMatchObject({ seats: 4, berryMinutes: 2, finds: 1, findOdds: 1 / 40, berryFriendship: 1, keep: false, stones: false, decor: [] })
  expect(ranchPerks(4)).toMatchObject({ seats: 5, berryMinutes: 1, finds: 2, decor: ['flowers', 'bench', 'bush'] })
  expect(ranchPerks(5).keep).toBe(true)
  expect(ranchPerks(8)).toMatchObject({ seats: 6, finds: 3, findOdds: 1 / 30, berryFriendship: 2, decor: ['flowers', 'bench', 'bigBush', 'campfire', 'well', 'hive'] })
  expect(ranchPerks(10)).toMatchObject({ seats: 8, finds: 4, stones: true, decor: ['flowers', 'bench', 'bigBush', 'campfire', 'well', 'hive', 'scarecrow', 'windmill'] })
})

test('points earned raise the level, each level reached told with what it brings, in the Journal too, and Professor Oak of the first ones', async () => {
  fresh(1, { ranchPoints: 0 })
  const { $, data, toasts } = store()
  await addRanchPoints($, RANCH_STEP_POINTS - 1)
  expect(toasts).toEqual([])
  // Past two levels at once, each is told
  await addRanchPoints($, RANCH_STEP_POINTS * 2 + 1)
  await settled()
  // What a toast's window holds back goes out now
  flushToasts($)
  expect(S.ranchPoints).toBe(RANCH_STEP_POINTS * 3)
  expect(data.get('ranchProgress')).toMatchObject({ points: RANCH_STEP_POINTS * 3, kinds: [] })
  expect(toasts.join('\n')).toContain('The Ranch is Lv. 2! New: 🌷 a flower bed and 5 mons out at once.')
  expect(toasts.join('\n')).toContain('The Ranch is Lv. 3!')
  const journal = JSON.stringify(data.get('journal'))
  expect(journal).toContain('The Ranch reached Lv. 2')
  expect(journal).toContain('The Ranch reached Lv. 3')
  expect(data.get('loreTold')).toEqual(expect.arrayContaining(['ranch2', 'ranch3']))
})

test("a minute earns one point however many sessions count it, and a kind new to the ranch its own, once", async () => {
  fresh(1, { ranchPoints: 0 })
  const { $, data } = store()
  S.ranch = { residents: [], events: [{ kind: 'minute' }, { kind: 'minute' }, { kind: 'kinds', keys: ['pidgey', 'rattata'] }, { kind: 'kinds', keys: ['pidgey'] }], bonds: {} } as any
  await saveRanch($)
  expect(data.get('ranchProgress')).toMatchObject({ points: RANCH_POINTS.minute + 2 * RANCH_POINTS.kind, kinds: ['pidgey', 'rattata'] })
  // The next minute counts again
  S.nowMs += 60 * 1000
  S.ranch.events = [{ kind: 'minute' }]
  await saveRanch($)
  expect((data.get('ranchProgress') as any).points).toBe(2 * RANCH_POINTS.minute + 2 * RANCH_POINTS.kind)
})

test("a berry, a mon petted now and then, a find, and an Egg each earn the ranch points", async () => {
  fresh(7, { ranchPoints: 0 })
  const { $, data } = store()
  // A berry eaten asks for its points
  ranchNow(0, { width: 160, height: 100 }, seeded(5))
  const eater = S.ranch.residents[0]
  S.ranch.berry = { x: 30, y: 60, kind: 0 }
  Object.assign(eater, { x: 30, y: 60, mood: 'walk', berry: true, target: { x: 30, y: 60 } })
  S.tick = 4
  stepRanch(12, () => 0.99)
  expect(S.ranch.events).toContainEqual(expect.objectContaining({ kind: 'points', amount: RANCH_POINTS.berry, berry: true }))
  S.ranch.events = []
  // A pet, and not the next one soon after
  await petOnRanch($, eater.name)
  await petOnRanch($, eater.name)
  expect((data.get('ranchProgress') as any).points).toBe(RANCH_POINTS.pet)
  // A find that came
  S.ranch.events = [{ kind: 'find', name: eater.name }]
  await saveRanch($)
  expect((data.get('ranchProgress') as any).points).toBe(RANCH_POINTS.pet + RANCH_POINTS.find)
})

test('the ranch has as many mons out as its level has room for, more going in one at a time, none in their place', () => {
  fresh(1)
  const random = seeded(7)
  ranchNow(0, { width: 160, height: 100 }, random)
  expect(S.ranch.residents).toHaveLength(4)
  // A level more, one more comes out
  S.ranchPoints = pointsFor(2)
  ranchNow(0, { width: 160, height: 100 }, random)
  expect(S.ranch.residents).toHaveLength(5)
  // Room for fewer, as a backup of an earlier save brings, they go in till it's right
  S.ranchPoints = pointsFor(1)
  for (let k = 0; k < 20000 && S.ranch.residents.length > 4; k++) {
    S.tick++
    ranchNow(0, { width: 160, height: 100 }, random)
    stepRanch(12, random)
  }
  expect(S.ranch.residents).toHaveLength(4)
})

test('berries drop every other minute to start with, and every minute once the berry bush has come', () => {
  for (const [level, apart] of [[1, 2], [4, 1]]) {
    fresh(level)
    ranchNow(0, { width: 160, height: 100 }, seeded(3))
    S.ranch.residents = []
    S.tick = BERRY_EVERY_TICKS
    stepRanch(12, seeded(3))
    expect(S.ranch.berry !== null).toBe(apart === 1)
    S.tick = BERRY_EVERY_TICKS * 2
    stepRanch(12, seeded(3))
    expect(S.ranch.berry).not.toBeNull()
  }
})

test("the bush grown, a berry is twice as dear, a mon's favorite twice that", () => {
  for (const [level, plain] of [[7, 1], [8, 2]]) {
    // Mons with no chore, so no water brings a friendship more
    fresh(level, { stats: caught(['pidgey', 'rattata', 'meowth']) })
    ranchNow(0, { width: 160, height: 100 }, seeded(5))
    const eater = S.ranch.residents[0]
    const loved = BERRIES.findIndex((b) => b.name === favoriteBerryOf(eater.name))
    for (const kind of [(loved + 1) % BERRIES.length, loved]) {
      S.ranch.events = []
      S.ranch.berry = { x: 30, y: 60, kind }
      Object.assign(eater, { x: 30, y: 60, mood: 'walk', berry: true, target: { x: 30, y: 60 } })
      S.tick += 4
      stepRanch(12, () => 0.99)
      const amount = S.ranch.events.find((e) => e.kind === 'friend').amount
      expect(amount).toBe(kind === loved && level === 8 ? plain * 2 : plain)
    }
  }
})

test('finds a day as the level allows, and evolution stones among them once the scarecrow has come', async () => {
  fresh(1)
  const one = store()
  for (let k = 0; k < 4; k++) await findInGrass(one.$, 'pidgey')
  expect(one.data.get('ranchFinds')).toMatchObject({ n: 1 })
  for (const [level, stones] of [[8, false], [9, true]]) {
    fresh(level as number)
    const { $, data } = store()
    let found = 0
    for (let day = 0; day < 60; day++) {
      S.nowMs = NOON + day * 24 * 3600 * 1000
      await findInGrass($, 'pidgey')
    }
    found = Object.entries((data.get('bag') ?? {}) as Record<string, number>).filter(([item]) => STONES.includes(item)).length
    expect(found > 0).toBe(stones)
  }
})

test('a mon kept on the ranch comes out first and never takes its turn in the barn', async () => {
  fresh(5)
  const { $, data } = store()
  const kept = MONS[3]
  await keepOnRanch($, kept)
  expect(data.get('ranchKept')).toBe(kept)
  const random = seeded(11)
  ranchNow(0, { width: 160, height: 100 }, random)
  expect(S.ranch.residents.some((r) => r.name === kept)).toBe(true)
  // Out longest of all, the turns pass it by
  S.ranch.residents.find((r) => r.name === kept).since = -1e9
  for (let turn = 1; turn <= 6; turn++) {
    ranchNow(turn * RANCH_TURN_MS, { width: 160, height: 100 }, random)
    expect(S.ranch.residents.find((r) => r.mood === 'leave')?.name).not.toBe(kept)
    for (let k = 0; k < 4000 && S.ranch.residents.some((r) => r.mood === 'leave'); k++) {
      S.tick++
      stepRanch(12, random)
    }
  }
  expect(S.ranch.residents.some((r) => r.name === kept)).toBe(true)
  // Pressed again, it takes turns as the rest; below Lv. 5, none can be kept
  await keepOnRanch($, kept)
  expect(data.has('ranchKept')).toBe(false)
  fresh(4)
  await keepOnRanch($, kept)
  expect(S.ranchKept).toBeNull()
})

test("what a level brings stands on the meadow, the meadow's other things where they stood but those it stands on", () => {
  fresh(1)
  const plain = decorOf(200, 140)
  fresh(10)
  const grown = decorOf(200, 140)
  const brought = [...grown.tall, ...grown.flat].filter((p) => p.brought)
  expect(brought.map((p) => p.brought).toSorted()).toEqual(['bench', 'bigBush', 'campfire', 'flowers', 'hive', 'scarecrow', 'well', 'windmill'])
  // A tree or a tuft where one stands gives way to it, the rest stay where they stood
  const under = (p: any) => brought.some((a) => a.left < p.right && p.left < a.right && a.top < p.base && p.top < a.base)
  const others = (d: any) => [...d.tall, ...d.flat].filter((p) => !p.brought).map((p) => [p.left, p.top].join())
  const now = new Set(others(grown))
  for (const p of [...plain.tall, ...plain.flat]) expect(now.has([p.left, p.top].join()) || under(p)).toBe(true)
  expect(others(grown).every((key) => others(plain).includes(key))).toBe(true)
  const all = [...grown.tall, ...grown.flat]
  for (const a of brought) for (const b of all) if (a !== b) expect(a.left >= b.right || b.left >= a.right || a.top >= b.base || b.top >= a.base).toBe(true)
})

test("the tab tells the ranch's level, the way to the next, and what the next brings; the Box's card keeps a mon there from Lv. 5", async ($, on) => {
  const stats = { ...caught(MONS.slice(0, 25)), pikachu: { xp: 125, caught: true } }
  await startedWith($, on, { mon: 'pikachu', mode: 'free', stats, ranchProgress: { points: pointsFor(5) + 30, kinds: [] } })
  const ranch = await mount($, 'ranch', 'Ranch')
  const shown = JSON.stringify(await ranch.drawn())
  expect(shown).toContain('Lv. 5  ')
  expect(shown).toContain('30/' + RANCH_STEP_POINTS * 5)
  expect(shown).toContain('At Lv. 6: 🪣 a well and 6 mons out at once.')
  const box = await mount($, 'box', 'Box')
  await clickSpot(box, 'box-pick-' + MONS[2])
  expect(JSON.stringify(await box.drawn())).toContain('🏡 Keep on the Ranch')
})

test('Cozy mode, without finds, hears of none in what a level brings', () => {
  fresh(1, { cozy: true })
  for (let level = 2; level <= RANCH_LEVEL_MOST; level++) expect(levelWords(level)).not.toMatch(/find|stone/)
  expect(levelWords(3)).toBe('🪑 a bench')
  S.cozy = false
  expect(levelWords(3)).toBe('🪑 a bench and 2 finds a day')
  expect(levelWords(9)).toContain('evolution stones')
})

test('what the ranch earned is put away and shown again, for every session, the grown bush by the young one\'s name', async () => {
  fresh(8, { ranchHidden: [] })
  const { $, data } = store({ ranchHidden: ['windmill'] })
  const standing = () => [...decorOf(200, 140).tall, ...decorOf(200, 140).flat].map((p: any) => p.brought).filter(Boolean)
  expect(standing()).toContain('well')
  await showExtra($, 'well', false)
  expect(data.get('ranchHidden')).toEqual(['windmill', 'well'])
  expect(standing()).not.toContain('well')
  await showExtra($, 'bush', false)
  expect(standing()).not.toContain('bigBush')
  // Still earned, so still listed, and shown again
  expect(earnedExtras()).toEqual(expect.arrayContaining(['well', 'bush']))
  await showExtra($, 'well', true)
  await showExtra($, 'well', true)
  expect(data.get('ranchHidden')).toEqual(['windmill', 'bush'])
  expect(standing()).toContain('well')
})

test("the tab's 🧺 Extras lists what the ranch earned, each on or off, over the meadow, which stays in sight, and the Box's kept mon goes back to taking turns", async ($, on) => {
  const stats = { ...caught(MONS.slice(0, 25)), pikachu: { xp: 125, caught: true } }
  const saved: Record<string, any> = { mon: 'pikachu', mode: 'free', stats, ranchProgress: { points: pointsFor(5), kinds: [] } }
  const { clock } = await startedWith($, on, saved)
  const ranch = await mount($, 'ranch', 'Ranch')
  await ranch.press({ key: 'ranch-extras', in: 'ranch-extras' })
  await clock.advance(200)
  const shown = JSON.stringify(await ranch.drawn())
  for (const label of ['🌷 Flower bed', '🪑 Bench', '🫐 Berry bush', '🏅 Badge cases on the barn']) expect(shown).toContain(label)
  // The meadow stays in sight under them, so a choice shows on it at once
  expect(shown).toContain('Svg')
  // Each thing's name and its On and Off kept together, as one group
  expect(shown).toContain('{"group":[{"text":"🌷 Flower bed","bold":true},{"key":"ranch-now:ranch-show:flowers on","label":"● On","variant":"primary"},{"key":"ranch-show:flowers off","label":"○ Off","dimColor":true}]}')
  await ranch.press({ key: 'ranch-show:flowers off', in: 'ranch-things' })
  await clock.advance(200)
  expect(JSON.stringify(await ranch.drawn())).toContain('{"key":"ranch-now:ranch-show:flowers off","label":"● Off","variant":"primary"}')
  await ranch.press({ key: 'ranch-extras', in: 'ranch-extras' })
  await clock.advance(200)
  expect(JSON.stringify(await ranch.drawn())).not.toContain('Flower bed')
  const box = await mount($, 'box', 'Box')
  await clickSpot(box, 'box-pick-' + MONS[2])
  await box.press({ key: 'box-ranch-' + MONS[2], in: 'box-actions' })
  await clock.advance(200)
  expect(JSON.stringify(await box.drawn())).toContain('🏡 Back to taking turns')
})

test('a thing put away, or the berry bush grown, moves none of the rest of what the ranch earned', () => {
  const where = () => Object.fromEntries([...decorOf(200, 140).tall, ...decorOf(200, 140).flat].filter((p: any) => p.brought).map((p: any) => [p.brought, [p.left, p.top]]))
  fresh(7, { ranchHidden: [] })
  const seven = where()
  fresh(7, { ranchHidden: ['flowers', 'bush'] })
  const hidden = where()
  expect(hidden.flowers).toBeUndefined()
  for (const name of ['bench', 'well', 'hive']) expect(hidden[name]).toEqual(seven[name])
  fresh(8, { ranchHidden: [] })
  const eight = where()
  for (const name of ['flowers', 'bench', 'well', 'hive']) expect(eight[name]).toEqual(seven[name])
  // Over many layouts, the grown bush stands where the young one stood, and the rest as they were
  for (let seed = 1; seed <= 40; seed++) {
    fresh(7, { ranchHidden: [], ranchSeed: seed })
    const young = where()
    fresh(8, { ranchHidden: [], ranchSeed: seed })
    const grown = where()
    expect(grown.bigBush).toEqual([young.bush[0] - 1, young.bush[1] - 1])
    for (const name of ['flowers', 'bench', 'well', 'hive']) expect(grown[name]).toEqual(young[name])
  }
})

test('what the levels bring each stands where a seed of its own puts it, the well, the bush, and the hive not one above the other', () => {
  let [apart, counted] = [0, 0]
  for (let seed = 1; seed <= 30; seed++) {
    fresh(7, { ranchHidden: [], ranchSeed: seed })
    const at = Object.fromEntries([...decorOf(200, 140).tall, ...decorOf(200, 140).flat].filter((p: any) => p.brought).map((p: any) => [p.brought, p.left]))
    if ([at.well, at.bush, at.hive].some((left) => left === undefined)) continue
    counted++
    if (new Set([at.well, at.bush, at.hive]).size === 3) apart++
  }
  expect(apart).toBeGreaterThan(counted * 0.85)
})
