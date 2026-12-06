import { test, expect } from '../tests/kit.ts'
import { paintedOf } from '../tests/helpers.ts'
import { drawScene } from './band.js'
import { xpAt } from './levels.js'
import { bandRows, homeX } from './layout.js'
import { ranchNow, ranchStamps, stepRanch } from './ranch.js'
import { pointsFor } from './ranchlevel.js'
import { frameNow } from './scene.js'
import { S } from './state.js'
import { isMighty, MIGHTY_LEVEL, stepTrail, stepTrails, TRAIL_TICKS, trailStamps } from './trail.js'
import { SPRITES } from './frames.js'
import { boxOf, COLORS } from './sprites.js'
import { bandZoom } from './layout.js'
import { buddyFrame } from './scene.js'
import { ranchBandSvg, RANCH_PIXELS } from './ranch.js'
import { joinCrew } from './crew.js'
import { INKS } from './art.js'

const at = (level: number) => ({ xp: xpAt(level), caught: true })
const elements = new Proxy({}, { get: (_, k) => (props: unknown) => ({ k, props }) })

test('a mon is mighty as the last of a family of three from Lv. 50, a legend at any level', () => {
  Object.assign(S, { stats: { venusaur: at(MIGHTY_LEVEL), ivysaur: at(70), raichu: at(55), gyarados: at(80), mewtwo: at(5), blastoise: at(MIGHTY_LEVEL - 1) } })
  expect(isMighty('venusaur')).toBe(true)
  expect(isMighty('blastoise')).toBe(false)
  // The middle of a family, or one of only two, never is
  expect(isMighty('ivysaur')).toBe(false)
  expect(isMighty('gyarados')).toBe(false)
  // Pichu, an Egg's baby leading into Pikachu's family, counts, so Raichu's family is three
  expect(isMighty('raichu')).toBe(true)
  expect(isMighty('mewtwo')).toBe(true)
  // One not in the box isn't
  expect(isMighty('charizard')).toBe(false)
})

test("a mighty mon walking leaves specks of its types at the edge of its body it walks away from, each gone in a moment", () => {
  Object.assign(S, { tick: 100, stats: { charizard: at(60), charmeleon: at(60) } })
  const holder: any = {}
  stepTrail(holder, 'charizard', 20)
  expect(holder.trail).toEqual([])
  // Standing still, none
  S.tick++
  stepTrail(holder, 'charizard', 20)
  expect(holder.trail).toEqual([])
  // A column right, a speck just left of its walking body; a column left, just right of it, mirrored
  S.tick++
  stepTrail(holder, 'charizard', 21)
  S.tick++
  stepTrail(holder, 'charizard', 20)
  const [right, left] = holder.trail
  const walk = SPRITES.charizard.variants.default.walk[0].rows
  const box = boxOf(walk, COLORS.charizard.default)
  expect(right.x).toBe(21 + box.left - 1)
  expect(left.x).toBe(20 + SPRITES.charizard.width - box.left)
  // Its walking frame's edge, not its standing one's, as Venusaur's are apart
  const female: any = {}
  Object.assign(S.stats, { venusaur_female: at(60) })
  stepTrail(female, 'venusaur_female', 20)
  stepTrail(female, 'venusaur_female', 21)
  const walking = boxOf(SPRITES.venusaur_female.variants.default.walk[0].rows, COLORS.venusaur_female.default)
  expect(walking.left).not.toBe(boxOf(SPRITES.venusaur_female.variants.default.idle[0].rows, COLORS.venusaur_female.default).left)
  expect(female.trail[0].x).toBe(21 + walking.left - 1)
  // A jump, as a move landing or a mon sent home, leaves none
  S.tick++
  stepTrail(holder, 'charizard', 40)
  expect(holder.trail).toHaveLength(2)
  // Another mon in its place starts afresh, the old specks gone with it
  S.tick++
  Object.assign(S.stats, { venusaur: at(60) })
  stepTrail(holder, 'venusaur', 41)
  expect(holder.trail).toEqual([])
  // Its two types by turns
  expect([right.type, left.type].sort()).toEqual(['Fire', 'Flying'])
  // Gone once their moment is over, a new one kept
  const aging: any = {}
  stepTrail(aging, 'charizard', 20)
  stepTrail(aging, 'charizard', 21)
  const born = S.tick
  S.tick = born + TRAIL_TICKS
  stepTrail(aging, 'charizard', 22)
  expect(aging.trail).toHaveLength(1)
  expect(aging.trail[0].born).toBe(S.tick)
  // However it paces, no more than a moment's worth
  for (let k = 0; k < 80; k++) {
    S.tick++
    stepTrail(aging, 'charizard', 22 + (k % 2))
  }
  expect(aging.trail.length).toBeLessThanOrEqual(TRAIL_TICKS)
  expect(aging.trail.length).toBeGreaterThan(TRAIL_TICKS / 2)
  // One not mighty walks without
  const plain: any = {}
  stepTrail(plain, 'charmeleon', 20)
  stepTrail(plain, 'charmeleon', 21)
  expect(plain.trail).toEqual([])
})

test("a trail's specks fade to a dimmer color, embers rising, sparks flickering, and thin out at the end", () => {
  S.tick = 1000
  const ember = [{ x: 5, y: 0, lift: 1, born: 1000, type: 'Fire' }]
  const place = (speck: any) => [speck.x, 20 - speck.lift]
  const first = trailStamps(ember, place)[0]
  expect(first).toMatchObject({ x: 5, y: 19 })
  S.tick = 1000 + TRAIL_TICKS / 2 + 2
  const later = trailStamps(ember, place)[0]
  expect(later.y).toBeLessThan(19)
  expect(later.colors.s).not.toBe(first.colors.s)
  // Sparks show half the time, flickering even on frames four ticks apart
  const spark = [{ x: 5, y: 0, lift: 1, born: 1000, type: 'Electric' }]
  const shown = Array.from({ length: 6 }, (_, k) => ((S.tick = 1000 + k * 4), trailStamps(spark, place).length))
  expect(shown).toContain(0)
  expect(shown).toContain(1)
  // Dust lies where it fell, then thins out
  const dust = [{ x: 5, y: 0, lift: 1, born: 1000, type: 'Ground' }]
  S.tick = 1004
  expect(trailStamps(dust, place)[0].y).toBe(19)
  const ending = Array.from({ length: 6 }, (_, k) => ((S.tick = 1000 + TRAIL_TICKS - 6 + k), trailStamps(dust, place).length))
  expect(ending).toContain(0)
  S.tick = 1000 + TRAIL_TICKS
  expect(trailStamps(dust, place)).toEqual([])
})

test("the mon on show's trail is drawn behind it on the scene's ground, and the buddies' kept as they walk", () => {
  Object.assign(S, { mon: 'venusaur', variant: 'default', stats: { venusaur: at(60), jolteon: at(60), electrode: at(60), gengar: at(60) }, nowMs: new Date(2026, 5, 15, 12).getTime(), weatherOn: false })
  Object.assign(S, { wild: null, visitor: null, attack: null, food: null, trick: null, evolving: null, trainerWalk: null, working: false, wander: false, idleMove: null, idleMoveIn: null, tick: 5000 })
  drawScene(elements, { surface: 'desktop', requestId: 'trail' }, { maxRows: 60, bodyColumns: 80, fill: true })
  S.x = homeX()
  const ground = bandRows() * 2 - 1
  S.trail = [{ x: 1, y: 0, lift: 1, born: S.tick, type: 'Grass' }]
  expect(frameNow(true).at(1 + S.margin, ground - 1)).toBe(0x78e060)
  S.trail = []
  expect(frameNow(true).at(1 + S.margin, ground - 1)).not.toBe(0x78e060)
  // A buddy walking out in its row leaves its own
  const b: any = { name: 'gengar', crew: [{ x: 10 }] }
  Object.assign(S, { buddies: [b], trailX: S.x })
  stepTrails()
  b.crew[0].x = 11
  S.tick++
  stepTrails()
  expect(b.trail).toHaveLength(1)
  expect(['Ghost', 'Poison']).toContain(b.trail[0].type)
  S.buddies = []
})

test('a mighty mon of the Ranch leaves its trail on the grass as it walks there', () => {
  const stats = { venusaur: at(60) }
  Object.assign(S, { stats, mon: 'pikachu', buddies: [], ranch: null, tick: 0, ranchSeed: null, ranchPoints: pointsFor(3), ranchKinds: [], ranchKept: null, ranchHidden: [], ranchLastOut: {}, ranchCheer: null, ranchNew: null, nowMs: new Date(2026, 5, 15, 12).getTime() })
  const random = () => 0.5
  ranchNow(0, { width: 160, height: 100 }, random)
  const r = S.ranch.residents[0]
  Object.assign(r, { mood: 'walk', x: 40, y: 60, target: { x: 80, y: 60 } })
  for (let k = 0; k < 40; k++) {
    S.tick++
    stepRanch(12, random, false)
  }
  expect(r.trail.length).toBeGreaterThan(0)
  const speck = r.trail.at(-1)
  expect(speck.y).toBe(60)
  const colors = ranchStamps().filter((s: any) => s.rows.length === 1 && s.rows[0] === 's').map((s: any) => s.colors.s)
  expect(colors.length).toBeGreaterThan(0)
  // Venusaur's, Grass and Poison
  for (const color of colors) expect([0x78e060, 0x389838, 0xc070e0, 0x8040a8]).toContain(color)
})

test("a buddy's trail is drawn in its row, behind it", () => {
  Object.assign(S, { tick: 7000, stats: { gengar: at(60) }, wild: null, trainerWalk: null, buddiesLeaving: [], weatherOn: false })
  const b: any = { name: 'gengar', columns: 60, crew: [{ ...joinCrew([], 1, ['gengar'], () => 'default')[0], x: 30, outAt: 0 }], hearts: [], trail: [{ x: 3, y: 0, lift: 1, born: 7000, type: 'Ghost' }], attack: null, food: null }
  const row = buddyFrame(b)
  expect(Array.from({ length: 80 }, (_, py) => row.at(3, py))).toContain(0x9878d8)
})

test("the Ranch's band row puts each speck just past its mon's edge there, and a meadow drawn anew starts the trails afresh", () => {
  const stats = { venusaur: at(60) }
  Object.assign(S, { stats, mon: 'pikachu', buddies: [], ranch: null, tick: 0, ranchSeed: null, ranchPoints: pointsFor(3), ranchKinds: [], ranchKept: null, ranchHidden: [], ranchLastOut: {}, ranchCheer: null, ranchNew: null, nowMs: new Date(2026, 5, 15, 12).getTime() })
  ranchNow(0, { width: 240, height: 100 }, () => 0.5)
  const r = S.ranch.residents[0]
  Object.assign(r, { mood: 'walk', x: 106, y: 60, target: { x: 160, y: 60 }, trail: [], trailX: 105, trailName: 'venusaur' })
  stepTrail(r, 'venusaur', 106, 60)
  const speck = r.trail[0]
  expect(speck).toMatchObject({ from: 106, wide: SPRITES.venusaur.width })
  const svg = ranchBandSvg(120)
  const left = Math.round((106 * (120 - SPRITES.venusaur.width)) / (240 - SPRITES.venusaur.width))
  expect(paintedOf(svg).get(left + speck.off + ',' + (RANCH_PIXELS - 1 - speck.lift))).toBe('#78e060')
  ranchNow(0, { width: 200, height: 80 })
  expect(r.trail).toEqual([])
  expect(r.trailX).toBeNull()
})

test("on a shrunk band the mon's trail is drawn in the band's own pixels, so the shrink keeps it", () => {
  Object.assign(S, { mon: 'venusaur', variant: 'default', stats: { venusaur: at(60) }, nowMs: new Date(2026, 5, 15, 12).getTime(), weatherOn: false })
  Object.assign(S, { wild: null, visitor: null, attack: null, food: null, trick: null, evolving: null, trainerWalk: null, working: false, wander: false, idleMove: null, idleMoveIn: null, tick: 9000 })
  drawScene(elements, { surface: 'terminal', requestId: 'trail' }, { maxRows: 6, bodyColumns: 60 })
  const zoom = bandZoom()
  expect(zoom.scale).toBeLessThan(1)
  S.x = homeX()
  S.trail = [{ x: 2, y: 0, lift: 1, born: S.tick, type: 'Grass' }]
  const { at: pixel } = frameNow()
  const found = Array.from({ length: zoom.rows * 2 }, (_, py) => Array.from({ length: zoom.columns }, (_, cx) => pixel(cx, py))).flat()
  expect(found).toContain(0x78e060)
  S.trail = []
})

test("a mon backing up for a move, drawn facing away from its way, leaves its speck past the edge it backs from", () => {
  // A mon whose walk stands off its frame's middle, so the side it's turned matters
  const boxOfWalk = (name: string) => boxOf(SPRITES[name].variants.default.walk[0].rows, COLORS[name].default)
  const mon = ['charizard', 'venusaur', 'blastoise', 'gengar', 'alakazam', 'dragonite', 'machamp', 'golem', 'nidoking', 'nidoqueen', 'poliwrath', 'victreebel', 'vileplume'].find((name) => boxOfWalk(name).left !== SPRITES[name].width - 1 - boxOfWalk(name).right)!
  Object.assign(S, { tick: 300, stats: { [mon]: at(60) } })
  const box = boxOfWalk(mon)
  const width = SPRITES[mon].width
  const holder: any = {}
  stepTrail(holder, mon, 20, 0, true)
  stepTrail(holder, mon, 21, 0, true)
  expect(holder.trail[0].x).toBe(21 + (width - 1 - box.right) - 1)
  expect(holder.trail[0].x).not.toBe(21 + box.left - 1)
  // The mon on show backing up right while it faces left at its move
  Object.assign(S, { mon, x: 30, trail: [], trailX: 30, trailName: mon, facing: 'right', attack: { side: 'left', backing: true }, buddies: [] })
  S.x = 31
  stepTrails()
  expect(S.trail[0].x).toBe(31 + (width - 1 - box.right) - 1)
  S.attack = null
})

test("on a light theme the near-white specks are darker, so they show", () => {
  S.tick = 50
  const place = (speck: any) => [speck.x, 10]
  const dust = [{ x: 1, y: 0, lift: 1, born: 50, type: 'Normal' }]
  const was = S.ink
  S.ink = INKS.light
  expect(trailStamps(dust, place)[0].colors.s).toBe(0x8a8070)
  S.ink = INKS.dark
  expect(trailStamps(dust, place)[0].colors.s).toBe(0xe8e0d0)
  S.ink = was
})

test("a speck behind the mon's body stays hidden by it, on a shrunk band too, and one on the meadow lies a pixel over its feet", () => {
  Object.assign(S, { mon: 'venusaur', variant: 'default', stats: { venusaur: at(60) }, nowMs: new Date(2026, 5, 15, 12).getTime(), weatherOn: false })
  Object.assign(S, { wild: null, visitor: null, attack: null, food: null, trick: null, evolving: null, trainerWalk: null, working: false, wander: false, idleMove: null, idleMoveIn: null, tick: 9100 })
  drawScene(elements, { surface: 'terminal', requestId: 'trail' }, { maxRows: 6, bodyColumns: 60 })
  S.x = homeX()
  const zoom = bandZoom()
  expect(zoom.scale).toBeLessThan(1)
  const frame = () => Array.from({ length: zoom.rows * 2 }, (_, py) => Array.from({ length: zoom.columns }, (_, cx) => frameNow().at(cx, py))).flat()
  S.trail = []
  const bare = frame()
  // Deep inside the body
  S.trail = [{ x: S.x + Math.floor(SPRITES.venusaur.width / 2), y: 0, lift: 6, born: S.tick, type: 'Grass' }]
  expect(frame()).toEqual(bare)
  // Past it, it shows
  S.trail = [{ x: 2, y: 0, lift: 1, born: S.tick, type: 'Grass' }]
  expect(frame()).not.toEqual(bare)
  S.trail = []
  // The meadow's: its feet's row is the ground's but one, the speck over it
  const stats = { venusaur: at(60) }
  Object.assign(S, { stats, mon: 'pikachu', buddies: [], ranch: null, tick: 0, ranchSeed: null, ranchPoints: pointsFor(3), ranchKinds: [], ranchKept: null, ranchHidden: [], ranchLastOut: {}, ranchCheer: null, ranchNew: null })
  ranchNow(0, { width: 160, height: 100 }, () => 0.5)
  const r = S.ranch.residents[0]
  r.trail = [{ x: 3, y: 60, lift: 1, born: S.tick, type: 'Grass', from: 4, off: -1, wide: 20 }]
  const speck = ranchStamps().find((s: any) => s.rows[0] === 's' && s.x === 3)
  expect(speck.y).toBe(58)
})

test("a buddy gone over to your mon leaves its row's specks to fade there", () => {
  Object.assign(S, { tick: 7000, stats: { gengar: at(60) }, wild: null, trainerWalk: null, buddiesLeaving: [], weatherOn: false })
  const b: any = { name: 'gengar', columns: 60, crew: [], hearts: [], trail: [{ x: 3, y: 0, lift: 1, born: 7000, type: 'Ghost' }], attack: null, food: null }
  const row = buddyFrame(b)
  expect(Array.from({ length: 80 }, (_, py) => row.at(3, py))).toContain(0x9878d8)
})

test("a buddy backing up for a move leaves its speck past the edge it backs from; striking, as it walks", () => {
  const boxOfWalk = (name: string) => boxOf(SPRITES[name].variants.default.walk[0].rows, COLORS[name].default)
  const mon = ['charizard', 'venusaur', 'blastoise', 'gengar', 'alakazam', 'dragonite', 'machamp', 'golem', 'nidoking'].find((name) => boxOfWalk(name).left !== SPRITES[name].width - 1 - boxOfWalk(name).right)!
  const box = boxOfWalk(mon)
  const width = SPRITES[mon].width
  Object.assign(S, { tick: 400, stats: { [mon]: at(60) }, mon: 'pikachu', x: 0, trail: [], trailX: 0, trailName: 'pikachu', attack: null })
  const b: any = { name: mon, crew: [{ x: 30, facing: 'right' }], attack: { side: 'left', backing: true }, trail: [], trailX: 30, trailName: mon }
  S.buddies = [b]
  b.crew[0].x = 31
  stepTrails()
  expect(b.trail[0].x).toBe(31 + (width - 1 - box.right) - 1)
  // Not backing, it's drawn as it faces
  Object.assign(b, { attack: { side: 'left' }, trail: [], trailX: 31 })
  b.crew[0].x = 32
  S.tick++
  stepTrails()
  expect(b.trail[0].x).toBe(32 + box.left - 1)
  S.buddies = []
})
