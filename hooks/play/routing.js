// Moving along the routes: the first answered turn of a day of work takes you to the next
// place, as last saved by any session, told once. Cozy mode stays where it is.

import { dayKey } from '../journal.js'
import { cozyAside } from '../modes.js'
import { fastTravelOpen, placeCaught, placeLine, placeNamed, placeNow, realPlaceIndex, routeFor, routeOf, ROUTES, tripIndex, visitNow, wildOf } from '../routes.js'
import { someoneAt } from '../ahead.js'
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
  const count = Array.isArray(tour) ? new Set(tour.filter((i) => Number.isInteger(i) && i >= 0 && i < ROUTES.length)).size : 0
  if (JSON.stringify(trip) !== JSON.stringify(S.trip) || count !== S.tourCount) panesChanged()
  S.trip = trip
  S.tourCount = count
}

// Fast Travel told once, across sessions, the first time it's found open out of Cozy mode, a
// tour done before it came too, as the sync and a new place find it
export async function tellFastTravel($) {
  if (!fastTravelOpen() || S.cozy || (await $.store.get('travelTold')) === true) return
  await $.store.set('travelTold', true)
  toast($, "✈ You've worked a day at every place of Kanto! Fast Travel is open: the map takes you to any place for a day, its wild Pokémon and fishing with it.")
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
  await visit($, [routeOf(saved)?.index, route.index])
  // A stop of the story the place before had, missed there, comes on today wherever you are
  const before = ROUTES[routeOf(saved)?.index]
  if (before) await carryMissed($, before.name)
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
  if (!fastTravelOpen()) return { text: "✈ Fast Travel opens once you've worked a day at each of Kanto's " + ROUTES.length + ' places: ' + S.tourCount + ' so far.' }
  if (trip !== null) return { text: '✈ On a trip to ' + ROUTES[trip].icon + ' ' + ROUTES[trip].name + ' today. /pokemon travel back returns to the journey.' }
  if (S.trip?.day === dayKey(S.nowMs)) return { text: "Today's trip is over. Another tomorrow." }
  if (typed === '') return { text: '✈ One trip a day, to any place: /pokemon travel <place>, like /pokemon travel seafoam islands. /pokemon map lists them.' }
  const index = placeNamed(typed)
  if (index === -1) return { text: 'No place "' + typed + '". /pokemon map lists them.' }
  if (index === realPlaceIndex()) return { text: 'The journey is at ' + ROUTES[index].icon + ' ' + ROUTES[index].name + ' today already.' }
  S.trip = { index, day: dayKey(S.nowMs) }
  S.travelPick = null
  await $.store.set('trip', S.trip)
  tripMoved($)
  const place = ROUTES[index]
  return { text: '✈ You fly to ' + place.icon + ' ' + place.name + ' for the day: its wild Pokémon and fishing are yours till it ends. The story and the errands wait on the journey' + (journey ? ' at ' + journey.icon + ' ' + journey.name : '') + '.' }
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
  const lines = ROUTES.map((p, i) => (p === place ? (tripIndex() === i ? '✈ ' : '▶ ') : '  ') + (i + 1 + '. ').padEnd(4) + p.name.padEnd(18) + (placeCaught(p, dex) + '/' + wildOf(p).length).padEnd(7) + p.icon + (someoneAt(p.name) ? ' 💬' : ''))
  return { text: [placeLine(dex), 'Kanto, a place for each day of work:', ...lines].join('\n') }
}
