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
import { isFull, isWhole } from '../unown.js'
import { departed } from '../johto.js'
import { isCaught } from '../dex.js'
import { oakExplains, PORYGON_LORE } from './lore.js'
import { endFight } from './story.js'
import { handOverHeld } from './gifting.js'
import { logOnce } from './errors.js'
import { dropBattle } from './battlesave.js'
import { trainerOf } from './gyms.js'
import { t } from '../i18n.js'
import { tellChamber } from './unown.js'
import { DEX_KEY, DIFFICULTY_KEY, EGGS_WAITING_KEY, EGG_KEY, FOES_FIGHT_KEY, MODE_KEY, NEEDS_KEY, PRESENTS_KEY, QUESTING_KEY } from '../storekeys.js'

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
  S.needsOn = (await $.store.get(NEEDS_KEY)) !== false
  S.foesFight = !S.cozy && (await $.store.get(FOES_FIGHT_KEY)) !== false
  S.questsOn = !S.cozy && isOpen('quests') && (await $.store.get(QUESTING_KEY)) !== false
  const difficulty = await $.store.get(DIFFICULTY_KEY)
  S.difficulty = Object.hasOwn(DIFFICULTIES, difficulty) ? difficulty : DEFAULT_DIFFICULTY
}

// The mode as saved, and what it sets aside for now, the saved settings, Eggs, and presents
// left as they are
export async function applyMode($) {
  const mode = modeOf(await $.store.get(MODE_KEY))
  S.cozy = mode === 'cozy'
  S.trainerMode = mode === 'trainer'
  await readPlaySettings($)
  S.egg = S.cozy ? null : eggOf(await $.store.get(EGG_KEY))
  S.eggsWaiting = S.cozy ? 0 : eggsWaitingOf(await $.store.get(EGGS_WAITING_KEY)).length
  S.presents = S.cozy ? [] : presentsOf(await $.store.get(PRESENTS_KEY))
  // A friend's box Mom kept comes once the Bag is open, as the level reaches it or Cozy ends
  await handOverHeld($).catch((err) => logOnce($, err))
  // The Unown Report made full or whole in Cozy mode, or before the inner chamber was, the slab
  // told and Elm's call of Hoenn as it ends or the save loads
  if (!S.cozy && isFull(S.unown)) tellChamber($).catch((err) => logOnce($, err))
  if (!S.cozy && isWhole(S.unown)) oakExplains($, 'hoenn').catch((err) => logOnce($, err))
  // Elm's word of babies in Eggs for a trainer who set off for Johto before he gave it, as the save
  // loads or Cozy mode ends
  if (!S.cozy && departed()) oakExplains($, 'johto-babies').catch((err) => logOnce($, err))
  // Porygon's word for a save that caught one before it was told
  if (isCaught((await $.store.get(DEX_KEY))?.porygon)) oakExplains($, PORYGON_LORE).catch((err) => logOnce($, err))
  // Cozy set by another session ends a gym battle here quietly, a Plateau run kept as it was,
  // and a story beat fought here free for another session again
  if (S.cozy && S.wild?.trainer) {
    await dropBattle($, trainerOf(S.wild)?.key)
    S.wild = fleeingWild(S.wild, wildAt())
    await endFight($)
  }
  return mode
}
