// The release bin: a mon released with /pokemon release waits RELEASED_DAYS in the store,
// under released, for /pokemon release undo <mon> or the Box tab to bring it back as it was.
// Cozy mode keeps filling the bin, but sets taking a mon back aside.

import { backUp } from '../backups.js'
import { KEEPSAKES_KEPT, keepsakeOf, keepsakesOf } from '../bond.js'
import { levelAt } from '../levels.js'
import { park, unpark } from '../meters.js'
import { cozyAside } from '../modes.js'
import { displayName } from '../names.js'
import { nameOf, RAN_AWAY_HELD, recordXp } from '../records.js'
import { MONS } from '../sprites.js'
import { S } from '../state.js'
import { hasRunAway, inBox, isDead } from '../status.js'
import { andList } from '../texts.js'
import { panesChanged } from './panes.js'
import { freshen, saveRecords } from './saving.js'
import { t } from '../i18n.js'
import { KEEPSAKES_KEY, RELEASED_KEY } from '../storekeys.js'

const RELEASED_DAYS = 7
const DAY_MS = 24 * 60 * 60 * 1000
// How many released mons the bin keeps at most, the oldest leaving first
const RELEASED_KEPT = 20

// The mons in the bin still in their days, newest first, leaving out any a hand-edited save
// broke and, to show, any from a clock set back since; written back, those stay, so the clock
// put right shows them again
export async function releasedOf($, toWrite = false) {
  const saved = await $.store.get(RELEASED_KEY)
  const sound = (r) => MONS.includes(r?.mon) && r.record && typeof r.record === 'object' && !Array.isArray(r.record) && Number.isFinite(r.at)
  const kept = (r) => sound(r) && (r.at > S.nowMs ? toWrite : S.nowMs - r.at < RELEASED_DAYS * DAY_MS)
  return Array.isArray(saved) ? saved.filter(kept).slice(0, RELEASED_KEPT) : []
}

// The days a mon released at at has left in the bin, like "6 days left"
export const daysLeft = (at) => {
  const days = Math.max(1, Math.ceil((at + RELEASED_DAYS * DAY_MS - S.nowMs) / DAY_MS))
  return t(days === 1 ? '{n} day left' : '{n} days left', { n: days })
}

// A released mon's level as it left
export const releasedLevel = (r) => levelAt(recordXp(r.mon, r.record))

// Whether the bin takes a mon of record: none of its kind there, or one grown no further, as
// the bin keeps one of a kind, the further grown
export const binTakes = (bin, mon, record) => {
  const other = bin.find((r) => r.mon === mon)
  return !(other && releasedLevel(other) > levelAt(recordXp(mon, record)))
}

// A mon just released goes in the bin with its record as it was, its meters parked as in
// the box. Gives whether it went in.
export async function binRelease($, mon, record) {
  S.nowMs = await $.clock.now()
  const bin = await releasedOf($, true)
  if (!binTakes(bin, mon, record)) return false
  const other = bin.find((r) => r.mon === mon)
  await $.store.set(RELEASED_KEY, [{ mon, record, at: S.nowMs }, ...bin.filter((r) => r !== other)].slice(0, RELEASED_KEPT))
  panesChanged()
  return true
}

// What the Trainer Card keeps of a mon let go: its days with you and the day it went, newest
// first. Written for every mon that leaves the box, whether the bin took it or turned it away
// for a further-grown one of its kind, as that parting is the one nothing can undo. One taken
// back out of the bin takes its keepsake with it, so only a parting that stands is remembered.
export async function keepSake($, mon, record) {
  const kept = keepsakesOf(await $.store.get(KEEPSAKES_KEY))
  await $.store.set(KEEPSAKES_KEY, [keepsakeOf(mon, record, S.nowMs), ...kept.filter((k) => k.mon !== mon)].slice(0, KEEPSAKES_KEPT))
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
    if (bin.length === 0) return { text: t('No mon released in the last {days} days waits to come back.', { days: RELEASED_DAYS }) }
    const list = andList(bin.map((r) => displayName(r.mon) + ' (Lv. ' + releasedLevel(r) + ', ' + daysLeft(r.at) + ')'))
    return { text: t('Released lately, /pokemon release undo <mon> brings one back: {list}.', { list }) }
  }
  const entry = bin.find((r) => r.mon === wanted || displayName(r.mon).toLowerCase() === wanted)
  if (entry) wanted = entry.mon
  if (!entry) return { text: t('No {what} released in the last {days} days waits to come back.', { what: MONS.includes(wanted) ? displayName(wanted) : '"' + wanted + '"', days: RELEASED_DAYS }) }
  if (wanted === S.mon && (S.wild || S.evolving || S.attack)) return { text: t('Finish what is going on first, then bring {name} back.', { name: displayName(wanted) }) }
  await backUp($)
  await freshen($, [wanted])
  if (hasRunAway(wanted)) return { text: t('Your {mon} {held}.', { mon: displayName(wanted), held: RAN_AWAY_HELD }) }
  // A guest of the kind, shown in Free or Cozy mode, gives its place to the one coming back
  const held = inBox(wanted) && !isDead(wanted)
  if (held && !startedOver(wanted, S.stats[wanted], entry.record)) {
    return { text: t('You have {name} already, and your box holds one of each kind. Release that one first, and the bin keeps the further grown of the two.', { name: nameOf(wanted) }) }
  }
  S.stats[wanted] = entry.record
  // The mon on show drains again from now, and one in the box waits
  if (wanted === S.mon) unpark(wanted)
  else park(wanted)
  await saveRecords($, [wanted])
  // As saved now, for a mon another session released meanwhile
  await $.store.set(RELEASED_KEY, (await releasedOf($, true)).filter((r) => r.mon !== wanted))
  // Back in the box, so nothing is kept of a parting that did not stand
  await $.store.set(KEEPSAKES_KEY, keepsakesOf(await $.store.get(KEEPSAKES_KEY)).filter((k) => k.mon !== wanted))
  panesChanged()
  $.ui.invalidate('ui.render')
  return { text: t(held ? '{name} comes back to your box in place of the fresh one, just as it was.' : '{name} comes back to your box, just as it was.', { name: nameOf(wanted) }) }
}
