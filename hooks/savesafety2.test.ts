import { test, expect, mock } from '../tests/kit.ts'
import { run as runIn, startedWith as eventSession, toastsOf } from '../tests/helpers.ts'
import { isCaught } from './dex.js'

const DIR = 'C:/Users/trainer/.claude/pokeclaude-mod-backups'
// Local noon, so two hours either side is the same day wherever the test runs
const NOON = new Date(2026, 9, 27, 12, 0).getTime()
const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE
const RESTORED_ELSEWHERE = 'The save was restored from a backup in another session.'

const STATS = { haunter: { xp: 21333, food: { value: 90, at: 0 }, happiness: { value: 90, at: 0 } } }
const DRATINI = { dratini: { xp: 3375, food: { value: 50, at: NOON }, happiness: { value: 50, at: NOON } } }
const backupFile = (at: number, data: Record<string, unknown>) => JSON.stringify({ at, data })

// A session showing Haunter, started at noon with the backups in files already on disk. saved is
// the store and files the disk, by path.
async function startedWith($, on, { files = {} as Record<string, string>, store = null as Record<string, any> | null } = {}) {
  const saved: Record<string, any> = store ?? { mon: 'haunter', stats: structuredClone(STATS) }
  const toasts: string[] = []
  const clock = mock.clock(on, { now: NOON })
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
  on('env.get', ($, e) => ({ value: e.name === 'USERPROFILE' ? 'C:\\Users\\trainer' : undefined }))
  const at = (e) => e.path.replaceAll('\\', '/')
  on('fs.exists', ($, e) => ({ value: at(e) in files || Object.keys(files).some((path) => path.startsWith(at(e) + '/')) }))
  on('fs.list', ($, e) => ({
    value: Object.keys(files)
      .filter((path) => path.startsWith(at(e) + '/'))
      .map((path) => ({ name: path.slice(at(e).length + 1), kind: 'file', size: files[path].length, mtimeMs: 0, isLink: false })),
  }))
  on('fs.read', ($, e) => {
    if (!(at(e) in files)) throw new Error('ENOENT: ' + at(e))
    return { value: files[at(e)] }
  })
  on('fs.write', ($, e) => {
    files[at(e)] = e.text
    return { value: undefined }
  })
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
  on('turn.complete', () => ({ text: '' }))
  on('agent.list', () => ({ value: [] }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  return { saved, files, clock, toasts }
}

const run = async ($, args: string) => (await $.command.run({ command: 'pokemon', args })).text
const recentSlots = (files: Record<string, string>) => Object.keys(files).filter((path) => /\/recent-\d\.json$/.test(path)).sort()

test("a restore under way in another session is waited for, nothing here saved over it, and loaded once it's done", async ($, on) => {
  const { saved, clock, toasts } = await startedWith($, on)
  // Another session has written part of a backup back
  saved.restoredAt = { restoring: NOON }
  saved.mon = 'dratini'
  saved.stats = structuredClone(DRATINI)
  await run($, 'sleep')
  await clock.advance(3000)
  expect(saved.stats).toEqual(DRATINI)
  expect(toasts).not.toContain(RESTORED_ELSEWHERE)
  saved.restoredAt = NOON + 4000
  await clock.advance(3000)
  expect(toasts).toContain(RESTORED_ELSEWHERE)
  expect(await run($, '')).toContain('Showing default Dratini Lv. 15')
  expect(Object.keys(saved.stats)).toEqual(['dratini'])
})

test("an Egg hatching as another session restores a backup joins the box, and the backup's own Egg stays, no Egg waiting starting over it", async ($, on) => {
  const egg = { mon: 'pidgey', key: 'pidgey', tier: 'common', variant: 'default', steps: 300, total: 300, ready: true }
  const waiting = [{ mon: 'onix', key: 'onix', tier: 'uncommon', variant: 'default', steps: 0, total: 500 }]
  const { saved, clock } = await startedWith($, on, { store: { mon: 'haunter', stats: structuredClone(STATS), egg, eggsWaiting: waiting } })
  expect(await run($, 'hatch')).toBe('Oh? The Egg is hatching!')
  const theirs = { mon: 'rattata', key: 'rattata', tier: 'common', variant: 'default', steps: 20, total: 300 }
  saved.mon = 'dratini'
  saved.stats = structuredClone(DRATINI)
  saved.egg = theirs
  saved.restoredAt = NOON + 1000
  await clock.advance(5000)
  expect(saved.egg).toEqual(theirs)
  expect(saved.eggsWaiting).toEqual(waiting)
  expect(Object.keys(saved.stats).sort()).toEqual(['dratini', 'pidgey'])
  expect(isCaught(saved.dex?.pidgey)).toBe(true)
})

test('a session open past an hour since the newest backup backs the save up', { timeoutMs: 60000 }, async ($, on) => {
  const { files, clock } = await startedWith($, on, { files: { [DIR + '/recent-0.json']: backupFile(NOON - 59 * MINUTE, { mon: 'abra', stats: { abra: { xp: 1 } } }) } })
  expect(recentSlots(files)).toEqual([DIR + '/recent-0.json'])
  await clock.advance(2 * MINUTE)
  expect(recentSlots(files)).toEqual([DIR + '/recent-0.json', DIR + '/recent-1.json'])
  expect(JSON.parse(files[DIR + '/recent-1.json']).data.mon).toBe('haunter')
})

test("a session starting on a store gone empty backs nothing up over a backup with mons", async ($, on) => {
  const { files } = await startedWith($, on, { store: {}, files: { [DIR + '/recent-0.json']: backupFile(NOON - 2 * HOUR, { mon: 'haunter', stats: structuredClone(STATS) }) } })
  expect(recentSlots(files)).toEqual([DIR + '/recent-0.json'])
})

test('/pokemon restore <slot> typed, the slot written over since it was listed, says what it holds now and restores only on confirm', async ($, on) => {
  const listed = { mon: 'dratini', stats: structuredClone(DRATINI) }
  const { saved, files } = await startedWith($, on, { files: { [DIR + '/recent-0.json']: backupFile(NOON - 3 * HOUR, listed) } })
  expect(await run($, 'restore')).toContain('recent-0, 2026-10-27 09:00: Dratini Lv. 15, 1 mon')
  // Another session's backup takes the slot meanwhile
  files[DIR + '/recent-0.json'] = backupFile(NOON - HOUR, { mon: 'abra', stats: { abra: { xp: 1000 } } })
  expect(await run($, 'restore recent-0')).toMatch(
    /^recent-0 was written over since you listed it, and now holds recent-0, 2026-10-27 11:00: Abra Lv\. \d+, 1 mon\. \/pokemon restore recent-0 confirm brings that one back\.$/,
  )
  expect(saved.mon).toBe('haunter')
  expect(await run($, 'restore recent-0 confirm')).toMatch(/^Restored recent-0, 2026-10-27 11:00: Abra Lv\. \d+/)
  expect(saved.mon).toBe('abra')
})

test('Halloween after a birthday inside it brings no second present, nor says again that it is on', async ($, hooks) => {
  // As the session on the birthday left the save: Halloween's present and greeting had, then the birthday's
  const years = { Halloween: 2026, Birthday: 2026 }
  const saved: Record<string, any> = { events: true, journal: [], birthday: [10, 27], eventSeen: 'Birthday 2026', eventGift: 'Birthday 2026', eventSeenYears: years, eventGiftYears: years }
  const toasts = toastsOf(hooks)
  const { clock } = await eventSession($, hooks, saved, new Date(2026, 9, 30, 12).getTime())
  await clock.advance(1000)
  expect(saved.presents ?? []).toEqual([])
  expect(toasts.some((t) => t.includes('Halloween'))).toBe(false)
  expect(await runIn($, 'open')).toBe('You have no present to open. Each event brings one, once a year.')
})

test('a present another session is opening is left to it as a session starts, and one left opening a minute ago is opened', async ($, hooks) => {
  const egg = { mon: 'pidgey', key: 'pidgey', tier: 'common', variant: 'default', steps: 0, total: 300 }
  const now = new Date(2026, 9, 30, 12).getTime()
  const opening = { event: 'Winter', opening: 'another', openingAt: now - 1000 }
  const saved: Record<string, any> = { events: false, journal: [], egg, presents: [opening, { event: 'Birthday' }] }
  const { clock } = await eventSession($, hooks, saved, now)
  await clock.advance(3000)
  expect(saved.presents).toEqual([opening, { event: 'Birthday' }])
  expect(await runIn($, 'open')).toBe('The present is opening already!')
  // That session never finished it
  await clock.advance(MINUTE)
  expect(await runIn($, 'open')).toBe('You untie the ribbon...')
  await clock.advance(3000)
  expect(saved.presents).toEqual([{ event: 'Birthday' }])
})
