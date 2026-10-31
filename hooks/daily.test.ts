import { test, expect } from '../tests/kit.ts'
import { inBattle, startedWith } from '../tests/helpers.ts'
import { dailyLine, dailyPick, monOfDay } from './daily.js'
import { WILD } from './dex.js'
import { displayName } from './names.js'

const DAY = new Date(2026, 9, 31, 9).getTime()
const LATER = new Date(2026, 9, 31, 22).getTime()
const YESTERDAY = DAY - 24 * 3600 * 1000

test('the mon of the day is one wild species, the same all day, that stays the day\'s once caught and moves on the day after', () => {
  const key = monOfDay({}, DAY)
  expect(WILD).toContain(key)
  expect(monOfDay({}, LATER)).toBe(key)
  expect(monOfDay({ [key]: { seen: DAY, caught: DAY } }, LATER)).toBe(key)
  expect(dailyLine({ [key]: { seen: DAY, caught: DAY } }, LATER)).toBe('🌟 Mon of the day: ' + displayName(key) + ', caught ✓')
  expect(monOfDay({ [key]: { seen: YESTERDAY, caught: YESTERDAY } }, DAY)).not.toBe(key)
  const all = Object.fromEntries(WILD.map((k) => [k, { seen: YESTERDAY, caught: YESTERDAY }]))
  expect(monOfDay(all, DAY)).toBeNull()
  expect(dailyLine(all, DAY)).toBeNull()
})

test('the mon of the day takes one encounter in eight, until it is caught', () => {
  const key = monOfDay({}, DAY)
  expect(dailyPick({}, DAY, () => 0.1)).toMatchObject({ mon: key, key, daily: true })
  expect(dailyPick({}, DAY, () => 0.2)).toBeNull()
  expect(dailyPick({ [key]: { seen: DAY, caught: DAY } }, DAY, () => 0)).toBeNull()
})

test('/pokemon dex tells the mon of the day', async ($, on) => {
  await startedWith($, on, { dex: {} }, DAY)
  const text = (await $.command.run({ command: 'pokemon', args: 'dex' })).text
  expect(text).toContain('🌟 Mon of the day: ' + displayName(monOfDay({}, DAY)) + ', turning up more often today.')
})

test('the mon of the day says so as it comes, and its catch goes in the journal', async ($, on) => {
  const key = monOfDay({}, 0)
  const saved: Record<string, any> = { autoCatch: true, dex: {}, journal: [] }
  const { clock, toasts } = await inBattle($, on, saved, key)
  expect(toasts.find((t) => t.includes('appeared!'))).toMatch(/^A wild .+ appeared! 🌟 The mon of the day!$/)
  for (let k = 0; k < 10 && !saved.dex[key]?.caught; k++) {
    await $.tool.call({ tool: 'Read', file_path: '/work/a.ts' })
    await clock.advance(9000)
  }
  expect(saved.journal.some((e) => e.text === '🌟 Caught the mon of the day: ' + displayName(key))).toBe(true)
})
