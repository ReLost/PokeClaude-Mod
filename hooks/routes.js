// Routes: each day of work takes you to the next place of Kanto, in the order Red and Blue
// go, round again after Cerulean Cave. The band's scenery shows the kind of place, and about
// one wild mon in ROUTE_SHARE of those that come by chance is one found there in Red and
// Blue. The Pokédex's map shows the places, how many of each one's mons you have caught, and
// where you are today. Kept in the store under route as { index, day }.

import { birdHeldBack, isCaught, LEGENDARY, WILD, wildWith } from './dex.js'
import { rodNow } from './fishing.js'
import { dayKey } from './journal.js'
import { displayName } from './names.js'
import { S } from './state.js'
import { andList } from './texts.js'
import { hasKey } from './keyitems.js'
import { hereWords } from './ahead.js'
import { itemName, t } from './i18n.js'

export const ROUTE_SHARE = 0.5

// Each place: its name, its icon, the kind of scenery it shows, where it sits on the map,
// out of 100 each way, as on Red and Blue's, the side its name goes on when not above it,
// and its mons as Red and Blue have them, the Safari Zone's rarest needing its pass. Some have more: the legendary mon found there,
// the items Pickup finds there, fishing on long tool calls, a mood of the sky, Snorlax
// asleep across the road, and ghosts no one can tell without the Silph Scope.
export const ROUTES = [
  { name: 'Route 1', icon: '🌿', kind: 'grass', at: [18, 76], label: 'left', mons: ['pidgey', 'rattata'] },
  { name: 'Route 22', icon: '🌿', kind: 'grass', at: [6, 54], mons: ['rattata', 'spearow', 'nidoran_male', 'nidoran_female', 'mankey', 'poliwag', 'goldeen'] },
  { name: 'Route 2', icon: '🌿', kind: 'grass', at: [22, 52], mons: ['pidgey', 'rattata', 'caterpie', 'weedle'] },
  { name: 'Viridian Forest', icon: '🌲', kind: 'forest', at: [22, 38], mons: ['caterpie', 'metapod', 'weedle', 'kakuna', 'pikachu'] },
  { name: 'Route 3', icon: '🌿', kind: 'grass', at: [34, 24], mons: ['pidgey', 'spearow', 'jigglypuff', 'nidoran_male', 'nidoran_female'] },
  { name: 'Mt. Moon', icon: '🌙', kind: 'cave', at: [46, 18], mons: ['zubat', 'geodude', 'paras', 'clefairy'], finds: ['Moon Stone'], mood: 'night' },
  { name: 'Route 4', icon: '🌿', kind: 'grass', at: [58, 22], mons: ['rattata', 'spearow', 'ekans', 'sandshrew', 'mankey'] },
  { name: 'Route 24', icon: '🌉', kind: 'grass', at: [66, 8], mons: ['caterpie', 'weedle', 'pidgey', 'oddish', 'bellsprout', 'abra'] },
  { name: 'Route 5', icon: '🌿', kind: 'grass', at: [66, 34], label: 'right', mons: ['pidgey', 'meowth', 'mankey', 'oddish', 'bellsprout'] },
  { name: 'Vermilion Harbor', icon: '⚓', kind: 'water', at: [64, 66], label: 'below', mons: ['tentacool', 'krabby', 'magikarp', 'shellder', 'horsea'], finds: ['Metal Coat'], fishing: true },
  { name: "Diglett's Cave", icon: '🕳️', kind: 'cave', at: [40, 58], mons: ['diglett'] },
  { name: 'Route 11', icon: '🌿', kind: 'grass', at: [80, 66], mons: ['drowzee', 'ekans', 'sandshrew', 'spearow'] },
  { name: 'Rock Tunnel', icon: '🪨', kind: 'cave', at: [88, 14], mons: ['zubat', 'geodude', 'machop', 'onix'] },
  { name: 'Pokémon Tower', icon: '👻', kind: 'haunted', at: [88, 40], label: 'below', mons: ['gastly', 'haunter', 'cubone'], mood: 'night', ghosts: true },
  { name: 'Celadon City', icon: '🏙️', kind: 'grass', at: [46, 44], mons: ['growlithe', 'vulpix', 'meowth', 'oddish', 'bellsprout', 'jigglypuff'], finds: ['Fire Stone', 'Water Stone', 'Thunder Stone', 'Leaf Stone', 'Moon Stone', 'Sun Stone'] },
  { name: 'Cycling Road', icon: '🚲', kind: 'grass', at: [30, 72], label: 'right', mons: ['doduo', 'spearow', 'rattata'], snorlax: true },
  { name: 'Route 12', icon: '💤', kind: 'grass', at: [90, 64], label: 'right', mons: ['venonat', 'oddish', 'gloom', 'bellsprout', 'weepinbell', 'pidgey', 'pidgeotto', 'farfetchd', 'slowpoke'], snorlax: true },
  { name: 'Safari Zone', icon: '🌴', kind: 'grass', at: [58, 88], mons: ['nidoran_female', 'nidorina', 'nidoran_male', 'nidorino', 'exeggcute', 'rhyhorn', 'kangaskhan', 'scyther', 'pinsir', 'tauros', 'chansey', 'venonat', 'paras', 'dratini'], pass: ['scyther', 'pinsir', 'kangaskhan', 'tauros', 'chansey', 'dratini'] },
  { name: 'Power Plant', icon: '⚡', kind: 'cave', at: [100, 26], mons: ['pikachu', 'raichu', 'magnemite', 'magneton', 'voltorb', 'electabuzz', 'grimer'], legend: 'zapdos', finds: ['Thunder Stone'], mood: 'sparks' },
  { name: 'Seafoam Islands', icon: '❄️', kind: 'cave', at: [36, 95], mons: ['seel', 'psyduck', 'slowpoke', 'horsea', 'shellder', 'staryu', 'krabby', 'zubat', 'golbat'], legend: 'articuno', finds: ['Water Stone', "King's Rock"], fishing: true, mood: 'snow' },
  { name: 'Route 21', icon: '🌊', kind: 'water', at: [16, 88], label: 'left', mons: ['tentacool', 'staryu', 'horsea', 'goldeen', 'magikarp', 'tangela', 'pidgey', 'rattata'], fishing: true },
  { name: 'Cinnabar Mansion', icon: '🔥', kind: 'haunted', at: [6, 97], mons: ['ponyta', 'grimer', 'koffing', 'magmar', 'growlithe', 'vulpix', 'rattata'], finds: ['Fire Stone', 'Up-Grade'], mood: 'embers' },
  { name: 'Route 23', icon: '🏅', kind: 'grass', at: [4, 34], mons: ['spearow', 'fearow', 'ekans', 'arbok', 'sandshrew', 'sandslash', 'mankey', 'primeape'] },
  { name: 'Victory Road', icon: '🏆', kind: 'cave', at: [4, 16], mons: ['machop', 'machoke', 'geodude', 'graveler', 'onix', 'zubat', 'golbat', 'marowak'], legend: 'moltres', finds: ['Dragon Scale'] },
  { name: 'Cerulean Cave', icon: '🔮', kind: 'cave', at: [50, 6], mons: ['kadabra', 'golbat', 'parasect', 'electrode', 'wigglytuff', 'magneton', 'dodrio', 'rhydon', 'chansey', 'raichu'], legend: 'mewtwo' },
]

// The roads between neighboring places, as the map draws them
export const ROADS = [
  ['Route 1', 'Route 2'], ['Route 1', 'Route 22'], ['Route 1', 'Route 21'], ['Route 22', 'Route 23'], ['Route 23', 'Victory Road'],
  ['Route 2', 'Viridian Forest'], ['Route 2', "Diglett's Cave"], ['Viridian Forest', 'Route 3'], ['Route 3', 'Mt. Moon'], ['Mt. Moon', 'Route 4'],
  ['Route 4', 'Route 24'], ['Route 24', 'Cerulean Cave'], ['Route 4', 'Route 5'], ['Route 4', 'Rock Tunnel'], ['Rock Tunnel', 'Power Plant'],
  ['Rock Tunnel', 'Pokémon Tower'], ['Route 5', 'Celadon City'], ['Route 5', 'Vermilion Harbor'], ['Celadon City', 'Pokémon Tower'],
  ['Celadon City', 'Cycling Road'], ['Vermilion Harbor', 'Route 11'], ["Diglett's Cave", 'Route 11'], ['Route 11', 'Route 12'],
  ['Pokémon Tower', 'Route 12'], ['Route 12', 'Safari Zone'], ['Cycling Road', 'Safari Zone'], ['Safari Zone', 'Seafoam Islands'],
  ['Seafoam Islands', 'Cinnabar Mansion'], ['Cinnabar Mansion', 'Route 21'],
]

// The route as saved, or null when what's saved isn't one
export const routeOf = (saved) =>
  saved && Number.isInteger(saved.index) && saved.index >= 0 && saved.index < ROUTES.length && typeof saved.day === 'string' ? saved : null

// The route for a day of work, from the one saved: the same on the same day, the next on a
// new one, and Route 1 to start
const DAY_AHEAD_MS = 24 * 60 * 60 * 1000
export function routeFor(saved, now) {
  const today = dayKey(now)
  const kept = routeOf(saved)
  // A day before the one kept, as a clock or a time zone set back brings, moves nothing on; one
  // kept further ahead than tomorrow, as a clock set wrong once leaves, is passed
  if (kept && kept.day >= today && kept.day <= dayKey(now + DAY_AHEAD_MS)) return kept
  return { index: kept ? (kept.index + 1) % ROUTES.length : 0, day: today }
}

// The place you are today, the next one already on a new day before its first turn moves
// you on, or one /pokemon place tries; -1 in Cozy mode, which sets routes aside, and before
// the first
export const placeIndex = () => (S.cozy ? -1 : (S.placeTried ?? realPlaceIndex()))
export const placeNow = () => ROUTES[placeIndex()] ?? null
// The place of the journey itself, a tried one aside, for what the save keeps
export const realPlaceIndex = () => (S.cozy || !S.route ? -1 : routeFor(S.route, S.nowMs).index)
// The place the journey goes on to the next day of work, or -1 with none yet
export const nextPlaceIndex = () => (realPlaceIndex() === -1 ? -1 : (realPlaceIndex() + 1) % ROUTES.length)

// Fast Travel, open once a day of work was spent at each place: one trip a day, to a place
// whose wild mons and fishing come instead of the journey's till the day ends or you go back.
// The journey, and the story, the errands, the legends, Snorlax, the ghosts, and the finds
// that go by it, stay where they are. The trip is saved under trip as { index, day, back }.
// Fast Travel: open once a place worked a day at held something you needed there, as
// travelOpen keeps it, or once every place was worked a day at
// The passes of the whole map: the first one the tour's, each after it counted anew under tourLaps
// as { done, places }, done the passes made and places the pass's under way, read from the tour
// for a save from before them
export function lapsOf(saved, toured) {
  if (Number.isInteger(saved?.done) && saved.done >= 0 && Array.isArray(saved.places)) return { done: saved.done, places: saved.places.filter((i) => Number.isInteger(i) && i >= 0 && i < ROUTES.length) }
  const round = toured.size >= ROUTES.length
  return { done: round ? 1 : 0, places: round ? [] : [...toured] }
}
// The laps with a day's places worked at added, a pass made once its places hold them all
export function withPlaces(laps, indexes) {
  let { done, places } = laps
  for (const i of indexes) {
    if (!Number.isInteger(i) || places.includes(i)) continue
    places = [...places, i]
    if (places.length >= ROUTES.length) {
      done += 1
      places = []
    }
  }
  return { done, places }
}
export const fastTravelOpen = () => S.travelOpen || S.tourCount >= ROUTES.length
// Whether a trip goes to a place, by its name: one worked a day at on the journey
export const canTravelTo = (name) => S.toured.has(ROUTES.findIndex((p) => p.name === name))
export const tripIndex = () => (!S.cozy && S.trip && !S.trip.back && S.trip.day === dayKey(S.nowMs) ? S.trip.index : null)
// Where the wild mons and the fishing are today: a place tried, the day's trip, or the journey's
export const visitIndex = () => (S.cozy ? -1 : (S.placeTried ?? tripIndex() ?? realPlaceIndex()))
export const visitNow = () => ROUTES[visitIndex()] ?? null
// The places where the story's people and the errands' are met today: the journey's, and the
// day's trip's while on one
export const placesToday = () => [realPlaceIndex(), tripIndex() ?? -1].filter((i) => i >= 0).map((i) => ROUTES[i])

// A place's mons that come in the wild, its evolved forms and the mons that come only for a
// reason left out
export const wildOf = (place) => place.mons.filter((key) => WILD.includes(key))

// Where a wild mon that comes by chance is picked from: today's place's mons that come in
// the wild, about one time in ROUTE_SHARE, or LIT_SHARE at water with Surf and in a cave with
// Flash, and any wild mon otherwise. The Safari Zone's rarest come only with the Safari Pass,
// and a middle form of three only once the Pokédex dex has its first form caught.
const LIT_SHARE = 3 / 4
// A place's mons that come wild there for this Pokédex, the Safari's waiting for its pass
export const placeWild = (place, dex) => wildWith(wildOf(place), dex).filter((key) => !place.pass?.includes(key) || hasKey('safari'))
export function wildPool(random, dex) {
  const place = visitNow()
  const here = place ? placeWild(place, dex) : []
  const lit = (place?.fishing && hasKey('surf')) || (place?.kind === 'cave' && hasKey('flash'))
  return here.length > 0 && random() < (lit ? LIT_SHARE : ROUTE_SHARE) ? here : wildWith(WILD, dex)
}

// Surfing at a place with water, now and then a Lapras comes, one chance mon in SURF_LAPRAS
const SURF_LAPRAS = 1 / 30
export const surfLapras = (random) => Boolean(visitNow()?.fishing) && hasKey('surf') && random() < SURF_LAPRAS

// A place's legendary mon, today's unless another is given, while it isn't caught, comes as one
// of the wild mons that come by chance: one in FIRST_LEGEND_ODDS until a legendary mon is
// caught, then one in LATER_LEGEND_ODDS, so the first shows what a place can bring, times the
// pity its missed days on the journey bring. Mewtwo waits for the Hall of Fame, as it did in the
// games, and a third bird for the first round of Kanto done.
const FIRST_LEGEND_ODDS = 1 / 8
const LATER_LEGEND_ODDS = 1 / 12
export function placeLegend(dex, champion, random, place = placeNow(), pity = 1) {
  const mon = place?.legend
  if (!mon || isCaught(dex?.[mon]) || (mon === 'mewtwo' && !champion) || birdHeldBack(mon, dex, firstRound())) return null
  const first = !LEGENDARY.some((key) => key !== 'mew' && isCaught(dex?.[key]))
  return random() < (first ? FIRST_LEGEND_ODDS : LATER_LEGEND_ODDS) * pity ? mon : null
}
// The first round of Kanto: till every place is worked a day at
export const firstRound = () => S.tourCount < ROUTES.length
// A place legend's odds raised by half for each day of the journey at its place it didn't come
// on, three times them at most, a day it comes starting them over
const PITY_STEP = 0.5
const PITY_MOST = 3
export const pityOf = (misses) => Math.min(PITY_MOST, 1 + PITY_STEP * misses)

// The Silph Scope, which shows what a ghost at the Pokémon Tower is, comes from the Rocket
// Hideout, as it did in the games
export const hasScope = () => hasKey('scope')

// The key item held that opens a place to you, calling you back there while a mon it opens
// is left to catch, by its name, or null: the Silph Scope the Tower's ghosts, and the Safari
// Pass the Safari Zone's rarest
export function keyOpening(place, dex) {
  const left = (mons) => mons.some((key) => !isCaught(dex[key]))
  if (place.ghosts && hasScope() && left(wildOf(place))) return 'Silph Scope'
  if (place.pass && hasKey('safari') && left(place.pass)) return 'Safari Pass'
  return null
}

// A wild mon of today's place that comes as a ghost, at a place of ghosts without the Scope
export const isGhostHere = (key) => Boolean(visitNow()?.ghosts) && !hasScope() && wildOf(visitNow()).includes(key)

// An item Pickup finds at today's place, one find in PLACE_FIND_SHARE, or one in
// ITEMFINDER_SHARE with the Itemfinder, or null
const PLACE_FIND_SHARE = 1 / 3
const ITEMFINDER_SHARE = 1 / 2
export function placeFind(random, itemfinder = false) {
  const finds = placeNow()?.finds
  return finds && random() < (itemfinder ? ITEMFINDER_SHARE : PLACE_FIND_SHARE) ? finds[Math.floor(random() * finds.length)] : null
}

// The places a mon is found at: those it comes in the wild at, and its legendary place
export const placesOf = (key) => ROUTES.filter((place) => wildOf(place).includes(key) || place.legend === key)

// A place by its name as typed, its case, accents, and marks aside, like "pokemon tower"
const plain = (name) => name.normalize('NFD').replace(/[^a-z0-9]/gi, '').toLowerCase()
export const placeNamed = (typed) => ROUTES.findIndex((place) => plain(place.name) === plain(typed))

// A place's wild mons caught so far, of all of them
export const placeCaught = (place, dex) => wildOf(place).filter((key) => isCaught(dex?.[key])).length

// Today's place and its mons not caught yet, like "Today: Viridian Forest. Not caught here
// yet: Kakuna and Pikachu.", the day's trip's while on one
export function placeLine(dex) {
  const place = visitNow()
  if (!place) return t('Your journey starts at Route 1 with your next turn of work.')
  const passed = (key) => !place.pass?.includes(key) || hasKey('safari')
  const left = wildOf(place).filter((key) => !isCaught(dex[key]) && passed(key))
  const rod = place.fishing ? ', 🎣 ' + itemName(rodNow().name) : ''
  const shut = wildOf(place).some((key) => !isCaught(dex[key]) && !passed(key)) ? t(' The Safari Pass brings more.') : ''
  // Who is here, at the journey's own place or the trip's, not one tried in debug
  const trip = tripIndex() !== null && S.placeTried === null
  const met = S.placeTried === null ? hereWords(place.name) : ''
  const here = place.icon + ' ' + place.name + rod
  return (trip ? t('✈ On a trip to {place}. ', { place: here }) : t('Today: {place}. ', { place: here })) + (left.length > 0 ? t('Not caught here yet: {mons}.', { mons: andList(left.map(displayName)) }) : t('Every mon of it caught ✓')) + shut + met
}

// A place by its name with its icon, the days of work until you get there from today's, and
// those days in words
export const placeWords = (name) => ROUTES.find((p) => p.name === name).icon + ' ' + name
export const daysTo = (name, today) => (ROUTES.findIndex((p) => p.name === name) - today + ROUTES.length) % ROUTES.length
// A trip still to take today
export const tripLeft = () => fastTravelOpen() && tripIndex() === null && S.trip?.day !== dayKey(S.nowMs)
export const whenWords = (days, name) =>
  ROUTES[tripIndex()]?.name === name ? t('today, on your trip') : days === 0 ? t('today') : t(days === 1 ? 'in {n} day of work' : 'in {n} days of work', { n: days }) + (tripLeft() && canTravelTo(name) ? t(', or ✈ on a trip') : '')
