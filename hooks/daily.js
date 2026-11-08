// The mon of the day: one wild species not caught before the day began, a middle form of three
// only once its first form was, picked by the day alone so every session agrees on it with
// nothing saved, which turns up in DAILY_SHARE of the day's encounters until it's caught

import { encounterOf, isCaught, waitsOn, WILD } from './dex.js'
import { dayKey } from './journal.js'
import { displayName } from './names.js'
import { t } from './i18n.js'

const DAILY_SHARE = 1 / 8

// Day keys sort as dates, so a catch on an earlier day keys lower
const caughtBefore = (entry, day) => isCaught(entry) && dayKey(entry.caught) < day
const hashOf = (text) => [...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)

// The day's species at now, or null once every wild one is caught. A middle form still waiting
// on its first passes the day on to the next one ready, so the others' days stay as they were.
export function monOfDay(dex, now) {
  const day = dayKey(now)
  const pool = WILD.filter((key) => !caughtBefore(dex[key], day))
  const ready = (key) => !waitsOn(key) || caughtBefore(dex[waitsOn(key)], day)
  const start = hashOf(day) % pool.length
  return pool.map((_, i) => pool[(start + i) % pool.length]).find(ready) ?? null
}

// Whether key is the day's species, not caught yet
export const isDailyDue = (dex, now, key) => key === monOfDay(dex, now) && !isCaught(dex[key])

// An encounter with the day's species, DAILY_SHARE of the time while it's still to catch
export function dailyPick(dex, now, random) {
  const key = monOfDay(dex, now)
  if (!key || !isDailyDue(dex, now, key) || random() >= DAILY_SHARE) return null
  return { ...encounterOf(key), daily: true }
}

// The Pokédex's line on it, or null with none left
export function dailyLine(dex, now) {
  const key = monOfDay(dex, now)
  if (!key) return null
  return t(isCaught(dex[key]) ? '🌟 Mon of the day: {name}, caught ✓' : '🌟 Mon of the day: {name}, turning up more often today.', { name: displayName(key) })
}
