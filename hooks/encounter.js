import { aimsAhead } from './attacks.js'
import { buddyRows, visitedBuddy } from './buddy.js'
import { dexKey, tierOf, TIERS } from './dex.js'
import { revealedDitto } from './events.js'
import { GYMS, titled } from './gyms.js'
import { spiritOf, trainerByKey } from './story.js'
import { bandRows, foeMiddle } from './layout.js'
import { displayName } from './names.js'
import { BALL } from './party.js'
import { knownMoves, levelOf } from './records.js'
import { VARIANTS } from './sprites.js'
import { S } from './state.js'
import { storyNow } from './stories.js'
import { thrownWild } from './wild.js'
import { ballNow, hasMasterBall, MASTER_FOR } from './keyitems.js'
import { KURT_BALLS, kurtBallFor } from './apricorns.js'
import { withItem } from './items.js'
import { isFullMoon } from './moon.js'
import { isDead, isGuest } from './status.js'
import { inParty } from './team.js'
import { ballMayRise } from './texts.js'
import { itemName, t } from './i18n.js'

// The wild mon on show, kept as data in wild.js, as the home mon faces it: its name, the
// moves that reach it, the ball thrown at it, and a mon that ran away coming back as one

// The foe as a sentence names it after an article, which a leader's mon goes without
export const aWildName = () => (S.wild.trainer ? wildName() : t('a {wild}', { wild: wildName() }))

export const wildName = () => S.wild.ghost ? t('Ghost') : S.wild.trainer ? t("{trainer}'s {name}", { trainer: titled(trainerByKey(S.wild.trainer.key)), name: displayName(S.wild.mon) }) : S.wild.variant === 'shiny' ? t('shiny wild {name}', { name: displayName(S.wild.mon) }) : t('wild {name}', { name: displayName(S.wild.mon) })

// Ditto in disguise shows itself, saying so
export function unmaskDitto() {
  const said = t('The wild {name} was Ditto in disguise!', { name: displayName(S.wild.mon) })
  S.wild = { ...revealedDitto(S.wild), story: storyNow('ditto', S.nowMs, { disguise: S.wild.mon }), unmasked: true }
  return said
}

// Throw a ball at the foe in battle, in the home mon's strip or a buddy's row. It falls
// from the foe's middle to the ground.
export function catchCommand() {
  if (S.wild?.phase !== 'battle' && S.wild?.phase !== 'throw') return { text: t("There's no wild Pokémon here.") }
  if (S.wild.ghost) return { text: t("It's a Ghost! A ball can't catch what no one can see. The Silph Scope, from the Rocket Hideout in Celadon City, would show what it is.") }
  if (S.wild.spirit) return { text: t(spiritOf(S.wild.spirit).uncaught) }
  if (S.wild.pink) return { text: '🌸 ' + t('Your ball flies back into your hand! Officer Jenny waves from the beach: "Hold it, trainer! The pink Pokémon of Pinkan Island are protected. A battle is fine, but they all stay here with their berries."') }
  if (S.wild.trainer) return { text: GYMS.some((g) => g.key === S.wild.trainer.key) ? t("You can't catch a Gym Leader's Pokémon!") : t("You can't catch a trainer's Pokémon!") }
  const buddy = visitedBuddy()
  if ((buddy ? buddy.attack : S.attack) || S.wild.phase === 'throw') return { text: t('Wait for the move to end.') }
  // A ball gives Ditto in disguise away
  const unmasked = S.wild.ditto ? unmaskDitto() + ' ' : ''
  const rows = buddy ? buddyRows(buddy) : bandRows()
  const drop = Math.max(0, rows * 2 - BALL.length - (foeMiddle(rows).y - Math.floor(BALL.length / 2)))
  // The Master Ball, kept for Mewtwo, Mew, and Johto's legends, holds one for sure, and goes; one
  // worn out, which any ball holds, or your own come back, keeps it
  if (MASTER_FOR.includes(S.wild.mon) && S.wild.hp > 0 && !S.wild.runaway && hasMasterBall()) {
    S.masterBallsUsed += 1
    S.wild = { ...thrownWild(S.wild, S.tick, drop, Infinity), attack: null, masterBall: true, ball: 'Master Ball' }
    return { text: unmasked + t('You threw the Master Ball!') }
  }
  const badges = ballNow()
  const kurt = kurtBallNow(badges.boost)
  const ball = kurt ? { name: kurt.ball.name, boost: kurt.boost } : badges
  // One of Kurt's thrown is gone from those this session holds at once, play/apricorns.js
  // spending it from the save at the turn's end
  if (kurt) {
    S.apricorns = { ...S.apricorns, balls: withItem(S.apricorns.balls, ball.name, -1) }
    S.kurtThrown = [...S.kurtThrown, ball.name]
  }
  // The foe's move in flight is let go, so a break free doesn't land it at once
  S.wild = { ...thrownWild(S.wild, S.tick, drop, ball.boost), attack: null, ball: ball.name }
  return { text: unmasked + t('You threw {a} {ball}!', { a: ball.name === 'Ultra Ball' ? 'an' : 'a', ball: itemName(ball.name) }) }
}

// A ball of Kurt's that suits the foe, thrown in place of the badges' one, out of Cozy mode and
// only at a kind a catch makes new in your Box, as the mon keeps the ball it was caught in: none
// at a mon of your own come back, nor at one still at full HP, which no ball holds; at one with no
// HP left, which any ball holds, as auto catch throws, from 1.4.8 the one suiting it best all the
// same, so the mons it catches come to live in Kurt's balls; and from 1.4.8 at a kind of your Box
// too while its mon's ball may rise to his, never joined to the party nor on show (texts.js)
export const caughtAnew = (mon) => !S.stats[mon] || isGuest(mon) || isDead(mon)
// A wild mon as a ball of Kurt's meets it, as apricorns.js's balls take it: your mon fighting it, a
// buddy visiting or else the one on show, its level and kind, and whether the moon is full
export function kurtWild(mon, { fished, foeLevel }) {
  const fighter = visitedBuddy()?.name ?? S.mon
  return { mon, fished, level: levelOf(fighter), foeLevel, shown: fighter, fullMoon: isFullMoon(S.nowMs) }
}
// Whether a kind of your Box takes a ball of Kurt's, from 1.4.8: its mon's ball may still rise,
// and it's neither on show here or in another session nor in the party, which keep theirs for good
const ballRises = (mon) => ballMayRise(S.stats[mon]) && mon !== S.mon && !S.shownElsewhere.includes(mon) && !inParty(mon)
// Of the balls held, those made for the mon they suit, the general Level Ball left out: at a kind of
// your Box only one of them goes, the Level Ball kept for kinds new to it
const GENERAL_BALLS = KURT_BALLS.filter((ball) => ball.general).map((ball) => ball.name)
const madeForTheMon = (balls) => Object.fromEntries(Object.entries(balls).filter(([name]) => !GENERAL_BALLS.includes(name)))
// The ball of Kurt's thrown at the foe now, as above, or null for the badges' one
function kurtBallNow(badgeBoost) {
  const anew = caughtAnew(S.wild.mon)
  if (S.cozy || S.wild.runaway || !(anew || ballRises(S.wild.mon)) || S.wild.hp >= S.wild.maxHp) return null
  const wild = kurtWild(S.wild.mon, { fished: Boolean(S.wild.fished), foeLevel: S.wild.level ?? 1 })
  return kurtBallFor(anew ? S.apricorns.balls : madeForTheMon(S.apricorns.balls), wild, S.wild.hp > 0 ? badgeBoost : 1)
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
  // Your Unown comes back as the letter it showed
  return { mon: name, variant, key: dexKey(name), tier, level: levelOf(name), runaway: true, catchScale: RUNAWAY_CATCH, ...(name === 'unown' ? { letter: S.unown.shown ?? 'a' } : {}) }
}

export const FALLBACK_MOVES = [{ name: 'Tackle', effect: 'tackle' }]
