import { test, expect, mock } from '../tests/kit.ts'
import { BAND, HOUR, PANE, run, startedWith, working } from '../tests/helpers.ts'
import { xpAt } from './levels.js'
import { single, steps } from './play/ticking.js'
import { checkTiredness } from './play/growth.js'
import { listBackups } from './backups.js'
import { noteFile } from './play/spawning.js'
import { S } from './state.js'
import { tip } from './play/tips.js'

// The tick's jobs run one at a time, the context's fill redraws only where it shows, the
// backups listed read only the files written since, and git never sees a network path

test('a gate for the next wild mon set days ahead, as a clock set back after running ahead leaves, is set anew', async ($, on) => {
  // The session working starts at HOUR, as working has it
  const saved: Record<string, any> = { mon: 'haunter', stats: { haunter: { xp: xpAt(30), caught: true } }, wildAt: { at: HOUR + 3 * 24 * HOUR, by: 'another' } }
  const { clock, read } = await working($, on, saved)
  await read()
  await clock.advance(60000)
  expect(saved.wildAt.at).toBeLessThan(2 * HOUR)
})

test('a session whose /pokemon the engine turned away still loads its save and keeps its mon going', async ($, on) => {
  const saved: Record<string, any> = { mon: 'haunter', stats: { haunter: { xp: xpAt(30), caught: true } } }
  const clock = mock.clock(on, { now: 0 })
  on('session.start', () => ({ cwd: '/work' }))
  on('session.surfaces', () => ({ value: ['terminal'] }))
  on('env.get', () => ({ value: undefined }))
  on('command.register', () => {
    throw new Error('a command of that name is taken')
  })
  on('store.get', ($, e) => ({ value: saved[e.key] }))
  on('store.set', ($, e) => {
    saved[e.key] = e.value
    return { value: undefined }
  })
  on('store.keys', () => ({ value: Object.keys(saved) }))
  on('store.delete', ($, e) => {
    delete saved[e.key]
    return { value: undefined }
  })
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
  await clock.advance(60000)
  expect(saved.sessions).toBeDefined()
})

test('a tip whose mark the store failed to save is left for another time, never failing what said it', async () => {
  const was = { tutorial: S.tutorial, guided: S.guided, tipsSeen: S.tipsSeen }
  Object.assign(S, { tutorial: true, guided: true, tipsSeen: [] })
  const $ = { store: { get: async () => null, set: async () => Promise.reject(new Error('disk full')) }, ui: { log() {}, toast: async () => {} } }
  try {
    await expect(tip($, 'egg', 'An Egg hatches as you work.')).resolves.toBeUndefined()
  } finally {
    Object.assign(S, was)
  }
})

test("a periodic job still running when its turn comes again is left to finish, and one running past a minute is taken for lost", async () => {
  const was = S.tick
  try {
    S.tick = 1000
    let started = 0
    let finish = () => {}
    const job = () => {
      started += 1
      return new Promise<void>((resolve) => (finish = resolve))
    }
    // A job starts as the tick's own work is done
    const settled = () => new Promise((resolve) => setTimeout(resolve, 0))
    single(null, 'test-job', job)
    single(null, 'test-job', job)
    await settled()
    expect(started).toBe(1)
    // A minute on, the run still going is taken for lost and another starts
    S.tick += 60 * 1000 / 50
    single(null, 'test-job', job)
    await settled()
    expect(started).toBe(2)
    // Once it ends, the next turn starts one again
    finish()
    await settled()
    single(null, 'test-job', job)
    await settled()
    expect(started).toBe(3)
    finish()
    // One throwing at once, or answering no promise, is caught like one failing later, the tick going on
    const logs: string[] = []
    const $ = { ui: { log: (line: string) => logs.push(line) } }
    expect(() => single($, 'test-throws', () => {
      throw new Error('broke at once')
    })).not.toThrow()
    expect(() => single($, 'test-none', () => undefined)).not.toThrow()
    await settled()
    expect(logs).toEqual(['pokemon: broke at once'])
  } finally {
    S.tick = was
  }
})

test('a step of a job that throws is logged and the ones after it still run, in order', async () => {
  const logs: string[] = []
  const $ = { ui: { log: (line: string) => logs.push(line) } }
  const done: string[] = []
  await steps(
    $,
    () => void done.push('first'),
    async () => {
      done.push('second')
      throw new Error('step two broke partway')
    },
    async () => void done.push('third'),
    () => {
      throw new Error('step four broke at once')
    },
    () => void done.push('last'),
  )
  // Every step ran, in the order given, and neither failure took the ones behind it
  expect(done).toEqual(['first', 'second', 'third', 'last'])
  expect(logs).toEqual(['pokemon: step two broke partway', 'pokemon: step four broke at once'])
  // A step that answers no promise is awaited all the same, so the order holds
  const order: string[] = []
  await steps($, () => order.push('a'), async () => {
    await Promise.resolve()
    order.push('b')
  })
  expect(order).toEqual(['a', 'b'])
})

test("the context's fill draws the mon's card again only as it reaches a new ten, the pane with it", async () => {
  const was = { contextPercent: S.contextPercent, tiredness: S.tiredness, tabsDirty: new Set(S.tabsDirty), tabDraws: new Map(S.tabDraws) }
  let percent = 31
  const $ = { session: { usage: async () => ({ context: { percent } }) } }
  const dirty = async (to: number) => {
    percent = to
    S.tabsDirty.clear()
    await checkTiredness($)
    return [...S.tabsDirty].sort()
  }
  try {
    Object.assign(S, { contextPercent: null, tiredness: 0 })
    expect(await dirty(31)).toEqual(['box', 'main'])
    expect(await dirty(34)).toEqual([])
    expect(await dirty(36)).toEqual(['box', 'main'])
    expect(S.contextPercent).toBe(36)
  } finally {
    Object.assign(S, { contextPercent: was.contextPercent, tiredness: was.tiredness })
    S.tabsDirty.clear()
    for (const id of was.tabsDirty) S.tabsDirty.add(id)
    S.tabDraws.clear()
    for (const [id, count] of was.tabDraws) S.tabDraws.set(id, count)
  }
})

test("with debug on, /pokemon fault pauses the buttons, and the pane and a tab say so atop, drawn through the desktop's own checks", { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { mon: 'haunter', showAll: true, debug: true, stats: { haunter: { xp: xpAt(30), caught: true } } }
  const { clock } = await startedWith($, on, saved, HOUR)
  const view = await $.ui.mount({ ...PANE, requestId: 'pokemon', surface: 'desktop' })
  const tab = await $.ui.mount({ ...PANE, requestId: 'pokedex', surface: 'desktop' })
  await clock.advance(100)
  const busy = '⏳ The app is busy, so the buttons are paused. They come back in a moment.'
  expect(JSON.stringify(await view.drawn())).not.toContain(busy)
  expect(await run($, 'fault')).toBe('The buttons are paused, as a desktop fault pauses them, for 3 s.')
  await clock.advance(100)
  expect(JSON.stringify(await view.drawn())).toContain(busy)
  expect(JSON.stringify(await tab.drawn())).toContain(busy)
  // The wait passed, the buttons come back and the line goes
  await clock.advance(4000)
  expect(JSON.stringify(await view.drawn())).not.toContain(busy)
  expect(JSON.stringify(await tab.drawn())).not.toContain(busy)
})

test('with the mon on the band, a pause of the buttons is said atop the band too, shorter', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { mon: 'haunter', showAll: true, debug: true, stats: { haunter: { xp: xpAt(30), caught: true } } }
  const { clock } = await startedWith($, on, saved, HOUR)
  const band = await $.ui.mount({ ...BAND, surface: 'desktop' })
  await clock.advance(100)
  const busy = '⏳ Buttons paused: the app is busy.'
  expect(JSON.stringify(await band.drawn())).not.toContain(busy)
  await run($, 'fault')
  await clock.advance(100)
  expect(JSON.stringify(await band.drawn())).toContain(busy)
  await clock.advance(4000)
  expect(JSON.stringify(await band.drawn())).not.toContain(busy)
})

test('the backups listed read again only the files written since, a restore reading each anew', async () => {
  const dir = 'C:/listing/.claude/pokeclaude-mod-backups'
  const backup = (at: number, mon: string) => JSON.stringify({ at, data: { mon, stats: { [mon]: { xp: 0 } }, dex: {} } })
  const files: Record<string, { text: string, mtimeMs: number }> = {
    [dir + '/recent-0.json']: { text: backup(2000, 'pikachu'), mtimeMs: 2000 },
    [dir + '/recent-1.json']: { text: backup(1000, 'eevee'), mtimeMs: 1000 },
  }
  let reads = 0
  let now = 1000000
  const $ = {
    clock: { now: async () => now },
    env: { get: async (name: string) => (name === 'USERPROFILE' ? 'C:/listing' : null) },
    fs: {
      exists: async () => true,
      list: async () => Object.entries(files).map(([path, f]) => ({ name: path.split('/').pop(), kind: 'file', size: f.text.length, mtimeMs: f.mtimeMs })),
      read: async (path: string) => {
        reads += 1
        return files[path].text
      },
    },
  }
  const listed = async (withData = false) => (await listBackups($, withData)).slots.map((b: any) => [b.slot, b.at, b.data.mon])
  expect(await listed()).toEqual([['recent-0', 2000, 'pikachu'], ['recent-1', 1000, 'eevee']])
  expect(reads).toBe(2)
  // Nothing written since: nothing read
  await listed()
  expect(reads).toBe(2)
  // One written over: that one read again
  files[dir + '/recent-1.json'] = { text: backup(3000, 'snorlax'), mtimeMs: 3000 }
  expect(await listed()).toEqual([['recent-1', 3000, 'snorlax'], ['recent-0', 2000, 'pikachu']])
  expect(reads).toBe(3)
  // A restore's listing reads every one whole
  const whole = (await listBackups($, true)).slots
  expect(reads).toBe(5)
  expect(whole[0].data.dex).toEqual({})
  // A file that has only just been written is read again rather than remembered: every open
  // session writes these, and one written twice inside its time's resolution keeps both
  files[dir + '/recent-0.json'] = { text: backup(4000, 'gengar'), mtimeMs: now - 500 }
  await listed()
  const after = reads
  await listed()
  expect(reads).toBe(after + 1)
  // Once it has stood still a while, it is remembered as the others are
  now += 10000
  await listed()
  const settled = reads
  await listed()
  expect(reads).toBe(settled)
})

test('a file read or edited is noted for git, a network path never', () => {
  const was = S.lastFile
  try {
    S.lastFile = null
    noteFile({ file_path: 'C:/work/app/src/main.ts' })
    expect(S.lastFile).toBe('C:/work/app/src/main.ts')
    noteFile({ file_path: '\\\\fileserver\\share\\notes.txt' })
    noteFile({ notebook_path: '//fileserver/share/book.ipynb' })
    expect(S.lastFile).toBe('C:/work/app/src/main.ts')
    noteFile({ notebook_path: '/home/me/book.ipynb' })
    expect(S.lastFile).toBe('/home/me/book.ipynb')
    noteFile({ command: 'ls' })
    expect(S.lastFile).toBe('/home/me/book.ipynb')
  } finally {
    S.lastFile = was
  }
})
