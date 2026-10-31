// The welcome's mini-tutorial: a tip said once, the first time each thing happens, to a save
// that started with the welcome. A save from before it never hears them.

import { S } from '../state.js'

export async function tip($, id, text) {
  if (!S.tutorial || S.cozy || S.tipsSeen.includes(id)) return
  // Another session may have said it since this one started
  const saved = await $.store.get('tipsSeen')
  S.tipsSeen = [...new Set([...(Array.isArray(saved) ? saved : []), ...S.tipsSeen])]
  if (S.tipsSeen.includes(id)) return
  S.tipsSeen = [...S.tipsSeen, id]
  await $.store.set('tipsSeen', S.tipsSeen)
  $.ui.toast('💡 ' + text)
}
