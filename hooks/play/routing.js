// Moving along the routes: the first answered turn of a day of work takes you to the next
// place, as last saved by any session, told once. Cozy mode stays where it is.

import { dayKey } from '../journal.js'
import { cozyAside } from '../modes.js'
import { daysTo, fastTravelOpen, keyOpening, placeCaught, placeLine, placeNamed, placeNow, placeWords, realPlaceIndex, routeFor, routeOf, ROUTES, tripIndex, visitNow, wildOf, tripLeft } from '../routes.js'
import { sideWords, someoneAt } from '../ahead.js'
import { ERRANDS, errandToMeet, isPicking, runningErrands, tradeReady } from '../errands.js'
import { bagOf } from '../items.js'
import { beatsAhead, SIDES, storyOn } from '../story.js'
import { oakTells } from './guide.js'
import { isOpen } from '../trainerlevel.js'
import { S } from '../state.js'
import { smallToast, toast } from './toasts.js'
import { carryMissed } from './story.js'
import { panesChanged } from './panes.js'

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
  if (JSON.stringify(trip) !== JSON.stringify(S.trip) || toured.size !== S.tourCount || open !== S.travelOpen) panesChanged()
  S.trip = trip
  S.toured = toured
  S.tourCount = toured.size
  S.travelOpen = open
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
  toast($, toured ? '✈ Fast Travel is open! ' + toured + '. Once a day the map takes you to any place you have worked a day at.' : every ? "✈ You've worked a day at every place of Kanto! Fast Travel is open: the map takes you to any place for a day, its wild Pokémon and fishing with it." : '✈ Fast Travel is open! Once a day the map takes you to any place you have worked a day at.')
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
    if (!S.toured.has(i) || i === today) continue
    if (errandToMeet(S.errands, place.name, isOpen, bag) || tradeAt(place.name)) return 'Someone waits for you at ' + placeWords(place.name)
    const beat = beats.find((b) => b.at === place.name)
    if (beat) return sideWords(beat) + ' ' + SIDES[beat.kind].is + ' waiting at ' + placeWords(place.name)
    const item = keyOpening(place, dex)
    if (item) return 'Your ' + item + ' opens more at ' + placeWords(place.name)
  }
  return null
}

// A new day of work moves you on, or takes the place another session moved to today
export async function stepRoute($) {
  if (S.cozy || S.route?.day === dayKey(S.nowMs)) return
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
  await visit($, [routeOf(saved)?.index, route.index])
  // Told once the Pokédex, where today's place shows, is open
  const place = ROUTES[route.index]
  const trip = ROUTES[tripIndex()]
  if (isOpen('collection')) smallToast($, place.icon + ' Today you work by ' + place.name + (trip ? ', while your trip to ' + trip.icon + ' ' + trip.name + ' lasts the day.' : ', and its wild Pokémon turn up more often.'))
}

// The places worked a day at, under tour, for the Kanto Tour Ribbon
async function visit($, indexes) {
  const saved = await $.store.get('tour')
  const tour = Array.isArray(saved) ? saved.filter(Number.isInteger) : []
  const added = indexes.filter((i) => Number.isInteger(i) && !tour.includes(i))
  if (added.length === 0) return
  await $.store.set('tour', [...tour, ...added])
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
    return { text: 'Back to today\'s place' + (placeNow() ? ', ' + placeNow().icon + ' ' + placeNow().name : '') + '.' }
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
    if (trip === null) return { text: "You're on the journey already." }
    S.trip = { ...S.trip, back: true }
    await $.store.set('trip', S.trip)
    tripMoved($)
    return { text: '↩ Back on the journey' + (journey ? ' at ' + journey.icon + ' ' + journey.name : '') + '. Another trip tomorrow.' }
  }
  if (!fastTravelOpen()) return { text: '✈ ' + travelShut() }
  if (trip !== null) return { text: '✈ On a trip to ' + ROUTES[trip].icon + ' ' + ROUTES[trip].name + ' today. /pokemon travel back returns to the journey.' }
  if (S.trip?.day === dayKey(S.nowMs)) return { text: "Today's trip is over. Another tomorrow." }
  if (typed === '') return { text: "✈ One trip a day, to any place you've worked a day at: /pokemon travel <place>, like /pokemon travel route 1. /pokemon map marks them with ✈." }
  const index = placeNamed(typed)
  if (index === -1) return { text: 'No place "' + typed + '". /pokemon map lists them, ✈ by the ones a trip goes to.' }
  if (index === realPlaceIndex()) return { text: 'The journey is at ' + ROUTES[index].icon + ' ' + ROUTES[index].name + ' today already.' }
  if (!S.toured.has(index)) return { text: '✈ ' + notYet(index) }
  S.trip = { index, day: dayKey(S.nowMs) }
  S.travelPick = null
  await $.store.set('trip', S.trip)
  tripMoved($)
  const place = ROUTES[index]
  return { text: '✈ You fly to ' + place.icon + ' ' + place.name + ' for the day: its wild Pokémon and fishing, and the story and the errands waiting there, are yours till it ends.' }
}

// Why Fast Travel is shut still, and when it opens
export const travelShut = () => "Fast Travel opens the first time a place you've worked a day at holds something for you, or once you've worked a day at each of Kanto's " + ROUTES.length + ' places: ' + S.tourCount + ' so far.'

// A place no trip goes to yet, as the journey comes there
export function notYet(index) {
  const days = daysTo(ROUTES[index].name, realPlaceIndex())
  return ROUTES[index].icon + ' ' + ROUTES[index].name + " isn't on your map yet: the journey comes there in " + days + (days === 1 ? ' day' : ' days') + ' of work.'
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
  return { text: [placeLine(dex), 'Kanto, a place for each day of work:', ...lines].join('\n') }
}
