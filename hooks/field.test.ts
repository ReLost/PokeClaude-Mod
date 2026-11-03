import { test, expect } from '../tests/kit.ts'
import Field from './field-client.js'

// A Client's surface drawing plain objects, its state kept by hand
function surfaceOf() {
  const el = (type: string) => (props) => ({ type, ...props })
  const surface: Record<string, any> = {
    columns: 60,
    state: undefined,
    redraws: 0,
    elements: { Box: el('Box'), Button: el('Button'), Input: el('Input'), Text: el('Text') },
    setState: (next) => {
      surface.state = next
      surface.redraws++
    },
    posted: [],
    post: (data) => void surface.posted.push(data),
  }
  return surface
}
const find = (node, type: string) => {
  if (!node || typeof node !== 'object') return null
  if (node.type === type) return node
  for (const child of node.children ?? []) {
    const found = find(child, type)
    if (found) return found
  }
  return null
}

test('a counted field posts how many characters are typed, never drawing again for them, and the button sends the text', () => {
  const surface = surfaceOf()
  const props = { post: 'giftNote', icon: '✏️', placeholder: 'A note', button: '💌 Set note', frame: 'grey', counts: true }
  const tree = Field(props, surface)
  const drawn = surface.redraws
  find(tree, 'Input').onInput('Łódź!')
  // Drawn afresh it counts from nothing, then each change
  expect(surface.posted).toEqual([{ typing: 'giftNote', length: 0 }, { typing: 'giftNote', length: 5 }])
  expect(surface.redraws).toBe(drawn)
  find(tree, 'Button').onPress()
  expect(surface.posted.at(-1)).toEqual({ giftNote: 'Łódź!' })
})

test('a field is framed in its color, red with an alert', () => {
  const props = { post: 'giftNote', icon: '✏️', placeholder: 'A note', button: '💌 Set note', frame: 'inactive' }
  expect(Field(props, surfaceOf()).borderColor).toBe('inactive')
  expect(Field({ ...props, alert: true }, surfaceOf()).borderColor).toBe('error')
})

test('a field with no count posts nothing as it is typed in', () => {
  const surface = surfaceOf()
  const tree = Field({ post: 'tradeCode', icon: '🔑', placeholder: 'A code', button: '📥 Bring in', frame: 'grey' }, surface)
  find(tree, 'Input').onInput('ABCD')
  expect(surface.posted).toEqual([])
})
