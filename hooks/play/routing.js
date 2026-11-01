// Moving along the routes: the first answered turn of a day of work takes you to the next
// place, as last saved by any session, told once. Cozy mode stays where it is.

import { dayKey } from '../journal.js'
import { cozyAside } from '../modes.js'
import { placeCaught, placeLine, placeNow, routeFor, routeOf, ROUTES, wildOf } from '../routes.js'
import { isOpen } from '../trainerlevel.js'
import { S } from '../state.js'
import { smallToast } from './modes.js'

export async function loadRoute($) {
  S.route = routeOf(await $.store.get('route'))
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
  // Told once the Pokédex, where today's place shows, is open
  const place = ROUTES[route.index]
  if (isOpen('collection')) smallToast($, place.icon + ' Today you work by ' + place.name + ', and its wild Pokémon turn up more often.')
}

// /pokemon map: where you are today, and each place's mons caught, of all of them
export async function mapCommand($) {
  if (S.cozy) return cozyAside('Routes and the map')
  const saved = await $.store.get('dex')
  const dex = saved && typeof saved === 'object' ? saved : {}
  const place = placeNow()
  const lines = ROUTES.map((p, i) => (p === place ? '▶ ' : '  ') + (i + 1 + '. ').padEnd(4) + p.icon + ' ' + p.name.padEnd(18) + placeCaught(p, dex) + '/' + wildOf(p).length)
  return { text: [placeLine(dex), 'Kanto, a place for each day of work:', ...lines].join('\n') }
}
