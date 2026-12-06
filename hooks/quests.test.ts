import { test, expect } from '../tests/kit.ts'
import { bashTools, run, startedWith, working } from '../tests/helpers.ts'
import { ITEMS } from './items.js'
import { questsAfter, questsText, rolledQuests } from './quests.js'
import { runsOf, takeRuns } from './play/callruns.js'
import { keptAhead } from './play/quests.js'
import { S } from './state.js'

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
    'All three done give a Rare Candy and an item besides.',
  ].join('\n'))
})

test('the last of the three quests done gives a Rare Candy and an item, and more turns nothing more', async ($, hooks) => {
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

test('a quest done while the others are not gives nothing but its word in the journal', async ($, hooks) => {
  hooks('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = { questing: true, quests: day(quest('turns', { goal: 15, done: 14 }), quest('bug'), quest('feeds', { goal: 5, done: 0 })), journal: [] }
  await working($, hooks, saved)
  await answer($)
  expect(saved.quests.list[0].done).toBe(15)
  expect(saved.bag ?? {}).toEqual({})
  expect(saved.journal.some((e) => e.kind === 'quest' && e.text === 'Quest done: Answer 15 turns')).toBe(true)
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

test('the runs of calls and the work without a failed call, kept for the day and where they stand', async ($, hooks) => {
  hooks('turn.complete', () => ({ text: '' }))
  hooks('turn.start', ($, e) => ({ turnId: e.turnId }))
  bashTools($, hooks)
  const saved: Record<string, any> = {}
  const { clock } = await startedWith($, hooks, saved, 0)
  const turn = async (id: string, commands: string[], durationMs: number) => {
    await $.turn.start({ text: 'go', turnId: id })
    for (const command of commands) await $.tool.call({ tool: 'Bash', command })
    await $.turn.complete({ turnId: id, answer: 'ok', durationMs, isAborted: false, reason: 'answer' })
    // The counts are gathered, and go in a moment after
    await clock.advance(3000)
  }
  // Three through, two failed, one you turned down, which ends neither run, and one through
  await turn('t1', ['ls', 'ls', 'ls', 'false', 'false', 'refused', 'ls'], 60000)
  expect(saved.day.bestOkRun).toBe(3)
  expect(saved.day.bestFailRun).toBe(2)
  // Kept by the session that made them, so another session open beside it never writes over them
  const runs = () => Object.values(saved.callRuns).map((r: any) => ({ ok: r.ok, fail: r.fail }))
  expect(runs()).toEqual([{ ok: 1, fail: 0 }])
  // The turn had a failed call, so its work does not count as work without one
  expect(saved.day.bestCleanMs).toBe(0)
  // The next turn carries the run on from where it stood, past the best so far, and its work,
  // with no failed call, counts
  await turn('t2', ['ls', 'ls', 'ls'], 120000)
  expect(saved.day.bestOkRun).toBe(4)
  expect(saved.day.bestCleanMs).toBe(120000)
  await turn('t3', ['ls'], 30000)
  expect(saved.day.bestCleanMs).toBe(150000)
  // And a failed call starts the work over, the best it reached kept
  await turn('t4', ['false'], 10000)
  expect(saved.day.bestCleanMs).toBe(150000)
  expect(runs()).toEqual([{ ok: 0, fail: 1 }])
})

test('a run kept by each session apart, and a session starting takes up the one that ended a turn last', () => {
  // A run saved before runs were kept by session stands as one of no session, the oldest
  expect(runsOf({ ok: 7, fail: 0 })).toEqual({ before: { ok: 7, fail: 0, at: 0 } })
  // Broken entries are dropped, sound ones kept with when they were written
  expect(runsOf({ a: { ok: 3, fail: 0, at: 5 }, b: { ok: -1, fail: 0 }, c: 'x' })).toEqual({ a: { ok: 3, fail: 0, at: 5 } })
  expect(runsOf(null)).toEqual({})
})

test('a session takes up its own run, or else the last of a session no longer open, never one still going', async () => {
  const now = 10 * 60 * 1000
  const take = async (me: string, callRuns: unknown, sessions: unknown) => {
    const data: Record<string, unknown> = { callRuns, sessions }
    const $ = {
      store: { get: async (key: string) => data[key] ?? null, set: async () => {} },
      clock: { now: async () => now },
      session: { id: async () => me },
    }
    const was = { okRun: S.okRun, failRun: S.failRun, okRunPeak: S.okRunPeak, failRunPeak: S.failRunPeak, runsTaken: S.runsTaken, markId: S.markId }
    try {
      Object.assign(S, { runsTaken: false, markId: null })
      await takeRuns($ as any)
      return S.okRun
    } finally {
      Object.assign(S, was)
    }
  }
  const runs = { a: { ok: 40, fail: 0, at: now - 1000 }, b: { ok: 7, fail: 0, at: now - 5000 } }
  // Its own run first, as a reload of the same session carries straight on
  expect(await take('b', runs, {})).toBe(7)
  // A new session: the latest run of a session no longer open
  expect(await take('c', runs, {})).toBe(40)
  // Session a is still open, so its run is never forked into a second line of work
  expect(await take('c', runs, { a: { at: now - 20 * 1000, place: 'x' } })).toBe(7)
  // A mark too old counts for a session gone
  expect(await take('c', runs, { a: { at: now - 5 * 60 * 1000, place: 'x' } })).toBe(40)
})

test('what every turn cost goes into the day: its marks, its tokens and model, how it ended, how its calls went', async ($, hooks) => {
  hooks('turn.step', async function* (_, e) {
    yield { kind: 'stop', stopReason: 'end_turn', usage: null }
    return { turnId: e.turnId, index: e.index, answer: 'ok', toolUses: [], stopReason: 'end_turn', usage: null }
  })
  hooks('turn.complete', () => ({ text: '' }))
  hooks('turn.start', ($, e) => ({ turnId: e.turnId }))
  bashTools($, hooks)
  const saved: Record<string, any> = {}
  const { clock } = await startedWith($, hooks, saved, 0)
  const usage = { model: 'claude-opus-5-5', input_tokens: 100, output_tokens: 50, cache_read_input_tokens: 4000, cache_creation_input_tokens: 600 }
  await clock.advance(60000)
  await $.turn.start({ text: 'go', turnId: 't1' })
  // The effort is the turn's first request's: a later one asking another changes nothing
  for (const [index, effort] of [[0, 'high'], [1, 'max']] as const) for await (const _ of $.turn.step({ turnId: 't1', index, model: 'claude-opus-5-5', messageCount: 1, effort }));
  for (const command of ['ls', 'false']) await $.tool.call({ tool: 'Bash', command })
  await $.turn.complete({ turnId: 't1', answer: 'ok', durationMs: 20000, isAborted: false, reason: 'answer', usage })
  await clock.advance(3000)
  // A turn you stop is work and cost too, counted with the rest
  await $.turn.start({ text: 'again', turnId: 't2' })
  await $.turn.complete({ turnId: 't2', answer: '', durationMs: 5000, isAborted: true, reason: 'aborted', usage })
  await clock.advance(11000)
  expect(saved.day.tokensIn).toBe(200)
  expect(saved.day.tokensOut).toBe(100)
  expect(saved.day.tokensCache).toBe(8000)
  expect(saved.day.tokensCacheWrite).toBe(1200)
  expect(saved.day.models).toEqual({ 'claude-opus-5-5': 2 })
  // Kept by model; the second turn made no request that named one, so it counts for none
  expect(saved.day.efforts).toEqual({ 'claude-opus-5-5 high': 1 })
  expect(saved.day.ends).toEqual({ answer: 1, aborted: 1 })
  expect(saved.day.calls).toEqual({ done: 1, failed: 1 })
})

test("a running turn's calls wait for its own tally, written a minute on while it still runs, not every ten seconds", async ($, hooks) => {
  hooks('turn.complete', () => ({ text: '' }))
  hooks('turn.start', ($, e) => ({ turnId: e.turnId }))
  bashTools($, hooks)
  const saved: Record<string, any> = {}
  const { clock } = await startedWith($, hooks, saved, 0)
  await clock.advance(60000)
  await $.turn.start({ text: 'go', turnId: 't1' })
  await $.tool.call({ tool: 'Bash', command: 'ls' })
  // Half a minute on the turn still runs, so nothing is written for the call alone
  await clock.advance(30000)
  expect(saved.day?.calls).toBeUndefined()
  // A minute on it goes in, the turn still running
  await clock.advance(31000)
  expect(saved.day.calls).toEqual({ done: 1 })
  // The next call goes in with the turn's own tally as it ends
  await $.tool.call({ tool: 'Bash', command: 'ls' })
  await $.turn.complete({ turnId: 't1', answer: 'ok', durationMs: 20000, isAborted: false, reason: 'answer' })
  await clock.advance(1000)
  expect(saved.day.calls).toEqual({ done: 2 })
})

test('a main turn stopped while its first response streams closes the stream beneath', async ($, hooks) => {
  let closed = false
  hooks('turn.step', async function* (_, e) {
    try {
      yield { kind: 'text', index: 0, text: 'a' }
      yield { kind: 'text', index: 0, text: 'b' }
      return { turnId: e.turnId, index: e.index, answer: 'ab', toolUses: [], stopReason: 'end_turn', usage: null }
    } finally {
      closed = true
    }
  })
  await startedWith($, hooks, {}, 0)
  for await (const _ of $.turn.step({ turnId: 't1', index: 0, model: 'claude-opus-5-5', messageCount: 1, effort: 'high' })) break
  expect(closed).toBe(true)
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

test("a clean run merged with another session's keeps the further count, and one broken in either stays broken", () => {
  const clean = (done) => ({ kind: 'clean', goal: 5, done })
  // Another session moved it on while this one's event left it be
  expect(keptAhead(clean(3), clean(4), clean(3)).done).toBe(4)
  // This one moved it on, the other not
  expect(keptAhead(clean(4), clean(3), clean(3)).done).toBe(4)
  // Broken in the other, or here
  expect(keptAhead(clean(4), clean(0), clean(3)).done).toBe(0)
  expect(keptAhead(clean(0), clean(4), clean(3)).done).toBe(0)
  // Finished in the other, a failure here takes nothing back
  expect(keptAhead(clean(0), clean(5), clean(4)).done).toBe(5)
})
