// The mode as saved put in play: what Cozy mode sets aside, see modes.js

import { DEFAULT_DIFFICULTY, DIFFICULTIES } from '../difficulty.js'
import { eggOf, eggsWaitingOf } from '../egg.js'
import { wildAt } from '../layout.js'
import { modeOf } from '../modes.js'
import { presentsOf } from '../present.js'
import { nameOf } from '../records.js'
import { S } from '../state.js'
import { isOpen } from '../trainerlevel.js'
import { fleeingWild } from '../wild.js'
import { endFight } from './story.js'
import { handOverHeld } from './gifting.js'
import { logOnce } from './errors.js'
import { dropBattle } from './battlesave.js'
import { trainerOf } from './gyms.js'
import { t } from '../i18n.js'

// Why the mode can't change just now, or null: an evolution, an Egg hatching, or a present
// opening, which a mode's switch of the mon on show, or Cozy, would leave half done
export function modeBusy() {
  if (S.evolving) return t('Wait for {name} to finish evolving.', { name: nameOf(S.mon) })
  if (S.hatching) return t('Wait for the Egg to finish hatching.')
  if (S.wild?.trainer) return t('Finish the battle with the trainer first, or give it up with /pokemon run.')
  if (S.rocketMotto) return t('Wait for Team Rocket to finish their motto.')
  if (S.opening || S.opened) return t('Wait for the present to finish opening.')
  return null
}

// The settings of play any session can change, as last saved: the needs, the foes, the quests,
// and the difficulty, read as the save loads, the mode changes, and the sessions sync, so a need
// turned off in one session never makes the mon faint in another
export async function readPlaySettings($) {
  S.needsOn = (await $.store.get('needs')) !== false
  S.foesFight = !S.cozy && (await $.store.get('foesFight')) !== false
  S.questsOn = !S.cozy && isOpen('quests') && (await $.store.get('questing')) !== false
  const difficulty = await $.store.get('difficulty')
  S.difficulty = Object.hasOwn(DIFFICULTIES, difficulty) ? difficulty : DEFAULT_DIFFICULTY
}

// The mode as saved, and what it sets aside for now, the saved settings, Eggs, and presents
// left as they are
export async function applyMode($) {
  const mode = modeOf(await $.store.get('mode'))
  S.cozy = mode === 'cozy'
  S.trainerMode = mode === 'trainer'
  await readPlaySettings($)
  S.egg = S.cozy ? null : eggOf(await $.store.get('egg'))
  S.eggsWaiting = S.cozy ? 0 : eggsWaitingOf(await $.store.get('eggsWaiting')).length
  S.presents = S.cozy ? [] : presentsOf(await $.store.get('presents'))
  // A friend's box Mom kept comes once the Bag is open, as the level reaches it or Cozy ends
  await handOverHeld($).catch((err) => logOnce($, err))
  // Cozy set by another session ends a gym battle here quietly, a Plateau run kept as it was,
  // and a story beat fought here free for another session again
  if (S.cozy && S.wild?.trainer) {
    await dropBattle($, trainerOf(S.wild)?.key)
    S.wild = fleeingWild(S.wild, wildAt())
    await endFight($)
  }
  return mode
}
