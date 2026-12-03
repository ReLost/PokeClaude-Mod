import { test, expect } from '../tests/kit.ts'
import { run } from '../tests/helpers.ts'
import { mount, startedWith, textOf } from '../tests/desktop.ts'

// What another session of yours has on its strip worth a look: shared through the store while it
// lasts, shown in a line of the Today strip, and told once in a toast but in Cozy mode
const FULL = { value: 100, at: 0 }
const OTHER = { kind: 'wild', name: 'Kabuto', level: 15, by: 'another-session', folder: 'work', since: 0, at: 0 }
// That other session's mark, as an open one keeps it, without which nothing is shared or read
const OPEN = { 'another-session': { at: 0, place: 'work' } }

test("another session's wild mon of a kind not caught shows in the Today strip and is told once", { timeoutMs: 30000 }, async ($, on) => {
  const { toasts, clock } = await startedWith($, on, { elsewhere: OTHER, sessions: OPEN })
  const view = await mount($, 'pokemon', 'Pokémon', 80)
  await clock.advance(3000)
  expect(textOf(await view.drawn())).toContain('🔔 In another session (work): a wild Kabuto (Lv. 15)')
  expect(toasts.filter((line) => line.includes('a wild Kabuto'))).toHaveLength(1)
  await clock.advance(3000)
  expect(toasts.filter((line) => line.includes('a wild Kabuto'))).toHaveLength(1)
  // Gone once the session it's in stops keeping it fresh
  await clock.advance(15000)
  expect(textOf(await view.drawn())).not.toContain('In another session')
})

test('in Cozy mode the line shows without a toast', { timeoutMs: 30000 }, async ($, on) => {
  const { toasts, clock } = await startedWith($, on, { mode: 'cozy', elsewhere: OTHER, sessions: OPEN })
  const view = await mount($, 'pokemon', 'Pokémon', 80)
  await clock.advance(3000)
  expect(textOf(await view.drawn())).toContain('🔔 In another session (work): a wild Kabuto (Lv. 15)')
  expect(toasts.some((line) => line.includes('In another session'))).toBe(false)
})

test('a wild mon here of a kind not caught is shared while it lasts, and a common one already caught is not', { timeoutMs: 30000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { debug: true, sessions: OPEN, dex: { pidgey: { seen: 0, caught: 0 } }, stats: { haunter: { xp: 40 ** 3, food: FULL, happiness: FULL, caught: true } } })
  await mount($, 'pokemon', 'Pokémon', 80)
  await run($, 'wild pidgey')
  await clock.advance(6000)
  expect(saved.elsewhere).toBeUndefined()
  await run($, 'run')
  await clock.advance(4000)
  await run($, 'wild kabuto')
  for (let k = 0; k < 10 && !saved.elsewhere; k++) await clock.advance(1000)
  expect(saved.elsewhere).toMatchObject({ kind: 'wild', name: 'Kabuto' })
  await run($, 'run')
  await clock.advance(6000)
  expect(saved.elsewhere).toBeUndefined()
})

test('with no other session open nothing is shared or read', { timeoutMs: 30000 }, async ($, on) => {
  const { saved, toasts, clock } = await startedWith($, on, { debug: true, elsewhere: OTHER, dex: { pidgey: { seen: 0, caught: 0 } }, stats: { haunter: { xp: 40 ** 3, food: FULL, happiness: FULL, caught: true } } })
  const view = await mount($, 'pokemon', 'Pokémon', 80)
  await clock.advance(3000)
  expect(textOf(await view.drawn())).not.toContain('In another session')
  expect(toasts.some((line) => line.includes('a wild Kabuto'))).toBe(false)
  await run($, 'wild kabuto')
  await clock.advance(10000)
  expect(saved.elsewhere).toEqual(OTHER)
})
