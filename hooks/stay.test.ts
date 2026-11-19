import { test, expect } from '../tests/kit.ts'
import { encounterOf } from './dex.js'
import { stayScale, stayTicksOf, wildTurnsOf, wornOutTicksOf } from './wild.js'

test('a wild mon worth the catch stays longer: a legend three times, a shiny twice, a kind still to catch half again', () => {
  const pidgey = encounterOf('pidgey')
  expect(stayScale(pidgey)).toBe(1)
  for (const mark of ['newKind', 'daily', 'story', 'event', 'moon']) expect(stayScale({ ...pidgey, [mark]: true })).toBe(1.5)
  expect(stayScale({ ...pidgey, variant: 'shiny' })).toBe(2)
  expect(stayScale(encounterOf('zapdos'))).toBe(3)
  // The most of what it is: a shiny of a kind still to catch twice, a shiny legend three times
  expect(stayScale({ ...pidgey, variant: 'shiny', newKind: true })).toBe(2)
  expect(stayScale({ ...encounterOf('mew'), variant: 'shiny' })).toBe(3)
  // 4 minutes, 90 s worn out, and 4 turns, scaled
  expect([stayTicksOf(pidgey, 50), wornOutTicksOf(pidgey, 50), wildTurnsOf(pidgey)]).toEqual([4800, 1800, 4])
  expect([stayTicksOf({ ...pidgey, newKind: true }, 50), wornOutTicksOf({ ...pidgey, newKind: true }, 50), wildTurnsOf({ ...pidgey, newKind: true })]).toEqual([7200, 2700, 6])
  expect(wildTurnsOf(encounterOf('articuno'))).toBe(12)
})
