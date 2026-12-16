// Celebi, the guardian of the forest who travels through time. Once you are Johto's Champion,
// Kurt calls about a strange ball brought to Goldenrod's Pokémon Center, the GS Ball, and asks
// to study it; KURT_DAYS later he calls again to give it back and send you to the shrine in Ilex
// Forest. There, once the journey or a trip comes by, Celebi comes out of it, and soon after
// you wake in the past: your first week, its mons echoing by, your first partner in its first
// form, all in sepia. Taking Celebi's offer back to today, in the evening, it joins you. From
// then, once a month, it takes you back to the latest day the time capsule kept a month or more
// before (capsule.js), for about half a day, till you go back with it: a day in the past stays
// till you take its offer, made on the next day at once if the day ended first. Cozy mode, with
// no journey, has the GS Ball open on its own COZY_BALL_DAYS into your journey.

import { DEX, isCaught } from './dex.js'
import { JOHTO_COZY_DAYS } from './johto.js'
import { dayKey } from './dates.js'

export const CELEBI = 'celebi'
export const CELEBI_LEVEL = 65
// The days Kurt keeps the GS Ball for his study
export const KURT_DAYS = 3
// The days into your journey that Cozy mode opens the GS Ball on: 90 after gen 2 comes
export const COZY_BALL_DAYS = JOHTO_COZY_DAYS + 90
export const SHRINE = 'Ilex Forest'
// How long a day in the past lasts before Celebi offers to take you back: your first week the
// whole working day, a month's day about half of one
export const FIRST_BACK_MS = 8 * 60 * 60 * 1000
export const MONTH_BACK_MS = 4 * 60 * 60 * 1000
// The first week your first memory gathers its echoes from
const FIRST_WEEK_DAYS = 7
// The most echoes of a memory
const ECHOES_KEPT = 12
// An echo comes by every ECHO_EVERY_MS of a memory, staying ECHO_STAYS_MS
export const ECHO_EVERY_MS = 9 * 60 * 1000
export const ECHO_STAYS_MS = 2 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000

// Celebi's story as saved: when Kurt took the GS Ball, when he gave it back, when Celebi came out
// of it, and when it joined you; the memory open now, { on, day, at }, the day you went back on,
// the day kept you went to, 'first' for your first week, and when, debug for one the debug
// command opened; and the days gone back to, { on, day }
export function celebiOf(saved) {
  const s = saved && typeof saved === 'object' ? saved : {}
  const at = (v) => (Number.isFinite(v) ? v : null)
  const memory = s.memory && typeof s.memory.on === 'string' && typeof s.memory.day === 'string' && Number.isFinite(s.memory.at) ? { on: s.memory.on, day: s.memory.day, at: s.memory.at, ...(s.memory.debug === true ? { debug: true } : {}) } : null
  const visits = Array.isArray(s.visits) ? s.visits.filter((v) => typeof v?.on === 'string' && typeof v?.day === 'string') : []
  return { kurtAt: at(s.kurtAt), ballAt: at(s.ballAt), metAt: at(s.metAt), joinedAt: at(s.joinedAt), memory, visits }
}

// Kurt's call due, as the story stands: his first once you are Champion, his second once his
// study is done
export function kurtCallDue(celebi, champion, now) {
  if (!champion || celebi.metAt !== null) return false
  if (celebi.kurtAt === null) return true
  return celebi.ballAt === null && now - celebi.kurtAt >= KURT_DAYS * DAY_MS
}
// The story with Kurt's call heard: the GS Ball taken for his study, or given back
export const withKurtCall = (celebi, now) => (celebi.kurtAt === null ? { ...celebi, kurtAt: now } : { ...celebi, ballAt: now })
// The day of Kurt's study of the GS Ball, 1 to KURT_DAYS, then KURT_DAYS + 1 once it is done and
// his call is yet to be heard; null while the ball isn't his. A clock behind his call, as another
// session's or one set back may be, counts as the first day
export const studyDay = (celebi, now) =>
  celebi.kurtAt === null || celebi.ballAt !== null ? null : Math.min(KURT_DAYS + 1, Math.max(1, Math.floor((now - celebi.kurtAt) / DAY_MS) + 1))
// Whether the GS Ball is in the Bag: given back by Kurt, Celebi not yet out of it
export const holdsGsBall = (celebi) => celebi.ballAt !== null && celebi.metAt === null

// How long a memory runs before Celebi offers to take you back
export const backAfter = (memory) => (memory.day === 'first' ? FIRST_BACK_MS : MONTH_BACK_MS)
// Whether Celebi offers to take you back now: once the memory has run its time, or at once on a
// day after the one it opened on
export const backOffered = (memory, now) => now - memory.at >= backAfter(memory) || dayKey(now) !== memory.on

// Your first partner, the mon you met first, as the box keeps when each was met
export function firstPartner(stats) {
  const met = Object.entries(stats ?? {}).filter(([, s]) => Number.isFinite(s?.met))
  return met.length === 0 ? null : met.reduce((first, entry) => (entry[1].met < first[1].met ? entry : first))[0]
}
// Your first week's mons, first seen in it, in their order, as the Pokédex keeps when each was
// first seen
export function firstWeekEchoes(dex, journeyStart) {
  return Object.entries(dex ?? {})
    .filter(([, entry]) => Number.isFinite(entry?.seen) && entry.seen >= journeyStart && entry.seen < journeyStart + FIRST_WEEK_DAYS * DAY_MS)
    .map(([mon, entry]) => ({ mon, at: entry.seen }))
    .toSorted((a, b) => a.at - b.at)
    .slice(0, ECHOES_KEPT)
}
// How many kinds you had caught by your first week's end, as the Pokédex keeps when each was
// first caught
export const firstWeekCaught = (dex, journeyStart) => DEX.filter((key) => isCaught(dex?.[key]) && dex[key].caught < journeyStart + FIRST_WEEK_DAYS * DAY_MS).length

// The echo coming by now, the memory's echoes in turn, or null between them
export function echoNow(echoes, memory, now) {
  if (echoes.length === 0) return null
  const since = now - memory.at
  if (since < 0 || since % ECHO_EVERY_MS >= ECHO_STAYS_MS) return null
  return echoes[Math.floor(since / ECHO_EVERY_MS) % echoes.length]
}

// A color in sepia, an old photograph's browns from dark to light by its brightness
const SEPIA = [[0x2c, 0x20, 0x16], [0xf4, 0xe4, 0xc4]]
const sepiaInks = new Map()
export function sepia(ink) {
  if (ink === null || ink === undefined) return ink
  let tinted = sepiaInks.get(ink)
  if (tinted === undefined) {
    const light = (((ink >> 16) & 255) * 0.3 + ((ink >> 8) & 255) * 0.59 + (ink & 255) * 0.11) / 255
    tinted = SEPIA[0].reduce((sum, low, k) => sum * 256 + Math.round(low + (SEPIA[1][k] - low) * light), 0)
    sepiaInks.set(ink, tinted)
  }
  return tinted
}
// An SVG's fills in sepia
export const sepiaSvg = (svg) => svg.replace(/fill="#([0-9a-fA-F]{6})"/g, (_, hex) => 'fill="#' + sepia(Number.parseInt(hex, 16)).toString(16).padStart(6, '0') + '"')
