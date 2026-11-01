import { test, expect } from '../tests/kit.ts'
import { frameDrawn, nextFrame } from './play/blitting.js'
import { setProbe } from './play/probe.js'
import { S } from './state.js'

// A desktop slow to draw gets a frame only once it drew the last one, or a second on
test('a frame not drawn yet holds the next back, until it is drawn or a second has gone by', () => {
  const sent: number[] = []
  const $ = { state: { set: (_key, value) => (sent.push(value), Promise.resolve()) } }
  S.tick = 1000
  setProbe(true, 0)
  nextFrame($)
  nextFrame($)
  S.tick += 8
  nextFrame($)
  expect(sent).toHaveLength(1)
  expect(S.probe).toMatchObject({ frames: 1, held: 2 })
  // Drawn, the newest goes at once
  frameDrawn()
  nextFrame($)
  expect(sent).toHaveLength(2)
  // A pane not shown never draws, and a frame goes a second, 20 ticks, on all the same
  S.tick += 19
  nextFrame($)
  expect(sent).toHaveLength(2)
  S.tick += 1
  nextFrame($)
  expect(sent).toHaveLength(3)
  expect(sent[2]).toBe(sent[1] + 1)
  setProbe(false, 0)
  // Left as found, for the tests after
  frameDrawn()
})
