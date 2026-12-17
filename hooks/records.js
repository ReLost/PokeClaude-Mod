import { BERRIES } from './art.js'
import { autoEvolves } from './autopilot.js'
import { TICK_MS } from './constants.js'
import { DIFFICULTIES } from './difficulty.js'
import { everyEvolutionOf, evolutionsOf, friendshipEvolutionOf, itemsFor, levelEvolutionOf, preEvolutionOf, startLevel } from './evolutions.js'
import { levelAt, MAX_LEVEL, xpAt } from './levels.js'
import { MOVE_FX, movesOf } from './moves.js'
import { displayName } from './names.js'
import { S } from './state.js'
import { isOpen } from './trainerlevel.js'
import { hasRunAway, inBox, isDead, isDown, isFainted, isGone, isHealing } from './status.js'
import { t } from './i18n.js'

// A mon's record as this session reads it: its name, XP, level, and friendship, what they
// let it evolve into, and whether it has fainted, is healing, or is gone

// The mon's diary of the turns spent with you, or null for none or one a hand-edited save broke
export const togetherOf = (name) => {
  const together = S.stats[name]?.together
  return ['ms', 'turns', 'days'].every((key) => Number.isFinite(together?.[key])) ? together : null
}

// A mon that came in a trade from another trainer, not one you sent yourself. A trade from
// before codes were kept with their sender's number counts as yours.
export const fromAnotherTrainer = (trainerId) => (name) => {
  const sender = S.stats[name]?.traded?.trainer
  return Number.isFinite(sender) && sender !== trainerId
}

// The ribbons a mon earns for the hours of work you spend together
export const TOGETHER_RIBBONS = [{ name: 'Work', hours: 10 }, { name: 'Partner', hours: 50 }, { name: 'Best Friends', hours: 100 }]
export const ribbonsAt = (ms) => TOGETHER_RIBBONS.filter((ribbon) => ms >= ribbon.hours * 3600000)
// A ribbon of the hours together in words, each a whole name of its own, so Polish can bend it
export const ribbonTitle = (ribbon) => ({ Work: t('Work Ribbon'), Partner: t('Partner Ribbon'), 'Best Friends': t('Best Friends Ribbon') })[ribbon.name]

// A nickname lives in the mon's record too, so it follows the mon through evolution
export const nameOf = (name) => S.stats[name]?.nickname ?? displayName(name)

// Like "Sparky (Pikachu)", or just "Pikachu" without a nickname
export const fullNameOf = (name) => (S.stats[name]?.nickname ? S.stats[name].nickname + ' (' + displayName(name) + ')' : displayName(name))

// XP lives in each mon's record. A mon that hasn't earned any starts at its first level.
export const recordXp = (name, record) => record?.xp ?? xpAt(startLevel(name))
export const xpOf = (name) => recordXp(name, S.stats[name])
export const levelOf = (name) => levelAt(xpOf(name))

// The level line above the meters, at most five columns wide
export const levelLine = (name = S.mon) => (levelOf(name) < MAX_LEVEL ? 'Lv ' : 'Lv') + levelOf(name)

// Friendship, 0 to 255 as in the games since gen 2: how close a mon is to you, apart from
// how happy it is right now. It lives in the mon's record too. A mon raised before it was
// counted starts at 70 and a point a level, at most FIRST_FRIENDSHIP_MAX, so none is near
// enough to evolve the day it's counted.
export const FRIENDSHIP_MAX = 255
export const EVOLVE_FRIENDSHIP = 220
const FIRST_FRIENDSHIP = 70
const FIRST_FRIENDSHIP_MAX = 150
// What raises it and what takes it away
export const FRIENDSHIP = { pet: 3, feed: 2, turn: 1, level: 2, faint: -10 }

export const recordFriendship = (name, record) => record?.friendship ?? Math.min(FIRST_FRIENDSHIP_MAX, FIRST_FRIENDSHIP + levelAt(recordXp(name, record)))
export const friendshipOf = (name) => recordFriendship(name, S.stats[name])

// The tricks a mon learns as it grows fond of you, each at its friendship; petted, it plays one
// now and then
export const TRICKS = [
  { name: 'spin', at: 120 },
  { name: 'dance', at: 170 },
  { name: 'flip', at: 220 },
]
export const tricksOf = (name) => TRICKS.filter((t) => friendshipOf(name) >= t.at).map((t) => t.name)

// A kind's favorite berry, one of BERRIES, the same for every mon of it
export function favoriteBerryOf(name) {
  let hash = 0
  for (const ch of name) hash = (hash * 31 + ch.codePointAt(0)) >>> 0
  return BERRIES[hash % BERRIES.length].name
}

export function bumpFriendship(name, amount) {
  S.stats[name] = { ...S.stats[name], friendship: Math.max(0, Math.min(FRIENDSHIP_MAX, friendshipOf(name) + amount)) }
}

// Like "Friendship 180/255, friendly", in words close to the games'
const FRIENDSHIP_WORDS = [[EVOLVE_FRIENDSHIP, 'very friendly'], [150, 'friendly'], [100, 'getting used to you'], [50, 'wary of you'], [0, 'not fond of you']]
export const friendshipWords = (name) => FRIENDSHIP_WORDS.find(([at]) => friendshipOf(name) >= at)[1]
export const friendshipLine = (name) => t('Friendship') + ' ' + friendshipOf(name) + '/' + FRIENDSHIP_MAX + ', ' + t(friendshipWords(name))

// Whether your box holds a mon of this kind, one lost not counting. One that ran away counts,
// as catching its kind brings it back. The box keeps one of each kind, so no evolution or
// trade goes into one held already: it would take that mon's record over.
export const ownsKind = (mon) => inBox(mon) && !isDead(mon)
// Why a kind held by a mon that ran away can't come to the box, after "Your Abra "
export const RAN_AWAY_HELD = 'ran away, and your box keeps its place until you catch it back or release it'

// The mon name's level lets it become, or its friendship at this time of day, or null, a
// kind held already never
function levelReadyInto(name) {
  const evolution = levelEvolutionOf(name, S.nowMs, S.stats[name])
  if (evolution && levelOf(name) >= evolution.level) return ownsKind(evolution.into) ? null : evolution.into
  const friendly = friendshipEvolutionOf(name, S.nowMs)
  return friendly && friendshipOf(name) >= EVOLVE_FRIENDSHIP && !ownsKind(friendly.into) ? friendly.into : null
}

// The mon on show's, while it isn't evolving already or holding an Everstone, in Cozy mode too,
// as an evolution can't be taken back, nor while a trade's evolution it's owed holds the item it took
export function readyToEvolve() {
  if (S.evolving || isDown() || S.stats[S.mon]?.everstone || S.stats[S.mon]?.evolveHeld) return null
  return levelReadyInto(S.mon)
}

// Whether the mon came in a trade owed entry's evolution, the item it holds taken from the Bag
// as it came, so the evolution spends nothing more
export const tradeHeld = (name, entry) => Boolean(S.stats[name]?.evolveHeld) && S.stats[name].evolveOwed === entry.into

// The items a mon's record holds for the Bag to have back as it leaves: an Everstone, and the item
// a trade evolution it's owed took
export const heldItems = (record) => [...(record?.everstone ? ['Everstone'] : []), ...(record?.evolveHeld ? [record.evolveHeld] : [])]

// The evolution owed the mon on show as it's shown, the save loads, or it comes back: saved on
// its record as evolveOwed as it came due, its level's with autoevolve on or a trade's, so none
// is lost to a session closing before the mon was free to evolve. /pokemon stop and an
// Everstone hold it back.
export function dueEvolution() {
  const record = S.stats[S.mon]
  // Only one of its own evolutions counts, whatever a save edited by hand holds; a trade's whose
  // item was taken as it came plays even while Cozy mode has Gold and Silver's wait
  const ways = record?.evolveHeld ? everyEvolutionOf(S.mon) : evolutionsOf(S.mon)
  const owed = ways.some((e) => e.into === record?.evolveOwed) ? record.evolveOwed : null
  // A level's waits on autoevolve, as it did as it came due, whatever the time of day now; a trade's doesn't
  const byLevel = !record?.evolveHeld && !ways.find((e) => e.into === owed)?.trade
  return owed && (autoEvolves() || !byLevel) && !ownsKind(owed) && !S.evolving && !isDown() && !record.everstone ? owed : null
}

// The evolutions a stone or a trade takes the mon on show to that its button offers, given
// the bag: from the first of STONE_BUTTON_LEVELS into a family's second form, from the second
// into its third (a baby counting for none, as in gen 1), with the item in the bag, or none
// needed in Cozy mode. Off, held back by an Everstone, down, or evolving already, none.
// /pokemon evolve and the Bag evolve at any level.
const STONE_BUTTON_LEVELS = [30, 40]
export const stoneButtonLevel = (name) => STONE_BUTTON_LEVELS[preEvolutionOf(name) ? 1 : 0]
function stoneReadyFor(name, bag) {
  if (levelOf(name) < stoneButtonLevel(name)) return []
  return evolutionsOf(name).filter((e) => itemsFor(e).length > 0 && !ownsKind(e.into) && (S.cozy || itemsFor(e).every((item) => bag[item] > 0)))
}
export function stoneEvolutionsReady(bag) {
  if (!S.stoneButton || !isOpen('bag') || S.evolving || S.evolveDue || isDown() || S.stats[S.mon]?.everstone) return []
  return stoneReadyFor(S.mon, bag)
}

// What a mon in the box could evolve into now, given the bag: by its level or friendship, or by
// a stone or a trade as the button would offer it, unless an Everstone holds it back; or null
export const evolvesNowInto = (name, bag) => (S.stats[name]?.everstone ? null : (levelReadyInto(name) ?? stoneReadyFor(name, bag)[0]?.into ?? null))
export const canEvolveNow = (name, bag) => evolvesNowInto(name, bag) !== null

export const HEAL_MS = 5 * 60 * 1000
// No Pokémon Center stay lasts longer than this, so one ending later than it from now was set
// before the clock was put back, and is over
const LONGEST_STAY_MS = Math.max(...Object.values(DIFFICULTIES).map((d) => d.centerMs))
export const healOver = (name) => isHealing(name) && !(S.nowMs < S.stats[name].healing.until && S.stats[name].healing.until - S.nowMs <= LONGEST_STAY_MS)
const REVIVED = { food: 50, happiness: 30 }

export const revivedMeters = () => ({ food: { value: REVIVED.food, at: S.nowMs }, happiness: { value: REVIVED.happiness, at: S.nowMs } })

export const conditionOf = (name) => (hasRunAway(name) ? t('ran away') : isHealing(name) ? t('healing') : isFainted(name) ? t('fainted') : null)

export const goneLine = (name) => (isDead(name) ? t('{name} fainted for good. Rest well.', { name: displayName(name) }) : t('{name} ran away. It may turn up in the wild.', { name: nameOf(name) }))

// What a command the shown mon can't do while it's down says instead
export function downReply() {
  const name = nameOf(S.mon)
  if (isGone(S.mon)) return { text: goneLine(S.mon) + t(' /pokemon <mon> picks another.') }
  if (isHealing(S.mon)) {
    const minutes = Math.max(1, Math.ceil((S.stats[S.mon].healing.until - S.nowMs) / 60000))
    return { text: t("{name} is resting at the Pokémon Center. It's back in {minutes} min.", { name, minutes }) }
  }
  return { text: t('{name} has fainted. /pokemon revive takes it to a Pokémon Center.', { name }) }
}

// The heal in this session's ticks, from its saved times, so a session started midway
// joins it where it's at
export function healTicks() {
  const { from, until } = S.stats[S.mon].healing
  const start = Math.min(from ?? until - HEAL_MS, until)
  return { startTick: S.tick - Math.max(0, Math.round((S.nowMs - start) / TICK_MS)), endTick: S.tick + Math.round((until - S.nowMs) / TICK_MS) }
}

// A heal that's over sends the mon back at full HP, and a fainted one stood up with some food
// and happiness and a fresh faint clock
export function settleHeal(name) {
  if (!healOver(name)) return false
  const { fainted, healing, starving, hp, ...record } = S.stats[name]
  S.stats[name] = fainted ? { ...record, ...revivedMeters() } : record
  return true
}

// A mon that ran away back in the box: its record as it left, revived
export function takeBack(name) {
  const { ranAway, fainted, healing, starving, ...record } = S.stats[name]
  S.stats[name] = { ...record, ...revivedMeters() }
}

export const healingReply = () => ({ text: downReply().text + t(' Wait for it before switching.') })

// A mon knows the first MOVES_AT_START of its own moves from the start, and learns the rest
// spread evenly before the level it evolves at, or before LEARN_SPAN levels past the one it
// starts at when no level evolves it
const MOVES_AT_START = 2
const LEARN_SPAN = 25

// The level each of a mon's own moves is learned at, in its moves' order
export function moveLevels(name) {
  const own = movesOf(name)
  const start = startLevel(name)
  const end = levelEvolutionOf(name)?.level ?? start + LEARN_SPAN
  const later = own.length - MOVES_AT_START
  return own.map((_, i) => (i < MOVES_AT_START ? 0 : Math.round(start + ((end - start) * (i - MOVES_AT_START + 1)) / (later + 1))))
}

// The own moves a mon learned growing past level was, but none a TM taught it first
export function movesLearnedSince(name, was) {
  const levels = moveLevels(name)
  const level = levelOf(name)
  const taught = S.stats[name]?.learned ?? []
  return movesOf(name).filter((m, i) => levels[i] > was && levels[i] <= level && !taught.includes(m.name)).map((m) => m.name)
}

// A mon's moves: the own ones its level has taught it, then the ones TMs taught it, as tms.js
// keeps them in its record
export function knownMoves(name) {
  const levels = moveLevels(name)
  const level = levelOf(name)
  const own = movesOf(name).filter((_, i) => levels[i] <= level)
  const taught = (S.stats[name]?.learned ?? []).filter((move) => !own.some((m) => m.name === move))
  return [...own, ...taught.map((move) => ({ name: move, tm: true, teacher: S.stats[name]?.taughtBy?.[move] ?? null, ...MOVE_FX[move] }))]
}
// A move as the lists name it: one a TM taught marked so, one a buddy taught with its name
export const moveLabel = (m) => m.name + (m.teacher ? t(' (from {name})', { name: nameOf(m.teacher) }) : m.tm ? ' (TM)' : '')

export const knowsMove = (name, move) => knownMoves(name).some((m) => m.name === move)
