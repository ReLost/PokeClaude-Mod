// The gags a team mon over to say hi plays, by its kind, as scene.js draws them and
// play/teamvisits.js cues what they do to the mon on show: Gengar's line hiding and popping up
// at its side, Voltorb's posing as a Poké Ball till it sparks, Magikarp's useless Splash, Ditto
// turning into your mon, Abra's line teleporting about, Psyduck's headache, Snorlax's yawn
// that catches, Machop's line flexing, Jigglypuff's song that sends your mon to sleep,
// Slowpoke fishing with its tail, Mr. Mime's wall in the air, Meowth's coin, Onix too long for
// the strip, Exeggcute's heads falling out, Porygon glitching, Farfetch'd swinging its leek,
// and Clefairy's dance. Only a kind with a gag drops by: a mon with nothing of its own to show
// would just stand there.

import { dexKey } from './dex.js'
import { SPRITES } from './frames.js'
import { walkInTicks } from './friends.js'
import { S } from './state.js'

export const GAGS = {
  gastly: 'prank', haunter: 'prank', gengar: 'prank',
  voltorb: 'ball', electrode: 'ball',
  magikarp: 'splash',
  ditto: 'copy',
  abra: 'teleport', kadabra: 'teleport', alakazam: 'teleport',
  psyduck: 'headache', golduck: 'headache',
  snorlax: 'yawn',
  machop: 'flex', machoke: 'flex', machamp: 'flex',
  jigglypuff: 'sing', wigglytuff: 'sing', igglybuff: 'sing',
  slowpoke: 'fish', slowbro: 'fish',
  mrmime: 'wall',
  meowth: 'coin', persian: 'coin',
  onix: 'long',
  exeggcute: 'heads',
  porygon: 'glitch',
  farfetchd: 'leek',
  clefairy: 'dance', clefable: 'dance',
}
export const gagOf = (mon) => GAGS[dexKey(mon)] ?? null

// How long a team mon stays once it has walked in, in ticks
export const TEAM_STAY = 240

// The tick of its stay each gag does something to the mon on show: Gengar's line pops up at its
// side, Voltorb sparks, Snorlax's yawn catches
export const CUES = { prank: 140, ball: 120, yawn: 100, coin: 150, heads: 120 }

// The ticks a team mon has stayed, or null while it walks in, once its stay is up, or with its
// sprite gone: the scene, its gag's cue, and the greeting it gets all count from this
export function teamStayed(v) {
  if (!SPRITES[v.mon]) return null
  const stayed = S.tick - v.start - walkInTicks(SPRITES[v.mon].width, v.stop)
  return stayed >= 0 && stayed < v.stay ? stayed : null
}
