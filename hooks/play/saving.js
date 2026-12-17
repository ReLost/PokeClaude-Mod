// The mons' records and the Pokédex in the store every session shares: saved, read back
// fresh, and counted.

import { lostFile, restoredOf, restoringOf } from '../backups.js'
import { CUSTOM_PREFIX } from '../custom.js'
import { caughtCountOf, dexKey, hasShinyCharm, inNationalDex, isCaught, JOHTO_IN_KANTO, legendDexOf, mergedDexEntry } from '../dex.js'
import { JOHTO_SPRITES } from '../frames-johto.js'
import { listJohto } from '../sprites.js'
import { placeNow } from '../routes.js'
import { S } from '../state.js'
import { note } from './journaling.js'
import { panesChanged, tabsChanged, tabsShowing, wroteDrawn } from './panes.js'
import { toast } from './toasts.js'
import { t } from '../i18n.js'
import { markId, soleSession, SYNC_TICKS } from './sessions.js'
import { RANCH_SPECIES, ranchOpen } from '../ranch.js'
import { isOpen } from '../trainerlevel.js'
import { oakExplains } from './lore.js'
import { logOnce } from './errors.js'
import { shinyMarksOf } from '../team.js'
import { caughtKindsOf, keptKinds } from '../terrain.js'
import { terrainGrew } from './ranch.js'
import { panelsOpened } from './unown.js'
import { DEX_KEY, EVOLVED_KEY, MON_KEY, RELEASED_KEY, RESTORED_AT_KEY, STATS_KEY } from '../storekeys.js'
import { BALLS } from '../keyitems.js'
import { notedBall } from '../texts.js'

// A kind met for the first time keeps where you were; one the save already knows is left as
// it is, rather than given today's place for a meeting of long ago
const dexEntryOf = (old, patch) => mergedDexEntry(old, old ? patch : { at: placeNow()?.name, ...patch })
// Whether a Pokédex entry holds a mark: its seen, its catch, its shine
const holdsMark = (entry, patch) =>
  Boolean(entry) &&
  (typeof patch.seen !== 'number' || typeof entry.seen === 'number') &&
  (typeof patch.caught !== 'number' || (patch.evolved ? isCaught(entry) : entry.lastCaught >= patch.caught)) &&
  (!patch.shiny || Boolean(entry.shiny))

// Mark a mon in the Pokédex as last saved by any session. One read during a restore, or across
// one, isn't written over it. The Pokédex is read again right before it's written, and read back
// after, so another session's mark landing about then, merged over a read of its own from before
// this one, takes no catch out: one taken out is written again, a few times at most.
export async function markDex($, key, patch) {
  const mark = await restoreMark($)
  const before = await $.store.get(DEX_KEY)
  // A mon seen before, seen again, changes nothing, so the tabs aren't drawn anew for it
  const known = before && typeof before === 'object' ? before[key] : undefined
  if (JSON.stringify(dexEntryOf(known, patch)) === JSON.stringify(known)) return
  if (mark === null || mark !== (await restoreMark($))) return
  const saved = await $.store.get(DEX_KEY)
  const dex = saved && typeof saved === 'object' ? { ...saved } : {}
  const entry = dexEntryOf(dex[key], patch)
  if (JSON.stringify(entry) === JSON.stringify(dex[key])) return
  dex[key] = entry
  await $.store.set(DEX_KEY, dex)
  for (let tries = 0; tries < WRITE_TRIES; tries++) {
    const back = await $.store.get(DEX_KEY)
    if (!back || typeof back !== 'object' || holdsMark(back[key], patch) || mark !== (await restoreMark($))) break
    await $.store.set(DEX_KEY, { ...back, [key]: back[key] ? mergedDexEntry(back[key], patch) : entry })
  }
  // The Settings tab's save check counts the mons caught, so it's read again once that changed
  if (caughtCountOf(dex) !== S.caughtCount) S.saveHealth = null
  // Open before this catch, by the count as saved, as another session may have reached it since
  S.caughtCount = Math.max(S.caughtCount, caughtCountOf(saved))
  const wasOpen = ranchOpen()
  // The Ranch's biomes grown by the kinds caught, told as they grow, by what this write changed, so
  // another session's catch since this one last synced is neither told again nor lost
  applyDex(dex)
  terrainGrew($, caughtKindsOf(saved), S.caughtKinds, wasOpen)
  panelsOpened($, caughtKindsOf(saved), S.caughtKinds)
  panesChanged()
  // The catch that reaches the Ranch's count opens it, Professor Oak telling it once; Cozy mode
  // has it with the Box
  if (!S.cozy && !(S.showAll && !S.trainerMode) && isOpen('collection') && caughtCountOf(saved) < RANCH_SPECIES && S.caughtCount >= RANCH_SPECIES) {
    note($, 'unlock', t('The Ranch opened at {n} species caught', { n: RANCH_SPECIES }))
    oakExplains($, 'ranch').catch((err) => logOnce($, err))
  }
  if (hasShinyCharm(dex) && !hasShinyCharm(saved)) {
    toast($, t('✨ Every Pokémon but Mew caught! Professor Oak gives you the Shiny Charm: shiny Pokémon turn up three times as often.'))
    note($, 'unlock', t('Got the Shiny Charm for a Pokédex complete but for Mew'))
  }
}

// A mon caught or hatched marks what it evolves into as caught in the Pokédex, as in the games,
// and so does one of a kind you have caught, as records older than their caught mark are. One
// only picked to show doesn't, or showing a mon would fill the Pokédex.
export const evolvesIntoDex = (dex, from, recordCaught) => Boolean(recordCaught) || isCaught(dex?.[dexKey(from)])

// The record the mon evolved from, null for none, as an evolution read from the save has: one of a
// kind caught or hatched shiny, as the Pokédex marks it, or traded in shiny, as its record does,
// marks what it became shiny too, so it shows shiny in Trainer mode
export async function markEvolved($, from, into, record, now) {
  const dex = await $.store.get(DEX_KEY)
  if (!inNationalDex(dexKey(into)) || !evolvesIntoDex(dex, from, record?.caught)) return
  const shiny = record?.variant === 'shiny' || dex?.[dexKey(from)]?.shiny === true
  await markDex($, dexKey(into), { seen: now, caught: now, evolved: true, ...(shiny ? { shiny: true } : {}) })
}

// The evolutions of a caught kind the Pokédex missed, as an older record's did, marked as the
// save loads
export async function markMissedEvolutions($, now) {
  const evolved = await $.store.get(EVOLVED_KEY)
  if (!evolved || typeof evolved !== 'object') return
  for (const [from, into] of Object.entries(evolved)) {
    if (typeof into === 'string') await markEvolved($, from, into, null, now)
  }
}

// The Pokédex forgets a species was caught, as debug's uncatch asks: seen it stays, its catches,
// shiny catch, and story gone. Gives whether it had it as caught.
export async function forgetCaught($, key) {
  const saved = await $.store.get(DEX_KEY)
  const dex = saved && typeof saved === 'object' ? { ...saved } : {}
  if (!isCaught(dex[key]) || !(await restoreSettled($))) return false
  dex[key] = { seen: dex[key].seen ?? dex[key].caught }
  await $.store.set(DEX_KEY, dex)
  applyDex(dex)
  panesChanged()
  return true
}

// A count kept in the store for the Trainer Card's records and achievements, one more
export async function countUp($, key) {
  // A count holding anything but a number counts on from nothing, never into NaN
  const next = (Number(await $.store.get(key)) || 0) + 1
  await $.store.set(key, next)
  return next
}

// Whether the save is still the one this session loaded: no restore writing a backup back, and
// none landed since, which the session loads before it saves anything over it
export async function restoreSettled($) {
  const saved = await $.store.get(RESTORED_AT_KEY)
  if (await fileLostHere($, saved)) return true
  return !restoringOf(saved, S.nowMs) && restoredOf(saved) === S.restoredSeen
}

// The store file lost, every key gone, as this session sees it: never so for one whose reload
// after a restore failed (restoredSeen undefined), which must save nothing at all
export async function fileLostHere($, mark) {
  // The mark first, so the box is read only once no mark is left, as a lost file leaves
  return mark == null && S.restoredSeen != null && lostFile(mark, await $.store.get(STATS_KEY))
}

// What the Pokédex as saved gives the session: the species caught (a count given, as one that
// only grows across the sessions), the legends met, the shiny marks, and the kinds caught, the
// same list kept while they're the same; gen 2's caught listed, as Winter's Delibird before Johto
export function applyDex(dex, caught = caughtCountOf(dex)) {
  if (dex && typeof dex === 'object') listJohto(Object.keys(dex).filter((key) => isCaught(dex[key])))
  S.caughtCount = caught
  S.legendDex = legendDexOf(dex)
  S.dexShiny = shinyMarksOf(dex)
  S.caughtKinds = keptKinds(S.caughtKinds, dex)
}

// The restore's mark as saved, or null while a restore writes a backup back, so a read and the
// write after it can tell a restore landed between them
export async function restoreMark($) {
  const saved = await $.store.get(RESTORED_AT_KEY)
  return restoringOf(saved, S.nowMs) ? null : JSON.stringify(saved ?? null)
}

// A mon met moments ago, caught, hatched, traded in, or given, as its record's met says
const FRESH_MS = 60 * 1000
const isFresh = (record) => typeof record?.met === 'number' && Math.abs(S.nowMs - record.met) < FRESH_MS

// The mons of names met here moments ago that the records read lack. Another session's save,
// merged over a read from before they joined, can land after this one's and take them out: they
// go back in. One released since, the bin holding it from after it was met, or evolved since,
// its evolution in the box, is gone for good.
export async function lostFresh($, saved, names) {
  const missing = names.filter((name) => !saved[name] && isFresh(S.stats[name]))
  if (missing.length === 0) return []
  const bin = await $.store.get(RELEASED_KEY)
  const evolved = await $.store.get(EVOLVED_KEY)
  const released = (name) => Array.isArray(bin) && bin.some((r) => r?.mon === name && r.at >= S.stats[name].met)
  const evolvedAway = (name) => typeof evolved?.[name] === 'string' && Boolean(saved[evolved[name]])
  return missing.filter((name) => !released(name) && !evolvedAway(name))
}

// Every open session shares the store, so a session saves only the records it changed
// over the stored ones and picks up the others' as it goes. It counts its saves, and the
// ones still being written, so a sync that read the store before one landed doesn't undo it.
export let statWrites = 0
export let statSaving = 0
// The polls of a sync round, the sessions' and the buddies', look at the stats once
// between them, read again after a save of this session's and never kept while one is under way
let polled = null
export function pollStats($) {
  const round = Math.floor(S.tick / SYNC_TICKS)
  if (polled?.round === round && polled.writes === statWrites) return polled.read
  const read = $.store.get(STATS_KEY)
  polled = statSaving > 0 ? null : { round, writes: statWrites, read }
  return read
}

export async function saveStats($, names) {
  await saveRecords($, names)
}

// Take these mons' records as last saved by any session, right before changing them, so
// a change lands on another session's newest XP and meters rather than on this one's
// copy from the last sync. A record gone from the store was released in another session,
// so it goes here too rather than being saved back, unless it was met here moments ago and lost
// to another session's save. The shown mon is never parked here.
export async function freshen($, names) {
  const busy = new Set(names.filter((name) => pendingRecords.has(name)))
  const asked = new Map(names.map((name) => [name, savesOf.get(name) ?? 0]))
  const saved = await $.store.get(STATS_KEY)
  if (!saved || typeof saved !== 'object') return
  const lost = await lostFresh($, saved, names)
  for (const name of names) {
    // A record this session was saving as the store was read, or saved since, is newer than
    // what the read brought
    if (busy.has(name) || pendingRecords.has(name) || (savesOf.get(name) ?? 0) !== asked.get(name) || lost.includes(name)) continue
    if (!saved[name]) {
      delete S.stats[name]
      continue
    }
    const { parked, ...shown } = saved[name]
    S.stats[name] = name === S.mon ? shown : saved[name]
  }
}

// The records are saved one save after another, each with these mons' records as they were
// when it was asked for, so two saves at once can't take each other's mons back to the store's
// copy, or lose a mon just caught. A record waiting to be saved stays in S.stats over the store's.
let recordWrites = Promise.resolve()
const pendingRecords = new Map()
// How many saves each mon's record was asked for, so a fresh read taken across one goes unused
const savesOf = new Map()
// While a backup is put back, nothing this session holds from before it is saved
let recordsHeld = false
export function saveRecords($, names) {
  if (recordsHeld) return Promise.resolve()
  tabsChanged(tabsShowing(STATS_KEY))
  statWrites += 1
  statSaving += 1
  const records = new Map(names.map((name) => [name, S.stats[name]]))
  for (const [name, record] of records) {
    pendingRecords.set(name, record)
    savesOf.set(name, (savesOf.get(name) ?? 0) + 1)
  }
  const done = recordWrites.then(() => writeRecords($, records)).finally(() => {
    statSaving -= 1
  })
  recordWrites = done.catch(() => null)
  return done
}

// A mon joined to the party, from 1.4.5: the ball it was caught in last kept for good, one from
// before mons kept theirs the Poké Ball it's told in, as a later catch of its kind no longer
// changes it (play/battling.js renewBall); a guest's record, or a lost or runaway mon's, as it is
export const withBallKept = (record) => (record.ballKept || record.guest || record.dead || record.ranAway ? record : { ...record, ball: notedBall(record) ?? BALLS[0].name, ballKept: true })
// Those joined to the party, their balls kept, saved together: once one needs it, their records
// read fresh first, as another session may have changed them since this one read the save; only a
// record kept
const needsBallKept = (name) => S.stats[name] && typeof S.stats[name] === 'object' && withBallKept(S.stats[name]) !== S.stats[name]
export async function keepBalls($, names) {
  if (!names.some(needsBallKept)) return
  await freshen($, names)
  const kept = names.filter(needsBallKept)
  for (const name of kept) S.stats[name] = withBallKept(S.stats[name])
  if (kept.length > 0) await saveRecords($, kept)
}

// A guest's record, made where its kind had none, never goes over a box mon's that another
// session saved meanwhile, as one caught there; nor does an evolved mon's record copied from the
// mon it evolved from, but over a grave
const copies = new WeakSet()
const overBoxMon = (stored, record) => Boolean(stored) && !stored.guest && (Boolean(record?.guest) || (copies.has(record) && !stored.dead))
// An evolved mon's record, copied from the mon it evolved from, put in and saved at once, as a
// record waiting to be saved, which no sync meanwhile takes for a mon released, and which a box
// mon of that kind another session saved meanwhile is kept over, and taken in
export function saveCopy($, name, record) {
  copies.add(record)
  S.stats[name] = record
  return saveRecords($, [name])
}

// The records, with the ones still waiting to be saved over them, a release among them gone
function withPending(stats) {
  const next = { ...stats }
  for (const [name, record] of pendingRecords) {
    if (overBoxMon(next[name], record)) continue
    if (record) next[name] = record
    else delete next[name]
  }
  return next
}

// A save's read back, as one new to the box can be taken out by another session's save merged
// over a read from before it: a mon missing goes back in, a few times at most
const WRITE_TRIES = 3

async function writeRecords($, records) {
  let started = []
  try {
    const first = await $.store.get(STATS_KEY)
    const read = first && typeof first === 'object'
    const lost = read ? await lostFresh($, first, Object.keys(S.stats)) : []
    // A restore under way, or landed since this session loaded the save, takes nothing it holds
    // from before: only a mon met moments ago, new to the box, still goes in, as the restore
    // knew nothing of it
    const settled = await restoreSettled($)
    // The box read again once the reads above are done, right before it's written, so another
    // session's save landing meanwhile is kept rather than written back over, and a restore
    // landed before the look above is the box a mon met moments ago goes into
    const again = read ? await $.store.get(STATS_KEY) : null
    const saved = again && typeof again === 'object' ? again : first
    // A store read as nothing, a new save or a read gone wrong, takes this session's records as
    // they stand, never only these mons, which would empty the box
    const merged = read ? { ...saved } : { ...S.stats }
    const writing = [...records].filter(([name, record]) => !overBoxMon(merged[name], record) && (settled || (record && !merged[name] && isFresh(record))))
    if (!settled && writing.length === 0 && lost.length === 0) return
    started = writing.filter(([name, record]) => record && !merged[name]).map(([name]) => name)
    const changed = writing.filter(([name, record]) => record && merged[name] && JSON.stringify(record) !== JSON.stringify(merged[name])).map(([name]) => [name, JSON.stringify(merged[name])])
    for (const name of lost) if (!merged[name]) merged[name] = S.stats[name]
    for (const [name, record] of writing) {
      if (record) merged[name] = record
      else delete merged[name]
    }
    if (settled) S.stats = withPending(merged)
    await $.store.set(STATS_KEY, merged)
    wroteDrawn(STATS_KEY, merged)
    if (read) await keepWritten($, merged, [...started, ...lost], changed)
  } finally {
    // Landed or failed, these records no longer stand over the store's
    for (const [name, record] of records) if (pendingRecords.get(name) === record) pendingRecords.delete(name)
  }
  // A mon raised again from scratch no longer points at what it once evolved into
  if (started.length > 0 && (await restoreSettled($))) {
    const evolved = await $.store.get(EVOLVED_KEY)
    if (evolved && typeof evolved === 'object' && started.some((name) => Object.hasOwn(evolved, name))) {
      const rest = { ...evolved }
      for (const name of started) delete rest[name]
      await $.store.set(EVOLVED_KEY, rest)
    }
  }
}

// The records a save brought to the box or changed read back after it: any another session's
// save, read before this one landed, took out or put back as they were before is written again
// over that one, a changed one not once a restore landed meanwhile
async function keepWritten($, merged, joined, changed) {
  for (let tries = 0; tries < WRITE_TRIES && joined.length + changed.length > 0; tries++) {
    const back = await $.store.get(STATS_KEY)
    if (!back || typeof back !== 'object') return
    // A mon new to the box goes back in whatever landed, as a restore knew nothing of it
    const reverted = (await restoreSettled($)) ? changed.filter(([name, before]) => JSON.stringify(back[name]) === before).map(([name]) => name) : []
    const missing = [...joined.filter((name) => !back[name]), ...reverted]
    if (missing.length === 0) return
    for (const name of missing) back[name] = merged[name]
    await $.store.set(STATS_KEY, back)
  }
}

// A backup put back: the saves under way land first, none is asked for until it's done, and
// the records waiting are dropped, as the backup's take their place
// A claim among the open sessions on what key names, as two may reach the same reward at once:
// this session's id written and read back, so of two claiming together one mostly wins.
// Answers whether this session holds it.
export async function claimed($, key) {
  const me = await markId($)
  await $.store.set(key, { by: me, at: S.nowMs })
  return (await $.store.get(key))?.by === me
}
// A claim given back: removed, if this session still holds it, another's left as it is
export async function releaseClaim($, key) {
  if ((await $.store.get(key))?.by === (await markId($))) await $.store.delete(key)
}
// Whether another session claimed what key names within the last heldMs, so still holds it; a
// claim the clock now has in the future, as after a time zone change, holds nothing
export async function heldElsewhere($, key, heldMs) {
  const claim = await $.store.get(key)
  const at = claim?.at ?? 0
  return claim != null && claim.by !== (await markId($)) && S.nowMs >= at && S.nowMs - at < heldMs
}
// Something had once across the sessions under key: none if one holds it already, else this
// session's mark written with value and read back, so of two claiming at once the one whose
// mark stayed has it. A save from before the marks holds the bare value.
export async function claimOnce($, key, holds, value) {
  if (holds(await $.store.get(key))) return false
  const me = await markId($)
  await $.store.set(key, { value, by: me })
  return (await $.store.get(key))?.by === me
}
// Claimed under claim, and key still as read before, saved, so of two sessions acting on it at
// once, as both answering a quiz, one does; the only session open writes no claim, as none other
// writes the store
export async function claimedAsRead($, claim, key, saved) {
  return (soleSession() || (await claimed($, claim))) && JSON.stringify(await $.store.get(key)) === JSON.stringify(saved)
}
// Whether claim, as claimedAsRead takes it, is still this session's
export async function stillClaimed($, claim) {
  return soleSession() || (await $.store.get(claim))?.by === (await markId($))
}

// A record kept apart under key, as Shuckle's juice and the stand's Ice Cream are, changed by change,
// given it sound by of and answering it changed or null for no change: one change at a time per key
// in this session, claimed among the sessions under claimKey, none while a restore is landing.
// Answers what was written, or null.
const APART_TRIES = 3
const apartWrites = new Map()
export function changeApart($, { key, claimKey, of }, change) {
  const run = (apartWrites.get(key) ?? Promise.resolve()).then(async () => {
    for (let tries = 0; tries < APART_TRIES; tries++) {
      if (!(await restoreSettled($))) return null
      const raw = await $.store.get(key)
      const next = change(of(raw))
      if (!next) return null
      if (await claimedAsRead($, claimKey, key, raw)) {
        // Fields a later version keeps in it stay as they were
        await $.store.set(key, { ...(raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}), ...next })
        panesChanged()
        return next
      }
    }
    return null
  })
  apartWrites.set(key, run.catch(() => null))
  return run
}

export async function holdRecords() {
  recordsHeld = true
  await recordWrites
  pendingRecords.clear()
}
export function releaseRecords() {
  recordsHeld = false
}

// 'mon' is the last one picked in any session, and a new session starts with it. A mon
// picked here is shown as itself, even if it once evolved in another session.
export async function saveMon($) {
  S.seenPick = S.mon
  await $.store.set(MON_KEY, S.mon)
  const evolved = await $.store.get(EVOLVED_KEY)
  if (evolved && typeof evolved === 'object' && Object.hasOwn(evolved, S.mon)) {
    const { [S.mon]: _, ...rest } = evolved
    await $.store.set(EVOLVED_KEY, rest)
  }
}

// Earlier versions kept a mon per session under 'mon:' keys, a busy mark under 'busy:' keys,
// render diagnostics under 'paneDebug', and the gen 2 mons the mod now has fetched under 'custom:'
// keys
export async function forgetOldKeys($) {
  for (const key of await $.store.keys()) {
    if (key.startsWith('mon:') || key.startsWith('busy:') || key === 'paneDebug') await $.store.delete(key)
    else if (key.startsWith(CUSTOM_PREFIX) && Object.hasOwn(JOHTO_SPRITES, key.slice(CUSTOM_PREFIX.length))) await forgetFetchedJohto($, key)
  }
}

// A gen 2 mon fetched before the mod had it: one met in Kanto is shown anyway, and one kept back
// till Johto stays shown, marked as /pokemon new marks one
async function forgetFetchedJohto($, key) {
  if (!(await $.store.get(key))?.sprite) return
  if (JOHTO_IN_KANTO.has(key.slice(CUSTOM_PREFIX.length))) await $.store.delete(key)
  else await $.store.set(key, { listed: true })
}
