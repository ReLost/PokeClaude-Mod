import { test, expect } from '../tests/kit.ts'
import { stamp, stampPixel } from './art.js'
import { lookAt, onceATick } from './paint.js'
import { S } from './state.js'
import { paintedOf, rectsOf } from '../tests/helpers.ts'
import { stampsSvg } from './svg.js'

// Numbers from a seed, the same each run
const seeded = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646

test('stamps come out as asking each in turn for every pixel would have them: the first to hold a pixel, between pixels and off the edges too', () => {
  const random = seeded(5)
  const inks = { a: 0x111111, b: 0x222222, c: 0x333333, d: 0x444444 }
  const chars = ['a', 'b', 'c', 'd', '.', '?']
  for (let round = 0; round < 40; round++) {
    const [width, height] = [8 + Math.floor(random() * 30), 6 + Math.floor(random() * 20)]
    const stamps = Array.from({ length: 1 + Math.floor(random() * 12) }, () => {
      const rows = Array.from({ length: 1 + Math.floor(random() * 9) }, () => Array.from({ length: Math.floor(random() * 12) }, () => chars[Math.floor(random() * chars.length)]).join(''))
      // On whole pixels or between them, some hanging off every edge
      const at = (most: number) => (random() < 0.5 ? Math.round(random() * (most + 12) - 8) : random() * (most + 12) - 8)
      return stamp(at(width), at(height), rows, inks)
    })
    // What each pixel shows, asked of every stamp in turn, as one stamp over the whole box
    const letter = new Map(Object.entries(inks).map(([key, color]) => [color, key]))
    const rows = Array.from({ length: height }, (_, y) =>
      Array.from({ length: width }, (_, x) => letter.get(stamps.map((s) => stampPixel(s, x, y)).find((color) => color !== null) as number) ?? '.').join(''))
    expect(stampsSvg(stamps, width, height)).toBe(stampsSvg([stamp(0, 0, rows, inks)], width, height))
  }
})

test("a picture's colors, painted one over another, each rectangle started where it stands or by a move from the last one's end, whichever is shorter to write, show its pixels and no others", () => {
  const random = seeded(9)
  const inks = { a: 0x111111, b: 0x222222, c: 0x333333 }
  const chars = ['a', 'b', 'c', '.', '.']
  let moves = 0
  for (let round = 0; round < 30; round++) {
    const [width, height] = [20 + Math.floor(random() * 180), 4 + Math.floor(random() * 40)]
    const rows = Array.from({ length: height }, () => Array.from({ length: width }, () => chars[Math.floor(random() * chars.length)]).join(''))
    const svg = stampsSvg([stamp(0, 0, rows, inks)], width, height)
    for (const [, d] of svg.matchAll(/ d="([^"]*)"/g)) {
      moves += (d.match(/m/g) ?? []).length
      // Nothing in the path but its rectangles
      expect(rectsOf(d).length).toBe((d.match(/[Mm]/g) ?? []).length)
    }
    const letter = new Map(Object.entries(inks).map(([key, color]) => ['#' + color.toString(16), key]))
    const painted = paintedOf(svg)
    expect(rows.map((row, y) => [...row].map((_, x) => letter.get(painted.get(x + ',' + y) as string) ?? '.').join('')).join('\n')).toBe(rows.join('\n'))
  }
  expect(moves).toBeGreaterThan(0)
})

test('a ground many specks lie on is one rectangle under them, painted first, and none is painted over an empty pixel', () => {
  const inks = { g: 0x2c4630, s: 0x4a8a50, t: 0x22382a }
  const rows = ['gggggggggggg', 'gsggggtggsgg', 'ggggsggggggg', 'gggggggtgggg', 'gggggggggggg']
  const ground = stampsSvg([stamp(0, 0, rows, inks)], 12, 5)
  expect(ground).toContain('<path fill="#2c4630" d="M0 0h12v5h-12"/><path')
  // A hole in the ground parts it: nothing may cover the hole
  const holed = stampsSvg([stamp(0, 0, rows.map((row, y) => (y === 2 ? row.slice(0, 6) + '.' + row.slice(7) : row)), inks)], 12, 5)
  expect(paintedOf(holed).has('6,2')).toBe(false)
  expect(paintedOf(holed).size).toBe(12 * 5 - 1)
})

test("the picture a look made is the one the draws after it take, as late as a second, and the next look makes its own", () => {
  Object.assign(S, { tick: 100, saveLoaded: true })
  let made = 0
  const make = () => 'picture ' + ++made
  expect(lookAt(() => onceATick('kept', 'size', make))).toBe('picture 1')
  S.tick = 104
  expect(onceATick('kept', 'size', make)).toBe('picture 1')
  expect(onceATick('kept', 'size', make)).toBe('picture 1')
  // At another size the draw makes its own
  expect(onceATick('kept', 'wider', make)).toBe('picture 2')
  // A picture a draw made is taken only in its own tick
  S.tick = 105
  expect(onceATick('kept', 'wider', make)).toBe('picture 3')
  // The next look makes its own, and its picture goes stale after a second
  S.tick = 106
  expect(lookAt(() => onceATick('kept', 'wider', make))).toBe('picture 4')
  S.tick = 106 + 19
  expect(onceATick('kept', 'wider', make)).toBe('picture 4')
  S.tick = 106 + 20
  expect(onceATick('kept', 'wider', make)).toBe('picture 5')
})
