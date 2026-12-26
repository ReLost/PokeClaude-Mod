// Backups of the save: every store key, copied to a JSON file under ~/.claude, out of the
// store's own file so losing that file loses none of them. The newest RECENT_SLOTS are kept
// in a ring, and the first backup of each day also goes to that weekday's slot, so a save
// gone wrong can't push every good copy out in one busy day. Each slot is a fixed file written
// over, as an engine before $.fs.remove can't delete one.

import { compareVersions, isVersion } from './news.js'
import { furtherHerbarium } from './herbarium.js'
import { bedsSaved, pickedFor } from './garden.js'
import { ALPH_NOTEBOOK_KEY, APRICORNS_KEY, ARCHIVE_KEY, AWAY_TOLD_KEY, BERRY_JUICE_KEY, BONDS_KEY, BUDDY_GIFT_KEY, BUDDY_TAUGHT_KEY, BUTTON_ORDER_KEY, BUTTON_PLACES_KEY, CALLS_KEY, FORGE_WORK_KEY, CALL_RUNS_KEY, COURIER_WORK_KEY, GARDEN_KEY, GARDEN_PLOTS_KEY, DEX_KEY, DEX_RATED_KEY, DIARY_KEY, ELSEWHERE_KEY, FRIENDS_KEY, FRIEND_VISITS_KEY, GARDEN_WORK_KEY, GIFT_CODE_KEY, GIFT_OPENED_KEY, GRANDPARENTS_KEY, HELD_BOXES_KEY, INNER_CHAMBER_TOLD_KEY, JOHTO_BAR_CLOSED_KEY, JOHTO_INTRO_KEY, JOHTO_TOLD_KEY, JOURNEY_CELEBRATED_KEY, JOURNEY_START_KEY, KADABRA_BINDER_KEY, KUDOS_OPENED_KEY, LAB_TOLD_KEY, LAB_WORK_TOLD_KEY, LANGUAGE_KEY, LEGEND_FAN_KEY, LEVEL_YEARS_KEY, LORE_QUIZ_KEY, LORE_QUIZ_SHELF_KEY, MOM_SANDWICH_KEY, OAK_DAWN_KEY, OAK_SLIPS_KEY, PORYGON_TV_KEY, RUMOURS_KEY, TABS_FOLDED_KEY, TRUCK_KEY, LOOKS_TRIED_KEY, LOOK_BY_NAME_KEY, LOOK_PRESETS_KEY, LORE_TOLD_KEY, LOST_LETTER_KEY, MASTER_BALL_KEY, MONTH_KEY, NEWS_BEFORE_KEY, NEWS_SEEN_KEY, NEWS_TOLD_KEY, OAK_CALL_KEY, OAK_MIXUP_KEY, OAK_NEWS_KEY, OAK_NOTES_KEY, OAK_QUIZ_KEY, OPTIONS_SEEN_KEY, OUTFITS_TOLD_KEY, PHONE_TOLD_KEY, PROBE_KEY, QUIZ_SHELF_KEY, RANCH_DIGEST_KEY, RANCH_FOLDED_KEY, RANCH_FRIEND_KEY, RANCH_LAST_OUT_KEY, RANCH_LOOKED_KEY, RANCH_MINUTE_KEY, RANCH_OAK_KEY, RANCH_PAL_KEY, RANCH_SEED_KEY, RANCH_VISIT_KEY, REDEEMED_KEY, REMEMBERED_KEY, RESTORED_AT_KEY, RESTORE_CLAIM_KEY, RIVAL_LETTER_KEY, SEEN_AT_KEY, SESSIONS_KEY, SETTINGS_FOLDED_KEY, SPECIMENS_KEY, STATS_KEY, TRADES_IN_KEY, TRAINER_ID_KEY, TRAINER_KEY, TRAINER_LOOK_KEY, TYPE_QUIZ_KEY, TYPE_QUIZ_SHELF_KEY, UNLOCKED_KEY, UPDATE_CHECK_KEY, UPDATE_TOLD_KEY, VERSION_BEFORE_KEY, VERSION_SEEN_KEY, WORK_DAYS_KEY } from './storekeys.js'

const RECENT_SLOTS = 10
// A session started sooner than this after the newest backup makes no new one
export const SESSION_GAP_MS = 60 * 60 * 1000
const SLOT_FILE = /^((?:recent|daily)-\d+|before-\d+\.\d+\.\d+)\.json$/
export const VERSION_SLOT = 'before-'

// The home folder, with forward slashes, or null with none
export async function homeDir($) {
  const unread = () => undefined
  const home = (await $.env.get('USERPROFILE').catch(unread)) ?? (await $.env.get('HOME').catch(unread))
  return home ? home.replaceAll('\\', '/').replace(/\/$/, '') : null
}
// ~/.claude, or null with no home folder
export async function claudeDir($) {
  const home = await homeDir($)
  return home ? home + '/.claude' : null
}

// The folder the backups go in, or null with no home folder to put it under
export async function backupDir($) {
  const dir = await claudeDir($)
  return dir ? dir + '/pokeclaude-mod-backups' : null
}

// The backups kept under the mod's earlier ids, the later first, copied once into the folder
// they go in now while it holds none, so none is lost; the old folders stay as they were
const OLD_BACKUPS = ['pokemon-mod-backups', 'pokemon-pane-backups']
export async function moveOldBackups($) {
  const dir = await backupDir($)
  if (!dir || ((await $.fs.exists(dir)) && (await $.fs.list(dir)).some((f) => f.name.endsWith('.json')))) return
  for (const name of OLD_BACKUPS) {
    const old = (await claudeDir($)) + '/' + name
    const slots = await readSlots($, old, false)
    if (slots.length === 0) continue
    for (const { slot } of slots) await writeBackup($, dir + '/' + slot + '.json', await $.fs.read(old + '/' + slot + '.json'))
    return
  }
}

// Each backup file's time and what its line shows, its mon and box, by its path, with its size
// and time as read, so a listing without the whole saves reads only the files written since.
// The box is a copy, so nothing done with a save read whole, as a restore writes it back,
// reaches it.
const briefs = new Map()
// When each backup file was made, as read off its top, by its path, with its size and time as a stamp
const heads = new Map()
// A listing's line takes the mon, its record, and how many live mons the box holds, so the rest
// of each record is left out
const brief = (data) => ({
  mon: data.mon,
  stats:
    data.stats && typeof data.stats === 'object'
      ? Object.fromEntries(Object.entries(data.stats).map(([name, r]) => [name, name === data.mon ? JSON.parse(JSON.stringify(r)) : r && typeof r === 'object' ? { dead: r.dead, guest: r.guest } : null]))
      : data.stats,
})
// When each was made, kept in the folder too, so a session starting reads that small file rather
// than every backup whole for its date; each entry by its file's size and time, as heads has it
const HEADS_FILE = 'heads.json'
const headsRead = new Set()
async function readHeads($, dir) {
  if (headsRead.has(dir)) return
  headsRead.add(dir)
  try {
    const kept = JSON.parse(await $.fs.read(dir + '/' + HEADS_FILE))
    for (const [name, head] of Object.entries(kept)) if (typeof head?.stamp === 'string' && Number.isFinite(head.at)) heads.set(dir + '/' + name, head)
  } catch {
    // None yet, or unreadable: each backup's date is read off its top, and the file written anew
  }
}
async function writeHeads($, dir) {
  const kept = Object.fromEntries([...heads].filter(([path]) => path.startsWith(dir + '/')).map(([path, head]) => [path.slice(dir.length + 1), head]))
  await $.fs.write(dir + '/' + HEADS_FILE, JSON.stringify(kept)).catch(() => null)
}

// How long a file must have stood still before its size and time are taken for its contents.
// Every open session writes these files, and one written twice inside its time's resolution
// keeps both, so a fresh file is read again rather than remembered: this session's own writes
// drop their brief below, and another session's are outside anything this one can see.
const CACHE_SETTLE_MS = 2000

// A backup file written by this session is read again at the next listing, however soon, as a
// file written twice within its time's resolution keeps its size and time
async function writeBackup($, path, text) {
  briefs.delete(path)
  heads.delete(path)
  await $.fs.write(path, text)
}

// A backup file's text as { at, data }, or null for one that isn't a backup; JSON.parse
// throwing on one that isn't JSON
function parsedBackup(text) {
  const { at, data } = JSON.parse(text)
  return typeof at === 'number' && data && typeof data === 'object' ? { at, data } : null
}

// When a backup was made, off the top of its file as writeBackup writes it
const AT_HEAD = /^\{\s*"at":\s*(\d+)\s*,/
// Every backup in dir, newest first, as { slot, at, data }, the data only the mon and the box
// unless withData, which reads each whole save; withData null reads when each was made alone,
// off its file's top, a file written another way read whole. A file that isn't one is left
// out, as is a slot wanted says to leave out, unread.
async function readSlots($, dir, withData = true, wanted = () => true) {
  if (!(await $.fs.exists(dir))) return []
  const now = await $.clock.now()
  if (withData === null) await readHeads($, dir)
  let headsAdded = false
  const slots = []
  for (const { name, kind, size, mtimeMs } of await $.fs.list(dir)) {
    const slot = name.match(SLOT_FILE)?.[1]
    if (kind !== 'file' || !slot || !wanted(slot)) continue
    const path = dir + '/' + name
    const settled = typeof mtimeMs === 'number' && now - mtimeMs > CACHE_SETTLE_MS
    const stamp = settled ? size + ' ' + mtimeMs : null
    // When it was made, as read off its top before, while the file is as it was
    const head = heads.get(path)
    if (withData === null && stamp !== null && head?.stamp === stamp) {
      slots.push({ slot, at: head.at, data: null })
      continue
    }
    const known = briefs.get(path)
    if (!withData && stamp !== null && known?.stamp === stamp) {
      if (known.at !== null) slots.push({ slot, at: known.at, data: known.data })
      continue
    }
    try {
      const text = await $.fs.read(path)
      const at = withData === null ? Number(text.match(AT_HEAD)?.[1]) : NaN
      if (Number.isFinite(at)) {
        if (stamp !== null) {
          heads.set(path, { stamp, at })
          headsAdded = true
        }
        slots.push({ slot, at, data: null })
        continue
      }
      const backup = parsedBackup(text)
      const short = backup && brief(backup.data)
      if (stamp !== null) briefs.set(path, backup ? { stamp, at: backup.at, data: short } : { stamp, at: null })
      if (backup) slots.push({ slot, at: backup.at, data: withData ? backup.data : short })
    } catch {
      continue
    }
  }
  if (headsAdded) await writeHeads($, dir)
  // A daily slot is a copy of a recent one made with it, so the recent one goes first
  return slots.sort((a, b) => b.at - a.at || a.slot.startsWith('daily-') - b.slot.startsWith('daily-'))
}

export async function snapshot($) {
  const data = {}
  for (const key of await $.store.keys()) data[key] = await $.store.get(key)
  return data
}

// The keys the open sessions rewrite on their own every few seconds, a session's mark, the probe,
// another session's wild mon, left out of telling whether the save changed since the newest
// backup: with them in, it never looks the same, and an idle night fills every recent slot
const RESTLESS = [SEEN_AT_KEY, SESSIONS_KEY, PROBE_KEY, ELSEWHERE_KEY, CALL_RUNS_KEY, RANCH_MINUTE_KEY, RANCH_FRIEND_KEY, RANCH_PAL_KEY, RANCH_VISIT_KEY, RANCH_OAK_KEY, RANCH_LAST_OUT_KEY, RANCH_LOOKED_KEY, RESTORED_AT_KEY]
const settledOf = (data) => JSON.stringify(Object.fromEntries(Object.entries(data ?? {}).filter(([key]) => !RESTLESS.includes(key))))
// How far ahead of the clock a backup's date may be before it counts as one a clock set wrong
// left: never the newest, and the first written over
export const AHEAD_MS = 24 * 60 * 60 * 1000

// The first free recent slot, else the one holding the oldest backup, but never keep; one dated
// past horizon, as a clock set wrong once leaves, or broken, counts as the oldest
function nextRecent(slots, keep = null, horizon = Infinity, broken = new Set()) {
  const recent = new Map(slots.filter((b) => b.slot.startsWith('recent-')).map((b) => [b.slot, b.at > horizon || broken.has(b.slot) ? -Infinity : b.at]))
  const names = Array.from({ length: RECENT_SLOTS }, (_, i) => 'recent-' + i).filter((name) => name !== keep)
  return names.find((name) => !recent.has(name)) ?? names.reduce((oldest, name) => (recent.get(name) < recent.get(oldest) ? name : oldest))
}

const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString()

// The save a backup holds, read whole, or null when its file can't be read
async function savedIn($, dir, slot) {
  try {
    return parsedBackup(await $.fs.read(dir + '/' + slot + '.json'))?.data ?? null
  } catch {
    return null
  }
}

// A save whose box holds no mon, as a store file gone missing reads
const boxEmpty = (data) => !data?.stats || typeof data.stats !== 'object' || Object.keys(data.stats).length === 0
// A save far poorer than the newest backup, as a store file lost and written anew leaves: no mon
// in its box where the backup has some, or under half the Pokédex the backup holds, which only
// ever grows otherwise
const dexSize = (data) => (data?.[DEX_KEY] && typeof data[DEX_KEY] === 'object' ? Object.keys(data[DEX_KEY]).length : 0)
const looksLost = (data, newestData) => (boxEmpty(data) && !boxEmpty(newestData)) || dexSize(data) * 2 < dexSize(newestData)

// Back the save up, unless the newest backup holds it already or is younger than gapMs, or a
// restore is writing the save back. One not asked for, as a session's start, its hours, and a
// loss make, keeps no save far poorer than the newest backup over it, unless a restore came
// since that backup, so a store file lost fills no ring. Answers the folder, or null without one,
// the recent slot written, or null, when the newest backup before it was made, or null, and lost
// when the save looked lost.
export async function backUp($, { gapMs = 0, keep = null, asked = false } = {}) {
  const dir = await backupDir($)
  if (!dir) return { dir: null, slot: null, newestAt: null }
  const now = await $.clock.now()
  // The recent and daily slots alone: the ones kept for good before each version, never written
  // over and most of the folder by now, are left unread, as a session starting reads this far
  // before its save loads. At worst a backup is made that one of those already holds. Of them,
  // only when each was made is read, and the newest's save whole once it's needed.
  const slots = await readSlots($, dir, null, (slot) => !slot.startsWith(VERSION_SLOT))
  // Backups dated far ahead count as a clock set wrong once, and go first, only while most agree
  // with the clock: with most of them ahead, it's this clock that's set back, and they're kept as
  // backups like any other, the oldest by its date written over
  const horizon = slots.filter((b) => b.at > now + AHEAD_MS).length * 2 < slots.length ? now + AHEAD_MS : Infinity
  // The newest that reads whole: one cut short, as a write broken off leaves its top alone, is no
  // backup, and is the first written over
  // A newest by its top young enough, the save is neither read nor backed up
  const youngest = slots.find((b) => b.at <= horizon)
  if (gapMs > 0 && youngest && youngest.at <= now && now - youngest.at < gapMs) return { dir, slot: null, newestAt: youngest.at }
  const broken = new Set()
  let newest = null
  let newestData = null
  for (const b of slots.filter((b) => b.at <= horizon)) {
    newestData = await savedIn($, dir, b.slot)
    if (newestData) {
      newest = b
      break
    }
    broken.add(b.slot)
  }
  const newestAt = newest?.at ?? null
  if (restoringOf(await $.store.get(RESTORED_AT_KEY), now)) return { dir, slot: null, newestAt }
  // A newest backup dated ahead of the clock, as a clock set wrong once leaves, isn't a recent
  // one; with one young enough the save isn't read at all
  if (newest && newest.at <= now && now - newest.at < gapMs) return { dir, slot: null, newestAt }
  const data = await snapshot($)
  // A recent or daily one dated far ahead, as a clock set wrong once leaves, is written over by a
  // backup asked for with no gap, however like the newest the save is
  const ahead = slots.some((b) => b.at > horizon)
  if (newest && !(gapMs === 0 && ahead) && settledOf(newestData) === settledOf(data)) return { dir, slot: null, newestAt }
  if (!asked && keep === null && newest && looksLost(data, newestData) && !((restoredOf(await $.store.get(RESTORED_AT_KEY)) ?? 0) > newest.at)) return { dir, slot: null, newestAt, lost: true }
  // Unindented, as a file may hold 4 MiB at most and the save may near that
  const text = JSON.stringify({ at: now, data })
  const slot = nextRecent(slots, keep, horizon, broken)
  await writeBackup($, dir + '/' + slot + '.json', text)
  // Today's daily one, unless it holds today's already, read whole, as one cut short doesn't; and
  // one other dated far ahead, made right, one a backup, so the saves they hold go one at a time
  const daily = 'daily-' + new Date(now).getDay()
  const kept = slots.find((b) => b.slot === daily)
  const whole = async () => (daily === newest?.slot ? Boolean(newestData) : Boolean(await savedIn($, dir, daily)))
  if (daily !== keep && (!kept || !sameDay(kept.at, now) || kept.at > horizon || !(await whole()))) await writeBackup($, dir + '/' + daily + '.json', text)
  const dailyAhead = slots.find((b) => b.slot.startsWith('daily-') && b.slot !== daily && b.slot !== keep && b.at > horizon)
  if (dailyAhead) await writeBackup($, dir + '/' + dailyAhead.slot + '.json', text)
  return { dir, slot, newestAt }
}

// A session open for hours backs the save up as a session starting does, once SESSION_GAP_MS
// past the newest backup. When that is is kept, so the tick looks at the backups only then.
// Answers whether the save looked lost.
let backupDue = 0
export async function backUpWhenDue($) {
  const now = await $.clock.now()
  if (now < backupDue) return false
  const { slot, newestAt, lost } = await backUp($, { gapMs: SESSION_GAP_MS })
  const young = !slot && newestAt !== null && newestAt <= now && now - newestAt < SESSION_GAP_MS
  backupDue = (young ? newestAt : now) + SESSION_GAP_MS
  return Boolean(lost)
}

// The backups last listed in this session, each slot with when its backup was made, so a
// restore typed by its slot can tell a backup written there since
const listed = new Map()
export function noteListed(slots) {
  for (const { slot, at } of slots) listed.set(slot, at)
}
export const listedAt = (slot) => listed.get(slot)

// A save loaded, as a session starts or a restore lands, has the backups looked at anew
export function backupsLoaded() {
  backupDue = 0
  listed.clear()
}

// A backup kept for good before a version of the mod first runs, before-<version>, the save
// as it stood, before the version reads it, so a version that goes wrong can be undone however
// many backups come after; the version is the one the mod's plugin.json gives
// The version a plugin.json's text gives, or null
export function manifestVersion(text) {
  try {
    const { version } = JSON.parse(text)
    return isVersion(version) ? version : null
  } catch {
    return null
  }
}
// The mod's version, as its plugin.json at its folder, or another's given, says
export async function modVersion($, root = $.plugin.root) {
  return manifestVersion(await $.fs.read(root + '/.claude-plugin/plugin.json').catch(() => ''))
}
export async function backUpForVersion($) {
  const version = await modVersion($)
  const seen = await $.store.get(VERSION_SEEN_KEY)
  if (!version || seen === version) return
  // A backup before this version made already holds the save from before it: kept as it is,
  // unless it was cut short, as a write broken off leaves it, and reads whole no more
  const dir = await backupDir($)
  const slot = VERSION_SLOT + version
  if (dir && !(await savedIn($, dir, slot))) {
    const data = await snapshot($)
    // Another session's, as every one starts again at once on a reload, written meanwhile is
    // kept, never one taken partway through its load
    if ((await $.store.get(VERSION_SEEN_KEY)) === seen && !(await savedIn($, dir, slot))) await $.fs.write(dir + '/' + slot + '.json', JSON.stringify({ at: await $.clock.now(), data }))
  }
  // The version run before, which What's new marks once this one's news is told
  if (typeof seen === 'string') await $.store.set(VERSION_BEFORE_KEY, seen)
  await $.store.set(VERSION_SEEN_KEY, version)
}

// Of the backups kept before each version, the newest VERSIONS_KEPT by version stay and the older
// are removed, as one that far back would undo days of progress, and the daily ones reach back a
// week; an engine that can't remove a file keeps them all
const VERSIONS_KEPT = 10
export async function dropOldVersions($) {
  const dir = await backupDir($)
  if (!dir || !(await $.fs.exists(dir))) return
  const versionOf = (slot) => slot.slice(VERSION_SLOT.length)
  const slots = (await $.fs.list(dir)).filter((f) => f.kind === 'file').map((f) => f.name.match(SLOT_FILE)?.[1]).filter((slot) => slot?.startsWith(VERSION_SLOT))
  const old = slots.sort((a, b) => compareVersions(versionOf(b), versionOf(a))).slice(VERSIONS_KEPT)
  if (old.length === 0) return
  // The dates kept in the folder read first, so writing them anew keeps the rest
  await readHeads($, dir)
  for (const slot of old) {
    const path = dir + '/' + slot + '.json'
    briefs.delete(path)
    heads.delete(path)
    await $.fs.remove(path).catch(() => null)
  }
  await writeHeads($, dir)
}

// Every backup, newest first, as { slot, at, data }, the data only the mon and the box unless
// withData, each file read anew, as a restore's checks do, or with withData null when each was
// made alone; those wanted says of their slot alone, the rest unread
export async function listBackups($, withData = false, wanted = () => true) {
  const dir = await backupDir($)
  return { dir, slots: dir ? await readSlots($, dir, withData, wanted) : [] }
}

// The stamp as saved, or null for none or one of another kind, compared by value
export const restoredOf = (saved) => (typeof saved === 'number' ? saved : null)
// While a restore writes the backup back key by key, RESTORED_AT_KEY holds { restoring: when, slot },
// so no session saves over it, backs it up, or loads it half written. One older than
// RESTORING_STALE_MS was left by a session closed partway, and holds the save back still until
// the next session to see it finishes it, as finishRestore does; one with no slot, as versions
// before it left, holds nothing back once that old.
const RESTORING_STALE_MS = 60 * 1000
// A lost store file reads as no mark and no box, which is no restore: the records this session
// holds go back in, as writeRecords puts them
export const lostFile = (mark, stats) => mark == null && !(stats && typeof stats === 'object' && Object.keys(stats).length > 0)
export const restoringOf = (saved, now) => typeof saved?.restoring === 'number' && (Math.abs(now - saved.restoring) < RESTORING_STALE_MS || typeof saved.slot === 'string')
// The slot of a restore left by a session closed partway, for finishRestore, or null
export const cutShortOf = (saved, now) => (typeof saved?.restoring === 'number' && typeof saved.slot === 'string' && !(Math.abs(now - saved.restoring) < RESTORING_STALE_MS) ? saved.slot : null)
// The trainer's number and the Mystery box codes made and opened stay as they are, so a backup from
// before them lets no one open their own code, or one twice, and so do what's been had once, the
// unlocks and the Master Ball, so none is rewarded again nor the ball thrown twice, and the
// trainer's look, its presets, and the outfits told and tried, which are the trainer's own and what
// the year's days gave for good, not the save's progress, Professor Oak's notes, ratings, and
// week's call, told for good, what he explained once, the mons he studied, your friends' codes,
// your trainer's name, the language the mod speaks, the researchers' notebook at the Ruins of Alph,
// Lenny's rumours, the mon's diary, and the truck at Vermilion Harbor, so Mew is found once, unless
// the box put
// back has none, and Porygon's TV card,
// Mom's card binder, Oak's slips over Pikablu and Gorochu, his word at dawn, and Mom's sandwich of
// the night, so each comes once. The open sessions' marks stay as they are too, so none takes the
// backup's age for time it was closed, and so does when the last restore was, which this one moves
// on, under RESTORED_AT_KEY.
const KEPT_ON_RESTORE = [
  TRAINER_ID_KEY, GIFT_CODE_KEY, REDEEMED_KEY, HELD_BOXES_KEY, GIFT_OPENED_KEY, UNLOCKED_KEY, MASTER_BALL_KEY, KUDOS_OPENED_KEY, FRIEND_VISITS_KEY, BONDS_KEY, BUDDY_GIFT_KEY, TRADES_IN_KEY, BUDDY_TAUGHT_KEY,
  TRAINER_LOOK_KEY, LOOK_PRESETS_KEY, LOOKS_TRIED_KEY, OUTFITS_TOLD_KEY, SEEN_AT_KEY, SESSIONS_KEY, RESTORED_AT_KEY, OAK_NOTES_KEY, DEX_RATED_KEY, OAK_CALL_KEY, ARCHIVE_KEY, MONTH_KEY, CALL_RUNS_KEY, RIVAL_LETTER_KEY, OAK_MIXUP_KEY, OAK_QUIZ_KEY, TYPE_QUIZ_KEY, TYPE_QUIZ_SHELF_KEY, LORE_QUIZ_KEY, LORE_QUIZ_SHELF_KEY, LEGEND_FAN_KEY, RUMOURS_KEY, DIARY_KEY, TRUCK_KEY, PORYGON_TV_KEY, KADABRA_BINDER_KEY, OAK_SLIPS_KEY, OAK_DAWN_KEY, MOM_SANDWICH_KEY, LOST_LETTER_KEY, REMEMBERED_KEY, AWAY_TOLD_KEY, LEVEL_YEARS_KEY, GRANDPARENTS_KEY, JOURNEY_START_KEY, JOURNEY_CELEBRATED_KEY, NEWS_SEEN_KEY, NEWS_BEFORE_KEY, NEWS_TOLD_KEY, VERSION_SEEN_KEY, VERSION_BEFORE_KEY, LOOK_BY_NAME_KEY, LANGUAGE_KEY, OPTIONS_SEEN_KEY, UPDATE_TOLD_KEY, UPDATE_CHECK_KEY, RANCH_SEED_KEY, RANCH_LOOKED_KEY, RANCH_DIGEST_KEY, RESTORE_CLAIM_KEY, SETTINGS_FOLDED_KEY, RANCH_FOLDED_KEY, TABS_FOLDED_KEY, CALLS_KEY, PHONE_TOLD_KEY, LAB_TOLD_KEY, QUIZ_SHELF_KEY, BUTTON_PLACES_KEY, BUTTON_ORDER_KEY, LAB_WORK_TOLD_KEY, WORK_DAYS_KEY, SPECIMENS_KEY, LORE_TOLD_KEY, FRIENDS_KEY, TRAINER_KEY, JOHTO_TOLD_KEY, JOHTO_BAR_CLOSED_KEY, JOHTO_INTRO_KEY, INNER_CHAMBER_TOLD_KEY, ALPH_NOTEBOOK_KEY,
]

// Put the backup in slot back as the save, every key it lacks dropped, once the save as it
// stands is backed up, and mark when, under RESTORED_AT_KEY, for the other open sessions to load it
// too. Answers that backup and the slot holding the old save, or null when no backup is in
// slot. A write failing partway throws, the error naming that slot as savedTo.
const RESTORE_CLAIM_MS = 60 * 1000
export async function restore($, slot) {
  const busy = () => Object.assign(new Error('another session is restoring a backup'), { busy: true })
  const now = await $.clock.now()
  if (restoringOf(await $.store.get(RESTORED_AT_KEY), now)) throw busy()
  const done = await claimingRestore($, now, () => writeBack($, slot))
  if (done === CLAIMED_ELSEWHERE) throw busy()
  return done
}

// One restore at a time among the sessions: two writing key by key would mix two backups. A
// session's claim, a token read back, holds a minute, so two asking at once can't both go on.
// Answers what write answers, or CLAIMED_ELSEWHERE.
const CLAIMED_ELSEWHERE = Symbol('claimed elsewhere')
async function claimingRestore($, now, write) {
  const claim = await $.store.get(RESTORE_CLAIM_KEY)
  if (claim && Math.abs(now - Number(claim.at)) < RESTORE_CLAIM_MS) return CLAIMED_ELSEWHERE
  const me = now + ':' + Math.random().toString(36).slice(2)
  await $.store.set(RESTORE_CLAIM_KEY, { at: now, by: me })
  if ((await $.store.get(RESTORE_CLAIM_KEY))?.by !== me) return CLAIMED_ELSEWHERE
  try {
    return await write()
  } finally {
    // Done, gone wrong, or no such backup after all, the claim let go, so another restore may
    // follow at once
    if ((await $.store.get(RESTORE_CLAIM_KEY).catch(() => null))?.by === me) await $.store.delete(RESTORE_CLAIM_KEY).catch(() => null)
  }
}

// A restore left by a session closed partway, as cutShortOf finds it, written back whole by the
// session that claims it, and marked done. A backup gone since, or one that can't be read for
// GIVE_UP_MS after the restore began, leaves the save as it stands. Answers whether it was
// finished from the backup, or null when another session claimed it or the mark moved on.
const GIVE_UP_MS = 10 * 60 * 1000
export async function finishRestore($, slot) {
  const now = await $.clock.now()
  const done = await claimingRestore($, now, async () => {
    const mark = await $.store.get(RESTORED_AT_KEY)
    if (cutShortOf(mark, now) !== slot) return null
    const read = await listBackups($, true, (name) => name === slot).catch((err) => {
      if (now - mark.restoring < GIVE_UP_MS) throw err
      return { slots: [] }
    })
    const [restored] = read.slots
    if (restored) await writeKeys($, restored.data)
    await $.store.set(RESTORED_AT_KEY, now)
    return Boolean(restored)
  })
  return done === CLAIMED_ELSEWHERE ? null : done
}

// The backup's keys written over the save, every key it lacks dropped, those kept on a restore
// left as they are, but a few taken from the backup still when the save lacks them or is less far
// along, as ones begun anew after the save was lost: the researchers' notebook by its entries,
// Lenny's notebook by the rumours given and stamped, the mon's diary by the pages written, the lore
// quiz's shelf by its questions, the
// truck, Mom's binder and Porygon's TV by the moments they have had, Oak's slips by the slips and
// apologies made, and Lenny by meeting him and the legends he wrote down; and the quizzes, Oak's
// word at dawn, Mom's sandwich and the unlocks only when the save lacks them, as a lost file does
const takenOnRestore = (key) => !KEPT_ON_RESTORE.includes(key)
const setIn = (record) => (record && typeof record === 'object' ? Object.values(record).filter((v) => v !== null && v !== undefined && v !== false).length : 0)
const lengthOf = (list) => (Array.isArray(list) ? list.length : 0)
const LACKING_ONLY = () => 0
const FURTHER_ALONG = {
  [ALPH_NOTEBOOK_KEY]: (notebook) => lengthOf(notebook?.entries),
  [RUMOURS_KEY]: (rumours) => setIn(rumours?.given) + setIn(rumours?.checked) + setIn(rumours?.restamped),
  [DIARY_KEY]: (diary) => Number(diary?.written) || lengthOf(diary?.pages),
  [LORE_QUIZ_SHELF_KEY]: lengthOf,
  [TRUCK_KEY]: setIn,
  [KADABRA_BINDER_KEY]: setIn,
  [PORYGON_TV_KEY]: setIn,
  [OAK_SLIPS_KEY]: (slips) => setIn(slips) + Object.values(slips && typeof slips === 'object' ? slips : {}).filter((v) => v === 'sorry').length,
  [LEGEND_FAN_KEY]: (fan) => (fan?.met === true) + lengthOf(fan?.told) + (fan?.done === true),
  [LORE_QUIZ_KEY]: LACKING_ONLY,
  [OAK_QUIZ_KEY]: LACKING_ONLY,
  [TYPE_QUIZ_KEY]: LACKING_ONLY,
  [OAK_DAWN_KEY]: LACKING_ONLY,
  [MOM_SANDWICH_KEY]: LACKING_ONLY,
  [UNLOCKED_KEY]: LACKING_ONLY,
}
const backupAhead = (key, saved, backup) => Object.hasOwn(FURTHER_ALONG, key) && (saved == null || FURTHER_ALONG[key](backup) > FURTHER_ALONG[key](saved))
// A few moments kept from the save within a key taken from the backup, or with none there, so
// each comes once: Mom's scarecrow as far along as either has it, the herbarium the further along,
// the garden's visitor of the later day, followed you already if it did, Shuckle's juice made,
// the first told and the day's made, though the juice held goes back with the backup, and the
// couriers' day and scout of the later day, as flown and sent
const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
const SCARECROW_ALONG = ['sent', 'told']
const guestDay = (guest) => (isRecord(guest) && typeof guest.day === 'string' ? guest.day : '')
const laterGuest = (backup, saved) => {
  const day = guestDay(saved?.guest)
  if (!day || day < guestDay(backup?.guest) || (day === guestDay(backup?.guest) && saved.guest.came !== true)) return backup?.guest
  return saved.guest
}
const dayOf = (one) => (isRecord(one) && typeof one.key === 'string' ? one.key : '')
const laterDay = (backup, saved) => (dayOf(saved) && dayOf(saved) >= dayOf(backup) ? saved : backup)
// The backup's garden trees, each picked on the later day of the two for its color, as is with no
// later one in the save
function laterTreePicks(backup, saved) {
  if (!Array.isArray(backup) || !Array.isArray(saved)) return backup
  const pickedOf = new Map(saved.filter((tree) => isRecord(tree) && typeof tree.picked === 'string').map((tree) => [tree.color, tree.picked]))
  const trees = backup.map((tree) => (isRecord(tree) && pickedOf.get(tree.color) > (tree.picked ?? '') ? { ...tree, picked: pickedOf.get(tree.color) } : tree))
  return trees.some((tree, i) => tree !== backup[i]) ? trees : backup
}
const CARRIED_ON_RESTORE = {
  [COURIER_WORK_KEY]: (backup, saved) => {
    const day = laterDay(backup?.day, saved?.day)
    const scout = laterDay(backup?.scout, saved?.scout)
    const carried = { ...(day !== backup?.day ? { day } : {}), ...(scout !== backup?.scout ? { scout } : {}) }
    return Object.keys(carried).length > 0 ? { ...(isRecord(backup) ? backup : {}), ...carried } : backup
  },
  // A backup from before the helpers, its work carried on with no berries picked counted, counts
  // them as its garden had to have its beds, so a change made later never counts them from none
  [GARDEN_WORK_KEY]: (backup, saved, data) => {
    const scarecrow = SCARECROW_ALONG.findLast((state) => state === saved?.scarecrow || state === backup?.scarecrow)
    const herbarium = furtherHerbarium(backup?.herbarium, saved?.herbarium)
    const guest = laterGuest(backup, saved)
    const carried = { ...(scarecrow && scarecrow !== backup?.scarecrow ? { scarecrow } : {}), ...(herbarium !== backup?.herbarium ? { herbarium } : {}), ...(guest !== backup?.guest ? { guest } : {}) }
    if (Object.keys(carried).length === 0) return backup
    const kept = isRecord(backup) ? backup : {}
    const picked = Number.isFinite(kept.picked) ? 0 : pickedFor(bedsSaved(data[GARDEN_PLOTS_KEY] ?? data[GARDEN_KEY]))
    return { ...kept, ...(picked > 0 ? { picked } : {}), ...carried }
  },
  // Kurt's box, the trees picked today and the garden's trees' last picked days kept as the later of
  // the two has them, so his gift isn't told again, nor a tree picked twice a day
  [APRICORNS_KEY]: (backup, saved) => {
    const met = typeof backup?.met === 'string' ? backup.met : typeof saved?.met === 'string' ? saved.met : null
    const before = isRecord(backup?.picked) ? backup.picked : {}
    const after = isRecord(saved?.picked) ? saved.picked : {}
    const picked = Object.fromEntries([...new Set([...Object.keys(before), ...Object.keys(after)])].map((place) => [place, typeof after[place] === 'string' && !(before[place] >= after[place]) ? after[place] : before[place]]))
    const garden = laterTreePicks(backup?.garden, saved?.garden)
    const carried = { ...(met !== (backup?.met ?? null) ? { met } : {}), ...(JSON.stringify(picked) !== JSON.stringify(before) ? { picked } : {}), ...(garden !== backup?.garden ? { garden } : {}) }
    return Object.keys(carried).length > 0 ? { ...(isRecord(backup) ? backup : {}), ...carried } : backup
  },
  // The higher of the two counts of the forge's balls ever made, and the later day of its last, so its
  // first ball isn't told again, nor a second made the same day
  [FORGE_WORK_KEY]: (backup, saved) => {
    const total = Math.max(Number(backup?.made?.total) || 0, Number(saved?.made?.total) || 0)
    const days = [backup?.made?.day, saved?.made?.day].filter((day) => typeof day === 'string').sort()
    const day = days.at(-1) ?? null
    if (total === (backup?.made?.total ?? 0) && day === (backup?.made?.day ?? null)) return backup
    const record = isRecord(backup) ? backup : {}
    return { ...record, made: { ...(isRecord(record.made) ? record.made : {}), total, day } }
  },
  [BERRY_JUICE_KEY]: (backup, saved) => {
    const made = Math.max(Number(backup?.made) || 0, Number(saved?.made) || 0)
    return made > 0 ? { ...(isRecord(backup) ? backup : {}), made, day: isRecord(saved) && typeof saved.day === 'string' ? saved.day : backup?.day } : backup
  },
}
async function carried($, key, data) {
  return CARRIED_ON_RESTORE[key](data[key], await $.store.get(key), data)
}
// Mew found under the truck, but no Mew of yours in the box put back: the truck as the backup had
// it, so Mew can be found there again, never lost to a restore
const ownMew = (stats) => isRecord(stats?.mew) && !stats.mew.guest
const mewLost = (truck, stats) => isRecord(truck) && Number.isFinite(truck.found) && !ownMew(stats)
// Professor Oak's slip over Pikablu or Gorochu, its news as play/mixups.js tells it, that the
// backup's news brings back once the save has him owning up to it, left out
const SLIP_NEWS = 'mixup:'
const slipOwned = (news, slips) => typeof news === 'string' && news.startsWith(SLIP_NEWS) && isRecord(slips) && slips[news.slice(SLIP_NEWS.length)] === 'sorry'
async function dropOwnedSlips($) {
  const news = await $.store.get(OAK_NEWS_KEY)
  const slips = await $.store.get(OAK_SLIPS_KEY)
  if (Array.isArray(news) && news.some((one) => slipOwned(one, slips))) await $.store.set(OAK_NEWS_KEY, news.filter((one) => !slipOwned(one, slips)))
}
async function writeKeys($, data) {
  const kept = {}
  for (const key of Object.keys(CARRIED_ON_RESTORE)) kept[key] = await carried($, key, data)
  for (const key of await $.store.keys()) if (takenOnRestore(key) && !Object.hasOwn(data, key) && kept[key] === undefined) await $.store.delete(key)
  for (const [key, value] of Object.entries({ ...data, ...kept })) {
    if (value === undefined) continue
    if (takenOnRestore(key) || backupAhead(key, await $.store.get(key), value)) await $.store.set(key, value)
  }
  await dropOwnedSlips($)
  if (!mewLost(await $.store.get(TRUCK_KEY), data[STATS_KEY])) return
  if (data[TRUCK_KEY] === undefined) await $.store.delete(TRUCK_KEY)
  else await $.store.set(TRUCK_KEY, data[TRUCK_KEY])
}
async function writeBack($, slot) {
  // The backup put back read whole, the others only for when each was made
  const [restored] = (await listBackups($, true, (name) => name === slot)).slots
  if (!restored) return null
  const { slots } = await listBackups($, null)
  // Not written means the newest backup holds the save as it stands already
  const { slot: written, newestAt } = await backUp($, { keep: slot })
  const savedTo = written ?? slots.find((b) => b.at === newestAt)?.slot ?? slots[0].slot
  try {
    await $.store.set(RESTORED_AT_KEY, { restoring: await $.clock.now(), slot })
    await writeKeys($, restored.data)
    await $.store.set(RESTORED_AT_KEY, await $.clock.now())
  } catch (err) {
    // Stopped partway, the save as the store holds it is loaded everywhere, nothing waiting on it
    await $.store.set(RESTORED_AT_KEY, await $.clock.now()).catch(() => null)
    throw Object.assign(new Error(String(err?.message ?? err)), { savedTo })
  }
  return { restored, savedTo }
}
