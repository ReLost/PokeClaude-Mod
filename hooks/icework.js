// The ice cream stand on the Ranch: Ice mons from your Box serving at a cart on the meadow, a job as
// hooks/jobs.js has them, its servers taking turns, tiring by your work's time they serve through.
// The one at it makes an Ice Cream for the Bag every so often, sooner in summer, later in winter,
// and none while the Bag holds enough of them; the next pet you give takes one first. Kept in the
// store under iceWork as { roles: { ice }, made }, the role's { helper, auto, helpers }, and made
// { progress, total }: the work toward the next Ice Cream and all those the stand ever made.
import { jobOf, jobStateOf } from './jobs.js'

const HOUR_MS = 60 * 60 * 1000
export const ICE_ROLES = ['ice']
export const ICE_KNACKS = ['brisk', 'generous']

// The Ice kinds of gens 1 and 2, and Seel and Shellder, whose lines turn Ice, in the Pokédex's
// order, by their gifts out of 5, strength, stamina, and rest, and their knack: quicker scoops, or
// now and then two at once
const SERVERS = {
  seel: [2, 3, 4, 'generous'],
  dewgong: [3, 4, 3, 'generous'],
  shellder: [2, 2, 4, 'brisk'],
  cloyster: [4, 4, 2, 'brisk'],
  jynx: [3, 3, 3, 'generous'],
  lapras: [4, 5, 3, 'generous'],
  articuno: [5, 5, 2, 'brisk'],
  sneasel: [4, 2, 3, 'brisk'],
  swinub: [1, 3, 5, 'brisk'],
  piloswine: [3, 5, 2, 'brisk'],
  delibird: [3, 3, 3, 'generous'],
  smoochum: [1, 2, 5, 'generous'],
}

// Its ranks by the hours it served, each a little faster, as the dojo's partners'; serving 1.2 +
// 0.1 × frost times as fast, 4 + 2 × chill hours before it tires, and resting 36 − 6 × rest hours
const RANKS = [
  { name: 'Novice', at: 0, pace: 1 },
  { name: 'Scooper', at: 20 * HOUR_MS, pace: 1.1 },
  { name: 'Gelato master', at: 60 * HOUR_MS, pace: 1.2 },
]
export const ICE_JOBS = {
  ice: jobOf({ kinds: SERVERS, ranks: RANKS, pace: (strength) => 1.2 + 0.1 * strength, stamina: (stamina) => (4 + 2 * stamina) * HOUR_MS, rest: (rest) => (36 - 6 * rest) * HOUR_MS }),
}
export const iceKnackOf = (name) => ICE_JOBS.ice.giftsOf(name).knack

// The Ice Cream: one for each SCOOP_MS of work at the server's pace, a quarter sooner in summer and
// half as late again in winter, a quarter sooner with the brisk knack; the generous knack makes two at once
// one time in GENEROUS_ODDS; none past ICE_CREAM_MOST in the Bag, the work toward the next held a
// moment short of it meanwhile
export const ICE_CREAM_ITEM = 'Ice Cream'
export const ICE_CREAM_MOST = 5
export const SCOOP_MS = 4 * HOUR_MS
const SEASON_PACE = { summer: 4 / 3, winter: 2 / 3 }
const BRISK_PACE = 1.25
const GENEROUS_ODDS = 4
export const seasonPace = (season) => SEASON_PACE[season] ?? 1
// The pet an Ice Cream goes with fills ICE_CREAM_PETS pets' happiness and ICE_CREAM_FRIENDSHIP more
// friendship
export const ICE_CREAM_PETS = 2
export const ICE_CREAM_FRIENDSHIP = 2
// The Ice Cream held, kept under ICE_CREAM_KEY apart from the Bag, which a version before the stand
// would drop it from, as { count }; none at first
export const iceCreamOf = (saved) => ({ count: Number.isInteger(saved?.count) && saved.count > 0 ? saved.count : 0 })

// The work toward the next Ice Cream after work so much at the server's pace by name in season,
// with room for so many more in the Bag: as { progress, scoops }, scoops never past room, random the
// roll for the generous knack's second
export function scoopsMade({ progress, work, name, season, room, random }) {
  const done = progress + work * seasonPace(season) * (iceKnackOf(name) === 'brisk' ? BRISK_PACE : 1)
  const ready = Math.floor(done / SCOOP_MS)
  const extra = ready > 0 && iceKnackOf(name) === 'generous' && random() < 1 / GENEROUS_ODDS ? 1 : 0
  const scoops = Math.max(0, Math.min(room, ready + extra))
  return { progress: scoops === ready + extra ? done - ready * SCOOP_MS : SCOOP_MS - 1, scoops }
}

// The stand's work as saved, sound. Fields it doesn't know, as a later version's, are kept as saved,
// so this version writing it back never drops them.
const amountOf = (n) => (Number.isFinite(n) && n > 0 ? n : 0)
export function iceWorkOf(saved) {
  const later = saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {}
  const made = later.made && typeof later.made === 'object' && !Array.isArray(later.made) ? later.made : {}
  return {
    ...later,
    roles: Object.fromEntries(ICE_ROLES.map((role) => [role, jobStateOf(ICE_JOBS[role], saved?.roles?.[role])])),
    made: { ...made, progress: Math.min(amountOf(made.progress), SCOOP_MS - 1), total: Math.floor(amountOf(made.total)) },
  }
}
