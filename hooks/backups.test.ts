import { test, expect, mock } from '../tests/kit.ts'

const DIR = 'C:/Users/trainer/.claude/pokemon-mod-backups'
// Local noon, so two hours either side is the same day wherever the test runs
const NOON = new Date(2026, 9, 27, 12, 0).getTime()
const HOUR = 3600 * 1000
const TODAY = 'daily-' + new Date(NOON).getDay()

const STATS = {
  haunter: { xp: 21333, food: { value: 90, at: 0 }, happiness: { value: 90, at: 0 } },
  dratini: { xp: 3375, food: { value: 30, at: 0 }, happiness: { value: 30, at: 0 }, parked: true },
}

const backupFile = (at: number, data: Record<string, unknown>) => JSON.stringify({ at, data })

// A session showing Haunter with Dratini in the box, or the store given, started at now with
// the backups in files already on disk. saved is the store and files the disk, by path.
async function startedWith($, on, { files = {} as Record<string, string>, now = NOON, home = 'C:\\Users\\trainer', store = null as Record<string, any> | null } = {}) {
  const saved: Record<string, any> = store ?? { mon: 'haunter', stats: structuredClone(STATS) }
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
  on('env.get', ($, e) => ({ value: e.name === 'USERPROFILE' && home ? home : undefined }))
  // The engine hands the hooks a Windows path with backslashes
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
    toasts.push(e.text)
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
const read = (files: Record<string, string>, slot: string) => JSON.parse(files[DIR + '/' + slot + '.json'])

test('a session backs the save up as it starts, to a recent slot and the slot for today', async ($, on) => {
  const { files } = await startedWith($, on)
  expect(Object.keys(files).sort()).toEqual([DIR + '/' + TODAY + '.json', DIR + '/recent-0.json'].sort())
  const backup = read(files, 'recent-0')
  expect(backup.at).toBe(NOON)
  expect(backup.data).toEqual({ mon: 'haunter', stats: STATS })
  expect(read(files, TODAY)).toEqual(backup)
})

const OLD = { mon: 'abra', stats: {} }

test('a session started within an hour of the newest backup makes none', async ($, on) => {
  const { files } = await startedWith($, on, { files: { [DIR + '/recent-0.json']: backupFile(NOON - HOUR / 2, OLD) } })
  expect(Object.keys(files)).toEqual([DIR + '/recent-0.json'])
})

test('a session started more than an hour after the newest backup makes one, and today keeps its first', async ($, on) => {
  const { files } = await startedWith($, on, {
    files: { [DIR + '/recent-0.json']: backupFile(NOON - 2 * HOUR, OLD), [DIR + '/' + TODAY + '.json']: backupFile(NOON - 2 * HOUR, OLD) },
  })
  expect(read(files, 'recent-1').data.mon).toBe('haunter')
  expect(read(files, 'recent-0').data.mon).toBe('abra')
  expect(read(files, TODAY).data.mon).toBe('abra')
})

test('with every recent slot full the oldest is written over, and a weekday slot from last week too', async ($, on) => {
  const files: Record<string, string> = {}
  for (let i = 0; i < 10; i++) files[DIR + '/recent-' + i + '.json'] = backupFile(NOON - (i === 4 ? 30 : 10 + i) * HOUR, { mon: 'abra', i })
  files[DIR + '/' + TODAY + '.json'] = backupFile(NOON - 7 * 24 * HOUR, { mon: 'abra', week: true })
  await startedWith($, on, { files })
  expect(read(files, 'recent-4').data.mon).toBe('haunter')
  expect([0, 1, 2, 3, 5, 6, 7, 8, 9].every((i) => read(files, 'recent-' + i).data.mon === 'abra')).toBe(true)
  expect(read(files, TODAY).data.mon).toBe('haunter')
})

test('/pokemon backup backs up now, unless the newest backup holds the save as it stands', async ($, on) => {
  const { files, saved, clock } = await startedWith($, on)
  await clock.advance(1000)
  expect(await run($, 'backup')).toBe('Backed up the save to ' + DIR + '/recent-1.json.')
  await clock.advance(1000)
  expect(await run($, 'backup')).toBe('The newest backup holds the save as it stands already. /pokemon restore lists them.')
  saved.stats.haunter.xp = 27000
  expect(await run($, 'backup')).toBe('Backed up the save to ' + DIR + '/recent-2.json.')
  expect(read(files, 'recent-2').data.stats.haunter.xp).toBe(27000)
})

test('/pokemon restore lists the backups newest first, with the mon each shows', async ($, on) => {
  const older = { mon: 'dratini', stats: { dratini: { xp: 3375, nickname: 'Noodle' }, haunter: { xp: 8000 }, onix: { dead: { at: 0 } } } }
  await startedWith($, on, { files: { [DIR + '/recent-0.json']: backupFile(NOON - 3 * HOUR, older) } })
  const text = await run($, 'restore')
  const lines = text.split('\n')
  expect(lines[0]).toBe('Backups in ' + DIR + ', newest first:')
  expect(lines[1]).toMatch(/^recent-1, 2026-10-27 12:00: Haunter Lv\. 27, 2 mons$/)
  expect(lines[2]).toMatch(/^daily-\d, 2026-10-27 12:00: Haunter Lv\. 27, 2 mons$/)
  expect(lines[3]).toBe('recent-0, 2026-10-27 09:00: Noodle (Dratini) Lv. 15, 2 mons')
  expect(lines[4]).toBe('/pokemon restore <backup> brings one back, like /pokemon restore recent-1. The save as it stands is backed up first.')
})

test('/pokemon restore brings a backup back at once, and the save it replaced can be brought back too', async ($, on) => {
  const older = { mon: 'dratini', stats: { dratini: { xp: 3375, food: { value: 50, at: NOON }, happiness: { value: 50, at: NOON } } }, emoji: true }
  const { saved, files } = await startedWith($, on, { files: { [DIR + '/recent-0.json']: backupFile(NOON - 3 * HOUR, older) } })
  saved.stats.haunter.xp = 27000
  saved.graveyard = [{ mon: 'onix', level: 30, at: 0 }]

  const reply = await run($, 'restore recent-0')
  expect(reply).toBe('Restored recent-0, 2026-10-27 09:00: Dratini Lv. 15, 1 mon. The save as it was is in recent-2, so /pokemon restore recent-2 takes it back. Other open sessions pick it up on /reload-plugins.')
  expect(saved.mon).toBe('dratini')
  expect(saved.emoji).toBe(true)
  expect(Object.keys(saved.stats)).toEqual(['dratini'])
  expect(saved.graveyard).toBeUndefined()
  expect(await run($, '')).toContain('Showing default Dratini Lv. 15')
  expect(read(files, 'recent-2').data.stats.haunter.xp).toBe(27000)

  await run($, 'restore recent-2')
  expect(saved.mon).toBe('haunter')
  expect(saved.stats.haunter.xp).toBe(27000)
  expect(saved.graveyard).toEqual([{ mon: 'onix', level: 30, at: 0 }])
  expect(await run($, '')).toContain('Showing default Haunter Lv. 30')
})

test('/pokemon restore keeps the trainer number and the Mystery box codes made and opened', async ($, on) => {
  const older = { mon: 'dratini', stats: { dratini: { xp: 3375 } } }
  const { saved } = await startedWith($, on, { files: { [DIR + '/recent-0.json']: backupFile(NOON - 3 * HOUR, older) } })
  saved.trainerId = 4242
  saved.giftCode = { day: 20000, code: 'ABCD-EFGH-JKMN-PQRS' }
  saved.redeemed = [{ code: 'ZZZZ-ZZZZ-ZZZZ-ZZZZ', on: 20000 }]
  await run($, 'restore recent-0')
  expect(saved.mon).toBe('dratini')
  expect(saved.trainerId).toBe(4242)
  expect(saved.giftCode).toEqual({ day: 20000, code: 'ABCD-EFGH-JKMN-PQRS' })
  expect(saved.redeemed).toEqual([{ code: 'ZZZZ-ZZZZ-ZZZZ-ZZZZ', on: 20000 }])
})

test('/pokemon restore turns down a backup that is not there', async ($, on) => {
  const { saved } = await startedWith($, on)
  expect(await run($, 'restore recent-7')).toBe('No backup named "recent-7". /pokemon restore lists them.')
  expect(saved.mon).toBe('haunter')
})

test('releasing a mon backs the save up first', async ($, on) => {
  const { files, saved } = await startedWith($, on)
  saved.stats.dratini.xp = 8000
  await run($, 'release dratini')
  expect(saved.stats.dratini).toBeUndefined()
  expect(read(files, 'recent-1').data.stats.dratini.xp).toBe(8000)
})

test('losing a mon under nuzlocke backs the save up first', async ($, on) => {
  const { files, saved, clock } = await startedWith($, on)
  saved.nuzlocke = true
  saved.debug = true
  // Set as another session would, it's read with the settings every 10 s
  await clock.advance(10000)
  expect(await run($, 'kill')).toBe('Haunter fainted for good.')
  expect(saved.stats.haunter.dead).toBeDefined()
  const before = read(files, 'recent-1').data.stats.haunter
  expect(before.xp).toBe(STATS.haunter.xp)
  expect(before.dead).toBeUndefined()
})

test('with no home folder there are no backups, and the session starts as ever', async ($, on) => {
  const { files } = await startedWith($, on, { home: '' })
  expect(Object.keys(files)).toEqual([])
  expect(await run($, 'backup')).toBe('No home folder to keep backups in.')
  expect(await run($, 'restore')).toBe('No home folder to keep backups in.')
  expect(await run($, '')).toContain('Showing default Haunter Lv. 27')
})

// Backups under the mod's old name
const OLD_DIR = 'C:/Users/trainer/.claude/pokemon-pane-backups'

test('backups under the old folder name are copied once into the folder they go in now, the old ones left as they were', async ($, on) => {
  const files = {
    [OLD_DIR + '/recent-0.json']: backupFile(NOON - 3 * HOUR, { mon: 'abra' }),
    [OLD_DIR + '/daily-1.json']: backupFile(NOON - 30 * HOUR, { mon: 'dratini' }),
  }
  const { saved } = await startedWith($, on, { files, now: NOON })
  expect(JSON.parse(files[DIR + '/daily-1.json']).data).toEqual({ mon: 'dratini' })
  expect(files[OLD_DIR + '/recent-0.json']).toBeDefined()
  // The session's own backup goes to the next free slot, after the ones copied over
  expect(JSON.parse(files[DIR + '/recent-1.json']).data.mon).toBe(saved.mon)
  expect(JSON.parse(files[DIR + '/recent-0.json']).data).toEqual({ mon: 'abra' })
})
