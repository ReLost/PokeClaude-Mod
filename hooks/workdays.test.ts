import { test, expect } from '../tests/kit.ts'
import { working } from '../tests/helpers.ts'
import { cardHtml } from './card.js'
import { followsOn, rewardAt, runOn, withWorkday } from './workdays.js'

// 2026-10-30 is a Friday, 10-31 and 11-01 the weekend
test('a weekday follows the last day worked, a weekend in between taken off or not', () => {
  expect(followsOn('2026-10-29', '2026-10-30')).toBe(true)
  expect(followsOn('2026-10-30', '2026-11-02')).toBe(true)
  expect(followsOn('2026-10-30', '2026-10-31')).toBe(true)
  expect(followsOn('2026-10-28', '2026-10-30')).toBe(false)
  expect(followsOn('2026-10-30', '2026-11-03')).toBe(false)
  expect(followsOn('2026-10-30', '2026-10-30')).toBe(false)
})

test('a streak grows a day at a time, starts over after a weekday off, and keeps its best', () => {
  let streak = null
  for (const day of ['2026-10-29', '2026-10-30', '2026-11-02', '2026-11-02']) streak = withWorkday(streak, day)
  expect(streak).toEqual({ run: 3, best: 3, last: '2026-11-02' })
  expect(runOn(streak, '2026-11-03')).toBe(3)
  expect(runOn(streak, '2026-11-04')).toBe(0)
  expect(withWorkday(streak, '2026-11-04')).toEqual({ run: 1, best: 3, last: '2026-11-04' })
  expect([5, 10, 20, 40, 100, 6].map(rewardAt)).toEqual(['Lucky Egg', 'Soothe Bell', 'Rare Candy', 'Link Cable', 'shiny Egg', null])
})

test('the fifth day of work in a row brings a Lucky Egg, once, with the first answered turn', async ($, hooks) => {
  hooks('turn.complete', () => ({ text: '' }))
  // The tests' clock starts on Thursday, Jan 1, 1970, the day after the run's last
  const saved: Record<string, any> = { streak: { run: 4, best: 4, last: '1969-12-31' } }
  const { toasts } = await working($, hooks, saved)
  const answer = () => $.turn.complete({ turnId: 't', answer: 'ok', durationMs: 1000, isAborted: false, reason: 'answer' })
  await answer()
  expect(saved.streak).toEqual({ run: 5, best: 5, last: '1970-01-01' })
  expect(saved.bag).toEqual({ 'Lucky Egg': 1 })
  expect(toasts).toContain('You found a Lucky Egg for 5 days of work in a row! /pokemon bag holds it.')
  await answer()
  expect(saved.bag).toEqual({ 'Lucky Egg': 1 })
})

test('a hundred days in a row make the next Egg found shiny', async ($, hooks) => {
  hooks('turn.complete', () => ({ text: '' }))
  // The turn after this one finds an Egg
  const saved: Record<string, any> = { streak: { run: 99, best: 99, last: '1969-12-31' }, eggTurns: 38 }
  const { toasts } = await working($, hooks, saved)
  const answer = () => $.turn.complete({ turnId: 't', answer: 'ok', durationMs: 1000, isAborted: false, reason: 'answer' })
  await answer()
  expect(toasts).toContain('🔥 100 days of work in a row! The next Egg you find will be shiny.')
  expect(saved.shinyEggDue).toBe(true)
  await answer()
  expect(saved.egg?.variant).toBe('shiny')
  expect(saved.shinyEggDue).toBeUndefined()
})

test('the Trainer Card tells the run as it stands, and the best', () => {
  const at = new Date(2026, 10, 4, 12).getTime()
  const html = cardHtml({ streak: { run: 3, best: 7, last: '2026-11-03' } }, at)
  expect(html).toContain('<dt>Work streak</dt><dd>3 days, best 7 · a weekend off never breaks it</dd>')
  expect(cardHtml({ streak: { run: 3, best: 7, last: '2026-10-30' } }, at)).toContain('<dd>0 days, best 7 · a weekend off never breaks it</dd>')
  expect(cardHtml({}, at)).not.toContain('Work streak')
})

test('a day before the last one worked, as a time zone moved west leaves, keeps the run', () => {
  const streak = { run: 5, best: 5, last: '2026-11-07' }
  expect(withWorkday(streak, '2026-11-06')).toBe(streak)
})
