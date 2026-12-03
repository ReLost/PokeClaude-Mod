// Sprites the mod doesn't ship: a mon an event brings, fetched once and kept, and the mons fetched
// with /pokemon new in any session.

import { CUSTOM_PREFIX, fetchMon, LATER_GENS } from '../custom.js'
import { SPRITES } from '../frames.js'
import { JOHTO_SPRITES } from '../frames-johto.js'
import { addCustom, listMon, MONS } from '../sprites.js'
import { logOnce } from './errors.js'

// $.http.fetch waits as long as the host does, so a fetch with no answer within
// FETCH_LIMIT_MS fails instead of holding up what waits on it
const FETCH_LIMIT_MS = 15000
export function fetchWithin($, url, init) {
  return new Promise((resolve, reject) => {
    const timer = $.clock.after(FETCH_LIMIT_MS, () => reject(new Error('no answer within ' + FETCH_LIMIT_MS / 1000 + ' s')))
    $.http.fetch(url, init)
      .then(resolve, reject)
      .finally(() => timer.cancel())
  })
}

// The store holds 4 MiB of JSON at most and past it refuses every save, so /pokemon new
// fetches only while the save is within NEW_LIMIT_CHARS, leaving the rest for the mons events
// fetch
const NEW_LIMIT_CHARS = 3 * 1024 * 1024
export async function roomToFetch($) {
  return (await storeSize($)) <= NEW_LIMIT_CHARS
}
async function keptSize($, key) {
  return key.length + JSON.stringify((await $.store.get(key)) ?? null).length
}
async function storeSize($) {
  let size = 0
  for (const key of await $.store.keys()) size += await keptSize($, key)
  return size
}

// A fetched mon as the save may keep it: one far bigger than any sprite is, as a file gone wrong
// upstream could make it, is turned away rather than filling the save
const ENTRY_LIMIT_CHARS = 300 * 1000
export function keepable(entry) {
  if (JSON.stringify(entry).length > ENTRY_LIMIT_CHARS) throw new Error('sprite too big to keep')
  return entry
}

// A mon the mod doesn't ship that an event brings is fetched the first time it's needed, as
// /pokemon new fetches one, and kept in the store. Answers whether its sprite is here.
export async function fetchedSprite($, name) {
  if (SPRITES[name]) return true
  // Another session's fetch, kept in the store; a store that can't be read fetches anew
  const kept = await $.store.get(CUSTOM_PREFIX + name).catch(() => null)
  if (kept?.sprite) {
    addCustom(name, kept)
    return true
  }
  try {
    const entry = keepable(await fetchMon((url, init) => fetchWithin($, url, init), name, LATER_GENS))
    await $.store.set(CUSTOM_PREFIX + name, entry)
    addCustom(name, entry)
    return true
  } catch (err) {
    logOnce($, err)
    return false
  }
}

// Load the mons fetched with /pokemon new, in this session or another, not loaded yet
export async function loadCustom($) {
  for (const key of await $.store.keys()) {
    const name = key.slice(CUSTOM_PREFIX.length)
    if (!key.startsWith(CUSTOM_PREFIX) || MONS.includes(name)) continue
    // A gen 2 mon bundled but kept back till Johto, asked for with /pokemon new
    if (Object.hasOwn(JOHTO_SPRITES, name)) {
      listMon(name)
      continue
    }
    const saved = await $.store.get(key)
    if (saved?.sprite) addCustom(name, saved)
  }
}
