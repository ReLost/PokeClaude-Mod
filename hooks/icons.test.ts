import { test, expect } from '../tests/kit.ts'
import Icons from './icons-client.js'
import { S } from './state.js'
import { paneButtons, topRowRows } from './play/buttons.js'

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

test('each icon takes its own cells, a count beside one widening that one alone, two columns between', () => {
  const buttons = [
    { key: 'open-dex', label: '📕', tip: 'Pokédex' },
    { key: 'open-gyms', label: '🏟 !', tip: 'Gyms' },
    { key: 'open-journal', label: '📓', tip: 'Journal' },
  ]
  const surface = surfaceOf(40)
  const cells = Icons({ buttons }, surface).children[0].children
  // 📕 two cells, "🏟 !" four and one more, 📓 two, never all as wide as the widest
  expect(cells.map((c) => c.width)).toEqual([2, 5, 2])
  expect(Icons({ buttons }, surface).children[0].columnGap).toBe(2)
  // Right-aligned: 📓 at 38, "🏟 !" from 31, 📕 at 27; the gaps between name none
  const draw = () => Icons({ buttons }, surface)
  surface.pointer({ type: 'move', x: 38, y: 0 })
  expect(words(chipOf(draw()))).toEqual(['Journal'])
  surface.pointer({ type: 'move', x: 36, y: 0 })
  expect(chipOf(draw())).toBe(null)
  surface.pointer({ type: 'move', x: 31, y: 0 })
  expect(words(chipOf(draw()))).toEqual(['Gyms'])
  surface.pointer({ type: 'move', x: 29, y: 0 })
  expect(chipOf(draw())).toBe(null)
  surface.pointer({ type: 'move', x: 27, y: 0 })
  expect(words(chipOf(draw()))).toEqual(['Pokédex'])
})

test("the top buttons' icons stand right-aligned, the one under the pointer names its tab in a chip to its left, and a click presses it", () => {
  const buttons = [
    { key: 'open-dex', label: '📕', tip: 'Pokédex' },
    { key: 'open-box', label: '📦', tip: 'Box' },
    { key: 'fold-buttons', label: '⌃' },
  ]
  const surface = surfaceOf(40)
  const draw = () => Icons({ buttons }, surface)
  expect(chipOf(draw())).toBe(null)
  // Three icons of two and two columns between end at the right edge: 📕 at 30, 📦 at 34, ⌃ at 38
  surface.pointer({ type: 'move', x: 34, y: 0 })
  // In place of 📕, which it covers, as wide as the tip, the line keeping its icons where they are
  const tree = draw()
  expect(words(chipOf(tree))).toEqual(['Box'])
  expect(tree.children[0].children.map((c) => c.key)).toEqual(['chip', 'cell-open-box', 'cell-fold-buttons'])
  expect(chipOf(tree).width).toBe(5)
  // The gap between icons, an icon with no tip, and leaving show none
  surface.pointer({ type: 'move', x: 33, y: 0 })
  expect(chipOf(draw())).toBe(null)
  surface.pointer({ type: 'move', x: 38, y: 0 })
  expect(chipOf(draw())).toBe(null)
  surface.pointer({ type: 'move', x: 30, y: 0 })
  expect(words(chipOf(draw()))).toEqual(['Pokédex'])
  surface.pointer({ type: 'leave', x: 30, y: 0 })
  expect(chipOf(draw())).toBe(null)
  // A click on an icon presses it, one let go elsewhere none
  surface.pointer({ type: 'down', button: 'left', x: 34, y: 0 })
  surface.pointer({ type: 'up', button: 'left', x: 34, y: 0 })
  surface.pointer({ type: 'down', button: 'left', x: 34, y: 0 })
  surface.pointer({ type: 'up', button: 'left', x: 38, y: 0 })
  expect(surface.posted).toEqual([{ press: 'open-box' }])
  // Too narrow for one line, they wrap, each line right-aligned
  const narrow = surfaceOf(6)
  const lines = Icons({ buttons }, narrow).children
  expect(lines.map((l) => l.children.length)).toEqual([2, 1])
  narrow.pointer({ type: 'move', x: 4, y: 1 })
  expect(chipOf(Icons({ buttons }, narrow))).toBe(null)
  narrow.pointer({ type: 'move', x: 4, y: 0 })
  // No room left of it in a full line: the chip as wide as the room, its tip cut short there
  expect(words(chipOf(Icons({ buttons }, narrow)))).toEqual(['Box'])
  expect(chipOf(Icons({ buttons }, narrow)).width).toBe(2)
})

test('the pane counts the lines its top row takes as the icons wrap them, however wide it is', () => {
  // Focus has the top row as icons, and the pane's Gyms marked, its icon the wider for it
  Object.assign(S, { nowMs: 1000, focusUntil: 10 ** 9, showAll: true, trainerMode: false, cozy: false, openTabs: new Set() })
  for (const columns of [20, 26, 30, 34, 40, 60, 120]) {
    S.paneColumns = columns
    const buttons = paneButtons()
    expect(buttons.some((b) => b.tipLeft)).toBe(true)
    // The Client's region is the row less ⇩ and the gap after it
    const lines = Icons({ buttons }, surfaceOf(columns - 8)).children.length
    expect(topRowRows(buttons)).toBe(lines + 1)
  }
})
