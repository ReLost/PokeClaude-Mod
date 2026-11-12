import { test, expect } from '../tests/kit.ts'
import { run, working } from '../tests/helpers.ts'
import { cardHtml, withToolTotals } from './card.js'
import { DEX } from './dex.js'
import { dexText, diplomaLine } from './texts.js'

// The work ribbons, counted from the tools Claude calls in the turns you answer, and the
// Pokédex completed: Oak's diploma and the card framed in gold

test("a turn's edits, its reads and searches, and its test runs add up toward the work ribbons", () => {
  expect(withToolTotals(null, { Edit: 2, Write: 1, MultiEdit: 1, NotebookEdit: 0, Read: 3, Grep: 1, Glob: 1, Bash: 5, 'skill:x': 1 }, 2)).toEqual({ edits: 4, reads: 5, tests: 2 })
  // A total broken in the save starts over at 0
  expect(withToolTotals({ edits: 10, reads: 'x' }, {}, 0)).toEqual({ edits: 10, reads: 0, tests: 0 })
})

test('the turn with the thousandth edit and the five hundredth test run unlocks the Builder and Tester Ribbons', { timeoutMs: 30000 }, async ($, on) => {
  const saved: Record<string, any> = { toolTotals: { edits: 999, reads: 0, tests: 499 }, unlocked: [] }
  on('turn.complete', () => ({ text: '' }))
  const { toasts, clock } = await working($, on, saved)
  await $.tool.call({ tool: 'Edit', file_path: '/work/a.ts', old_string: 'a', new_string: 'b' })
  await $.tool.call({ tool: 'Bash', command: 'npm test' })
  await $.turn.complete({ turnId: 't', answer: 'ok', durationMs: 1000, isAborted: false, reason: 'answer' })
  await clock.advance(1000)
  expect(saved.toolTotals).toEqual({ edits: 1000, reads: 0, tests: 500 })
  expect(saved.unlocked).toEqual(expect.arrayContaining(['Builder Ribbon', 'Tester Ribbon']))
  expect(saved.unlocked).not.toContain('Explorer Ribbon')
  expect(toasts.some((line) => line.includes('Builder Ribbon') && line.includes('Tester Ribbon'))).toBe(true)
})

// Every one of the 151 caught, the last of them on Nov 24, 2026
const LAST = new Date(2026, 10, 24, 12).getTime()
const fullDex = () => Object.fromEntries(DEX.map((key, i) => [key, { seen: 0, caught: i === DEX.length - 1 ? LAST : LAST - 1000 * (i + 1) }]))

test("a Pokédex with every one of the 151 caught gets Professor Oak's diploma, dated the day the last came", () => {
  expect(diplomaLine(fullDex())).toBe('Professor Oak certifies that you caught all 151 kinds of the Kanto Pokédex, completing it on Nov 24, 2026.')
  expect(dexText(fullDex(), '', [])).toContain('\n🎓 Professor Oak certifies that you caught all 151 kinds')
  const missing = fullDex()
  delete missing.mew
  expect(diplomaLine(missing)).toBeNull()
})

test('the Trainer Card of a complete Pokédex is framed in double gold with its seal, and the Pokédex Master Ribbon earned', () => {
  const html = cardHtml({ dex: fullDex() }, LAST)
  expect(html).toContain('<main class="card master">')
  expect(html).toContain('<div class="seal">🎓 Pokédex Master</div>')
  expect(html).toMatch(/class="ribbon on"><i><\/i><b>Pokédex Master<\/b>/)
  const partial = { ...fullDex() }
  delete partial.mew
  expect(cardHtml({ dex: partial }, LAST)).toContain('<main class="card">')
})

test('/pokemon dex in the terminal tells the diploma once the Pokédex is complete', { timeoutMs: 30000 }, async ($, on) => {
  const saved: Record<string, any> = { dex: fullDex() }
  await working($, on, saved)
  expect(await run($, 'dex')).toContain('🎓 Professor Oak certifies that you caught all 151 kinds of the Kanto Pokédex')
})
