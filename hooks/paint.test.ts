import { test, expect } from '../tests/kit.ts'
import { stamp, stampPixel } from './art.js'
import { stampsSvg } from './paint.js'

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
