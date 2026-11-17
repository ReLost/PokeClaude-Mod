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
  const branch = (await git('symbolic-ref', '--quiet', '--short', 'HEAD').catch(() => '')).trim()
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

// The desktop app's own Claude Code on Windows, for a computer with no `claude` a terminal finds:
// <LOCALAPPDATA>/Claude-Data/<app>/claude-code/<version>/<build>/claude.exe, the version running
// first, else the newest
async function dirsIn($, path) {
  return (await $.fs.list(path).catch(() => [])).filter((e) => e.kind === 'dir').map((e) => path + '/' + e.name)
}
async function desktopClaude($) {
  const base = await $.env.get('LOCALAPPDATA').catch(() => undefined)
  if (!base) return null
  const apps = await dirsIn($, slashed(base) + '/Claude-Data')
  const versions = (await Promise.all(apps.map((app) => dirsIn($, app + '/claude-code')))).flat()
  const builds = (await Promise.all(versions.map((version) => dirsIn($, version)))).flat()
  const exes = (await Promise.all(builds.map(async (build) => ((await $.fs.exists(build + '/claude.exe').catch(() => false)) ? build + '/claude.exe' : null)))).filter(Boolean)
  const running = (await $.session.version().catch(() => null))?.version
  const versionOf = (exe) => exe.split('/').at(-3)
  const ranked = exes.sort((a, b) => (versionOf(b) === running) - (versionOf(a) === running) || compareVersions(versionOf(b), versionOf(a)))
  return ranked[0]?.replaceAll('/', '\\') ?? null
}

// What kept a command, or git under it, from working, as its words and exit code tell: 'missing'
// (no such command; cmd's 9009), 'broken' (one that doesn't start, as an update of it left half
// done leaves it), 'locked' (Windows holding a folder it moves for a moment, as an antivirus
// scanning it does), 'auth' (GitHub not letting git in), 'offline', 'slow' (stopped at its time
// limit), or null for anything else. Windows' own words come in its language, Polish among them.
const CMD_NOT_FOUND = 9009
const FAILURES = [
  ['missing', /'claude' is not recognized|claude: (command )?not found|spawn claude enoent/],
  ['broken', /native binary|not compatible with the version of windows|not a valid win32|nie jest zgodna z wersją|nie jest prawidłową aplikacją/],
  ['locked', /failed to move|ebusy|resource busy|being used by another process/],
  ['auth', /authentication failed|could not read (username|password)|repository not found|permission denied \(publickey\)|terminal prompts disabled|returned error: 40[13]/],
  ['offline', /could not resolve host|unable to access|failed to connect|connection (timed out|refused|reset)|network is unreachable/],
  ['slow', /timed out|timeout/],
]
export function failureOf(run) {
  if (run.exitCode === CMD_NOT_FOUND) return 'missing'
  const words = ((run.stderr ?? '') + '\n' + (run.stdout ?? '')).toLowerCase()
  return FAILURES.find(([, said]) => said.test(words))?.[0] ?? null
}

// Claude Code's own command, run as a terminal would: through cmd on Windows, where `claude` is a
// .cmd, in the given folder, as a project's install needs. One there that can't be found or
// doesn't start gives way, on Windows, to the desktop app's own Claude Code. A folder Windows held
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
  const run = (argv) =>
    $.process.run(argv, { timeoutMs: CLAUDE_WAIT_MS, ...(cwd ? { cwd } : {}) }).catch((err) => ({ exitCode: -1, stdout: '', stderr: err?.message ?? String(err) }))
  const onPath = await run([...(windows ? ['cmd', '/d', '/s', '/c'] : []), 'claude', ...args])
  const cannotRun = onPath.exitCode !== 0 && ['missing', 'broken'].includes(failureOf(onPath))
  if (!windows || !cannotRun) return onPath
  const desktop = await desktopClaude($)
  return desktop ? run([desktop, ...args]) : onPath
}
