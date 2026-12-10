import { test, expect, mock } from '../tests/kit.ts'
import { anotherSession, BAND, nodesOf } from '../tests/helpers.ts'
import { keptPals, PAL_MOMENTS, PALS_KEPT } from './ranchlife.js'

const STATS = { haunter: { xp: 21333, food: { value: 90, at: 0 }, happiness: { value: 90, at: 0 } } }
const TICK_MS = 50
const ANSWERED = { turnId: 't', answer: 'ok', durationMs: 1000, isAborted: false, reason: 'answer' } as const

// A session showing Haunter, its store's reads and writes counted by key and by the tick they
// came on, and a read held back for as long as held.until is a promise
async function startedWith($, on, extra: Record<string, unknown> = {}, surface = 'terminal') {
  const saved: Record<string, any> = { mon: 'haunter', stats: structuredClone(STATS), ...extra }
  const clock = mock.clock(on, { now: 0 })
  const reads: Record<string, number> = {}
  const writes: Record<string, number> = {}
  const readAt: Record<string, Set<number>> = {}
  const at = { step: 0 }
  const held: { key: string | null; until: Promise<void> | null } = { key: null, until: null }
  on('store.get', async ($, e) => {
    reads[e.key] = (reads[e.key] ?? 0) + 1
    ;(readAt[e.key] ??= new Set()).add(at.step)
    if (held.until && e.key === held.key) await held.until
    return { value: saved[e.key] }
  })
  on('store.set', ($, e) => {
    writes[e.key] = (writes[e.key] ?? 0) + 1
    saved[e.key] = structuredClone(e.value)
    return { value: undefined }
  })
  on('store.keys', () => ({ value: Object.keys(saved) }))
  on('store.delete', ($, e) => {
    delete saved[e.key]
    return { value: undefined }
  })
  on('env.get', () => ({ value: undefined }))
  on('session.start', () => ({ cwd: '/' }))
  on('session.surfaces', () => ({ value: [surface] }))
  on('command.register', () => ({ value: undefined }))
  on('command.list', () => ({ value: [] }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.close', () => ({ value: undefined }))
  on('ui.toast', () => ({ value: undefined }))
  on('ui.log', () => ({ value: undefined }))
  on('ui.blit', () => ({ value: {} }))
  on('turn.start', ($, e) => ({ turnId: e.turnId }))
  on('turn.complete', () => ({ text: '' }))
  on('agent.list', () => ({ value: [] }))
  on('tool.call', { tool: 'Bash' }, () => ({ result: { stdout: 'ok', stderr: '', interrupted: false } }))
  await $.session.start({ cwd: '/', surface, isInteractive: true })
  return { saved, clock, reads, writes, readAt, at, held }
}
const bash = ($, command = 'true') => $.tool.call({ tool: 'Bash', command })

// How often a key is read over a minute, from a tick the first reads of a session are past
async function readsInAMinute(clock, reads: Record<string, number>, key: string) {
  const before = reads[key] ?? 0
  await clock.advance(60000)
  return (reads[key] ?? 0) - before
}

test('a session alone reads what only another session could have changed far less often', async ($, on) => {
  const { clock, reads } = await startedWith($, on)
  await clock.advance(30000)
  // The buddies another session left, every 10 s rather than every 2 s
  expect(await readsInAMinute(clock, reads, 'buddies')).toBeLessThanOrEqual(7)
  // The quests, read with the rest of the shared progress, every 30 s rather than every 10 s
  expect(await readsInAMinute(clock, reads, 'quests')).toBeLessThanOrEqual(4)
})

test('beside another session, the shared progress and the buddies are read as often as ever', async ($, on) => {
  const { clock, reads, saved } = await startedWith($, on, { sessions: anotherSession(0) })
  await clock.advance(30000)
  // The other session's mark kept fresh, as that session's own beat keeps it
  saved.sessions = { ...saved.sessions, ...anotherSession(30000) }
  expect(await readsInAMinute(clock, reads, 'buddies')).toBeGreaterThanOrEqual(28)
  saved.sessions = { ...saved.sessions, ...anotherSession(90000) }
  expect(await readsInAMinute(clock, reads, 'quests')).toBeGreaterThanOrEqual(6)
})

test("the heavier periodic jobs each come on a tick of their own, never herded onto the minute's", { timeoutMs: 120000 }, async ($, on) => {
  const { clock, at, readAt } = await startedWith($, on)
  await clock.advance(60000)
  for (at.step = 1; at.step <= 2400; at.step++) await clock.advance(TICK_MS)
  const stepsOf = (key: string) => [...(readAt[key] ?? [])].filter((step) => step > 0)
  const halfMinute = 30000 / TICK_MS
  const [trainer, research, garden] = ['trainerLevel', 'research', 'gardenPlots'].map(stepsOf)
  expect(trainer.length).toBeGreaterThanOrEqual(4)
  expect(garden.length).toBeGreaterThanOrEqual(4)
  // None of them on the half minute's or the minute's own tick, where the lighter checks come
  for (const steps of [trainer, research, garden]) expect(steps.filter((step) => step % halfMinute === 0)).toEqual([])
  // The garden's apart from the trainer's count, and the research saved on a tick neither has
  expect(garden.filter((step) => trainer.includes(step))).toEqual([])
  expect(research.filter((step) => !trainer.includes(step) && !garden.includes(step)).length).toBeGreaterThanOrEqual(2)
})

test('a turn that called no tool leaves the tool totals as saved, and one that did writes them once', async ($, on) => {
  const { clock, writes, saved } = await startedWith($, on)
  await clock.advance(1000)
  await $.turn.start({ turnId: 't', text: 'hi' })
  await $.turn.complete(ANSWERED)
  await clock.advance(1000)
  const after = writes.toolTotals ?? 0
  expect(after).toBeLessThanOrEqual(1)
  await $.turn.start({ turnId: 't', text: 'hi' })
  await $.turn.complete(ANSWERED)
  await clock.advance(1000)
  expect(writes.toolTotals ?? 0).toBe(after)
  await $.turn.start({ turnId: 't', text: 'hi' })
  // A test run is one of the calls the totals count
  await bash($, 'npm test')
  await $.turn.complete(ANSWERED)
  await clock.advance(1000)
  expect(writes.toolTotals).toBe(after + 1)
  expect(saved.toolTotals.tests).toBe(1)
})

test("a tool call's result never waits for the save: the Egg's last step is saved beside it", async ($, on) => {
  const egg = { mon: 'pidgey', key: 'pidgey', tier: 'common', variant: 'default', steps: 299, total: 300 }
  const { clock, saved, held } = await startedWith($, on, { egg })
  await clock.advance(1000)
  let release = () => {}
  held.key = 'egg'
  held.until = new Promise<void>((resolve) => (release = resolve))
  // The read of the Egg held back, as a busy disk holds it: the call answers all the same
  const result = await bash($)
  expect(result.result.stdout).toBe('ok')
  expect(saved.egg.ready).toBeUndefined()
  held.until = null
  release()
  await clock.advance(100)
  expect(saved.egg).toMatchObject({ steps: 300, ready: true })
})

const PANE = { plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'pokemon', props: { title: 'Pokémon', isFocused: false, bodyColumns: 53, placement: 'dock', scroll: { offset: 0, bodyRows: 60 }, view: {} } }
const picturesIn = async (view) => nodesOf(await view.drawn()).filter((n) => n.type === 'Svg').length

test("a pane whose draw fails leaves the scene on the band, and draws again when tried a while later", async ($, on) => {
  const { clock } = await startedWith($, on, {}, 'desktop')
  const band = await $.ui.mount({ ...BAND, surface: 'desktop' })
  await clock.advance(100)
  expect(await picturesIn(band)).toBeGreaterThan(0)
  // A pane told nothing of its rows, which its draw can't do without
  const broken = await $.ui.mount({ ...PANE, props: { ...PANE.props, scroll: undefined } })
  await clock.advance(100)
  expect(await picturesIn(broken)).toBe(0)
  expect(await picturesIn(band)).toBeGreaterThan(0)
  await broken.unmount()
  // Not tried again right away, so a pane that keeps failing never draws in a loop
  const early = await $.ui.mount(PANE)
  await clock.advance(100)
  expect(await picturesIn(early)).toBe(0)
  expect(await picturesIn(band)).toBeGreaterThan(0)
  await early.unmount()
  await clock.advance(5000)
  const pane = await $.ui.mount(PANE)
  await clock.advance(100)
  expect(await picturesIn(pane)).toBeGreaterThan(0)
  expect(await picturesIn(band)).toBe(0)
})

test('the Ranch keeps its pairs on their way to friends to a number, the fewest moments and oldest let go first, friends always kept', () => {
  const pals: Record<string, number> = { 'abra+eevee': PAL_MOMENTS }
  for (let i = 0; i < PALS_KEPT; i++) pals['a' + i + '+b'] = 2
  pals['old+one'] = 1
  pals['new+one'] = 1
  const kept = keptPals(pals)
  expect(Object.keys(kept)).toHaveLength(PALS_KEPT + 1)
  expect(kept['abra+eevee']).toBe(PAL_MOMENTS)
  expect(kept['old+one']).toBeUndefined()
  expect(kept['new+one']).toBeUndefined()
  // Under the number, nothing is let go
  const few = { 'a+b': 1, 'c+d': 3 }
  expect(keptPals(few)).toBe(few)
})
