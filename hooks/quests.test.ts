import { test, expect } from '../tests/kit.ts'
import { bashTools, run, startedWith, working } from '../tests/helpers.ts'
import { ITEMS } from './items.js'
import { questsAfter, questsText, rolledQuests } from './quests.js'

const quest = (kind: string, extra: Record<string, any> = {}) => ({ kind, goal: 1, done: 0, ...extra })
const day = (...list: any[]) => ({ day: '1970-01-01', list })
const answer = ($) => $.turn.complete({ turnId: 't', answer: 'ok', durationMs: 1000, isAborted: false, reason: 'answer' })

test('a day rolls three quests of different kinds, a catch of a type naming its type', () => {
  let n = 0
  const random = () => ((n += 0.37) % 1)
  for (let k = 0; k < 20; k++) {
    const { day: d, list } = rolledQuests('2026-10-29', random)
    expect(d).toBe('2026-10-29')
    expect(new Set(list.map((q) => q.kind)).size).toBe(3)
    for (const q of list) expect(q.done).toBe(0)
    for (const q of list.filter((q) => q.kind === 'catchType')) expect(typeof q.type).toBe('string')
  }
})

test('events move the quests they concern on, and tell which they finished', () => {
  const quests = day(quest('catchType', { type: 'Water' }), quest('pets', { goal: 3 }), quest('clean', { goal: 5, done: 3 }))
  expect(questsAfter(quests, 'caught', 'pidgey').quests).toEqual(quests)
  const caught = questsAfter(quests, 'caught', 'psyduck')
  expect(caught.justDone).toEqual([0])
  expect(caught.quests.list[0].done).toBe(1)
  // A mon petted twice counts once
  let pets = questsAfter(quests, 'pet', 'gengar').quests
  pets = questsAfter(pets, 'pet', 'gengar').quests
  expect(pets.list[1]).toMatchObject({ done: 1, names: ['gengar'] })
  // A failed call starts a clean run over
  expect(questsAfter(quests, 'failed').quests.list[2].done).toBe(0)
  expect(questsAfter(quests, 'turn').quests.list[2].done).toBe(4)
})

test('/pokemon quests lists the day\'s quests, marks the ones done, and counts the rest', () => {
  const quests = day(quest('catchType', { type: 'Water', done: 1 }), quest('turns', { goal: 15, done: 8 }), quest('bug'))
  expect(questsText(quests, 3)).toBe([
    "Today's quests (3 days of work in a row):",
    '  ✓ Catch a Water type',
    '  ○ Answer 15 turns, 8/15',
    '  ○ Fix a Bug',
    'Each gives an item, and all three a Rare Candy besides.',
  ].join('\n'))
})

test('an answered turn finishing the last quest gives an item for it and a Rare Candy for all three', async ($, hooks) => {
  hooks('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = {
    questing: true,
    quests: day(quest('turns', { goal: 15, done: 14 }), quest('bug', { done: 1 }), quest('feeds', { goal: 5, done: 5 })),
    journal: [],
  }
  const { toasts } = await working($, hooks, saved)
  await answer($)
  expect(saved.quests.list[0].done).toBe(15)
  expect(Object.values(saved.bag).reduce((sum: number, n) => sum + (n as number), 0)).toBe(2)
  expect(saved.bag['Rare Candy']).toBeGreaterThanOrEqual(1)
  for (const item of Object.keys(saved.bag)) expect(ITEMS).toContain(item)
  expect(toasts.some((t) => t.includes("for all of today's quests"))).toBe(true)
  expect(saved.journal.some((e) => e.kind === 'quest' && e.text === 'Quest done: Answer 15 turns')).toBe(true)
  // Done, more turns give nothing more
  await answer($)
  expect(Object.values(saved.bag).reduce((sum: number, n) => sum + (n as number), 0)).toBe(2)
})

test('a day with no quests yet rolls them with its first event, and says what they are', async ($, hooks) => {
  hooks('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = { questing: true, quests: { day: '1969-12-31', list: [quest('bug')] } }
  const { toasts } = await working($, hooks, saved)
  await answer($)
  expect(saved.quests.day).toBe('1970-01-01')
  expect(saved.quests.list).toHaveLength(3)
  expect(toasts.some((t) => t.startsWith("📜 Today's quests: "))).toBe(true)
  expect(await run($, 'quests')).toMatch(/^Today's quests \(1 day of work in a row\):\n {2}[✓○] /)
})

test('a failed call starts the clean run over, while a turn that works moves it on', async ($, hooks) => {
  hooks('turn.complete', () => ({ text: '' }))
  hooks('turn.start', ($, e) => ({ turnId: e.turnId }))
  bashTools($, hooks)
  const saved: Record<string, any> = { questing: true, quests: day(quest('clean', { goal: 5, done: 3 }), quest('bug'), quest('feeds', { goal: 5 })) }
  const { clock } = await startedWith($, hooks, saved, 0)
  await $.turn.start({ text: 'hi', turnId: 't' })
  await answer($)
  expect(saved.quests.list[0].done).toBe(4)
  await $.tool.call({ tool: 'Bash', command: 'false' })
  await clock.advance(100)
  expect(saved.quests.list[0].done).toBe(0)
})

test('/pokemon quests off stops the quests, and on starts them again', async ($, hooks) => {
  hooks('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = { questing: true }
  await working($, hooks, saved)
  expect(await run($, 'quests off')).toBe('Quests are off.')
  expect(saved.questing).toBe(false)
  expect(await run($, 'quests')).toBe('Quests are off. /pokemon quests on turns them back on.')
  await answer($)
  expect(saved.quests).toBeUndefined()
  expect(await run($, 'quests on')).toBe("Quests are on. /pokemon quests shows today's.")
  expect(await run($, 'quests')).toMatch(/^Today's quests/)
})
