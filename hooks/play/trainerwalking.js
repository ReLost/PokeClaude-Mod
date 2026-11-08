// The trainer's walks onto the strip: the first turn of a morning, and of an evening, calls
// one, once a day each, saved under trainerWalks so no other session walks it again; a badge won
// calls a high five, and a legend caught a wave. Called walks wait their turn for a clear strip,
// a high five or a wave ahead of the day's walk, and each goes stale when its moment has passed:
// the day's walk once its hours are over, a high five or a wave after SCENE_WAIT_MS. A walk ends
// as the trainer walks back out. Through a battle with a trainer you stand beside the mon
// cheering, leaving as it ends, or turning it into a high five when it wins a badge. A walk
// comes only while the band has the rows for you without shrinking, and a friend's partner or a
// wild mon coming sends you off. Focus and the welcome keep them all away.

import { dayKey } from '../journal.js'
import { S } from '../state.js'
import { isDown } from '../status.js'
import { focusOn } from '../focus.js'
import { STAYS, walkAt, walkDone, walkInTicksOf, walkKindAt, WALKS, walkWidth } from '../trainerwalk.js'
import { homeX, walkFits } from '../layout.js'
import { SPRITES } from '../frames.js'

// The mons whose catch you wave at
const LEGENDS = ['articuno', 'zapdos', 'moltres', 'mewtwo', 'mew']
// How long a high five or a wave waits for the strip before its moment has passed
export const SCENE_WAIT_MS = 2 * 60 * 1000

// No walks while focus is on, before a look is made, or while the welcome is under way
const width = () => walkWidth()
const walksOff = () => !S.look || focusOn() || S.choosing

// A call still worth walking for: the day's walk within its hours, a scene within its wait
const fresh = (call) => (Object.hasOwn(WALKS, call.kind) ? walkKindAt(S.nowMs) === call.kind : S.nowMs - call.at < SCENE_WAIT_MS)
const isCalled = (kind) => S.trainerCalls.some((call) => call.kind === kind)

// A walk the hour calls for and today hasn't had yet, saved as had and waiting for the strip;
// the days had kept here too, so a turn after today's walk reads nothing. One call at a time,
// so two turns starting together call it once.
let calling = false
export async function callTrainerWalk($) {
  const kind = walkKindAt(S.nowMs)
  const today = dayKey(S.nowMs)
  // Claimed only where it can be shown: a session whose band lacks the rows, or the room beside
  // the mon, leaves it to the others
  if (calling || !kind || walksOff() || !walkFits() || stopBySide() === null || isCalled(kind) || S.trainerWalk?.kind === kind || S.walksHad?.[kind] === today) return
  calling = true
  try {
    await callWalk($, kind, today)
  } finally {
    calling = false
  }
}
async function callWalk($, kind, today) {
  const saved = await $.store.get('trainerWalks')
  const had = saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {}
  S.walksHad = had
  if (had[kind] === today) return
  S.walksHad = { ...had, [kind]: today }
  await $.store.set('trainerWalks', S.walksHad)
  S.trainerCalls = [...S.trainerCalls, { kind, at: S.nowMs }]
}

// The ticks the walk has stood beside the mon, none while it still walks in, and the ticks it
// stays for, its own or its kind's
const stood = (walk) => Math.max(0, S.tick - walk.start - walkInTicksOf(walk))
const stayOf = (walk) => walk.stay ?? STAYS[walk.kind]
const walkingOut = (walk) => stood(walk) >= stayOf(walk)

// A high five called for a badge won, or a wave for a legend caught, ahead of a day's walk
// still waiting, which keeps its turn after it. A badge won while you still stand cheering turns
// the cheer into the high five, there already; once walking out, the high five comes after.
export function callTrainerScene(kind) {
  if (walksOff()) return
  const walk = S.trainerWalk
  if (kind === 'highfive' && walk?.kind === 'cheer' && !walkingOut(walk)) {
    S.trainerWalk = { ...walk, kind: 'highfive', stay: stood(walk) + STAYS.highfive, hopped: false }
    return
  }
  if (isCalled(kind)) return
  const days = S.trainerCalls.filter((call) => Object.hasOwn(WALKS, call.kind))
  S.trainerCalls = [...S.trainerCalls.filter((call) => !days.includes(call)), { kind, at: S.nowMs }, ...days]
}
export const callForCatch = (species) => LEGENDS.includes(species) && callTrainerScene('wave')

// A battle with a trainer under way, as the gyms, the Plateau, and the story fight them
const trainerBattle = () => Boolean(S.wild?.gym) && S.wild.phase !== 'fleeing'

// Where the trainer stands, a gap from the mon, on the side with room, or null with room on
// neither, as a narrow strip leaves. Through a battle with a trainer the foe takes the mon's
// left, so you stand half behind the mon, showing past its right: your side of the strip.
const GAP = 3
function stopBySide() {
  if (trainerBattle()) return behindMon()
  const left = S.x - width() - GAP
  if (left >= 1) return left
  const right = S.x + (SPRITES[S.mon]?.width ?? 0) + GAP
  return right + width() <= S.columns ? right : null
}

// Half behind the mon at its home, where it fights, past its right edge as far as the strip
// allows, or null where that would leave you wholly behind it
function behindMon() {
  const home = homeX()
  const stop = Math.min(home + (SPRITES[S.mon]?.width ?? 0) - Math.ceil(width() / 2), S.columns - width())
  return stop > home ? stop : null
}

// The walk sent off now, walking back out from where it stands, or on as it was when it's
// walking out already
const sentOff = (walk) => (walkingOut(walk) ? walk : { ...walk, stay: stood(walk) })

// The called walk started once nothing else is on the strip, a walk done ended, a cheer started
// as a battle with a trainer does and sent off as it ends, the mon hopping as a high five lands,
// and a walk sent off as a friend's partner or a wild mon comes, or dropped as the band loses
// the rows for it; calls gone stale are let go
export function stepTrainerWalk() {
  const walk = S.trainerWalk
  if (walk && (walkDone(walk, S.tick) || !walkFits())) S.trainerWalk = null
  else if (walk?.kind === 'cheer' && !trainerBattle()) S.trainerWalk = sentOff(walk)
  else if (walk && walk.kind !== 'cheer' && (S.visitor || (S.wild && !S.wild.gym))) S.trainerWalk = sentOff(walk)
  else if (walk?.kind === 'highfive' && !walk.hopped && walkAt(walk, S.tick)?.staying) {
    S.hopStart = S.tick
    S.trainerWalk = { ...walk, hopped: true }
  }
  if (!S.trainerCalls.every(fresh)) S.trainerCalls = S.trainerCalls.filter(fresh)
  if (S.trainerWalk || walksOff() || !walkFits()) return
  const stop = stopBySide()
  if (stop === null) return
  if (trainerBattle()) {
    S.trainerWalk = { kind: 'cheer', start: S.tick, stop }
    return
  }
  const [call, ...waiting] = S.trainerCalls
  if (!call || S.visitor || S.wild || S.attack || S.evolving || isDown()) return
  S.trainerWalk = { kind: call.kind, start: S.tick, stop }
  S.trainerCalls = waiting
}
