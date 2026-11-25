// Claude Code's own plugin system, as the mod's updates need it: where an install from a
// marketplace sits, Claude Code's record of it, the marketplace it came from and whether that
// updates by itself, the newest version the marketplace has, and Claude Code's command run.

import { manifestVersion } from '../backups.js'
import { compareVersions } from '../news.js'
import { firstLine, isWindows } from './host.js'

const slashed = (path) => path.replaceAll('\\', '/')
const samePath = (a, b) => slashed(a).replace(/\/$/, '').toLowerCase() === slashed(b).replace(/\/$/, '').toLowerCase()
async function readJson($, path) {
  return JSON.parse(await $.fs.read(path))
}

// Where an install from a marketplace sits: <claude dir>/plugins/cache/<marketplace>/<plugin>/<version>
const CACHED = /^(.*)[\\/]plugins[\\/]cache[\\/]([^\\/]+)[\\/]([^\\/]+)[\\/][^\\/]+[\\/]?$/
export function installOf(root) {
  const found = CACHED.exec(root)
  return found ? { home: slashed(found[1]), marketplace: found[2], plugin: found[3] } : null
}

// Claude Code's record of the install (plugins/installed_plugins.json): its scope, the project a
// project's or a local install is for, and the version installed, which an update moves on for
// the next start. Found by its scope once known, else by its folder, else the plugin's one entry.
export async function installRecord($, install) {
  const record = await readJson($, install.home + '/plugins/installed_plugins.json')
  const entries = record?.plugins?.[install.plugin + '@' + install.marketplace]
  if (!Array.isArray(entries)) return null
  if (install.scope) return entries.find((e) => e?.scope === install.scope && (e.projectPath ?? null) === install.projectPath) ?? null
  return entries.find((e) => typeof e?.installPath === 'string' && samePath(e.installPath, install.root)) ?? (entries.length === 1 ? entries[0] : null)
}

// The marketplace an install came from, as Claude Code keeps it: where its copy is, whether it
// is a folder or a git clone, and its own word on updating by itself
async function marketplaceOf($, install) {
  const known = await readJson($, install.home + '/plugins/known_marketplaces.json')
  const entry = known?.[install.marketplace]
  if (typeof entry?.installLocation !== 'string') return null
  return { dir: slashed(entry.installLocation), folder: entry.source?.source === 'directory', autoUpdate: entry.autoUpdate }
}

// Whether Claude Code updates the marketplace by itself, as it decides: its updates turned off by
// the environment, then the settings' word on the marketplace, then its own record
const envOn = (value) => Boolean(value) && value !== '0' && value !== 'false'
export async function updatesByItself($, install) {
  const unread = () => undefined
  const off =
    envOn(await $.env.get('DISABLE_AUTOUPDATER').catch(unread)) ||
    envOn(await $.env.get('DISABLE_UPDATES').catch(unread)) ||
    envOn(await $.env.get('CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC').catch(unread))
  if (off && !envOn(await $.env.get('FORCE_AUTOUPDATE_PLUGINS').catch(unread))) return false
  const said = (await $.settings.read().catch(() => null))?.extraKnownMarketplaces?.[install.marketplace]?.autoUpdate
  if (typeof said === 'boolean') return said
  return (await marketplaceOf($, install).catch(() => null))?.autoUpdate === true
}

// A git clone's files as its remote has them now, fetched with the player's own git credentials
// and never a prompt or a helper asking for them, git kept to the clone's own folder. The fetch
// moves the clone's FETCH_HEAD and origin ref, its checkout left as it is. A clone pinned to a tag
// or a commit, on no branch, stays where it is, so it has none newer to give: null.
const GIT_QUIET = { GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never', GIT_ASKPASS: '', SSH_ASKPASS: '' }
const GIT_WAIT_MS = 60000
async function fetchedFiles($, dir) {
  const env = { ...GIT_QUIET, GIT_CEILING_DIRECTORIES: dir.replace(/\/[^/]+\/?$/, '') }
  const git = async (...args) => {
    const run = await $.process.run(['git', '-C', dir, ...args], { env, timeoutMs: GIT_WAIT_MS })
    if (run.exitCode !== 0) throw new Error(firstLine(run) || 'git ' + args[0] + ' failed')
    return run.stdout
  }
  // symbolic-ref --quiet answers 1, and nothing else, for a clone on no branch
  const head = await $.process.run(['git', '-C', dir, 'symbolic-ref', '--quiet', '--short', 'HEAD'], { env, timeoutMs: GIT_WAIT_MS })
  if (head.exitCode === 1) return null
  if (head.exitCode !== 0) throw new Error(firstLine(head) || 'git symbolic-ref failed')
  const branch = head.stdout.trim()
  if (!branch) return null
  await git('fetch', '--quiet', 'origin', branch)
  return (path) => git('show', 'FETCH_HEAD:' + path)
}

// Where a plugin listed in a marketplace keeps its plugin.json: its source within the
// marketplace, a bare name under the listing's pluginRoot. Null for a plugin kept elsewhere.
function manifestPath(listing, plugin) {
  const source = listing?.plugins?.find((p) => p?.name === plugin)?.source
  if (typeof source !== 'string') return null
  const root = source.startsWith('.') ? '' : (listing.metadata?.pluginRoot ?? '')
  return [root, source, '.claude-plugin/plugin.json']
    .map((part) => String(part).replace(/^\.(\/|$)/, '').replace(/\/$/, ''))
    .filter(Boolean)
    .join('/')
}

// The newest version the marketplace has of the plugin: its listing and plugin.json, read from
// the folder a folder's marketplace is, or as a clone's remote has them now
export async function marketplaceVersion($, install) {
  const market = await marketplaceOf($, install)
  if (!market) return null
  const read = market.folder ? (path) => $.fs.read(market.dir + '/' + path) : await fetchedFiles($, market.dir)
  if (!read) return null
  const path = manifestPath(JSON.parse(await read('.claude-plugin/marketplace.json')), install.plugin)
  return path ? manifestVersion(await read(path)) : null
}

// Claude Code on Windows, for a computer with no `claude` a terminal finds: the desktop app's own,
// <LOCALAPPDATA>/Claude-Data/<app>/claude-code/<version>/<build>/claude.exe, or, the Microsoft
// Store's app keeping its files apart, the same under <LOCALAPPDATA>/Packages/<Claude…>/LocalCache/
// Local, the version running first, else the newest; else the one its own installer put in
// ~/.local/bin, else npm's claude.cmd
async function dirsIn($, path) {
  return (await $.fs.list(path).catch(() => [])).filter((e) => e.kind === 'dir').map((e) => path + '/' + e.name)
}
function exists($, path) {
  return $.fs.exists(path).catch(() => false)
}
async function desktopClaude($) {
  const base = await $.env.get('LOCALAPPDATA').catch(() => undefined)
  const stores = base ? (await dirsIn($, slashed(base) + '/Packages')).filter((dir) => /claude/i.test(dir.split('/').at(-1))) : []
  const roots = base ? [slashed(base), ...stores.map((store) => store + '/LocalCache/Local')] : []
  const apps = (await Promise.all(roots.map((root) => dirsIn($, root + '/Claude-Data')))).flat()
  const versions = (await Promise.all(apps.map((app) => dirsIn($, app + '/claude-code')))).flat()
  const builds = (await Promise.all(versions.map((version) => dirsIn($, version)))).flat()
  const exes = (await Promise.all(builds.map(async (build) => ((await exists($, build + '/claude.exe')) ? build + '/claude.exe' : null)))).filter(Boolean)
  const running = (await $.session.version().catch(() => null))?.version
  const versionOf = (exe) => exe.split('/').at(-3)
  const ranked = exes.sort((a, b) => (versionOf(b) === running) - (versionOf(a) === running) || compareVersions(versionOf(b), versionOf(a)))
  if (ranked[0]) return ranked[0].replaceAll('/', '\\')
  const home = await $.env.get('USERPROFILE').catch(() => undefined)
  if (home && (await exists($, slashed(home) + '/.local/bin/claude.exe'))) return slashed(home).replaceAll('/', '\\') + '\\.local\\bin\\claude.exe'
  const roaming = await $.env.get('APPDATA').catch(() => undefined)
  if (roaming && (await exists($, slashed(roaming) + '/npm/claude.cmd'))) return slashed(roaming).replaceAll('/', '\\') + '\\npm\\claude.cmd'
  return null
}

// Claude Code on macOS and Linux, for a session started with a PATH that misses it, as an app
// opened from the Dock or a menu is: where the player's own shell finds `claude`, asked as a
// terminal opens it, so its profile and rc files set the PATH, in words any shell, fish too,
// understands; else the first of the places its installers put it. A shell that doesn't
// answer in SHELL_WAIT_MS, or can't start, finds none.
const INSTALLED = ['~/.local/bin/claude', '~/.claude/local/claude', '/opt/homebrew/bin/claude', '/usr/local/bin/claude']
const SHELL_WAIT_MS = 15000
// Where the shell finds claude, and its PATH, as `env` prints it in any shell, so a claude npm
// installed, a script starting node through env, finds node too
async function shellClaude($) {
  const shell = (await $.env.get('SHELL').catch(() => undefined)) || '/bin/sh'
  const found = await $.process.run([shell, '-ilc', 'command -v claude; env'], { timeoutMs: SHELL_WAIT_MS }).catch(() => null)
  if (found?.exitCode !== 0) return { path: null, PATH: null }
  const lines = (found.stdout ?? '').split(/\r?\n/).map((line) => line.trim())
  // A path, or an alias to one, as the old local installer made it: alias claude='~/.claude/local/claude'
  const alias = lines.map((line) => /^alias claude=['"]?([^'" ]+)/.exec(line)?.[1]).find(Boolean)
  const home = (await $.env.get('HOME').catch(() => undefined)) ?? ''
  const path = lines.find((line) => line.startsWith('/') && /\/claude$/.test(line)) ?? (alias ? alias.replace(/^~/, home) : null)
  const PATH = lines.find((line) => line.startsWith('PATH='))?.slice('PATH='.length) || null
  return { path, PATH }
}
async function installedClaude($) {
  const home = await $.env.get('HOME').catch(() => undefined)
  const paths = INSTALLED.filter((path) => home || !path.startsWith('~')).map((path) => path.replace(/^~/, home))
  for (const path of paths) if (await $.fs.exists(path).catch(() => false)) return path
  return null
}

// What kept a command, or git under it, from working, as its words and exit code tell: 'missing'
// (no such command; cmd's 9009, a shell's 127), 'broken' (one that doesn't start, as an update of it left half
// done leaves it), 'locked' (Windows holding a folder it moves for a moment, as an antivirus
// scanning it does), 'auth' (GitHub not letting git in), 'offline', 'slow' (stopped at its time
// limit), or null for anything else. Windows' own words come in its language, Polish among them.
const CMD_NOT_FOUND = [9009, 127]
const FAILURES = [
  ['missing', /'claude' is not recognized|claude: (command )?not found|command not found: claude|spawn claude enoent/],
  ['broken', /native binary|not compatible with the version of windows|not a valid win32|nie jest zgodna z wersją|nie jest prawidłową aplikacją/],
  ['locked', /failed to move|ebusy|resource busy|being used by another process/],
  ['auth', /authentication failed|could not read (username|password)|repository not found|permission denied \(publickey\)|terminal prompts disabled|returned error: 40[13]/],
  ['offline', /could not resolve host|unable to access|failed to connect|connection (timed out|refused|reset)|network is unreachable/],
  ['slow', /timed out|timeout/],
]
export function failureOf(run) {
  if (CMD_NOT_FOUND.includes(run.exitCode)) return 'missing'
  const words = ((run.stderr ?? '') + '\n' + (run.stdout ?? '')).toLowerCase()
  return FAILURES.find(([, said]) => said.test(words))?.[0] ?? null
}

// Claude Code's own command, run as a terminal would: through cmd on Windows, where `claude` is a
// .cmd, in the given folder, as a project's install needs. One there that can't be found or
// doesn't start gives way, on Windows, to the desktop app's own Claude Code, and elsewhere to
// the one the player's shell finds, then to one where its installers put it. A folder Windows held
// for a moment gets one more try, a few seconds on, when the run failed fast, as a held folder
// fails, so a long run is never waited through twice.
const CLAUDE_WAIT_MS = 3 * 60 * 1000
const LOCKED_RETRY_MS = 3000
const LOCKED_FAST_MS = 30 * 1000
export async function claudeCommand($, args, cwd) {
  const started = await $.clock.now()
  const once = await claudeOnce($, args, cwd)
  const fast = (await $.clock.now()) - started < LOCKED_FAST_MS
  if (once.exitCode === 0 || failureOf(once) !== 'locked' || !fast) return once
  await $.clock.sleep(LOCKED_RETRY_MS)
  return claudeOnce($, args, cwd)
}
async function claudeOnce($, args, cwd) {
  const windows = await isWindows($)
  const run = (argv, env = null) =>
    $.process.run(argv, { timeoutMs: CLAUDE_WAIT_MS, ...(cwd ? { cwd } : {}), ...(env ? { env } : {}) }).catch((err) => ({ exitCode: -1, stdout: '', stderr: err?.message ?? String(err) }))
  const started = await $.clock.now()
  const onPath = await run([...(windows ? ['cmd', '/d', '/s', '/c'] : []), 'claude', ...args])
  // A run that took most of its time limit was stopped, whatever its words, and runs no second time
  const quick = (await $.clock.now()) - started < CLAUDE_WAIT_MS * 0.9
  if (!cannotRun(onPath, quick)) return onPath
  if (windows) {
    const desktop = await desktopClaude($)
    // npm's is a .cmd, which runs through cmd as the one on the PATH does, its path kept in its
    // quotes, as /s would strip them from one with a space
    return desktop ? run([...(desktop.endsWith('.cmd') ? ['cmd', '/d', '/c'] : []), desktop, ...args]) : onPath
  }
  const shell = await shellClaude($)
  const found = shell.path ?? (await installedClaude($))
  return found ? run([found, ...args], shell.PATH ? { PATH: shell.PATH } : null) : onPath
}
// Missing or broken, or one that couldn't start at all for a reason no kind names, as a spawn
// refused in the engine's own words is
const cannotRun = (run, quick = true) => run.exitCode !== 0 && (['missing', 'broken'].includes(failureOf(run)) || (quick && run.exitCode === -1 && failureOf(run) === null))
