// Mom's card binder, sent once a Kadabra is in your Pokédex: one page, Abra's line, a pocket for
// each, the Kadabra pocket empty, its card withdrawn long ago, till Mom finds one and sends it
// CARD_DAYS after. Kept under kadabraBinder as { sent, card, told }: when the binder and the card
// came, and whether Mom has spoken of the card on a call since. Cozy mode sets it aside, as it does
// the room.

import { isCaught } from './dex.js'
import { t } from './i18n.js'

export const CARD_DAYS = 20
const DAY_MS = 24 * 60 * 60 * 1000

const timeOf = (n) => (Number.isFinite(n) ? n : null)
export const binderOf = (saved) => ({ sent: timeOf(saved?.sent), card: timeOf(saved?.card), told: saved?.told === true })

// What comes now, with a Kadabra caught or not: the binder, the card CARD_DAYS after it, or null;
// 'redate' for a binder dated over a day ahead, as a clock once set wrong leaves, its days counted
// from now instead
export function binderDue(binder, kadabra, now) {
  if (!kadabra) return null
  if (binder.sent === null) return 'binder'
  if (binder.card !== null) return null
  if (binder.sent > now + DAY_MS) return 'redate'
  return now - binder.sent >= CARD_DAYS * DAY_MS ? 'card' : null
}

// The card come and Mom not yet asked whether it reached you
export const cardNews = (binder) => binder.card !== null && !binder.told

// The page: Abra's and Alakazam's pockets filled once caught, Kadabra's once its card came
export const binderPage = (binder, dex) => [
  isCaught(dex?.abra) ? '✓ Abra' : '· ' + t('Abra: an empty pocket'),
  binder.card !== null ? '✓ ' + t('Kadabra: the card Mom found') : '· ' + t('Kadabra: an empty pocket, its card withdrawn long ago'),
  isCaught(dex?.alakazam) ? '✓ Alakazam' : '· ' + t('Alakazam: an empty pocket'),
]
