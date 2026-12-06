// Reeling in: as Claude's tool calls all end with a line out, something bites as often as the
// rod in hand does, once in FISH_GAP_MS at most, and the rod's own catch comes, or a wild mon
// of the place's Water types, or of its other wild mons where it has none, hooked, unless one
// came meanwhile, your trainer coming over with the rod for it. /pokemon fish, with debug on,
// hooks one now.

import { encounterOf, pickWild, wildWith } from '../dex.js'
import { shinyRoll } from '../research.js'
import { FISH_GAP_MS, isFishing, RODS, rodNow } from '../fishing.js'
import { visitNow, wildOf } from '../routes.js'
import { displayName } from '../names.js'
import { nameOf } from '../records.js'
import { S } from '../state.js'
import { isDown, isTuckedIn, stripTaken } from '../status.js'
import { MON_TYPES } from '../types.js'
import { isAtBuddy, newWild } from '../wild.js'
import { visitOf } from './spawning.js'
import { metPick } from './spawning.js'
import { callTrainerScene } from './trainerwalking.js'
import { markNewKind } from './chaining.js'
import { DEBUG_KEY, DEX_KEY, FISH_AT_KEY } from '../storekeys.js'

export async function reelIn($, random = Math.random) {
  const cast = isFishing()
  S.fishFrom = null
  const rod = rodNow()
  if (!cast || random() >= rod.bite) return
  const now = await $.clock.now()
  // The gap is every session's, so more of them hook no more
  const fishedAt = Number(await $.store.get(FISH_AT_KEY))
  if (fishedAt <= now) S.lastFishAt = Math.max(S.lastFishAt, fishedAt)
  if (now - S.lastFishAt < FISH_GAP_MS || !visitNow()) return
  await hookOn($, rod, now, random)
}

// A mon hooked on the rod at the place you're at, now, unless one came meanwhile, the place has
// none, or neither the mon's strip nor a buddy's row has the room for it: 'hooked', 'taken',
// 'none', or 'no room'
async function hookOn($, rod, now, random) {
  const dex = await $.store.get(DEX_KEY)
  const here = wildWith(wildOf(visitNow()), dex)
  const water = here.filter((key) => MON_TYPES[key].includes('Water'))
  const special = rod.special && random() < rod.special[1] ? encounterOf(rod.special[0]) : null
  if (!special && here.length === 0) return 'none'
  const pick = metPick(special ?? pickWild(random, water.length > 0 ? water : here))
  // The rod's own catch rolls its own, as the Old Rod's Magikarp; a special one, Dratini, never
  if (await shinyRoll($, pick, dex, { random, own: special ? 1 : 0 })) pick.variant = 'shiny'
  markNewKind(pick, dex)
  const visit = visitOf(pick)
  // Jessie and James's motto keeps the strip too
  if (stripTaken() || S.claimedPick) return 'taken'
  if (!visit) return 'no room'
  // The strip taken before the wait on the store, so nothing comes between
  S.lastFishAt = now
  S.wild = { ...newWild(pick, Math.floor(random() * 0x7fffffff)), ...visit, fished: rod.name }
  callTrainerScene('fish', { rod: rod.name })
  await $.store.set(FISH_AT_KEY, now)
  return 'hooked'
}

// /pokemon fish, with debug on: a bite now at the place you're at, on the rod in hand or the one
// named, old, good, or super, no line cast, no odds, and no wait since the last bite; saying why
// nothing bites, and whose row a bite goes to, where no rod comes
const NO_BITE = {
  none: 'Nothing bites here: no wild mons come at this place.',
  taken: 'A wild mon is already here.',
  'no room': "Something bites, but neither the mon's strip nor a buddy's row has the room for it.",
}
export async function fishCommand($, wanted) {
  if ((await $.store.get(DEBUG_KEY)) !== true) return null
  if (S.cozy) return { text: 'Fishing is set aside in Cozy mode.' }
  const rod = wanted ? RODS.find((r) => r.name.toLowerCase() === wanted + ' rod') : rodNow()
  if (!rod) return { text: 'Fish with which rod? old, good, or super.' }
  if (S.rocketMotto) return { text: 'Wait for Team Rocket to finish their motto.' }
  if (S.wild || S.claimedPick) return { text: 'A wild mon is already here.' }
  if (isTuckedIn() || isDown()) return { text: 'Nothing bites while ' + displayName(S.mon) + " can't fight." }
  const hooked = visitNow() ? await hookOn($, rod, await $.clock.now(), Math.random) : 'none'
  if (hooked !== 'hooked') return { text: NO_BITE[hooked] }
  const bite = displayName(S.wild.mon) + ' bites on the ' + rod.name + '!'
  return { text: isAtBuddy(S.wild) ? bite + ' It goes to ' + nameOf(S.wild.buddy) + "'s row, where no rod comes." : bite }
}
