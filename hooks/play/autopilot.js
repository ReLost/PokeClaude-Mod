// The autos of autopilot.js in play: every AUTO_TICKS each one turned on does for you what
// its button or command would, a ball for a worn out foe, Hatch, Open, a berry for a hungry
// mon, and a pet for a lonely one, its buddies too, up to half a meter, or in Cozy mode up to
// a feed or a pet short of full; with the auto off, a hungry or lonely mon calls you over once
// instead

import { autoDue, autoUpTo, isAuto } from '../autopilot.js'
import { chainHoldsWild } from './chaining.js'
import { bringsBerry, canShowBuddy, visitNow } from '../buddy.js'
import { TICK_MS } from '../constants.js'
import { throwBall } from './battling.js'
import { NEEDY_BELOW, statNow } from '../meters.js'
import { S } from '../state.js'
import { isAsleep, isDown, isFainted } from '../status.js'
import { buddyCare } from './buddying.js'
import { hatchCommand, hatchStale } from './hatching.js'
import { berryBrought, feedMon, petMon } from './pokemon.js'
import { openCommand } from './presents.js'
import { nameOf } from '../records.js'
import { toast } from './toasts.js'
import { logOnce } from './errors.js'
import { bySurface, inTerminal, onDesktop } from '../surface.js'
import { t } from '../i18n.js'
import { NEEDS_WARNED_KEY } from '../storekeys.js'

export const AUTO_TICKS = 2000 / TICK_MS

// A step still awaiting, as a hatch fetching its mon's picture can, keeps the next one out
let stepping = false

export async function stepAuto($) {
  if (stepping || S.choosing || S.evolving) return
  stepping = true
  try {
    // A plain wild mon of another species than a shiny chain's is left be, so the chain goes on
    if (isAuto('catch') && S.wild?.phase === 'battle' && S.wild.hp === 0 && !S.wild.asleep && !S.wild.trainer && !S.wild.ghost && !chainHoldsWild(S.wild)) {
      throwBall($)
      // Its catch, made out of your sight, is told as you come back
      if (S.wild?.phase === 'throw') S.wild = { ...S.wild, autoThrown: true }
    }
    if (isAuto('hatch') && S.egg?.ready && (!S.egg.hatching || hatchStale(S.egg)) && !S.hatching) await hatchCommand($)
    if (isAuto('open') && S.presents.length > 0 && !S.opening && !S.opened) await openCommand($)
    if (S.needsOn) await tendNeeds($)
    if (S.needsOn) await warnNeeds($).catch((err) => logOnce($, err))
  } finally {
    stepping = false
  }
}

// A plain berry for a hungry mon and a pet for a lonely one, once the last has filled its
// meter, each filling it no higher than autoUpTo, so the rest is yours to give
const needs = (name, key) => autoDue(statNow(name, key), key)
async function tendNeeds($) {
  // A gain on its way fills a meter in a moment, so it waits rather than give twice
  if (S.owed.length > 0 || S.paying > 0) return
  if (!isDown()) {
    // A buddy free to come over brings the berry, else it's tossed as ever
    if (isAuto('feed') && !S.food && !isAsleep() && needs(S.mon, 'food') && !bringsBerry()) {
      if (visitNow('feed')) await berryBrought($, autoUpTo('food'))
      else await feedMon($, autoUpTo('food'))
    }
    if (isAuto('pet') && S.pettingFills === null && S.tick >= S.petUntil && !isAsleep() && needs(S.mon, 'happiness')) await petMon($, autoUpTo('happiness'))
  }
  // A buddy over in the mon's strip is cared for once it's back
  for (const b of S.buddies.filter((b) => canShowBuddy(b) && !isFainted(b.name) && !b.play && !isAsleep())) {
    if (isAuto('feed') && !b.food && needs(b.name, 'food')) await buddyCare($, b, 'feed', autoUpTo('food'))
    if (isAuto('pet') && b.pettingFillsAt == null && needs(b.name, 'happiness')) await buddyCare($, b, 'pet', autoUpTo('happiness'))
  }
}

// A hungry or lonely mon on show whose auto is off calls you over once a dip, in a toast saying
// how to help it, and again only once that meter has come back up. The dips told are kept under
// needsWarned for every session, so a second session or the next one says nothing more of them.
// Never in Cozy mode, where no mon faints and the autos are on, nor while it's down or asleep,
// nor with help on its way, a berry, a pet, or what either fills still owed, nor in a session
// nobody sees, which would keep a dip told that no one heard of.
const NEED_AUTOS = { food: 'feed', happiness: 'pet' }
const needWords = (key) =>
  key === 'food'
    ? bySurface('{name} is hungry: the berry by its meters feeds it, and 🫐 Auto feed in Settings feeds it for you.', '{name} is hungry: /pokemon feed feeds it, and /pokemon autofeed feeds it for you.')
    : bySurface('{name} is lonely: a click on it pets it, and 💗 Auto pet in Settings pets it for you.', '{name} is lonely: /pokemon pet pets it, and /pokemon autopet pets it for you.')
const warnedOf = (saved) => (Array.isArray(saved) ? saved.filter((said) => typeof said === 'string') : [])
const helpComing = (key) => S.owed.length > 0 || S.paying > 0 || (key === 'food' ? Boolean(S.food) : S.pettingFills !== null)
const mayWarn = (key, auto) => !isAuto(auto) && !S.cozy && !isDown() && !isAsleep() && !helpComing(key)
// The dips told as last read, the store read again before any change to them
let warned = null
async function warnNeeds($) {
  if (!onDesktop() && !inTerminal()) return
  warned ??= warnedOf(await $.store.get(NEEDS_WARNED_KEY))
  for (const [key, auto] of Object.entries(NEED_AUTOS)) {
    const said = S.mon + ' ' + key
    const low = statNow(S.mon, key) < NEEDY_BELOW
    if (low === warned.includes(said) || (low && !mayWarn(key, auto))) continue
    warned = warnedOf(await $.store.get(NEEDS_WARNED_KEY))
    if (low === warned.includes(said)) continue
    warned = low ? [...warned, said] : warned.filter((w) => w !== said)
    await $.store.set(NEEDS_WARNED_KEY, warned)
    if (low) toast($, t(needWords(key), { name: nameOf(S.mon) }))
  }
}
