// The Ranch: a meadow seen from a little above, where mons of your box live a few at a time,
// taking turns. Each lives in the zone of its habitat, the forest, the rocks, the pond, or the
// meadow they leave, each player's laid out from a seed of their own, the zones blending at
// their edges, walking about it every which way to a spot of its own or over to another of them,
// standing about, now and then napping, and at night sleeping with the rest in front of the
// barn; one further back stands higher up and behind one nearer. A kind with a gag walks up to
// its nearest neighbor now and then and plays it there, as a team mon over plays it to your mon;
// now and then a berry drops and the mon nearest walks over and eats it. Every RANCH_TURN_MS one
// leaves for the barn and another of the box comes out in its place. Time on the ranch, a berry
// eaten, and a pet grow a mon's friendship; a berry eaten now and then turns up an item in the
// grass; and two that spend a while side by side, fond of you both, may find an Egg, as a Day
// Care pair does. The meadow has its things: a fence at the back and the sides, the barn at the
// back, whose door the mons go in and come out of, a path from it and trails off it, trees and
// bushes in the forest, flowers on the meadow, the pond's water with reeds and lilies, and
// boulders on the rocks; a mon behind a tree or a boulder stands hidden by it. The band, too
// short for the meadow, shows the same mons in a row. The ranch itself lives in this session
// alone, nothing of it saved but its layout's seed, and moves only while its tab is open or the
// band shows it; what it gives waits under events for play/ranch.js to save.

import { BERRIES, INKS, stamp } from './art.js'
import { boxOf } from './card.js'
import { TICK_MS } from './constants.js'
import { dexKey } from './dex.js'
import { SPRITES } from './frames.js'
import { habitatScenery } from './habitat-art.js'
import { stampsSvg } from './paint.js'
import { COLORS, frameAt, sleepingFrame } from './sprites.js'
import { S } from './state.js'
import { stepTrail, trailStamps } from './trail.js'
import { isFainted, isGone, isHealing } from './status.js'
import { teamVisit } from './scene.js'
import { gagOf, TEAM_STAY } from './teamgags.js'
import { isOpen } from './trainerlevel.js'
import { RANCH_POINTS, ranchLevel, ranchPerks } from './ranchlevel.js'
import { GYMS } from './gyms.js'
import { biomeOfKind, FRESH_BIOMES, terrainFrom, terrainNow } from './terrain.js'
import { favoriteBerryOf } from './records.js'

// The Ranch opens with the Box and RANCH_SPECIES species caught, a goal of its own past the Box;
// Cozy mode, with no goals to chase, and show-all open it with the Box
export const RANCH_SPECIES = 20
export const ranchOpen = () => isOpen('collection') && (S.cozy || (S.showAll && !S.trainerMode) || S.caughtCount >= RANCH_SPECIES)
// How often one takes its turn in the barn; how many live there at once is the ranch's level's
export const RANCH_TURN_MS = 10 * 60 * 1000
// The band's row of mons in pixels, the tallest mon's and room over it for a nap's z, and the
// least the tab's meadow is, as tall
export const RANCH_PIXELS = 40
// The meadow's size while only the band has shown it, the tab drawing it at its own
const FIRST_SIZE = { width: 200, height: 100 }
// A walk's pace, a pixel every few ticks, and how long a mon stands about, naps, or eats
const STEP_TICKS = 4
const STAND_TICKS = [200, 600]
const NAP_TICKS = [400, 800]
const NAP_ODDS = 1 / 6
const EAT_TICKS = 60
// How often a mon with a gag, done standing about, plays it, and how often one goes to stand by
// another of the ranch rather than at a spot of its own
const GAG_ODDS = 1 / 3
const SOCIAL_ODDS = 1 / 4
// How far apart the beds in front of the barn are, along each of their two rows
const BED_STEP = 20
// A minute in ticks: a berry drops by day so many of them apart as the ranch's level has it, the
// one before eaten first
export const BERRY_EVERY_TICKS = 1200
// How long the ranch is open for each mon on it to grow a point of friendship, the odds a berry
// eaten turns up an item, and how close and how often two mons standing side by side count a
// moment together, so many of them bringing an Egg
export const FRIEND_TICKS = 6000
export const BOND_TICKS = 1200
const BOND_REACH = 16
export const EGG_BONDS = 5
// The hours the ranch sleeps through, as the mon on show does
export const NIGHT = (hour) => hour >= 22 || hour < 6

const between = ([lo, hi], random) => Math.round(lo + random() * (hi - lo))
const widthOf = (name) => SPRITES[name].width
const heightOf = (name) => SPRITES[name].height
const apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
const theme = () => (S.ink === INKS.light ? 'light' : 'dark')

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
const seeded = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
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
const PATH_AT = 0.47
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
const startOvals = (seed) => ({ forest: layoutOf(seed).forest, rocks: layoutOf(seed).rocks, pond: layoutOf(seed).pond, ...placedOf(seed) })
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
function grownOvals(seed, terrain) {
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
// at most
export const stepsRoom = (key) => Math.min(HAND_STEPS, Math.floor(((growthCaps(S.ranchSeed ?? 1)[key] ?? 1) - 1) / STEP_GROWTH + 1e-9))
// Whether a zone's room on the player's ranch lets it grow past its start by half a step at
// least, so a choice of its size shows
export const roomToGrow = (key) => (growthCaps(S.ranchSeed ?? 1)[key] ?? 1) >= 1 + STEP_GROWTH / 2
// The new biomes with a place on the player's ranch, come or not
export const freshPlaced = () => Object.keys(placedOf(S.ranchSeed ?? 1))

// The path's middle down the meadow, as a share of its width, a share of the way down: off the
// barn's door, bending aside ever more the further down
const pathAt = (bend, down) => PATH_AT + bend * down * down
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
const ovalBox = (oval, width, height, grow) => ({
  left: Math.max(0, Math.round((oval.cx - oval.rx * widest(oval)) * width - grow)),
  right: Math.min(width, Math.round((oval.cx + oval.rx * widest(oval)) * width + grow)),
  top: Math.max(0, Math.round((oval.cy - oval.ry * widest(oval)) * height - grow)),
  base: Math.min(height, Math.round((oval.cy + oval.ry * widest(oval)) * height + grow)),
})
// The zone a point of the meadow lies in, its place given as shares of the width and height
// The zone of some ovals a point lies in, each looked at only near it, as the ground asks for
// every pixel near a border
const zoneIn = (ovals, fx, fy) =>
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
function homeOf(zone, x, y, width, height) {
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
const zonePixels = (zone, width, height) => (zoneShares()[zone] ?? 0) * width * height

// The zones of the mons out, as spans of the band's row, each as wide as its share of them
export function ranchZones(residents, width) {
  const counts = ROW_ORDER.map((key) => ({ zone: zoneNamed(key), n: residents.filter((r) => zoneOf(r.name) === key).length })).filter((c) => c.n > 0)
  const total = counts.reduce((sum, c) => sum + c.n, 0)
  let x = 0
  return counts.map((c, i) => {
    const w = i === counts.length - 1 ? width - x : Math.round((width * c.n) / total)
    const span = { key: c.zone.key, art: c.zone.art, x, width: w }
    x += w
    return span
  })
}

// A spot for a mon to walk to, its feet there: in its zone or up to SPILL pixels past its edges,
// the meadow's mons in front of the barn, where the whole mon shows, never on the barn nor, but
// for the pond's own, in the water; tried so many times at random, then one sure to do
const SPOT_TRIES = 60
export function spotFor(name, random) {
  const { width, height } = S.ranch
  const zone = zoneOf(name)
  const [w, h] = [widthOf(name), heightOf(name)]
  const barn = barnOf(width)
  const oval = zone === 'meadow' ? null : terrainOvals()[zone]
  const box = oval ? ovalBox(oval, width, height, SPILL) : { left: 0, right: width, top: 0, base: height }
  const x0 = Math.max(0, Math.round(box.left - w / 2))
  const x1 = Math.max(x0, Math.min(width - w, Math.round(box.right - w / 2)))
  const y0 = Math.min(height, Math.max(h, oval ? box.top : barn.base + 1))
  const y1 = Math.max(y0, box.base)
  for (let tries = 0; tries < SPOT_TRIES; tries++) {
    const spot = { x: x0 + Math.round(random() * (x1 - x0)), y: y0 + Math.round(random() * (y1 - y0)) }
    if (homeOf(zone, spot.x + w / 2, spot.y, width, height) && standable(name, spot)) return spot
  }
  const byDoor = { x: Math.max(0, barn.door - Math.round(w / 2)), y: Math.min(height, barn.base + 6) }
  if (!oval) return byDoor
  const middle = { x: Math.max(0, Math.min(width - w, Math.round(oval.cx * width - w / 2))), y: Math.min(height, Math.max(h, Math.round(oval.cy * height))) }
  return standable(name, middle) ? middle : byDoor
}
// Whether a mon may stand with its feet at a spot: never on the barn nor, but for the pond's own,
// in the water
export function standable(name, spot) {
  const { width, height } = S.ranch
  const barn = barnOf(width)
  const [w, zone] = [widthOf(name), zoneOf(name)]
  const onBarn = spot.y <= barn.base && spot.x < barn.right && spot.x + w > barn.left
  // A mon of the pond in the pond alone, one of the beach in the sea alone
  const dry = (x, y) => decorOf(width, height).waters.every((water) => water.zone === zone || water.into(x, y) > 1.1)
  return !onBarn && [0, w / 2, w].every((dx) => dry(spot.x + dx, spot.y))
}

// The mons of the box that may live on the ranch now: not the one on show nor a buddy, none
// fainted, healing, or gone; counted again once a second, or as the mon on show, the buddies, or
// the records are swapped, rather than for every frame
const CANDIDATES_TICKS = 20
let counted = { key: null, stats: null, names: [] }
export function ranchCandidates() {
  const buddies = S.buddies.map((b) => b.name)
  const key = Math.floor(S.tick / CANDIDATES_TICKS) + '|' + S.mon + '|' + buddies.join()
  if (counted.key === key && counted.stats === S.stats) return counted.names
  const names = boxOf({ stats: S.stats })
    .map((m) => m.name)
    .filter((name) => name !== S.mon && !buddies.includes(name) && SPRITES[name] && !isFainted(name) && !isHealing(name) && !isGone(name))
  counted = { key, stats: S.stats, names }
  return names
}

// The mon kept on the ranch, while its level lets one be kept
const keptNow = () => (S.ranchKept && ranchPerks().keep ? S.ranchKept : null)
// The mon that comes out next: the one kept there, else the one that came out longest ago, those
// never out yet first of all, mons alike in that in an order of the player's own seed rather than
// the box's, so the box's mons all get their turns and the tab can tell who's next
// A time ahead of the clock, as a clock set back leaves, is none: that one comes out soon
const lastOut = (name) => (S.ranchLastOut[name] > S.nowMs ? -Infinity : S.ranchLastOut[name] ?? -Infinity)
const tieOrder = (name) => idOf(name + ' ' + (S.ranchSeed ?? 1))
const longestOff = (pool) => [...pool].sort((a, b) => (lastOut(a) === lastOut(b) ? tieOrder(a) - tieOrder(b) : lastOut(a) < lastOut(b) ? -1 : 1))
export const nextOutOf = (pool) => (keptNow() && pool.includes(keptNow()) ? keptNow() : longestOff(pool)[0] ?? null)

// A mon come out onto the meadow: out of the barn's door, or at a spot of its own; its spot to
// walk to picked once it's among the others
function arrival(name, random, atDoor) {
  const at = atDoor ? doorFor(name) : spotFor(name, random)
  return { name, ...at, dir: 1, mood: 'walk', target: null, until: 0, since: S.tick }
}
// One of the box come out, the time kept, for the turns to go round fairly, and saved for every
// session, so one out as a session ends counts as just out in the next
function comeOut(ranch, name, random, atDoor) {
  S.ranchLastOut = { ...S.ranchLastOut, [name]: S.nowMs }
  ranch.events.push({ kind: 'out', name, at: S.nowMs })
  return arrival(name, random, atDoor)
}
// Where a mon stands to go in or come out of the barn: its middle at the door, its feet on the
// threshold
function doorFor(name) {
  const barn = barnOf(S.ranch.width)
  return { x: barn.door - Math.round(widthOf(name) / 2), y: barn.base + 1 }
}

// A meadow drawn at a new size takes its mons and its berry along, each where it was in it,
// but for those by the barn
function resized(ranch, width, height) {
  const sx = width / ranch.width
  const sy = height / ranch.height
  const moved = (p) => (p ? { ...p, x: Math.round(p.x * sx), y: Math.round(p.y * sy) } : p)
  for (const r of ranch.residents) Object.assign(r, { x: Math.round(r.x * sx), y: Math.round(r.y * sy), target: moved(r.target), trail: [], trailX: null })
  ranch.berry = moved(ranch.berry)
  Object.assign(ranch, { width, height })
  // The barn stays as big as it was, so one going in heads for its door anew, and one in bed for
  // its bed
  // A mon the new size put on the barn, in the water, or past an edge stands where it may
  for (const r of ranch.residents) {
    if (r.mood === 'leave') r.target = doorFor(r.name)
    else if (r.toBed) Object.assign(r, { mood: 'walk', target: bedFor(r) })
    else {
      if (r.x < 0 || r.x > width - widthOf(r.name) || r.y > height || !standable(r.name, r)) Object.assign(r, spotFor(r.name, Math.random))
      // Nor heads for a spot the new size put on the barn or in the water, a berry or a gag let go
      if (r.target && !standable(r.name, r.target)) Object.assign(r, { berry: false, gagNext: false, target: spotFor(r.name, Math.random) })
    }
  }
}

// The ranch as it stands now, filled and turned over as its time has come, for a meadow width
// by height pixels, the size it last had, or the first one, unless given; started anew when the
// session has none
export function ranchNow(now, size = S.ranch ?? FIRST_SIZE, random = Math.random) {
  const { width, height } = size
  const candidates = ranchCandidates()
  if (!S.ranch) S.ranch = { residents: [], turnedAt: now, width, height, berry: null, events: [], bonds: {} }
  const ranch = S.ranch
  if (ranch.width !== width || ranch.height !== height) resized(ranch, width, height)
  // The terrain changed, as a catch brings or grows a biome or one is turned off: each mon out heads
  // for its zone anew, a berry or a gag it was on its way to let go, one standing where it may no
  // more moved there at once; the barn grown, one now standing on it is moved off
  const ground = JSON.stringify(terrainNow())
  const barnBase = barnOf(width).base
  if (ranch.ground !== undefined && ranch.ground !== ground) {
    for (const r of ranch.residents) {
      if (r.mood === 'leave' || r.toBed) continue
      if (!standable(r.name, r)) Object.assign(r, spotFor(r.name, random))
      Object.assign(r, { mood: 'walk', berry: false, gagNext: false, target: spotFor(r.name, random) })
    }
  } else if (ranch.barnBase !== undefined && ranch.barnBase !== barnBase) {
    for (const r of ranch.residents) if (!r.toBed && r.mood !== 'leave' && !standable(r.name, r)) Object.assign(r, spotFor(r.name, random))
  }
  Object.assign(ranch, { ground, barnBase })
  // One gone from the box, or put on show or out as a buddy, leaves at once
  ranch.residents = ranch.residents.filter((r) => candidates.includes(r.name))
  const free = () => candidates.filter((name) => !ranch.residents.some((r) => r.name === name))
  const { seats } = ranchPerks()
  while (ranch.residents.length < Math.min(seats, candidates.length)) {
    ranch.residents.push(comeOut(ranch, nextOutOf(free()), random, ranch.residents.length > 0 && now !== ranch.turnedAt))
  }
  for (const r of ranch.residents) if (r.target === null) r.target = spotFor(r.name, random)
  const leaving = ranch.residents.some((r) => r.mood === 'leave')
  // More out than the ranch has room for goes in, the one out longest first, none in its place;
  // its turn come, the one out longest heads for the barn's door, one more of the box coming out.
  // The mon kept there never takes its turn, and is the next out while it isn't.
  const kept = keptNow()
  const keptOut = kept && candidates.includes(kept) && !ranch.residents.some((r) => r.name === kept)
  // At night, all asleep, no turns are taken
  const night = NIGHT(new Date(S.nowMs).getHours())
  const turn = !night && now - ranch.turnedAt >= RANCH_TURN_MS && (free().length > 0 || keptOut)
  if (!leaving && (ranch.residents.length > seats || turn)) {
    const goes = ranch.residents.filter((r) => r.name !== kept)
    if (goes.length > 0) {
      if (turn) ranch.turnedAt = now
      const longest = goes.reduce((a, b) => (a.since <= b.since ? a : b))
      Object.assign(longest, { mood: 'leave', berry: false, target: doorFor(longest.name) })
    }
  }
  return ranch
}

// By day, a berry now and then, at a spot of the meadow in front of the barn, the pond's water
// well inside the pond's zone; tried so many times at random, then just off the path
const BERRY_TRIES = 30
// How far either side of a berry stays dry, so the mon that eats it, its feet about it, does too
const BERRY_DRY = 12
function dropBerry(ranch, random) {
  const { width, height } = ranch
  const across = BERRIES[0].rows[0].length
  const barn = barnOf(width)
  const kind = Math.floor(random() * BERRIES.length)
  for (let tries = 0; tries < BERRY_TRIES; tries++) {
    const x = Math.round(random() * (width - across))
    const y = barn.base + 1 + Math.round(random() * (height - barn.base - 1))
    if (zoneAt((x + across / 2) / width, y / height) === 'meadow' && [-BERRY_DRY, 0, BERRY_DRY].every((dx) => decorOf(width, height).inPond(x + across / 2 + dx, y) > 1.2)) {
      ranch.berry = { x, y, kind }
      return
    }
  }
  ranch.berry = { x: Math.min(width - across, barn.door + 8), y: Math.min(height, barn.base + 6), kind }
}
// The mon nearest a berry left lying that is up and about walks over to eat it, one going for it
// at a time
function sendToBerry(ranch) {
  const up = ranch.residents.filter((r) => (r.mood === 'walk' || r.mood === 'stand') && !r.toBed)
  if (up.length === 0 || ranch.residents.some((r) => r.berry)) return
  const feet = (r) => ({ x: r.x + widthOf(r.name) / 2, y: r.y })
  const eater = up.reduce((a, b) => (apart(feet(a), ranch.berry) <= apart(feet(b), ranch.berry) ? a : b))
  const x = Math.max(0, Math.min(ranch.width - widthOf(eater.name), Math.round(ranch.berry.x + 3 - widthOf(eater.name) / 2)))
  Object.assign(eater, { mood: 'walk', berry: true, gagNext: false, target: { x, y: ranch.berry.y } })
}

// The two mons up and about that stand closest, within BOND_REACH, count a moment together, and
// EGG_BONDS of them ask for an Egg, as play/ranch.js decides whether it comes
function countBond(ranch) {
  const up = ranch.residents.filter((r) => r.mood === 'stand' || r.mood === 'eat' || r.mood === 'gag')
  let best = null
  // How far apart two stand: the gap between them across, and their depths' down
  const gap = (a, b) => Math.hypot(Math.max(0, a.x - b.x - widthOf(b.name), b.x - a.x - widthOf(a.name)), a.y - b.y)
  for (const a of up) for (const b of up) if (a.name < b.name && gap(a, b) <= BOND_REACH && (!best || gap(a, b) < best.gap)) best = { pair: [a.name, b.name], gap: gap(a, b) }
  if (!best) return
  const key = best.pair.join('+')
  ranch.bonds[key] = (ranch.bonds[key] ?? 0) + 1
  if (ranch.bonds[key] < EGG_BONDS) return
  ranch.bonds[key] = 0
  ranch.events.push({ kind: 'egg', pair: best.pair })
}

// Another of the ranch, not on its way to the barn: the nearest to a mon, or one at random
const othersOf = (r) => S.ranch.residents.filter((o) => o !== r && o.mood !== 'leave')
function nearestOther(r) {
  const others = othersOf(r)
  return others.length === 0 ? null : others.reduce((a, b) => (apart(a, r) <= apart(b, r) ? a : b))
}
function otherAt(r, random) {
  const others = othersOf(r)
  return others.length === 0 ? null : others[Math.floor(random() * others.length)]
}
// Where a mon stands beside another, at the same depth: on its left, as a gag is played to the
// right, or on its right
const besideLeft = (r, other) => ({ x: Math.max(0, other.x - widthOf(r.name) - 2), y: other.y })
const besideRight = (r, other) => ({ x: Math.min(S.ranch.width - widthOf(r.name), other.x + widthOf(other.name) + 2), y: other.y })

// A mon's bed for the night in front of the barn, the beds side by side in two rows, the back
// row's between the front's: the first one no other has taken, its own till morning, so one come
// out of the barn at night lies down where the one gone in lay; where the whole mon shows
function bedFor(r) {
  const { width, height, residents } = S.ranch
  const barn = barnOf(width)
  const taken = residents.filter((o) => o !== r && o.toBed).map((o) => o.bed)
  r.bed = Array.from({ length: residents.length }, (_, k) => k).find((k) => !taken.includes(k)) ?? 0
  const x = barn.door - Math.round((Math.ceil(ranchPerks().seats / 2) * BED_STEP) / 2) + Math.floor(r.bed / 2) * BED_STEP + (r.bed % 2) * (BED_STEP / 2)
  const most = width - widthOf(r.name)
  const bed = { x: Math.max(0, Math.min(most, x)), y: Math.min(height, Math.max(heightOf(r.name), barn.base + 8 + (r.bed % 2) * 10)) }
  // A bed the pond reaches moved along its row to the nearest dry ground
  for (let step = 0; step <= most; step++) {
    for (const x of [bed.x - step, bed.x + step]) if (x >= 0 && x <= most && standable(r.name, { x, y: bed.y })) return { x, y: bed.y }
  }
  return bed
}

// One tick of the ranch: each mon walks on, any way, stands, naps, eats, or sleeps through the
// night; one that went into the barn gives way to another of the box coming out of its door.
// Without rewards, as on the band alone, it gives nothing: no friendship, finds, nor moments
// together.
export function stepRanch(hour, random = Math.random, rewards = true) {
  const ranch = S.ranch
  if (!ranch) return
  const night = NIGHT(hour)
  // The moments together counted before a berry drops, which sends one of a pair off to it
  if (rewards && !night && S.tick % BOND_TICKS === 0) countBond(ranch)
  const perks = ranchPerks()
  if (!night && !ranch.berry && S.tick % (BERRY_EVERY_TICKS * perks.berryMinutes) === 0) {
    dropBerry(ranch, random)
    // When it dropped, so its points are claimed by that, each berry's once
    if (ranch.berry) ranch.berry.at = S.nowMs
  }
  if (!night && ranch.berry) sendToBerry(ranch)
  const out = ranch.residents.filter((r) => r.mood !== 'leave')
  if (rewards && !night && S.tick % FRIEND_TICKS === 0 && out.length > 0) ranch.events.push({ kind: 'friend', names: out.map((r) => r.name), amount: 1, time: true })
  for (const r of [...ranch.residents]) {
    if (r.target === null) r.target = spotFor(r.name, random)
    // Night come, each but one going in heads for its bed; day come, one still on its way there
    // goes about its day instead
    if (night && !r.toBed && r.mood !== 'leave') Object.assign(r, { mood: 'walk', target: bedFor(r), toBed: true, berry: false, gagNext: false })
    if (!night && r.toBed && r.mood === 'walk') Object.assign(r, { target: spotFor(r.name, random), toBed: false })
    if (r.mood === 'leave' || r.mood === 'walk') {
      if (S.tick % STEP_TICKS !== 0) continue
      if (r.x !== r.target.x || r.y !== r.target.y) {
        const dx = Math.sign(r.target.x - r.x)
        if (dx !== 0) r.dir = dx
        r.x += dx
        r.y += Math.sign(r.target.y - r.y)
        continue
      }
      if (r.mood === 'leave') {
        const pool = ranchCandidates().filter((name) => !ranch.residents.some((o) => o.name === name))
        const at = ranch.residents.indexOf(r)
        // Another comes out in its place while the ranch has room for it
        if (pool.length > 0 && ranch.residents.length <= ranchPerks().seats) ranch.residents[at] = comeOut(ranch, nextOutOf(pool), random, true)
        else ranch.residents.splice(at, 1)
        continue
      }
      // At the berry it eats it, glad of it
      if (r.berry && ranch.berry) {
        Object.assign(r, { mood: 'eat', berry: false, until: S.tick + EAT_TICKS, heartUntil: S.tick + EAT_TICKS })
        // A mon's favorite berry, once the bush has grown, twice as dear
        const loved = perks.berryFriendship > 1 && BERRIES[ranch.berry.kind].name === favoriteBerryOf(r.name)
        const dropped = ranch.berry.at ?? S.nowMs
        ranch.berry = null
        if (rewards) ranch.events.push({ kind: 'friend', names: [r.name], amount: perks.berryFriendship * (loved ? 2 : 1) }, { kind: 'points', amount: RANCH_POINTS.berry, berry: true, at: dropped })
        if (rewards && random() < perks.findOdds) ranch.events.push({ kind: 'find', name: r.name })
        continue
      }
      // At its bed it sleeps till morning; beside the mon it came to, it plays its gag
      if (r.toBed) {
        Object.assign(r, { mood: 'nap', until: S.tick + between(NAP_TICKS, random) })
        continue
      }
      if (r.gagNext) {
        Object.assign(r, { mood: 'gag', gagNext: false, gagStart: S.tick, until: S.tick + TEAM_STAY })
        continue
      }
      const nap = random() < NAP_ODDS
      Object.assign(r, { mood: nap ? 'nap' : 'stand', berry: false, until: S.tick + between(nap ? NAP_TICKS : STAND_TICKS, random) })
      continue
    }
    if (S.tick < r.until || (night && r.mood === 'nap')) continue
    // Up in the morning, one with a gag now and then walks up to its nearest neighbor to play
    // it; another goes to stand by one of the others, or at a spot of its own
    r.toBed = false
    const near = r.mood === 'stand' && gagOf(r.name) ? nearestOther(r) : null
    // Never beside one standing where this one may not, as a pond mon in the water
    if (near && random() < GAG_ODDS && standable(r.name, besideLeft(r, near))) {
      Object.assign(r, { mood: 'walk', gagNext: true, target: besideLeft(r, near) })
      continue
    }
    const friend = random() < SOCIAL_ODDS ? otherAt(r, random) : null
    const by = friend && besideRight(r, friend)
    Object.assign(r, { mood: 'walk', target: by && standable(r.name, by) ? by : spotFor(r.name, random) })
  }
  // A mighty mon's trail behind it on the grass
  for (const r of ranch.residents) stepTrail(r, r.name, Math.round(r.x), r.y, r.dir < 0)
}

// What a mon looks like this frame: walking, its walk turned the way it goes; standing, or
// eating with a hop; or asleep, its eyes shut
const mirrored = (rows) => rows.map((row) => [...row].reverse().join(''))
const bottomGap = (rows) => {
  let gap = 0
  for (let y = rows.length - 1; y >= 0 && !/[^.]/.test(rows[y]); y--) gap++
  return gap
}
const variantOf = (name) => (S.stats[name]?.variant === 'shiny' ? 'shiny' : 'default')
function residentRows(r) {
  const variant = variantOf(r.name)
  const sheet = SPRITES[r.name].variants[variant]
  if (r.mood === 'nap') return { rows: sleepingFrame(r.name, 'idle', variant), variant }
  const elapsed = (S.tick - r.since) * TICK_MS
  if (r.mood === 'walk' || r.mood === 'leave') {
    const rows = frameAt(sheet.walk, elapsed)
    return { rows: r.dir < 0 ? mirrored(rows) : rows, variant }
  }
  return { rows: frameAt(sheet.idle, elapsed), variant }
}

// A nap's z over a sleeper's head, and a heart over a mon petted or fed
const ZED = ['zzz', '..z', '.z.', 'zzz']
const ZED_COLORS = { dark: 0xc8d0e0, light: 0x6a7a9a }
const HEART = ['h.h', 'hhh', '.h.']
const HEART_COLORS = { dark: 0xff5f9e, light: 0xd8306e }

// A mon's stamps with its feet at ground on column x: its frame, a gag's, a nap's z, a heart; a
// gag played to target, as scene.js plays a team mon's to your mon. Nothing for one a gag hides.
function residentStamps(r, x, ground, target) {
  let { rows, variant } = residentRows(r)
  let colors = COLORS[r.name][variant]
  let lift = r.mood === 'eat' && S.tick % 8 < 4 ? 1 : 0
  const stamps = []
  if (r.mood === 'gag' && target) {
    const gag = teamVisit({ mon: r.name, variant, stop: x, gag: gagOf(r.name) }, ground / 2, S.tick - r.gagStart, target)
    stamps.push(...gag.stamps)
    if (gag.hidden || (gag.fade ?? 0) > 0.5) return stamps
    x += gag.dx ?? 0
    lift += (gag.rise ?? 0) + (gag.hop ? 2 : 0)
    if (gag.asMon) {
      rows = SPRITES[gag.asMon].variants[variantOf(gag.asMon)].idle[0].rows
      colors = COLORS[gag.asMon][variantOf(gag.asMon)]
    }
  }
  const top = ground - rows.length + bottomGap(rows) - lift
  stamps.push(stamp(x, top, rows, colors))
  if (r.mood === 'nap') stamps.push(stamp(x + rows[0].length - 2, Math.max(0, top - 5 - (Math.floor(S.tick / 20) % 3)), ZED, { z: ZED_COLORS[theme()] }))
  if (r.heartUntil > S.tick) stamps.push(stamp(x + Math.floor(rows[0].length / 2) - 1, Math.max(0, top - 4), HEART, { h: HEART_COLORS[theme()] }))
  return stamps
}
const berryStamp = (berry, ground) => stamp(berry.x, ground - BERRIES[berry.kind].rows.length, BERRIES[berry.kind].rows, BERRIES[berry.kind].colors)

// The barn grows with the ranch's level: a barn, a bigger one with a hayloft door from Lv. 4, a
// silo beside it from Lv. 7, and a weathervane on its roof at Lv. 10
const BARN_STAGES = [
  { from: 1, wide: 26, roof: 4, wall: 9 },
  { from: 4, wide: 32, roof: 6, wall: 11, loft: true },
  { from: 7, wide: 32, roof: 6, wall: 11, loft: true, silo: true },
  { from: 10, wide: 32, roof: 6, wall: 11, loft: true, silo: true, vane: true },
]
const barnStage = () => BARN_STAGES.findLast((stage) => stage.from <= ranchLevel())
const BARN_DOOR = ['WDDDDW', 'WDWWDW', 'WDDDDW', 'WDWWDW', 'WDDDDW']
// A badge case either side of the door, its slots a to d the badges in the gyms' order, four a
// case: a badge won in its color, one still to win an empty slot
const BADGE_CASE = ['qqqqqqq', 'qaaqbbq', 'qaaqbbq', 'qqqqqqq', 'qccqddq', 'qccqddq', 'qqqqqqq']
const SILO_WIDE = 6
const VANE = ['.yyyy', '..p..']
// The barn's top, a weathervane over it in the rows above, so its base stays put. The meadow is
// laid out from LAYOUT_BASE, the old barn's base, and keeps clear of the room the barn grown
// biggest takes from the start, so a barn growing moves none of the paths and things on it.
const BARN_TOP = 2
const LAYOUT_BASE = 14
const BARN_ROOM = { wide: BARN_STAGES.at(-1).wide + SILO_WIDE, base: BARN_TOP + BARN_STAGES.at(-1).roof + BARN_STAGES.at(-1).wall }
const put = (row, at, text) => row.slice(0, at) + text + row.slice(at + text.length)
// The barn of a stage as pixel rows, badges the eight won or not for its cases, or null for its
// windows instead, as Cozy mode, with no gyms, has it
function barnRows({ wide, roof, wall, loft, silo, vane }, badges) {
  const centered = (inner) => '.'.repeat((wide - inner.length) / 2) + inner + '.'.repeat((wide - inner.length) / 2)
  const rows = []
  for (let i = 0; i < roof; i++) {
    const across = Math.round((wide * (i + 1)) / roof)
    rows.push(centered('o'.repeat(across + ((wide - across) % 2))))
  }
  // The hayloft's door in the gable
  if (loft) for (const y of [roof - 3, roof - 2]) rows[y] = put(rows[y], wide / 2 - 1, 'DD')
  const doorAt = (wide - BARN_DOOR[0].length) / 2
  const side = doorAt - 1
  const sides = [1 + Math.floor((side - BADGE_CASE[0].length) / 2), doorAt + BARN_DOOR[0].length + Math.floor((side - BADGE_CASE[0].length) / 2)]
  for (let y = 0; y < wall; y++) {
    let row = '.' + 'R'.repeat(wide - 2) + '.'
    const up = wall - 1 - y
    if (up < BARN_DOOR.length) row = put(row, doorAt, BARN_DOOR[BARN_DOOR.length - 1 - up])
    else if (up === BARN_DOOR.length) row = put(row, doorAt + 1, 'WWWW')
    if (badges && y >= 1 && y <= BADGE_CASE.length) {
      sides.forEach((at, k) => {
        const slots = BADGE_CASE[y - 1].replace(/[abcd]/g, (slot) => {
          const n = k * 4 + 'abcd'.indexOf(slot)
          return badges[n] ? String(n + 1) : 'z'
        })
        row = put(row, at, slots)
      })
    } else if (!badges && (y === 1 || y === 2)) for (const at of sides) row = put(row, at + 2, 'WW')
    rows.push(row)
  }
  const withSilo = silo
    ? rows.map((row, y) => row + (y === 0 ? '.oooo.' : y === 1 ? 'o'.repeat(SILO_WIDE) : (y % 3 === 0 ? 'K' : 'k').repeat(SILO_WIDE)))
    : rows
  if (!vane) return withSilo
  const across = withSilo[0].length
  const lead = Math.floor((wide - VANE[0].length) / 2)
  return [...VANE.map((line) => ('.'.repeat(lead) + line).padEnd(across, '.')), ...withSilo]
}

// The badges' colors in their cases, the gyms' order, and an empty slot's
const BADGE_INKS = {
  1: 0x9a9aa6, 2: 0x4a90e0, 3: 0xf0b020, 4: 0xa070d8, 5: 0xe070b0, 6: 0xd8c040, 7: 0xe04030, 8: 0x50a050,
}
const EMPTY_SLOT = { dark: 0x2a2228, light: 0x5a4636 }

// Which of the things the ranch earned are put away, under ranchHidden, the grown berry bush by
// the young one's name, the badge cases as 'badges' and the statues as 'statues'
const extraOf = (decor) => (decor === 'bigBush' ? 'bush' : decor)
const hidden = (extra) => S.ranchHidden.includes(extra)
// The badge cases on the barn, once the gyms are open, but in Cozy mode, which has none
const casesEarned = () => !S.cozy && isOpen('gyms')
// The Hall of Fame's statues: the mons that won the first one's battles, or, as Extras sets, the
// whole team of the first one that kept it (entries from before 0.91 have none, so its winners);
// only names of mons that can be drawn, a list with none falling back to the winners
const drawable = (names) => [...new Set(Array.isArray(names) ? names : [])].filter((name) => typeof name === 'string' && Object.hasOwn(SPRITES, name))
const partyEntry = () => S.league?.fame?.find((entry) => drawable(entry.party).length > 0) ?? null
export const fameParty = () => (partyEntry() ? drawable(partyEntry().party) : null)
// The entry the statues stand for, its day on their card
export const fameEntry = () => (S.ranchStatueTeam && partyEntry()) || S.league?.fame?.[0] || null
export const fameTeam = () => (S.cozy ? [] : drawable(fameEntry() === partyEntry() && S.ranchStatueTeam ? fameEntry()?.party : fameEntry()?.team))
// Every extra earned, each once, as the tab lists them to show or put away
export const earnedExtras = () => [...new Set(ranchPerks().decor.map(extraOf)), ...(casesEarned() ? ['badges'] : []), ...(fameTeam().length > 0 ? ['statues'] : [])]
const shownDecor = () => ranchPerks().decor.filter((decor) => !hidden(extraOf(decor)))
const shownBadges = () => (casesEarned() && !hidden('badges') ? GYMS.map((gym) => Boolean(S.gyms[gym.key])) : null)
const shownTeam = () => (hidden('statues') ? [] : fameTeam())
// All that changes what stands on the meadow, for the layers made once per look
const meadowLook = (terrain = terrainNow()) => [barnStage().from, shownBadges()?.map(Number).join('') ?? '-', shownDecor().join(), shownTeam().join(), JSON.stringify(terrain)].join('|')

// The meadow's things, in pixel art: a tree and a bush, flowers and tufts, reeds and lilies, a
// boulder and a pebble
const TREE = [
  '....ttt....',
  '..ttttttt..',
  '.ttTtttttt.',
  'ttttttTtttt',
  'tTttttttttt',
  'ttttTtttTtt',
  '.tttttttTt.',
  '..ttttttt..',
  '....bbb....',
  '....bbb....',
  '....bbb....',
]
const BUSH = ['..ttt..', '.ttTtt.', 'ttttttt', '.tTttt.']
const TUFT = ['g.g', '.g.']
const FLOWERS = [['.f.', 'fyf', '.g.'], ['.y.', 'yfy', '.g.']]
const REED = ['r..', 'r.r', 'r.r', 'rrr']
const LILY = ['.vv.', 'vvvv']
const BOULDER = ['..kkkk..', '.kkkkkk.', 'kkKkkkkk', 'kkkkkKkk', '.KKKKKK.']
const PEBBLE = ['.k', 'kK']
// What the ranch's levels bring to its meadow: a flower bed, a bench, a berry bush and the bush
// grown, a well, a beehive on its post, a scarecrow, and a windmill
const FLOWER_BED = ['.f..y..f.', 'fyf.fyf.y', '.g.g.g.g.', 'ddddddddd']
const BENCH = ['pppppppp', 'qqqqqqqq', '.q....q.', '.q....q.']
const BERRY_BUSH = ['..ttt..', '.tuTut.', 'tutttut', '.tTuTt.', '..b.b..']
const BIG_BUSH = ['...ttt...', '.ttuttut.', 'tutTtutut', 'ttutuTutt', '.tutttut.', '...b.b...']
const WELL = ['.oooooo.', 'oooooooo', '.p....p.', '.p....p.', '.p.ww.p.', 'kKkkkKkk', 'kkKkkkKk', '.kkkkkk.']
const BEEHIVE = ['..yyy..', '.yoyoy.', 'yyyyyyy', 'yoyoyoy', '.yyyyy.', '...p...', '...p...', '...p...']
const SCARECROW = ['...ooo...', '..ooooo..', 'ooooooooo', '...yWy...', '...yyy...', 'pRRRRRRRp', 'p.RRRRR.p', '...RRR...', '...p.p...', '...p.p...', '...p.p...', '...p.p...']
const WINDMILL = [
  'W.........W',
  '.W.......W.',
  '..W.....W..',
  '...WoooW...',
  '....oDo....',
  '...WoooW...',
  '..W.ppp.W..',
  '.W..ppp..W.',
  'W..ppppp..W',
  '...ppppp...',
  '...ppqpp...',
  '..pppqppp..',
  '..ppqqqpp..',
  '..ppqDqpp..',
  '..ppqDqpp..',
]
// Each by the name its level gives it, and whether a mon behind it stands hidden by it
const LEVEL_DECOR = {
  flowers: { art: FLOWER_BED, tall: false },
  bench: { art: BENCH, tall: false },
  bush: { art: BERRY_BUSH, tall: false },
  bigBush: { art: BIG_BUSH, tall: false },
  well: { art: WELL, tall: true },
  hive: { art: BEEHIVE, tall: true },
  scarecrow: { art: SCARECROW, tall: true },
  windmill: { art: WINDMILL, tall: true },
}
// The new biomes' things: snowy pines, a snowman, and ice on the snow; lava rocks, cracks of lava,
// and steam on the volcano; houses, lampposts, and paving stones in the city; palms and shells on
// the beach
const SNOW_PINE = ['....n....', '...nnn...', '..ntttn..', '...ttt...', '.nttttnn.', '..ttttt..', 'nttttttnn', '....b....', '....b....']
const SNOWMAN = ['..D..', '.DDD.', '.nnn.', '.nLn.', 'nnnnn', 'nnnnn', '.nnn.']
const ICE = ['.iiii.', 'iiIiii', '.iiii.']
const LAVA_ROCK = ['..XXX..', '.XXLXX.', 'XXXXLXX', 'XLXXXXX', '.XXXXX.']
const LAVA = ['LL.L', '.LLL', 'L.LL']
const STEAM = ['.W.', 'W.W', '.W.']
const HOUSE = ['..RRRR..', '.RRRRRR.', 'RRRRRRRR', '.hhhhhh.', '.hYhhDh.', '.hhhhDh.']
const LAMP = ['YYY', '.c.', '.c.', '.c.', '.c.', 'ccc']
const PALM = ['.aa.aa.', 'aaaaaaa', 'a.aba.a', '...b...', '...b...', '..b....', '..b....']
const SHELL = ['.HH.', 'HHHH']
const PAVE = ['hh.', '.hh']
// Each new biome's things, how many of the zone's pixels to one, and whether a mon behind it
// stands hidden by it
const BIOME_DECOR = {
  snow: [{ art: SNOW_PINE, per: 600, high: true }, { art: SNOWMAN, per: 4000, high: true }, { art: ICE, per: 500 }],
  volcano: [{ art: LAVA_ROCK, per: 600, high: true }, { art: LAVA, per: 350 }, { art: STEAM, per: 900 }],
  city: [{ art: HOUSE, per: 1800, high: true }, { art: LAMP, per: 900, high: true }, { art: PAVE, per: 140 }],
  beach: [{ art: PALM, per: 900, high: true }, { art: SHELL, per: 300 }],
}
// Their colors by the theme, muted as the ground is
const DECOR_INKS = {
  dark: {
    t: 0x2f6a3a, T: 0x24522c, b: 0x5a3e28, g: 0x4a8a50, f: 0xc06a8a, y: 0xd8b84a, w: 0x2a5a8e, l: 0x4a7ab0, s: 0x6a5e42, r: 0x6a8a3a,
    v: 0x3a7a46, k: 0x6a6a76, K: 0x4a4a56, p: 0x7a5a3a, q: 0x6a4a2e, d: 0x6a5a42, e: 0x54483a, u: 0x4a63d8, R: 0x9a3a32, W: 0xd8d0c0, D: 0x4a2a1e, o: 0x5a3a2a,
    n: 0xc8d0dc, i: 0x6a9ac0, I: 0xb8d4ea, L: 0xd8602a, X: 0x2a2020, Y: 0xd8c060, c: 0x6a6a76, h: 0xb8a888, a: 0x3a8a4a, H: 0xd08a9a,
    j: 0x8e8e9a, J: 0x58586a, Z: 0x2e2e3a,
  },
  light: {
    t: 0x6aaa70, T: 0x4a8a52, b: 0x8a6a48, g: 0x7ab880, f: 0xe08aa8, y: 0xd8a428, w: 0x7aaee0, l: 0xd8ecfc, s: 0xd8c8a0, r: 0x8aa868,
    v: 0x6aa878, k: 0xa8a8b0, K: 0x88888f, p: 0xa8845a, q: 0x94704a, d: 0xb89c6c, e: 0xc8b690, u: 0x2c3f9e, R: 0xc85a4a, W: 0xf8f4ec, D: 0x7a4a32, o: 0x8a5a3a,
    n: 0xffffff, i: 0x8ab8e0, I: 0xe0f0fc, L: 0xe8702a, X: 0x5a4a46, Y: 0xf0d870, c: 0x8a8a94, h: 0xe8dcc0, a: 0x5aaa6a, H: 0xe8a0b0,
    j: 0xc8c8d0, J: 0x909098, Z: 0x55555f,
  },
}
// A mon of the team that first entered the Hall of Fame as a statue: its first idle frame at half
// its size in stone, its outline darker, on a plinth of its own; inside, its colors as stone, light,
// mid, or shadowed by how bright they are, its own dark lines carved in, so who it is shows
const NEXT_TO = [[1, 0], [-1, 0], [0, 1], [0, -1]]
// How bright a color is, 0 to 1, and below what the sprite's own dark lines count
const brightness = (color) => (0.299 * ((color >> 16) & 255) + 0.587 * ((color >> 8) & 255) + 0.114 * (color & 255)) / 255
const LINE_BELOW = 0.22
function stoneOf(colors) {
  if (colors.filter((c) => brightness(c) < LINE_BELOW).length >= 2) return 'Z'
  const mean = colors.reduce((n, c) => n + brightness(c), 0) / colors.length
  return mean > 0.62 ? 'j' : mean > 0.38 ? 'k' : 'J'
}
function statueRows(name) {
  const rows = SPRITES[name].variants.default.idle[0].rows
  const palette = COLORS[name].default
  const colorAt = (x, y) => {
    const ch = rows[y]?.[x]
    return ch === undefined || ch === '.' ? null : palette[ch] ?? 0
  }
  const half = Array.from({ length: Math.ceil(rows.length / 2) }, (_, y) =>
    Array.from({ length: Math.ceil(rows[0].length / 2) }, (_, x) => [0, 1].flatMap((dy) => [0, 1].map((dx) => colorAt(2 * x + dx, 2 * y + dy))).filter((c) => c !== null)))
  const across = half[0].map((_, x) => half.some((row) => row[x].length > 0))
  const body = half.filter((row) => row.some((cell) => cell.length > 0)).map((row) => row.slice(across.indexOf(true), across.lastIndexOf(true) + 1))
  const on = (x, y) => (body[y]?.[x]?.length ?? 0) > 0
  const stone = body.map((row, y) => row.map((cell, x) => (cell.length === 0 ? '.' : NEXT_TO.some(([dx, dy]) => !on(x + dx, y + dy)) ? 'Z' : stoneOf(cell))).join(''))
  const wide = stone[0].length + 2
  return [...stone.map((row) => '.' + row + '.'), 'K'.repeat(wide), 'q'.repeat(wide)]
}

// The fence's posts along the back, and down the sides, so many pixels apart
const POST_EVERY = 8
const SIDE_POST_EVERY = 10
const FENCE_ROWS = 5

// The barn at the back of the meadow, a little off its middle: its left, its base, the rows its
// feet stand on, and its door's middle
let barnMade = { key: null, art: null }
export function barnOf(width) {
  const stage = barnStage()
  const badges = shownBadges()
  const key = stage.from + '|' + (badges?.map(Number).join('') ?? '-')
  if (barnMade.key !== key) barnMade = { key, art: barnRows(stage, badges) }
  const { art } = barnMade
  // On the narrowest meadow, the silo kept on it, the door moved along with the barn
  const middle = Math.round(width * 0.47)
  const left = Math.max(0, Math.min(middle - stage.wide / 2, width - art[0].length))
  const top = BARN_TOP - (stage.vane ? VANE.length : 0)
  return { left, top, right: left + art[0].length, base: top + art.length, door: left + stage.wide / 2, art }
}

const overlaps = (a, b, pad = 1) => a.left < b.right + pad && b.left < a.right + pad && a.top < b.base + pad && b.top < a.base + pad

// A trail through some points, so many pixels wide: from each to the next a curve bending off to
// one side or the other as the seed has it, winding a little on its way; its pixels, one little
// trodden broken off wherever a noise along it dips, its gaps long and short
const TRAIL_BEND = 0.2
const BREAK_CELL = 6
const BREAK_BELOW = 0.45
function trailPixels(points, wide, broken, random) {
  const pixels = new Set()
  const breaks = Math.floor(random() * 100000)
  let along = 0
  for (let i = 0; i + 1 < points.length; i++) {
    const [from, to] = [points[i], points[i + 1]]
    const length = Math.max(1, Math.hypot(to.x - from.x, to.y - from.y))
    const [nx, ny] = [-(to.y - from.y) / length, (to.x - from.x) / length]
    const control = (share) => {
      const bend = (random() * 2 - 1) * length * TRAIL_BEND
      return { x: from.x + (to.x - from.x) * share + nx * bend, y: from.y + (to.y - from.y) * share + ny * bend }
    }
    const [a, b] = [control(1 / 3), control(2 / 3)]
    const steps = Math.ceil(length * 1.5)
    for (let k = 0; k <= steps; k++, along++) {
      const t = k / steps
      const u = 1 - t
      const curve = (p, q, r, s) => u * u * u * p + 3 * u * u * t * q + 3 * u * t * t * r + t * t * t * s
      const sway = Math.sin(t * Math.PI * 3) * Math.min(1.5, length / 20) * Math.sin(t * Math.PI)
      const x = Math.round(curve(from.x, a.x, b.x, to.x) + nx * sway)
      const y = Math.round(curve(from.y, a.y, b.y, to.y) + ny * sway)
      if (broken && noiseAt(along, 0, BREAK_CELL, breaks) < BREAK_BELOW) continue
      for (let dx = 0; dx < wide; dx++) for (let dy = 0; dy < wide; dy++) pixels.add(x + dx + ',' + (y + dy))
    }
  }
  return [...pixels].map((p) => p.split(',').map(Number))
}

// How far a trail's angle off the path may slant, as much down or up the path as across it at
// most; and how many pixels off the path's middle its edge is, and how many past that its ink
// mixes into a trail's
const TRAIL_SLANT = 1
const PATH_HALF = 3
const PATH_BLEND = 10
// How many pixels before its end a trail thins out into the ground, pixel by pixel
const END_FADE = 10
// How far the path winds aside so many rows down from the barn; its middle on a row of the
// meadow, bent aside as the layout has it; and its half width there, wider across where it runs
// aslant, so it's as wide every way
const pathWiggle = (row) => Math.round(Math.sin(row / 9) * 2)
const pathMiddleOf = (barn, y, width, height, bend) => barn.door - 2.5 + pathWiggle(y - LAYOUT_BASE) + (pathAt(bend, y / height) - PATH_AT) * width
const pathHalfOf = (y, width, height, bend) => PATH_HALF * Math.hypot(1, (2 * bend * width * y) / (height * height))

// A whole number of a text, the same each time, for a seed
// mixed so near texts give far numbers, as a seed's first draw follows it closely
const idOf = (text) => {
  let id = [...text].reduce((h, char) => Math.imul(h ^ char.charCodeAt(0), 16777619) >>> 0, 2166136261)
  id = Math.imul(id ^ (id >>> 15), 2246822507) >>> 0
  return Math.imul(id ^ (id >>> 13), 3266489909) >>> 0
}

// The beach's sea, as decorOf has its waters: a flat strip along the meadow's bottom edge, under the
// beach, as deep across most of it, tapering at its ends, its shore line rippling
function seaOf(beach, width, height) {
  // As wide as the beach is where it meets the edge, so no water lies past its sand
  const edge = beach.rx * Math.sqrt(Math.max(0, 1 - ((1 - beach.cy) / beach.ry) ** 2))
  const [middle, half] = [beach.cx * width, Math.max(beach.rx * 0.4, edge) * width * 0.95]
  const deep = Math.max(3, beach.ry * height * 0.5)
  const shoreAt = (x) => {
    const across = Math.abs(x - middle) / half
    return across >= 1 ? 0 : deep * Math.min(1, (1 - across) * 4) + Math.sin(x / 3.1) * 0.8
  }
  return {
    zone: 'beach',
    into: (x, y) => {
      const up = shoreAt(x)
      if (up <= 0) return 9
      const fromShore = height - y - up
      return fromShore <= 0 ? 0.5 : 1 + fromShore / 3
    },
    box: { left: Math.floor(middle - half - 1), right: Math.ceil(middle + half + 1), top: Math.floor(height - deep - 3), base: height },
    glint: (x, y) => (y + Math.floor(x / 7)) % 3 === 0 && x % 7 < 3,
  }
}

// The meadow's things for its size and layout: the tall ones, a mon behind which stands hidden
// by them, each with its stamp and its box (left, right, top, base), the flat ones under the
// mons, the pond's water, and the paths, the one from the barn's door to the front and trails
// off it, narrower and paler, into the forest, to the pond's shore, and, little trodden and
// broken off here and there, up to the rocks, with forks of faint track off them in the forest
// and the rocks, each pixel of them with its ink, the path's mixed in near the path, each thinning
// out into the ground at its end; scattered
// over their zones and a little past their edges from a seed of the size and layout, clear of
// the barn, the paths, the water, and each other
const DECORS_KEPT = 4
const LEVEL_DECOR_TRIES = 300
const decors = new Map()
export function decorOf(width, height, terrain = terrainNow()) {
  const seed = S.ranchSeed ?? 1
  const key = width + '|' + height + '|' + seed + '|' + meadowLook(terrain)
  if (decors.has(key)) return decors.get(key)
  const random = seeded(((width * 7919 + height * 104729 + seed) % 2147483646) + 1)
  const layout = { ...layoutOf(seed), ...grownOvals(seed, terrain) }
  const barn = barnOf(width)
  const pathMiddle = (y) => pathMiddleOf(barn, y, width, height, layout.bend)
  const pathHalf = (y) => pathHalfOf(y, width, height, layout.bend)
  const path = []
  for (let y = LAYOUT_BASE; y < height; y++) {
    for (let x = Math.round(pathMiddle(y) - pathHalf(y)); x < Math.round(pathMiddle(y) + pathHalf(y)); x++) if (x >= 0 && x < width) path.push([x, y, 'd'])
  }
  const room = barn.door - BARN_STAGES.at(-1).wide / 2
  const taken = [{ left: room, right: room + BARN_ROOM.wide, top: 0, base: BARN_ROOM.base + 2 }]
  const tall = []
  const flat = []
  // The pond's water, an oval in the middle of its zone, a shore about it, and the beach's sea, a
  // flat strip along the meadow's bottom edge, as deep across most of the beach, its ends tapering,
  // its shore rippling: each with how far into it a point lies, below 1 in it, the box it takes,
  // and its glints, the pond's dotted, the sea's in rows like waves; inPond how far into either
  const pond = { cx: layout.pond.cx * width, cy: layout.pond.cy * height, rx: layout.pond.rx * width * 0.7, ry: layout.pond.ry * height * 0.7 }
  const lake = {
    zone: 'pond',
    into: (x, y) => ((x - pond.cx) / pond.rx) ** 2 + ((y - pond.cy) / pond.ry) ** 2,
    box: { left: Math.floor(pond.cx - pond.rx - 1), right: Math.ceil(pond.cx + pond.rx + 1), top: Math.floor(pond.cy - pond.ry - 1), base: Math.ceil(pond.cy + pond.ry + 1) },
    glint: (x, y) => (x + 2 * y) % 13 === 0,
  }
  // A smaller zone on top of the pond or the beach, where they meet, has no water under it
  const zones = grownOvals(seed, terrain)
  const dry = (water) => ({ ...water, into: (x, y) => (['meadow', water.zone].includes(zoneIn(zones, x / width, y / height)) ? water.into(x, y) : 9) })
  const waters = (layout.beach ? [lake, seaOf(layout.beach, width, height)] : [lake]).map(dry)
  // Nor its reeds and lilies
  const pondsOwn = (x, y) => ['meadow', 'pond'].includes(zoneIn(zones, x / width, y / height))
  const inPond = (x, y) => Math.min(...waters.map((water) => water.into(x, y)))
  const wet = (spot) => [spot.left, spot.right].some((x) => [spot.top, spot.base].some((y) => inPond(x, y) <= 1.3))
  // The trails, each leaving the path from its middle at an angle of its own, square off it, a
  // little slanting, or sharply, down the path from where it goes or up it: through the forest's
  // middle and on past it, to the pond's shore, and to the middle of the rocks, with forks of faint
  // track, a pixel wide and broken off, from the forest's and the rocks' middles
  const offPath = (to) => {
    const slant = Math.abs(to.x - barn.door) * random() * TRAIL_SLANT * (random() < 0.5 ? -1 : 1)
    const y = Math.round(Math.min(height - 3, Math.max(BARN_ROOM.base + 4, to.y + slant)))
    return { x: Math.round(pathMiddle(y)), y }
  }
  const middle = (oval) => ({ x: oval.cx * width, y: oval.cy * height })
  // A trail's pixels thinning out over the last few before its end, ever fewer of them kept
  const faded = (pixels, end) => pixels.filter(([x, y]) => hashOf(x + 3, y + 11) * END_FADE < Math.hypot(x - end.x, y - end.y))
  const forksOf = (oval, count) =>
    Array.from({ length: count }, () => {
      const [round, out] = [random() * 2 * Math.PI, 0.4 + random() * 0.4]
      const end = { x: (oval.cx + Math.cos(round) * oval.rx * out) * width, y: (oval.cy + Math.sin(round) * oval.ry * out) * height }
      return faded(trailPixels([middle(oval), end], 1, true, random), end)
    }).flat()
  const forest = middle(layout.forest)
  const into = { x: Math.max(3, Math.min(width - 6, forest.x + Math.sign(forest.x - barn.door) * layout.forest.rx * width * 0.5)), y: forest.y }
  const toPond = offPath({ x: pond.cx, y: pond.cy })
  const away = Math.max(1, Math.hypot((toPond.x - pond.cx) / pond.rx, (toPond.y - pond.cy) / pond.ry))
  const shore = { x: pond.cx + ((toPond.x - pond.cx) / away) * 1.3, y: pond.cy + ((toPond.y - pond.cy) / away) * 1.3 }
  // Each pixel kept once and on the meadow, with its ink: the path's near the path, fewer of them
  // the further off, mixing into the trail's own
  const inkAt = (x, y) => (hashOf(x, y) * PATH_BLEND < PATH_BLEND - (Math.abs(x - pathMiddle(y)) - pathHalf(y)) ? 'd' : 'e')
  const inked = (pixels) =>
    [...new Set(pixels.map((p) => p.join(',')))]
      .map((p) => p.split(',').map(Number))
      .filter(([x, y]) => x >= 0 && x < width && y >= FENCE_ROWS && y < height)
      .map(([x, y]) => [x, y, inkAt(x, y)])
  const ends = [into, shore, middle(layout.rocks)]
  const trails = [
    trailPixels([offPath(forest), forest, into], 3, false, random),
    trailPixels([toPond, shore], 3, false, random),
    trailPixels([offPath(ends[2]), ends[2]], 2, true, random),
  ].map((pixels, k) => inked(faded(pixels, ends[k])))
  const forks = inked([...forksOf(layout.forest, 2), ...forksOf(layout.rocks, 1)])
  const trodden = new Set([...path, ...trails.flat(), ...forks].map(([x, y]) => x + ',' + y))
  const onTrail = (spot) => {
    for (let y = spot.top - 1; y <= spot.base; y++) for (let x = spot.left - 1; x <= spot.right; x++) if (trodden.has(x + ',' + y)) return true
    return false
  }
  // So many of a thing over a zone and a little past its edges, each where nothing else stands
  // Each thing of each zone from a seed of its own, of the size, the layout, the zone, and the thing,
  // so a zone growing or a biome coming reshuffles that zone's things alone
  const scatter = (zone, art, perPixels, list) => {
    const random = seeded((idOf([zone, art.join(), seed, width, height].join(' ')) % 2147483646) + 1)
    const box = zone === 'meadow' ? { left: 0, right: width, top: 0, base: height } : ovalBox(layout[zone], width, height, SPILL)
    const room = { w: box.right - box.left - art[0].length, h: box.base - box.top - art.length }
    if (room.w <= 0 || room.h <= 0) return
    const count = Math.max(1, Math.round(zonePixels(zone, width, height) / perPixels))
    for (let tries = 0, placed = 0; placed < count && tries < count * 10; tries++) {
      const left = box.left + Math.round(random() * room.w)
      const top = Math.max(FENCE_ROWS, box.top + Math.round(random() * room.h))
      const spot = { left, right: left + art[0].length, top, base: top + art.length }
      if (spot.base > height || !homeOf(zone, (spot.left + spot.right) / 2, spot.base - 1, width, height)) continue
      if (wet(spot) || onTrail(spot) || taken.some((other) => overlaps(spot, other))) continue
      taken.push(spot)
      list.push({ art, ...spot })
      placed++
    }
  }
  scatter('forest', TREE, 520, tall)
  scatter('forest', BUSH, 900, flat)
  scatter('forest', TUFT, 300, flat)
  scatter('rocks', BOULDER, 700, tall)
  scatter('rocks', PEBBLE, 260, flat)
  scatter('meadow', FLOWERS[0], 700, flat)
  scatter('meadow', FLOWERS[1], 900, flat)
  scatter('meadow', TUFT, 420, flat)
  // The new biomes' things, those on the ranch
  for (const [zone, things] of Object.entries(BIOME_DECOR)) if (layout[zone]) for (const { art, per, high } of things) scatter(zone, art, per, high ? tall : flat)
  scatter('pond', REED, 500, flat)
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * 2 * Math.PI
    const x = Math.round(pond.cx + Math.cos(a) * (pond.rx + 1)) - 1
    const y = Math.round(pond.cy + Math.sin(a) * (pond.ry + 1))
    if (k % 3 !== 1 && y < height && pondsOwn(x + 1, y - 1)) flat.push({ art: REED, left: x, top: y - REED.length, right: x + 3, base: y })
  }
  for (const [dx, dy] of [[-0.4, -0.2], [0.3, 0.25], [0.1, -0.45]]) {
    const x = Math.round(pond.cx + dx * pond.rx)
    const y = Math.round(pond.cy + dy * pond.ry)
    if (pondsOwn(x + 2, y + 1)) flat.push({ art: LILY, left: x, top: y, right: x + 4, base: y + 2 })
  }
  // What the ranch's levels brought, on the meadow in front of the barn, each from a seed of its
  // own, so each stays where it stood as the next comes, and the rest of the meadow's things too
  // The beds in front of the barn, kept clear of the tall things, so none hides a sleeper
  const beds = { left: barn.door - BED_STEP * 3, right: barn.door + BED_STEP * 3 + 30, top: LAYOUT_BASE, base: BARN_ROOM.base + 19 }
  // What the levels bring stands clear of the barn and of each other alone, on the meadow as the
  // zones start, so nothing the terrain does moves it; a tree or a tuft where it stands gives way
  const starting = startOvals(seed)
  const fits = (spot, high, strict) =>
    spot.left >= 0 && spot.right <= width && spot.base <= height && (!strict || zoneIn(starting, (spot.left + spot.right) / 2 / width, (spot.base - 1) / height) === 'meadow') &&
    !(high && overlaps(spot, beds, 0)) && !wet(spot) && !onTrail(spot) && ![taken[0], ...earned].some((other) => overlaps(spot, other))
  // Each placed whether shown or put away, and the grown bush on the young one's footprint, so a
  // thing put away or grown moves none of the rest
  const earned = []
  const spots = new Map()
  const start = JSON.stringify(terrain) === '{}'
  for (const { name, art, tall: high } of ranchPerks().decor.map((name) => ({ name, ...LEVEL_DECOR[name] }))) {
    // The grown bush takes the young one's seed, so it grows where that one stood
    const seededAs = name === 'bigBush' ? 'bush' : name
    const place = seeded((idOf([seededAs, seed, width, height].join(' ')) % 2147483646) + 1)
    const young = name === 'bigBush' ? LEVEL_DECOR.bush.art : art
    // Where it stands on the ranch as its terrain starts, kept while it still fits, as a zone grown
    // since may have brought its trail or its water there
    const first = start ? null : decorOf(width, height, {}).spots.get(seededAs)
    let spot = first && fits(first, high, false) ? first : null
    // On the meadow first, then, a small meadow full, anywhere it fits
    for (const strict of [true, false]) {
      for (let tries = 0; !spot && tries < LEVEL_DECOR_TRIES; tries++) {
        const left = Math.round(place() * (width - young[0].length))
        const top = LAYOUT_BASE + 2 + Math.round(place() * Math.max(0, height - LAYOUT_BASE - 2 - young.length))
        const at = { left, right: left + young[0].length, top, base: top + young.length }
        if (fits(at, high, strict)) spot = at
      }
      if (spot) break
    }
    if (!spot) continue
    earned.push(spot)
    spots.set(seededAs, spot)
    if (hidden(extraOf(name))) continue
    // The grown bush over the young one's spot, its base and middle where that one's were
    const [dx, dy] = [Math.floor((art[0].length - young[0].length) / 2), art.length - young.length]
    const drawn = { left: spot.left - dx, right: spot.left - dx + art[0].length, top: spot.top - dy, base: spot.top - dy + art.length }
    ;(high ? tall : flat).push({ art, ...drawn, brought: name })
  }
  // The Hall of Fame's statues down the path from the beds, an avenue, by turns either side of it,
  // a pair at a time, each at the first spot down the path clear of the barn, the beds, the water,
  // the trails, and what the levels brought, on the other side should its own have none; a tree
  // or a tuft standing there gives way to it, so the rest of the meadow stays as it stood
  const statues = []
  const clearFor = (at) =>
    at.left >= 0 && at.right <= width && at.base <= height && !overlaps(at, beds, 0) && !overlaps(at, taken[0]) && !wet(at) && !onTrail(at) && ![...earned, ...statues].some((other) => overlaps(at, other))
  let below = beds.base + 2
  shownTeam().forEach((name, k) => {
    const art = statueRows(name)
    for (const right of k % 2 === 1 ? [true, false] : [false, true]) {
      for (let base = below + art.length; base <= height; base++) {
        const edge = right ? pathMiddle(base) + pathHalf(base) + 2 : pathMiddle(base) - pathHalf(base) - 2 - art[0].length
        const at = { left: Math.round(edge), right: Math.round(edge) + art[0].length, top: base - art.length, base }
        if (!clearFor(at)) continue
        statues.push({ art, ...at, brought: 'statues', name })
        if (k % 2 === 1) below = base + 2
        return
      }
    }
  })
  const brought = [...tall, ...flat, ...statues].filter((piece) => piece.brought)
  const givesWay = (piece) => !piece.brought && brought.some((thing) => overlaps(piece, thing, 0))
  const standing = [...tall.filter((piece) => !givesWay(piece)), ...statues]
  const made = { barn, path, pathMiddle, pond, waters, inPond, spots, trails, ends, forks, tall: standing.sort((a, b) => b.base - a.base), flat: flat.filter((piece) => !givesWay(piece)) }
  // The last few sizes kept, as a pane dragged wider passes through many
  if (decors.size >= DECORS_KEPT) decors.delete(decors.keys().next().value)
  decors.set(key, made)
  return made
}

// The meadow's things as stamps in the theme's colors, the first a pixel has winning: the fence
// and the barn, the tall things nearest first, the flat ones, the pond's water with its sandy
// shore, the path, and the trails off it
export function decorStamps(width, height) {
  const inks = DECOR_INKS[theme()]
  const { barn, path, waters, trails, forks, tall, flat } = decorOf(width, height)
  const at = (piece) => stamp(piece.left, piece.top, piece.art, inks)
  const trailStamp = (pixels) => {
    const left = Math.min(...pixels.map(([x]) => x))
    const top = Math.min(...pixels.map(([, y]) => y))
    const rows = Array.from({ length: Math.max(...pixels.map(([, y]) => y)) - top + 1 }, () => Array(Math.max(...pixels.map(([x]) => x)) - left + 1).fill('.'))
    for (const [x, y, ink] of pixels) rows[y - top][x - left] = ink
    return stamp(left, top, rows.map((row) => row.join('')), inks)
  }
  const fence = Array.from({ length: FENCE_ROWS }, (_, y) =>
    Array.from({ length: width }, (_, x) => (x % POST_EVERY < 2 ? 'p' : y === 1 || y === 3 ? 'q' : '.')).join(''))
  const side = Array.from({ length: height - FENCE_ROWS }, (_, y) => (y % SIDE_POST_EVERY < 4 ? 'pp' : '.q'))
  // Each water, the pond's and the beach's sea, with its glints and its sandy shore
  const waterStamp = ({ into, box, glint }) => {
    const rows = []
    for (let y = box.top; y <= box.base; y++) {
      let row = ''
      for (let x = box.left; x <= box.right; x++) {
        const d = into(x, y)
        row += d <= 0.8 ? (glint(x, y) ? 'l' : 'w') : d <= 1 ? 'w' : d <= 1.25 ? 's' : '.'
      }
      rows.push(row)
    }
    return stamp(box.left, box.top, rows, inks)
  }
  return [
    stamp(barn.left, barn.top, barn.art, { ...inks, ...BADGE_INKS, z: EMPTY_SLOT[theme()] }),
    stamp(0, 0, fence, inks),
    stamp(0, FENCE_ROWS, side, inks),
    stamp(width - 2, FENCE_ROWS, side.map((row) => [...row].reverse().join('')), inks),
    ...tall.map(at),
    ...flat.map(at),
    ...waters.map(waterStamp),
    ...[path, ...trails, forks].filter((pixels) => pixels.length > 0).map(trailStamp),
  ]
}

// The tall things a mon stands behind, hidden by them, so drawn with the mons in the frame, in
// the order of where they stand
function hidingAny(residents, width, height) {
  return decorOf(width, height).tall.filter((piece) =>
    residents.some((r) => r.y < piece.base && r.y > piece.top && r.y - heightOf(r.name) < piece.base && r.x < piece.right && r.x + widthOf(r.name) > piece.left))
}

// The ground of each area, a muted color of its own by the theme, so the mons stay what the eye
// goes to; the whole of it with the meadow's things made once a size, theme, and layout, as SVG paths the
// frames draw over
const GROUND = {
  dark: { f: 0x22382a, m: 0x2c4630, p: 0x22405a, r: 0x3c3c46, n: 0x56606e, v: 0x2e2424, c: 0x4e463c, b: 0x76683f },
  light: { f: 0xa4c8a6, m: 0xbcdcb4, p: 0xaccaea, r: 0xccc8c4, n: 0xeef2f6, v: 0x8e7e76, c: 0xd6ccbc, b: 0xe8dcb0 },
}
const GROUND_INK = { forest: 'f', meadow: 'm', pond: 'p', rocks: 'r', snow: 'n', volcano: 'v', city: 'c', beach: 'b' }
const hashOf = (x, y) => {
  const h = Math.imul(Math.imul(x, 374761393) + Math.imul(y, 668265263), 1274126177)
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296
}
// A smooth noise over the meadow from a seed, 0 to 1, its rises a cell apart
const smooth = (t) => t * t * (3 - 2 * t)
function noiseAt(x, y, cell, seed) {
  const [gx, gy] = [Math.floor(x / cell), Math.floor(y / cell)]
  const [tx, ty] = [smooth(x / cell - gx), smooth(y / cell - gy)]
  const at = (i, j) => hashOf(gx + i + seed, gy + j + seed * 3)
  const top = at(0, 0) + (at(1, 0) - at(0, 0)) * tx
  const bottom = at(0, 1) + (at(1, 1) - at(0, 1)) * tx
  return top + (bottom - top) * ty
}
// The area a pixel of the ground shows: the one its place lies in, moved by a noise of the
// player's seed, a slow one for bays and points and a quicker one for the ragged bits, so the
// borders wind, and by a jitter of its own so near a border the two grounds mix, ever less of
// the next one further in; all of it no more than SPILL pixels
const BEND = [6, 3]
const JITTER = 5
function groundAt(x, y, width, height, seed, ovals) {
  const bend = (k) => (noiseAt(x, y, 20, seed + k) * 2 - 1) * BEND[0] + (noiseAt(x, y, 7, seed + k + 101) * 2 - 1) * BEND[1]
  const jitter = (k) => (hashOf(x + k, y) * 2 - 1) * JITTER
  return zoneIn(ovals, (x + bend(0) + jitter(0)) / width, (y + bend(5003) + jitter(7777)) / height)
}
// The ground's pixels, row by row, each the ink of the area it shows; the noise is worked out
// near the borders alone, a spot further from every one of them than the noise reaches, SPILL
// pixels across and down at once, being its zone's own whatever it comes to
const SETTLED = Math.ceil(SPILL * Math.SQRT2)
export function groundRows(width, height) {
  const seed = S.ranchSeed ?? 1
  // Each oval as a plain one within its every dip, and one about its every bulge, so most spots
  // are settled with no angle to work out
  const ovals = terrainOvals()
  const plain = Object.keys(ovals).map((key) => {
    const [oval, bulge] = [ovals[key], ovals[key].bulges[0] + ovals[key].bulges[2]]
    const radii = (scale, grow) => [Math.max(0.001, oval.rx * width * scale + grow), Math.max(0.001, oval.ry * height * scale + grow)]
    return { key, x: oval.cx * width, y: oval.cy * height, inner: radii(1 - bulge, -SETTLED), outer: radii(1 + bulge, SETTLED) }
  })
  const settled = (x, y) => {
    for (const { key, x: cx, y: cy, inner, outer } of plain) {
      if (((x - cx) / inner[0]) ** 2 + ((y - cy) / inner[1]) ** 2 < 1) return key
      if (((x - cx) / outer[0]) ** 2 + ((y - cy) / outer[1]) ** 2 <= 1) return null
    }
    return 'meadow'
  }
  return Array.from({ length: height }, (_, y) => Array.from({ length: width }, (_, x) => GROUND_INK[settled(x, y) ?? groundAt(x, y, width, height, seed, ovals)]).join(''))
}

// The meadow's ground and things as SVG, at its size: the layer its mons are drawn over, made
// once a size, theme, and layout. While the tab is dragged, one size after another, the ground
// made last stays, fitted to the new one, until a size has held for SIZE_SETTLE_TICKS, as
// groundWaiting tells the step to draw it then; a size changed once is made at once.
const SIZE_SETTLE_TICKS = 500 / TICK_MS
let ground = { key: null, look: null, svg: null }
let sizing = { size: null, at: 0, ranch: null, dragged: false }
const sinceSized = () => S.tick - sizing.at
export function ranchBackSvg() {
  const { width, height } = S.ranch
  const size = width + '|' + height
  if (size !== sizing.size) {
    const dragged = sizing.ranch === S.ranch && sinceSized() >= 0 && sinceSized() < SIZE_SETTLE_TICKS
    sizing = { size, at: S.tick, ranch: S.ranch, dragged }
  }
  const look = theme() + '|' + (S.ranchSeed ?? 1) + '|' + meadowLook()
  const key = size + '|' + look
  const resizing = sizing.dragged && ground.look === look && sinceSized() < SIZE_SETTLE_TICKS
  if (ground.key !== key && !resizing) ground = { key, look, svg: stampsSvg([...decorStamps(width, height), stamp(0, 0, groundRows(width, height), GROUND[theme()])], width, height) }
  return ground.svg
}
export const groundWaiting = () => ground.key !== null && ground.key !== sizing.size + '|' + ground.look && sinceSized() >= SIZE_SETTLE_TICKS

// The meadow's mons as stamps, the first a pixel has winning, so the nearest go first, a tall
// thing a mon stands behind among them where it stands, then a berry dropped
export function ranchStamps() {
  const { width, height, residents, berry } = S.ranch
  const hiding = hidingAny(residents, width, height).map((piece) => ({ y: piece.base, stamps: [stamp(piece.left, piece.top, piece.art, DECOR_INKS[theme()])] }))
  const mons = residents.map((r) => ({ y: r.y, stamps: residentStamps(r, Math.round(r.x), r.y, neighborOf(r, residents)) }))
  const stamps = [...mons, ...hiding].sort((a, b) => b.y - a.y).flatMap((item) => item.stamps)
  const trails = residents.flatMap((r) => trailStamps(r.trail, (speck) => [speck.x, speck.y - 1 - speck.lift]))
  return [...stamps, ...(berry ? [berryStamp(berry, berry.y)] : []), ...newShine(width, height), ...confetti(width, height), ...trails]
}

// A roll of 0 to 1 for the k-th of a few things scattered over the meadow, hashed twice, as one
// hash of k alone puts them on a lattice, in clumps
const scatter = (k, salt) => hashOf(Math.floor(hashOf(k, salt) * 0x7fffffff), salt * 7 + 3)
// Fireflies at night over the meadow, each blinking now and then, wandering a little, as the
// pixels they light
const FIREFLIES = 8
function fireflies(width, height) {
  const drift = Math.floor(S.tick / 30)
  return Array.from({ length: FIREFLIES }, (_, k) => {
    if (scatter(k * 7 + 1, Math.floor(S.tick / 9)) < 0.45) return null
    const x = Math.floor((scatter(k, 1) * 0.9 + 0.05) * width + Math.sin(drift + k) * 3)
    const y = Math.floor(LAYOUT_BASE + 4 + scatter(k, 2) * (height - LAYOUT_BASE - 8) + Math.cos(drift * 0.7 + k) * 2)
    return [x, y]
  }).filter(Boolean)
}
const FIREFLY = { dark: 0xf0e070, light: 0xc8a020 }
// Confetti over the meadow for a while as the ranch reaches a level
const CONFETTI = 36
const CONFETTI_INKS = { a: 0xe05050, b: 0x50a0e0, c: 0xf0c040, d: 0x60c070 }
function confetti(width, height) {
  const cheer = S.ranchCheer
  if (!cheer || S.tick >= cheer.until) return []
  return Array.from({ length: CONFETTI }, (_, k) => {
    const x = Math.floor(scatter(k, 11) * width + Math.sin((S.tick + k * 13) / 6) * 2)
    const y = Math.floor((scatter(k, 12) * height * 0.6 + (S.tick - cheer.start) * (0.6 + scatter(k, 13))) % height)
    return stamp(x, y, ['abcd'[k % 4], 'abcd'[k % 4]], CONFETTI_INKS)
  })
}
// The thing the last level brought shines a day long, a twinkle over it now and then
const SHINE_MS = 24 * 60 * 60 * 1000
const SHINE = ['.Y.', 'YYY', '.Y.']
function newShine(width, height) {
  const fresh = S.ranchNew
  if (!fresh || S.nowMs - fresh.at > SHINE_MS || Math.floor(S.tick / 10) % 3 === 0) return []
  const { tall, flat } = decorOf(width, height)
  const piece = [...tall, ...flat].find((p) => p.brought === fresh.name)
  return piece ? [stamp(piece.right - 2, Math.max(0, piece.top - 4), SHINE, { Y: FIREFLY[theme()] })] : []
}

// The light over the meadow by the hour, as SVG over the whole of it at its size: night's dark
// blue, its fireflies glowing over it, the warmth of dusk and dawn, none by day
export function ranchLight(hour, width, height) {
  const [color, alpha] = NIGHT(hour) ? ['#0a1030', 0.38] : hour >= 19 || hour === 6 ? ['#ff9a40', 0.12] : [null, 0]
  if (!color) return null
  const glow = '#' + FIREFLY[theme()].toString(16).padStart(6, '0')
  const flies = NIGHT(hour) ? fireflies(width, height).map(([x, y]) => '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="' + glow + '"/>') : []
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + width + ' ' + height + '" preserveAspectRatio="none" shape-rendering="crispEdges"><rect width="' + width + '" height="' + height + '" fill="' + color + '" fill-opacity="' + alpha + '"/>' + flies.join('') + '</svg>'
}
// The mons as SVG, at the meadow's size, the layer over its ground: the nearest over the ones
// behind, a nap's z or a heart over them; made once a tick, as the tab and the step both ask
let made = { key: null, svg: null }
export function ranchSvg() {
  const { width, height } = S.ranch
  const key = S.tick + '|' + width + '|' + height + '|' + theme() + '|' + (S.ranchSeed ?? 1) + '|' + meadowLook()
  if (made.key !== key) made = { key, svg: stampsSvg(ranchStamps(), width, height) }
  return made.svg
}

// The band's row, width pixels wide: the same mons in a line, each as far along as it is across
// the meadow, one at its edge at the row's, the nearer over the ones behind, before the scenery of their zones' spans
let madeRow = { key: null, svg: null }
const alongRow = (x, width, wide) => Math.round((x * (width - wide)) / Math.max(1, S.ranch.width - wide))
export function ranchBandSvg(width) {
  const key = S.tick + '|' + width + '|' + S.ranch.width + '|' + theme()
  if (madeRow.key === key) return madeRow.svg
  const { residents, berry } = S.ranch
  const stamps = [...residents].sort((a, b) => b.y - a.y).flatMap((r) => residentStamps(r, alongRow(r.x, width, widthOf(r.name)), RANCH_PIXELS, null))
  if (berry) stamps.push(berryStamp({ ...berry, x: alongRow(berry.x, width, BERRIES[berry.kind].rows[0].length) }, RANCH_PIXELS))
  stamps.push(...residents.flatMap((r) => trailStamps(r.trail, (speck) => [alongRow(speck.from, width, speck.wide) + speck.off, RANCH_PIXELS - 1 - speck.lift])))
  const zones = ranchZones(residents, width).map((z) => habitatScenery(z.art, z.x, z.width, RANCH_PIXELS))
  madeRow = { key, svg: stampsSvg([...stamps, ...zones], width, RANCH_PIXELS) }
  return madeRow.svg
}

// The mon a gag plays to: the neighbor nearest, or, left alone on the meadow as it plays, itself
// where it stands, so a gag that steps toward it stays put
function neighborOf(r, residents) {
  const others = residents.filter((o) => o !== r)
  const near = others.length === 0 ? r : others.reduce((a, b) => (apart(a, r) <= apart(b, r) ? a : b))
  return { mon: near.name, variant: variantOf(near.name), x: Math.round(near.x) }
}

// Each mon's spot of the meadow, as shares of its width and height, the nearest first, as a
// click goes to the first spot it lands in; or, given the band's row width, its span along the
// row. Steps of a few pixels, so the spots change only as a mon has moved some way.
const SPOT_STEP = 4
const stepped = (n) => Math.round(n / SPOT_STEP) * SPOT_STEP
// The things on the meadow worth a card as the pointer is over them, behind the mons: the badge
// cases' barn and the Hall of Fame's statues, as shares of the meadow as ranchSpots gives them
export function ranchSights() {
  const { width, height } = S.ranch
  const { barn, tall } = decorOf(width, height)
  const share = (what, piece) => ({ what, left: piece.left / width, right: piece.right / width, top: piece.top / height, bottom: piece.base / height })
  const statues = tall.filter((piece) => piece.brought === 'statues')
  const avenue = statues.length > 0 && { left: Math.min(...statues.map((s) => s.left)), right: Math.max(...statues.map((s) => s.right)), top: Math.min(...statues.map((s) => s.top)), base: Math.max(...statues.map((s) => s.base)) }
  return [...(avenue ? [share('statues', avenue)] : []), ...(shownBadges() ? [share('badges', barn)] : [])]
}

export function ranchSpots(rowWidth = null) {
  const { width, height, residents } = S.ranch
  return [...residents]
    .sort((a, b) => b.y - a.y)
    .map((r) => {
      if (rowWidth !== null) {
        const x = stepped(alongRow(r.x, rowWidth, widthOf(r.name)))
        return { name: r.name, left: Math.max(0, x / rowWidth), right: Math.min(1, (x + widthOf(r.name)) / rowWidth) }
      }
      const x = stepped(r.x)
      const y = stepped(r.y)
      return { name: r.name, left: Math.max(0, x / width), right: Math.min(1, (x + widthOf(r.name)) / width), top: Math.max(0, (y - heightOf(r.name)) / height), bottom: Math.min(1, y / height) }
    })
}
