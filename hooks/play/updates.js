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
import { claudeCommand, failureOf, installOf, installRecord, marketplaceVersion, updatesByItself } from './claudecode.js'
import { oakTells, oakTellsAnew } from './guide.js'
import { firstLine } from './host.js'
import { tabsChanged } from './panes.js'
import { claimed } from './saving.js'
import { toast } from './toasts.js'
import { dayKey } from '../dates.js'
import { SETTINGS_PANE_ID } from './paneids.js'
import { DEBUG_KEY, UPDATE_CHECK_CLAIM_KEY, UPDATE_CHECK_KEY, UPDATE_NOTES_KEY, UPDATE_TOLD_KEY } from '../storekeys.js'

// A version recorded as installed that is newer than the one running: waiting for the next start
const waitingVersion = (version) => (isVersion(version) && isVersion(S.update.own) && compareVersions(version, S.update.own) > 0 ? version : null)

// What the session knows of updates, as it starts: where the mod was installed from and how, its
// version, the newest found by the last look, a newer one installed for the next start, and
// whether its marketplace updates by itself. An update under way stays marked.
export async function knowUpdates($, root = $.plugin.root) {
  const found = installOf(root)
  const checked = await $.store.get(UPDATE_CHECK_KEY)
  S.update = { ...S.update, install: null, own: await modVersion($, root), latest: isVersion(checked?.latest) ? checked.latest : null, failed: failedOf(checked), autoUpdate: false, installed: null }
  if (!found) return
  const record = await installRecord($, { ...found, root }).catch(() => null)
  const install = { ...found, root, scope: record?.scope ?? null, projectPath: record?.projectPath ?? null }
  S.update = { ...S.update, install, installed: waitingVersion(record?.version), autoUpdate: await updatesByItself($, install) }
}

// Whether a version is newer than the one running and than one installed for the next start
export const newerVersion = (version) =>
  isVersion(version) && isVersion(S.update.own) && compareVersions(version, S.update.own) > 0 && !(S.update.installed && compareVersions(S.update.installed, version) >= 0)

// Whether a newer version waits to be installed, for Settings' Update button
export const updateWaiting = () => Boolean(S.update.install) && newerVersion(S.update.latest)
// Whether the pane marks it with (!), as Professor Oak would tell of it: not with his word on new
// versions turned off, nor while Claude Code updates the mod by itself
export const updateFlagged = () => S.updateNotes && !S.update.autoUpdate && updateWaiting()

// The newest version looked for now, kept as today's look for every session; a look that failed
// is kept so too, with what failed it, for Settings to say, and thrown on
const FAILED = ['missing', 'broken', 'locked', 'auth', 'offline', 'slow', 'other']
const failedOf = (checked) => (FAILED.includes(checked?.failed) ? checked.failed : null)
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
    const failed = failureOf({ stderr: err?.message ?? String(err) }) ?? 'other'
    S.update = { ...S.update, failed }
    await $.store.set(UPDATE_CHECK_KEY, { day: dayKey(S.nowMs), latest: S.update.latest, failed })
    tabsChanged([SETTINGS_PANE_ID])
    throw err
  }
  S.update = { ...S.update, latest, failed: null }
  await $.store.set(UPDATE_CHECK_KEY, { day: dayKey(S.nowMs), latest })
  tabsChanged([SETTINGS_PANE_ID])
  return latest
}

// What the player can do about a failure, by its kind as failureOf tells it
export function failureHint(kind) {
  if (kind === 'missing') return t("Claude Code's command isn't on this computer, nor anywhere Claude Code is installed as a rule.")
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
  const failed = checked?.day === dayKey(S.nowMs) ? failedOf(checked) : S.update.failed
  if (latest !== S.update.latest || installed !== S.update.installed || failed !== S.update.failed) {
    S.update = { ...S.update, latest, installed, failed }
    tabsChanged([SETTINGS_PANE_ID])
  }
  return checked
}

// Each minute, what the other sessions changed caught up with; and once a day, a few minutes
// after a session starts so the start stays quick, today's look, claimed so only one session
// looks, and a newer version told. A marketplace that updates by itself brings the version
// anyway, its own git run in the same minutes, so it gets no look.
const LOOK_AFTER_TICKS = 5 * 60 * 1000 / TICK_MS
export async function lookForUpdate($) {
  if (!S.update.install || S.tick < LOOK_AFTER_TICKS) return
  const checked = await catchUp($)
  const today = dayKey(S.nowMs)
  if (S.update.autoUpdate || checked?.day === today) return
  if (!(await claimed($, UPDATE_CHECK_CLAIM_KEY))) return
  await $.store.set(UPDATE_CHECK_KEY, { day: today, latest: S.update.latest })
  const latest = await lookNow($).catch(() => null)
  if (latest) await tellUpdate($, latest)
}

// Professor Oak tells of a newer version once, unless told not to
async function tellUpdate($, latest) {
  if (!S.updateNotes || !newerVersion(latest)) return
  if ((await $.store.get(UPDATE_TOLD_KEY)) === latest) return
  await $.store.set(UPDATE_TOLD_KEY, latest)
  await oakTells($, UPDATE_NEWS + latest)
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
  const cantRun = failed.kind === 'missing' || failed.kind === 'broken'
  const again = termWords({ says: 'Try again with the button, or update from Claude Code itself:', term: 'Try /pokemon update again, or update from Claude Code itself:' })
  const says = said(
    failed.kind === 'kept' ? t('Claude Code kept PokéClaude Mod as it was rather than install {version}: {why}', vars) : t("PokéClaude Mod {version} couldn't be installed.", vars),
    failed.kind === 'kept' ? t('A newer Claude Code may be what it needs; update Claude Code, then try again.') : failureHint(failed.kind) || (vars.why ? t('Claude Code said: “{why}”.', vars) : ''),
    cantRun ? t('Update from Claude Code itself:') : t(again),
    t("/plugin, then Marketplaces, {marketplace}, Update marketplace, and the plugin's update there, then /reload-plugins.", vars),
  )
  return { cozy: true, ...(cantRun ? {} : { show: { key: 'update-now', label: t('✨ Try again') } }), says }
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
// it says it started, and a second press meanwhile waits for the first.
export async function updateCommand($) {
  const { install } = S.update
  if (!install) return { text: t('This PokéClaude Mod runs from its own folder, so it is always as new as that folder.') }
  if (S.update.busy) return { text: t('PokéClaude Mod is updating already, and says so once it is done.') }
  S.update = { ...S.update, busy: true }
  try {
    return await updateNow($, install)
  } finally {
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
    const why = err?.message ?? String(err)
    return { text: said(t("Couldn't look for a new version: {why}", { why }), failureHint(failureOf({ stderr: why }))) }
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
  if (S.update.busy) return { text: t('PokéClaude Mod is updating already, and says so once it is done.') }
  if (S.update.checking) return { text: t('Looking for a new version already…') }
  S.update = { ...S.update, checking: true }
  tabsChanged([SETTINGS_PANE_ID])
  try {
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

// The install itself, through Claude Code in the install's scope and project, told by what its
// record then says was installed, as Claude Code ends a skipped update well too
async function installNow($, install, latest) {
  const id = install.plugin + '@' + install.marketplace
  const refreshed = await claudeCommand($, ['plugin', 'marketplace', 'update', install.marketplace], install.projectPath)
  const done = refreshed.exitCode === 0 ? await claudeCommand($, ['plugin', 'update', id, ...(install.scope ? ['--scope', install.scope] : [])], install.projectPath) : refreshed
  if (done.exitCode !== 0) {
    const why = firstLine(done) || t('it ended with code {code}', { code: done.exitCode })
    const kind = failureOf(done)
    await tellUpdated($, latest, { kind, why })
    return { text: said(t("Couldn't update from here ({why}).", { why }), failureHint(kind), otherWays(kind, install)) }
  }
  const record = await installRecord($, install).catch(() => null)
  S.update = { ...S.update, installed: waitingVersion(record?.version) }
  tabsChanged([SETTINGS_PANE_ID])
  $.ui.invalidate('ui.render')
  if (S.update.installed && compareVersions(S.update.installed, latest) >= 0) {
    await tellUpdated($, S.update.installed)
    return { text: installedWords(S.update.installed) }
  }
  // Its record unread, how it ended is unknown: nothing told of it
  if (!record) return { text: t("Claude Code ended the update well, but its record of what's installed couldn't be read; /reload-plugins shows the version.") }
  await tellUpdated($, latest, { kind: 'kept', why: firstLine(done) || t('it gave no reason') })
  return { text: t('Claude Code kept PokéClaude Mod at version {version}: {why}', { version: record?.version ?? S.update.own, why: firstLine(done) || t('it gave no reason') }) }
}
