// A kind's signature move played in its Pokédex entry, once its research shows it, as the Trainer
// Card's partner plays its own: the entry's tab drawn anew as the move's frame moves on, and at rest
// once it's played.

import { prepareAttack } from '../attacks.js'
import { SPRITES } from '../frames.js'
import { SIGNATURE_MOVES, signatureOf } from '../moves.js'
import { displayName } from '../names.js'
import { partnerCanvas, signatureSvg } from '../paint.js'
import { S } from '../state.js'
import { t } from '../i18n.js'
import { tabChangedAlone } from './panes.js'
import { DEX_PANE_ID } from './paneids.js'

// A frame every so many ticks, a picture this many pixels tall for the mon
const FRAME_TICKS = 3
const MOVE_PX = 64

export function playDexMove(mon) {
  const move = signatureOf(mon)
  if (!move) return
  const seed = Math.floor(Math.random() * 0x7fffffff)
  S.dexMove = { mon, drawn: 0, attack: { ...prepareAttack(move, { side: 'right', seed, x: 0, home: 0 }), start: S.tick } }
  tabChangedAlone(DEX_PANE_ID)
}

export function stepDexMove() {
  const playing = S.dexMove
  if (!playing) return
  // Another mon opened, its move is over
  if (playing.mon !== S.dexPicked) {
    S.dexMove = null
    return
  }
  const frame = Math.floor((S.tick - playing.attack.start) / FRAME_TICKS)
  if (frame === playing.drawn) return
  S.dexMove = S.tick - playing.attack.start >= playing.attack.ticks ? null : { ...playing, drawn: frame }
  tabChangedAlone(DEX_PANE_ID)
}

// The mon playing its move, or none while it isn't
export function dexMovePicture({ Svg }, mon) {
  if (S.dexMove?.mon !== mon) return []
  const scale = MOVE_PX / SPRITES[mon].height
  const [width, height] = partnerCanvas(mon)
  return [Svg({ source: signatureSvg(mon, S.dexMove.attack), alt: t('{name} using {move}', { name: displayName(mon), move: SIGNATURE_MOVES[mon] }), width: Math.round(width * scale), height: Math.round(height * scale) })]
}
