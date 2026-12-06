// The birds' ways away from their places, each a moment of the day's work: rain may bring Zapdos,
// a heat wave Moltres, and a focus session run to its end Articuno. Each rolls once a day across
// the sessions, the day kept under its key and claimed, so two sessions reaching it together
// roll once. A bird won waits under birdsDue for the first check for a wild mon that can show
// it, in whichever session is at work, as the moment itself may pass with no check. Cozy mode,
// which sets the legends aside, rolls none, and a bird due waits for it to end.

import { BIRDS } from '../dex.js'
import { FOCUS_LEGEND_ODDS, HEAT_LEGEND_ODDS, RAIN_LEGEND_ODDS } from '../events.js'
import { dayKey } from '../journal.js'
import { S } from '../state.js'
import { startHeat } from '../weather.js'
import { claimed } from './saving.js'
import { BIRDS_DUE_KEY, BIRD_CLAIM_KEY, FOCUS_DAY_KEY, HEAT_DAY_KEY, RAIN_DAY_KEY } from '../storekeys.js'

// Whether today's roll under key is this session's, it the first to come today
export async function onceADay($, key) {
  const day = dayKey(S.nowMs)
  if ((await $.store.get(key)) === day) return false
  // Held, read again, as another session may have had today's meanwhile
  if (!(await claimed($, key + 'Claim')) || (await $.store.get(key)) === day) return false
  await $.store.set(key, day)
  return true
}

// The birds waiting to come, as saved, and the list saved anew
export const birdsOf = (saved) => (Array.isArray(saved) ? saved.filter((mon) => BIRDS.includes(mon)) : [])
export async function keepBirdsDue($, due) {
  S.birdsDue = due
  await $.store.set(BIRDS_DUE_KEY, due)
}
async function birdDue($, mon) {
  const due = birdsOf(await $.store.get(BIRDS_DUE_KEY))
  if (!due.includes(mon)) await keepBirdsDue($, [...due, mon])
}

// A due bird taken to show, by one session alone: still due, and this session's claim
export async function takeBird($, mon) {
  if (!birdsOf(await $.store.get(BIRDS_DUE_KEY)).includes(mon) || !(await claimed($, BIRD_CLAIM_KEY))) return false
  // Another session that claimed it a moment sooner has taken it from what's due by now
  if (!birdsOf(await $.store.get(BIRDS_DUE_KEY)).includes(mon)) return false
  await keepBirdsDue($, birdsOf(await $.store.get(BIRDS_DUE_KEY)).filter((due) => due !== mon))
  return true
}

// The day's first rain rolls whether it brings Zapdos
export async function rainBegan($, random = Math.random) {
  if (S.cozy) return
  if ((await onceADay($, RAIN_DAY_KEY)) && random() < 1 / RAIN_LEGEND_ODDS) await birdDue($, 'zapdos')
}

// A heat wave, once a day and with the weather on: whether one began, and whether it brings
// Moltres, rolled as it does
export async function heatUp($, random = Math.random) {
  if (!S.weatherOn || !(await onceADay($, HEAT_DAY_KEY))) return false
  startHeat()
  if (!S.cozy && random() < 1 / HEAT_LEGEND_ODDS) await birdDue($, 'moltres')
  return true
}

// The day's first focus session of FOCUS_LEGEND_MINUTES or more run to its end may bring Articuno
const FOCUS_LEGEND_MINUTES = 60
export async function focusEnded($, focus, random = Math.random) {
  if (S.cozy || focus.minutes < FOCUS_LEGEND_MINUTES) return
  if ((await onceADay($, FOCUS_DAY_KEY)) && random() < 1 / FOCUS_LEGEND_ODDS) await birdDue($, 'articuno')
}
