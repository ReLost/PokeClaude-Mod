// The trainer's walks onto the strip: the first turn of a morning, and of an evening, calls
// one, and of an afternoon with the Bicycle on a ride, once a day each, saved under trainerWalks
// so no other session walks it again; a badge won calls a high five, a catch worth it a ball
// raised, a legend's with sparkles all around, a Trainer level a hop, a Fast Travel trip
// begun or ended a ride, a feed you start, now and then, the berry brought over to the mon or
// into the row of the buddy fed, and a bite on the line a fishing rod. Called walks wait their
// turn for a clear strip, a scene ahead of the day's walk, and each goes stale when its moment
// has passed: the day's walk once its hours are over, a rod once its bite is, a feed's berry
// at once, a scene after SCENE_WAIT_MS. A walk ends as the trainer walks back out, and a ride as
// it leaves the strip on the right. Through a battle with a trainer you stand beside the mon
// cheering, leaving as it ends, or turning it into a high five when it wins a badge, and
// through a bite you stand there fishing, leaving as it ends. A walk comes only while the band,
// or the buddy's row, has the rows for you without shrinking, and a friend's partner, a wild
// mon, or another trainer coming sends you off. Focus, the welcome, and Cozy mode, all mons and
// no trainer, keep them all away.

import { BERRY_SIZE } from '../art.js'
import { bringsBerry, buddyBerrySpan, buddyNamed, buddyRows } from '../buddy.js'
import { dayKey } from '../journal.js'
import { berrySpan, letGo } from '../motion.js'
import { S } from '../state.js'
import { isDown } from '../status.js'
import { focusOn } from '../focus.js'
import { inPast } from '../past-art.js'
import { DAY_WALKS, heldBerryTop, isRide, ROD_REACH, STAYS, WALK_GAP, walkAt, walkDone, walkInTicksOf, walkKindAt, WALKS, walkWidth } from '../trainerwalk.js'
import { bandRows, buddyWalkFits, foeName, homeX, walkFits, wildAt } from '../layout.js'
import { idleBox } from '../sprites.js'
import { isAtBuddy, isOnStage } from '../wild.js'
import { SPRITES } from '../frames.js'
import { ballNamed, KEY_ITEMS } from '../keyitems.js'
import { tierOf } from '../dex.js'
import { TRAINER_WALKS_KEY } from '../storekeys.js'

// The mons whose ball you raise with sparkles all around
const LEGENDS = ['articuno', 'zapdos', 'moltres', 'mewtwo', 'mew']
// How long a scene, as a high five, waits for the strip before its moment has passed
export const SCENE_WAIT_MS = 2 * 60 * 1000

// No walks while focus is on, before a look is made, while the welcome is under way, or in
// Cozy mode, whose strip is the mons' alone
const width = () => walkWidth()
const walksOff = () => !S.look || focusOn() || S.choosing || S.cozy || inPast()

// A bite on the line under way in the mon's strip, not a buddy's row: the mon hooked, till it
// walks off or is gone
const biting = () => Boolean(S.wild?.fished) && S.wild.phase !== 'fleeing' && !isAtBuddy(S.wild)

// A call still worth walking for: the day's walk within its hours, a rod through its bite, a
// scene within its wait
const isDayWalk = (kind) => Object.hasOwn(DAY_WALKS, kind)
const fresh = (call) => (isDayWalk(call.kind) ? walkKindAt(S.nowMs, DAY_WALKS) === call.kind : call.kind === 'fish' ? biting() : S.nowMs - call.at < SCENE_WAIT_MS)
const isCalled = (kind) => S.trainerCalls.some((call) => call.kind === kind)
// The day's walks the hours may call: the afternoon's ride only with the Bicycle earned and on,
// in Cozy mode too, which sets its faster wild mons aside but not the ride
const dayWalks = () => (KEY_ITEMS.bicycle.earned() && S.bikeOn ? DAY_WALKS : WALKS)

// A walk the hour calls for and today hasn't had yet, saved as had and waiting for the strip;
// the days had kept here too, so a turn after today's walk reads nothing. One call at a time,
// so two turns starting together call it once.
let calling = false
export async function callTrainerWalk($) {
  const kind = walkKindAt(S.nowMs, dayWalks())
  const today = dayKey(S.nowMs)
  // Claimed only where it can be shown: a session whose band lacks the rows, or the room beside
  // the mon, leaves it to the others
  if (calling || !kind || walksOff() || !walkFits() || (!isRide(kind) && stopBySide() === null) || isCalled(kind) || S.trainerWalk?.kind === kind || S.walksHad?.[kind] === today) return
  calling = true
  try {
    await callWalk($, kind, today)
  } finally {
    calling = false
  }
}
async function callWalk($, kind, today) {
  const saved = await $.store.get(TRAINER_WALKS_KEY)
  const had = saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {}
  S.walksHad = had
  if (had[kind] === today) return
  S.walksHad = { ...had, [kind]: today }
  await $.store.set(TRAINER_WALKS_KEY, S.walksHad)
  S.trainerCalls = [...S.trainerCalls, { kind, at: S.nowMs }]
}

// The ticks the walk has stood beside the mon, none while it still walks in, and the ticks it
// stays for, its own or its kind's
const stood = (walk) => Math.max(0, S.tick - walk.start - walkInTicksOf(walk))
const stayOf = (walk) => walk.stay ?? STAYS[walk.kind]
const walkingOut = (walk) => stood(walk) >= stayOf(walk)

// A scene called: a high five for a badge won, a ball raised for a catch worth it, a hop for a
// Trainer level, or a ride for a trip, ahead of a day's walk still waiting, which keeps its
// turn after it. A badge won while you still stand cheering turns the cheer into the high five,
// there already; once walking out, the high five comes after.
export function callTrainerScene(kind, extra = {}) {
  if (walksOff()) return
  const walk = S.trainerWalk
  if (kind === 'highfive' && walk?.kind === 'cheer' && !walkingOut(walk)) {
    S.trainerWalk = { ...walk, kind: 'highfive', stay: stood(walk) + STAYS.highfive, hopped: false }
    return
  }
  if (isCalled(kind)) return
  const days = S.trainerCalls.filter((call) => isDayWalk(call.kind))
  S.trainerCalls = [...S.trainerCalls.filter((call) => !days.includes(call)), { kind, at: S.nowMs, ...extra }, ...days]
}

// A feed you start, your mon's or a buddy's, from a Feed button or /pokemon feed, and never auto
// feed nor a buddy's share of a berry, brings your trainer over with the berry one time in
// FEED_WALK_ODDS, once in FEED_WALK_GAP_MS at most, the hour shared by the mon and the buddies
// and kept for this session; only when the walk can start at once, with no other walk on. The
// berry waits in your hand, out of sight, till you put it down in front of the one fed, and
// with no walk to bring it falls from the sky as ever. roll is the chance's die.
export const FEED_WALK_ODDS = 3
export const FEED_WALK_GAP_MS = 60 * 60 * 1000
let feedWalkAt = -Infinity
export function callFeedWalk(buddy = null, roll = Math.random) {
  const food = buddy ? buddy.food : S.food
  const call = { kind: 'feed', at: S.nowMs, berry: food.berry, ...(buddy ? { buddy: buddy.name } : {}) }
  if (S.trainerWalk || walksOff() || busyFor(call) || S.nowMs - feedWalkAt < FEED_WALK_GAP_MS || stopFor(call) === null) return
  if (roll() >= 1 / FEED_WALK_ODDS) return
  feedWalkAt = S.nowMs
  food.carried = true
  S.trainerCalls = [call, ...S.trainerCalls]
}

// A wild mon caught: the ball it was caught in raised for a rare one, a shiny, a species never
// caught before, or a legend, a legend's with sparkles all around
export function callForCaught(caught, first) {
  const legend = LEGENDS.includes(caught.mon)
  if (!legend && (caught.tier ?? tierOf(caught.mon)) !== 'rare' && caught.variant !== 'shiny' && !first) return
  const { top, mark } = ballNamed(caught.ball)
  // One a buddy caught in its row has you walk into that row, while it has the rows for you
  const row = isAtBuddy(caught) && buddyStop(caught.buddy) !== null ? { buddy: caught.buddy } : {}
  callTrainerScene('catch', { ball: { top, mark }, legend, ...row })
}

// A battle with a trainer under way, as the gyms, the Plateau, and the story fight them
const trainerBattle = () => Boolean(S.wild?.trainer) && S.wild.phase !== 'fleeing'

// Where the trainer stands, a gap from the mon, on the side with room, or null with room on
// neither, as a narrow strip leaves. Through a battle with a trainer the foe takes the mon's
// left, so you stand half behind the mon, showing past its right: your side of the strip.
// Through a bite you stand left of the hooked mon, reeling it in.
function stopBySide(kind) {
  if (trainerBattle()) return behindMon()
  if (kind === 'fish') return leftOfHooked()
  return beside(S.x, SPRITES[S.mon]?.width ?? 0, S.columns)
}

// A gap from a mon at x, sprite columns wide, on its left with room there, else on its right,
// in a strip columns wide, or null with room on neither
function beside(x, sprite, columns) {
  const left = x - width() - WALK_GAP
  if (left >= 1) return left
  const right = x + sprite + WALK_GAP
  return right + width() <= columns ? right : null
}

// Beside the buddy named in its row, for its berry, while it's out and the pane has the rows
// for you there, or null
function buddyStop(name) {
  const b = buddyNamed(name)
  const m = b?.crew[0]
  return b?.shown && m && buddyWalkFits(b) ? beside(m.x, SPRITES[m.mon]?.width ?? 0, b.columns) : null
}

// Where a called walk stops, or null while there's no room for it: beside the buddy in its row
// for a buddy's berry, the strip's right edge for a ride, which needs no room beside the mon,
// or beside the mon
const stopFor = (call) => (call.buddy ? buddyStop(call.buddy) : !walkFits() ? null : isRide(call.kind) ? S.columns : stopBySide(call.kind))
// Whether the strip is too busy for a called walk to start: a friend's partner or a buddy over,
// a wild mon about, but for the rod coming for the mon its bite brings, a move, an evolution, or
// the mon down; for a walk into a buddy's row, only what goes on in that row
const busyFor = (call) => (call.buddy ? rowBusy(call.buddy) : Boolean(S.visitor || (S.wild && !(call.kind === 'fish' && biting())) || S.attack || S.evolving || isDown()))
// Whether a buddy's row is too busy for you: the buddy gone, off to visit, playing a move, or a
// wild mon in its row
const rowBusy = (name) => {
  const b = buddyNamed(name)
  return Boolean(!b || b.play || b.attack || (isAtBuddy(S.wild) && S.wild.buddy === name))
}
// Whether the walk still has the rows it needs: in the band, or in its buddy's row, the buddy
// still out
const fits = (walk) => (walk.buddy ? Boolean(buddyNamed(walk.buddy)?.shown) && buddyWalkFits(buddyNamed(walk.buddy)) : walkFits())

// Half behind the mon at its home, where it fights, past its right edge as far as the strip
// allows, or null where that would leave you wholly behind it
function behindMon() {
  const home = homeX()
  const stop = Math.min(home + (SPRITES[S.mon]?.width ?? 0) - Math.ceil(width() / 2), S.columns - width())
  return stop > home ? stop : null
}

// Left of the hooked mon where it stands to fight, the rod's line reaching the water just in
// front of it, or as near the strip's left edge as that goes, the rod behind the mon, or null
// where more than a quarter of you would be behind it
function leftOfHooked() {
  const hooked = wildAt().spot + idleBox(foeName(), S.wild.variant).left
  const stop = Math.max(1, hooked - width() - ROD_REACH)
  return stop + width() - Math.floor(width() / 4) <= hooked ? stop : null
}

// The walk sent off now, walking back out from where it stands, or on as it was when it's
// walking out already; a berry it still brings falls to the mon from the sky instead
const sentOff = (walk) => (walkingOut(walk) ? walk : { ...walk, stay: stood(walk), berry: null })

// The called walk started once nothing else is on the strip, the rod as its bite's mon comes, a
// walk done ended, a cheer started as a battle with a trainer does and sent off as it ends, the
// rod sent off as its bite ends, the mon hopping as a high five lands, a berry put down as you
// arrive with it, and a walk sent off as a friend's partner, a wild mon, or a trainer to battle
// comes, or dropped as the band loses the rows for it; calls gone stale are let go, a feed's
// that didn't start at once with them, and a berry no walk brings any more falls from the sky
export function stepTrainerWalk() {
  const walk = S.trainerWalk
  // Cozy mode coming on ends a walk under way and lets the calls waiting go, a berry in hand
  // falling from the sky as ever
  if (S.cozy && (walk || S.trainerCalls.length > 0)) {
    S.trainerWalk = null
    S.trainerCalls = []
  }
  if (S.cozy) return dropStranded()
  if (walk && (walkDone(walk, S.tick) || !fits(walk))) S.trainerWalk = null
  else if (walk?.kind === 'cheer' && !trainerBattle()) S.trainerWalk = sentOff(walk)
  else if (walk?.kind === 'fish' && (!biting() || S.visitor)) S.trainerWalk = sentOff(walk)
  else if (walk && walk.kind !== 'cheer' && walk.kind !== 'fish' && (walk.buddy ? rowBusy(walk.buddy) : S.visitor || S.wild)) S.trainerWalk = sentOff(walk)
  else if (walk?.kind === 'highfive' && !walk.hopped && walkAt(walk, S.tick)?.staying) {
    S.hopStart = S.tick
    S.trainerWalk = { ...walk, hopped: true }
  } else if (walk?.berry && walkAt(walk, S.tick)?.staying) {
    putDown(walk)
    S.trainerWalk = { ...walk, berry: null }
  }
  if (!S.trainerCalls.every(fresh)) S.trainerCalls = S.trainerCalls.filter(fresh)
  startWalk()
  if (S.trainerCalls.some((call) => call.kind === 'feed')) S.trainerCalls = S.trainerCalls.filter((call) => call.kind !== 'feed')
  dropStranded()
}

// The first called walk started, the rod first through its bite, or a cheer through a battle
// with a trainer, once nothing else is on the strip
function startWalk() {
  if (S.trainerWalk || walksOff()) return
  if (trainerBattle()) {
    // Once the foe has walked in, so the mon, gone home for it meanwhile, isn't held where it
    // stood and the foe kept waiting for it
    const stop = isOnStage(S.wild) && walkFits() ? behindMon() : null
    if (stop !== null) S.trainerWalk = { kind: 'cheer', start: S.tick, stop }
    return
  }
  const call = S.trainerCalls.find((called) => called.kind === 'fish') ?? S.trainerCalls[0]
  if (!call || busyFor(call)) return
  // The rod once its bite's mon has set off in, which waits for the mon at home: held where it
  // stood by you, it would keep the bite waiting for good
  if (call.kind === 'fish' && !isOnStage(S.wild)) return
  const waiting = S.trainerCalls.filter((called) => called !== call)
  const stop = stopFor(call)
  if (stop === null) return
  const { at, ...called } = call
  S.trainerWalk = { ...called, start: S.tick, stop }
  S.trainerCalls = waiting
}

// The berry put down in front of the mon, or of the buddy the walk is for, as you arrive: from
// your hand at your right with the mon on that side, else tossed to your left, where it can
// stand over it
function putDown(walk) {
  const b = walk.buddy ? buddyNamed(walk.buddy) : null
  const food = b ? b.food : S.food
  if (!food?.carried) return
  const monX = b ? b.crew[0]?.x : S.x
  const [lowest, highest] = b ? buddyBerrySpan(b) : berrySpan()
  const x = monX > walk.stop ? walk.stop + width() - 1 : walk.stop - BERRY_SIZE
  const put = letGo(food, Math.max(lowest, Math.min(highest, x)), heldBerryTop(b ? buddyRows(b) : bandRows()))
  if (b) b.food = put
  else S.food = put
}

// A berry still in hand that no walk brings any more, its walk sent off, gone, or never
// started, nor a buddy's visit, cut short, falls from the sky, so a feed is never lost; a buddy
// still in its row to bring it, out of sight as the pane was left, has nothing to bring any more
function dropStranded() {
  const bringing = S.trainerWalk?.berry ? (S.trainerWalk.buddy ?? S.mon) : null
  if (S.food?.carried && bringing !== S.mon && !bringsBerry()) {
    S.food = letGo(S.food)
    for (const b of S.buddies) if (b.play?.kind === 'feed' && !b.play.away) b.play = null
  }
  for (const b of S.buddies) if (b.food?.carried && bringing !== b.name) b.food = letGo(b.food)
}
