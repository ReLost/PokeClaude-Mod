// What makes each trial of the Orange Crew more than a battle, as gyms-orange.js marks them: how many
// hits their mons take for Cissy's targets hit and, from 1.6.2, the stretches of Danny's sled race won
// (stage), out on Rudy's water (sea), and beside your buddy in Luana's double battle (double). It goes
// by the marks alone, never a function kept on the trainer, so a rematch saved and picked up after a
// restart keeps its trial's way.

import { dexKey } from './dex.js'
import { isFainted } from './fallen.js'
import { orangeFirst } from './orange.js'
import { pairKey } from './pairs.js'
import { S } from './state.js'
import { MON_TYPES } from './types.js'

// Each target hit, and each stretch of the race won, takes this share off the hits the leader's mons take
const FIRST_SHARE = 0.06
// On the water an Electric or Grass mon wears Rudy's mons faster, a Fire one slower, each of its
// types counted
const SEA_TIMES = { Electric: 0.8, Grass: 0.8, Fire: 1.25 }
// Each game your mon and its buddy finished together, their bond, takes this share off, up to a most
const BOND_SHARE = 0.01
const BOND_MOST = 30

// The buddy fit to fight beside your mon in a double battle, or null
export const doublePartner = () => S.buddies.find((b) => !isFainted(b.name))?.name ?? null
// The bond of a mon with the buddy at its side, 0 with none
export const partnerBond = (name) => S.pairBonds[pairKey(name, doublePartner() ?? '')] ?? 0
// What a trial's first part came to: a rematch's own, or the trial's as saved
export const firstPartOf = (trainer) => trainer.practice ?? orangeFirst(trainer.rematch ?? trainer.key).hits

// How the hits a trainer's mon takes from the mon fighting it are scaled: 1 for one of no trial
export function trialTimes(trainer, name) {
  if (trainer?.stage) return 1 - FIRST_SHARE * firstPartOf(trainer)
  if (trainer?.sea) return (MON_TYPES[dexKey(name)] ?? []).reduce((times, type) => times * (SEA_TIMES[type] ?? 1), 1)
  if (trainer?.double) return 1 - BOND_SHARE * Math.min(BOND_MOST, partnerBond(name))
  return 1
}
