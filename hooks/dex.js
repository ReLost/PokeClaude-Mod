import { BABIES, BASE_FORM, evolutionsOf, kantoEvolutionsOf, laterForms, preEvolutionOf, startLevel } from './evolutions.js'
import { goldSilver } from './johto.js'
import { MON_TYPES } from './types.js'

// The gen 1 Pokédex and how often each mon turns up in the wild. DEX lists the 151
// sprite keys in national dex order. A female sprite counts as its base form's entry.

export const DEX = [
  'bulbasaur', 'ivysaur', 'venusaur', 'charmander', 'charmeleon', 'charizard', 'squirtle', 'wartortle', 'blastoise', 'caterpie',
  'metapod', 'butterfree', 'weedle', 'kakuna', 'beedrill', 'pidgey', 'pidgeotto', 'pidgeot', 'rattata', 'raticate',
  'spearow', 'fearow', 'ekans', 'arbok', 'pikachu', 'raichu', 'sandshrew', 'sandslash', 'nidoran_female', 'nidorina',
  'nidoqueen', 'nidoran_male', 'nidorino', 'nidoking', 'clefairy', 'clefable', 'vulpix', 'ninetales', 'jigglypuff', 'wigglytuff',
  'zubat', 'golbat', 'oddish', 'gloom', 'vileplume', 'paras', 'parasect', 'venonat', 'venomoth', 'diglett',
  'dugtrio', 'meowth', 'persian', 'psyduck', 'golduck', 'mankey', 'primeape', 'growlithe', 'arcanine', 'poliwag',
  'poliwhirl', 'poliwrath', 'abra', 'kadabra', 'alakazam', 'machop', 'machoke', 'machamp', 'bellsprout', 'weepinbell',
  'victreebel', 'tentacool', 'tentacruel', 'geodude', 'graveler', 'golem', 'ponyta', 'rapidash', 'slowpoke', 'slowbro',
  'magnemite', 'magneton', 'farfetchd', 'doduo', 'dodrio', 'seel', 'dewgong', 'grimer', 'muk', 'shellder',
  'cloyster', 'gastly', 'haunter', 'gengar', 'onix', 'drowzee', 'hypno', 'krabby', 'kingler', 'voltorb',
  'electrode', 'exeggcute', 'exeggutor', 'cubone', 'marowak', 'hitmonlee', 'hitmonchan', 'lickitung', 'koffing', 'weezing',
  'rhyhorn', 'rhydon', 'chansey', 'tangela', 'kangaskhan', 'horsea', 'seadra', 'goldeen', 'seaking', 'staryu',
  'starmie', 'mrmime', 'scyther', 'jynx', 'electabuzz', 'magmar', 'pinsir', 'tauros', 'magikarp', 'gyarados',
  'lapras', 'ditto', 'eevee', 'vaporeon', 'jolteon', 'flareon', 'porygon', 'omanyte', 'omastar', 'kabuto',
  'kabutops', 'aerodactyl', 'snorlax', 'articuno', 'zapdos', 'moltres', 'dratini', 'dragonair', 'dragonite', 'mewtwo',
  'mew',
]

// Gen 2's Pokédex, numbered on from the 151 as the national one is. Kept in the save as the
// mons come, shown with Johto.
export const JOHTO_DEX = [
  'chikorita', 'bayleef', 'meganium', 'cyndaquil', 'quilava', 'typhlosion', 'totodile', 'croconaw', 'feraligatr', 'sentret',
  'furret', 'hoothoot', 'noctowl', 'ledyba', 'ledian', 'spinarak', 'ariados', 'crobat', 'chinchou', 'lanturn',
  'pichu', 'cleffa', 'igglybuff', 'togepi', 'togetic', 'natu', 'xatu', 'mareep', 'flaaffy', 'ampharos',
  'bellossom', 'marill', 'azumarill', 'sudowoodo', 'politoed', 'hoppip', 'skiploom', 'jumpluff', 'aipom', 'sunkern',
  'sunflora', 'yanma', 'wooper', 'quagsire', 'espeon', 'umbreon', 'murkrow', 'slowking', 'misdreavus', 'unown',
  'wobbuffet', 'girafarig', 'pineco', 'forretress', 'dunsparce', 'gligar', 'steelix', 'snubbull', 'granbull', 'qwilfish',
  'scizor', 'shuckle', 'heracross', 'sneasel', 'teddiursa', 'ursaring', 'slugma', 'magcargo', 'swinub', 'piloswine',
  'corsola', 'remoraid', 'octillery', 'delibird', 'mantine', 'skarmory', 'houndour', 'houndoom', 'kingdra', 'phanpy',
  'donphan', 'porygon2', 'stantler', 'smeargle', 'tyrogue', 'hitmontop', 'smoochum', 'elekid', 'magby', 'miltank',
  'blissey', 'raikou', 'entei', 'suicune', 'larvitar', 'pupitar', 'tyranitar', 'lugia', 'hooh', 'celebi',
]
// Gen 2's mons one can have before Johto: the babies an Egg holds and what Kanto's mons evolve into
export const JOHTO_IN_KANTO = new Set([...BABIES, ...[...DEX, ...BABIES].flatMap(laterForms)].filter((key) => JOHTO_DEX.includes(key)))
export const NATIONAL_DEX = [...DEX, ...JOHTO_DEX]
export const inNationalDex = (key) => NATIONAL_DEX.includes(key)
// The kinds the Pokédex holds: Kanto's, and Johto's too once Gold and Silver's rules come
export const inPokedex = (key) => DEX.includes(key) || (goldSilver() && JOHTO_DEX.includes(key))

export const dexKey = (mon) => BASE_FORM[mon] ?? mon

export const dexNumber = (mon) => NATIONAL_DEX.indexOf(dexKey(mon)) + 1

export const LEGENDARY = ['articuno', 'zapdos', 'moltres', 'mewtwo', 'mew']
// Gen 2's legends, kept apart from Kanto's in the trophies, the Legend Radar telling of both
export const JOHTO_LEGENDARY = ['raikou', 'entei', 'suicune', 'lugia', 'hooh', 'celebi']
export const ALL_LEGENDARY = [...LEGENDARY, ...JOHTO_LEGENDARY]
// The three legendary birds: the first round of Kanto, till every place is worked a day at, lets
// two of them be caught, the third coming once it's done
export const BIRDS = ['articuno', 'zapdos', 'moltres']
const FIRST_ROUND_BIRDS = 2
export const birdHeldBack = (mon, dex, firstRound) => firstRound && BIRDS.includes(mon) && !isCaught(dex?.[mon]) && BIRDS.filter((key) => isCaught(dex?.[key])).length >= FIRST_ROUND_BIRDS
// The legends met, seen or caught, and caught, as the dex has them, Kanto's and Johto's
export const legendDexOf = (dex) => ({ seen: ALL_LEGENDARY.filter((key) => dex?.[key] && typeof dex[key] === 'object'), caught: ALL_LEGENDARY.filter((key) => isCaught(dex?.[key])) })

// Rare mons and everything they evolve into
const RARE = [
  'lapras', 'snorlax', 'eevee', 'dratini', 'omanyte', 'kabuto', 'aerodactyl', 'chansey', 'tauros', 'kangaskhan',
  'scyther', 'pinsir', 'porygon', 'ditto', 'hitmonlee', 'hitmonchan',
  'larvitar', 'heracross', 'skarmory', 'smeargle',
]

// weight is how often a tier turns up, hits how many attacks wear one out, and catch
// the best odds of a ball holding it
export const TIERS = {
  common: { weight: 60, hits: 3, catch: 0.9 },
  uncommon: { weight: 25, hits: 5, catch: 0.75 },
  rare: { weight: 6, hits: 7, catch: 0.55 },
  legendary: { weight: 1, hits: 10, catch: 0.35 },
}

const STAGE_TIERS = ['common', 'uncommon', 'rare']
export const SHINY_ODDS = 1 / 128
// More chances at a shiny, as the games roll again for them: CHARM_ROLLS with the Shiny
// Charm, given for every mon of the Pokédex caught but the mythical Mew, and MASUDA_ROLLS for
// an Egg from a mon another trainer sent
export const CHARM_ROLLS = 2
export const MASUDA_ROLLS = 3
// How many species of the Pokédex are caught
export const caughtCountOf = (dex) => DEX.filter((key) => isCaught(dex?.[key])).length
export const hasShinyCharm = (dex) => DEX.every((key) => key === 'mew' || isCaught(dex?.[key]))
const FEMALE_FORM = Object.fromEntries(Object.entries(BASE_FORM).map(([female, base]) => [base, female]))

// Outside the short lists, a family's base form is common and each evolution a tier
// rarer. A mon with no family is uncommon, and so is a gen 2 baby, which comes of an Egg.
export function tierOf(mon) {
  const key = dexKey(mon)
  if (ALL_LEGENDARY.includes(key)) return 'legendary'
  if (BABIES.includes(key)) return 'uncommon'
  let base = key
  let stage = 0
  for (let parent = preEvolutionOf(base); parent; parent = preEvolutionOf(base)) {
    base = parent
    stage++
  }
  if (RARE.includes(base)) return 'rare'
  if (stage === 0 && kantoEvolutionsOf(base).length === 0) return 'uncommon'
  return STAGE_TIERS[stage]
}

// Each tier's mons, gen 2's with them for Johto's wild mons and an Egg's draw
const BY_TIER = Object.fromEntries(Object.keys(TIERS).map((tier) => [tier, [...DEX, ...JOHTO_DEX].filter((mon) => tierOf(mon) === tier)]))

// A wild mon as an encounter brings it, at its first level unless given one
export const encounterOf = (mon, level = startLevel(mon)) => ({ mon, variant: 'default', key: dexKey(mon), tier: tierOf(mon), level })

// The level a wild mon is met at, by your Trainer level: WILD_LEAD over it, up to WILD_SPREAD
// more by chance, never under the mon's own first level, and under the level it evolves at, so
// a Caterpie met is still one
const WILD_LEAD = 5
const WILD_SPREAD = 3
// The Trainer levels past the Challenge's bring looks alone, the wild mons as strong as at it
const WILD_TOP_TRAINER = 10
export function metLevel(key, trainerLevel, random) {
  const evolvesAt = Math.min(...evolutionsOf(key).map((e) => e.level ?? Infinity))
  const wanted = Math.min(trainerLevel, WILD_TOP_TRAINER) + WILD_LEAD + Math.floor(random() * (WILD_SPREAD + 1))
  return Math.max(startLevel(key), Math.min(wanted, evolvesAt - 1))
}

// The gen 1 Bug-type mons
export const BUGS = DEX.filter((key) => MON_TYPES[key].includes('Bug'))

// The mons met in the wild: every one but the last form of a family, like Blastoise, which
// only comes of evolving, the legendaries, Snorlax, and the mons that come for a reason,
// which come only as events.js has them, and the Karate Master's and the trades', which are
// only given. A mon that never evolves, like Tauros, is met as ever.
export const SPECIAL = [...LEGENDARY, 'snorlax', 'porygon', 'abra', 'dratini', 'omanyte', 'kabuto', 'aerodactyl', 'lapras', 'gyarados', 'ditto']
const GIVEN_ONLY = ['hitmonlee', 'hitmonchan', 'jynx', 'mrmime', 'lickitung']
export const WILD = DEX.filter((key) => !SPECIAL.includes(key) && !GIVEN_ONLY.includes(key) && (preEvolutionOf(key) === null || kantoEvolutionsOf(key).length > 0))
// Gen 2's mons met only at their own place, not anywhere by chance: Unown at the Ruins of Alph, and
// in Cozy mode, which sets the routes aside, with the rest
export const PLACE_ONLY = ['unown']
// Gen 2's mons met in the wild, alike: its legends, Professor Elm's starters and their families,
// those met only at their place, and Hitmontop, a Tyrogue's, left out, with what Kanto's mons
// evolve into and the babies, an Egg's
const JOHTO_SPECIAL = [...JOHTO_LEGENDARY, 'chikorita', 'bayleef', 'cyndaquil', 'quilava', 'totodile', 'croconaw', ...PLACE_ONLY, 'hitmontop']
export const JOHTO_WILD = JOHTO_DEX.filter((key) => !JOHTO_SPECIAL.includes(key) && !JOHTO_IN_KANTO.has(key) && (preEvolutionOf(key) === null || evolutionsOf(key).length > 0))

// The last forms of the lines, as Raticate or Pidgeot, come in the wild once the whole map has
// been gone round, in place of a mon of their line now and then: as often as FINAL_SHARES has it
// against that mon, by the length of the line and the passes made, those of two kinds from the
// first pass, of three from the second, more each pass up to a ceiling under a mon's own
const FINAL_SHARES = { 2: [0, 0.1, 0.3, 0.75], 3: [0, 0, 0.1, 0.3, 0.5, 0.75] }
const lineLength = (key) => (DEX.includes(key) ? 1 + lineLength(preEvolutionOf(key)) : 0)
const isFinal = (key) => DEX.includes(key) && !laterForms(key).some((later) => DEX.includes(later))
export const finalsOf = (key) => [...new Set(laterForms(key).filter((later) => isFinal(later) && !SPECIAL.includes(later)))]
export const finalShare = (key, passes) => {
  const shares = FINAL_SHARES[lineLength(key)] ?? []
  return shares[Math.min(passes, shares.length - 1)] ?? 0
}
// A wild mon picked, or the last form of its line in its place, as the passes made say, one of
// several picked alike, as Eevee's are, and a line of three's only once its middle form comes in
// the wild for the Pokédex dex; random() asked nothing when none can come
export function finalFormOf(pick, { passes, dex }, random) {
  const finals = finalsOf(pick.key).filter((key) => finalShare(key, passes) > 0 && comesWild(preEvolutionOf(key), dex))
  if (finals.length === 0) return pick
  const final = finals[Math.floor(random() * finals.length)]
  const share = finalShare(final, passes)
  // As often, against the mon it comes in place of, as its share says
  if (random() >= share / (1 + share)) return pick
  return { ...encounterOf(wildForm(final, random)), variant: pick.variant }
}
// The last forms that may come in the wild after a pass of the map
export const WILD_FINALS = [...new Set(WILD.flatMap(finalsOf))]

// The first form a middle one of three, like Ivysaur, waits on to be caught before it comes in
// the wild, or null for any other mon
export const waitsOn = (key) => (kantoEvolutionsOf(key).length > 0 ? preEvolutionOf(key) : null)
export const comesWild = (key, dex) => !waitsOn(key) || isCaught(dex?.[waitsOn(key)])
// The mons of pool that come in the wild with the Pokédex dex
export const wildWith = (pool, dex) => pool.filter((key) => comesWild(key, dex))
// The Bug-type mons a failed command may call
export const WILD_BUGS = BUGS.filter((key) => WILD.includes(key))

// A wild mon not shiny yet turns shiny on one of extra more rolls, and the Shiny Charm's.
// One that ran away comes back as it was.
export function shinyRolled(pick, dex, random, extra = 0) {
  const rolls = extra + (hasShinyCharm(dex) ? CHARM_ROLLS : 0)
  return !pick.runaway && pick.variant === 'default' && rolls > 0 && random() < SHINY_ODDS * rolls
}

// A wild mon of a kind, its female form half the time for a kind with one
export const wildForm = (key, random) => (FEMALE_FORM[key] && random() < 0.5 ? FEMALE_FORM[key] : key)

// A tier by weight, then a mon from it, out of the tiers with a mon in pool. random()
// returns a number in [0, 1).
export function pickWild(random, pool = WILD) {
  const tiers = Object.keys(TIERS).filter((name) => BY_TIER[name].some((key) => pool.includes(key)))
  const total = tiers.reduce((sum, name) => sum + TIERS[name].weight, 0)
  let roll = random() * total
  const tier = tiers.find((name) => (roll -= TIERS[name].weight) < 0) ?? tiers[0]
  const members = BY_TIER[tier].filter((key) => pool.includes(key))
  const key = members[Math.floor(random() * members.length)]
  const mon = wildForm(key, random)
  return { ...encounterOf(mon), variant: random() < SHINY_ODDS ? 'shiny' : 'default' }
}

// Two marks of one mon as one: the earliest time for each of seen and caught, and shiny
// if either has it. A catch also counts in catches and moves lastCaught on, though a mon
// marked caught for evolving into it, evolved in patch, isn't a catch. Catches weren't
// counted at first, so an entry caught before that counts its catch once.
export function mergedDexEntry(old, patch) {
  const entry = old && typeof old === 'object' ? { ...old } : {}
  if (typeof patch.caught === 'number' && !patch.evolved) {
    entry.catches = (entry.catches ?? (isCaught(entry) ? 1 : 0)) + 1
    entry.lastCaught = Math.max(entry.lastCaught ?? patch.caught, patch.caught)
  }
  for (const key of ['seen', 'caught']) {
    const times = [entry[key], patch[key]].filter((t) => typeof t === 'number')
    if (times.length > 0) entry[key] = Math.min(...times)
  }
  if (entry.shiny || patch.shiny) entry.shiny = true
  // A special mon's story stays the one of its first catch, and so does the place it was met
  if (patch.story && !entry.story) entry.story = patch.story
  if (patch.at && !entry.at) entry.at = patch.at
  // The place of its first catch
  if (patch.caughtAt && !isCaught(old)) entry.caughtAt = patch.caughtAt
  return entry
}

export const isCaught = (entry) => typeof entry?.caught === 'number'
// The catches a Pokédex counts, each kind's caught as many times as it says, once for one
// caught before catches were counted
export const catchesOf = (dex) =>
  Object.values(dex && typeof dex === 'object' ? dex : {}).filter((e) => e && typeof e === 'object' && isCaught(e)).reduce((sum, e) => sum + (Number(e.catches) || 1), 0)
// When the Pokédex was completed, every one of the 151 caught: the latest first catch among
// them, or null while any is missing
export const dexCompletedAt = (dex, keys = DEX) => (keys.every((key) => isCaught(dex?.[key])) ? Math.max(...keys.map((key) => dex[key].caught)) : null)

// The kinds that fly, as the Ranch's fliers do: the Flying ones, but not those that never leave
// the ground or the water, nor the bugs
const FLIERS_NOT = ['doduo', 'dodrio', 'gyarados', 'butterfree', 'scyther']
export const flies = (name) => (MON_TYPES[dexKey(name)] ?? []).includes('Flying') && !FLIERS_NOT.includes(dexKey(name))
