import { test, expect } from '../tests/kit.ts'
import { run, startedWith, toastsOf } from '../tests/helpers.ts'
import { clientIn, mount, startedWith as startedOnDesktop, textOf } from '../tests/desktop.ts'
import { askedAbout, nightTurned, onDesk, sandwichNews, sandwichOf, withAsked } from './sandwich.js'
import { DAWN_NEWS, dawnNewsOf, dawnNow, dawnOf } from './dawn.js'
import { momCall } from './calls.js'
import { roomPicture, roomSpots } from './room-art.js'
import { roomShows, roomDecor } from './roomdecor.js'
import { labTrophies } from './labwork.js'
import { DEFAULT_LOOK } from './trainer-art.js'
import { xpAt } from './levels.js'
import { dayKey } from './dates.js'

// Mom's sandwich on a late night, and Professor Oak's word at dawn after one

const FULL = { value: 100, at: 0 }
const at = (day: number, hour: number) => new Date(2026, 11, day, hour).getTime()
const turn = (turnId: string) => ({ turnId, answer: 'ok', durationMs: 1000, isAborted: false, reason: 'answer' })
const saveWith = (extra: Record<string, unknown>) => ({ mon: 'haunter', showAll: true, stats: { haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true } }, ...extra })
const turns = async ($, clock, n: number) => {
  for (let i = 0; i < n; i += 1) {
    await $.turn.complete(turn('t' + i))
    await clock.advance(2000)
  }
}

test("a night's third turn has Mom leave the sandwich, once; it waits uneaten through the next night, and once eaten a night starts afresh, her question kept till asked", () => {
  let sandwich = sandwichOf(undefined)
  const left = []
  for (const hour of [1, 2, 3]) {
    const { record, leaves } = nightTurned(sandwich, at(10, hour))
    sandwich = record
    left.push(leaves)
  }
  expect(left).toEqual([false, false, true])
  expect(sandwich.left).toBe(at(10, 3))
  // Nothing more to count tonight
  expect(nightTurned(sandwich, at(10, 4))).toBe(null)
  expect(onDesk(sandwich)).toBe(true)
  // Not asked of while it's still on the desk
  expect(sandwichNews(sandwich)).toBe(false)
  // Still on the desk the next night, it stays
  expect(nightTurned(sandwich, at(11, 1))).toBe(null)
  const eaten = { ...sandwich, eaten: at(10, 8) }
  expect(onDesk(eaten)).toBe(false)
  expect(sandwichNews(eaten)).toBe(true)
  // A new night counts afresh, the one eaten kept for her question
  const next = nightTurned(eaten, at(11, 1))!.record
  expect(next).toEqual({ night: dayKey(at(11, 1)), turns: 1, left: at(10, 3), eaten: at(10, 8), told: false, earlier: null })
  expect(sandwichNews(next)).toBe(true)
  // Asked of, a new night starts with an empty plate
  expect(nightTurned({ ...eaten, told: true }, at(11, 1))?.record).toEqual({ night: dayKey(at(11, 1)), turns: 1, left: null, eaten: null, told: false, earlier: null })
  // The new night's third turn leaves a new one, on the desk, her question on the one before kept
  let night = next
  for (const hour of [2, 3]) night = nightTurned(night, at(11, hour))!.record
  expect(night).toEqual({ night: dayKey(at(11, 1)), turns: 3, left: at(11, 3), eaten: null, told: false, earlier: at(10, 3) })
  expect(askedAbout(night)).toBe(at(10, 3))
  // Asked of, the earlier one goes, the one on the desk still to be asked of once eaten
  const asked = withAsked(night, at(10, 3))!
  expect(asked).toEqual({ ...night, earlier: null })
  expect(askedAbout(asked)).toBe(null)
  expect(askedAbout({ ...asked, eaten: at(11, 8) })).toBe(at(11, 3))
  expect(withAsked(asked, at(9, 3))).toBe(null)
  expect(sandwichOf({ night: 3, turns: -1, left: 'x', told: 'yes', earlier: 'y' })).toEqual({ night: null, turns: 0, left: null, eaten: null, told: false, earlier: null })
})

test('Oak asks at dawn only after the night worked through, past midnight and in the small hours, once a day, by noon', () => {
  const dawn = dawnOf(undefined)
  const day = dayKey(at(10, 4))
  expect(dawnNow(dawn, at(10, 2))).toBe('late')
  expect(dawnNow({ ...dawn, late: day }, at(10, 2))).toBe(null)
  expect(dawnNow(dawn, at(10, 4))).toBe('early')
  expect(dawnNow({ ...dawn, early: day }, at(10, 5))).toBe(null)
  const night = { ...dawn, late: day, early: day }
  expect(dawnNow(night, at(10, 7))).toBe('tell')
  expect(dawnNow({ ...night, told: day }, at(10, 9))).toBe(null)
  // Up early, with no turn past midnight, or asleep till noon, he says nothing
  expect(dawnNow({ ...dawn, early: day }, at(10, 7))).toBe(null)
  expect(dawnNow(night, at(10, 12))).toBe(null)
  expect(dawnNow({ ...night, late: dayKey(at(9, 2)), early: dayKey(at(9, 4)) }, at(10, 7))).toBe(null)
  expect(dawnOf({ late: 3, early: day, told: null })).toEqual({ late: null, early: day, told: null })
  expect(dawnNewsOf(DAWN_NEWS + '2026-12-10')?.says).toContain('have you been here since yesterday?!')
  expect(dawnNewsOf('lorequiz:x:0,1,2')).toBe(null)
})

test('three turns past midnight bring the sandwich to your desk, and the room shows it with her note', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = saveWith({})
  const { clock } = await startedWith($, on, saved, at(10, 1))
  await turns($, clock, 2)
  expect(saved.momSandwich.left).toBeNull()
  await turns($, clock, 1)
  expect(Number.isFinite(saved.momSandwich.left)).toBe(true)
  const room = await run($, 'room')
  expect(room).toContain("On your desk, Mom's sandwich and her note:")
  expect(room).not.toContain('eaten')
})

test("the first look at your room from six finds it eaten, once, and Mom's call has her word on it", { timeoutMs: 60000 }, async ($, on) => {
  const night = dayKey(at(10, 1))
  const saved: Record<string, any> = saveWith({ momSandwich: { night, turns: 3, left: at(10, 1) } })
  await startedWith($, on, saved, at(10, 8))
  expect(await run($, 'room')).toContain("Mom's sandwich from the night: eaten, and Haunter had a bite.")
  expect(saved.momSandwich.eaten).toBe(at(10, 8))
  expect(await run($, 'room')).not.toContain('sandwich')
  const facts = { wins: {}, hour: 12, month: 5, weekday: 2 }
  const always = (v: number) => () => v
  expect(momCall({ ...facts, sandwich: true }, always(0.9))).toContain('Did you find the sandwich I left on your desk?')
  expect(momCall(facts, always(0.9))).not.toContain('sandwich')
})

test('with the sign on your door, Mom leaves the sandwich by it', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const toasts = toastsOf(on)
  const saved: Record<string, any> = saveWith({ roomQuiet: true })
  const { clock } = await startedWith($, on, saved, at(10, 1))
  await turns($, clock, 3)
  expect(Number.isFinite(saved.momSandwich.left)).toBe(true)
  await clock.advance(60000)
  expect(toasts.some((text) => text.includes('Mom saw the sign, and left a sandwich and a note by your door.'))).toBe(true)
})

test('the Room tab in a terminal by day finds the sandwich eaten too', { timeoutMs: 60000 }, async ($, on) => {
  const night = dayKey(at(15, 1))
  const saved: Record<string, any> = saveWith({ trainerLevel: 1, showAll: false, momSandwich: { night, turns: 3, left: at(15, 1) } })
  const { clock } = await startedWith($, on, saved, at(15, 9))
  await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'terminal', component: 'Pane', requestId: 'room', props: { title: 'Your room', isFocused: false, bodyColumns: 80, placement: 'tab', scroll: { offset: 0, bodyRows: 24 }, view: {} } })
  await clock.advance(1000)
  expect(saved.momSandwich.eaten).toBe(at(15, 9))
})

test("Mom's call asks of an earlier sandwich still unasked, the one on the desk left for later", { timeoutMs: 60000 }, async ($, on) => {
  const night = dayKey(at(16, 1))
  const { saved } = await startedOnDesktop($, on, { trainerLevel: 10, showAll: false, mode: 'trainer', momSandwich: { night, turns: 3, left: at(16, 1), earlier: at(15, 1) } }, {}, { now: at(16, 4) })
  expect(await run($, 'call mom')).toContain('Did you find the sandwich I left on your desk?')
  expect(saved.momSandwich.earlier).toBeNull()
  expect(saved.momSandwich.told).toBe(false)
  expect(saved.momSandwich.left).toBe(at(16, 1))
})

test('in Cozy mode no sandwich comes', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = saveWith({ mode: 'cozy' })
  const { clock } = await startedWith($, on, saved, at(10, 1))
  await turns($, clock, 3)
  expect(saved.momSandwich).toBeUndefined()
})

test('a turn in the small hours is marked for his word at dawn', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const early: Record<string, any> = saveWith({})
  const night = await startedWith($, on, early, at(12, 4))
  await turns($, night.clock, 1)
  expect(early.oakDawn).toEqual({ late: null, early: dayKey(at(12, 4)), told: null })
})

test('a turn past midnight is marked too, for the night worked through', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = saveWith({})
  const { clock } = await startedWith($, on, saved, at(12, 1))
  await turns($, clock, 1)
  expect(saved.oakDawn).toEqual({ late: dayKey(at(12, 1)), early: null, told: null })
})

test('up early, with no turn past midnight, Oak says nothing at dawn', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const day = dayKey(at(13, 4))
  const saved: Record<string, any> = saveWith({ oakDawn: { early: day } })
  const { clock } = await startedWith($, on, saved, at(13, 7))
  await turns($, clock, 1)
  expect(JSON.stringify(saved.oakNews ?? [])).not.toContain(DAWN_NEWS)
  expect(saved.oakDawn.told ?? null).toBeNull()
})

test('after six with a turn in the small hours marked, his word and a Journal line come once', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const day = dayKey(at(13, 4))
  // Yesterday's word still unread gives way to today's
  const saved: Record<string, any> = saveWith({ oakDawn: { late: day, early: day }, oakNews: [DAWN_NEWS + dayKey(at(12, 4))] })
  const { clock } = await startedWith($, on, saved, at(13, 7))
  await turns($, clock, 1)
  expect(saved.oakNews).toEqual([DAWN_NEWS + day])
  expect(saved.oakDawn.told).toBe(day)
  expect(saved.journal.map((e) => e.text)).toContain('Worked through the night, and Professor Oak noticed at dawn')
  saved.oakNews = []
  await turns($, clock, 2)
  expect(saved.oakNews).not.toContain(DAWN_NEWS + day)
})

test("Mom's sandwich sits on the desk in the picture, a box over its plate and one over her note, a cake there left out", () => {
  const decor = roomShows(roomDecor({ dex: {}, champion: false, bestRun: 0, trainerLevel: 1, toured: 0, visited: [], garden: false, towerBest: 0 }), { favorite: null })
  const trophies = labTrophies({ gyms: {}, champion: false, dex: {}, researched: 0 })
  const scene = { frame: 0, sky: 'night', rain: false, decor, trophies, books: [], trainer: { look: DEFAULT_LOOK, at: 'tv' }, mon: { name: 'pikachu', variant: 'default', at: 'rug', asleep: false }, mom: false }
  expect(roomPicture({ ...scene, sandwich: true }).front).not.toBe(roomPicture(scene).front)
  const things = (one) => roomSpots(one).map((spot: { thing: string }) => spot.thing)
  expect(things({ ...scene, sandwich: true })).toContain('sandwich')
  // Its boxes come before the PC's, whose monitor stands over the corner between them
  expect(things({ ...scene, sandwich: true }).indexOf('sandwich')).toBeLessThan(things({ ...scene, sandwich: true }).indexOf('pc'))
  expect(things(scene)).not.toContain('sandwich')
  // A birthday's cake where it stands is left out, its box too; the balloon of Pokémon Day, off the desk, stays
  expect(things({ ...scene, event: 'Birthday' })).toContain('event')
  expect(things({ ...scene, event: 'Birthday', sandwich: true })).not.toContain('event')
  expect(roomPicture({ ...scene, event: 'Birthday', sandwich: true }).back).toBe(roomPicture({ ...scene, sandwich: true }).back)
  expect(things({ ...scene, event: 'Pokémon Day', sandwich: true })).toContain('event')
})

test('a click on the sandwich in the Room tab reads her note, and once the room finds it eaten at six, its section goes with it', { timeoutMs: 60000 }, async ($, on) => {
  const night = dayKey(at(14, 1))
  const { saved, clock } = await startedOnDesktop($, on, { trainerLevel: 1, showAll: false, mode: 'trainer', momSandwich: { night, turns: 3, left: at(14, 1) } }, {}, { now: at(14, 6) - 20000 })
  const tab = await mount($, 'room', 'Your room', 80)
  await tab.resize({ columns: 80, rows: 24, in: 'room-spots' })
  const spot = (await clientIn(tab, 'room-spots')).props.spots.find((one) => one.press === 'room-thing:sandwich')
  const x = Math.floor(((spot.left + spot.right) / 2) * 80)
  const y = Math.floor(((spot.top + spot.bottom) / 2) * 24)
  for (const type of ['down', 'up']) await tab.pointer({ type, x, y, button: 'left', in: 'room-spots' })
  await clock.advance(100)
  expect(textOf(await tab.drawn())).toContain("Don't stay up too late. There's milk in the fridge. Love, Mom")
  expect(Number.isFinite(saved.momSandwich.eaten)).toBe(false)
  // Six o'clock: the room drawn again finds it eaten
  await clock.advance(40000)
  expect(Number.isFinite(saved.momSandwich.eaten)).toBe(true)
  expect(textOf(await tab.drawn())).not.toContain("There's milk in the fridge")
})

test('by day the Room tab on show finds the sandwich eaten, a bite for your mon, once', { timeoutMs: 60000 }, async ($, on) => {
  const night = dayKey(at(15, 1))
  const { saved, clock, toasts } = await startedOnDesktop($, on, { trainerLevel: 1, showAll: false, mode: 'trainer', stats: { haunter: { xp: 21333, food: { value: 40, at: at(15, 9) }, happiness: { value: 50, at: 0 } } }, momSandwich: { night, turns: 3, left: at(15, 1) } }, {}, { now: at(15, 9) })
  await mount($, 'room', 'Your room', 80)
  await clock.advance(1000)
  expect(saved.momSandwich.eaten).toBe(at(15, 9))
  expect(toasts.some((text) => text.includes("Mom's sandwich from the night: eaten"))).toBe(true)
  // Its bite, a little food, as Mom's cookies give
  expect(saved.stats.haunter.food.value).toBeGreaterThan(40)
  const eatenAt = saved.momSandwich.eaten
  await clock.advance(31000)
  expect(saved.momSandwich.eaten).toBe(eatenAt)
})

test("on Mom's next call she has her word on the sandwich, marked said so it comes once", { timeoutMs: 60000 }, async ($, on) => {
  const night = dayKey(at(16, 1))
  const { saved } = await startedOnDesktop($, on, { trainerLevel: 10, showAll: false, mode: 'trainer', momSandwich: { night, turns: 3, left: at(16, 1), eaten: at(16, 8) } }, {}, { now: at(16, 12) })
  expect(await run($, 'call mom')).toContain('Did you find the sandwich I left on your desk?')
  expect(saved.momSandwich.told).toBe(true)
  expect(saved.momSandwich.eaten).toBe(at(16, 8))
})

test('while the sandwich is still on the desk, her call says nothing of it yet', { timeoutMs: 60000 }, async ($, on) => {
  const night = dayKey(at(16, 1))
  const { saved } = await startedOnDesktop($, on, { trainerLevel: 10, showAll: false, mode: 'trainer', momSandwich: { night, turns: 3, left: at(16, 1) } }, {}, { now: at(16, 4) })
  expect(await run($, 'call mom')).not.toContain('sandwich')
  expect(saved.momSandwich.told ?? false).toBe(false)
})

test('in Cozy mode Oak says nothing at dawn', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const day = dayKey(at(17, 4))
  const saved: Record<string, any> = saveWith({ mode: 'cozy', oakDawn: { late: day, early: day } })
  const { clock } = await startedWith($, on, saved, at(17, 7))
  await turns($, clock, 1)
  expect(JSON.stringify(saved.oakNews ?? [])).not.toContain(DAWN_NEWS)
  expect(saved.oakDawn.told ?? null).toBeNull()
})
