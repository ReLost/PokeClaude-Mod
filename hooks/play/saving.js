// The mons' records and the Pokédex in the store every session shares: saved, read back
// fresh, and counted.

import { caughtCountOf, hasShinyCharm, isCaught, mergedDexEntry } from '../dex.js'
import { S } from '../state.js'
import { note } from './journaling.js'
import { panesChanged } from './panes.js'
import { toast } from './toasts.js'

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
  S.caughtCount = caughtCountOf(dex)
  panesChanged()
  if (hasShinyCharm(dex) && !hasShinyCharm(saved)) {
    toast($, '✨ Every Pokémon but Mew caught! Professor Oak gives you the Shiny Charm: shiny Pokémon turn up three times as often.')
    note($, 'unlock', 'Got the Shiny Charm for a Pokédex complete but for Mew')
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
  return $.store.set(key, Number((await $.store.get(key)) ?? 0) + 1)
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
  const saved = await $.store.get('stats')
  if (!saved || typeof saved !== 'object') return
  for (const name of names) {
    if (!saved[name]) {
      delete S.stats[name]
      continue
    }
    const { parked, ...shown } = saved[name]
    S.stats[name] = name === S.mon ? shown : saved[name]
  }
}

export async function saveRecords($, names) {
  panesChanged()
  statWrites += 1
  statSaving += 1
  try {
    const saved = await $.store.get('stats')
    const merged = saved && typeof saved === 'object' ? { ...saved } : {}
    const started = names.filter((name) => S.stats[name] && !merged[name])
    for (const name of names) {
      if (S.stats[name]) merged[name] = S.stats[name]
      else delete merged[name]
    }
    S.stats = merged
    await $.store.set('stats', merged)
    // A mon raised again from scratch no longer points at what it once evolved into
    if (started.length > 0) {
      const evolved = await $.store.get('evolved')
      if (evolved && started.some((name) => name in evolved)) {
        const rest = { ...evolved }
        for (const name of started) delete rest[name]
        await $.store.set('evolved', rest)
      }
    }
  } finally {
    statSaving -= 1
  }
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
