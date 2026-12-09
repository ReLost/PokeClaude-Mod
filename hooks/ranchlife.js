// The Ranch's own life beyond its turns and berries: its mons' friendships, made of the moments
// two of them spend side by side, the chores each type takes on, and the wild mons that drop by.
// Each kept apart from where the meadow is drawn and stepped, which asks it.

import { DEX, dexKey, LEGENDARY } from './dex.js'
import { ranchPerks } from './ranchlevel.js'
import { levelOf } from './records.js'
import { S } from './state.js'
import { biomeOfKind, kindsOf } from './terrain.js'
import { stagesUnder } from './trail.js'
import { MON_TYPES } from './types.js'

// Two mons become friends after so many moments side by side, a moment a minute counted, as
// the meadow counts the moments two up and about spend close: saved under ranchPals as
// { 'a+b': moments }, the names in order
export const PAL_MOMENTS = 20
export const palKey = (a, b) => [a, b].sort().join('+')
export const palsOf = (saved) =>
  saved && typeof saved === 'object' && !Array.isArray(saved)
    ? Object.fromEntries(Object.entries(saved).filter(([key, n]) => key.split('+').length === 2 && Number.isFinite(n) && n > 0).map(([key, n]) => [key, Math.floor(n)]))
    : {}
// The pairs still on their way to friends kept to PALS_KEPT, past it those with the fewest moments
// let go, the oldest of them first; friends are kept for good
export const PALS_KEPT = 1000
export function keptPals(pals) {
  const going = Object.entries(pals).filter(([, n]) => n < PAL_MOMENTS)
  if (going.length <= PALS_KEPT) return pals
  const ranked = going.map(([key, n], i) => ({ key, n, i })).sort((a, b) => a.n - b.n || a.i - b.i)
  const dropped = new Set(ranked.slice(0, going.length - PALS_KEPT).map((pal) => pal.key))
  return Object.fromEntries(Object.entries(pals).filter(([key]) => !dropped.has(key)))
}
// A mon's friends on the Ranch, as saved, those still in the box alone; each pals' friends by
// mon worked out once, as the Ranch asks often
const friendMaps = new WeakMap()
function friendMap(pals) {
  if (!friendMaps.has(pals)) {
    const map = new Map()
    for (const [key, n] of Object.entries(pals)) {
      const [a, b] = key.split('+')
      if (n < PAL_MOMENTS || !a || !b || a === b) continue
      map.set(a, [...(map.get(a) ?? []), b])
      map.set(b, [...(map.get(b) ?? []), a])
    }
    friendMaps.set(pals, map)
  }
  return friendMaps.get(pals)
}
export function friendsOf(name, pals = S.ranchPals) {
  return (friendMap(pals).get(name) ?? []).filter((other) => S.stats[other])
}

// The friends on the Ranch, as pairs of names, those still in the box alone
export const friendPairs = (pals = S.ranchPals) =>
  Object.entries(pals)
    .filter(([, n]) => n >= PAL_MOMENTS)
    .map(([key]) => key.split('+'))
    .filter((pair) => pair.length === 2 && pair[0] !== pair[1] && pair.every((name) => S.stats[name]))

// The chore each type takes on, by a mon's first type, and what it does for the Ranch: the
// grass mons tend the berries, so they come sooner; the water ones water the meadow, so a berry
// brings a friendship point more; the electric ones power the barn, a point more every other
// minute; the fighting, rock, and ground ones move the rocks, so finds turn up more often; and the
// fire ones, once the Ranch has its campfire at Lv. 5, light it and warm the night, so the sleepers
// grow fonder of you then too. One mon out doing it does it for the whole Ranch. Cozy mode, with
// no finds, has no rocks moved.
export const TYPE_JOBS = { Grass: 'bush', Water: 'water', Electric: 'power', Fighting: 'rocks', Rock: 'rocks', Ground: 'rocks', Fire: 'warm' }
export const JOB_WORDS = {
  bush: '🌿 Tends the berries: they come sooner',
  water: '💧 Waters the meadow: a berry brings a friendship point more',
  power: '⚡ Powers the barn: a point more every other minute',
  rocks: '💪 Moves the rocks: finds turn up more often',
  warm: '🔥 Warms the night: the sleepers grow fonder of you too',
}
export function jobOf(name) {
  const job = TYPE_JOBS[(MON_TYPES[dexKey(name)] ?? [])[0]] ?? null
  // Warming the night asks for the campfire, earned and not put away
  if (job === 'warm' && (!ranchPerks().decor.includes('campfire') || S.ranchHidden.includes('campfire'))) return null
  return job === 'rocks' && S.cozy ? null : job
}
// The chores done on the Ranch now, by the mons out, those going into the barn aside
export const jobsOut = (residents) => new Set(residents.filter((r) => r.mood !== 'leave').map((r) => jobOf(r.name)).filter(Boolean))
// How the chores change the Ranch's ways
export const BERRY_SOONER = 0.75
export const FIND_MORE = 1.5
// A small sign over a mon at its chore, now and then, its pixels and colors
export const JOB_SIGNS = {
  bush: { rows: ['.g.', 'ggg', '.d.'], colors: { g: 0x5cc85c, d: 0x3c8a3c } },
  water: { rows: ['.b.', 'bbb', '.b.'], colors: { b: 0x5ab4ff } },
  power: { rows: ['.yy', 'yy.', 'y..'], colors: { y: 0xffd23c } },
  rocks: { rows: ['ss.', 'sss', '.ss'], colors: { s: 0xa8a8b0 } },
  warm: { rows: ['.o.', 'oro', 'rrr'], colors: { o: 0xffb43c, r: 0xff5a28 } },
}

// How big the campfire burns, 0 to CAMPFIRE_MOST, by the mightiest fire mon out warming the night:
// a step for each form it evolved from and one at each of Lv. 25 and 50; null with none out
export const CAMPFIRE_MOST = 3
export function campfireSize(residents) {
  const fire = residents.filter((r) => r.mood !== 'leave' && jobOf(r.name) === 'warm')
  if (fire.length === 0) return null
  return Math.max(...fire.map((r) => Math.min(CAMPFIRE_MOST, stagesUnder(dexKey(r.name)) + (levelOf(r.name) >= 50 ? 2 : levelOf(r.name) >= 25 ? 1 : 0))))
}

// A wild mon that drops by the Ranch: one of the kinds of a zone on it, the meadow among them,
// none of those out nor a legend, picked at random; null with none to pick
export function visitorKind(zones, outNames, random) {
  const zone = zones[Math.floor(random() * zones.length)]
  const kinds = zone === 'meadow' ? DEX.filter((key) => biomeOfKind(key) === 'meadow') : kindsOf(zone)
  const pool = kinds.filter((key) => !outNames.includes(key) && !LEGENDARY.includes(key))
  return pool.length > 0 ? { zone, name: pool[Math.floor(random() * pool.length)] } : null
}
