// The mod's updates, when it was installed from a marketplace: once a day a look at the newest
// version the marketplace has, Professor Oak telling of a newer one once, unless its
// marketplace updates by itself, and /pokemon update, or his button and the Settings tab's,
// installing it for the next start of Claude Code. Claude Code's own record of the install says
// what is installed, for every session alike. A mod run from its own folder, as while it is
// made, has no updates to look for. Claude Code's files and command are play/claudecode.js's.

import { modVersion } from '../backups.js'
import { TICK_MS } from '../constants.js'
import { compareVersions, isVersion } from '../news.js'
import { S } from '../state.js'
import { termWords } from '../surface.js'
import { t } from '../i18n.js'
import { claudeCommand, failureOf, installOf, installRecord, marketplaceVersion, reasonOf, updatesByItself } from './claudecode.js'
import { oakTellsAnew } from './guide.js'
import { tabsChanged } from './panes.js'
import { claimed, heldElsewhere, releaseClaim } from './saving.js'
import { toast } from './toasts.js'
import { dayKey } from '../dates.js'
import { SETTINGS_PANE_ID } from './paneids.js'
import { DEBUG_KEY, UPDATE_CHECK_CLAIM_KEY, UPDATE_CHECK_KEY, UPDATE_INSTALL_CLAIM_KEY, UPDATE_NOTES_KEY, UPDATE_TOLD_KEY } from '../storekeys.js'

// A version recorded as installed that is newer than the one running: waiting for the next start
const waitingVersion = (version) => (isVersion(version) && isVersion(S.update.own) && compareVersions(version, S.update.own) > 0 ? version : null)

// What the session knows of updates, as it starts: where the mod was installed from and how, its
// version, the newest found by the last look, today's failed look, a newer one installed for the
// next start, and whether its marketplace updates by itself. An update under way stays marked.
// The clock is read here, as the session's own isn't yet while it starts.
export async function knowUpdates($, root = $.plugin.root) {
  const found = installOf(root)
  const checked = await $.store.get(UPDATE_CHECK_KEY)
  const failed = todaysFailure(checked, await $.clock.now())
  S.update = { ...S.update, install: null, own: await modVersion($, root), latest: isVersion(checked?.latest) ? checked.latest : null, failed, autoUpdate: false, installed: null }
  if (!found) return
  const record = await installRecord($, { ...found, root, cwd: S.cwd }).catch(() => null)
  const install = { ...found, root, scope: record?.scope ?? null, projectPath: record?.projectPath ?? null }
  S.update = { ...S.update, install, installed: waitingVersion(record?.version), autoUpdate: await updatesByItself($, install) }
}

// An install the player's organization manages, which it updates: no look, no update from here
export const managedInstall = () => S.update.install?.scope === 'managed'
export const managedWords = () => t('Your organization installs PokéClaude Mod for you, and updates it.')

// Whether a version is newer than the one running and than one installed for the next start
export const newerVersion = (version) =>
  isVersion(version) && isVersion(S.update.own) && compareVersions(version, S.update.own) > 0 && !(S.update.installed && compareVersions(S.update.installed, version) >= 0)

// Whether a newer version waits to be installed, for Settings' Update button
export const updateWaiting = () => Boolean(S.update.install) && !managedInstall() && newerVersion(S.update.latest)
// Whether the pane marks it with (!), as Professor Oak would tell of it: not with his word on new
// versions turned off, nor while Claude Code updates the mod by itself
export const updateFlagged = () => S.updateNotes && !S.update.autoUpdate && updateWaiting()

// The newest version looked for now, kept as today's look for every session; a look that failed
// is kept so too, with what failed it and when, for Settings to say, and thrown on. Only today's
// failure is said: another day's tells nothing of now.
const FAILED = ['missing', 'broken', 'nogit', 'locked', 'hostkey', 'auth', 'cert', 'offline', 'slow', 'unknown', 'other']
const todaysFailure = (checked, now = S.nowMs) => (checked?.day === dayKey(now) && FAILED.includes(checked.failed) ? checked.failed : null)
// One look at a time in a session, whoever asks, the day's, Check now's, or an update's: a second
// waits on the one under way, so two never fetch in the same clone at once
let looking = null
function lookNow($) {
  looking ??= lookFresh($).finally(() => (looking = null))
  return looking
}
async function lookFresh($) {
  let latest
  try {
    latest = await marketplaceVersion($, S.update.install)
  } catch (err) {
    // Today's look another session ended well meanwhile stays as it is
    if (lookedWellToday(await $.store.get(UPDATE_CHECK_KEY))) throw err
    const failed = lookFailure(err)
    S.update = { ...S.update, failed }
    await $.store.set(UPDATE_CHECK_KEY, { day: dayKey(S.nowMs), latest: S.update.latest, failed, at: S.nowMs })
    tabsChanged([SETTINGS_PANE_ID])
    throw err
  }
  S.update = { ...S.update, latest, failed: null }
  await $.store.set(UPDATE_CHECK_KEY, { day: dayKey(S.nowMs), latest })
  tabsChanged([SETTINGS_PANE_ID])
  return latest
}

// The kind of a look's failure: its own, as a marketplace the mod can't read gives, else as its words tell
const lookFailure = (err) => err?.kind ?? failureOf({ stderr: err?.message ?? String(err) }) ?? 'other'
// A look of today's that ended well: neither failed nor still under way
const lookedWellToday = (checked) => checked?.day === dayKey(S.nowMs) && checked.failed == null && checked.started == null

// What the player can do about a failure, by its kind as failureOf tells it
export function failureHint(kind) {
  if (kind === 'missing') return t("Claude Code's command isn't on this computer, nor anywhere Claude Code is installed as a rule.")
  if (kind === 'unknown') return t("PokéClaude Mod can't read this marketplace's newest version, as one pinned to a tag or a commit, or kept other than as a git clone or a folder, has it; /plugin, then Marketplaces, updates it from there.")
  if (kind === 'nogit') return t("git isn't on this computer, and the marketplace is a git clone only git can look in; installing git mends it, and /plugin, then Marketplaces, updates the mod meanwhile.")
  if (kind === 'cert') return t("git couldn't trust GitHub's certificate, as happens behind a company's proxy or an antivirus that checks web traffic; git needs that certificate added, as git config --global http.sslCAInfo with its file does.")
  if (kind === 'command') return t('The marketplace asks for a command to be run to install this version, which Claude Code shows you first, in /plugin, then Marketplaces.')
  if (kind === 'unsafe') return t("The marketplace's or the mod's name has a character cmd would take as a command of its own, so PokéClaude Mod doesn't run it; /plugin, then Marketplaces, updates it.")
  if (kind === 'hostkey') return t("SSH doesn't know GitHub's host key yet, so git won't connect without asking; ssh -T git@github.com in a terminal asks once and remembers it.")
  if (kind === 'broken') return t("Claude Code's command on this computer doesn't start, as an update of it left half done leaves it; installing Claude Code again mends it.")
  if (kind === 'locked') return t('Windows held the marketplace\'s folder for a moment, as an antivirus scanning it does; trying again in a while usually works.')
  if (kind === 'auth') return t("GitHub didn't let git in: a private repository needs your GitHub login once, which git ls-remote with the repository's address asks for in a terminal.")
  if (kind === 'offline') return t("GitHub couldn't be reached; try again once you're online.")
  if (kind === 'slow') return t('It took too long and was stopped; try again in a while.')
  return ''
}
// The ways left to update, the terminal's own command left out where Claude Code's command is what failed
function otherWays(kind, install) {
  const vars = { marketplace: install.marketplace, id: install.plugin + '@' + install.marketplace }
  if (kind === 'missing' || kind === 'broken') return t('/pokemon update tries again, or /plugin, then Marketplaces, {marketplace}, and Update marketplace.', vars)
  return t('/pokemon update tries again; /plugin, then Marketplaces, {marketplace}, and Update marketplace does it too, as does claude plugin update {id} in a terminal.', vars)
}
const said = (...parts) => parts.filter(Boolean).join(' ')

// What the other sessions changed since: the newest version a look found, whether Professor Oak
// tells of new versions, and what Claude Code has installed. Today's look, as saved.
async function catchUp($) {
  const checked = await $.store.get(UPDATE_CHECK_KEY)
  S.updateNotes = (await $.store.get(UPDATE_NOTES_KEY)) !== false
  const record = await installRecord($, S.update.install).catch(() => null)
  const latest = isVersion(checked?.latest) ? checked.latest : S.update.latest
  const installed = waitingVersion(record?.version)
  const failed = todaysFailure(checked)
  if (latest !== S.update.latest || installed !== S.update.installed || failed !== S.update.failed) {
    S.update = { ...S.update, latest, installed, failed }
    tabsChanged([SETTINGS_PANE_ID])
  }
  return checked
}

// Each minute, what the other sessions changed caught up with; and once a day, a few minutes
// after a session starts so the start stays quick, today's look, claimed so only one session
// looks, and a newer version told. A marketplace that updates by itself brings the version
// anyway, its own git run in the same minutes, so it gets no look; nor does an install its
// organization manages, nor one another session is updating, its turn coming a minute on.
const LOOK_AFTER_TICKS = 5 * 60 * 1000 / TICK_MS
export async function lookForUpdate($) {
  if (!S.update.install || managedInstall() || S.tick < LOOK_AFTER_TICKS) return
  const checked = await catchUp($)
  const today = dayKey(S.nowMs)
  if (S.update.autoUpdate || !lookDue(checked, today) || (await heldElsewhere($, UPDATE_INSTALL_CLAIM_KEY, INSTALL_HELD_MS))) return
  if ((await heldElsewhere($, UPDATE_CHECK_CLAIM_KEY, TAKE_OVER_MS)) || !(await claimed($, UPDATE_CHECK_CLAIM_KEY))) return
  await $.store.set(UPDATE_CHECK_KEY, { day: today, latest: S.update.latest, started: S.nowMs })
  const latest = await lookNow($).catch(() => null)
  if (latest) await tellUpdate($, latest)
}
// Whether today's look is still to be had: none yet today; one that failed in a way a while
// mends, as being offline, an hour after it failed; or one another session began and never
// ended, as one closed while it looked, ten minutes after it began. A time the clock now has in
// the future, as after a time zone change, has waited long enough.
const RETRIED = ['offline', 'slow', 'locked']
const RETRY_AFTER_MS = 60 * 60 * 1000
const TAKE_OVER_MS = 10 * 60 * 1000
const waited = (since, ms) => S.nowMs < since || S.nowMs - since >= ms
function lookDue(checked, today) {
  if (checked?.day !== today) return true
  if (RETRIED.includes(checked.failed)) return waited(checked.at ?? 0, RETRY_AFTER_MS)
  return typeof checked.started === 'number' && waited(checked.started, TAKE_OVER_MS)
}

// Professor Oak tells of a newer version once, unless told not to, his word of an older one, or
// of its failure, said no more, as its button would install this one
async function tellUpdate($, latest) {
  if (!S.updateNotes || !newerVersion(latest)) return
  if ((await $.store.get(UPDATE_TOLD_KEY)) === latest) return
  await $.store.set(UPDATE_TOLD_KEY, latest)
  await oakTellsAnew($, UPDATE_NEWS + latest, (n) => n.startsWith(UPDATE_NEWS) || n.startsWith(UPDATE_FAILED))
}

// His news of a new version, like "update:0.89.0", with a button installing it; none once it is
// the one running or installed for the next start, or once he is told not to
export const UPDATE_NEWS = 'update:'
export function updateNewsOf(news) {
  const version = news.slice(UPDATE_NEWS.length)
  if (!S.update.install || !S.updateNotes || !newerVersion(version)) return null
  const says = termWords({
    says: 'A new PokéClaude Mod is out, version {version}! The button installs it, and it comes with the next start of Claude Code.',
    term: 'A new PokéClaude Mod is out, version {version}! /pokemon update installs it, and it comes with the next start of Claude Code.',
  })
  return { cozy: true, show: { key: 'update-now', label: t('✨ Update to {version}', { version }) }, says: t(says, { version }) }
}

// His word on an update asked for, as it ended: like "updated:0.92.0", what brings the version
// installed now; or, as UPDATE_FAILED and a JSON of the version, the kind of failure, and Claude
// Code's words, why it failed, what mends it, and the ways left to update, with a button trying
// again where trying again may work. Told whether or not he tells of new versions, as the player
// asked for it, Cozy mode too; none once the version runs, or is installed by another way.
export const UPDATED_NEWS = 'updated:'
export const UPDATE_FAILED = 'updatefail:'
export function updatedNewsOf(news) {
  const version = news.slice(UPDATED_NEWS.length)
  if (!isVersion(version) || !isVersion(S.update.own) || compareVersions(version, S.update.own) <= 0) return null
  return { cozy: true, says: t('PokéClaude Mod {version} is installed! /reload-plugins brings it now, or it comes with the next start of Claude Code.', { version }) }
}
export function updateFailedNewsOf(news) {
  let failed = null
  try {
    failed = JSON.parse(news.slice(UPDATE_FAILED.length))
  } catch {
    return null
  }
  if (!S.update.install || !newerVersion(failed?.version)) return null
  const vars = { version: failed.version, marketplace: S.update.install.marketplace, why: String(failed.why ?? '') }
  // Trying again would fail the same: Claude Code's command not running, a marketplace's own
  // command for Claude Code to show the player, or a name cmd would take as a command
  const noRetry = ['missing', 'broken', 'command', 'unsafe'].includes(failed.kind)
  const again = termWords({ says: 'Try again with the button, or update from Claude Code itself:', term: 'Try /pokemon update again, or update from Claude Code itself:' })
  const says = said(
    failed.kind === 'kept' ? t('Claude Code kept PokéClaude Mod as it was rather than install {version}: {why}', vars) : t("PokéClaude Mod {version} couldn't be installed.", vars),
    failed.kind === 'kept' ? t('A newer Claude Code may be what it needs; update Claude Code, then try again.') : failureHint(failed.kind) || (vars.why ? t('Claude Code said: “{why}”.', vars) : ''),
    noRetry ? t('Update from Claude Code itself:') : t(again),
    t("/plugin, then Marketplaces, {marketplace}, Update marketplace, and the plugin's update there, then /reload-plugins.", vars),
  )
  return { cozy: true, ...(noRetry ? {} : { show: { key: 'update-now', label: t('✨ Try again') } }), says }
}
// An update's end told by Professor Oak, the failure's words cut short, his word of an update's
// end before it and of this version out said no more
const UPDATE_WHY_MOST = 160
function tellUpdated($, version, failure = null) {
  const news = failure ? UPDATE_FAILED + JSON.stringify({ version, kind: failure.kind ?? 'other', why: (failure.why ?? '').slice(0, UPDATE_WHY_MOST) }) : UPDATED_NEWS + version
  // A failure leaves the word of a version installed before it, still to bring in
  return oakTellsAnew($, news, (n) => (!failure && n.startsWith(UPDATED_NEWS)) || n.startsWith(UPDATE_FAILED) || n === UPDATE_NEWS + version)
}

// /pokemon updates: whether Professor Oak tells of new versions, said as it stands for a mod
// installed from a marketplace and for one run from its own folder, which has none to tell
export async function updateNotesCommand($) {
  S.updateNotes = !S.updateNotes
  await $.store.set(UPDATE_NOTES_KEY, S.updateNotes)
  if (S.updateNotes) return { text: t('Professor Oak tells you of each new version of the mod.') }
  if (!S.update.install) return { text: t('Professor Oak keeps new versions to himself.') }
  return { text: t('Professor Oak keeps new versions to himself; Settings and /pokemon update still look for one.') }
}

// /pokemon installed [folder], debug: the mod taken as installed at that folder, as Claude Code
// installs it from a marketplace, so its updates are looked for, as in a sandbox; with no
// folder, as it runs
export async function installedCommand($, root) {
  if ((await $.store.get(DEBUG_KEY)) !== true) return null
  await knowUpdates($, root || $.plugin.root)
  const { install, own } = S.update
  return { text: install ? 'Taken as installed from the ' + install.marketplace + ' marketplace, version ' + own + '.' : 'Taken as run from its own folder.' }
}

// The words for a version installed for the next start
export const installedWords = (version) => t('PokéClaude Mod {version} is installed! It comes with the next start of Claude Code, or /reload-plugins brings it now.', { version })

// /pokemon update: a look now, and a newer version installed through Claude Code, its
// marketplace refreshed first so the install takes the newest. It takes a minute or more, so
// it says it started, and a second press meanwhile waits for the first, here or in another
// session, which holds the update, its hold renewed at each step, for ten minutes at most past
// the last, as one closed while updating would, and gives back only its own hold.
const INSTALL_HELD_MS = 10 * 60 * 1000
const ELSEWHERE_WORDS = () => t('PokéClaude Mod is updating in another session already, and says so there once it is done.')
export async function updateCommand($) {
  const { install } = S.update
  if (!install) return { text: t('This PokéClaude Mod runs from its own folder, so it is always as new as that folder.') }
  if (managedInstall()) return { text: managedWords() }
  if (S.update.busy) return { text: t('PokéClaude Mod is updating already, and says so once it is done.') }
  S.update = { ...S.update, busy: true }
  let held = false
  try {
    held = !(await heldElsewhere($, UPDATE_INSTALL_CLAIM_KEY, INSTALL_HELD_MS)) && (await claimed($, UPDATE_INSTALL_CLAIM_KEY))
    return held ? await updateNow($, install) : { text: ELSEWHERE_WORDS() }
  } finally {
    // Given back while still busy, so a press meanwhile never takes a hold this gives back
    if (held) await releaseClaim($, UPDATE_INSTALL_CLAIM_KEY)
    S.update = { ...S.update, busy: false }
  }
}
// A look now, as /pokemon update and Check now take it: a newer version found, as latest, or the
// words for a look that failed, found none, or found one installed already
async function lookedFor($, install) {
  let latest
  try {
    latest = await lookNow($)
  } catch (err) {
    const kind = lookFailure(err)
    if (kind === 'unknown') return { text: failureHint(kind) }
    return { text: said(t("Couldn't look for a new version: {why}", { why: err?.message ?? String(err) }), failureHint(kind)) }
  }
  if (latest === null) return { text: t("Couldn't find PokéClaude Mod's version in the {marketplace} marketplace.", { marketplace: install.marketplace }) }
  if (S.update.installed && compareVersions(S.update.installed, latest) >= 0) return { text: installedWords(S.update.installed) }
  if (!newerVersion(latest)) return { text: t('You have the newest PokéClaude Mod, version {version}.', { version: S.update.own }) }
  return { latest }
}
async function updateNow($, install) {
  const looked = await lookedFor($, install)
  if (!looked.latest) return looked
  toast($, t('Installing PokéClaude Mod {version}…', { version: looked.latest }))
  return installNow($, install, looked.latest)
}

// Settings' 🔍 Check now and /pokemon update check: a look now, nothing installed, its button in
// Settings turning to the gold Update one once a newer version is found, and Professor Oak
// telling of it as a day's look would. A look under way, or an update, waits for itself.
export async function updateCheckCommand($) {
  const { install } = S.update
  if (!install) return { text: t('This PokéClaude Mod runs from its own folder, so it is always as new as that folder.') }
  if (managedInstall()) return { text: managedWords() }
  if (S.update.busy) return { text: t('PokéClaude Mod is updating already, and says so once it is done.') }
  if (S.update.checking) return { text: t('Looking for a new version already…') }
  S.update = { ...S.update, checking: true }
  tabsChanged([SETTINGS_PANE_ID])
  try {
    if (await heldElsewhere($, UPDATE_INSTALL_CLAIM_KEY, INSTALL_HELD_MS)) return { text: ELSEWHERE_WORDS() }
    return await checkNow($, install)
  } finally {
    S.update = { ...S.update, checking: false }
    tabsChanged([SETTINGS_PANE_ID])
  }
}
async function checkNow($, install) {
  const looked = await lookedFor($, install)
  if (!looked.latest) return looked
  await tellUpdate($, looked.latest)
  const says = termWords({ says: 'Version {version} is out! The ✨ Update button in Settings installs it.', term: 'Version {version} is out! /pokemon update installs it.' })
  return { text: t(says, { version: looked.latest }) }
}

// The install itself, through Claude Code in the install's scope and project, its JSON result
// read for its reason, and told by what its record then says was installed: as Claude Code ends a
// skipped update well too, and an update that failed here may have been installed another way
// meanwhile. A project's install whose folder is gone has nowhere to run; one that can't be asked
// after, as a network share's, is taken as there. Each step renews this session's hold.
async function installNow($, install, latest) {
  if (install.projectPath && !(await $.fs.exists(install.projectPath).catch(() => true)))
    return { text: t("The project folder this install of PokéClaude Mod is for, {folder}, isn't there any more, so Claude Code can't update the install there.", { folder: install.projectPath }) }
  const id = install.plugin + '@' + install.marketplace
  const step = async (args) => {
    await claimed($, UPDATE_INSTALL_CLAIM_KEY)
    return claudeCommand($, args, install.projectPath)
  }
  const refreshed = await step(['plugin', 'marketplace', 'update', install.marketplace, '--json'])
  const done = refreshed.exitCode === 0 ? await step(['plugin', 'update', id, ...(install.scope ? ['--scope', install.scope] : []), '--json']) : refreshed
  const record = await installRecord($, install).catch(() => null)
  S.update = { ...S.update, installed: waitingVersion(record?.version) }
  tabsChanged([SETTINGS_PANE_ID])
  $.ui.invalidate('ui.render')
  if (S.update.installed && compareVersions(S.update.installed, latest) >= 0) {
    await tellUpdated($, S.update.installed)
    return { text: installedWords(S.update.installed) }
  }
  if (done.exitCode !== 0) {
    const why = reasonOf(done) || t('it ended with code {code}', { code: done.exitCode })
    const kind = failureOf(done)
    await tellUpdated($, latest, { kind, why })
    return { text: said(t("Couldn't update from here ({why}).", { why }), failureHint(kind), ['command', 'unsafe'].includes(kind) ? '' : otherWays(kind, install)) }
  }
  // Its record unread, how it ended is unknown: nothing told of it
  if (!record) return { text: t("Claude Code ended the update well, but its record of what's installed couldn't be read; /reload-plugins shows the version.") }
  const why = reasonOf(done) || t('it gave no reason')
  await tellUpdated($, latest, { kind: 'kept', why })
  return { text: t('Claude Code kept PokéClaude Mod at version {version}: {why}', { version: record?.version ?? S.update.own, why }) }
}
