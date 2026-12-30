// The shiny chain in play, as chain.js has it: moved on by each wild catch, broken by one of its
// species getting away, each read and written in the store so every session shares it, and the
// chain's species picked for an encounter at its share. Its counts of CHAIN_TOLD say how much
// more often its shinies come, and a chain of CHAIN_HOLD or more that breaks says so.

import { CHAIN_HOLD, CHAIN_TOLD, chainAfterCatch, chainHolds, chainOf, chainRolls, chainShare } from '../chain.js'
import { dexKey, encounterOf, isCaught, wildForm, wildWith } from '../dex.js'
import { hasKey } from '../keyitems.js'
import { anyWild, placeWild, visitNow } from '../routes.js'
import { errandWantsCatch } from '../errands.js'
import { pinkAt } from '../orange.js'
import { ownsKind } from '../records.js'
import { MON_TYPES } from '../types.js'
import { SPRITES } from '../frames.js'
import { displayName } from '../names.js'
import { S } from '../state.js'
import { note } from './journaling.js'
import { toast } from './toasts.js'
import { t } from '../i18n.js'
import { hasPerk, researchFrom } from '../research.js'
import { CATCH_CHAIN_KEY, RESEARCH_KEY } from '../storekeys.js'

const keyOf = (wild) => wild.key ?? dexKey(wild.mon)

export async function loadChain($) {
  const chain = chainOf(await $.store.get(CATCH_CHAIN_KEY))
  // Another session's catch moved it on: the Today strip counts it again
  if (JSON.stringify(chain) !== JSON.stringify(S.catchChain)) $.ui.invalidate('ui.render')
  S.catchChain = chain
}

// A plain wild mon, as auto catch leaves be for a chain: a kind in your box, as spawning.js marks
// it, that no quest of the day (while on) or running errand wants, and not a shiny, a legend, the mon of the day, an
// event's or the full moon's, a Bug a failed command called, a Ditto in disguise, one of the
// story's or a reason's, your own come back, one fished on purpose, an Unown Professor Elm's line
// called, a courier's scouted mon, or one of a letter still to catch
const SPARED = ['daily', 'story', 'runaway', 'fished', 'event', 'moon', 'bug', 'ditto', 'newKind', 'called', 'scouted']
const questWants = (wild) =>
  (S.questsOn && !S.cozy ? (S.quests?.list ?? []) : []).some((q) => q.done < q.goal && (q.kind === 'catch' || (q.kind === 'catchType' && MON_TYPES[keyOf(wild)]?.includes(q.type)))) ||
  (!S.cozy && errandWantsCatch(S.errands, wild.mon))
// A kind not caught yet, or not in the box now, in either form, let go or lost: auto catch's
// hold for a chain leaves it to be caught, and it stays longer. Marked wherever a wild comes.
export function markNewKind(pick, dex) {
  const owned = ownsKind(pick.key) || ownsKind(wildForm(pick.key, () => 0))
  if (!isCaught(dex?.[pick.key]) || !owned) pick.newKind = true
  return pick
}
// A chain only of a kind that comes wild, so it can always grow or end: none of an event's or
// a reason's alone, as Porygon, Lapras, or Delibird, which would hold auto catch back for good
const chainable = (key) => anyWild().includes(key)
export const plainWild = (wild) => wild.variant === 'default' && wild.tier !== 'legendary' && !SPARED.some((mark) => wild[mark]) && !(wild.letter && !S.unown.caught[wild.letter]) && !questWants(wild)

// A wild mon caught moves the chain on, or starts one; one of another species that isn't plain,
// as auto catch still catches, or of a kind that never comes wild, leaves the chain as it is
export async function chainCaught($, caught, plain = plainWild(caught)) {
  const before = chainOf(await $.store.get(CATCH_CHAIN_KEY))
  if (!chainable(keyOf(caught)) || (before && before.key !== keyOf(caught) && !plain)) return
  const chain = chainAfterCatch(before, keyOf(caught), hasPerk(researchFrom(await $.store.get(RESEARCH_KEY)), 'chain') ? 2 : 1)
  await $.store.set(CATCH_CHAIN_KEY, chain)
  S.catchChain = chain
  $.ui.invalidate('ui.render')
  if (before && before.key !== chain.key) toldBroken($, before)
  // A count it passed told, as one growing two a catch may step over it
  const was = before?.key === chain.key ? before.n : 0
  if (!CHAIN_TOLD.some((at) => was < at && chain.n >= at)) return
  const words = t('🔗 A chain of {n} {name}! Its shinies now come {times}× as often.', { n: chain.n, name: displayName(chain.key), times: 1 + chainRolls(chain, chain.key) })
  toast($, words)
  note($, 'catch', words, chain.key)
}

// A wild mon of the chain's species getting away ends the chain; a Ditto in its shape, a ghost,
// your own come back, or a protected pink one isn't one
export async function chainFled($, wild) {
  if (wild.ditto || wild.ghost || wild.spirit || wild.runaway || wild.pink) return
  const before = chainOf(await $.store.get(CATCH_CHAIN_KEY))
  if (!before || before.key !== keyOf(wild)) return
  await $.store.delete(CATCH_CHAIN_KEY)
  S.catchChain = null
  $.ui.invalidate('ui.render')
  toldBroken($, before)
}

function toldBroken($, chain) {
  if (chain.n >= CHAIN_HOLD) toast($, t('🔗 The chain of {n} {name} broke.', { n: chain.n, name: displayName(chain.key) }))
}

// Whether auto catch leaves this wild mon be for the chain: a plain one of another species
export const chainHoldsWild = (wild) => plainWild(wild) && chainable(S.catchChain?.key) && chainHolds(S.catchChain, keyOf(wild))

// The chain's species for an encounter, at its share, while it comes wild here, its female
// form as often as the pool has it
// Only where it lives, the place the day's wild mons come from, or anywhere it comes wild in Cozy
// mode, which has no journey; a Repel turning it away half the time as it does any kind caught
export function chainPick(dex, random) {
  const chain = S.catchChain
  if (!chain || random() >= chainShare(chain)) return null
  const place = visitNow()
  // Pinkan Island's can't be caught, so the chain waits there
  if (pinkAt(place)) return null
  const pool = place ? placeWild(place, dex) : wildWith(anyWild(), dex)
  if (!SPRITES[chain.key] || !pool.includes(chain.key)) return null
  if (hasKey('repel') && random() < 1 / 2) return null
  return encounterOf(wildForm(chain.key, random))
}
