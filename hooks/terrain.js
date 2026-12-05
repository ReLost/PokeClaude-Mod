// The Ranch's terrain: its biomes, which kinds of mon live in each, and how far each has grown, as
// the kinds of it caught in the Pokédex bring it, by itself. The three the meadow starts with, the
// forest, the rocks, and the pond, grow a step at half their kinds caught and another at most of
// them; snow, a volcano, a beach, and a city come once a quarter of theirs are caught, at least
// two, and grow the same way after. In the Ranch tab's Extras one is set back to its start size,
// or a new one turned off, for every session, under ranchHidden: 'grown:<biome>' for its start
// size, the biome's own name for off.

import { DEX, dexKey, isCaught, NATIONAL_DEX } from './dex.js'
import { HABITATS } from './habitats.js'
import { S } from './state.js'
import { MON_TYPES } from './types.js'

// In the order a kind takes the first it belongs to: the new biomes, by type for snow and the
// volcano, by habitat for the beach and the city, then the three the meadow starts with; a kind
// of none of them lives on the meadow. A new biome not on the Ranch leaves its kinds to the next.
const habitatOf = (key) => HABITATS.find((h) => h.mons.includes(key))?.key ?? null
const typed = (type) => (key) => (MON_TYPES[key] ?? []).includes(type)
const housed = (...habitats) => (key) => habitats.includes(habitatOf(key))
export const BIOMES = [
  { key: 'snow', fresh: true, holds: typed('Ice') },
  { key: 'volcano', fresh: true, holds: typed('Fire') },
  { key: 'beach', fresh: true, holds: housed('sea') },
  { key: 'city', fresh: true, holds: housed('urban') },
  { key: 'pond', holds: housed('waters-edge', 'sea') },
  { key: 'rocks', holds: housed('cave', 'mountain', 'rough-terrain') },
  { key: 'forest', holds: housed('forest') },
]
export const FRESH_BIOMES = BIOMES.filter((b) => b.fresh).map((b) => b.key)

// The biome a kind lives in, of the new biomes those on the Ranch alone, kept for each set of them
// as the Ranch asks for its mons' zones many times a frame
const biomeFound = (key, here) => BIOMES.find((b) => (!b.fresh || here.includes(b.key)) && b.holds(key))?.key ?? 'meadow'
const biomesFor = new Map()
export function biomeOfKind(key, here = FRESH_BIOMES) {
  const id = here.join()
  if (!biomesFor.has(id)) biomesFor.set(id, new Map())
  const known = biomesFor.get(id)
  if (!known.has(key)) known.set(key, biomeFound(key, here))
  return known.get(key)
}

// Each biome's own kinds, every new one on the Ranch, so a kind counts toward one biome alone
const KINDS = Object.fromEntries(BIOMES.map((b) => [b.key, DEX.filter((key) => biomeOfKind(key) === b.key)]))
export const kindsOf = (biome) => KINDS[biome] ?? []

// How many of its kinds caught bring a biome each step: a new one's first is its coming; never
// every kind of it, as the snow's five would have its last step wait on Articuno
const SHARES = { fresh: [0.25, 0.6, 0.85], first: [0.5, 0.85] }
export function stepsAt(biome) {
  const total = kindsOf(biome).length
  const fresh = FRESH_BIOMES.includes(biome)
  return (fresh ? SHARES.fresh : SHARES.first).map((share, k) => Math.min(total - 1, Math.max(fresh && k === 0 ? 2 : 1, Math.ceil(share * total))))
}

// The kinds caught, as the Pokédex keeps them, Johto's too, for S.caughtKinds; the biomes count
// Kanto's alone
export const caughtKindsOf = (dex) => (dex && typeof dex === 'object' ? NATIONAL_DEX.filter((key) => isCaught(dex[key])) : [])
// The kinds caught as a Pokédex read has them, the list as it was kept when they're the same, so
// what's made from it isn't made anew, and when the read is no Pokédex, as one gone wrong is
export const keptKinds = (was, dex) => {
  if (!dex || typeof dex !== 'object') return was
  const now = caughtKindsOf(dex)
  return now.join() === was.join() ? was : now
}

// Each biome as the kinds caught have it, before anything is set back or turned off: how many of
// its kinds are caught, and its steps, a new one's first being its coming, a first one's none
export function earnedTerrain(caught) {
  const have = new Set(caught.map(dexKey))
  return Object.fromEntries(BIOMES.map((b) => {
    const n = kindsOf(b.key).filter((key) => have.has(key)).length
    return [b.key, { n, total: kindsOf(b.key).length, steps: stepsAt(b.key).filter((need) => n >= need).length }]
  }))
}

// Each biome on the Ranch and the steps its kinds caught have grown it, a new one's coming not
// counted; a new one not come yet, given no place yet, or turned off is not on it
function grownOn(caught, hidden, placed) {
  const earned = earnedTerrain(caught)
  const grown = {}
  for (const { key, fresh } of BIOMES) {
    const { steps } = earned[key]
    if (fresh && (steps === 0 || hidden.includes(key) || !placed.includes(key))) continue
    grown[key] = fresh ? Math.max(0, steps - 1) : steps
  }
  return grown
}
// The steps the biomes given a place on the Ranch have grown, all told, those turned off too: the
// points to share among those on when their sizes are set by hand, so turning one off frees its
// points rather than taking another's
export const sizePool = (caught, placed = S.ranchBiomes) => Object.values(grownOn(caught, [], placed)).reduce((n, steps) => n + steps, 0)
// The terrain on show for the kinds caught, the new biomes the Ranch's levels gave a place, and
// what's put away: for each biome on the Ranch, how many steps it has grown, or one set back to its
// start size none; or, with points given, the steps set by hand for each, as many as the pool
// holds, the one given the most giving a step back first while they hold more, the last of them
// in the biomes' order of those alike
export function terrainFrom(caught, hidden, placed = S.ranchBiomes, points = null) {
  const grown = grownOn(caught, hidden, placed)
  if (!points) return Object.fromEntries(Object.entries(grown).map(([key, steps]) => [key, hidden.includes('grown:' + key) ? 0 : steps]))
  const given = Object.fromEntries(Object.keys(grown).map((key) => [key, Math.max(0, Math.floor(Number(points[key]) || 0))]))
  for (let over = Object.values(given).reduce((n, steps) => n + steps, 0) - sizePool(caught, placed); over > 0; over--) {
    const most = Object.keys(given).reduce((a, b) => (given[b] >= given[a] ? b : a))
    given[most]--
  }
  return given
}
// The steps set by hand for each biome while they are, as Cozy mode never has them, or null
export const handPoints = () => (!S.cozy && S.ranchSizes.manual ? S.ranchSizes.points : null)
// The terrain on show now, kept while what it's made from stays as it is, as the Ranch asks for
// it many times a frame, what it's made from told apart by identity, as each is put in anew as it
// changes, never changed in place
let made = { from: null, hidden: null, biomes: null, points: null, terrain: null }
export function terrainNow() {
  const points = handPoints()
  if (made.from !== S.caughtKinds || made.hidden !== S.ranchHidden || made.biomes !== S.ranchBiomes || made.points !== points) made = { from: S.caughtKinds, hidden: S.ranchHidden, biomes: S.ranchBiomes, points, terrain: terrainFrom(S.caughtKinds, S.ranchHidden, S.ranchBiomes, points) }
  return made.terrain
}
// The sizes set by hand as saved, or as none: whether they're on, and the steps given each biome
export function sizesOf(saved) {
  const points = saved && typeof saved.points === 'object' && saved.points !== null ? Object.fromEntries(BIOMES.map(({ key }) => [key, Math.max(0, Math.floor(Number(saved.points[key]) || 0))])) : null
  return { manual: saved?.manual === true && points !== null, points }
}

// The Ranch's levels that each give a new biome a place on it
export const BIOME_LEVELS = [3, 5, 7, 9]
// When a new biome was earned, by the Pokédex's first catch of each of its kinds: the moment the
// kind that brought its coming was caught, or never
export function earnedAt(biome, dex) {
  const times = kindsOf(biome).map((key) => dex?.[key]?.caught).filter((time) => typeof time === 'number').sort((a, b) => a - b)
  return times[stepsAt(biome)[0] - 1] ?? Infinity
}
