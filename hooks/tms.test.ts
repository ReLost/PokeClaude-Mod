import { test, expect } from '../tests/kit.ts'
import { run, working } from '../tests/helpers.ts'
import { nextTm, tmMoveOf, TM_USES, withToolCalls } from './tms.js'

const STATS = { haunter: { xp: 21333, food: { value: 90, at: 0 }, happiness: { value: 90, at: 0 } } }
const answer = ($) => $.turn.complete({ turnId: 't', answer: 'ok', durationMs: 1000, isAborted: false, reason: 'answer' })

test('each tool teaches its move: a skill Transform, an MCP tool Tri Attack, and some none', () => {
  expect(['Grep', 'Glob', 'Bash', 'Agent', 'skill:translate', 'mcp__github__search', 'ExitPlanMode'].map(tmMoveOf)).toEqual([
    'Supersonic', 'Supersonic', 'Thunderbolt', 'Double Team', 'Transform', 'Tri Attack', null,
  ])
})

test('calls count toward a move up to the TM\'s uses, which teach it, and a move known counts nothing', () => {
  const first = withToolCalls({ xp: 1 }, { Grep: 30, Glob: 10, Bash: 5, Read: 9 }, ['Psychic'])
  expect(first).toEqual({ record: { xp: 1, tm: { Supersonic: 40, Thunderbolt: 5 } }, learned: [] })
  expect(nextTm(first.record)).toEqual({ move: 'Supersonic', calls: 40 })
  const second = withToolCalls(first.record, { Grep: 12 }, ['Psychic'])
  expect(second).toEqual({ record: { xp: 1, tm: { Thunderbolt: 5 }, learned: ['Supersonic'] }, learned: ['Supersonic'] })
  expect(withToolCalls({ xp: 1 }, {}, []).record).toEqual({ xp: 1 })
})

test('the mon on show learns a tool\'s move at its fiftieth call, and knows it from then on', async ($, hooks) => {
  hooks('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = { mon: 'haunter', stats: { haunter: { ...STATS.haunter, tm: { Supersonic: TM_USES - 2 } } }, journal: [] }
  const { toasts } = await working($, hooks, saved)
  await $.tool.call({ tool: 'Grep', pattern: 'x' })
  await answer($)
  expect(saved.stats.haunter.tm).toEqual({ Supersonic: TM_USES - 1 })
  await $.tool.call({ tool: 'Glob', pattern: '*' })
  await answer($)
  expect(saved.stats.haunter.learned).toEqual(['Supersonic'])
  expect(saved.stats.haunter.tm).toBeUndefined()
  expect(toasts).toContain('💿 Haunter learned Supersonic! 50 calls of its tool taught it, as a TM would.')
  expect(saved.journal.some((e) => e.kind === 'tm' && e.text === 'Haunter learned Supersonic by TM')).toBe(true)
  expect(await run($, 'moves')).toBe('Haunter knows Lick, Night Shade, Hypnosis, Confuse Ray, Supersonic (TM).')
  expect(await run($, 'attack supersonic')).toMatch(/^Haunter used Supersonic!/)
})
