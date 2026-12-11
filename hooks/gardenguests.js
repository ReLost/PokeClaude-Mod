// The garden's wild visitors: now and then a wild mon comes to a plot in flower or ripe for a few
// minutes, of the kinds the season and the hour bring, Johto's once you set off for it; the same
// in every session, as the quarter of an hour picks it. And the Spearow that snatches a berry from
// a ripe plot now and then as it's picked, less often with Mom's scarecrow standing.

import { seasonOf } from './weather.js'

// Each visitor: its kind, the seasons it comes in, by day, by night, or either, whether it hovers
// over the plants rather than standing by them, and whether it waits for Johto
const ALL_YEAR = ['spring', 'summer', 'autumn', 'winter']
export const GARDEN_GUESTS = [
  { mon: 'caterpie', seasons: ['spring', 'summer'], hours: 'day' },
  { mon: 'butterfree', seasons: ['spring', 'summer'], hours: 'day', flies: true },
  { mon: 'bellsprout', seasons: ['spring', 'summer'], hours: 'day' },
  { mon: 'oddish', seasons: ['spring', 'summer', 'autumn'], hours: 'night' },
  { mon: 'venonat', seasons: ['summer', 'autumn'], hours: 'night' },
  { mon: 'paras', seasons: ['autumn'], hours: 'any' },
  { mon: 'pidgey', seasons: ALL_YEAR, hours: 'day', flies: true },
  { mon: 'hoppip', seasons: ['spring', 'summer'], hours: 'day', flies: true, johto: true },
  { mon: 'ledyba', seasons: ['spring', 'summer'], hours: 'day', flies: true, johto: true },
  { mon: 'sunkern', seasons: ['summer'], hours: 'day', johto: true },
  { mon: 'yanma', seasons: ['summer'], hours: 'day', flies: true, johto: true },
  { mon: 'spinarak', seasons: ['summer', 'autumn'], hours: 'night', johto: true },
  { mon: 'pineco', seasons: ['autumn', 'winter'], hours: 'any', johto: true },
  { mon: 'swinub', seasons: ['winter'], hours: 'any', johto: true },
  { mon: 'sneasel', seasons: ['winter'], hours: 'night', johto: true },
]

// A visitor comes in about one quarter of an hour in GUEST_EVERY, staying its first GUEST_STAY_MS; by
// night from 20:00 to 6:00
export const GUEST_SLOT_MS = 15 * 60 * 1000
export const GUEST_STAY_MS = 6 * 60 * 1000
const GUEST_EVERY = 3
const GUEST_SEED = 7121
const isNight = (hour) => hour < 6 || hour >= 20

// The visitor at a time, of the kinds may lets come, or null: none this quarter of an hour, or
// gone again
export function guestAt(ms, may = () => true) {
  const slot = Math.floor(ms / GUEST_SLOT_MS)
  if (ms - slot * GUEST_SLOT_MS >= GUEST_STAY_MS) return null
  // The quarter's bits mixed, so the kinds come in no set turn
  const roll = Math.floor(mixed(slot + GUEST_SEED) * 2 ** 32)
  if (roll % GUEST_EVERY !== 0) return null
  const season = seasonOf(ms)
  const night = isNight(new Date(ms).getHours())
  const kinds = GARDEN_GUESTS.filter((guest) => guest.seasons.includes(season) && (guest.hours === 'any' || (guest.hours === 'night') === night) && may(guest))
  return kinds.length > 0 ? kinds[Math.floor(roll / GUEST_EVERY) % kinds.length] : null
}
// The quarter of an hour a visitor came in, which tells one visit from the next
export const guestSlot = (ms) => Math.floor(ms / GUEST_SLOT_MS)

// The visitor that follows you once a day, as gardenWork keeps it: { day, mon, came }, the day's
// first visitor and whether it came to you yet; one of another day, or unsound, none
export const guestOf = (saved) =>
  saved && typeof saved === 'object' && typeof saved.day === 'string' && GARDEN_GUESTS.some((guest) => guest.mon === saved.mon) ? { day: saved.day, mon: saved.mon, came: saved.came === true } : null
export const followerOf = (guest, day) => (guest && guest.day === day && !guest.came ? guest.mon : null)

// Whether a Spearow snatches a berry from a ripe plot as it's picked, roll a number from 0 to 1
const SPEAROW_ODDS = 1 / 12
const SCARECROW_ODDS = 1 / 36
export const spearowSnatches = (roll, scarecrow) => roll < (scarecrow ? SCARECROW_ODDS : SPEAROW_ODDS)
// The roll for a plot picked at a time, the same for its minute in every session: the minute and
// the plot's bits mixed, so neither the plots of one minute nor the minutes after it roll alike
const SPEAROW_SEED = 4057
const PLOTS_EACH = 8
const mixed = (n) => {
  const once = Math.imul(n ^ (n >>> 16), 0x45d9f3b)
  const twice = Math.imul(once ^ (once >>> 16), 0x45d9f3b)
  return ((twice ^ (twice >>> 16)) >>> 0) / 2 ** 32
}
export const spearowRoll = (ms, plot) => mixed(Math.floor(ms / 60000) * PLOTS_EACH + plot + SPEAROW_SEED)
