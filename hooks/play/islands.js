// The Orange Islands chapter as the rest of play reads it (orange.js tells it): the chapter loaded
// and changed in the store, the island the journey is at, the trial waiting there, and the Orange
// Crew in lines for the Gyms tab and /pokemon gyms. Kept apart from play/orange.js, which steps the
// chapter, so the battles that read it don't import the steps.

import { orangeLeader, ORANGE_CREW } from '../gyms-orange.js'
import { crewWon, orangeOf, sailing, trialHolds } from '../orange.js'
import { nameOf } from '../records.js'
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
// How a trial, or Drake's League, is taken on, after a space
export const trialHow = (foe) =>
  ' ' + (foe.trophy ? t(bySurface('The Face Drake button in the Gyms tab takes him on.', '/pokemon gym takes him on.')) : t(bySurface('The Take the trial button in the Gyms tab takes it on.', '/pokemon gym takes it on.')))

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
    const how = running
      ? ' ' + t('The Indigo Plateau run under way comes first.')
      : topLevel < foe.opensAt
        ? ' ' + t('{leader} takes on a trainer with a mon at Lv. {level} or more.', { leader: foe.leader, level: foe.opensAt })
        : trialHow(foe)
    return [(foe.trophy ? '🏆 ' : '🏝️ ') + today + how]
  }
  return ['🏝️ ' + t(left.trophy ? 'Next: the Orange League, {leader} on {place}.' : 'Next: {leader} on {place}.', { leader: left.trophy && !S.orange.arrived.includes(left.island) ? '???' : left.leader, place: left.island })]
}
