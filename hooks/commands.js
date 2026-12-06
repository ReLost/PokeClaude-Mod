import { aimsAhead } from './attacks.js'
import { isBuddyHome, mimicLead, startBuddyAttack, visitedBuddy } from './buddy.js'
import { foeMoves, wildName } from './encounter.js'
import { startAttack } from './motion.js'
import { displayName } from './names.js'
import { downReply, knownMoves, moveLabel, nameOf } from './records.js'
import { MONS } from './sprites.js'
import { S } from './state.js'
import { inBox, isDead, isDown, isPetted } from './status.js'
import { nextTm, TM_USES } from './tms.js'
import { isAtBuddy } from './wild.js'
import { SETTINGS } from './texts.js'
import { t } from './i18n.js'

// The /pokemon options that need nothing from the engine, and which options wait while
// the mon evolves, eats, or enjoys a pet

// Petting, feeding, sleeping, attacking, releasing, and switching mons wait while it evolves
const WAITS_FOR_EVOLUTION = ['pet', 'feed', 'sleep', 'attack', 'release', 'catch', 'new', 'use']
// While it eats a berry or enjoys a pet, only the commands that just show something, or set
// focus or the toasts, run, so nothing changes the record the berry or pet is about to fill
const SHOWS_ONLY = ['', 'list', 'help', 'stats', 'box', 'party', 'moves', 'dex', 'research', 'focus', 'toasts', 'settings', 'bag', 'journal', 'gyms', 'year', 'map', 'card', 'friend', 'news', 'oak', 'update']
// The settings change nothing the berry or the pet is about to fill
const isSetting = (verb) => SETTINGS.some(([usage]) => usage.split(' ')[0] === verb)
export const waitsForCare = (asked) =>
  (S.food !== null || isPetted()) && !SHOWS_ONLY.includes(asked.split(' ')[0]) && !isSetting(asked.split(' ')[0]) && asked !== 'attack list' && !buddyFights(asked)

// A foe in a buddy's row is that buddy's to fight, so attacking and throwing a ball at it
// don't wait on the mon
export const buddyFights = (asked) => isAtBuddy(S.wild) && ['attack', 'catch'].includes(asked.split(' ')[0]) && asked !== 'attack list'

export const evolvingReply = () => ({ text: t('{name} is evolving! /pokemon stop cancels it.', { name: nameOf(S.mon) }) })
export const careReply = () => ({ text: t(S.food ? '{name} is busy eating. Try again in a moment.' : '{name} is enjoying the pets. Try again in a moment.', { name: nameOf(S.mon) }) })

// What stops the mon fighting now, as the command's reply, or null when it's free. A foe
// in a buddy's row waits only on that buddy.
export function battleWait() {
  if (S.wild?.asleep) return asleepFoeReply()
  const buddy = visitedBuddy()
  if (buddy) return buddy.food !== null ? { text: t('{name} is busy eating. Try again in a moment.', { name: nameOf(buddy.name) }) } : null
  if (S.evolving !== null) return evolvingReply()
  if (S.food !== null || isPetted()) return careReply()
  if (isDown()) return downReply()
  return null
}

// What a sleeping foe gets you, as Snorlax does until it's woken
export const asleepFoeReply = () => ({ text: t('The wild Snorlax is fast asleep. /compact, or a Poké Flute from your bag, would wake it.') })

export const waitsForEvolution = (asked) => S.evolving !== null && (MONS.includes(asked) || WAITS_FOR_EVOLUTION.includes(asked.split(' ')[0])) && !buddyFights(asked)

// Drop a mon's record from the box, so it starts over at its first level with fresh
// meters. The active mon stays on screen and starts over in place.
export function releaseCommand(wanted) {
  if (!wanted) return { text: t('Name the mon to release, like /pokemon release {mon}. /pokemon box lists yours.', { mon: S.mon }) }
  if (!MONS.includes(wanted)) return { text: t('Unknown mon "{mon}". /pokemon box lists yours.', { mon: wanted }) }
  if (!inBox(wanted) || isDead(wanted)) return { text: t("{name} isn't in your box.", { name: displayName(wanted) }) }
  const name = nameOf(wanted)
  delete S.stats[wanted]
  if (wanted !== S.mon) return { text: t('You release {name}. Bye-bye, {name}!', { name }) }
  S.evolveDue = null
  return { text: t('You release {name}. Bye-bye, {name}! A fresh {species} takes its place.', { name, species: displayName(S.mon) }) }
}

export const NICKNAME_MAX = 12

// A nickname as typed with control characters taken out and its spaces closed up
export const cleanNickname = (wanted) => wanted.replace(/(?!\u200d)\p{C}/gu, '').replace(/\s+/g, ' ').trim()

// Name a mon, the active one unless another is named. Its species name, as in the games, takes
// the nickname away.
export function nicknameCommand(wanted, mon = S.mon) {
  const species = displayName(mon)
  const nickname = cleanNickname(wanted)
  if (!nickname) {
    const now = S.stats[mon]?.nickname ? t('{species} goes by {nickname}. ', { species, nickname: S.stats[mon].nickname }) : ''
    return { text: now + t('Name it with /pokemon nickname <name>, up to {max} characters.', { max: NICKNAME_MAX }) }
  }
  if ([...nickname].length > NICKNAME_MAX) return { text: t("That's too long. A nickname fits {max} characters.", { max: NICKNAME_MAX }) }
  const old = S.stats[mon]?.nickname
  if (moveKey(nickname) === moveKey(species) || moveKey(nickname) === moveKey(mon)) {
    if (!old) return { text: t('{species} has no nickname.', { species }) }
    const { nickname: _, ...rest } = S.stats[mon]
    if (Object.keys(rest).length > 0) S.stats[mon] = rest
    else delete S.stats[mon]
    return { text: t('{old} is just {species} again.', { old, species }) }
  }
  S.stats[mon] = { ...S.stats[mon], nickname }
  return { text: t('{old} is now {nickname}!', { old: old ?? species, nickname }) }
}

export const FALLBACK_MOVES = [{ name: 'Tackle', effect: 'tackle' }]
export const moveKey = (name) => name.toLowerCase().replace(/[\s\-_'.]/g, '')

// A mon's moves, like "Pikachu knows Thunderbolt, Quick Attack, Thunder, Agility, Fly (TM).",
// and the TM it's closest to learning, like "Next TM: Supersonic, 37/50 calls."
export function movesText(name) {
  const known = knownMoves(name)
  const moves = known.length > 0 ? known : FALLBACK_MOVES
  const next = nextTm(S.stats[name], known.map((m) => m.name))
  const tm = next ? t(' Next TM: {move}, {calls}/{uses} calls.', { move: next.move, calls: next.calls, uses: TM_USES }) : ''
  return { text: t('{name} knows {moves}.', { name: nameOf(name), moves: moves.map(moveLabel).join(', ') }) + tm }
}

// Play a random move, or the one named, and announce it. "list" lists the moves instead.
export function attackCommand(wanted) {
  const name = nameOf(S.mon)
  if (wanted === 'list') return movesText(S.mon)
  if (S.wild?.ghost) return { text: t('Nothing touches the Ghost. The Silph Scope, from the Rocket Hideout in Celadon City, would show what it is.') }
  if (visitedBuddy() && S.wild.phase === 'battle') return buddyAttackCommand(visitedBuddy(), wanted)
  if (S.attack) return { text: t('{name} is still attacking.', { name }) }
  if (S.food) return { text: t('{name} is busy eating.', { name }) }
  const known = knownMoves(S.mon)
  const moves = known.length > 0 ? known : FALLBACK_MOVES
  // Facing a foe, a random move is one that reaches it, and any such move is aimed at it
  const battle = S.wild?.phase === 'battle'
  const pool = battle && !wanted ? foeMoves() : moves
  const move = wanted ? moves.find((m) => moveKey(m.name) === moveKey(wanted)) : pool[Math.floor(Math.random() * pool.length)]
  if (!move) return { text: t('{name} doesn\'t know "{move}". Its moves: {moves}.', { name, move: wanted, moves: moves.map((m) => m.name).join(', ') }) }
  startAttack(move, { foe: battle && aimsAhead(move) })
  if (!battle) mimicLead(move)
  return { text: t('{name} used {move}!', { name, move: move.name }) + (move.text ? '\n' + t(move.text) : '') }
}

// /pokemon attack while a foe is in a buddy's row: that buddy uses a move at it from its
// home, a random one that reaches it or the one named, if it can
function buddyAttackCommand(buddy, wanted) {
  const name = nameOf(buddy.name)
  if (buddy.attack) return { text: t('{name} is still attacking.', { name }) }
  if (!isBuddyHome(buddy)) return { text: t("{name} isn't ready to face the {wild} yet.", { name, wild: wildName() }) }
  const moves = foeMoves(buddy.name)
  const move = wanted ? moves.find((m) => moveKey(m.name) === moveKey(wanted)) : moves[Math.floor(Math.random() * moves.length)]
  if (!move) return { text: t('{name} can\'t reach the foe with "{move}". Moves that can: {moves}.', { name, move: wanted, moves: moves.map((m) => m.name).join(', ') }) }
  startBuddyAttack(buddy, move)
  return { text: t('{name} used {move}!', { name, move: move.name }) + (move.text ? '\n' + t(move.text) : '') }
}
