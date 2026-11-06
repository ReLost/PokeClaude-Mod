// The welcome's mini-tutorial: a tip said once, the first time each thing happens, to a save
// that started with the welcome, in any mode. A save from before it never hears them.

import { S } from '../state.js'
import { focusOn } from '../focus.js'
import { toast } from './toasts.js'

// The tips the guide added, said only in a save the guide started, as is any tip in Cozy mode
const GUIDE_TIPS = ['catch', 'level', 'evolve', 'errand', 'story', 'buddy']

export async function tip($, id, text) {
  if (!S.tutorial || (!S.guided && (S.cozy || GUIDE_TIPS.includes(id))) || S.tipsSeen.includes(id)) return
  // A tip waits to be said another time while only the important toasts show, or focus is on
  if (S.toastsImportant || focusOn()) return
  if (await markSeen($, id)) toast($, '💡 ' + text)
}

// A tip, or a tab's first look, marked as had, as every session reads it; false when another
// session had it since this one started
export async function markSeen($, id) {
  const saved = await $.store.get('tipsSeen')
  S.tipsSeen = [...new Set([...(Array.isArray(saved) ? saved : []), ...S.tipsSeen])]
  if (S.tipsSeen.includes(id)) return false
  S.tipsSeen = [...S.tipsSeen, id]
  await $.store.set('tipsSeen', S.tipsSeen)
  return true
}
