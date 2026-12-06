// Lenny, a boy writing a book on the legendary mons, drops by: once you have seen your first
// legend, again each time you catch one, and once more when all five are yours, his notebook
// in hand, never telling where or how they come. What he has written down is kept under
// legendFan as { met, told, done }. A visit comes after an answered turn, by one session; Cozy
// mode sets him aside, as it does the legends' story.

import { LEGENDARY } from '../dex.js'
import { displayName } from '../names.js'
import { focusOn } from '../focus.js'
import { S } from '../state.js'
import { visitBusy, visitScene } from './gyms.js'
import { note } from './journaling.js'
import { panesChanged } from './panes.js'
import { claimed } from './saving.js'
import { t } from '../i18n.js'
import { LEGEND_FAN_CLAIM_KEY, LEGEND_FAN_KEY } from '../storekeys.js'

const FAN = { title: 'Legend fan', leader: 'Lenny', portraits: ['nerd'], type: null, key: 'legend-fan', team: [] }
const FAN_MS = 14000

const fanOf = (saved) => ({
  met: saved?.met === true,
  told: Array.isArray(saved?.told) ? saved.told.filter((key) => LEGENDARY.includes(key)) : [],
  done: saved?.done === true,
})

// What he comes to say now, or null: his first visit, a legend of Kanto caught he hasn't written
// down, or all five
function visitNow(fan) {
  const { seen } = S.legendDex
  const caught = S.legendDex.caught.filter((key) => LEGENDARY.includes(key))
  if (!fan.met && seen.length > 0) return { fan: { ...fan, met: true }, says: t("Excuse me! Are you the trainer who saw a legendary Pokémon? I'm writing a book about them. Tell me everything!"), noted: t('Lenny the legend fan came by, writing a book on the legends') }
  const fresh = caught.find((key) => !fan.told.includes(key))
  if (fresh) return { fan: { ...fan, met: true, told: [...fan.told, fresh] }, says: t("You caught {legend}?! That goes on page one of my notebook! What was it like? ...Never mind, I'll write 'amazing'.", { legend: displayName(fresh) }), noted: t('Lenny the legend fan wrote down your {legend}', { legend: displayName(fresh) }) }
  if (!fan.done && caught.length === LEGENDARY.length) return { fan: { ...fan, done: true }, says: t('Every legend of Kanto, caught by one trainer... My notebook is full. Thank you!'), noted: t("Lenny the legend fan's notebook is full: every legend of Kanto") }
  return null
}

export async function legendFan($) {
  // Someone else over now, he comes at the next turn instead; with no legend seen yet there is
  // nothing for him to come about, so his record goes unread
  if (S.cozy || S.choosing || S.wild || focusOn() || S.legendDex.seen.length === 0 || visitBusy()) return
  const fan = fanOf(await $.store.get(LEGEND_FAN_KEY))
  const visit = visitNow(fan)
  if (!visit || !(await claimed($, LEGEND_FAN_CLAIM_KEY))) return
  await $.store.set(LEGEND_FAN_KEY, visit.fan)
  visitScene(FAN, [{ portraits: FAN.portraits, prop: '📓', says: visit.says, npc: true, ms: FAN_MS }])
  await note($, 'event', visit.noted)
  panesChanged()
  $.ui.invalidate('ui.render')
}
