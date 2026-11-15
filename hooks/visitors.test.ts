import { test, expect } from '../tests/kit.ts'
import { ANSWERED, HOUR, PANE, run, startedWith, toastsOf } from '../tests/helpers.ts'
import { grandparentsDay } from './play/grandparents.js'
import { LOST_LETTERS, letterOfMonth, lostTurn } from './play/lostletter.js'
import { dayKey } from './journal.js'
import { xpAt } from './levels.js'

// The postman's lost letter, and Lenny the legend fan

const FULL = { value: 100, at: 0 }
const NOW = new Date(2026, 10, 13, 12).getTime()
const stats = () => ({ haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true } })

test("the postman's letter is lost on the month's 25th to 44th answered turn, the month picking which", () => {
  for (const month of ['2026-01', '2026-05', '2026-11']) {
    expect(lostTurn(month)).toBeGreaterThanOrEqual(25)
    expect(lostTurn(month)).toBeLessThanOrEqual(44)
    expect(LOST_LETTERS).toContain(letterOfMonth(month))
  }
})

test('a letter lost two days ago is found by the mon on show at the next answered turn, the Journal keeping it, once', { timeoutMs: 60000 }, async ($, on) => {
  const toasts = toastsOf(on)
  on('turn.complete', () => ({ text: '' }))
  const lostAt = dayKey(NOW - 2 * 24 * 60 * 60 * 1000)
  const saved: Record<string, any> = { mon: 'haunter', showAll: true, stats: stats(), lostLetter: { month: '2026-11', turns: 30, lostAt, place: 'Route 1' } }
  const { clock } = await startedWith($, on, saved, NOW)
  await $.turn.complete(ANSWERED)
  await clock.advance(5000)
  expect(saved.lostLetter.found).toBe(dayKey(NOW))
  const found = saved.journal.filter((e) => e.kind === 'letter')
  expect(found).toHaveLength(1)
  expect(found[0].text).toBe("Haunter found the postman's lost letter. It reads: “" + letterOfMonth('2026-11') + '”')
  expect(toasts).toContain("📮 Haunter found the postman's lost letter! The Journal has what it says.")
  await $.turn.complete(ANSWERED)
  await clock.advance(1000)
  expect(saved.journal.filter((e) => e.kind === 'letter')).toHaveLength(1)
})

test('Lenny the legend fan drops by once you have seen a legend, and again only for something new to write down', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = { mon: 'haunter', showAll: true, stats: stats(), dex: { zapdos: { seen: 1 } } }
  const { clock } = await startedWith($, on, saved, HOUR)
  const view = await $.ui.mount({ ...PANE, requestId: 'pokemon', surface: 'desktop' })
  await $.turn.complete(ANSWERED)
  await clock.advance(1000)
  expect(saved.legendFan).toEqual({ met: true, told: [], done: false })
  const drawn = JSON.stringify(await view.drawn())
  expect(drawn).toContain('Legend fan Lenny')
  expect(drawn).toContain("I'm writing a book about them")
  expect(saved.journal.some((e) => e.text === 'Lenny the legend fan came by, writing a book on the legends')).toBe(true)
  // Nothing new written down, he doesn't come again
  await $.turn.complete(ANSWERED)
  await clock.advance(1000)
  expect(saved.journal.filter((e) => e.text.startsWith('Lenny')).length).toBe(1)
})

test("Grandparents' Day's couple drop by on January 21 or 22, and their absolute sweetheart, a Machoke, joins your box", { timeoutMs: 60000 }, async ($, on) => {
  expect([grandparentsDay(new Date(2027, 0, 21, 9).getTime()), grandparentsDay(new Date(2027, 0, 22, 20).getTime()), grandparentsDay(new Date(2027, 0, 23).getTime())]).toEqual([true, true, false])
  const saved: Record<string, any> = { debug: true, mon: 'haunter', showAll: true, stats: stats() }
  const { clock } = await startedWith($, on, saved, HOUR)
  const view = await $.ui.mount({ ...PANE, requestId: 'pokemon', surface: 'desktop' })
  await run($, 'grandparents')
  await clock.advance(100)
  const first = JSON.stringify(await view.drawn())
  expect(first).toContain('Grandparents Ruth & Walter')
  expect(first).toContain("It's Grandparents' Day")
  await clock.advance(12000)
  expect(JSON.stringify(await view.drawn())).toContain('absolute sweetheart')
  await clock.advance(20000)
  expect(saved.stats.machoke).toBeDefined()
  expect(saved.journal.some((e) => e.kind === 'gift' && e.mon === 'machoke')).toBe(true)
})

test("a turn finishing while the couple are still talking leaves Machoke to their scene, and one closed mid-scene hands it over at the next turn", { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = { debug: true, mon: 'haunter', showAll: true, stats: stats(), grandparents: { year: new Date(HOUR).getFullYear(), given: false } }
  const { clock } = await startedWith($, on, saved, HOUR)
  // Their scene plays; a turn in the middle of it hands nothing over
  await run($, 'grandparents')
  await clock.advance(6000)
  await $.turn.complete(ANSWERED)
  await clock.advance(1000)
  expect(saved.stats.machoke).toBeUndefined()
  // The scene over, the debug visit gives it, the year left for the day itself
  await clock.advance(30000)
  expect(saved.stats.machoke).toBeDefined()
  expect(saved.grandparents).toEqual({ year: new Date(HOUR).getFullYear(), given: false })
})
