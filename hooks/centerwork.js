// The Pokémon Center's helpers: healing mons from your Box helping Nurse Joy, a job as hooks/jobs.js
// has them, its helpers taking turns, tiring by your work's time they help through. The one at the
// Center has a mon you take there back on its feet sooner, and the helpers of every other job rest
// sooner; each kind's knack, one of those two, does more of it. Kept in the store under centerWork
// as { roles: { normal } }, the role's { helper, auto, helpers }.
import { jobOf, jobStateOf } from './jobs.js'

const HOUR_MS = 60 * 60 * 1000
export const CENTER_ROLES = ['normal']
export const CENTER_KNACKS = ['heal', 'rest']

// The healers of gens 1 and 2, Normal kinds all, in the Pokédex's order, by their gifts out of 5,
// care, patience, and rest, and their knack: healing at the Center, or the helpers' rest
const HEALERS = {
  clefairy: [2, 2, 4, 'rest'],
  clefable: [3, 3, 4, 'rest'],
  jigglypuff: [2, 2, 4, 'rest'],
  wigglytuff: [3, 3, 3, 'rest'],
  chansey: [4, 4, 3, 'heal'],
  cleffa: [1, 1, 5, 'rest'],
  igglybuff: [1, 1, 5, 'rest'],
  snubbull: [2, 3, 3, 'heal'],
  granbull: [3, 4, 2, 'heal'],
  miltank: [4, 4, 3, 'heal'],
  blissey: [5, 5, 4, 'heal'],
}

// Its ranks by the hours it helped, each a little faster, as the couriers'; helping 1.2 + 0.1 × care
// times as fast, 4 + 2 × patience hours before it tires, and resting 36 − 6 × rest hours, its own
// rest no sooner for one of its own at the Center
const RANKS = [
  { name: 'Novice', at: 0, pace: 1 },
  { name: 'Center aide', at: 20 * HOUR_MS, pace: 1.1 },
  { name: 'Center healer', at: 60 * HOUR_MS, pace: 1.2 },
]
export const CENTER_JOBS = {
  normal: jobOf({ kinds: HEALERS, ranks: RANKS, pace: (care) => 1.2 + 0.1 * care, stamina: (patience) => (4 + 2 * patience) * HOUR_MS, rest: (rest) => (36 - 6 * rest) * HOUR_MS, eased: false }),
}
const HEALING = CENTER_JOBS.normal
const knackOf = (name) => HEALING.giftsOf(name).knack

// How many times as fast the one at the Center, as its work stands, has a mon back on its feet, a
// quarter more with its knack; and how many times as fast the other jobs' helpers rest, half its
// pace past one, all of it with its knack
export const healPace = (state, name) => HEALING.paceOf(state, name) * (knackOf(name) === 'heal' ? 1.25 : 1)
export const restPace = (state, name) => 1 + (HEALING.paceOf(state, name) - 1) * (knackOf(name) === 'rest' ? 1 : 0.5)

// The helpers' work as saved, sound. Fields it doesn't know, as a later version's, are kept as
// saved, so this version writing it back never drops them.
export function centerWorkOf(saved) {
  const later = saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {}
  return { ...later, roles: Object.fromEntries(CENTER_ROLES.map((role) => [role, jobStateOf(CENTER_JOBS[role], saved?.roles?.[role])])) }
}
