// The mode as saved put in play: what Cozy mode sets aside, see modes.js

import { eggOf, eggsWaitingOf } from '../egg.js'
import { wildAt } from '../layout.js'
import { modeOf } from '../modes.js'
import { presentsOf } from '../present.js'
import { S } from '../state.js'
import { isOpen } from '../trainerlevel.js'
import { fleeingWild } from '../wild.js'
import { endFight } from './story.js'
import { t } from '../i18n.js'

// Why the mode can't change just now, or null: an Egg hatching or a present opening, which
// Cozy would set aside half done
export function modeBusy() {
  if (S.hatching) return t('Wait for the Egg to finish hatching.')
  if (S.wild?.gym) return t('Finish the battle with the trainer first, or give it up with /pokemon run.')
  if (S.rocketMotto) return t('Wait for Team Rocket to finish their motto.')
  if (S.opening || S.opened) return t('Wait for the present to finish opening.')
  return null
}

// The mode as saved, and what it sets aside for now, the saved settings, Eggs, and presents
// left as they are
export async function applyMode($) {
  const mode = modeOf(await $.store.get('mode'))
  S.cozy = mode === 'cozy'
  S.trainerMode = mode === 'trainer'
  S.foesFight = !S.cozy && (await $.store.get('foesFight')) !== false
  S.questsOn = !S.cozy && isOpen('quests') && (await $.store.get('questing')) !== false
  S.egg = S.cozy ? null : eggOf(await $.store.get('egg'))
  S.eggsWaiting = S.cozy ? 0 : eggsWaitingOf(await $.store.get('eggsWaiting')).length
  S.presents = S.cozy ? [] : presentsOf(await $.store.get('presents'))
  // Cozy set by another session ends a gym battle here quietly, a Plateau run kept as it was,
  // and a story beat fought here free for another session again
  if (S.cozy && S.wild?.gym) {
    S.wild = fleeingWild(S.wild, wildAt())
    await endFight($)
  }
  return mode
}
