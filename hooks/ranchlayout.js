// The Ranch's layout, each player's laid out from a seed of their own: the meadow's zones, the
// forest, the rocks, the pond and the new biomes, each an oval clear of the barn, of the path down
// from it and of each other, growing with the kinds caught or as set by hand; the path's bend; and
// the zone a point of the meadow lies in, each zone's home, and its share of the band's row.
// ranchmeadow.js draws what stands on it, ranch.js the mons living there.

import { dexKey } from './dex.js'
import { SPRITES } from './frames.js'
import { S } from './state.js'
import { biomeOfKind, FRESH_BIOMES, terrainFrom, terrainNow } from './terrain.js'

export const widthOf = (name) => SPRITES[name].width
export const heightOf = (name) => SPRITES[name].height

// The meadow's zones, each home to the mons of its habitats: the forest, the rocks (cave,
// mountain, and rough terrain), the pond (waters-edge and sea), and the meadow in what they
// leave; the band's row of them has them left to right as order has it
const ZONES = [
  { key: 'forest', art: 'forest' },
  { key: 'rocks', art: 'mountain' },
  { key: 'pond', art: 'waters-edge' },
  { key: 'meadow', art: 'grassland' },
  { key: 'snow', art: 'snow' },
  { key: 'volcano', art: 'volcano' },
  { key: 'beach', art: 'sea' },
  { key: 'city', art: 'urban' },
]
const ROW_ORDER = ['forest', 'snow', 'meadow', 'city', 'beach', 'pond', 'volcano', 'rocks']
const zoneNamed = (key) => ZONES.find((z) => z.key === key)
// The zone a mon lives in, as hooks/terrain.js has its kind's biome, of the new ones those on the
// Ranch, and those of the pond and the beach the mons that may stand in their water
export const zoneOf = (name) => biomeOfKind(dexKey(name), freshOnRanch())

// Numbers from a seed, the same each time, so the meadow's zones and things stand where they stood
export const seeded = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
// A layout's seed as the save keeps it, a whole number play/ranch.js picks once for the player,
// FIRST_SEED for the ranch's first layout
export const FIRST_SEED = 0
export const seedOf = (value) => (Number.isInteger(value) && value >= FIRST_SEED && value < 2147483647 ? value : null)

// Each player's own ranch: the forest, the rocks, and the pond each an oval somewhere on the
// meadow, of a size of its own and bulging and dipping here and there, picked from the player's
// seed, clear of the barn and the path down from it and of each other, each given as shares of
// the meadow's width and height (its middle across and down, its half width and half height)
// and its bulges (how far out each of two goes round it, and where it starts); and how far the
// path from the barn bends aside on its way down, toward a bottom corner the ovals leave free,
// clear of them (`bend`, a share of the width at the bottom, 0 for none); the ranch's first layout for FIRST_SEED, or should no pick fit
const OVALS = ['forest', 'rocks', 'pond']
export const PATH_AT = 0.47
const PATH_CLEAR = 0.06
const LAYOUT_TRIES = 1000
const NO_BULGES = [0, 0, 0, 0]
const BEND_RANGE = [0.2, 0.4]
const BEND_CLEAR = 0.05
const FIRST_LAYOUT = {
  bend: 0,
  forest: { cx: 0.16, cy: 0.28, rx: 0.16, ry: 0.28, bulges: NO_BULGES },
  rocks: { cx: 0.84, cy: 0.25, rx: 0.16, ry: 0.25, bulges: NO_BULGES },
  pond: { cx: 0.81, cy: 0.79, rx: 0.19, ry: 0.21, bulges: NO_BULGES },
}
const widest = (oval) => 1 + oval.bulges[0] + oval.bulges[2]
const clearOf = (a, b) => ((a.cx - b.cx) / (a.rx * widest(a) + b.rx * widest(b))) ** 2 + ((a.cy - b.cy) / (a.ry * widest(a) + b.ry * widest(b))) ** 2 >= 1
const layouts = new Map()
export function layoutOf(seed = S.ranchSeed ?? 1) {
  if (layouts.has(seed)) return layouts.get(seed)
  const random = seeded(seed)
  let layout = FIRST_LAYOUT
  for (let tries = 0; seed !== FIRST_SEED && tries < LAYOUT_TRIES; tries++) {
    const pick = {}
    for (const key of OVALS) {
      const rx = 0.11 + random() * 0.07
      const ry = 0.15 + random() * 0.11
      const bulges = [0.06 + random() * 0.08, random() * 2 * Math.PI, 0.03 + random() * 0.05, random() * 2 * Math.PI]
      // The forest and the rocks may run off the meadow's edges; the pond's water stays whole on it
      const [mx, my] = key === 'pond' ? [rx + 0.02, ry + 0.06] : [rx * 0.5, ry * 0.5]
      pick[key] = { rx, ry, cx: mx + random() * (1 - 2 * mx), cy: my + random() * (1 - 2 * my), bulges }
    }
    const ovals = OVALS.map((key) => pick[key])
    if (ovals.every((o) => Math.abs(o.cx - PATH_AT) >= o.rx * widest(o) + PATH_CLEAR) && ovals.every((a, i) => ovals.slice(i + 1).every((b) => clearOf(a, b)))) {
      layout = { ...pick, bend: bendFor(pick, random) }
      break
    }
  }
  layouts.set(seed, layout)
  return layout
}
// Whether an oval keeps clear of the path, however it bends, and of each of others
const pathClear = (oval, bend) =>
  Math.abs(oval.cx - PATH_AT) >= oval.rx * widest(oval) + PATH_CLEAR && Array.from({ length: 51 }, (_, k) => k / 50).every((down) => reachOf(oval, pathAt(bend, down), down, 1, 1, BEND_CLEAR) >= 1)
// Clear of the others with room to spare, as summed radii alone fall a little short for ovals of
// different shapes
const ROOM_TO_SPARE = 1.08
const scaled = (oval, scale) => ({ ...oval, rx: oval.rx * scale, ry: oval.ry * scale })
const clearOfAll = (oval, others, bend) => pathClear(oval, bend) && others.every((other) => clearOf(scaled(oval, ROOM_TO_SPARE), other))
// Whether an oval keeps on the meadow as a zone of its kind does: the pond with its water whole on
// it, the beach a bay cut off by the meadow's bottom edge, its sea running off it, the rest no
// more than half off it
function onMeadow(oval, key) {
  if (key === 'beach') return oval.cx >= oval.rx * 0.6 && oval.cx <= 1 - oval.rx * 0.6 && oval.cy + oval.ry >= 1 && oval.cy <= 1
  // the pond's water, the inner part of it, whole on the meadow with a little to spare
  const [mx, my] = key === 'pond' ? [oval.rx * 0.7 + 0.01, oval.ry * 0.7 + 0.02] : [oval.rx * 0.5, oval.ry * 0.5]
  return oval.cx >= mx && oval.cx <= 1 - mx && oval.cy >= my && oval.cy <= 1 - my
}

// Where the new biomes stand on a player's ranch, picked from their seed once and for all, every
// one of them whether it has come or not, so one coming moves nothing: each an oval clear of the
// path, of the first three, and of the new ones before it, a smaller one tried should a size not
// fit, the beach, by the bottom edge alone, down to half its size; one none fits never comes to
// that ranch
const FRESH_SIZES = [1, 0.8, 0.65]
const FRESH_TRIES = 300
const placements = new Map()
function placedOf(seed) {
  if (placements.has(seed)) return placements.get(seed)
  const layout = layoutOf(seed)
  const random = seeded(((seed * 7 + 13) % 2147483646) + 1)
  const placed = {}
  for (const key of FRESH_BIOMES) {
    let spot = null
    for (const size of key === 'beach' ? [...FRESH_SIZES, 0.5] : FRESH_SIZES) {
      for (let tries = 0; !spot && tries < FRESH_TRIES; tries++) {
        // The beach wider, as the bottom edge cuts it in half
        const [rx, ry] = key === 'beach' ? [(0.11 + random() * 0.04) * size, (0.1 + random() * 0.04) * size] : [(0.08 + random() * 0.03) * size, (0.11 + random() * 0.05) * size]
        const bulges = [0.04 + random() * 0.06, random() * 2 * Math.PI, 0.02 + random() * 0.04, random() * 2 * Math.PI]
        // The beach's middle by the bottom edge, so a part of it lies past it
        const oval = { rx, ry, cx: random(), cy: key === 'beach' ? 1 - ry * (0.2 + random() * 0.5) : random(), bulges }
        if (onMeadow(oval, key) && clearOfAll(oval, [...OVALS.map((k) => layout[k]), ...Object.values(placed)], layout.bend)) spot = oval
      }
      if (spot) break
    }
    if (spot) placed[key] = spot
  }
  placements.set(seed, placed)
  return placed
}

// Every zone's oval as it starts on a player's ranch, the new biomes' places among them, come or not
export const startOvals = (seed) => ({ forest: layoutOf(seed).forest, rocks: layoutOf(seed).rocks, pond: layoutOf(seed).pond, ...placedOf(seed) })
// How far each zone may grow on a player's ranch, worked out once: up to HAND_STEPS, over the
// others as it may, the smaller on top where two meet, but still on the meadow as its kind keeps to
// it and clear of the path and the barn; by the Pokédex two steps at the most, as its kinds give
const STEP_GROWTH = 0.15
const HAND_STEPS = 4
const capsMade = new Map()
function growthCaps(seed) {
  if (capsMade.has(seed)) return capsMade.get(seed)
  const start = startOvals(seed)
  const caps = Object.fromEntries(Object.keys(start).map((key) => {
    for (let scale = 1 + STEP_GROWTH * HAND_STEPS; scale > 1.001; scale -= 0.01) {
      if (onMeadow(scaled(start[key], scale), key) && pathClear(scaled(start[key], scale), layoutOf(seed).bend)) return [key, scale]
    }
    return [key, 1]
  }))
  capsMade.set(seed, caps)
  return caps
}
// Every zone's oval as the terrain has it: each grown STEP_GROWTH for each of its steps, in place,
// as far as its room allows, over the others as it may; the new ones not on the Ranch left out;
// the smaller first, so where two meet the smaller is on top
export function grownOvals(seed, terrain) {
  const [start, caps] = [startOvals(seed), growthCaps(seed)]
  const ovals = Object.keys(start).filter((key) => OVALS.includes(key) || key in terrain).map((key) => [key, scaled(start[key], Math.min(caps[key], 1 + STEP_GROWTH * (terrain[key] ?? 0)))])
  return Object.fromEntries(ovals.sort(([, a], [, b]) => a.rx * a.ry - b.rx * b.ry))
}
// The zones' ovals on the player's ranch now, kept while the seed and the terrain stay as they are
let ovalsNow = { seed: null, terrain: null, ovals: null }
export function terrainOvals() {
  const [seed, terrain] = [S.ranchSeed ?? 1, terrainNow()]
  if (ovalsNow.seed !== seed || ovalsNow.terrain !== terrain) ovalsNow = { seed, terrain, ovals: grownOvals(seed, terrain) }
  return ovalsNow.ovals
}
// Whether a biome on the player's ranch is bigger with the kinds caught after than before, as one
// at the most its room allows grows no more
export function grewOnRanch(key, before, after) {
  const seed = S.ranchSeed ?? 1
  const [was, now] = [grownOvals(seed, terrainFrom(before, S.ranchHidden, S.ranchBiomes))[key], grownOvals(seed, terrainFrom(after, S.ranchHidden, S.ranchBiomes))[key]]
  return Boolean(now) && (!was || now.rx > was.rx + 1e-9)
}
export const freshOnRanch = () => FRESH_BIOMES.filter((key) => key in terrainOvals())
// The steps a zone's room on the player's ranch lets it grow with its size set by hand, HAND_STEPS
// at most, a step counted from half of it, the zone drawn no bigger than its room all the same
export const stepsRoom = (key) => Math.min(HAND_STEPS, Math.floor(((growthCaps(S.ranchSeed ?? 1)[key] ?? 1) - 1) / STEP_GROWTH + 0.5 + 1e-9))
// Whether a zone's room on the player's ranch lets it grow a step, so a choice of its size shows
export const roomToGrow = (key) => stepsRoom(key) >= 1
// The new biomes with a place on the player's ranch, come or not
export const freshPlaced = () => Object.keys(placedOf(S.ranchSeed ?? 1))

// The path's middle down the meadow, as a share of its width, a share of the way down: off the
// barn's door, bending aside ever more the further down
export const pathAt = (bend, down) => PATH_AT + bend * down * down
// A bend for the path toward a bottom corner, either side tried in a random order, so far that
// the path stays clear of every oval all the way down; none if neither side has room
function bendFor(ovals, random) {
  const far = BEND_RANGE[0] + random() * (BEND_RANGE[1] - BEND_RANGE[0])
  const sides = random() < 0.5 ? [-1, 1] : [1, -1]
  const clear = (bend) =>
    Array.from({ length: 51 }, (_, k) => k / 50).every((down) => OVALS.every((key) => reachOf(ovals[key], pathAt(bend, down), down, 1, 1, BEND_CLEAR) >= 1))
  return (sides.map((side) => side * far).find(clear) ?? 0)
}
// How far into an oval a point lies, below 1 inside it, for a meadow width by height, its edge
// out as far as its bulges take it that way round and so many pixels further; and the box about it
function reachOf(oval, x, y, width, height, grow = 0) {
  const [dx, dy] = [x - oval.cx * width, y - oval.cy * height]
  const [one, from, two, after] = oval.bulges
  const round = Math.atan2(dy / (oval.ry * height), dx / (oval.rx * width))
  const out = 1 + one * Math.sin(2 * round + from) + two * Math.sin(3 * round + after)
  return (dx / Math.max(0.001, oval.rx * width * out + grow)) ** 2 + (dy / Math.max(0.001, oval.ry * height * out + grow)) ** 2
}
export const ovalBox = (oval, width, height, grow) => ({
  left: Math.max(0, Math.round((oval.cx - oval.rx * widest(oval)) * width - grow)),
  right: Math.min(width, Math.round((oval.cx + oval.rx * widest(oval)) * width + grow)),
  top: Math.max(0, Math.round((oval.cy - oval.ry * widest(oval)) * height - grow)),
  base: Math.min(height, Math.round((oval.cy + oval.ry * widest(oval)) * height + grow)),
})
// The zone a point of the meadow lies in, its place given as shares of the width and height
// The zone of some ovals a point lies in, each looked at only near it, as the ground asks for
// every pixel near a border
export const zoneIn = (ovals, fx, fy) =>
  Object.keys(ovals).find((key) => {
    const [oval, out] = [ovals[key], widest(ovals[key])]
    return Math.abs(fx - oval.cx) < oval.rx * out && Math.abs(fy - oval.cy) < oval.ry * out && reachOf(oval, fx, fy, 1, 1) < 1
  }) ?? 'meadow'
export const zoneAt = (fx, fy) => zoneIn(terrainOvals(), fx, fy)
// How many pixels past its edges a zone reaches: its ground mixing with the next one's over a
// winding border, its things scattered a little into the next, its mons standing a little over it
export const SPILL = 14
// Whether a point of the meadow, in pixels, is a zone's or no more than SPILL pixels past its edges
// A zone's home stops where a smaller one lies on top of it
export function homeOf(zone, x, y, width, height) {
  const ovals = terrainOvals()
  if (zone !== 'meadow') {
    const own = ovals[zone]
    const under = Object.entries(ovals).some(([key, oval]) => key !== zone && oval.rx * oval.ry < own.rx * own.ry && reachOf(oval, x, y, width, height, -SPILL) <= 1)
    return !under && reachOf(own, x, y, width, height, SPILL) <= 1
  }
  return Object.values(ovals).every((oval) => reachOf(oval, x, y, width, height, -SPILL) > 1)
}
// How many pixels of the meadow a zone has,
// counted on a grid over the meadow, as the zones run off its edges, the counts kept while the
// zones stay as they are
const ZONE_GRID = 40
let sharesMade = { ovals: null, shares: null }
function zoneShares() {
  const ovals = terrainOvals()
  if (sharesMade.ovals === ovals) return sharesMade.shares
  const shares = {}
  for (let i = 0; i < ZONE_GRID; i++) {
    for (let j = 0; j < ZONE_GRID; j++) {
      const zone = zoneIn(ovals, (i + 0.5) / ZONE_GRID, (j + 0.5) / ZONE_GRID)
      shares[zone] = (shares[zone] ?? 0) + 1 / ZONE_GRID ** 2
    }
  }
  sharesMade = { ovals, shares }
  return shares
}
export const zonePixels = (zone, width, height) => (zoneShares()[zone] ?? 0) * width * height

// The zones of the mons out, as spans of the band's row, each as wide as its share of them:
// each edge rounded from the mons before it, so the spans fill the row and none runs past it
export function ranchZones(residents, width) {
  const counts = ROW_ORDER.map((key) => ({ zone: zoneNamed(key), n: residents.filter((r) => zoneOf(r.name) === key).length })).filter((c) => c.n > 0)
  const total = counts.reduce((sum, c) => sum + c.n, 0)
  let before = 0
  return counts.map((c) => {
    const x = Math.round((width * before) / total)
    before += c.n
    return { key: c.zone.key, art: c.zone.art, x, width: Math.round((width * before) / total) - x }
  })
}
