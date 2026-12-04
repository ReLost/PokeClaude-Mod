import { test, expect, mock } from '../tests/kit.ts'
import { cardHtml } from './card.js'
import { festiveStamps, hatStamps } from './festive.js'
import { S } from './state.js'

const STATS = { haunter: { xp: 21333, food: { value: 90, at: 0 }, happiness: { value: 90, at: 0 } } }
const HALLOWEEN = new Date(2026, 9, 28, 12, 0).getTime()
const WINTER = new Date(2026, 11, 22, 12, 0).getTime()
const NEW_YEAR = new Date(2027, 0, 1, 12, 0).getTime()
const PLAIN = new Date(2026, 5, 10, 12, 0).getTime()
// A pumpkin, the witch's hat, the Santa hat, and the party hat
const PUMPKIN = 'fill="#f08a2a"'
const WITCH_HAT = 'fill="#3a2050"'
const SANTA_HAT = 'fill="#d83a3a"'
const PARTY_HAT = 'fill="#e04ab0"'

// A session showing Haunter on the desktop at now, with events as given and the weather
// off, so only the event's dressing tells in the picture
async function startedAt($, on, now: number, events = true, extra: Record<string, unknown> = {}) {
  const saved: Record<string, any> = { mon: 'haunter', wander: false, bugs: false, weather: false, events, stats: structuredClone(STATS), ...extra }
  const titles: string[] = []
  const clock = mock.clock(on, { now })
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
  on('ui.open', ($, e) => {
    if (e.id === 'pokemon') titles.push(e.title)
    return { value: { isPlaced: true } }
  })
  on('ui.close', () => ({ value: undefined }))
  on('ui.toast', () => ({ value: undefined }))
  on('ui.log', () => ({ value: undefined }))
  on('ui.blit', () => ({ value: {} }))
  on('turn.complete', () => ({ text: '' }))
  on('agent.list', () => ({ value: [] }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  // With the mon on the band there's no pane to draw
  const view = saved.pane === false ? null : await $.ui.mount({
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
  await clock.advance(200)
  return { saved, clock, titles, svg: async () => find(await view?.drawn()) }
}

// The desktop's band
async function band($, on, now: number, maxRows = 20) {
  on('ui.render', () => ({ type: 'Text', props: {}, children: ['drawn by Claude Code'] }))
  const started = await startedAt($, on, now, true, { pane: false })
  const view = await $.ui.mount({
    plugin: 'pokeclaude-mod', surface: 'desktop', component: 'AbovePrompt', requestId: 'band', viewport: { columns: 120, rows: 40 },
    props: { hasSurvey: false, isWorking: false, maxRows, bodyColumns: 120, scroll: { offset: 0, bodyRows: maxRows }, view: {} },
  })
  await started.clock.advance(200)
  const svgs = async () => {
    const found: any[] = []
    const walk = (node) => {
      if (!node || typeof node !== 'object') return
      if (node.type === 'Svg') found.push(node.props ?? node)
      for (const child of node.children ?? node.props?.children ?? []) walk(child)
    }
    walk(await view.drawn())
    return found
  }
  return { ...started, svgs }
}

test("on the desktop's band an event's decorations run on behind its left side, at the scene's size", async ($, on) => {
  const { svgs } = await band($, on, HALLOWEEN)
  const backdrop = (await svgs()).find((s) => s.alt === 'Event decorations')
  expect(backdrop).toBeDefined()
  expect(backdrop.source).toContain(PUMPKIN)
  expect(backdrop.width).toBe(480)
})

test("a band too short for the mon shrinks the decorations behind it as it shrinks the scene", async ($, on) => {
  const { svgs } = await band($, on, HALLOWEEN, 6)
  const all = await svgs()
  const backdrop = all.find((s) => s.alt === 'Event decorations')
  const scene = all.find((s) => s.alt === 'Haunter')
  expect(backdrop).toBeDefined()
  expect(backdrop.height).toBe(scene.height)
  expect(backdrop.width).toBeLessThan(480)
})

test("a narrow scene gets one of the event's things every day of it, and none only with no room for any", () => {
  S.eventsOn = true
  const pixels = 24
  const groundOf = (stamps) => stamps.filter((s) => s.y + s.rows.length === pixels)
  for (let day = 24; day <= 31; day++) {
    const ms = new Date(2026, 9, day, 12).getTime()
    const ground = groundOf(festiveStamps(40, pixels, 0, ms, { upTo: 8, salt: 0 }))
    expect(ground.length).toBeGreaterThan(0)
    expect(ground.every((s) => s.x + s.rows[0].length <= 8)).toBe(true)
    expect(groundOf(festiveStamps(40, pixels, 0, ms, { upTo: 3, salt: 0 }))).toEqual([])
  }
})

test('a band with no event on draws no decorations behind it', async ($, on) => {
  const { svgs } = await band($, on, PLAIN)
  expect((await svgs()).some((s) => s.alt === 'Event decorations')).toBe(false)
})

test('in Halloween pumpkins sit on the ground by day and the mon wears a witch\'s hat', async ($, on) => {
  const { svg } = await startedAt($, on, HALLOWEEN)
  expect(await svg()).toContain(PUMPKIN)
  expect(await svg()).toContain(WITCH_HAT)
})

test('in Winter the mon wears a Santa hat', async ($, on) => {
  expect(await (await startedAt($, on, WINTER)).svg()).toContain(SANTA_HAT)
})

test('at New Year the mon wears a party hat', async ($, on) => {
  expect(await (await startedAt($, on, NEW_YEAR)).svg()).toContain(PARTY_HAT)
})

test('with events off the scene wears nothing of the event', async ($, on) => {
  const off = await (await startedAt($, on, HALLOWEEN, false)).svg()
  expect(off).not.toContain(PUMPKIN)
  expect(off).not.toContain(WITCH_HAT)
})

test('on a day of no event the scene wears nothing of one', async ($, on) => {
  const plain = await (await startedAt($, on, PLAIN)).svg()
  for (const look of [PUMPKIN, WITCH_HAT, SANTA_HAT, PARTY_HAT]) expect(plain).not.toContain(look)
})

test('the mon\'s tab wears the event\'s icon, and loses it as events are turned off', async ($, on) => {
  const { titles, clock } = await startedAt($, on, HALLOWEEN)
  expect(titles.at(-1)).toBe('Pokémon 🎃\u00a0')
  await $.command.run({ command: 'pokemon', args: 'events' })
  await clock.advance(5000)
  expect(titles.at(-1)).toBe('Pokémon\u00a0')
})

test('the hat sits centered on the head, its brim on the head\'s highest pixel under it', () => {
  S.eventsOn = true
  // A head of columns 3 to 6 whose top is at row 4, drawn from column 10 and row 2
  const pixel = (px: number, py: number) => (px >= 3 && px <= 6 && py >= 4 ? 1 : null)
  const [hat] = hatStamps(HALLOWEEN, { pixel, width: 10, height: 10, left: 10, top: 2, head: [13, 16] })
  expect(hat.x).toBe(12)
  expect(hat.y + hat.rows.length - 1).toBe(2 + 4)
  expect(hatStamps(PLAIN, { pixel, width: 10, height: 10, left: 10, top: 2, head: [13, 16] })).toEqual([])
})

test('the Trainer Card names the event on when it is saved', () => {
  expect(cardHtml({}, HALLOWEEN)).toContain('Trainer Card · 🎃 Halloween')
  expect(cardHtml({ events: false }, HALLOWEEN)).not.toContain('Halloween')
  expect(cardHtml({}, PLAIN)).not.toContain('Trainer Card · ')
})

test("on Valentine's Day the mon wears a bow", async ($, on) => {
  expect(await (await startedAt($, on, new Date(2027, 1, 14, 12, 0).getTime())).svg()).toContain('fill="#ff7aa8"')
})

test('on April Fools the mon wears dark glasses over its eyes', async ($, on) => {
  expect(await (await startedAt($, on, new Date(2027, 3, 1, 12, 0).getTime())).svg()).toContain('fill="#1a1a24"')
})
