// Where each of the pane's buttons stands, as Settings' Buttons section sets it: on the top row with
// its name, in the bottom corner as its icon, or, for one of OFFABLE, nowhere, and in what order
// along them. Saved under buttonPlaces as { key: place } and buttonOrder as the keys in order, a key
// not saved, as a button newer than the order, standing where it starts, as your room first. The top row shows
// TOP_MOST of those placed there at most, the rest going to the corner.

import { S } from './state.js'
import { BUTTON_ORDER_KEY, BUTTON_PLACES_KEY } from './storekeys.js'

export const TOP_MOST = 10
// Every button by its key, where it starts, in the order the top row and the corner start with
export const BUTTON_PLACES = [
  ['room', 'corner'],
  ['dex', 'top'], ['box', 'top'], ['party', 'top'], ['bag', 'top'], ['garden', 'corner'], ['gyms', 'top'], ['journal', 'top'], ['friends', 'corner'], ['card', 'top'], ['settings', 'top'],
  ['ranch', 'corner'], ['lab', 'corner'], ['elm', 'corner'], ['phone', 'corner'], ['photo', 'corner'], ['focus', 'corner'],
]
const KEYS = BUTTON_PLACES.map(([key]) => key)
// Those that may stand nowhere: the Ranch, which the Box opens too, the Lab, which the Pokédex
// does, Friends, the photo, which /pokemon photo takes too, and your room, which /pokemon room opens
export const OFFABLE = ['ranch', 'lab', 'room', 'friends', 'photo']

// The places as saved, each one this version knows of and may have, else where it starts
export function buttonPlacesOf(saved) {
  const s = saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {}
  const fits = (key, place) => place === 'top' || place === 'corner' || (place === 'off' && OFFABLE.includes(key))
  return Object.fromEntries(BUTTON_PLACES.map(([key, start]) => [key, Object.hasOwn(s, key) && fits(key, s[key]) ? s[key] : start]))
}
// The order as saved, each key this version knows of once, and each not saved at the place it
// starts at, as a button newer than the order is
export function buttonOrderOf(saved) {
  const kept = Array.isArray(saved) ? saved.filter((key, i) => KEYS.includes(key) && saved.indexOf(key) === i) : []
  return KEYS.filter((key) => !kept.includes(key)).reduce((order, key) => order.toSpliced(Math.min(KEYS.indexOf(key), order.length), 0, key), kept)
}
export const placeOf = (key) => (S.buttonPlaces ?? buttonPlacesOf(null))[key]
export const buttonOrder = () => S.buttonOrder ?? buttonOrderOf(null)

// The places and the order as the store holds them now
export async function readButtons($) {
  const [places, order] = await Promise.all([$.store.get(BUTTON_PLACES_KEY), $.store.get(BUTTON_ORDER_KEY)])
  return { places: buttonPlacesOf(places), order: buttonOrderOf(order) }
}
// One change to the places and the order, made over what the store holds now, one after another so
// two quick ones don't both read them before either is saved
let saving = Promise.resolve()
function saveButtons($, change) {
  saving = saving.catch(() => {}).then(async () => {
    const { places, order } = change(await readButtons($))
    S.buttonPlaces = places
    S.buttonOrder = order
    await $.store.set(BUTTON_PLACES_KEY, places)
    await $.store.set(BUTTON_ORDER_KEY, order)
  })
  return saving
}
// One button moved to another place, last in its order there
export async function setPlace($, key, place) {
  return saveButtons($, ({ places, order }) => ({ places: buttonPlacesOf({ ...places, [key]: place }), order: [...order.filter((k) => k !== key), key] }))
}
// Two buttons trading places in the order, the first coming before the second, those of them
// standing in the corner while saved on the top row, as the top row had no room, saved in the
// corner, so the trade moves none onto the top row; the first before already, nothing moves
export async function swapButtons($, [key, other], cornered) {
  return saveButtons($, ({ places, order }) => (order.indexOf(key) < order.indexOf(other) ? { places, order } : { places: buttonPlacesOf({ ...places, ...Object.fromEntries(cornered.map((k) => [k, 'corner'])) }), order: order.map((k) => (k === key ? other : k === other ? key : k)) }))
}
