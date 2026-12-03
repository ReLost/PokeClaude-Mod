// A wild mon's moves at yours, in the home strip's battles: every so often, as the difficulty
// sets, it plays one of its moves at your mon, which takes HP when it lands, flinching. With
// no HP left your mon faints, or under nuzlocke is lost. A move of yours and one of the foe's
// never play at once.

import { aimsAhead, prepareAttack } from '../attacks.js'
import { buddyNamed, isBuddyAsleep, visitedBuddy } from '../buddy.js'
import { FALLBACK_MOVES } from '../commands.js'
import { TICK_MS } from '../constants.js'
import { difficultyOf } from '../difficulty.js'
import { wildName } from '../encounter.js'
import { gymHitTimes } from '../gyms.js'
import { foeDamage, hpOf, withHp } from '../hp.js'
import { wildAt } from '../layout.js'
import { flinch } from '../motion.js'
import { movesOf } from '../moves.js'
import { sawMove } from '../research.js'
import { displayName } from '../names.js'
import { S } from '../state.js'
import { isAsleep, isDown, isFainted, isGone } from '../status.js'
import { foeX, isAtBuddy } from '../wild.js'
import { tellsMove } from './battling.js'
import { logOnce } from './errors.js'
import { loseGym } from './gyms.js'
import { knockOut } from './health.js'
import { oakExplains } from './lore.js'
import { freshen, saveRecords } from './saving.js'
import { smallToast } from './toasts.js'
import { t } from '../i18n.js'

// The share of a move's ticks after which it lands, as your mon's do
const LANDS_AT = 0.6

// The foe's moves that reach a mon in front of it
function foeMovesOf(mon) {
  const moves = movesOf(mon).filter(aimsAhead)
  return moves.length > 0 ? moves : FALLBACK_MOVES
}

// The one the foe fights: the buddy whose row it came to, or your mon
const fighterOf = (wild) => (isAtBuddy(wild) ? (visitedBuddy()?.name ?? null) : S.mon)

// Whether the one it fights can take a move now: free of its own move, awake, and on its feet
function canBeHit(wild) {
  if (!isAtBuddy(wild)) return !S.attack && !isDown() && !isAsleep()
  const b = visitedBuddy()
  return Boolean(b) && !b.attack && !isBuddyAsleep(b) && !isFainted(b.name) && !isGone(b.name)
}

// Move the foe's attack on a tick: land it, end it and set the next one, or start one once
// it's due and both mons are free for it. In a buddy's row it fights the buddy, as it fights
// your mon at home.
export function stepDefense($) {
  const wild = S.wild
  // A gym's leader fights back whatever the setting, Cozy mode having no gyms
  const fights = wild?.trainer ? true : S.foesFight
  if (!fights && wild?.attack) S.wild = { ...wild, attack: null }
  // A ghost only haunts, never hitting
  if (!fights || wild?.phase !== 'battle' || wild.ghost) return
  const every = Math.round(difficultyOf(S.difficulty).foeEveryMs / TICK_MS)
  if (wild.attack) {
    const age = S.tick - wild.attack.start
    if (!wild.attack.landed && age >= Math.round(wild.attack.ticks * LANDS_AT)) {
      S.wild = { ...wild, attack: { ...wild.attack, landed: true } }
      takeHit($, wild.attack.power, fighterOf(wild), wild).catch((err) => logOnce($, err))
    }
    if (age >= wild.attack.ticks) S.wild = { ...S.wild, attack: null, foeNextAt: S.tick + every }
    return
  }
  if (wild.foeNextAt === undefined) {
    S.wild = { ...wild, foeNextAt: S.tick + every }
    return
  }
  if (S.tick < wild.foeNextAt || wild.asleep || wild.hp === 0 || !canBeHit(wild)) return
  const moves = foeMovesOf(wild.mon)
  const move = moves[Math.floor(Math.random() * moves.length)]
  const x = foeX(wild, wildAt())
  const seed = Math.floor(Math.random() * 0x7fffffff)
  S.wild = { ...wild, attack: { move, ...prepareAttack(move, { side: 'right', seed, x, home: x }), start: S.tick, landed: false }, foeMoveTold: true }
  sawMove(wild.mon, move)
  if (tellsMove(wild.foeMoveTold)) smallToast($, t('{name} used {move}!', { name: wild.trainer ? wildName() : t('Wild {name}', { name: displayName(wild.mon) }), move: move.name }))
}

// The mon named takes the move of power the foe made, and faints with no HP left, or under
// nuzlocke is lost. A gym's leader hits harder or softer by the two mons' types, and a mon
// it leaves with no HP loses the battle on 1 HP instead; a battle over by the time the move
// lands takes nothing. Its record is taken as last saved first, so the hit lands on XP
// another session saved since the last sync. Your mon flinches, and a buddy flinches in its row.
async function takeHit($, power, name, foe) {
  if (!name) return
  await freshen($, [name])
  const down = name === S.mon ? isDown() : isFainted(name) || isGone(name)
  if (down || !S.stats[name]) return
  if (foe.trainer && (S.wild?.trainer?.key !== foe.trainer.key || S.wild.phase === 'fleeing')) return
  const times = foe.trainer ? gymHitTimes(foe.mon, name) : 1
  const left = hpOf(name) - foeDamage(name, power, foe.level ?? 1) * times
  if (foe.trainer && left <= 0) return loseGym($, name)
  S.stats[name] = withHp(name, left)
  // A battle with a hit taken is no clean win
  if (S.wild?.seed === foe.seed) S.wild = { ...S.wild, hurt: true }
  if (name === S.mon) flinch()
  else {
    const b = buddyNamed(name)
    if (b?.crew[0]) b.crew = [{ ...b.crew[0], flinchAt: S.tick }]
  }
  // The first hit a wild mon lands on yours has Professor Oak tell what HP is and how it heals
  if (name === S.mon && !foe.trainer) oakExplains($, 'hit').catch((err) => logOnce($, err))
  if (left > 0) return saveRecords($, [name])
  await knockOut($, name)
}
