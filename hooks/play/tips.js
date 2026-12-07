// The welcome's mini-tutorial: a tip said once, the first time each thing happens, to a save
// that started with the welcome, in any mode. A save from before it never hears them.

import { S } from '../state.js'
import { focusOn } from '../focus.js'
import { toast } from './toasts.js'
import { logOnce } from './errors.js'
import { TIPS_SEEN_KEY } from '../storekeys.js'

// The tips the guide added, said only in a save the guide started, as is any tip in Cozy mode
const GUIDE_TIPS = ['catch', 'level', 'evolve', 'errand', 'buddy']

export async function tip($, id, text) {
  if (!S.tutorial || (!S.guided && (S.cozy || GUIDE_TIPS.includes(id))) || S.tipsSeen.includes(id)) return
  // A tip waits to be said another time while only the important toasts show, or focus is on
  if (S.toastsImportant || focusOn()) return
  // Said beside what it tells of, never awaited, so a mark the store failed to save leaves it
  // for another time
  if (await markSeen($, id).catch((err) => (logOnce($, err), false))) toast($, '💡 ' + text)
}

// The Pokédex's tab opened once, for a new trainer's first steps, kept apart from its first look
// so that look still shows
export const DEX_OPENED = 'dex-opened'
// The Box's tab opened once, as the Pokédex's is, and the mon petted and fed by hand once, not by
// the autos, for Cozy mode's first steps
export const BOX_OPENED = 'box-opened'
export const PETTED_BY_HAND = 'petted-by-hand'
export const FED_BY_HAND = 'fed-by-hand'
// A first step's mark, left once in a save the guide started
export function markStep($, id) {
  return S.guided && !S.tipsSeen.includes(id) ? markSeen($, id) : Promise.resolve(false)
}

// The tips had here and those saved, as another session may have had more
export const withSeen = (saved) => [...new Set([...(Array.isArray(saved) ? saved : []), ...S.tipsSeen])]

// A tip, or a tab's first look, marked as had, as every session reads it; false when another
// session had it since this one started
export async function markSeen($, id) {
  S.tipsSeen = withSeen(await $.store.get(TIPS_SEEN_KEY))
  if (S.tipsSeen.includes(id)) return false
  S.tipsSeen = [...S.tipsSeen, id]
  await $.store.set(TIPS_SEEN_KEY, S.tipsSeen)
  return true
}
