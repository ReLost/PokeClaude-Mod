// Buddies: /pokemon buddy, the buddies other sessions picked, and petting or feeding one.

import { BUDDY_LEVEL, buddyNamed, canShowBuddy, feedBuddy, GAME_WORDS, newBuddy, petBuddy, PLAY_GAMES, visitedBuddy, VISIT_KINDS, visitNow } from '../buddy.js'
import { PET_TICKS } from '../constants.js'
import { wildName } from '../encounter.js'
import { filledIcons, park, STAT_ICONS, unpark } from '../meters.js'
import { fedOwed, pet, takeBerry } from '../motion.js'
import { displayName } from '../names.js'
import { fullNameOf, levelOf, nameOf } from '../records.js'
import { MONS } from '../sprites.js'
import { S } from '../state.js'
import { isFainted, isGone, isHealing, isTuckedIn } from '../status.js'
import { andList } from '../texts.js'
import { isHere } from '../wild.js'
import { questEvent } from './quests.js'
import { freshen, saveRecords, statSaving, statWrites } from './saving.js'
import { errandEvent } from './errands.js'
import { CREW_SIZE } from '../crew.js'
import { partyList } from '../team.js'
import { loadPartyPicks } from './loading.js'
import { tip } from './tips.js'
import { logOnce } from './errors.js'

export const PET_LINES = ['loves it', 'wiggles happily', 'leans into your hand', 'does a little hop', 'looks very pleased']

// /pokemon play [kind or game], debug: a buddy comes over now, to play its own game or the one
// named, or for the visit named
export async function playCommand($, wanted = '') {
  if ((await $.store.get('debug')) !== true) return null
  if (wanted && !VISIT_KINDS.includes(wanted) && !PLAY_GAMES.includes(wanted)) return { text: 'Play what? ' + [...VISIT_KINDS, ...PLAY_GAMES].join(', ') + '.' }
  const b = PLAY_GAMES.includes(wanted) ? visitNow('play', wanted) : visitNow(wanted || 'play')
  if (!b) return { text: "No buddy can come over now: one needs to be out, awake, idle, and with room in the mon's strip, with no foe or friend over; play, spar, and gift need the mon free too, and Cozy mode leaves spar and gift out." }
  return { text: nameOf(b.name) + (b.play.game ? ' comes to ' + GAME_WORDS[b.play.game] + ' with ' + nameOf(S.mon) + '.' : ' comes over: ' + wanted + '.') }
}

// /pokemon buddy lists the buddies, a mon from the box of Lv. BUDDY_LEVEL or more becomes
// one more, off <mon> puts one away, and off puts them all away
export async function buddyCommand($, wanted) {
  if (!wanted) {
    if (S.buddies.length === 0) return { text: 'No buddies yet. /pokemon buddy <mon> picks one of Lv. ' + BUDDY_LEVEL + ' or more from your box.' }
    const lines = S.buddies.map((b) => fullNameOf(b.name) + ', Lv. ' + levelOf(b.name) + (b.shown ? '' : ', waiting for room in the pane'))
    return { text: 'Your buddies, under ' + nameOf(S.mon) + ':\n' + lines.join('\n') + '\n/pokemon buddy off <mon> puts one away.' }
  }
  if (wanted === 'off') {
    if (S.buddies.length === 0) return { text: 'No buddies to put away.' }
    const names = andList(S.buddies.map((b) => nameOf(b.name)))
    await removeBuddies($, S.buddies.map((b) => b.name))
    return { text: names + (names.includes(' and ') ? ' go back in their balls.' : ' goes back in its ball.') }
  }
  if (wanted.startsWith('off ')) {
    const name = wanted.slice('off '.length).trim()
    if (!buddyNamed(name)) return { text: (MONS.includes(name) ? nameOf(name) : 'Unknown mon "' + name + '"') + " isn't one of your buddies." }
    await removeBuddies($, [name])
    return { text: nameOf(name) + ' goes back in its ball.' }
  }
  if (!MONS.includes(wanted)) return { text: 'Unknown mon "' + wanted + '". /pokemon box lists yours.' }
  if (wanted === S.mon) return { text: nameOf(wanted) + ' is already on show.' }
  if (buddyNamed(wanted)) return { text: nameOf(wanted) + ' is already your buddy.' }
  await freshen($, [wanted])
  if (!S.stats[wanted] || isGone(wanted)) return { text: displayName(wanted) + " isn't in your box. /pokemon box lists yours." }
  if (isFainted(wanted)) return { text: nameOf(wanted) + ' has fainted. /pokemon revive ' + wanted + ' takes it to a Pokémon Center.' }
  if (levelOf(wanted) < BUDDY_LEVEL) return { text: nameOf(wanted) + ' needs to be Lv. ' + BUDDY_LEVEL + " to be a buddy. It's Lv. " + levelOf(wanted) + '.' }
  // At work for a subagent, it's out already, and comes beside the mon once that's done
  if (S.crew.some((m) => m.mon === wanted && m.endAt === null)) return { text: nameOf(wanted) + " is working for a subagent. It can be a buddy once that's done." }
  // A buddy is one of the party, taking a place of its own, and one picked joins the picks; a
  // party picking itself makes room by its last, but for five buddies
  await loadPartyPicks($)
  const party = partyList()
  const full = S.partyPicks ? !party.includes(wanted) && party.length >= CREW_SIZE : S.buddies.length >= CREW_SIZE
  if (full) return { text: 'Your party is full at ' + CREW_SIZE + ', and a buddy is one of it. /pokemon party remove <mon> makes room.' }
  if (S.partyPicks && !S.partyPicks.includes(wanted)) await $.store.set('partyPicks', (S.partyPicks = [...S.partyPicks, wanted]))
  await addBuddy($, wanted)
  return { text: nameOf(wanted) + ' comes out to keep ' + nameOf(S.mon) + ' company.' }
}

// The buddies picked, as saved for every session. A save from before there could be
// more than one names its one buddy as buddy, and moves over to the list here.
async function savedBuddies($) {
  const saved = await $.store.get('buddies')
  if (Array.isArray(saved)) return saved.filter((name) => MONS.includes(name))
  const one = await $.store.get('buddy')
  if (!MONS.includes(one)) return []
  await $.store.set('buddies', [one])
  await $.store.delete('buddy')
  return [one]
}

// A buddy's meters drain while it's out, as the shown mon's do, and it comes out tucked
// in, draining slower, while the mon is
async function addBuddy($, name) {
  S.nowMs = await $.clock.now()
  await freshen($, [name])
  unpark(name)
  const { asleep, ...record } = S.stats[name]
  S.stats[name] = isTuckedIn() ? { ...record, asleep: true } : record
  await saveRecords($, [name])
  S.buddies = [...S.buddies, newBuddy(name)]
  await $.store.set('buddies', S.buddies.map((b) => b.name))
  tip($, 'buddy', 'A buddy walks in a row of its own, earns a tenth of the XP your mon does, and now and then comes over to play.').catch((err) => logOnce($, err))
  $.ui.invalidate('ui.render')
}

// Buddies put away park their meters, unless one is now the mon on show
export async function removeBuddies($, names) {
  S.nowMs = await $.clock.now()
  await freshen($, names)
  for (const name of names) if (name !== S.mon) park(name)
  await saveRecords($, names.filter((name) => S.stats[name]))
  S.buddies = S.buddies.filter((b) => !names.includes(b.name))
  await $.store.set('buddies', S.buddies.map((b) => b.name))
  $.ui.invalidate('ui.render')
}

// Picked or put away in another session, the buddies follow here, and so do their meters
// as fed or petted there. A session that switched its shown mon away from a buddy parked
// it, so while it's out here it goes back to draining.
export async function syncBuddies($) {
  const names = await savedBuddies($)
  if (names.join() !== S.buddies.map((b) => b.name).join()) {
    S.buddies = names.map((name) => buddyNamed(name) ?? newBuddy(name))
    $.ui.invalidate('ui.render')
  }
  const out = S.buddies.filter(canShowBuddy).map((b) => b.name)
  if (out.length === 0) return
  const writes = statWrites
  const stats = await $.store.get('stats')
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
  if (isFainted(name) || isHealing(name)) return { text: nameOf(name) + (isHealing(name) ? ' is at the Pokémon Center.' : ' has fainted. /pokemon revive ' + name + ' takes it to the Pokémon Center.') }
  if (!petting && isHere(S.wild) && visitedBuddy() === b) return { text: 'Not now, a ' + wildName() + ' is right there!' }
  // One berry at a time, as for the mon on show: a new one waits until this one is eaten
  if (!petting && b.shown && b.food) return { text: nameOf(name) + ' is busy eating. Try again in a moment.' }
  await freshen($, [name])
  let berry = null
  if (petting) petBuddy(b)
  else if (b.shown) berry = feedBuddy(b)
  else berry = takeBerry(name)
  const tossed = berry && 'You toss ' + nameOf(name) + ' ' + (/^[aeiou]/.test(berry.name) ? 'an ' : 'a ') + berry.name + ' ' + berry.emoji
  const line = petting ? nameOf(name) + ' ' + PET_LINES[Math.floor(Math.random() * PET_LINES.length)] + ' ♥' : tossed
  if (filledIcons(petting ? 'happiness' : 'food', name) === STAT_ICONS) {
    return { text: line + ' ' + nameOf(name) + (petting ? ' is already as happy as can be.' : ' is already full, so it just nibbles it.') }
  }
  // Its meters fill once its hearts float off or it has eaten the berry, as the mon's do,
  // and at once for a buddy not shown, with nothing to watch
  if (petting) {
    b.pettingFillsAt = S.tick + (b.shown ? PET_TICKS : 0)
    b.pettingUpTo = upTo
  } else if (b.shown && b.food) b.food = { ...b.food, fills: name, upTo }
  else S.owed.push(fedOwed(name, 1, upTo, berry?.name ?? null))
  // A pet counts now; a feed once its berry is eaten, as play/growth.js pays it
  if (petting) {
    await $.store.set('pets', Number((await $.store.get('pets')) ?? 0) + 1)
    questEvent($, 'pet', name)
    errandEvent($, 'care')
  }
  $.ui.invalidate('ui.render')
  return { text: line }
}
