import { test, expect } from '../tests/kit.ts'
import './register.js'
import { S } from './state.js'
import { stepEvolution } from './play/evolving.js'
import { freshen, markDex, saveRecords } from './play/saving.js'
import { syncSessions } from './play/sessions.js'
import { buddyCommand } from './play/buddying.js'
import { gainXp } from './play/growth.js'
import { useCommand } from './play/using.js'
import { tally } from './play/journaling.js'

// Races with the store, each on a store whose reads and writes take their time as the real one's
// do, writing the whole file

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))
function slowStore(initial: Record<string, unknown>, writeMs = 15) {
  const data = new Map(Object.entries(structuredClone(initial)))
  const $ = {
    store: {
      get: async (key: string) => (await wait(0), data.has(key) ? structuredClone(data.get(key)) : null),
      set: async (key: string, value: unknown) => (await wait(writeMs), void data.set(key, structuredClone(value))),
      delete: async (key: string) => (await wait(writeMs), void data.delete(key)),
      keys: async () => [...data.keys()],
    },
    clock: { now: async () => S.nowMs, after: () => ({ cancel() {} }), every() {} },
    ui: { invalidate() {}, toast: async () => {}, log() {} },
    session: { usage: async () => ({ context: { percent: 0 } }), surfaces: async () => [] },
    agent: { list: async () => [] },
    log: { error() {}, warn() {}, info() {} },
  }
  return { $, data }
}

const EMBERS = { xp: 4300, caught: true, nickname: 'Embers', variant: 'shiny', friendship: 210 }
// Charmander's evolution ending this tick, its record as saved
function evolving() {
  const made = slowStore({ stats: { charmander: EMBERS }, mon: 'charmander' })
  Object.assign(S, { mon: 'charmander', seenPick: 'charmander', stats: { charmander: structuredClone(EMBERS) }, evolving: { from: 'charmander', into: 'charmeleon' }, attack: null, tick: 40, nowMs: Date.parse('2026-11-11T12:00:00Z') })
  return made
}

test("an evolution's record survives a sync or a freshen landing while it moves, never lost from the save", async () => {
  for (const meanwhile of ['sync', 'freshen 0', 'freshen 5', 'freshen 20']) {
    const { $, data } = evolving()
    stepEvolution($)
    if (meanwhile === 'sync') await syncSessions($)
    else {
      await wait(Number(meanwhile.split(' ')[1]))
      await freshen($, [S.mon])
    }
    await wait(300)
    expect([meanwhile, Object.keys(data.get('stats') as object)]).toEqual([meanwhile, ['charmeleon']])
    expect((data.get('stats') as any).charmeleon).toMatchObject({ nickname: 'Embers', variant: 'shiny', friendship: 210 })
    expect(S.mon).toBe('charmeleon')
  }
})

// Another session's save, read before this one's landed, landing right after it
function landsAfter($: any, key: string, theirs: () => unknown) {
  const set = $.store.set
  let landed = false
  $.store.set = async (at: string, value: unknown) => {
    await set(at, value)
    if (at !== key || landed) return
    landed = true
    await set(key, theirs())
  }
}

test("a record saved here, written back as it was by another session's save read before it, is written again", async () => {
  const stats = { pikachu: { xp: 100, caught: true }, eevee: { xp: 50, caught: true } }
  const { $, data } = slowStore({ stats })
  Object.assign(S, { mon: 'pikachu', stats: structuredClone(stats), restoredSeen: null, nowMs: Date.parse('2026-11-11T12:00:00Z') })
  landsAfter($, 'stats', () => ({ ...stats, eevee: { xp: 51, caught: true } }))
  S.stats.pikachu = { xp: 200, caught: true }
  await saveRecords($, ['pikachu'])
  await wait(200)
  expect(data.get('stats')).toEqual({ pikachu: { xp: 200, caught: true }, eevee: { xp: 51, caught: true } })
})

test("a Pokédex mark made here, taken out by another session's mark read before it, is made again", async () => {
  const dex = { pikachu: { seen: 1, caught: 1, catches: 1, lastCaught: 1 } }
  const { $, data } = slowStore({ dex, stats: { pikachu: { xp: 100 } } })
  Object.assign(S, { mon: 'pikachu', stats: { pikachu: { xp: 100 } }, restoredSeen: null, nowMs: Date.parse('2026-11-11T12:00:00Z') })
  landsAfter($, 'dex', () => ({ ...dex, rattata: { seen: 5 } }))
  await markDex($, 'bulbasaur', { seen: 9, caught: 9 })
  await wait(200)
  const saved = data.get('dex') as any
  expect(Object.keys(saved).sort()).toEqual(['bulbasaur', 'pikachu', 'rattata'])
  expect(saved.bulbasaur.catches).toBe(1)
})

test('a buddy picked twice at once, by a double press, is out and saved once', async () => {
  const stats = { pikachu: { xp: 64000 }, snorlax: { xp: 30 ** 3 + 10, caught: true, friendship: 200 } }
  const { $, data } = slowStore({ stats, buddies: [] })
  Object.assign(S, { mon: 'pikachu', stats: structuredClone(stats), buddies: [], crew: [], partyPicks: null, partyAgents: {}, needsOn: false, nowMs: Date.parse('2026-11-11T12:00:00Z') })
  await Promise.all([buddyCommand($, 'snorlax'), buddyCommand($, 'snorlax')])
  await wait(100)
  expect([data.get('buddies'), S.buddies.map((b) => b.name)]).toEqual([['snorlax'], ['snorlax']])
  S.buddies = []
})

test("a Lucky Egg used while a turn's XP saves keeps its turns, one spent by the turn", async () => {
  const { $, data } = slowStore({ lucky: 1, bag: { 'Lucky Egg': 1 }, stats: { pikachu: { xp: 8000 } }, trainerLevel: 10, showAll: true })
  Object.assign(S, { mon: 'pikachu', stats: { pikachu: { xp: 8000 } }, buddies: [], cozy: false, needsOn: false, showAll: true, trainerLevel: 10, nowMs: Date.parse('2026-11-11T12:00:00Z') })
  const turn = gainXp($, 30000)
  await wait(3)
  const used = await useCommand($, 'lucky egg')
  await turn
  expect(used.text).toContain('21 turns')
  expect([data.get('bag'), data.get('lucky')]).toEqual([{}, 20])
})

test("a day's fold its session left unfinished, closed partway, is taken over after a minute and folded once", async () => {
  const at = (h: number, m = 0) => new Date(2026, 10, 11, h, m).getTime()
  const year = { year: 2026, since: '2026-01-01', days: 50, turns: 5000, workMs: 0, caught: 0, shiny: 0, hatched: 0, evolved: 0, rains: 0, bugsFixed: 0, levels: {}, tools: {}, projects: {}, specials: {}, bestDay: null, streak: { best: 0, run: 0, last: null } }
  const yesterday = { day: '2026-11-10', turns: 120, caught: 2, hatched: 0, evolved: 0, levels: {} }
  const { $, data } = slowStore({ year, day: { day: '2026-11-11', turns: 3, caught: 0, hatched: 0, evolved: 0, levels: {}, unfolded: yesterday, foldBy: 'gone', foldAt: at(9) } }, 0)
  S.markId = 'here'
  let now = at(9) + 30 * 1000
  $.clock.now = async () => now
  await tally($, 'turns')
  expect([(data.get('year') as any).days, Boolean((data.get('day') as any).unfolded)]).toEqual([50, true])
  now = at(9, 2)
  await tally($, 'turns')
  await tally($, 'turns')
  expect([(data.get('year') as any).days, (data.get('year') as any).turns, (data.get('day') as any).unfolded, (data.get('day') as any).turns]).toEqual([51, 5120, undefined, 6])
})

// Another session open beside this one, whose settings this one reads every 30 seconds
const BESIDE = ['here', 'elsewhere']

test("a setting a command here is writing isn't read back over it by a sync meanwhile, and a stroll turned off elsewhere lets its spot go", async () => {
  const { $, data } = slowStore({ wander: false, mode: 'free' })
  Object.assign(S, { tick: 200, nowMs: Date.parse('2026-11-11T12:00:00Z'), wander: true, wanderTarget: 12, commandsRunning: 1, restoredSeen: null, choosing: false, sessionsOpen: BESIDE })
  await syncSessions($)
  expect(S.wander).toBe(true)
  S.commandsRunning = 0
  await syncSessions($)
  expect(S.wander).toBe(false)
  expect(S.wanderTarget).toBeNull()
  data.set('wander', true)
  Object.assign(S, { wander: true, sessionsOpen: [] })
})

test("a settings read a command began during is let go, a birthday pick under way is kept, and auto evolve turned on elsewhere takes up an evolution due", async () => {
  const { $, data } = slowStore({ wander: true, mode: 'free', size: 'large', showAll: true })
  const get = $.store.get
  ;($.store as any).get = async (key: string) => {
    const value = await get(key)
    // A command begins as the size is read
    if (key === 'size') S.settingWrites += 1
    return value
  }
  Object.assign(S, { tick: 200, nowMs: Date.parse('2026-11-11T12:00:00Z'), size: 'small', commandsRunning: 0, pressesRunning: 0, restoredSeen: null, choosing: false, sessionsOpen: BESIDE })
  await syncSessions($)
  expect(S.size).toBe('small')
  ;($.store as any).get = get
  // Read with nothing begun meanwhile, it's taken
  await syncSessions($)
  expect(S.size).toBe('large')
  // A pick under way kept as another session turns show-all on
  Object.assign(S, { birthday: [5, 6], birthdayDraft: [9, 9], showAll: false })
  data.set('birthday', [5, 6])
  await syncSessions($)
  expect(S.showAll).toBe(true)
  expect(S.birthdayDraft).toEqual([9, 9])
  // Auto evolve turned on elsewhere takes up an evolution its level is due
  Object.assign(S, { mon: 'charmander', variant: 'default', stats: { charmander: { xp: 9000, caught: true } }, autoEvolve: false, cozy: false, evolving: null, evolveDue: null })
  data.set('autoEvolve', true)
  await syncSessions($)
  expect(S.evolveDue).toBeTruthy()
  // And turned off, the one due waits again for the press
  data.set('autoEvolve', false)
  await syncSessions($)
  expect(S.autoEvolve).toBe(false)
  S.sessionsOpen = []
})
