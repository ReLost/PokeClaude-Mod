// Focus, as /pokemon focus sets it for 30, 60, or 120 minutes: no wild mons, fishing, Bugs,
// rival, or Team Rocket, and only the important toasts, until it ends. The store keeps it
// under focus as { until, minutes }, for every session, the minutes kept once it's over so
// the pane's Focus button starts it for as long again, FOCUS_FIRST the first time.

import { S } from './state.js'

export const FOCUS_MINUTES = [30, 60, 120]
export const FOCUS_FIRST = 60
export const focusOn = () => S.nowMs < S.focusUntil
export const focusLeft = () => Math.ceil((S.focusUntil - S.nowMs) / 60000)
export const focusOf = (saved) => ({ until: Number(saved?.until) || 0, minutes: FOCUS_MINUTES.includes(saved?.minutes) ? saved.minutes : 0 })
