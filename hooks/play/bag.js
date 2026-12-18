// The bag in play: items given, with the toast and the journal's word, items taken, the bag as
// the panes read it, and a turn of a bonus spent.

import { heldApricorns } from '../apricorns.js'
import { bagOf, dropFor, shownBagOf, unknownItems, withItem } from '../items.js'
import { nameOf } from '../records.js'
import { journeyDay, placeFind, placeNow } from '../routes.js'
import { S } from '../state.js'
import { isDown } from '../status.js'
import { isOpen } from '../trainerlevel.js'
import { bySurface } from '../surface.js'
import { markId } from './sessions.js'
import { note } from './journaling.js'
import { panesChanged } from './panes.js'
import { hasKey } from '../keyitems.js'
import { smallToast, toast } from './toasts.js'
import { isDigging, startDig } from '../dig.js'
import { oakExplains } from './lore.js'
import { claimed } from './saving.js'
import { logOnce } from './errors.js'
import { itemName, t } from '../i18n.js'
import { withArticle } from '../names.js'
import { dayKey } from '../dates.js'
import { APRICORNS_KEY, BAG_KEY, BERRY_JUICE_KEY, CUT_DAY_KEY, ICE_CREAM_KEY, ITEMS_OWED_CLAIM_KEY, ITEMS_OWED_KEY } from '../storekeys.js'

export { withArticle }

// The bag changed by change, given it as last saved and answering it changed or null for no
// change, one change at a time, so two of this session's never write over each other.
// Answers what change answered. Items this version doesn't know, as a later one's, are written
// back as saved, never dropped. The bag read again just before it's written, and the change made
// again on it if another session wrote it meanwhile, so its item isn't written over; the last try
// is written on the Bag as it last read, with no read after it.
let bagWrites = Promise.resolve()
const BAG_TRIES = 3
export function changeBag($, change) {
  const run = bagWrites.then(async () => {
    let saved = await $.store.get(BAG_KEY)
    for (let tries = 1; ; tries++) {
      const changed = change(bagOf(saved))
      if (!changed) return changed
      const now = tries < BAG_TRIES ? await $.store.get(BAG_KEY) : saved
      if (JSON.stringify(now) === JSON.stringify(saved)) {
        await $.store.set(BAG_KEY, { ...unknownItems(saved), ...changed })
        return changed
      }
      saved = now
    }
  })
  bagWrites = run.catch(() => null)
  return run
}

// Items a mon held back in the bag, quietly, as it leaves the box or its record is given up
export async function putBack($, items) {
  if (items.length > 0) await changeBag($, (bag) => items.reduce((kept, item) => withItem(kept, item), bag))
}

// An item into the bag, as last saved by any session, with a toast and a line in the
// journal saying where it came from, like "held by the wild Pidgey". No item, nothing. In
// Cozy mode, which sets items aside, it goes in quietly, for another mode to find. One someone
// hands over, important, shows whatever the toast level. Answers whether it went in.
export async function giveItem($, item, from, important = false) {
  // Until the Bag opens, no item turns up
  if (!item || !isOpen('bag')) return false
  await changeBag($, (bag) => withItem(bag, item))
  panesChanged()
  if (S.cozy) return true
  const found = t(bySurface('You found {an} {from}! The Bag tab holds it.', 'You found {an} {from}! /pokemon bag holds it.'), { an: withArticle(item), item: itemName(item), from })
  if (important) toast($, found)
  else smallToast($, found)
  note($, 'item', t('Found {an} {from}', { an: withArticle(item), item: itemName(item), from }))
  return true
}

// A reward earned before the Bag opens, as a run of work days' or a right guess in Professor
// Oak's quiz, is owed under itemsOwed and handed over once it opens, where a find along the way
// just doesn't turn up. Answers whether it went in now.
const OWED_MOST = 20
const isBundle = (items) => items && typeof items === 'object' && Object.entries(items).every(([item, n]) => typeof item === 'string' && Number.isInteger(n) && n > 0)
const owedOf = (saved) => (Array.isArray(saved) ? saved.filter((owed) => (typeof owed?.item === 'string' || isBundle(owed?.items)) && typeof owed.from === 'string') : [])
export async function giveOrOwe($, item, from, important = false) {
  if (!item || isOpen('bag')) return giveItem($, item, from, important)
  await $.store.set(ITEMS_OWED_KEY, [...owedOf(await $.store.get(ITEMS_OWED_KEY)), { item, from }].slice(-OWED_MOST))
  return false
}
// The Bag open, what is owed is handed over, by one session of those open
let owedLooked = null
export function stepOwedItems($) {
  const open = isOpen('bag')
  if (open === owedLooked) return
  owedLooked = open
  // One gone wrong is tried again the next time the tick looks
  if (open) payOwed($).catch((err) => {
    owedLooked = null
    logOnce($, err)
  })
}
// Each one taken off the line, then given, and put back on it if it can't be, so one going
// wrong leaves it and the rest still owed; each only while the claim is still this session's
// and the line still holds it, read anew, so a session whose Bag opened a moment later, taking
// the claim over, never gives one this one is giving
async function payOwed($) {
  if (owedOf(await $.store.get(ITEMS_OWED_KEY)).length === 0 || !(await claimed($, ITEMS_OWED_CLAIM_KEY))) return
  const me = await markId($)
  for (;;) {
    const owed = owedOf(await $.store.get(ITEMS_OWED_KEY))
    if (owed.length === 0 || (await $.store.get(ITEMS_OWED_CLAIM_KEY))?.by !== me) return
    const [first, ...rest] = owed
    await setOwed($, rest)
    // Another session that took the claim over meanwhile, as it claims before it reads the line,
    // may have read it with this one still on, and gives it instead; read after, it's put back for it
    if ((await $.store.get(ITEMS_OWED_CLAIM_KEY))?.by !== me) {
      const now = owedOf(await $.store.get(ITEMS_OWED_KEY))
      if (!now.some((one) => JSON.stringify(one) === JSON.stringify(first))) await setOwed($, [first, ...now].slice(0, OWED_MOST))
      return
    }
    let given = false
    try {
      given = first.items ? await bundleIn($, first.items, first.from) : await giveItem($, first.item, first.from, true)
    } finally {
      // The Bag shut again, as another mode can, or the item not given: it stays owed, the rest too
      if (!given) await setOwed($, [first, ...owedOf(await $.store.get(ITEMS_OWED_KEY))].slice(0, OWED_MOST))
    }
    if (!given) return
  }
}
// Several items given at once, each with its count, in one toast and one line of the journal, as
// the research's rewards for many kinds are; owed as one till the Bag opens, taking a single place
// among the owed. Answers whether they went in now.
export async function giveBundle($, items, from) {
  if (!isOpen('bag')) {
    await $.store.set(ITEMS_OWED_KEY, [...owedOf(await $.store.get(ITEMS_OWED_KEY)), { items, from }].slice(-OWED_MOST))
    return false
  }
  return bundleIn($, items, from)
}
// The same put in the Bag, or not with the Bag shut, owed by no one then
async function bundleIn($, items, from) {
  if (!(await slipIn($, items))) return false
  if (S.cozy) return true
  const list = Object.entries(items).map(([item, n]) => itemName(item) + ' ×' + n).join(', ')
  toast($, t(bySurface('You found {list} {from}! The Bag tab holds them.', 'You found {list} {from}! /pokemon bag holds them.'), { list, from }))
  note($, 'item', t('Found {list} {from}', { list, from }))
  return true
}
// Items put in the Bag with no word of it, as most of the dig's finds at the Ruins of Alph; none
// with the Bag shut
export async function slipIn($, items) {
  if (!isOpen('bag')) return false
  await changeBag($, (bag) => Object.entries(items).reduce((next, [item, n]) => withItem(next, item, n), bag))
  panesChanged()
  return true
}
function setOwed($, owed) {
  return owed.length > 0 ? $.store.set(ITEMS_OWED_KEY, owed) : $.store.delete(ITEMS_OWED_KEY)
}

// Once every PICKUP_TURNS answered turns, turns being the count of them so far, the mon on
// show hops and digs up an item, as Pickup does in the games, now and then one of today's
// place's, like a Moon Stone at Mt. Moon. It's the turn halfway through, off the round counts
// Mew and the like come at. Cozy mode, which sets items aside, finds none.
const PICKUP_TURNS = 50
// With the Itemfinder, Pickup finds something every ITEMFINDER_TURNS
const ITEMFINDER_TURNS = 30
export async function pickUp($, turns) {
  const every = hasKey('itemfinder') ? ITEMFINDER_TURNS : PICKUP_TURNS
  if (S.cozy || !isOpen('bag') || isDown() || turns % every !== every / 2) return
  S.hopStart = S.tick
  // A place tried in debug finds nothing of its own
  const found = S.placeTried === null ? placeFind(Math.random, hasKey('itemfinder')) : null
  const at = found ? ' ' + t('at {place}', { place: placeNow().icon + ' ' + placeNow().name }) : ''
  const item = found ?? dropFor('pickup', 'common', Math.random)
  // Dug up beside the mon, for the scene to show, as it goes to the Bag
  startDig(item)
  await giveItem($, item, t('that {name} dug up', { name: nameOf(S.mon) }) + at)
  await oakExplains($, 'pickup')
}

// With HM Cut, once a day of work at a place with grass, the mon on show cuts down a bush and
// finds an item behind it, shown as Pickup's are, a place's own now and then. A turn claims the
// day under cutDay, and the session whose claim still stands on its next turn finds it, so two
// sessions ending turns at once never both do. Cozy mode, which sets items and places aside,
// finds none.
const CUT_KINDS = ['grass', 'forest']
export async function cutBush($) {
  const place = placeNow()
  if (isDigging()) return
  if (S.cozy || !hasKey('cut') || !isOpen('bag') || isDown() || S.placeTried !== null || !place || !CUT_KINDS.includes(place.kind)) return
  const day = journeyDay() ?? dayKey(S.nowMs)
  const claim = await $.store.get(CUT_DAY_KEY)
  const me = await markId($)
  if (claim?.day !== day) return $.store.set(CUT_DAY_KEY, { day, by: me })
  if (claim.by !== me || claim.found) return
  await $.store.set(CUT_DAY_KEY, { ...claim, found: true })
  const item = placeFind(Math.random, hasKey('itemfinder')) ?? dropFor('pickup', 'common', Math.random)
  S.hopStart = S.tick
  startDig(item)
  await giveItem($, item, t('behind a bush {name} cut', { name: nameOf(S.mon) }) + ' ' + t('at {place}', { place: place.icon + ' ' + place.name }))
  await oakExplains($, 'cut')
}

// The bag as last saved, Shuckle's juice and the stand's Ice Cream among it, read again only once
// what the panes show may have changed, so a pane drawn every frame doesn't read it each time
export async function bagNow($) {
  if (S.bagRead?.version !== S.paneVersion) S.bagRead = { version: S.paneVersion, bag: await shownBag($) }
  return S.bagRead.bag
}
// The bag as last saved, with Shuckle's juice and the stand's Ice Cream, kept apart from it, among
// its items, less Kurt's balls thrown this turn and not yet spent from the save
export async function shownBag($) {
  return shownBagOf(await $.store.get(BAG_KEY), await $.store.get(BERRY_JUICE_KEY), await $.store.get(ICE_CREAM_KEY), heldApricorns(await $.store.get(APRICORNS_KEY)))
}

// Take one of item from the bag, as last saved by any session; false with none in it
export async function takeItem($, item) {
  return takeItems($, [item])
}
// Take one of each of items, as a trade evolution's Link Cable and the item it holds; none
// unless the bag holds them all
export async function takeItems($, items) {
  if (!(await changeBag($, (bag) => (items.every((item) => bag[item]) ? items.reduce((left, item) => withItem(left, item, -1), bag) : null)))) return false
  panesChanged()
  return true
}

// The turns of a bonus kept in the store under key, changed by change from the turns saved now,
// gone at 0; answers the turns. One change after another in this session, so a turn spent and a
// bonus used at once both count.
let turnWrites = Promise.resolve()
export function changeTurns($, key, change) {
  const done = turnWrites.then(async () => {
    const left = Number(await $.store.get(key)) || 0
    const turns = Math.max(0, change(left))
    if (turns !== left) await (turns > 0 ? $.store.set(key, turns) : $.store.delete(key))
    return turns
  })
  turnWrites = done.catch(() => null)
  return done
}

// One turn less of a bonus kept under key; answers the turns left
export function spendTurn($, key) {
  return changeTurns($, key, (turns) => turns - 1)
}
