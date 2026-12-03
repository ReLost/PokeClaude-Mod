// Moving along the routes: the first answered turn of a day of work takes you to the next
// place, as last saved by any session, told once. Cozy mode stays where it is.

import { dayKey } from '../journal.js'
import { cozyAside } from '../modes.js'
import { birdHeldBack, finalShare, WILD_FINALS } from '../dex.js'
import { countLegendMiss, legendRestDay, trailHere } from './legends.js'
import { countGateWait } from './gates.js'
import { rushPlaces } from '../gates.js'
import { hintLegendAhead } from './legendnews.js'
import { daysTo, fastTravelOpen, firstRound, keyOpening, lapsOf, withPlaces, placeCaught, placeLine, placeNamed, placeNow, placeWords, realPlaceIndex, routeFor, routeOf, ROUTES, tripIndex, visitNow, wildOf, tripLeft } from '../routes.js'
import { sideWords, someoneAt } from '../ahead.js'
import { ERRANDS, errandToMeet, isPicking, runningErrands, tradeReady } from '../errands.js'
import { bagOf } from '../items.js'
import { beatsAhead, SIDES, storyOn } from '../story.js'
import { oakTells } from './guide.js'
import { isOpen } from '../trainerlevel.js'
import { inTerminal } from '../surface.js'
import { S } from '../state.js'
import { smallToast, toast } from './toasts.js'
import { carryMissed } from './story.js'
import { panesChanged } from './panes.js'
import { note } from './journaling.js'
import { callTrainerScene } from './trainerwalking.js'
import { itemName, t } from '../i18n.js'

export async function loadRoute($) {
  S.route = routeOf(await $.store.get('route'))
  await loadTrip($)
}

// The day's trip and the places of Kanto worked a day at, as last saved by any session
export async function loadTrip($) {
  const trip = routeOf(await $.store.get('trip'))
  const tour = await $.store.get('tour')
  const toured = new Set(Array.isArray(tour) ? tour.filter((i) => Number.isInteger(i) && i >= 0 && i < ROUTES.length) : [])
  const open = (await $.store.get('travelOpen')) === true
  const laps = lapsOf(await $.store.get('tourLaps'), toured)
  if (JSON.stringify(trip) !== JSON.stringify(S.trip) || toured.size !== S.tourCount || open !== S.travelOpen || laps.done !== S.tourPasses || laps.places.length !== S.lapPlaces) panesChanged()
  S.trip = trip
  S.toured = toured
  S.tourCount = toured.size
  S.travelOpen = open
  S.tourPasses = laps.done
  S.lapPlaces = laps.places.length
}

// Fast Travel opened and told once, across sessions, out of Cozy mode, as the sync and a new
// place find it: the first time a place worked a day at holds something you need there, or
// once every place is worked a day at, a tour done before it came too. Professor Oak tells it.
// A tell under way in this session, so a turn and the sync never tell it both
let telling = false
export async function tellFastTravel($) {
  if (S.cozy || telling) return
  telling = true
  try {
    await tellTravelOnce($)
  } finally {
    telling = false
  }
}

async function tellTravelOnce($) {
  if ((await $.store.get('travelTold')) === true) return
  const toured = fastTravelOpen() ? null : await travelNeed($)
  if (!fastTravelOpen() && !toured) return
  // Open before told, so a session closing between never leaves it told and shut
  if (!fastTravelOpen()) {
    S.travelOpen = true
    await $.store.set('travelOpen', true)
    panesChanged()
  }
  await $.store.set('travelTold', true)
  // Open already, as a session that closed before telling left it, it's said plainly
  const every = S.tourCount >= ROUTES.length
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
  const bag = bagOf(await $.store.get('bag'))
  const saved = await $.store.get('dex')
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
  if (S.route?.day === dayKey(S.nowMs)) return
  const saved = await $.store.get('route')
  const route = routeFor(saved, S.nowMs)
  S.route = route
  // The tabs see the route move by its key in the store
  $.ui.invalidate('ui.render')
  if (routeOf(saved)?.day === route.day) return
  await $.store.set('route', route)
  // A stop of the story the place before had, missed there, comes on today wherever you are,
  // carried before the new place may open Fast Travel, so it's no reason to
  const before = ROUTES[routeOf(saved)?.index]
  if (before) await carryMissed($, before.name)
  // A day at a legend's place it didn't come on counts toward its pity, as the round was then
  const dex = dexOf(await $.store.get('dex'))
  const round = firstRound()
  await countLegendMiss($, routeOf(saved), dex, (mon) => birdHeldBack(mon, dex, round))
  // A day of the journey gone by counts down the legends' rest, and a day the next gym's leader
  // waited on what else they ask
  await legendRestDay($, route.day)
  await countGateWait($, route.day)
  await visit($, [routeOf(saved)?.index, route.index])
  await trailHere($)
  if (!quiet) await hintLegendAhead($, dex)
  // Told once the Pokédex, where today's place shows, is open, in a terminal: the desktop's Today
  // strip shows it already
  const place = ROUTES[route.index]
  const trip = ROUTES[tripIndex()]
  if (isOpen('collection') && !quiet && inTerminal()) smallToast($, place.icon + ' ' + (trip ? t('Today you work by {place}, while your trip to {trip} lasts the day.', { place: place.name, trip: trip.icon + ' ' + trip.name }) : t('Today you work by {place}, and its wild Pokémon turn up more often.', { place: place.name })))
}

// The places worked a day at, under tour, for the Kanto Tour Ribbon, and in the pass of the map
// under way, a pass made told, as the last forms of the lines come wilder with it
async function visit($, indexes) {
  const saved = await $.store.get('tour')
  const tour = Array.isArray(saved) ? saved.filter(Number.isInteger) : []
  const added = indexes.filter((i) => Number.isInteger(i) && !tour.includes(i))
  const laps = lapsOf(await $.store.get('tourLaps'), new Set(tour.filter((i) => i >= 0 && i < ROUTES.length)))
  // Today's place alone, as yesterday's was counted on its own day
  const next = withPlaces(laps, indexes.slice(-1))
  const moved = JSON.stringify(next) !== JSON.stringify(laps)
  if (added.length === 0 && !moved) return
  if (added.length > 0) await $.store.set('tour', [...tour, ...added])
  if (moved) await $.store.set('tourLaps', next)
  if (next.done > laps.done) {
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
  if (!off && (await $.store.get('debug')) !== true) return null
  if (!off && S.cozy) return cozyAside('Routes and the map')
  if (off && S.placeTried === null && (await $.store.get('debug')) !== true) return null
  if (off) {
    S.placeTried = null
    $.ui.invalidate('ui.render')
    return { text: placeNow() ? t("Back to today's place, {place}.", { place: placeNow().icon + ' ' + placeNow().name }) : t("Back to today's place.") }
  }
  const index = placeNamed(typed)
  if (index === -1) return { text: 'No place "' + typed + '". /pokemon map lists them.' }
  S.placeTried = index
  $.ui.invalidate('ui.render')
  const place = ROUTES[index]
  return { text: 'Trying ' + place.icon + ' ' + place.name + ' in this session; /pokemon place off goes back. The save stays as it is.' }
}

// /pokemon travel <place>: a trip there for the rest of the day, once a day once Fast Travel
// is open; travel back ends it; travel alone says how it stands
export async function travelCommand($, typed) {
  if (S.cozy) return cozyAside('Routes and the map')
  const journey = ROUTES[realPlaceIndex()]
  const trip = tripIndex()
  if (typed === 'back') {
    if (trip === null) return { text: t("You're on the journey already.") }
    S.trip = { ...S.trip, back: true }
    await $.store.set('trip', S.trip)
    tripMoved($)
    callTrainerScene('trip')
    return { text: '↩ ' + (journey ? t('Back on the journey at {place}. Another trip tomorrow.', { place: journey.icon + ' ' + journey.name }) : t('Back on the journey. Another trip tomorrow.')) }
  }
  if (!fastTravelOpen()) return { text: '✈ ' + travelShut() }
  if (trip !== null) return { text: '✈ ' + t('On a trip to {place} today. /pokemon travel back returns to the journey.', { place: ROUTES[trip].icon + ' ' + ROUTES[trip].name }) }
  if (S.trip?.day === dayKey(S.nowMs)) return { text: t("Today's trip is over. Another tomorrow.") }
  if (typed === '') return { text: '✈ ' + t("One trip a day, to any place you've worked a day at: /pokemon travel <place>, like /pokemon travel route 1. /pokemon map marks them with ✈.") }
  const index = placeNamed(typed)
  if (index === -1) return { text: t('No place "{place}". /pokemon map lists them, ✈ by the ones a trip goes to.', { place: typed }) }
  if (index === realPlaceIndex()) return { text: t('The journey is at {place} today already.', { place: ROUTES[index].icon + ' ' + ROUTES[index].name }) }
  if (!S.toured.has(index)) return { text: '✈ ' + notYet(index) }
  S.trip = { index, day: dayKey(S.nowMs) }
  S.travelPick = null
  await $.store.set('trip', S.trip)
  tripMoved($)
  callTrainerScene('trip')
  const place = ROUTES[index]
  return { text: '✈ ' + t('You fly to {place} for the day: its wild Pokémon and fishing, and the story and the errands waiting there, are yours till it ends.', { place: place.icon + ' ' + place.name }) }
}

// Why Fast Travel is shut still, and when it opens
export const travelShut = () => t("Fast Travel opens the first time a place you've worked a day at holds something for you, or once you've worked a day at each of Kanto's {places} places: {count} so far.", { places: ROUTES.length, count: S.tourCount })

// A place no trip goes to yet, as the journey comes there
export function notYet(index) {
  const days = daysTo(ROUTES[index].name, realPlaceIndex())
  return days === 1 ? t("{place} isn't on your map yet: the journey comes there in {n} day of work.", { place: ROUTES[index].icon + ' ' + ROUTES[index].name, n: days }) : t("{place} isn't on your map yet: the journey comes there in {n} days of work.", { place: ROUTES[index].icon + ' ' + ROUTES[index].name, n: days })
}

// A trip begun or ended redraws the scene and the tabs, and the wild mon on its way stays
function tripMoved($) {
  panesChanged()
  $.ui.invalidate('ui.render')
}

// /pokemon map: where you are today, and each place's mons caught, of all of them
export async function mapCommand($) {
  if (S.cozy) return cozyAside('Routes and the map')
  const saved = await $.store.get('dex')
  const dex = saved && typeof saved === 'object' ? saved : {}
  const place = visitNow()
  const lines = ROUTES.map((p, i) => (p === place ? (tripIndex() === i ? '✈ ' : '▶ ') : '  ') + (i + 1 + '. ').padEnd(4) + p.name.padEnd(18) + (placeCaught(p, dex) + '/' + wildOf(p).length).padEnd(7) + p.icon + (someoneAt(p.name) ? ' 💬' : '') + (tripLeft() && S.toured.has(i) && i !== realPlaceIndex() ? ' ✈' : ''))
  return { text: [placeLine(dex), t('Kanto, a place for each day of work:'), ...lines].join('\n') }
}
