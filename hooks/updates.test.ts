import { test, expect } from '../tests/kit.ts'
import { oakSaid, run, startedWith, toastsOf } from '../tests/helpers.ts'
import { mount } from '../tests/desktop.ts'
import { claudeCommand, failureOf, installOf } from './play/claudecode.js'
import { knowUpdates, updateCommand } from './play/updates.js'
import { S } from './state.js'
import { dayKey } from './dates.js'

// The mod as Claude Code installs it from a marketplace, Claude Code's record of it, and that
// marketplace's own copy
const HOME = 'C:\\Users\\ash\\.claude'
const ROOT = HOME + '\\plugins\\cache\\local-mods\\pokeclaude-mod\\0.88.0'
const CLONE = HOME + '\\plugins\\marketplaces\\local-mods'
const LOCAL = 'C:\\Users\\ash\\AppData\\Local'
const DESKTOP_CLAUDE = LOCAL + '\\Claude-Data\\claude_app\\claude-code\\2.1.325\\build1\\claude.exe'
// The Microsoft Store's app keeping its files apart, Claude Code's own installer's, and npm's
const STORE = LOCAL + '\\Packages\\Claude_pzs8sxrjxfjjc\\LocalCache\\Local'
const STORE_CLAUDE = STORE + '\\Claude-Data\\claude_app\\claude-code\\2.1.325\\build1\\claude.exe'
const NATIVE_CLAUDE = 'C:\\Users\\ash\\.local\\bin\\claude.exe'
const NPM_CLAUDE = 'C:\\Users\\ash\\AppData\\Roaming\\npm\\claude.cmd'
const slashed = (path: string) => path.replaceAll('\\', '/')
// Settings' sections open, as a player who opened them has them
const SAVE = () => ({ mon: 'pikachu', mode: 'trainer', debug: true, stats: { pikachu: { xp: 125, caught: true } }, settingsFolded: [] })
// A few minutes past the start, so the day's look is due, and a minute on for the next look
const START_WAIT_MS = 6 * 60 * 1000
const MINUTE_MS = 61 * 1000
const LISTING = JSON.stringify({ name: 'local-mods', plugins: [{ name: 'pokeclaude-mod', source: './' }] })
const RECORDS = slashed(HOME) + '/plugins/installed_plugins.json'

// A marketplace cloned from git, or a folder, as known_marketplaces.json has it, its newest
// version as given, and Claude Code's record of the install at 0.88.0 or as given. Each command
// run is kept: git answers for the clone's remote, and Claude Code's update moves its record on
// to the newest, unless it skips it or fails, or there's no `claude` on the PATH. Given entries
// are Claude Code's record of the install as it stands, scopes and all; given folders are the
// ones that exist; live holds what may change while a test runs, as git failing or not.
function marketplace(on, { newest = '9.0.0', folder = false, autoUpdate = false, recorded = '0.88.0', recordedAt = ROOT, claudeFails = false, skips = false, noClaude = false, brokenClaude = false, gitFails = '', locked = 0, lockedInstall = 0, failsWith = '', claudeAt = DESKTOP_CLAUDE, entries = null as any[] | null, listing = LISTING, source = null as any, pinned = false, folders = [] as string[], noManifest = false, answers = null as ((args: string[]) => any) | null, installedAnyway = false, gitMissing = false, gone = [] as string[], unaskable = [] as string[] } = {}) {
  let lockedLeft = locked
  let lockedInstallLeft = lockedInstall
  const live = { gitFails }
  const ran: string[][] = []
  const inits: any[] = []
  const record = (version: string, at = recordedAt) => JSON.stringify({ version: 2, plugins: { 'pokeclaude-mod@local-mods': entries ? entries.map((entry) => ({ ...entry, version })) : [{ scope: 'user', installPath: at, version }] } })
  const files: Record<string, string> = {
    [slashed(HOME) + '/plugins/known_marketplaces.json']: JSON.stringify({
      'local-mods': { source: source ?? (folder ? { source: 'directory', path: CLONE } : { source: 'github', repo: 'trainer/pokeclaude-mod' }), installLocation: CLONE, ...(autoUpdate ? { autoUpdate: true } : {}) },
    }),
    [RECORDS]: record(recorded),
    [slashed(ROOT) + '/.claude-plugin/plugin.json']: JSON.stringify({ name: 'pokeclaude-mod', version: '0.88.0' }),
    [slashed(CLONE) + '/.claude-plugin/marketplace.json']: listing,
    ...(folder && !noManifest ? { [slashed(CLONE) + '/.claude-plugin/plugin.json']: JSON.stringify({ name: 'pokeclaude-mod', version: newest }) } : {}),
  }
  // The desktop app's Claude Code where claudeAt has it, the Store's under its package
  const app = claudeAt === STORE_CLAUDE ? slashed(STORE) : claudeAt === DESKTOP_CLAUDE ? slashed(LOCAL) : null
  const dirs: Record<string, string[]> = {
    [slashed(LOCAL) + '/Packages']: ['Microsoft.WindowsTerminal_8wekyb3d8bbwe', 'Claude_pzs8sxrjxfjjc'],
    ...(app ? { [app + '/Claude-Data']: ['claude_app'], [app + '/Claude-Data/claude_app/claude-code']: ['2.1.325'], [app + '/Claude-Data/claude_app/claude-code/2.1.325']: ['build1'] } : {}),
  }
  on('fs.read', ($, e, next) => (slashed(e.path) in files ? { value: files[slashed(e.path)] } : next(e)))
  on('fs.list', ($, e, next) => (slashed(e.path) in dirs ? { value: dirs[slashed(e.path)].map((name) => ({ name, kind: 'dir', size: 0, mtimeMs: 0, isLink: false })) } : next(e)))
  on('fs.exists', ($, e, next) => {
    if (unaskable.includes(e.path)) return { deny: 'network locations are not read' }
    if (gone.includes(e.path)) return { value: false }
    return slashed(e.path) === slashed(claudeAt) || folders.some((f) => slashed(e.path).endsWith(f)) ? { value: true } : next(e)
  })
  on('process.run', async ($, e) => {
    ran.push([...e.argv])
    inits.push(e.init ?? {})
    const ok = (stdout = '') => ({ value: { exitCode: 0, stdout, stderr: '' } })
    if (e.argv[0] === 'git') {
      if (gitMissing) return { deny: 'spawn git ENOENT' }
      if (e.argv.includes('fetch') && live.gitFails) return { value: { exitCode: 128, stdout: '', stderr: live.gitFails + '\n' } }
      if (e.argv.includes('symbolic-ref')) return pinned ? { value: { exitCode: 1, stdout: '', stderr: '' } } : ok('main\n')
      if (e.argv.includes('config')) return { value: { exitCode: 1, stdout: '', stderr: '' } }
      if (e.argv.includes('FETCH_HEAD:.claude-plugin/marketplace.json')) return ok(listing)
      if (e.argv.includes('FETCH_HEAD:.claude-plugin/plugin.json')) return noManifest ? { value: { exitCode: 128, stdout: '', stderr: "fatal: path '.claude-plugin/plugin.json' does not exist in 'FETCH_HEAD'\n" } } : ok(JSON.stringify({ name: 'pokeclaude-mod', version: newest }))
      return ok()
    }
    if (brokenClaude && e.argv[0] === 'cmd' && e.argv[4] === 'claude') return { value: { exitCode: 1, stdout: '', stderr: 'Error: claude native binary not installed.\r\n' } }
    if (noClaude && e.argv[0] === 'cmd' && e.argv[4] === 'claude') return { value: { exitCode: 9009, stdout: '', stderr: "'claude' is not recognized as an internal or external command,\r\noperable program or batch file.\r\n" } }
    const args = e.argv.slice(e.argv.findIndex((arg) => arg === 'claude' || arg.endsWith('claude.exe') || arg.endsWith('claude.cmd')) + 1)
    if (args[0] === 'plugin' && args[1] === 'marketplace' && lockedLeft > 0) {
      lockedLeft -= 1
      return { value: { exitCode: 1, stdout: '', stderr: "✘ Failed to update marketplace(s): Failed to refresh marketplace 'local-mods': Failed to move the new marketplace clone into place at C:\\Users\\ash\\.claude\\plugins\\marketplaces\\local-mods. Please try again.\n" } }
    }
    if (args[0] === 'plugin' && args[1] === 'update' && lockedInstallLeft > 0) {
      lockedInstallLeft -= 1
      return { value: { exitCode: 1, stdout: '', stderr: 'Failed to update plugin: EBUSY: resource busy or locked\n' } }
    }
    if (answers) {
      const answer = answers(args)
      if (answer) {
        if (installedAnyway && args[1] === 'update') files[RECORDS] = record(newest)
        return { value: answer }
      }
    }
    if (args[0] === 'plugin' && failsWith) return { value: { exitCode: 1, stdout: '', stderr: failsWith + '\n' } }
    if (args[0] === 'plugin' && claudeFails) return { value: { exitCode: 1, stdout: '', stderr: 'Plugin not found\nmore' } }
    if (args[0] === 'plugin' && args[1] === 'update' && skips) return ok('✔ Skipped — pokeclaude-mod stays at 0.88.0. Version ' + newest + ' needs a newer Claude Code\n')
    if (args[0] === 'plugin' && args[1] === 'update') files[RECORDS] = record(newest)
    return ok()
  })
  return { ran, files, record, live, inits }
}

test('an install from a marketplace is told apart from a mod run from its own folder', () => {
  expect(installOf(ROOT)).toEqual({ home: 'C:/Users/ash/.claude', marketplace: 'local-mods', plugin: 'pokeclaude-mod' })
  expect(installOf('/home/ash/.claude/plugins/cache/local-mods/pokeclaude-mod/0.88.0/')).toEqual({ home: '/home/ash/.claude', marketplace: 'local-mods', plugin: 'pokeclaude-mod' })
  expect(installOf('C:\\Users\\ash\\.claude\\mods\\pokeclaude-mod')).toBeNull()
})

test('once a day the marketplace is looked at through git, and Professor Oak tells of a newer version once, its button installing it', { timeoutMs: 120000 }, async ($, on) => {
  const { ran } = marketplace(on)
  const saved: Record<string, any> = SAVE()
  const { clock } = await startedWith($, on, saved, 0)
  expect(await run($, 'installed ' + ROOT)).toBe('Taken as installed from the local-mods marketplace, version 0.88.0.')
  // Not while the session starts
  await clock.advance(MINUTE_MS)
  expect(ran).toEqual([])
  await clock.advance(START_WAIT_MS)
  // The clone's remote read, git kept to the clone and never asking for credentials, its checkout left as it was
  const fetch = ran.find((argv) => argv.includes('fetch'))
  expect(fetch).toEqual(['git', '-C', 'C:/Users/ash/.claude/plugins/marketplaces/local-mods', 'fetch', '--quiet', '--no-recurse-submodules', 'origin', 'main'])
  expect(ran.some((argv) => argv.includes('FETCH_HEAD:.claude-plugin/plugin.json'))).toBe(true)
  expect(ran.some((argv) => argv.includes('pull') || argv.includes('merge') || argv.includes('checkout'))).toBe(false)
  expect(saved.updateCheck).toEqual({ day: dayKey(0), latest: '9.0.0' })
  const told = (saved) => oakSaid(saved).filter((said) => said.startsWith('A new PokéClaude Mod is out, version 9.0.0!')).length
  await clock.advance(2000)
  expect(told(saved)).toBe(1)
  expect(saved.updateTold).toBe('9.0.0')
  // Looked at once a day, told once a version
  const looks = ran.length
  await clock.advance(MINUTE_MS)
  expect(ran.length).toBe(looks)
  saved.updateCheck = { day: dayKey(-24 * 60 * 60 * 1000), latest: '9.0.0' }
  await clock.advance(MINUTE_MS)
  expect(ran.length).toBeGreaterThan(looks)
  await clock.advance(2000)
  expect(told(saved)).toBe(1)
  // The button: the marketplace refreshed, the mod updated through Claude Code in its scope, and the news gone
  ran.length = 0
  expect(await run($, 'update')).toBe('PokéClaude Mod 9.0.0 is installed! It comes with the next start of Claude Code, or /reload-plugins brings it now.')
  const claude = ran.filter((argv) => argv.includes('claude')).map((argv) => argv.slice(argv.indexOf('claude')))
  expect(claude).toEqual([['claude', 'plugin', 'marketplace', 'update', 'local-mods', '--json'], ['claude', 'plugin', 'update', 'pokeclaude-mod@local-mods', '--scope', 'user', '--json']])
  ran.length = 0
  expect(await run($, 'update')).toContain('9.0.0 is installed!')
  expect(ran.filter((argv) => argv.includes('claude'))).toEqual([])
})

test("an update Claude Code skips is told as kept, not as installed, by Claude Code's own record", async ($, on) => {
  marketplace(on, { skips: true })
  await startedWith($, on, SAVE(), 0)
  await run($, 'installed ' + ROOT)
  expect(await run($, 'update')).toBe('Claude Code kept PokéClaude Mod at version 0.88.0: ✔ Skipped — pokeclaude-mod stays at 0.88.0. Version 9.0.0 needs a newer Claude Code')
})

test('a version another session or /plugin installed is known from Claude Code\'s record: no news, no second install', { timeoutMs: 120000 }, async ($, on) => {
  const { ran } = marketplace(on, { recorded: '9.0.0' })
  const saved: Record<string, any> = SAVE()
  const { clock } = await startedWith($, on, saved, 0)
  await run($, 'installed ' + ROOT)
  await clock.advance(START_WAIT_MS)
  await clock.advance(2000)
  expect(saved.updateTold).toBeUndefined()
  expect(JSON.stringify(await (await mount($, 'settings', 'Settings', 80)).drawn())).toContain('PokéClaude Mod 9.0.0 is installed!')
  ran.length = 0
  expect(await run($, 'update')).toContain('9.0.0 is installed!')
  expect(ran.filter((argv) => argv.includes('claude'))).toEqual([])
})

test("on Windows Claude Code's command runs through cmd, and one that fails says every way to try again", async ($, on) => {
  const { ran } = marketplace(on, { claudeFails: true })
  await startedWith($, on, SAVE(), 0, { OS: 'Windows_NT' })
  await run($, 'installed ' + ROOT)
  expect(await run($, 'update')).toBe("Couldn't update from here (Plugin not found). /pokemon update tries again; /plugin, then Marketplaces, local-mods, and Update marketplace does it too, as does claude plugin update pokeclaude-mod@local-mods in a terminal.")
  expect(ran.find((argv) => argv.includes('claude'))).toEqual(['cmd', '/d', '/s', '/c', 'claude', 'plugin', 'marketplace', 'update', 'local-mods', '--json'])
})

test("with no `claude` a terminal finds, the desktop app's own Claude Code runs the update", async ($, on) => {
  const { ran } = marketplace(on, { noClaude: true })
  await startedWith($, on, SAVE(), 0, { OS: 'Windows_NT', LOCALAPPDATA: LOCAL })
  await run($, 'installed ' + ROOT)
  expect(await run($, 'update')).toContain('9.0.0 is installed!')
  expect(ran.filter((argv) => argv[0] === DESKTOP_CLAUDE).map((argv) => argv.slice(1, 3))).toEqual([['plugin', 'marketplace'], ['plugin', 'update']])
})

test('an update says it started, and a second press while it runs waits for the first', async ($, on) => {
  const { ran } = marketplace(on)
  const toasts = toastsOf(on)
  await startedWith($, on, SAVE(), 0)
  await run($, 'installed ' + ROOT)
  const [first, second] = await Promise.all([run($, 'update'), run($, 'update')])
  expect(first).toContain('9.0.0 is installed!')
  expect(second).toBe('PokéClaude Mod is updating already, and says so once it is done.')
  expect(toasts).toContain('Installing PokéClaude Mod 9.0.0…')
  expect(ran.filter((argv) => argv.includes('update') && argv.includes('pokeclaude-mod@local-mods'))).toHaveLength(1)
})

test('a marketplace that updates by itself is left to it: no daily look, no news, and Settings says so', { timeoutMs: 120000 }, async ($, on) => {
  const { ran } = marketplace(on, { autoUpdate: true })
  const saved: Record<string, any> = SAVE()
  const { clock } = await startedWith($, on, saved, 0)
  await run($, 'installed ' + ROOT)
  await clock.advance(START_WAIT_MS)
  expect(ran.filter((argv) => argv[0] === 'git')).toEqual([])
  expect(saved.updateCheck).toBeUndefined()
  const drawn = JSON.stringify(await (await mount($, 'settings', 'Settings', 80)).drawn())
  expect(drawn).toContain('UPDATES')
  expect(drawn).toContain('Auto-update is on')
  expect(drawn).not.toContain('Looked for once a day')
})

test('with Oak told not to, here or in another session, a newer version brings no news, and Settings shows it with its button, found by a search too', { timeoutMs: 120000 }, async ($, on) => {
  const { ran } = marketplace(on)
  const saved: Record<string, any> = SAVE()
  const { clock } = await startedWith($, on, saved, 0)
  await run($, 'installed ' + ROOT)
  // Turned off by another session, as the store has it
  saved.updateNotes = false
  await clock.advance(START_WAIT_MS)
  expect(saved.updateCheck.latest).toBe('9.0.0')
  await clock.advance(2000)
  expect(saved.updateTold).toBeUndefined()
  expect(oakSaid(saved).some((said) => said.startsWith('A new PokéClaude Mod'))).toBe(false)
  const settings = await mount($, 'settings', 'Settings', 80)
  const drawn = JSON.stringify(await settings.drawn())
  expect(drawn).toContain('UPDATES')
  expect(drawn).toContain('Version 0.88.0')
  expect(drawn).toContain('Version 9.0.0 is out!')
  // Its button always stands out, in a gold frame with a ✨
  expect(drawn).toContain('"label":"✨ Update to 9.0.0","variant":"primary","frame":"warning"')
  // With Oak told not to, nothing on the pane marks it
  const pane = await mount($, 'pokemon', 'Pokémon', 120)
  expect(JSON.stringify(await pane.drawn())).toContain('"label":"⋯"')
  await pane.press({ key: 'fold-buttons', in: 'card' })
  expect(JSON.stringify(await pane.drawn())).toContain('⚙ Settings')
  expect(JSON.stringify(await pane.drawn())).not.toContain('Settings (!)')
  expect(drawn).toContain('To have it update by itself: /plugin, then Marketplaces, local-mods, and Enable auto-update.')
  expect(drawn).toContain('Tell me of new versions')
  // Its button installs it, as /pokemon update does
  await settings.press({ key: 'update-now', in: 'settings-update' })
  expect(ran.some((argv) => argv.includes('update') && argv.includes('pokeclaude-mod@local-mods'))).toBe(true)
  expect(JSON.stringify(await settings.drawn())).toContain('PokéClaude Mod 9.0.0 is installed!')
})

test("Settings' Check now looks at once and installs nothing, its place taken by the gold Update button once a newer version is found", { timeoutMs: 120000 }, async ($, on) => {
  const { ran } = marketplace(on)
  const toasts = toastsOf(on)
  const saved: Record<string, any> = SAVE()
  const { clock } = await startedWith($, on, saved, 0)
  await run($, 'installed ' + ROOT)
  const settings = await mount($, 'settings', 'Settings', 80)
  expect(JSON.stringify(await settings.drawn())).toContain('🔍 Check now')
  expect(JSON.stringify(await settings.drawn())).toContain("📰 What's new")
  await settings.press({ key: 'update-check', in: 'settings-update-check' })
  // The session a terminal's, its Settings mounted for the look, the reply names the command
  expect(toasts).toContain('Version 9.0.0 is out! /pokemon update installs it.')
  expect(saved.updateCheck).toEqual({ day: dayKey(0), latest: '9.0.0' })
  expect(ran.some((argv) => argv.includes('pokeclaude-mod@local-mods'))).toBe(false)
  // Drawn again on the next tick
  await clock.advance(1000)
  const drawn = JSON.stringify(await settings.drawn())
  expect(drawn).toContain('✨ Update to 9.0.0')
  expect(drawn).not.toContain('🔍 Check now')
})

test('/pokemon update check with nothing newer says so, and the button stays to look again', async ($, on) => {
  const { ran } = marketplace(on, { folder: true, newest: '0.88.0' })
  await startedWith($, on, SAVE(), 0)
  await run($, 'installed ' + ROOT)
  expect(await run($, 'update check')).toBe('You have the newest PokéClaude Mod, version 0.88.0.')
  expect(ran.some((argv) => argv.includes('claude'))).toBe(false)
  expect(JSON.stringify(await (await mount($, 'settings', 'Settings', 80)).drawn())).toContain('🔍 Check now')
})

test('a new version waiting marks Settings with (!), and the folded corner too, till it is installed', { timeoutMs: 120000 }, async ($, on) => {
  marketplace(on)
  const saved: Record<string, any> = SAVE()
  const { clock } = await startedWith($, on, saved, 0)
  await run($, 'installed ' + ROOT)
  await clock.advance(START_WAIT_MS)
  expect(saved.updateCheck.latest).toBe('9.0.0')
  const pane = await mount($, 'pokemon', 'Pokémon', 120)
  // Folded, as the buttons start, the corner's ⋯ carries it
  expect(JSON.stringify(await pane.drawn())).toContain('"label":"⋯ (!)"')
  await pane.press({ key: 'fold-buttons', in: 'card' })
  expect(JSON.stringify(await pane.drawn())).toContain('⚙ Settings (!)')
  // Installed for the next start, nothing waits any more
  expect(await run($, 'update')).toContain('9.0.0 is installed!')
  const after = JSON.stringify(await pane.drawn())
  expect(after).toContain('⚙ Settings')
  expect(after).not.toContain('Settings (!)')
})

test('while Claude Code updates the mod by itself, a version found before marks nothing, though Settings still offers it', { timeoutMs: 120000 }, async ($, on) => {
  marketplace(on, { autoUpdate: true })
  const saved: Record<string, any> = { ...SAVE(), updateCheck: { day: '2026-01-01', latest: '9.0.0' } }
  const { clock } = await startedWith($, on, saved, 0)
  await run($, 'installed ' + ROOT)
  await clock.advance(2 * 60 * 1000)
  const pane = await mount($, 'pokemon', 'Pokémon', 120)
  expect(JSON.stringify(await pane.drawn())).toContain('"label":"⋯"')
  expect(JSON.stringify(await (await mount($, 'settings', 'Settings', 80)).drawn())).toContain('✨ Update to 9.0.0')
})

test('an update passes while the mon is enjoying a pet, as it changes nothing the pet is about', async ($, on) => {
  marketplace(on)
  await startedWith($, on, SAVE(), 0)
  await run($, 'installed ' + ROOT)
  await run($, 'pet')
  expect(await run($, 'update')).toContain('9.0.0 is installed!')
})

test("a folder's marketplace is read from the folder, with nothing newer saying so, and one without the mod saying that", async ($, on) => {
  const { ran } = marketplace(on, { folder: true, newest: '0.88.0' })
  await startedWith($, on, SAVE(), 0)
  await run($, 'installed ' + ROOT)
  expect(await run($, 'update')).toBe('You have the newest PokéClaude Mod, version 0.88.0.')
  expect(ran.some((argv) => argv[0] === 'git' || argv.includes('claude'))).toBe(false)
  await run($, 'installed ' + HOME + '/plugins/cache/local-mods/other-mod/0.88.0')
  expect(await run($, 'update')).toBe("Couldn't find PokéClaude Mod's version in the local-mods marketplace.")
})

test("a mod run from its own folder looks for no updates, Settings' Updates section saying its version alone, with What's new", { timeoutMs: 120000 }, async ($, on) => {
  const { ran } = marketplace(on)
  const opened: string[] = []
  on('ui.open', ($, e) => {
    opened.push(e.id)
    return { value: { isPlaced: true } }
  })
  const { clock } = await startedWith($, on, SAVE(), 0)
  await clock.advance(START_WAIT_MS)
  expect(ran.filter((argv) => argv[0] === 'git' || argv.includes('claude'))).toEqual([])
  expect(await run($, 'update')).toBe('This PokéClaude Mod runs from its own folder, so it is always as new as that folder.')
  expect(await run($, 'updates')).toBe('Professor Oak keeps new versions to himself.')
  const settings = await mount($, 'settings', 'Settings', 80)
  const drawn = JSON.stringify(await settings.drawn())
  expect(drawn).toContain('UPDATES')
  expect(drawn).toContain("📰 What's new")
  expect(drawn).not.toContain('🔍 Check now')
  expect(drawn).not.toContain('Tell me of new versions')
  // Its button opens What's new
  opened.length = 0
  await settings.press({ key: 'open-news', in: 'settings-news' })
  expect(opened).toEqual(['whatsnew'])
})

test("a new player's Settings start with every section folded away, a player's own folds kept", { timeoutMs: 120000 }, async ($, on) => {
  marketplace(on)
  const save = SAVE() as Record<string, any>
  delete save.settingsFolded
  delete save.mon
  await startedWith($, on, save, 0)
  const drawn = JSON.stringify(await (await mount($, 'settings', 'Settings', 80)).drawn())
  // Kept so, for the sessions after its partner is chosen
  expect(Array.isArray(save.settingsFolded) && save.settingsFolded.length > 0).toBe(true)
  for (const title of ['GAME', 'CARE', 'AUTO', 'WORLD', 'DISPLAY', 'PERFORMANCE', 'SESSIONS', 'SAVE', 'UPDATES']) expect(drawn).toContain('▸ ') && expect(drawn).toMatch(new RegExp('▸ [^"]*' + title))
  expect(drawn).not.toContain('▾ ')
  expect(drawn).not.toContain("📰 What's new")
})

test("a player of a save from before the folds, none folded yet, has every section open", { timeoutMs: 120000 }, async ($, on) => {
  marketplace(on)
  const save = SAVE() as Record<string, any>
  delete save.settingsFolded
  await startedWith($, on, save, 0)
  const drawn = JSON.stringify(await (await mount($, 'settings', 'Settings', 80)).drawn())
  expect(drawn).not.toContain('▸ ')
  expect(drawn).toContain("📰 What's new")
})

test("a player who folded only some sections keeps the others open", { timeoutMs: 120000 }, async ($, on) => {
  marketplace(on)
  await startedWith($, on, { ...SAVE(), settingsFolded: ['Game'] }, 0)
  const drawn = JSON.stringify(await (await mount($, 'settings', 'Settings', 80)).drawn())
  expect(drawn).toMatch(/▸ [^"]*GAME/)
  expect(drawn).toMatch(/▾ [^"]*UPDATES/)
  expect(drawn).toContain("📰 What's new")
})

test("Claude Code's record found as the plugin's one entry when its folder reads otherwise, its scope kept for the update", async ($, on) => {
  const { ran } = marketplace(on, { recordedAt: HOME + '/plugins/cache/local-mods/pokeclaude-mod/0.87.0' })
  await startedWith($, on, SAVE(), 0)
  await run($, 'installed ' + ROOT)
  expect(await run($, 'update')).toContain('9.0.0 is installed!')
  expect(ran.some((argv) => argv.slice(-3).join(' ') === '--scope user --json')).toBe(true)
})

test("a `claude` that doesn't start, as an update of it left half done leaves it, gives way to the desktop app's own Claude Code", async ($, on) => {
  const { ran } = marketplace(on, { brokenClaude: true })
  await startedWith($, on, SAVE(), 0, { OS: 'Windows_NT', LOCALAPPDATA: LOCAL })
  await run($, 'installed ' + ROOT)
  expect(await run($, 'update')).toContain('9.0.0 is installed!')
  expect(ran.filter((argv) => argv[0] === DESKTOP_CLAUDE)).toHaveLength(2)
})

test("with no other Claude Code to turn to, a broken `claude` is told as such, with the ways that need no terminal", async ($, on) => {
  marketplace(on, { brokenClaude: true })
  await startedWith($, on, SAVE(), 0, { OS: 'Windows_NT' })
  await run($, 'installed ' + ROOT)
  expect(await run($, 'update')).toBe("Couldn't update from here (Error: claude native binary not installed.). Claude Code's command on this computer doesn't start, as an update of it left half done leaves it; installing Claude Code again mends it. /pokemon update tries again, or /plugin, then Marketplaces, local-mods, and Update marketplace.")
})

test('GitHub not letting git in is told with what to do, and a daily look it failed is shown in Settings', { timeoutMs: 120000 }, async ($, on) => {
  marketplace(on, { gitFails: "fatal: Authentication failed for 'https://github.com/trainer/pokeclaude-mod.git/'" })
  const saved: Record<string, any> = SAVE()
  const { clock } = await startedWith($, on, saved, 0)
  await run($, 'installed ' + ROOT)
  expect(await run($, 'update')).toBe("Couldn't look for a new version: fatal: Authentication failed for 'https://github.com/trainer/pokeclaude-mod.git/' GitHub didn't let git in: a private repository needs your GitHub login once, which git ls-remote with the repository's address asks for in a terminal.")
  saved.updateCheck = null
  await clock.advance(START_WAIT_MS)
  expect(saved.updateCheck.failed).toBe('auth')
  const drawn = JSON.stringify(await (await mount($, 'settings', 'Settings', 80)).drawn())
  expect(drawn).toContain("The last look for a new version failed. GitHub didn't let git in")
})

// /pokemon update run while the clock moves on, for a retry's wait to pass
async function updateWhileWaiting($, clock) {
  const reply = run($, 'update')
  for (let k = 0; k < 6; k++) await clock.advance(1000)
  return reply
}

test('a marketplace folder Windows held for a moment gets one more try a few seconds on, which installs', async ($, on) => {
  const { ran } = marketplace(on, { locked: 1 })
  const { clock } = await startedWith($, on, SAVE(), 0)
  await run($, 'installed ' + ROOT)
  expect(await updateWhileWaiting($, clock)).toContain('9.0.0 is installed!')
  expect(ran.filter((argv) => argv.includes('marketplace') && argv.includes('update'))).toHaveLength(2)
})

test('a folder still held at the second try is told as such, with no third', async ($, on) => {
  const { ran } = marketplace(on, { locked: 5 })
  const { clock } = await startedWith($, on, SAVE(), 0)
  await run($, 'installed ' + ROOT)
  const reply = await updateWhileWaiting($, clock)
  expect(reply).toContain("Windows held the marketplace's folder for a moment, as an antivirus scanning it does; trying again in a while usually works.")
  expect(reply).toContain('/pokemon update tries again; /plugin, then Marketplaces, local-mods')
  expect(ran.filter((argv) => argv.includes('marketplace') && argv.includes('update'))).toHaveLength(2)
})

test('a folder held on the install itself gets its one more try too', async ($, on) => {
  const { ran } = marketplace(on, { lockedInstall: 1 })
  const { clock } = await startedWith($, on, SAVE(), 0)
  await run($, 'installed ' + ROOT)
  expect(await updateWhileWaiting($, clock)).toContain('9.0.0 is installed!')
  expect(ran.filter((argv) => argv.slice(-5).join(' ') === 'update pokeclaude-mod@local-mods --scope user --json')).toHaveLength(2)
})

test('a lasting permission error is no held folder: no second try, and the plain message', async ($, on) => {
  const { ran } = marketplace(on, { failsWith: "Error: EPERM: operation not permitted, open 'C:\\Users\\ash\\.claude\\plugins\\installed_plugins.json'" })
  const { clock } = await startedWith($, on, SAVE(), 0)
  await run($, 'installed ' + ROOT)
  const reply = await updateWhileWaiting($, clock)
  expect(reply).toContain("Couldn't update from here (Error: EPERM: operation not permitted")
  expect(reply).not.toContain('Windows held')
  expect(ran.filter((argv) => argv.includes('marketplace') && argv.includes('update'))).toHaveLength(1)
})

test('a held folder met only after a long run gets no second try, so the wait is never doubled', async () => {
  // Claude Code answers held only once 31 s went by, its clock moved on by the run itself, so no
  // hook waits through those seconds
  let now = 0
  const ran: string[][] = []
  const $ = {
    env: { get: async () => undefined },
    clock: { now: async () => now, sleep: async () => {} },
    process: {
      run: async (argv: string[]) => {
        ran.push(argv)
        now += 31 * 1000
        return { exitCode: 1, stdout: '', stderr: 'Failed to update marketplace(s): EBUSY: resource busy or locked\n' }
      },
    },
  }
  const once = await claudeCommand($, ['plugin', 'marketplace', 'update', 'local-mods'])
  expect(once.stderr).toContain('EBUSY')
  expect(ran).toEqual([['claude', 'plugin', 'marketplace', 'update', 'local-mods']])
})

test("Claude Code's own words of a file it can't find are no missing command", async ($, on) => {
  const { ran } = marketplace(on, { failsWith: 'Error: Cannot find the file .claude-plugin/plugin.json' })
  await startedWith($, on, SAVE(), 0, { OS: 'Windows_NT', LOCALAPPDATA: LOCAL })
  await run($, 'installed ' + ROOT)
  const reply = await run($, 'update')
  expect(reply).not.toContain("Claude Code's command isn't on this computer")
  expect(ran.filter((argv) => argv[0] === DESKTOP_CLAUDE)).toEqual([])
})

test("with no `claude` a terminal finds, the Microsoft Store's Claude app's own Claude Code runs the update", async ($, on) => {
  const { ran } = marketplace(on, { noClaude: true, claudeAt: STORE_CLAUDE })
  await startedWith($, on, SAVE(), 0, { OS: 'Windows_NT', LOCALAPPDATA: LOCAL, USERPROFILE: 'C:\\Users\\ash', APPDATA: 'C:\\Users\\ash\\AppData\\Roaming' })
  await run($, 'installed ' + ROOT)
  expect(await run($, 'update')).toContain('9.0.0 is installed!')
  expect(ran.filter((argv) => argv[0] === STORE_CLAUDE)).toHaveLength(2)
})

test("with no `claude` a terminal finds and no Claude app's, Claude Code's own installer's runs the update", async ($, on) => {
  const { ran } = marketplace(on, { noClaude: true, claudeAt: NATIVE_CLAUDE })
  await startedWith($, on, SAVE(), 0, { OS: 'Windows_NT', LOCALAPPDATA: LOCAL, USERPROFILE: 'C:\\Users\\ash', APPDATA: 'C:\\Users\\ash\\AppData\\Roaming' })
  await run($, 'installed ' + ROOT)
  expect(await run($, 'update')).toContain('9.0.0 is installed!')
  expect(ran.filter((argv) => argv[0] === NATIVE_CLAUDE)).toHaveLength(2)
})

test("with only npm's claude.cmd, it runs through cmd", async ($, on) => {
  const { ran } = marketplace(on, { noClaude: true, claudeAt: NPM_CLAUDE })
  await startedWith($, on, SAVE(), 0, { OS: 'Windows_NT', LOCALAPPDATA: LOCAL, USERPROFILE: 'C:\\Users\\ash', APPDATA: 'C:\\Users\\ash\\AppData\\Roaming' })
  await run($, 'installed ' + ROOT)
  expect(await run($, 'update')).toContain('9.0.0 is installed!')
  // Its path in quotes kept, as /s would strip them from one with a space
  expect(ran.filter((argv) => argv[0] === 'cmd' && argv[3] === NPM_CLAUDE).map((argv) => argv.slice(1, 3).concat(argv.slice(4, 6)))).toEqual([['/d', '/c', 'plugin', 'marketplace'], ['/d', '/c', 'plugin', 'update']])
})

test('with no Claude Code anywhere, the update says it looked where the Claude app, its installer, and npm put it', async ($, on) => {
  marketplace(on, { noClaude: true, claudeAt: 'nowhere' })
  await startedWith($, on, SAVE(), 0, { OS: 'Windows_NT', LOCALAPPDATA: LOCAL, USERPROFILE: 'C:\\Users\\ash', APPDATA: 'C:\\Users\\ash\\AppData\\Roaming' })
  await run($, 'installed ' + ROOT)
  expect(await run($, 'update')).toContain("Claude Code's command isn't on this computer, nor anywhere Claude Code is installed as a rule.")
})

test('an update that went through has Professor Oak say how to bring it in, gone once it runs', async ($, on) => {
  marketplace(on)
  const saved: Record<string, any> = SAVE()
  const { clock } = await startedWith($, on, saved, 0)
  await run($, 'installed ' + ROOT)
  expect(await run($, 'update')).toContain('9.0.0 is installed!')
  await clock.advance(2000)
  expect(saved.oakNews).toContain('updated:9.0.0')
  expect(oakSaid(saved)).toContain('PokéClaude Mod 9.0.0 is installed! /reload-plugins brings it now, or it comes with the next start of Claude Code.')
})

test("an update that failed has Professor Oak say why, what mends it, and how else to update, a button trying again where that may work", async ($, on) => {
  // Claude Code's command found nowhere: no button, the ways from Claude Code itself
  marketplace(on, { noClaude: true, claudeAt: 'nowhere' })
  const saved: Record<string, any> = SAVE()
  const { clock } = await startedWith($, on, saved, 0, { OS: 'Windows_NT', LOCALAPPDATA: LOCAL, USERPROFILE: 'C:\\Users\\ash', APPDATA: 'C:\\Users\\ash\\AppData\\Roaming' })
  await run($, 'installed ' + ROOT)
  await run($, 'update')
  await clock.advance(2000)
  const said = oakSaid(saved).find((text) => text.startsWith("PokéClaude Mod 9.0.0 couldn't be installed."))
  expect(said).toBe("PokéClaude Mod 9.0.0 couldn't be installed. Claude Code's command isn't on this computer, nor anywhere Claude Code is installed as a rule. Update from Claude Code itself: /plugin, then Marketplaces, local-mods, Update marketplace, and the plugin's update there, then /reload-plugins.")
  const news = saved.oakNews.find((n: string) => n.startsWith('updatefail:'))
  expect(JSON.parse(news.slice('updatefail:'.length))).toMatchObject({ version: '9.0.0', kind: 'missing' })
  // Trying again would fail the same: no button for it
  const view = await mount($, 'pokemon', 'Pokémon')
  await clock.advance(2000)
  const drawn = JSON.stringify(await view.drawn())
  expect(drawn).toContain("couldn't be installed")
  expect(drawn).not.toContain('✨ Try again')
})

test("a failure that trying again may mend has Professor Oak's button for it, Claude Code's own words given", async ($, on) => {
  marketplace(on, { failsWith: 'Error: something odd happened' })
  // His word of an earlier failure, and of this version out, waiting yet
  const saved: Record<string, any> = { ...SAVE(), oakNews: ['updatefail:' + JSON.stringify({ version: '9.0.0', kind: 'offline', why: 'offline' }), 'update:9.0.0'] }
  const { clock } = await startedWith($, on, saved, 0)
  await run($, 'installed ' + ROOT)
  await run($, 'update')
  await clock.advance(2000)
  // Said no more: only the latest failure waits
  expect(saved.oakNews.filter((n: string) => n.startsWith('update'))).toEqual(['updatefail:' + JSON.stringify({ version: '9.0.0', kind: 'other', why: 'Error: something odd happened' })])
  expect(oakSaid(saved)).toContain("PokéClaude Mod 9.0.0 couldn't be installed. Claude Code said: “Error: something odd happened”. Try again with the button, or update from Claude Code itself: /plugin, then Marketplaces, local-mods, Update marketplace, and the plugin's update there, then /reload-plugins.")
  const view = await mount($, 'pokemon', 'Pokémon')
  await clock.advance(2000)
  expect(JSON.stringify(await view.drawn())).toContain('✨ Try again')
})

test("a failure leaves Professor Oak's word of a version installed before it, still to bring in", async ($, on) => {
  marketplace(on, { failsWith: 'Error: something odd happened' })
  const saved: Record<string, any> = { ...SAVE(), oakNews: ['updated:8.9.0'] }
  const { clock } = await startedWith($, on, saved, 0)
  await run($, 'installed ' + ROOT)
  await run($, 'update')
  await clock.advance(2000)
  expect(saved.oakNews.filter((n: string) => n.startsWith('update')).map((n: string) => n.split(':')[0])).toEqual(['updated', 'updatefail'])
})

// The audit of 0.97.5: every way an install can be set up, and every way a look or an update can fail

const DAY_MS = 24 * 60 * 60 * 1000
const settingsOf = async ($) => JSON.stringify(await (await mount($, 'settings', 'Settings', 80)).drawn())
const UNKNOWN_HINT = "PokéClaude Mod can't read this marketplace's newest version, as one pinned to a tag or a commit, or kept other than as a git clone or a folder, has it; /plugin, then Marketplaces, updates it from there."

test("of a user's and a project's install in one folder, the session's project's is the one updated, in its own folder", async ($, on) => {
  const { ran, inits } = marketplace(on, { entries: [{ scope: 'user', installPath: ROOT }, { scope: 'project', installPath: ROOT, projectPath: '/work' }], folders: ['/work'] })
  await startedWith($, on, SAVE(), 0)
  await run($, 'installed ' + ROOT)
  expect(await run($, 'update')).toContain('9.0.0 is installed!')
  const updates = ran.map((argv, k) => [argv, inits[k]]).filter(([argv]) => argv.includes('pokeclaude-mod@local-mods'))
  expect(updates.map(([argv]) => argv.slice(-3).join(' '))).toEqual(['--scope project --json'])
  expect(updates[0][1].cwd).toBe('/work')
})

test("of a user's and another project's install in one folder, the user's is the one updated", async ($, on) => {
  const { ran } = marketplace(on, { entries: [{ scope: 'project', installPath: ROOT, projectPath: '/elsewhere' }, { scope: 'user', installPath: ROOT }], folders: ['/elsewhere'] })
  await startedWith($, on, SAVE(), 0)
  await run($, 'installed ' + ROOT)
  expect(await run($, 'update')).toContain('9.0.0 is installed!')
  expect(ran.filter((argv) => argv.includes('pokeclaude-mod@local-mods')).map((argv) => argv.slice(-3).join(' '))).toEqual(['--scope user --json'])
})

test('a daily look that failed offline is tried again an hour on, the same day', { timeoutMs: 180000 }, async ($, on) => {
  const { ran, live } = marketplace(on, { gitFails: "fatal: unable to access 'https://github.com/trainer/pokeclaude-mod.git/': Could not resolve host: github.com" })
  const saved: Record<string, any> = SAVE()
  const { clock } = await startedWith($, on, saved, 0)
  await run($, 'installed ' + ROOT)
  await clock.advance(START_WAIT_MS)
  expect(saved.updateCheck.failed).toBe('offline')
  live.gitFails = ''
  const fetches = () => ran.filter((argv) => argv.includes('fetch')).length
  const before = fetches()
  await clock.advance(MINUTE_MS)
  expect(fetches()).toBe(before)
  // An hour after it failed
  saved.updateCheck = { ...saved.updateCheck, at: saved.updateCheck.at - 61 * 60 * 1000 }
  await clock.advance(MINUTE_MS)
  expect(fetches()).toBe(before + 1)
  expect(saved.updateCheck).toEqual({ day: dayKey(0), latest: '9.0.0' })
})

test('a daily look GitHub refused is not tried again the same day, as trying again would fail the same', { timeoutMs: 180000 }, async ($, on) => {
  const { ran } = marketplace(on, { gitFails: "fatal: Authentication failed for 'https://github.com/trainer/pokeclaude-mod.git/'" })
  const saved: Record<string, any> = SAVE()
  const { clock } = await startedWith($, on, saved, 0)
  await run($, 'installed ' + ROOT)
  await clock.advance(START_WAIT_MS)
  expect(saved.updateCheck.failed).toBe('auth')
  const before = ran.length
  saved.updateCheck = { ...saved.updateCheck, at: saved.updateCheck.at - 3 * 60 * 60 * 1000 }
  await clock.advance(MINUTE_MS)
  expect(ran.length).toBe(before)
})

test('a daily look another session began and never ended is taken over ten minutes on, not before', { timeoutMs: 180000 }, async ($, on) => {
  const { ran } = marketplace(on)
  // Another session began today's look a minute before this one started
  const saved: Record<string, any> = { ...SAVE(), updateCheck: { day: dayKey(0), latest: null, started: -60 * 1000 } }
  const { clock } = await startedWith($, on, saved, 0)
  await run($, 'installed ' + ROOT)
  await clock.advance(START_WAIT_MS)
  expect(ran.filter((argv) => argv[0] === 'git')).toEqual([])
  saved.updateCheck = { ...saved.updateCheck, started: -11 * 60 * 1000 }
  await clock.advance(MINUTE_MS)
  expect(saved.updateCheck).toEqual({ day: dayKey(0), latest: '9.0.0' })
})

test("today's failed look is known as the session starts, before the session's clock has run", async () => {
  // As at the start: the session's own clock not read yet, Claude Code's files as a user's install has them
  S.nowMs = 0
  const now = Date.UTC(2026, 11, 7, 12)
  const files: Record<string, string> = {
    [slashed(ROOT) + '/.claude-plugin/plugin.json']: JSON.stringify({ name: 'pokeclaude-mod', version: '0.88.0' }),
    [RECORDS]: JSON.stringify({ version: 2, plugins: { 'pokeclaude-mod@local-mods': [{ scope: 'user', installPath: ROOT, version: '0.88.0' }] } }),
  }
  const $ = {
    plugin: { root: ROOT },
    clock: { now: async () => now },
    env: { get: async () => undefined },
    settings: { read: async () => ({}) },
    fs: { read: async (path: string) => (slashed(path) in files ? files[slashed(path)] : Promise.reject(new Error('ENOENT'))) },
    store: { get: async () => ({ day: dayKey(now), latest: null, failed: 'auth', at: now - 60 * 1000 }) },
  }
  await knowUpdates($, ROOT)
  expect(S.update.failed).toBe('auth')
})

test("a look that failed on another day isn't shown as the last look", async ($, on) => {
  marketplace(on)
  await startedWith($, on, { ...SAVE(), updateCheck: { day: dayKey(-3 * DAY_MS), latest: null, failed: 'auth' } }, 0)
  await run($, 'installed ' + ROOT)
  expect(await settingsOf($)).not.toContain('The last look for a new version failed')
})

test('a failed look is not shown while Claude Code updates the mod by itself, as no look of the mod mends it', async ($, on) => {
  marketplace(on, { autoUpdate: true })
  await startedWith($, on, { ...SAVE(), updateCheck: { day: dayKey(0), latest: null, failed: 'auth' } }, 0)
  await run($, 'installed ' + ROOT)
  const drawn = await settingsOf($)
  expect(drawn).not.toContain('The last look for a new version failed')
  expect(drawn).toContain('Auto-update is on')
})

test("Professor Oak's word of a newer version takes the place of his word of an older one, and of its failure", async ($, on) => {
  marketplace(on)
  const saved: Record<string, any> = { ...SAVE(), updateTold: '8.0.0' }
  await startedWith($, on, saved, 0)
  await run($, 'installed ' + ROOT)
  // His word of 8.0.0 out, of its install failing, and of 0.89.0 installed, waiting yet
  saved.oakNews = ['update:8.0.0', 'updatefail:' + JSON.stringify({ version: '8.0.0', kind: 'offline', why: 'offline' }), 'updated:0.89.0']
  await run($, 'update check')
  expect(saved.oakNews).toEqual(['updated:0.89.0', 'update:9.0.0'])
})

test("a plugin the listing gives by its own source, not a folder in it, is looked up by the listing's version", async ($, on) => {
  marketplace(on, { listing: JSON.stringify({ name: 'local-mods', plugins: [{ name: 'pokeclaude-mod', source: { source: 'github', repo: 'trainer/pokeclaude-mod' }, version: '9.0.0' }] }) })
  await startedWith($, on, SAVE(), 0)
  await run($, 'installed ' + ROOT)
  expect(await run($, 'update')).toContain('9.0.0 is installed!')
})

test("a plugin with no plugin.json in the marketplace is looked up by the listing's version", async ($, on) => {
  marketplace(on, { folder: true, noManifest: true, listing: JSON.stringify({ name: 'local-mods', plugins: [{ name: 'pokeclaude-mod', source: './', version: '9.0.0' }] }) })
  await startedWith($, on, SAVE(), 0)
  await run($, 'installed ' + ROOT)
  expect(await run($, 'update')).toContain('9.0.0 is installed!')
})

test("a plugin of its own source with no version in the listing says the mod can't read it", async ($, on) => {
  marketplace(on, { listing: JSON.stringify({ name: 'local-mods', plugins: [{ name: 'pokeclaude-mod', source: { source: 'github', repo: 'trainer/pokeclaude-mod' } }] }) })
  await startedWith($, on, SAVE(), 0)
  await run($, 'installed ' + ROOT)
  expect(await run($, 'update')).toBe(UNKNOWN_HINT)
})

test("a marketplace pinned to a tag says the mod can't read it, in Settings too, not that none is newer", { timeoutMs: 120000 }, async ($, on) => {
  marketplace(on, { pinned: true })
  const saved: Record<string, any> = SAVE()
  const { clock } = await startedWith($, on, saved, 0)
  await run($, 'installed ' + ROOT)
  expect(await run($, 'update')).toBe(UNKNOWN_HINT)
  saved.updateCheck = null
  await clock.advance(START_WAIT_MS)
  expect(saved.updateCheck.failed).toBe('unknown')
  const drawn = await settingsOf($)
  expect(drawn).toContain(UNKNOWN_HINT)
  expect(drawn).not.toContain('none newer so far')
  expect(drawn).not.toContain('The last look for a new version failed')
})

test("a marketplace from a web address is never run through git, and says the mod can't read it", async ($, on) => {
  const { ran } = marketplace(on, { source: { source: 'url', url: 'https://example.com/marketplace.json' } })
  await startedWith($, on, SAVE(), 0)
  await run($, 'installed ' + ROOT)
  expect(await run($, 'update')).toBe(UNKNOWN_HINT)
  expect(ran.filter((argv) => argv[0] === 'git')).toEqual([])
})

test("a marketplace from a file is read from its folder, as a folder's is", async ($, on) => {
  const { ran } = marketplace(on, { folder: true, source: { source: 'file', path: CLONE + '\\.claude-plugin\\marketplace.json' } })
  await startedWith($, on, SAVE(), 0)
  await run($, 'installed ' + ROOT)
  expect(await run($, 'update')).toContain('9.0.0 is installed!')
  expect(ran.filter((argv) => argv[0] === 'git')).toEqual([])
})

test("a project's install whose folder is gone says so, and runs nothing", async ($, on) => {
  const { ran } = marketplace(on, { entries: [{ scope: 'project', installPath: ROOT, projectPath: 'C:\\gone' }], gone: ['C:\\gone'] })
  await startedWith($, on, SAVE(), 0)
  await run($, 'installed ' + ROOT)
  const reply = await run($, 'update')
  expect(reply).toContain("The project folder this install of PokéClaude Mod is for, C:\\gone, isn't there any more")
  expect(reply).not.toContain("Claude Code's command isn't on this computer")
  expect(ran.filter((argv) => argv[0] !== 'git')).toEqual([])
})

test('an update another session began a moment ago is waited for, not run twice', async ($, on) => {
  const { ran } = marketplace(on)
  await startedWith($, on, { ...SAVE(), updateInstallClaim: { by: 'another', at: -30 * 1000 } }, 0)
  await run($, 'installed ' + ROOT)
  expect(await run($, 'update')).toBe('PokéClaude Mod is updating in another session already, and says so there once it is done.')
  expect(ran).toEqual([])
})

test('an update another session began long ago, and never ended, no longer holds this one back', async ($, on) => {
  const { ran } = marketplace(on)
  const saved: Record<string, any> = { ...SAVE(), updateInstallClaim: { by: 'another', at: -20 * 60 * 1000 } }
  await startedWith($, on, saved, 0)
  await run($, 'installed ' + ROOT)
  expect(await run($, 'update')).toContain('9.0.0 is installed!')
  expect(saved.updateInstallClaim ?? null).toBeNull()
})

test("an update that failed while another way installed the version is told as installed, by Claude Code's record", async ($, on) => {
  marketplace(on, { installedAnyway: true, answers: (args) => (args[1] === 'update' ? { exitCode: 1, stdout: '', stderr: 'Failed to update plugin: something raced\n' } : null) })
  await startedWith($, on, SAVE(), 0)
  await run($, 'installed ' + ROOT)
  expect(await run($, 'update')).toBe('PokéClaude Mod 9.0.0 is installed! It comes with the next start of Claude Code, or /reload-plugins brings it now.')
})

test("Claude Code's reason is read from its JSON result, not a stray warning before it", async ($, on) => {
  marketplace(on, { answers: (args) => (args[1] === 'update' ? { exitCode: 1, stdout: JSON.stringify({ command: 'update', outcome: 'failed', message: 'Plugin "pokeclaude-mod" not found', failureCode: 'not_found' }) + '\n', stderr: '(node:4242) Warning: some deprecation\n✘ Failed to update plugin "pokeclaude-mod@local-mods": Plugin "pokeclaude-mod" not found\n' } : null) })
  await startedWith($, on, SAVE(), 0)
  await run($, 'installed ' + ROOT)
  expect(await run($, 'update')).toContain('Couldn\'t update from here (Plugin "pokeclaude-mod" not found).')
})

test('a marketplace asking for a command to install is left to Claude Code to show the player, never accepted unseen', async ($, on) => {
  const { ran } = marketplace(on, { answers: (args) => (args[1] === 'update' ? { exitCode: 1, stdout: JSON.stringify({ command: 'update', outcome: 'failed', message: 'The marketplace declares a command to run', shownCommand: { command: 'sh install.sh', sha256: 'abc' } }) + '\n', stderr: '' } : null) })
  const saved: Record<string, any> = SAVE()
  const { clock } = await startedWith($, on, saved, 0)
  await run($, 'installed ' + ROOT)
  const reply = await run($, 'update')
  expect(reply).toContain('The marketplace asks for a command to be run to install this version, which Claude Code shows you first')
  expect(ran.some((argv) => argv.includes('-y') || argv.includes('--yes') || argv.includes('--accept-command'))).toBe(false)
  await clock.advance(2000)
  const view = await mount($, 'pokemon', 'Pokémon')
  await clock.advance(2000)
  expect(JSON.stringify(await view.drawn())).not.toContain('✨ Try again')
})

test('git never asks for an SSH passphrase or a host key, unless the player set their own SSH command', async ($, on) => {
  const { ran, inits } = marketplace(on)
  await startedWith($, on, SAVE(), 0)
  await run($, 'installed ' + ROOT)
  await run($, 'update check')
  const fetch = ran.findIndex((argv) => argv.includes('fetch'))
  expect(inits[fetch].env.GIT_SSH_COMMAND).toBe('ssh -o BatchMode=yes')
})

test("a player's own OpenSSH command is kept for git, never asking either", async ($, on) => {
  const { ran, inits } = marketplace(on)
  await startedWith($, on, SAVE(), 0, { GIT_SSH_COMMAND: 'ssh -i ~/.ssh/work' })
  await run($, 'installed ' + ROOT)
  await run($, 'update check')
  const fetch = ran.findIndex((argv) => argv.includes('fetch'))
  expect(inits[fetch].env.GIT_SSH_COMMAND).toBe('ssh -i ~/.ssh/work -o BatchMode=yes')
})

test("a player's own SSH program other than OpenSSH is left as it is", async ($, on) => {
  const { ran, inits } = marketplace(on)
  await startedWith($, on, SAVE(), 0, { GIT_SSH_COMMAND: 'plink -batch' })
  await run($, 'installed ' + ROOT)
  await run($, 'update check')
  const fetch = ran.findIndex((argv) => argv.includes('fetch'))
  expect(inits[fetch].env.GIT_SSH_COMMAND).toBeUndefined()
})

test('no git on the computer is told as such, with what mends it', async ($, on) => {
  marketplace(on, { gitMissing: true })
  await startedWith($, on, SAVE(), 0)
  await run($, 'installed ' + ROOT)
  expect(await run($, 'update')).toContain("git isn't on this computer")
})

test("a certificate git can't trust is told as such, not as being offline", async ($, on) => {
  marketplace(on, { gitFails: "fatal: unable to access 'https://github.com/trainer/pokeclaude-mod.git/': SSL certificate problem: unable to get local issuer certificate" })
  await startedWith($, on, SAVE(), 0)
  await run($, 'installed ' + ROOT)
  const reply = await run($, 'update')
  expect(reply).toContain("git couldn't trust GitHub's certificate")
  expect(reply).not.toContain("once you're online")
})

test("an install the player's organization manages is left to it: no look, no update, and Settings says so", { timeoutMs: 120000 }, async ($, on) => {
  const { ran } = marketplace(on, { entries: [{ scope: 'managed', installPath: ROOT }] })
  const saved: Record<string, any> = SAVE()
  const { clock } = await startedWith($, on, saved, 0)
  await run($, 'installed ' + ROOT)
  expect(await run($, 'update')).toBe('Your organization installs PokéClaude Mod for you, and updates it.')
  await clock.advance(START_WAIT_MS)
  expect(ran).toEqual([])
  expect(await settingsOf($)).toContain('Your organization installs PokéClaude Mod for you, and updates it.')
})

// The second audit of 0.97.5: what a project folder could plant, two sessions at once, and odd ends

const CLAUDE_PATH = 'C:\\Users\\ash\\AppData\\Local\\Microsoft\\WinGet\\Links'
// A Windows computer for claudeCommand alone, its runs kept with their options: `claude` on the
// PATH answering as given, the desktop app's claude.exe under each package folder given
function windows({ onPath = { exitCode: 0, stdout: '', stderr: '' } as any, packages = [] as string[], env = {} as Record<string, string> } = {}) {
  const ran: string[][] = []
  const inits: any[] = []
  const local = 'C:/Users/ash/AppData/Local'
  const listed: Record<string, string[]> = { [local + '/Packages']: packages }
  for (const pkg of packages) {
    const app = local + '/Packages/' + pkg + '/LocalCache/Local/Claude-Data'
    listed[app] = ['claude_app']
    listed[app + '/claude_app/claude-code'] = ['2.1.325']
    listed[app + '/claude_app/claude-code/2.1.325'] = ['build1']
  }
  const exes = packages.map((pkg) => local + '/Packages/' + pkg + '/LocalCache/Local/Claude-Data/claude_app/claude-code/2.1.325/build1/claude.exe')
  const $ = {
    env: { get: async (name: string) => ({ OS: 'Windows_NT', LOCALAPPDATA: 'C:\\Users\\ash\\AppData\\Local', PATH: CLAUDE_PATH, ...env })[name] },
    fs: {
      list: async (path: string) => (listed[slashed(path)] ?? []).map((name) => ({ name, kind: 'dir' })),
      exists: async (path: string) => exes.includes(slashed(path)),
    },
    session: { version: async () => ({ version: '2.1.325' }) },
    clock: { now: async () => 0, sleep: async () => {} },
    process: {
      run: async (argv: string[], init: any = {}) => {
        ran.push(argv)
        inits.push(init)
        return argv.includes('claude') ? onPath : { exitCode: 0, stdout: 'ok', stderr: '' }
      },
    },
  }
  return { $, ran, inits }
}

test("on Windows, cmd never runs a claude planted in the folder it runs in, nor a cmd planted there", async () => {
  const { $, ran, inits } = windows({ env: { ComSpec: 'C:\\Windows\\system32\\cmd.exe' } })
  await claudeCommand($, ['plugin', 'update', 'pokeclaude-mod@local-mods'], 'C:\\work')
  expect(ran[0].slice(0, 5)).toEqual(['C:\\Windows\\system32\\cmd.exe', '/d', '/s', '/c', 'claude'])
  expect(inits[0].env.NoDefaultCurrentDirectoryInExePath).toBe('1')
})

test('on Windows, a name with a character cmd takes as a command of its own is never run, and says so', async () => {
  const { $, ran } = windows()
  const refused = await claudeCommand($, ['plugin', 'update', 'mod@market&calc'])
  expect(ran).toEqual([])
  expect(failureOf(refused)).toBe('unsafe')
})

test("only the Claude app's own Store package is taken for the desktop app's Claude Code, not any app with claude in its name", async () => {
  const missing = { exitCode: 9009, stdout: '', stderr: "'claude' is not recognized\r\n" }
  const { $, ran } = windows({ onPath: missing, packages: ['ClaudeHelperTool_1abcdefg', 'Claude_pzs8sxrjxfjjc'] })
  await claudeCommand($, ['--version'])
  expect(ran.at(-1)?.[0]).toContain('\\Packages\\Claude_pzs8sxrjxfjjc\\')
  const other = windows({ onPath: missing, packages: ['ClaudeHelperTool_1abcdefg'] })
  await claudeCommand(other.$, ['--version'])
  expect(other.ran).toHaveLength(1)
})

test('what git and Claude Code say is told by its kind: a lock another git holds, an unknown host key, an old claude', () => {
  expect(failureOf({ exitCode: 1, stderr: "error: cannot lock ref 'refs/remotes/origin/main': is at 1234 but expected 5678" })).toBe('locked')
  expect(failureOf({ exitCode: 128, stderr: 'Host key verification failed.\nfatal: Could not read from remote repository.' })).toBe('hostkey')
  expect(failureOf({ exitCode: 1, stderr: "error: unknown option '--json'" })).toBe('broken')
})

test('an install found by no folder of its own, of several, is the one for the session\'s project, else the user\'s, its scope given to Claude Code', async ($, on) => {
  const other = HOME + '\\plugins\\cache\\local-mods\\pokeclaude-mod\\0.87.0'
  const { ran } = marketplace(on, { entries: [{ scope: 'project', installPath: other, projectPath: '/elsewhere' }, { scope: 'user', installPath: other }] })
  await startedWith($, on, SAVE(), 0)
  await run($, 'installed ' + ROOT)
  expect(await run($, 'update')).toContain('9.0.0 is installed!')
  expect(ran.filter((argv) => argv.includes('pokeclaude-mod@local-mods')).map((argv) => argv.slice(-3).join(' '))).toEqual(['--scope user --json'])
})

test('a daily look another session claimed a moment ago is left to it, so two never fetch in one clone', { timeoutMs: 120000 }, async ($, on) => {
  const { ran } = marketplace(on)
  const saved: Record<string, any> = SAVE()
  const { clock } = await startedWith($, on, saved, 0)
  await run($, 'installed ' + ROOT)
  await clock.advance(4 * 60 * 1000)
  saved.updateCheckClaim = { by: 'another', at: 4 * 60 * 1000 }
  await clock.advance(2 * 60 * 1000 + 5000)
  expect(ran.filter((argv) => argv[0] === 'git')).toEqual([])
})

test("a look that failed after another session's look found today's version leaves that look as it was", async ($, on) => {
  marketplace(on, { gitFails: "fatal: unable to access 'https://github.com/trainer/pokeclaude-mod.git/': Could not resolve host: github.com" })
  const saved: Record<string, any> = { ...SAVE(), updateCheck: { day: dayKey(0), latest: '9.0.0' } }
  await startedWith($, on, saved, 0)
  await run($, 'installed ' + ROOT)
  expect(await run($, 'update check')).toContain("Couldn't look for a new version")
  expect(saved.updateCheck).toEqual({ day: dayKey(0), latest: '9.0.0' })
})

test('a failed look or one begun that the clock now has in the future, as after a time zone change, is due again', { timeoutMs: 120000 }, async ($, on) => {
  const { ran } = marketplace(on)
  const saved: Record<string, any> = { ...SAVE(), updateCheck: { day: dayKey(0), latest: null, failed: 'offline', at: 2 * 60 * 60 * 1000 } }
  const { clock } = await startedWith($, on, saved, 0)
  await run($, 'installed ' + ROOT)
  await clock.advance(START_WAIT_MS)
  expect(ran.some((argv) => argv.includes('fetch'))).toBe(true)
})

test("Check now waits for an update another session is running, so the two don't meet in the clone", async ($, on) => {
  const { ran } = marketplace(on)
  await startedWith($, on, { ...SAVE(), updateInstallClaim: { by: 'another', at: -30 * 1000 } }, 0)
  await run($, 'installed ' + ROOT)
  expect(await run($, 'update check')).toBe('PokéClaude Mod is updating in another session already, and says so there once it is done.')
  expect(ran).toEqual([])
})

test("an update leaves another session's hold on updating as it is, taking back only its own", async ($, on) => {
  const saved: Record<string, any> = SAVE()
  marketplace(on, { answers: (args) => {
    if (args[1] === 'update') saved.updateInstallClaim = { by: 'another', at: 0 }
    return null
  } })
  await startedWith($, on, saved, 0)
  await run($, 'installed ' + ROOT)
  expect(await run($, 'update')).toContain('9.0.0 is installed!')
  expect(saved.updateInstallClaim?.by).toBe('another')
})

test("a project on a network share, whose folder can't be asked after, is updated, not told it's gone", async ($, on) => {
  const share = '\\\\server\\share\\work'
  const { ran } = marketplace(on, { entries: [{ scope: 'project', installPath: ROOT, projectPath: share }], unaskable: [share] })
  await startedWith($, on, SAVE(), 0)
  await run($, 'installed ' + ROOT)
  expect(await run($, 'update')).toContain('9.0.0 is installed!')
  expect(ran.filter((argv) => argv.includes('pokeclaude-mod@local-mods')).map((argv) => argv.slice(-3).join(' '))).toEqual(['--scope project --json'])
})

test("only a certificate git can't trust is told as one: a handshake cut short or a revocation list out of reach is being offline, tried again", () => {
  expect(failureOf({ exitCode: 128, stderr: "fatal: unable to access 'https://github.com/x/y.git/': schannel: next InitializeSecurityContext failed: SEC_E_UNTRUSTED_ROOT (0x80090325) - The certificate chain was issued by an authority that is not trusted." })).toBe('cert')
  expect(failureOf({ exitCode: 128, stderr: "fatal: unable to access 'https://github.com/x/y.git/': schannel: failed to receive handshake, SSL/TLS connection failed" })).toBe('offline')
  expect(failureOf({ exitCode: 128, stderr: "fatal: unable to access 'https://github.com/x/y.git/': schannel: next InitializeSecurityContext failed: CRYPT_E_NO_REVOCATION_CHECK (0x80092012) - The revocation function was unable to check revocation for the certificate." })).toBe('offline')
})

test('a name cmd would take as a command of its own is never offered again, as it would fail the same', async ($, on) => {
  const unsafe = { exitCode: 1, stdout: '', stderr: 'refused: a name with a character cmd takes as a command of its own\n' }
  marketplace(on, { answers: (args) => (args[1] === 'marketplace' ? unsafe : null) })
  const saved: Record<string, any> = SAVE()
  const { clock } = await startedWith($, on, saved, 0)
  await run($, 'installed ' + ROOT)
  const reply = await run($, 'update')
  expect(reply).toContain("PokéClaude Mod doesn't run it")
  expect(reply).not.toContain('/pokemon update tries again')
  await clock.advance(2000)
  expect(oakSaid(saved).find((text) => text.startsWith("PokéClaude Mod 9.0.0 couldn't be installed."))).not.toContain('Try again')
  const view = await mount($, 'pokemon', 'Pokémon')
  await clock.advance(2000)
  expect(JSON.stringify(await view.drawn())).not.toContain('✨ Try again')
})

test('a press just as an update gives back its hold waits for it, so the hold it takes is never the one given back', async () => {
  // The session's store, its hold on updating read as the update gives it back answered once the
  // gate opens, and no marketplace to read, so the update ends at its look
  const saved = new Map<string, any>()
  let looked = false
  let gated = false
  let reading = () => {}
  const read = new Promise<void>((resolve) => (reading = resolve))
  let open = () => {}
  const gate = new Promise<void>((resolve) => (open = resolve))
  const $ = {
    session: { id: async () => 'here' },
    env: { get: async () => undefined },
    fs: { read: async () => Promise.reject(new Error('ENOENT')), exists: async () => false, list: async () => [] },
    store: {
      get: async (key: string) => {
        if (key === 'updateInstallClaim' && looked && !gated) {
          gated = true
          reading()
          await gate
        }
        return structuredClone(saved.get(key))
      },
      set: async (key: string, value: unknown) => {
        if (key === 'updateCheck') looked = true
        saved.set(key, value)
      },
      delete: async (key: string) => {
        saved.delete(key)
      },
    },
  }
  S.update = { ...S.update, install: { marketplace: 'local-mods', plugin: 'pokeclaude-mod', scope: 'user' }, own: '0.88.0', busy: false, checking: false }
  const first = updateCommand($)
  await read
  const second = await updateCommand($)
  open()
  await first
  expect(second.text).toBe('PokéClaude Mod is updating already, and says so once it is done.')
})
test('a second Check now pressed while the first looks waits for it', async ($, on) => {
  const { ran } = marketplace(on)
  await startedWith($, on, SAVE(), 0)
  await run($, 'installed ' + ROOT)
  const [first, second] = await Promise.all([run($, 'update check'), run($, 'update check')])
  expect([first, second]).toContain('Looking for a new version already…')
  expect(ran.filter((argv) => argv.includes('fetch'))).toHaveLength(1)
})

test("another session's hold on updating that the clock now has in the future, as after a time zone change, holds nothing back", async ($, on) => {
  marketplace(on)
  await startedWith($, on, { ...SAVE(), updateInstallClaim: { by: 'another', at: 2 * 60 * 60 * 1000 } }, 0)
  await run($, 'installed ' + ROOT)
  expect(await run($, 'update')).toContain('9.0.0 is installed!')
})
