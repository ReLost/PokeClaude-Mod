import { test, expect, mock } from '../tests/kit.ts'
import { startSession } from '../tests/helpers.ts'

// The text and the Svg a desktop pane bodyColumns wide draws
async function desktopPane($, on, bodyColumns: number) {
  mock.store(on)
  mock.clock(on)
  await startSession($, on)
  const pane = await $.ui.mount({
    plugin: 'pokeclaude-mod',
    surface: 'desktop',
    component: 'Pane',
    requestId: 'pokemon',
    props: { title: 'Pokémon', isFocused: false, bodyColumns, placement: 'dock', scroll: { offset: 0, bodyRows: 60 }, view: {} },
  })
  const texts: string[] = []
  let svg
  const walk = (node) => {
    if (typeof node === 'string') return texts.push(node)
    if (!node || typeof node !== 'object') return
    if (node.type === 'Svg') svg = node.props ?? node
    for (const child of node.children ?? node.props?.children ?? []) walk(child)
  }
  walk(await pane.drawn())
  return { text: texts.join('\n'), svg }
}

test('a narrow desktop pane still shows the level and meters', async ($, on) => {
  expect((await desktopPane($, on, 53)).text).toContain('Lv')
})

test('a desktop pane narrower than the scene still shows the level and meters', async ($, on) => {
  expect((await desktopPane($, on, 30)).text).toContain('Lv')
})

test('a wide desktop pane shows the level and meters', async ($, on) => {
  expect((await desktopPane($, on, 200)).text).toContain('Lv')
})

test('the desktop image has no fixed size, so it fills the width beside the meters', async ($, on) => {
  const { svg } = await desktopPane($, on, 53)
  expect(svg.width).toBeUndefined()
  expect(svg.height).toBeUndefined()
})
