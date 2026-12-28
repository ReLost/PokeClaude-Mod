// The Orange Islands chapter as the rest of play reads it (orange.js tells it): the chapter loaded
// and changed in the store, the island the journey is at, the trial waiting there, and the Orange
// Crew in lines for the Gyms tab and /pokemon gyms. Kept apart from play/orange.js, which steps the
// chapter, so the battles that read it don't import the steps.

import { orangeLeader, ORANGE_CREW } from '../gyms-orange.js'
import { CISSY_SHOTS, crewWon, DANNY_STEPS, orangeOf, sailing, stageDone, trialHolds } from '../orange.js'
import { nameOf } from '../records.js'
import { isFainted } from '../status.js'
import { journeyRegion, realPlaceIndex, ROUTES } from '../routes.js'
import { S } from '../state.js'
import { bySurface } from '../surface.js'
import { t } from '../i18n.js'
import { fullDate } from '../dates.js'
import { ORANGE_KEY } from '../storekeys.js'

// The chapter as last saved by any session
export async function loadOrange($) {
  S.orange = orangeOf(await $.store.get(ORANGE_KEY))
  return S.orange
}
// The chapter changed as change has it, saved, from the store's
export async function changeOrange($, change) {
  const next = change(await loadOrange($))
  await $.store.set(ORANGE_KEY, next)
  S.orange = orangeOf(next)
}

// The island the journey is at today, while sailing, or null
export function islandToday() {
  if (!sailing() || journeyRegion() !== 'kanto') return null
  const place = ROUTES[realPlaceIndex()]
  return place?.orange ? place : null
}

// The leader of the trial on today's island, still to win, or null
export const trialFoe = () => (trialHolds(islandToday()) ? orangeLeader(islandToday().trial) : null)
// How a trial, or Drake's League, is taken on, after a space: its first part while it lasts,
// Luana's buddy while you have none, then its button or command
export const trialHow = (foe) => ' ' + (firstPartWords(foe) ?? takeOnWords(foe))
// The buddy fit to fight beside your mon in Luana's double battle, or null
export const doublePartner = () => S.buddies.find((b) => !isFainted(b.name))?.name ?? null
// What holds a trial's battle back, or null: Cissy's target practice or Danny's climb still to do,
// with how far it has come, or no buddy for Luana's double battle
export function firstPartWords(foe) {
  if (foe.key === 'cissy' && !stageDone('cissy')) return t('Target practice comes first: your best Water mon takes a shot with each answer, {n} of {all} so far.', { n: S.orange.stages.cissy.shots, all: CISSY_SHOTS })
  if (foe.key === 'danny' && !stageDone('danny')) return t("The climb up Navel Island's peak comes first, a step with each answer: {pct}% of the way so far.", { pct: Math.round((100 * S.orange.stages.danny.steps) / DANNY_STEPS) })
  if (foe.double && !doublePartner()) return t(bySurface("Luana's is a double battle: pick a buddy in the Party tab first.", "Luana's is a double battle: /pokemon buddy <mon> picks one first."))
  return null
}
const takeOnWords = (foe) =>
  (foe.trophy ? t(bySurface('The Face Drake button in the Gyms tab takes him on.', '/pokemon gym takes him on.')) : t(bySurface('The Take the trial button in the Gyms tab takes it on.', '/pokemon gym takes it on.')))

// How a trial is taken on, after a space, by your best mon's level and the region of a run of a
// Plateau under way if any: the run first, the level it asks, or its first part or button
export const takeOnWhen = (foe, topLevel, running) =>
  running
    ? ' ' + t('The Indigo Plateau run under way comes first.')
    : topLevel < foe.opensAt
      ? ' ' + t('{leader} takes on a trainer with a mon at Lv. {level} or more.', { leader: foe.leader, level: foe.opensAt })
      : trialHow(foe)

// What makes the trial of the day more than a battle, in a line of its own: Cissy's targets hit,
// the climb done, the sea, the double battle, or Drake's six against six
function trialWay(foe) {
  if (foe.stage === 'targets' && stageDone('cissy')) return ['🎯 ' + t("Target practice: {hits} of {shots} hit. Each hit wears Cissy's mons in the battle.", { hits: S.orange.stages.cissy.hits, shots: CISSY_SHOTS })]
  if (foe.stage === 'climb' && stageDone('danny')) return ['⛰️ ' + t("You're at the top of Navel Island's peak.")]
  if (foe.sea) return ['🌊 ' + t("Rudy's trial is fought out on the water: Electric and Grass mons wear his team faster there, Fire ones slower.")]
  if (foe.double) return ['👥 ' + t('A double battle: your buddy joins every move of your mon.')]
  if (foe.party) return ['⚾ ' + t("Your Party fights by turns, six at most: when one can't fight on, the next steps in. Buddies cheer them on.")]
  return []
}

// What a trial's first part, or the sea, brings your mon, in a word of its own as the battle starts,
// after a space: Cissy's targets hit and how much sooner her mons fall for them, the climb done, or how
// the water treats the mon on show, or nothing for a battle it changes nothing in
export function startWords(foe) {
  const less = Math.round((1 - (foe.hitsTimes?.(S.mon) ?? 1)) * 100)
  if (foe.stage === 'targets') {
    const { hits } = S.orange.stages.cissy
    return ' 🎯 ' + (hits > 0 ? t("{hits} of {shots} targets hit: Cissy's mons fall in {pct}% fewer hits.", { hits, shots: CISSY_SHOTS, pct: less }) : t("No target hit, so Cissy's mons are at full strength."))
  }
  if (foe.stage === 'climb') return ' ⛰️ ' + t("You're at the top of Navel Island's peak.")
  if (!foe.sea || less === 0) return ''
  return ' 🌊 ' + t(less > 0 ? "On the water Rudy's mons fall to {name} in {pct}% fewer hits." : "On the water Rudy's mons take {pct}% more hits from {name}.", { name: nameOf(S.mon), pct: Math.abs(less) })
}

// The Orange Crew as the Gyms tab and /pokemon gyms tell them, by your best mon's level and the
// region of a run of a Plateau under way if any: the trial today and how to take it on, or the
// level it asks, or that the run comes first, or the next one, or the Orange League won, when and
// with whom
export function orangeLines(topLevel, running) {
  const foe = trialFoe()
  const left = ORANGE_CREW.find((leader) => !crewWon(leader.key))
  if (!left) {
    const won = S.orange.crew.drake
    return ['🏆 ' + t('Orange League Champion since {date}, with {name}.', { date: fullDate(new Date(won.at)), name: nameOf(won.mon) })]
  }
  if (foe) {
    const today = foe.trophy ? t("{leader} waits for you at the Orange League on {place} today.", { leader: foe.leader, place: foe.island }) : t('{leader} waits on {place} for your trial today.', { leader: foe.leader, place: foe.island })
    return [(foe.trophy ? '🏆 ' : '🏝️ ') + today + takeOnWhen(foe, topLevel, running), ...trialWay(foe)]
  }
  return ['🏝️ ' + t(left.trophy ? 'Next: the Orange League, {leader} on {place}.' : 'Next: {leader} on {place}.', { leader: left.trophy && !S.orange.arrived.includes(left.island) ? '???' : left.leader, place: left.island })]
}
