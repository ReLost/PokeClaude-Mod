import { test, expect } from '../tests/kit.ts'
import { run } from '../tests/helpers.ts'
import { mount, startedWith, textOf } from '../tests/desktop.ts'
import { dexInfoLines } from './dexinfo.js'
import { RUMOURS, rumourNow, rumoursOf, rumoursText } from './rumours.js'
import { PORYGON_LORE } from './play/lore.js'
import { dayKey } from './dates.js'

// Porygon and the TV episode it is known for, told gently, nothing on screen ever flashing

const NOON = new Date(2026, 11, 1, 12).getTime()
const NIGHT = new Date(2026, 11, 1, 20).getTime()
// Late in the evening, with too little left of the day for the TV's card
const LATE = new Date(2026, 11, 1, 23).getTime()
const ASLEEP = new Date(2026, 11, 2, 2).getTime()
const PORYGON = { porygon: { seen: 1, caught: 1 } }
const CARD = 'This episode will not air. Porygon is fast asleep instead.'
const CAPTION = 'Watching TV at night? Keep the lights on, and sit far from the screen.'

test("a save with a Porygon hears Professor Oak's word of its episode once, in Cozy mode too", async ($, on) => {
  const { saved, clock } = await startedWith($, on, { trainerLevel: 1, showAll: false, mode: 'cozy', dex: PORYGON }, {}, { now: NOON })
  await clock.advance(2000)
  expect(saved.loreTold).toContain(PORYGON_LORE)
})

test('no word of it without a Porygon caught', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { trainerLevel: 1, showAll: false, mode: 'trainer', dex: { porygon: { seen: 1 } } }, {}, { now: NOON })
  await clock.advance(2000)
  expect(saved.loreTold).not.toContain(PORYGON_LORE)
})

test("Porygon's Pokédex entry says its episode was never shown again, once caught", () => {
  expect(dexInfoLines(PORYGON, 'porygon', () => null)).toContain('📺 Its 1997 TV episode was never shown again')
  expect(dexInfoLines({ porygon: { seen: 1 } }, 'porygon', () => null).join(' ')).not.toContain('📺')
})

test("the room's TV shows Porygon's card for its first lit day", { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { trainerLevel: 1, showAll: false, mode: 'trainer', dex: PORYGON }, {}, { now: NOON })
  // Mom's news looks in, giving the card its day
  await clock.advance(31000)
  expect(saved.porygonTv).toEqual({ card: dayKey(NOON), caption: null })
  expect(await run($, 'room')).toContain('📺 ' + CARD)
  const tab = await mount($, 'room', 'Your room', 80)
  expect(JSON.stringify(await tab.drawn())).toContain('24346e')
})

test('caught in the evening, the card and the caption come together', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { trainerLevel: 1, showAll: false, mode: 'trainer', dex: PORYGON }, {}, { now: NIGHT })
  await clock.advance(31000)
  expect(saved.porygonTv).toEqual({ card: dayKey(NIGHT), caption: dayKey(NIGHT) })
  const words = await run($, 'room')
  expect(words).toContain(CARD)
  expect(words).toContain(CAPTION)
})

test('caught late in the evening, the card waits for the next day you are here, and the caption for the evening after', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { trainerLevel: 1, showAll: false, mode: 'trainer', dex: { porygon: { seen: LATE, caught: LATE } } }, {}, { now: LATE })
  await clock.advance(31000)
  expect(saved.porygonTv?.card ?? null).toBeNull()
  expect(await run($, 'room')).not.toContain(CARD)
})

test('caught late one evening, back three days on, the card is that day', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { trainerLevel: 1, showAll: false, mode: 'trainer', dex: { porygon: { seen: LATE, caught: LATE } } }, {}, { now: new Date(2026, 11, 4, 12).getTime() })
  await clock.advance(31000)
  expect(saved.porygonTv).toEqual({ card: '2026-12-04', caption: null })
})

test('caught on a day before, a session first lit late in the evening shows the card that evening', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { trainerLevel: 1, showAll: false, mode: 'trainer', dex: PORYGON }, {}, { now: LATE })
  await clock.advance(31000)
  expect(saved.porygonTv).toEqual({ card: '2026-12-01', caption: '2026-12-01' })
})

test('its card come, the caption is given on any evening after, late ones too', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { trainerLevel: 1, showAll: false, mode: 'trainer', dex: PORYGON, porygonTv: { card: '2026-11-30', caption: null } }, {}, { now: LATE })
  await clock.advance(31000)
  expect(saved.porygonTv).toEqual({ card: '2026-11-30', caption: '2026-12-01' })
})

test('while you sleep the TV is off, and Porygon waits for it', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { trainerLevel: 1, showAll: false, mode: 'trainer', dex: PORYGON }, {}, { now: ASLEEP })
  await clock.advance(31000)
  expect(saved.porygonTv).toBeUndefined()
  expect(await run($, 'room')).toContain('📺 The TV is off: the whole house is asleep till morning.')
})

test('a day after, the card is gone and stays gone', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { trainerLevel: 1, showAll: false, mode: 'trainer', dex: PORYGON, porygonTv: { card: '2026-11-30', caption: '2026-11-30' } }, {}, { now: NOON })
  await clock.advance(31000)
  expect(saved.porygonTv).toEqual({ card: '2026-11-30', caption: '2026-11-30' })
  const words = await run($, 'room')
  expect(words).not.toContain(CARD)
  expect(words).not.toContain(CAPTION)
})

test('the first night after, the TV adds its caption, once', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { trainerLevel: 1, showAll: false, mode: 'trainer', dex: PORYGON, porygonTv: { card: '2026-11-30', caption: null } }, {}, { now: NIGHT })
  await clock.advance(31000)
  expect(saved.porygonTv).toEqual({ card: '2026-11-30', caption: dayKey(NIGHT) })
  const words = await run($, 'room')
  expect(words).toContain(CAPTION)
  expect(words).not.toContain(CARD)
})

test('nothing on the TV without a Porygon caught', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { trainerLevel: 1, showAll: false, mode: 'trainer' }, {}, { now: NOON })
  await clock.advance(31000)
  expect(saved.porygonTv).toBeUndefined()
  expect(textOf(await (await mount($, 'room', 'Your room', 80)).drawn())).not.toContain(CARD)
})

test('Nurse Joy, called once a Porygon is caught, remembers a December evening, once', { timeoutMs: 60000 }, async ($, on) => {
  const { saved } = await startedWith($, on, { trainerLevel: 10, showAll: false, dex: PORYGON, calls: { joy: true } }, {}, { now: NOON })
  expect(await run($, 'call joy')).toContain('It reminds me of a December evening long ago')
  expect(saved.calls.joyPorygon).toBe(true)
})

test('Nurse Joy, once she has told it, talks as ever', { timeoutMs: 60000 }, async ($, on) => {
  await startedWith($, on, { trainerLevel: 10, showAll: false, dex: PORYGON, calls: { joy: true, joyPorygon: true } }, {}, { now: NOON })
  const words = await run($, 'call joy')
  expect(words).toContain('Nurse Joy')
  expect(words).not.toContain('December evening')
})

test("Lenny's rumour of the episode no one saw again is TRUE once a Porygon is caught", () => {
  const rumour = RUMOURS.find((r) => r.key === 'porygon')
  const given = rumoursOf({ given: { porygon: 1 }, at: 1 })
  expect(rumourNow(given, { now: 2, dex: {}, errands: {} })).toBe(null)
  const visit = rumourNow(given, { now: 2, dex: PORYGON, errands: {} })
  expect(visit.rumour).toBe(rumour)
  expect(visit.settled.verdict).toBe('true')
  expect(rumoursText(visit.rumours)).toContain('🟢 TRUE · The episode no one saw again')
})
