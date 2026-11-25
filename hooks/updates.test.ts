import { test, expect } from '../tests/kit.ts'
import { oakSaid, run, startedWith, toastsOf } from '../tests/helpers.ts'
import { mount } from '../tests/desktop.ts'
import { dayKey } from './journal.js'
import { claudeCommand, installOf } from './play/claudecode.js'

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
// to the newest, unless it skips it or fails, or there's no `claude` on the PATH.
function marketplace(on, { newest = '9.0.0', folder = false, autoUpdate = false, recorded = '0.88.0', recordedAt = ROOT, claudeFails = false, skips = false, noClaude = false, brokenClaude = false, gitFails = '', locked = 0, lockedInstall = 0, failsWith = '', claudeAt = DESKTOP_CLAUDE } = {}) {
  let lockedLeft = locked
  let lockedInstallLeft = lockedInstall
  const ran: string[][] = []
  const record = (version: string, at = recordedAt) => JSON.stringify({ version: 2, plugins: { 'pokeclaude-mod@local-mods': [{ scope: 'user', installPath: at, version }] } })
  const files: Record<string, string> = {
    [slashed(HOME) + '/plugins/known_marketplaces.json']: JSON.stringify({
      'local-mods': { source: folder ? { source: 'directory', path: CLONE } : { source: 'github', repo: 'trainer/pokeclaude-mod' }, installLocation: CLONE, ...(autoUpdate ? { autoUpdate: true } : {}) },
    }),
    [RECORDS]: record(recorded),
    [slashed(ROOT) + '/.claude-plugin/plugin.json']: JSON.stringify({ name: 'pokeclaude-mod', version: '0.88.0' }),
    [slashed(CLONE) + '/.claude-plugin/marketplace.json']: LISTING,
    ...(folder ? { [slashed(CLONE) + '/.claude-plugin/plugin.json']: JSON.stringify({ name: 'pokeclaude-mod', version: newest }) } : {}),
  }
  // The desktop app's Claude Code where claudeAt has it, the Store's under its package
  const app = claudeAt === STORE_CLAUDE ? slashed(STORE) : claudeAt === DESKTOP_CLAUDE ? slashed(LOCAL) : null
  const dirs: Record<string, string[]> = {
    [slashed(LOCAL) + '/Packages']: ['Microsoft.WindowsTerminal_8wekyb3d8bbwe', 'Claude_pzs8sxrjxfjjc'],
    ...(app ? { [app + '/Claude-Data']: ['claude_app'], [app + '/Claude-Data/claude_app/claude-code']: ['2.1.325'], [app + '/Claude-Data/claude_app/claude-code/2.1.325']: ['build1'] } : {}),
  }
  on('fs.read', ($, e, next) => (slashed(e.path) in files ? { value: files[slashed(e.path)] } : next(e)))
  on('fs.list', ($, e, next) => (slashed(e.path) in dirs ? { value: dirs[slashed(e.path)].map((name) => ({ name, kind: 'dir', size: 0, mtimeMs: 0, isLink: false })) } : next(e)))
  on('fs.exists', ($, e, next) => (slashed(e.path) === slashed(claudeAt) ? { value: true } : next(e)))
  on('process.run', async ($, e) => {
    ran.push([...e.argv])
    const ok = (stdout = '') => ({ value: { exitCode: 0, stdout, stderr: '' } })
    if (e.argv[0] === 'git') {
      if (e.argv.includes('fetch') && gitFails) return { value: { exitCode: 128, stdout: '', stderr: gitFails + '\n' } }
      if (e.argv.includes('symbolic-ref')) return ok('main\n')
      if (e.argv.includes('FETCH_HEAD:.claude-plugin/marketplace.json')) return ok(LISTING)
      if (e.argv.includes('FETCH_HEAD:.claude-plugin/plugin.json')) return ok(JSON.stringify({ name: 'pokeclaude-mod', version: newest }))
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
    if (args[0] === 'plugin' && failsWith) return { value: { exitCode: 1, stdout: '', stderr: failsWith + '\n' } }
    if (args[0] === 'plugin' && claudeFails) return { value: { exitCode: 1, stdout: '', stderr: 'Plugin not found\nmore' } }
    if (args[0] === 'plugin' && args[1] === 'update' && skips) return ok('✔ Skipped — pokeclaude-mod stays at 0.88.0. Version ' + newest + ' needs a newer Claude Code\n')
    if (args[0] === 'plugin' && args[1] === 'update') files[RECORDS] = record(newest)
    return ok()
  })
  return { ran, files, record }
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
  expect(fetch).toEqual(['git', '-C', 'C:/Users/ash/.claude/plugins/marketplaces/local-mods', 'fetch', '--quiet', 'origin', 'main'])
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
  expect(claude).toEqual([['claude', 'plugin', 'marketplace', 'update', 'local-mods'], ['claude', 'plugin', 'update', 'pokeclaude-mod@local-mods', '--scope', 'user']])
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
  expect(ran.find((argv) => argv.includes('claude'))).toEqual(['cmd', '/d', '/s', '/c', 'claude', 'plugin', 'marketplace', 'update', 'local-mods'])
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
  expect(ran.some((argv) => argv.slice(-2).join(' ') === '--scope user')).toBe(true)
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
  expect(ran.filter((argv) => argv.slice(-4).join(' ') === 'update pokeclaude-mod@local-mods --scope user')).toHaveLength(2)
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
