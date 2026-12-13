// When care runs out: fainting, running away, and losing a mon under nuzlocke, the
// Pokémon Center's heal, /pokemon revive, nuzlocke, and kill.

import { buddyNamed, callBuddy } from '../buddy.js'
import { dropEvolution } from './evolving.js'
import { removeBuddies } from './buddying.js'
import { backUp } from '../backups.js'
import { difficultyOf } from '../difficulty.js'
import { hpOf, maxHpOf } from '../hp.js'
import { homeX } from '../layout.js'
import { statNow } from '../meters.js'
import { andList, displayName } from '../names.js'
import { downReply, dueEvolution, FRIENDSHIP, goneLine, healOver, levelOf, nameOf, settleHeal, takeBack } from '../records.js'
import { MONS } from '../sprites.js'
import { S } from '../state.js'
import { hasRunAway, inBox, isDead, isDown, isFainted, isGone, isGuest, isHealing, markActive } from '../status.js'
import { meetJoy } from './calling.js'
import { logOnce } from './errors.js'
import { oakExplains } from './lore.js'
import { befriend } from './growth.js'
import { note } from './journaling.js'
import { freshen, saveRecords } from './saving.js'
import { OFF_AFTER_MS, RUNAWAY_BACK_MS } from '../constants.js'
import { leaveBand, switchTo } from './switching.js'
import { smallToast, toast } from './toasts.js'
import { ask, drop } from './asks.js'
import { bySurface } from '../surface.js'
import { isOpen } from '../trainerlevel.js'
import { t } from '../i18n.js'
import { centerHealPace } from './centerwork.js'
import { SETTINGS_PANE_ID } from './paneids.js'
import { DEBUG_KEY, GRAVEYARD_KEY, NUZLOCKE_KEY, STATS_KEY } from '../storekeys.js'

// The hidden debug faint, /pokemon kill. It faints the shown mon as neglect would, or
// loses it under nuzlocke. Null when debug is off, so it reads as an unknown option.
export async function killCommand($) {
  if ((await $.store.get(DEBUG_KEY)) !== true) return null
  S.nowMs = await $.clock.now()
  await freshen($, [S.mon])
  if (isDown()) return downReply()
  const name = nameOf(S.mon)
  const lost = losesFainted(S.mon)
  await knockOut($, S.mon)
  return { text: lost ? t('{name} fainted for good.', { name }) : t('{name} fainted.', { name }) }
}

// Whether a mon fainting is lost for good: under Nuzlocke, but never a guest, which no box holds
const losesFainted = (name) => S.nuzlockeOn && !isGuest(name)
// A mon worn down: fainted, or lost for good under Nuzlocke
export function knockOut($, name) {
  return losesFainted(name) ? loseMon($, name) : faintMon($, name)
}

// A mon faints once food and happiness have both sat empty for the difficulty's neglectMs of open
// session time, kept in its record as starving = { ms, at }. Each check adds the time since
// the last one by any session, when that's under COUNTED_GAP_MS, so time with every session
// closed or the laptop asleep never counts. A session holds the clock for FAINT_GRACE_MS
// after it first shows the mon. Left fainted for RUNAWAY_AFTER_MS, counted the same way in
// fainted = { ms, at }, it runs away. With needs off, both clocks stop.
const RUNAWAY_AFTER_MS = 24 * 3600 * 1000
const FAINT_GRACE_MS = 10 * 60 * 1000
const COUNTED_GAP_MS = OFF_AFTER_MS
// Both clocks move every CLOCK_MS rather than every beat. Each move writes the mon's record,
// and a clock measured in hours wants no finer grain: a mon left fainted for its day wrote
// its record 8,640 times over a figure read once. The gap one move leaves must stay well
// under COUNTED_GAP_MS, which is what a shut session leaves and so counts for nothing — a
// cadence of a whole minute would stop the clocks dead rather than slow them.
const CLOCK_MS = 30 * 1000
let clockMovedAt = null
function clockDue(now) {
  if (clockMovedAt !== null && now - clockMovedAt < CLOCK_MS) return false
  clockMovedAt = now
  return true
}

// A mon fainted, and the way to the Pokémon Center: on the desktop the Party tab's Center for the
// mon on show, once it's open, else the command
export function faintedWords(name) {
  if (name === S.mon && isOpen('collection')) return t(bySurface('{name} fainted! 🏥 Center in the Party tab takes it to a Pokémon Center.', '{name} fainted! /pokemon revive takes it to a Pokémon Center.'), { name: nameOf(name) })
  if (isOpen('collection')) return t(bySurface('{name} fainted! Show it, then 🏥 Center in the Party tab takes it to a Pokémon Center.', '{name} fainted! /pokemon revive{key} takes it to a Pokémon Center.'), { name: nameOf(name), key: name === S.mon ? '' : ' ' + name })
  return t('{name} fainted! /pokemon revive{key} takes it to a Pokémon Center.', { name: nameOf(name), key: name === S.mon ? '' : ' ' + name })
}

export async function faintMon($, name = S.mon) {
  if (name === S.mon) callBuddy('comfort')
  const { starving, asleep, ...record } = S.stats[name]
  S.stats[name] = { ...record, food: { value: 0, at: S.nowMs }, happiness: { value: 0, at: S.nowMs }, fainted: { ms: 0, at: S.nowMs } }
  befriend($, name, FRIENDSHIP.faint)
  await saveRecords($, [name])
  toast($, faintedWords(name))
  note($, 'faint', t('{name} fainted', { name: nameOf(name) }), name)
  await oakExplains($, 'faint')
  $.ui.invalidate('ui.render')
}

// The record stays, marked with when it left and the variant it was shown in, for its
// comeback in the wild. Its friendship is gone.
async function runAway($) {
  const name = nameOf(S.mon)
  const { fainted, healing, starving, asleep, ...record } = S.stats[S.mon]
  S.stats[S.mon] = { ...record, friendship: 0, ranAway: { at: S.nowMs, variant: S.variant } }
  await saveRecords($, [S.mon])
  const next = await leaveBand($)
  toast($, t('{name} ran away! It may turn up in the wild.', { name }) + (next ? ' ' + t('{name} takes its place.', { name: nameOf(next) }) : ''))
  note($, 'runaway', t('{name} ran away', { name }))
}

// Under nuzlocke a fainted mon is lost. Its record goes for a dead mark that locks the
// species until a new one is caught, and the graveyard keeps who it was.
export async function loseMon($, name, backedUp = false) {
  if (!backedUp) await backUp($).catch((err) => logOnce($, err))
  // Another session may have lost it while the backup was written: one loss, one grave
  await freshen($, [name])
  if (!S.stats[name] || isDead(name)) return
  const shownName = nameOf(name)
  const grave = { mon: name, level: levelOf(name), at: S.nowMs, ...(S.stats[name]?.nickname ? { nickname: S.stats[name].nickname } : {}) }
  // Its record first, so a grave is never dug for a loss that didn't save
  S.stats[name] = { dead: { at: S.nowMs } }
  await saveRecords($, [name])
  const graveyard = await $.store.get(GRAVEYARD_KEY)
  await $.store.set(GRAVEYARD_KEY, [...(Array.isArray(graveyard) ? graveyard : []), grave])
  // Lost, it's no buddy anymore
  if (buddyNamed(name)) await removeBuddies($, [name])
  const next = name === S.mon ? await leaveBand($) : null
  toast($, t('{name} fainted for good. Rest well.', { name: shownName }) + (next ? ' ' + t('{name} takes its place.', { name: nameOf(next) }) : ''))
  note($, 'lost', t('{name} fainted for good', { name: shownName }), name)
}

// With nuzlocke on, every fainted mon in the box is lost, except one already being healed
async function loseFainted($) {
  const saved = await $.store.get(STATS_KEY)
  if (!saved || typeof saved !== 'object') return
  const names = Object.keys(saved).filter((name) => saved[name]?.fainted && !saved[name].healing && !saved[name].dead && !saved[name].ranAway && !saved[name].guest)
  if (names.length === 0) return
  await freshen($, names)
  // One backup for them all, as one each would push every older backup out of its slot
  const lost = names.filter((name) => isFainted(name) && !isHealing(name))
  if (lost.length > 0) await backUp($).catch((err) => logOnce($, err))
  for (const name of lost) await loseMon($, name, true)
}

// Move the shown mon's faint clock or runaway clock on, as often as the beat
export async function settleAway($) {
  S.nowMs = await $.clock.now()
  const done = Object.keys(S.stats).filter((name) => name !== S.mon && healOver(name))
  if (done.length > 0) {
    await freshen($, done)
    const healed = done.filter((name) => S.stats[name] && settleHeal(name))
    if (healed.length > 0) await saveRecords($, healed)
  }
  await backAlone($)
}

// With no mon in the box left standing, no wild one comes for a runaway to come back as: the
// one gone longest walks back on its own once it may, and in Trainer mode a box whose mons all fainted for good
// gets a new partner from Professor Oak, chosen as the welcome's last step
async function backAlone($) {
  if (S.choosing || !isGone(S.mon)) return
  const box = Object.keys(S.stats).filter((name) => MONS.includes(name) && inBox(name))
  if (box.length === 0 || !box.every(isGone)) return
  const back = box.filter((name) => hasRunAway(name) && S.nowMs - S.stats[name].ranAway.at >= RUNAWAY_BACK_MS).sort((a, b) => S.stats[a].ranAway.at - S.stats[b].ranAway.at)[0]
  if (back) return walkBack($, back)
  // Free mode shows any mon as a guest, so only Trainer mode needs one
  if (!box.every(isDead) || !S.trainerMode) return
  S.choosing = true
  S.partnerAgain = true
  S.welcomeStep = 'starter'
  toast($, t(bySurface('Professor Oak has a new partner for you. Choose one in the pane.', 'Professor Oak has a new partner for you: /pokemon choose <mon> picks one.')))
  $.ui.invalidate('ui.render')
}

async function walkBack($, name) {
  await freshen($, [name])
  if (!hasRunAway(name)) return
  takeBack(name)
  await saveRecords($, [name])
  await switchTo($, name)
  toast($, t('{name} came back to you on its own!', { name: nameOf(name) }))
  note($, 'catch', t('{name} came back to you', { name: nameOf(name) }), name)
}

export async function checkNeglect($) {
  // Cozy mode lets no mon faint, or run away, however hungry and lonely, and takes one fainted
  // before it to a Pokémon Center
  if (S.checkingNeglect) return
  S.checkingNeglect = true
  try {
    if (S.cozy) return await centerFainted($)
    S.nowMs = await $.clock.now()
    if (S.nuzlockeOn) await loseFainted($)
    await freshen($, [S.mon])
    const record = S.stats[S.mon]
    // A guest, shown in Free mode, never faints from neglect nor runs away
    if (!S.needsOn || !record || isGone(S.mon) || isHealing(S.mon) || isGuest(S.mon)) return
    const now = S.nowMs
    // One come on show otherwise than by a switch, as by evolving or a partner chosen, from now
    if (!S.firstShown.has(S.mon)) S.firstShown.set(S.mon, now)
    const counts = now - S.firstShown.get(S.mon) >= FAINT_GRACE_MS
    const added = (clock) => (counts && clock && now - clock.at <= COUNTED_GAP_MS ? Math.max(0, now - clock.at) : 0)
    if (isFainted(S.mon)) {
      if (!clockDue(now)) return
      const ms = (record.fainted.ms ?? 0) + added(record.fainted)
      if (ms >= RUNAWAY_AFTER_MS) return await runAway($)
      S.stats[S.mon] = { ...record, fainted: { ms, at: now } }
      return await saveRecords($, [S.mon])
    }
    if (statNow(S.mon, 'food') > 0 || statNow(S.mon, 'happiness') > 0) {
      if (!record.starving) return
      const { starving, ...rest } = record
      S.stats[S.mon] = rest
      return await saveRecords($, [S.mon])
    }
    if (!clockDue(now)) return
    const ms = (record.starving?.ms ?? 0) + added(record.starving)
    if (ms >= difficultyOf(S.difficulty).neglectMs) return await knockOut($, S.mon)
    S.stats[S.mon] = { ...record, starving: { ms, at: now } }
    await saveRecords($, [S.mon])
  } finally {
    S.checkingNeglect = false
  }
}

// In Cozy mode the mon on show, fainted in another mode, goes to a Pokémon Center on its own,
// unless Nuzlocke, kept for another mode, has it lost there; a guest it never loses
async function centerFainted($) {
  if ((S.nuzlockeOn && !isGuest(S.mon)) || !isFainted(S.mon) || isHealing(S.mon)) return
  S.nowMs = await $.clock.now()
  await freshen($, [S.mon])
  if (!isFainted(S.mon) || isHealing(S.mon)) return
  await sendToCenter($, S.mon)
  toast($, t('{name} is taken to a Pokémon Center, and will be back on its feet in {time}.', { name: nameOf(S.mon), time: centerMinutes() }))
  note($, 'faint', t('{name} went to a Pokémon Center', { name: nameOf(S.mon) }), S.mon)
}

async function finishHeal($) {
  S.finishingHeal = true
  try {
    S.nowMs = await $.clock.now()
    await freshen($, [S.mon])
    const healed = settleHeal(S.mon)
    if (healed) await saveRecords($, [S.mon])
    if (healed || !isFainted(S.mon)) {
      markActive()
      S.hopStart = S.tick
      S.releasedAt = S.tick
      smallToast($, t('{name} is healed and back on its feet!', { name: nameOf(S.mon) }))
      // An evolution it owes, cut short as it went down, plays now
      if (!S.evolving && !S.evolveDue) S.evolveDue = dueEvolution()
      $.ui.invalidate('ui.render')
    }
  } finally {
    S.finishingHeal = false
  }
}

// Stop whatever the shown mon was doing once it's down, here or in another session
export function stepDown($) {
  if (!isDown()) return
  if (healOver(S.mon) && !S.finishingHeal) finishHeal($).catch((err) => logOnce($, err))
  S.attack = null
  // One playing is called off; one due waits, as a mon down starts none
  if (S.evolving) dropEvolution($)
  S.food = null
}

// /pokemon revive [<mon>] takes a fainted mon to a Pokémon Center, for the difficulty's centerMs, as
// much shorter as a helper of Nurse Joy's has it
export async function reviveCommand($, wanted) {
  const name = wanted || S.mon
  if (!MONS.includes(name)) return { text: t('Unknown mon "{name}". /pokemon box lists yours.', { name: wanted }) }
  await freshen($, [name])
  if (name === S.mon && isDown()) {
    if (isGone(S.mon) || isHealing(S.mon)) return downReply()
  } else if (isDead(name)) {
    return { text: t('{name} is gone.', { name: displayName(name) }) }
  } else if (hasRunAway(name)) {
    return { text: goneLine(name) }
  }
  const shown = nameOf(name)
  if (!isFainted(name)) return { text: t("{name} hasn't fainted.", { name: shown }) }
  if (isHealing(name)) return { text: t('{name} is already at the Pokémon Center.', { name: shown }) }
  if (losesFainted(name)) return { text: t("Nuzlocke is on, so {name} can't be revived.", { name: shown }) }
  await sendToCenter($, name)
  return { text: t("You take {name} to a Pokémon Center. It'll be back on its feet in {time}.", { name: shown, time: centerMinutes() }) }
}

// How long the Pokémon Center takes, a helper of Nurse Joy's at it given, and in words, as less than
// a minute while a helper has it under one
const centerMs = () => difficultyOf(S.difficulty).centerMs / centerHealPace()
const centerMinutes = () => {
  if (centerMs() < 60000) return t('less than a minute')
  const minutes = Math.round(centerMs() / 60000)
  return minutes === 1 ? t('{n} minute', { n: minutes }) : t('{n} minutes', { n: minutes })
}

async function sendToCenter($, name) {
  const until = S.nowMs + centerMs()
  S.stats[name] = { ...S.stats[name], healing: { from: S.nowMs, until } }
  await saveRecords($, [name])
  await meetJoy($).catch((err) => logOnce($, err))
  // It comes back out of its ball at home
  if (name === S.mon) S.x = homeX()
  $.ui.invalidate('ui.render')
}

// /pokemon center takes the mon on show to a Pokémon Center to get its HP back, away until
// it's done. A fainted one goes as /pokemon revive takes it.
export async function centerCommand($) {
  await freshen($, [S.mon])
  if (!S.stats[S.mon] || isGone(S.mon)) return downReply()
  if (isFainted(S.mon)) return reviveCommand($, '')
  if (isHealing(S.mon)) return { text: t('{name} is already at the Pokémon Center.', { name: nameOf(S.mon) }) }
  if (hpOf(S.mon) >= maxHpOf(S.mon)) return { text: t('{name} is in full health already.', { name: nameOf(S.mon) }) }
  await sendToCenter($, S.mon)
  return { text: t("You take {name} to a Pokémon Center. It'll be back at full HP in {time}.", { name: nameOf(S.mon), time: centerMinutes() }) }
}

// The shown mon is at the Pokémon Center, so it can't be swapped out until it's back
export async function stillHealing($) {
  await freshen($, [S.mon])
  return isHealing(S.mon) && !healOver(S.mon)
}

// Turned on with mons fainted already, which it loses for good, it asks first: a Yes in Settings,
// or confirm typed, which only ever turns it on, as another session may have meanwhile
export async function nuzlockeCommand($, confirmed = false) {
  if (S.nuzlockeOn) {
    if (confirmed) {
      drop(SETTINGS_PANE_ID, 'nuzlocke')
      return { text: t('Nuzlocke is on already.') }
    }
    S.nuzlockeOn = false
    await $.store.set(NUZLOCKE_KEY, false)
    return { text: t('Nuzlocke is off. A mon that faints can be revived again. The ones you lost stay gone.') }
  }
  const saved = await $.store.get(STATS_KEY)
  if (saved && typeof saved === 'object') await freshen($, Object.keys(saved))
  const doomed = Object.keys(S.stats).filter((name) => MONS.includes(name) && isFainted(name) && !isHealing(name) && !isGuest(name))
  const names = andList(doomed.map(nameOf))
  if (doomed.length > 0 && !confirmed) {
    ask(SETTINGS_PANE_ID, 'nuzlocke', await $.clock.now(), names)
    return { text: t(bySurface('Nuzlocke would lose for good the mons fainted already: {names}. Its Yes in Settings turns it on.', 'Nuzlocke would lose for good the mons fainted already: {names}. /pokemon nuzlocke confirm turns it on.'), { names }) }
  }
  drop(SETTINGS_PANE_ID, 'nuzlocke')
  S.nuzlockeOn = true
  await $.store.set(NUZLOCKE_KEY, true)
  const fate = doomed.length === 1 ? t("{names} has fainted already, so it's gone for good in a moment.", { names }) : t("{names} have fainted already, so they're gone for good in a moment.", { names })
  const warning = doomed.length > 0 ? ' ' + fate : ''
  return { text: t('Nuzlocke is on. A mon that faints is gone for good, with no revive and no coming back. Keep them fed and happy.') + warning }
}
