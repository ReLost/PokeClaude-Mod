// The truck by the S.S. Anne's pier at Vermilion Harbor, where the old rumour has Mew hiding:
// once Lt. Surge's badge is won it stands there any day you are, the journey's or a trip's, and
// 🔍 looks under it, as play/errands.js answers. The first look finds a rusty bolt; TRUCK_TURNS
// answered turns on it stands there again, something pink glimmering under it, and the look
// finds Mew. Kept under truck as { looked, from, found }: when it was first looked under, the
// save's answered turns then, and when Mew was found. Cozy mode sets it aside, as it does the
// errands.

import { storyPlaces } from './gates.js'
import { S } from './state.js'

export const TRUCK_PLACE = 'Vermilion Harbor'
const TRUCK_TURNS = 1500

const timeOf = (n) => (Number.isFinite(n) ? n : null)
export const truckOf = (saved) => ({ looked: timeOf(saved?.looked), from: timeOf(saved?.from), found: timeOf(saved?.found) })

// What waits under the truck at a place of today's, or null with no truck there: the bolt at
// the first look, Mew once TRUCK_TURNS answered turns went by since
export function truckHere() {
  const { looked, from, found } = S.truck
  if (S.cozy || !S.gyms.surge || found !== null || !storyPlaces().includes(TRUCK_PLACE)) return null
  if (looked === null) return 'bolt'
  return Number.isFinite(S.truckTurns) && S.truckTurns - (from ?? 0) >= TRUCK_TURNS ? 'mew' : null
}
