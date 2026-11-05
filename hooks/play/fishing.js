// Reeling in: as Claude's tool calls all end with a line out, something bites as often as the
// rod in hand does, once in FISH_GAP_MS at most, and the rod's own catch comes, or a wild mon
// of the place's Water types, or of its other wild mons where it has none, hooked, unless one
// came meanwhile.

import { encounterOf, pickWild, SHINY_ODDS, shinyRolled, wildWith } from '../dex.js'
import { FISH_GAP_MS, isFishing, rodNow } from '../fishing.js'
import { visitNow, wildOf } from '../routes.js'
import { S } from '../state.js'
import { MON_TYPES } from '../types.js'
import { newWild } from '../wild.js'
import { visitOf } from './spawning.js'
import { metPick } from './spawning.js'

export async function reelIn($, random = Math.random) {
  const cast = isFishing()
  S.fishFrom = null
  const rod = rodNow()
  if (!cast || random() >= rod.bite) return
  const now = await $.clock.now()
  // The gap is every session's, so more of them hook no more
  const fishedAt = Number(await $.store.get('fishAt'))
  if (fishedAt <= now) S.lastFishAt = Math.max(S.lastFishAt, fishedAt)
  if (now - S.lastFishAt < FISH_GAP_MS || !visitNow()) return
  const dex = await $.store.get('dex')
  const here = wildWith(wildOf(visitNow()), dex)
  const water = here.filter((key) => MON_TYPES[key].includes('Water'))
  const special = rod.special && random() < rod.special[1] ? { ...encounterOf(rod.special[0]), variant: random() < SHINY_ODDS ? 'shiny' : 'default' } : null
  const pick = metPick(special ?? pickWild(random, water.length > 0 ? water : here))
  if (shinyRolled(pick, dex, random)) pick.variant = 'shiny'
  const visit = visitOf(pick)
  if (!visit || S.wild || S.claimedPick) return
  S.lastFishAt = now
  await $.store.set('fishAt', now)
  S.wild = { ...newWild(pick, Math.floor(random() * 0x7fffffff)), ...visit, fished: rod.name }
}
