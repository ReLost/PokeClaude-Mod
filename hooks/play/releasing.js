// The release bin: a mon released with /pokemon release waits RELEASED_DAYS in the store,
// under released, for /pokemon release undo <mon> or the Box tab to bring it back as it was.
// Cozy mode keeps filling the bin, but sets taking a mon back aside.

import { backUp } from '../backups.js'
import { levelAt } from '../levels.js'
import { park, unpark } from '../meters.js'
import { cozyAside } from '../modes.js'
import { displayName } from '../names.js'
import { nameOf, RAN_AWAY_HELD, recordXp } from '../records.js'
import { MONS } from '../sprites.js'
import { S } from '../state.js'
import { hasRunAway, isDead } from '../status.js'
import { andList } from '../texts.js'
import { panesChanged } from './panes.js'
import { freshen, saveRecords } from './saving.js'

const RELEASED_DAYS = 7
const DAY_MS = 24 * 60 * 60 * 1000
// How many released mons the bin keeps at most, the oldest leaving first
const RELEASED_KEPT = 20

// The mons in the bin still in their days, newest first, leaving out any a hand-edited save
// broke and any from a clock set back since
export async function releasedOf($) {
  const saved = await $.store.get('released')
  const kept = (r) =>
    MONS.includes(r?.mon) && r.record && typeof r.record === 'object' && !Array.isArray(r.record) && Number.isFinite(r.at) && r.at <= S.nowMs && S.nowMs - r.at < RELEASED_DAYS * DAY_MS
  return Array.isArray(saved) ? saved.filter(kept).slice(0, RELEASED_KEPT) : []
}

// The days a mon released at at has left in the bin, like "6 days left"
export const daysLeft = (at) => {
  const days = Math.max(1, Math.ceil((at + RELEASED_DAYS * DAY_MS - S.nowMs) / DAY_MS))
  return days + (days === 1 ? ' day left' : ' days left')
}

// A released mon's level as it left
export const releasedLevel = (r) => levelAt(recordXp(r.mon, r.record))

// A mon just released goes in the bin with its record as it was, its meters parked as in
// the box. The bin keeps one of a kind, the further grown. Gives whether it went in.
export async function binRelease($, mon, record) {
  S.nowMs = await $.clock.now()
  const bin = await releasedOf($)
  const other = bin.find((r) => r.mon === mon)
  if (other && releasedLevel(other) > levelAt(recordXp(mon, record))) return false
  await $.store.set('released', [{ mon, record, at: S.nowMs }, ...bin.filter((r) => r !== other)].slice(0, RELEASED_KEPT))
  panesChanged()
  return true
}

// A record started over in place of a released mon on show, as it may be in the box by now:
// never caught, traded, named, or shiny, and grown no further than the one released
const startedOver = (mon, record, released) =>
  !record.caught && !record.traded && !record.nickname && !record.variant && !record.met && recordXp(mon, record) <= recordXp(mon, released)

// /pokemon release undo: the mons in the bin, or one of them back in the box. A mon of its
// kind in the box keeps its place, but for the fresh one that started over in a released
// mon on show's place. A mon is named by its key or as the list writes it. The mon on show
// isn't changed mid-battle or mid-evolution.
// The save is backed up, then the box read fresh, so nothing saved meanwhile is lost.
export async function takeBackCommand($, wanted) {
  if (S.cozy) return cozyAside('Released mons')
  S.nowMs = await $.clock.now()
  const bin = await releasedOf($)
  if (!wanted) {
    if (bin.length === 0) return { text: 'No mon released in the last ' + RELEASED_DAYS + ' days waits to come back.' }
    return { text: 'Released lately, /pokemon release undo <mon> brings one back: ' + andList(bin.map((r) => displayName(r.mon) + ' (Lv. ' + releasedLevel(r) + ', ' + daysLeft(r.at) + ')')) + '.' }
  }
  const entry = bin.find((r) => r.mon === wanted || displayName(r.mon).toLowerCase() === wanted)
  if (entry) wanted = entry.mon
  if (!entry) return { text: 'No ' + (MONS.includes(wanted) ? displayName(wanted) : '"' + wanted + '"') + ' released in the last ' + RELEASED_DAYS + ' days waits to come back.' }
  if (wanted === S.mon && (S.wild || S.evolving || S.attack)) return { text: 'Finish what is going on first, then bring ' + displayName(wanted) + ' back.' }
  await backUp($)
  await freshen($, [wanted])
  if (hasRunAway(wanted)) return { text: 'Your ' + displayName(wanted) + ' ' + RAN_AWAY_HELD + '.' }
  const held = S.stats[wanted] && !isDead(wanted)
  if (held && !startedOver(wanted, S.stats[wanted], entry.record)) {
    return { text: 'You have ' + nameOf(wanted) + ' already, and your box holds one of each kind. Release that one first, and the bin keeps the further grown of the two.' }
  }
  S.stats[wanted] = entry.record
  // The mon on show drains again from now, and one in the box waits
  if (wanted === S.mon) unpark(wanted)
  else park(wanted)
  await saveRecords($, [wanted])
  // As saved now, for a mon another session released meanwhile
  await $.store.set('released', (await releasedOf($)).filter((r) => r.mon !== wanted))
  panesChanged()
  $.ui.invalidate('ui.render')
  return { text: nameOf(wanted) + ' comes back to your box' + (held ? ' in place of the fresh one' : '') + ', just as it was.' }
}
