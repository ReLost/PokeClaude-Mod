import { test, expect } from '../tests/kit.ts'
import { startedWith } from '../tests/helpers.ts'
import { evolutionsOf } from './evolutions.js'
import { xpAt } from './levels.js'
import { dueEvolution } from './records.js'
import { S } from './state.js'

const run = async ($, args: string) => (await $.command.run({ command: 'pokemon', args })).text
const FULL = { value: 100, at: 0 }
const DAY = 24 * 60 * 60 * 1000
const ONIX = { mon: 'onix', wander: false, stats: { onix: { xp: xpAt(32), caught: true, food: FULL, happiness: FULL } } }

// S as a unit test sets it for Cozy mode, put back after
async function inCozy(daysIn: number, check: () => void) {
  const before = { cozy: S.cozy, nowMs: S.nowMs, journeyStart: S.journeyStart, mon: S.mon, stats: S.stats }
  Object.assign(S, { cozy: true, nowMs: 100 * DAY, journeyStart: (100 - daysIn) * DAY })
  try {
    check()
  } finally {
    Object.assign(S, before)
  }
}

test("gen 2's mons met only in Johto stay out of the list and the scene till it opens, but /pokemon new brings one, in every session after", { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { mon: 'pikachu', wander: false, stats: { pikachu: { xp: xpAt(20), food: FULL, happiness: FULL } } }
  await startedWith($, on, saved, 0)
  const list = await run($, 'list')
  expect(list).toContain('steelix')
  expect(list).toContain('pichu')
  expect(list).not.toContain('lugia')
  expect(await run($, 'lugia')).toContain('Unknown option "lugia"')
  expect(await run($, 'new lugia')).toContain('Now showing')
  expect(saved['custom:lugia']).toEqual({ listed: true })
  expect(await run($, 'list')).toContain('lugia')
})

test('a gen 2 mon fetched before the mod had it is forgotten, one kept back till Johto staying shown', { timeoutMs: 60000 }, async ($, on) => {
  const fetched = { sprite: {}, moves: ['Tackle'] }
  const saved: Record<string, any> = { mon: 'pikachu', wander: false, stats: { pikachu: { xp: xpAt(20), food: FULL, happiness: FULL } }, 'custom:crobat': fetched, 'custom:lugia': fetched }
  const { clock } = await startedWith($, on, saved, 0)
  await clock.advance(1000)
  expect(saved['custom:crobat']).toBeUndefined()
  expect(saved['custom:lugia']).toEqual({ listed: true })
  expect(await run($, 'list')).toContain('lugia')
})

test("Cozy mode has Gold and Silver's evolutions wait 60 days into the journey, and other modes never", async () => {
  await inCozy(59, () => expect(evolutionsOf('onix')).toEqual([]))
  await inCozy(60, () => expect(evolutionsOf('onix').map((e) => e.into)).toEqual(['steelix']))
  expect(evolutionsOf('gloom').map((e) => e.into)).toEqual(['vileplume', 'bellossom'])
})

test('an owed trade evolution whose item was taken plays even while Cozy mode has the rest wait', async () => {
  await inCozy(10, () => {
    Object.assign(S, { mon: 'onix', stats: { onix: { xp: xpAt(32), caught: true, evolveOwed: 'steelix', evolveHeld: 'Metal Coat' } } })
    expect(dueEvolution()).toBe('steelix')
    S.stats.onix = { xp: xpAt(32), caught: true, evolveOwed: 'steelix' }
    expect(dueEvolution()).toBeNull()
  })
})

test('in Cozy mode an Onix waits to become Steelix till 60 days from the day the journey began', { timeoutMs: 60000 }, async ($, on) => {
  await startedWith($, on, { ...structuredClone(ONIX), mode: 'cozy', journeyStart: 10 * DAY }, 69 * DAY)
  expect(await run($, 'evolve')).toBe("Onix doesn't evolve.")
})

test('in Cozy mode an Onix becomes Steelix 60 days from the day the journey began, no item needed', { timeoutMs: 60000 }, async ($, on) => {
  await startedWith($, on, { ...structuredClone(ONIX), mode: 'cozy', journeyStart: 10 * DAY }, 70 * DAY)
  expect(await run($, 'evolve')).toBe('Onix evolves without a Metal Coat, as Cozy mode lets it.')
})

test('your own Onix evolves with a Link Cable and a Metal Coat both, turned down without one, and /pokemon stop gives both back', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { ...structuredClone(ONIX), bag: { 'Link Cable': 1 } }
  const { clock } = await startedWith($, on, saved, 0)
  expect(await run($, 'evolve')).toBe('Onix needs a Metal Coat to evolve into Steelix. Items turn up from catches, fixed Bugs, Eggs, and unlocks.')
  saved.bag = { 'Link Cable': 1, 'Metal Coat': 1 }
  expect(await run($, 'evolve')).toBe('You trade Onix to a friend with a Metal Coat to hold, and they trade it right back.')
  expect(saved.bag).toEqual({})
  expect(await run($, 'stop')).toBe('Huh? Onix stopped evolving!')
  await clock.advance(1000)
  expect(saved.bag).toEqual({ 'Link Cable': 1, 'Metal Coat': 1 })
})

test("an Onix's own evolution cut short as the session ends gives its Link Cable and Metal Coat back", { timeoutMs: 60000 }, async ($, on) => {
  on('session.end', () => ({ sessionId: 's' }))
  const saved: Record<string, any> = { ...structuredClone(ONIX), bag: { 'Link Cable': 1, 'Metal Coat': 1 } }
  await startedWith($, on, saved, 0)
  expect(await run($, 'evolve')).toContain('Metal Coat to hold')
  await $.session.end({ reason: 'other' })
  expect(saved.bag).toEqual({ 'Link Cable': 1, 'Metal Coat': 1 })
  expect(saved.stats.steelix).toBeUndefined()
})
