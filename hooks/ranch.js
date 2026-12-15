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
// The meadow's layout is ranchlayout.js's, and its barn, things and ground ranchmeadow.js's.

import { BERRIES, stamp } from './art.js'
import { boxOf } from './card.js'
import { TICK_MS } from './constants.js'
import { dexKey, flies } from './dex.js'
import { SPRITES } from './frames.js'
import { habitatScenery } from './habitat-art.js'
import { onceATick } from './paint.js'
import { COLORS, frameAt, sleepingFrame } from './sprites.js'
import { S } from './state.js'
import { firstForm, stagesUnder, stepTrail, trailStamps } from './trail.js'
import { ringRow, teleported, TELEPORT_TICKS } from './teleport.js'
import { atWork, isAway, isFainted, isGone, isHealing } from './status.js'
import { CAKE, CAKE_COLORS, fadeOrder, teamVisit } from './scene.js'
import { eventDress, hatStamps } from './festive.js'
import { activeEvent, isBirthdayOn } from './events.js'
import { TRAINER_SIZE, trainerStamps } from './trainer-art.js'
import { gagOf, TEAM_STAY } from './teamgags.js'
import { isOpen } from './trainerlevel.js'
import { RANCH_POINTS, ranchPerks } from './ranchlevel.js'
import { terrainNow } from './terrain.js'
import { favoriteBerryOf } from './records.js'
import { BERRY_SOONER, campfireSize, FIND_MORE, friendsOf, JOB_SIGNS, jobOf, jobsOut, PAL_MOMENTS, palKey } from './ranchlife.js'
import { bitStamps, fireworksNow, fireworkStamps, HALLOWEEN_MOON, heatStamps, isRaining, isSnowing, rainbowStamps, rainStamps, seasonOf } from './weather.js'
import { MOON_WIDTH, moonLit, moonStamp } from './moon.js'
import { MON_TYPES } from './types.js'
import { researchOn, researchSaw } from './research.js'
import { NPC_SIZE, npcStamp } from './npc-art.js'
import { heightOf, homeOf, ovalBox, ranchZones, seeded, SPILL, terrainOvals, widthOf, zoneAt, zoneOf } from './ranchlayout.js'
import { barnOf, barnStage, BED_STEP, BOULDER, DECOR_INKS, decorOf, extraOf, FIRE_PIT, hashOf, hidden, hidingAny, HOUSE, idOf, LAVA_ROCK, LAYOUT_BASE, meadowLook, overlaps, PALM, shownBadges, SNOW_PINE, SNOWMAN, theme, TREE, VANE } from './ranchmeadow.js'
import { stampsSvg } from './svg.js'
import { CART_INSET, cartStamps, coneStamp, SERVER_LIFTS } from './icecart.js'
import { eyesBottomOf } from './eyes.js'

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
const apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)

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
// fainted, healing, gone, away, or digging at the Ruins of Alph; counted again once a second, or as
// the mon on show, the buddies, or the records are swapped, rather than for every frame
const CANDIDATES_TICKS = 20
let counted = { key: null, stats: null, names: [] }
export function ranchCandidates() {
  const buddies = S.buddies.map((b) => b.name)
  const key = Math.floor(S.tick / CANDIDATES_TICKS) + '|' + S.mon + '|' + buddies.join()
  if (counted.key === key && counted.stats === S.stats) return counted.names
  const names = boxOf({ stats: S.stats })
    .map((m) => m.name)
    .filter((name) => name !== S.mon && !buddies.includes(name) && SPRITES[name] && !isFainted(name) && !isHealing(name) && !isGone(name) && !isAway(name) && !atWork(name))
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
  const r = arrival(name, random, atDoor)
  if (atDoor) welcome(ranch, r)
  return r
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
  // One by the campfire or at its chore decides anew, the campfire and the rest placed afresh for
  // the size: back to the fire if there's room round it, else about its evening
  for (const r of ranch.residents) {
    if (r.atFire || r.working || r.building || r.doing) r.until = S.tick
    Object.assign(r, { x: Math.round(r.x * sx), y: Math.round(r.y * sy), target: moved(r.target), trail: [], trailX: null, atFire: false, chore: false, working: false, doing: null, greet: false, building: false })
  }
  ranch.berry = moved(ranch.berry)
  ranch.trainer = null
  oakGone(ranch)
  ranch.egg = ranch.egg && { ...moved(ranch.egg), x: Math.max(0, Math.min(width - EGG[0].length, Math.round(ranch.egg.x * sx))) }
  for (const key of ['mounds', 'hearts', 'prints']) if (ranch[key]) ranch[key] = ranch[key].map(moved)
  if (ranch.snowman?.x != null) ranch.snowman = moved(ranch.snowman)
  // A visitor too, its side the new one, one leaving heading for it
  const v = ranch.visitor
  if (v) {
    Object.assign(v, { x: Math.round(v.x * sx), y: Math.round(v.y * sy), target: moved(v.target), from: v.from < 0 ? v.from : width })
    if (v.mood === 'leave') v.target = { x: v.from, y: v.y }
  }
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
      // One out of sight comes up or back at a spot of its zone as it is now
      if (outOfSight(r)) {
        r.target = spotFor(r.name, random)
        continue
      }
      if (!standable(r.name, r)) Object.assign(r, spotFor(r.name, random))
      Object.assign(r, { mood: 'walk', berry: false, gagNext: false, atFire: false, chore: false, working: false, doing: null, greet: false, building: false, lulled: null, target: spotFor(r.name, random) })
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
    // Never one asleep by the fire nor one out of sight, which goes once it's up or back
    const goes = ranch.residents.filter((r) => r.name !== kept && !r.lulled && !r.watched && !outOfSight(r))
    if (goes.length > 0) {
      if (turn) ranch.turnedAt = now
      const longest = goes.reduce((a, b) => (a.since <= b.since ? a : b))
      Object.assign(longest, { mood: 'leave', berry: false, doing: null, target: doorFor(longest.name) })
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
// at a time, now and then a friend near going along to share it
const SHARE_ODDS = 1 / 2
const SHARE_REACH = 50
function sendToBerry(ranch, random) {
  const up = ranch.residents.filter((r) => (r.mood === 'walk' || r.mood === 'stand') && !r.toBed && !r.atFire)
  if (up.length === 0 || ranch.residents.some((r) => r.berry)) return
  const feet = (r) => ({ x: r.x + widthOf(r.name) / 2, y: r.y })
  // One that loves this berry goes for it, from wherever it is
  const lovers = up.filter((r) => favoriteBerryOf(r.name) === BERRIES[ranch.berry.kind].name)
  const eater = (lovers.length > 0 ? lovers : up).reduce((a, b) => (apart(feet(a), ranch.berry) <= apart(feet(b), ranch.berry) ? a : b))
  const x = Math.max(0, Math.min(ranch.width - widthOf(eater.name), Math.round(ranch.berry.x + 3 - widthOf(eater.name) / 2)))
  Object.assign(eater, { mood: 'walk', berry: true, gagNext: false, chore: false, working: false, doing: null, greet: false, building: false, lovesBerry: lovers.includes(eater), target: { x, y: ranch.berry.y } })
  const friend = up.find((o) => o !== eater && friendsOf(eater.name).includes(o.name) && !busy(o) && !o.shelter && apart(feet(o), ranch.berry) <= SHARE_REACH)
  if (!friend || random() >= SHARE_ODDS) return
  const at = { name: eater.name, x, y: ranch.berry.y }
  const side = [besideRight(friend, at), besideLeft(friend, at)].find((spot) => standable(friend.name, spot))
  if (side) goDo(friend, 'share', side, { with: eater.name, gagNext: false })
}

// The two mons up and about that stand closest, within BOND_REACH, count a moment together, and
// EGG_BONDS of them ask for an Egg, as play/ranch.js decides whether it comes
function countBond(ranch) {
  // Those sheltering from the rain, crowded by the barn, count none
  const up = ranch.residents.filter((r) => (r.mood === 'stand' || r.mood === 'eat' || r.mood === 'gag') && !r.shelter)
  const close = []
  for (const a of up) for (const b of up) if (a.name < b.name && gapOf(a, b) <= BOND_REACH) close.push({ pair: [a.name, b.name], gap: gapOf(a, b) })
  if (close.length === 0) return
  close.sort((x, y) => x.gap - y.gap)
  // Each moment toward a friendship too, saved across the sessions: the closest two not friends yet
  const pal = close.find((c) => (S.ranchPals[c.pair.join('+')] ?? 0) < PAL_MOMENTS)
  if (pal) ranch.events.push({ kind: 'pal', pair: pal.pair })
  const best = close[0]
  const key = best.pair.join('+')
  ranch.bonds[key] = (ranch.bonds[key] ?? 0) + 1
  if (ranch.bonds[key] < EGG_BONDS) return
  ranch.bonds[key] = 0
  ranch.events.push({ kind: 'egg', pair: best.pair })
}

// How far apart two stand: the gap between them across, and their depths' down
const gapOf = (a, b) => Math.hypot(Math.max(0, a.x - b.x - widthOf(b.name), b.x - a.x - widthOf(a.name)), a.y - b.y)
// One on its way to or at something of its own, or not up for more: asleep, going in, eating,
// playing its gag, underground, fading, or teleporting
const busy = (r) => r.watched || r.toBed || r.berry || r.atFire || r.chore || r.working || r.greet || r.gagNext || r.tag || r.building || r.doing || ['leave', 'eat', 'gag', 'nap'].includes(r.mood) || outOfSight(r)
// Underground, fading, or teleporting, let be till it's up or back, so it never pops into sight
const outOfSight = (r) => r.mood === 'dig' || r.mood === 'fade' || r.mood === 'blink'
// Gone to bed from the fire this evening, it sleeps on through the evening; one in bed from a night
// before gets up
const earlyToBed = (r, hour) => hour === EVENING_HOUR && r.earlyBed === new Date(S.nowMs).toDateString()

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
  const inBed = residents.filter((o) => o !== r && (o.toBed || o.shelter))
  const taken = inBed.map((o) => o.bed)
  const free = Array.from({ length: residents.length }, (_, k) => k).filter((k) => !taken.includes(k))
  // Beside a friend in bed already, the beds one after another side by side; the beds beside one
  // whose friend is still up kept for that friend while others are free
  const friends = inBed.filter((o) => friendsOf(r.name).includes(o.name)).map((o) => o.bed)
  const nearFriend = (k) => Math.min(...friends.map((bed) => Math.abs(bed - k)))
  const upStill = (name) => residents.some((o) => o.name === name && o !== r && !o.toBed && !o.shelter)
  const kept = inBed.filter((o) => friendsOf(o.name).some(upStill)).flatMap((o) => [o.bed - 1, o.bed + 1])
  r.bed = (friends.length > 0 ? free.toSorted((a, b) => nearFriend(a) - nearFriend(b))[0] : (free.find((k) => !kept.includes(k)) ?? free[0])) ?? 0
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
// together; a fire mon warms the night only while the meadow is seen.
export function stepRanch(hour, random = Math.random, rewards = true, seen = rewards) {
  const ranch = S.ranch
  if (!ranch) return
  const night = NIGHT(hour)
  // The moments together counted before a berry drops, which sends one of a pair off to it
  if (rewards && !night && S.tick % BOND_TICKS === 0) countBond(ranch)
  const perks = ranchPerks()
  // The chores the mons out do: berries sooner, juicier, finds more often, the night warmed
  const jobs = jobsOut(ranch.residents)
  const berryEvery = Math.round(BERRY_EVERY_TICKS * perks.berryMinutes * (jobs.has('bush') ? BERRY_SOONER : 1))
  // Never two sooner than that apart, as a grass mon coming or going changes it
  // The first on the count, the next that long after the one before
  if (!night && !ranch.berry && (ranch.berryTick === undefined ? S.tick % berryEvery === 0 : S.tick - ranch.berryTick >= berryEvery)) {
    dropBerry(ranch, random)
    // When it dropped, so its points are claimed by that, each berry's once
    if (ranch.berry) {
      ranch.berry.at = S.nowMs
      ranch.berryTick = S.tick
      lookUp(ranch, { x: ranch.berry.x + BERRIES[ranch.berry.kind].rows[0].length / 2, y: ranch.berry.y })
    }
  }
  if (!night && ranch.berry) sendToBerry(ranch, random)
  const out = ranch.residents.filter((r) => r.mood !== 'leave')
  if (rewards && (!night || (seen && jobs.has('warm') && !isRaining())) && S.tick % FRIEND_TICKS === 0 && out.length > 0) ranch.events.push({ kind: 'friend', names: out.map((r) => r.name), amount: 1, time: true })
  stepVisitor(ranch, night, random)
  stepTrainer(ranch, night)
  // The stand's guests off again once no one serves at it
  if (!S.iceWorking) for (const o of ranch.residents) if (o.doing === 'cone') Object.assign(o, { doing: null, until: S.tick })
  stepOak(ranch, night)
  // Your birthday's confetti as the meadow is first seen that day
  const today = new Date(S.nowMs).toDateString()
  if (seen && birthdayToday() && ranch.cheeredOn !== today) {
    ranch.cheeredOn = today
    S.ranchCheer = { start: S.tick, until: S.tick + BIRTHDAY_CHEER }
  }
  if (isRaining() && !isSnowing(S.nowMs)) ranch.wetUntil = S.tick + PUDDLE_TICKS
  shakeOffRain(ranch)
  splashed(ranch)
  if (!night && S.tick % STEP_TICKS === 0) friendsMeet(ranch)
  snowmanDay(ranch, night)
  const evening = night ? null : fireEvening(ranch, hour)
  lullabyStep(ranch, evening)
  scribbleStep(ranch)
  seekStep(ranch, night)
  const fireworks = ranchFireworks()
  for (const r of [...ranch.residents]) {
    if (r.target === null) r.target = spotFor(r.name, random)
    if (flies(r.name)) flyHeight(r)
    // Night come, each but one going in heads for its bed; day come, one still on its way there
    // goes about its day instead
    // The night owls stay up, about the meadow all night
    const owl = nightOwl(r.name)
    // Lulled asleep by the fire, it sleeps on there till its own time, then goes to its bed, a night
    // owl about the night instead
    if (r.lulled) {
      // Its time still to come, but not further off than a lullaby lasts, as a clock set back leaves it
      if (S.nowMs < r.lulled && r.lulled - S.nowMs <= LULLED_FOR[1] * 60000) continue
      Object.assign(r, { lulled: null, atFire: false, mood: 'walk', toBed: !owl, earlyBed: new Date(S.nowMs).toDateString(), target: owl ? spotFor(r.name, random) : bedFor(r) })
    }
    // The rain over, one sheltering is about the meadow again
    if (r.shelter && !isRaining()) r.shelter = false
    if (night && !owl && !r.toBed && r.mood !== 'leave' && !outOfSight(r)) Object.assign(r, { mood: 'walk', target: bedFor(r), toBed: true, berry: false, gagNext: false, atFire: false, chore: false, working: false, doing: null, greet: false, building: false, shelter: false })
    if (night && owl && r.atFire) Object.assign(r, { atFire: false, until: S.tick })
    // Drowzee and Hypno now and then walk in their sleep
    if (night && r.toBed && r.mood === 'nap' && !r.doing && SLEEPWALKERS.includes(dexKey(r.name)) && (S.tick + idOf(r.name) * 31) % SLEEPWALK_EVERY === 0 && random() < SLEEPWALK_ODDS) {
      const spot = sleepwalkTo(r, random)
      if (spot) goDo(r, 'sleepwalk', spot)
    }
    // New Year's fireworks at midnight wake the sleepers, who watch them till they're over
    if (fireworks && r.toBed && r.mood === 'nap') Object.assign(r, { mood: 'stand', watching: true, until: Infinity, alertUntil: S.tick + ALERT_TICKS })
    if (!fireworks && r.watching) Object.assign(r, { watching: false, ...(r.mood === 'stand' ? { mood: 'nap', until: S.tick + between(NAP_TICKS, random) } : {}) })
    // The evening come, each at its time goes to the campfire and stays there till bed; the fire
    // out meanwhile, it goes about its evening
    if (evening && !r.atFire && !r.toBed && !r.berry && !['leave', 'eat', 'gag'].includes(r.mood) && !outOfSight(r) && S.nowMs >= (evening.times[r.name] ?? Infinity) && evening.spots[r.name]) {
      Object.assign(r, { mood: 'walk', target: evening.spots[r.name], atFire: true, gagNext: false, chore: false, working: false, doing: null, greet: false })
    }
    if (!evening && !night && r.atFire) Object.assign(r, { atFire: false, until: S.tick })
    if (!night && !earlyToBed(r, hour) && r.toBed && r.mood === 'walk') Object.assign(r, { target: spotFor(r.name, random), toBed: false, doing: null })
    // A game of tag over as its time is up, or as either is called off to something else
    if (r.tag) {
      const other = ranch.residents.find((o) => o.name === r.tag.with && o.tag?.with === r.name)
      if (!other || r.mood !== 'walk' || r.toBed || r.atFire || r.berry || isRaining()) endTag(r, other, false)
      else if (S.tick >= r.tag.until) endTag(r, other, true)
    }
    if (r.mood === 'dig') {
      // Sunk out of sight first, then on below, twice as fast, and up where it was going
      if (S.tick - r.digAt < heightOf(r.name) || S.tick % STEP_TICKS !== 0) continue
      if (r.x !== r.target.x || r.y !== r.target.y) {
        walkOn(r, 2)
        continue
      }
      Object.assign(r, { mood: 'stand', riseAt: S.tick, until: S.tick + between(STAND_TICKS, random) })
      moundAt(ranch, r)
      continue
    }
    if (r.mood === 'fade' || r.mood === 'blink') {
      fadeOn(ranch, r, random)
      continue
    }
    if (r.mood === 'leave' || r.mood === 'walk') {
      if (S.tick % STEP_TICKS !== 0) continue
      if (r.tag) {
        tagStep(r, random)
        continue
      }
      if (r.doing === 'follow') followOn(r)
      if (r.x !== r.target.x || r.y !== r.target.y) {
        // To its favorite berry it runs, twice as fast, as one off to hide, to share a berry, or to
        // your trainer
        walkOn(r, (r.berry && r.lovesBerry) || ['hide', 'share', 'trainer'].includes(r.doing) ? 2 : 1)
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
        const favorite = BERRIES[ranch.berry.kind].name === favoriteBerryOf(r.name)
        const dropped = ranch.berry.at ?? S.nowMs
        const visited = ranch.berry.visit === true
        ranch.berry = null
        if (rewards) ranch.events.push({ kind: 'friend', names: [r.name], amount: perks.berryFriendship * (loved ? 2 : 1) + (jobs.has('water') ? 1 : 0) }, { kind: 'points', amount: RANCH_POINTS.berry, berry: true, at: dropped, ...(visited ? { visit: true } : {}), ...(favorite ? { favorite: r.name } : {}) })
        if (rewards && random() < perks.findOdds * (jobs.has('rocks') ? FIND_MORE : 1)) ranch.events.push({ kind: 'find', name: r.name })
        // A friend there already to share it eats with it
        const sharer = ranch.residents.find((o) => o.doing === 'share' && o.with === r.name && o.mood === 'stand')
        if (sharer) shareBerry(ranch, sharer, rewards ? perks.berryFriendship : 0)
        continue
      }
      // Walking in its sleep: there, it turns back for its bed; back, it sleeps on there
      if (r.doing === 'sleepwalk') {
        if (r.doingAt === null) {
          Object.assign(r, { doingAt: S.tick, target: bedFor(r) })
          continue
        }
        r.doing = null
      }
      // At its bed it sleeps till morning; beside the mon it came to, it plays its gag
      if (r.toBed) {
        Object.assign(r, { mood: 'nap', until: S.tick + between(NAP_TICKS, random) })
        continue
      }
      // Beside the one come out, glad of each other
      if (r.greet) {
        const newcomer = ranch.residents.find((o) => o.name === r.greet)
        Object.assign(r, { mood: 'stand', until: S.tick + GREET_STAY, heartUntil: S.tick + GLAD_TICKS, meetWith: r.greet, meetUntil: S.tick + GREET_STAY, greet: false })
        if (newcomer) newcomer.heartUntil = S.tick + GLAD_TICKS
        continue
      }
      if (r.gagNext) {
        Object.assign(r, { mood: 'gag', gagNext: false, gagStart: S.tick, until: S.tick + TEAM_STAY })
        continue
      }
      // At its chore's place, at it a while
      if (r.chore) {
        Object.assign(r, { mood: 'stand', chore: false, working: true, until: S.tick + between(CHORE_TICKS, random) })
        continue
      }
      // By the snowman, at it till it's built
      if (r.building) {
        Object.assign(r, { mood: 'stand', until: Infinity })
        continue
      }
      // By the campfire it stays, warming itself, till bed
      if (r.atFire) {
        Object.assign(r, { mood: 'stand', until: Infinity })
        continue
      }
      // Come to share a berry, to spar, or to something else of its own
      if (r.doing === 'share') {
        shareArrive(ranch, r, rewards ? perks.berryFriendship : 0)
        continue
      }
      if (PAIRED[r.doing]) {
        pairUp(ranch, r, random)
        continue
      }
      if (DOINGS[r.doing]) {
        arriveAtDoing(r, random)
        continue
      }
      // A water mon in the rain plays in it, never napping, off again soon
      const playing = playsInRain(r)
      const owl = nightOwl(r.name)
      const nap = !playing && !(owl && night) && random() < NAP_ODDS * (owl ? OWL_NAPS : 1)
      // A bat now and then off to nap hanging under the eaves
      const roost = nap && !night && ROOSTERS.includes(dexKey(r.name)) && random() < ROOST_ODDS ? roostFor(r) : null
      if (roost) {
        goDo(r, 'roost', { x: roost.x, y: roost.y }, { perch: roost })
        continue
      }
      Object.assign(r, { mood: nap ? 'nap' : 'stand', berry: false, until: S.tick + Math.round(between(nap ? NAP_TICKS : STAND_TICKS, random) / (playing ? RAIN_PLAY : 1)) })
      continue
    }
    if (S.tick < r.until || (night && r.mood === 'nap' && !owl)) continue
    // Woken with a start, it drops off again, as one Drowzee or Hypno put to sleep does
    if (r.startled || r.doing === 'entranced') {
      Object.assign(r, { mood: 'nap', startled: false, doing: null, until: S.tick + between(NAP_TICKS, random) })
      continue
    }
    // Morning come, each sleeper wakes at a time of its own, the sleepyheads last, and stretches,
    // yawning, a moment
    if (r.toBed && r.mood === 'nap') {
      if (S.nowMs < wakeAt(r.name) || earlyToBed(r, hour)) continue
      Object.assign(r, { toBed: false, mood: 'stand', yawnUntil: S.tick + YAWN_TICKS, until: S.tick + YAWN_TICKS, scribbled: null })
      continue
    }
    // Up in the morning, one with a gag now and then walks up to its nearest neighbor to play
    // it; another goes to stand by one of the others, or at a spot of its own
    r.toBed = false
    r.working = false
    r.doing = null
    r.lovesBerry = false
    // In the rain, all but the water mons shelter by the barn
    r.shelter = isRaining() && !isWaterMon(r.name)
    if (r.shelter) {
      Object.assign(r, { mood: 'walk', target: bedFor(r) })
      continue
    }
    const near = r.mood === 'stand' && gagOf(r.name) ? nearestOther(r) : null
    // Never beside one standing where this one may not, as a pond mon in the water
    if (near && random() < GAG_ODDS && standable(r.name, besideLeft(r, near))) {
      Object.assign(r, { mood: 'walk', gagNext: true, target: besideLeft(r, near) })
      continue
    }
    // A water mon off to a puddle the rain left now and then
    const puddle = isWaterMon(r.name) && !isRaining() && S.tick < (ranch.wetUntil ?? -Infinity) && random() < PUDDLE_ODDS ? byPuddle(r, random) : null
    if (puddle) {
      Object.assign(r, { mood: 'walk', target: puddle })
      continue
    }
    // Now and then off to its chore, to be at it a while where it's done
    if (jobOf(r.name) && random() < CHORE_ODDS) {
      const thing = choreThing(r)
      const target = choreSpot(r, thing)
      // Where the thing is from where it'll stand, so what it does there can rise from it
      const at = thing ? { dx: Math.round((thing.left + thing.right) / 2 - target.x), dy: thing.top - target.y } : null
      Object.assign(r, { mood: 'walk', target, chore: true, choreAt: at })
      saw(r, 'chore')
      continue
    }
    // On your birthday now and then to the cake
    if (!night && !isRaining() && birthdayToday() && random() < PARTY_ODDS && goParty(ranch, r)) continue
    // By day now and then off to the ice cream stand while one serves at it, for a cone
    if (!night && !isRaining() && S.iceWorking && random() < STAND_ODDS && goForIceCream(r)) continue
    if (wayOfItsKind(ranch, r, night, random)) continue
    // A friend out is sought first, now and then to play tag with, one standing near in its zone
    const friends = friendsOf(r.name).map((name) => othersOf(r).find((o) => o.name === name)).filter(Boolean)
    const playmate = night || isRaining() ? null : friends.find((o) => o.mood === 'stand' && !busy(o) && !o.shelter && zoneOf(o.name) === zoneOf(r.name) && apart(o, r) <= TAG_REACH)
    if (playmate && random() < TAG_ODDS) {
      startTag(r, playmate)
      continue
    }
    // Now and then a game of hide-and-seek with those up near it
    if (!night && !isRaining() && random() < SEEK_ODDS && startSeek(ranch, r)) continue
    const friend = friends.length > 0 && random() < SOCIAL_ODDS * 2 ? friends[Math.floor(random() * friends.length)] : random() < SOCIAL_ODDS ? otherAt(r, random) : null
    const by = friend && besideRight(r, friend)
    // Else now and then to its favorite spot
    Object.assign(r, { mood: 'walk', target: by && standable(r.name, by) ? by : random() < FAVORITE_ODDS ? favoriteSpot(r.name) : spotFor(r.name, random) })
    callMate(r, callFamily(r, random), random)
  }
  // A mighty mon's trail behind it on the grass, and paw prints in the snow
  for (const r of ranch.residents) {
    stepTrail(r, r.name, Math.round(r.x), r.y, r.dir < 0)
    stepPrints(ranch, r)
  }
}

// What a mon looks like this frame: walking, its walk turned the way it goes; standing, or
// eating with a hop; or asleep, its eyes shut
const mirrored = (rows) => rows.map((row) => [...row].reverse().join(''))
const bottomGap = (rows) => {
  let gap = 0
  for (let y = rows.length - 1; y >= 0 && !/[^.]/.test(rows[y]); y--) gap++
  return gap
}
export const variantOf = (name) => (S.stats[name]?.variant === 'shiny' ? 'shiny' : 'default')
function residentRows(r) {
  const name = copyOf(r) ?? r.name
  const variant = r.visitor || copyOf(r) ? 'default' : variantOf(r.name)
  const sheet = SPRITES[name].variants[variant]
  // Its eyes shut asleep, as basking in the sun or counting in a game; walking in its sleep, so
  if (r.mood === 'nap' || doingNow(r, 'bask') || doingNow(r, 'count')) return { rows: sleepingFrame(name, 'idle', variant), variant }
  if (r.doing === 'sleepwalk' && r.mood === 'walk') {
    const rows = sleepingFrame(name, 'walk', variant)
    return { rows: r.dir < 0 ? mirrored(rows) : rows, variant }
  }
  const elapsed = (S.tick - r.since) * TICK_MS
  if (r.mood === 'walk' || r.mood === 'leave') {
    const rows = frameAt(sheet.walk, elapsed)
    return { rows: r.dir < 0 ? mirrored(rows) : rows, variant }
  }
  // Standing, it looks at what has its eye, its idle frames facing left
  const rows = frameAt(sheet.idle, elapsed)
  const look = lookAt(r)
  return { rows: look !== null && look > r.x + widthOf(r.name) / 2 ? mirrored(rows) : rows, variant }
}

// A nap's z over a sleeper's head, and a heart over a mon petted or fed
const ZED = ['zzz', '..z', '.z.', 'zzz']
const ZED_COLORS = { dark: 0xc8d0e0, light: 0x6a7a9a }
const HEART = ['h.h', 'hhh', '.h.']
const HEART_COLORS = { dark: 0xff5f9e, light: 0xd8306e }

// A mon's stamps with its feet at ground on column x: its frame, a gag's, a nap's z, a heart; a
// gag played to target, as scene.js plays a team mon's to your mon. Nothing for one a gag hides.
function residentStamps(r, x, ground, target) {
  if (copiesTrainer(r)) return trainerCopy(r, x, ground)
  let { rows, variant } = residentRows(r)
  // Ditto turned into another, in its lavender
  let colors = copyOf(r) ? lavender(COLORS[copyOf(r)].default) : COLORS[r.name][variant]
  const playing = !r.visitor && playsInRain(r)
  const working = r.working && r.mood === 'stand' && !r.visitor ? jobOf(r.name) : null
  let lift = (r.mood === 'eat' && S.tick % 8 < 4) || (playing && r.mood === 'stand' && S.tick % HOP_TICKS < 3) ? 1 : 0
  // Glad of its favorite berry, it hops higher
  if (r.mood === 'eat' && r.lovesBerry && S.tick % 8 < 4) lift += 1
  if (working === 'rocks' && S.tick % ROCK_HOP_TICKS < 4) lift += 2
  // Rolling the snowman's balls, a leap out of the pond, a start
  if (r.building && r.mood === 'stand' && (S.tick + idOf(r.name)) % 10 < 3) lift += 1
  if (!r.visitor && leaping(r)) lift += Math.round(LEAP_HIGH * Math.sin((Math.PI * leapAt(r)) / LEAP_TICKS))
  if (r.startled && r.until - S.tick > STARTLE_TICKS - 6) lift += 2
  lift += doingLift(r)
  // One standing by a water mon blowing bubbles hops after them
  if (!r.visitor && r.mood === 'stand' && !busy(r) && S.tick % 10 < 3 && S.ranch.residents.some((o) => o !== r && blowing(o) && gapOf(o, r) <= BUBBLE_REACH && Math.abs(o.y - r.y) <= 6)) lift += 1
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
  // Sinking into the ground or coming up out of it, the part below cut off; fading away or back
  const sunk = sunkOf(r, rows.length)
  // Hanging under the eaves, upside down from them
  const top = hanging(r) ? eaveRow(barnOf(S.ranch.width)) - bottomGap(rows) : ground - rows.length + bottomGap(rows) - lift + sunk
  if (hanging(r)) rows = rows.toReversed()
  if (sunk > 0) rows = rows.slice(0, Math.max(0, ground - top))
  if (r.mood === 'fade') rows = faded(rows, fadeOf(S.tick - r.fadeAt))
  if (copyOf(r) && copyPuff(r)) rows = faded(rows, 0.5)
  if (rows.length === 0) return [stamp(x + Math.floor(widthOf(r.name) / 2) - 1, ground - 1, ['mm'], MOUND_INKS[theme()])]
  x += doingShift(r)
  // Shaking the drops off, from side to side
  const shaking = r.shakeUntil > S.tick
  if (shaking) x += S.tick % 4 < 2 ? 1 : -1
  // The event's hat, on a face where it is
  if (!r.visitor && !outOfSight(r) && !hanging(r)) stamps.push(...hatOn(rows, x, top))
  // Scribbled on by Jigglypuff, over its face, none while it fades, teleports, or hangs upside down
  if (scribbledNow(r) && !outOfSight(r) && !hanging(r)) stamps.push(scribbleStamp(rows, colors, x, top))
  // Teleporting, the ring of light passing over it
  if (r.mood === 'blink') {
    const ring = ringedRows(rows, colors, S.tick - r.fadeAt)
    stamps.push(stamp(x - 2, top - 2, ring.rows, ring.colors))
  } else stamps.push(stamp(x, top, rows, colors))
  if (shaking) stamps.push(...shakeStamps(x, top, rows[0].length, r.shakeSnow))
  if (r.alertUntil > S.tick) stamps.push(stamp(x + rows[0].length, Math.max(0, top - 2), ALERT, { e: ALERT_INK[theme()] }))
  if (r.atFire && r.mood === 'stand' && !r.visitor) stamps.push(...songStamps(r, x, top, rows[0].length))
  if (r.doing === 'scribble' && !r.visitor) stamps.push(...crossStamps(r, x, top, rows[0].length))
  if (working) stamps.push(...choreStamps(working, { x, top, wide: rows[0].length, ground }, r.choreAt))
  if (!r.visitor) stamps.push(...doingStamps(r, { x, top, wide: rows[0].length, ground }), ...mateStamps(r, { x, top, wide: rows[0].length }))
  if (blowing(r)) stamps.push(...bubbleStamps(r, { x, top, wide: rows[0].length }))
  // Splashing through the puddles
  if (playing && r.mood === 'walk' && S.tick % SPLASH_TICKS < 3) stamps.push(stamp(x - 1, ground - 1, ['s' + '.'.repeat(rows[0].length) + 's'], { s: SPLASH }))
  // Snorlax across the path snores, a big z over it
  if (snoring(r)) stamps.push(stamp(x + rows[0].length - 3, Math.max(0, top - 6 - (Math.floor(S.tick / 20) % 3)), SNORE, { z: ZED_COLORS[theme()] }))
  else if (r.mood === 'nap' || r.doing === 'sleepwalk') stamps.push(...(dreamStamps(r, x + rows[0].length - 2, top) ?? [stamp(x + rows[0].length - 2, Math.max(0, top - 5 - (Math.floor(S.tick / 20) % 3)), ZED, { z: ZED_COLORS[theme()] })]))
  if (r.yawnUntil > S.tick) stamps.push(stamp(x + rows[0].length - 1, Math.max(0, top - 4), YAWN, { z: ZED_COLORS[theme()] }))
  if (r.heartUntil > S.tick) stamps.push(stamp(x + Math.floor(rows[0].length / 2) - 1, Math.max(0, top - 4), HEART, { h: HEART_COLORS[theme()] }))
  // At its chore, standing, its sign over it now and then
  else if (r.mood === 'stand' && !r.visitor && !working && jobOf(r.name) && Math.floor((S.tick - r.since) / SIGN_TICKS) % 2 === 0) {
    const sign = JOB_SIGNS[jobOf(r.name)]
    stamps.push(stamp(x + Math.floor(rows[0].length / 2) - 1, Math.max(0, top - 4), sign.rows, sign.colors))
  }
  return stamps
}
const SIGN_TICKS = 60

// The night owls, the ghosts and the bats: up all night about the meadow, napping more by day
const NIGHT_OWLS = ['gastly', 'haunter', 'gengar', 'zubat', 'golbat', 'crobat']
export const nightOwl = (name) => NIGHT_OWLS.includes(dexKey(name))
const OWL_NAPS = 3

// When a sleeper wakes of a morning: from 6:00 to a quarter past, each at a time of its own that
// day, the sleepyheads twenty minutes on; a yawn over it as it stretches a moment
const SLEEPYHEADS = ['snorlax', 'slowpoke', 'slowbro']
const WAKE_SPREAD = 16
const SLEEPYHEAD_LATE = 20
export function wakeAt(name) {
  const morning = new Date(S.nowMs)
  morning.setHours(6, 0, 0, 0)
  const minutes = (idOf(name + ' ' + morning.toDateString()) % WAKE_SPREAD) + (SLEEPYHEADS.includes(dexKey(name)) ? SLEEPYHEAD_LATE : 0)
  return morning.getTime() + minutes * 60000
}
const YAWN_TICKS = 60
const YAWN = ['.z.', 'z.z', '.z.']

// An Egg two found, lying a while on the grass between them before it's yours
const EGG = ['.ee.', 'esse', 'eees', '.ee.']
const EGG_INKS = { e: 0xf4ecd8, s: 0x6ab04c }
const EGG_SHOW_TICKS = 200
export function eggFound(pair) {
  const two = S.ranch?.residents.filter((r) => pair.includes(r.name)) ?? []
  if (two.length === 0) return
  const x = Math.round(two.reduce((n, r) => n + r.x + widthOf(r.name) / 2, 0) / two.length - EGG[0].length / 2)
  const y = Math.max(...two.map((r) => r.y))
  S.ranch.egg = { x: Math.max(0, Math.min(S.ranch.width - EGG[0].length, x)), y, until: S.tick + EGG_SHOW_TICKS }
}

// The puddles the rain leaves, while it rains and a while after, on the meadow in front of the
// barn and out of the water, a few from a seed of the meadow; a water mon now and then goes and
// stands by one
const PUDDLE_TICKS = 2400
const PUDDLE_ODDS = 1 / 2
const PUDDLES = 4
const PUDDLE = ['.pppp.', 'pPpppp', '.pppp.']
const PUDDLE_INKS = { dark: { p: 0x3a5a88, P: 0x6a8ac0 }, light: { p: 0x8ab4e0, P: 0xc4dcf4 } }
// Whether a box lies on one of the things the levels brought, the campfire, the bench, and the rest,
// or where the ice cream stand's cart stands
const onBrought = (decor, box, pad) => [...decor.tall, ...decor.flat].some((piece) => piece.brought && overlaps(box, piece, pad)) || [decor.spots.get('icecart')].some((cart) => cart && overlaps(box, cart, pad))
let puddlesMade = { key: null, spots: [] }
function puddlesOf(width, height) {
  const key = width + '|' + height + '|' + (S.ranchSeed ?? 1) + '|' + meadowLook()
  if (puddlesMade.key === key) return puddlesMade.spots
  const random = seeded((idOf('puddles ' + key) % 2147483646) + 1)
  const barn = barnOf(width)
  const decor = decorOf(width, height)
  const spots = []
  for (let tries = 0; tries < PUDDLES * 20 && spots.length < PUDDLES; tries++) {
    const x = Math.round(random() * (width - PUDDLE[0].length))
    const y = barn.base + 6 + Math.round(random() * Math.max(0, height - barn.base - 8 - PUDDLE.length))
    const middle = x + PUDDLE[0].length / 2
    const box = { left: x, right: x + PUDDLE[0].length, top: y, base: y + PUDDLE.length }
    if (zoneAt(middle / width, y / height) !== 'meadow' || decor.inPond(middle, y) < 1.5 || onBrought(decor, box, 1) || spots.some((s) => Math.abs(s.x - x) < 10 && Math.abs(s.y - y) < 6)) continue
    spots.push({ x, y })
  }
  puddlesMade = { key, spots }
  return spots
}
function byPuddle(r, random) {
  const spots = puddlesOf(S.ranch.width, S.ranch.height)
  if (spots.length === 0) return null
  const p = spots[Math.floor(random() * spots.length)]
  const spot = { x: Math.max(0, Math.min(S.ranch.width - widthOf(r.name), p.x + PUDDLE[0].length + 1)), y: Math.min(S.ranch.height, p.y + PUDDLE.length) }
  return standable(r.name, spot) ? spot : null
}

// A step or two toward where a mon is going, turned the way it goes; one asleep across its way it
// walks round (roundStep); going where that one lies, it waits beside it
function walkOn(r, pace) {
  for (let k = 0; k < pace && (r.x !== r.target.x || r.y !== r.target.y); k++) {
    const dx = Math.sign(r.target.x - r.x)
    const lying = lyingIn(r, r.x + dx, r.y + Math.sign(r.target.y - r.y))
    if (lying && lyingIn(r, r.target.x, r.target.y) === lying) return
    if (lying) {
      roundStep(r, lying)
      continue
    }
    if (dx !== 0) r.dir = dx
    r.x += dx
    r.y += Math.sign(r.target.y - r.y)
  }
}
// One asleep across the path that a mon would step into, its feet within a few rows of its depth
const lyingIn = (r, x, y) => S.ranch.residents.find((o) => o !== r && doingNow(o, 'path') && o.mood === 'nap' && Math.abs(o.y - y) <= 3 && acrossOf(r, x, o))
// How wide one walking is: a mon its sprite, your trainer its own
const wideOf = (r) => r.wide ?? widthOf(r.name)
// Whether a mon at column x is across from another, the two overlapping side to side
const acrossOf = (r, x, o) => x < o.x + widthOf(o.name) && x + wideOf(r) > o.x
// A step round one lying in a mon's way: going to its other side in depth, out past its nearer end
// and then on past it; else further off in depth on the side it's on, along it till it's by
function roundStep(r, lying) {
  const side = Math.sign(r.y - lying.y)
  const crossing = Math.abs(r.target.y - lying.y) > 3 && side !== Math.sign(r.target.y - lying.y)
  if (crossing && acrossOf(r, r.x, lying)) r.x += r.x + wideOf(r) / 2 < lying.x + widthOf(lying.name) / 2 ? -1 : 1
  else if (crossing) r.y += Math.sign(r.target.y - r.y)
  else {
    const off = side || (r.target.y < lying.y ? -1 : 1)
    r.y += r.y + off > S.ranch.height ? -1 : off
  }
}

// What has a standing mon's eye: the one it stopped for, else a berry lying, a visitor on the
// meadow, the campfire lit; null for none, as for one at its chore or the snowman
function lookAt(r) {
  if (r.visitor || r.mood !== 'stand' || r.working || r.building) return null
  // Its back to the pond fishing, at the tree it trains by
  if (doingNow(r, 'fish')) return r.fishSide > 0 ? r.x - 1 : r.x + widthOf(r.name) + 1
  if (doingNow(r, 'train')) return (r.tree.left + r.tree.right) / 2
  if (doingNow(r, 'trainer') && S.ranch.trainer) return S.ranch.trainer.x + S.ranch.trainer.wide / 2
  const moon = doingNow(r, 'moon') ? moonOnPond() : null
  if (moon) return moon.x
  const cake = doingNow(r, 'party') ? cakeAt(S.ranch) : null
  if (cake) return cake.x + CAKE[0].length / 2
  const { residents, berry, visitor, width, height } = S.ranch
  const other = S.tick < (r.meetUntil ?? 0) && residents.find((o) => o.name === r.meetWith)
  if (other) return other.x + widthOf(other.name) / 2
  if (berry) return berry.x + BERRIES[berry.kind].rows[0].length / 2
  if (visitor && visitor.x >= 0 && visitor.x <= width - widthOf(visitor.name)) return visitor.x + widthOf(visitor.name) / 2
  const fire = litFire(width, height)
  return fire ? (fire.pit.left + fire.pit.right) / 2 : null
}
// A berry dropped or a visitor come, those standing near look up, a "!" over them a moment
const ALERT = ['e', 'e', 'e', '.', 'e']
const ALERT_INK = { dark: 0xfff07a, light: 0xc87a00 }
const ALERT_TICKS = 30
const ALERT_REACH = 50
function lookUp(ranch, at) {
  for (const r of ranch.residents) if (r.mood === 'stand' && !busy(r) && apart({ x: r.x + widthOf(r.name) / 2, y: r.y }, at) <= ALERT_REACH) r.alertUntil = S.tick + ALERT_TICKS
}

// One come out of the barn's door by day is welcomed: its friends out first, else those nearest,
// up to GREETERS of them, walk over to stand beside it, glad of each other, as it waits a while
// at the door looking at the first
const GREETERS = 2
const GREET_WAIT = 600
const GREET_STAY = 120
const GLAD_TICKS = 60
function welcome(ranch, newcomer) {
  if (NIGHT(new Date(S.nowMs).getHours()) || isRaining()) return
  const friends = friendsOf(newcomer.name)
  const nearness = (o) => (friends.includes(o.name) ? -1e6 : 0) + apart(o, newcomer)
  const free = ranch.residents.filter((o) => (o.mood === 'stand' || o.mood === 'walk') && !busy(o) && !o.shelter)
  const sides = [besideRight, besideLeft]
  const going = []
  for (const greeter of free.toSorted((a, b) => nearness(a) - nearness(b)).slice(0, GREETERS)) {
    const spot = sides[going.length](greeter, newcomer)
    if (!standable(greeter.name, spot)) continue
    Object.assign(greeter, { mood: 'walk', target: spot, greet: newcomer.name })
    going.push(greeter)
  }
  if (going.length > 0) Object.assign(newcomer, { mood: 'stand', until: S.tick + GREET_WAIT, meetWith: going[0].name, meetUntil: S.tick + GREET_WAIT })
}

// Two friends that pass each other stop face to face a moment, a heart between them; each pair so
// often at most
const MEET_REACH = 12
const MEET_TICKS = 100
const MEET_AGAIN = 6000
function friendsMeet(ranch) {
  const up = ranch.residents.filter((r) => (r.mood === 'walk' || r.mood === 'stand') && !busy(r) && !r.shelter)
  for (const a of up) {
    for (const b of up) {
      if (a.name >= b.name || (a.mood !== 'walk' && b.mood !== 'walk') || !friendsOf(a.name).includes(b.name)) continue
      const key = palKey(a.name, b.name)
      if (Math.abs(a.y - b.y) > 4 || gapOf(a, b) > MEET_REACH || S.tick < (ranch.met?.[key] ?? 0)) continue
      ranch.met = { ...ranch.met, [key]: S.tick + MEET_AGAIN }
      for (const [r, o] of [[a, b], [b, a]]) Object.assign(r, { mood: 'stand', meetWith: o.name, meetUntil: S.tick + MEET_TICKS, until: S.tick + MEET_TICKS })
      const middle = (a.x + widthOf(a.name) / 2 + b.x + widthOf(b.name) / 2) / 2
      const top = Math.min(a.y - heightOf(a.name), b.y - heightOf(b.name))
      ranch.hearts = [...(ranch.hearts ?? []).filter((h) => S.tick < h.until), { x: Math.round(middle) - 1, y: Math.max(0, top - 3), until: S.tick + MEET_TICKS }]
      return
    }
  }
}

// The rain over, the mons it caught shake the drops off, all but the water ones, as does one a leap
// from the pond splashes; the snow over, the flakes, all but the ice ones; a rain or snow long
// over by the time the meadow is looked at again, none
const SHAKE_TICKS = 40
const SHAKE_FRESH = 100
const FLAKE = { dark: 0xf0f6ff, light: 0xb8c8dc }
const isIceMon = (name) => (MON_TYPES[dexKey(name)] ?? []).includes('Ice')
function shakeOffRain(ranch) {
  if (isRaining()) {
    Object.assign(ranch, { rainedAt: S.tick, snowed: isSnowing(S.nowMs) })
    return
  }
  if (ranch.rainedAt === undefined) return
  const caught = (r) => (ranch.snowed ? !isIceMon(r.name) : !isWaterMon(r.name)) && r.mood !== 'nap' && r.mood !== 'leave'
  if (S.tick - ranch.rainedAt <= SHAKE_FRESH) for (const r of ranch.residents) if (caught(r)) Object.assign(r, { shakeUntil: S.tick + SHAKE_TICKS, shakeSnow: ranch.snowed })
  ranch.rainedAt = undefined
}
function shakeStamps(x, top, wide, snow) {
  return [0, 1, 2, 3].map((k) => {
    const out = (S.tick + k * 2) % 6
    return stamp(k % 2 === 0 ? x - 1 - out : x + wide + out, top + 2 + k * 2 - Math.floor(out / 2), ['s'], { s: snow ? FLAKE[theme()] : SPLASH })
  })
}

// Now and then a sleeper dreams: of a friend, a heart in its bubble, else of its favorite berry
const DREAM_EVERY = 400
const DREAM_SHOW = 120
const DREAM = ['.ooooo.', 'o.....o', 'o.....o', 'o.....o', '.ooooo.', 'o......']
const BERRY_DREAM = ['.k.', 'bBb', '.b.']
function dreamStamps(r, x, top) {
  const at = S.tick + idOf(r.name)
  if (r.visitor || at % DREAM_EVERY >= DREAM_SHOW) return null
  const y = Math.max(0, top - DREAM.length - 1)
  const friend = friendsOf(r.name).length > 0 && Math.floor(at / DREAM_EVERY) % 2 === 0
  const berry = BERRIES.find((b) => b.name === favoriteBerryOf(r.name)) ?? BERRIES[0]
  const icon = friend ? stamp(x + 2, y + 1, HEART, { h: HEART_COLORS[theme()] }) : stamp(x + 2, y + 1, BERRY_DREAM, berry.colors)
  return [icon, stamp(x, y, DREAM, { o: ZED_COLORS[theme()] })]
}

// Two friends up play tag a while: the one it runs after the other twice as fast, and catching it
// is the one run after, the new one counting a moment first; done, glad of it
const TAG_ODDS = 1 / 6
const TAG_REACH = 60
const TAG_TICKS = 600
const TAG_CATCH = 3
const TAG_COUNT = 40
const TAG_FLEE = 30
function startTag(r, other) {
  const until = S.tick + TAG_TICKS
  Object.assign(r, { mood: 'walk', target: { x: r.x, y: r.y }, tag: { with: other.name, chasing: true, until, wait: S.tick + TAG_COUNT } })
  Object.assign(other, { mood: 'walk', target: { x: other.x, y: other.y }, tag: { with: r.name, chasing: false, until, wait: 0 } })
}
function endTag(r, other, glad) {
  for (const m of [r, other].filter(Boolean)) {
    m.tag = null
    if (glad) Object.assign(m, { mood: 'stand', until: S.tick + MEET_TICKS, heartUntil: S.tick + GLAD_TICKS })
  }
}
function tagStep(r, random) {
  const other = S.ranch.residents.find((o) => o.name === r.tag.with)
  const { chasing, wait } = r.tag
  if (chasing && S.tick < wait) return
  if (chasing) r.target = { x: other.x, y: other.y }
  else if (r.x === r.target.x && r.y === r.target.y) r.target = fleeFrom(r, other, random)
  walkOn(r, chasing ? 2 : 1)
  if (!chasing || gapOf(r, other) > TAG_CATCH || Math.abs(r.y - other.y) > 4) return
  r.tag = { ...r.tag, chasing: false }
  other.tag = { ...other.tag, chasing: true, wait: S.tick + TAG_COUNT }
  r.target = fleeFrom(r, other, random)
}
// Away from the one after it, a little up or down, else, cornered or off where it may stand, a spot
// of its own
function fleeFrom(r, other, random) {
  const { width, height } = S.ranch
  const away = Math.sign(r.x - other.x) || 1
  // The meadow's mons in front of the barn, as their spots are
  const top = zoneOf(r.name) === 'meadow' ? barnOf(width).base + 1 : 0
  const spot = { x: Math.max(0, Math.min(width - widthOf(r.name), Math.round(r.x + away * TAG_FLEE))), y: Math.max(heightOf(r.name), top, Math.min(height, Math.round(r.y + (random() - 0.5) * 20))) }
  return spot.x !== r.x && standable(r.name, spot) ? spot : spotFor(r.name, random)
}

// A mon's way of its kind, now and then, as it decides where to go: a flier off to a perch, a
// digger underground, a ghost fading away; true as it's off to it
function wayOfItsKind(ranch, r, night, random) {
  const kind = dexKey(r.name)
  if (flies(r.name) && random() < PERCH_ODDS) {
    const perch = perchFor(r, random)
    if (!perch) return false
    Object.assign(r, { mood: 'walk', target: { x: perch.x, y: perch.y }, perch })
    saw(r, 'perch')
    return true
  }
  if (DIGGERS.includes(kind) && random() < DIG_ODDS) {
    moundAt(ranch, r)
    Object.assign(r, { mood: 'dig', digAt: S.tick, target: spotFor(r.name, random) })
    saw(r, 'dig')
    return true
  }
  if (GHOSTS.includes(kind) && random() < FADE_ODDS) {
    const sleeper = night && random() < SCARE_ODDS ? othersOf(r).find((o) => o.mood === 'nap' && o.toBed) : null
    const spot = sleeper && [besideLeft(r, sleeper), besideRight(r, sleeper)].find((at) => standable(r.name, at))
    Object.assign(r, { mood: 'fade', fadeAt: S.tick, target: spot || spotFor(r.name, random), scare: spot ? sleeper.name : null })
    saw(r, 'fade')
    return true
  }
  if (night && nightOwl(r.name) && random() < MOON_ODDS) {
    const shore = moonShore(r)
    if (!shore) return false
    goDo(r, 'moon', shore)
    return true
  }
  if (blinks(r.name) && random() < BLINK_ODDS) {
    Object.assign(r, { mood: 'blink', fadeAt: S.tick, target: spotFor(r.name, random), scare: null })
    saw(r, 'blink')
    return true
  }
  if (kind === 'ditto' && !copyOf(r) && random() < COPY_ODDS) {
    const near = nearestOther(r)
    if (!near) return false
    Object.assign(r, { mood: 'walk', target: spotFor(r.name, random), copyOf: near.name, copyAt: S.tick, copyUntil: S.tick + between(COPY_TICKS, random) })
    return true
  }
  if (PATH_SLEEPERS.includes(kind) && !night && random() < PATH_NAP_ODDS) {
    const spot = pathSpot(r, random)
    if (!spot) return false
    goDo(r, 'path', spot)
    return true
  }
  if (FISHERS.includes(kind) && !night && random() < FISH_ODDS) {
    const fishing = fishSpot(r, random)
    if (!fishing) return false
    goDo(r, 'fish', fishing.spot, { fishSide: fishing.side })
    return true
  }
  if (fights(r.name) && !night && random() < TRAIN_ODDS) return train(r)
  if (HYPNOTISTS.includes(kind) && !night && random() < HYPNO_ODDS) return pairWith(r, 'hypno', () => true)
  if (isWaterMon(r.name) && !night && random() < SQUIRT_ODDS && pairWith(r, 'squirt', (o) => friendsOf(r.name).includes(o.name) && isFireMon(o.name))) return true
  if (basks(r.name) && !night && inBaskHours() && random() < BASK_ODDS) {
    Object.assign(r, { mood: 'stand', doing: 'bask', doingAt: S.tick, until: S.tick + between(BASK_TICKS, random) })
    return true
  }
  return false
}

// The fliers fly: up off the ground as they go, a shadow under them, and now and then off to perch
// on the barn's roof or a treetop, one to a perch
const FLY_HEIGHT = 8
const PERCH_ODDS = 1 / 3
const SHADOW = { dark: 0x1a2a1c, light: 0x8aa88a }
// Where a flier may perch: the roof's ridge over the door and each treetop, as the spot on the
// ground under it and how high over that its feet are
function perches(width, height) {
  const barn = barnOf(width)
  const ridge = barn.top + (barnStage().vane ? VANE.length : 0) + 2
  const trees = decorOf(width, height).tall.filter((piece) => [TREE, SNOW_PINE, PALM].includes(piece.art))
  return [{ key: 'barn', x: barn.door, feet: ridge, y: barn.base + 1 }, ...trees.map((piece) => ({ key: 'tree ' + piece.left + ' ' + piece.top, x: (piece.left + piece.right) / 2, feet: piece.top + 2, y: Math.min(height, piece.base + 1) }))]
}
// The perch a flier is going to or sits on, while that's where it's going
const perchedNow = (r) => (r.perch && r.target && r.target.x === r.perch.x && r.target.y === r.perch.y ? r.perch : null)
function perchFor(r, random) {
  const { width, height, residents } = S.ranch
  const wide = widthOf(r.name)
  const taken = residents.filter((o) => o !== r).map((o) => perchedNow(o)?.key)
  const free = perches(width, height).filter((p) => !taken.includes(p.key))
  if (free.length === 0) return null
  const p = free[Math.floor(random() * free.length)]
  return { key: p.key, x: Math.max(0, Math.min(width - wide, Math.round(p.x - wide / 2))), y: p.y, high: p.y - p.feet }
}
// How high a flier is: up as it goes, as high as its perch on the way there, on it as it sits
// there, else on the ground; a pixel every other tick
function flyHeight(r) {
  const perch = perchedNow(r)
  const going = r.mood === 'walk' || r.mood === 'leave'
  const goal = going ? Math.max(FLY_HEIGHT, perch?.high ?? 0) : perch && r.x === perch.x && r.y === perch.y ? perch.high : 0
  if (S.tick % 2 === 0) r.air = (r.air ?? 0) + Math.sign(goal - (r.air ?? 0))
}

// The diggers go underground now and then, sinking where they stand and coming up at a spot of
// their zone, a mound left where each went in and came out
const DIGGERS = ['diglett', 'dugtrio', 'sandshrew', 'sandslash']
const DIG_ODDS = 1 / 3
const MOUND_TICKS = 2400
const MOUND = ['.mm.', 'mMmm']
const MOUND_INKS = { dark: { m: 0x5a3e24, M: 0x7a5a36 }, light: { m: 0x9a7a50, M: 0xb89a6a } }
function moundAt(ranch, r) {
  ranch.mounds = [...(ranch.mounds ?? []).filter((m) => S.tick < m.until), { x: Math.round(r.x + widthOf(r.name) / 2 - 2), y: r.y, until: S.tick + MOUND_TICKS }]
}
// How many of its pixel rows are under the ground: going down a row a tick, coming up the same
function sunkOf(r, tall) {
  if (r.mood === 'dig') return Math.min(tall, S.tick - r.digAt)
  return r.riseAt !== undefined ? Math.max(0, tall - (S.tick - r.riseAt)) : 0
}

// The ghosts fade away now and then and come back at a spot of their zone; at night, now and then,
// beside a sleeper, which wakes with a start, the two looking at each other, and drops off again
const GHOSTS = ['gastly', 'haunter', 'gengar']
const FADE_ODDS = 1 / 3
const FADE_TICKS = 20
const SCARE_ODDS = 1 / 4
const STARTLE_TICKS = 40
const fadeOf = (t) => (t < FADE_TICKS ? t / FADE_TICKS : Math.max(0, 1 - (t - FADE_TICKS) / FADE_TICKS))
const faded = (rows, fade) => (fade > 0 ? rows.map((row, py) => [...row].map((c, px) => (fadeOrder(px, py) < fade ? '.' : c)).join('')) : rows)
function fadeOn(ranch, r, random) {
  const t = S.tick - r.fadeAt
  const span = r.mood === 'blink' ? TELEPORT_TICKS : FADE_TICKS
  if (t >= span) Object.assign(r, { x: r.target.x, y: r.target.y })
  if (t < 2 * span) return
  Object.assign(r, { mood: 'stand', until: S.tick + between(STAND_TICKS, random) })
  const sleeper = r.scare && ranch.residents.find((o) => o.name === r.scare && o.mood === 'nap')
  r.scare = null
  if (!sleeper) return
  Object.assign(sleeper, { mood: 'stand', startled: true, alertUntil: S.tick + STARTLE_TICKS, until: S.tick + STARTLE_TICKS, meetWith: r.name, meetUntil: S.tick + STARTLE_TICKS })
  Object.assign(r, { meetWith: sleeper.name, meetUntil: S.tick + STARTLE_TICKS })
  saw(r, 'scare')
}

// The pond alive: a ring spreading on the water now and then, and the mons standing in their water
// leaping out of it, Magikarp most often, splashing one that stands close by, which shakes it off
const RIPPLES = 3
const RIPPLE_EVERY = 160
const RIPPLE_STEP = 8
const RIPPLE = [['l'], ['.l.', 'l.l', '.l.'], ['.lll.', 'l...l', '.lll.']]
const LEAP_EVERY = { magikarp: 240 }
const LEAP_EVERY_ANY = 800
const LEAP_TICKS = 16
const LEAP_HIGH = 7
const SPLASH_REACH = 10
function inWater(r) {
  const { width, height } = S.ranch
  const zone = zoneOf(r.name)
  return decorOf(width, height).waters.some((water) => water.zone === zone && water.into(r.x + widthOf(r.name) / 2, r.y) < 1)
}
const leapAt = (r) => (S.tick + idOf(r.name) * 7) % (LEAP_EVERY[dexKey(r.name)] ?? LEAP_EVERY_ANY)
const leaping = (r) => r.mood === 'stand' && leapAt(r) < LEAP_TICKS && inWater(r)
function splashed(ranch) {
  for (const r of ranch.residents) {
    if (r.mood !== 'stand' || leapAt(r) !== LEAP_TICKS || !inWater(r)) continue
    saw(r, 'leap')
    for (const o of ranch.residents) {
      if (o !== r && !isWaterMon(o.name) && o.mood !== 'nap' && Math.abs(o.y - r.y) <= 6 && gapOf(r, o) <= SPLASH_REACH) Object.assign(o, { shakeUntil: S.tick + SHAKE_TICKS, alertUntil: S.tick + ALERT_TICKS })
    }
  }
}
// Spots well inside the waters, a few pixels apart, for the rings that spread now and then
let waterMade = { key: null, spots: [] }
function waterSpots(width, height) {
  const key = width + '|' + height + '|' + (S.ranchSeed ?? 1) + '|' + meadowLook()
  if (waterMade.key === key) return waterMade.spots
  const spots = []
  for (const water of decorOf(width, height).waters) {
    for (let y = water.box.top; y <= water.box.base; y += 3) for (let x = water.box.left; x <= water.box.right; x += 3) if (water.into(x, y) < 0.6) spots.push([x, y])
  }
  waterMade = { key, spots }
  return spots
}
function pondStamps(width, height) {
  const inks = { l: DECOR_INKS[theme()].l }
  const ring = (x, y, stage) => stamp(Math.round(x) - (RIPPLE[stage][0].length >> 1), y - (RIPPLE[stage].length >> 1), RIPPLE[stage], inks)
  const rings = []
  for (const r of S.ranch.residents) {
    const after = leapAt(r) - LEAP_TICKS
    if (r.mood === 'stand' && after >= 0 && after < RIPPLE.length * RIPPLE_STEP && inWater(r)) rings.push(ring(r.x + widthOf(r.name) / 2, r.y - 1, Math.floor(after / RIPPLE_STEP)))
  }
  // None on a meadow with no mons out, as the weather
  const spots = S.ranch.residents.length > 0 ? waterSpots(width, height) : []
  for (let k = 0; k < RIPPLES && spots.length > 0; k++) {
    const t = S.tick + k * 53
    const stage = Math.floor((t % RIPPLE_EVERY) / RIPPLE_STEP)
    if (stage >= RIPPLE.length) continue
    const [x, y] = spots[Math.floor(scatter(k + 1, Math.floor(t / RIPPLE_EVERY)) * spots.length)]
    rings.push(ring(x, y, stage))
  }
  return rings
}

// Snow falling by day, two of the mons up build a snowman on the meadow in front of the barn, at a
// spot of the day's: a ball, a bigger one, its head, its hat, over BUILD_TICKS; it stands the rest
// of the day, one a day
const SNOW_BUILDERS = 2
const BUILD_TICKS = 2400
// How many of its rows from the top each stage leaves off
const SNOWMAN_FROM = [5, 4, 2, 0]
const SNOWMAN_FRONT = 24
const SNOWMAN_TRIES = 40
function snowmanDay(ranch, night) {
  const day = new Date(S.nowMs).toDateString()
  if (!night && isSnowing(S.nowMs) && ranch.snowman?.day !== day) startSnowman(ranch, day)
  if (ranch.snowman && S.tick - ranch.snowman.start >= BUILD_TICKS) {
    for (const r of ranch.residents) if (r.building) Object.assign(r, { building: false, until: S.tick, heartUntil: S.tick + GLAD_TICKS })
  }
}
// None up to build it yet, it waits for one; no spot for it on the meadow, none that day
function startSnowman(ranch, day) {
  const free = ranch.residents.filter((r) => (r.mood === 'stand' || r.mood === 'walk') && !busy(r))
  if (free.length === 0) return
  const spot = snowmanSpot(ranch, day)
  if (!spot) {
    ranch.snowman = { day, x: null, start: S.tick }
    return
  }
  const near = (r) => Math.hypot(r.x - spot.x, r.y - spot.y)
  const builders = free.sort((a, b) => near(a) - near(b)).slice(0, SNOW_BUILDERS)
  const wide = SNOWMAN[0].length
  builders.forEach((r, k) => {
    const side = { x: k === 0 ? spot.x - widthOf(r.name) - 1 : spot.x + wide + 1, y: spot.y }
    if (side.x >= 0 && side.x <= ranch.width - widthOf(r.name) && standable(r.name, side)) Object.assign(r, { mood: 'walk', target: side, building: true, shelter: false })
  })
  ranch.snowman = { ...spot, day, start: S.tick }
}
const snowmanSpot = (ranch, day) => frontSpot(ranch, 'snowman ' + day, sizeOf(SNOWMAN))
// A spot on the meadow well in front of the barn for a thing [wide, tall], from a seed of key: out
// of the water and off what the levels brought and the boxes taken; null for none
function frontSpot(ranch, key, size, taken = []) {
  const { width, height } = ranch
  const random = seeded((idOf(key + ' ' + (S.ranchSeed ?? 1)) % 2147483646) + 1)
  const barn = barnOf(width)
  const decor = decorOf(width, height)
  const [wide] = size
  for (let tries = 0; tries < SNOWMAN_TRIES; tries++) {
    const x = Math.round(random() * (width - wide))
    const y = barn.base + SNOWMAN_FRONT + Math.round(random() * Math.max(0, height - barn.base - SNOWMAN_FRONT))
    const box = artBox({ x, y }, size)
    if (y <= height && zoneAt((x + wide / 2) / width, y / height) === 'meadow' && decor.inPond(x + wide / 2, y) >= 1.5 && !onBrought(decor, box, 2) && !taken.some((other) => overlaps(box, other, 2))) return { x, y }
  }
  return null
}
const sizeOf = (art) => [art[0].length, art.length]
const artBox = (spot, [wide, tall]) => ({ left: spot.x, right: spot.x + wide, top: spot.y - tall, base: spot.y })
function snowmanStamps() {
  const s = S.ranch.snowman
  if (!s || s.x === null || s.day !== new Date(S.nowMs).toDateString()) return []
  const rows = SNOWMAN.slice(SNOWMAN_FROM[Math.min(SNOWMAN_FROM.length - 1, Math.floor((S.tick - s.start) / (BUILD_TICKS / SNOWMAN_FROM.length)))])
  return [{ y: s.y, stamps: [stamp(s.x, s.y - rows.length, rows, DECOR_INKS[theme()])] }]
}

// What a mon does once where its doing has taken it, for those it stays at a while: its mood
// there and how long, null for till it's called off; on its way there its doingAt is null
const DOINGS = {
  roost: { mood: 'nap', ticks: [1200, 2400] },
  path: { mood: 'nap', ticks: [2400, 4800] },
  fish: { mood: 'stand', ticks: [1200, 2400] },
  train: { mood: 'stand', ticks: [400, 800] },
  hide: { mood: 'stand', ticks: null },
  seek: { mood: 'stand', ticks: null },
  found: { mood: 'stand', ticks: null },
  trainer: { mood: 'stand', ticks: null },
  party: { mood: 'stand', ticks: [400, 800] },
  moon: { mood: 'stand', ticks: [400, 800] },
  cone: { mood: 'stand', ticks: [400, 800] },
}
const doingNow = (r, doing) => r.doing === doing && r.doingAt !== null && r.doingAt !== undefined

// The ice cream stand's guests: one now and then off to stand beside its cart, either side of it,
// a little in front, a cone in its hand once there, no more than GUESTS_MOST at once
const STAND_ODDS = 1 / 10
const GUESTS_MOST = 2
function goForIceCream(r) {
  const { width, height, residents } = S.ranch
  const cart = S.iceWorking ? decorOf(width, height).spots.get('icecart') : null
  if (!cart || residents.filter((o) => o.doing === 'cone').length >= GUESTS_MOST) return false
  const w = widthOf(r.name)
  const y = Math.min(height, cart.base + 2)
  // A side another guest took left to it
  const right = (x) => x > (cart.left + cart.right) / 2
  const taken = residents.filter((o) => o.doing === 'cone' && o.target).map((o) => right(o.target.x))
  const at = [cart.right - CART_INSET + 1, cart.left + CART_INSET - w - 1].filter((x) => !taken.includes(right(x))).map((x) => ({ x, y })).find((p) => p.x >= 0 && p.x <= width - w && standable(r.name, p))
  if (!at) return false
  goDo(r, 'cone', at)
  return true
}
// The cart where the meadow keeps its room while the stand is up, the one serving behind its counter,
// its parasol snowed on in winter; among the mons by its base, so one in front stands over it
function standStamps(width, height) {
  const spot = S.iceCart ? decorOf(width, height).spots.get('icecart') : null
  if (!spot) return []
  const name = S.iceWorking && S.stats[S.iceWorking] ? S.iceWorking : null
  const idle = name ? SPRITES[name].variants[variantOf(name)].idle : null
  const server = name ? { rows: mirrored(frameAt(idle, S.tick * TICK_MS)), colors: COLORS[name][variantOf(name)], eyesBottom: eyesBottomOf(name, variantOf(name), idle), lift: SERVER_LIFTS[name] } : null
  return [{ y: spot.base, stamps: cartStamps({ left: spot.left + CART_INSET, base: spot.base - 1, server, rise: spot.rise, snow: seasonOf(S.nowMs) === 'winter' || isSnowing(S.nowMs), look: theme() }) }]
}
function goDo(r, doing, target, more = {}) {
  Object.assign(r, { mood: 'walk', target, doing, doingAt: null, ...more })
}
function arriveAtDoing(r, random) {
  const { mood, ticks } = DOINGS[r.doing]
  Object.assign(r, { mood, doingAt: S.tick, until: ticks ? S.tick + between(ticks, random) : Infinity })
  saw(r, r.doing === 'trainer' && r.copyTrainer ? 'trainerCopy' : r.doing)
}
// What a mon does, seen for its kind's research
const saw = (r, event) => researchSaw(r.name, event)
const middleOf = (piece) => ({ x: (piece.left + piece.right) / 2, y: piece.base })
const firstType = (name) => (MON_TYPES[dexKey(name)] ?? [])[0]

// The bats, now and then off to nap by day, hang upside down under the barn's eaves to, at a corner
// no other hangs at, flying off after
const ROOSTERS = ['zubat', 'golbat', 'crobat']
const ROOST_ODDS = 1 / 2
const eaveRow = (barn) => barn.top + (barnStage().vane ? VANE.length : 0) + barnStage().roof
function roostFor(r) {
  const barn = barnOf(S.ranch.width)
  const w = widthOf(r.name)
  const taken = S.ranch.residents.filter((o) => o !== r && o.doing === 'roost').map((o) => o.perch?.x)
  const x = [barn.left + 1, barn.left + barnStage().wide - 1 - w].find((at) => !taken.includes(at))
  if (x === undefined) return null
  const y = barn.base + 1
  return { key: 'eaves ' + x, x, y, high: y - eaveRow(barn) - heightOf(r.name) }
}
const hanging = (r) => doingNow(r, 'roost') && r.mood === 'nap'

// The Psychic ones, Psychic first, now and then teleport to where they're going: the ring of light
// sinking over them, then rising from their feet there, as on the scene
const blinks = (name) => firstType(name) === 'Psychic'
const BLINK_ODDS = 1 / 3
// A body's rows as the ring passing over it has them, two pixels round it for the ring, and the
// inks for the ring's two
function ringedRows(rows, colors, t) {
  const coming = t >= TELEPORT_TICKS
  const body = { left: 0, right: rows[0].length - 1, top: 0, bottom: rows.length - 1 }
  const done = Math.min(1, (coming ? t - TELEPORT_TICKS : t) / TELEPORT_TICKS)
  const draw = teleported((x, y) => rows[y]?.[x] ?? '.', body, ringRow(body, done, coming))
  const inks = { ...colors }
  const keys = new Map()
  const keyOf = (ink) => {
    if (!keys.has(ink)) keys.set(ink, String.fromCharCode(0x2460 + keys.size))
    inks[keys.get(ink)] = ink
    return keys.get(ink)
  }
  const out = Array.from({ length: rows.length + 4 }, (_, py) =>
    Array.from({ length: rows[0].length + 4 }, (_, px) => {
      const c = draw(px - 2, py - 2)
      return c === null ? '.' : typeof c === 'number' ? keyOf(c) : c
    }).join(''),
  )
  return { rows: out, colors: inks }
}

// Ditto now and then turns into the mon nearest it a while, in a lavender all its own, going about
// as it; half there a moment as it turns and as it turns back
const COPY_ODDS = 1 / 3
const COPY_TICKS = [2400, 4800]
const COPY_PUFF = 20
const LAVENDER = [[0x4a, 0x2e, 0x6a], [0xf2, 0xdc, 0xff]]
const copyOf = (r) => (!r.visitor && r.copyOf && S.tick < r.copyUntil && SPRITES[r.copyOf] ? r.copyOf : null)
const copyPuff = (r) => S.tick - r.copyAt < COPY_PUFF || r.copyUntil - S.tick <= COPY_PUFF
function lavender(colors) {
  const tint = (ink) => {
    const light = (((ink >> 16) & 255) * 0.3 + ((ink >> 8) & 255) * 0.59 + (ink & 255) * 0.11) / 255
    return LAVENDER[0].reduce((sum, low, k) => sum * 256 + Math.round(low + (LAVENDER[1][k] - low) * light), 0)
  }
  return Object.fromEntries(Object.entries(colors).map(([key, ink]) => [key, typeof ink === 'number' ? tint(ink) : ink]))
}

// Snorlax now and then lies down across the path for a long nap by day, snoring, a big z over it
// and its belly rising, and the others walk round it
const PATH_SLEEPERS = ['snorlax']
const PATH_NAP_ODDS = 1 / 3
const PATH_TRIES = 20
const SNORE = ['zzzz', '...z', '..z.', '.z..', 'zzzz']
const snoring = (r) => doingNow(r, 'path') && r.mood === 'nap'
function pathSpot(r, random) {
  const { width, height } = S.ranch
  const { pathMiddle } = decorOf(width, height)
  const barn = barnOf(width)
  const w = widthOf(r.name)
  for (let tries = 0; tries < PATH_TRIES; tries++) {
    const y = Math.min(height, Math.max(heightOf(r.name), barn.base + 8 + Math.round(random() * Math.max(0, height - barn.base - 8))))
    const spot = { x: Math.max(0, Math.min(width - w, Math.round(pathMiddle(y) - w / 2))), y }
    if (standable(r.name, spot)) return spot
  }
  return null
}

// Slowpoke and Slowbro now and then fish with their tails by the pond, their backs to it: now and
// then a bite, a splash at the tail, and only a while after a "!" as it notices
const FISHERS = ['slowpoke', 'slowbro']
const FISH_ODDS = 1 / 3
const FISH_TRIES = 80
const BITE_EVERY = 400
const BITE_SPLASH = 16
const BITE_SLOW = 60
function fishSpot(r, random) {
  const { width, height } = S.ranch
  const pond = decorOf(width, height).waters.find((water) => water.zone === 'pond')
  if (!pond) return null
  const w = widthOf(r.name)
  for (let tries = 0; tries < FISH_TRIES; tries++) {
    const spot = { x: Math.round(pond.box.left - w + random() * (pond.box.right - pond.box.left + w)), y: Math.round(pond.box.top + random() * (pond.box.base - pond.box.top)) }
    const feet = pond.into(spot.x + w / 2, spot.y)
    const side = pond.into(spot.x + w + 2, spot.y) < 0.9 ? 1 : pond.into(spot.x - 2, spot.y) < 0.9 ? -1 : 0
    const inside = spot.x >= 0 && spot.x <= width - w && spot.y >= heightOf(r.name) && spot.y <= height
    if (side !== 0 && feet > 1 && feet < 1.8 && inside && standable(r.name, spot)) return { spot, side }
  }
  return null
}
function fishStamps(r, { x, top, wide, ground }) {
  const tail = r.fishSide > 0 ? x + wide : x - 2
  const t = (S.tick - r.doingAt + BITE_EVERY / 2) % BITE_EVERY
  const stamps = [stamp(tail, ground - 1, ['dd'], { d: SPLASH })]
  if (t < BITE_SPLASH) {
    const ring = RIPPLE[Math.min(RIPPLE.length - 1, Math.floor(t / 6))]
    stamps.push(stamp(tail, ground - 3 - (t >> 2), ['d'], { d: SPLASH }), stamp(tail + 1 - (ring[0].length >> 1), ground - 1 - (ring.length >> 1), ring, { l: DECOR_INKS[theme()].l }))
  }
  if (t >= BITE_SLOW && t < BITE_SLOW + ALERT_TICKS) stamps.push(stamp(x + wide, Math.max(0, top - 2), ALERT, { e: ALERT_INK[theme()] }))
  return stamps
}

// The fighting ones, Fighting first, now and then train: sparring with another of them standing
// near, the two hopping in turn, a star flying between them, else punching the nearest tree, its
// leaves falling
const fights = (name) => firstType(name) === 'Fighting'
const TRAIN_ODDS = 1 / 3
const SPAR_TICKS = [300, 500]
const TRAIN_REACH = 80
const STAR = ['.s.', 'sss', '.s.']
const STAR_INK = 0xffd23c
function train(r) {
  if (pairWith(r, 'spar', (o) => fights(o.name))) return true
  const { width, height } = S.ranch
  const w = widthOf(r.name)
  const feet = { x: r.x + w / 2, y: r.y }
  const trees = decorOf(width, height).tall.filter((piece) => [TREE, SNOW_PINE, PALM].includes(piece.art) && apart(middleOf(piece), feet) <= TRAIN_REACH)
  for (const tree of trees.toSorted((a, b) => apart(middleOf(a), feet) - apart(middleOf(b), feet))) {
    const middle = Math.round((tree.left + tree.right) / 2)
    const at = [{ x: middle - w - 1, y: tree.base }, { x: middle + 2, y: tree.base }].find((p) => p.x >= 0 && p.x <= width - w && p.y <= height && standable(r.name, p))
    if (!at) continue
    goDo(r, 'train', at, { tree: { left: tree.left, right: tree.right, top: tree.top, base: tree.base } })
    return true
  }
  return false
}

// The grass ones, Grass first, now and then bask in the sun at midday, their eyes shut, glints of
// sun about them, none once it rains
const basks = (name) => firstType(name) === 'Grass'
const BASK_HOURS = [11, 15]
const BASK_ODDS = 1 / 3
const BASK_TICKS = [600, 1200]
const GLINT = ['.g.', 'ggg', '.g.']
const GLINT_INK = { dark: 0xfff07a, light: 0xe0a800 }
function inBaskHours() {
  const hour = new Date(S.nowMs).getHours()
  return hour >= BASK_HOURS[0] && hour < BASK_HOURS[1]
}

// Of one family out, the younger standing near now and then follow the one further evolved in a
// line as it walks off, each behind the one before it; the last in the line, or the one walking
// off with none behind it
const FOLLOW_ODDS = 1 / 3
const FOLLOW_REACH = 60
const stageOf = (name) => stagesUnder(dexKey(name))
function callFamily(r, random) {
  const root = firstForm(dexKey(r.name))
  const young = othersOf(r).filter((o) => firstForm(dexKey(o.name)) === root && stageOf(o.name) < stageOf(r.name) && o.mood === 'stand' && !busy(o) && !o.shelter && apart(o, r) <= FOLLOW_REACH)
  if (young.length === 0 || random() >= FOLLOW_ODDS) return r
  let lead = r
  for (const o of young.toSorted((a, b) => stageOf(b.name) - stageOf(a.name) || apart(a, r) - apart(b, r))) {
    // One that can't stand behind the one it follows stays, and those after it
    if (!standable(o.name, behind(o, lead))) break
    goDo(o, 'follow', behind(o, lead), { with: lead.name })
    lead = o
  }
  return lead
}
// Behind the one it follows, the way that one is going, else the way it last went
function behind(r, lead) {
  const going = (lead.target ? Math.sign(lead.target.x - lead.x) : 0) || lead.dir
  return { x: Math.max(0, Math.min(S.ranch.width - widthOf(r.name), going < 0 ? lead.x + widthOf(lead.name) + 2 : lead.x - widthOf(r.name) - 2)), y: lead.y }
}
// Its target kept behind the one it follows while that one walks on, never where it may not stand
function followOn(r) {
  const lead = S.ranch.residents.find((o) => o.name === r.with)
  const spot = lead?.mood === 'walk' ? behind(r, lead) : null
  if (spot && standable(r.name, spot)) r.target = spot
}

// A berry shared: the friend eats with the one that went for it, glad of it, the friendship its
// own; come before it, it waits for it there, and come too late, it just stands about
const SHARE_WAIT = 400
function shareBerry(ranch, o, amount) {
  Object.assign(o, { mood: 'eat', doing: null, until: S.tick + EAT_TICKS, heartUntil: S.tick + EAT_TICKS })
  if (amount > 0) ranch.events.push({ kind: 'friend', names: [o.name], amount })
}
function shareArrive(ranch, r, amount) {
  const eater = ranch.residents.find((o) => o.name === r.with)
  if (eater?.mood === 'eat') return shareBerry(ranch, r, amount)
  if (eater?.berry && ranch.berry) return Object.assign(r, { mood: 'stand', doingAt: S.tick, until: S.tick + SHARE_WAIT })
  Object.assign(r, { mood: 'stand', doing: null, until: S.tick + MEET_TICKS })
}

// Now and then by day one up starts a game of hide-and-seek with those up near it: it counts, its
// eyes shut, as they run to hide behind the tall things near, peeking out now and then; then it
// seeks them out one by one, each found jumping out with a "!", all glad of it once all are found;
// called off by the rain or the night, should one be called off, or as it takes too long
const SEEK_ODDS = 1 / 12
const SEEK_REACH = 80
const SEEK_HIDERS = 3
const SEEK_COUNT = 200
const SEEK_TICKS = 3000
const PEEK_EVERY = 160
const PEEK_TICKS = 24
const PEEK_OUT = 3
const FOUND_STEP = 8
function startSeek(ranch, r) {
  const near = othersOf(r).filter((o) => o.mood === 'stand' && !busy(o) && !o.shelter && apart(o, r) <= SEEK_REACH)
  const taken = []
  const hiding = []
  for (const o of near.toSorted((a, b) => apart(a, r) - apart(b, r)).slice(0, SEEK_HIDERS)) {
    const spot = hideSpot(o, taken)
    // None where the one seeking could not come to find it
    if (!spot || !frontOf(r, { name: o.name, x: spot.x, y: spot.y })) continue
    taken.push(spot.piece)
    hiding.push({ o, spot })
  }
  if (hiding.length === 0) return false
  for (const { o, spot } of hiding) goDo(o, 'hide', { x: spot.x, y: spot.y })
  Object.assign(r, { mood: 'stand', doing: 'count', doingAt: S.tick, until: Infinity })
  ranch.seek = { seeker: r.name, hiders: hiding.map(({ o }) => o.name), start: S.tick, looking: null }
  return true
}
// Right behind the nearest tall thing to it not taken, in its zone and where it may stand
function hideSpot(r, taken) {
  const { width, height } = S.ranch
  const w = widthOf(r.name)
  const feet = { x: r.x + w / 2, y: r.y }
  const near = decorOf(width, height).tall.filter((piece) => !taken.includes(piece) && apart(middleOf(piece), feet) <= SEEK_REACH)
  for (const piece of near.toSorted((a, b) => apart(middleOf(a), feet) - apart(middleOf(b), feet))) {
    const spot = { x: Math.max(0, Math.min(width - w, Math.round((piece.left + piece.right - w) / 2))), y: piece.base - 1 }
    const front = zoneOf(r.name) !== 'meadow' || spot.y > barnOf(width).base
    if (front && spot.y > piece.top && spot.y >= heightOf(r.name) && homeOf(zoneOf(r.name), spot.x + w / 2, spot.y, width, height) && standable(r.name, spot)) return { ...spot, piece }
  }
  return null
}
function seekStep(ranch, night) {
  const game = ranch.seek
  if (!game) return
  const find = (name) => ranch.residents.find((o) => o.name === name)
  const seeker = find(game.seeker)
  const hiders = game.hiders.map(find)
  const on = seeker && ['count', 'seek'].includes(seeker.doing) && hiders.every((o) => o && ['hide', 'found'].includes(o.doing))
  if (!on || night || isRaining() || S.tick - game.start > SEEK_TICKS) return endSeek(ranch, false)
  if (seeker.doing === 'count' && S.tick - game.start >= SEEK_COUNT) return seekNext(ranch, seeker, hiders)
  if (!doingNow(seeker, 'seek')) return
  const hider = find(game.looking)
  Object.assign(hider, { alertUntil: S.tick + ALERT_TICKS, heartUntil: S.tick + GLAD_TICKS })
  goDo(hider, 'found', frontOf(hider, hider) ?? { x: hider.x, y: hider.y })
  seekNext(ranch, seeker, hiders)
}
// Where one stands out in front of a hider, or beside it, the hider itself coming out there; null
// where it may stand at none of them
const frontOf = (r, hider) => [{ x: hider.x, y: Math.min(S.ranch.height, hider.y + FOUND_STEP) }, besideRight(r, hider), besideLeft(r, hider)].find((spot) => standable(r.name, spot)) ?? null
function seekNext(ranch, seeker, hiders) {
  const left = hiders.filter((o) => o.doing === 'hide')
  if (left.length === 0) return endSeek(ranch, true)
  const next = left.reduce((a, b) => (apart(a, seeker) <= apart(b, seeker) ? a : b))
  ranch.seek.looking = next.name
  // One moved since where it can't be come to is found from where the seeker stands
  goDo(seeker, 'seek', frontOf(seeker, next) ?? { x: seeker.x, y: seeker.y })
}
function endSeek(ranch, glad) {
  const players = [ranch.seek.seeker, ...ranch.seek.hiders]
  ranch.seek = null
  for (const o of ranch.residents.filter((m) => players.includes(m.name) && ['count', 'seek', 'hide', 'found'].includes(m.doing))) {
    Object.assign(o, { doing: null, until: S.tick + (glad ? MEET_TICKS : 0), heartUntil: glad ? S.tick + GLAD_TICKS : o.heartUntil })
  }
}

// Snow falling, each mon walking leaves its paw prints in it a while, a pair every few steps, none
// from one up in the air
const PRINT_TICKS = 600
const PRINT_EVERY = 3
const PRINTS_MOST = 80
const PRINT = ['p.p']
const PRINT_INK = { dark: 0xe8f0f8, light: 0xf8fbff }
function stepPrints(ranch, r) {
  const walking = (r.mood === 'walk' || r.mood === 'leave') && (r.air ?? 0) <= 2
  if (!walking || !isRaining() || !isSnowing(S.nowMs)) {
    r.printAt = null
    return
  }
  const at = { x: Math.round(r.x), y: r.y }
  if (r.printAt && Math.max(Math.abs(at.x - r.printAt.x), Math.abs(at.y - r.printAt.y)) < PRINT_EVERY) return
  r.printAt = at
  const kept = (ranch.prints ?? []).filter((print) => S.tick < print.until).slice(1 - PRINTS_MOST)
  ranch.prints = [...kept, { x: at.x + Math.floor(widthOf(r.name) / 2) - 1, y: at.y - 1, until: S.tick + PRINT_TICKS }]
}

// How much higher a mon at something of its own is drawn this frame: a sparring hop, a found one
// jumping out, a snorer's breath
function doingLift(r) {
  if (r.doing === 'spar' && partnerOf(r)) return (S.tick + idOf(r.name)) % 12 < 3 ? 1 : 0
  if (r.doing === 'steamed' && partnerOf(r)) return S.tick % 10 < 2 ? 1 : 0
  if (doingNow(r, 'party') && r.mood === 'stand') return (S.tick + idOf(r.name)) % 16 < 3 ? 1 : 0
  if (r.doing === 'found' && r.alertUntil - S.tick > ALERT_TICKS - 6) return 2
  if (snoring(r)) return S.tick % 60 < 30 ? 1 : 0
  return 0
}
// How far off its spot it's drawn: a punch at its tree, a peek out from behind a tall thing
function doingShift(r) {
  if (doingNow(r, 'train') && S.tick % 12 < 3) return middleOf(r.tree).x > r.x ? 1 : -1
  if (doingNow(r, 'hide') && (S.tick + idOf(r.name) * 13) % PEEK_EVERY < PEEK_TICKS) return idOf(r.name) % 2 === 0 ? PEEK_OUT : -PEEK_OUT
  // Swaying as Drowzee's or Hypno's pendulum swings
  if (r.doing === 'entranced' && partnerOf(r)) return Math.floor(S.tick / 10) % 2 === 0 ? 1 : -1
  return 0
}
// What shows by a mon at something of its own: Slowpoke's line, a star between two sparring, the
// leaves off a tree punched, the sun's glints, a counter's dots
function doingStamps(r, box) {
  const { x, top, wide } = box
  if (r.mood !== 'stand') return []
  if (doingNow(r, 'fish')) return fishStamps(r, box)
  if (doingNow(r, 'spar')) {
    const partner = partnerOf(r)
    return partner && r.x < partner.x && S.tick % 8 < 4 ? [stamp(Math.round((x + wide + partner.x) / 2) - 1, Math.max(0, top - 1), STAR, { s: STAR_INK })] : []
  }
  if (doingNow(r, 'train')) {
    const { left, right, top: crown, base } = r.tree
    return [0, 1].map((k) => stamp(left + 2 + ((k * 5 + Math.floor(S.tick / 8)) % Math.max(1, right - left - 4)), crown + 2 + ((S.tick + k * 9) % Math.max(1, base - crown - 4)), ['l'], { l: CHORE_INKS.leaf }))
  }
  if (doingNow(r, 'bask') && !isRaining()) return [Math.floor(S.tick / 10) % 2 === 0 ? stamp(x - 3, top + 1, GLINT, { g: GLINT_INK[theme()] }) : stamp(x + wide, Math.max(0, top - 1), GLINT, { g: GLINT_INK[theme()] })]
  if (doingNow(r, 'count')) {
    const dots = Math.min(3, 1 + Math.floor((S.tick - r.doingAt) / (SEEK_COUNT / 3)))
    return [stamp(x + Math.floor(wide / 2) - 2, Math.max(0, top - 3), ['c.c.c'.slice(0, dots * 2 - 1)], { c: ZED_COLORS[theme()] })]
  }
  const heart = stamp(x + Math.floor(wide / 2) - 1, Math.max(0, top - 4), HEART, { h: HEART_COLORS[theme()] })
  if ((doingNow(r, 'trainer') && S.tick % 60 < 30) || (doingNow(r, 'party') && (S.tick + idOf(r.name)) % 80 < 30)) return [heart]
  const partner = partnerOf(r)
  if (!partner) return []
  // Glad of it as their time together ends
  const glad = r.until - S.tick < GLAD_TICKS && (r.doing === 'squirt' || r.doing === 'steamed') ? [heart] : []
  const side = partner.x > r.x ? x + wide : x - 3
  if (r.doing === 'hypno') return pendulumStamps(side, top)
  if (r.doing === 'entranced') return [stamp(x + Math.floor(wide / 2) - 1, Math.max(0, top - 4), SWIRL, { s: SWIRL_INK })]
  if (r.doing === 'squirt') return [...squirtStamps(side, top, partner), ...glad]
  if (r.doing === 'steamed') return [...[0, 1].map((k) => stamp(x + 2 + k * (wide - 6), Math.max(0, top - 3 - (((S.tick + k * 15) % 30) >> 2)), PUFF, { s: STEAM_INK })), ...glad]
  return []
}

// Two at something together, the one that came and the one it came to: sparring, Drowzee or
// Hypno putting one to sleep, a water mon squirting a fire friend, the other's doing its own
const PAIR_REACH = 60
const HYPNOTISTS = ['drowzee', 'hypno']
const HYPNO_ODDS = 1 / 3
const HYPNO_TICKS = [160, 240]
const SWIRL = ['.ss', 's.s', 'ss.']
const SWIRL_INK = 0xc89aff
const PENDULUM = { l: 0xd8d8e0, o: 0xffd23c }
const SQUIRT_ODDS = 1 / 4
const SQUIRT_TICKS = [160, 240]
const PUFF = ['.s.', 's.s']
const STEAM_INK = 0xd0d0d8
const isFireMon = (name) => (MON_TYPES[dexKey(name)] ?? []).includes('Fire')
const PAIRED = { spar: 'spar', hypno: 'entranced', squirt: 'steamed' }
const PAIR_TICKS = { spar: SPAR_TICKS, hypno: HYPNO_TICKS, squirt: SQUIRT_TICKS }
const otherSide = (doing) => PAIRED[doing] ?? Object.keys(PAIRED).find((key) => PAIRED[key] === doing)
// Off beside one standing near that fits, to be at doing with it; false for none
function pairWith(r, doing, fits) {
  const partner = othersOf(r).find((o) => fits(o) && o.mood === 'stand' && !busy(o) && !o.shelter && apart(o, r) <= PAIR_REACH)
  const spot = partner && besideLeft(r, partner)
  if (!spot || !standable(r.name, spot)) return false
  goDo(r, doing, spot, { with: partner.name })
  return true
}
// Beside the one it came to: the two at it, should that one still be up for it
function pairUp(ranch, r, random) {
  const partner = ranch.residents.find((o) => o.name === r.with)
  if (!partner || partner.mood !== 'stand' || busy(partner) || partner.shelter) {
    Object.assign(r, { mood: 'stand', doing: null, until: S.tick + between(STAND_TICKS, random) })
    return
  }
  const until = S.tick + between(PAIR_TICKS[r.doing], random)
  for (const [m, o, doing] of [[r, partner, r.doing], [partner, r, PAIRED[r.doing]]]) {
    Object.assign(m, { mood: 'stand', doing, doingAt: S.tick, with: o.name, until, meetWith: o.name, meetUntil: until })
    saw(m, doing)
  }
}
// The other of two at something together while both are at it, standing; none once either is
// called off
function partnerOf(r) {
  if (!r.doing || !otherSide(r.doing) || !doingNow(r, r.doing) || r.mood !== 'stand') return null
  const partner = S.ranch.residents.find((o) => o.name === r.with)
  return partner && doingNow(partner, otherSide(r.doing)) && partner.mood === 'stand' && partner.with === r.name ? partner : null
}
// The pendulum swinging on its string from the hand on the side of the one it puts to sleep
function pendulumStamps(side, top) {
  const swing = Math.round(2 * Math.sin(S.tick / 5))
  return [stamp(side + 1, top + 3, ['l', 'l', 'l'], PENDULUM), stamp(side + swing, top + 6, ['oo', 'oo'], PENDULUM)]
}
// Drops in an arc from the water mon to its friend, three on their way at once
function squirtStamps(side, top, partner) {
  const to = partner.x + widthOf(partner.name) / 2
  return [0, 1, 2].map((k) => {
    const f = ((S.tick + k * 5) % 20) / 20
    return stamp(Math.round(side + (to - side) * f), Math.max(0, Math.round(top + 3 - 6 * 4 * f * (1 - f))), ['d'], { d: SPLASH })
  })
}

// The water ones standing about now and then blow bubbles, rising and popping, and one standing
// close by hops after them
const BUBBLE_EVERY = 500
const BUBBLE_SHOW = 60
const BUBBLE_REACH = 20
const BUBBLE = ['.b.', 'b.b', '.b.']
const POP = ['b.b']
const BUBBLE_INK = { dark: 0xa8e0ff, light: 0x4a90c8 }
const bubbleAt = (r) => (S.tick + idOf(r.name) * 17) % BUBBLE_EVERY
const blowing = (r) => !r.visitor && r.mood === 'stand' && !busy(r) && isWaterMon(r.name) && bubbleAt(r) < BUBBLE_SHOW
function bubbleStamps(r, { x, top, wide }) {
  const look = lookAt(r)
  const right = look !== null && look > r.x + widthOf(r.name) / 2
  const mouth = right ? x + wide : x - 3
  const t = bubbleAt(r)
  return [0, 1, 2].flatMap((k) => {
    const age = t - k * 12
    if (age < 0 || age >= 48) return []
    return [stamp(mouth + (right ? 1 : -1) * (age >> 3), Math.max(0, top + 2 - (age >> 2)), age >= 42 ? POP : BUBBLE, { b: BUBBLE_INK[theme()] })]
  })
}

// Of the Nidoran families, a male and a female out keep together: one walking off, the other now
// and then follows it, and a heart rises between them now and then as they're close
const MALES = ['nidoran_male', 'nidorino', 'nidoking']
const FEMALES = ['nidoran_female', 'nidorina', 'nidoqueen']
const MATE_ODDS = 2 / 3
const MATE_HEART_EVERY = 300
const MATE_HEART_SHOW = 50
const MATE_REACH = 16
function mateOf(r) {
  const kind = dexKey(r.name)
  const other = MALES.includes(kind) ? FEMALES : FEMALES.includes(kind) ? MALES : null
  return (other && othersOf(r).find((o) => other.includes(dexKey(o.name)))) || null
}
// The mate of one walking off following at the end of its line, after
function callMate(r, after, random) {
  const mate = mateOf(r)
  if (!mate || mate.mood !== 'stand' || busy(mate) || mate.shelter || random() >= MATE_ODDS) return
  goDo(mate, 'follow', behind(mate, after), { with: after.name })
  saw(mate, 'mate')
  saw(r, 'mate')
}
function mateStamps(r, { x, top, wide }) {
  if (!MALES.includes(dexKey(r.name)) || r.mood === 'nap' || outOfSight(r)) return []
  const mate = mateOf(r)
  if (!mate || mate.mood === 'nap' || outOfSight(mate) || Math.abs(mate.y - r.y) > 4 || gapOf(r, mate) > MATE_REACH) return []
  const t = (S.tick + idOf(r.name)) % MATE_HEART_EVERY
  if (t >= MATE_HEART_SHOW) return []
  const middle = (x + wide / 2 + mate.x + widthOf(mate.name) / 2) / 2
  return [stamp(Math.round(middle) - 1, Math.max(0, Math.min(top, mate.y - heightOf(mate.name)) - 4 - (t >> 3)), HEART, { h: HEART_COLORS[theme()] })]
}

// Drowzee and Hypno now and then walk in their sleep of a night, their eyes shut, a little way
// from their beds and back, a z over them
const SLEEPWALKERS = ['drowzee', 'hypno']
const SLEEPWALK_EVERY = 2400
const SLEEPWALK_ODDS = 1 / 3
const SLEEPWALK_OFF = [12, 24]
function sleepwalkTo(r, random) {
  const off = between(SLEEPWALK_OFF, random) * (random() < 0.5 ? -1 : 1)
  const spot = { x: Math.max(0, Math.min(S.ranch.width - widthOf(r.name), r.x + off)), y: Math.min(S.ranch.height, r.y + between([4, 10], random)) }
  return standable(r.name, spot) ? spot : null
}

// The fire ones glow by night, their flames' warm light about them, low on their bodies,
// flickering, so where they sleep shows in the dark
const GLOW = '#ffb040'
function glowOf(r) {
  if (!isFireMon(r.name) || outOfSight(r)) return []
  const tall = heightOf(r.name)
  const cx = Math.round(r.x) + widthOf(r.name) / 2
  const cy = r.y - Math.round(r.air ?? 0) - tall / 3
  const flicker = Math.floor(S.tick / 8) % 2
  const circle = (radius, alpha) => '<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + radius.toFixed(1) + '" fill="' + GLOW + '" fill-opacity="' + alpha + '"/>'
  return [circle(tall / 2 + 2 + flicker, 0.16), circle(tall / 4 + 1, 0.22)]
}

// Your trainer drops by the Ranch now and then with its tab open, by day and dry, in your own
// look: in from a side to a spot in front of the barn, a while there, the mons up gathering round
// glad of it, then off the way it came; gone as the tab closes
const TRAINER_EVERY = 45
const TRAINER_STAY = 1200
const TRAINER_GATHER = 4
export function trainerVisit(ranch, look) {
  const minute = Math.floor(S.nowMs / 60000)
  if (!look || ranch.trainer || ranch.oak || ranch.visitor || isRaining() || NIGHT(new Date(S.nowMs).getHours())) return
  if (idOf('trainer ' + minute + ' ' + (S.ranchSeed ?? 1)) % TRAINER_EVERY !== 0) return
  const [wide] = TRAINER_SIZE
  // Off the water and what the levels brought, the campfire and the statues too
  const spot = frontSpot(ranch, 'trainer ' + minute, TRAINER_SIZE)
  if (!spot) return
  const from = idOf('trainer side ' + minute) % 2 === 0 ? -wide : ranch.width
  ranch.trainer = { x: from, y: spot.y, target: spot, from, mood: 'walk', wide, look, until: Infinity, minute }
}
export function trainerGone(ranch) {
  ranch.trainer = null
  seenOff(ranch)
}
const seenOff = (ranch) => {
  for (const o of ranch.residents) if (o.doing === 'trainer') Object.assign(o, { doing: null, until: S.tick, copyTrainer: false })
}
function stepTrainer(ranch, night) {
  const t = ranch.trainer
  if (!t) return
  if (t.mood !== 'leave' && (night || isRaining() || S.tick >= t.until)) {
    Object.assign(t, { mood: 'leave', target: { x: t.from, y: t.y } })
    seenOff(ranch)
  }
  if (t.mood === 'stand' || S.tick % STEP_TICKS !== 0) return
  if (t.x !== t.target.x || t.y !== t.target.y) return walkOn(t, 1)
  if (t.mood === 'leave') {
    ranch.trainer = null
    return
  }
  Object.assign(t, { mood: 'stand', until: S.tick + TRAINER_STAY })
  gatherRound(ranch, t)
}
// The nearest up, TRAINER_GATHER at most, each to a spot round your trainer of its own
function gatherRound(ranch, t) {
  const box = { left: t.x, right: t.x + t.wide, base: t.y }
  const taken = []
  const free = ranch.residents.filter((o) => (o.mood === 'stand' || o.mood === 'walk') && !busy(o) && !o.shelter)
  for (const o of free.toSorted((a, b) => apart(a, t) - apart(b, t)).slice(0, TRAINER_GATHER)) {
    const spot = ringSpot(o, box, taken)
    if (!spot) continue
    taken.push(spot)
    // Ditto, one visit in two, turns into your trainer as it goes
    goDo(o, 'trainer', spot, { copyTrainer: dexKey(o.name) === 'ditto' && idOf('ditto ' + t.minute) % 2 === 0 })
  }
}
// Ditto turned into your trainer while it's on the meadow, in its lavender, standing where it does
const copiesTrainer = (r) => !r.visitor && r.copyTrainer && r.doing === 'trainer' && Boolean(S.ranch.trainer)
function trainerCopy(r, x, ground) {
  const [wide, tall] = TRAINER_SIZE
  const bob = r.mood === 'walk' && S.tick % 8 < 4 ? 1 : 0
  const left = x + Math.round((widthOf(r.name) - wide) / 2)
  const copy = trainerStamps(S.ranch.trainer.look, 'small', left, ground - tall - bob).map((part) => ({ ...part, colors: lavender(part.colors) }))
  // Glad of it, as the others gathered round
  const glad = doingNow(r, 'trainer') && S.tick % 60 < 30 ? [stamp(left + Math.floor(wide / 2) - 1, Math.max(0, ground - tall - 4), HEART, { h: HEART_COLORS[theme()] })] : []
  return [...copy, ...glad]
}
// A spot round a thing's box for a mon, as round the campfire, where it may stand and none other
// of taken stands close
function ringSpot(r, box, taken) {
  for (let k = 0; k < FIRE_SLOTS; k++) {
    const spot = fireSlot(box, r.name, k)
    if (spot.x >= 0 && spot.x <= S.ranch.width - widthOf(r.name) && standable(r.name, spot) && !taken.some((s) => s && Math.abs(s.x - spot.x) < 8 && s.y === spot.y)) return spot
  }
  return null
}
// Professor Oak drops by now and then once the research shows, with the tab open, by day and dry,
// in from a side to stand by one of the mons out on dry land, a "!" over him as he gets there and
// the mon looking up, observed for its research, or with none to a spot in front of the barn, his
// notebook out a while as he writes of it, then off the way he came; gone as the tab closes, and
// never with your trainer
const OAK_EVERY = 90
const OAK_STAY = 600
const NOTEBOOK = ['nn', 'nl']
const NOTEBOOK_INKS = { n: 0x8a5a2a, l: 0xf0ead8 }
const PENCIL_TICKS = 40
export function oakVisit(ranch) {
  const minute = Math.floor(S.nowMs / 60000)
  if (!researchOn() || ranch.oak || ranch.trainer || ranch.visitor || isRaining() || NIGHT(new Date(S.nowMs).getHours())) return
  if (idOf('oak ' + minute + ' ' + (S.ranchSeed ?? 1)) % OAK_EVERY !== 0) return
  const [wide] = NPC_SIZE
  const watched = oakWatches(ranch, minute)
  const spot = watched?.spot ?? frontSpot(ranch, 'oak ' + minute, NPC_SIZE)
  if (!spot) return
  const from = idOf('oak side ' + minute) % 2 === 0 ? -wide : ranch.width
  ranch.oak = { x: from, y: spot.y, target: spot, from, mood: 'walk', wide, until: Infinity, watching: watched?.name ?? null, minute }
}
// The mon Professor Oak goes to observe, one up and about, picked by the minute, the others after it
// in turn, with a spot he stands at by it: beside it, or for one in the water on the shore by it; or
// none. The one picked stands and waits for him.
function oakWatches(ranch, minute) {
  const up = ranch.residents.filter((r) => ['stand', 'walk'].includes(r.mood) && !busy(r))
  const first = up.length > 0 ? idOf('oak watch ' + minute) % up.length : 0
  for (const r of [...up.slice(first), ...up.slice(0, first)]) {
    const spot = oakSpotBy(ranch, r)
    if (!spot) continue
    Object.assign(r, { watched: true, mood: 'stand', until: Infinity, target: null })
    return { name: r.name, spot }
  }
  return null
}
// Where Professor Oak stands by a mon: left of it or right, at its feet's height, or a little nearer
// or further, as the shore by one in the water is
const OAK_SHORE = [0, 6, -6, 12, -12]
function oakSpotBy(ranch, r) {
  const [wide] = NPC_SIZE
  const sides = [Math.round(r.x) - wide - 2, Math.round(r.x + widthOf(r.name)) + 2]
  for (const dy of OAK_SHORE) for (const x of sides) if (personStands(ranch, { x, y: r.y + dy }, NPC_SIZE)) return { x, y: r.y + dy }
  return null
}
// Whether a person of a size stands at a spot: on the meadow in front of the barn, out of the water,
// and off what the levels brought
function personStands(ranch, spot, size) {
  const decor = decorOf(ranch.width, ranch.height)
  const [wide] = size
  const dry = [0, wide / 2, wide].every((dx) => decor.waters.every((water) => water.into(spot.x + dx, spot.y) > 1.1))
  return spot.x >= 0 && spot.x + wide <= ranch.width && spot.y > barnOf(ranch.width).base && spot.y <= ranch.height && dry && !onBrought(decor, artBox(spot, size), 2)
}
// The mon Professor Oak came for let go, about its day again
function oakLetsGo(ranch) {
  for (const r of ranch.residents.filter((o) => o.watched)) Object.assign(r, { watched: false, until: S.tick })
}
export function oakGone(ranch) {
  oakLetsGo(ranch)
  ranch.oak = null
}
function stepOak(ranch, night) {
  const oak = ranch.oak
  if (!oak) return
  // Off as the night or rain comes, his time is up, or the research no longer shows, as Cozy mode sets it aside
  if (oak.mood !== 'leave' && (night || isRaining() || !researchOn() || S.tick >= oak.until)) {
    Object.assign(oak, { mood: 'leave', target: { x: oak.from, y: oak.y } })
    oakLetsGo(ranch)
  }
  if (oak.mood === 'stand' || S.tick % STEP_TICKS !== 0) return
  if (oak.x !== oak.target.x || oak.y !== oak.target.y) return walkOn(oak, 1)
  if (oak.mood === 'leave') {
    ranch.oak = null
    return
  }
  Object.assign(oak, { mood: 'stand', until: S.tick + OAK_STAY })
  // The mon he came for, still out: observed, a "!" over him, the mon looking up, and what he wrote
  // of it saved once across the sessions, as each with the tab open sees the same visit
  const watched = oak.watching && ranch.residents.find((r) => r.name === oak.watching && r.mood !== 'leave')
  if (!watched) return
  oak.alertUntil = S.tick + ALERT_TICKS
  watched.alertUntil = S.tick + ALERT_TICKS
  ranch.events.push({ kind: 'oak', name: watched.name, minute: oak.minute })
}
function oakOnMeadow() {
  const oak = S.ranch.oak
  if (!oak) return []
  const [wide, tall] = NPC_SIZE
  const x = Math.round(oak.x)
  const top = oak.y - tall - (oak.mood !== 'stand' && S.tick % 8 < 4 ? 1 : 0)
  // Standing, his notebook out at his side, the pencil's tip moving over it half the time
  const pencil = S.tick % PENCIL_TICKS < PENCIL_TICKS / 2 ? [stamp(x + wide - 1 + ((S.tick >> 2) % 2), top + 8, ['p'], { p: 0x2a2a2a })] : []
  const notebook = oak.mood === 'stand' ? [stamp(x + wide - 1, top + 9, NOTEBOOK, NOTEBOOK_INKS), ...pencil] : []
  const alert = oak.alertUntil > S.tick ? [stamp(x + Math.floor(wide / 2), Math.max(0, top - ALERT.length - 1), ALERT, { e: ALERT_INK[theme()] })] : []
  // The notebook first, as the first stamp at a pixel is the one drawn
  return [{ y: oak.y, stamps: [...notebook, ...alert, npcStamp('oak', x, top)] }]
}
function trainerOnMeadow() {
  const t = S.ranch.trainer
  if (!t) return []
  const bob = t.mood !== 'stand' && S.tick % 8 < 4 ? 1 : 0
  return [{ y: t.y, stamps: trainerStamps(t.look, 'small', Math.round(t.x), t.y - TRAINER_SIZE[1] - bob) }]
}

// On your birthday the mons party round a cake on the meadow in front of the barn, confetti
// falling as the meadow is first seen that day; each deciding by day goes to it now and then,
// hopping, glad of it
const PARTY_ODDS = 1 / 3
const BIRTHDAY_CHEER = 120
const birthdayToday = () => activeEvent(S.nowMs)?.name === 'Birthday' && isBirthdayOn(S.birthday, S.nowMs)
// The cake's spot, kept for the day and the meadow as it is
let cakeMade = { key: null, spot: null }
function cakeAt(ranch) {
  const day = new Date(S.nowMs).toDateString()
  const key = [day, ranch.width, ranch.height, S.ranchSeed ?? 1, meadowLook()].join('|')
  if (cakeMade.key !== key) cakeMade = { key, spot: frontSpot(ranch, 'cake ' + day, sizeOf(CAKE)) }
  return cakeMade.spot
}
function goParty(ranch, r) {
  const cake = cakeAt(ranch)
  const spot = cake && ringSpot(r, artBox(cake, sizeOf(CAKE)), ranch.residents.filter((o) => o !== r && o.doing === 'party').map((o) => o.target))
  if (!spot) return false
  goDo(r, 'party', spot)
  return true
}
function cakeOnMeadow() {
  const cake = birthdayToday() ? cakeAt(S.ranch) : null
  return cake ? [{ y: cake.y, stamps: [stamp(cake.x, cake.y - CAKE.length, CAKE, CAKE_COLORS)] }] : []
}

// An event's dress over the Ranch, as over the scene: DRESS_PROPS of its things on the meadow in
// front of the barn, from a seed of the day, its motes in the air, its hat on each mon, and New
// Year's fireworks over it around midnight, waking the sleepers; Programmers' Day's bits falling
const DRESS_PROPS = 4
let propsMade = { key: null, props: [] }
function dressColors(dress) {
  return activeEvent(S.nowMs).name === 'Winter' ? { ...dress.colors, w: S.ink.snow } : dress.colors
}
function propsOnMeadow() {
  const dress = eventDress(S.nowMs)
  if (!dress) return []
  const ranch = S.ranch
  const day = new Date(S.nowMs).toDateString()
  // Off the cake and the snowman, should either stand that day
  const cake = birthdayToday() ? cakeAt(ranch) : null
  const snowman = ranch.snowman?.day === day && ranch.snowman.x !== null ? ranch.snowman : null
  const key = [day, ranch.width, ranch.height, S.ranchSeed ?? 1, meadowLook(), activeEvent(S.nowMs).name, Boolean(cake), snowman?.x].join('|')
  if (propsMade.key !== key) {
    const taken = [...(cake ? [artBox(cake, sizeOf(CAKE))] : []), ...(snowman ? [artBox(snowman, sizeOf(SNOWMAN))] : [])]
    const props = []
    for (let k = 0; k < DRESS_PROPS; k++) {
      const art = dress.ground[k % dress.ground.length]
      const spot = frontSpot(ranch, 'dress ' + day + ' ' + k, sizeOf(art), taken)
      if (!spot) continue
      taken.push(artBox(spot, sizeOf(art)))
      props.push({ ...spot, art })
    }
    propsMade = { key, props }
  }
  const colors = dressColors(dress)
  return propsMade.props.map((prop) => ({ y: prop.y, stamps: [stamp(prop.x, prop.y - prop.art.length, prop.art, colors)] }))
}
function airOverMeadow(width, height) {
  const dress = eventDress(S.nowMs)
  const motes = dress ? dress.motes(width, height, S.tick, S.nowMs, dressColors(dress)) : []
  const bits = activeEvent(S.nowMs)?.sky === 'bits' ? bitStamps(width, S.tick, height) : []
  const bursts = ranchFireworks() ? [...fireworkStamps(width, S.tick), ...fireworkStamps(width, S.tick + 8)] : []
  return [...motes, ...bits, ...bursts, ...gustStamps(width, height)]
}
function ranchFireworks() {
  if (!fireworksNow(S.nowMs)) return false
  const now = new Date(S.nowMs)
  return (now.getHours() === 23 && now.getMinutes() >= 50) || (now.getHours() === 0 && now.getMinutes() < 10)
}
// The event's hat on a mon, as on the scene: centered over its head, the top row of its body,
// resting on it
function hatOn(rows, x, top) {
  const head = rows.findIndex((row) => /[^.]/.test(row))
  if (head < 0 || !eventDress(S.nowMs)) return []
  const first = rows[head].search(/[^.]/)
  const last = rows[head].length - 1 - [...rows[head]].reverse().join('').search(/[^.]/)
  const hats = hatStamps(S.nowMs, { pixel: (px, py) => (rows[py]?.[px] && rows[py][px] !== '.' ? 1 : null), width: rows[0].length, height: rows.length, left: x, top, head: [x + first, x + last], eyes: () => [] })
  // A gust blowing, lifted and tugged its way now and then, held on
  const wind = gust()
  if (!wind || S.tick % 6 >= 3) return hats
  return hats.map((hat) => ({ ...hat, x: hat.x + wind, y: hat.y - 1 }))
}

// Now and then by day, dry, a gust blows across the meadow for GUST_MS, about once in GUST_EVERY
// minutes by a seed of the minute: leaves and petals blown along it, streaks of the wind, the
// event's hats tugged its way
const GUST_EVERY = 15
const GUST_MS = 8000
const GUST_BITS = 10
const GUST_INKS = [0x5cc85c, 0x8ad86a, 0xff8ab0, 0xffd54f]
const STREAK = { dark: 0xd8e4ec, light: 0xa8b8c8 }
// The way a gust blows now, 1 or -1, or 0 for none, as with /pokemon weather off
function gust() {
  const hour = new Date(S.nowMs).getHours()
  const minute = Math.floor(S.nowMs / 60000)
  if (!S.weatherOn || NIGHT(hour) || isRaining() || S.nowMs % 60000 >= GUST_MS || idOf('gust ' + minute + ' ' + (S.ranchSeed ?? 1)) % GUST_EVERY !== 0) return 0
  return idOf('gust way ' + minute) % 2 === 0 ? 1 : -1
}
function gustStamps(width, height) {
  const wind = gust()
  if (!wind) return []
  const barn = barnOf(width)
  return Array.from({ length: GUST_BITS }, (_, k) => {
    const along = (S.tick * (2 + (k % 3)) + k * 37) % (width + 10)
    const x = wind > 0 ? along - 5 : width + 5 - along
    const y = Math.round(barn.base + 4 + scatter(k, 21) * (height - barn.base - 8) + Math.sin((S.tick + k * 9) / 5) * 2)
    return k % 4 === 3 ? stamp(x, y, ['sss'], { s: STREAK[theme()] }) : stamp(x, y, ['l'], { l: GUST_INKS[k % GUST_INKS.length] })
  })
}

// By night the moon shines on the pond's water as the sky has it, in its phase, Halloween's orange,
// its lit part shimmering at a spot of its own, none at a new moon; and the night owls up now and
// then go to its shore to look at it a while
const MOON_ODDS = 1 / 4
const MOON_SHORE = 16
let moonMade = { key: null, spot: null }
function moonOnPond() {
  const { width, height } = S.ranch
  if (!NIGHT(new Date(S.nowMs).getHours()) || Math.round(moonLit(S.nowMs) * MOON_WIDTH) === 0) return null
  const key = [width, height, S.ranchSeed ?? 1, meadowLook()].join('|')
  if (moonMade.key !== key) {
    const pond = decorOf(width, height).waters.find((water) => water.zone === 'pond')
    const spots = pond ? waterSpots(width, height).filter(([x, y]) => pond.into(x, y) < 0.6) : []
    const [x, y] = spots.length > 0 ? spots[idOf('moon ' + (S.ranchSeed ?? 1)) % spots.length] : []
    moonMade = { key, spot: spots.length > 0 ? { x, y } : null }
  }
  return moonMade.spot
}
function moonStamps() {
  const moon = moonOnPond()
  if (!moon) return []
  const lit = activeEvent(S.nowMs)?.sky === 'halloween' ? HALLOWEEN_MOON : S.ink.moon
  // Its shadowed part no light on the water, its bottom row rippling every other second
  const rows = moonStamp(0, S.nowMs, lit, lit).rows.map((row) => row.replace(/d/g, '.'))
  const shimmer = Math.floor(S.tick / 20) % 2 === 1
  const shown = shimmer ? [...rows.slice(0, -1), '.' + rows.at(-1).slice(0, -1)] : rows
  return [stamp(moon.x - MOON_WIDTH / 2, moon.y - rows.length / 2, shown, { m: lit })]
}
// The nearest spot within MOON_SHORE of the moon's light where an owl may stand, the shore, as no
// owl may stand in the pond
function moonShore(r) {
  const moon = moonOnPond()
  if (!moon) return null
  const { width, height } = S.ranch
  const w = widthOf(r.name)
  const spots = []
  for (let dy = -MOON_SHORE; dy <= MOON_SHORE; dy += 2) {
    for (let dx = -MOON_SHORE - w; dx <= MOON_SHORE; dx += 2) {
      const spot = { x: Math.round(moon.x + dx), y: Math.round(moon.y + dy) }
      if (spot.x >= 0 && spot.x <= width - w && spot.y >= heightOf(r.name) && spot.y <= height && standable(r.name, spot)) spots.push(spot)
    }
  }
  const away = (spot) => Math.hypot(spot.x + w / 2 - moon.x, spot.y - moon.y)
  return spots.length === 0 ? null : spots.reduce((a, b) => (away(a) <= away(b) ? a : b))
}

// A mon at its chore, now and then, a while: the grass ones by the berry bush, else the flower
// bed, the water ones by the well, the electric ones by the windmill, else by the barn's door, the rock ones
// by the nearest boulder, and the fire ones by the campfire; where there's none of these, right
// where it is
const CHORE_ODDS = 1 / 4
const CHORE_TICKS = [200, 400]
// How far before a thing one at its chore stands, its sides no room
const CHORE_BEFORE = 4
function choreThing(r) {
  const { width, height } = S.ranch
  const decor = decorOf(width, height)
  const brought = (...names) => [...decor.tall, ...decor.flat].find((piece) => names.includes(piece.brought))
  const job = jobOf(r.name)
  if (job === 'bush') return brought('bush', 'bigBush') ?? brought('flowers')
  if (job === 'water') return brought('well')
  if (job === 'power') return brought('windmill') ?? barnFront(barnOf(width))
  if (job === 'warm') return brought('campfire')
  const rocks = decor.tall.filter((piece) => piece.art === BOULDER || piece.art === LAVA_ROCK)
  const away = (piece) => Math.hypot((piece.left + piece.right) / 2 - (r.x + widthOf(r.name) / 2), piece.base - r.y)
  return rocks.length > 0 ? rocks.reduce((a, b) => (away(a) <= away(b) ? a : b)) : null
}
// Before the barn's door, the ground there a mon may stand on
const barnFront = (barn) => ({ left: barn.door - 3, right: barn.door + 3, top: barn.base, base: barn.base + 3 })
function choreSpot(r, thing = choreThing(r)) {
  const { width, height } = S.ranch
  const wide = widthOf(r.name)
  // Beside it, on whichever side it may stand, else before it
  const beside = thing ? [thing.left - wide - 1, thing.right + 1].map((x) => ({ x: Math.round(x), y: Math.min(height, thing.base) })) : []
  const before = thing ? [(thing.left + thing.right - wide) / 2, thing.left - wide / 2, thing.right - wide / 2].map((x) => ({ x: Math.round(x), y: Math.min(height, thing.base + CHORE_BEFORE) })) : []
  // On the meadow, all of it, its head under the fence as a spot of its own is
  return [...beside, ...before].find((spot) => spot.x >= 0 && spot.x <= width - wide && spot.y >= heightOf(r.name) && standable(r.name, spot)) ?? { x: r.x, y: r.y }
}
// What a mon at its chore does: leaves falling by it, drops watering the grass before it, sparks
// over it, a pebble kicked beside it as it hops, smoke and embers rising over it
const CHORE_INKS = { leaf: 0x5cc85c, drop: 0x5ab4ff, spark: 0xffd23c, pebble: 0xa8a8b0, smoke: 0x9a9aa0, ember: 0xffb43c }
const ROCK_HOP_TICKS = 16
function choreStamps(job, { x, top, wide, ground }, at) {
  const t = S.tick
  if (job === 'bush') return [0, 1].map((k) => stamp(k === 0 ? x - 2 : x + wide + 1, top + 2 + ((t + k * 7) % 14), ['l'], { l: CHORE_INKS.leaf }))
  if (job === 'water') return [0, 1, 2].map((k) => stamp(x + wide + (k % 2), ground - 10 + ((t + k * 4) % 10), ['d'], { d: CHORE_INKS.drop }))
  if (job === 'power') return [0, 1].map((k) => stamp(x - 2 + ((Math.floor(t / 3) * 7 + k * 13) % (wide + 4)), top - 2 + ((Math.floor(t / 3) * 3 + k * 5) % 4), ['s'], { s: CHORE_INKS.spark }))
  if (job === 'rocks') return [stamp(x + wide + 1, ground - 1 - (t % ROCK_HOP_TICKS < 4 ? 2 : 0), ['pp'], { p: CHORE_INKS.pebble })]
  // The fire mon's from its pit, else over its head
  const rise = t % 20
  const [sx, sy] = at ? [x + at.dx, ground + at.dy] : [x + Math.floor(wide / 2), top - 2]
  return [stamp(sx, sy - Math.floor(rise / 3), ['s'], { s: rise < 10 ? CHORE_INKS.ember : CHORE_INKS.smoke })]
}
// A water mon in the rain: off again three times as soon, hopping now and then, splashing as it
// walks
const isWaterMon = (name) => (MON_TYPES[dexKey(name)] ?? []).includes('Water')
const playsInRain = (r) => isRaining() && isWaterMon(r.name)
const RAIN_PLAY = 3
const HOP_TICKS = 12
const SPLASH_TICKS = 10
const SPLASH = 0x5ab4ff

// A mon's favorite spot on the Ranch, where it goes now and then: one of its zone, from a seed of
// its own, the same as long as the meadow is; and where it lies, as its card says, by the nearest
// thing worth naming, else by its zone
const FAVORITE_ODDS = 1 / 3
export const favoriteSpot = (name) => spotFor(name, seeded((idOf(name + ' ' + (S.ranchSeed ?? 1)) % 2147483646) + 1))
const NEAR_THING = 8
const NAMED_THINGS = () => [[TREE, 'tree'], [SNOW_PINE, 'tree'], [PALM, 'tree'], [BOULDER, 'boulder'], [LAVA_ROCK, 'boulder'], [HOUSE, 'house']]
export function favoriteWhere(name) {
  const { width, height } = S.ranch
  const spot = favoriteSpot(name)
  const decor = decorOf(width, height)
  const feet = { x: spot.x + widthOf(name) / 2, y: spot.y }
  const near = (piece) => Math.hypot(Math.max(0, piece.left - feet.x, feet.x - piece.right), Math.max(0, piece.top - feet.y, feet.y - piece.base)) <= NEAR_THING
  const brought = [...decor.tall, ...decor.flat].find((piece) => piece.brought && near(piece))
  if (brought) return extraOf(brought.brought)
  // The pond's water or the sea's, apart
  const byWater = (zone) => decor.waters.some((water) => water.zone === zone && water.into(feet.x, feet.y) < 3)
  if (byWater('pond')) return 'pond'
  if (byWater('beach')) return 'beach'
  const thing = decor.tall.find((piece) => near(piece) && NAMED_THINGS().some(([art]) => art === piece.art))
  if (thing) return NAMED_THINGS().find(([art]) => art === thing.art)[1]
  const barn = barnOf(width)
  if (Math.hypot(feet.x - barn.door, feet.y - barn.base) < 24) return 'barn'
  return zoneOf(name)
}

// A wild mon dropping by the Ranch, as play/ranch.js lets one come: in from the meadow's side,
// wandering its zone a while, then off the way it came; none at night, when one there leaves
const VISIT_TICKS = 2400
export function visitorComes(ranch, name, zone, random) {
  const from = random() < 0.5 ? -widthOf(name) : ranch.width
  const spot = spotFor(name, random)
  ranch.visitor = { name, zone, x: from, y: spot.y, dir: from < 0 ? 1 : -1, mood: 'walk', target: spot, until: S.tick + VISIT_TICKS, since: S.tick, from, visitor: true }
}
const VISITOR_BERRY_ODDS = 1 / 2
function leaveBerry(ranch, v, random) {
  const { width, height } = ranch
  const across = BERRIES[0].rows[0].length
  const x = Math.max(0, Math.min(width - across, Math.round(v.x + widthOf(v.name) / 2 - across / 2)))
  const dry = [-BERRY_DRY, 0, BERRY_DRY].every((dx) => decorOf(width, height).inPond(x + across / 2 + dx, v.y) > 1.2)
  if (zoneAt((x + across / 2) / width, v.y / height) !== 'meadow' || !dry || v.y <= barnOf(width).base) return
  ranch.berry = { x, y: v.y, kind: Math.floor(random() * BERRIES.length), at: S.nowMs, visit: true }
  ranch.berryTick = S.tick
}
function stepVisitor(ranch, night, random) {
  const v = ranch.visitor
  if (!v) return
  // Its while up, or night come, it heads off the way it came, and is gone once past the side;
  // by day, every other one leaves a berry where it stood, on the meadow and out of the water
  if ((S.tick >= v.until || night || (isRaining() && !isWaterMon(v.name))) && v.mood !== 'leave') {
    if (!night && !ranch.berry && random() < VISITOR_BERRY_ODDS) leaveBerry(ranch, v, random)
    Object.assign(v, { mood: 'leave', target: { x: v.from, y: v.y } })
  }
  if (v.mood === 'walk' || v.mood === 'leave') {
    if (S.tick % STEP_TICKS !== 0) return
    if (v.x !== v.target.x || v.y !== v.target.y) {
      walkOn(v, 1)
      return
    }
    if (v.mood === 'leave') {
      ranch.visitor = null
      return
    }
    if (!v.seen) lookUp(ranch, { x: v.x + widthOf(v.name) / 2, y: v.y })
    Object.assign(v, { mood: 'stand', until2: S.tick + between(STAND_TICKS, random), since: S.tick, seen: true })
    return
  }
  if (S.tick >= v.until2) Object.assign(v, { mood: 'walk', target: spotFor(v.name, random), since: S.tick })
}
const berryStamp = (berry, ground) => stamp(berry.x, ground - BERRIES[berry.kind].rows.length, BERRIES[berry.kind].rows, BERRIES[berry.kind].colors)

// The meadow's mons as stamps, the first a pixel has winning, so the nearest go first, a tall
// thing a mon stands behind among them where it stands, then a berry dropped
export function ranchStamps() {
  const { width, height, residents, berry } = S.ranch
  const hiding = hidingAny([...residents, ...(S.ranch.visitor ? [S.ranch.visitor] : [])], width, height).map((piece) => ({ y: piece.base, stamps: [stamp(piece.left, piece.top, piece.art, DECOR_INKS[theme()])] }))
  const visitor = S.ranch.visitor ? [{ y: S.ranch.visitor.y, stamps: residentStamps(S.ranch.visitor, Math.round(S.ranch.visitor.x), S.ranch.visitor.y, null) }] : []
  // A flier drawn up in the air, by its depth on the ground
  const mons = [...residents.map((r) => ({ y: r.y, stamps: [...(doingNow(r, 'cone') ? [coneStamp(Math.round(r.x), r.y - Math.round(r.air ?? 0), [widthOf(r.name), heightOf(r.name)], theme())] : []), ...residentStamps(r, Math.round(r.x), r.y - Math.round(r.air ?? 0), neighborOf(r, residents))] })), ...visitor, ...campfire(width, height), ...standStamps(width, height), ...snowmanStamps(), ...trainerOnMeadow(), ...oakOnMeadow(), ...cakeOnMeadow(), ...propsOnMeadow()]
  const stamps = [...mons, ...hiding].sort((a, b) => b.y - a.y).flatMap((item) => item.stamps)
  const trails = residents.flatMap((r) => trailStamps(r.trail, (speck) => [speck.x, speck.y - 1 - speck.lift]))
  // The scene's weather over the meadow too, with mons out on it: its rain, or snow, its heat haze,
  // its rainbow, none with /pokemon weather off
  const weather = residents.length === 0 || !S.weatherOn ? [] : [...rainStamps(width, height, S.tick, S.nowMs), ...heatStamps(width, height, S.tick), ...rainbowStamps(width, height)]
  const egg = S.ranch.egg && S.tick < S.ranch.egg.until ? [stamp(S.ranch.egg.x, S.ranch.egg.y - EGG.length, EGG, EGG_INKS)] : []
  const puddles = S.tick < (S.ranch.wetUntil ?? -Infinity) ? puddlesOf(width, height).map((p) => stamp(p.x, p.y, PUDDLE, PUDDLE_INKS[theme()])) : []
  const hearts = (S.ranch.hearts ?? []).filter((h) => S.tick < h.until).map((h) => stamp(h.x, h.y, HEART, { h: HEART_COLORS[theme()] }))
  const mounds = (S.ranch.mounds ?? []).filter((m) => S.tick < m.until).map((m) => stamp(m.x, m.y - MOUND.length, MOUND, MOUND_INKS[theme()]))
  const prints = (S.ranch.prints ?? []).filter((p) => S.tick < p.until).map((p) => stamp(p.x, p.y, PRINT, { p: PRINT_INK[theme()] }))
  // Under the mons, the shadows of those flying
  const shadows = residents.filter((r) => (r.mood === 'walk' || r.mood === 'leave') && (r.air ?? 0) > 2).map((r) => stamp(Math.round(r.x) + 2, r.y - 1, ['s'.repeat(Math.max(1, widthOf(r.name) - 4))], { s: SHADOW[theme()] }))
  return [...stamps, ...(berry ? [berryStamp(berry, berry.y)] : []), ...egg, ...hearts, ...newShine(width, height), ...confetti(width, height), ...trails, ...weather, ...airOverMeadow(width, height), ...puddles, ...prints, ...mounds, ...moonStamps(), ...pondStamps(width, height), ...shadows]
}

// The campfire's flames at night, a fire mon out to light it, the bigger the mightier the mightiest
// of them, flickering; drawn among the mons by its base, so one in front stands over it
const FLAMES = [
  ['.r.', 'ror', 'oyo'],
  ['..r..', '.rr..', '.ror.', 'rooor', 'royor'],
  ['...r...', '..rr...', '..ror..', '.roor..', '.royor.', 'rooyoor', 'royyyor'],
  ['..r....', '...r...', '..rr.r.', '..ror..', '.roorr.', '.royor.', 'rooyoor', 'royyyor', 'royyyor'],
]
const FLAME_INKS = { r: 0xe04818, o: 0xffb030, y: 0xffe880 }
const FLICKER_TICKS = 6
// The campfire's pit and size while it's lit: for the evening by it, and through the night
function litFire(width, height) {
  const hour = new Date(S.nowMs).getHours()
  if ((!NIGHT(hour) && hour !== EVENING_HOUR) || hidden('campfire') || isRaining()) return null
  const size = campfireSize(S.ranch.residents)
  const pit = decorOf(width, height).spots.get('campfire')
  return size === null || !pit ? null : { pit, size }
}
function campfire(width, height) {
  const lit = litFire(width, height)
  if (!lit) return []
  const { pit, size } = lit
  // Every few ticks it leans the other way
  const rows = Math.floor(S.tick / FLICKER_TICKS) % 2 === 0 ? FLAMES[size] : FLAMES[size].map((row) => [...row].reverse().join(''))
  const left = pit.left + Math.floor((FIRE_PIT[0].length - rows[0].length) / 2)
  const top = pit.top + 1 - rows.length
  // Over a bigger fire a spark or two rising, each its own way
  const sparks = Array.from({ length: size - 1 }, (_, k) => {
    const rise = (S.tick + k * 9) % SPARK_TICKS
    if (rise >= SPARK_RISE) return null
    const x = pit.left + 4 + ((k * 3 + Math.floor((S.tick + k * 9) / SPARK_TICKS) * 2) % 5) - 2
    return stamp(x, top - 1 - Math.floor(rise / 2), ['s'], { s: rise < SPARK_RISE / 2 ? FLAME_INKS.y : FLAME_INKS.o })
  }).filter(Boolean)
  return [{ y: pit.base, stamps: [stamp(left, top, rows, FLAME_INKS), ...sparks] }]
}
const SPARK_TICKS = 18
const SPARK_RISE = 12

// The evening at the campfire, from 21:00, a fire mon out to light it, none in the rain or snow: an evening of its own each
// day, from a seed of the day, starting between EVENING_EARLIEST and EVENING_LATEST minutes past,
// the mons coming to it one after another, or the friends in pairs, or all at once, each to a
// spot round the fire of its own; the plan made again as one comes out or goes in
const EVENING_HOUR = 21
const EVENING_EARLIEST = 0
const EVENING_LATEST = 45
const EVENING_WAYS = ['turns', 'pairs', 'all']
function fireEvening(ranch, hour) {
  if (hour !== EVENING_HOUR || hidden('campfire') || isRaining() || campfireSize(ranch.residents) === null) return null
  const pit = decorOf(ranch.width, ranch.height).spots.get('campfire')
  if (!pit) return null
  const day = new Date(S.nowMs).toDateString()
  const names = ranch.residents.filter((r) => r.mood !== 'leave').map((r) => r.name)
  const key = day + '|' + names.join() + '|' + ranch.width + '|' + ranch.height + '|' + pit.x + ',' + pit.y
  // The zones' ovals too, the same while the ground stays as it is
  if (ranch.evening?.key !== key || ranch.evening.ovals !== terrainOvals()) ranch.evening = { key, ovals: terrainOvals(), ...eveningOf(ranch, day, names, pit) }
  return ranch.evening
}
function eveningOf(ranch, day, names, pit) {
  const random = seeded((idOf(day + ' ' + (S.ranchSeed ?? 1)) % 2147483646) + 1)
  const evening = new Date(S.nowMs)
  evening.setHours(EVENING_HOUR, 0, 0, 0)
  const start = evening.getTime() + (EVENING_EARLIEST + Math.floor(random() * (EVENING_LATEST - EVENING_EARLIEST + 1))) * 60000
  const end = evening.getTime() + 60 * 60000
  const way = EVENING_WAYS[Math.floor(random() * EVENING_WAYS.length)]
  // Those that come together: friends side by side, as the pairs come, the rest each on its own
  const order = names.toSorted().map((name) => ({ name, at: random() })).sort((a, b) => a.at - b.at).map((o) => o.name)
  const groups = []
  for (const name of order) {
    if (groups.some((group) => group.includes(name))) continue
    const friend = way === 'pairs' ? order.find((other) => !groups.some((group) => group.includes(other)) && friendsOf(name).includes(other)) : null
    groups.push(friend ? [name, friend] : [name])
  }
  const gap = (end - start) / (groups.length + 1)
  const times = Object.fromEntries(groups.flatMap((group, k) => group.map((name) => [name, way === 'all' ? start : Math.round(start + k * gap)])))
  // A spot each round the fire, by turns left and right of it, further out as they come, one already
  // by it kept there
  const spots = {}
  const kept = ranch.evening?.spots ?? {}
  const taken = []
  for (const name of groups.flat()) {
    const had = kept[name]
    if (had && ranch.residents.some((r) => r.name === name && r.atFire)) {
      spots[name] = had
      taken.push({ left: had.x, right: had.x + widthOf(name), top: had.y - 1, base: had.y })
    }
  }
  const box = (name, spot) => ({ left: spot.x, right: spot.x + widthOf(name), top: spot.y - 1, base: spot.y })
  for (const name of groups.flat()) {
    if (spots[name]) continue
    for (let slot = 0; slot < FIRE_SLOTS && !spots[name]; slot++) {
      const spot = fireSlot(pit, name, slot)
      if (standable(name, spot) && spot.x >= 0 && spot.x <= ranch.width - widthOf(name) && !taken.some((other) => overlaps(box(name, spot), other, 0))) {
        spots[name] = spot
        taken.push(box(name, spot))
      }
    }
  }
  // Some evenings, Jigglypuff among them, a while after the last has come, its lullaby, if before
  // the evening is over
  const last = Math.max(...Object.values(times))
  const lullabyAt = names.some((name) => dexKey(name) === 'jigglypuff') && random() < LULLABY_ODDS ? last + between(LULLABY_AFTER, random) * 60000 : null
  return { times, spots, way, lullabyAt: lullabyAt !== null && lullabyAt < end ? lullabyAt : null }
}
// Those by the fire sing now and then, notes rising by them; of some evenings Jigglypuff sings its
// song a while, the others hushed, and all by the fire fall asleep, itself too, each sleeping there
// on till a time of its own, LULLED_FOR minutes on, and going to its bed; every other such evening,
// by a seed of the day, Jigglypuff, cross that they slept through its song, scribbles on their faces
const SING_EVERY = 600
const SING_SHOW = 100
const NOTE = ['.nn', '.n.', 'nn.']
const NOTE_INKS = { dark: 0xfff0b0, light: 0x8a5a00 }
const LULLABY_ODDS = 1 / 2
const LULLABY_AFTER = [5, 15]
const LULLABY_TICKS = 100
const LULLED_FOR = [5, 40]
const SCRIBBLE_EVERY = 2
const singing = (song) => song && !song.done && S.tick - song.start < LULLABY_TICKS
const lulledUntil = (name) => S.nowMs + (LULLED_FOR[0] + (idOf(name + ' ' + new Date(S.nowMs).toDateString()) % (LULLED_FOR[1] - LULLED_FOR[0] + 1))) * 60000
function lullabyStep(ranch, evening) {
  const day = new Date(S.nowMs).toDateString()
  const song = ranch.lullaby
  if (song?.day === day) {
    if (song.done || S.tick - song.start < LULLABY_TICKS) return
    song.done = true
    const cross = idOf('scribbles ' + day) % SCRIBBLE_EVERY === 0
    for (const r of ranch.residents) if (r.atFire && r.mood === 'stand' && !(cross && r.name === song.singer)) Object.assign(r, { mood: 'nap', until: Infinity, lulled: lulledUntil(r.name) })
    const singer = cross && ranch.residents.find((r) => r.name === song.singer && r.atFire && r.mood === 'stand')
    if (singer) scribbleNext(ranch, song, singer)
    return
  }
  if (!evening?.lullabyAt || S.nowMs < evening.lullabyAt) return
  const singer = ranch.residents.find((r) => dexKey(r.name) === 'jigglypuff' && r.atFire && r.mood === 'stand')
  if (!singer) return
  ranch.lullaby = { day, start: S.tick, singer: singer.name }
  saw(singer, 'lullaby')
}
function songStamps(r, x, top, wide) {
  const song = S.ranch.lullaby
  const lullaby = singing(song)
  if (r.doing === 'scribble' || (lullaby ? song.singer !== r.name : (S.tick + idOf(r.name) * 13) % SING_EVERY >= SING_SHOW)) return []
  const ink = lullaby ? HEART_COLORS[theme()] : NOTE_INKS[theme()]
  return [0, 1].map((k) => {
    const rise = (S.tick + k * 10) % 20
    return stamp((k === 0 ? x + wide : x - NOTE[0].length) + (Math.floor(rise / 5) % 2), Math.max(0, top - 2 - Math.floor(rise / 4)), NOTE, { n: ink })
  })
}
// Jigglypuff cross, an angry mark over it and a marker in hand, goes to each asleep by the fire in
// turn, nearest first, and stands beside it SCRIBBLE_TICKS scribbling on its face: a mustache and
// a line across its brow, in whichever of SCRIBBLE_INKS stands out most from its own colors, there
// till it wakes of a morning; all done, Jigglypuff lies down there too. Called off, it stops.
const SCRIBBLE_TICKS = 60
const SCRIBBLE = ['.kkkk.', '......', 'kk..kk', 'k.kk.k']
const SCRIBBLE_INKS = [0xff2a2a, 0xff3cf0, 0x22e8ff, 0x9dff1e]
const SCRIBBLE_KEEP_HOUR = 7
const ANGER = ['.r.r.', 'rr.rr', '.....', 'rr.rr', '.r.r.']
const ANGER_INK = 0xff3b3b
const MARKER = ['t', 'm', 'm', 'm']
const MARKER_INKS = { t: 0xff5f9e, m: 0xf4f4f4 }
function scribbleStep(ranch) {
  const song = ranch.lullaby
  const jiggly = song?.scribbling && ranch.residents.find((o) => o.name === song.singer)
  if (!jiggly) return
  if (jiggly.doing !== 'scribble') {
    song.scribbling = false
    return
  }
  if (jiggly.mood !== 'stand' || jiggly.x !== jiggly.target.x || jiggly.y !== jiggly.target.y) return
  if (song.scribbleAt === null) {
    Object.assign(song, { scribbleAt: S.tick })
    Object.assign(jiggly, { meetWith: jiggly.with, meetUntil: S.tick + SCRIBBLE_TICKS })
    return
  }
  if (S.tick - song.scribbleAt < SCRIBBLE_TICKS) return
  const sleeper = ranch.residents.find((o) => o.name === jiggly.with)
  if (sleeper?.mood === 'nap') sleeper.scribbled = keptTill()
  scribbleNext(ranch, song, jiggly)
}
// To the nearest still asleep by the fire with a clean face, else to sleep where it stands
function scribbleNext(ranch, song, jiggly) {
  const clean = ranch.residents.filter((o) => o !== jiggly && o.lulled && o.mood === 'nap' && !scribbledNow(o))
  Object.assign(song, { scribbling: clean.length > 0, scribbleAt: null })
  if (clean.length === 0) {
    Object.assign(jiggly, { doing: null, mood: 'nap', until: Infinity, lulled: lulledUntil(jiggly.name) })
    return
  }
  const next = clean.reduce((a, b) => (apart(a, jiggly) <= apart(b, jiggly) ? a : b))
  const spot = [besideRight(jiggly, next), besideLeft(jiggly, next)].find((at) => standable(jiggly.name, at)) ?? { x: jiggly.x, y: jiggly.y }
  Object.assign(jiggly, { mood: 'walk', target: spot, doing: 'scribble', with: next.name })
}
// Kept till the next morning, past the latest a sleeper wakes, for one that never goes to bed
function keptTill() {
  const morning = new Date(S.nowMs)
  morning.setDate(morning.getDate() + 1)
  morning.setHours(SCRIBBLE_KEEP_HOUR, 0, 0, 0)
  return morning.getTime()
}
const scribbledNow = (r) => !r.visitor && S.nowMs < (r.scribbled ?? 0)
// The ink of the four furthest from all of a mon's own
const inkGap = (a, b) => Math.hypot(((a >> 16) & 255) - ((b >> 16) & 255), ((a >> 8) & 255) - ((b >> 8) & 255), (a & 255) - (b & 255))
function scribbleInk(colors) {
  const own = Object.values(colors).filter((ink) => typeof ink === 'number')
  const nearest = (ink) => Math.min(...own.map((c) => inkGap(ink, c)))
  return SCRIBBLE_INKS.reduce((best, ink) => (nearest(ink) > nearest(best) ? ink : best))
}
// On a face: its brow a quarter down from the top of its body
function scribbleStamp(rows, colors, x, top) {
  const head = rows.findIndex((row) => /[^.]/.test(row))
  const body = rows.length - head
  return stamp(x + Math.round(rows[0].length / 2) - 3, top + head + Math.round(body / 4), SCRIBBLE, { k: scribbleInk(colors) })
}
// Cross, its mark over it, the marker on the side of the one it goes to, moving as it scribbles
function crossStamps(r, x, top, wide) {
  const sleeper = S.ranch.residents.find((o) => o.name === r.with)
  const side = sleeper && sleeper.x > r.x ? x + wide : x - 1
  const scribbling = r.mood === 'stand' && S.tick % 8 < 4 ? 1 : 0
  return [stamp(x + wide - 4, Math.max(0, top - 4), ANGER, { r: ANGER_INK }), stamp(side, top + Math.floor((r.y - top) / 2) - 2 - scribbling, MARKER, MARKER_INKS)]
}

// The k-th spot round the fire: by turns left and right of it, at its depth or a little nearer,
// further out each pair
const FIRE_SLOTS = 16
function fireSlot(pit, name, k) {
  const wide = widthOf(name)
  const out = Math.floor(k / 4) * FIRE_SLOT_STEP
  const nearer = Math.floor(k / 2) % 2 === 1
  const x = k % 2 === 0 ? pit.left - 2 - wide - out + (nearer ? 6 : 0) : pit.right + 2 + out - (nearer ? 6 : 0)
  return { x: Math.round(x), y: Math.min(S.ranch.height, pit.base + (nearer ? 6 : 0)) }
}
const FIRE_SLOT_STEP = 14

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
  const flames = NIGHT(hour) && S.ranch ? S.ranch.residents.flatMap(glowOf) : []
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + width + ' ' + height + '" preserveAspectRatio="none" shape-rendering="crispEdges"><rect width="' + width + '" height="' + height + '" fill="' + color + '" fill-opacity="' + alpha + '"/>' + flies.join('') + flames.join('') + '</svg>'
}
// The mons as SVG, at the meadow's size, the layer over its ground: the nearest over the ones
// behind, a nap's z or a heart over them; made once for the look whether it moved and the draw after
export function ranchSvg() {
  const { width, height } = S.ranch
  return onceATick('ranch', width + '|' + height + '|' + theme() + '|' + (S.ranchSeed ?? 1) + '|' + meadowLook(), () => stampsSvg(ranchStamps(), width, height))
}

// The band's row, width pixels wide: the same mons in a line, each as far along as it is across
// the meadow, one at its edge at the row's, the nearer over the ones behind, before the scenery of their zones' spans
const alongRow = (x, width, wide) => Math.round((x * (width - wide)) / Math.max(1, S.ranch.width - wide))
export const ranchBandSvg = (width) => onceATick('ranch band', width + '|' + S.ranch.width + '|' + theme(), () => ranchRowSvg(width))
function ranchRowSvg(width) {
  const { residents, berry } = S.ranch
  const stamps = [...residents].sort((a, b) => b.y - a.y).flatMap((r) => residentStamps(r, alongRow(r.x, width, widthOf(r.name)), RANCH_PIXELS, null))
  if (berry) stamps.push(berryStamp({ ...berry, x: alongRow(berry.x, width, BERRIES[berry.kind].rows[0].length) }, RANCH_PIXELS))
  stamps.push(...residents.flatMap((r) => trailStamps(r.trail, (speck) => [alongRow(speck.from, width, speck.wide) + speck.off, RANCH_PIXELS - 1 - speck.lift])))
  const zones = ranchZones(residents, width).map((z) => habitatScenery(z.art, z.x, z.width, RANCH_PIXELS))
  return stampsSvg([...stamps, ...zones], width, RANCH_PIXELS)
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
  const { barn, tall, spots } = decorOf(width, height)
  const share = (what, piece) => ({ what, left: piece.left / width, right: piece.right / width, top: piece.top / height, bottom: piece.base / height })
  // The ice cream stand's cart while it's up, its room but for the sides kept for a wide server, first,
  // as the statues' span may reach a corner of it
  const cart = S.iceCart ? spots.get('icecart') : null
  const statues = tall.filter((piece) => piece.brought === 'statues')
  const avenue = statues.length > 0 && { left: Math.min(...statues.map((s) => s.left)), right: Math.max(...statues.map((s) => s.right)), top: Math.min(...statues.map((s) => s.top)), base: Math.max(...statues.map((s) => s.base)) }
  return [...(cart ? [share('stand', { ...cart, left: cart.left + CART_INSET, right: cart.right - CART_INSET })] : []), ...(avenue ? [share('statues', avenue)] : []), ...(shownBadges() ? [share('badges', barn)] : [])]
}

export function ranchSpots(rowWidth = null) {
  const { width, height, residents, visitor } = S.ranch
  // A wild visitor in the tab alone, never on the band
  return [...residents, ...(visitor && rowWidth === null ? [visitor] : [])]
    .sort((a, b) => b.y - a.y)
    .map((r) => {
      if (rowWidth !== null) {
        const x = stepped(alongRow(r.x, rowWidth, widthOf(r.name)))
        return { name: r.name, left: Math.max(0, x / rowWidth), right: Math.min(1, (x + widthOf(r.name)) / rowWidth) }
      }
      const x = stepped(r.x)
      const y = stepped(r.y - (r.air ?? 0))
      return { name: r.name, ...(r.visitor ? { visitor: true } : {}), left: Math.max(0, x / width), right: Math.min(1, (x + widthOf(r.name)) / width), top: Math.max(0, (y - heightOf(r.name)) / height), bottom: Math.min(1, y / height) }
    })
}
