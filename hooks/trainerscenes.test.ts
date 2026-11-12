import { test, expect } from '../tests/kit.ts'
import { flourishSvg } from './paint.js'
import { cardScreen } from './play/cardpane.js'
import { BAND, inBattle, paints, PANE, run, startedWith, wearOut } from '../tests/helpers.ts'
import { S } from './state.js'
import { DEFAULT_LOOK, trainerStamps } from './trainer-art.js'
import { STAYS, walkAt, walkStamps } from './trainerwalk.js'
import { callForCaught, callTrainerScene, callTrainerWalk, stepTrainerWalk } from './play/trainerwalking.js'
import { GESTURE_ORDER, GESTURES, poseSvg } from './trainer-poses.js'
import { dayKey } from './journal.js'
import { ROUTES } from './routes.js'

const AFTERNOON = new Date(2026, 10, 6, 14).getTime()
const WINTER = new Date(2026, 11, 24, 14).getTime()
const memory = () => {
  const store: Record<string, any> = {}
  return { store, $: { store: { get: async (key) => store[key], set: async (key, value) => { store[key] = value } } } }
}
// A clear strip with room beside the mon, a look made, and nothing on it
const clear = (more = {}) =>
  Object.assign(S, { nowMs: AFTERNOON, tick: 0, look: DEFAULT_LOOK, x: 30, columns: 60, mon: 'pikachu', visitor: null, wild: null, attack: null, evolving: null, trainerWalk: null, trainerCalls: [], walksHad: null, choosing: false, maxRows: Infinity, focusUntil: 0, cozy: false, streakBest: 15, bikeOn: true, weatherOn: false, rainUntil: 0, eventsOn: true, ...more })
const kinds = () => S.trainerCalls.map((c) => c.kind)
// Whether the band paints a color in any frame from the frame seen on, over the next while
async function paintedSoon(clock, blits: string[], color: number, ms = 12000) {
  const seen = blits.length
  for (let left = ms; left > 0; left -= 500) await clock.advance(500)
  return blits.slice(seen).some((cells) => paints(cells, color))
}
// The bicycle's spokes, the ball's shine as you raise it, and a Trainer level's sparkles
const SPOKES = 0xa0a0ac
const SHINE = 0xff9090
const SPARKLES = 0xfff2a0
// Every color a walk's stamps paint
const colorsOf = (stamps) => new Set(stamps.flatMap((s) => s.rows.flatMap((row) => [...row].map((c) => s.colors[c]).filter((c) => c !== undefined))))

test('with the Bicycle on, the first turn of an afternoon calls a ride once a day, none without it, and none in Cozy mode, which keeps your trainer off the strip', async () => {
  clear()
  const { $, store } = memory()
  await callTrainerWalk($)
  expect(kinds()).toEqual(['bike'])
  expect(store.trainerWalks).toEqual({ bike: dayKey(AFTERNOON) })
  S.trainerCalls = []
  await callTrainerWalk($)
  expect(kinds()).toEqual([])
  // Cozy mode calls none, claims no day's walk, and ends a walk under way
  clear({ cozy: true })
  const cozy = memory()
  await callTrainerWalk(cozy.$)
  expect([kinds(), cozy.store.trainerWalks]).toEqual([[], undefined])
  S.trainerWalk = { kind: 'coffee', start: 0, stop: 10 }
  S.trainerCalls = [{ kind: 'catch', at: S.nowMs }]
  stepTrainerWalk()
  expect([S.trainerWalk, S.trainerCalls]).toEqual([null, []])
  // Cozy mode off again for the tests after
  clear()
  // The Bicycle put away, or not earned yet, brings none
  for (const off of [{ bikeOn: false }, { streakBest: 3 }]) {
    clear(off)
    const { $, store } = memory()
    await callTrainerWalk($)
    expect([kinds(), store.trainerWalks]).toEqual([[], undefined])
  }
})

test('a ride crosses the strip left to right, faster than a walk, without stopping, a wild mon coming or not', () => {
  clear({ trainerCalls: [{ kind: 'bike', at: AFTERNOON }] })
  stepTrainerWalk()
  expect(S.trainerWalk).toMatchObject({ kind: 'bike', stop: 60 })
  let last = walkAt(S.trainerWalk, S.tick).x
  expect(last).toBeLessThan(0)
  for (S.tick = 1; S.trainerWalk && S.tick < 200; S.tick++) {
    if (S.tick === 30) S.wild = { mon: 'pidgey', phase: 'arriving' }
    stepTrainerWalk()
    const at = S.trainerWalk && walkAt(S.trainerWalk, S.tick)
    if (!at) continue
    expect(at.staying).toBe(false)
    expect(at.x).toBe(last + 1)
    last = at.x
  }
  // Off the right edge in about as many ticks as the strip has columns
  expect(S.trainerWalk).toBeNull()
  expect(S.tick).toBeLessThan(100)
  S.wild = null
})

test('a ride draws you on a bicycle, its wheels turning', () => {
  clear()
  const walk = { kind: 'trip', start: 0, stop: 60 }
  const [a, b] = [20, 22].map((tick) => walkStamps(walk, DEFAULT_LOOK, 10, tick))
  expect(colorsOf(a).has(0xd03a2a)).toBe(true)
  expect(JSON.stringify(a[0].rows)).not.toBe(JSON.stringify(b[0].rows))
  // Never higher than the strip's top
  expect(Math.min(...a.map((s) => s.y))).toBeGreaterThanOrEqual(0)
})

test('a Fast Travel trip begun and ended each calls a ride across the strip', { timeoutMs: 60000 }, async ($, on) => {
  const noon = new Date(2026, 10, 2, 12).getTime()
  const at = (name: string) => ROUTES.findIndex((p) => p.name === name)
  const saved: Record<string, any> = { mon: 'pikachu', trainerLook: DEFAULT_LOOK, travelOpen: true, route: { index: at('Route 2'), day: dayKey(noon) }, tour: [at('Route 1'), at('Route 22'), at('Route 2')], stats: { pikachu: { xp: 8000, caught: true } } }
  const { clock, blits } = await startedWith($, on, saved, noon)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect(await paintedSoon(clock, blits, SPOKES, 3000)).toBe(false)
  expect(await run($, 'travel route 22')).toMatch(/^✈ You fly to/)
  expect(await paintedSoon(clock, blits, SPOKES)).toBe(true)
  // Gone off the strip, and back for the trip's end
  expect(await paintedSoon(clock, blits, SPOKES, 3000)).toBe(false)
  expect(await run($, 'travel back')).toMatch(/^↩ /)
  expect(await paintedSoon(clock, blits, SPOKES)).toBe(true)
})

test('a rare mon, a shiny, a species never caught before, or a legend raises a Poké Ball, the legend with sparkles', () => {
  clear()
  callForCaught({ mon: 'pidgey', variant: 'default' }, false)
  expect(kinds()).toEqual([])
  callForCaught({ mon: 'pidgey', variant: 'default' }, true)
  expect(kinds()).toEqual(['catch'])
  for (const caught of [{ mon: 'pidgey', variant: 'shiny' }, { mon: 'scyther', variant: 'default' }]) {
    S.trainerCalls = []
    callForCaught(caught, false)
    expect(kinds()).toEqual(['catch'])
  }
  // A legend raises its ball too, with sparkles all around, and the ball is the one thrown
  S.trainerCalls = []
  callForCaught({ mon: 'mewtwo', variant: 'default', ball: 'Ultra Ball' }, true)
  expect(S.trainerCalls).toMatchObject([{ kind: 'catch', legend: true, ball: { top: 0x303038, mark: 0xf0c830 } }])
  // The wave a legend once had is gone from the walks
  expect(STAYS).not.toHaveProperty('wave')
})

test('the ball raised: you walk in, hold it over your head a few seconds, and walk out', () => {
  clear({ trainerCalls: [{ kind: 'catch', at: AFTERNOON }] })
  stepTrainerWalk()
  expect(S.trainerWalk).toMatchObject({ kind: 'catch', stop: 15 })
  let raised = 0
  for (; S.trainerWalk && S.tick < 2000; S.tick++) {
    stepTrainerWalk()
    if (S.trainerWalk && colorsOf(walkStamps(S.trainerWalk, S.look, 10, S.tick)).has(0xe03030)) raised++
  }
  expect(S.trainerWalk).toBeNull()
  expect(raised).toBe(STAYS.catch)
})

// A wild Pidgey caught, the ball thrown and the foe gone, and whether you then raise a ball
async function raisedAfterCatch($, on, saved: Record<string, any>) {
  const { clock, toasts, blits } = await inBattle($, on, { trainerLook: DEFAULT_LOOK, ...saved })
  await wearOut($, clock, toasts)
  await $.command.run({ command: 'pokemon', args: 'catch' })
  await clock.advance(6000)
  expect(toasts.some((t) => t.startsWith('Gotcha! Pidgey was caught!'))).toBe(true)
  return paintedSoon(clock, blits, SHINE)
}

test('a catch through a battle raises the ball the first time a species is caught', { timeoutMs: 60000 }, async ($, on) => {
  expect(await raisedAfterCatch($, on, {})).toBe(true)
})

test('a species caught before, common and not shiny, raises no ball', { timeoutMs: 60000 }, async ($, on) => {
  expect(await raisedAfterCatch($, on, { dex: { pidgey: { seen: 1, caught: 1 } } })).toBe(false)
})

test('a Trainer level reached calls a hop, and you hop twice with sparkles before walking out', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { mon: 'pikachu', debug: true, trainerLook: DEFAULT_LOOK, stats: { pikachu: { xp: 125, caught: true } } }
  const { clock, blits } = await startedWith($, on, saved, AFTERNOON)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect(await paintedSoon(clock, blits, SPARKLES, 3000)).toBe(false)
  await run($, 'trainerlevel 3')
  // The walk in from the left edge to beside the mon takes a while on a wide strip
  expect(await paintedSoon(clock, blits, SPARKLES, 25000)).toBe(true)
  clear({ trainerCalls: [{ kind: 'levelup', at: AFTERNOON }] })
  stepTrainerWalk()
  const ys = new Set<number>()
  let sparkled = false
  for (; S.trainerWalk && S.tick < 2000; S.tick++) {
    stepTrainerWalk()
    if (!S.trainerWalk || !walkAt(S.trainerWalk, S.tick)?.staying) continue
    const stamps = walkStamps(S.trainerWalk, S.look, 10, S.tick)
    ys.add(stamps[stamps.length - 1].y)
    if (colorsOf(stamps).has(0xfff2a0)) sparkled = true
  }
  expect(S.trainerWalk).toBeNull()
  expect(ys.size).toBeGreaterThan(2)
  expect(sparkled).toBe(true)
})

test('focus and the welcome keep every new scene away', async () => {
  for (const off of [{ focusUntil: AFTERNOON + 60000 }, { choosing: true }]) {
    clear(off)
    const { $, store } = memory()
    await callTrainerWalk($)
    for (const kind of ['trip', 'catch', 'levelup']) callTrainerScene(kind)
    callForCaught({ mon: 'scyther', variant: 'shiny' }, true)
    stepTrainerWalk()
    expect([S.trainerCalls, S.trainerWalk, store.trainerWalks]).toEqual([[], null, undefined])
  }
  clear()
})

test('in the rain you hold an umbrella in place of the coffee, and in Winter wear a bobble hat in place of the cap', () => {
  const walk = { kind: 'coffee', start: 0, stop: 15 }
  const UMBRELLA = 0xf0c838
  const MUG = 0xf4f4f4
  clear()
  let stamps = walkStamps(walk, DEFAULT_LOOK, 10, 100)
  expect(colorsOf(stamps).has(UMBRELLA)).toBe(false)
  expect(stamps[0].colors.m).toBe(MUG)
  clear({ weatherOn: true, rainUntil: 1000, tick: 100 })
  stamps = walkStamps(walk, DEFAULT_LOOK, 10, 100)
  expect(colorsOf(stamps).has(UMBRELLA)).toBe(true)
  expect(stamps.some((s) => s.colors.m === MUG)).toBe(false)
  // The rain over, the coffee is back
  S.tick = 1000
  expect(colorsOf(walkStamps(walk, DEFAULT_LOOK, 10, 100)).has(UMBRELLA)).toBe(false)
  // Winter's bobble hat on the strip, the cap as made in November
  const capRows = (look) => JSON.stringify(trainerStamps(look, 'small')[0].rows)
  const rowsOn = (ms) => {
    clear({ nowMs: ms })
    return walkStamps({ kind: 'highfive', start: 0, stop: 15 }, DEFAULT_LOOK, 10, 100).map((s) => JSON.stringify(s.rows))
  }
  expect(rowsOn(WINTER)).toContain(capRows({ ...DEFAULT_LOOK, cap: 'bobble' }))
  expect(rowsOn(AFTERNOON)).toContain(capRows(DEFAULT_LOOK))
  expect(rowsOn(AFTERNOON)).not.toContain(capRows({ ...DEFAULT_LOOK, cap: 'bobble' }))
  // Events turned off put no hat on
  clear({ nowMs: WINTER, eventsOn: false })
  expect(walkStamps({ kind: 'highfive', start: 0, stop: 15 }, DEFAULT_LOOK, 10, 100).map((s) => JSON.stringify(s.rows))).toContain(capRows(DEFAULT_LOOK))
})

test("each gesture's frames draw the trainer anew, and at rest the same as ever", () => {
  const rest = poseSvg(DEFAULT_LOOK)
  for (const kind of GESTURE_ORDER) expect(GESTURES[kind].some((_, frame) => poseSvg(DEFAULT_LOOK, kind, frame) !== rest)).toBe(true)
  // Mittens raise a mitten
  expect(poseSvg({ ...DEFAULT_LOOK, extra: 'mittens' }, 'wave', 0)).not.toBe(poseSvg(DEFAULT_LOOK, 'wave', 0))
})

test('a click on your trainer on the Trainer Card plays the next gesture in turn, the card back at rest after', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { mon: 'pikachu', showAll: true, trainer: 'Ash', trainerLook: DEFAULT_LOOK, stats: { pikachu: { xp: 8000, caught: true } } }
  const { clock } = await startedWith($, on, saved, AFTERNOON)
  const tab = await $.ui.mount({ ...PANE, requestId: 'card', surface: 'desktop' })
  await clock.advance(100)
  const shows = async (svg: string) => JSON.stringify(await tab.drawn()).includes(JSON.stringify(svg).slice(1, -1))
  expect(await shows(poseSvg(DEFAULT_LOOK))).toBe(true)
  // Each click plays the next, from its first frame
  for (const kind of [...GESTURE_ORDER, GESTURE_ORDER[0]]) {
    await tab.post({ press: 'card-trainer' }, { in: 'card-trainer' })
    await clock.advance(100)
    expect(await shows(poseSvg(DEFAULT_LOOK, kind, 0))).toBe(true)
    expect(await shows(poseSvg(DEFAULT_LOOK))).toBe(false)
  }
  await clock.advance(3000)
  expect(await shows(poseSvg(DEFAULT_LOOK))).toBe(true)
})

test('a click on your partner on the Trainer Card plays a flourish of its type around it, the next its signature move, the card back at rest after each', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { mon: 'pikachu', showAll: true, trainer: 'Ash', trainerLook: DEFAULT_LOOK, stats: { pikachu: { xp: 8000, caught: true } } }
  const { clock } = await startedWith($, on, saved, AFTERNOON)
  const tab = await $.ui.mount({ ...PANE, requestId: 'card', surface: 'desktop' })
  await clock.advance(100)
  const shows = async (svg: string) => JSON.stringify(await tab.drawn()).includes(JSON.stringify(svg).slice(1, -1))
  const rest = flourishSvg('pikachu', 'default')
  expect(await shows(rest)).toBe(true)
  // Till the first click, the card says they move
  const hint = '👆 Click your trainer or your partner to see them move.'
  expect(JSON.stringify(await tab.drawn())).toContain(hint)
  await tab.post({ press: 'card-partner-pikachu' }, { in: 'card-partner-pikachu' })
  await clock.advance(100)
  expect(await shows(rest)).toBe(false)
  expect(saved.cardTapped).toBe(true)
  expect(JSON.stringify(await tab.drawn())).not.toContain(hint)
  // The trainer stays at rest meanwhile
  expect(await shows(poseSvg(DEFAULT_LOOK))).toBe(true)
  await clock.advance(3500)
  expect(await shows(rest)).toBe(true)
  // The next click plays its signature move, Thunderbolt, from the same spot
  await tab.post({ press: 'card-partner-pikachu' }, { in: 'card-partner-pikachu' })
  await clock.advance(100)
  expect(await shows(rest)).toBe(false)
  await clock.advance(10000)
  expect(await shows(rest)).toBe(true)
})

test('with the Clients down the card says nothing of clicking, as nothing there takes a click', () => {
  const drawn = (type: string) => (props: Record<string, any>) => ({ type, ...props })
  const elements = { Box: drawn('Box'), Svg: drawn('Svg'), Text: drawn('Text'), Client: drawn('Client') }
  const save = { trainer: 'Ash', trainerLook: DEFAULT_LOOK, stats: { pikachu: { xp: 8000, caught: true } }, cardSeen: [] }
  const was = S.clientsFaulted
  try {
    S.clientsFaulted = true
    expect(JSON.stringify(cardScreen(elements, save, AFTERNOON, 80))).not.toContain('👆')
    S.clientsFaulted = false
    expect(JSON.stringify(cardScreen(elements, save, AFTERNOON, 80))).toContain('👆')
  } finally {
    S.clientsFaulted = was
  }
})
