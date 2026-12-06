// The legendary mons around their places: a hidden pity after the journey's days at a legend's
// place it didn't come on, Professor Oak's word the day before the journey reaches one, and
// what the Legend Radar shows of them, on the map, in the Pokédex, and in the Today strip, more
// as you learn more: a rumor, then its place, then its name and every way it comes; Oak's word
// of them is in play/legendnews.js, kept apart as the panes import this. Johto's join Kanto's on
// the radar once you set off for it: Lugia and Ho-Oh at their places, and the beasts roaming, each
// followed from day to day once met.

import { ALL_LEGENDARY, isCaught, LEGENDARY } from '../dex.js'
import { departed } from '../johto.js'
import { hasKey, KEY_ITEMS } from '../keyitems.js'
import { JOHTO_ROUTES } from '../routes-johto.js'
import { daysTo, journeyDay, placeNow, realPlaceIndex, regionOfPlace, regionPlaces, routeFor, ROUTES, tripRegion, visitNow, visitRegion, wingMissing } from '../routes.js'
import { displayName } from '../names.js'
import { S } from '../state.js'
import { inMainStory, isWon } from '../story.js'
import { dayKey } from '../journal.js'
import { itemName, t } from '../i18n.js'
import { ROAMERS, roamersAt, roamersFree, roamPlace } from '../roaming.js'
import { LEGEND_LUCK_KEY, LEGEND_REST_KEY, LEGEND_TRAIL_KEY } from '../storekeys.js'

// In the Hall of Fame, Kanto's and Johto's, as play/league.js has it, read here as the panes import
// this and league.js imports the guide, which imports the panes
const isChampion = () => S.league.fame.length > 0
const isJohtoChampion = () => S.johtoLeague.fame.length > 0
// The legends the Legend Radar tells of: Kanto's, and once you set off, Johto's that live at a place
const JOHTO_PLACE_LEGENDS = JOHTO_ROUTES.filter((place) => place.legend).map((place) => place.legend)
export const radarLegends = () => [...LEGENDARY, ...(departed() ? [...JOHTO_PLACE_LEGENDS, ...ROAMERS] : [])]
// Whether the legends wake: once the journey has worked a day at a place one lives at, before which
// none comes the rain's, the heat's, or a focus session's way, Mew alone coming of its turns
export const legendsAwake = () => ROUTES.some((place, i) => place.legend && S.toured.has(i))
// After a legend comes, Mew too, the others rest LEGEND_REST_DAYS whole days of the journey, as
// saved under legendRest: the days left, and the journey's day last counted, so a day counts once
// however many sessions move on to it, no two legends coming close together
const LEGEND_REST_DAYS = 5
export const restOf = (saved) => (Number.isInteger(saved?.left) && saved.left > 0 ? saved.left : 0)
export const legendsFree = () => legendsAwake() && !(S.legendRest > 0)
export async function legendRestDay($, day) {
  const saved = await $.store.get(LEGEND_REST_KEY)
  const left = restOf(saved)
  S.legendRest = left
  if (left === 0 || saved.counted === day) return
  S.legendRest = left - 1
  await $.store.set(LEGEND_REST_KEY, { left: S.legendRest, counted: day })
}
// A legend come: one of a place starts its pity over, on the journey's day, and any, Mew too, rests
// the others, today's day of the journey counted already, as the first turn of a day comes at the
// day before's place
export async function legendCame($, wild) {
  if (wild.place) await noteLegendMet($, wild.key, journeyDay() ?? dayKey(S.nowMs))
  S.legendRest = LEGEND_REST_DAYS + 1
  await $.store.set(LEGEND_REST_KEY, { left: S.legendRest, counted: S.route ? routeFor(S.route, S.nowMs).day : dayKey(S.nowMs) })
}
// Whether a region's place legend comes on a trip there: once its story is won and its Hall of
// Fame reached, so a game played out can seek them; before, it comes at the journey's place alone
const storyDone = (region) => S.storyBeats.filter((beat) => (region === 'johto' ? beat.johto : inMainStory(beat))).every((beat) => isWon(S.story, beat.key))
export const legendsOnTrips = (region = 'kanto') => (region === 'johto' ? isJohtoChampion() : isChampion()) && storyDone(region)
// Where a place's legend comes: the journey's place, or the day's trip's once the story of the
// trip's region is won and its Hall of Fame reached, which takes every badge, so a game played out
// can seek them
export function legendPlace() {
  return legendsOnTrips(visitRegion()) ? visitNow() : placeNow()
}
// A legend's place, Kanto's or Johto's, and whether it still waits on the journey: Mewtwo once in
// the Hall of Fame, Johto's great birds once their wings are in the Bag
export const placeOf = (mon) => [...ROUTES, ...JOHTO_ROUTES].find((place) => place.legend === mon) ?? null
const heldOff = (mon) => (mon === 'mewtwo' && !isChampion()) || wingMissing(placeOf(mon))
export const awaits = (mon, dex) => !isCaught(dex?.[mon]) && !heldOff(mon)
const met = (dex, mon) => Boolean(dex?.[mon] && typeof dex[mon] === 'object')

// The legends whose place is known, as saved under legendTrail: the journey reached it, or Professor
// Oak told of it the day before; Mewtwo's only once it's there, after the Hall of Fame
export const trailOf = (saved) => (Array.isArray(saved) ? saved.filter((mon) => ALL_LEGENDARY.includes(mon)) : [])
export async function noteLegendTrail($, mon) {
  const trail = trailOf(await $.store.get(LEGEND_TRAIL_KEY))
  S.legendTrail = trail
  // A place with no legend, as most are, puts nothing on the trail
  if (!ALL_LEGENDARY.includes(mon) || !placeOf(mon) || trail.includes(mon) || (mon === 'mewtwo' && !isChampion())) return
  S.legendTrail = [...trail, mon]
  await $.store.set(LEGEND_TRAIL_KEY, S.legendTrail)
}
// The journey at a legend's place puts it on the trail
export function trailHere($) {
  return noteLegendTrail($, placeNow()?.legend)
}
// Whether a legend's place is known: on the trail, or the legend met there or anywhere
export const onLegendTrail = (dex, mon) => met(dex, mon) || S.legendTrail.includes(mon)

// The pity kept for each place legend, as saved under legendLuck: the journey's days at its place
// it didn't come on, the day it last came, and the last day counted, so no day counts twice
export function luckOf(saved) {
  const luck = {}
  for (const mon of ALL_LEGENDARY) {
    const entry = saved?.[mon]
    if (!entry || typeof entry !== 'object') continue
    luck[mon] = { misses: Number.isInteger(entry.misses) && entry.misses > 0 ? entry.misses : 0, met: typeof entry.met === 'string' ? entry.met : null, counted: typeof entry.counted === 'string' ? entry.counted : null }
  }
  return luck
}
export const missesOf = (luck, mon) => luck[mon]?.misses ?? 0

// A place legend come on a day: its pity starts over, and the day keeps it from counting as missed
export async function noteLegendMet($, mon, day) {
  const luck = luckOf(await $.store.get(LEGEND_LUCK_KEY))
  await $.store.set(LEGEND_LUCK_KEY, { ...luck, [mon]: { ...luck[mon], misses: 0, met: day } })
}

// The journey moving on from a day at a legend's place it didn't come on adds to its pity, once
// for that day, whichever session moves first, the route's region Kanto unless it says. A day the
// legends came on a trip elsewhere, rested after one came, or with the legend held back for the
// first round of Kanto or its wing, adds nothing, nor does a legend caught already.
export async function countLegendMiss($, route, dex, heldBack) {
  const mon = regionPlaces(route?.region ?? 'kanto')[route?.index]?.legend
  if (!mon || !awaits(mon, dex) || heldBack(mon) || S.legendRest > 0 || (legendsOnTrips(tripRegion()) && S.trip?.day === route.day)) return
  const luck = luckOf(await $.store.get(LEGEND_LUCK_KEY))
  const entry = luck[mon] ?? { misses: 0, met: null, counted: null }
  if (entry.counted === route.day || entry.met === route.day) return
  await $.store.set(LEGEND_LUCK_KEY, { ...luck, [mon]: { ...entry, misses: entry.misses + 1, counted: route.day } })
}

// The Legend Radar's mark of a region's place on the map: unseen, seen, or caught, or null where
// no legend lives or the radar isn't held; a beast met roaming there today ahead of the place's own
export function radarMarks(dex, region = 'kanto') {
  if (!hasKey('radar')) return () => null
  return (i) => {
    const mon = roamerMet(dex, regionPlaces(region)[i]) ?? regionPlaces(region)[i]?.legend
    if (!mon || !onLegendTrail(dex, mon)) return null
    return { mon, state: isCaught(dex?.[mon]) ? 'caught' : met(dex, mon) ? 'seen' : 'unseen' }
  }
}

// A beast met and still uncaught roaming at a place today, as the radar follows it, or undefined
const roamerMet = (dex, place) => (place ? roamersAt(place.name).find((mon) => met(dex, mon) && !isCaught(dex?.[mon])) : undefined)

// The Today strip's word while the place legends come at, the journey's or a trip's, is an uncaught
// legend's, or a beast roams there, the radar held, and none while the legends rest or one is held off
export function legendNear() {
  if (!hasKey('radar')) return null
  const place = legendPlace()
  // The place's own legend, or, caught or held off, a beast roaming there today
  const mon = [place?.legend, ...roamersAt(place?.name)].find((key) => key && !S.legendDex.caught.includes(key) && !heldOff(key))
  if (!mon || S.legendRest > 0) return null
  return S.legendDex.seen.includes(mon) ? t('{mon} is near', { mon: displayName(mon) }) : t('Something legendary is near')
}

// The Legend Radar's line for each legend, as much as is known: a rumor; its place's day on the
// journey once on the trail; its name, and the weather or the days it comes with too, once met;
// Mew, with no place, from a rumor to met, its turns told as many; Johto's great birds once their
// wings are in the Bag
export const LEGEND_ICONS = { zapdos: '⚡', articuno: '❄️', moltres: '🔥', mewtwo: '🔮', mew: '✨', lugia: '🌊', hooh: '🌈', raikou: '🌩️', entei: '🌋', suicune: '💧', celebi: '🍃' }
const EXTRA = {
  zapdos: 'or in the rain',
  articuno: 'or in the calm after deep focus',
  moltres: 'or in a heat wave',
  mewtwo: "or when it's the last one left",
}
function placeWhen(mon) {
  const place = placeOf(mon)
  const where = place.name
  if (mon === 'mewtwo' && !isChampion()) return t('{place} after the Hall of Fame', { place: where })
  if (wingMissing(place)) return t('{place}, once the {item} is yours', { place: where, item: itemName(KEY_ITEMS[place.wing].name) })
  const today = realPlaceIndex()
  if (today === -1) return where
  const days = daysTo(place.name, today)
  if (days === Infinity) return t(regionOfPlace(where) === 'johto' ? '{place} in Johto' : '{place} in Kanto', { place: where })
  return days === 0 ? t('{place} today', { place: where }) : days === 1 ? t('{place} the next day of work', { place: where }) : t('{place} in {n} days of work', { place: where, n: days })
}
const RUMOR_ICON = '❔'
// The rumors of their own: Mewtwo's hinting it waits on the Hall of Fame, and Mew's, with no place
// to find, hinting at patience
const RUMORS = { mewtwo: 'It shows itself only to the very best trainers', mew: 'They say it visits only the most persistent' }
// A beast's line, followed once met: asleep under the Burned Tower till woken, then roaming
function roamerRow(dex, mon) {
  if (!roamersFree()) return RUMOR_ICON + ' ??? · ' + t('Something legendary sleeps under the Burned Tower')
  if (!met(dex, mon)) return RUMOR_ICON + ' ??? · ' + t('Something legendary roams Johto')
  return LEGEND_ICONS[mon] + ' ' + displayName(mon) + ' · ' + t('seen') + ' · ' + t('roams Johto, today at {place}', { place: roamPlace(mon, dayKey(S.nowMs)).name })
}
export function legendRows(dex) {
  return radarLegends().map((mon) => {
    if (isCaught(dex?.[mon])) return LEGEND_ICONS[mon] + ' ' + displayName(mon) + ' · ' + t('caught ✓')
    if (ROAMERS.includes(mon)) return roamerRow(dex, mon)
    if (met(dex, mon)) return LEGEND_ICONS[mon] + ' ' + displayName(mon) + ' · ' + t('seen') + ' · ' + (mon === 'mew' ? t('comes once in a great many answered turns') : placeWhen(mon) + (EXTRA[mon] ? ', ' + t(EXTRA[mon]) : ''))
    if (onLegendTrail(dex, mon)) return LEGEND_ICONS[mon] + ' ??? · ' + placeWhen(mon)
    return RUMOR_ICON + ' ??? · ' + t(RUMORS[mon] ?? (LEGENDARY.includes(mon) ? 'Something legendary hides somewhere in Kanto' : 'Something legendary hides somewhere in Johto'))
  })
}
export const legendsCaught = (dex) => radarLegends().filter((mon) => isCaught(dex?.[mon])).length
