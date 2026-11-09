// The autos of autopilot.js in play: every AUTO_TICKS each one turned on does for you what
// its button or command would, a ball for a worn out foe, Hatch, Open, a berry for a hungry
// mon, and a pet for a lonely one, its buddies too, up to half a meter

import { AUTO_UP_TO, isAuto } from '../autopilot.js'
import { bringsBerry, canShowBuddy, visitNow } from '../buddy.js'
import { TICK_MS } from '../constants.js'
import { throwBall } from './battling.js'
import { NEEDY_BELOW, statNow } from '../meters.js'
import { S } from '../state.js'
import { isAsleep, isDown, isFainted } from '../status.js'
import { buddyCare } from './buddying.js'
import { hatchCommand } from './hatching.js'
import { berryBrought, feedMon, petMon } from './pokemon.js'
import { openCommand } from './presents.js'

export const AUTO_TICKS = 2000 / TICK_MS

// A step still awaiting, as a hatch fetching its mon's picture can, keeps the next one out
let stepping = false

export async function stepAuto($) {
  if (stepping || S.choosing || S.evolving) return
  stepping = true
  try {
    if (isAuto('catch') && S.wild?.phase === 'battle' && S.wild.hp === 0 && !S.wild.asleep && !S.wild.gym && !S.wild.ghost) throwBall($)
    if (isAuto('hatch') && S.egg?.ready && !S.egg.hatching && !S.hatching) await hatchCommand($)
    if (isAuto('open') && S.presents.length > 0 && !S.opening && !S.opened) await openCommand($)
    if (S.needsOn) await tendNeeds($)
  } finally {
    stepping = false
  }
}

// A plain berry for a hungry mon and a pet for a lonely one, once the last has filled its
// meter, each filling it no higher than AUTO_UP_TO, so the rest is yours to give
const needs = (name, key) => statNow(name, key) < NEEDY_BELOW
async function tendNeeds($) {
  // A gain on its way fills a meter in a moment, so it waits rather than give twice
  if (S.owed.length > 0 || S.paying > 0) return
  if (!isDown()) {
    // A buddy free to come over brings the berry, else it's tossed as ever
    if (isAuto('feed') && !S.food && !isAsleep() && needs(S.mon, 'food') && !bringsBerry()) {
      if (visitNow('feed')) await berryBrought($, AUTO_UP_TO)
      else await feedMon($, AUTO_UP_TO)
    }
    if (isAuto('pet') && S.pettingFills === null && S.tick >= S.petUntil && needs(S.mon, 'happiness')) await petMon($, AUTO_UP_TO)
  }
  // A buddy over in the mon's strip is cared for once it's back
  for (const b of S.buddies.filter((b) => canShowBuddy(b) && !isFainted(b.name) && !b.play && !isAsleep())) {
    if (isAuto('feed') && !b.food && needs(b.name, 'food')) await buddyCare($, b, 'feed', AUTO_UP_TO)
    if (isAuto('pet') && b.pettingFillsAt == null && needs(b.name, 'happiness')) await buddyCare($, b, 'pet', AUTO_UP_TO)
  }
}
