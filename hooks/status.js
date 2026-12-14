import { FLINCH_TICKS, HOP_TICKS, SHAKE_TICKS, SLEEP_AFTER_MS, TICK_MS } from './constants.js'
import { isHome } from './layout.js'
import { ruinsOpen } from './ruins.js'
import { S } from './state.js'

// What the shown mon is doing or going through right now

export const isHopping = () => S.tick - S.hopStart < HOP_TICKS
export const isPetted = () => S.tick < S.petUntil
export const isFlinching = () => S.tick - S.flinchStart < FLINCH_TICKS
// Put to bed with /pokemon sleep, saved with the mon's meters so it stays asleep across sessions.
export const isTuckedIn = () => S.stats[S.mon]?.asleep === true
// Five quiet minutes make it drowsy, in this session only
export const isDrowsy = () => (S.tick - S.lastActive) * TICK_MS >= SLEEP_AFTER_MS
// Tucked in or drowsy, it walks home first and falls asleep once it gets there
export const isAsleep = () => !S.working && (isTuckedIn() || isDrowsy()) && isHome() && !isDown()

// The strip taken by a foe, a wild mon or a trainer's, or Team Rocket's motto, so no other one comes:
// what every start of a battle checks, last thing before it takes the strip
export const stripTaken = () => Boolean(S.wild || S.rocketMotto)

// A mon that ran away keeps its record, marked ranAway, and a dead one keeps only its
// dead mark, so the species stays locked until a new one is caught. A fainted one keeps
// fainted until it's healed, with healing set while it's at the Pokémon Center.
export const isDead = (name) => Boolean(S.stats[name]?.dead)
export const hasRunAway = (name) => Boolean(S.stats[name]?.ranAway) && !isDead(name)
export const isGone = (name) => isDead(name) || hasRunAway(name)
export const isFainted = (name) => Boolean(S.stats[name]?.fainted) && !isGone(name)
// A mon at the Pokémon Center, fainted or taken there to get its HP back
export const isHealing = (name) => !isGone(name) && typeof S.stats[name]?.healing?.until === 'number'
// A mon away at Professor Oak's Lab for his study, as play/labwork.js sends one, but while Cozy mode
// sets his study aside
export const isAway = (name) => S.labAway === name && !S.cozy
// A mon helping at the dig of the Ruins of Alph, while they're open
export const atTheDig = (name) => S.digHelper === name && ruinsOpen()
// The mon working at a job, or picked by hand for one and resting, the dig or a role in the garden,
// or training at the dojo
export const atWork = (name) => atTheDig(name) || Object.values(S.jobWorkers).includes(name) || name === S.dojoTrainee
// The shown mon is fainted, gone, or away at the Pokémon Center, so it stays still and
// nothing it does runs
export const isDown = () => isFainted(S.mon) || isGone(S.mon) || isHealing(S.mon)
// A mon shown in Free or Cozy mode with no record of its own is a guest, its record marked so:
// it grows and is cared for as any mon, but stays out of the box and all it counts, the
// Trainer XP and the gyms among them, and Trainer mode doesn't show it
export const isGuest = (name) => Boolean(S.stats[name]?.guest)
// With Nuzlocke on, a mon of yours that faints is lost for good, never revived
export const losesFainted = (name) => S.nuzlockeOn && !isGuest(name)
export const inBox = (name) => Boolean(S.stats[name]) && typeof S.stats[name] === 'object' && !isGuest(name)
// The mons in your Box, none gone
export const boxNames = () => Object.keys(S.stats).filter((name) => inBox(name) && !isGone(name))
// Whether the box holds no mon, its guests aside, as a save yet to choose its partner
export const boxEmpty = () => !Object.keys(S.stats).some(inBox)

export function markActive() {
  S.lastActive = S.tick
}

// The flinch shows unless a move plays or the mon is calling you over
export const isWincing = () => isFlinching() && !S.attack && !isAlerted()
export const isShaking = () => isWincing() && S.tick - S.flinchStart < SHAKE_TICKS

export const isBackingUp = () => S.attack !== null && S.attack.backing === true

// A due evolution waits until the mon is idle, awake, not calling you over, done with
// any move or berry, and rid of any wild mon
export const isFree = () => !S.working && !S.attack && !S.food && !S.wild && !isAsleep() && !isAlerted() && !isDown()

// The mon calls you over while a dialog waits on a call to one of alertTools,
// or until the idle alert runs out at alertUntil
export const isAlerted = () => S.alertTools.size > 0 || S.tick < S.alertUntil
