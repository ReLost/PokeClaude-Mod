// The save looked over, for /pokemon check and the Settings tab: its mons, its Pokédex, and its
// backups, healthy or with what's wrong named, so you can tell at a glance it's safe.

import { isCaught } from '../dex.js'
import { listBackups } from '../backups.js'
import { MONS } from '../sprites.js'
import { backupLine } from '../texts.js'

// A newest backup older than this is worth a word
const STALE_BACKUP_MS = 2 * 24 * 60 * 60 * 1000

// How long ago a moment was, in words, like "5 min ago" or "3 days ago"
export function agoWords(at, now) {
  const minutes = Math.max(0, Math.round((now - at) / 60000))
  if (minutes < 1) return 'just now'
  if (minutes < 60) return minutes + ' min ago'
  const hours = Math.round(minutes / 60)
  if (hours < 24) return hours + ' h ago'
  const days = Math.round(hours / 24)
  return days + (days === 1 ? ' day ago' : ' days ago')
}

// The save as the store holds it now: { healthy, summary, problems, backups }, backups the
// newest few as their lines
export async function saveHealth($) {
  const now = await $.clock.now()
  const problems = []
  const stats = await $.store.get('stats')
  const records = stats && typeof stats === 'object' && !Array.isArray(stats) ? Object.entries(stats) : []
  if (records.length === 0) problems.push('The box holds no mons.')
  const broken = records.filter(([name, record]) => !MONS.includes(name) || !record || typeof record !== 'object')
  if (broken.length > 0) problems.push(broken.length + (broken.length === 1 ? ' box entry is' : ' box entries are') + " unreadable and left aside: " + broken.map(([name]) => name).join(', ') + '.')
  const mons = records.filter(([name, record]) => MONS.includes(name) && record && typeof record === 'object' && !record.dead).length
  const dex = await $.store.get('dex')
  const caught = dex && typeof dex === 'object' ? Object.values(dex).filter(isCaught).length : 0
  if (!dex || typeof dex !== 'object') problems.push('The Pokédex is unreadable.')
  const { dir, slots } = await listBackups($)
  if (!dir) problems.push('No home folder to keep backups in.')
  else if (slots.length === 0) problems.push('No backups yet: /pokemon backup makes one.')
  else if (now - slots[0].at > STALE_BACKUP_MS) problems.push('The newest backup is ' + agoWords(slots[0].at, now) + ': /pokemon backup makes a fresh one.')
  const backups = slots.length === 0 ? 'no backups' : slots.length + (slots.length === 1 ? ' backup' : ' backups') + ', newest ' + agoWords(slots[0].at, now)
  const summary = mons + (mons === 1 ? ' mon' : ' mons') + ', ' + caught + ' of 151 caught, ' + backups
  return { healthy: problems.length === 0, summary, problems, backups: slots.slice(0, 5).map((s) => ({ slot: s.slot, at: s.at, line: backupLine(s) })), dir }
}

// /pokemon check: the save's health in a few lines
export async function checkCommand($) {
  const { healthy, summary, problems } = await saveHealth($)
  return { text: (healthy ? '✅ Your save is healthy: ' : '⚠ Your save: ') + summary + '.' + (problems.length > 0 ? '\n' + problems.join('\n') : '') }
}
