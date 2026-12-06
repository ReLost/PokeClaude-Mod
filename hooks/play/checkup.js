// The save looked over, for /pokemon check and the Settings tab: its mons, its Pokédex, and its
// backups, healthy or with what's wrong named, so you can tell at a glance it's safe.

import { caughtCountOf } from '../dex.js'
import { AHEAD_MS, listBackups, noteListed, VERSION_SLOT } from '../backups.js'
import { MONS } from '../sprites.js'
import { backupLine } from '../texts.js'
import { t } from '../i18n.js'
import { DEX_KEY, STATS_KEY } from '../storekeys.js'

// A newest backup older than this is worth a word, as is one dated a day or more ahead of the clock
// The newest backup not dated far ahead of the clock, else the newest
const newestOf = (slots, now) => slots.find((s) => s.at <= now + AHEAD_MS) ?? slots[0]
const STALE_BACKUP_MS = 2 * 24 * 60 * 60 * 1000

// How long ago a moment was, in words, like "5 min ago" or "3 days ago"
export function agoWords(at, now) {
  const minutes = Math.max(0, Math.round((now - at) / 60000))
  if (minutes < 1) return t('just now')
  if (minutes < 60) return t('{n} min ago', { n: minutes })
  const hours = Math.round(minutes / 60)
  if (hours < 24) return t('{n} h ago', { n: hours })
  const days = Math.round(hours / 24)
  return t(days === 1 ? '{n} day ago' : '{n} days ago', { n: days })
}

// The save as the store holds it now: { healthy, summary, problems, backups }, backups the
// newest few as their lines
export async function saveHealth($) {
  const now = await $.clock.now()
  const problems = []
  const stats = await $.store.get(STATS_KEY)
  const records = stats && typeof stats === 'object' && !Array.isArray(stats) ? Object.entries(stats) : []
  if (records.length === 0) problems.push(t('The box holds no mons.'))
  const broken = records.filter(([name, record]) => !MONS.includes(name) || !record || typeof record !== 'object')
  if (broken.length > 0) problems.push(t(broken.length === 1 ? '{n} box entry is unreadable and left aside: {names}.' : '{n} box entries are unreadable and left aside: {names}.', { n: broken.length, names: broken.map(([name]) => name).join(', ') }))
  const mons = records.filter(([name, record]) => MONS.includes(name) && record && typeof record === 'object' && !record.dead && !record.guest).length
  const dex = await $.store.get(DEX_KEY)
  const caught = dex && typeof dex === 'object' ? caughtCountOf(dex) : 0
  if (!dex || typeof dex !== 'object') problems.push(t('The Pokédex is unreadable.'))
  const { dir, slots } = await listBackups($)
  if (!dir) problems.push(t('No home folder to keep backups in.'))
  else if (slots.length === 0) problems.push(t('No backups yet: /pokemon backup makes one.'))
  else {
    // One kept for good before a version is never written over, so a clock wrong as it was made
    // can't be put right; the recent and daily ones are, by the next backup. Either way how old
    // the newest is is told too.
    if (slots.some((s) => !s.slot.startsWith(VERSION_SLOT) && s.at > now + AHEAD_MS)) problems.push(t('A backup is dated ahead of the clock: the next backup writes over it.'))
    if (now - newestOf(slots, now).at > STALE_BACKUP_MS) problems.push(t('The newest backup is {ago}: /pokemon backup makes a fresh one.', { ago: agoWords(newestOf(slots, now).at, now) }))
  }
  // The Settings tab lists these, each with its Restore
  noteListed(slots.slice(0, 5))
  const backups = slots.length === 0 ? t('no backups') : t(slots.length === 1 ? '{n} backup, newest {ago}' : '{n} backups, newest {ago}', { n: slots.length, ago: agoWords(newestOf(slots, now).at, now) })
  const summary = t(mons === 1 ? '{mons} mon, {caught} of 151 caught, {backups}' : '{mons} mons, {caught} of 151 caught, {backups}', { mons, caught, backups })
  return { healthy: problems.length === 0, summary, problems, backups: slots.slice(0, 5).map((s) => ({ slot: s.slot, at: s.at, line: backupLine(s) })), dir }
}

// /pokemon check: the save's health in a few lines
export async function checkCommand($) {
  const { healthy, summary, problems } = await saveHealth($)
  return { text: (healthy ? t('✅ Your save is healthy: ') : t('⚠ Your save: ')) + summary + '.' + (problems.length > 0 ? '\n' + problems.join('\n') : '') }
}
