import { test, expect } from '../tests/kit.ts'
import { ANSWERED, HOUR, PANE, startedWith } from '../tests/helpers.ts'
import { RUMOUR_WEEK_MS, RUMOURS, rumourNow, rumoursOf, rumoursText } from './rumours.js'
import { xpAt } from './levels.js'
import { S } from './state.js'

// Lenny's rumours, his notebook in the Journal

const FULL = { value: 100, at: 0 }
const stats = () => ({ haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true } })
const NO_FACTS = { dex: {}, errands: {} }

test("Lenny brings his first two rumours at once, then one a week while fewer than two wait, Johto's waiting for Johto", () => {
  // Lt. Surge not beaten yet, so the truck's waits too
  S.gyms = {}
  const first = rumourNow(rumoursOf(undefined), { now: 1000 })
  expect(first.first).toBe(true)
  expect(first.brought.map((r) => r.key)).toEqual(['gorochu', 'magikarp'])
  // Both still waiting: none more, however long on
  expect(rumourNow(first.rumours, { now: 1000 + 2 * RUMOUR_WEEK_MS, ...NO_FACTS })).toBe(null)
  // One checked, the next comes a week after the last were brought
  const oneChecked = { ...first.rumours, checked: { gorochu: 2000 } }
  expect(rumourNow(oneChecked, { now: 1000 + RUMOUR_WEEK_MS - 1, ...NO_FACTS })).toBe(null)
  const next = rumourNow(oneChecked, { now: 1000 + RUMOUR_WEEK_MS, ...NO_FACTS })
  expect(next.first).toBe(false)
  expect(next.brought.map((r) => r.key)).toEqual(['clefairy'])
  expect(next.rumours.at).toBe(1000 + RUMOUR_WEEK_MS)
  // Kanto's all brought and checked, Johto's wait for Johto
  const kanto = RUMOURS.filter((r) => !r.johto)
  const allKanto = rumoursOf({ given: Object.fromEntries(kanto.map((r) => [r.key, 1])), checked: Object.fromEntries(kanto.map((r) => [r.key, 2])), at: 2 })
  expect(rumourNow(allKanto, { now: 10 * RUMOUR_WEEK_MS, ...NO_FACTS })).toBe(null)
})

test("past your rival's third battle with Bill never met, Bill's rumour isn't brought, and one held already is checked", () => {
  S.gyms = {}
  S.errands = {}
  S.story = { beats: { rival3: { step: 1, won: 1 } } }
  const before = rumoursOf({ given: { gorochu: 1, magikarp: 1, clefairy: 1 }, checked: { gorochu: 2, magikarp: 2, clefairy: 2 }, at: 1 })
  expect(rumourNow(before, { now: 10 * RUMOUR_WEEK_MS, ...NO_FACTS })?.brought.map((r) => r.key)).toEqual(['ditto'])
  const held = rumoursOf({ given: { bill: 1 }, at: 1 })
  expect(rumourNow(held, { now: 2, ...NO_FACTS })?.settled.key).toBe('bill')
  S.story = { beats: {} }
})

test('the Clefairy rumour is checked on any answered turn around a full moon, by day too', () => {
  const clefairy = RUMOURS.find((r) => r.key === 'clefairy')
  const noons = Array.from({ length: 40 }, (_, i) => new Date(2026, 11, 1 + i, 12).getTime())
  expect(noons.some((ms) => clefairy.checks({ now: ms }))).toBe(true)
  expect(noons.some((ms) => !clefairy.checks({ now: ms }))).toBe(true)
})

test("a rumour looked into is stamped, and the notebook says Professor Oak's note in place of where to look, the newest first", () => {
  const rumours = rumoursOf({ given: { gorochu: 1, magikarp: 2, unknown: 3 }, at: 2 })
  expect(Object.keys(rumours.given)).toEqual(['gorochu', 'magikarp'])
  expect(rumoursText(rumours)).toContain("❓ To check · Raichu's third stage")
  // Not while Professor Oak's slip over Gorochu waits for his apology
  expect(rumourNow(rumours, { now: 5, dex: { raichu: { caught: 3 } }, errands: {}, slips: { gorochu: 'slip' } })).toBe(null)
  const visit = rumourNow(rumours, { now: 5, dex: { raichu: { caught: 3 } }, errands: {}, slips: { gorochu: 'sorry' } })
  expect(visit.settled.key).toBe('gorochu')
  expect(visit.rumours.checked).toEqual({ gorochu: 5 })
  const text = rumoursText(visit.rumours)
  expect(text).toContain("🔴 MYTH · Raichu's third stage")
  expect(text).toContain('📝 Professor Oak: Not made up out of nothing!')
  expect(text).toContain('🔍 He waits on Route 4')
  expect(text).toContain('Rumours checked: 1')
  expect(text.indexOf('The Magikarp salesman')).toBeLessThan(text.indexOf("Raichu's third stage"))
  // The Magikarp salesman met, his is next
  expect(rumourNow(visit.rumours, { now: 6, dex: {}, errands: { magikarp: { met: 4, done: 0 } } }).settled.key).toBe('magikarp')
})

test("Lenny, met, brings two rumours at the next answered turn, the Journal's button opens his notebook, and one looked into is stamped", { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = { mon: 'haunter', showAll: true, stats: stats(), dex: { zapdos: { seen: 1 } }, legendFan: { met: true, told: [], done: false } }
  // The tabs open, as the engine answers for them
  const { clock } = await startedWith($, on, saved, HOUR, undefined, undefined, () => on('ui.panes', () => ({ value: [{ id: 'journal' }, { id: 'rumours' }] })))
  const view = await $.ui.mount({ ...PANE, requestId: 'pokemon', surface: 'desktop' })
  await $.turn.complete(ANSWERED)
  await clock.advance(1000)
  expect(Object.keys(saved.rumours.given)).toEqual(['gorochu', 'magikarp'])
  expect(JSON.stringify(await view.drawn())).toContain('I collect rumours too')
  expect(saved.journal.filter((e) => e.text.startsWith("A new rumour in Lenny's notebook")).map((e) => e.text)).toEqual([
    "A new rumour in Lenny's notebook: Raichu's third stage",
    "A new rumour in Lenny's notebook: The Magikarp salesman",
  ])
  const journal = await $.ui.mount({ ...PANE, requestId: 'journal', surface: 'desktop' })
  expect(JSON.stringify(await journal.drawn())).toContain("📓 Lenny's rumours")
  await journal.press({ key: 'open-rumours', in: 'open-rumours' })
  const notebook = await $.ui.mount({ ...PANE, requestId: 'rumours', surface: 'desktop' })
  const drawn = JSON.stringify(await notebook.drawn())
  for (const words of ["Raichu's third stage", 'The Magikarp salesman', '❓ To check', 'Rumours checked: 0']) expect(drawn).toContain(words)
  // A Raichu caught, his visit over, Professor Oak owned up to his slip, he stamps it at the next answered turn
  saved.dex.raichu = { seen: HOUR, caught: HOUR }
  saved.oakSlips = { gorochu: 'sorry' }
  await clock.advance(60000)
  await $.turn.complete(ANSWERED)
  await clock.advance(1000)
  expect(saved.rumours.checked.gorochu).toBeDefined()
  expect(saved.journal.some((e) => e.text === "Rumour checked, 🔴 MYTH: Raichu's third stage")).toBe(true)
  expect(JSON.stringify(await notebook.drawn())).toContain('Rumours checked: 1')
})
