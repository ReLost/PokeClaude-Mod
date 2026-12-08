// The presents events give: wrapped as an event starts, opened with the Open button or
// /pokemon open, what's inside drawn as the lid flies off.

import { isAuto } from '../autopilot.js'
import { eggsFor, giftEgg } from '../egg.js'
import { goldSilver } from '../johto.js'
import { activeEvent, EVENTS, giftsOf } from '../events.js'
import { MYSTERY, OPEN_TICKS, OPENED_TICKS, presentName, presentsOf } from '../present.js'
import { S } from '../state.js'
import { isOpen } from '../trainerlevel.js'
import { giveItem, withArticle } from './bag.js'
import { logOnce } from './errors.js'
import { givenEgg, savedEgg } from './hatching.js'
import { note } from './journaling.js'
import { tip } from './tips.js'
import { toast } from './toasts.js'
import { bySurface } from '../surface.js'
import { itemName, t } from '../i18n.js'
import { markId } from './sessions.js'
import { DEBUG_KEY, DEX_KEY, EVENT_GIFT_KEY, EVENT_GIFT_YEARS_KEY, PRESENTS_KEY } from '../storekeys.js'

async function savedPresents($) {
  return presentsOf(await $.store.get(PRESENTS_KEY))
}

// A present for the event named name, wrapped after any waiting, answering what to say of it;
// a friend's note, given, goes in with it, told as it opens
export async function wrap($, name, note = null) {
  const present = { event: name, ...(note ? { note } : {}) }
  S.presents = [...(await savedPresents($)), present]
  await $.store.set(PRESENTS_KEY, S.presents)
  $.ui.invalidate('ui.render')
  const came = withArticle(presentName(present))
  return t('{A} came', { A: came[0].toUpperCase() + came.slice(1), present: presentName(present) })
}
// What a present wrapped for you says after its name, the desktop's button named, or in a terminal
// the command
export const openHint = () => bySurface(' for you! Press Open, or /pokemon open.', ' for you! /pokemon open opens it.')

// Whether this year's of the event is given or told already, as saved under key, each event's
// name to its last year, so an event inside another, as a birthday in Halloween, leaves the
// other's year as it was; if not, it's marked so now. Older versions kept only the last one,
// under oldKey as "<event> <year>", which counts too, and is still kept for them.
export async function yearDone($, key, oldKey, event, year) {
  const saved = await $.store.get(key)
  const years = saved && typeof saved === 'object' && !Array.isArray(saved) ? { ...saved } : {}
  const old = String(await $.store.get(oldKey)).match(/^(.+) (\d+)$/)
  if (old && years[old[1]] === undefined) years[old[1]] = Number(old[2])
  if (years[event.name] === year) return true
  await $.store.set(key, { ...years, [event.name]: year })
  await $.store.set(oldKey, event.name + ' ' + year)
  return false
}

// Each event gives a present once a year, at the first session during it, which waits wrapped
// until you open it
export async function givePresent($, event, year) {
  // Cozy mode sets presents aside, so the year's waits for another mode while the event lasts
  // A present holds items or an Egg, so it waits for the Bag to open too
  if (S.cozy || !isOpen('bag') || (await yearDone($, EVENT_GIFT_YEARS_KEY, EVENT_GIFT_KEY, event, year))) return
  const told = await wrap($, event.name)
  toast($, '🎁 ' + told + (isAuto('open') ? '!' : t(openHint())))
  note($, 'item', told)
  tip($, 'present', t(bySurface('Each event brings a present once a year. What is inside is drawn as you open it, and Auto open in Settings opens it for you.', 'Each event brings a present once a year. What is inside is drawn as you open it, and /pokemon autoopen opens it for you.')))
}

// The hidden debug present, /pokemon present [event], wrapped for the event named, its name's
// start enough, or the one on now, else the first of the calendar. It leaves the year's own
// present still due. Null when debug is off, so it reads as an unknown option.
export async function presentCommand($, wanted) {
  if ((await $.store.get(DEBUG_KEY)) !== true) return null
  const names = [...EVENTS.map((event) => event.name), 'Birthday', MYSTERY]
  const name = wanted ? names.find((n) => n.toLowerCase().startsWith(wanted.toLowerCase())) : (activeEvent(await $.clock.now())?.name ?? names[0])
  if (!name) return { text: 'Unknown event "' + wanted + '". Pick one of ' + names.join(', ') + '.' }
  return { text: '🎁 ' + (await wrap($, name)) + t(openHint()) }
}

// A present marked opening longer ago than an opening takes, as one whose session closed
// partway leaves, is anyone's to open
const OPENING_STALE_MS = 60 * 1000
const openingStale = (present) => !Number.isFinite(present.openingAt) || S.nowMs - present.openingAt >= OPENING_STALE_MS

// The oldest present, as read fresh, marked opening by this session, in the store, so no other
// session opens it too: one not opening, or with leftOpening only one left opening by a session
// gone. The store can't write only if unchanged, so the mark is read back: of two sessions
// marking it at once, the one whose mark was written last opens it. Answers whether this
// session did.
export async function claimOpening($, { leftOpening = false } = {}) {
  const presents = await savedPresents($)
  const first = presents[0]
  if (!first || (first.opening ? !openingStale(first) : leftOpening)) return false
  const me = await markId($)
  await $.store.set(PRESENTS_KEY, [{ ...first, opening: me, openingAt: S.nowMs }, ...presents.slice(1)])
  S.presents = await savedPresents($)
  return S.presents[0]?.opening === me
}

// The oldest present, as last saved by any session, starts opening
export async function openCommand($) {
  const presents = await savedPresents($)
  if (presents.length === 0) return { text: t('You have no present to open. Each event brings one, once a year.') }
  if (S.opening || (presents[0].opening && !openingStale(presents[0]))) return { text: t('The present is opening already!') }
  if (!(await claimOpening($))) return { text: t('The present is opening already!') }
  S.opening = { start: S.tick }
  S.opened = null
  $.ui.invalidate('ui.render')
  return { text: t('You untie the ribbon...') }
}

// The present shakes for OPEN_TICKS and its lid flies off, then what was inside shows in its
// row for OPENED_TICKS
export function stepOpen($) {
  if (S.opened && S.tick >= S.opened.until) {
    S.opened = null
    $.ui.invalidate('ui.render')
  }
  if (!S.opening || S.tick - S.opening.start < OPEN_TICKS) return
  const [present, ...rest] = S.presents
  S.opening = null
  S.presents = rest
  S.opened = { present, found: null, until: S.tick + OPENED_TICKS }
  unwrap($, present).catch((err) => logOnce($, err))
}

// What's inside: an Egg holding one of its event's mons half the time, or at the event's own
// odds, and else one of its items. With an Egg carried, an uncommon or rare one waits in line
// for it to hatch, and a common one is an item instead.
const EGG_ODDS = 1 / 2
const NO_GIFTS = { items: ['Rare Candy'], eggs: [] }
async function unwrap($, present) {
  const saved = await savedPresents($)
  // Another session marked it since, as one starting while this one opened it does, and
  // that one finds what's inside
  if (saved[0]?.opening !== (await markId($))) {
    S.opened = null
    $.ui.invalidate('ui.render')
    return
  }
  await $.store.set(PRESENTS_KEY, saved.slice(1))
  // A friend's words sent with it, told as it opens and kept in the journal
  if (typeof present.note === 'string' && present.note) {
    toast($, '💌 ' + present.note)
    note($, 'item', t('A note in the Mystery box: {note}', { note: present.note }))
  }
  const { items, eggs: held, eggOdds = EGG_ODDS } = giftsOf(present.event) ?? NO_GIFTS
  // A baby's Egg only once Johto has opened: before, a present of babies' Eggs alone holds an item
  const eggs = eggsFor(held, goldSilver())
  const inside = t('in the {present}', { present: presentName(present) })
  const drawn = eggs.length > 0 && Math.random() < eggOdds
  const dex = drawn ? await $.store.get(DEX_KEY) : null
  const egg = drawn ? giftEgg(eggs, dex && typeof dex === 'object' ? dex : {}, Math.random) : null
  if (egg && (egg.tier !== 'common' || !(await savedEgg($)))) {
    if (S.opened) S.opened.found = t('an Egg')
    await givenEgg($, egg, t('An Egg was {inside}!', { inside, present: presentName(present) }))
    return
  }
  const item = items[Math.floor(Math.random() * items.length)]
  if (S.opened) S.opened.found = t('{an}', { an: withArticle(item), item: itemName(item) })
  await giveItem($, item, inside)
  $.ui.invalidate('ui.render')
}
