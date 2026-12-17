// Buddies: /pokemon buddy, the buddies other sessions picked, and petting or feeding one.

import { markDay } from './archiving.js'
import { BUDDY_LEVEL, buddyNamed, canShowBuddy, feedBuddy, GAME_WORDS, newBuddy, petBuddy, PLAY_GAMES, visitedBuddy, VISIT_KINDS, visitNow } from '../buddy.js'
import { PET_TICKS } from '../constants.js'
import { wildName } from '../encounter.js'
import { filledIcons, park, STAT_ICONS, unpark } from '../meters.js'
import { berryWorth, fedOwed, pet, takeBerry } from '../motion.js'
import { andList, displayName } from '../names.js'
import { fullNameOf, levelOf, nameOf } from '../records.js'
import { MONS } from '../sprites.js'
import { teleports } from '../teleport.js'
import { S } from '../state.js'
import { inBox, isFainted, isGone, isHealing, isTuckedIn } from '../status.js'
import { isAtBuddy, isHere } from '../wild.js'
import { questEvent } from './quests.js'
import { freshen, pollStats, saveRecords, statSaving, statWrites, withBallKept } from './saving.js'
import { errandEvent } from './errands.js'
import { CREW_SIZE } from '../crew.js'
import { partyList } from '../team.js'
import { loadPartyPicks } from './loading.js'
import { tip } from './tips.js'
import { logOnce } from './errors.js'
import { bySurface } from '../surface.js'
import { t } from '../i18n.js'
import { SECRET_STARTER } from '../starters.js'
import { oakExplains } from './lore.js'
import { petLineFor } from '../petlines.js'
import { fleeWild } from './battling.js'
import { BUDDIES_KEY, BUDDY_KEY, DEBUG_KEY, PARTY_PICKS_KEY, PETS_KEY } from '../storekeys.js'

// /pokemon play [kind or game], debug: a buddy comes over now, to play its own game or the one
// named, or for the visit named, or two come for a game of three named
export async function playCommand($, wanted = '') {
  if ((await $.store.get(DEBUG_KEY)) !== true) return null
  if (wanted && !VISIT_KINDS.includes(wanted) && !PLAY_GAMES.includes(wanted)) return { text: 'Play what? ' + [...VISIT_KINDS, ...PLAY_GAMES].join(', ') + '.' }
  const b = PLAY_GAMES.includes(wanted) ? visitNow('play', wanted) : visitNow(wanted || 'play')
  if (!b) return { text: "No buddy can come over now: one needs to be out, awake, idle, and with room in the mon's strip, with no foe or friend over; play, spar, and gift need the mon free too, and Cozy mode leaves spar and gift out. Tag, circle, and triangle need two buddies free and room in the strip for both." }
  const who = b.play.with ? nameOf(b.name) + ' and ' + nameOf(b.play.with) + ' come' : nameOf(b.name) + ' comes'
  return { text: who + (b.play.game ? ' to ' + GAME_WORDS[b.play.game] + ' with ' + nameOf(S.mon) + '.' : ' over: ' + wanted + '.') }
}

// /pokemon buddy lists the buddies, a mon from the box of Lv. BUDDY_LEVEL or more becomes
// one more, off <mon> puts one away, and off puts them all away
export async function buddyCommand($, wanted) {
  if (!wanted) {
    if (S.buddies.length === 0) return { text: t('No buddies yet. /pokemon buddy <mon> picks one of Lv. {level} or more from your box.', { level: BUDDY_LEVEL }) }
    // Buddies show in the Pokémon pane alone, so while the band shows the mon, they wait there
    const waiting = S.paneShown ? t('waiting for room in the pane') : t('out in the Pokémon pane, which /pokemon pane opens')
    const lines = S.buddies.map((b) => fullNameOf(b.name) + ', Lv. ' + levelOf(b.name) + (b.shown ? '' : ', ' + waiting))
    return { text: t('Your buddies, under {name}:', { name: nameOf(S.mon) }) + '\n' + lines.join('\n') + '\n' + t('/pokemon buddy off <mon> puts one away.') }
  }
  if (wanted === 'off') {
    if (S.buddies.length === 0) return { text: t('No buddies to put away.') }
    const names = andList(S.buddies.map((b) => nameOf(b.name)))
    // By their count, not by the words that join them, which another language has otherwise
    const several = S.buddies.length > 1
    await removeBuddies($, S.buddies.map((b) => b.name), { teleport: true })
    return { text: several ? t('{names} go back in their balls.', { names }) : t('{names} goes back in its ball.', { names }) }
  }
  if (wanted.startsWith('off ')) {
    const name = wanted.slice('off '.length).trim()
    if (!buddyNamed(name)) return { text: t("{name} isn't one of your buddies.", { name: MONS.includes(name) ? nameOf(name) : t('Unknown mon "{name}"', { name }) }) }
    await removeBuddies($, [name], { teleport: true })
    return { text: t('{names} goes back in its ball.', { names: nameOf(name) }) }
  }
  if (!MONS.includes(wanted)) return { text: t('Unknown mon "{name}". /pokemon box lists yours.', { name: wanted }) }
  if (wanted === S.mon) return { text: t('{name} is already on show.', { name: nameOf(wanted) }) }
  if (buddyNamed(wanted)) return { text: t('{name} is already your buddy.', { name: nameOf(wanted) }) }
  await freshen($, [wanted])
  if (!inBox(wanted) || isGone(wanted)) return { text: t("{name} isn't in your box. /pokemon box lists yours.", { name: displayName(wanted) }) }
  if (isFainted(wanted)) return { text: t(bySurface('{name} has fainted. Show it, then 🏥 Center in the Party tab takes it to a Pokémon Center.', '{name} has fainted. /pokemon revive {key} takes it to a Pokémon Center.'), { name: nameOf(wanted), key: wanted }) }
  if (levelOf(wanted) < BUDDY_LEVEL) return { text: t("{name} needs to be Lv. {need} to be a buddy. It's Lv. {level}.", { name: nameOf(wanted), need: BUDDY_LEVEL, level: levelOf(wanted) }) }
  // At work for a subagent, it's out already, and comes beside the mon once that's done
  if (S.crew.some((m) => m.mon === wanted && m.endAt === null)) return { text: t("{name} is working for a subagent. It can be a buddy once that's done.", { name: nameOf(wanted) }) }
  if (!(await joinAsBuddy($, wanted))) return { text: t(bySurface('Your party is full at {size}, and a buddy is one of it. ➖ Party on a mon in the Box makes room.', 'Your party is full at {size}, and a buddy is one of it. /pokemon party remove <mon> makes room.'), { size: CREW_SIZE }) }
  if (!S.paneShown) return { text: t('{name} comes out to keep {mon} company in the Pokémon pane, which /pokemon pane opens.', { name: nameOf(wanted), mon: nameOf(S.mon) }) }
  return { text: t('{name} comes out to keep {mon} company.', { name: nameOf(wanted), mon: nameOf(S.mon) }) }
}

// A buddy is one of the party, taking a place of its own, and one picked joins the picks; a
// party picking itself makes room by its last, but for five buddies. Whether it had room.
async function joinAsBuddy($, name) {
  await loadPartyPicks($)
  const party = partyList()
  const full = S.partyPicks ? !party.includes(name) && party.length >= CREW_SIZE : S.buddies.length >= CREW_SIZE
  if (full) return false
  if (S.partyPicks && !S.partyPicks.includes(name)) await $.store.set(PARTY_PICKS_KEY, (S.partyPicks = [...S.partyPicks, name]))
  await addBuddy($, name)
  return true
}

// Whether a mon is the welcome's Pikachu, marked on its own record as it was chosen
export const isWilful = (name) => name === SECRET_STARTER && S.stats[name]?.wilful === true

// In Trainer mode the welcome's Pikachu won't go back in its ball for another mon on show. A
// fainted or healing one, or one at work for a subagent, goes as any mon does, and evolved it is
// a Raichu like any other.
export const refusesBall = (name) =>
  S.trainerMode && isWilful(name) && inBox(name) && !isGone(name) && !isFainted(name) && !isHealing(name) && !S.crew.some((m) => m.mon === name && m.endAt === null)

// It walks out beside the new mon as a buddy instead, whatever its level or the Trainer level,
// Professor Oak saying a word of it the first time. Its words, or null when the party is full
// and it goes back in its ball after all.
export async function walksOut($, name) {
  if (!(await joinAsBuddy($, name))) return null
  oakExplains($, 'wilful').catch((err) => logOnce($, err))
  const vars = { name: nameOf(name), mon: nameOf(S.mon) }
  if (!S.paneShown) return t("{name} won't go back in its Poké Ball! It walks beside {mon} in the Pokémon pane instead, which /pokemon pane opens.", vars)
  return t("{name} won't go back in its Poké Ball! It walks beside {mon} instead.", vars)
}

// The buddies picked, as saved for every session. A save from before there could be
// more than one names its one buddy as buddy, and moves over to the list here.
async function savedBuddies($) {
  const saved = await $.store.get(BUDDIES_KEY)
  // Each once, as two picks at once could each have saved it
  if (Array.isArray(saved)) return [...new Set(saved.filter((name) => MONS.includes(name)))]
  const one = await $.store.get(BUDDY_KEY)
  if (!MONS.includes(one)) return []
  await $.store.set(BUDDIES_KEY, [one])
  await $.store.delete(BUDDY_KEY)
  return [one]
}

// A buddy's meters drain while it's out, as the shown mon's do, and it comes out tucked
// in, draining slower, while the mon is
async function addBuddy($, name) {
  S.nowMs = await $.clock.now()
  await freshen($, [name])
  unpark(name)
  // A buddy is of the party, its ball kept for good
  const { asleep, ...record } = withBallKept(S.stats[name])
  S.stats[name] = isTuckedIn() ? { ...record, asleep: true } : record
  await saveRecords($, [name])
  // Picked again meanwhile, by a second press, it's out once
  if (S.buddies.some((b) => b.name === name)) return
  S.buddies = [...S.buddies, newBuddy(name)]
  await $.store.set(BUDDIES_KEY, S.buddies.map((b) => b.name))
  tip($, 'buddy', t(bySurface('A buddy walks in a row of its own, earns a tenth of the XP your mon does, and now and then comes over to play.', 'A buddy walks in a row of its own in the Pokémon pane, which /pokemon pane opens, earns a tenth of the XP your mon does, and now and then comes over to play.'))).catch((err) => logOnce($, err))
  $.ui.invalidate('ui.render')
}

// Buddies put away park their meters, unless one is now the mon on show; put away by you, one
// of the Psychic type shown in its row teleports out of it, as teleport.js draws it
export async function removeBuddies($, names, { teleport = false } = {}) {
  S.nowMs = await $.clock.now()
  await freshen($, names)
  for (const name of names) if (name !== S.mon) park(name)
  await saveRecords($, names.filter((name) => S.stats[name]))
  if (teleport) for (const b of S.buddies) if (names.includes(b.name) && b.shown && teleports(b.name)) S.buddiesLeaving.push({ b, index: S.buddies.indexOf(b), at: S.tick })
  S.buddies = S.buddies.filter((b) => !names.includes(b.name))
  wildLeavesWithBuddy($)
  await $.store.set(BUDDIES_KEY, S.buddies.map((b) => b.name))
  $.ui.invalidate('ui.render')
}

// A wild mon in the row of a buddy that is out no more, put away here or in another session,
// is gone with it: with no row to stand in, every tick would trip over it
function wildLeavesWithBuddy($) {
  if (!isAtBuddy(S.wild) || visitedBuddy()) return
  // To the lead's strip: a ball that caught it still lands, and one still fighting walks off
  // from there, told as a wild mon fleeing is, a chain ended as one fleeing ends it
  const { to, buddy, ...wild } = S.wild
  S.wild = wild
  fleeWild($)
}

// Picked or put away in another session, the buddies follow here, and so do their meters
// as fed or petted there. A session that switched its shown mon away from a buddy parked
// it, so while it's out here it goes back to draining.
export async function syncBuddies($) {
  const names = await savedBuddies($)
  if (names.join() !== S.buddies.map((b) => b.name).join()) {
    S.buddies = names.map((name) => buddyNamed(name) ?? newBuddy(name))
    wildLeavesWithBuddy($)
    $.ui.invalidate('ui.render')
  }
  const out = S.buddies.filter(canShowBuddy).map((b) => b.name)
  if (out.length === 0) return
  const writes = statWrites
  const stats = await pollStats($)
  // Nothing may await between this check and acting on what was read
  if (statSaving > 0 || writes !== statWrites || !stats || typeof stats !== 'object') return
  const parked = out.filter((name) => stats[name]?.parked)
  for (const name of out) {
    if (!stats[name] || parked.includes(name) || JSON.stringify(stats[name]) === JSON.stringify(S.stats[name])) continue
    S.stats[name] = stats[name]
    $.ui.invalidate('ui.render')
  }
  if (parked.length === 0) return
  await freshen($, parked)
  for (const name of parked) unpark(name)
  await saveRecords($, parked)
}

// /pokemon pet or feed <buddy>: hearts rise around it, or a berry drops for it to eat, as
// for the mon, and its meter fills right away. A full meter fills no further and counts
// no pet or feed. Given upTo, its meters fill no higher than that.
export async function buddyCare($, b, verb, upTo = null) {
  const name = b.name
  const petting = verb === 'pet'
  if (isFainted(name) || isHealing(name)) return { text: isHealing(name) ? t('{name} is at the Pokémon Center.', { name: nameOf(name) }) : t(bySurface('{name} has fainted. Show it, then 🏥 Center in the Party tab takes it to a Pokémon Center.', '{name} has fainted. /pokemon revive {key} takes it to the Pokémon Center.'), { name: nameOf(name), key: name }) }
  if (!petting && isHere(S.wild) && visitedBuddy() === b) return { text: t('Not now, a {wild} is right there!', { wild: wildName() }) }
  // One berry at a time, as for the mon on show: a new one waits until this one is eaten
  if (!petting && b.shown && b.food) return { text: t('{name} is busy eating. Try again in a moment.', { name: nameOf(name) }) }
  // And one pet at a time, so clicks in a row count as the one they are
  if (petting && b.shown && b.pettingFillsAt != null) return { text: t('{name} is enjoying the pets. Try again in a moment.', { name: nameOf(name) }) }
  await freshen($, [name])
  let berry = null
  if (petting) petBuddy(b)
  else if (b.shown) berry = feedBuddy(b)
  else berry = takeBerry(name)
  const tossed = berry && t('You toss {name} {an} {berry}', { name: nameOf(name), an: /^[aeiou]/.test(berry.name) ? 'an' : 'a', berry: berry.name }) + ' ' + berry.emoji
  const line = petting ? nameOf(name) + ' ' + t(petLineFor(name)) + ' ♥' : tossed
  if (filledIcons(petting ? 'happiness' : 'food', name) === STAT_ICONS) {
    return { text: line + ' ' + (petting ? t('{name} is already as happy as can be.', { name: nameOf(name) }) : t('{name} is already full, so it just nibbles it.', { name: nameOf(name) })) }
  }
  // Its meters fill once its hearts float off or it has eaten the berry, as the mon's do,
  // and at once for a buddy not shown, with nothing to watch
  if (petting) {
    b.pettingFillsAt = S.tick + (b.shown ? PET_TICKS : 0)
    b.pettingUpTo = upTo
  } else if (b.shown && b.food) b.food = { ...b.food, fills: name, upTo }
  else S.owed.push(fedOwed(name, berryWorth(berry), upTo, berry?.name ?? null))
  // A pet counts now; a feed once its berry is eaten, as play/growth.js pays it
  if (petting) {
    await $.store.set(PETS_KEY, (Number(await $.store.get(PETS_KEY)) || 0) + 1)
    await markDay($, 'pet')
    questEvent($, 'pet', name)
    errandEvent($, 'care')
  }
  $.ui.invalidate('ui.render')
  return { text: line }
}
