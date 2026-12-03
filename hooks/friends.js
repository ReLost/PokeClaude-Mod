// Friends: a code that carries your trainer's name and partner, so a friend who adds it sees
// your partner drop by their scene now and then, and how such a visit moves; with them your
// trainer number and how far along you are; and the bonds the friends' gestures build. The
// commands and the visits' timing are play/friending.js's.

import { DEX } from './dex.js'
import { TELEPORT_TICKS } from './teleport.js'
import { checkOf, fromLetters, isTrainerId, toLetters, utf8Bytes, utf8Text } from './mystery.js'
import { t } from './i18n.js'

// The codes start so, telling them from Mystery box and trade codes at a glance
const PREFIX = 'FRND-'
const NAME_MAX = 12
export const FRIENDS_MAX = 10

// The flags' bits: the partner shiny, and the trainer's number and stats carried after the name
const SHINY = 1
const STATS = 2
// The bytes the stats take: the trainer's number's 4, the Trainer level's, the badges', and the
// mons caught's 2
const STATS_BYTES = 8

// A trainer's name and partner as a code: the partner's Pokédex number, the flags, the name's
// length and its bytes, the trainer's number and stats when given, then their check's 2, in
// base 32 letters in fours
export function friendCode({ name, mon, variant, trainer, level, badges, caught }) {
  const bytes = utf8Bytes([...name].slice(0, NAME_MAX).join(''))
  const stats = isTrainerId(trainer) ? [trainer >>> 24, (trainer >>> 16) & 255, (trainer >>> 8) & 255, trainer & 255, level & 255, badges & 255, (caught >>> 8) & 255, caught & 255] : []
  const payload = [DEX.indexOf(mon) + 1, (variant === 'shiny' ? SHINY : 0) | (stats.length > 0 ? STATS : 0), bytes.length, ...bytes, ...stats]
  const check = checkOf(payload)
  return PREFIX + toLetters([...payload, check >>> 8, check & 255]).match(/.{1,4}/g).join('-')
}

// Whether words typed start as a friend's code, any case
export const isFriendCode = (typed) => String(typed).trim().toUpperCase().startsWith(PREFIX)

// A friend's code as typed, any case, read back as { name, mon, variant, trainer, level,
// badges, caught }, a code from before the stats with only the first three, or null when it
// isn't one
export function readFriend(typed) {
  const text = String(typed).trim()
  if (!isFriendCode(text)) return null
  const read = fromLetters(text.slice(PREFIX.length))
  if (!read) return null
  const [number, flags, length] = read.bytes
  const size = 3 + length + (flags & STATS ? STATS_BYTES : 0)
  const payload = read.bytes.slice(0, size)
  if (payload.length !== size || read.bytes.length < size + 2) return null
  const check = (read.bytes[size] << 8) | read.bytes[size + 1]
  if (checkOf(payload) !== check || !DEX[number - 1]) return null
  const name = [...utf8Text(payload.slice(3, 3 + length)).replace(/\p{C}/gu, '')].slice(0, NAME_MAX).join('').trim()
  if (!name) return null
  const friend = { name, mon: DEX[number - 1], variant: flags & SHINY ? 'shiny' : 'default' }
  if (!(flags & STATS)) return friend
  const s = payload.slice(3 + length)
  // A trainer no card has, as a code made by hand could name, is no friend's; the stats no
  // higher than a trainer's can be
  const trainer = ((s[0] << 24) | (s[1] << 16) | (s[2] << 8) | s[3]) >>> 0
  if (!isTrainerId(trainer)) return null
  return { ...friend, trainer, level: Math.min(s[4], LEVEL_MOST), badges: Math.min(s[5], BADGES_MOST), caught: Math.min((s[6] << 8) | s[7], DEX.length) }
}

const LEVEL_MOST = 20
const BADGES_MOST = 8

// A friend's stats as words, like "Lv. 7 · 5 🏅 · 82 caught", or none from an older code
export const statsWords = (f) => ([f.level, f.badges, f.caught].every(Number.isInteger) ? t('Lv. {level} · {badges} 🏅 · {caught} caught', { level: f.level, badges: f.badges, caught: f.caught }) : '')

// A bond with a friend grows by the points each gesture of theirs brings: a visit from their
// partner, a Mystery box of theirs opened, their thanks or cheer, each rank from its points
export const BOND_POINTS = { visit: 1, cheer: 1, gift: 2, thanks: 2 }
export const BOND_RANKS = [
  { at: 0, name: 'Acquaintance', together: 'acquainted' },
  { at: 10, name: 'Pal', together: 'Pals' },
  { at: 30, name: 'Best Friends', together: 'Best Friends' },
]
export const BEST_FRIENDS_AT = BOND_RANKS.at(-1).at
export const rankOf = (points) => BOND_RANKS.findLast((r) => points >= r.at)

// The bonds as the store keeps them, points by the friend's trainer number, sound ones only
export const bondsOf = (saved) =>
  saved && typeof saved === 'object' && !Array.isArray(saved) ? Object.fromEntries(Object.entries(saved).filter(([, points]) => Number.isInteger(points) && points > 0)) : {}

// A friend's key for the Friends tab's buttons: their trainer number, or their name from an
// older code, so a press finds them however the list has moved
export const friendKey = (f) => (f.trainer ? 't' + f.trainer : 'n' + f.name)

// Whether two entries are the same friend: one trainer number, or, from a code before them,
// one name
export const sameFriend = (a, b) => (a.trainer && b.trainer ? a.trainer === b.trainer : a.name.toLowerCase() === b.name.toLowerCase())

// The friends added, as the store keeps them, any not one left out
export const friendsOf = (saved) =>
  (Array.isArray(saved) ? saved : [])
    .filter((f) => f && typeof f.name === 'string' && f.name && DEX.includes(f.mon) && ['default', 'shiny'].includes(f.variant) && (f.trainer === undefined || isTrainerId(f.trainer)))
    .slice(0, FRIENDS_MAX)

// A visit: the partner walks in from the left to its spot, stays a while hopping now and then
// with a heart, and walks back out, a step every STEP_TICKS. Where it is at age ticks into the
// visit, as { x, facing, staying }, or null once it's gone.
export const VISIT_STAY_TICKS = 200
const STEP_TICKS = 2
// How long the walk in takes, and the whole visit, its walks in and out with its stay; a
// visit stays VISIT_STAY_TICKS unless it says otherwise, as a buddy come to play does
export const walkInTicks = (width, stop) => (stop + width) * STEP_TICKS
export const visitTicks = (width, stop, stay = VISIT_STAY_TICKS) => 2 * walkInTicks(width, stop) + stay
// How long a visitor takes to come, walking in or teleporting, and its whole visit
export const arriveTicks = (v, width) => (v.teleport ? TELEPORT_TICKS : walkInTicks(width, v.stop))
export const visitLength = (v, width) => 2 * arriveTicks(v, width) + (v.stay ?? VISIT_STAY_TICKS)
// A visitor that teleports, as a Psychic team mon does, comes and goes at its spot in a ring of
// light instead, ring telling how far along, as teleport.js draws it
export function visitorAt(age, width, stop, stay = VISIT_STAY_TICKS, teleport = false) {
  if (teleport) {
    if (age < TELEPORT_TICKS) return { x: stop, facing: 'right', staying: false, still: true, ring: { done: age / TELEPORT_TICKS, coming: true } }
    if (age < TELEPORT_TICKS + stay) return { x: stop, facing: 'right', staying: true }
    const gone = age - TELEPORT_TICKS - stay
    return gone >= TELEPORT_TICKS ? null : { x: stop, facing: 'right', staying: false, still: true, ring: { done: gone / TELEPORT_TICKS, coming: false } }
  }
  const walk = walkInTicks(width, stop)
  if (age < walk) return { x: -width + Math.floor(age / STEP_TICKS), facing: 'right', staying: false }
  if (age < walk + stay) return { x: stop, facing: 'right', staying: true }
  const x = stop - Math.floor((age - walk - stay) / STEP_TICKS)
  return x <= -width ? null : { x, facing: 'left', staying: false }
}
