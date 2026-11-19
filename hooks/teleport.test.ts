import { test, expect } from '../tests/kit.ts'
import { inBattle } from '../tests/helpers.ts'
import { visitorAt } from './friends.js'
import { ringRow, teleported, TELEPORT_TICKS, teleports } from './teleport.js'

const run = async ($, args: string) => (await $.command.run({ command: 'pokemon', args })).text

test('every Psychic type teleports, and none other', () => {
  expect(['abra', 'kadabra', 'alakazam', 'mrmime', 'slowbro', 'exeggcute', 'mewtwo'].every(teleports)).toBe(true)
  expect(['pidgey', 'gastly', 'meowth'].some(teleports)).toBe(false)
})

test('the ring sinks from over the head to past the feet as it goes, and rises from the feet as it comes, hiding what is over it', () => {
  const body = { left: 10, right: 19, top: 4, bottom: 23 }
  expect(ringRow(body, 0)).toBe(3)
  expect(ringRow(body, 1)).toBe(24)
  expect(ringRow(body, 0, true)).toBe(24)
  expect(ringRow(body, 1, true)).toBe(3)
  const pixel = teleported(() => 0x112233, body, 14)
  // Over the ring the body is gone, under it still there, the ring itself drawn across it
  expect(pixel(15, 8)).toBeNull()
  expect(pixel(15, 20)).toBe(0x112233)
  expect([pixel(15, 15), pixel(15, 13)].every((c) => c !== null && c !== 0x112233)).toBe(true)
})

test('a teleporting visitor comes and goes where it stands, its ring along, a walker from the side', () => {
  expect(visitorAt(0, 20, 30, 240, true)).toMatchObject({ x: 30, still: true, ring: { done: 0, coming: true } })
  expect(visitorAt(TELEPORT_TICKS + 10, 20, 30, 240, true)).toMatchObject({ x: 30, staying: true })
  expect(visitorAt(TELEPORT_TICKS + 240 + 5, 20, 30, 240, true)).toMatchObject({ x: 30, still: true, ring: { coming: false } })
  expect(visitorAt(2 * TELEPORT_TICKS + 240, 20, 30, 240, true)).toBeNull()
  expect(visitorAt(0, 20, 30, 240)).toMatchObject({ x: -20, staying: false })
})

test('a wild Abra run from teleports away where it stood, and is gone once its ring has passed', async ($, on) => {
  const { clock, toasts } = await inBattle($, on, {}, 'abra')
  expect(await run($, 'catch')).toBe('You threw a Poké Ball!')
  await clock.advance(4000)
  expect(await run($, 'run')).toBe('Got away safely!')
  expect(await run($, '')).toContain('Abra')
  await clock.advance(TELEPORT_TICKS * 50 + 200)
  expect(await run($, '')).not.toContain('wild')
})
