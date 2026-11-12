import { test, expect, mock } from '../tests/kit.ts'
import { DOZE_STAGE, isDozing, tirednessOf } from './fatigue.js'
import { homeX } from './layout.js'
import { S } from './state.js'
import { careOf, turnXp } from './levels.js'

const STATS = { haunter: { xp: 21333, food: { value: 90, at: 0 }, happiness: { value: 90, at: 0 } } }
const WOKE = 'Haunter wakes up refreshed! Well rested, it earns half again the XP for 10 turns.'
// The Zs over a sleeping mon, on the dark theme
const Z = 'fill="#e8e8ff"'

// A session showing Haunter on the desktop, whose context is context.percent full
async function startedWith($, on) {
  const saved: Record<string, any> = { mon: 'haunter', wander: false, stats: structuredClone(STATS) }
  const toasts: string[] = []
  const context = { percent: 10 }
  const clock = mock.clock(on, { now: 0 })
  on('store.get', ($, e) => ({ value: saved[e.key] }))
  on('store.set', ($, e) => {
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
  on('session.surfaces', () => ({ value: ['terminal'] }))
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 1000, tokens: context.percent * 10, percent: context.percent }, rateLimits: [] } }))
  on('command.register', () => ({ value: undefined }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.close', () => ({ value: undefined }))
  on('ui.toast', ($, e) => {
    // A toast of several, as the mod groups a burst, counts as each of them
    toasts.push(...e.text.split('\n'))
    return { value: undefined }
  })
  on('ui.log', () => ({ value: undefined }))
  on('ui.blit', () => ({ value: {} }))
  on('turn.complete', () => ({ text: '' }))
  on('agent.list', () => ({ value: [] }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const view = await $.ui.mount({
    plugin: 'pokeclaude-mod',
    surface: 'desktop',
    component: 'Pane',
    requestId: 'pokemon',
    props: { title: 'Pokémon', isFocused: false, bodyColumns: 53, placement: 'dock', scroll: { offset: 0, bodyRows: 60 }, view: {} },
  })
  const svg = async () => {
    const find = (node) => {
      if (!node || typeof node !== 'object') return null
      if (node.type === 'Svg') return (node.props ?? node).source
      for (const child of node.children ?? node.props?.children ?? []) {
        const found = find(child)
        if (found) return found
      }
      return null
    }
    return find(await view.drawn())
  }
  const card = async () => {
    const find = (node) => {
      if (!node || typeof node !== 'object') return null
      if (node.type === 'Client' && (node.key ?? node.props?.key) === 'touch-haunter') return (node.props ?? node).props.spots[0].card
      for (const child of node.children ?? node.props?.children ?? []) {
        const found = find(child)
        if (found) return found
      }
      return null
    }
    return find(await view.drawn())
  }
  return { toasts, clock, context, svg, card, saved, view }
}

test('the mon tires a stage past 60, 80, and 95 percent of the context', () => {
  expect([0, 59, 60, 79, 80, 94, 95, 100].map(tirednessOf)).toEqual([0, 0, 1, 1, 2, 2, 3, 3])
})

test("a tired mon dozes beside a sleeping foe, and wakes for one awake, a Poké Flute's Snorlax among them", () => {
  Object.assign(S, { mon: 'haunter', columns: 80, tiredness: DOZE_STAGE, working: false, stats: structuredClone(STATS) })
  S.x = homeX()
  S.wild = { mon: 'snorlax', phase: 'battle', asleep: true }
  expect(isDozing()).toBe(true)
  S.wild = { ...S.wild, asleep: false }
  expect(isDozing()).toBe(false)
  // A foe at a buddy's row isn't in front of it
  S.wild = { ...S.wild, to: 'buddy' }
  expect(isDozing()).toBe(true)
  S.wild = null
  expect(isDozing()).toBe(true)
})

test('a nearly full context sends the mon to doze, and says once that /compact would help', { timeoutMs: 30000 }, async ($, on) => {
  const { toasts, clock, context, svg } = await startedWith($, on)
  await clock.advance(6000)
  expect(await svg()).not.toContain(Z)
  context.percent = 96
  await clock.advance(6000)
  expect(toasts).toContain('Haunter can barely keep its eyes open. /compact would refresh it.')
  expect(await svg()).toContain(Z)
  await clock.advance(30000)
  expect(toasts.filter((t) => t.includes('/compact would refresh it'))).toHaveLength(1)
})

test('a context emptied, by a compact or as /clear does, wakes the tired mon refreshed', async ($, on) => {
  const { toasts, clock, context } = await startedWith($, on)
  context.percent = 85
  await clock.advance(6000)
  context.percent = 3
  await clock.advance(6000)
  expect(toasts.at(-1)).toBe(WOKE)
})

test('the more tired the mon was, the longer it stays rested: 5, 10, or 15 turns', async ($, on) => {
  const { toasts, clock, context } = await startedWith($, on)
  context.percent = 65
  await clock.advance(6000)
  context.percent = 3
  await clock.advance(6000)
  expect(toasts.at(-1)).toBe('Haunter wakes up refreshed! Well rested, it earns half again the XP for 5 turns.')
  context.percent = 96
  await clock.advance(6000)
  context.percent = 3
  await clock.advance(6000)
  expect(toasts.at(-1)).toBe('Haunter wakes up refreshed! Well rested, it earns half again the XP for 15 turns.')
})

test('a mon that was never tired wakes no one up as the context empties', async ($, on) => {
  const { toasts, clock, context } = await startedWith($, on)
  context.percent = 40
  await clock.advance(6000)
  context.percent = 3
  await clock.advance(6000)
  expect(toasts.filter((t) => t.includes('refreshed'))).toHaveLength(0)
})

test('a tired mon yawns now and then, a wavy line in its bubble', { timeoutMs: 30000 }, async ($, on) => {
  const { clock, context, svg } = await startedWith($, on)
  // The thinking dots' ink, which a yawn's line is drawn in
  const wave = 'fill="#9a9ab0"'
  await clock.advance(6000)
  expect(await svg()).not.toContain(wave)
  context.percent = 65
  let yawned = false
  for (let k = 0; k < 120 && !yawned; k++) {
    await clock.advance(500)
    yawned = (await svg()).includes(wave)
  }
  expect(yawned).toBe(true)
})

test('the card and /pokemon stats say how tired the mon is, and how full the context', async ($, on) => {
  const { clock, context, card } = await startedWith($, on)
  expect((await card()).at(-1)).toBe('Friendship 97/255, wary of you')
  await clock.advance(6000)
  expect((await card()).at(-1)).toBe('Wide awake, context ~10% full')
  context.percent = 77
  await clock.advance(6000)
  // The card tells it to the nearest 10%, /pokemon stats to the percent
  expect((await card()).at(-1)).toBe('Sleepy, context ~80% full')
  expect((await $.command.run({ command: 'pokemon', args: 'stats' })).text).toContain('\n  Context     Sleepy, context 77% full\n')
})

test('woken from tiredness, the mon is rested and earns half again the XP for ten turns', async ($, on) => {
  const { clock, context, saved, view } = await startedWith($, on)
  context.percent = 85
  await clock.advance(6000)
  context.percent = 3
  await clock.advance(6000)
  expect(saved.rested).toBe(10)
  const before = saved.stats.haunter.xp
  await $.turn.complete({ turnId: 't', answer: 'ok', durationMs: 1000, isAborted: false, reason: 'answer' })
  expect(saved.stats.haunter.xp - before).toBe(Math.round(turnXp({ level: 27, durationMs: 1000, care: careOf(90, 90) }) * 1.5))
  expect(saved.rested).toBe(9)
  expect((await $.command.run({ command: 'pokemon', args: 'stats' })).text).toContain('\n  Rested      Half again the XP for 9 more turns\n')
  // And under the mon's level in the pane, as a Lucky Egg's turns are
  await clock.advance(1000)
  expect(JSON.stringify(await view.drawn())).toMatch(/"💤",[^↑]{0,80}"success"[^↑]{0,40}"↑"[^9]{0,20}" 9"/)
})
