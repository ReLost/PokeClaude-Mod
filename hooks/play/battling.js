// A wild mon's visit: its phases, the battle with the mon or a buddy, the ball, a catch
// joining the box, and the Bugs failed commands bring.

import { isAuto } from '../autopilot.js'
import { isAlerted } from '../bubble.js'
import { andList } from '../texts.js'
import { callBuddy, canShowBuddy, COMBO_POWER, comboBuddy, helpers, helpingHand, isBuddyAsleep, isBuddyHome, joinCombo, startBuddyAttack, visitedBuddy } from '../buddy.js'
import { TICK_MS } from '../constants.js'
import { pickWild, shinyRolled, tierOf, WILD_BUGS, wildWith } from '../dex.js'
import { catchCommand, foeMoves, unmaskDitto, wildName } from '../encounter.js'
import { startLevel } from '../evolutions.js'
import { dropFor } from '../items.js'
import { dayKey } from '../journal.js'
import { ballsUsedOf } from '../keyitems.js'
import { homeX, isHome, wildAt } from '../layout.js'
import { xpAt } from '../levels.js'
import { startAttack } from '../motion.js'
import { displayName } from '../names.js'
import { nameOf, revivedMeters } from '../records.js'
import { S } from '../state.js'
import { hasRunAway, isAsleep, isDead, isDown, isFainted, isFlinching, isTuckedIn } from '../status.js'
import { damageOf, fleeingWild, isAtBuddy, isOnStage, newWild, stepWild, WILD_STAY_MS, WORN_OUT_MS } from '../wild.js'
import { giveItem } from './bag.js'
import { endGym, gymArrived, gymHit } from './gyms.js'
import { logOnce } from './errors.js'
import { oakExplains, specialLore } from './lore.js'
import { SPECIAL_HOW } from '../events.js'
import { note, tally } from './journaling.js'
import { tip } from './tips.js'
import { questEvent } from './quests.js'
import { countUp, freshen, markDex, saveRecords } from './saving.js'
import { metPick, metRunaway, visitOf } from './spawning.js'
import { errandEvent } from './errands.js'
import { forgetBonds } from './buddyvisits.js'
import { smallToast, toast } from './toasts.js'
import { focusOn } from '../focus.js'
import { calmSpirit, spiritOf } from './story.js'
import { callForCatch } from './trainerwalking.js'

// How long Snorlax naps across a road before it wanders off on its own
const ROAD_NAP_MS = 30 * 60 * 1000

// Send the foe off, with a toast unless quiet. One still calling just doesn't come.
export function fleeWild($, quiet = false) {
  // A leader's mon leaves a gym battle quietly, the battle's end said by itself
  const shown = isOnStage(S.wild) && S.wild.phase !== 'fleeing' && !S.wild.gym
  if (shown && !quiet) {
    // A ghost no one could tell fades, its mon never named
    smallToast($, S.wild.ghost ? 'The Ghost faded away.' : S.wild.spirit ? 'The ghost of ' + displayName(S.wild.mon) + ' faded away.' : 'Wild ' + displayName(S.wild.mon) + ' fled!')
    note($, 'fled', S.wild.ghost ? 'A Ghost faded away' : 'Wild ' + displayName(S.wild.mon) + ' fled', S.wild.ghost ? null : S.wild.mon)
  }
  S.wild = fleeingWild(S.wild, wildAt())
}

// Move the visit on a tick. Asleep or fainted, the home mon can't fight, so the foe leaves.
// A foe in a buddy's row leaves too once that buddy sleeps or faints or its row is gone,
// and waits for the buddy, not the home mon, to be home before it walks in.
export function stepWildPhase($) {
  if (!S.wild) return
  // A Ditto a ball or a move gave away, told by Professor Oak once
  if (S.wild.unmasked) {
    S.wild = { ...S.wild, unmasked: false }
    oakExplains($, 'ditto').catch((err) => logOnce($, err))
  }
  const atBuddy = isAtBuddy(S.wild)
  const buddy = visitedBuddy()
  const unable = isTuckedIn() || isAsleep() || (atBuddy ? !buddy?.shown || !canShowBuddy(buddy) || isFainted(buddy.name) : isDown())
  // A sleeping foe sleeps on whatever the mon does, and a gym's leader waits for your mon to wake;
  // a ball in the air lands first, a catch kept and a break free then sending the foe off
  if (S.wild.phase !== 'fleeing' && S.wild.phase !== 'throw' && unable && !S.wild.asleep) return S.wild.gym ? isDown() && endGym($) : fleeWild($)
  const atHome = atBuddy ? Boolean(buddy) && isBuddyHome(buddy) : isHome() && !S.attack
  const result = stepWild(S.wild, { tick: S.tick, atHome, at: wildAt(), stayTicks: WILD_STAY_MS / TICK_MS })
  if (result.event === 'timeout') fleeWild($)
  else S.wild = result.wild
  if (result.event === 'arrived' && S.wild.gym) gymArrived($)
  else if (result.event === 'arrived') {
    const yours = S.wild.runaway ? ' It looks a lot like ' + (S.stats[S.wild.mon]?.nickname ?? 'your ' + displayName(S.wild.mon)) + '.' : ''
    const facing = atBuddy ? ' ' + nameOf(buddy.name) + ' stands up to it.' : ''
    const cheering = atBuddy ? [] : helpers().map((b) => nameOf(b.name))
    const cheer = cheering.length > 0 ? ' ' + andList(cheering) + ' cheer' + (cheering.length === 1 ? 's ' : ' ') + nameOf(S.mon) + ' on.' : ''
    const bug = S.wild.bug ? ' It crawled out of that failed command. Fix it to wear it out!' : ''
    const hooked = S.wild.fished ? ' 🎣 The ' + S.wild.fished + ' hooked it!' : ''
    const ghost = S.wild.ghost ? " It can't be identified, and nothing touches it. The Silph Scope, from the Rocket Hideout in Celadon City, would show what it is." : ''
    // A sleeping foe stays until it's woken, but one asleep across a road wanders off after a
    // nap, so a day there isn't blocked for good, and it blocks no other session that day
    if (S.wild.asleep) S.wild = { ...S.wild, leaveAt: S.wild.road ? S.tick + ROAD_NAP_MS / TICK_MS : Infinity }
    if (S.wild.road && S.placeTried === null) $.store.set('roadBlock', dayKey(S.nowMs)).catch((err) => logOnce($, err))
    const asleep = S.wild.asleep ? ' It is fast asleep, blocking the way. /compact, or a Poké Flute, would wake it.' : ''
    const daily = S.wild.daily ? ' 🌟 The mon of the day!' : ''
    const spirit = S.wild.spirit ? spiritOf(S.wild.spirit) : null
    if (spirit) toast($, 'The ghost of ' + displayName(S.wild.mon) + ' (Lv. ' + S.wild.level + ') blocks the way! ' + spirit.about + facing + cheer)
    else toast($, 'A ' + wildName() + ' (Lv. ' + S.wild.level + ') appeared!' + daily + bug + hooked + ghost + asleep + facing + cheer + yours)
    const lore = [
      S.wild.bug ? 'bug' : S.wild.fished ? 'fishing' : S.wild.story && !S.wild.place && Object.hasOwn(SPECIAL_HOW, S.wild.mon) ? specialLore(S.wild.mon) : null,
      S.wild.variant === 'shiny' ? 'shiny' : null,
      S.wild.daily ? 'daily' : null,
      cheering.length > 0 ? 'buddyHelp' : null,
    ]
    for (const id of lore.filter(Boolean)) oakExplains($, id).catch((err) => logOnce($, err))
    if (!S.wild.ghost) tip($, 'wild', S.cozy ? 'Your work wears wild mons down. Once one is worn out, Catch it with a ball, or auto catch throws one for you.' : 'Your work wears wild mons down, and Attack helps. Once one is worn out, Catch it with a ball.').catch((err) => logOnce($, err))
    note($, S.wild.bug ? 'bug' : 'wild', (S.wild.bug ? 'A Bug crawled out of a failed command: ' : S.wild.fished ? 'Fished up with the ' + S.wild.fished + ': ' : '') + 'a ' + wildName() + ' (Lv. ' + S.wild.level + ') appeared', S.wild.ghost ? null : S.wild.mon)
    // A ghost unknown is no mon seen
    if (!S.wild.ghost) markDex($, S.wild.key, { seen: S.nowMs }).catch((err) => logOnce($, err))
    // A special mon comes with its story, and counts for the year
    if (S.wild.story && !S.wild.spirit) tally($, 'specials', S.wild.mon)
    if (S.wild.runaway) metRunaway($, S.wild.mon).catch((err) => logOnce($, err))
  } else if (result.event === 'caught') {
    caughtFoe($, S.wild).catch((err) => logOnce($, err))
  } else if (result.event === 'brokefree') {
    toast($, BROKE_FREE[S.wild.throw.shakes])
  }
  if (S.wild?.phase !== 'battle') return
  if (atBuddy) stepBuddyBattle($, buddy)
  else stepBattle($)
}

// What breaks free says, by how many times the ball rocked first
const BROKE_FREE = ['Oh no! It broke free!', 'Aww! It appeared to be caught!', 'Aww! It appeared to be caught!', 'Argh! So close!']

// Mark the catch in the Pokédex, and put the species in the box at its first level with
// fresh meters, parked unless it's the mon on show. A species already there stays as it is,
// unless it ran away, when its record comes back, or died, when a fresh one takes its place.
// Answers how it went: 'back', 'known' when it was in the box already, or 'joined'. A
// catch and a hatched Egg both come this way.
export async function keepCaught($, caught) {
  const species = caught.mon
  S.nowMs = await $.clock.now()
  await markDex($, caught.key, { caught: S.nowMs, ...(caught.variant === 'shiny' ? { shiny: true } : {}), ...(caught.story ? { story: caught.story } : {}) })
  await freshen($, [species])
  if (hasRunAway(species)) {
    const { ranAway, fainted, healing, starving, ...record } = S.stats[species]
    S.stats[species] = { ...record, ...revivedMeters(), ...(species === S.mon ? {} : { parked: true }) }
    await saveRecords($, [species])
    $.ui.invalidate('ui.render')
    return 'back'
  }
  if (isDead(species)) delete S.stats[species]
  if (S.stats[species]) return 'known'
  // One met above its first level keeps the level it joined at, so Trainer XP counts only the
  // levels it grows with you
  const level = caught.level ?? startLevel(species)
  S.stats[species] = { xp: xpAt(level), caught: true, met: S.nowMs, ...(level > startLevel(species) ? { joined: level } : {}), ...(species === S.mon ? {} : { parked: true }) }
  callForCatch(species)
  await saveRecords($, [species])
  // A new one of the kind starts its bonds over, whatever one released before had
  await forgetBonds($, species)
  return 'joined'
}

// A Master Ball thrown and holding, one more spent than the store has, whatever this session
// synced since
async function spendMasterBall($) {
  const spent = ballsUsedOf(await $.store.get('masterBall')) + 1
  S.masterBallsUsed = Math.max(S.masterBallsUsed, spent)
  await $.store.set('masterBall', spent)
}

async function caughtFoe($, caught) {
  const name = displayName(caught.mon)
  const kept = await keepCaught($, caught)
  if (caught.masterBall) spendMasterBall($).catch((err) => logOnce($, err))
  if (kept === 'back') toast($, 'Gotcha! ' + nameOf(caught.mon) + ' came back to you.')
  else if (kept === 'known') toast($, 'Gotcha! ' + name + ' was caught! ' + name + ' is already in your box, so it\'s marked in your Pokédex.')
  else toast($, 'Gotcha! ' + name + ' was caught! It joined your box.')
  if (kept === 'joined') tip($, 'catch', 'Caught mons join your box, and /pokemon <name> puts one on show in place of yours.').catch((err) => logOnce($, err))
  callBuddy('cheer')
  const shiny = caught.variant === 'shiny'
  if (kept !== 'back') tally($, 'caught')
  if (kept !== 'back' && caught.variant === 'shiny') tally($, 'shiny')
  if (kept !== 'back') questEvent($, 'caught', caught.mon)
  if (kept !== 'back') errandEvent($, 'caught', caught.mon)
  const story = caught.story ? '. ' + caught.story : ''
  note($, shiny ? 'shiny' : 'catch', (kept === 'back' ? nameOf(caught.mon) + ' came back to you' : 'Caught a ' + (shiny ? 'shiny ' : 'wild ') + name) + story, caught.mon)
  if (caught.daily) note($, 'catch', '🌟 Caught the mon of the day: ' + name, caught.mon)
  if (caught.daily) tally($, 'dailies')
  await giveItem($, dropFor('catch', caught.tier ?? tierOf(caught.mon), Math.random), 'held by the wild ' + name)
}

// A move at the foe lands on it 60% of the way through
const landsNow = (attack) => attack?.atFoe && !attack.landed && !attack.backing && S.tick >= attack.start + Math.round(attack.ticks * 0.6)

// Whether there's banked work for a move at a foe that isn't worn out, and the last move
// at it is long enough ago
const canStrike = () => !S.wild.ghost && S.wild.hp > 0 && S.wild.charge > 0 && S.tick >= S.wild.nextAttackAt

// Spend banked work on a random move of name's that reaches the foe, and say so
function spendCharge($, name) {
  const moves = foeMoves(name)
  const move = moves[Math.floor(Math.random() * moves.length)]
  S.wild = { ...S.wild, charge: S.wild.charge - 1 }
  smallToast($, nameOf(name) + ' used ' + move.name + '!')
  return move
}

// Land the mon's move on the foe, and spend banked work on the next one once the mon is
// free, awake, and at home
function stepBattle($) {
  if (landsNow(S.attack)) {
    S.attack.landed = true
    // Each buddy cheering it on lends a Helping Hand, and one in a combo with it more
    hitFoe($, S.attack.power * helpingHand() * (S.attack.combo ? COMBO_POWER : 1))
  }
  // A foe's move at it plays out before it makes its own
  const ready = !S.attack && !S.wild.attack && !S.food && !S.evolving && !isAlerted() && !isFlinching() && !isAsleep() && S.x === homeX()
  if (ready && canStrike()) {
    startAttack(spendCharge($, S.mon), { foe: true })
    combo($)
  }
}

// Once a battle, a buddy close enough to the mon and to you joins its move from its row
function combo($) {
  const b = comboBuddy()
  if (!b) return
  const moves = foeMoves(b.name)
  joinCombo(b, moves[Math.floor(Math.random() * moves.length)])
  S.attack.combo = b.name
  smallToast($, '💥 ' + nameOf(S.mon) + ' and ' + nameOf(b.name) + ' attack together!')
}

// The same, for a foe in a buddy's row, fought by that buddy from its home
function stepBuddyBattle($, buddy) {
  if (landsNow(buddy.attack)) {
    buddy.attack = { ...buddy.attack, landed: true }
    hitFoe($, buddy.attack.power)
  }
  if (isBuddyHome(buddy) && !buddy.food && !isBuddyAsleep(buddy) && canStrike()) startBuddyAttack(buddy, spendCharge($, buddy.name))
}

// A ball thrown, as /pokemon catch and auto catch throw it: a Ditto it shows is marked seen in
// the Pokédex, as a move showing one marks it
export function throwBall($) {
  const ditto = Boolean(S.wild?.ditto)
  const reply = catchCommand()
  if (ditto && S.wild?.unmasked) markDex($, 'ditto', { seen: S.nowMs }).catch((err) => logOnce($, err))
  return reply
}

// A hit with a move of power resets the foe's wait for a fight. Worn out, it waits
// WORN_OUT_MS for a ball.
function hitFoe($, power) {
  // Nothing touches a ghost no one can see
  if (S.wild.hp === 0 || S.wild.ghost) return
  if (S.wild.ditto) {
    smallToast($, unmaskDitto())
    markDex($, 'ditto', { seen: S.nowMs }).catch((err) => logOnce($, err))
  }
  const hp = Math.max(0, Math.round(S.wild.hp - damageOf(S.wild, power, Math.random())))
  if (S.wild.gym) return gymHit($, hp)
  const stay = (hp === 0 ? WORN_OUT_MS : WILD_STAY_MS) / TICK_MS
  S.wild = { ...S.wild, hp, hitAt: S.tick, leaveAt: S.tick + stay }
  // A ghost of the story worn out finds its rest
  if (hp === 0 && S.wild.spirit) return void calmSpirit($).catch((err) => logOnce($, err))
  if (hp === 0) toast($, (S.wild.bug ? 'Bug fixed! ' : '') + 'Wild ' + displayName(S.wild.mon) + ' is worn out!' + (isAuto('catch') ? '' : ' Throw a ball with /pokemon catch.'))
  if (hp === 0) questEvent($, 'wornOut')
  // Worn out with no hit taken, while wild mons hit back, is a clean win
  if (hp === 0 && S.foesFight && !S.wild.hurt) errandEvent($, 'cleanWin')
  if (hp === 0 && S.wild.bug) {
    note($, 'bug', 'Bug fixed: wild ' + displayName(S.wild.mon) + ' is worn out', S.wild.mon)
    giveItem($, dropFor('bug', 'common', Math.random), 'where the Bug was').catch((err) => logOnce($, err))
    countUp($, 'bugsFixed').catch((err) => logOnce($, err))
    tally($, 'bugsFixed')
    questEvent($, 'bugFixed')
  }
}

// A command failing again heals a Bug as much as a move would hurt it
function healFoe($) {
  const hp = Math.min(S.wild.maxHp, Math.round(S.wild.hp + damageOf(S.wild, 1, Math.random())))
  S.wild = { ...S.wild, hp, leaveAt: S.tick + WILD_STAY_MS / TICK_MS }
  smallToast($, 'Another error! Wild ' + displayName(S.wild.mon) + ' grows stronger.')
}

const BUG_ODDS = 1 / 3
const BUG_GAP_MS = 10 * 60 * 1000

// A failed command now and then calls a wild Bug-type mon, a bug in the code. While it
// stands in battle, each call that works hits it as a move would, and each command
// that fails heals it.
export async function bugAfter($, tool, failed) {
  if (S.wild?.bug && S.wild.phase === 'battle') {
    if (!failed) hitFoe($, 1)
    else if (tool === 'Bash' && S.wild.hp > 0) healFoe($)
    return
  }
  if (!failed || tool !== 'Bash' || !S.bugsOn || S.wild || isTuckedIn() || isAsleep() || isDown() || focusOn()) return
  const now = await $.clock.now()
  if (now - S.lastBugAt < BUG_GAP_MS || Math.random() >= BUG_ODDS) return
  const dex = await $.store.get('dex')
  const pick = metPick(pickWild(Math.random, wildWith(WILD_BUGS, dex)))
  if (shinyRolled(pick, dex, Math.random)) pick.variant = 'shiny'
  const visit = visitOf(pick)
  if (!visit || S.wild) return
  S.lastBugAt = now
  S.wild = { ...newWild(pick, Math.floor(Math.random() * 0x7fffffff)), ...visit, bug: true }
}

// A sleeping foe wakes, how saying why, and then fights and leaves as any foe does
export function wakeFoe($, how) {
  S.wild = { ...S.wild, asleep: false, wokeAt: S.tick, leaveAt: S.tick + WILD_STAY_MS / TICK_MS }
  toast($, 'The wild ' + displayName(S.wild.mon) + ' ' + how + ' and wakes up! It looks ready for a fight.')
  $.ui.invalidate('ui.render')
}
