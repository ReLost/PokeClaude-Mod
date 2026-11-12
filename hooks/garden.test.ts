import { test, expect, mock } from '../tests/kit.ts'
import { GARDEN_BERRIES, gardenOf, pickSeed, stageOf, withWater } from './garden.js'

const STATS = { haunter: { xp: 21333, food: { value: 50, at: 0 }, happiness: { value: 90, at: 0 } } }
const TAB = { title: 'Garden', isFocused: false, bodyColumns: 60, placement: 'tab', scroll: { offset: 0, bodyRows: 40 }, view: {} }

// A session showing Haunter on the desktop, whose Bash calls work but for `false`
async function startedWith($, on, extra: Record<string, unknown> = {}) {
  const saved: Record<string, any> = { mon: 'haunter', stats: structuredClone(STATS), ...extra }
  const toasts: string[] = []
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
  on('tool.call', { tool: 'Bash' }, (_, e) => (e.command === 'false' ? { isError: true as const, result: 'Exit code 1', text: 'Exit code 1' } : { result: { stdout: 'ok', stderr: '', interrupted: false } }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  return { saved, toasts, clock }
}

const run = async ($, args: string) => (await $.command.run({ command: 'pokemon', args })).text
const bash = ($, command: string) => $.tool.call({ tool: 'Bash', command })

test('a garden as saved keeps three sound plots, water fills the planted ones up to ripe, and seeds come by weight', () => {
  expect(gardenOf(undefined).plots).toEqual([{ berry: null, water: 0 }, { berry: null, water: 0 }, { berry: null, water: 0 }])
  expect(gardenOf({ plots: [{ berry: 'oran', water: 999 }, { berry: 'mango', water: 3 }] }).plots).toEqual([{ berry: 'oran', water: 400 }, { berry: null, water: 0 }, { berry: null, water: 0 }])
  const watered = withWater({ plots: [{ berry: 'oran', water: 399 }, { berry: null, water: 0 }, { berry: 'sitrus', water: 10 }] }, 5)
  expect(watered.plots).toEqual([{ berry: 'oran', water: 400 }, { berry: null, water: 0 }, { berry: 'sitrus', water: 15 }])
  expect([0, 0.2, 0.5, 0.8].map((w) => stageOf({ berry: 'oran', water: w * 400 }))).toEqual([1, 1, 2, 3])
  expect(stageOf({ berry: 'oran', water: 400 })).toBe(4)
  expect(stageOf({ berry: null, water: 0 })).toBe(0)
  expect(pickSeed(0)).toBe('oran')
  expect(pickSeed(0.999)).toBe('sitrus')
  expect(Object.keys(GARDEN_BERRIES)).toEqual(['oran', 'pecha', 'razz', 'sitrus'])
})

test('auto garden plants every plot, work waters them, and a ripe one is picked into the bag and planted again', async ($, on) => {
  const { saved, toasts, clock } = await startedWith($, on)
  await clock.advance(30000)
  expect(saved.garden.plots.every((p) => GARDEN_BERRIES[p.berry] && p.water === 0)).toBe(true)
  await bash($, 'ok')
  await bash($, 'ok')
  await bash($, 'false')
  await clock.advance(30000)
  expect(saved.garden.plots.map((p) => p.water)).toEqual([2, 2, 2])
  saved.garden = { plots: [{ berry: 'oran', water: 399 }, saved.garden.plots[1], saved.garden.plots[2]] }
  await bash($, 'ok')
  await clock.advance(30000)
  expect(saved.bag['Oran Berry']).toBeGreaterThanOrEqual(2)
  expect(saved.garden.plots[0].water).toBe(0)
  expect(GARDEN_BERRIES[saved.garden.plots[0].berry]).toBeDefined()
  expect(toasts.find((t) => t.startsWith('🧺 You picked'))).toMatch(/^🧺 You picked [23] Oran Berries from your garden\.$/)
})

test('with auto garden off, the Garden tab plants a berry and picks the ripe ones at a press', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { autoGarden: false, garden: { plots: [{ berry: null, water: 0 }, { berry: 'pecha', water: 400 }, { berry: null, water: 0 }] } })
  await clock.advance(30000)
  expect(saved.garden.plots[0].berry).toBeNull()
  const tab = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'garden', props: TAB })
  await tab.press({ key: 'garden-plant-razz', in: 'garden-plant' })
  expect(saved.garden.plots[0]).toEqual({ berry: 'razz', water: 0 })
  await tab.press({ key: 'garden-harvest', in: 'garden-harvest' })
  expect(saved.bag['Pecha Berry']).toBeGreaterThanOrEqual(2)
  expect(saved.garden.plots[1]).toEqual({ berry: null, water: 0 })
  expect(await run($, 'garden')).toContain('Plot 1: Razz Berry, 0/600 💧')
  expect(await run($, 'autogarden')).toMatch(/^Auto garden is on/)
  expect(saved.autoGarden).toBe(true)
})

test('a feed uses a berry from the garden first, which fills twice as much', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { bag: { 'Sitrus Berry': 1 } })
  expect(await run($, 'feed')).toBe('You toss Haunter a sitrus berry 🍋 from your garden')
  expect(saved.bag).toEqual({})
  await clock.advance(10000)
  expect(saved.stats.haunter.food.value).toBeGreaterThan(85)
  // With none left, a feed tosses a berry from nowhere, as ever
  expect(await run($, 'feed')).not.toContain('from your garden')
})

test('Cozy mode sets the garden aside: work waters nothing, the feed keeps the garden berries, and the garden waits as it was', async ($, on) => {
  const garden = { plots: [{ berry: 'oran', water: 10 }, { berry: null, water: 0 }, { berry: 'razz', water: 5 }] }
  // Its own auto feed off, so the feed below is yours
  const { saved, clock } = await startedWith($, on, { mode: 'cozy', cozyAutos: { feed: false }, garden: structuredClone(garden), bag: { 'Oran Berry': 2 } })
  await bash($, 'ok')
  await clock.advance(30000)
  expect(saved.garden).toEqual(garden)
  expect(await run($, 'garden')).toBe('The garden and its berries are set aside in Cozy mode. /pokemon mode trainer brings them back as they were.')
  await run($, 'feed')
  expect(saved.bag['Oran Berry']).toBe(2)
  const tab = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'garden', props: TAB })
  expect(JSON.stringify(await tab.drawn())).toContain('The garden and its berries are set aside in Cozy mode.')
})
