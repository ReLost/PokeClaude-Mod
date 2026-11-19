// What a name only Professor Oak's welcome has a word for brings beside his greeting: Jessie or
// James, Team Rocket's whole motto in Oak's place, a beat at a time; MissingNo., the welcome's
// pictures glitching for GLITCH_MS, slipping anew each second. A terminal, with no pictures,
// hears the motto in a toast and sees no glitch. Each lasts only while its name does, waits
// while the pane is put away, and neither outlasts the welcome.

import { TICK_MS } from '../constants.js'
import { forgetGlitched } from '../glitch.js'
import { welcomeSecret } from '../secretnames.js'
import { S } from '../state.js'
import { mottoBeatAt, mottoWords, SIDES } from '../story.js'
import { inTerminal } from '../surface.js'
import { toast } from './toasts.js'

const GLITCH_MS = 60 * 1000
const GLITCH_STEP_TICKS = Math.round(1000 / TICK_MS)

export function welcomeNamed($, name) {
  const secret = welcomeSecret(name)
  endWelcomeSecrets($)
  if (secret === 'rocket' && inTerminal()) toast($, SIDES.rocket.icon + ' ' + mottoWords(true))
  else if (secret === 'rocket') S.welcomeMotto = { start: S.tick, beat: mottoBeatAt(true, 0) }
  if (secret === 'missingno' && !inTerminal()) S.glitchUntil = S.tick + GLITCH_MS / TICK_MS
  if (S.welcomeMotto || S.glitchUntil !== null) $.ui.invalidate('ui.render')
}

// Each tick: the motto's beat moved on, and the glitch slipping anew each second, till they end;
// both held while the pane is put away, so they wait to be seen
export function stepWelcomeSecrets($) {
  if (!S.choosing) return endWelcomeSecrets($)
  if (!S.paneShown) {
    if (S.welcomeMotto) S.welcomeMotto.start += 1
    if (S.glitchUntil !== null) S.glitchUntil += 1
    return
  }
  if (S.welcomeMotto) {
    const beat = mottoBeatAt(true, S.tick - S.welcomeMotto.start)
    if (beat !== S.welcomeMotto.beat) {
      S.welcomeMotto = beat ? { ...S.welcomeMotto, beat } : null
      $.ui.invalidate('ui.render')
    }
  }
  if (S.glitchUntil === null) return
  if (S.tick >= S.glitchUntil) endGlitch($)
  else if (S.tick % GLITCH_STEP_TICKS === 0) $.ui.invalidate('ui.render')
}

function endWelcomeSecrets($) {
  if (S.welcomeMotto) {
    S.welcomeMotto = null
    $.ui.invalidate('ui.render')
  }
  if (S.glitchUntil !== null) endGlitch($)
}

function endGlitch($) {
  S.glitchUntil = null
  forgetGlitched()
  $.ui.invalidate('ui.render')
}

// The seed of the glitch on now, or null with none
export const glitchSeed = () => (S.glitchUntil !== null && S.tick < S.glitchUntil ? Math.floor(S.tick / GLITCH_STEP_TICKS) : null)
