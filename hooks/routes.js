// Routes: each day of work takes you to the next place of Kanto, in the order Red and Blue
// go, round again after Cerulean Cave. The band's scenery shows the kind of place, and about
// one wild mon in ROUTE_SHARE of those that come by chance is one found there in Red and
// Blue. The Pokédex's map shows the places, how many of each one's mons you have caught, and
// where you are today. Kept in the store under route as { index, day }. Once you set off for
// Johto, the journey goes round Johto's places instead, kept under johtoRoute, and the region
// it is in, under region, moves between the two as you take it back. The Orange Islands, at the
// end of Kanto's places, are sailed once after the Hall of Fame, as orange.js tells.

import { birdHeldBack, isCaught, JOHTO_WILD, LEGENDARY, PLACE_ONLY, WILD, wildWith } from './dex.js'
import { timeOfDay } from './evolutions.js'
import { departed, johtoWaits } from './johto.js'
import { JOHTO_ROADS, JOHTO_ROUTES } from './routes-johto.js'
import { ORANGE_ISLANDS, ORANGE_ROADS } from './routes-orange.js'
import { placeKnown, sailing, trialHolds } from './orange.js'
import { S } from './state.js'
import { hasKey } from './keyitems.js'
import { STONES } from './items.js'
import { t } from './i18n.js'
import { dayKey } from './dates.js'
import { JOHTO_LAPS_KEY, JOHTO_ROUTE_KEY, JOHTO_TOUR_KEY, ROUTE_KEY, TOUR_KEY, TOUR_LAPS_KEY } from './storekeys.js'

export const ROUTE_SHARE = 0.5

// Each place: its name, its icon, the kind of scenery it shows, where it sits on the map,
// out of 100 each way, as on Red and Blue's, the side its name goes on when not above it,
// and its mons as Red and Blue have them, the Safari Zone's rarest needing its pass. Some have more: the legendary mon found there,
// the items Pickup finds there, fishing on long tool calls, a mood of the sky, Snorlax
// asleep across the road, and ghosts no one can tell without the Silph Scope.
export const KANTO_ROUTES = [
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
const KANTO_ROADS = [
  ['Route 1', 'Route 2'], ['Route 1', 'Route 22'], ['Route 1', 'Route 21'], ['Route 22', 'Route 23'], ['Route 23', 'Victory Road'],
  ['Route 2', 'Viridian Forest'], ['Route 2', "Diglett's Cave"], ['Viridian Forest', 'Route 3'], ['Route 3', 'Mt. Moon'], ['Mt. Moon', 'Route 4'],
  ['Route 4', 'Route 24'], ['Route 24', 'Cerulean Cave'], ['Route 4', 'Route 5'], ['Route 4', 'Rock Tunnel'], ['Rock Tunnel', 'Power Plant'],
  ['Rock Tunnel', 'Pokémon Tower'], ['Route 5', 'Celadon City'], ['Route 5', 'Vermilion Harbor'], ['Celadon City', 'Pokémon Tower'],
  ['Celadon City', 'Cycling Road'], ['Vermilion Harbor', 'Route 11'], ["Diglett's Cave", 'Route 11'], ['Route 11', 'Route 12'],
  ['Pokémon Tower', 'Route 12'], ['Route 12', 'Safari Zone'], ['Cycling Road', 'Safari Zone'], ['Safari Zone', 'Seafoam Islands'],
  ['Seafoam Islands', 'Cinnabar Mansion'], ['Cinnabar Mansion', 'Route 21'],
]

// Kanto's places with the Orange Islands after them, so a save's places keep their numbers, and
// their roads with the sea lanes; Kanto's own count, its tour's, and where the islands start
export const ROUTES = [...KANTO_ROUTES, ...ORANGE_ISLANDS]
export const ROADS = [...KANTO_ROADS, ...ORANGE_ROADS]
export const KANTO_COUNT = KANTO_ROUTES.length
const FIRST_ISLAND = KANTO_COUNT

// The regions: each one's places in the order the journey goes, its roads, and the store's keys
// its journey is kept under, the day's place, the places worked a day at, and the passes made
export const REGIONS = {
  kanto: { name: 'Kanto', places: ROUTES, roads: ROADS, keys: { route: ROUTE_KEY, tour: TOUR_KEY, laps: TOUR_LAPS_KEY } },
  johto: { name: 'Johto', places: JOHTO_ROUTES, roads: JOHTO_ROADS, keys: { route: JOHTO_ROUTE_KEY, tour: JOHTO_TOUR_KEY, laps: JOHTO_LAPS_KEY } },
}
export const isRegion = (name) => Object.hasOwn(REGIONS, name)

// A region's journey as this session holds it, Kanto's in the fields it had before Johto came
export const journeyOf = (region) => (region === 'johto' ? S.johtoJourney : { route: S.route, toured: S.toured, tourCount: S.tourCount, tourPasses: S.tourPasses, lapPlaces: S.lapPlaces })

// The region the journey is in: Kanto, till the day a move saved under region as { name, day,
// from } takes it to name, from on the days before
export const regionMoveOf = (saved) => (saved && isRegion(saved.name) && isRegion(saved.from) && typeof saved.day === 'string' ? saved : null)
export const journeyRegion = () => (!S.regionMove ? 'kanto' : S.regionMove.day <= dayKey(S.nowMs) ? S.regionMove.name : S.regionMove.from)
export const regionPlaces = (region = journeyRegion()) => REGIONS[region].places

// The route as saved, or null when what's saved isn't one of the region's
export const routeOf = (saved, region = 'kanto') =>
  saved && Number.isInteger(saved.index) && saved.index >= 0 && saved.index < REGIONS[region].places.length && typeof saved.day === 'string' ? saved : null

// The route for a day of work, from the one saved: the same on the same day, the next on a
// new one, and Route 1 to start
const DAY_AHEAD_MS = 24 * 60 * 60 * 1000
export function routeFor(saved, now, region = 'kanto') {
  const today = dayKey(now)
  const kept = routeOf(saved, region)
  // A day before the one kept, as a clock or a time zone set back brings, moves nothing on; one
  // kept further ahead than tomorrow, as a clock set wrong once leaves, is passed
  if (kept && kept.day >= today && kept.day <= dayKey(now + DAY_AHEAD_MS)) return kept
  return { index: kept ? placeAfter(kept.index, region) : 0, day: today }
}

// A region's places its tour, its laps, and Fast Travel count: all but Mt. Silver and the Orange
// Islands, which come last, so the tour's are those whose index is below their count
export const tourPlaces = (region) => REGIONS[region].places.filter((place) => !place.champion && !place.orange)
// How many of a region's places worked a day at its tour counts
export const tourCountOf = (toured, region) => [...toured].filter((i) => i < tourPlaces(region).length).length
// Whether the journey goes to a place: Mt. Silver once you are Johto's Champion, an island of the
// Orange Islands while you sail them, and any other
export const placeOpen = (place) => (!place.champion || S.johtoLeague.fame.length > 0) && (!place.orange || sailing())
// The place the journey goes to after the one at index i, past one it doesn't go to yet. Sailing
// the Orange Islands, from Kanto it goes to the first, and it stays on an island till its trial is
// won; from the last, once the League is won, it comes home to Route 1.
export function placeAfter(i, region) {
  const places = REGIONS[region].places
  if (region === 'kanto' && sailing() && !places[i]?.orange) return FIRST_ISLAND
  if (region === 'kanto' && trialHolds(places[i]) && sailing()) return i
  let next = (i + 1) % places.length
  while (!placeOpen(places[next])) next = (next + 1) % places.length
  return next
}
// The days of work from one place of a region to another, by index, Infinity to one the journey
// doesn't go to yet
export function daysBetween(from, to, region) {
  // The place the journey is at today, open or not, as Pummelo on the day Drake is beaten
  if (from === to) return 0
  if (!placeOpen(REGIONS[region].places[to])) return Infinity
  let days = 0
  for (let i = from; i !== to; i = placeAfter(i, region)) {
    // An island the journey stays on till its trial is won, before the place
    if (placeAfter(i, region) === i) return Infinity
    days += 1
  }
  return days
}

// The place you are today, the next one already on a new day before its first turn moves
// you on, or one /pokemon place tries; -1 in Cozy mode, which sets routes aside, and before
// the first
// All in the journey's region
export const placeIndex = () => (S.cozy ? -1 : (S.placeTried ?? realPlaceIndex()))
export const placeNow = () => regionPlaces()[placeIndex()] ?? null
// The place of the journey itself, a tried one aside, for what the save keeps
export function realPlaceIndex() {
  const region = journeyRegion()
  const { route } = journeyOf(region)
  return S.cozy || !route ? -1 : routeFor(route, S.nowMs, region).index
}
// The place the journey goes on to the next day of work, or -1 with none yet
export const nextPlaceIndex = () => (realPlaceIndex() === -1 ? -1 : placeAfter(realPlaceIndex(), journeyRegion()))
// The day of work the journey was last at a place, in the region it is in, or null before its first
export const journeyDay = () => journeyOf(journeyRegion()).route?.day ?? null

// Fast Travel, open once a day of work was spent at each place: one trip a day, to a place
// whose wild mons and fishing come instead of the journey's till the day ends or you go back.
// The journey, and the story, the errands, the legends, Snorlax, the ghosts, and the finds
// that go by it, stay where they are. The trip is saved under trip as { index, day, back,
// region }, region left out for Kanto's.
// Fast Travel: open once a place worked a day at held something you needed there, as
// travelOpen keeps it, or once every place was worked a day at. Johto's opens with its tour.
// The passes of the whole map: the first one the tour's, each after it counted anew under tourLaps
// as { done, places }, done the passes made and places the pass's under way, read from the tour
// for a save from before them
export function lapsOf(saved, toured, region = 'kanto') {
  const count = tourPlaces(region).length
  if (Number.isInteger(saved?.done) && saved.done >= 0 && Array.isArray(saved.places)) return { done: saved.done, places: saved.places.filter((i) => Number.isInteger(i) && i >= 0 && i < count) }
  const counted = [...toured].filter((i) => i < count)
  const round = counted.length >= count
  return { done: round ? 1 : 0, places: round ? [] : counted }
}
// The laps with a day's places worked at added, a pass made once its places hold them all
export function withPlaces(laps, indexes, region = 'kanto') {
  let { done, places } = laps
  for (const i of indexes) {
    if (!Number.isInteger(i) || places.includes(i) || i >= tourPlaces(region).length) continue
    places = [...places, i]
    if (places.length >= tourPlaces(region).length) {
      done += 1
      places = []
    }
  }
  return { done, places }
}
// A region's whole tour made, every place of it worked a day at
export const touredAll = (region) => journeyOf(region).tourCount >= tourPlaces(region).length
// Fast Travel within the journey's region
export const fastTravelOpen = () => (journeyRegion() === 'kanto' ? S.travelOpen || touredAll('kanto') : touredAll('johto'))
// The S.S. Aqua has sailed: from the day after you set off for Johto
export const sailed = () => departed() && dayKey(S.nowMs) > S.johto.departed
// A place a trip or a move for good reaches, by its index: one worked a day at, and once the ship
// has sailed New Bark Town, where it lands, so a move back to Kanto before Johto's first day of
// work never shuts Johto
export const reachable = (region, i) => journeyOf(region).toured.has(i) || (region === 'johto' && i === 0 && sailed())
// Whether a trip goes to a place of a region, by its index: one it reaches, in the journey's
// region with Fast Travel open, and in the other one once you set off for Johto
export const canTravelTo = (region, i) => reachable(region, i) && (region === journeyRegion() ? fastTravelOpen() : departed())
// The region a trip goes to, Kanto for one saved before Johto came
export const tripRegion = () => (isRegion(S.trip?.region) ? S.trip.region : 'kanto')
export const tripIndex = () => (!S.cozy && S.trip && !S.trip.back && S.trip.day === dayKey(S.nowMs) ? S.trip.index : null)
// The day's trip's place, or null
export const tripPlace = () => (tripIndex() === null ? null : (regionPlaces(tripRegion())[tripIndex()] ?? null))
// Where the wild mons and the fishing are today: a place tried, the day's trip, or the journey's,
// and its region
export const visitRegion = () => (S.placeTried === null && tripIndex() !== null ? tripRegion() : journeyRegion())
export const visitIndex = () => (S.cozy ? -1 : (S.placeTried ?? tripIndex() ?? realPlaceIndex()))
export const visitNow = () => regionPlaces(visitRegion())[visitIndex()] ?? null
// The same place's key, leaving out one tried, or null
export function visitKey() {
  const [region, index] = tripIndex() === null ? [journeyRegion(), realPlaceIndex()] : [tripRegion(), tripIndex()]
  return index < 0 ? null : placeKey(region, index)
}
// The places where the story's people and the errands' are met today: the journey's, and the
// day's trip's while on one
export const placesToday = () => [regionPlaces()[realPlaceIndex()], tripPlace()].filter(Boolean)

// A place's mons that come in the wild, its evolved forms and the mons that come only for a
// reason left out, by day and by night both
const ANY_WILD = new Set([...WILD, ...JOHTO_WILD, ...PLACE_ONLY])
export const wildOf = (place) => [...place.mons, ...(place.day ?? []), ...(place.night ?? [])].filter((key) => ANY_WILD.has(key))
// Those that come now, as the time of day has them
const wildNow = (place) => [...place.mons, ...((timeOfDay(S.nowMs) === 'day' ? place.day : place.night) ?? [])].filter((key) => ANY_WILD.has(key))

// Gen 2's mons come in the wild in Johto, and everywhere once Johto's tour is made, or in Cozy
// mode once gen 2 no longer waits, those met only at their place with them there
export const johtoWild = () => visitRegion() === 'johto' || touredAll('johto') || (S.cozy && !johtoWaits())
export const anyWild = () => (johtoWild() ? [...WILD, ...JOHTO_WILD, ...(S.cozy ? PLACE_ONLY : [])] : WILD)

// Where a wild mon that comes by chance is picked from: today's place's mons that come in
// the wild, about one time in ROUTE_SHARE, or LIT_SHARE at water with Surf and in a cave with
// Flash, and any wild mon otherwise. The Safari Zone's rarest come only with the Safari Pass,
// and a middle form of three only once the Pokédex dex has its first form caught.
const LIT_SHARE = 3 / 4
// A place's mons that come wild there for this Pokédex, the Safari's waiting for its pass
const passed = (place, keys) => keys.filter((key) => !place.pass?.includes(key) || hasKey('safari'))
export const placeWild = (place, dex) => passed(place, wildWith(wildNow(place), dex))
// A place's wild mons at any time of day, as a courier who found one leads it your way
export const placeWildAnyTime = (place, dex) => passed(place, wildWith(wildOf(place), dex))
export function wildPool(random, dex) {
  const place = visitNow()
  const here = place ? placeWild(place, dex) : []
  const lit = (place?.fishing && hasKey('surf')) || (place?.kind === 'cave' && hasKey('flash'))
  return here.length > 0 && random() < (lit ? LIT_SHARE : ROUTE_SHARE) ? here : wildWith(anyWild(), dex)
}

// Surfing at a place with water, now and then a Lapras comes, one chance mon in SURF_LAPRAS
const SURF_LAPRAS = 1 / 30
export const surfLapras = (random) => Boolean(visitNow()?.fishing) && hasKey('surf') && random() < SURF_LAPRAS

// Whether a place's legend waits on a wing not yet in the Bag: Johto's great birds, Lugia on the
// Silver Wing and Ho-Oh on the Rainbow Wing
export const wingMissing = (place) => Boolean(place?.wing) && !hasKey(place.wing)
// A place's legendary mon that may come there now, by chance, or null: not caught, and not held
// back, as placeLegend tells
export function legendOpen(dex, champion, place = placeNow()) {
  const mon = place?.legend
  return !mon || isCaught(dex?.[mon]) || (mon === 'mewtwo' && !champion) || birdHeldBack(mon, dex, firstRound()) || wingMissing(place) ? null : mon
}

// A place's legendary mon, today's unless another is given, while it isn't caught, comes as one
// of the wild mons that come by chance: one in FIRST_LEGEND_ODDS until a legendary mon of Kanto
// is caught, then one in LATER_LEGEND_ODDS, as Johto's always do, so the first shows what a place
// can bring, times the pity its missed days on the journey bring. Mewtwo waits for the Hall of
// Fame, as it did in the games, a third bird for the first round of Kanto done, and Johto's great
// birds for their wings.
const FIRST_LEGEND_ODDS = 1 / 8
export const LATER_LEGEND_ODDS = 1 / 12
export function placeLegend(dex, champion, random, place = placeNow(), pity = 1) {
  const mon = legendOpen(dex, champion, place)
  if (!mon) return null
  const first = LEGENDARY.includes(mon) && !LEGENDARY.some((key) => key !== 'mew' && isCaught(dex?.[key]))
  return random() < (first ? FIRST_LEGEND_ODDS : LATER_LEGEND_ODDS) * pity ? mon : null
}
// The first round of Kanto: till every place is worked a day at
export const firstRound = () => S.tourCount < KANTO_COUNT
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
// ITEMFINDER_SHARE with the Itemfinder, or null; an evolution stone, rare from 1.4.5, kept only one
// time in STONE_KEPT, the find otherwise none of the place's
const PLACE_FIND_SHARE = 1 / 3
const ITEMFINDER_SHARE = 1 / 2
const STONE_KEPT = 6
export function placeFind(random, itemfinder = false) {
  const finds = placeNow()?.finds
  if (!finds || random() >= (itemfinder ? ITEMFINDER_SHARE : PLACE_FIND_SHARE)) return null
  const find = finds[Math.floor(random() * finds.length)]
  return STONES.includes(find) && random() >= 1 / STONE_KEPT ? null : find
}

// The places a mon is found at, in either region: those it comes in the wild at, and its
// legendary place, the Orange Islands once you set sail for them
export const placesOf = (key) => [...ROUTES, ...JOHTO_ROUTES].filter((place) => placeKnown(place) && (wildOf(place).includes(key) || place.legend === key))

// A place by its name as typed, its case, accents, and marks aside, like "pokemon tower", as
// { region, index }, the journey's region first, or null; an island of the Orange Islands only once
// you set sail for them
const plain = (name) => name.normalize('NFD').replace(/[^a-z0-9]/gi, '').toLowerCase()
export function placeNamed(typed) {
  const regions = [journeyRegion(), ...Object.keys(REGIONS).filter((r) => r !== journeyRegion())]
  for (const region of regions) {
    const index = regionPlaces(region).findIndex((place) => plain(place.name) === plain(typed) && placeKnown(place))
    if (index !== -1) return { region, index }
  }
  return null
}
// A place of either region by its name, and its region
export const placeByName = (name) => ROUTES.find((p) => p.name === name) ?? JOHTO_ROUTES.find((p) => p.name === name) ?? null
export const regionOfPlace = (name) => (JOHTO_ROUTES.some((p) => p.name === name) ? 'johto' : 'kanto')
// A place's key in the tally of turns by place: Kanto's by its index, as before Johto, and
// Johto's by its index after johto:, and the place a key names
export const placeKey = (region, i) => (region === 'kanto' ? String(i) : region + ':' + i)
export function placeOfKey(key) {
  const [region, i] = key.includes(':') ? key.split(':') : ['kanto', key]
  return isRegion(region) ? (regionPlaces(region)[i] ?? null) : null
}

// A place's wild mons caught so far, of all of them
export const placeCaught = (place, dex) => wildOf(place).filter((key) => isCaught(dex?.[key])).length

// A place by its name with its icon, the days of work until you get there from today's, and
// those days in words
// A place of the region the journey isn't in is Infinity days off, there by a trip alone.
export const placeWords = (name) => placeByName(name).icon + ' ' + name
export function daysTo(name, today) {
  const i = regionPlaces().findIndex((p) => p.name === name)
  return i === -1 ? Infinity : daysBetween(today, i, journeyRegion())
}
// A trip still to take today, within the journey's region with Fast Travel open, or to a place of
// the other one it reaches once you set off for Johto
const otherRegion = () => (journeyRegion() === 'kanto' ? 'johto' : 'kanto')
const otherReached = () => regionPlaces(otherRegion()).some((_, i) => reachable(otherRegion(), i))
export const tripLeft = () => (fastTravelOpen() || (departed() && otherReached())) && tripIndex() === null && S.trip?.day !== dayKey(S.nowMs)
export function whenWords(days, name) {
  if (tripPlace()?.name === name) return t('today, on your trip')
  const region = regionOfPlace(name)
  const trip = tripLeft() && canTravelTo(region, regionPlaces(region).findIndex((p) => p.name === name)) ? t(', or ✈ on a trip') : ''
  if (days === Infinity && placeByName(name).champion && !placeOpen(placeByName(name))) return t("once you are Johto's Champion")
  if (days === Infinity && placeByName(name).orange) return t('in the Orange Islands') + trip
  if (days === Infinity && region === 'kanto' && sailing()) return t('after the Orange Islands') + trip
  if (days === Infinity) return t('in {region}', { region: REGIONS[region].name }) + trip
  return days === 0 ? t('today') : t(days === 1 ? 'in {n} day of work' : 'in {n} days of work', { n: days }) + trip
}
