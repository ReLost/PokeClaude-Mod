import { test, expect } from '../tests/kit.ts'
import Icons from './icons-client.js'

// A Client's surface drawing plain objects, its pointer and state kept by hand
function surfaceOf(columns: number) {
  const el = (type: string) => (props) => ({ type, ...props })
  const surface: Record<string, any> = {
    columns,
    state: undefined,
    elements: { Box: el('Box'), Button: el('Button'), Text: el('Text') },
    setState: (next) => void (surface.state = next),
    posted: [],
    post: (data) => void surface.posted.push(data),
    onPointer: (fn) => void (surface.pointer = fn),
  }
  return surface
}
// The chip in a line, and its words
const chipOf = (tree) => tree.children.flatMap((line) => line.children).find((c) => c.key === 'chip') ?? null
const words = (chip) => chip.children[0].children[0].children

test('in cells wider than an icon, as a count beside another makes them, only the icon itself names its tab', () => {
  const buttons = [
    { key: 'open-dex', label: '📕', tip: 'Pokédex' },
    { key: 'open-journal', label: '📓 3', tip: 'Journal' },
  ]
  const surface = surfaceOf(40)
  const draw = () => Icons({ buttons, cell: 5 }, surface)
  expect(chipOf(draw())).toBe(null)
  // Two cells of 5 and a column between end at the right edge: 📕's cell at 29, the icon at its
  // right end, at 32; the room before it names nothing
  surface.pointer({ type: 'move', x: 31, y: 0 })
  expect(chipOf(draw())).toBe(null)
  surface.pointer({ type: 'move', x: 32, y: 0 })
  expect(words(chipOf(draw()))).toEqual(['Pokédex'])
  surface.pointer({ type: 'move', x: 34, y: 0 })
  expect(chipOf(draw())).toBe(null)
  // The Journal's label takes four of its five cells, from 36
  surface.pointer({ type: 'move', x: 35, y: 0 })
  expect(chipOf(draw())).toBe(null)
  surface.pointer({ type: 'move', x: 36, y: 0 })
  expect(words(chipOf(draw()))).toEqual(['Journal'])
})

test("the top buttons' icons stand right-aligned in cells, the one under the pointer names its tab in a chip to its left, and a click presses it", () => {
  const buttons = [
    { key: 'open-dex', label: '📕', tip: 'Pokédex' },
    { key: 'open-box', label: '📦', tip: 'Box' },
    { key: 'fold-buttons', label: '⌃' },
  ]
  const surface = surfaceOf(40)
  const draw = () => Icons({ buttons, cell: 2 }, surface)
  expect(chipOf(draw())).toBe(null)
  // Three cells of 2 and a column between end at the right edge: 📕 at 32, 📦 at 35, ⌃ at 38
  surface.pointer({ type: 'move', x: 35, y: 0 })
  // In place of 📕, which it covers, as wide as the tip, the line keeping its icons where they are
  const tree = draw()
  expect(words(chipOf(tree))).toEqual(['Box'])
  expect(tree.children[0].children.map((c) => c.key)).toEqual(['chip', 'cell-open-box', 'cell-fold-buttons'])
  expect(chipOf(tree).width).toBe(5)
  // The gap between cells, an icon with no tip, and leaving show none
  surface.pointer({ type: 'move', x: 34, y: 0 })
  expect(chipOf(draw())).toBe(null)
  surface.pointer({ type: 'move', x: 38, y: 0 })
  expect(chipOf(draw())).toBe(null)
  surface.pointer({ type: 'move', x: 32, y: 0 })
  expect(words(chipOf(draw()))).toEqual(['Pokédex'])
  surface.pointer({ type: 'leave', x: 32, y: 0 })
  expect(chipOf(draw())).toBe(null)
  // A click on an icon presses it, one let go elsewhere none
  surface.pointer({ type: 'down', button: 'left', x: 35, y: 0 })
  surface.pointer({ type: 'up', button: 'left', x: 35, y: 0 })
  surface.pointer({ type: 'down', button: 'left', x: 35, y: 0 })
  surface.pointer({ type: 'up', button: 'left', x: 38, y: 0 })
  expect(surface.posted).toEqual([{ press: 'open-box' }])
  // Too narrow for one line, they wrap, each line right-aligned
  const narrow = surfaceOf(5)
  const lines = Icons({ buttons, cell: 2 }, narrow).children
  expect(lines.map((l) => l.children.length)).toEqual([2, 1])
  narrow.pointer({ type: 'move', x: 3, y: 1 })
  expect(chipOf(Icons({ buttons, cell: 2 }, narrow))).toBe(null)
  narrow.pointer({ type: 'move', x: 3, y: 0 })
  // No room left of it in a full line: the chip as wide as the room, its tip cut short there
  expect(words(chipOf(Icons({ buttons, cell: 2 }, narrow)))).toEqual(['Box'])
  expect(chipOf(Icons({ buttons, cell: 2 }, narrow)).width).toBe(2)
})
