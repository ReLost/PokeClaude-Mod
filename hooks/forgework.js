// The helpers at Kurt's forge in Azalea Town: Steel mons from your Box working its fire, a job as
// hooks/jobs.js has them, its helpers taking turns, tiring by your work's time they work through.
// The one at it has Kurt make a second ball in a day, of the Apricorn he would make his next of, once
// its work has come to BALL_MS; never two on one day, and none while no Apricorn is held, the work
// waiting a moment short of it meanwhile. Kept in the store under forgeWork as { roles: { steel },
// made }, the role's { helper, auto, helpers }, and made { progress, total, day }: the work toward the
// next ball, all the balls the forge ever made, and the day of the last.
import { jobOf, jobStateOf } from './jobs.js'
import { dayStill } from './workdays.js'

const HOUR_MS = 60 * 60 * 1000
export const FORGE_ROLES = ['steel']
export const FORGE_KNACKS = ['quick', 'thrifty']

// The Steel kinds of gens 1 and 2, and Onix, Scyther, and Pineco, whose lines turn Steel, in the
// Pokédex's order, by their gifts out of 5, strength, stamina, and rest, and their knack: a ball
// sooner, or now and then one that spares its Apricorn
const SMITHS = {
  magnemite: [2, 2, 4, 'quick'],
  magneton: [3, 3, 3, 'quick'],
  onix: [2, 4, 3, 'thrifty'],
  scyther: [3, 2, 4, 'quick'],
  pineco: [1, 3, 5, 'thrifty'],
  forretress: [3, 4, 3, 'thrifty'],
  steelix: [4, 5, 2, 'thrifty'],
  scizor: [4, 3, 3, 'quick'],
  skarmory: [4, 4, 2, 'quick'],
}

// Its ranks by the hours it worked, each a little faster, as the stand's servers'; working 1.2 +
// 0.1 × strength times as fast, 4 + 2 × stamina hours before it tires, and resting 36 − 6 × rest hours
const RANKS = [
  { name: 'Apprentice', at: 0, pace: 1 },
  { name: 'Smith', at: 20 * HOUR_MS, pace: 1.1 },
  { name: 'Master smith', at: 60 * HOUR_MS, pace: 1.2 },
]
export const FORGE_JOBS = {
  steel: jobOf({ kinds: SMITHS, ranks: RANKS, pace: (strength) => 1.2 + 0.1 * strength, stamina: (stamina) => (4 + 2 * stamina) * HOUR_MS, rest: (rest) => (36 - 6 * rest) * HOUR_MS }),
}
export const forgeKnackOf = (name) => FORGE_JOBS.steel.giftsOf(name).knack

// A second ball for each BALL_MS of work at the helper's pace, done a quarter faster with the quick knack;
// the thrifty knack spares its Apricorn one time in THRIFTY_ODDS
export const BALL_MS = 6 * HOUR_MS
// How far the work toward the next ball is, in percent
export const forgeShare = (made) => Math.floor((100 * (made?.progress ?? 0)) / BALL_MS)
const QUICK_PACE = 1.25
const THRIFTY_ODDS = 3

// The work toward the next ball after work so much at the helper's pace by name, on day, the last
// ball made on madeDay, with an Apricorn held or not: as { progress, ball, spared }, ball whether
// one is made, spared whether it keeps its Apricorn, random the roll for the thrifty knack; none on
// a day madeDay is still, as dayStill takes it, a clock set back included
export function forgeWorked({ progress, work, name, day, madeDay, held, random }) {
  const done = progress + work * (forgeKnackOf(name) === 'quick' ? QUICK_PACE : 1)
  if (done < BALL_MS) return { progress: done, ball: false, spared: false }
  if (!held || dayStill(madeDay, day)) return { progress: BALL_MS - 1, ball: false, spared: false }
  return { progress: Math.min(done - BALL_MS, BALL_MS - 1), ball: true, spared: forgeKnackOf(name) === 'thrifty' && random() < 1 / THRIFTY_ODDS }
}

// The forge's work as saved, sound. Fields it doesn't know, as a later version's, are kept as saved,
// so this version writing it back never drops them.
const amountOf = (n) => (Number.isFinite(n) && n > 0 ? n : 0)
const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
export function forgeWorkOf(saved) {
  const later = isRecord(saved) ? saved : {}
  const made = isRecord(later.made) ? later.made : {}
  return {
    ...later,
    roles: { ...(isRecord(later.roles) ? later.roles : {}), ...Object.fromEntries(FORGE_ROLES.map((role) => [role, jobStateOf(FORGE_JOBS[role], later.roles?.[role])])) },
    made: { ...made, progress: Math.min(amountOf(made.progress), BALL_MS - 1), total: Math.floor(amountOf(made.total)), day: typeof made.day === 'string' ? made.day : null },
  }
}
