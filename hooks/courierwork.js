// The couriers in your room: Flying mons from your Box flying errands for you, a job as hooks/jobs.js
// has them, its helpers taking turns, tiring by your work's time they fly through. The one flying
// brings Mom's parcel of the day without a call, now and then a better one; runs a step of an errand
// for the people you met every so often; scouts today's place on the day's first turn, its mon coming
// by more often that day; and brings a postcard from one of those people now and then, with a little
// something. Each kind's knack, one of those four, weighs twice. A courier of the top rank may be sent
// once a day to find a mon of today's place you name, the next wild mon to come. Kept in the store
// under courierWork as { roles: { flying }, legs, day, scout }: the role's { helper, auto, helpers },
// the work flown toward the next errand and postcard, today's { key, flown, parcel, mon, by, delivered },
// and the day's scout { key, mon, by, came }.
import { ALL_LEGENDARY } from './dex.js'
import { jobOf, jobStateOf } from './jobs.js'

const HOUR_MS = 60 * 60 * 1000
export const COURIER_ROLES = ['flying']
export const COURIER_KNACKS = ['parcel', 'errand', 'morning', 'postcard']

// Each Flying kind of gens 1 and 2 but Gyarados, which swims rather than flies, in the Pokédex's
// order, by its gifts out of 5, speed, wings, and rest, and its knack
const COURIERS = {
  charizard: [4, 4, 2, 'parcel'],
  butterfree: [2, 2, 4, 'postcard'],
  pidgey: [2, 2, 4, 'parcel'],
  pidgeotto: [3, 3, 3, 'parcel'],
  pidgeot: [5, 4, 3, 'parcel'],
  spearow: [3, 1, 4, 'errand'],
  fearow: [5, 3, 2, 'errand'],
  zubat: [2, 2, 4, 'morning'],
  golbat: [3, 3, 3, 'morning'],
  farfetchd: [2, 3, 3, 'postcard'],
  doduo: [3, 2, 3, 'errand'],
  dodrio: [4, 3, 3, 'errand'],
  scyther: [4, 2, 3, 'errand'],
  aerodactyl: [5, 3, 2, 'morning'],
  articuno: [5, 5, 4, 'postcard'],
  zapdos: [5, 5, 4, 'errand'],
  moltres: [5, 5, 4, 'morning'],
  dragonite: [4, 5, 4, 'parcel'],
  hoothoot: [2, 3, 3, 'morning'],
  noctowl: [3, 4, 3, 'morning'],
  ledyba: [1, 2, 5, 'postcard'],
  ledian: [2, 3, 4, 'postcard'],
  crobat: [5, 4, 3, 'morning'],
  togetic: [3, 3, 4, 'postcard'],
  natu: [2, 2, 4, 'morning'],
  xatu: [3, 3, 3, 'morning'],
  hoppip: [1, 2, 5, 'postcard'],
  skiploom: [2, 2, 4, 'postcard'],
  jumpluff: [3, 3, 4, 'postcard'],
  yanma: [4, 2, 3, 'errand'],
  murkrow: [3, 2, 4, 'errand'],
  gligar: [3, 3, 3, 'errand'],
  delibird: [3, 4, 3, 'parcel'],
  mantine: [2, 4, 3, 'postcard'],
  skarmory: [4, 5, 2, 'parcel'],
  lugia: [5, 5, 5, 'morning'],
  hooh: [5, 5, 5, 'parcel'],
}

// Its ranks by the hours it flew, each a little faster, as the readers'; flying 1.25 + 0.15 × speed
// times as fast as you alone, 4 + 2 × wings hours before it tires, and resting 36 − 6 × rest hours
const RANKS = [
  { name: 'Novice', at: 0, pace: 1 },
  { name: 'Courier', at: 20 * HOUR_MS, pace: 1.1 },
  { name: 'Sky courier', at: 60 * HOUR_MS, pace: 1.2 },
]
export const COURIER_JOBS = {
  flying: jobOf({ kinds: COURIERS, ranks: RANKS, pace: (power) => 1.25 + 0.15 * power, stamina: (wings) => (4 + 2 * wings) * HOUR_MS, rest: (rest) => (36 - 6 * rest) * HOUR_MS }),
}
const FLYING = COURIER_JOBS.flying
const knackOf = (name) => FLYING.giftsOf(name).knack
const speedOf = (name) => FLYING.giftsOf(name).power
// The work a courier flew, its knack's counting twice
const twiceFor = (name, knack, flown) => (knackOf(name) === knack ? 2 * flown : flown)

// Mom's parcel, flown in once a day after PARCEL_AFTER_MS of the day's flying; a tenth for each point
// of speed, a fifth with its knack, of picking two and sending the better
export const PARCEL_AFTER_MS = HOUR_MS
export const betterParcelOdds = (name) => (0.1 * speedOf(name) * (knackOf(name) === 'parcel' ? 2 : 1))
// A step of an errand for every ERRAND_LEG_MS flown, a postcard for every POSTCARD_LEG_MS
export const ERRAND_LEG_MS = 4 * HOUR_MS
export const POSTCARD_LEG_MS = 12 * HOUR_MS
// The legs flown on, the work of a turn given: an errand's and a postcard's, each its knack's twice,
// and how many of each are done, the work toward the next kept
export function legsOn(legs, name, flown) {
  const errand = legs.errand + twiceFor(name, 'errand', flown)
  const postcard = legs.postcard + twiceFor(name, 'postcard', flown)
  return { legs: { errand: errand % ERRAND_LEG_MS, postcard: postcard % POSTCARD_LEG_MS }, errands: Math.floor(errand / ERRAND_LEG_MS), postcards: Math.floor(postcard / POSTCARD_LEG_MS) }
}
// How often the day's scouted mon comes in place of one by chance: 5% and 2% more for each point of
// speed, twice that with its knack
export const morningOdds = (name) => (0.05 + 0.02 * speedOf(name)) * (knackOf(name) === 'morning' ? 2 : 1)
// The day's scouted mon come in place of one by chance, as saved in day, as often as the one that
// scouted it has it while still a courier, today's, and one of here's mons, the place's a courier
// may scout as asked for: its key, or null
export const morningCome = (day, { today, here, random }) =>
  day?.mon && day.by && day.key === today && COURIER_JOBS.flying.can(day.by) && random() < morningOdds(day.by) && here().includes(day.mon) ? day.mon : null
// The mons of a place a courier may scout, its wild ones as wild keys for this Pokédex: no legend
export const scoutable = (keys) => keys.filter((key) => !ALL_LEGENDARY.includes(key))
// The day's scouted mon: of a place's kinds, one still to catch if any, by the day's roll
export function morningMon(keys, isCaught, roll) {
  const pool = scoutable(keys)
  const fresh = pool.filter((key) => !isCaught(key))
  const from = fresh.length > 0 ? fresh : pool
  return from.length > 0 ? from[Math.floor(roll * from.length)] : null
}
// Whether a courier may be sent scouting for a mon you name: at the top rank
export const scoutsFor = (state, name) => FLYING.rankOf(state, name) === RANKS.at(-1)

// What a postcard brings: a berry or a Potion mostly, now and then better
export const POSTCARD_GIFTS = [['Oran Berry', 30], ['Pecha Berry', 20], ['Potion', 20], ['Razz Berry', 15], ['Super Potion', 10], ['Rare Candy', 5]]
// What a postcard says, by its roll
export const POSTCARD_LINES = ['Greetings from {place}! Thanks again for your help.', '{place} is lovely this time of year. Come by again!', 'Your Pokémon found me all the way out here. Here is a little something!']

// Today's flying as saved, or a new day's; and the day's scout as saved, or null
const dayOf = (saved, key) =>
  saved?.key === key ? { key, flown: Number.isFinite(saved.flown) ? Math.max(0, saved.flown) : 0, parcel: saved.parcel === true, mon: typeof saved.mon === 'string' ? saved.mon : null, by: typeof saved.by === 'string' ? saved.by : null, delivered: saved.delivered === true } : { key, flown: 0, parcel: false, mon: null, by: null, delivered: false }
export const todayOf = (work, key) => dayOf(work.day, key)
const scoutOf = (saved) => (typeof saved?.key === 'string' && typeof saved.mon === 'string' && typeof saved.by === 'string' ? { key: saved.key, mon: saved.mon, by: saved.by, came: saved.came === true } : null)
const legOf = (ms) => (Number.isFinite(ms) ? Math.max(0, ms) : 0)
// The couriers' work as saved, sound. Fields it doesn't know, as a later version's, are kept as
// saved, so this version writing it back never drops them.
export function courierWorkOf(saved) {
  const later = saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {}
  return {
    ...later,
    roles: Object.fromEntries(COURIER_ROLES.map((role) => [role, jobStateOf(COURIER_JOBS[role], saved?.roles?.[role])])),
    legs: { errand: legOf(saved?.legs?.errand), postcard: legOf(saved?.legs?.postcard) },
    day: typeof saved?.day?.key === 'string' ? dayOf(saved.day, saved.day.key) : null,
    scout: scoutOf(saved?.scout),
  }
}
