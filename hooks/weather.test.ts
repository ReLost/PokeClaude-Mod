import { test, expect, mock } from '../tests/kit.ts'
import { BAND, startedWith } from '../tests/helpers.ts'
import { rainStamps, skyOf } from './weather.js'
import { S } from './state.js'
import { drawScene } from './band.js'
import { bandRows, homeX, sceneColumns } from './layout.js'
import { frameNow } from './scene.js'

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

test('the drops fall from starts scattered by column, never in slanting rows, however tall the strip', () => {
  try {
    Object.assign(S, { weatherOn: true, rainUntil: Infinity, tick: 50 })
    for (let pixels = 10; pixels <= 80; pixels++) {
      const ys = rainStamps(120, pixels, 50, at(12)).map((drop) => drop.y)
      // How far down each drop is from the one a column of drops to its left
      const steps = new Set(ys.slice(1).map((y, k) => (y - ys[k] + pixels + 2) % (pixels + 2)))
      expect(steps.size).toBeGreaterThan(5)
    }
  } finally {
    S.rainUntil = 0
  }
})

// No drop inside the one bubble drawn, over a while of rain
function dryInBubble() {
  let fell = 0
  for (let k = 0; k < 60; k++) {
    S.tick++
    const { at: pixel } = frameNow(true)
    const bubble: number[][] = []
    const rain: number[][] = []
    for (let py = 0; py < bandRows() * 2; py++) {
      for (let cx = 0; cx < sceneColumns(); cx++) {
        if (pixel(cx, py) === S.ink.bubble) bubble.push([cx, py])
        if (pixel(cx, py) === S.ink.rain) rain.push([cx, py])
      }
    }
    expect(bubble.length).toBeGreaterThan(10)
    // Its outline's top row, the tail beside it left out, a pixel short of each side
    const row = bubble.filter((p) => p[1] === Math.min(...bubble.map((q) => q[1])))
    const [left, right] = [Math.min(...row.map((p) => p[0])) - 1, Math.max(...row.map((p) => p[0])) + 1]
    const [top, base] = [Math.min(...bubble.map((p) => p[1])), Math.max(...bubble.map((p) => p[1]))]
    expect(rain.filter(([x, y]) => x >= left && x <= right && y >= top && y <= base)).toEqual([])
    fell += rain.length
  }
  expect(fell).toBeGreaterThan(0)
}
const RAIN_SCENE = { mon: 'charmander', variant: 'default', stats: { charmander: { xp: 50000 } }, weatherOn: true, wild: null, visitor: null, attack: null, food: null, trick: null, evolving: null, trainerWalk: null, working: false, wander: false, idleMove: null, tick: 5000, lastActive: 5000, alertUntil: 0, reactionUntil: 0 }
function rainScene(more: Record<string, unknown> = {}) {
  const elements = new Proxy({}, { get: (_, k) => (props) => ({ k, props }) })
  Object.assign(S, { ...RAIN_SCENE, nowMs: at(12) })
  drawScene(elements, { surface: 'desktop', requestId: 'rain' }, { maxRows: 60, bodyColumns: 80, fill: true })
  S.x = homeX()
  Object.assign(S, { rainUntil: S.tick + 100000, ...more })
}

test("no drop falls through a bubble, its outline hollow as it is, the mon's own nor a visitor's heart", () => {
  try {
    rainScene({ comfortUntil: S.tick + 100000 })
    dryInBubble()
    // A friend's partner over, hearting the mon, the mon's own bubble gone
    rainScene({ comfortUntil: 0, visitor: { name: 'Misty', mon: 'psyduck', variant: 'default', start: 0, stop: 0, stay: 1000000 } })
    S.tick = 6000
    dryInBubble()
  } finally {
    Object.assign(S, { rainUntil: 0, comfortUntil: 0, visitor: null, weatherOn: false })
  }
})
