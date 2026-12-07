import { test, expect } from '../tests/kit.ts'
import { backUp, backUpWhenDue, backupsLoaded, restore } from './backups.js'
import { claimOpening, yearDone } from './play/presents.js'
import { givenEgg, saveEggSteps } from './play/hatching.js'
import { freshen, markDex, saveRecords } from './play/saving.js'
import { S } from './state.js'

const NOW = new Date(2026, 9, 27, 12, 0).getTime()
const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE
const DIR = 'C:/Users/trainer/.claude/pokeclaude-mod-backups'
const PIDGEY_EGG = { mon: 'pidgey', key: 'pidgey', tier: 'common', variant: 'default', steps: 10, total: 300 }

// A store shared with other sessions, each read and write taking a moment, as the engine's do
function sharedStore(initial: Record<string, any>) {
  const store: Record<string, any> = structuredClone(initial)
  const later = <T>(value: T) => new Promise<T>((resolve) => setTimeout(() => resolve(value), 1))
  const $ = {
    store: {
      get: (key: string) => later(structuredClone(store[key])),
      set: (key: string, value: any) => later(void (store[key] = structuredClone(value))),
      keys: () => later(Object.keys(store)),
      delete: (key: string) => later(void delete store[key]),
    },
  }
  return { $, store }
}

// The store and the backups' folder, the clock at now
function withDisk(initial: Record<string, any>, files: Record<string, string>, clock = { now: NOW }) {
  const { $, store } = sharedStore(initial)
  const disk = {
    ...$,
    clock: { now: async () => clock.now },
    env: { get: async (name: string) => (name === 'USERPROFILE' ? 'C:\\Users\\trainer' : undefined) },
    fs: {
      exists: async (path: string) => path in files || Object.keys(files).some((f) => f.startsWith(path + '/')),
      list: async (path: string) => Object.keys(files).filter((f) => f.startsWith(path + '/')).map((f) => ({ name: f.slice(path.length + 1), kind: 'file' })),
      read: async (path: string) => files[path],
      write: async (path: string, text: string) => void (files[path] = text),
    },
  }
  return { $: disk, store }
}
const backupFile = (at: number, data: Record<string, unknown>) => JSON.stringify({ at, data })

function session(stats: Record<string, any>) {
  S.nowMs = NOW
  S.restoredSeen = null
  S.mon = 'pidgeotto'
  S.stats = structuredClone(stats)
}

const ABRA = { xp: 125, caught: true, met: NOW, parked: true }

test("a mon caught here stays in the box when another session's save, merged over a read from before it, lands right after", async () => {
  const { $, store } = sharedStore({ stats: { pidgeotto: { xp: 8000 } } })
  session({ pidgeotto: { xp: 8000 }, abra: ABRA })
  // The other session read the box before Abra joined, and its turn's XP lands just after this save
  const set = $.store.set
  let raced = false
  $.store.set = async (key, value) => {
    await set(key, value)
    if (key === 'stats' && value.abra && !raced) {
      raced = true
      store.stats = { pidgeotto: { xp: 8100 } }
    }
  }
  await saveRecords($, ['abra'])
  expect(store.stats).toEqual({ pidgeotto: { xp: 8100 }, abra: ABRA })
  expect(S.stats.abra).toEqual(ABRA)
})

test("a mon caught here, taken out by another session's save landing later still, is kept here and saved back", async () => {
  const { $, store } = sharedStore({ stats: { pidgeotto: { xp: 8000 }, gastly: { xp: 3000, parked: true } } })
  session({ pidgeotto: { xp: 8000 }, gastly: { xp: 3000, parked: true }, abra: ABRA })
  await saveRecords($, ['abra'])
  store.stats = { pidgeotto: { xp: 8100 }, gastly: { xp: 3000, parked: true } }
  await freshen($, ['abra', 'pidgeotto'])
  expect(S.stats.abra).toEqual(ABRA)
  expect(S.stats.pidgeotto).toEqual({ xp: 8100 })
  S.stats.gastly = { xp: 3050, parked: true }
  await saveRecords($, ['gastly'])
  expect(store.stats).toEqual({ pidgeotto: { xp: 8100 }, gastly: { xp: 3050, parked: true }, abra: ABRA })
})

test('a mon caught here and released in another session since, or one met long ago, gone from the store, is gone here too', async () => {
  const { $, store } = sharedStore({ stats: { pidgeotto: { xp: 8000 } }, released: [{ mon: 'abra', record: ABRA, at: NOW + 1000 }] })
  session({ pidgeotto: { xp: 8000 }, abra: ABRA, rattata: { xp: 8, caught: true, met: NOW - 2 * MINUTE, parked: true } })
  S.nowMs = NOW + 2000
  await freshen($, ['abra', 'rattata'])
  expect(Object.keys(S.stats)).toEqual(['pidgeotto'])
  await saveRecords($, ['pidgeotto'])
  expect(Object.keys(store.stats)).toEqual(['pidgeotto'])
})

test('while a restore writes a backup back, or once one lands this session has not loaded, nothing held from before it is saved over it, but a mon caught moments ago is', async () => {
  const restored = { dratini: { xp: 3375 } }
  const { $, store } = sharedStore({ stats: restored, dex: { dratini: { seen: 1, caught: 1 } }, egg: PIDGEY_EGG, restoredAt: { restoring: NOW } })
  session({ haunter: { xp: 21333 } })
  await saveRecords($, ['haunter'])
  expect(store.stats).toEqual(restored)
  await markDex($, 'haunter', { seen: NOW })
  expect(store.dex).toEqual({ dratini: { seen: 1, caught: 1 } })
  S.eggSteps = 5
  await saveEggSteps($)
  expect(store.egg).toEqual(PIDGEY_EGG)
  // Nor does an Egg given go in line behind the one carried
  await givenEgg($, { ...PIDGEY_EGG, mon: 'onix', key: 'onix', tier: 'uncommon', steps: 0, total: 500 }, 'An Egg!')
  expect(store.eggsWaiting).toBeUndefined()
  S.stats.abra = ABRA
  await saveRecords($, ['abra'])
  expect(store.stats).toEqual({ ...restored, abra: ABRA })
  // Landed, and not loaded here yet
  store.restoredAt = NOW + 1000
  S.stats.haunter = { xp: 21400 }
  await saveRecords($, ['haunter'])
  expect(store.stats.haunter).toBeUndefined()
  // Loaded here, saves land again
  S.restoredSeen = NOW + 1000
  await saveRecords($, ['haunter'])
  expect(store.stats.haunter).toEqual({ xp: 21400 })
})

test('a restore whose session closed partway, its mark a minute old, holds no save back', async () => {
  const { $, store } = sharedStore({ stats: {}, restoredAt: { restoring: NOW - 2 * MINUTE } })
  session({ haunter: { xp: 21333 } })
  await saveRecords($, ['haunter'])
  expect(store.stats).toEqual({ haunter: { xp: 21333 } })
})

test('a restore marks the save as being written back before it changes a key, and restored once done, and no backup is made meanwhile', async () => {
  const files = { [DIR + '/recent-0.json']: backupFile(NOW - HOUR, { mon: 'dratini', stats: { dratini: { xp: 3375 } } }) }
  const { $, store } = withDisk({ mon: 'haunter', stats: { haunter: { xp: 21333 } }, emoji: true }, files)
  const marks: unknown[] = []
  const { set, delete: remove } = $.store
  // The save's keys, not the mark nor the claim to restore that come before and after it
  const own = (key: string) => key === 'restoredAt' || key === 'restoreClaim'
  $.store.set = (key, value) => {
    if (!own(key)) marks.push(store.restoredAt)
    return set(key, value)
  }
  $.store.delete = (key) => {
    if (!own(key)) marks.push(store.restoredAt)
    return remove(key)
  }
  await restore($, 'recent-0')
  expect(store.mon).toBe('dratini')
  expect(store.emoji).toBeUndefined()
  expect(marks.length).toBeGreaterThan(1)
  expect(marks).toEqual(marks.map(() => ({ restoring: NOW, slot: 'recent-0' })))
  expect(store.restoredAt).toBe(NOW)
  // A backup asked for while another restore is under way makes none
  store.restoredAt = { restoring: NOW }
  store.mon = 'haunter'
  const before = Object.keys(files).length
  expect((await backUp($)).slot).toBe(null)
  expect(Object.keys(files)).toHaveLength(before)
})

test('a backup on a gap keeps no empty box over a newest backup with mons, as a store file gone missing would', async () => {
  const files = { [DIR + '/recent-0.json']: backupFile(NOW - 2 * HOUR, { mon: 'haunter', stats: { haunter: { xp: 21333 } } }) }
  const { $ } = withDisk({}, files)
  expect((await backUp($, { gapMs: HOUR })).slot).toBe(null)
  expect(Object.keys(files)).toEqual([DIR + '/recent-0.json'])
  // Asked for by hand, it's made
  expect((await backUp($, { asked: true })).slot).toBe('recent-1')
})

test('a session open for hours backs the save up once the newest backup is an hour old', async () => {
  backupsLoaded()
  const clock = { now: NOW }
  const files = { [DIR + '/recent-0.json']: backupFile(NOW - 59 * MINUTE, { mon: 'abra' }) }
  const { $ } = withDisk({ mon: 'haunter', stats: { haunter: { xp: 21333 } } }, files, clock)
  await backUpWhenDue($)
  expect(Object.keys(files)).toEqual([DIR + '/recent-0.json'])
  clock.now = NOW + 2 * MINUTE
  await backUpWhenDue($)
  expect(JSON.parse(files[DIR + '/recent-1.json']).data.mon).toBe('haunter')
  // The next is due an hour after it, the backups not read till then
  delete files[DIR + '/recent-1.json']
  clock.now = NOW + 30 * MINUTE
  await backUpWhenDue($)
  expect(files[DIR + '/recent-1.json']).toBeUndefined()
  backupsLoaded()
})

test("an event's year is kept for each event, so one inside another, as a birthday in Halloween, takes no year from it", async () => {
  // As an older version left it, Halloween's year alone
  const { $, store } = sharedStore({ eventGift: 'Halloween 2026', eventSeen: 'New Year 1969' })
  const done = (name: string, year: number) => yearDone($, 'eventGiftYears', 'eventGift', { name }, year)
  expect(await done('Birthday', 2026)).toBe(false)
  expect(await done('Halloween', 2026)).toBe(true)
  expect(await done('Birthday', 2026)).toBe(true)
  expect(await done('Halloween', 2027)).toBe(false)
  expect(store.eventGiftYears).toEqual({ Halloween: 2027, Birthday: 2026 })
  expect(store.eventGift).toBe('Halloween 2027')
  // A name of two words
  expect(await yearDone($, 'eventSeenYears', 'eventSeen', { name: 'New Year' }, 1969)).toBe(true)
})

test('a present is claimed for opening from the presents as saved now, and one another session is opening is left to it', async () => {
  const { $, store } = sharedStore({ presents: [{ event: 'Winter' }, { event: 'Birthday' }] })
  S.nowMs = NOW
  // This session's id, as claims among the sessions are marked with it
  S.markId = 'here'
  S.presents = [{ event: 'Winter' }]
  expect(await claimOpening($)).toBe(true)
  expect(store.presents).toEqual([{ event: 'Winter', opening: 'here', openingAt: NOW }, { event: 'Birthday' }])
  // Another session's, opening a second ago
  store.presents = [{ event: 'Winter', opening: 'there', openingAt: NOW - 1000 }]
  expect(await claimOpening($)).toBe(false)
  expect(await claimOpening($, { leftOpening: true })).toBe(false)
  expect(store.presents[0].opening).toBe('there')
  // Left opening by a session gone a minute since
  store.presents = [{ event: 'Winter', opening: 'there', openingAt: NOW - 2 * MINUTE }, { event: 'Birthday' }]
  expect(await claimOpening($, { leftOpening: true })).toBe(true)
  expect(store.presents[0].opening).toBe('here')
  // One not opening at all isn't a present left opening
  store.presents = [{ event: 'Birthday' }]
  expect(await claimOpening($, { leftOpening: true })).toBe(false)
  expect(store.presents).toEqual([{ event: 'Birthday' }])
})
