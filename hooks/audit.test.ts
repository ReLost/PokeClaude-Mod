import { test, expect } from '../tests/kit.ts'
import { run } from '../tests/helpers.ts'
import { startedWith } from '../tests/desktop.ts'
import './register.js'
import { S } from './state.js'
import { archiveOf, withMonthKept, withYearKept } from './archive.js'
import { lzw } from './custom.js'
import { newBuddy } from './buddy.js'
import { foldMonth, keepYear } from './play/archiving.js'
import { turnsToward } from './play/turnsteps.js'
import { loseMon } from './play/health.js'
import { keepable } from './play/fetching.js'
import { removeBuddies } from './play/buddying.js'
import { fleeWild } from './play/battling.js'
import { giveBundle, giveOrOwe, stepOwedItems } from './play/bag.js'
import { lostLetter } from './play/lostletter.js'
import { endRun } from './play/league.js'
import { settleOwed } from './play/growth.js'
import { buddyCare } from './play/buddying.js'
import { lookMark, pressLook } from './play/looking.js'
import { ask } from './play/asks.js'
import { harvestGarden } from './play/garden.js'
import { beat } from './play/sessions.js'
import { readSettings, settingsMark } from './play/loading.js'
import { friendshipOf } from './records.js'
import { randomLook } from './trainer-art.js'
import { statNow } from './meters.js'
import { withMonKeys, displayName } from './names.js'
import { readFriend, friendCode } from './friends.js'
import { routeFor } from './routes.js'
import { backUp, restore } from './backups.js'
import { fitRows } from './play/ticking.js'
import { wholeTeam } from './play/league.js'
import { buddyRows } from './buddy.js'
import { bandRows } from './layout.js'
import { stepEvolution } from './play/evolving.js'
import { markDex, restoreSettled, saveRecords, statSaving } from './play/saving.js'
import { saveHealth } from './play/checkup.js'
import { kindsOf } from './terrain.js'
import { flushToasts } from './play/toasts.js'
import { tally } from './play/journaling.js'
import { debugTap, nicknameMon } from './play/pokemon.js'
import { elmRingDue } from './play/alph.js'
import { pressButton } from './play/buttons.js'
import { weekOf } from './weekly.js'
import { MONS } from './sprites.js'
import { eggTurn } from './play/hatching.js'
import { markWorked } from './play/streak.js'
import { todaysQuests } from './play/quests.js'
import { crewVariant, shinyMarksOf } from './team.js'
import { reloadSave } from './play/trainer.js'
import { addRanchPoints, showExtra } from './play/ranch.js'
import { withWorkday } from './workdays.js'
import { dayKey } from './dates.js'
import { RESTORED_AT_KEY } from './storekeys.js'

// What a whole-app audit found, each fixed and kept so here

// A save as the store keeps it, behind a $ with as much as these reach for
function store(initial: Record<string, unknown> = {}) {
  const data = new Map(Object.entries(structuredClone(initial)))
  const toasts: string[] = []
  const $ = {
    store: {
      get: async (key: string) => (data.has(key) ? structuredClone(data.get(key)) : null),
      set: async (key: string, value: unknown) => void data.set(key, structuredClone(value)),
      delete: async (key: string) => void data.delete(key),
      keys: async () => [...data.keys()],
    },
    clock: { now: async () => S.nowMs, after: () => ({ cancel() {} }), every() {} },
    ui: { invalidate() {}, toast: async (text: unknown) => void toasts.push(JSON.stringify(text)), log() {} },
    state: { set: async () => {}, get: async () => null },
    session: { usage: async () => ({ context: { percent: 0 } }), surfaces: async () => [] },
    log: { error() {}, warn() {}, info() {} },
  }
  return { $, data, toasts }
}
const settled = async () => {
  for (let k = 0; k < 10; k++) await new Promise((done) => setTimeout(done, 0))
}
const NOON = new Date(2026, 10, 20, 12).getTime()
const month = (key: string, turns: number, lastDay: string) => ({ month: key, since: key + '-01', days: 3, turns, lastDay })

test('a day a restored backup brings back is not folded into the month again, nor over a month kept as finished', async () => {
  Object.assign(S, { nowMs: NOON, cozy: true })
  // In the month's tally already: left out
  const running = store({ month: month('2026-11', 50, '2026-11-19') })
  await foldMonth(running.$, { day: '2026-11-17', turns: 7 }, '2026-11-20')
  expect(running.data.get('month')).toMatchObject({ turns: 50, lastDay: '2026-11-19' })
  // A day after it is folded as ever
  await foldMonth(running.$, { day: '2026-11-20', turns: 7 }, '2026-11-21')
  expect(running.data.get('month')).toMatchObject({ turns: 57, lastDay: '2026-11-20' })
  // Of a month kept as finished: the archive keeps its whole month
  const archived = store({ archive: withMonthKept(archiveOf(null), month('2026-10', 400, '2026-10-31')) })
  await foldMonth(archived.$, { day: '2026-10-12', turns: 7 }, '2026-11-20')
  expect(archiveOf(archived.data.get('archive')).months).toMatchObject([{ month: '2026-10', turns: 400 }])
  expect(archived.data.has('month')).toBe(false)
})

test('a year kept as finished stays as it is when a backup of that year is folded again', async () => {
  const { $, data } = store({ archive: withYearKept(archiveOf(null), { year: 2025, since: '2025-01-01', days: 200, turns: 5000 }) })
  await keepYear($, { year: 2025, since: '2025-01-01', days: 3, turns: 9 })
  expect(archiveOf(data.get('archive')).years).toMatchObject([{ year: 2025, turns: 5000 }])
  await keepYear($, { year: 2026, since: '2026-01-01', days: 3, turns: 9 })
  expect(archiveOf(data.get('archive')).years.map((y) => y.year)).toEqual([2025, 2026])
})

test("turns counted from past the save's own count, as a backup restored leaves them, begin again", async () => {
  const { $, data } = store()
  S.turnsTotal = 40
  const stale = await turnsToward($, 'oakQuiz', { week: '2026-W47', from: 100 }, 'week', '2026-W47', 3)
  expect(stale.turns).toBe(1)
  expect(data.get('oakQuiz')).toMatchObject({ from: 39 })
  // One begun below the count goes on from where it was
  const sound = await turnsToward($, 'oakQuiz', { week: '2026-W47', from: 30 }, 'week', '2026-W47', 3)
  expect([sound.turns, sound.due]).toEqual([10, true])
})

test('a mon lost for good under Nuzlocke gets one grave, however many times its loss is asked for', async () => {
  const stats = { pikachu: { xp: 125, caught: true }, pidgey: { xp: 125, caught: true, fainted: { at: NOON } } }
  Object.assign(S, { nowMs: NOON, mon: 'pikachu', buddies: [], stats: structuredClone(stats) })
  const { $, data } = store({ stats })
  await loseMon($, 'pidgey')
  await loseMon($, 'pidgey')
  await settled()
  expect(data.get('graveyard')).toHaveLength(1)
  expect((data.get('stats') as any).pidgey.dead).toBeTruthy()
})

test('a GIF whose codes run out of order stops the read, and a sprite far too big is not kept', () => {
  // Code size 2: clear is 4, the end 5, the next code to be made 6. A first code 0, then 7, past it.
  expect(() => lzw(2, [0b00111000], 4)).toThrow('GIF data out of order')
  // One in order reads as before: clear, 0, 1, the end
  expect([...lzw(2, [0b01000100, 0b00001010], 2)]).toEqual([0, 1])
  expect(() => keepable({ sprite: 'x'.repeat(400 * 1000) })).toThrow('too big')
  expect(keepable({ sprite: 'small' })).toEqual({ sprite: 'small' })
})

test('a word that is no mon, however it reads to the engine, changes no record', async ($, on) => {
  const { saved } = await startedWith($, on, { mon: 'pikachu', mode: 'free', stats: { pikachu: { xp: 125, caught: true } } })
  expect(await run($, 'release constructor')).toContain('Unknown mon')
  expect(await run($, 'constructor')).toContain('Unknown')
  expect(Object.keys(saved.stats)).toEqual(['pikachu'])
  // Nor is one left in the box as this session holds it
  expect(await run($, 'box')).not.toMatch(/constructor/i)
})

test("a wild mon in the row of a buddy put away walks off from the lead's strip, and one seen off with its buddy gone trips nothing", async () => {
  const stats = { pikachu: { xp: 125, caught: true }, pidgey: { xp: 8000, caught: true } }
  const wild = { mon: 'rattata', key: 'rattata', variant: 'default', phase: 'battle', to: 'buddy', buddy: 'pidgey', x: 10, hp: 5, maxHp: 5 }
  Object.assign(S, { nowMs: NOON, mon: 'pikachu', variant: 'default', stats: structuredClone(stats), buddies: [newBuddy('pidgey')], buddiesLeaving: [], wild: { ...wild } })
  const { $ } = store({ stats, buddies: ['pidgey'] })
  await removeBuddies($, ['pidgey'])
  expect(S.buddies).toEqual([])
  expect(S.wild?.phase).toBe('fleeing')
  expect(S.wild?.to).toBeUndefined()
  // Its buddy gone by another way, seeing it off walks it off from the lead's strip rather than throwing
  S.wild = { ...wild }
  fleeWild($)
  expect(S.wild?.phase).toBe('fleeing')
  expect(S.wild?.to).toBeUndefined()
})

test('a reward that comes before the Bag opens is owed, and handed over once it does', async () => {
  Object.assign(S, { nowMs: NOON, cozy: false, showAll: false, trainerMode: true, trainerLevel: 2 })
  const { $, data } = store()
  expect(await giveOrOwe($, 'Lucky Egg', 'for 5 days of work in a row')).toBe(false)
  expect(data.get('itemsOwed')).toEqual([{ item: 'Lucky Egg', from: 'for 5 days of work in a row' }])
  stepOwedItems($)
  await settled()
  expect(data.has('bag')).toBe(false)
  // The Bag opens at Trainer Lv. 5
  S.trainerLevel = 5
  stepOwedItems($)
  await settled()
  expect((data.get('bag') as Record<string, number>)['Lucky Egg']).toBe(1)
  expect(data.has('itemsOwed')).toBe(false)
  // With the Bag open it goes straight in
  expect(await giveOrOwe($, 'Lucky Egg', 'for 5 days of work in a row')).toBe(true)
  expect((data.get('bag') as Record<string, number>)['Lucky Egg']).toBe(2)
})

test('several items given at once are owed as one before the Bag opens, and handed over together', async () => {
  Object.assign(S, { nowMs: NOON, cozy: false, showAll: false, trainerMode: true, trainerLevel: 4 })
  const { $, data } = store({ itemsOwed: [{ item: 'Potion', from: 'for a quiz' }] })
  expect(await giveBundle($, { 'Rare Candy': 7, 'Fire Stone': 2 }, 'for your research')).toBe(false)
  expect(data.get('itemsOwed')).toEqual([{ item: 'Potion', from: 'for a quiz' }, { items: { 'Rare Candy': 7, 'Fire Stone': 2 }, from: 'for your research' }])
  stepOwedItems($)
  await settled()
  S.trainerLevel = 5
  stepOwedItems($)
  await settled()
  expect(data.get('bag')).toMatchObject({ Potion: 1, 'Rare Candy': 7, 'Fire Stone': 2 })
  expect(data.has('itemsOwed')).toBe(false)
  expect(await giveBundle($, { 'Rare Candy': 1 }, 'for your research')).toBe(true)
  expect((data.get('bag') as Record<string, number>)['Rare Candy']).toBe(8)
})

test('owed items are handed over once though another session takes the claim over midway, and one the Bag shut on stays owed', async () => {
  Object.assign(S, { nowMs: NOON, cozy: false, showAll: false, trainerMode: true, trainerLevel: 5, markId: 'me' })
  const owed = [{ item: 'Oran Berry', from: "for Professor Oak's quiz" }, { item: 'Lucky Egg', from: 'for 5 days of work in a row' }]
  const { $, data } = store({ itemsOwed: owed })
  // Seen shut first, so its opening is looked at
  S.trainerLevel = 2
  stepOwedItems($)
  S.trainerLevel = 5
  // As the first goes into the Bag, a session whose Bag opened a moment later takes the claim
  // over and hands over what the line still holds
  const set = $.store.set
  $.store.set = async (key: string, value: unknown) => {
    await set(key, value)
    if (key === 'bag' && (data.get('itemsOwedClaim') as any)?.by === 'me') {
      await set('itemsOwedClaim', { by: 'other', at: NOON })
      for (const { item } of (data.get('itemsOwed') as typeof owed | undefined) ?? []) await set('given:' + item, true)
    }
  }
  stepOwedItems($)
  await settled()
  const bag = data.get('bag') as Record<string, number>
  expect(bag['Oran Berry']).toBe(1)
  expect(data.has('given:Oran Berry')).toBe(false)
  // The rest left to the session holding the claim now
  expect(bag['Lucky Egg']).toBeUndefined()
  expect(data.get('itemsOwed')).toEqual([owed[1]])
  // The Bag shut as one is given: it stays owed, first in line
  $.store.set = set
  data.set('itemsOwedClaim', { by: 'nobody', at: 0 })
  S.trainerLevel = 2
  stepOwedItems($)
  await settled()
  S.trainerLevel = 5
  const get = $.store.get
  $.store.get = async (key: string) => {
    // Shut once the claim is this session's and the line read
    if (key === 'itemsOwed' && (data.get('itemsOwedClaim') as any)?.by === 'me') S.trainerLevel = 2
    return get(key)
  }
  stepOwedItems($)
  await settled()
  $.store.get = get
  expect(data.get('itemsOwed')).toEqual([owed[1]])
  expect((data.get('bag') as Record<string, number>)['Lucky Egg']).toBeUndefined()
})

test("a letter lost on a month's last day waits to be found, the month turned", async () => {
  const lost = { month: '2026-10', turns: 30, from: 0, lostAt: '2026-10-31', place: 'Route 1' }
  Object.assign(S, { nowMs: new Date(2026, 10, 1, 12).getTime(), cozy: false, showAll: true, trainerMode: false, choosing: false, mon: 'pikachu', turnsTotal: 500 })
  const { $, data } = store({ lostLetter: lost })
  await lostLetter($)
  expect(data.get('lostLetter')).toEqual(lost)
  S.nowMs = new Date(2026, 10, 2, 12).getTime()
  await lostLetter($)
  expect(data.get('lostLetter')).toMatchObject({ month: '2026-10', found: '2026-11-02' })
})

test('a battle lost at the Plateau leaves a run another session has moved on since', async () => {
  S.leagueRoster = [{ key: 'lorelei' }, { key: 'bruno' }, { key: 'agatha' }, { key: 'lance' }, { key: 'champion' }] as any
  const { $, data } = store({ league: { next: 2, run: ['lorelei', 'bruno'], fame: [] } })
  await endRun($, { key: 'lorelei' })
  expect(data.get('league')).toMatchObject({ next: 2, run: ['lorelei', 'bruno'] })
  // Lost to the one the run stands at, it starts over
  await endRun($, { key: 'agatha' })
  expect(data.get('league')).toMatchObject({ next: 0, run: [] })
})

test("an auto's pet that finds the meter filled already, another session's having got there first, brings no friendship", async () => {
  const stats = { pikachu: { xp: 125, caught: true, friendship: 100, happiness: { value: 100, at: NOON } } }
  Object.assign(S, { nowMs: NOON, mon: 'pikachu', buddies: [], owed: [], paying: 0, stats: structuredClone(stats), pettingFills: 'pikachu', pettingUpTo: 80, cozy: true, sootheTurns: 0 })
  const { $ } = store({ stats })
  await settleOwed($)
  expect(friendshipOf('pikachu')).toBe(100)
  // One that fills something, or a pet of your own with no bound, makes it fonder as ever
  Object.assign(S, { pettingFills: 'pikachu', pettingUpTo: null })
  await settleOwed($)
  expect(friendshipOf('pikachu')).toBeGreaterThan(100)
  expect(statNow('pikachu', 'happiness')).toBe(100)
})

test('a buddy still being petted counts no pet more, however fast the clicks come', async () => {
  const stats = { pikachu: { xp: 125, caught: true }, pidgey: { xp: 8000, caught: true, happiness: { value: 20, at: NOON } } }
  const b = { ...newBuddy('pidgey'), shown: true }
  Object.assign(S, { nowMs: NOON, tick: 100, mon: 'pikachu', stats: structuredClone(stats), buddies: [b], owed: [], wild: null })
  const { $, data } = store({ stats })
  await buddyCare($, b, 'pet')
  expect(data.get('pets')).toBe(1)
  expect((await buddyCare($, b, 'pet')).text).toContain('is enjoying the pets')
  expect(data.get('pets')).toBe(1)
})

test("a second click on a preset's ✕, landing once the first has dropped it, drops no other", async () => {
  const rolled = [0.1, 0.5, 0.9].map((n) => randomLook(() => n))
  const looks = rolled.filter((look, i) => rolled.findIndex((other) => JSON.stringify(other) === JSON.stringify(look)) === i)
  expect(looks).toHaveLength(3)
  Object.assign(S, { lookPresets: structuredClone(looks) })
  const { $, data } = store({ lookPresets: looks })
  const key = 'look-forget-0-' + lookMark(looks[0])
  ask('look', 'forget', S.nowMs - 2000, '0-' + lookMark(looks[0]))
  await Promise.all([pressLook($, key), pressLook($, key)])
  expect(data.get('lookPresets')).toEqual(looks.slice(1))
})

test('two presses at once pick the ripe berries once', async () => {
  const ripe = { plots: [{ berry: 'oran', water: 9999 }, { berry: null, water: 0 }, { berry: null, water: 0 }] }
  Object.assign(S, { nowMs: NOON, cozy: false, showAll: true, trainerMode: false })
  const first = store({ garden: ripe })
  await harvestGarden(first.$)
  const once = Object.values((first.data.get('bag') ?? {}) as Record<string, number>).reduce((sum, n) => sum + n, 0)
  expect(once).toBeGreaterThan(0)
  // The most one harvest can bring is never passed by two at once
  let most = 0
  for (let k = 0; k < 20; k++) {
    const { $, data } = store({ garden: ripe })
    await Promise.all([harvestGarden($), harvestGarden($)])
    most = Math.max(most, Object.values((data.get('bag') ?? {}) as Record<string, number>).reduce((sum, n) => sum + n, 0))
  }
  expect(most).toBeLessThanOrEqual(4)
})

test('time off is counted once, by the beat that finds it: the mark is written before the meters slow', async () => {
  const hours = 10 * 3600 * 1000
  const stats = { pikachu: { xp: 125, caught: true, food: { value: 100, at: NOON }, happiness: { value: 100, at: NOON } } }
  Object.assign(S, { nowMs: NOON + hours, mon: 'pikachu', buddies: [], stats: structuredClone(stats), needsOn: true })
  const { $, data } = store({ stats, seenAt: NOON })
  await Promise.all([beat($), beat($)])
  await settled()
  const once = statNow('pikachu', 'food')
  // The same time off, found by one beat alone
  Object.assign(S, { stats: structuredClone(stats) })
  const alone = store({ stats, seenAt: NOON })
  await beat(alone.$)
  await settled()
  expect(once).toBe(statNow('pikachu', 'food'))
  expect(data.get('seenAt')).toBe(NOON + hours)
  // A mark ahead of the clock, as a clock set back leaves, is written anew
  const ahead = store({ stats, seenAt: NOON + 2 * hours })
  await beat(ahead.$)
  expect(ahead.data.get('seenAt')).toBe(NOON + hours)
})

test("a setting changed in another session is this one's too, once the settings are read again", async () => {
  const { $, data } = store({ 'auto:catch': true, weather: true })
  await readSettings($)
  const before = settingsMark()
  data.set('weather', false)
  data.set('size', 'small')
  await readSettings($)
  expect(S.weatherOn).toBe(false)
  expect(S.size).toBe('small')
  expect(settingsMark()).not.toBe(before)
})

test('a mon named as it reads is the mon, in a command that takes one', async ($, on) => {
  expect(withMonKeys("release farfetch'd")).toBe('release farfetchd')
  expect(withMonKeys('buddy mr. mime')).toBe('buddy mrmime')
  expect(withMonKeys('nidoran♀')).toBe('nidoran_female')
  // A name two keys read as stays as typed
  expect(withMonKeys('pikachu')).toBe('pikachu')
  const { saved } = await startedWith($, on, { mon: 'pikachu', mode: 'free', stats: { pikachu: { xp: 125, caught: true }, mrmime: { xp: 125, caught: true } } })
  expect(await run($, 'release mr. mime')).toContain('You release ' + displayName('mrmime'))
  expect(Object.keys(saved.stats)).toEqual(['pikachu'])
  // Where the words are free, they stay as typed
  expect(await run($, 'nickname mr. mime')).toContain('mr. mime')
})

test('a name given with /pokemon card is kept, and words that leave no name change none', async ($, on) => {
  const { saved } = await startedWith($, on, { mon: 'pikachu', mode: 'free', trainer: 'Red', stats: { pikachu: { xp: 125, caught: true } } })
  // What the reply says of the name is in desktop.test.ts, where the card has a folder to go to
  await run($, 'card Blue')
  expect(saved.trainer).toBe('Blue')
  await run($, 'card ')
  expect(saved.trainer).toBe('Blue')
})

test('a friend code naming no trainer is no friend, and its stats read no higher than a trainer has', () => {
  const sound = readFriend(friendCode({ name: 'Blue', mon: 'eevee', variant: 'default', trainer: 12345, level: 7, badges: 5, caught: 82 }))
  expect(sound).toMatchObject({ name: 'Blue', trainer: 12345, level: 7, badges: 5, caught: 82 })
  expect(readFriend(friendCode({ name: 'Blue', mon: 'eevee', variant: 'default', trainer: 12345, level: 255, badges: 255, caught: 65535 }))).toMatchObject({ level: 20, badges: 8, caught: 151 })
})

test('a day before the one kept moves the journey nowhere', () => {
  const kept = { index: 4, day: '2026-11-20' }
  expect(routeFor(kept, new Date(2026, 10, 19, 23).getTime())).toEqual(kept)
  expect(routeFor(kept, new Date(2026, 10, 20, 9).getTime())).toEqual(kept)
  expect(routeFor(kept, new Date(2026, 10, 21, 9).getTime())).toEqual({ index: 5, day: dayKey(new Date(2026, 10, 21, 9).getTime()) })
})

test('a backup made on a gap, as a session starts, leaves the ones kept for good before each version unread', async () => {
  const hour = 3600 * 1000
  Object.assign(S, { nowMs: NOON })
  const { $ } = store({ mon: 'pikachu', stats: { pikachu: { xp: 125 } } }) as any
  const dir = 'C:/home/.claude/pokeclaude-mod-backups'
  const kept = (at: number, xp: number) => JSON.stringify({ at, data: { mon: 'pikachu', stats: { pikachu: { xp } } } })
  const files = new Map([[dir + '/recent-0.json', kept(NOON - 10 * hour, 1)], [dir + '/before-0.89.0.json', kept(NOON - 5 * hour, 2)]])
  const read: string[] = []
  $.env = { get: async (name: string) => (name === 'USERPROFILE' ? 'C:/home' : undefined) }
  $.fs = {
    exists: async (path: string) => path === dir || files.has(path),
    list: async () => [...files.keys()].map((path) => ({ name: path.slice(dir.length + 1), kind: 'file', size: files.get(path)!.length, mtimeMs: NOON - hour })),
    read: async (path: string) => (read.push(path), files.get(path)),
    write: async (path: string, text: string) => void files.set(path, text),
  }
  // The newest of the recent ones is old enough, so one is made, in the next slot free
  expect((await backUp($, { gapMs: 4 * hour })).slot).toBe('recent-1')
  expect(read.some((path) => path.includes('before-'))).toBe(false)
  expect(read).toContain(dir + '/recent-0.json')
  // With one young enough now, the save is not read at all for the next
  const reads = { n: 0 }
  const get = $.store.get
  $.store.get = async (key: string) => (reads.n++, get(key))
  S.nowMs = NOON + hour
  expect((await backUp($, { gapMs: 4 * hour })).slot).toBeNull()
  expect(reads.n).toBeLessThan(3)
})

test("a mon evolved has its record at once, so a turn's XP landing before the move is through adds to it", async () => {
  const stats = { charmander: { xp: 5000, caught: true, nickname: 'Char', friendship: 200 } }
  Object.assign(S, { nowMs: NOON, tick: 100, mon: 'charmander', variant: 'default', stats: structuredClone(stats), buddies: [], attack: null, wild: null, evolveDue: null, evolving: { from: 'charmander', into: 'charmeleon' }, partyPicks: [], partyAgents: {}, cozy: true })
  const { $, data } = store({ stats, mon: 'charmander' })
  stepEvolution($)
  // Before anything is awaited, the evolved mon is no mon without a record
  expect(S.mon).toBe('charmeleon')
  expect(S.stats.charmeleon).toMatchObject({ xp: 5000, nickname: 'Char', friendship: 200 })
  // XP a turn brings meanwhile lands on it, saved as a turn saves it, and is kept through the move
  S.stats.charmeleon = { ...S.stats.charmeleon, xp: 5050 }
  saveRecords($, ['charmeleon'])
  await settled()
  await settled()
  expect((data.get('stats') as any).charmeleon).toMatchObject({ xp: 5050, nickname: 'Char', friendship: 200 })
  expect((data.get('stats') as any).charmander).toBeUndefined()
  expect(data.get('mon')).toBe('charmeleon')
})

test('a backup that differs only in what open sessions rewrite on their own is none new, and one dated far ahead is written over first', async () => {
  const hour = 3600 * 1000
  Object.assign(S, { nowMs: NOON })
  const save = { mon: 'pikachu', stats: { pikachu: { xp: 125 } } }
  // The Ranch's turns and its meadow's look move on their own too, all night with its tab open
  const { $, data } = store({ ...save, seenAt: { a: NOON }, sessions: { a: NOON }, ranchLastOut: { pidgey: NOON }, ranchLooked: NOON }) as any
  const dir = 'C:/home/.claude/pokeclaude-mod-backups'
  const kept = (at: number, extra = {}) => JSON.stringify({ at, data: { ...save, ...extra } })
  const files = new Map<string, string>()
  for (let k = 0; k < 10; k++) files.set(dir + '/recent-' + k + '.json', kept(NOON - (k + 1) * hour, { seenAt: { a: k } }))
  $.env = { get: async (name: string) => (name === 'USERPROFILE' ? 'C:/home' : undefined) }
  $.fs = {
    exists: async (path: string) => path === dir || files.has(path),
    list: async () => [...files.keys()].map((path) => ({ name: path.slice(dir.length + 1), kind: 'file', size: files.get(path)!.length, mtimeMs: NOON - hour })),
    read: async (path: string) => files.get(path),
    write: async (path: string, text: string) => void files.set(path, text),
  }
  expect((await backUp($)).slot).toBeNull()
  // The box changed, a backup is made: over the one a clock set wrong dated a week ahead, not the oldest
  files.set(dir + '/recent-3.json', kept(NOON + 7 * 24 * hour))
  data.set('stats', { pikachu: { xp: 200 } })
  const made = await backUp($)
  expect(made.slot).toBe('recent-3')
  expect(made.newestAt).toBe(NOON - hour)
})

test('an Egg another session started meanwhile keeps its place, and the line waiting stays as it was', async () => {
  const carried = { mon: 'eevee', variant: 'default', tier: 'common', steps: 0, total: 1000 }
  const waiting = { mon: 'lapras', variant: 'default', tier: 'rare', steps: 0, total: 2000 }
  Object.assign(S, { nowMs: NOON, cozy: false, showAll: true, trainerMode: false, egg: null, eggsWaiting: 1, buddies: [] })
  const { $, data } = store({ eggsWaiting: [waiting] }) as any
  const get = $.store.get
  let eggReads = 0
  // No Egg as the turn first looks, the other session's there by the time the line is read
  $.store.get = async (key: string) => (key !== 'egg' ? get(key) : eggReads++ === 0 ? null : structuredClone(carried))
  await eggTurn($)
  expect(data.has('egg')).toBe(false)
  expect(data.get('eggsWaiting')).toEqual([waiting])
})

test("a run reaching a reward's days gives it only past the best run before, so a run started over brings none again", async () => {
  const yesterday = dayKey(NOON - 24 * 3600 * 1000)
  Object.assign(S, { nowMs: NOON, markId: 'me', streakLoreAsked: true, cozy: false, showAll: true, trainerMode: false })
  const again = store({ streak: { run: 4, best: 7, last: yesterday } })
  await markWorked(again.$, NOON)
  expect(again.data.get('streak')).toEqual({ run: 5, best: 7, last: dayKey(NOON) })
  expect(again.data.has('bag')).toBe(false)
  expect(again.data.has('itemsOwed')).toBe(false)
  // A run reaching five past a best of four brings its Lucky Egg
  const first = store({ streak: { run: 4, best: 4, last: yesterday } })
  await markWorked(first.$, NOON)
  expect((first.data.get('bag') as Record<string, number>)['Lucky Egg']).toBe(1)
})

test("a day before the quests' own goes on with the later day's, not rolled anew", async () => {
  Object.assign(S, { nowMs: NOON, quests: null })
  const { $, data } = store()
  const rolled = await todaysQuests($)
  S.nowMs = NOON - 24 * 3600 * 1000
  expect(await todaysQuests($)).toEqual(rolled)
  expect(data.get('quests')).toEqual(rolled)
})

test('a shiny the Pokédex marks walks as one in your team, the rest in their own colors', () => {
  const dex = { pikachu: { caught: 1, shiny: true }, eevee: { caught: 1 } }
  Object.assign(S, { stats: { pikachu: { xp: 125, caught: true }, eevee: { xp: 125, caught: true } } })
  expect(shinyMarksOf(dex)).toEqual({ pikachu: { shiny: true } })
  expect(shinyMarksOf(null)).toEqual({})
  expect(crewVariant('pikachu', shinyMarksOf(dex))).toBe('shiny')
  expect(crewVariant('eevee', shinyMarksOf(dex))).toBe('default')
})

test('a route kept further ahead than tomorrow, as a clock set wrong once leaves, is passed', () => {
  expect(routeFor({ index: 4, day: '2026-11-25' }, NOON)).toEqual({ index: 5, day: dayKey(NOON) })
  expect(routeFor({ index: 4, day: '2026-11-21' }, NOON)).toEqual({ index: 4, day: '2026-11-21' })
})

test('an evolution due for a mon given an Everstone since is called off', () => {
  Object.assign(S, { nowMs: NOON, evolving: null, attack: null, evolveDue: 'charmeleon', mon: 'charmander', stats: { charmander: { xp: 5000, caught: true, everstone: true } } })
  const { $ } = store()
  stepEvolution($)
  expect(S.evolveDue).toBeNull()
  expect(S.evolving).toBeNull()
})

test("a mon evolving into a kind another session put in the box meanwhile leaves that one's record as it is", async () => {
  const stats = { charmander: { xp: 5000, caught: true, nickname: 'Char' } }
  Object.assign(S, { nowMs: NOON, tick: 100, mon: 'charmander', variant: 'default', stats: structuredClone(stats), buddies: [], attack: null, wild: null, evolveDue: null, evolving: { from: 'charmander', into: 'charmeleon' }, partyPicks: [], partyAgents: {}, cozy: true, restoredSeen: null })
  // Another session's Charmeleon, caught a moment ago, stronger than this one will be
  const theirs = { xp: 9000, caught: true, nickname: 'Theirs', friendship: 120 }
  const { $, data } = store({ stats: { ...stats, charmeleon: theirs }, mon: 'charmander' })
  stepEvolution($)
  for (let k = 0; k < 4; k++) await settled()
  expect((data.get('stats') as any).charmeleon).toMatchObject(theirs)
  expect((data.get('stats') as any).charmander).toBeUndefined()
})

test('a restore turned away, another session writing its own back, loads nothing half written', async () => {
  Object.assign(S, { nowMs: NOON, mon: 'eevee', restoredSeen: null })
  const { $ } = store({ mon: 'pikachu', stats: { pikachu: { xp: 125 } } }) as any
  const busy = Object.assign(new Error('busy'), { busy: true })
  let thrown = null
  await reloadSave($, async () => { throw busy }).catch((err) => (thrown = err))
  expect(thrown).toBe(busy)
  expect(S.mon).toBe('eevee')
  expect(S.restoredSeen).toBeNull()
})

test('an evolution begun while a backup is put back ends with the save it began on, never finishing on the one restored', async () => {
  Object.assign(S, { nowMs: NOON, mon: 'eevee', restoredSeen: null, evolving: null, paneOn: false })
  const { $ } = store({ mon: 'pikachu', stats: { pikachu: { xp: 125 } } }) as any
  Object.assign($.ui, { close: async () => {}, open: async () => ({ isPlaced: false }), panes: async () => [] })
  await reloadSave($, async () => {
    S.evolving = { from: 'eevee', into: 'vaporeon' }
    return true
  })
  expect(S.mon).toBe('pikachu')
  expect(S.evolving).toBeNull()
})

test("a newest backup cut short is no backup: an empty box after it still isn't backed up over the one before, and the ring full it's the first written over", async () => {
  const hour = 3600 * 1000
  Object.assign(S, { nowMs: NOON })
  const { $, data } = store({ mon: 'pikachu', stats: {} }) as any
  const dir = 'C:/home/.claude/pokeclaude-mod-backups'
  const whole = (at: number) => JSON.stringify({ at, data: { mon: 'pikachu', stats: { pikachu: { xp: 125 } } } })
  // The ring full, its newest cut short
  const files = new Map([[dir + '/recent-0.json', '{"at":' + (NOON - hour) + ',"data":{"mon":"pik'], ...Array.from({ length: 9 }, (_, k) => [dir + '/recent-' + (k + 1) + '.json', whole(NOON - (k + 3) * hour)] as [string, string])])
  $.env = { get: async (name: string) => (name === 'USERPROFILE' ? 'C:/home' : undefined) }
  $.fs = {
    exists: async (path: string) => path === dir || files.has(path),
    list: async () => [...files.keys()].map((path) => ({ name: path.slice(dir.length + 1), kind: 'file', size: files.get(path)!.length, mtimeMs: NOON - hour })),
    read: async (path: string) => files.get(path),
    write: async (path: string, text: string) => void files.set(path, text),
  }
  // A store file lost reads as an empty box: on a gap, kept off the ring, as the whole one has mons
  const skipped = await backUp($, { gapMs: 30 * 60 * 1000 })
  expect(skipped.slot).toBeNull()
  expect(skipped.newestAt).toBe(NOW_MINUS(3))
  // With mons again, the backup goes over the broken one first
  data.set('stats', { pikachu: { xp: 300 } })
  expect((await backUp($)).slot).toBe('recent-0')
  function NOW_MINUS(h: number) {
    return NOON - h * hour
  }
})

test('quests and a streak kept on a day further ahead than tomorrow, as a clock set wrong once leaves, start anew', async () => {
  const later = new Date(2030, 0, 1, 12).getTime()
  Object.assign(S, { nowMs: later, quests: null })
  const { $, data } = store()
  expect((await todaysQuests($)).day).toBe('2030-01-01')
  S.nowMs = NOON
  const rolled = await todaysQuests($)
  expect(rolled.day).toBe(dayKey(NOON))
  expect((data.get('quests') as any).day).toBe(dayKey(NOON))
  expect(withWorkday({ run: 5, best: 9, last: '2030-01-01' }, dayKey(NOON))).toEqual({ run: 1, best: 9, last: dayKey(NOON) })
  // Tomorrow's, as a time zone moved west leaves, is kept
  const tomorrow = { run: 3, best: 3, last: dayKey(NOON + 24 * 3600 * 1000) }
  expect(withWorkday(tomorrow, dayKey(NOON))).toBe(tomorrow)
})

test('nothing of the ranch goes in over a save a restore is writing back', async () => {
  Object.assign(S, { nowMs: NOON, restoredSeen: null, ranchPoints: 0, ranchHidden: [], cozy: false })
  const { $, data } = store({ restoredAt: { restoring: NOON }, ranchProgress: { points: 50, kinds: [] } })
  await addRanchPoints($, 5)
  await showExtra($, 'well', false)
  expect(data.get('ranchProgress')).toEqual({ points: 50, kinds: [] })
  expect(data.has('ranchHidden')).toBe(false)
  data.delete('restoredAt')
  await addRanchPoints($, 5)
  expect(data.get('ranchProgress')).toMatchObject({ points: 55, kinds: [] })
})

test("today's daily backup cut short is written again, and one dated far ahead goes with a backup asked for, however like the newest the save is", async () => {
  const hour = 3600 * 1000
  Object.assign(S, { nowMs: NOON })
  const save = { mon: 'pikachu', stats: { pikachu: { xp: 125 } } }
  const { $ } = store(save) as any
  const dir = 'C:/home/.claude/pokeclaude-mod-backups'
  const today = 'daily-' + new Date(NOON).getDay()
  const other = 'daily-' + ((new Date(NOON).getDay() + 1) % 7)
  const files = new Map([
    [dir + '/recent-0.json', JSON.stringify({ at: NOON - hour, data: save })],
    [dir + '/' + today + '.json', '{"at":' + (NOON - hour) + ',"data":{"mo'],
    [dir + '/' + other + '.json', JSON.stringify({ at: NOON + 30 * 24 * hour, data: save })],
  ])
  $.env = { get: async (name: string) => (name === 'USERPROFILE' ? 'C:/home' : undefined) }
  $.fs = {
    exists: async (path: string) => path === dir || files.has(path),
    list: async () => [...files.keys()].map((path) => ({ name: path.slice(dir.length + 1), kind: 'file', size: files.get(path)!.length, mtimeMs: NOON - hour })),
    read: async (path: string) => files.get(path),
    write: async (path: string, text: string) => void files.set(path, text),
  }
  await backUp($)
  expect(JSON.parse(files.get(dir + '/' + today + '.json')!).at).toBe(NOON)
  expect(JSON.parse(files.get(dir + '/' + other + '.json')!).at).toBe(NOON)
})

test("a catch tells the Ranch's biomes grown by what its own write changed, never again for another session's catch", async () => {
  const forest = kindsOf('forest')
  const need = Math.ceil(forest.length * 0.5)
  const plenty = MONS.filter((key) => !forest.includes(key)).slice(0, 25)
  const dex = Object.fromEntries([...plenty, ...forest.slice(0, need)].map((key) => [key, { seen: 1, caught: 1 }]))
  // This session hasn't synced the other's catch that grew the forest
  Object.assign(S, { nowMs: NOON, cozy: false, showAll: true, trainerMode: false, caughtCount: 25 + need, caughtKinds: [...plenty], restoredSeen: null, ranchHidden: [], ranchSeed: 0 })
  const { $, toasts } = store({ dex })
  await markDex($, plenty[0], { seen: 2, caught: 2 })
  await markDex($, forest[need], { seen: 3, caught: 3 })
  flushToasts($)
  expect(toasts.join()).not.toContain('The forest on the Ranch grew')
})

test("an evolved mon's record waits to be saved the moment the evolution ends, so no sync meanwhile takes it for a mon released", () => {
  const stats = { charmander: { xp: 5000, caught: true, nickname: 'Char' } }
  Object.assign(S, { nowMs: NOON, tick: 100, mon: 'charmander', variant: 'default', stats: structuredClone(stats), buddies: [], attack: null, wild: null, evolveDue: null, evolving: { from: 'charmander', into: 'charmeleon' }, partyPicks: [], partyAgents: {}, cozy: true, restoredSeen: null })
  const { $ } = store({ stats, mon: 'charmander' })
  const was = statSaving
  stepEvolution($)
  expect(statSaving).toBeGreaterThan(was)
  expect(S.stats.charmeleon).toMatchObject({ xp: 5000, nickname: 'Char' })
  // The mon it evolved from stays in the save till 'evolved' is written, for the other sessions
  expect(S.stats.charmander).toBeDefined()
})

test('daily backups dated far ahead are written over one a backup, so the saves they hold go one at a time', async () => {
  const hour = 3600 * 1000
  Object.assign(S, { nowMs: NOON })
  const save = { mon: 'pikachu', stats: { pikachu: { xp: 125 } } }
  const { $ } = store(save) as any
  const dir = 'C:/home/.claude/pokeclaude-mod-backups'
  const day = new Date(NOON).getDay()
  const ahead = [1, 2].map((k) => 'daily-' + ((day + k) % 7))
  // Most agree with the clock, so the two far ahead are a clock set wrong once
  const files = new Map([...[0, 1, 2].map((k) => [dir + '/recent-' + k + '.json', JSON.stringify({ at: NOON - (k + 1) * hour, data: save })] as [string, string]), ...ahead.map((slot) => [dir + '/' + slot + '.json', JSON.stringify({ at: NOON + 30 * 24 * hour, data: save })] as [string, string])])
  $.env = { get: async (name: string) => (name === 'USERPROFILE' ? 'C:/home' : undefined) }
  $.fs = {
    exists: async (path: string) => path === dir || files.has(path),
    list: async () => [...files.keys()].map((path) => ({ name: path.slice(dir.length + 1), kind: 'file', size: files.get(path)!.length, mtimeMs: NOON - hour })),
    read: async (path: string) => files.get(path),
    write: async (path: string, text: string) => void files.set(path, text),
  }
  await backUp($)
  expect(ahead.filter((slot) => JSON.parse(files.get(dir + '/' + slot + '.json')!).at === NOON)).toHaveLength(1)
  await backUp($)
  expect(ahead.filter((slot) => JSON.parse(files.get(dir + '/' + slot + '.json')!).at === NOON)).toHaveLength(2)
})

test("a session whose reload after a restore failed never takes a lost store file for its own to fill", async () => {
  const { $ } = store({})
  Object.assign(S, { restoredSeen: undefined, nowMs: NOON })
  expect(await restoreSettled($)).toBe(false)
  Object.assign(S, { restoredSeen: 5 })
  expect(await restoreSettled($)).toBe(true)
  S.restoredSeen = null
})

test("the save's check tells a backup dated ahead and the newest one too old both, one never hiding the other", async () => {
  const hour = 3600 * 1000
  Object.assign(S, { nowMs: NOON })
  const save = { mon: 'pikachu', stats: { pikachu: { xp: 125 } }, dex: {} }
  const { $ } = store(save) as any
  const dir = 'C:/home/.claude/pokeclaude-mod-backups'
  const files = new Map([[dir + '/recent-0.json', JSON.stringify({ at: NOON - 30 * 24 * hour, data: save })], [dir + '/recent-1.json', JSON.stringify({ at: NOON + 30 * 24 * hour, data: save })]])
  $.env = { get: async (name: string) => (name === 'USERPROFILE' ? 'C:/home' : undefined) }
  $.fs = {
    exists: async (path: string) => path === dir || files.has(path),
    list: async () => [...files.keys()].map((path) => ({ name: path.slice(dir.length + 1), kind: 'file', size: files.get(path)!.length, mtimeMs: NOON - hour })),
    read: async (path: string) => files.get(path),
    write: async (path: string, text: string) => void files.set(path, text),
  }
  const { problems } = await saveHealth($)
  expect(problems.some((p: string) => p.startsWith('A backup is dated ahead'))).toBe(true)
  expect(problems.some((p: string) => p.startsWith('The newest backup is'))).toBe(true)
  // One kept for good before a version, dated ahead, is no problem: it's never written over
  files.delete(dir + '/recent-1.json')
  files.set(dir + '/before-0.89.0.json', JSON.stringify({ at: NOON + 30 * 24 * hour, data: save }))
  expect((await saveHealth($)).problems.some((p: string) => p.startsWith('A backup is dated ahead'))).toBe(false)
})

test('a backup reads when each other was made once, again only once its file changes', async () => {
  const hour = 3600 * 1000
  Object.assign(S, { nowMs: NOON })
  const save = { mon: 'pikachu', stats: { pikachu: { xp: 125 } } }
  const { $, data } = store(save) as any
  const dir = 'C:/home/.claude/pokeclaude-mod-backups'
  const files = new Map<string, string>()
  // All ten taken, so a backup writes over one already read
  for (let k = 0; k < 10; k++) files.set(dir + '/recent-' + k + '.json', JSON.stringify({ at: NOON - (k + 2) * hour, data: { ...save, n: k } }, null, 2))
  files.set(dir + '/daily-' + new Date(NOON).getDay() + '.json', JSON.stringify({ at: NOON - 3 * hour, data: save }, null, 2))
  const reads: string[] = []
  $.env = { get: async (name: string) => (name === 'USERPROFILE' ? 'C:/home' : undefined) }
  $.fs = {
    exists: async (path: string) => path === dir || files.has(path),
    // Size and time the same for every file, as a rewrite within the same second and size leaves
    list: async () => [...files.keys()].map((path) => ({ name: path.slice(dir.length + 1), kind: 'file', size: 1000, mtimeMs: NOON - 2 * hour })),
    read: async (path: string) => (reads.push(path), files.get(path)),
    write: async (path: string, text: string) => void files.set(path, text),
  }
  await backUp($, { gapMs: hour })
  const first = reads.length
  reads.length = 0
  data.set('stats', { pikachu: { xp: 300 } })
  await backUp($, { gapMs: hour })
  // The newest read whole to compare, the rest known by their tops already
  expect(reads.length).toBeLessThan(first)
  expect(new Set(reads).size).toBeLessThanOrEqual(2)
  // A file this session writes anew, though its size and time read the same, is read anew
  const newest = (await backUp($, { gapMs: 10 * hour })).newestAt
  expect(newest).toBe(NOON)
  // A newest young enough holds the save back without a whole read
  reads.length = 0
  await backUp($, { gapMs: 10 * hour })
  expect(reads).toEqual([])
  // One another session wrote anew, its time changed, is read anew
  const list = $.fs.list
  $.fs.list = async () => (await list()).map((f: any) => (f.name === 'recent-5.json' ? { ...f, mtimeMs: NOON - hour } : f))
  reads.length = 0
  await backUp($, { gapMs: 10 * hour })
  expect(reads.some((path) => path.endsWith('recent-5.json'))).toBe(true)
  // And one just written, too young to trust its time, every time
  $.fs.list = async () => (await list()).map((f: any) => (f.name === 'recent-4.json' ? { ...f, mtimeMs: NOON } : f))
  for (let k = 0; k < 2; k++) {
    reads.length = 0
    await backUp($, { gapMs: 10 * hour })
    expect(reads.some((path) => path.endsWith('recent-4.json'))).toBe(true)
  }
  $.fs.list = list
})

test('time off a failure leaves uncounted is left for the next beat, its mark put back', async () => {
  const hours = 10 * 3600 * 1000
  const stats = { pikachu: { xp: 125, caught: true, food: { value: 100, at: NOON }, happiness: { value: 100, at: NOON } } }
  Object.assign(S, { nowMs: NOON + hours, mon: 'pikachu', buddies: [], stats: structuredClone(stats), needsOn: true })
  const { $, data } = store({ stats, seenAt: NOON }) as any
  const get = $.store.get
  $.store.get = async (key: string) => (key === 'stats' ? Promise.reject(new Error('disk')) : get(key))
  await beat($).catch(() => null)
  expect(data.get('seenAt')).toBe(NOON)
})

test('time off two sessions woke to together is counted by one, the other finding the mark moved on', async () => {
  const hours = 10 * 3600 * 1000
  const stats = { pikachu: { xp: 125, caught: true, food: { value: 100, at: NOON }, happiness: { value: 100, at: NOON } } }
  Object.assign(S, { nowMs: NOON + hours, mon: 'pikachu', buddies: [], stats: structuredClone(stats), needsOn: true })
  const { $, data } = store({ stats, seenAt: NOON }) as any
  // Another session waking a moment sooner moved the mark on after this one first read it
  const get = $.store.get
  let reads = 0
  $.store.get = async (key: string) => (key === 'seenAt' && reads++ > 0 ? NOON + hours - 1000 : get(key))
  await beat($)
  expect(data.get('stats')).toEqual(stats)
})

test("a restore asked for while another session's claim holds is refused, nothing written, and the Ranch's seed and look are kept", async () => {
  const hour = 3600 * 1000
  Object.assign(S, { nowMs: NOON })
  const save = { mon: 'pikachu', stats: { pikachu: { xp: 125 } } }
  const { $, data } = store({ ...save, ranchSeed: 7, ranchLooked: NOON - 5, restoreClaim: { at: NOON - 1000, by: 'other' } }) as any
  const dir = 'C:/home/.claude/pokeclaude-mod-backups'
  const files = new Map([[dir + '/recent-0.json', JSON.stringify({ at: NOON - hour, data: { mon: 'eevee', stats: { eevee: { xp: 125 } }, ranchSeed: 3 } })]])
  $.env = { get: async (name: string) => (name === 'USERPROFILE' ? 'C:/home' : undefined) }
  $.fs = {
    exists: async (path: string) => path === dir || files.has(path),
    list: async () => [...files.keys()].map((path) => ({ name: path.slice(dir.length + 1), kind: 'file', size: files.get(path)!.length, mtimeMs: NOON - hour })),
    read: async (path: string) => files.get(path),
    write: async (path: string, text: string) => void files.set(path, text),
  }
  const before = new Map(files)
  await expect(restore($, 'recent-0')).rejects.toMatchObject({ busy: true })
  expect(data.get('mon')).toBe('pikachu')
  expect(files).toEqual(before)
  expect(data.get('restoreClaim')).toMatchObject({ by: 'other' })
  // The claim run out, the restore goes on, the seed and the look kept
  data.set('restoreClaim', { at: NOON - 2 * 60 * 1000, by: 'other' })
  await restore($, 'recent-0')
  expect(data.get('mon')).toBe('eevee')
  expect(data.get('ranchSeed')).toBe(7)
  expect(data.get('ranchLooked')).toBe(NOON - 5)
  // The claim let go once done, so another may follow at once
  expect(data.has('restoreClaim')).toBe(false)
  // Two asking at once: the one whose claim is written over gives way
  const set = $.store.set
  $.store.set = async (key: string, value: unknown) => {
    await set(key, value)
    if (key === 'restoreClaim') await set(key, { at: NOON, by: 'someone else' })
  }
  await expect(restore($, 'recent-0')).rejects.toMatchObject({ busy: true })
  $.store.set = set
  // One whose backup of the save fails, or whose slot is gone, lets the claim go too, so asked
  // again it isn't turned away as busy
  data.delete('restoreClaim')
  const write = $.fs.write
  $.fs.write = async () => {
    throw new Error('disk full')
  }
  data.set('mon', 'pikachu')
  await expect(restore($, 'recent-0')).rejects.toThrow('disk full')
  expect(data.has('restoreClaim')).toBe(false)
  $.fs.write = write
  expect(await restore($, 'recent-9')).toBeNull()
  expect(data.has('restoreClaim')).toBe(false)
})

test("a session still marked by a restore reads no box to tell the store file lost", async () => {
  const { $ } = store({ [RESTORED_AT_KEY]: NOON - 5, stats: { pikachu: { xp: 125 } } }) as any
  Object.assign(S, { restoredSeen: NOON - 5, nowMs: NOON })
  const get = $.store.get
  const asked: string[] = []
  $.store.get = async (key: string) => (asked.push(key), get(key))
  expect(await restoreSettled($)).toBe(true)
  expect(asked).not.toContain('stats')
  S.restoredSeen = null
})

test("a buddy's row back at its drawn height and grown again asks to draw again", () => {
  // Asked as the scene drawn again, the band's and the pane's, never every tab
  let asks = 0
  const $ = {} as any
  const fit = () => {
    S.tabsDirty.clear()
    fitRows($)
    if (S.tabsDirty.has('main')) asks++
  }
  const b: any = { name: 'onix', shown: true, drawnRows: null, askedRows: null, crew: [] }
  Object.assign(S, { buddies: [b], bandId: null, wild: null, trainerWalk: null })
  S.drawnRows = bandRows()
  const rows = buddyRows(b)
  b.drawnRows = rows - 1
  fit()
  expect(asks).toBe(1)
  fit()
  expect(asks).toBe(1)
  // Drawn at that height, then off it again, it asks again
  b.drawnRows = rows
  fit()
  b.drawnRows = rows - 1
  fit()
  expect(asks).toBe(2)
  S.buddies = []
})

test("a Hall of Fame entry's whole team is the mon on show, then those that won its battles, then the party, six at most, each once", () => {
  const names = ['dragonite', 'gengar', 'alakazam', 'lapras', 'snorlax', 'jolteon', 'arcanine', 'starmie']
  Object.assign(S, { mon: 'dragonite', stats: Object.fromEntries(names.map((n) => [n, { xp: 9000, caught: true }])), buddies: [], partyPicks: ['lapras', 'snorlax', 'jolteon', 'arcanine', 'starmie'] })
  expect(wholeTeam(['gengar', 'dragonite', 'alakazam'])).toEqual(['dragonite', 'gengar', 'alakazam', 'lapras', 'snorlax', 'jolteon'])
  S.partyPicks = null
})

test('a clock set back, most backups dated ahead of it, keeps them as backups: no empty box over them, no extra daily written over', async () => {
  const hour = 3600 * 1000
  Object.assign(S, { nowMs: NOON })
  const save = { mon: 'pikachu', stats: { pikachu: { xp: 125 } } }
  const later = NOON + 300 * 24 * hour
  const dir = 'C:/home/.claude/pokeclaude-mod-backups'
  const day = new Date(NOON).getDay()
  const dailies = [1, 2, 3].map((k) => 'daily-' + ((day + k) % 7))
  const files = new Map([...[0, 1, 2].map((k) => [dir + '/recent-' + k + '.json', JSON.stringify({ at: later - k * hour, data: save })] as [string, string]), ...dailies.map((slot, k) => [dir + '/' + slot + '.json', JSON.stringify({ at: later - (k + 1) * 24 * hour, data: save })] as [string, string])])
  const fsOf = ($: any) => {
    $.env = { get: async (name: string) => (name === 'USERPROFILE' ? 'C:/home' : undefined) }
    $.fs = {
      exists: async (path: string) => path === dir || files.has(path),
      list: async () => [...files.keys()].map((path) => ({ name: path.slice(dir.length + 1), kind: 'file', size: files.get(path)!.length, mtimeMs: NOON - hour })),
      read: async (path: string) => files.get(path),
      write: async (path: string, text: string) => void files.set(path, text),
    }
  }
  // A store read empty, as a lost file gives: nothing written over the backups with mons in them
  const empty = store({}) as any
  fsOf(empty.$)
  const before = new Map(files)
  await backUp(empty.$, { gapMs: hour })
  // The file of when each was made aside, which is no backup
  files.delete(dir + '/heads.json')
  expect(files).toEqual(before)
  // The save changed: a free recent slot and today's daily, the backups dated ahead all kept
  const changed = store({ ...save, stats: { pikachu: { xp: 500 } } }) as any
  fsOf(changed.$)
  await backUp(changed.$)
  expect(JSON.parse(files.get(dir + '/recent-3.json')!).at).toBe(NOON)
  expect([0, 1, 2].map((k) => JSON.parse(files.get(dir + '/recent-' + k + '.json')!).at)).toEqual([0, 1, 2].map((k) => later - k * hour))
  expect(dailies.map((slot) => JSON.parse(files.get(dir + '/' + slot + '.json')!).at)).toEqual(dailies.map((_, k) => later - (k + 1) * 24 * hour))
})

test("a day's tally dated a day ahead, as a clock set back over midnight leaves, is added to as it is; one further ahead, as a clock set wrong once leaves, is today's, its counts kept", async () => {
  Object.assign(S, { nowMs: NOON, markId: 'me' })
  const tomorrow = dayKey(NOON + 24 * 3600 * 1000)
  const near = store({ day: { day: tomorrow, turns: 40, caught: 2, hatched: 0, evolved: 0, levels: {} } }) as any
  near.$.clock.now = async () => NOON
  await tally(near.$, 'turns')
  expect(near.data.get('day')).toMatchObject({ day: tomorrow, turns: 41, caught: 2 })
  const far = store({ day: { day: '2027-09-14', turns: 40, caught: 2, hatched: 0, evolved: 0, levels: {} } }) as any
  far.$.clock.now = async () => NOON
  await tally(far.$, 'turns')
  expect(far.data.get('day')).toMatchObject({ day: dayKey(NOON), turns: 41, caught: 2 })
})

test("five taps on the corner go by the save's own debug, another session's turn caught up with rather than undone, and every tab drawn again", async () => {
  const taps = async ($: any, on: boolean) => {
    let said = null
    for (let k = 0; k < 5; k++) said = await debugTap($, on)
    return said
  }
  // Another session turned debug on; this one never saw it
  Object.assign(S, { nowMs: NOON, probe: null, debugTaps: [] })
  const { $, data } = store({ debug: true }) as any
  const version = S.paneVersion
  expect(await taps($, true)).toBeNull()
  expect(data.get('debug')).toBe(true)
  expect(Boolean(S.probe)).toBe(true)
  expect(S.paneVersion).toBeGreaterThan(version)
  // Turned off by the taps: the save's word, and the tabs drawn again
  const off = S.paneVersion
  expect(await taps($, false)).toContain('Debug is off')
  expect(data.has('debug')).toBe(false)
  expect(S.paneVersion).toBeGreaterThan(off)
})

test('a bundle being handed over as the Bag shuts stays owed once', async () => {
  Object.assign(S, { nowMs: NOON, cozy: false, showAll: false, trainerMode: true, trainerLevel: 2 })
  const { $, data } = store({ itemsOwed: [{ items: { 'Rare Candy': 3 }, from: 'for your research' }] })
  stepOwedItems($)
  await settled()
  S.trainerLevel = 5
  // The Bag shuts again as the bundle comes off the line
  const set = $.store.set
  const del = $.store.delete
  const shut = () => (S.trainerLevel = 2)
  $.store.set = async (key: string, value: unknown) => {
    if (key === 'itemsOwed') shut()
    return set(key, value)
  }
  $.store.delete = async (key: string) => {
    if (key === 'itemsOwed') shut()
    return del(key)
  }
  stepOwedItems($)
  await settled()
  expect(data.get('itemsOwed')).toEqual([{ items: { 'Rare Candy': 3 }, from: 'for your research' }])
  expect(data.has('bag')).toBe(false)
  Object.assign($.store, { set, delete: del })
})

test('a nickname for a mon another session released meanwhile brings no record of it back', async () => {
  Object.assign(S, { nowMs: NOON, mon: 'pikachu', stats: { pikachu: { xp: 125 }, pidgeotto: { xp: 8000, caught: true } }, buddies: [], partyPicks: [], partyAgents: {} })
  const { $, data } = store({ mon: 'pikachu', stats: { pikachu: { xp: 125 } } })
  const reply = await nicknameMon($, 'pidgeotto', 'Wings')
  expect(reply.text).toBe("Pidgeotto isn't in your box.")
  expect((data.get('stats') as any).pidgeotto).toBeUndefined()
  expect(S.stats.pidgeotto).toBeUndefined()
})

test("Professor Elm doesn't call with the puzzle while the gate he said shut for the week stays shut", () => {
  const week = weekOf(dayKey(NOON))
  const puzzle = { week, panel: 'kabuto', taken: null, solved: false }
  Object.assign(S, { nowMs: NOON, cozy: false, alphDebug: true, desktopOn: true, unown: {}, alphPuzzle: puzzle })
  S.alphRiddle = { week, taken: true, solved: false, tries: 3 }
  expect(elmRingDue()).toBeNull()
  S.alphRiddle = { week, taken: true, solved: true, tries: 1 }
  expect(elmRingDue()).toBe('elm-puzzle')
})

test("a ✕ Send off pressed once its ask's five minutes ran out sends no one off and takes the ask back", async () => {
  Object.assign(S, { nowMs: NOON, cozy: false, errands: { dig: { met: 1, done: 25 } }, asks: { pokemon: { kind: 'close', of: 'dig', at: NOON - 5 * 60 * 1000 - 1 } } })
  const { $, data, toasts } = store({ errands: { dig: { met: 1, done: 25 } } })
  await pressButton($ as any, 'errand-close-dig')
  expect(data.has('errandsHidden')).toBe(false)
  expect(S.asks).toEqual({})
  expect(toasts.at(-1)).toBe(JSON.stringify('That was asked a while ago. Press it again to be sure.'))
})
