import { test, expect } from '../tests/kit.ts'
import { PANE, run, startedWith } from '../tests/helpers.ts'

// The height the scene's picture grows to at most, from the first Svg drawn in the pane: its
// width also takes the strip's columns, which a smaller size widens
const tallest = (tree) => Number(JSON.stringify(tree).match(/<svg width=\\"\d+\\" height=\\"(\d+)\\"/)?.[1])

test('/pokemon monsize sets how big the mon grows at most on the desktop, saves it, and medium is the default', async ($, on) => {
  // No size saved, as the kit would answer big for one unsaid
  const saved: Record<string, any> = { mon: 'pikachu', monSize: null }
  const { clock } = await startedWith($, on, saved, 0)
  const pane = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await clock.advance(200)
  expect(await run($, 'monsize')).toBe('On the desktop the mon grows at most medium. Sizes: large, big, medium, small.')
  const medium = tallest(await pane.drawn())
  expect(medium).toBeGreaterThan(0)
  expect(await run($, 'monsize small')).toBe('On the desktop the mon grows at most small.')
  expect(saved.monSize).toBe('small')
  await clock.advance(200)
  const small = tallest(await pane.drawn())
  expect(small / medium).toBeLessThan(0.75)
  expect(await run($, 'monsize large')).toBe('On the desktop the mon grows at most large.')
  await clock.advance(200)
  expect(tallest(await pane.drawn())).toBeGreaterThan(medium)
  expect(await run($, 'monsize huge')).toBe('Unknown size "huge". Try one of: large, big, medium, small.')
})

test('a saved mon size holds in the next session', async ($, on) => {
  await startedWith($, on, { mon: 'pikachu', monSize: 'medium' }, 0)
  expect(await run($, 'monsize')).toMatch(/at most medium\./)
})
