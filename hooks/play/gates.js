// The next gym's gate in play: each new day of the journey counts a day its leader waited, your
// best mon strong enough but what else they ask still to come, and from GATE_WAIT_DAYS on
// Professor Oak says what now comes to you; the count let go once the gate opens, but kept while
// the wait itself holds a gate open, as Morty's in Johto, or brings what it asks, as the SecretPotion,
// till its leader is beaten, whatever your best mon or the Story do meanwhile. Only
// the session moving the journey on counts, so a day counts once, the others reading it.

import { nextGym, wonIn } from '../gyms.js'
import { gateOf, gateOpen } from '../gates.js'
import { GATE_WAIT_DAYS, gateWaitOf } from '../gatewait.js'
import { S } from '../state.js'
import { storyOn } from '../story.js'
import { challengeRegion, topLevel } from './gyms.js'
import { tellKeyItems } from './keynews.js'
import { oakExplains } from './lore.js'
import { FLASH_GIFT_KEY, GATE_WAIT_KEY } from '../storekeys.js'

export async function countGateWait($, day) {
  const gym = nextGym(wonIn(challengeRegion()), challengeRegion())
  const saved = gateWaitOf(await $.store.get(GATE_WAIT_KEY))
  const rushed = Boolean(gym && saved?.gym === gym.key && saved.days >= GATE_WAIT_DAYS)
  const waiting = rushed || (storyOn() && gym && gateOf(gym) && !gateOpen(gym) && topLevel() >= gym.opensAt)
  if (!waiting) {
    if (saved) await $.store.delete(GATE_WAIT_KEY)
    S.gateWait = null
    return
  }
  // Another session counted this day already
  if (saved?.gym === gym.key && saved.day === day) {
    S.gateWait = saved
    return
  }
  const next = { gym: gym.key, days: saved?.gym === gym.key ? saved.days + 1 : 1, day }
  // Erika's gate waited on too long, Professor Oak's own HM Flash is yours for good, saved first
  if (next.days === GATE_WAIT_DAYS && gym.key === 'erika') {
    await $.store.set(FLASH_GIFT_KEY, true)
    S.flashGift = true
  }
  S.gateWait = next
  await $.store.set(GATE_WAIT_KEY, next)
  if (next.days !== GATE_WAIT_DAYS) return
  await oakExplains($, 'gate-rush:' + gym.key)
  // A key item it gives at once, as Professor Oak's HM Flash, is told as it comes
  await tellKeyItems($)
}
