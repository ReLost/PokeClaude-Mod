// Lenny, a boy writing a book on the legendary mons, drops by: once you have seen your first
// legend, again each time you catch one, and once more when all five are yours, his notebook
// in hand, never telling where or how they come. What he has written down is kept under
// legendFan as { met, told, done }. Met, he brings rumours too, for his notebook in the Journal,
// as rumours.js keeps them. A visit comes after an answered turn, by one session; Cozy mode sets
// him aside, as it does the legends' story.

import { LEGENDARY } from '../dex.js'
import { displayName } from '../names.js'
import { focusOn } from '../focus.js'
import { S } from '../state.js'
import { visitBusy, visitScene } from './gyms.js'
import { note } from './journaling.js'
import { panesChanged } from './panes.js'
import { claimed } from './saving.js'
import { t } from '../i18n.js'
import { errandsOf } from '../errands.js'
import { openRumours, rumourNow, rumoursOf, STAMPS, watchedRumours } from '../rumours.js'
import { truckOf } from '../truck.js'
import { binderOf } from '../binder.js'
import { DEX_KEY, ERRANDS_KEY, KADABRA_BINDER_KEY, LEGEND_FAN_CLAIM_KEY, LEGEND_FAN_KEY, RUMOURS_KEY, TRUCK_KEY } from '../storekeys.js'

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
  if (!visit) return fan.met ? rumourVisit($) : undefined
  if (!(await claimed($, LEGEND_FAN_CLAIM_KEY))) return
  await $.store.set(LEGEND_FAN_KEY, visit.fan)
  await fanCame($, [visit.says], [visit.noted])
}

async function fanCame($, says, noted) {
  visitScene(FAN, says.map((line) => ({ portraits: FAN.portraits, prop: '📓', says: line, npc: true, ms: FAN_MS })))
  for (const line of noted) await note($, 'event', line)
  panesChanged()
  $.ui.invalidate('ui.render')
}

// A rumour looked into, stamped, or a new one brought, as rumourNow has it
async function rumourVisit($) {
  const rumours = rumoursOf(await $.store.get(RUMOURS_KEY))
  const waiting = openRumours(rumours).length > 0
  const watched = waiting || watchedRumours(rumours).length > 0
  const facts = {
    now: S.nowMs,
    ...(waiting ? { dex: await $.store.get(DEX_KEY), errands: errandsOf(await $.store.get(ERRANDS_KEY)), binder: binderOf(await $.store.get(KADABRA_BINDER_KEY)) } : {}),
    ...(watched ? { truck: truckOf(await $.store.get(TRUCK_KEY)) } : {}),
  }
  const visit = rumourNow(rumours, facts)
  if (!visit || !(await claimed($, LEGEND_FAN_CLAIM_KEY))) return
  await $.store.set(RUMOURS_KEY, visit.rumours)
  if (visit.settled) {
    const { stamped, verdict } = visit.settled
    const words = visit.again ? 'Rumour stamped again, {stamp}: {title}' : 'Rumour checked, {stamp}: {title}'
    return fanCame($, [t(stamped)], [t(words, { stamp: t(STAMPS[verdict]), title: t(visit.rumour.title) })])
  }
  const told = visit.brought.map((r) => t(r.tells))
  const noted = visit.brought.map((r) => t("A new rumour in Lenny's notebook: {title}", { title: t(r.title) }))
  return fanCame($, visit.first ? [t("Psst! I collect rumours too, not only legends. I started a notebook of them for you, in your Journal. Will you find out which are true?"), ...told] : told, noted)
}
