// Sprites the mod doesn't ship: a gen 2 mon fetched once and kept, and the mons fetched
// with /pokemon new in any session.

import { CUSTOM_PREFIX, fetchMon, LATER_GENS } from '../custom.js'
import { BABIES, laterForms } from '../evolutions.js'
import { SPRITES } from '../frames.js'
import { ownsKind } from '../records.js'
import { addCustom } from '../sprites.js'
import { S } from '../state.js'
import { isOpen } from '../trainerlevel.js'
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

// A mon past gen 1, one evolves into or an event brings, is fetched the first time it's needed, as
// /pokemon new fetches one, and kept in the store. Answers whether its sprite is here. One
// fetched ahead, quiet, logs no failure: offline is no fault there.
export async function fetchedSprite($, name, quiet = false) {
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
    if (!quiet) logOnce($, err)
    return false
  }
}

// A while into a session, the mons past gen 1 it may need are fetched ahead, so an evolution
// or an Egg's baby needn't wait for a connection: one at a time, PREFETCH_GAP_MS apart, while
// the store has room, measured once and each mon fetched added to it. The first that fails ends
// it, as offline the next session tries again.
export const PREFETCH_DELAY_MS = 60 * 1000
const PREFETCH_GAP_MS = 10 * 1000
export async function prefetchSprites($) {
  let size = await storeSize($)
  for (const mon of spritesAhead()) {
    if (size > NEW_LIMIT_CHARS || !(await fetchedSprite($, mon, true))) return
    size += await keptSize($, CUSTOM_PREFIX + mon)
    await new Promise((resolve) => $.clock.after(PREFETCH_GAP_MS, resolve))
  }
}

// What the mon on show and the box can still evolve into, then the babies an Egg can hold
// while Eggs are found, those not here yet
function spritesAhead() {
  const mons = [S.mon, ...Object.keys(S.stats).filter(ownsKind)]
  const babies = isOpen('eggs') && !S.cozy ? BABIES : []
  return [...new Set([...mons.flatMap(laterForms), ...babies])].filter((mon) => !SPRITES[mon])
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
