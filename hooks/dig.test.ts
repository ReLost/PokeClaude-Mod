import { test, expect } from '../tests/kit.ts'
import { bubbleIcon } from './bubble.js'
import { digIcon, digStamps, isDigging, startDig } from './dig.js'
import { SPRITES } from './frames.js'
import { S } from './state.js'

test("a find dug up shows beside the mon: earth flying up, the item rising out of a mound, and its picture in the mon's bubble", () => {
  Object.assign(S, { mon: 'pikachu', x: 10, columns: 60, tick: 100, attack: null })
  startDig('Oran Berry')
  // In front of the mon, on the side with room
  expect(S.dig.x).toBe(10 + SPRITES.pikachu.width + 1)
  // Digging: the mound and its clods, the item not up yet
  const digging = digStamps(32)
  expect(digging.length).toBe(5)
  expect(digging[0].y).toBe(30)
  // Up: the mound and the berry sitting on it, in the bubble too
  S.tick = 130
  const up = digStamps(32)
  expect(up.length).toBe(2)
  expect(up[1]).toMatchObject({ x: S.dig.x, y: 26, rows: digIcon('Oran Berry').rows })
  expect(bubbleIcon()?.rows).toEqual(digIcon('Oran Berry').rows)
  // Into the Bag, the scene as it was
  S.tick = 180
  expect(isDigging()).toBe(false)
  expect(digStamps(32)).toEqual([])
  // Each find has its picture, a star for one with none of its own
  expect(digIcon('Moon Stone').rows).not.toEqual(digIcon('Potion').rows)
  expect(digIcon('Nugget').colors).toEqual({ s: 0xf0c830 })
  S.dig = null
})
