// Sprites the mod doesn't ship: a gen 2 mon fetched once and kept, and the mons fetched
// with /pokemon new in any session.

import { CUSTOM_PREFIX, fetchMon } from '../custom.js'
import { SPRITES } from '../frames.js'
import { addCustom } from '../sprites.js'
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
// fetches only while the save is within NEW_LIMIT_CHARS, leaving the rest for the mons
// evolutions, Eggs, and events fetch
const NEW_LIMIT_CHARS = 3 * 1024 * 1024
export async function roomToFetch($) {
  let size = 0
  for (const key of await $.store.keys()) size += key.length + JSON.stringify((await $.store.get(key)) ?? null).length
  return size <= NEW_LIMIT_CHARS
}

// A mon past gen 1 that one evolves into is fetched the first time it's needed, as
// /pokemon new fetches one, and kept in the store. Answers whether its sprite is here.
export async function fetchedSprite($, name) {
  if (SPRITES[name]) return true
  try {
    const entry = await fetchMon((url, init) => fetchWithin($, url, init), name, 2)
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
    if (!key.startsWith(CUSTOM_PREFIX) || SPRITES[name]) continue
    const saved = await $.store.get(key)
    if (saved?.sprite) addCustom(name, saved)
  }
}
