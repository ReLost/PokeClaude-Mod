// What the mod does for you, each turned on and off by /pokemon auto<name> and kept in the
// store under autoKey(name). One never set follows the mode: off in Trainer and Free mode, and
// on in Cozy mode, which keeps its own choices under COZY_AUTOS_KEY, so one made in another mode
// never reaches it, nor one made in it the others. Auto evolve is one of Cozy mode's too.

import { FEED_FOOD, NEEDY_BELOW, PET_HAPPINESS } from './meters.js'
import { S } from './state.js'
import { COZY_AUTOS_KEY } from './storekeys.js'

export const AUTOS = ['catch', 'hatch', 'open', 'feed', 'pet']
export const autoKey = (name) => 'auto' + name[0].toUpperCase() + name.slice(1)
export const isAuto = (name) => (S.cozy ? (S.cozyAutos[name] ?? true) : (S.autos[name] ?? false))
// Whether a mon evolves on its own at its level: on in Cozy mode unless turned off there, and
// in the others as saved under autoEvolve, off unless turned on
export const autoEvolves = () => (S.cozy ? (S.cozyAutos.evolve ?? true) : S.autoEvolve)
// Cozy mode's choices as saved, each true or false, any other value left out
export const cozyAutosOf = (saved) =>
  saved && typeof saved === 'object' && !Array.isArray(saved) ? Object.fromEntries([...AUTOS, 'evolve'].filter((name) => typeof saved[name] === 'boolean').map((name) => [name, saved[name]])) : {}

// An auto turned on or off, evolve among them: in Cozy mode as one of its own, over what another
// session saved there, and in the others under its own key
export async function saveAuto($, name, on) {
  if (S.cozy) {
    S.cozyAutos = { ...cozyAutosOf(await $.store.get(COZY_AUTOS_KEY)), [name]: on }
    await $.store.set(COZY_AUTOS_KEY, S.cozyAutos)
  } else if (name === 'evolve') {
    S.autoEvolve = on
    await $.store.set(autoKey(name), on)
  } else {
    S.autos[name] = on
    await $.store.set(autoKey(name), on)
  }
}

// How high an auto fills a meter, so the rest is yours to give: half of it, or in Cozy mode all
// but one feed's or one pet's worth, which you top it off with
// meters.js's amounts read as asked, never as this module loads, as meters.js may load after it
const AUTO_UP_TO = 50
const autoFill = (key) => (key === 'food' ? FEED_FOOD : PET_HAPPINESS)
export const autoUpTo = (key) => (S.cozy ? 100 - autoFill(key) : AUTO_UP_TO)
// Whether a meter at value is low enough for its auto: under NEEDY_BELOW, or in Cozy mode with
// room for a whole feed or pet under autoUpTo, so it fills by whole berries and pets
export const autoDue = (value, key) => (S.cozy ? value <= autoUpTo(key) - autoFill(key) : value < NEEDY_BELOW)
