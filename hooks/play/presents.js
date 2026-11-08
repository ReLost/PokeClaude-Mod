// The presents events give: wrapped as an event starts, opened with the Open button or
// /pokemon open, what's inside drawn as the lid flies off.

import { isAuto } from '../autopilot.js'
import { giftEgg } from '../egg.js'
import { activeEvent, EVENTS, giftsOf } from '../events.js'
import { MYSTERY, OPEN_TICKS, OPENED_TICKS, presentName, presentsOf } from '../present.js'
import { S } from '../state.js'
import { isOpen } from '../trainerlevel.js'
import { giveItem, withArticle } from './bag.js'
import { logOnce } from './errors.js'
import { foundEgg, savedEgg } from './hatching.js'
import { note } from './journaling.js'
import { tip } from './tips.js'
import { toast } from './toasts.js'
import { itemName, t } from '../i18n.js'

async function savedPresents($) {
  return presentsOf(await $.store.get('presents'))
}

// A present for the event named name, wrapped after any waiting, answering what to say of it;
// a friend's note, given, goes in with it, told as it opens
export async function wrap($, name, note = null) {
  const present = { event: name, ...(note ? { note } : {}) }
  S.presents = [...(await savedPresents($)), present]
  await $.store.set('presents', S.presents)
  $.ui.invalidate('ui.render')
  const came = withArticle(presentName(present))
  return t('{A} came', { A: came[0].toUpperCase() + came.slice(1), present: presentName(present) })
}
export const OPEN_HINT = ' for you! Press Open, or /pokemon open.'

// Each event gives a present once a year, at the first session during it, given as given
// (the event and its year), which waits wrapped until you open it
export async function givePresent($, event, given) {
  // Cozy mode sets presents aside, so the year's waits for another mode while the event lasts
  // A present holds items or an Egg, so it waits for the Bag to open too
  if (S.cozy || !isOpen('bag') || (await $.store.get('eventGift')) === given) return
  await $.store.set('eventGift', given)
  const told = await wrap($, event.name)
  toast($, '🎁 ' + told + (isAuto('open') ? '!' : t(OPEN_HINT)))
  note($, 'item', told)
  tip($, 'present', t('Each event brings a present once a year. What is inside is drawn as you open it.'))
}

// The hidden debug present, /pokemon present [event], wrapped for the event named, its name's
// start enough, or the one on now, else the first of the calendar. It leaves the year's own
// present still due. Null when debug is off, so it reads as an unknown option.
export async function presentCommand($, wanted) {
  if ((await $.store.get('debug')) !== true) return null
  const names = [...EVENTS.map((event) => event.name), 'Birthday', MYSTERY]
  const name = wanted ? names.find((n) => n.toLowerCase().startsWith(wanted.toLowerCase())) : (activeEvent(await $.clock.now())?.name ?? names[0])
  if (!name) return { text: 'Unknown event "' + wanted + '". Pick one of ' + names.join(', ') + '.' }
  return { text: '🎁 ' + (await wrap($, name)) + t(OPEN_HINT) }
}

// The oldest present marked opening by this session, in the store, so no other session opens
// it too. The store can't write only if unchanged, so the mark is read back: of two sessions
// marking it at once, the one whose mark was written last opens it. Answers whether this
// session did.
export async function claimOpening($, presents) {
  await $.store.set('presents', [{ ...presents[0], opening: S.sessionToken }, ...presents.slice(1)])
  S.presents = await savedPresents($)
  return S.presents[0]?.opening === S.sessionToken
}

// The oldest present, as last saved by any session, starts opening
export async function openCommand($) {
  const presents = await savedPresents($)
  if (presents.length === 0) return { text: t('You have no present to open. Each event brings one, once a year.') }
  if (S.opening || presents[0].opening) return { text: t('The present is opening already!') }
  if (!(await claimOpening($, presents))) return { text: t('The present is opening already!') }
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

// What's inside: an Egg holding one of its event's mons half the time while no Egg is
// carried, and else one of its items
const EGG_ODDS = 1 / 2
const NO_GIFTS = { items: ['Rare Candy'], eggs: [] }
async function unwrap($, present) {
  const saved = await savedPresents($)
  // Another session marked it since, as one starting while this one opened it does, and
  // that one finds what's inside
  if (saved[0]?.opening !== S.sessionToken) {
    S.opened = null
    $.ui.invalidate('ui.render')
    return
  }
  await $.store.set('presents', saved.slice(1))
  // A friend's words sent with it, told as it opens and kept in the journal
  if (typeof present.note === 'string' && present.note) {
    toast($, '💌 ' + present.note)
    note($, 'item', t('A note in the Mystery box: {note}', { note: present.note }))
  }
  const { items, eggs } = giftsOf(present.event) ?? NO_GIFTS
  const inside = t('in the {present}', { present: presentName(present) })
  if (eggs.length > 0 && !(await savedEgg($)) && Math.random() < EGG_ODDS) {
    const dex = await $.store.get('dex')
    if (S.opened) S.opened.found = t('an Egg')
    await foundEgg($, giftEgg(eggs, dex && typeof dex === 'object' ? dex : {}, Math.random), t('An Egg was {inside}!', { inside, present: presentName(present) }))
    return
  }
  const item = items[Math.floor(Math.random() * items.length)]
  if (S.opened) S.opened.found = t('{an}', { an: withArticle(item), item: itemName(item) })
  await giveItem($, item, inside)
  $.ui.invalidate('ui.render')
}
