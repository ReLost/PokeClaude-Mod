import { DEX, isCaught, JOHTO_WILD, PLACE_ONLY, tierOf, waitsOn, WILD, WILD_FINALS } from './dex.js'
import { baseOf } from './egg.js'
import { givenHow } from './errands.js'
import { babyOf, evolutionsOf, preEvolutionOf } from './evolutions.js'
import { SPECIAL_HOW } from './events.js'
import { ELM_STARTERS, goldSilver } from './johto.js'
import { displayName } from './names.js'
import { evolutionText } from './texts.js'
import { pinkAt } from './orange.js'
import { placesOf } from './routes.js'
import { S } from './state.js'
import { MON_TYPES } from './types.js'
import { t, typeName } from './i18n.js'

// What the Pokédex pane tells of a mon beyond when you met it. Seen, its types and how to
// get it; caught, also its entry from PokéAPI and its family, the ones you haven't met in
// it as ???, so there's more to find.

const typesLine = (key) => t(MON_TYPES[key].length === 1 ? 'Type: {types}' : 'Types: {types}', { types: MON_TYPES[key].map((type) => typeName(type)).join(' / ') })

// The words for a mon met in the wild, Johto's mons said to be met there, and rarely or not
const FOUND = { kanto: ['Found in the wild', 'Found in the wild, rarely'], johto: ['Found in the wild in Johto', 'Found in the wild in Johto, rarely'] }

// A mon met in the wild, a middle form once its first is caught, a special one by its
// condition, one of Professor Elm's three, one only given by who gives it or trades it, or the
// last form of a family, which only comes of evolving
function howToGet(key) {
  if (SPECIAL_HOW[key]) return t(SPECIAL_HOW[key])
  if (ELM_STARTERS.includes(key)) return t('A gift from Professor Elm, one of his three')
  const region = WILD.includes(key) ? 'kanto' : JOHTO_WILD.includes(key) || PLACE_ONLY.includes(key) ? 'johto' : null
  if (region) {
    const found = t(FOUND[region][['rare', 'legendary'].includes(tierOf(key)) ? 1 : 0])
    return waitsOn(key) ? t('{found}, once you have caught {mon}', { found, mon: displayName(waitsOn(key)) }) : found
  }
  const given = givenHow(key)
  // A baby's evolution told only for one given by no one, as Hitmontop
  const from = preEvolutionOf(key) ?? (given ? null : babyOf(key))
  if (!from) return given
  const entry = evolutionsOf(from).find((e) => e.into === key)
  const evolve = t('Evolve {mon} into {how}', { mon: displayName(from), how: evolutionText(entry) }) + (WILD_FINALS.includes(key) ? t(', or meet it in the wild after a pass of the whole map') : '')
  return given ? t('{evolve}, or {given}', { evolve, given: given[0].toLowerCase() + given.slice(1) }) : evolve
}

// A Kanto kind's baby, which Eggs hold once Johto opens, though not in Cozy mode, which sets Eggs
// aside, like "🥚 Its baby Pichu hatches from Eggs", or null
function babyLine(key) {
  const baby = DEX.includes(key) && goldSilver() && !S.cozy ? babyOf(key) : null
  return baby ? '🥚 ' + t('Its baby {baby} hatches from Eggs', { baby: displayName(baby) }) : null
}

// The places of the routes a mon comes at, like "Found at: 🌲 Viridian Forest, 🌿 Route 2",
// Pinkan Island's said to be protected, or null for one found at none or in Cozy mode, which sets
// the routes aside
function foundAtLine(key) {
  const places = S.cozy ? [] : placesOf(key)
  const named = (place) => (pinkAt(place) ? t('{place} (protected)', { place: place.icon + ' ' + place.name }) : place.icon + ' ' + place.name)
  return places.length > 0 ? t('Found at: {places}', { places: places.map(named).join(', ') }) : null
}

// Its family from the first form on, like "Squirtle → Wartortle → Blastoise", branching as
// Eevee does, or null for a mon with no family
function familyLine(key, dex) {
  const base = baseOf(key)
  if (evolutionsOf(base).length === 0) return null
  const name = (k) => (dex[k] && typeof dex[k] === 'object') || !MON_TYPES[k] ? displayName(k) : '???'
  const branch = (k) => {
    const tails = evolutionsOf(k).map((e) => branch(e.into))
    if (tails.length === 0) return name(k)
    return name(k) + ' → ' + (tails.length === 1 ? tails[0] : '(' + tails.join(' / ') + ')')
  }
  return t('Family: {family}', { family: branch(base) })
}

// A caught kind's bit of franchise history, its icon and words
const TRIVIA = {
  porygon: ['📺', 'Its 1997 TV episode was never shown again'],
  marill: ['🔵', 'Once taken for a blue Pikachu, called Pikablu'],
  raichu: ['⚡', 'Once meant to evolve into Gorochu, cut from the games'],
}
// The lines for a mon met, its entry's text from flavorLine(key) once caught
export function dexInfoLines(dex, key, flavorLine) {
  const entry = dex[key] && typeof dex[key] === 'object' ? dex[key] : null
  if (!entry) return []
  const caught = isCaught(entry)
  return [caught && flavorLine(key), typesLine(key), caught && familyLine(key, dex), howToGet(key), babyLine(key), foundAtLine(key), caught && TRIVIA[key] && TRIVIA[key][0] + ' ' + t(TRIVIA[key][1]), !caught && t('Catch it to read its Pokédex entry.')].filter(Boolean)
}

// The Pokédex entry in PokéAPI's species answer, from Red or Blue when there's one, on
// one line
const VERSIONS = ['red', 'blue', 'yellow']
const FLAVOR_MAX = 400
const englishOf = (species) => (species.flavor_text_entries ?? []).filter((e) => e.language?.name === 'en' && typeof e.flavor_text === 'string')
const flavorText = (entry) => entry.flavor_text.replace(/\s+/g, ' ').trim().slice(0, FLAVOR_MAX)
export function flavorFrom(species) {
  const english = englishOf(species)
  const picked = VERSIONS.map((v) => english.find((e) => e.version?.name === v)).find(Boolean) ?? english[0]
  return picked ? flavorText(picked) : null
}
// A field note on a kind its research earns: the newest English entry saying other than the
// Pokédex's, or none
export function noteFrom(species) {
  const first = flavorFrom(species)
  return englishOf(species).map(flavorText).toReversed().find((text) => text !== first) ?? null
}
