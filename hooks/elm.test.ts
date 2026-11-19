import { test, expect, mock } from '../tests/kit.ts'
import { SPRITES } from './frames.js'
import { elmEggDue } from './play/elm.js'

const run = async ($, args: string) => (await $.command.run({ command: 'pokemon', args })).text

const DAY_MS = 24 * 60 * 60 * 1000
const STATS = { haunter: { xp: 21333, food: { value: 90, at: 0 }, happiness: { value: 90, at: 0 }, caught: true } }
// Togepi's sprite as fetched before, so no test reaches GitHub
const TOGEPI = { gen: 2, sprite: SPRITES.clefairy, moves: ['Tackle'] }
const at = (year: number, month: number, day: number, hour = 12) => new Date(year, month - 1, day, hour).getTime()

// A session showing Haunter at now, its toasts kept
async function startedWith($, on, now: number, extra: Record<string, unknown> = {}) {
  const saved: Record<string, any> = { mon: 'haunter', mode: 'trainer', stats: structuredClone(STATS), 'custom:togepi': TOGEPI, ...extra }
  const toasts: string[] = []
  const clock = mock.clock(on, { now })
  on('store.get', ($, e) => ({ value: saved[e.key] }))
  on('store.set', ($, e) => {
    saved[e.key] = structuredClone(e.value)
    return { value: undefined }
  })
  on('store.keys', () => ({ value: Object.keys(saved) }))
  on('store.delete', ($, e) => {
    delete saved[e.key]
    return { value: undefined }
  })
  on('env.get', () => ({ value: undefined }))
  on('session.start', () => ({ cwd: '/' }))
  on('session.surfaces', () => ({ value: ['terminal'] }))
  on('command.register', () => ({ value: undefined }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.close', () => ({ value: undefined }))
  on('ui.toast', ($, e) => {
    toasts.push(...e.text.split('\n'))
    return { value: undefined }
  })
  on('ui.log', () => ({ value: undefined }))
  on('ui.blit', () => ({ value: {} }))
  on('agent.list', () => ({ value: [] }))
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  return { saved, toasts, clock }
}

test("Professor Elm's Egg is due the day after the Hall of Fame, or 30 days into a Cozy journey", () => {
  const fame = [{ at: at(2026, 11, 18, 20), team: [] }]
  expect(elmEggDue(at(2026, 11, 18, 23), { cozy: false, fame, journeyStart: null })).toBe(false)
  expect(elmEggDue(at(2026, 11, 19, 8), { cozy: false, fame, journeyStart: null })).toBe(true)
  expect(elmEggDue(at(2027, 1, 1), { cozy: false, fame: [], journeyStart: 0 })).toBe(false)
  const start = at(2026, 10, 1)
  expect(elmEggDue(start + 29 * DAY_MS, { cozy: true, fame: [], journeyStart: start })).toBe(false)
  expect(elmEggDue(start + 30 * DAY_MS, { cozy: true, fame: [], journeyStart: start })).toBe(true)
  expect(elmEggDue(start + 30 * DAY_MS, { cozy: true, fame: [], journeyStart: undefined })).toBe(false)
})

test("a Champion gets Professor Elm's mysterious Egg the next day, a Togepi inside, and only once", async ($, on) => {
  const league = { next: 0, run: [], fame: [{ at: at(2026, 11, 18, 20), team: ['haunter'] }] }
  const { saved, toasts, clock } = await startedWith($, on, at(2026, 11, 19, 9), { league })
  await clock.advance(61 * 1000)
  expect(saved.egg).toMatchObject({ mon: 'togepi', tier: 'uncommon', steps: 0 })
  expect(toasts.some((toast) => toast.startsWith('Professor Elm of New Bark Town'))).toBe(true)
  // Saved as sent, so a look again, as a mode switch has it, sends none
  expect(saved.elmEgg).toMatchObject({ at: expect.any(Number) })
  delete saved.egg
  await run($, 'mode cozy')
  await clock.advance(61 * 1000)
  await run($, 'mode trainer')
  await clock.advance(61 * 1000)
  expect(saved.egg).toBeUndefined()
})

test("in Cozy mode, which sets Eggs aside, Professor Elm's Egg hatches as it comes, Togepi joining the box", async ($, on) => {
  const start = at(2026, 10, 1)
  const { saved, toasts, clock } = await startedWith($, on, start + 31 * DAY_MS, { mode: 'cozy', journeyStart: start })
  await clock.advance(61 * 1000)
  // Its toast may go out with others grouped after it, a moment on
  await clock.advance(3000)
  expect(saved.egg).toBeUndefined()
  expect(saved.stats.togepi).toBeDefined()
  expect(toasts.some((toast) => toast.includes('It hatched as it came: a Togepi! It joined your box.'))).toBe(true)
})

test("in Cozy mode a Togepi in the box already is told so, Elm's one marked in the Pokédex", async ($, on) => {
  const start = at(2026, 10, 1)
  const stats = { haunter: STATS.haunter, togepi: { xp: 125, caught: true } }
  const { toasts, clock } = await startedWith($, on, start + 31 * DAY_MS, { mode: 'cozy', journeyStart: start, stats })
  await clock.advance(61 * 1000)
  expect(toasts.some((toast) => toast.includes("It hatched as it came: a Togepi! Togepi is in your box already, so it's marked in your Pokédex."))).toBe(true)
})

test('no Egg comes before the Hall of Fame', async ($, on) => {
  const { saved, clock } = await startedWith($, on, at(2026, 11, 19, 9))
  await clock.advance(61 * 1000)
  expect(saved.elmEgg).toBeUndefined()
  expect(saved.egg).toBeUndefined()
})

test("no Egg comes while Togepi's picture can't be fetched, so none hatches a stand-in", async ($, on) => {
  on('http.fetch', () => {
    throw new Error('offline')
  })
  const league = { next: 0, run: [], fame: [{ at: at(2026, 11, 18, 20), team: ['haunter'] }] }
  const { saved, clock } = await startedWith($, on, at(2026, 11, 19, 9), { league, 'custom:togepi': undefined })
  await clock.advance(61 * 1000)
  expect(saved.elmEgg).toBeUndefined()
  expect(saved.egg).toBeUndefined()
})
