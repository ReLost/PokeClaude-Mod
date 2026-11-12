import { test, expect, mock } from '../tests/kit.ts'
import { BAND, startedWith } from '../tests/helpers.ts'
import { skyOf } from './weather.js'

const at = (hour: number) => new Date(2026, 9, 28, hour, 30).getTime()
const STATS = { haunter: { xp: 21333, food: { value: 90, at: 0 }, happiness: { value: 90, at: 0 } } }
// The dark theme's inks for a faint star, rain, and the rainbow's red
const STAR = 'fill="#c8c8e8"'
const RAIN = 'fill="#6a9ad8"'
const RAINBOW = 'fill="#e8504a"'
const MOON = 'fill="#f4ecc0"'

// A session showing Haunter on the desktop at the hour given, with the weather on, whose
// Bash calls fail when they say FAIL
async function startedAt($, on, hour: number) {
  const saved: Record<string, any> = { mon: 'haunter', wander: false, bugs: false, weather: true, stats: structuredClone(STATS) }
  const clock = mock.clock(on, { now: at(hour) })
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
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 1000, tokens: 100, percent: 10 }, rateLimits: [] } }))
  on('command.register', () => ({ value: undefined }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.close', () => ({ value: undefined }))
  on('ui.toast', () => ({ value: undefined }))
  on('ui.log', () => ({ value: undefined }))
  on('ui.blit', () => ({ value: {} }))
  on('turn.complete', () => ({ text: '' }))
  on('agent.list', () => ({ value: [] }))
  on('tool.call', { tool: 'Bash' }, (_, e) =>
    String(e.command).includes('FAIL') ? { isError: true as const, result: 'Exit code 1', text: 'Exit code 1' } : { result: { stdout: 'ok', stderr: '', interrupted: false } },
  )
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const view = await $.ui.mount({
    plugin: 'pokeclaude-mod',
    surface: 'desktop',
    component: 'Pane',
    requestId: 'pokemon',
    props: { title: 'Pokémon', isFocused: false, bodyColumns: 53, placement: 'dock', scroll: { offset: 0, bodyRows: 30 }, view: {} },
  })
  const find = (node) => {
    if (!node || typeof node !== 'object') return null
    if (node.type === 'Svg') return (node.props ?? node).source
    for (const child of node.children ?? node.props?.children ?? []) {
      const found = find(child)
      if (found) return found
    }
    return null
  }
  return { saved, clock, svg: async () => find(await view.drawn()) }
}

test('the sky is clear by day, warm at dawn and dusk, and starry at night', () => {
  expect([3, 6, 12, 18, 23].map((hour) => skyOf(at(hour)))).toEqual(['night', 'dawn', 'day', 'dusk', 'night'])
})

test('at night stars and the moon show behind the mon, and by day none', async ($, on) => {
  const night = await startedAt($, on, 23)
  await night.clock.advance(200)
  expect(await night.svg()).toContain(STAR)
})

test('by day the sky stays empty', async ($, on) => {
  const day = await startedAt($, on, 12)
  await day.clock.advance(200)
  expect(await day.svg()).not.toContain(STAR)
})

// The desktop band at the hour given, with the weather on, and its backdrop's picture, if any
async function bandBackdrop($, on, hour: number) {
  const saved: Record<string, any> = { mon: 'haunter', wander: false, pane: false, bugs: false, weather: true, stats: structuredClone(STATS) }
  const { clock } = await startedWith($, on, saved, at(hour))
  const band = await $.ui.mount({ ...BAND, surface: 'desktop' })
  await clock.advance(200)
  const drawn = JSON.stringify(await band.drawn())
  const alt = drawn.indexOf('"alt":"Event decorations"')
  return alt === -1 ? null : drawn.slice(drawn.lastIndexOf('"source"', alt), alt).replaceAll('\\"', '"')
}

test("at night the desktop band's stars run on behind its left side, without a second moon", async ($, on) => {
  const backdrop = await bandBackdrop($, on, 23)
  expect(backdrop).toContain(STAR)
  expect(backdrop).not.toContain(MOON)
})

test("by day the desktop band has no sky behind its left side", async ($, on) => {
  expect(await bandBackdrop($, on, 12)).toBeNull()
})

test('three failed calls in a few minutes bring rain, and a test run that passes a rainbow', async ($, on) => {
  const { clock, svg } = await startedAt($, on, 12)
  for (let k = 0; k < 2; k++) await $.tool.call({ tool: 'Bash', command: 'make FAIL' })
  await clock.advance(200)
  expect(await svg()).not.toContain(RAIN)
  await $.tool.call({ tool: 'Bash', command: 'make FAIL' })
  await clock.advance(200)
  expect(await svg()).toContain(RAIN)
  await $.tool.call({ tool: 'Bash', command: 'npm test' })
  await clock.advance(200)
  expect(await svg()).not.toContain(RAIN)
  expect(await svg()).toContain(RAINBOW)
  await clock.advance(11000)
  expect(await svg()).not.toContain(RAINBOW)
})

test('Professor Oak tells once what rain, a downpour, and a rainbow are, the first time each comes', async ($, on) => {
  const { saved, clock, svg } = await startedAt($, on, 12)
  for (let k = 0; k < 3; k++) await $.tool.call({ tool: 'Bash', command: 'make FAIL' })
  await clock.advance(200)
  expect(saved.oakNews).toEqual(['lore:rain'])
  for (let k = 0; k < 3; k++) await $.tool.call({ tool: 'Bash', command: 'make FAIL' })
  await clock.advance(200)
  expect(saved.oakNews).toEqual(['lore:rain', 'lore:downpour'])
  await $.tool.call({ tool: 'Bash', command: 'npm test' })
  await clock.advance(200)
  expect(saved.oakNews).toEqual(['lore:rain', 'lore:downpour', 'lore:rainbow'])
  expect(saved.loreTold).toEqual(['rain', 'downpour', 'rainbow'])
  // Rain again is told no more
  saved.oakNews = []
  for (let k = 0; k < 3; k++) await $.tool.call({ tool: 'Bash', command: 'make FAIL' })
  await clock.advance(200)
  expect(await svg()).toContain(RAIN)
  expect(saved.oakNews).toEqual([])
})

test("the first rain into a full queue of Oak's news is kept, the oldest news making way", async ($, on) => {
  const { saved, clock } = await startedAt($, on, 12)
  saved.oakNews = ['travel', 'key:Great Ball', 'badge:brock:1', 'fame', 'story:tower', 'badge:misty:2', 'badge:surge:3', 'badge:erika:4']
  for (let k = 0; k < 3; k++) await $.tool.call({ tool: 'Bash', command: 'make FAIL' })
  await clock.advance(200)
  expect(saved.oakNews).toEqual(['key:Great Ball', 'badge:brock:1', 'fame', 'story:tower', 'badge:misty:2', 'badge:surge:3', 'badge:erika:4', 'lore:rain'])
})

test('/pokemon weather turns the sky off and on', async ($, on) => {
  const { saved, clock, svg } = await startedAt($, on, 23)
  expect((await $.command.run({ command: 'pokemon', args: 'weather' })).text).toBe('Weather is off. The sky stays clear.')
  expect(saved.weather).toBe(false)
  await clock.advance(200)
  expect(await svg()).not.toContain(STAR)
})
