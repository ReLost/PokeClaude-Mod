import { test, expect } from '../tests/kit.ts'
import { SPRITES } from './frames.js'
import { fetchedSprite } from './play/fetching.js'
import { keepsakesOf } from './bond.js'

test("a sprite another session fetched is read from the store, not fetched again", async () => {
  delete SPRITES.porygon2
  let fetched = 0
  const $ = { store: { get: async (key: string) => (key === 'custom:porygon2' ? { gen: 2, sprite: SPRITES.porygon, moves: ['Tackle'] } : undefined) }, http: { fetch: async () => (fetched++, { ok: false, status: 404, text: '' }) } }
  expect(await fetchedSprite($, 'porygon2', true)).toBe(true)
  expect(fetched).toBe(0)
  expect(SPRITES.porygon2).toBeDefined()
  delete SPRITES.porygon2
})

test("a keepsake of a mon this session hasn't fetched stays as saved", () => {
  const kept = [{ mon: 'togepi', at: 1, days: 3 }, { mon: 'Bad Key', at: 1, days: 1 }]
  expect(keepsakesOf(kept).map((k) => k.mon)).toEqual(['togepi'])
})
