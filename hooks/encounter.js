import { aimsAhead } from './attacks.js'
import { buddyRows, visitedBuddy } from './buddy.js'
import { FALLBACK_MOVES } from './commands.js'
import { dexKey, tierOf, TIERS } from './dex.js'
import { revealedDitto } from './events.js'
import { leaderByKey, titled } from './gyms.js'
import { bandRows, foeMiddle } from './layout.js'
import { displayName } from './names.js'
import { BALL } from './party.js'
import { knownMoves, levelOf } from './records.js'
import { VARIANTS } from './sprites.js'
import { S } from './state.js'
import { storyNow } from './stories.js'
import { thrownWild } from './wild.js'

// The wild mon on show, kept as data in wild.js, as the home mon faces it: its name, the
// moves that reach it, the ball thrown at it, and a mon that ran away coming back as one

// The foe as a sentence names it after an article, which a leader's mon goes without
export const aWildName = () => (S.wild.gym ? '' : 'a ') + wildName()

export const wildName = () => (S.wild.gym ? titled(leaderByKey(S.wild.gym.key, S.leagueRoster)) + "'s " : S.wild.variant === 'shiny' ? 'shiny wild ' : 'wild ') + displayName(S.wild.mon)

// Ditto in disguise shows itself, saying so
export function unmaskDitto() {
  const said = 'The wild ' + displayName(S.wild.mon) + ' was Ditto in disguise!'
  S.wild = { ...revealedDitto(S.wild), story: storyNow('ditto', S.nowMs, { disguise: S.wild.mon }) }
  return said
}

// Throw a ball at the foe in battle, in the home mon's strip or a buddy's row. It falls
// from the foe's middle to the ground.
export function catchCommand() {
  if (S.wild?.phase !== 'battle' && S.wild?.phase !== 'throw') return { text: 'There\'s no wild Pokémon here.' }
  if (S.wild.gym) return { text: S.leagueRoster.some((m) => m.key === S.wild.gym.key) ? "You can't catch a trainer's Pokémon!" : "You can't catch a Gym Leader's Pokémon!" }
  const buddy = visitedBuddy()
  if ((buddy ? buddy.attack : S.attack) || S.wild.phase === 'throw') return { text: 'Wait for the move to end.' }
  // A ball gives Ditto in disguise away
  const unmasked = S.wild.ditto ? unmaskDitto() + ' ' : ''
  const rows = buddy ? buddyRows(buddy) : bandRows()
  const drop = Math.max(0, rows * 2 - BALL.length - (foeMiddle(rows).y - Math.floor(BALL.length / 2)))
  S.wild = thrownWild(S.wild, S.tick, drop)
  return { text: unmasked + 'You threw a Poké Ball!' }
}

// The moves that can reach a foe in front of the mon, or of another mon of yours
export function foeMoves(name = S.mon) {
  const moves = knownMoves(name).filter(aimsAhead)
  return moves.length > 0 ? moves : FALLBACK_MOVES
}

// A mon that ran away turns up again at its own level and variant, a tier harder and
// harder still to hold in a ball
const TIER_ORDER = Object.keys(TIERS)
const RUNAWAY_CATCH = 0.5

export function runawayFoe(name) {
  const tier = TIER_ORDER[Math.min(TIER_ORDER.length - 1, TIER_ORDER.indexOf(tierOf(name)) + 1)]
  const variant = VARIANTS.includes(S.stats[name].ranAway.variant) ? S.stats[name].ranAway.variant : 'default'
  return { mon: name, variant, key: dexKey(name), tier, level: levelOf(name), runaway: true, catchScale: RUNAWAY_CATCH }
}
