import { test, expect } from '../tests/kit.ts'
import { oakSaid, run } from '../tests/helpers.ts'
import { pane, startedWith, STATS } from '../tests/buddy.ts'

// Pikachu at Lv. 5, the mon on show, with Haunter and the rest in the box; the welcome's one
// carries the mark on its record
const PIKACHU = { xp: 125, food: { value: 90, at: 0 }, happiness: { value: 90, at: 0 } }
const WILFUL = { ...PIKACHU, wilful: true }
const withPikachu = (record, extra: Record<string, unknown>) => ({ mon: 'pikachu', stats: { ...structuredClone(STATS), pikachu: record }, ...extra })
const REFUSES = "Pikachu won't go back in its Poké Ball! It walks beside Haunter instead."
const SHOWN = 'Now showing default Haunter.'
const oakOnIt = (saved) => oakSaid(saved).filter((said) => said.startsWith('Ha! Your Pikachu')).length

test("in Trainer mode the welcome's Pikachu won't go back in its ball, walking out as a buddy every time, at Lv. 5 and before buddies open", async ($, on) => {
  const { saved, clock } = await startedWith($, on, withPikachu(WILFUL, { mode: 'trainer' }))
  await pane($, 'terminal')
  // Buddies are shut at this Trainer level for any other mon
  expect(await run($, 'buddy onix')).toContain('🔒')
  expect(await run($, 'haunter')).toBe(REFUSES)
  expect(saved.mon).toBe('haunter')
  expect(saved.buddies).toEqual(['pikachu'])
  await clock.advance(2000)
  expect(oakOnIt(saved)).toBe(1)
  // Shown again it leaves the buddies, and sent back again it refuses again, Oak saying it once
  await run($, 'pikachu')
  expect(saved.buddies).toEqual([])
  expect(await run($, 'haunter')).toBe(REFUSES)
  expect(saved.buddies).toEqual(['pikachu'])
  await clock.advance(2000)
  expect(oakOnIt(saved)).toBe(1)
  // It can be put away, buddies still shut, and listing them answers too
  expect(await run($, 'buddy')).toContain('Pikachu, Lv. 5')
  expect(await run($, 'buddy off pikachu')).toBe('Pikachu goes back in its ball.')
  expect(saved.buddies).toEqual([])
  expect(await run($, 'buddy')).toContain('🔒')
})

test("a Pikachu other than the welcome's, as one caught after it evolved, goes back in its ball as any mon", async ($, on) => {
  const { saved } = await startedWith($, on, withPikachu(PIKACHU, { mode: 'trainer' }))
  expect(await run($, 'haunter')).toBe(SHOWN)
  expect(saved.mon).toBe('haunter')
  expect(saved.buddies ?? []).toEqual([])
})

test("in Free mode the welcome's Pikachu goes back in its ball as any mon", async ($, on) => {
  const { saved } = await startedWith($, on, withPikachu(WILFUL, { mode: 'free' }))
  expect(await run($, 'haunter')).toBe(SHOWN)
  expect(saved.buddies ?? []).toEqual([])
})

test("a fainted Pikachu from the welcome goes back in its ball to be healed", async ($, on) => {
  const { saved } = await startedWith($, on, withPikachu({ ...WILFUL, fainted: true }, { mode: 'trainer' }))
  expect(await run($, 'haunter')).toBe(SHOWN)
  expect(saved.buddies ?? []).toEqual([])
})

test("with five buddies out the welcome's Pikachu finds no room, and goes back in its ball after all", async ($, on) => {
  const five = ['bulbasaur', 'charmander', 'squirtle', 'pidgey', 'rattata']
  const { saved } = await startedWith($, on, withPikachu(WILFUL, { mode: 'trainer', buddies: five }))
  expect(await run($, 'haunter')).toBe(SHOWN)
  expect(saved.buddies).toEqual(five)
})

test("with the Pokémon pane not drawn, the welcome's Pikachu walks out there, as buddies do", async ($, on) => {
  const { saved } = await startedWith($, on, withPikachu(WILFUL, { mode: 'trainer' }))
  expect(await run($, 'haunter')).toBe("Pikachu won't go back in its Poké Ball! It walks beside Haunter in the Pokémon pane instead, which /pokemon pane opens.")
  expect(saved.buddies).toEqual(['pikachu'])
})
