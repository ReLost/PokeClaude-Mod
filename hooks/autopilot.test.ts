import { test, expect } from '../tests/kit.ts'
import { inBattle, PARTY_BOX, runningAgents, spawnOf, startedWith, toastsOf } from '../tests/helpers.ts'

const run = async ($, args: string) => (await $.command.run({ command: 'pokemon', args })).text
const LOW = { value: 10, at: 0 }
const PIDGEY_EGG = { mon: 'pidgey', key: 'pidgey', tier: 'common', variant: 'default', steps: 300, total: 300, ready: true }

test('each auto follows the mode until set, on in Cozy mode and off in the others, a choice made in Cozy mode its own', async ($, on) => {
  const saved: Record<string, any> = { mon: 'abra', stats: { abra: { xp: 125 } } }
  await startedWith($, on, saved, 0)
  expect(await run($, 'settings')).toMatch(/autocatch\s+off/)
  expect(await run($, 'autocatch')).toMatch(/^Auto catch is on/)
  expect(saved.autoCatch).toBe(true)
  await run($, 'mode cozy')
  expect(await run($, 'settings')).toMatch(/autofeed\s+on/)
  expect(await run($, 'autofeed')).toMatch(/^Auto feed is off/)
  expect(saved.cozyAutos).toEqual({ feed: false })
  expect(saved.autoFeed).toBeUndefined()
  // Eggs are set aside in Cozy mode, and so is turning their auto on and off
  expect(await run($, 'autohatch')).toMatch(/^Eggs are set aside in Cozy mode/)
  await run($, 'mode free')
  const settings = await run($, 'settings')
  expect(settings).toMatch(/autocatch\s+on/)
  expect(settings).toMatch(/autofeed\s+off/)
  expect(settings).toMatch(/autopet\s+off/)
})

test('in Cozy mode a hungry, lonely mon is fed and petted for you up to a berry and a pet short of full, the last left to you', { timeoutMs: 60000 }, async ($, on) => {
  const NEEDY = { value: 28, at: 0 }
  const saved: Record<string, any> = { mode: 'cozy', bag: { 'Sitrus Berry': 1 }, stats: { abra: { xp: 125, food: NEEDY, happiness: NEEDY } } }
  const { clock } = await startedWith($, on, saved, 0)
  await clock.advance(40000)
  // Whole berries of 20 while one fits under 80, and whole pets of 25 while one fits under 75
  expect(saved.feeds).toBe(2)
  expect(saved.pets).toBeGreaterThanOrEqual(1)
  // Plain berries, the garden's kept for you
  expect(saved.bag['Sitrus Berry']).toBe(1)
  expect(saved.stats.abra.food.value).toBeGreaterThan(60)
  expect(saved.stats.abra.food.value).toBeLessThanOrEqual(80)
  expect(saved.stats.abra.happiness.value).toBeGreaterThan(50)
  expect(saved.stats.abra.happiness.value).toBeLessThanOrEqual(75)
  // Your own feed is a plain berry too, Cozy mode setting the garden aside, and tops it off
  expect(await run($, 'feed')).not.toContain('from your garden')
  expect(saved.bag['Sitrus Berry']).toBe(1)
  await clock.advance(10000)
  expect(saved.stats.abra.food.value).toBeGreaterThan(80)
})

test('in the other modes a hungry mon waits for you, until auto feed is turned on', async ($, on) => {
  // A berry from nowhere fills 20, so one is enough from 20
  const saved: Record<string, any> = { stats: { abra: { xp: 125, food: { value: 20, at: 0 }, happiness: { value: 90, at: 0 } } } }
  const { clock } = await startedWith($, on, saved, 0)
  await clock.advance(10000)
  expect(saved.feeds).toBeUndefined()
  await run($, 'autofeed')
  await clock.advance(10000)
  expect(saved.feeds).toBe(1)
  expect(saved.pets).toBeUndefined()
})

test('auto catch throws a ball at a worn out foe, which is a sure catch', async ($, on) => {
  const { clock, toasts } = await inBattle($, on, { autoCatch: true })
  const worn = 'Wild Pidgey is worn out!'
  for (let k = 0; k < 6 && !toasts.includes(worn); k++) {
    await $.tool.call({ tool: 'Read', file_path: '/work/a.ts' })
    await clock.advance(9000)
  }
  expect(toasts).toContain(worn)
  await clock.advance(8000)
  expect(toasts).toContain('Gotcha! Pidgey was caught! It joined your box.')
})

test('auto hatch hatches a ready Egg, and auto open opens a present as it waits', async ($, on) => {
  const toasts = toastsOf(on)
  const saved: Record<string, any> = { autoHatch: true, autoOpen: true, egg: PIDGEY_EGG, presents: [{ event: 'Halloween' }] }
  const { clock } = await startedWith($, on, saved, 0)
  await clock.advance(15000)
  expect(saved.stats.pidgey).toBeDefined()
  expect(toasts.some((t) => t.startsWith('Congratulations! A Pidgey hatched from the Egg!'))).toBe(true)
  expect(saved.presents).toEqual([])
})

test('a party mon earns XP for the subagent it came out for, once the subagent is done', async ($, on) => {
  runningAgents(on)
  on('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = { wander: false, stats: structuredClone(PARTY_BOX) }
  const { clock } = await startedWith($, on, saved, 0)
  await $.agent.spawn(spawnOf('t1'))
  await clock.advance(3000)
  await $.turn.complete({ turnId: 's1', answer: 'done', durationMs: 60000, isAborted: false, reason: 'answer', agentId: 'agent-t1' })
  await clock.advance(1000)
  expect(saved.stats.pikachu.xp).toBeGreaterThan(PARTY_BOX.pikachu.xp)
  expect(saved.stats.charmander.xp).toBe(PARTY_BOX.charmander.xp)
})
