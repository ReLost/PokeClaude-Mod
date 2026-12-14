// The dojo's training partners: Fighting mons from your Box sparring with one of its mons by the
// gym, a job as hooks/jobs.js has them, its partners taking turns, tiring by your work's time they
// train through. The one at it has its trainee grow a little with each of your turns, a micro bonus
// and never a way to evolve: it stops a level short of the trainee's next evolution by level, and at
// the level of your mon on show; each kind's knack, more XP or friendship too, the friendship
// stopping short of an evolution by it. Kept in the store under dojoWork as { roles: { fighting },
// trainee }, the role's { helper, auto, helpers }, and the trainee picked by hand, or null for the
// lowest level first.
import { everyEvolutionOf } from './evolutions.js'
import { jobOf, jobStateOf } from './jobs.js'
import { MAX_LEVEL, turnXp, xpAt } from './levels.js'
import { EVOLVE_FRIENDSHIP } from './records.js'

const HOUR_MS = 60 * 60 * 1000
export const DOJO_ROLES = ['fighting']
export const DOJO_KNACKS = ['intense', 'friendly']

// The Fighting kinds of gens 1 and 2 and Heracross, in the Pokédex's order, by their gifts out of
// 5, strength, stamina, and rest, and their knack: more XP, or friendship too
const PARTNERS = {
  mankey: [2, 2, 4, 'intense'],
  primeape: [3, 3, 3, 'intense'],
  poliwrath: [4, 4, 3, 'friendly'],
  machop: [2, 3, 4, 'friendly'],
  machoke: [3, 4, 3, 'friendly'],
  machamp: [5, 5, 2, 'intense'],
  hitmonlee: [4, 3, 3, 'intense'],
  hitmonchan: [4, 3, 3, 'friendly'],
  heracross: [4, 4, 3, 'intense'],
  tyrogue: [1, 2, 5, 'friendly'],
  hitmontop: [4, 3, 3, 'friendly'],
}

// Its ranks by the hours it trained, each a little faster, as the Center's helpers'; training 1.2 +
// 0.1 × strength times as much, 4 + 2 × stamina hours before it tires, and resting 36 − 6 × rest hours
const RANKS = [
  { name: 'Novice', at: 0, pace: 1 },
  { name: 'Sparring partner', at: 20 * HOUR_MS, pace: 1.1 },
  { name: 'Sensei', at: 60 * HOUR_MS, pace: 1.2 },
]
export const DOJO_JOBS = {
  fighting: jobOf({ kinds: PARTNERS, ranks: RANKS, pace: (strength) => 1.2 + 0.1 * strength, stamina: (stamina) => (4 + 2 * stamina) * HOUR_MS, rest: (rest) => (36 - 6 * rest) * HOUR_MS }),
}
const SPARRING = DOJO_JOBS.fighting
export const dojoKnackOf = (name) => SPARRING.giftsOf(name).knack

// The highest level training takes a mon of this kind to: a level short of its next evolution by
// level, and no higher than the mon on show's level
export function trainingCap(kind, shownLevel) {
  const levels = everyEvolutionOf(kind).filter((entry) => entry.level).map((entry) => entry.level)
  return Math.min(shownLevel, levels.length > 0 ? Math.min(...levels) - 1 : MAX_LEVEL)
}

// The XP a turn that long gives the trainee at its level from the partner as its work stands: a
// twentieth of what that turn gives a mon on show, by the part of it the partner sparred and its
// pace, half again with the intense knack, at least 1
const TRAINING_SHARE = 0.05
export function trainingXp({ state, partner, level, durationMs, part = 1 }) {
  const xp = turnXp({ level, durationMs, care: 1 }) * TRAINING_SHARE * part * SPARRING.paceOf(state, partner) * (dojoKnackOf(partner) === 'intense' ? 1.5 : 1)
  return Math.max(1, Math.round(xp))
}
// The most XP training takes a mon to: the last of its cap's level, or the top level's own
export const trainingXpMost = (cap) => (cap >= MAX_LEVEL ? xpAt(MAX_LEVEL) : xpAt(cap + 1) - 1)

// The friendship a turn with the friendly knack gives the trainee, and the most training takes it
// to: a point short of an evolution by friendship, of its kind or one it becomes later, as Zubat's
// Golbat, since friendship goes with it as it evolves
export const TRAINING_FRIENDSHIP = 1
const waysAhead = (kind) => everyEvolutionOf(kind).flatMap((entry) => [entry, ...waysAhead(entry.into)])
export const friendshipCap = (kind) => (waysAhead(kind).some((entry) => entry.friendship) ? EVOLVE_FRIENDSHIP - 1 : Infinity)

// The partners' work as saved, sound, and the trainee picked, a name or null. Fields it doesn't
// know, as a later version's, are kept as saved, so this version writing it back never drops them.
export function dojoWorkOf(saved) {
  const later = saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {}
  const trainee = typeof later.trainee === 'string' && later.trainee !== '' ? later.trainee : null
  return { ...later, roles: Object.fromEntries(DOJO_ROLES.map((role) => [role, jobStateOf(DOJO_JOBS[role], saved?.roles?.[role])])), trainee }
}
