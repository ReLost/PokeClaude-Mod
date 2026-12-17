// The mons growing: XP for an answered turn, levels and their milestones, friendship, the
// care owed for a pet or a berry, how tired a full context makes the mon, and the Trainer
// Card's unlocks.

import { autoEvolves } from '../autopilot.js'
import { BUDDY_LEVEL, BUDDY_XP_SHARE, callBuddy, canShowBuddy } from '../buddy.js'
import { QUIET_UNLOCKS, RECORD_KEYS, renamedUnlocks, unlockName, unlocksOf, withToolTotals } from '../card.js'
import { LONGEST_TURN_MS } from '../constants.js'
import { activeEvent } from '../events.js'
import { friendshipEvolutionOf, levelEvolutionOf } from '../evolutions.js'
import { DOZE_STAGE, tirednessOf } from '../fatigue.js'
import { dropFor, LUCKY_XP, SOOTHE_FRIENDSHIP } from '../items.js'
import { careOf, turnXp, xpAt } from '../levels.js'
import { bumpStat, PET_HAPPINESS, statNow } from '../meters.js'
import { ICE_CREAM_FRIENDSHIP, ICE_CREAM_PETS } from '../icework.js'
import { hpOf, withHp } from '../hp.js'
import { andList, displayName } from '../names.js'
import { bumpFriendship, dueEvolution, EVOLVE_FRIENDSHIP, favoriteBerryOf, FRIENDSHIP, friendshipOf, friendshipWords, knownMoves, levelOf, movesLearnedSince, nameOf, ownsKind, readyToEvolve, ribbonsAt, ribbonTitle, togetherOf, tricksOf, xpOf } from '../records.js'
import { journeyRegion, placeKey, realPlaceIndex } from '../routes.js'
import { S } from '../state.js'
import { isDown, isFainted, isGone, isPetted, markActive } from '../status.js'
import { berryTitle, CARD_CONTEXT_STEP } from '../texts.js'
import { TM_USES, withToolCalls } from '../tms.js'
import { isOpen } from '../trainerlevel.js'
import { bySurface } from '../surface.js'
import { changeTurns, giveItem, spendTurn } from './bag.js'
import { wakeFoe } from './battling.js'
import { markDay } from './archiving.js'
import { logOnce } from './errors.js'
import { oakExplains, offerBuddy } from './lore.js'
import { note, tally } from './journaling.js'
import { freshen, saveRecords, saveStats } from './saving.js'
import { tabsChanged } from './panes.js'
import { smallToast, toast } from './toasts.js'
import { errandEvent } from './errands.js'
import { questEvent } from './quests.js'
import { tip } from './tips.js'
import { t } from '../i18n.js'
import { researchSaw } from '../research.js'
import { dayKey } from '../dates.js'
import { BOX_PANE_ID } from './paneids.js'
import { FEEDS_KEY, LUCKY_KEY, RESTED_KEY, SOOTHE_KEY, TOOL_TOTALS_KEY, UNLOCKED_KEY } from '../storekeys.js'

// How full this session's context is, read every few seconds, tires the mon to match, as
// fatigue.js has it. Past the last stage it says once that /compact would help, and the
// context emptying, by a /clear or a compact, wakes it refreshed. A compact shows in the
// reading once the next turn ends. The mod hooks no session.compact: a policy plugin some
// organizations run takes that event past the user plugins' hooks.
export async function checkTiredness($) {
  const { context } = await $.session.usage()
  const percent = context.percent ?? 0
  // Only the mon's card shows it, by tens, in the pane and the Box, so only a new ten draws them again
  const shown = (p) => (p === null ? null : Math.round(p / CARD_CONTEXT_STEP))
  if (shown(percent) !== shown(S.contextPercent)) tabsChanged([BOX_PANE_ID])
  S.contextPercent = percent
  const stage = tirednessOf(percent)
  if (stage === S.tiredness) return
  if (stage === 0) return wakeRefreshed($)
  if (stage >= DOZE_STAGE && !S.compactHinted) {
    S.compactHinted = true
    smallToast($, t('{name} can barely keep its eyes open. /compact would refresh it.', { name: nameOf(S.mon) }))
  }
  if (S.tiredness === 0) oakExplains($, 'tired').catch((err) => logOnce($, err))
  S.tiredness = stage
  S.nextYawnAt = null
  $.ui.invalidate('ui.render')
}

// The mon on show counts a turn's tool calls, { tool: count }, toward the moves TMs teach, as
// tms.js has it, and learns the ones it reached
export async function teachMoves($, calls) {
  if (Object.keys(calls).length === 0 || !S.stats[S.mon] || isGone(S.mon)) return
  await freshen($, [S.mon])
  // Gone from the store meanwhile, as evolved or released in another session
  if (!S.stats[S.mon]) return
  const { record, learned } = withToolCalls(S.stats[S.mon], calls, knownMoves(S.mon).map((m) => m.name))
  S.stats[S.mon] = record
  await saveRecords($, [S.mon])
  for (const move of learned) {
    smallToast($, '💿 ' + t('{name} learned {move}! {uses} calls of its tool taught it, as a TM would.', { name: nameOf(S.mon), move, uses: TM_USES }))
    note($, 'tm', t('{name} learned {move} by TM', { name: nameOf(S.mon), move }), S.mon)
  }
}

// A move the mon named learns from a gym's TM, kept with the moves its tools taught it, and
// its calls toward the move dropped; from says whose, like "from Leader Brock's TM"
export async function learnMove($, name, move, from) {
  await freshen($, [name])
  if (!S.stats[name]) return false
  const { tm, ...record } = S.stats[name]
  const { [move]: _, ...counting } = tm ?? {}
  S.stats[name] = { ...record, ...(Object.keys(counting).length > 0 ? { tm: counting } : {}), learned: [...(record.learned ?? []), move] }
  await saveRecords($, [name])
  note($, 'tm', t('{name} learned {move} {from}', { name: nameOf(name), move, from }), name)
  return true
}

// A tired mon wakes with a hop
function wakeRefreshed($) {
  if (S.wild?.asleep) wakeFoe($, 'stirs as the room empties')
  const tired = S.tiredness
  S.tiredness = 0
  S.yawnUntil = 0
  S.nextYawnAt = null
  S.compactHinted = false
  if (tired === 0) return
  S.hopStart = S.tick
  markActive()
  // Rested, it earns more XP for a while, the longer the more tired it was, as saved, so a
  // reload keeps it
  const turns = RESTED_TURNS[tired]
  S.restedTurns = turns
  changeTurns($, RESTED_KEY, () => turns).catch((err) => logOnce($, err))
  smallToast($, t('{name} wakes up refreshed! Well rested, it earns half again the XP for {turns} turns.', { name: nameOf(S.mon), turns }))
  oakExplains($, 'rested').catch((err) => logOnce($, err))
  note($, 'rested', t('{name} woke up refreshed: half again the XP for {turns} turns', { name: nameOf(S.mon), turns }), S.mon)
  $.ui.invalidate('ui.render')
}

// A turn's tool calls and test runs added to the totals the work ribbons count, as last saved
export async function countTools($, calls, tests) {
  const saved = await $.store.get(TOOL_TOTALS_KEY)
  const totals = withToolTotals(saved, calls, tests)
  // A turn that counted none leaves them as saved, the save not written for it
  if (JSON.stringify(totals) !== JSON.stringify(saved)) await $.store.set(TOOL_TOTALS_KEY, totals)
}

// What the Trainer Card has unlocked since the last turn ended, in one toast, those told as
// they're done in the Journal alone. The first
// time, with nothing saved yet, it notes what's there without a word.
export async function announceUnlocks($) {
  const saved = await $.store.get(UNLOCKED_KEY)
  // Old badges kept as unlocks are saved under their ribbons' names
  const known = Array.isArray(saved) ? renamedUnlocks(saved) : saved
  const renamed = Array.isArray(known) && known.some((name, i) => name !== saved[i])
  const values = await Promise.all(RECORD_KEYS.map((key) => $.store.get(key)))
  const save = Object.fromEntries(RECORD_KEYS.map((key, i) => [key, values[i]]))
  const now = unlocksOf(save)
  const fresh = Array.isArray(known) ? now.filter((name) => !known.includes(name)) : []
  if (Array.isArray(known) && fresh.length === 0 && !renamed) return
  await $.store.set(UNLOCKED_KEY, [...new Set([...(Array.isArray(known) ? known : []), ...now])])
  const told = fresh.filter((name) => !QUIET_UNLOCKS.includes(name))
  // Toasted only with the Card open to look at, and not in Cozy mode, which sets it aside
  if (told.length > 0 && isOpen('card') && !S.cozy) toast($, t('Unlocked on your Trainer Card: {names}!', { names: andList(told.map(unlockName)) }))
  for (const name of fresh) {
    await note($, 'unlock', t('Unlocked {name}', { name: unlockName(name) }))
    await giveItem($, dropFor('unlock', 'common', Math.random), t('for the {name}', { name: unlockName(name) }))
  }
}

// Friendship changes by amount, never past most, and the journal notes it passing into other words
export function befriend($, name, amount, most = Infinity) {
  const was = friendshipWords(name)
  const before = friendshipOf(name)
  const knew = tricksOf(name)
  // A Soothe Bell's turns wait out Cozy mode, as a Lucky Egg's do
  const soothed = amount > 0 && name === S.mon && S.sootheTurns > 0 && !S.cozy
  // An event like Valentine's Day grows friendship faster
  const boost = amount > 0 ? (activeEvent(S.nowMs)?.friendship ?? 1) : 1
  bumpFriendship(name, Math.min((soothed ? amount * SOOTHE_FRIENDSHIP : amount) * boost, Math.max(0, most - friendshipOf(name))))
  const now = friendshipWords(name)
  if (now !== was) note($, 'friend', t('{name} is now {words}', { name: nameOf(name), words: t(now) }), name)
  const told = S.stats[name]?.tricks ?? knew
  const fresh = tricksOf(name).filter((t) => !told.includes(t))
  if (S.stats[name] && (fresh.length > 0 || !S.stats[name].tricks)) S.stats[name] = { ...S.stats[name], tricks: [...told, ...fresh] }
  for (const trick of fresh) {
    // One not on show, as on the ranch, says it small
    const learned = '🎩 ' + t('{name} learned a trick: the {trick}!', { name: nameOf(name), trick: t(trick) }) + ' ' + (name === S.mon ? t('Pet it now and then to see it.') : t('Pet it now and then on show to see it.'))
    if (name === S.mon) toast($, learned)
    else smallToast($, learned)
    note($, 'friend', t('{name} learned a trick: the {trick}', { name: nameOf(name), trick: t(trick) }), name)
    oakExplains($, 'trick').catch((err) => logOnce($, err))
  }
  // Its friendship come to the mark of an evolution by friendship
  if (name === S.mon && before < EVOLVE_FRIENDSHIP && friendshipOf(name) >= EVOLVE_FRIENDSHIP && friendshipEvolutionOf(name, S.nowMs)) evolutionDueNow($)
}

// A berry a mon loves grows its friendship twice as much, and it hops for it; the first one it
// eats tells you which it is

export const STAT_REDRAW_TICKS = 1200

// Fill the meters once the berry is eaten or the hearts have floated away, not when
// asked, for the mon or the buddy that was fed or petted, a meter no higher than upTo
// A pet with an Ice Cream from the stand fills ICE_CREAM_PETS times as much and grows a little more
// friendship
const pettedOwed = (name, upTo, treat = false) => ({ name, happiness: PET_HAPPINESS * (treat ? ICE_CREAM_PETS : 1), friendship: FRIENDSHIP.pet + (treat ? ICE_CREAM_FRIENDSHIP : 0), upTo })
export const monPetted = () => {
  S.owed.push(pettedOwed(S.pettingFills, S.pettingUpTo, S.pettingTreat))
  S.pettingFills = null
  S.pettingTreat = false
}
export function stepOwed($) {
  if (S.pettingFills && !isPetted()) monPetted()
  for (const b of S.buddies) {
    if (b.pettingFillsAt == null || S.tick < b.pettingFillsAt) continue
    S.owed.push(pettedOwed(b.name, b.pettingUpTo))
    b.pettingFillsAt = null
  }
  // What comes owed while a payment awaits waits for it, so their counts don't race
  if (S.owed.length === 0 || S.paying > 0) return
  // Counted while it awaits, so what reads the meters knows a gain is on its way
  S.paying += 1
  payOwed($, S.owed.splice(0))
    .catch((err) => logOnce($, err))
    .finally(() => (S.paying -= 1))
}

// Every gain owed paid now, a pet's whose hearts still float too, as a session ends
export async function settleOwed($) {
  if (S.pettingFills) monPetted()
  for (const b of S.buddies.filter((b) => b.pettingFillsAt != null)) {
    S.owed.push(pettedOwed(b.name, b.pettingUpTo))
    b.pettingFillsAt = null
  }
  if (S.owed.length > 0) await payOwed($, S.owed.splice(0))
}

async function payOwed($, gains) {
  S.nowMs = await $.clock.now()
  const asked = [...new Set(gains.map((g) => g.name))]
  const had = new Set(asked.filter((name) => S.stats[name]))
  await freshen($, asked)
  // The mon on show is kept even with no record yet, as a pet or a feed starts its record, but
  // not one whose record went meanwhile, as evolved or released in another session, never brought
  // back as a new one
  const kept = (name) => S.stats[name] || (name === S.mon && !had.has(name))
  const names = asked.filter(kept)
  const live = gains.filter((g) => kept(g.name))
  // A gain that fills no higher than upTo, as an auto's does, and finds its meter there already,
  // another session's auto having got to it first, gives nothing: no friendship either
  const lands = new Set(live.filter(({ name, friendship, upTo, fed, berry, heal, ...meters }) => upTo == null || Object.keys(meters).some((key) => statNow(name, key) < upTo)))
  for (const gain of live) {
    const { name, friendship, upTo, fed, berry, heal, ...meters } = gain
    for (const [key, amount] of Object.entries(meters)) bumpStat(key, upTo == null ? amount : Math.min(amount, Math.max(0, upTo - statNow(name, key))), name)
    if (friendship && lands.has(gain)) befriend($, name, friendship)
    if (heal && S.stats[name]) S.stats[name] = withHp(name, hpOf(name) + heal)
  }
  const lovedGains = live.filter((g) => g.fed && lands.has(g) && g.berry === favoriteBerryOf(g.name))
  // A pet, and a favorite berry eaten, each a task of its kind's research
  for (const { name } of live.filter((g) => !g.fed && g.friendship && lands.has(g))) researchSaw(name, 'pet')
  for (const { name } of lovedGains) researchSaw(name, 'berry')
  for (const { name, friendship } of lovedGains) {
    befriend($, name, friendship)
    if (name === S.mon) S.hopStart = S.tick
  }
  const found = [...new Set(lovedGains.map((g) => g.name))].filter((name) => S.stats[name]?.lovesBerry !== favoriteBerryOf(name))
  for (const name of found) S.stats[name] = { ...S.stats[name], lovesBerry: favoriteBerryOf(name) }
  await saveRecords($, names)
  for (const name of found) {
    toast($, '💖 ' + t("{name}'s favorite berry is the {berry}!", { name: nameOf(name), berry: berryTitle(favoriteBerryOf(name)) }))
    note($, 'friend', t("{name}'s favorite berry is the {berry}", { name: nameOf(name), berry: berryTitle(favoriteBerryOf(name)) }), name)
    oakExplains($, 'favorite').catch((err) => logOnce($, err))
  }
  $.ui.invalidate('ui.render')
  // A feed counts once its berry is eaten: for the card, the day's quests, and the errands
  for (const { name } of gains.filter((g) => g.fed)) {
    await $.store.set(FEEDS_KEY, (Number(await $.store.get(FEEDS_KEY)) || 0) + 1)
    await markDay($, 'feed')
    questEvent($, 'feed', name)
    errandEvent($, 'care')
  }
}

// An answered turn earns XP, scaled by care, and each buddy out earns BUDDY_XP_SHARE of it.
// A level-up toasts the new level once, and an evolution it reaches is due for the mon.
// Gives the mons that spent the turn with you, for the day's tally.
// The rested turns by how tired the mon was: past 60%, 80%, and 95% of the context
const RESTED_TURNS = [0, 5, 10, 15]
const RESTED_XP = 1.5
// A turn spent cared for, both meters at CARED_FOR or more, and each level grown bring the
// mon closer, and each level a buddy grows brings that buddy closer.
const CARED_FOR = 50
export async function gainXp($, durationMs) {
  S.nowMs = await $.clock.now()
  const buddies = S.buddies.filter(canShowBuddy).map((b) => b.name)
  // Well rested, after a compact woke it, it earns half again the XP for the turns RESTED_TURNS gives
  const rested = Number(await $.store.get(RESTED_KEY)) || 0
  // A Lucky Egg used doubles it for LUCKY_TURNS turns, and a Soothe Bell the friendship
  // In Cozy mode, with items set aside, their turns wait for another mode
  const lucky = S.cozy ? 0 : Number(await $.store.get(LUCKY_KEY)) || 0
  const soothe = S.cozy ? 0 : Number(await $.store.get(SOOTHE_KEY)) || 0
  // Nothing awaits between taking the records fresh and saving them, so XP another session
  // saves meanwhile isn't written over
  const had = Boolean(S.stats[S.mon])
  await freshen($, [S.mon, ...buddies])
  // The mon on show gone from the store meanwhile, as evolved or released in another session,
  // gets nothing, never brought back as a new one; the sync follows it
  if (isDown() || (had && !S.stats[S.mon])) return []
  // The mon the turn's XP goes to, as a switch landing while it saves leaves it a buddy or boxed
  const mon = S.mon
  const was = levelOf(mon)
  const care = S.needsOn ? careOf(statNow(S.mon, 'food'), statNow(S.mon, 'happiness')) : 1
  const caredFor = !S.needsOn || (statNow(S.mon, 'food') >= CARED_FOR && statNow(S.mon, 'happiness') >= CARED_FOR)
  S.sootheTurns = soothe
  const gained = Math.round(turnXp({ level: was, durationMs, care }) * (rested > 0 ? RESTED_XP : 1) * (lucky > 0 ? LUCKY_XP : 1))
  S.stats[S.mon] = { ...S.stats[S.mon], xp: xpOf(S.mon) + gained }
  befriend($, S.mon, (caredFor ? FRIENDSHIP.turn : 0) + FRIENDSHIP.level * (levelOf(S.mon) - was))
  const earning = buddies.filter((name) => S.stats[name] && !isFainted(name))
  const levels = new Map(earning.map((name) => [name, levelOf(name)]))
  for (const name of earning) {
    S.stats[name] = { ...S.stats[name], xp: xpOf(name) + Math.round(gained * BUDDY_XP_SHARE) }
    befriend($, name, FRIENDSHIP.level * (levelOf(name) - levels.get(name)))
  }
  for (const name of [S.mon, ...earning]) spendTogether($, name, durationMs)
  await saveStats($, [S.mon, ...earning])
  if (rested > 0) S.restedTurns = await spendTurn($, RESTED_KEY)
  if (lucky > 0) S.luckyTurns = await spendTurn($, LUCKY_KEY)
  if (soothe > 0) S.sootheTurns = await spendTurn($, SOOTHE_KEY)
  if (rested > 0 || lucky > 0 || soothe > 0) $.ui.invalidate('ui.render')
  for (const [name, from] of [[mon, was], ...levels]) {
    // Evolved or released while the turn saved, its record is gone, and it grew nothing here
    if (!S.stats[name]) continue
    if (name === S.mon) monGrew($, from)
    else buddyGrew($, name, from)
  }
  return [mon, ...earning]
}

// A turn spent with you, on show or as a buddy, in the mon's diary: its time, the turn, the
// day, once a day, and the time at today's place. A ribbon its hours earn is told, but not
// in Cozy mode.
function spendTogether($, name, turnMs) {
  const durationMs = Math.min(turnMs, LONGEST_TURN_MS)
  const was = togetherOf(name) ?? { ms: 0, turns: 0, days: 0, day: null }
  const day = dayKey(S.nowMs)
  const place = realPlaceIndex() >= 0 ? placeKey(journeyRegion(), realPlaceIndex()) : null
  const places = place !== null ? { ...was.places, [place]: (Number(was.places?.[place]) || 0) + durationMs } : was.places
  S.stats[name] = {
    ...S.stats[name],
    together: { ms: was.ms + durationMs, turns: was.turns + 1, days: was.days + (was.day === day ? 0 : 1), day, ...(places ? { places } : {}) },
  }
  if (S.cozy || !isOpen('collection')) return
  const had = ribbonsAt(was.ms).length
  for (const ribbon of ribbonsAt(was.ms + durationMs).slice(had)) {
    toast($, '🎀 ' + t('{name} earned the {ribbon}: {hours} h of work together!', { name: nameOf(name), ribbon: ribbonTitle(ribbon), hours: ribbon.hours }))
    note($, 'ribbon', t('{name} earned the {ribbon}, {hours} h of work together', { name: nameOf(name), ribbon: ribbonTitle(ribbon), hours: ribbon.hours }), name)
  }
}

// A party mon earns XP for the subagent it came out for, id, as an answered turn of its own
// that long, once the subagent is done
export async function crewXp($, id, durationMs) {
  const name = S.crew.find((m) => m.id === id)?.mon
  if (!name) return
  S.nowMs = await $.clock.now()
  await freshen($, [name])
  if (!S.stats[name] || isFainted(name) || isGone(name)) return
  const was = levelOf(name)
  S.stats[name] = { ...S.stats[name], xp: xpOf(name) + turnXp({ level: was, durationMs, care: 1 }) }
  befriend($, name, FRIENDSHIP.level * (levelOf(name) - was))
  await saveStats($, [name])
  buddyGrew($, name, was)
}

// A trainee at the dojo grows by xp, never past xpMost, and by friendship, never past
// friendshipMost; a level it grew told quietly, with the moves it learned, and no evolution ever
// coming due by it, so training is never a way to evolve
export async function trainedXp($, name, { xp, xpMost, friendship = 0, friendshipMost = Infinity }) {
  S.nowMs = await $.clock.now()
  await freshen($, [name])
  if (!S.stats[name] || isFainted(name) || isGone(name)) return
  const was = levelOf(name)
  S.stats[name] = { ...S.stats[name], xp: Math.max(xpOf(name), Math.min(xpOf(name) + xp, xpMost)) }
  const grows = Math.min(friendship + FRIENDSHIP.level * (levelOf(name) - was), friendshipMost - friendshipOf(name))
  // An event's boost to friendship kept short of it too
  if (grows > 0) befriend($, name, grows, friendshipMost)
  await saveStats($, [name])
  const level = levelOf(name)
  if (level === was) return
  smallToast($, t('{name} grew to Lv. {level} in training!', { name: nameOf(name), level }))
  announceMoves($, name, was)
  noteMilestone($, name, was)
  tally($, 'levels', name, level - was)
  $.ui.invalidate('ui.render')
}

// A spar with a buddy earns the mon on show and the buddy a hundredth of a level each
const SPAR_SHARE = 0.01
export async function sparXp($, buddy) {
  S.nowMs = await $.clock.now()
  const asked = [S.mon, buddy].filter((name) => S.stats[name] && !isFainted(name) && !isGone(name))
  await freshen($, asked)
  const names = asked.filter((name) => S.stats[name])
  const was = Object.fromEntries(names.map((name) => [name, levelOf(name)]))
  for (const name of names) S.stats[name] = { ...S.stats[name], xp: xpOf(name) + Math.max(1, Math.round((xpAt(was[name] + 1) - xpAt(was[name])) * SPAR_SHARE)) }
  await saveStats($, names)
  for (const name of names) {
    if (name === S.mon) monGrew($, was[name])
    else buddyGrew($, name, was[name])
  }
}

// An evolution come due saved on the mon's record, so it plays once the mon is shown and free,
// even in a session started after this one closed
function oweEvolution($, name, into) {
  S.stats[name] = { ...S.stats[name], evolveOwed: into }
  saveStats($, [name]).catch((err) => logOnce($, err))
}
// An evolution the mon on show already owes, as a trade's, comes as at a switch; else, with
// autoevolve on, one it reached by other than a level, as an Everstone taken back past its level or
// friendship come to its mark, is due as a level's is, unless /pokemon stop held that one back
export function evolutionDueNow($) {
  if (S.evolveDue || S.evolving) return
  S.evolveDue = dueEvolution()
  if (S.evolveDue || !autoEvolves()) return
  const into = readyToEvolve()
  if (!into || S.stats[S.mon]?.evolveStopped === into) return
  S.evolveDue = into
  oweEvolution($, S.mon, into)
}

// The mon on show that grew past was toasts its new level once, and an evolution it
// reached is due, or waits for /pokemon evolve with autoevolve off
export function monGrew($, was) {
  const level = levelOf(S.mon)
  if (level === was) return
  // A level alone is a small toast in Cozy mode, kept quiet; its evolution never is
  const grew = t('{name} grew to Lv. {level}!', { name: nameOf(S.mon), level })
  if (S.cozy) smallToast($, grew)
  else toast($, grew)
  tip($, 'level', t('Each turn Claude answers gives your mon XP. Its levels bring new moves and, in time, an evolution.')).catch((err) => logOnce($, err))
  announceMoves($, S.mon, was)
  callBuddy('cheer')
  noteMilestone($, S.mon, was)
  tally($, 'levels', S.mon, level - was)
  buddyReady($, level, was)
  $.ui.invalidate('ui.render')
  const into = readyToEvolve()
  if (!into) return
  if (autoEvolves()) {
    S.evolveDue = into
    oweEvolution($, S.mon, into)
  } else {
    toast($, t(bySurface('{name} is ready to evolve into {into}! The ✨ button under the scene lets it.', '{name} is ready to evolve into {into}! /pokemon evolve lets it.'), { name: nameOf(S.mon), into: displayName(into) }))
    note($, 'level', t('{name} is ready to evolve into {into}', { name: nameOf(S.mon), into: displayName(into) }), S.mon)
  }
}

// A buddy that grew past was toasts its new level, quietly. A buddy never evolves, so one that
// reached its evolution's level says in full it evolves once it's the mon on show; one owed a
// trade's evolution, its item held, waits for that one.
export function buddyGrew($, name, was) {
  const level = levelOf(name)
  if (level === was) return
  const evolution = S.stats[name]?.everstone || S.stats[name]?.evolveHeld ? null : levelEvolutionOf(name, S.nowMs, S.stats[name])
  const ready = evolution && level >= evolution.level && was < evolution.level && !ownsKind(evolution.into)
  if (ready && autoEvolves()) oweEvolution($, name, evolution.into)
  const grew = t('{name} grew to Lv. {level}!', { name: nameOf(name), level })
  // One that can evolve now is told in full, the rest quietly
  if (ready) toast($, grew + ' ' + t(bySurface('To evolve it into {into}: Box, its card, ✨ Evolve into {into}.', 'It can evolve into {into} once you show it with /pokemon {key}.'), { into: displayName(evolution.into), key: name }))
  else smallToast($, grew)
  announceMoves($, name, was)
  noteMilestone($, name, was)
  tally($, 'levels', name, level - was)
  buddyReady($, level, was)
  if (ready) note($, 'level', t('{name} can evolve into {into}', { name: nameOf(name), into: displayName(evolution.into) }), name)
  $.ui.invalidate('ui.render')
}

// A mon reaching a buddy's level, while the buddies are open and none is picked yet, may be
// the one Professor Oak offers as the first
function buddyReady($, level, was) {
  if (level >= BUDDY_LEVEL && was < BUDDY_LEVEL) offerBuddy($).catch((err) => logOnce($, err))
}

// Each move a mon learned growing past was, toasted and noted in the journal
function announceMoves($, name, was) {
  for (const move of movesLearnedSince(name, was)) {
    smallToast($, t('{name} learned {move}!', { name: nameOf(name), move }))
    note($, 'level', t('{name} learned {move}', { name: nameOf(name), move }), name)
  }
}

// The journal notes every LEVEL_MILESTONE levels a mon grows past
const LEVEL_MILESTONE = 10
function noteMilestone($, name, was) {
  const level = levelOf(name)
  if (Math.floor(level / LEVEL_MILESTONE) > Math.floor(was / LEVEL_MILESTONE)) note($, 'level', t('{name} reached Lv. {level}', { name: nameOf(name), level }), name)
}
