// The mons' records and the Pokédex in the store every session shares: saved, read back
// fresh, and counted.

import { caughtCountOf, DEX, dexKey, hasShinyCharm, isCaught, mergedDexEntry } from '../dex.js'
import { S } from '../state.js'
import { note } from './journaling.js'
import { panesChanged, tabsChanged, tabsShowing } from './panes.js'
import { toast } from './toasts.js'
import { t } from '../i18n.js'

// Mark a mon in the Pokédex as last saved by any session, so two sessions marking at once
// lose a mark at worst
export async function markDex($, key, patch) {
  const saved = await $.store.get('dex')
  const dex = saved && typeof saved === 'object' ? { ...saved } : {}
  const entry = mergedDexEntry(dex[key], patch)
  // A mon seen before, seen again, changes nothing, so the tabs aren't drawn anew for it
  if (JSON.stringify(entry) === JSON.stringify(dex[key])) return
  dex[key] = entry
  await $.store.set('dex', dex)
  // The Settings tab's save check counts the mons caught, so it's read again
  S.saveHealth = null
  S.caughtCount = caughtCountOf(dex)
  panesChanged()
  if (hasShinyCharm(dex) && !hasShinyCharm(saved)) {
    toast($, t('✨ Every Pokémon but Mew caught! Professor Oak gives you the Shiny Charm: shiny Pokémon turn up three times as often.'))
    note($, 'unlock', t('Got the Shiny Charm for a Pokédex complete but for Mew'))
  }
}

// A mon caught or hatched marks what it evolves into as caught in the Pokédex, as in the games,
// and so does one of a kind you have caught, as records older than their caught mark are. One
// only picked to show doesn't, or showing a mon would fill the Pokédex.
export const evolvesIntoDex = (dex, from, recordCaught) => Boolean(recordCaught) || isCaught(dex?.[dexKey(from)])

export async function markEvolved($, from, into, recordCaught, now) {
  if (!DEX.includes(dexKey(into)) || !evolvesIntoDex(await $.store.get('dex'), from, recordCaught)) return
  await markDex($, dexKey(into), { seen: now, caught: now, evolved: true })
}

// The evolutions of a caught kind the Pokédex missed, as an older record's did, marked as the
// save loads
export async function markMissedEvolutions($, now) {
  const evolved = await $.store.get('evolved')
  if (!evolved || typeof evolved !== 'object') return
  for (const [from, into] of Object.entries(evolved)) {
    if (typeof into === 'string') await markEvolved($, from, into, false, now)
  }
}

// The Pokédex forgets a species was caught, as debug's uncatch asks: seen it stays, its catches,
// shiny catch, and story gone. Gives whether it had it as caught.
export async function forgetCaught($, key) {
  const saved = await $.store.get('dex')
  const dex = saved && typeof saved === 'object' ? { ...saved } : {}
  if (!isCaught(dex[key])) return false
  dex[key] = { seen: dex[key].seen ?? dex[key].caught }
  await $.store.set('dex', dex)
  S.caughtCount = caughtCountOf(dex)
  panesChanged()
  return true
}

// A count kept in the store for the Trainer Card's records and achievements, one more
export async function countUp($, key) {
  // A count holding anything but a number counts on from nothing, never into NaN
  return $.store.set(key, (Number(await $.store.get(key)) || 0) + 1)
}

// Every open session shares the store, so a session saves only the records it changed
// over the stored ones and picks up the others' as it goes. It counts its saves, and the
// ones still being written, so a sync that read the store before one landed doesn't undo it.
export let statWrites = 0
export let statSaving = 0

export async function saveStats($, names) {
  await saveRecords($, names)
}

// Take these mons' records as last saved by any session, right before changing them, so
// a change lands on another session's newest XP and meters rather than on this one's
// copy from the last sync. A record gone from the store was released in another session,
// so it goes here too rather than being saved back. The shown mon is never parked here.
export async function freshen($, names) {
  const busy = new Set(names.filter((name) => pendingRecords.has(name)))
  const asked = new Map(names.map((name) => [name, savesOf.get(name) ?? 0]))
  const saved = await $.store.get('stats')
  if (!saved || typeof saved !== 'object') return
  for (const name of names) {
    // A record this session was saving as the store was read, or saved since, is newer than
    // what the read brought
    if (busy.has(name) || pendingRecords.has(name) || (savesOf.get(name) ?? 0) !== asked.get(name)) continue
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
  tabsChanged(tabsShowing('stats'))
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

// The records, with the ones still waiting to be saved over them, a release among them gone
function withPending(stats) {
  const next = { ...stats }
  for (const [name, record] of pendingRecords) {
    if (record) next[name] = record
    else delete next[name]
  }
  return next
}

async function writeRecords($, records) {
  let started
  try {
    const saved = await $.store.get('stats')
    // A store read as nothing, a new save or a read gone wrong, takes this session's records as
    // they stand, never only these mons, which would empty the box
    const merged = saved && typeof saved === 'object' ? { ...saved } : { ...S.stats }
    started = [...records].filter(([name, record]) => record && !merged[name]).map(([name]) => name)
    for (const [name, record] of records) {
      if (record) merged[name] = record
      else delete merged[name]
    }
    S.stats = withPending(merged)
    await $.store.set('stats', merged)
  } finally {
    // Landed or failed, these records no longer stand over the store's
    for (const [name, record] of records) if (pendingRecords.get(name) === record) pendingRecords.delete(name)
  }
  // A mon raised again from scratch no longer points at what it once evolved into
  if (started.length > 0) {
    const evolved = await $.store.get('evolved')
    if (evolved && started.some((name) => name in evolved)) {
      const rest = { ...evolved }
      for (const name of started) delete rest[name]
      await $.store.set('evolved', rest)
    }
  }
}

// A backup put back: the saves under way land first, none is asked for until it's done, and
// the records waiting are dropped, as the backup's take their place
// A claim among the open sessions on what key names, as two may reach the same reward at once:
// this session's token written and read back, so of two claiming together one mostly wins.
// Answers whether this session holds it.
export async function claimed($, key) {
  await $.store.set(key, { by: S.sessionToken, at: S.nowMs })
  return (await $.store.get(key))?.by === S.sessionToken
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
  await $.store.set('mon', S.mon)
  const evolved = await $.store.get('evolved')
  if (evolved && S.mon in evolved) {
    const { [S.mon]: _, ...rest } = evolved
    await $.store.set('evolved', rest)
  }
}

// Earlier versions kept a mon per session under 'mon:' keys, a busy mark under 'busy:' keys,
// and render diagnostics under 'paneDebug'
export async function forgetOldKeys($) {
  for (const key of await $.store.keys()) {
    if (key.startsWith('mon:') || key.startsWith('busy:') || key === 'paneDebug') await $.store.delete(key)
  }
}
