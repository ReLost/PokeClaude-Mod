// The garden's helpers from your Box, in four roles at once, each a job of its own as hooks/jobs.js
// has them, its helpers taking turns, tiring by the waterings they work through: a Water mon
// watering, the plots growing faster, and its knack's berry faster still; a Grass mon picking the
// seeds auto garden plants, its knack's berry twice as often and the rarer ones more often by its
// power; a Bug mon pollinating, a ripe plot giving twice its berries now and then, its knack's
// berry more often; and a Ghost or Dark mon keeping the night watch, no Spearow snatching a berry
// while it does, and by night the night's wild kinds coming more often. Kept in the store apart from the plots, under gardenWork, as { picked, roles,
// scarecrow, guest, herbarium }, picked the berries ever picked, which grow the garden its beds,
// roles each role's { helper, auto, helpers }, scarecrow how far Mom's scarecrow has come, guest
// the day's visitor to follow you, as gardenguests.js has it, and herbarium the gardener's cards
// of the berries picked, as herbarium.js has it.
import { bedsSaved, GARDEN_BERRIES, pickedFor } from './garden.js'
import { jobOf, jobStateOf } from './jobs.js'
import { guestOf } from './gardenguests.js'
import { herbariumOf } from './herbarium.js'
import { JOHTO_ROUTES } from './routes-johto.js'
import { ROUTES } from './routes.js'
import { MON_TYPES } from './types.js'

const HOUR_MS = 60 * 60 * 1000
export const ROLES = ['water', 'grass', 'bug', 'night']

// Each kind of a role, in the Pokédex's order, by its gifts out of 5: power, stamina, and rest, and
// its knack, the berry it does best by
const WATERERS = {
  squirtle: [2, 2, 4, 'oran'],
  wartortle: [3, 3, 3, 'oran'],
  blastoise: [5, 4, 2, 'oran'],
  psyduck: [1, 3, 3, 'pecha'],
  golduck: [3, 3, 4, 'pecha'],
  poliwag: [2, 2, 4, 'razz'],
  poliwhirl: [3, 3, 3, 'razz'],
  poliwrath: [3, 5, 2, 'razz'],
  tentacool: [2, 3, 3, 'pecha'],
  tentacruel: [4, 4, 2, 'pecha'],
  slowpoke: [1, 5, 1, 'oran'],
  slowbro: [2, 5, 1, 'oran'],
  seel: [2, 3, 3, 'pecha'],
  dewgong: [3, 4, 3, 'pecha'],
  shellder: [1, 4, 3, 'razz'],
  cloyster: [3, 5, 2, 'razz'],
  krabby: [2, 2, 3, 'razz'],
  kingler: [3, 3, 3, 'razz'],
  horsea: [3, 1, 4, 'sitrus'],
  seadra: [4, 2, 4, 'sitrus'],
  goldeen: [2, 2, 3, 'pecha'],
  seaking: [3, 3, 3, 'pecha'],
  staryu: [3, 2, 4, 'sitrus'],
  starmie: [4, 3, 4, 'sitrus'],
  magikarp: [1, 1, 5, 'oran'],
  gyarados: [5, 4, 1, 'oran'],
  lapras: [4, 5, 3, 'sitrus'],
  vaporeon: [4, 4, 3, 'sitrus'],
  omanyte: [1, 3, 4, 'razz'],
  omastar: [2, 4, 3, 'razz'],
  kabuto: [2, 2, 4, 'pecha'],
  kabutops: [3, 3, 4, 'pecha'],
  totodile: [2, 3, 3, 'oran'],
  croconaw: [3, 3, 3, 'oran'],
  feraligatr: [4, 4, 2, 'oran'],
  chinchou: [2, 2, 4, 'pecha'],
  lanturn: [3, 3, 3, 'pecha'],
  marill: [2, 3, 4, 'oran'],
  azumarill: [3, 4, 4, 'oran'],
  politoed: [4, 3, 4, 'razz'],
  wooper: [2, 2, 5, 'oran'],
  quagsire: [3, 3, 5, 'oran'],
  slowking: [3, 4, 3, 'sitrus'],
  qwilfish: [3, 2, 3, 'razz'],
  corsola: [1, 3, 4, 'pecha'],
  remoraid: [3, 1, 4, 'razz'],
  octillery: [4, 3, 3, 'razz'],
  mantine: [3, 4, 3, 'sitrus'],
  kingdra: [5, 3, 3, 'sitrus'],
  suicune: [5, 5, 5, 'sitrus'],
}
const PICKERS = {
  bulbasaur: [2, 3, 3, 'oran'],
  ivysaur: [3, 3, 3, 'oran'],
  venusaur: [4, 4, 2, 'sitrus'],
  oddish: [2, 2, 4, 'pecha'],
  gloom: [3, 3, 3, 'pecha'],
  vileplume: [4, 3, 3, 'razz'],
  paras: [2, 2, 3, 'razz'],
  parasect: [3, 4, 2, 'razz'],
  bellsprout: [2, 2, 4, 'razz'],
  weepinbell: [3, 3, 3, 'razz'],
  victreebel: [4, 3, 3, 'razz'],
  exeggcute: [2, 3, 3, 'sitrus'],
  exeggutor: [4, 4, 2, 'sitrus'],
  tangela: [3, 4, 3, 'pecha'],
  chikorita: [2, 3, 3, 'oran'],
  bayleef: [3, 3, 3, 'oran'],
  meganium: [4, 4, 3, 'sitrus'],
  bellossom: [4, 3, 4, 'pecha'],
  hoppip: [1, 2, 5, 'pecha'],
  skiploom: [2, 3, 4, 'pecha'],
  jumpluff: [3, 3, 4, 'pecha'],
  sunkern: [1, 2, 4, 'oran'],
  sunflora: [4, 3, 3, 'oran'],
  celebi: [5, 5, 5, 'sitrus'],
}
const POLLINATORS = {
  caterpie: [1, 2, 4, 'oran'],
  metapod: [1, 5, 1, 'oran'],
  butterfree: [4, 3, 3, 'pecha'],
  weedle: [1, 2, 4, 'razz'],
  kakuna: [1, 5, 1, 'razz'],
  beedrill: [4, 3, 3, 'razz'],
  paras: [2, 2, 3, 'oran'],
  parasect: [3, 3, 3, 'oran'],
  venonat: [2, 3, 3, 'razz'],
  venomoth: [4, 3, 3, 'razz'],
  scyther: [3, 2, 4, 'sitrus'],
  pinsir: [3, 3, 3, 'sitrus'],
  ledyba: [2, 2, 4, 'pecha'],
  ledian: [3, 3, 4, 'pecha'],
  spinarak: [2, 3, 3, 'razz'],
  ariados: [3, 3, 3, 'razz'],
  yanma: [4, 2, 4, 'sitrus'],
  pineco: [1, 4, 3, 'oran'],
  forretress: [2, 5, 2, 'oran'],
  scizor: [4, 3, 3, 'sitrus'],
  shuckle: [1, 5, 3, 'sitrus'],
  heracross: [4, 4, 2, 'sitrus'],
}
// The night watch's kinds, its knack scaring the Spearow off or the night's wild kinds
const WATCHERS = {
  gastly: [2, 2, 4, 'night'],
  haunter: [3, 3, 3, 'night'],
  gengar: [4, 4, 3, 'night'],
  umbreon: [4, 5, 3, 'night'],
  murkrow: [3, 2, 4, 'scare'],
  misdreavus: [3, 3, 4, 'scare'],
  sneasel: [3, 2, 4, 'scare'],
  houndour: [2, 3, 3, 'scare'],
  houndoom: [4, 4, 2, 'scare'],
  tyranitar: [5, 5, 1, 'scare'],
}
export const WATCH_KNACKS = ['scare', 'night']

// The ranks a helper's waterings bring, each a little better; how much work it does before it tires,
// in waterings; how long it rests from its last; and by its power, how much more each role does:
// the water a plot takes, the rarer seeds' weight, and the share of ripe plots giving twice
export const GARDEN_RANKS = [
  { name: 'Novice', at: 0, pace: 1 },
  { name: 'Gardener', at: 3000, pace: 1.05 },
  { name: 'Master gardener', at: 9000, pace: 1.1 },
]
const shared = { ranks: GARDEN_RANKS, stamina: (stamina) => 300 + 100 * stamina, rest: (rest) => (36 - 6 * rest) * HOUR_MS }
export const ROLE_JOBS = {
  water: jobOf({ ...shared, kinds: WATERERS, pace: (power) => 1.1 + 0.02 * power }),
  grass: jobOf({ ...shared, kinds: PICKERS, pace: (power) => 1 + 0.15 * power }),
  bug: jobOf({ ...shared, kinds: POLLINATORS, pace: (power) => 1.1 + 0.02 * power }),
  night: jobOf({ ...shared, kinds: WATCHERS, pace: (power) => 1.1 + 0.02 * power }),
}

// What each role's helper at work does, by its pace and knack: the times its water a plot takes, a
// quarter more on its knack's berry; the times a seed is picked, twice for its knack's berry and its
// pace for the rarer ones; and the chance a ripe plot gives twice, half again on its knack's berry
const RARE = ['razz', 'sitrus']
export const waterMore = (state, name) => (berry) => ROLE_JOBS.water.paceOf(state, name) + (berry === ROLE_JOBS.water.giftsOf(name).knack ? 0.25 : 0)
export const seedMore = (state, name) => (berry) => (berry === ROLE_JOBS.grass.giftsOf(name).knack ? 2 : 1) * (RARE.includes(berry) ? ROLE_JOBS.grass.paceOf(state, name) : 1)
export const twiceChance = (state, name, berry) => (ROLE_JOBS.bug.paceOf(state, name) - 1) * (berry === ROLE_JOBS.bug.giftsOf(name).knack ? 1.5 : 1)
// The watch at its post: by night, how often one of the night's wild kinds comes in place of one by
// chance, half again with the night's knack; and whether, with the scaring knack, a Spearow it scares
// off drops a berry of its own at the ripe plot it came for
export const nightChance = (state, name) => (ROLE_JOBS.night.paceOf(state, name) - 1) * (ROLE_JOBS.night.giftsOf(name).knack === 'night' ? 1.5 : 1)
export const scaresOff = (name) => ROLE_JOBS.night.giftsOf(name).knack === 'scare'
// The night's wild kinds: those that come by night and never by day anywhere, and the Ghost and Dark ones
const BY_DAY = new Set([...ROUTES, ...JOHTO_ROUTES].flatMap((place) => [...place.mons, ...(place.day ?? [])]))
export const NIGHT_KINDS = new Set([
  ...JOHTO_ROUTES.flatMap((place) => place.night ?? []).filter((key) => !BY_DAY.has(key)),
  ...Object.keys(MON_TYPES).filter((key) => MON_TYPES[key].some((type) => type === 'Ghost' || type === 'Dark')),
])
export const KNACK_NAMES = Object.fromEntries(Object.entries(GARDEN_BERRIES).map(([key, berry]) => [key, berry.item]))

// The helpers' work as saved, each role sound, taking turns unless saved otherwise; the berries
// picked, with none counted, as many as the garden as saved had to have its beds; Mom's
// scarecrow, null till she sends it, 'sent', and 'told' once she asked of it on a call; and the
// day's visitor to follow you, or null; and the herbarium. Fields it doesn't know, as a later version's, are kept as
// saved, so this version writing the work back never drops them.
const SCARECROW_STATES = ['sent', 'told']
export function gardenWorkOf(saved, garden) {
  const picked = Number.isFinite(saved?.picked) ? Math.max(0, Math.floor(saved.picked)) : pickedFor(bedsSaved(garden))
  const scarecrow = SCARECROW_STATES.includes(saved?.scarecrow) ? saved.scarecrow : null
  const later = saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {}
  // The roles a later version adds kept as saved, beside this one's, each sound
  const laterRoles = later.roles && typeof later.roles === 'object' && !Array.isArray(later.roles) ? later.roles : {}
  return { ...later, picked, roles: { ...laterRoles, ...Object.fromEntries(ROLES.map((role) => [role, jobStateOf(ROLE_JOBS[role], saved?.roles?.[role])])) }, scarecrow, guest: guestOf(saved?.guest), herbarium: herbariumOf(saved?.herbarium) }
}
