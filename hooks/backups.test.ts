import { test, expect, mock } from '../tests/kit.ts'
import { pressButton } from './play/buttons.js'
import { textOf } from '../tests/desktop.ts'
import { S } from './state.js'

const DIR = 'C:/Users/trainer/.claude/pokeclaude-mod-backups'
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
async function startedWith($, on, { files = {} as Record<string, string>, now = NOON, home = 'C:\\Users\\trainer', store = null as Record<string, any> | null, version = null as string | null } = {}) {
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
    // The mod's own plugin.json, its version as given
    if (version && at(e).endsWith('/.claude-plugin/plugin.json')) return { value: JSON.stringify({ name: 'pokeclaude-mod', version }) }
    if (!(at(e) in files)) throw new Error('ENOENT: ' + at(e))
    return { value: files[at(e)] }
  })
  on('fs.write', ($, e) => {
    files[at(e)] = e.text
    return { value: undefined }
  })
  on('fs.remove', ($, e) => {
    if (!(at(e) in files)) throw new Error('ENOENT: ' + at(e))
    delete files[at(e)]
    return { value: undefined }
  })
  on('session.start', () => ({ cwd: '/' }))
  on('session.surfaces', () => ({ value: ['terminal'] }))
  on('command.register', () => ({ value: undefined }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.close', () => ({ value: undefined }))
  on('ui.toast', ($, e) => {
    // A toast of several, as the mod groups a burst, counts as each of them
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
const read = (files: Record<string, string>, slot: string) => JSON.parse(files[DIR + '/' + slot + '.json'])

test('a session backs the save up as it starts, to a recent slot and the slot for today', async ($, on) => {
  const { files } = await startedWith($, on)
  expect(Object.keys(files).sort()).toEqual([DIR + '/' + TODAY + '.json', DIR + '/recent-0.json'].sort())
  const backup = read(files, 'recent-0')
  expect(backup.at).toBe(NOON)
  expect(backup.data).toEqual({ mon: 'haunter', stats: STATS })
  expect(read(files, TODAY)).toEqual(backup)
})

test('a backup is written unindented, so a save near the 4 MiB a file may hold still fits in one', async ($, on) => {
  const { files } = await startedWith($, on)
  expect(files[DIR + '/recent-0.json']).toBe(JSON.stringify({ at: NOON, data: { mon: 'haunter', stats: STATS } }))
})

const OLD = { mon: 'abra', stats: {} }

test('a session started within an hour of the newest backup makes none', async ($, on) => {
  const { files } = await startedWith($, on, { files: { [DIR + '/recent-0.json']: backupFile(NOON - HOUR / 2, OLD) } })
  expect(Object.keys(files).filter((path) => !path.endsWith('/heads.json'))).toEqual([DIR + '/recent-0.json'])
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
  // The start's writes done, a hungry or lonely mon's word kept for the save among them
  await clock.advance(5000)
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
  expect(reply).toBe('Restored recent-0, 2026-10-27 09:00: Dratini Lv. 15, 1 mon. The save as it was is in recent-2, so /pokemon restore recent-2 takes it back. Other open sessions load it within seconds.')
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

test('a mon released waits a week in the bin, and comes back as it was', async ($, on) => {
  const { saved } = await startedWith($, on)
  saved.stats.dratini.xp = 8000
  saved.stats.dratini.nickname = 'Noodle'
  expect(await run($, 'release dratini')).toBe("You release Noodle. Bye-bye, Noodle! The Box's Released lately brings it back within a week.")
  expect(await run($, 'release undo')).toBe('Released lately, /pokemon release undo <mon> brings one back: Dratini (Lv. 20, 7 days left).')
  // Two days on
  saved.released[0].at -= 2 * 24 * HOUR
  expect(await run($, 'release undo')).toContain('Dratini (Lv. 20, 5 days left)')
  expect(await run($, 'release undo dratini')).toBe('Noodle comes back to your box, just as it was.')
  expect(saved.stats.dratini).toMatchObject({ xp: 8000, nickname: 'Noodle', parked: true })
  expect(saved.released).toEqual([])
  expect(await run($, 'release undo dratini')).toBe('No Dratini released in the last 7 days waits to come back.')
  // A week on, the bin lets it go for good
  await run($, 'release dratini')
  saved.released[0].at -= 7 * 24 * HOUR
  expect(await run($, 'release undo')).toBe('No mon released in the last 7 days waits to come back.')
})

test('the mon on show released comes back over the fresh one that took its place, but not over one grown further', async ($, on) => {
  const { saved } = await startedWith($, on)
  await run($, 'release haunter')
  saved.stats.haunter = { xp: 1000 }
  expect(await run($, 'release undo haunter')).toBe('Haunter comes back to your box in place of the fresh one, just as it was.')
  expect(saved.stats.haunter.xp).toBe(STATS.haunter.xp)
  // Dratini caught again and grown, the one released stays in the bin
  saved.stats.dratini.xp = 1000
  await run($, 'release dratini')
  saved.stats.dratini = { xp: 9000, caught: true }
  expect(await run($, 'release undo dratini')).toContain('You have Dratini already')
  expect(saved.stats.dratini.xp).toBe(9000)
  expect(saved.released.map((r) => r.mon)).toEqual(['dratini'])
})

test('the bin keeps one of a kind, the further grown, and a mon comes back draining only if on show', async ($, on) => {
  const { saved } = await startedWith($, on)
  // Haunter on show drains; released, its meters stop where they were
  await run($, 'release haunter')
  expect(saved.released[0].record.parked).toBe(true)
  // A fresh Haunter, released too at a lower level, leaves the further grown one in the bin
  saved.stats.haunter = { xp: 1000 }
  await run($, 'release haunter')
  expect(saved.released.map((r) => [r.mon, r.record.xp])).toEqual([['haunter', STATS.haunter.xp]])
  // A lower one released while the bin keeps a further grown one is gone, and the reply says so
  saved.stats.haunter = { xp: 1000 }
  expect(await run($, 'release haunter')).toContain('The bin keeps your further grown Haunter from before, so this one is gone for good.')
  // Brought back while it's the mon on show, it drains again
  expect(await run($, 'release undo haunter')).toContain('Haunter comes back to your box')
  expect(saved.stats.haunter.parked).toBeUndefined()
  // Brought back to the box, its meters wait as before
  saved.stats.dratini.xp = 8000
  await run($, 'release dratini')
  await run($, 'release undo dratini')
  expect(saved.stats.dratini.parked).toBe(true)
})

test('a mon of its kind caught or traded since, even on show, keeps its place', async ($, on) => {
  const { saved } = await startedWith($, on)
  await run($, 'release haunter')
  saved.stats.haunter = { xp: 1000, traded: { from: 'Misty', at: 1, trainer: 9 } }
  expect(await run($, 'release undo haunter')).toContain('You have Haunter already')
  expect(saved.stats.haunter.traded.from).toBe('Misty')
})

test('a fresh one that started over is replaced in the box too, and a mon is named as the list writes it', async ($, on) => {
  const { saved } = await startedWith($, on)
  await run($, 'release haunter')
  // The fresh Haunter that took its place, put back in the box for Dratini
  saved.stats.haunter = { xp: 1000, parked: true }
  await run($, 'dratini')
  expect(await run($, 'release undo Haunter')).toBe('Haunter comes back to your box in place of the fresh one, just as it was.')
  expect(saved.stats.haunter).toMatchObject({ xp: STATS.haunter.xp, parked: true })
})

test('Cozy mode fills the bin, and takes nothing back', async ($, on) => {
  const { saved } = await startedWith($, on)
  await run($, 'mode cozy')
  expect(await run($, 'release dratini')).toBe('You release Dratini. Bye-bye, Dratini!')
  expect(saved.released.map((r) => r.mon)).toEqual(['dratini'])
  expect(await run($, 'release undo dratini')).toBe('Released mons are set aside in Cozy mode. /pokemon mode trainer brings them back as they were.')
  expect(saved.stats.dratini).toBeUndefined()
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

test("Settings tells the save's health in the language just picked, not in the one it was read in first", async ($, on) => {
  await startedWith($, on, { home: '' })
  const settings = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'settings', props: { title: 'Settings', isFocused: false, bodyColumns: 80, placement: 'dock', scroll: { offset: 0, bodyRows: 60 }, view: {} } })
  expect(textOf(await settings.drawn())).toContain('No home folder to keep backups in.')
  await run($, 'language pl')
  expect(textOf(await settings.drawn())).toContain('Brak folderu domowego na backupy.')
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

// Backups under the mod's earlier id
const EARLIER_DIR = 'C:/Users/trainer/.claude/pokemon-mod-backups'

test("backups under the earlier id's folder are copied in before the older name's", async ($, on) => {
  const files = {
    [EARLIER_DIR + '/recent-0.json']: backupFile(NOON - 3 * HOUR, { mon: 'gyarados' }),
    [OLD_DIR + '/recent-0.json']: backupFile(NOON - 30 * HOUR, { mon: 'abra' }),
  }
  await startedWith($, on, { files, now: NOON })
  expect(JSON.parse(files[DIR + '/recent-0.json']).data).toEqual({ mon: 'gyarados' })
})

test("restoring today's weekday backup from last week leaves that backup as it was", async ($, on) => {
  const lastWeek = { mon: 'dratini', stats: { dratini: { xp: 3375, food: { value: 50, at: NOON }, happiness: { value: 50, at: NOON } } } }
  const kept = backupFile(NOON - 7 * 24 * HOUR, lastWeek)
  // A backup ten minutes old, so the session's start makes none and only the restore writes
  const recent = backupFile(NOON - 10 * 60 * 1000, { mon: 'haunter', stats: structuredClone(STATS) })
  const { saved, files } = await startedWith($, on, { files: { [DIR + '/' + TODAY + '.json']: kept, [DIR + '/recent-0.json']: recent }, now: NOON })
  await run($, 'restore ' + TODAY)
  expect(saved.mon).toBe('dratini')
  expect(files[DIR + '/' + TODAY + '.json']).toBe(kept)
})

// The Settings tab on the desktop, as the engine draws it
const settingsTab = ($) =>
  $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'settings', props: { title: 'Settings', isFocused: false, bodyColumns: 80, placement: 'dock', scroll: { offset: 0, bodyRows: 120 }, view: {} } })
const textIn = (tree) => JSON.stringify(tree)

test("the Settings tab's Save section backs up now, and brings a backup back after Restore and its Yes", async ($, on) => {
  const older = { mon: 'dratini', stats: { dratini: { xp: 3375 } } }
  const { saved, files, clock, toasts } = await startedWith($, on, { files: { [DIR + '/recent-0.json']: backupFile(NOON - 3 * HOUR, older) }, store: { mon: 'haunter', stats: structuredClone(STATS), settingsFolded: [] } })
  saved.stats.haunter.xp = 27000
  const tab = await settingsTab($)
  await clock.advance(100)
  expect(textIn(await tab.drawn())).toContain('recent-0, 2026-10-27 09:00: Dratini Lv. 15, 1 mon')
  await tab.press({ key: 'backup-now', in: 'backup-actions' })
  expect(read(files, 'recent-2').data.stats.haunter.xp).toBe(27000)
  // Restore asks first, and only its Yes brings the backup back
  const named = 'recent-0-' + (NOON - 3 * HOUR)
  await clock.advance(100)
  await tab.press({ key: 'backup-restore-' + named, in: 'backup-recent-0' })
  await clock.advance(1000)
  expect(saved.mon).toBe('haunter')
  expect(textIn(await tab.drawn())).toContain('after backing the save up as it stands')
  // Cancel takes the ask back
  await tab.press({ key: 'backup-cancel', in: 'backup-recent-0' })
  await clock.advance(100)
  expect(textIn(await tab.drawn())).not.toContain('after backing the save up as it stands')
  await tab.press({ key: 'backup-restore-' + named, in: 'backup-recent-0' })
  await clock.advance(1000)
  await tab.press({ key: 'backup-yes-' + named, in: 'backup-recent-0' })
  expect(saved.mon).toBe('dratini')
  expect(toasts.some((t) => t.startsWith('Restored recent-0'))).toBe(true)
})

test('a Restore pressed asks of the backup its button names, and has the Settings tab drawn again', async () => {
  const draws = S.tabDraws.get('settings') ?? 0
  await pressButton({ clock: { now: async () => 1000 } }, 'backup-restore-before-0.78.0-5')
  expect(S.asks.settings).toEqual({ kind: 'restore', of: 'before-0.78.0-5', at: 1000 })
  expect(S.tabDraws.get('settings')).toBe(draws + 1)
  S.asks = {}
})

test("a Yes clicked with its Restore, or long after, or once the backup is written over, restores nothing", async ($, on) => {
  const older = { mon: 'dratini', stats: { dratini: { xp: 3375 } } }
  const { saved, files, clock, toasts } = await startedWith($, on, { files: { [DIR + '/recent-0.json']: backupFile(NOON - 3 * HOUR, older) }, store: { mon: 'haunter', stats: structuredClone(STATS), settingsFolded: [] } })
  const tab = await settingsTab($)
  const named = 'recent-0-' + (NOON - 3 * HOUR)
  const ask = async () => {
    await clock.advance(100)
    await tab.press({ key: 'backup-restore-' + named, in: 'backup-recent-0' })
    await clock.advance(1000)
  }
  // The second click of a double one on Restore, and the Yes it drew left as it was long after
  await clock.advance(100)
  await tab.press({ key: 'backup-restore-' + named, in: 'backup-recent-0' })
  await clock.advance(100)
  await tab.press({ key: 'backup-yes-' + named, in: 'backup-recent-0' })
  expect(saved.mon).toBe('haunter')
  await clock.advance(30 * 1000)
  await tab.press({ key: 'backup-yes-' + named, in: 'backup-recent-0' })
  expect(saved.mon).toBe('haunter')
  expect(toasts.at(-1)).toBe('That Restore was a while ago. Press it again to be sure.')
  // The slot written over with another backup since
  await ask()
  files[DIR + '/recent-0.json'] = backupFile(NOON - HOUR, older)
  await tab.press({ key: 'backup-yes-' + named, in: 'backup-recent-0' })
  expect(saved.mon).toBe('haunter')
  expect(toasts.at(-1)).toBe('That backup was written over since. Pick one again.')
})

test('a new version of the mod keeps the save as it stood before it, for good, once', async ($, on) => {
  const store = { mon: 'haunter', stats: structuredClone(STATS), versionSeen: '0.77.0' }
  const before = structuredClone(store)
  const { files, saved } = await startedWith($, on, { store, version: '0.78.0' })
  expect(read(files, 'before-0.78.0')).toEqual({ at: NOON, data: before })
  expect(saved.versionSeen).toBe('0.78.0')
  // The version run before, for What's new to mark
  expect(saved.versionBefore).toBe('0.77.0')
  expect(await run($, 'restore')).toContain('before-0.78.0, 2026-10-27 12:00: Haunter Lv. 27')
})

test('a backup before a version kept already stays as it is, the version seen all the same', async ($, on) => {
  const kept = backupFile(NOON - 24 * HOUR, { mon: 'dratini' })
  const { files, saved } = await startedWith($, on, { files: { [DIR + '/before-0.78.0.json']: kept }, store: { mon: 'haunter', stats: structuredClone(STATS), versionSeen: '0.77.0' }, version: '0.78.0' })
  expect(files[DIR + '/before-0.78.0.json']).toBe(kept)
  expect(saved.versionSeen).toBe('0.78.0')
})

test('a backup before a version cut short, as a write broken off leaves it, is written anew whole', async ($, on) => {
  const torn = backupFile(NOON - 24 * HOUR, { mon: 'dratini' }).slice(0, 20)
  const store = { mon: 'haunter', stats: structuredClone(STATS), versionSeen: '0.77.0' }
  const before = structuredClone(store)
  const { files } = await startedWith($, on, { files: { [DIR + '/before-0.78.0.json']: torn }, store, version: '0.78.0' })
  expect(read(files, 'before-0.78.0')).toEqual({ at: NOON, data: before })
})

test('of the backups kept before each version, the newest 10 by version stay, the others removed and the rest of the folder left be', async ($, on) => {
  const versions = ['0.9.0', '0.10.0', '0.77.0', '0.78.0', '0.78.1', '0.79.0', '0.80.0', '0.81.0', '0.82.0', '0.83.0', '0.84.0', '0.99.4']
  const files = Object.fromEntries([...versions.map((v, i) => [DIR + '/before-' + v + '.json', backupFile(NOON - (20 - i) * HOUR, { mon: 'dratini' })]), [DIR + '/daily-1.json', backupFile(NOON - 30 * 24 * HOUR, { mon: 'dratini' })]])
  const store = { mon: 'haunter', stats: structuredClone(STATS), versionSeen: '0.99.4' }
  const { clock } = await startedWith($, on, { files, store, version: '1.0.0' })
  await clock.advance(100)
  const kept = Object.keys(files).filter((path) => path.includes('/before-')).map((path) => path.slice(path.lastIndexOf('/before-') + 8, -5))
  expect(kept.sort()).toEqual(['0.78.1', '0.79.0', '0.80.0', '0.81.0', '0.82.0', '0.83.0', '0.84.0', '0.99.4', '1.0.0', '0.78.0'].sort())
  expect(files[DIR + '/daily-1.json']).toBeDefined()
})

test('the same version again keeps no second backup of its own', async ($, on) => {
  const { files } = await startedWith($, on, { store: { mon: 'haunter', stats: structuredClone(STATS), versionSeen: '0.78.0' }, version: '0.78.0' })
  expect(Object.keys(files).some((path) => path.includes('before-'))).toBe(false)
})

test("the Save section folds away as the other sections do, and its backups with their Restore buttons fold on their own", async ($, on) => {
  const older = { mon: 'dratini', stats: { dratini: { xp: 3375 } } }
  const { saved, clock } = await startedWith($, on, { files: { [DIR + '/recent-0.json']: backupFile(NOON - 3 * HOUR, older) }, store: { mon: 'haunter', stats: structuredClone(STATS), settingsFolded: [] } })
  const tab = await settingsTab($)
  await clock.advance(100)
  expect(textIn(await tab.drawn())).toContain('backup-restore-recent-0')
  await tab.press({ key: 'settings-fold-Backups', in: 'settings-fold-Backups' })
  await clock.advance(100)
  let shown = textIn(await tab.drawn())
  expect(shown).not.toContain('backup-restore-recent-0')
  expect(shown).toContain('newest just now')
  expect(shown).toContain('▸ 🗂  Newest backups')
  await tab.press({ key: 'settings-fold-Save', in: 'settings-fold-Save' })
  await clock.advance(100)
  shown = textIn(await tab.drawn())
  expect(shown).not.toContain('newest just now')
  expect(shown).toContain('▸ 💾  SAVE')
  expect(saved.settingsFolded).toEqual(['Backups', 'Save'])
  // Opened again, within the Save section, the backups leave it open, one section open at a time
  await tab.press({ key: 'settings-fold-Save', in: 'settings-fold-Save' })
  await tab.press({ key: 'settings-fold-Backups', in: 'settings-fold-Backups' })
  await clock.advance(100)
  expect(textIn(await tab.drawn())).toContain('backup-restore-recent-0')
  expect(saved.settingsFolded).not.toContain('Save')
  expect(saved.settingsFolded).not.toContain('Backups')
})

test("/pokemon restore keeps your trainer's look, its presets, the outfits told and tried, and the language", async ($, on) => {
  const older = { mon: 'dratini', stats: { dratini: { xp: 3375 } } }
  const { saved } = await startedWith($, on, { files: { [DIR + '/recent-0.json']: backupFile(NOON - 3 * HOUR, older) } })
  const kept = { trainerLook: { build: 'girl' }, lookPresets: [{ build: 'girl' }], looksTried: ['extra:goggles'], outfitsTold: ['goggles'], language: 'pl' }
  Object.assign(saved, structuredClone(kept))
  await run($, 'restore recent-0')
  expect(saved.mon).toBe('dratini')
  expect(saved).toMatchObject(kept)
})

test("/pokemon restore keeps the researchers' notebook, but brings the backup's back over one begun anew", async ($, on) => {
  const entry = (from: number) => ({ from, to: from + 7 * 24 * HOUR, finds: [], letters: [], words: [], theory: 0 })
  const year = { since: NOON - 60 * 24 * HOUR, entries: [entry(NOON - 30 * 24 * HOUR), entry(NOON - 23 * 24 * HOUR)], seen: [], once: null, spelled: 7, theories: [0], dictionary: ['hello'] }
  const older = { mon: 'dratini', stats: { dratini: { xp: 3375 } }, alphNotebook: year }
  const { saved } = await startedWith($, on, { files: { [DIR + '/recent-0.json']: backupFile(NOON - 3 * HOUR, older), [DIR + '/recent-1.json']: backupFile(NOON - 2 * HOUR, older) } })
  const newer = { ...year, entries: [...year.entries, entry(NOON - 16 * 24 * HOUR)] }
  saved.alphNotebook = structuredClone(newer)
  await run($, 'restore recent-0')
  expect(saved.alphNotebook).toEqual(newer)
  saved.alphNotebook = { since: NOON, entries: [], seen: [], once: null, spelled: 0, theories: [], dictionary: [] }
  await run($, 'restore recent-1')
  expect(saved.alphNotebook).toEqual(year)
})

test("/pokemon restore brings back Lenny's notebook, the mon's diary, the lore quiz's shelf, the truck, Mom's binder, Porygon's TV and Oak's slips over ones begun anew, and keeps those further along", async ($, on) => {
  const further = {
    rumours: { given: { magikarp: NOON - 9 * HOUR, gorochu: NOON - 8 * HOUR }, checked: { magikarp: NOON - 7 * HOUR }, at: NOON - 8 * HOUR },
    diary: { written: 2, pages: [] },
    loreQuizShelf: [{ week: '2026-W48', question: 'rhydon', right: true }],
    truck: { looked: NOON - 9 * HOUR, from: 100, found: null },
    kadabraBinder: { sent: NOON - 9 * HOUR, card: null, told: false },
    porygonTv: { card: '2026-11-30', caption: '2026-11-30' },
    oakSlips: { pikablu: 'sorry' },
  }
  // A Mew of yours in the box put back, so the truck's Mew found stays found
  const older = { mon: 'dratini', stats: { dratini: { xp: 3375 }, mew: { xp: 27000 } }, turnsTotal: 200, ...further }
  const { saved } = await startedWith($, on, { files: { [DIR + '/recent-0.json']: backupFile(NOON - 3 * HOUR, older), [DIR + '/recent-1.json']: backupFile(NOON - 2 * HOUR, older) } })
  // Begun anew after the save was lost
  Object.assign(saved, { diary: { written: 1, pages: [] }, rumours: { given: { magikarp: NOON - HOUR }, checked: {}, at: NOON - HOUR }, loreQuizShelf: [], kadabraBinder: null, oakSlips: { pikablu: 'slip' } })
  delete saved.truck
  delete saved.porygonTv
  await run($, 'restore recent-0')
  expect(saved).toMatchObject(further)
  // Further along than the backup, kept
  const ahead = { ...further.truck, found: NOON - HOUR }
  saved.truck = ahead
  saved.diary = { written: 30, pages: [] }
  await run($, 'restore recent-1')
  expect(saved.truck).toEqual(ahead)
  expect(saved.diary).toEqual({ written: 30, pages: [] })
})

test('/pokemon restore of a box with no Mew of yours brings back the truck as the backup had it, so Mew can be found again', async ($, on) => {
  const truck = { looked: NOON - 9 * HOUR, from: 100, found: null }
  const none = { mon: 'dratini', stats: { dratini: { xp: 3375 } }, turnsTotal: 200, truck }
  const guest = { mon: 'dratini', stats: { dratini: { xp: 3375 }, mew: { guest: true } }, turnsTotal: 200 }
  const { saved } = await startedWith($, on, { files: { [DIR + '/recent-0.json']: backupFile(NOON - 3 * HOUR, none), [DIR + '/recent-1.json']: backupFile(NOON - 2 * HOUR, guest) } })
  saved.truck = { ...truck, found: NOON - HOUR }
  await run($, 'restore recent-0')
  expect(saved.truck).toEqual(truck)
  // A Mew shown only as a guest is none of yours: the backup had no truck, so none
  saved.truck = { ...truck, found: NOON - HOUR }
  await run($, 'restore recent-1')
  expect(saved.truck).toBeUndefined()
})

test("/pokemon restore after the file was lost brings back the quizzes asked, Oak's word at dawn, Mom's sandwich and the unlocks, and Lenny as far as he got; the save's own kept", async ($, on) => {
  const once = { loreQuiz: { week: '2026-W43' }, oakQuiz: { week: '2026-W43' }, typeQuiz: { week: '2026-W43' }, oakDawn: { day: '2026-10-26' }, momSandwich: { day: '2026-10-26' }, unlocked: ['First Catch Ribbon'] }
  const older = { mon: 'dratini', stats: { dratini: { xp: 3375 } }, ...once, legendFan: { met: true, told: ['mew'], done: false } }
  const { saved } = await startedWith($, on, { files: { [DIR + '/recent-0.json']: backupFile(NOON - 3 * HOUR, older), [DIR + '/recent-1.json']: backupFile(NOON - 2 * HOUR, older) } })
  for (const key of Object.keys(once)) delete saved[key]
  saved.legendFan = { met: false, told: [] }
  await run($, 'restore recent-0')
  expect(saved).toMatchObject({ ...once, legendFan: older.legendFan })
  // The save's own, as it has them, stay
  const own = { loreQuiz: { week: '2026-W44' }, oakDawn: { day: '2026-10-27' }, momSandwich: { day: '2026-10-27' }, unlocked: ['First Catch Ribbon', 'Builder Ribbon'] }
  Object.assign(saved, own)
  await run($, 'restore recent-1')
  expect(saved).toMatchObject(own)
})

test("/pokemon restore keeps the garden's visitor of the later day, followed you already if it did, and leaves out Oak's slip he has owned up to since", async ($, on) => {
  const older = { mon: 'dratini', stats: { dratini: { xp: 3375 } }, gardenWork: { picked: 30, guest: { day: '2026-10-27', mon: 'pidgey', came: false } }, oakNews: ['mixup:pikablu', 3] }
  const { saved } = await startedWith($, on, { files: { [DIR + '/recent-0.json']: backupFile(NOON - 3 * HOUR, older), [DIR + '/recent-1.json']: backupFile(NOON - 2 * HOUR, older) } })
  Object.assign(saved, { gardenWork: { picked: 40, guest: { day: '2026-10-27', mon: 'pidgey', came: true } }, oakSlips: { pikablu: 'sorry' } })
  await run($, 'restore recent-0')
  expect(saved.gardenWork).toEqual({ picked: 30, guest: { day: '2026-10-27', mon: 'pidgey', came: true } })
  expect(saved.oakNews).toEqual([3])
  // The backup's of a later day than the save's stays as it is
  saved.gardenWork = { picked: 40, guest: { day: '2026-10-26', mon: 'oddish', came: true } }
  await run($, 'restore recent-1')
  expect(saved.gardenWork).toEqual(older.gardenWork)
})

test("/pokemon restore keeps the couriers' day and scout of the later day, as flown and sent", async ($, on) => {
  const older = { mon: 'dratini', stats: { dratini: { xp: 3375 } }, courierWork: { legs: { errand: 5, postcard: 6 }, day: { key: '2026-10-26', flown: 10, parcel: false, mon: 'pidgey', by: 'pidgey', delivered: false } } }
  const { saved } = await startedWith($, on, { files: { [DIR + '/recent-0.json']: backupFile(NOON - 3 * HOUR, older) } })
  const day = { key: '2026-10-27', flown: HOUR, parcel: true, mon: 'rattata', by: 'pidgeot', delivered: true }
  const scout = { key: '2026-10-27', mon: 'rattata', by: 'pidgeot', came: true }
  saved.courierWork = { legs: { errand: 9, postcard: 9 }, day, scout }
  await run($, 'restore recent-0')
  expect(saved.courierWork).toEqual({ legs: { errand: 5, postcard: 6 }, day, scout })
})

test("/pokemon restore keeps the forge's balls ever made and the day of its last, as the later has them", async ($, on) => {
  const older = { mon: 'dratini', stats: { dratini: { xp: 3375 } }, forgeWork: { roles: { steel: { helper: 'onix', auto: false, helpers: {} } }, made: { progress: 5, total: 1, day: '2026-10-25' } } }
  const { saved } = await startedWith($, on, { files: { [DIR + '/recent-0.json']: backupFile(NOON - 3 * HOUR, older) } })
  saved.forgeWork = { roles: { steel: { helper: null, auto: true, helpers: {} } }, made: { progress: 9, total: 4, day: '2026-10-27' } }
  await run($, 'restore recent-0')
  expect(saved.forgeWork).toEqual({ ...older.forgeWork, made: { progress: 5, total: 4, day: '2026-10-27' } })
  // Each kept from whichever has it further along
  saved.forgeWork = { made: { progress: 0, total: 9, day: '2026-10-20' } }
  await run($, 'restore recent-0')
  expect(saved.forgeWork.made).toEqual({ progress: 5, total: 9, day: '2026-10-25' })
})

test("/pokemon restore keeps the days the garden's Apricorn trees were last picked, as the later has them, so none is picked twice a day", async ($, on) => {
  const garden = [{ color: 'Red', water: 2500, picked: '2026-10-25' }, { color: 'Blue', water: 100, picked: null }]
  const older = { mon: 'dratini', stats: { dratini: { xp: 3375 } }, apricorns: { met: '2026-10-20', box: { Red: 1 }, garden } }
  const { saved } = await startedWith($, on, { files: { [DIR + '/recent-0.json']: backupFile(NOON - 3 * HOUR, older) } })
  saved.apricorns = { met: '2026-10-20', box: { Red: 4 }, garden: [{ color: 'Red', water: 2500, picked: '2026-10-27' }, { color: 'Blue', water: 900, picked: null }] }
  await run($, 'restore recent-0')
  expect(saved.apricorns.box).toEqual({ Red: 1 })
  expect(saved.apricorns.garden).toEqual([{ color: 'Red', water: 2500, picked: '2026-10-27' }, garden[1]])
})

test("/pokemon restore keeps Mom's scarecrow and the juice Shuckle made, the juice held going back with the backup", async ($, on) => {
  const older = { mon: 'dratini', stats: { dratini: { xp: 3375 } }, gardenWork: { picked: 30 }, berryJuice: { count: 2, day: '2026-11-01', made: 2 } }
  const sent = { mon: 'dratini', stats: { dratini: { xp: 3375 } }, gardenWork: { picked: 30, scarecrow: 'sent' } }
  const { saved } = await startedWith($, on, { files: { [DIR + '/recent-0.json']: backupFile(NOON - 3 * HOUR, older), [DIR + '/recent-1.json']: backupFile(NOON - 2 * HOUR, { mon: 'dratini', stats: { dratini: { xp: 3375 } } }), [DIR + '/recent-2.json']: backupFile(NOON - HOUR, sent) } })
  Object.assign(saved, { gardenWork: { picked: 70, scarecrow: 'told' }, berryJuice: { count: 0, day: '2026-12-10', made: 5 } })
  await run($, 'restore recent-0')
  expect(saved.gardenWork).toEqual({ picked: 30, scarecrow: 'told' })
  expect(saved.berryJuice).toEqual({ count: 2, day: '2026-12-10', made: 5 })
  // A backup with neither still keeps them
  await run($, 'restore recent-1')
  expect(saved.gardenWork).toEqual({ scarecrow: 'told' })
  expect(saved.berryJuice).toEqual({ made: 5, day: '2026-12-10' })
  // One the backup has less far along, Mom asked of it already, isn't asked of again
  await run($, 'restore recent-2')
  expect(saved.gardenWork).toEqual({ picked: 30, scarecrow: 'told' })
})

test("/pokemon restore of a backup from before the garden's helpers counts its berries picked as its beds had them, so its fourth bed stays", async ($, on) => {
  const garden = { plots: [{ berry: 'oran', water: 400 }, { berry: null, water: 0 }, { berry: null, water: 0 }] }
  const older = { mon: 'dratini', stats: { dratini: { xp: 3375 } }, garden }
  const { saved } = await startedWith($, on, { files: { [DIR + '/recent-0.json']: backupFile(NOON - 3 * HOUR, older) } })
  Object.assign(saved, { gardenWork: { picked: 70, scarecrow: 'sent' } })
  await run($, 'restore recent-0')
  expect(saved.gardenWork).toEqual({ picked: 60, scarecrow: 'sent' })
})

test("/pokemon restore keeps each herbarium card further along, by the berries picked", async ($, on) => {
  const card = (total: number) => ({ first: NOON - 9 * HOUR, total, best: 3 })
  const older = { mon: 'dratini', stats: { dratini: { xp: 3375 } }, gardenWork: { picked: 30, herbarium: { oran: card(10) } } }
  const { saved } = await startedWith($, on, { files: { [DIR + '/recent-0.json']: backupFile(NOON - 3 * HOUR, older), [DIR + '/recent-1.json']: backupFile(NOON - 2 * HOUR, older) } })
  saved.gardenWork = { picked: 70, herbarium: { oran: card(40), pecha: card(5) } }
  await run($, 'restore recent-0')
  expect(saved.gardenWork).toEqual({ picked: 30, herbarium: { oran: card(40), pecha: card(5) } })
  // The backup's further along, as one begun anew after the save was lost
  saved.gardenWork = { picked: 2, herbarium: { oran: card(2) } }
  await run($, 'restore recent-1')
  expect(saved.gardenWork).toEqual(older.gardenWork)
  // Card by card: the backup's Oran, the save's Sitrus
  saved.gardenWork = { picked: 160, herbarium: { oran: card(2), sitrus: card(150) } }
  await run($, 'restore recent-0')
  expect(saved.gardenWork).toEqual({ picked: 30, herbarium: { oran: card(10), sitrus: card(150) } })
})

test('a newest backup dated ahead of the clock, as a clock once set wrong leaves, holds no backup back', async ($, on) => {
  const ahead = { mon: 'dratini', stats: { dratini: { xp: 3375 } } }
  const { files } = await startedWith($, on, { files: { [DIR + '/recent-0.json']: backupFile(NOON + 30 * 24 * HOUR, ahead) } })
  expect(Object.keys(files).filter((path) => /\/recent-\d\.json$/.test(path))).toHaveLength(2)
})

test('a backup restored in another session is loaded here within seconds, before anything here is saved over it', async ($, on) => {
  const { saved, clock, toasts } = await startedWith($, on)
  saved.mon = 'dratini'
  saved.stats = { dratini: { xp: 3375, food: { value: 50, at: NOON }, happiness: { value: 50, at: NOON } } }
  saved.restoredAt = NOON + 1000
  // Out within seconds, a toast already open, as Haunter's hunger, keeping it a moment with it
  await clock.advance(4000)
  expect(toasts).toContain('The save was restored from a backup in another session.')
  expect(await run($, '')).toContain('Showing default Dratini Lv. 15')
  expect(Object.keys(saved.stats)).toEqual(['dratini'])
})

test('a restore cut short as its session closed is finished by the next session to see it', async ($, on) => {
  const older = { mon: 'dratini', stats: { dratini: { xp: 3375, food: { value: 50, at: NOON }, happiness: { value: 50, at: NOON } } }, emoji: true }
  // The mon written back, the box and the rest not yet, as a session closed partway leaves it
  const store = { mon: 'dratini', stats: structuredClone(STATS), graveyard: [{ mon: 'onix', level: 30, at: 0 }], restoredAt: { restoring: NOON - 5 * 60 * 1000, slot: 'recent-0' } }
  const { saved, clock, toasts } = await startedWith($, on, { store, files: { [DIR + '/recent-0.json']: backupFile(NOON - 3 * HOUR, older) } })
  await clock.advance(6000)
  expect(Object.keys(saved.stats)).toEqual(['dratini'])
  expect(saved.graveyard).toBeUndefined()
  expect(saved.emoji).toBe(true)
  expect(typeof saved.restoredAt).toBe('number')
  expect(toasts).toContain('A backup restore cut short was finished.')
  expect(await run($, '')).toContain('Showing default Dratini Lv. 15')
})

test('a restore cut short whose backup is gone since leaves the save as it stands', async ($, on) => {
  const store = { mon: 'haunter', stats: structuredClone(STATS), restoredAt: { restoring: NOON - 5 * 60 * 1000, slot: 'recent-5' } }
  const { saved, clock } = await startedWith($, on, { store })
  await clock.advance(6000)
  expect(typeof saved.restoredAt).toBe('number')
  expect(Object.keys(saved.stats)).toEqual(['haunter', 'dratini'])
})

test('a save far poorer than the newest backup, as a lost store file leaves, is backed up only when asked, and the player told', async ($, on) => {
  const dex = Object.fromEntries(['bulbasaur', 'ivysaur', 'charmander', 'squirtle', 'pidgey', 'rattata', 'gastly', 'haunter', 'dratini', 'onix'].map((key) => [key, { caught: 1 }]))
  const { saved, files, clock, toasts } = await startedWith($, on, { files: { [DIR + '/recent-0.json']: backupFile(NOON - 2 * HOUR, { mon: 'haunter', stats: structuredClone(STATS), dex }) } })
  saved.dex = { haunter: { caught: 1 } }
  await clock.advance(61000)
  expect(Object.keys(files).filter((path) => path.includes('/recent-'))).toEqual([DIR + '/recent-0.json'])
  expect(toasts.some((text) => text.startsWith('Your save holds far less than its newest backup'))).toBe(true)
  await run($, 'backup')
  expect(read(files, 'recent-1').data.dex).toEqual({ haunter: { caught: 1 } })
})

test("a restore's mark of another kind, as a save edited by hand may hold, is no restore to load", async ($, on) => {
  const { saved, clock, toasts } = await startedWith($, on)
  saved.restoredAt = { a: 1 }
  await clock.advance(6000)
  expect(toasts).not.toContain('The save was restored from a backup in another session.')
})

test('a restore from before them keeps the save\'s own history and who has already been by', async ($, on) => {
  const older = { mon: 'dratini', stats: { dratini: { xp: 3375, food: { value: 50, at: NOON }, happiness: { value: 50, at: NOON } } } }
  const { saved } = await startedWith($, on, { files: { [DIR + '/recent-0.json']: backupFile(NOON - 3 * HOUR, older) } })
  // What the save counted, and what it has already said, as a newer version keeps them
  saved.archive = { since: '2026-11-15', years: [], months: [], marks: {}, reached: { 12: '2026-11-15' } }
  saved.remembered = { dig: '2026-11-15' }
  saved.awayTold = '2026-11-15'
  saved.phoneTold = true
  saved.calls = { parcel: '2026-11-15', count: 4 }
  saved.buttonPlaces = { lab: 'off' }
  saved.buttonOrder = ['focus']
  saved.graveyard = [{ mon: 'onix', level: 30, at: 0 }]

  await run($, 'restore recent-0')
  // The mon and the box come from the backup, as they should
  expect(saved.mon).toBe('dratini')
  expect(saved.graveyard).toBeUndefined()
  // The history and the bookkeeping stay: a backup that never knew them cannot throw them away
  expect(saved.archive).toMatchObject({ since: '2026-11-15', reached: { 12: '2026-11-15' } })
  expect(saved.remembered).toEqual({ dig: '2026-11-15' })
  expect(saved.awayTold).toBe('2026-11-15')
  // The phone told and the calls had, so Oak tells it no second time and Mom sends no second parcel
  expect(saved.phoneTold).toBe(true)
  expect(saved.calls).toMatchObject({ parcel: '2026-11-15', count: 4 })
  // Where the buttons stand, as set since
  expect(saved.buttonPlaces).toEqual({ lab: 'off' })
  expect(saved.buttonOrder).toEqual(['focus'])
})
