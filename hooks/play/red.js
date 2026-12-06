// Red, at the top of Mt. Silver: once you are Johto's Champion, he waits there on the days your
// journey, or a trip, spends at Mt. Silver, battled as a gym's leader is, again and again till he
// is beaten that day. He says nothing. Beating him is an honour: the first time a Rare Candy, and
// each time a word in the Journal and his mark on the Trainer Card and in the Gyms tab. The store
// keeps it under red as { wins, first, day }: the times he was beaten, when first, and the day of
// the last.

import { callBuddy } from '../buddy.js'
import { leagueIn } from '../gyms.js'
import { RED } from '../gyms-johto.js'
import { dayKey } from '../journal.js'
import { nameOf } from '../records.js'
import { placesToday } from '../routes.js'
import { S } from '../state.js'
import { bySurface } from '../surface.js'
import { t } from '../i18n.js'
import { giveItem } from './bag.js'
import { showMoment, topLevel } from './gyms.js'
import { note } from './journaling.js'
import { isJohtoChampion } from './league.js'
import { panesChanged } from './panes.js'
import { toast } from './toasts.js'
import { RED_KEY } from '../storekeys.js'

// The battles with Red as saved, made sound
export const redOf = (saved) => ({
  wins: Number.isInteger(saved?.wins) && saved.wins > 0 ? saved.wins : 0,
  first: Number.isFinite(saved?.first) ? saved.first : null,
  day: typeof saved?.day === 'string' ? saved.day : null,
})
export async function loadRed($) {
  S.red = redOf(await $.store.get(RED_KEY))
  return S.red
}

const beatenToday = () => S.red.day === dayKey(S.nowMs)
// Whether Red waits for you now: you Johto's Champion, at Mt. Silver today, with no run at the
// Plateau under way, and he isn't beaten yet today
export const redDue = () => !S.cozy && isJohtoChampion() && placesToday().some((place) => place.champion) && leagueIn('johto').next === 0 && !beatenToday()

// Red is beaten: the day saved, a Rare Candy the first time, and a word in the Journal
export async function winRed($, gym) {
  S.wild = null
  showMoment(gym, true)
  const now = await $.clock.now()
  const before = await loadRed($)
  if (before.day === dayKey(now)) {
    toast($, t('You beat Red again, but he was beaten today already, in another session.'))
    panesChanged()
    $.ui.invalidate('ui.render')
    return
  }
  const first = before.wins === 0
  S.red = { wins: before.wins + 1, first: before.first ?? now, day: dayKey(now) }
  await $.store.set(RED_KEY, S.red)
  toast($, '🏔️ ' + t(first ? 'You beat Red at the top of Mt. Silver! He nods, once, and says nothing.' : 'You beat Red again! He nods, and says nothing.'))
  note($, 'gym', t(first ? 'Beat Red at the top of Mt. Silver with {name}' : 'Beat Red again with {name}', { name: nameOf(S.mon) }), S.mon)
  callBuddy('cheer')
  if (first) await giveItem($, 'Rare Candy', t('on Mt. Silver'), true)
  panesChanged()
  $.ui.invalidate('ui.render')
}

// Red as /pokemon gyms and the Gyms tab tell him, once you are Johto's Champion
export function redLine() {
  const wins = S.red.wins === 0 ? '' : ' ' + t(S.red.wins === 1 ? 'Beaten once.' : 'Beaten {n} times.', { n: S.red.wins })
  const when = redDue()
    ? topLevel() >= RED.opensAt
      ? t(bySurface('Red waits at the top today: the Face Red button takes him on.', 'Red waits at the top today: /pokemon gym takes him on.'))
      : t('Red waits at the top today, for a mon of yours at Lv. {level}.', { level: RED.opensAt })
    : beatenToday()
      ? t('Red waits there again on your next day at Mt. Silver.')
      : t('Red waits at the top on the days your journey spends there.')
  return '🏔️ ' + t('Mt. Silver.') + wins + ' ' + when
}
