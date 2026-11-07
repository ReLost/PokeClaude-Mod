import { aimsAhead } from './attacks.js'
import { isBuddyHome, mimicLead, startBuddyAttack, visitedBuddy } from './buddy.js'
import { foeMoves, wildName } from './encounter.js'
import { startAttack } from './motion.js'
import { displayName } from './names.js'
import { downReply, knownMoves, moveLabel, nameOf } from './records.js'
import { MONS } from './sprites.js'
import { S } from './state.js'
import { isDead, isDown, isPetted } from './status.js'
import { nextTm, TM_USES } from './tms.js'
import { isAtBuddy } from './wild.js'
import { SETTINGS } from './texts.js'

// The /pokemon options that need nothing from the engine, and which options wait while
// the mon evolves, eats, or enjoys a pet

// Petting, feeding, sleeping, attacking, releasing, and switching mons wait while it evolves
const WAITS_FOR_EVOLUTION = ['pet', 'feed', 'sleep', 'attack', 'release', 'catch', 'new', 'use']
// While it eats a berry or enjoys a pet, only the commands that just show something, or set
// focus or the toasts, run, so nothing changes the record the berry or pet is about to fill
const SHOWS_ONLY = ['', 'list', 'help', 'stats', 'box', 'party', 'moves', 'dex', 'focus', 'toasts', 'settings', 'bag', 'journal', 'gyms', 'year', 'map', 'card', 'friend', 'news', 'oak']
// The settings change nothing the berry or the pet is about to fill
const isSetting = (verb) => SETTINGS.some(([usage]) => usage.split(' ')[0] === verb)
export const waitsForCare = (asked) =>
  (S.food !== null || isPetted()) && !SHOWS_ONLY.includes(asked.split(' ')[0]) && !isSetting(asked.split(' ')[0]) && asked !== 'attack list' && !buddyFights(asked)

// A foe in a buddy's row is that buddy's to fight, so attacking and throwing a ball at it
// don't wait on the mon
export const buddyFights = (asked) => isAtBuddy(S.wild) && ['attack', 'catch'].includes(asked.split(' ')[0]) && asked !== 'attack list'

export const evolvingReply = () => ({ text: nameOf(S.mon) + ' is evolving! /pokemon stop cancels it.' })
export const careReply = () => ({ text: nameOf(S.mon) + (S.food ? ' is busy eating.' : ' is enjoying the pets.') + ' Try again in a moment.' })

// What stops the mon fighting now, as the command's reply, or null when it's free. A foe
// in a buddy's row waits only on that buddy.
export function battleWait() {
  if (S.wild?.asleep) return asleepFoeReply()
  const buddy = visitedBuddy()
  if (buddy) return buddy.food !== null ? { text: nameOf(buddy.name) + ' is busy eating. Try again in a moment.' } : null
  if (S.evolving !== null) return evolvingReply()
  if (S.food !== null || isPetted()) return careReply()
  if (isDown()) return downReply()
  return null
}

// What a sleeping foe gets you, as Snorlax does until it's woken
export const asleepFoeReply = () => ({ text: 'The wild Snorlax is fast asleep. /compact, or a Poké Flute from your bag, would wake it.' })

export const waitsForEvolution = (asked) => S.evolving !== null && (MONS.includes(asked) || WAITS_FOR_EVOLUTION.includes(asked.split(' ')[0])) && !buddyFights(asked)

// Drop a mon's record from the box, so it starts over at its first level with fresh
// meters. The active mon stays on screen and starts over in place.
export function releaseCommand(wanted) {
  if (!wanted) return { text: 'Name the mon to release, like /pokemon release ' + S.mon + '. /pokemon box lists yours.' }
  if (!MONS.includes(wanted)) return { text: 'Unknown mon "' + wanted + '". /pokemon box lists yours.' }
  if (!S.stats[wanted] || isDead(wanted)) return { text: displayName(wanted) + ' isn\'t in your box.' }
  const name = nameOf(wanted)
  delete S.stats[wanted]
  if (wanted !== S.mon) return { text: 'You release ' + name + '. Bye-bye, ' + name + '!' }
  S.evolveDue = null
  return { text: 'You release ' + name + '. Bye-bye, ' + name + '! A fresh ' + displayName(S.mon) + ' takes its place.' }
}

export const NICKNAME_MAX = 12

// A nickname as typed with control characters taken out and its spaces closed up
export const cleanNickname = (wanted) => wanted.replace(/(?!\u200d)\p{C}/gu, '').replace(/\s+/g, ' ').trim()

// Name the active mon. Its species name, as in the games, takes the nickname away.
export function nicknameCommand(wanted) {
  const species = displayName(S.mon)
  const nickname = cleanNickname(wanted)
  if (!nickname) {
    const now = S.stats[S.mon]?.nickname ? species + ' goes by ' + S.stats[S.mon].nickname + '. ' : ''
    return { text: now + 'Name it with /pokemon nickname <name>, up to ' + NICKNAME_MAX + ' characters.' }
  }
  if ([...nickname].length > NICKNAME_MAX) return { text: 'That\'s too long. A nickname fits ' + NICKNAME_MAX + ' characters.' }
  const old = S.stats[S.mon]?.nickname
  if (moveKey(nickname) === moveKey(species) || moveKey(nickname) === moveKey(S.mon)) {
    if (!old) return { text: species + ' has no nickname.' }
    const { nickname: _, ...rest } = S.stats[S.mon]
    if (Object.keys(rest).length > 0) S.stats[S.mon] = rest
    else delete S.stats[S.mon]
    return { text: old + ' is just ' + species + ' again.' }
  }
  S.stats[S.mon] = { ...S.stats[S.mon], nickname }
  return { text: (old ?? species) + ' is now ' + nickname + '!' }
}

export const FALLBACK_MOVES = [{ name: 'Tackle', effect: 'tackle' }]
export const moveKey = (name) => name.toLowerCase().replace(/[\s\-_'.]/g, '')

// A mon's moves, like "Pikachu knows Thunderbolt, Quick Attack, Thunder, Agility, Fly (TM).",
// and the TM it's closest to learning, like "Next TM: Supersonic, 37/50 calls."
export function movesText(name) {
  const known = knownMoves(name)
  const moves = known.length > 0 ? known : FALLBACK_MOVES
  const next = nextTm(S.stats[name], known.map((m) => m.name))
  const tm = next ? ' Next TM: ' + next.move + ', ' + next.calls + '/' + TM_USES + ' calls.' : ''
  return { text: nameOf(name) + ' knows ' + moves.map(moveLabel).join(', ') + '.' + tm }
}

// Play a random move, or the one named, and announce it. "list" lists the moves instead.
export function attackCommand(wanted) {
  const name = nameOf(S.mon)
  if (wanted === 'list') return movesText(S.mon)
  if (S.wild?.ghost) return { text: 'Nothing touches the Ghost. The Silph Scope, from the Rocket Hideout in Celadon City, would show what it is.' }
  if (visitedBuddy() && S.wild.phase === 'battle') return buddyAttackCommand(visitedBuddy(), wanted)
  if (S.attack) return { text: name + ' is still attacking.' }
  if (S.food) return { text: name + ' is busy eating.' }
  const known = knownMoves(S.mon)
  const moves = known.length > 0 ? known : FALLBACK_MOVES
  // Facing a foe, a random move is one that reaches it, and any such move is aimed at it
  const battle = S.wild?.phase === 'battle'
  const pool = battle && !wanted ? foeMoves() : moves
  const move = wanted ? moves.find((m) => moveKey(m.name) === moveKey(wanted)) : pool[Math.floor(Math.random() * pool.length)]
  if (!move) return { text: name + ' doesn\'t know "' + wanted + '". Its moves: ' + moves.map((m) => m.name).join(', ') + '.' }
  startAttack(move, { foe: battle && aimsAhead(move) })
  if (!battle) mimicLead(move)
  return { text: name + ' used ' + move.name + '!' + (move.text ? '\n' + move.text : '') }
}

// /pokemon attack while a foe is in a buddy's row: that buddy uses a move at it from its
// home, a random one that reaches it or the one named, if it can
function buddyAttackCommand(buddy, wanted) {
  const name = nameOf(buddy.name)
  if (buddy.attack) return { text: name + ' is still attacking.' }
  if (!isBuddyHome(buddy)) return { text: name + " isn't ready to face the " + wildName() + ' yet.' }
  const moves = foeMoves(buddy.name)
  const move = wanted ? moves.find((m) => moveKey(m.name) === moveKey(wanted)) : moves[Math.floor(Math.random() * moves.length)]
  if (!move) return { text: name + " can't reach the foe with \"" + wanted + '". Moves that can: ' + moves.map((m) => m.name).join(', ') + '.' }
  startBuddyAttack(buddy, move)
  return { text: name + ' used ' + move.name + '!' + (move.text ? '\n' + move.text : '') }
}
