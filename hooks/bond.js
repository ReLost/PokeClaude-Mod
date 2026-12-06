// The Trainer Card's bonds: the mons you have worked beside the longest, and under them the
// ones you let go for good. Days with you are the days a mon was actually out, as records.js
// counts them while you work, not the days since you met it, so a mon parked for a year never
// comes out ahead of the one at your side. What is kept of a mon let go is written at the
// moment the bin forgets it would ever come back, under keepsakes, newest first.

import { displayName } from './names.js'
import { levelAt } from './levels.js'
import { recordXp } from './records.js'
import { t } from './i18n.js'
import { fullDate } from './dates.js'

// How many of each the card shows
export const BONDS_SHOWN = 4
export const KEPT_SHOWN = 4
// How many keepsakes a save keeps at all
export const KEEPSAKES_KEPT = 12

const day = (at) => fullDate(new Date(at))
// A mon by its nickname and kind, for one in the box and one let go alike
const named = (key, nickname) => (nickname ? nickname + ' (' + displayName(key) + ')' : displayName(key))
const daysWith = (days) => t(days === 1 ? '{n} day with you' : '{n} days with you', { n: days })

// A mon's key as the mod has them, one fetched in another session too
const MON_NAME = /^[a-z0-9_.-]+$/
// A keepsake as saved, made sound: a mon's key, the days it was with you, and when it
// went
export function keepsakesOf(saved) {
  const kept = (k) => k && typeof k === 'object' && typeof k.mon === 'string' && MON_NAME.test(k.mon) && Number.isFinite(k.at) && Number.isInteger(k.days) && k.days >= 0
  return (Array.isArray(saved) ? saved : []).filter(kept).slice(0, KEEPSAKES_KEPT)
}

// A mon put by for good, as the card keeps it: its record as the box had it, and the day
export const keepsakeOf = (mon, record, at) => ({
  mon,
  ...(typeof record?.nickname === 'string' ? { nickname: record.nickname } : {}),
  days: Number.isInteger(record?.together?.days) ? record.together.days : 0,
  level: levelAt(recordXp(mon, record ?? {})),
  at,
})

// The bonds' lines, each { id, words }: the mons longest with you, then the ones let go
export function bondLines(save, box) {
  const beside = box
    .map((mon) => ({ ...mon, days: Number.isInteger(save.stats?.[mon.name]?.together?.days) ? save.stats[mon.name].together.days : 0 }))
    .filter((mon) => mon.days > 0)
    .sort((a, b) => b.days - a.days || b.friendship - a.friendship)
    .slice(0, BONDS_SHOWN)
    .map((mon) => ({ id: 'bond:' + mon.name, words: '💗 ' + named(mon.name, mon.nickname) + ' · ' + daysWith(mon.days) + ' · ' + 'Lv. ' + mon.level }))
  const gone = keepsakesOf(save.keepsakes)
    .slice(0, KEPT_SHOWN)
    .map((k) => ({ id: 'kept:' + k.mon + ':' + k.at, words: '🕯 ' + named(k.mon, k.nickname) + ' · ' + daysWith(k.days) + ' · ' + t('let go {date}', { date: day(k.at) }) }))
  return [...beside, ...gone]
}
