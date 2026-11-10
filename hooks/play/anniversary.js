// The day you met a mon, kept in its record as met: the ones met before 0.64 had theirs only
// worked out from the Pokédex, so a session's start writes it down for good. A year on, and
// every year after, the mon on show and each buddy out celebrate it once that day: a buddy
// brings a cake, the day is toasted and noted in the journal, and a Rare Candy goes in the
// Bag, which Cozy mode leaves out.

import { callBuddy, canCome, canShowBuddy } from '../buddy.js'
import { TICK_MS } from '../constants.js'
import { inBox, isGone } from '../status.js'
import { nameOf } from '../records.js'
import { S } from '../state.js'
import { metAt, plural, shortDate } from '../texts.js'
import { giveItem } from './bag.js'
import { logOnce } from './errors.js'
import { note } from './journaling.js'
import { freshen, saveRecords } from './saving.js'
import { toast } from './toasts.js'
import { t } from '../i18n.js'

// The mons with no met yet get the day the Pokédex gives them
export async function keepMetDates($) {
  const dex = await $.store.get('dex')
  const missing = Object.keys(S.stats).filter((name) => inBox(name) && typeof S.stats[name].met !== 'number' && !isGone(name))
  if (missing.length === 0) return
  // The mon on show as loaded, its parked mark kept for settleShown to unpark it
  await freshen($, missing.filter((name) => name !== S.mon))
  const dated = missing.filter((name) => S.stats[name] && typeof S.stats[name].met !== 'number' && typeof metAt(name, dex) === 'number')
  if (dated.length === 0) return
  for (const name of dated) S.stats[name] = { ...S.stats[name], met: metAt(name, dex) }
  await saveRecords($, dated)
}

// /pokemon met <mon> <YYYY-MM-DD>, debug: the day you met a mon, set by hand for one with none
// or the wrong one, its anniversary going by it
export async function metCommand($, typed) {
  if ((await $.store.get('debug')) !== true) return null
  const [name, day] = typed.toLowerCase().split(/\s+/)
  const date = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day ?? '')
  if (!name || !date) return { text: t('Name the mon and the day, like /pokemon met gengar 2026-10-07.') }
  await freshen($, [name])
  if (!S.stats[name] || isGone(name)) return { text: t('No {name} in your box.', { name }) }
  const at = new Date(Number(date[1]), Number(date[2]) - 1, Number(date[3]), 12).getTime()
  if (Number.isNaN(at) || new Date(at).getDate() !== Number(date[3]) || at > S.nowMs) return { text: t('That day is no day you could have met it.') }
  S.stats[name] = { ...S.stats[name], met: at }
  await saveRecords($, [name])
  const met = new Date(at)
  return { text: t('You met {name} on {date}, {year}.', { name: nameOf(name), date: shortDate([met.getMonth() + 1, met.getDate()]), year: met.getFullYear() }) }
}

// Once a minute, whether a day turned since the last look, and if so the day's anniversaries
const CHECK_TICKS = 60000 / TICK_MS
export function stepAnniversaries($) {
  if (S.tick % CHECK_TICKS !== 0 || S.choosing) return
  // A cake no buddy could bring yet is called for again, till one does, that day
  if (S.cakeDue && !S.buddyCall && canCome('cake')) callBuddy('cake')
  const today = new Date(S.nowMs).toDateString()
  if (today === S.anniversariesOn) return
  S.anniversariesOn = today
  S.cakeDue = false
  celebrate($).catch((err) => logOnce($, err))
}

// Years since met, when today is its day, else 0
function yearsOn(met, now) {
  const [m, t] = [new Date(met), new Date(now)]
  const leap = new Date(t.getFullYear(), 1, 29).getMonth() === 1
  const day = m.getMonth() === 1 && m.getDate() === 29 && !leap ? 28 : m.getDate()
  return m.getMonth() === t.getMonth() && day === t.getDate() ? t.getFullYear() - m.getFullYear() : 0
}

async function celebrate($) {
  const shown = [S.mon, ...S.buddies.filter(canShowBuddy).map((b) => b.name)]
  const due = shown.filter((name) => {
    const record = S.stats[name]
    const years = typeof record?.met === 'number' ? yearsOn(record.met, S.nowMs) : 0
    return years > 0 && record.celebrated !== new Date(S.nowMs).getFullYear()
  })
  if (due.length === 0) return
  // Read again, as another session may have celebrated it already
  await freshen($, due)
  const year = new Date(S.nowMs).getFullYear()
  const fresh = due.filter((name) => S.stats[name] && S.stats[name].celebrated !== year)
  if (fresh.length === 0) return
  for (const name of fresh) S.stats[name] = { ...S.stats[name], celebrated: year }
  await saveRecords($, fresh)
  S.cakeYears = yearsOn(S.stats[fresh[0]].met, S.nowMs)
  S.cakeDue = true
  callBuddy('cake')
  for (const name of fresh) {
    const n = yearsOn(S.stats[name].met, S.nowMs)
    const years = plural(n, 'year')
    toast($, anniversaryLine(name, n))
    await note($, 'friend', t('{years} with {name} today', { years, n, name: nameOf(name) }), name)
    if (!S.cozy) await giveItem($, 'Rare Candy', t('for {years} with {name}', { years, n, name: nameOf(name) }))
  }
}
const anniversaryLine = (name, n) => {
  const met = new Date(S.stats[name].met)
  return '🎂 ' + t('{years} with {name} today, since {date}, {year}!', { years: plural(n, 'year'), n, name: nameOf(name), date: shortDate([met.getMonth() + 1, met.getDate()]), year: met.getFullYear() })
}

// /pokemon anniversary [mon], debug: the mon on show's anniversary, or the named one's, shown now
// as a year's would be, the cake and the toast, with nothing written: no journal, no Rare Candy
export async function anniversaryCommand($, typed) {
  if ((await $.store.get('debug')) !== true) return null
  const name = typed.toLowerCase() || S.mon
  if (!S.stats[name] || isGone(name)) return { text: 'No ' + name + ' in your box.' }
  if (typeof S.stats[name].met !== 'number') return { text: 'No day kept for meeting ' + nameOf(name) + '. /pokemon met sets one.' }
  S.cakeYears = 1
  callBuddy('cake')
  toast($, anniversaryLine(name, 1))
  return { text: 'Showing ' + nameOf(name) + "'s anniversary as it will look, with no Rare Candy and no journal entry." }
}
