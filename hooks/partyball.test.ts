import { test, expect } from '../tests/kit.ts'
import { PARTY_BOX, runningAgents, spawnOf, startedWith } from '../tests/helpers.ts'

// The first subagent a party mon comes out for: Professor Oak says how its Poké Ball goes

const toldOf = (saved: Record<string, any>) => (saved.oakNotes ?? []).filter((note: { text: string }) => note.text.startsWith('A subagent!'))

test('the first subagent a party mon comes out for, Professor Oak says how its ball goes, once', async ($, on) => {
  runningAgents(on)
  const saved: Record<string, any> = { wander: false, stats: structuredClone(PARTY_BOX) }
  const { clock } = await startedWith($, on, saved, 0)
  await $.agent.spawn(spawnOf('t1'))
  await clock.advance(1000)
  expect(saved.loreTold).toContain('party-ball')
  expect(toldOf(saved)).toHaveLength(1)
  expect(toldOf(saved)[0].text).toContain('On a narrow pane it waits in its ball.')
  await $.agent.spawn(spawnOf('t2'))
  await clock.advance(1000)
  expect(toldOf(saved)).toHaveLength(1)
})

test('a subagent with no party mon to come out tells nothing yet', async ($, on) => {
  runningAgents(on)
  const saved: Record<string, any> = { wander: false }
  const { clock } = await startedWith($, on, saved, 0)
  await $.agent.spawn(spawnOf('t1'))
  await clock.advance(1000)
  expect(saved.loreTold ?? []).not.toContain('party-ball')
})
