// Days away and back: a session starting after AWAY_DAYS with nothing of yours open is met the
// warmer for it. The mon hops and a heart stands over it for a moment, and Professor Oak says
// how long it was and what ripened meanwhile. Told once a day, by one session, from the mark
// the last session left under seenAt, read before this one writes its own. Cozy mode has it too.

import { focusOn } from '../focus.js'
import { gardenOf, isRipe } from '../garden.js'
import { dayKey } from '../journal.js'
import { markActive } from '../status.js'
import { S } from '../state.js'
import { oakTells } from './guide.js'
import { claimed } from './saving.js'
import { AWAY_CLAIM_KEY, AWAY_TOLD_KEY, GARDEN_KEY, SEEN_AT_KEY } from '../storekeys.js'

// The days away that make a return worth saying anything about: a weekend and a day off are
// not an absence, a week of them is
export const AWAY_DAYS = 3
const DAY_MS = 24 * 60 * 60 * 1000
export const AWAY_NEWS = 'away:'
// How long the mon keeps its heart up as you come back
const GLAD_TICKS = 300

// The whole days between the mark the last session left and now, or 0 with no mark or a mark
// in the future, as a clock set back may leave
export const awayDays = (seen, now) => (typeof seen === 'number' && now > seen ? Math.floor((now - seen) / DAY_MS) : 0)

// As the save loads: how long nobody was here, and a word for it. A session opened inside a
// focus is left in peace; nothing is written down, so the next one that day says it instead.
export async function welcomeBack($) {
  if (S.choosing || focusOn() || !S.stats[S.mon]) return
  const days = awayDays(await $.store.get(SEEN_AT_KEY), S.nowMs)
  if (days < AWAY_DAYS) return
  const today = dayKey(S.nowMs)
  // Once a day: two sessions opened together say it once, and a day of starts says it once
  if ((await $.store.get(AWAY_TOLD_KEY)) === today || !(await claimed($, AWAY_CLAIM_KEY))) return
  await $.store.set(AWAY_TOLD_KEY, today)
  gladToSeeYou()
  const ripe = gardenOf(await $.store.get(GARDEN_KEY)).plots.filter(isRipe).length
  await oakTells($, AWAY_NEWS + days + ':' + ripe)
}

// The mon's own greeting: a hop, and a heart over it for a moment, as it gets one for a team
// mon dropping by
function gladToSeeYou() {
  S.hopStart = S.tick
  S.gladUntil = S.tick + GLAD_TICKS
  markActive()
}
