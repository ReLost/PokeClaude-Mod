// Professor Oak's word the day before the journey reaches a legendary mon's place, apart from
// play/legends.js so the panes, which import that, don't import the guide

import { journeyRegion, nextPlaceIndex, routeFor, ROUTES } from '../routes.js'
import { displayName } from '../names.js'
import { S } from '../state.js'
import { awaits, noteLegendTrail, placeOf } from './legends.js'
import { oakTells } from './guide.js'
import { t } from '../i18n.js'

// Professor Oak's word the day before the journey reaches a legend's place, once that day: the
// legend named once it was seen, something legendary before
export const LEGEND_AHEAD = 'legend-ahead:'
export async function hintLegendAhead($, dex) {
  if (S.cozy || !S.route || journeyRegion() !== 'kanto') return
  const mon = ROUTES[nextPlaceIndex()]?.legend
  // Tomorrow's step counts the rest down once more: while it won't be over by then, nothing to tell
  if (!mon || !awaits(mon, dex) || S.legendRest > 1) return
  // Today's day of the journey, as a session loading before the day's first turn has it too
  const today = routeFor(S.route, S.nowMs).day
  if ((await $.store.get('legendHinted')) === today) return
  await $.store.set('legendHinted', today)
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
