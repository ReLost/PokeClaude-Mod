import { test, expect } from '../tests/kit.ts'
import { clickSpot } from '../tests/helpers.ts'
import { mount, startedWith, STATS, textOf } from '../tests/desktop.ts'
import { S } from './state.js'
import { randomLook } from './trainer-art.js'
import { ask, asked, drop, yesCounts } from './play/asks.js'

const FULL = { value: 90, at: 0 }
// An engine at a time, its toasts kept
const at = (now: number, toasts: string[] = []) => ({ clock: { now: async () => now }, ui: { toast: (text: string) => void toasts.push(text) } })

test("a tab's question stands for what it asks of, one at a time a tab, till taken back or its five minutes are up", () => {
  Object.assign(S, { asks: {}, nowMs: 1000 })
  ask('box', 'release', 1000, 'dratini')
  expect(asked('box', 'release')).toBe('dratini')
  expect(asked('box', 'trade')).toBeNull()
  // Another question in the tab takes the place of the first
  ask('box', 'trade', 1000, 'abra')
  expect(asked('box', 'release')).toBeNull()
  expect(asked('box', 'trade')).toBe('abra')
  // Taken back only by its own kind, or by any
  drop('box', 'release')
  expect(asked('box', 'trade')).toBe('abra')
  drop('box')
  expect(asked('box', 'trade')).toBeNull()
  // Five minutes for most, half a minute for a Restore
  ask('box', 'release', 1000, 'dratini')
  ask('settings', 'restore', 1000, 'recent-0-5')
  S.nowMs = 1000 + 30 * 1000 + 1
  expect(asked('settings', 'restore')).toBeNull()
  expect(asked('box', 'release')).toBe('dratini')
  S.nowMs = 1000 + 5 * 60 * 1000 + 1
  expect(asked('box', 'release')).toBeNull()
  S.asks = {}
})

test("a Yes counts once, for the question standing, never in the second after it, and one too late takes it back and says so", async () => {
  Object.assign(S, { asks: {}, nowMs: 1000 })
  ask('box', 'release', 1000, 'dratini')
  // The second click of a double one leaves the question standing
  expect(await yesCounts(at(1500), 'box', 'release', 'dratini')).toBe(false)
  expect(await yesCounts(at(2000), 'box', 'release', 'abra')).toBe(false)
  expect(await yesCounts(at(2000), 'box', 'trade', 'dratini')).toBe(false)
  // Two presses at once count as one
  const both = await Promise.all([yesCounts(at(2000), 'box', 'release', 'dratini'), yesCounts(at(2000), 'box', 'release', 'dratini')])
  expect(both).toEqual([true, false])
  expect(S.asks).toEqual({})
  // Left out, what it asks of is whatever the question names
  ask('settings', 'nuzlocke', 1000, 'Spoon')
  expect(await yesCounts(at(2000), 'settings', 'nuzlocke')).toBe(true)
  const toasts: string[] = []
  ask('box', 'release', 1000, 'dratini')
  expect(await yesCounts(at(1000 + 5 * 60 * 1000 + 1, toasts), 'box', 'release', 'dratini')).toBe(false)
  expect(toasts).toEqual(['That was asked a while ago. Press it again to be sure.'])
  expect(S.asks).toEqual({})
})

test("the Box's question leaves a Yes in the second after it releasing nothing, and one five minutes on says so and takes it back", async ($, on) => {
  const stats = { ...structuredClone(STATS), dratini: { xp: 15 ** 3, caught: true, food: FULL, happiness: FULL } }
  const { saved, clock, toasts } = await startedWith($, on, { stats })
  const view = await mount($, 'box', 'Box')
  await clickSpot(view, 'box-pick-dratini')
  await view.press({ key: 'box-release-dratini', in: 'box-trade' })
  await clock.advance(100)
  await view.press({ key: 'box-releaseyes-dratini', in: 'box-release-ask' })
  expect(saved.stats.dratini).toBeDefined()
  await clock.advance(1000)
  expect(textOf(await view.drawn())).toContain('Release Dratini?')
  await clock.advance(5 * 60 * 1000)
  await view.press({ key: 'box-releaseyes-dratini', in: 'box-release-ask' })
  expect(saved.stats.dratini).toBeDefined()
  expect(toasts.at(-1)).toBe('That was asked a while ago. Press it again to be sure.')
  await clock.advance(100)
  expect(textOf(await view.drawn())).not.toContain('Release Dratini?')
})

test("a question asked in a tab is gone once the tab closes", async ($, on) => {
  const look = randomLook(() => 0.5)
  const { closed } = await startedWith($, on, { lookPresets: [look], trainerLook: look })
  let tab = await mount($, 'look', 'Your Trainer', 110)
  const forget = JSON.stringify(await tab.drawn()).match(/look-ask-0-[a-z0-9]+/)[0]
  await tab.press({ key: forget, in: 'look-preset-0' })
  expect(textOf(await tab.drawn())).toContain('It cannot be put back.')
  await tab.press({ key: 'look-done', in: 'look-actions' })
  expect(closed).toContain('look')
  await tab.unmount()
  tab = await mount($, 'look', 'Your Trainer', 110)
  expect(textOf(await tab.drawn())).toContain('PRESETS  1 / 6 kept')
  expect(textOf(await tab.drawn())).not.toContain('It cannot be put back.')
})
