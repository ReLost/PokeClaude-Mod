// What the mod does for you, each turned on and off by /pokemon auto<name> and kept in the
// store under autoKey(name). One never set follows the mode: on in Cozy mode, off in the others.

import { S } from './state.js'

export const AUTOS = ['catch', 'hatch', 'open', 'feed', 'pet']
export const autoKey = (name) => 'auto' + name[0].toUpperCase() + name.slice(1)
export const isAuto = (name) => S.autos[name] ?? S.cozy
// How high an auto fills a meter, so the rest is yours to give
export const AUTO_UP_TO = 50
