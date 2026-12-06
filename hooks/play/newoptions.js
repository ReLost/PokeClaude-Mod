// What a Trainer level or a key item opens, framed in gold as new until first seen: a tab's
// button until the tab opens, a setting until the Settings tab it shows in closes. What has
// been seen is kept under optionsSeen, ids like "tab:bag" and "setting:autoopen". A
// save from before it counts all it shows as seen, and while Free or Cozy mode opens every
// feature at once, nothing is new.

import { S } from '../state.js'
import { logOnce } from './errors.js'
import { panesChanged } from './panes.js'
import { OPTIONS_SEEN_KEY } from '../storekeys.js'

const seenOf = (saved) => (Array.isArray(saved) ? saved.filter((id) => typeof id === 'string') : null)

export const tabOption = (paneId) => 'tab:' + paneId
export const settingOption = (name) => 'setting:' + name

// As the save loads, everything else read: the options seen, or for a save meeting this for
// the first time, all it shows now. A save that can't be written still starts.
export async function loadOptionsSeen($, shown) {
  const saved = seenOf(await $.store.get(OPTIONS_SEEN_KEY))
  S.optionsSeen = saved ?? shown
  if (!saved) await $.store.set(OPTIONS_SEEN_KEY, S.optionsSeen).catch((err) => logOnce($, err))
}

export const isNewOption = (id) => S.optionsSeen !== null && !(S.showAll && !S.trainerMode) && !S.optionsSeen.includes(id)

// Options another session saw, seen here too, so a frame it took down goes here as well
export async function syncOptionsSeen($) {
  const saved = seenOf(await $.store.get(OPTIONS_SEEN_KEY))
  if (S.optionsSeen === null || !saved || saved.every((id) => S.optionsSeen.includes(id))) return
  S.optionsSeen = [...new Set([...S.optionsSeen, ...saved])]
  panesChanged()
  $.ui.invalidate('ui.render')
}

// Options seen, kept with those another session saw meanwhile
export async function seeOptions($, ids) {
  if (S.optionsSeen === null || ids.every((id) => S.optionsSeen.includes(id))) return
  S.optionsSeen = [...new Set([...(seenOf(await $.store.get(OPTIONS_SEEN_KEY)) ?? []), ...S.optionsSeen, ...ids])]
  await $.store.set(OPTIONS_SEEN_KEY, S.optionsSeen)
  $.ui.invalidate('ui.render')
}
