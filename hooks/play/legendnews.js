// Professor Oak's word the day before the journey reaches a legendary mon's place, apart from
// play/legends.js so the panes, which import that, don't import the guide

import { journeyOf, journeyRegion, nextPlaceIndex, regionPlaces, routeFor } from '../routes.js'
import { displayName } from '../names.js'
import { S } from '../state.js'
import { awaits, noteLegendTrail, placeOf } from './legends.js'
import { oakTells } from './guide.js'
import { t } from '../i18n.js'
import { LEGEND_HINTED_KEY } from '../storekeys.js'

// Professor Oak's word the day before the journey reaches a legend's place, once that day: the
// legend named once it was seen, something legendary before
export const LEGEND_AHEAD = 'legend-ahead:'
export async function hintLegendAhead($, dex) {
  const region = journeyRegion()
  const { route } = journeyOf(region)
  if (S.cozy || !route) return
  const mon = regionPlaces(region)[nextPlaceIndex()]?.legend
  // Tomorrow's step counts the rest down once more: while it won't be over by then, nothing to tell
  if (!mon || !awaits(mon, dex) || S.legendRest > 1) return
  // Today's day of the journey, as a session loading before the day's first turn has it too
  const today = routeFor(route, S.nowMs, region).day
  if ((await $.store.get(LEGEND_HINTED_KEY)) === today) return
  await $.store.set(LEGEND_HINTED_KEY, today)
  await oakTells($, LEGEND_AHEAD + mon)
  await noteLegendTrail($, mon)
}
export function legendAheadOf(news) {
  const mon = news.slice(LEGEND_AHEAD.length)
  const place = placeOf(mon)
  if (!place) return null
  const where = place.icon + ' ' + place.name
  const says = S.legendDex.seen.includes(mon)
    ? t('Tomorrow the journey comes to {place}, where {mon} was seen. Keep working there, and it may come!', { place: where, mon: displayName(mon) })
    : t('Tomorrow the journey comes to {place}. They say something legendary lives there…', { place: where })
  return { cozy: false, show: null, says }
}
