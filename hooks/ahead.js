// Who waits where along the journey: the people of the errands and the story's beats still to
// meet, for the Bag's lines, the Today line, and the marks on the map. Each tells
// where and in how many days of work, as the places come one a day of work.

import { hasKey } from './keyitems.js'
import { onLegendTrail } from './play/legends.js'
import { canMeet, ERRANDS, errandsToTell, errandToMeet } from './errands.js'
import { pinkAt, PROTECTED, sailing } from './orange.js'
import { festivalOn, groveOn } from './islandlife.js'
import { daysBetween, daysTo, journeyRegion, placeWords, realPlaceIndex, regionPlaces, ROUTES, tripIndex, visitNow, whenWords, wildOf } from './routes.js'
import { isCaught } from './dex.js'
import { andList, displayName } from './names.js'
import { S } from './state.js'
import { beatOpen, beatsAhead, SIDES, storyOn } from './story.js'
import { isOpen } from './trainerlevel.js'
import { rushPlaces } from './gates.js'
import { itemName, t } from './i18n.js'
import { dayKey } from './dates.js'
import { rodNow } from './fishing.js'

// Who waits at a place, by its name: someone met there and still at it, or someone to meet
// there now, the Lab only once met, as the fossils it waits for are the bag's
export const waitingAt = (name) => errandsToTell(S.errands).find((key) => ERRANDS[key].at === name) ?? errandToMeet(S.errands, name, isOpen, {})

// The errands still to meet, each as where and when: today, in so many days of work, or after
// the badge it waits for. Nobody is named, so who stays a surprise. The Lab is one of them
// while fossils wait in the bag.
export function errandsAhead(bag) {
  const today = realPlaceIndex()
  if (today < 0) return []
  const ahead = Object.keys(ERRANDS).flatMap((key) => {
    const errand = ERRANDS[key]
    if (!canMeet(S.errands, key, isOpen, bag)) return []
    const where = t('💬 Someone waits at {place}, ', { place: placeWords(errand.at) })
    if (errand.after && !errand.after(S.errands)) return errand.waits ? [{ days: ROUTES.length, line: where + t(errand.waits) }] : []
    const days = rushPlaces().includes(errand.at) ? 0 : daysTo(errand.at, today)
    return [{ days, line: where + whenWords(days, errand.at) }]
  })
  return ahead.toSorted((a, b) => a.days - b.days).map((a) => a.line)
}

// The story's beats still to meet, your rival's and Team Rocket's next
const storyNext = () => (storyOn() ? beatsAhead(S.story, S.storyBeats, Object.keys(S.gyms).length) : [])
export const sideWords = (beat) => SIDES[beat.kind].icon + ' ' + t(SIDES[beat.kind].who)

// The story's lines for the Bag: a beat begun, lost, or missed at its place, which comes
// wherever you are, then the next ones, where and when
export function storyAhead() {
  const today = realPlaceIndex()
  if (today < 0 || !storyOn()) return []
  const after = S.storyBeats
    .filter((beat) => S.story.beats[beat.key] && beatOpen(S.story, beat, Object.keys(S.gyms).length))
    .map((beat) => t(S.story.beats[beat.key].lost === dayKey(S.nowMs) ? '{side} {is} looking for you, from your next day of work' : '{side} {is} looking for you, any encounter now', { side: sideWords(beat), is: SIDES[beat.kind].is }))
  const ahead = storyNext()
    .map((beat) => ({ days: rushPlaces().includes(beat.at) ? 0 : daysTo(beat.at, today), beat }))
    .toSorted((a, b) => a.days - b.days)
    .map(({ days, beat }) => t(SIDES[beat.kind].waits ? '{side} waits at {place}, {when}' : '{side} was seen at {place}, {when}', { side: sideWords(beat), place: placeWords(beat.at), when: whenWords(days, beat.at) }))
  return [...after, ...ahead]
}

// A beat of the story to meet at a place, by its name, or null
const storyAt = (name) => storyNext().find((beat) => beat.at === name) ?? null

// Whether anyone waits at a place, by its name, for the map
export const someoneAt = (name) => Boolean(waitingAt(name) || storyAt(name))

// Who waits at a place, hinted at, never named, for its card
const FAMILIAR = 'A familiar face waits here.'
const HINTS = { errand: 'Someone here could use a hand.', rival: FAMILIAR, silver: FAMILIAR, rocket: 'Something shady is going on here.', kimono: 'Graceful dancers wait here.', ghost: 'Something stirs here in the dark.', crystal: 'Something glitters among the rocks here.' }

// When the journey comes to a place of a region, by its index, as its card's note: none with no
// journey, nor for the region the journey isn't in, which a trip or a move back reaches
function journeyWhen(i, region) {
  const journey = realPlaceIndex()
  if (journey === -1 || region !== journeyRegion()) return []
  const days = daysBetween(journey, i, region)
  if (days === Infinity) return [farWords(regionPlaces(region)[i])]
  return [days === 0 ? t('The journey is here today.') : days === 1 ? t('The journey comes here the next day of work.') : t('The journey comes here in {n} days of work.', { n: days })]
}

// Why the journey doesn't reach a place by a count of days: Mt. Silver till you are Johto's
// Champion, an island behind a trial still to win or sailed once already, or a Kanto place while
// you sail the Orange Islands
function farWords(place) {
  if (place.orange) return sailing() && !S.orange.arrived.includes(place.name) ? t('The journey comes here once the trials before it are won.') : t('The journey sailed here once; a trip takes you back.')
  return sailing() ? t('The journey comes here after the Orange Islands.') : t("The journey comes here once you are Johto's Champion.")
}

// A place under the map's fog, as its card shows it: no name nor mons, only when the journey
// comes there
export const foggedDetails = (i, region = 'kanto') => ({ title: '???', caught: t('Under fog: not worked at yet.'), missing: t('Work a day there to see what lives there.'), complete: false, notes: journeyWhen(i, region) })

// A place's details, by its index, as its card under the map shows them: its title, its mons
// caught and those missing, seen ones named and the rest ???, whether none is, and notes: when the journey comes
// there, and a hint of who waits there
export function placeDetails(i, dex, region = 'kanto') {
  const place = regionPlaces(region)[i]
  const mons = wildOf(place)
  const caught = mons.filter((key) => isCaught(dex[key]))
  const missing = mons.filter((key) => !isCaught(dex[key])).map((key) => (dex[key]?.seen ? displayName(key) : '???'))
  const beat = storyAt(place.name)
  const hint = waitingAt(place.name) ? HINTS.errand : beat ? HINTS[beat.kind] : null
  return {
    title: t('{place} · {caught}/{total} caught', { place: place.icon + ' ' + place.name, caught: caught.length, total: mons.length }),
    caught: caught.length > 0 ? t('Caught: {mons}', { mons: caught.map(displayName).join(', ') }) : t('Caught: none yet'),
    missing: missing.length > 0 ? t('Missing: {mons}', { mons: missing.join(', ') }) : t('Every mon of it caught ✓'),
    complete: missing.length === 0,
    notes: [...journeyWhen(i, region), ...(hint ? [t(hint)] : []), ...islandNote(place), ...legendNote(place.legend, dex)],
  }
}

// What an island has of its own, while it lasts: Pinkan's pink mons protected, the grove's Snorlax, and
// the festival
const islandNote = (place) => [
  ...(pinkAt(place) ? [t(PROTECTED)] : []),
  ...(groveOn(place) && S.orange.snorlax.met === null ? [t('A Snorlax is eating the grove bare in its sleep.')] : []),
  ...(festivalOn(place) ? [t('The festival of the three spheres waits for you.')] : []),
]

// The Legend Radar's word on a place's card of the legend living there, once its place is known,
// named once met
function legendNote(mon, dex) {
  if (!mon || !hasKey('radar') || !onLegendTrail(dex, mon)) return []
  if (isCaught(dex[mon])) return [t('{mon} lives here, caught ✓', { mon: displayName(mon) })]
  return [dex[mon] && typeof dex[mon] === 'object' ? t('{mon} lives here', { mon: displayName(mon) }) : t('Something legendary lives here')]
}

// Who is here, at the journey's own place by its name, as words for the Today line
function hereWords(name) {
  const waiting = waitingAt(name)
  const beat = storyAt(name)
  return (waiting ? t(' 💬 {who} is here.', { who: t(ERRANDS[waiting].who) }) : '') + (beat ? t(' {side} {is} here.', { side: sideWords(beat), is: SIDES[beat.kind].is }) : '')
}

// Today's place and its mons not caught yet, like "Today: Viridian Forest. Not caught here
// yet: Kakuna and Pikachu.", the day's trip's while on one
export function placeLine(dex) {
  const place = visitNow()
  if (!place) return t('Your journey starts at {place} with your next turn of work.', { place: regionPlaces()[0].name })
  const passed = (key) => !place.pass?.includes(key) || hasKey('safari')
  const left = wildOf(place).filter((key) => !isCaught(dex[key]) && passed(key))
  const rod = place.fishing ? ', 🎣 ' + itemName(rodNow().name) : ''
  const shut = wildOf(place).some((key) => !isCaught(dex[key]) && !passed(key)) ? t(' The Safari Pass brings more.') : ''
  // Who is here, at the journey's own place or the trip's, not one tried in debug
  const trip = tripIndex() !== null && S.placeTried === null
  const met = S.placeTried === null ? hereWords(place.name) : ''
  const here = place.icon + ' ' + place.name + rod
  return (trip ? t('✈ On a trip to {place}. ', { place: here }) : t('Today: {place}. ', { place: here })) + (pinkAt(place) ? t(PROTECTED) : left.length > 0 ? t('Not caught here yet: {mons}.', { mons: andList(left.map(displayName)) }) : t('Every mon of it caught ✓')) + shut + met
}
