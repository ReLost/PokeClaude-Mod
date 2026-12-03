// The map as the Pokédex and the Map tab show it: the region picked over it, which once you set
// off for Johto can be either, the one you are in at first

import { mapSvg } from '../map-art.js'
import { someoneAt } from '../ahead.js'
import { departed } from '../johto.js'
import { isRegion, journeyRegion, nextPlaceIndex, reachable, realPlaceIndex, tripIndex, tripRegion, visitIndex, visitRegion } from '../routes.js'
import { S } from '../state.js'
import { radarMarks } from './legends.js'

export const mapRegion = () => (departed() && isRegion(S.mapRegion) ? S.mapRegion : visitRegion())

// The place clicked on the map shown, as travelPick keeps it with its region, or null for none
// or one clicked on the other region's
const clickedHere = () => (S.travelPick?.region === mapRegion() ? S.travelPick.index : null)
// The place whose card shows under the map: the one clicked, else the day's trip's or the
// journey's where the map shows them, or -1
export const mapPick = () => clickedHere() ?? (mapRegion() === tripRegion() ? tripIndex() : null) ?? (mapRegion() === journeyRegion() ? realPlaceIndex() : -1)

// A place of the region shown out of the map's fog: today's, or one a trip reaches
export const placeClear = (i) => (i === visitIndex() && mapRegion() === visitRegion()) || reachable(mapRegion(), i)

// The region's map: today's place and the next day's where the journey and the trip are, who
// waits along Kanto's story and errands, and its legends on the radar
export function regionMap(dex) {
  const region = mapRegion()
  const here = region === visitRegion()
  const kanto = region === 'kanto'
  return mapSvg(dex, {
    region,
    today: here ? visitIndex() : -1,
    next: region === journeyRegion() ? nextPlaceIndex() : -1,
    waiting: kanto ? someoneAt : () => false,
    picked: clickedHere() ?? (here ? visitIndex() : -1),
    known: (i) => reachable(region, i),
    legends: kanto ? radarMarks(dex) : () => null,
    exit: departed(),
  })
}
