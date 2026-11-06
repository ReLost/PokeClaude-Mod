// The trainer's level in play: read as the save loads, counted again every TRAINER_TICKS and
// after each turn, and each level reached told once, as saved, the Eggs' with an Egg as a gift

import { TICK_MS } from '../constants.js'
import { tierEgg } from '../egg.js'
import { S } from '../state.js'
import { TRAINER_KEYS, trainerXp } from '../card.js'
import { levelForXp, TOP_LEVEL, TRAINER_LEVELS } from '../trainerlevel.js'
import { logOnce } from './errors.js'
import { oakTells } from './guide.js'
import { foundEgg, savedEgg } from './hatching.js'
import { note } from './journaling.js'
import { applyMode } from './modes.js'
import { panesChanged, SETTINGS_PANE_ID, tabsChanged } from './panes.js'
import { toast } from './toasts.js'

export const TRAINER_TICKS = 30000 / TICK_MS

async function xpNow($) {
  return trainerXp(Object.fromEntries(await Promise.all(TRAINER_KEYS.map(async (key) => [key, await $.store.get(key)]))))
}

// As the save loads: the level as saved, or for a save from before levels, its whole past
// counted and saved at once, telling nothing
export async function loadTrainer($) {
  S.showAll = (await $.store.get('showAll')) === true
  S.trainerXp = await xpNow($)
  const saved = Number(await $.store.get('trainerLevel')) || 0
  S.trainerLevel = Math.min(TOP_LEVEL, saved || levelForXp(S.trainerXp))
  // A save that can't be written still starts, its level counted again next time
  if (saved !== S.trainerLevel) await $.store.set('trainerLevel', S.trainerLevel).catch((err) => logOnce($, err))
  return saved > 0
}

// The Bag opens at Lv. 5 now and the Journal at Lv. 7, once the other way round: a save whose
// level was saved between them as it first loads, its mode known, so hears from Professor Oak
// of its Bag and its Journal, once; one counting its level for the first time hears of nothing,
// as with every level
const opensAt = (feature) => TRAINER_LEVELS.find((l) => l.opens.includes(feature)).level
export async function tellBagMoved($, levelWasSaved) {
  // Cozy mode, which sets the Bag aside, leaves it to tell once Cozy ends
  if (S.cozy || (await $.store.get('bagMoved')) === true) return
  await $.store.set('bagMoved', true)
  if (levelWasSaved && S.trainerLevel >= opensAt('bag') && S.trainerLevel < opensAt('journal')) await oakTells($, 'moved')
}

// The XP counted again, and each level it reached since told: never lower than saved, so a
// mon released takes nothing back
export async function checkTrainer($) {
  const was = S.trainerXp
  S.trainerXp = await xpNow($)
  // The Settings tab tells the XP
  if (S.trainerXp !== was) tabsChanged([SETTINGS_PANE_ID])
  const saved = Math.min(TOP_LEVEL, Number(await $.store.get('trainerLevel')) || S.trainerLevel || 1)
  const level = Math.max(saved, levelForXp(S.trainerXp))
  const had = S.trainerLevel
  S.trainerLevel = level
  if (level === saved) {
    // Reached in another session, its unlocks and quests open here
    if (had && had < level) {
      await applyMode($)
      panesChanged()
    }
    return
  }
  await $.store.set('trainerLevel', level)
  for (const step of TRAINER_LEVELS.filter((l) => l.level > saved && l.level <= level)) await reached($, step)
  // Quests, set aside until their level, may be open now
  await applyMode($)
  panesChanged()
  $.ui.invalidate('ui.render')
}

async function reached($, step) {
  toast($, '🎓 Trainer Lv. ' + step.level + '! Open now: ' + step.text + '.')
  note($, 'unlock', 'Trainer Lv. ' + step.level + ': ' + step.text)
  await oakTells($, step.level)
  // Eggs open with an uncommon one from Professor Oak, unless one is carried, or Cozy mode
  // sets them aside
  if (step.opens.includes('eggs') && !S.cozy && !(await savedEgg($))) {
    const dex = await $.store.get('dex')
    await foundEgg($, tierEgg(dex && typeof dex === 'object' ? dex : {}, 'uncommon', Math.random), 'Professor Oak sends you an Egg as a gift!')
  }
}
