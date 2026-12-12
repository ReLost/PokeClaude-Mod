// Professor Oak's incubator's helpers from your Box, in two roles at once, each a job of its own as
// hooks/jobs.js has them, its helpers taking turns: a Fire mon warming the Egg in it, tiring by the
// work's time it warms through, an Egg of a mon sharing a type with it faster still; and an Electric
// mon powering it while it stands empty, tiring by the turns it powers: Oak's own Egg comes sooner,
// of a rarer tier more often, and now and then of a mon sharing a type with it. The two at work at
// once warm the Egg a little faster again. Kept in the store under incubatorWork as { roles }, each
// role's { helper, auto, helpers }.
import { dexKey } from './dex.js'
import { jobOf, jobStateOf } from './jobs.js'
import { MON_TYPES } from './types.js'

const HOUR_MS = 60 * 60 * 1000
export const INCUBATOR_ROLES = ['fire', 'electric']

// Each kind of a role, in the Pokédex's order, by its gifts out of 5: power, stamina, and rest
const WARMERS = {
  charmander: [2, 2, 4],
  charmeleon: [3, 3, 3],
  charizard: [5, 4, 2],
  vulpix: [2, 3, 4],
  ninetales: [4, 4, 3],
  growlithe: [2, 3, 3],
  arcanine: [5, 4, 2],
  ponyta: [3, 2, 4],
  rapidash: [4, 3, 4],
  magmar: [4, 3, 3],
  flareon: [5, 3, 3],
  moltres: [5, 5, 4],
  cyndaquil: [2, 2, 4],
  quilava: [3, 3, 3],
  typhlosion: [5, 4, 2],
  slugma: [1, 4, 2],
  magcargo: [2, 5, 2],
  houndour: [2, 2, 4],
  houndoom: [4, 3, 3],
  magby: [3, 1, 5],
  entei: [5, 5, 5],
  hooh: [5, 5, 5],
}
const POWERERS = {
  pikachu: [2, 2, 4],
  raichu: [4, 3, 3],
  magnemite: [2, 3, 3],
  magneton: [4, 4, 2],
  voltorb: [3, 1, 5],
  electrode: [4, 2, 5],
  electabuzz: [4, 3, 3],
  jolteon: [5, 3, 3],
  zapdos: [5, 5, 4],
  chinchou: [2, 2, 4],
  lanturn: [3, 4, 3],
  pichu: [1, 1, 5],
  mareep: [1, 3, 4],
  flaaffy: [2, 3, 3],
  ampharos: [4, 4, 3],
  elekid: [3, 1, 5],
  raikou: [5, 5, 5],
}

// The ranks a helper's work brings, each a little faster: the Fire mon's by the hours it warmed, the
// Electric mon's by the turns it powered; how much work it does before it tires, in hours and in
// turns; how long it rests from its last; and by its power, how many times as fast it works
const ranksAt = (assistant, expert) => [
  { name: 'Novice', at: 0, pace: 1 },
  { name: 'Lab assistant', at: assistant, pace: 1.05 },
  { name: 'Lab expert', at: expert, pace: 1.1 },
]
const shared = { pace: (power) => 1.2 + 0.1 * power, rest: (rest) => (36 - 6 * rest) * HOUR_MS }
export const INCUBATOR_JOBS = {
  fire: jobOf({ ...shared, kinds: WARMERS, ranks: ranksAt(20 * HOUR_MS, 60 * HOUR_MS), stamina: (stamina) => (4 + 2 * stamina) * HOUR_MS }),
  electric: jobOf({ ...shared, kinds: POWERERS, ranks: ranksAt(300, 900), stamina: (stamina) => 20 + 10 * stamina }),
}

// Whether two kinds share a type, as a helper does with an Egg's mon it works for faster
export function sharesType(name, mon) {
  const types = MON_TYPES[dexKey(name)] ?? []
  return (MON_TYPES[dexKey(mon)] ?? []).some((type) => types.includes(type))
}
export const typesOf = (name) => MON_TYPES[dexKey(name)] ?? []

// What each helper at work does, by its pace: the Fire mon warms the Egg so many times as fast, a
// quarter more one sharing a type with it, and a tenth more with an Electric mon powering beside;
// the Electric mon counts an empty turn twice, and makes Oak's own Egg a tier rarer, as often as its
// pace and half its pace go past one, and of a mon sharing a type with it once in KNACK_EGG_ONCE
const KNACK_MORE = 0.25
const DUET_MORE = 0.1
export const KNACK_EGG_ONCE = 3
export const warmthMore = (state, name, egg, powered) => INCUBATOR_JOBS.fire.paceOf(state, name) + (sharesType(name, egg.mon) ? KNACK_MORE : 0) + (powered ? DUET_MORE : 0)
export const twiceChance = (state, name) => INCUBATOR_JOBS.electric.paceOf(state, name) - 1
// The empty turns a turn counts, a roll given: twice now and then with an Electric mon powering
export const turnsCounted = (powering, roll) => (powering && roll < twiceChance(powering.state, powering.name) ? 2 : 1)
export const rarerChance = (state, name) => (INCUBATOR_JOBS.electric.paceOf(state, name) - 1) / 2
// A tier a step rarer, rare only where the incubator takes rare Eggs
export const rarerTier = (tier, rareToo) => (tier === 'common' ? 'uncommon' : tier === 'uncommon' && rareToo ? 'rare' : tier)

// The helpers' work as saved, each role sound. Fields it doesn't know, as a later version's, are
// kept as saved, so this version writing the work back never drops them.
export function incubatorWorkOf(saved) {
  const later = saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {}
  return { ...later, roles: Object.fromEntries(INCUBATOR_ROLES.map((role) => [role, jobStateOf(INCUBATOR_JOBS[role], saved?.roles?.[role])])) }
}
