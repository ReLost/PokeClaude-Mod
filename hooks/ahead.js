// Who waits where along the journey: the people of the errands and the story's beats still to
// meet, for the Bag's lines, the Today line's "is here", and the marks on the map. Each tells
// where and in how many days of work, as the places come one a day of work.

import { canMeet, ERRANDS, errandsToTell, errandToMeet } from './errands.js'
import { dayKey } from './journal.js'
import { daysTo, placeWords, realPlaceIndex, ROUTES, whenWords, wildOf } from './routes.js'
import { isCaught } from './dex.js'
import { displayName } from './names.js'
import { S } from './state.js'
import { beatOpen, beatsAhead, SIDES, storyOn } from './story.js'
import { isOpen } from './trainerlevel.js'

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
    const where = '💬 Someone waits at ' + placeWords(errand.at) + ', '
    if (errand.after && !errand.after(S.errands)) return errand.waits ? [{ days: ROUTES.length, line: where + errand.waits }] : []
    const days = daysTo(errand.at, today)
    return [{ days, line: where + whenWords(days, errand.at) }]
  })
  return ahead.toSorted((a, b) => a.days - b.days).map((a) => a.line)
}

// The story's beats still to meet, your rival's and Team Rocket's next
const storyNext = () => (storyOn() ? beatsAhead(S.story, S.storyBeats, Object.keys(S.gyms).length) : [])
export const sideWords = (beat) => SIDES[beat.kind].icon + ' ' + SIDES[beat.kind].who

// The story's lines for the Bag: a beat begun, lost, or missed at its place, which comes
// wherever you are, then the next ones, where and when
export function storyAhead() {
  const today = realPlaceIndex()
  if (today < 0 || !storyOn()) return []
  const after = S.storyBeats
    .filter((beat) => S.story.beats[beat.key] && beatOpen(S.story, beat, Object.keys(S.gyms).length))
    .map((beat) => sideWords(beat) + ' ' + SIDES[beat.kind].is + ' looking for you' + (S.story.beats[beat.key].lost === dayKey(S.nowMs) ? ', from your next day of work' : ', any encounter now'))
  const ahead = storyNext()
    .map((beat) => ({ days: daysTo(beat.at, today), beat }))
    .toSorted((a, b) => a.days - b.days)
    .map(({ days, beat }) => sideWords(beat) + (beat.kind === 'rival' ? ' waits at ' : ' was seen at ') + placeWords(beat.at) + ', ' + whenWords(days, beat.at))
  return [...after, ...ahead]
}

// A beat of the story to meet at a place, by its name, or null
const storyAt = (name) => storyNext().find((beat) => beat.at === name) ?? null

// Whether anyone waits at a place, by its name, for the map
export const someoneAt = (name) => Boolean(waitingAt(name) || storyAt(name))

// Who waits at a place, hinted at, never named, for its card
const HINTS = { errand: 'Someone here could use a hand.', rival: 'A familiar face waits here.', rocket: 'Something shady is going on here.' }

// A place's details, by its index, as its card under the map shows them: its title, its mons
// caught and those missing, seen ones named and the rest ???, whether none is, and notes: when the journey comes
// there, and a hint of who waits there
export function placeDetails(i, dex) {
  const place = ROUTES[i]
  const mons = wildOf(place)
  const caught = mons.filter((key) => isCaught(dex[key]))
  const missing = mons.filter((key) => !isCaught(dex[key])).map((key) => (dex[key]?.seen ? displayName(key) : '???'))
  const journey = realPlaceIndex()
  const days = journey === -1 ? null : (i - journey + ROUTES.length) % ROUTES.length
  const when = days === null ? [] : [days === 0 ? 'The journey is here today.' : days === 1 ? 'The journey comes here the next day of work.' : 'The journey comes here in ' + days + ' days of work.']
  const beat = storyAt(place.name)
  const hint = waitingAt(place.name) ? HINTS.errand : beat ? HINTS[beat.kind] : null
  return {
    title: place.icon + ' ' + place.name + ' · ' + caught.length + '/' + mons.length + ' caught',
    caught: caught.length > 0 ? 'Caught: ' + caught.map(displayName).join(', ') : 'Caught: none yet',
    missing: missing.length > 0 ? 'Missing: ' + missing.join(', ') : 'Every mon of it caught ✓',
    complete: missing.length === 0,
    notes: [...when, ...(hint ? [hint] : [])],
  }
}

// Who is here, at the journey's own place by its name, as words for the Today line
export function hereWords(name) {
  const waiting = waitingAt(name)
  const beat = storyAt(name)
  return (waiting ? ' 💬 ' + ERRANDS[waiting].who + ' is here.' : '') + (beat ? ' ' + sideWords(beat) + ' ' + SIDES[beat.kind].is + ' here.' : '')
}
