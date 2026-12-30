// A wild mon's visit: its phases, the battle with the mon or a buddy, the ball, a catch
// joining the box, and the Bugs failed commands bring.

import { isAuto } from '../autopilot.js'
import { callBuddy, canShowBuddy, COMBO_POWER, comboBuddy, helpers, helpingHand, isBuddyAsleep, isBuddyHome, joinCombo, startBuddyAttack, visitedBuddy } from '../buddy.js'
import { SHELL_TOOLS, TICK_MS } from '../constants.js'
import { ALL_LEGENDARY, isCaught, pickWild, tierOf, WILD_BUGS, wildWith } from '../dex.js'
import { catchCommand, foeMoves, unmaskDitto, wildName } from '../encounter.js'
import { FRIEND_BALL_FRIENDSHIP } from '../apricorns.js'
import { startLevel } from '../evolutions.js'
import { dropFor } from '../items.js'
import { BALLS, ballsUsedOf } from '../keyitems.js'
import { withBallRisen } from '../texts.js'
import { homeX, isHome, wildAt } from '../layout.js'
import { xpAt } from '../levels.js'
import { startAttack } from '../motion.js'
import { andList, displayName } from '../names.js'
import { heldItems, nameOf, takeBack } from '../records.js'
import { S } from '../state.js'
import { hasRunAway, isAlerted, isAsleep, isDead, isDown, isFainted, isFlinching, isGuest, isTuckedIn, stripTaken } from '../status.js'
import { damageOf, fleeingWild, isAtBuddy, isOnStage, newWild, stayTicksOf, stepWild, wornOutTicksOf } from '../wild.js'
import { giveItem, putBack } from './bag.js'
import { endTrainerBattle, gymArrived, gymHit, trainerOf } from './gyms.js'
import { markDay } from './archiving.js'
import { logOnce } from './errors.js'
import { keepAwayCatch } from './awaycatch.js'
import { chainCaught, chainFled, chainHoldsWild, markNewKind, plainWild } from './chaining.js'
import { legendLore, oakExplains, PORYGON_LORE, specialLore, wornOutFled } from './lore.js'
import { legendCame } from './legends.js'
import { SPECIAL_HOW } from '../events.js'
import { dayMoment, note, tally } from './journaling.js'
import { tip } from './tips.js'
import { questEvent } from './quests.js'
import { countUp, freshen, markDex, saveRecords, withBallKept } from './saving.js'
import { inParty } from '../team.js'
import { metPick, metRunaway, visitOf } from './spawning.js'
import { errandEvent } from './errands.js'
import { forgetBonds } from './buddyvisits.js'
import { smallToast, toast } from './toasts.js'
import { focusOn } from '../focus.js'
import { calmSpirit } from './story.js'
import { spiritOf } from '../story.js'
import { callForCaught } from './trainerwalking.js'
import { wildCaughtNow } from './trainerlevel.js'
import { REGIONS, visitNow } from '../routes.js'
import { bySurface, inTerminal, termWords } from '../surface.js'
import { itemName, t } from '../i18n.js'
import { sawCaught } from './researching.js'
import { shinyRoll } from '../research.js'
import { inPast } from '../past-art.js'
import { letterName, reportGlyphs } from '../unown.js'
import { reportLetter } from './unown.js'
import { calledGone } from './alph.js'
import { dayKey } from '../dates.js'
import { BUGS_FIXED_KEY, DEX_KEY, MASTER_BALL_KEY, ROAD_BLOCK_KEY } from '../storekeys.js'

// How long Snorlax naps across a road before it wanders off on its own
const ROAD_NAP_MS = 30 * 60 * 1000

// The tip the first wild mon brings, naming the battle's buttons on the desktop and the commands
// in a terminal
const wildTip = () =>
  S.cozy
    ? bySurface('Your work wears wild mons down. Once one is worn out, Catch it with a ball, or Auto catch throws one for you.', 'Your work wears wild mons down. Once one is worn out, /pokemon catch throws a ball, and with /pokemon autocatch on, one is thrown for you.')
    : bySurface('Your work wears wild mons down, and Attack helps. Once one is worn out, Catch it with a ball, or Auto catch in Settings throws one for you.', 'Your work wears wild mons down, and /pokemon attack helps. Once one is worn out, /pokemon catch throws a ball, and /pokemon autocatch throws one for you.')
// A terminal, with no battle buttons, names the commands as a wild mon comes to a new trainer, a
// save the welcome started, till its Pokédex holds FIRST_CATCHES kinds caught, the partner among them
const FIRST_CATCHES = 4
// A move is told while the trainer is new, and after that only a battle's first, as one each half
// minute or so would be noise
export const tellsMove = (told) => !told || S.caughtCount < FIRST_CATCHES
const battleHint = () => (!inTerminal() || !S.tutorial || S.caughtCount >= FIRST_CATCHES || S.wild.asleep || S.wild.ghost ? '' : ' ' + t(S.cozy ? '/pokemon catch throws a ball once it is worn out.' : '/pokemon attack helps, and /pokemon catch throws a ball once it is worn out.'))

// A wild mon on stage left uncaught for its stay, or its turns, gets away: one of a shiny chain's
// species ends the chain. Its other ways off, as your mon dozing or a switch, aren't getting away.
export function wildGotAway($) {
  if (isOnStage(S.wild) && S.wild.phase !== 'fleeing' && !S.wild.trainer) {
    // Worn out and still uncaught, one Auto catch would have thrown at, Oak may offer it; not a
    // mon a shiny chain leaves be, as Auto catch does
    const missed = S.wild.hp === 0 && !S.wild.ghost && !S.wild.spirit && !chainHoldsWild(S.wild)
    chainFled($, S.wild).catch((err) => logOnce($, err))
    if (missed) wornOutFled($).catch((err) => logOnce($, err))
  }
  fleeWild($)
}

// Send the foe off, with a toast unless quiet. One still calling just doesn't come. One a ball
// caught stays for the ball to land, its catch kept as the throw ends.
export function fleeWild($, quiet = false) {
  if (S.wild?.phase === 'throw' && S.wild.throw?.caught) return
  calledGone($).catch((err) => logOnce($, err))
  // The grove's Snorlax ends its battle as it goes, or comes again if it never got here
  if (S.wild?.grove && S.wild.phase !== 'fleeing') S.groveOver = S.wild.phase === 'calling' ? 'again' : 'basket'
  // A leader's mon leaves a gym battle quietly, the battle's end said by itself
  const shown = isOnStage(S.wild) && S.wild.phase !== 'fleeing' && !S.wild.trainer
  if (shown && !quiet) {
    // A ghost no one could tell fades, its mon never named
    smallToast($, S.wild.ghost ? t('The Ghost faded away.') : S.wild.spirit ? t(spiritOf(S.wild.spirit).fades, { name: displayName(S.wild.mon) }) : teleportsAway(S.wild) ? t('Wild {name} teleported away!', { name: displayName(S.wild.mon) }) : t('Wild {name} fled!', { name: displayName(S.wild.mon) }))
    note($, 'fled', S.wild.ghost ? t('A Ghost faded away') : t('Wild {name} fled', { name: displayName(S.wild.mon) }), S.wild.ghost ? null : S.wild.mon)
  }
  const teleport = shown && teleportsAway(S.wild)
  // One in the row of a buddy gone since walks off from the lead's strip
  if (isAtBuddy(S.wild) && !visitedBuddy()) {
    const { to, buddy, ...wild } = S.wild
    S.wild = wild
  }
  S.wild = fleeingWild(S.wild, wildAt())
  if (teleport && S.wild) S.wild = { ...S.wild, teleportAt: S.tick }
}
// A wild Abra or Kadabra seen off teleports away, as in the games, its ring sinking over it
const TELEPORTING_AWAY = ['abra', 'kadabra']
const teleportsAway = (wild) => !wild.ghost && !wild.spirit && !wild.ditto && TELEPORTING_AWAY.includes(wild.key)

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
  if (S.wild.phase !== 'fleeing' && S.wild.phase !== 'throw' && unable && !S.wild.asleep) {
    if (S.wild.trainer) return isDown() && endTrainerBattle($)
    // The pane left for the band, where buddies don't show, the foe in a buddy's row walks off,
    // said as such rather than as fleeing
    const left = atBuddy && buddy && !S.paneShown && isOnStage(S.wild) && !S.wild.ghost
    if (left) smallToast($, t('The wild {name} walked off, as {buddy} only comes out in the Pokémon pane.', { name: displayName(S.wild.mon), buddy: nameOf(buddy.name) }))
    return fleeWild($, left)
  }
  const atHome = atBuddy ? Boolean(buddy) && isBuddyHome(buddy) : isHome() && !S.attack
  const result = stepWild(S.wild, { tick: S.tick, atHome, at: wildAt(), stayTicks: stayTicksOf(S.wild, TICK_MS) })
  if (result.event === 'timeout') wildGotAway($)
  else S.wild = result.wild
  if (result.event === 'arrived' && S.wild.trainer) gymArrived($)
  else if (result.event === 'arrived') {
    const yours = S.wild.runaway ? ' ' + t('It looks a lot like {name}.', { name: S.stats[S.wild.mon]?.nickname ?? t('your {mon}', { mon: displayName(S.wild.mon) }) }) : ''
    const facing = atBuddy ? ' ' + t('{name} stands up to it.', { name: nameOf(buddy.name) }) : ''
    const cheering = atBuddy ? [] : helpers().map((b) => nameOf(b.name))
    const cheer = cheering.length > 0 ? ' ' + (cheering.length === 1 ? t('{names} cheers {mon} on.', { names: andList(cheering), mon: nameOf(S.mon) }) : t('{names} cheer {mon} on.', { names: andList(cheering), mon: nameOf(S.mon) })) : ''
    const bug = S.wild.bug ? ' ' + t('It crawled out of that failed command. Fix it to wear it out!') : ''
    const hooked = S.wild.fished ? ' 🎣 ' + t('The {rod} hooked it!', { rod: itemName(S.wild.fished) }) : ''
    const ghost = S.wild.ghost ? ' ' + t("It can't be identified, and nothing touches it. The Silph Scope, from the Rocket Hideout in Celadon City, would show what it is.") : ''
    // A sleeping foe stays until it's woken, but one asleep across a road wanders off after a
    // nap, so a day there isn't blocked for good, and it blocks no other session that day
    if (S.wild.asleep) S.wild = { ...S.wild, leaveAt: S.wild.road ? S.tick + ROAD_NAP_MS / TICK_MS : Infinity }
    if (S.wild.road && S.placeTried === null) $.store.set(ROAD_BLOCK_KEY, dayKey(S.nowMs)).catch((err) => logOnce($, err))
    const asleep = S.wild.asleep ? ' ' + t('It is fast asleep, blocking the way. /compact, or a Poké Flute, would wake it.') : ''
    const daily = S.wild.daily ? ' 🌟 ' + t('The mon of the day!') : ''
    // A legend comes in a flash, told as one
    const legend = ALL_LEGENDARY.includes(S.wild.key) && !S.wild.ghost && !S.wild.runaway
    if (legend) {
      S.wild = { ...S.wild, legendAt: S.tick }
      // A beast fleeing at once rests no legend, none met in battle
      if (!S.wild.flees) legendCame($, S.wild).catch((err) => logOnce($, err))
    }
    const spirit = S.wild.spirit ? spiritOf(S.wild.spirit) : null
    if (spirit) toast($, t(spirit.blocks, { name: displayName(S.wild.mon), level: S.wild.level }) + ' ' + t(spirit.about) + facing + cheer)
    else if (legend && S.wild.flees) toast($, '⚡ ' + t('A legendary {name} (Lv. {level}) appeared! It fled at once: it roams Johto, somewhere new each day.', { name: displayName(S.wild.mon), level: S.wild.level }) + (S.wild.variant === 'shiny' ? ' ✨' : ''))
    else if (legend) toast($, '⚡ ' + t('A legendary {name} (Lv. {level}) appeared!', { name: displayName(S.wild.mon), level: S.wild.level }) + (S.wild.variant === 'shiny' ? ' ✨' : '') + facing + cheer + battleHint())
    else if (S.wild.pink) toast($, '🌸 ' + t("A wild {name} (Lv. {level}) appeared, pink from Pinkan's berries! Officer Jenny protects them here: battle it, but any ball comes flying back.", { name: displayName(S.wild.mon), level: S.wild.level }) + facing + cheer)
    else {
      // A plain wild mon, which the scene shows walking in, is a small toast; one of note a full one
      const noted = S.wild.variant === 'shiny' || S.wild.daily || S.wild.story || S.wild.fished || S.wild.bug || S.wild.ghost || S.wild.asleep || S.wild.runaway || S.wild.place
      const words = t('A {wild} (Lv. {level}) appeared!', { wild: wildName(), level: S.wild.level }) + daily + bug + hooked + ghost + asleep + facing + cheer + yours + battleHint()
      if (noted) toast($, words)
      else smallToast($, words)
    }
    const lore = [
      S.wild.bug ? 'bug' : S.wild.fished ? 'fishing' : S.wild.story && !S.wild.place && Object.hasOwn(SPECIAL_HOW, S.wild.mon) ? specialLore(S.wild.mon) : legend ? legendLore(S.wild.key) : null,
      S.wild.variant === 'shiny' ? 'shiny' : null,
      S.wild.daily ? 'daily' : null,
      cheering.length > 0 ? 'buddyHelp' : null,
    ]
    for (const id of lore.filter(Boolean)) oakExplains($, id).catch((err) => logOnce($, err))
    if (!S.wild.ghost && !S.wild.pink) tip($, 'wild', t(wildTip())).catch((err) => logOnce($, err))
    note($, S.wild.bug ? 'bug' : 'wild', (S.wild.bug ? t('A Bug crawled out of a failed command: ') : S.wild.fished ? t('Fished up with the {rod}: ', { rod: itemName(S.wild.fished) }) : '') + t('a {wild} (Lv. {level}) appeared', { wild: wildName(), level: S.wild.level }), S.wild.ghost ? null : S.wild.mon)
    // A ghost unknown is no mon seen
    if (!S.wild.ghost) markDex($, S.wild.key, { seen: S.nowMs }).catch((err) => logOnce($, err))
    // A special mon comes with its story, and counts for the year
    if (S.wild.story && !S.wild.spirit) tally($, 'specials', S.wild.mon)
    if (S.wild.runaway) metRunaway($, S.wild.mon).catch((err) => logOnce($, err))
    // A roaming beast met for the first time is gone at once, its toast telling so
    if (S.wild.flees) fleeWild($, true)
  } else if (result.event === 'caught') {
    // Caught, an Unown Elm's line called is owed no more, whatever ends its stay on the scene
    S.wild.called = false
    caughtFoe($, S.wild).catch((err) => logOnce($, err))
  } else if (result.event === 'brokefree') {
    toast($, t(BROKE_FREE[S.wild.throw.shakes]))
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
  await markDex($, caught.key, { caught: S.nowMs, ...(caught.variant === 'shiny' ? { shiny: true } : {}), ...(caught.story ? { story: caught.story } : {}), ...(caught.caughtAt ? { caughtAt: caught.caughtAt } : {}) })
  await freshen($, [species])
  // A guest of the kind, shown in Free or Cozy mode, gives its place to the one caught, the items
  // it held going back in the Bag
  if (isGuest(species)) await giveUpRecord($, species)
  if (hasRunAway(species)) {
    takeBack(species)
    if (species !== S.mon) S.stats[species] = { ...S.stats[species], parked: true }
    await saveRecords($, [species])
    $.ui.invalidate('ui.render')
    return 'back'
  }
  if (isDead(species)) await giveUpRecord($, species)
  if (caught.key === 'porygon') oakExplains($, PORYGON_LORE).catch((err) => logOnce($, err))
  if (S.stats[species]) {
    await renewBall($, species, caught.ball)
    return 'known'
  }
  // One met above its first level keeps the level it joined at, so Trainer XP counts only the
  // levels it grows with you
  const level = caught.level ?? startLevel(species)
  // The ball it was caught in kept with it, the Friend Ball's mon a friend at once; one hatched or
  // given in a Poké Ball, so only a mon from before balls were noted has none
  const caughtIn = caught.ball ?? BALLS[0].name
  const ball = { ball: caughtIn, ...(caughtIn === 'Friend Ball' ? { friendship: FRIEND_BALL_FRIENDSHIP } : {}) }
  S.stats[species] = { xp: xpAt(level), caught: true, met: S.nowMs, ...(level > startLevel(species) ? { joined: level } : {}), ...(species === S.mon ? {} : { parked: true }), ...ball }
  await saveRecords($, [species])
  // A new one of the kind starts its bonds over, whatever one released before had
  await forgetBonds($, species)
  dayMoment($, 'new', species)
  return 'joined'
}

// A kind caught again, from 1.4.5: one in the party now, or on show, keeps the one it has for good,
// one from before mons kept theirs the Poké Ball it's told in; one never joined to the party rises
// to a prized ball caught in, from 1.4.8, its plain one kept against another plain one, as
// withBallRisen has it. The record as it becomes, or itself unchanged
export function renewedBall(record, ball, joined) {
  if (!ball || record.ballKept) return record
  return joined ? withBallKept(record) : withBallRisen(record, ball)
}
async function renewBall($, name, ball) {
  const record = renewedBall(S.stats[name], ball, name === S.mon || inParty(name))
  if (record === S.stats[name]) return
  S.stats[name] = record
  await saveRecords($, [name])
}

// A record given up for a fresh one, the items it held back in the Bag
async function giveUpRecord($, name) {
  await putBack($, heldItems(S.stats[name]))
  delete S.stats[name]
}

// A Master Ball thrown and holding, one more spent than the store has, whatever this session
// synced since
async function spendMasterBall($) {
  const spent = ballsUsedOf(await $.store.get(MASTER_BALL_KEY)) + 1
  S.masterBallsUsed = Math.max(S.masterBallsUsed, spent)
  await $.store.set(MASTER_BALL_KEY, spent)
}

async function caughtFoe($, caught) {
  // Whether it leaves a chain of another species be, as it stood when caught, before the quest
  // it may finish moves on
  const plain = plainWild(caught)
  const name = caught.letter ? letterName(caught.letter) : displayName(caught.mon)
  const dex = await $.store.get(DEX_KEY)
  const first = !isCaught(dex?.[caught.key])
  // Where it was caught: a legend's or a Lapras's own place, as it came there, else the place the
  // day's wild mons come from, a trip's or the journey's
  const own = Object.values(REGIONS)
    .flatMap((region) => region.places)
    .find((place) => caught.place === place.icon + ' ' + place.name)
  const place = (own ?? visitNow())?.name
  const kept = await keepCaught($, { ...caught, caughtAt: place })
  // An Unown's letter goes in the Unown Report, a new one told in place of the Box knowing Unown
  const letters = caught.letter ? await reportLetter($, caught.letter, caught.variant === 'shiny' && !caught.runaway) : null
  callForCaught(caught, first)
  if (caught.grove) S.groveOver = 'caught'
  if (caught.masterBall) spendMasterBall($).catch((err) => logOnce($, err))
  if (kept === 'back') toast($, t('Gotcha! {name} came back to you.', { name: nameOf(caught.mon) }))
  else if (letters !== null && (kept === 'known' || letters > 1)) toast($, t('Gotcha! {name} was caught! A new letter for your Unown Report: {n} of {total}.', { name, n: letters, total: reportGlyphs(S.unown).length }))
  else if (kept === 'known') smallToast($, t("Gotcha! {name} was caught! {name} is already in your box, so it's marked in your Pokédex.", { name }))
  else toast($, t('Gotcha! {name} was caught! It joined your box.', { name }))
  if (kept === 'joined') tip($, 'catch', t(bySurface('Caught mons join your box, and a click on one in the Box tab puts it on show in place of yours.', 'Caught mons join your box, and /pokemon <name> puts one on show in place of yours.'))).catch((err) => logOnce($, err))
  callBuddy('cheer')
  const shiny = caught.variant === 'shiny'
  if (kept !== 'back') tally($, 'caught')
  if (kept !== 'back') sawCaught(caught.mon, place)
  if (kept !== 'back') wildCaughtNow($).catch((err) => logOnce($, err))
  if (kept !== 'back' && caught.variant === 'shiny') tally($, 'shiny')
  if (kept !== 'back') questEvent($, 'caught', caught.mon)
  if (kept !== 'back') chainCaught($, caught, plain).catch((err) => logOnce($, err))
  if (kept !== 'back') errandEvent($, 'caught', caught.mon)
  if (kept !== 'back' && caught.autoThrown) keepAwayCatch($, caught.mon, shiny, first).catch((err) => logOnce($, err))
  const story = caught.story ? '. ' + caught.story : ''
  note($, shiny ? 'shiny' : 'catch', (kept === 'back' ? t('{name} came back to you', { name: nameOf(caught.mon) }) : shiny ? t('Caught a shiny {name}', { name }) : t('Caught a wild {name}', { name })) + story, caught.mon)
  if (caught.daily) note($, 'catch', t('🌟 Caught the mon of the day: {name}', { name }), caught.mon)
  if (caught.daily) tally($, 'dailies')
  await giveItem($, dropFor('catch', caught.tier ?? tierOf(caught.mon), Math.random), t('held by the wild {name}', { name }))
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
  if (tellsMove(S.wild.moveTold)) smallToast($, t('{name} used {move}!', { name: nameOf(name), move: move.name }))
  S.wild = { ...S.wild, charge: S.wild.charge - 1, moveTold: true }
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

// Once a battle, a buddy close enough to the mon and to you joins its move from its row; in a
// double battle, as Luana's, a buddy helping joins every move, told the first time
const doubleBuddy = () => (trainerOf(S.wild)?.double ? (helpers().find((b) => !b.attack && !b.food) ?? null) : null)
function combo($) {
  const told = Boolean(S.wild.combo) || (trainerOf(S.wild)?.double && S.wild.trainer.index > 0)
  const b = doubleBuddy() ?? comboBuddy()
  if (!b) return
  const moves = foeMoves(b.name)
  joinCombo(b, moves[Math.floor(Math.random() * moves.length)])
  S.attack.combo = b.name
  if (!told) smallToast($, '💥 ' + t('{a} and {b} attack together!', { a: nameOf(S.mon), b: nameOf(b.name) }))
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
  if (S.wild.trainer) return gymHit($, hp)
  const stay = hp === 0 ? wornOutTicksOf(S.wild, TICK_MS) : stayTicksOf(S.wild, TICK_MS)
  S.wild = { ...S.wild, hp, hitAt: S.tick, leaveAt: S.tick + stay }
  // A ghost of the story worn out finds its rest
  if (hp === 0 && S.wild.spirit) return void calmSpirit($).catch((err) => logOnce($, err))
  const pink = hp === 0 && S.wild.pink === true
  if (pink) toast($, '🌸 ' + t('The pink {name} has had enough and trots back to its berries, waving. What a battle!', { name: displayName(S.wild.mon) }))
  else if (hp === 0) toast($, (S.wild.bug ? t('Bug fixed!') + ' ' : '') + t('Wild {name} is worn out!', { name: displayName(S.wild.mon) }) + (!isAuto('catch') ? ' ' + t(termWords({ says: 'Throw a ball with the Catch button.', term: 'Throw a ball with /pokemon catch.' })) : chainHoldsWild(S.wild) ? ' ' + t(termWords({ says: 'Auto catch skips it to keep your {name} chain ({n}). The Catch button still works, but ends the chain.', term: 'Auto catch skips it to keep your {name} chain ({n}). /pokemon catch still works, but ends the chain.' }), { n: S.catchChain.n, name: displayName(S.catchChain.key) }) : ''))
  if (hp === 0) questEvent($, 'wornOut')
  // Worn out with no hit taken, while wild mons hit back, is a clean win
  if (hp === 0 && S.foesFight && !S.wild.hurt) errandEvent($, 'cleanWin')
  // Protected, a pink one goes home at once, counting for the day's quests as a catch would
  if (pink) {
    questEvent($, 'caught', S.wild.mon)
    return fleeWild($, true)
  }
  if (hp === 0 && S.wild.bug) {
    note($, 'bug', t('Bug fixed: wild {name} is worn out', { name: displayName(S.wild.mon) }), S.wild.mon)
    giveItem($, dropFor('bug', 'common', Math.random), t('where the Bug was')).catch((err) => logOnce($, err))
    countUp($, BUGS_FIXED_KEY).catch((err) => logOnce($, err))
    markDay($, 'bug').catch((err) => logOnce($, err))
    tally($, 'bugsFixed')
    questEvent($, 'bugFixed')
  }
}

// A command failing again heals a Bug as much as a move would hurt it
function healFoe($) {
  const hp = Math.min(S.wild.maxHp, Math.round(S.wild.hp + damageOf(S.wild, 1, Math.random())))
  S.wild = { ...S.wild, hp, leaveAt: S.tick + stayTicksOf(S.wild, TICK_MS) }
  smallToast($, t('Another error! Wild {name} grows stronger.', { name: displayName(S.wild.mon) }))
}

const BUG_ODDS = 1 / 3
const BUG_GAP_MS = 10 * 60 * 1000

// A failed command now and then calls a wild Bug-type mon, a bug in the code. While it
// stands in battle, each call that works hits it as a move would, and each command
// that fails heals it.
export async function bugAfter($, tool, failed) {
  if (S.wild?.bug && S.wild.phase === 'battle') {
    if (!failed) hitFoe($, 1)
    else if (SHELL_TOOLS.includes(tool) && S.wild.hp > 0) healFoe($)
    return
  }
  if (!failed || !SHELL_TOOLS.includes(tool) || !S.bugsOn || stripTaken() || isTuckedIn() || isAsleep() || isDown() || focusOn() || inPast()) return
  const now = await $.clock.now()
  if (now - S.lastBugAt < BUG_GAP_MS || Math.random() >= BUG_ODDS) return
  const dex = await $.store.get(DEX_KEY)
  const pick = metPick(pickWild(Math.random, wildWith(WILD_BUGS, dex)))
  if (await shinyRoll($, pick, dex)) pick.variant = 'shiny'
  markNewKind(pick, dex)
  const visit = visitOf(pick)
  if (!visit || stripTaken()) return
  S.lastBugAt = now
  S.wild = { ...newWild(pick, Math.floor(Math.random() * 0x7fffffff)), ...visit, bug: true }
}

// A sleeping foe wakes, how saying why, and then fights and leaves as any foe does
export function wakeFoe($, how) {
  S.wild = { ...S.wild, asleep: false, wokeAt: S.tick, leaveAt: S.tick + stayTicksOf(S.wild, TICK_MS) }
  toast($, t('The wild {name} {how} and wakes up! It looks ready for a fight.', { name: displayName(S.wild.mon), how: t(how) }))
  $.ui.invalidate('ui.render')
}
