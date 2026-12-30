// Moving along the routes: the first answered turn of a day of work takes you to the next
// place of the journey's region, as last saved by any session, told once. Cozy mode stays where
// it is.

import { cozyAside } from '../modes.js'
import { birdHeldBack, finalShare, WILD_FINALS } from '../dex.js'
import { countLegendMiss, legendRestDay, trailHere } from './legends.js'
import { roamersFree } from '../roaming.js'
import { countGateWait } from './gates.js'
import { rushPlaces } from '../gates.js'
import { hintLegendAhead } from './legendnews.js'
import { canTravelTo, daysTo, fastTravelOpen, firstRound, isRegion, journeyOf, journeyRegion, KANTO_COUNT, keyOpening, lapsOf, placeOpen, withPlaces, tourCountOf, tourPlaces, placeCaught, placeNamed, placeNow, placeWords, reachable, realPlaceIndex, regionMoveOf, REGIONS, regionPlaces, routeFor, routeOf, ROUTES, tripIndex, tripPlace, visitNow, wildOf, tripLeft } from '../routes.js'
import { departed, johtoOf } from '../johto.js'
import { orangeOf, pinkAt, placeKnown, PROTECTED, sailing } from '../orange.js'
import { placeLine, sideWords, someoneAt } from '../ahead.js'
import { ERRANDS, errandToMeet, isPicking, runningErrands, tradeReady } from '../errands.js'
import { bagOf } from '../items.js'
import { beatsAhead, SIDES, storyOn } from '../story.js'
import { oakTells } from './guide.js'
import { oakExplains } from './lore.js'
import { isOpen } from '../trainerlevel.js'
import { inTerminal } from '../surface.js'
import { S } from '../state.js'
import { smallToast, toast } from './toasts.js'
import { carryMissed } from './story.js'
import { panesChanged } from './panes.js'
import { loadRoster } from './league.js'
import { note } from './journaling.js'
import { callTrainerScene } from './trainerwalking.js'
import { itemName, t } from '../i18n.js'
import { dayKey } from '../dates.js'
import { BAG_KEY, DEBUG_KEY, DEX_KEY, JOHTO_BAR_CLOSED_KEY, JOHTO_KEY, JOHTO_LAPS_KEY, JOHTO_ROUTE_KEY, JOHTO_TOLD_KEY, JOHTO_TOUR_KEY, ORANGE_KEY, REGION_KEY, ROUTE_KEY, TOUR_KEY, TOUR_LAPS_KEY, TRAVEL_OPEN_KEY, TRAVEL_TOLD_KEY, TRIP_KEY } from '../storekeys.js'

export async function loadRoute($) {
  await syncRoutes($)
  await loadTrip($)
}

// Each region's place for the day, the region the journey is in, setting off for Johto and its bar
// atop the pane closed, Oak's word of it told, and the Orange Islands chapter, as last saved by any
// session, a change redrawing the scene and the tabs
export async function syncRoutes($) {
  // The word of Johto as its day, or true for one saved without a day
  const johtoToldOf = (told) => (!told ? false : typeof told.value === 'string' ? told.value : true)
  const [route, johtoRoute, move, johto, barClosed, orange, johtoTold] = await Promise.all([ROUTE_KEY, JOHTO_ROUTE_KEY, REGION_KEY, JOHTO_KEY, JOHTO_BAR_CLOSED_KEY, ORANGE_KEY, JOHTO_TOLD_KEY].map((key) => $.store.get(key)))
  const next = { route: routeOf(route), johtoRoute: routeOf(johtoRoute, 'johto'), regionMove: regionMoveOf(move), johto: johtoOf(johto), johtoBarClosed: barClosed === true, orange: orangeOf(orange), johtoTold: johtoToldOf(johtoTold) }
  const was = { route: S.route, johtoRoute: S.johtoJourney.route, regionMove: S.regionMove, johto: S.johto, johtoBarClosed: S.johtoBarClosed, orange: S.orange, johtoTold: S.johtoTold }
  if (JSON.stringify(next) === JSON.stringify(was)) return
  S.route = next.route
  S.johtoJourney = { ...S.johtoJourney, route: next.johtoRoute }
  S.regionMove = next.regionMove
  S.johto = next.johto
  S.johtoBarClosed = next.johtoBarClosed
  S.orange = next.orange
  S.johtoTold = next.johtoTold
  // Elm's pick in another session grows Silver's team from the one he took
  if (next.johto?.rival !== was.johto?.rival) await loadRoster($)
  panesChanged()
  $.ui.invalidate('ui.render')
}

// A region's places worked a day at, as saved under its tour key
const touredOf = (saved, region) => new Set(Array.isArray(saved) ? saved.filter((i) => Number.isInteger(i) && i >= 0 && i < regionPlaces(region).length) : [])

// The day's trip and the places of each region worked a day at, as last saved by any session
export async function loadTrip($) {
  const saved = await $.store.get(TRIP_KEY)
  const trip = routeOf(saved, isRegion(saved?.region) ? saved.region : 'kanto')
  const toured = touredOf(await $.store.get(TOUR_KEY), 'kanto')
  const open = (await $.store.get(TRAVEL_OPEN_KEY)) === true
  const laps = lapsOf(await $.store.get(TOUR_LAPS_KEY), toured)
  const johtoToured = touredOf(await $.store.get(JOHTO_TOUR_KEY), 'johto')
  const johtoLaps = lapsOf(await $.store.get(JOHTO_LAPS_KEY), johtoToured, 'johto')
  const johto = S.johtoJourney
  const johtoCount = tourCountOf(johtoToured, 'johto')
  const moved = johtoCount !== johto.tourCount || johtoLaps.done !== johto.tourPasses || johtoLaps.places.length !== johto.lapPlaces
  if (JSON.stringify(trip) !== JSON.stringify(S.trip) || tourCountOf(toured, 'kanto') !== S.tourCount || open !== S.travelOpen || laps.done !== S.tourPasses || laps.places.length !== S.lapPlaces || moved) panesChanged()
  S.trip = trip
  S.toured = toured
  S.tourCount = tourCountOf(toured, 'kanto')
  S.travelOpen = open
  S.tourPasses = laps.done
  S.lapPlaces = laps.places.length
  S.johtoJourney = { ...johto, toured: johtoToured, tourCount: johtoCount, tourPasses: johtoLaps.done, lapPlaces: johtoLaps.places.length }
}

// Fast Travel opened and told once, across sessions, out of Cozy mode, as the sync and a new
// place find it: the first time a place worked a day at holds something you need there, or
// once every place is worked a day at, a tour done before it came too. Professor Oak tells it.
// A tell under way in this session, so a turn and the sync never tell it both
let telling = false
export async function tellFastTravel($) {
  if (S.cozy || telling || journeyRegion() !== 'kanto') return
  telling = true
  try {
    await tellTravelOnce($)
  } finally {
    telling = false
  }
}

async function tellTravelOnce($) {
  if ((await $.store.get(TRAVEL_TOLD_KEY)) === true) return
  const toured = fastTravelOpen() ? null : await travelNeed($)
  if (!fastTravelOpen() && !toured) return
  // Open before told, so a session closing between never leaves it told and shut
  if (!fastTravelOpen()) {
    S.travelOpen = true
    await $.store.set(TRAVEL_OPEN_KEY, true)
    panesChanged()
  }
  await $.store.set(TRAVEL_TOLD_KEY, true)
  // Open already, as a session that closed before telling left it, it's said plainly
  const every = S.tourCount >= KANTO_COUNT
  toast($, '✈ ' + (toured ? t('Fast Travel is open! {reason}. Once a day the map takes you to any place you have worked a day at.', { reason: toured }) : every ? t("You've worked a day at every place of Kanto! Fast Travel is open: the map takes you to any place for a day, its wild Pokémon and fishing with it.") : t('Fast Travel is open! Once a day the map takes you to any place you have worked a day at.')))
  await oakTells($, 'travel')
}

// A trader met at a place, whose trade you can make now
const tradeAt = (name) => runningErrands(S.errands).some((key) => ERRANDS[key].trade && ERRANDS[key].at === name && isPicking(key, S.errands[key]) && tradeReady(key))

// What calls you back to a place worked a day at but today's, in words, or null: someone to
// meet there, a beat of the story waiting there, or more a key item held opens there. A beat
// missed at the place last worked at, a day before, isn't one: the next day of work carries it
// over to wherever you are.
async function travelNeed($) {
  const today = realPlaceIndex()
  const bag = bagOf(await $.store.get(BAG_KEY))
  const saved = await $.store.get(DEX_KEY)
  const dex = saved && typeof saved === 'object' ? saved : {}
  const carried = S.route && S.route.day !== dayKey(S.nowMs) ? ROUTES[S.route.index]?.name : null
  const beats = storyOn() ? beatsAhead(S.story, S.storyBeats, Object.keys(S.gyms).length).filter((b) => b.spirit || b.at !== carried) : []
  for (const [i, place] of ROUTES.entries()) {
    if (!S.toured.has(i) || i === today || rushPlaces().includes(place.name)) continue
    if (errandToMeet(S.errands, place.name, isOpen, bag) || tradeAt(place.name)) return t('Someone waits for you at {place}', { place: placeWords(place.name) })
    const beat = beats.find((b) => b.at === place.name)
    if (beat) return SIDES[beat.kind].is === 'are' ? t('{side} are waiting at {place}', { side: sideWords(beat), place: placeWords(place.name) }) : t('{side} is waiting at {place}', { side: sideWords(beat), place: placeWords(place.name) })
    const item = keyOpening(place, dex)
    if (item) return t('Your {item} opens more at {place}', { item: itemName(item), place: placeWords(place.name) })
  }
  return null
}

const dexOf = (saved) => (saved && typeof saved === 'object' ? saved : {})

// A new day of work moves you on, or takes the place another session moved to today
// Quiet, as the partner is chosen, today's place and the legend ahead go untold, the start kept
// calm: the place shows on the scene, and the legend is told as the next session starts.
export async function stepRoute($, { quiet = false } = {}) {
  // Cozy mode has no journey, its days counting the legends' rest down all the same, so Mew, who
  // waits it out, still comes there
  if (S.cozy) return legendRestDay($, dayKey(S.nowMs))
  // The region as saved, as another session may have moved the journey for good since its last sync
  S.regionMove = regionMoveOf(await $.store.get(REGION_KEY))
  const region = journeyRegion()
  if (journeyOf(region).route?.day === dayKey(S.nowMs)) return
  const key = REGIONS[region].keys.route
  const saved = await $.store.get(key)
  const route = routeFor(saved, S.nowMs, region)
  keepRoute(region, route)
  // The tabs see the route move by its key in the store
  $.ui.invalidate('ui.render')
  const before = routeOf(saved, region)
  if (before?.day === route.day) return
  await $.store.set(key, route)
  // A stop of the story the place before had, missed there, comes on today wherever you are,
  // carried before the new place may open Fast Travel, so it's no reason to
  const was = regionPlaces(region)[before?.index]
  if (was) await carryMissed($, was.name)
  // A day at a legend's place it didn't come on counts toward its pity, as the round was then
  const dex = dexOf(await $.store.get(DEX_KEY))
  const round = firstRound()
  if (before) await countLegendMiss($, { ...before, region }, dex, (mon) => birdHeldBack(mon, dex, round))
  // A day of the journey gone by counts down the legends' rest, and a day the next gym's leader
  // waited on what else they ask
  await legendRestDay($, route.day)
  await countGateWait($, route.day)
  await visit($, region, [before?.index, route.index])
  await trailHere($)
  if (!quiet) await hintLegendAhead($, dex)
  if (roamersFree()) await oakExplains($, 'roamers')
  // Told once the Pokédex, where today's place shows, is open, in a terminal: the desktop's Today
  // strip shows it already
  const place = regionPlaces(region)[route.index]
  const trip = tripPlace()
  if (isOpen('collection') && !quiet && inTerminal()) smallToast($, place.icon + ' ' + (trip ? t('Today you work by {place}, while your trip to {trip} lasts the day.', { place: place.name, trip: trip.icon + ' ' + trip.name }) : t('Today you work by {place}, and its wild Pokémon turn up more often.', { place: place.name })))
}

// A region's journey moved to a route in this session
function keepRoute(region, route) {
  if (region === 'kanto') S.route = route
  else S.johtoJourney = { ...S.johtoJourney, route }
}

// The places worked a day at, under the region's tour key, for its Tour Ribbon, and in the pass
// of its map under way, a pass made told, as the last forms of Kanto's lines come wilder with it
// and Johto's first opens its Fast Travel and its mons everywhere
async function visit($, region, indexes) {
  const { tour: tourKey, laps: lapsKey } = REGIONS[region].keys
  const saved = await $.store.get(tourKey)
  const tour = Array.isArray(saved) ? saved.filter(Number.isInteger) : []
  const added = indexes.filter((i) => Number.isInteger(i) && !tour.includes(i))
  const laps = lapsOf(await $.store.get(lapsKey), new Set(tour.filter((i) => i >= 0 && i < regionPlaces(region).length)), region)
  // Today's place alone, as yesterday's was counted on its own day
  const next = withPlaces(laps, indexes.slice(-1), region)
  const moved = JSON.stringify(next) !== JSON.stringify(laps)
  if (added.length === 0 && !moved) return
  if (added.length > 0) await $.store.set(tourKey, [...tour, ...added])
  if (moved) await $.store.set(lapsKey, next)
  if (region === 'johto' && next.done > laps.done) {
    const words = next.done === 1 ? t("🗺️ You've worked a day at every place of Johto! Its Pokémon turn up in the wild everywhere now, Kanto too, and Fast Travel is open in Johto.") : t('🗺️ A pass of the whole of Johto made, {n} in all!', { n: next.done })
    toast($, words)
    note($, 'unlock', words)
  } else if (next.done > laps.done) {
    // More often only while a share grows, which it does up to its ceiling
    const more = WILD_FINALS.some((key) => finalShare(key, next.done) > finalShare(key, laps.done))
    const words = t(more ? '🗺️ A pass of the whole of Kanto made, {n} in all! Fully evolved mons turn up in the wild a little more often now.' : '🗺️ A pass of the whole of Kanto made, {n} in all!', { n: next.done })
    smallToast($, words)
    note($, 'unlock', words)
  }
  await loadTrip($)
  await tellFastTravel($)
}

// /pokemon place <name>, with debug on: today's place in this session alone, to try a
// place's scenery, mood, legend, and fishing, the save and its journey left as they are;
// /pokemon place off goes back. Null with debug off, so it answers as an unknown command.
export async function placeCommand($, typed) {
  // Off works with debug off too, so a try left on never sticks
  const off = typed === '' || typed === 'off'
  if (!off && (await $.store.get(DEBUG_KEY)) !== true) return null
  if (!off && S.cozy) return cozyAside('Routes and the map')
  if (off && S.placeTried === null && (await $.store.get(DEBUG_KEY)) !== true) return null
  if (off) {
    S.placeTried = null
    $.ui.invalidate('ui.render')
    return { text: placeNow() ? t("Back to today's place, {place}.", { place: placeNow().icon + ' ' + placeNow().name }) : t("Back to today's place.") }
  }
  // A place of the journey's region, as placeTried is one of its places
  const found = placeNamed(typed)
  if (found?.region !== journeyRegion()) return { text: 'No place "' + typed + '" in ' + REGIONS[journeyRegion()].name + '. /pokemon map lists them.' }
  S.placeTried = found.index
  $.ui.invalidate('ui.render')
  const place = regionPlaces()[found.index]
  return { text: 'Trying ' + place.icon + ' ' + place.name + ' in this session; /pokemon place off goes back. The save stays as it is.' }
}

// /pokemon travel <place>: a trip there for the rest of the day, once a day once Fast Travel
// is open; travel back ends it; travel alone says how it stands
export async function travelCommand($, typed) {
  if (S.cozy) return cozyAside('Routes and the map')
  if (typed.startsWith('stay ')) return stayCommand($, typed.slice('stay '.length).trim())
  const journey = regionPlaces()[realPlaceIndex()]
  const trip = tripPlace()
  if (typed === 'back') {
    if (!trip) return { text: t("You're on the journey already.") }
    S.trip = { ...S.trip, back: true }
    await $.store.set(TRIP_KEY, S.trip)
    tripMoved($)
    callTrainerScene('trip')
    return { text: '↩ ' + (journey ? t('Back on the journey at {place}. Another trip tomorrow.', { place: journey.icon + ' ' + journey.name }) : t('Back on the journey. Another trip tomorrow.')) }
  }
  // Once you set off for Johto, a trip to the other region goes whether Fast Travel is open or not
  if (!fastTravelOpen() && !departed()) return { text: '✈ ' + travelShut() }
  if (trip) return { text: '✈ ' + t('On a trip to {place} today. /pokemon travel back returns to the journey.', { place: trip.icon + ' ' + trip.name }) }
  if (S.trip?.day === dayKey(S.nowMs)) return { text: t("Today's trip is over. Another tomorrow.") }
  if (typed === '') return { text: '✈ ' + t("One trip a day, to any place you've worked a day at: /pokemon travel <place>, like /pokemon travel route 1. /pokemon map marks them with ✈.") }
  const found = placeNamed(typed)
  if (!found) return { text: t('No place "{place}". /pokemon map lists them, ✈ by the ones a trip goes to.', { place: typed }) }
  const { region, index } = found
  const place = regionPlaces(region)[index]
  const home = region === journeyRegion()
  if (home && index === realPlaceIndex()) return { text: t('The journey is at {place} today already.', { place: place.icon + ' ' + place.name }) }
  if (home && !fastTravelOpen()) return { text: '✈ ' + travelShut() }
  if (!canTravelTo(region, index)) return { text: '✈ ' + notYet(region, index) }
  S.trip = { index, day: dayKey(S.nowMs), ...(region === 'kanto' ? {} : { region }) }
  S.travelPick = null
  await $.store.set(TRIP_KEY, S.trip)
  tripMoved($)
  callTrainerScene('trip')
  return { text: '✈ ' + t('You fly to {place} for the day: its wild Pokémon and fishing, and the story and the errands waiting there, are yours till it ends.', { place: place.icon + ' ' + place.name }) + (pinkAt(place) ? ' ' + t(PROTECTED) : '') }
}

// /pokemon travel stay <place>: the journey taken back to the other region for good, from a place
// of it worked a day at, starting today, the region it leaves kept where it was
export async function stayCommand($, typed) {
  if (S.cozy) return cozyAside('Routes and the map')
  const found = placeNamed(typed)
  if (!departed() || !found || found.region === journeyRegion()) return { text: t('/pokemon travel stay <place> takes the journey back to the other region for good, to a place you worked a day at there.') }
  const { region, index } = found
  const place = regionPlaces(region)[index]
  if (!reachable(region, index)) return { text: '✈ ' + notYet(region, index) }
  if (!placeOpen(place)) return { text: '✈ ' + t('The journey sailed to {place} once: it goes on for good only from a place it still comes to.', { place: place.icon + ' ' + place.name }) }
  // The day's step in the region left comes first, as a turn of work first would take it, so
  // the day's counts aren't skipped by the journey starting today in the other
  await stepRoute($, { quiet: true })
  const today = dayKey(S.nowMs)
  const route = { index, day: today }
  await $.store.set(REGIONS[region].keys.route, route)
  keepRoute(region, route)
  S.regionMove = { name: region, day: today, from: journeyRegion() }
  await $.store.set(REGION_KEY, S.regionMove)
  // A trip under way ends, the journey there now
  if (tripIndex() !== null) {
    S.trip = { ...S.trip, back: true }
    await $.store.set(TRIP_KEY, S.trip)
  }
  S.travelPick = null
  S.mapRegion = null
  await visit($, region, [index])
  tripMoved($)
  callTrainerScene('trip')
  const words = region === 'kanto' ? "🏠 Back in Kanto for good: the journey goes on from {place}. Johto waits where you left it, the map's Johto taking you back the same way." : "⛵ Back in Johto for good: the journey goes on from {place}. Kanto waits where you left it, the map's Kanto taking you back the same way."
  return { text: t(words, { place: place.icon + ' ' + place.name }) }
}

// Why Fast Travel is shut still, and when it opens
export const travelShut = () =>
  journeyRegion() === 'kanto'
    ? t("Fast Travel opens the first time a place you've worked a day at holds something for you, or once you've worked a day at each of Kanto's {places} places: {count} so far.", { places: KANTO_COUNT, count: S.tourCount })
    : t("Fast Travel in Johto opens once you've worked a day at each of Johto's {places} places: {count} so far.", { places: tourPlaces('johto').length, count: S.johtoJourney.tourCount })

// A place no trip goes to yet, as the journey comes there, or a place of the other region not
// worked a day at
export function notYet(region, index) {
  const place = regionPlaces(region)[index]
  const where = place.icon + ' ' + place.name
  if (region !== journeyRegion()) return t("{place} isn't on your map yet: you haven't worked a day there.", { place: where })
  if (!placeOpen(place)) return t("{place} isn't on your map yet: the journey comes there once you are Johto's Champion.", { place: where })
  const days = daysTo(place.name, realPlaceIndex())
  // Sailing the Orange Islands, an island behind a trial still to win, or a Kanto place after them
  if (days === Infinity) return place.orange ? t("{place} isn't on your map yet: the journey comes there once the trials before it are won.", { place: where }) : t("{place} isn't on your map yet: the journey comes there after the Orange Islands.", { place: where })
  return days === 1 ? t("{place} isn't on your map yet: the journey comes there in {n} day of work.", { place: where, n: days }) : t("{place} isn't on your map yet: the journey comes there in {n} days of work.", { place: where, n: days })
}

// A trip begun or ended redraws the scene and the tabs, and the wild mon on its way stays
function tripMoved($) {
  panesChanged()
  $.ui.invalidate('ui.render')
}

// /pokemon map: where you are today, and each place's mons caught, of all of them
export async function mapCommand($) {
  if (S.cozy) return cozyAside('Routes and the map')
  const saved = await $.store.get(DEX_KEY)
  const dex = saved && typeof saved === 'object' ? saved : {}
  const place = visitNow()
  const region = journeyRegion()
  const lines = regionPlaces().flatMap((p, i) => (!placeKnown(p) ? [] : [(p === place ? (tripPlace() === p ? '✈ ' : '▶ ') : '  ') + (i + 1 + '. ').padEnd(4) + p.name.padEnd(18) + (placeCaught(p, dex) + '/' + wildOf(p).length).padEnd(7) + p.icon + (someoneAt(p.name) ? ' 💬' : '') + (tripLeft() && canTravelTo(region, i) && i !== realPlaceIndex() ? ' ✈' : '')]))
  const away = departed() ? [t('Your trips go to the other region too: /pokemon travel <place> for a day, /pokemon travel stay <place> for good.')] : []
  return { text: [placeLine(dex), t(region === 'kanto' ? 'Kanto, a place for each day of work:' : 'Johto, a place for each day of work:'), ...lines, ...away].join('\n') }
}
