import { test, expect } from '../tests/kit.ts'
import { stamp, stampPixel } from './art.js'

const NOTE = stamp(2, 0.5, ['.nn', '.n.', 'nn.'], { n: 0xff0000 })

test('a stamp placed between pixels starts on the next whole one, never a missing row', () => {
  // y 0.5 puts its rows on pixel rows 1 to 3, as at y 1
  expect(stampPixel(NOTE, 3, 0)).toBe(null)
  expect(stampPixel(NOTE, 3, 1)).toBe(0xff0000)
  expect(stampPixel(NOTE, 2, 3)).toBe(0xff0000)
  expect(stampPixel(NOTE, 2, 4)).toBe(null)
  // Between columns too: x 0.75 starts on column 1
  const halfway = stamp(0.75, 0, ['n.'], { n: 0x00ff00 })
  expect(stampPixel(halfway, 0, 0)).toBe(null)
  expect(stampPixel(halfway, 1, 0)).toBe(0x00ff00)
  // Off the stamp on every side
  expect(stampPixel(NOTE, 1, 1)).toBe(null)
  expect(stampPixel(NOTE, 5, 1)).toBe(null)
})
