// The bag in play: items given, with the toast and the journal's word, items taken, the bag as
// the panes read it, and a turn of a bonus spent.

import { bagOf, withItem } from '../items.js'
import { S } from '../state.js'
import { isOpen } from '../trainerlevel.js'
import { note } from './journaling.js'
import { panesChanged } from './panes.js'

// An item's name with a or an before it
export const withArticle = (item) => (/^[AEIOU]/.test(item) ? 'an ' : 'a ') + item

// An item into the bag, as last saved by any session, with a toast and a line in the
// journal saying where it came from, like "held by the wild Pidgey". No item, nothing. In
// Cozy mode, which sets items aside, it goes in quietly, for another mode to find.
export async function giveItem($, item, from) {
  // Until the Bag opens, no item turns up
  if (!item || !isOpen('bag')) return
  await $.store.set('bag', withItem(bagOf(await $.store.get('bag')), item))
  panesChanged()
  if (S.cozy) return
  $.ui.toast('You found ' + withArticle(item) + ' ' + from + '! /pokemon bag holds it.')
  note($, 'item', 'Found ' + withArticle(item) + ' ' + from)
}

// The bag as last saved, read again only once what the panes show may have changed, so a
// pane drawn every frame doesn't read it each time
export async function bagNow($) {
  if (S.bagRead?.version !== S.paneVersion) S.bagRead = { version: S.paneVersion, bag: bagOf(await $.store.get('bag')) }
  return S.bagRead.bag
}

// Take one of item from the bag, as last saved by any session; false with none in it
export async function takeItem($, item) {
  const bag = bagOf(await $.store.get('bag'))
  if (!bag[item]) return false
  await $.store.set('bag', withItem(bag, item, -1))
  panesChanged()
  return true
}

// One turn less of a bonus kept in the store under key, gone at 0; answers the turns left
export async function spendTurn($, key, turns) {
  await (turns > 1 ? $.store.set(key, turns - 1) : $.store.delete(key))
  return turns - 1
}
