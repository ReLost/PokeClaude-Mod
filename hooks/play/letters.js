// Your rival Blue's letter of the week, as letters.js writes it: each answered turn counts
// toward it under rivalLetter as { week, turns, told }, and the turn letterTurn names puts it in
// the Journal, by one session, with a small toast, and he drops by with it over the scene. It waits for your first battle with him won
// and the Journal open; Cozy mode, which sets the story aside, sets his letters aside too.

import { dayKey } from '../journal.js'
import { letterOf, letterPhase, letterTurn } from '../letters.js'
import { cozyAside } from '../modes.js'
import { displayName } from '../names.js'
import { placeWords } from '../routes.js'
import { S } from '../state.js'
import { isWon, storyOn } from '../story.js'
import { bySurface } from '../surface.js'
import { isOpen } from '../trainerlevel.js'
import { weekOf } from '../weekly.js'
import { rivalDropsBy } from './gyms.js'
import { note } from './journaling.js'
import { panesChanged } from './panes.js'
import { claimed } from './saving.js'
import { turnsToward } from './turnsteps.js'
import { smallToast } from './toasts.js'
import { t } from '../i18n.js'
import { DEBUG_KEY, RIVAL_LETTER_CLAIM_KEY, RIVAL_LETTER_KEY } from '../storekeys.js'

export async function weeklyLetter($) {
  if (S.choosing || !storyOn() || !isOpen('journal') || !isWon(S.story, 'rival1')) return
  const week = weekOf(dayKey(S.nowMs))
  const saved = await $.store.get(RIVAL_LETTER_KEY)
  const letter = saved?.week === week ? saved : { week, turns: 0, told: false }
  if (letter.told) return
  const { turns, due, record } = await turnsToward($, RIVAL_LETTER_KEY, letter, 'week', week, letterTurn(week))
  if (!due) return
  await $.store.set(RIVAL_LETTER_KEY, { ...record, turns, told: true })
  if (!(await claimed($, RIVAL_LETTER_CLAIM_KEY))) return
  await writeLetter($, week)
}

// The week's letter into the Journal, signed, as the story stands: on the road, as the
// Champion's rival, or with Team Rocket back since your return to the Plateau
async function writeLetter($, week) {
  const champion = S.league.fame.length > 0
  const rocketBack = champion && isWon(S.story, 'return1') && !isWon(S.story, 'return3')
  const { text, mon, place, n } = letterOf(week, letterPhase({ champion, rocketBack }), Object.keys(S.gyms).length)
  const words = t(text, { mon: displayName(mon), place: placeWords(place), n })
  await note($, 'letter', words + ' — Blue')
  // He drops by with it, his letter over the scene for a moment
  rivalDropsBy(words)
  panesChanged()
  $.ui.invalidate('ui.render')
  smallToast($, '✉️ ' + bySurface(t('A letter from your rival Blue, in the Journal.'), t('A letter from your rival Blue: /pokemon journal reads it.')))
}

// With debug on, /pokemon letter has your rival write one now, the week's or another
export async function letterCommand($) {
  if ((await $.store.get(DEBUG_KEY)) !== true) return null
  if (S.cozy) return cozyAside("Your rival's letters")
  await writeLetter($, weekOf(dayKey(S.nowMs)) + '#' + S.tick)
  return { text: 'Your rival Blue wrote you a letter, in the Journal.' }
}
