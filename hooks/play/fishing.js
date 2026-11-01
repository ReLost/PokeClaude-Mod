// Reeling in: as Claude's tool calls all end with a line out, something bites one time in
// BITE_ODDS, once in FISH_GAP_MS at most, and a wild mon of the place's Water types comes,
// hooked, or of its other wild mons where it has none, unless one came meanwhile.

import { pickWild, shinyRolled } from '../dex.js'
import { isFishing } from '../fishing.js'
import { placeNow, wildOf } from '../routes.js'
import { S } from '../state.js'
import { MON_TYPES } from '../types.js'
import { newWild } from '../wild.js'
import { visitOf } from './spawning.js'

const BITE_ODDS = 1 / 2

export async function reelIn($, random = Math.random) {
  const cast = isFishing()
  S.fishFrom = null
  if (!cast || random() >= BITE_ODDS) return
  const now = await $.clock.now()
  const here = wildOf(placeNow())
  const water = here.filter((key) => MON_TYPES[key].includes('Water'))
  const pick = pickWild(random, water.length > 0 ? water : here)
  if (shinyRolled(pick, await $.store.get('dex'), random)) pick.variant = 'shiny'
  const visit = visitOf(pick)
  if (!visit || S.wild || S.claimedPick) return
  S.lastFishAt = now
  S.wild = { ...newWild(pick, Math.floor(random() * 0x7fffffff)), ...visit, fished: true }
}
