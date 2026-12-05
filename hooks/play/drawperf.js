// While debug is on and a measure runs, how long each tab, the Pokémon tab, and the band take to
// draw and how big a tree each sends, for the Settings tab's Drawing section: timed inside each
// one's own drawing, never around it, as an await around a draw lets the scene move between its
// reads; a tab's kept tree drawn again counted as quick as it is. Nothing is timed till the
// section's Measure starts one, and a measure stops by itself after MEASURE_MS, its numbers kept.

import { S } from '../state.js'
import { BAG_PANE_ID, BOX_PANE_ID, CARD_PANE_ID, DEX_PANE_ID, ELM_PANE_ID, FRIENDS_PANE_ID, JOHTO_PANE_ID, LAB_PANE_ID, GARDEN_PANE_ID, GYMS_PANE_ID, JOURNAL_PANE_ID, MAP_PANE_ID, NEWS_PANE_ID, PANE_ID, PARTY_PANE_ID, SETTINGS_PANE_ID, YEAR_PANE_ID } from './panes.js'

export const BAND_DRAW = 'band'
const MEASURE_MS = 2 * 60 * 1000

export const measuring = () => S.drawPerfUntil !== null

// A measure started afresh at nowMs, the last one's numbers dropped
export function startDrawPerf(nowMs) {
  S.drawPerf = new Map()
  S.drawPerfSince = nowMs
  S.drawPerfUntil = nowMs + MEASURE_MS
}

// The measure under way stopped at nowMs, its numbers kept to read
export function stopDrawPerf(nowMs) {
  if (!measuring()) return
  S.drawPerfUntil = null
  S.drawPerfEnded = nowMs
}

// Whether the Drawing section has new numbers to show at nowMs: while a measure runs, and once
// as it runs out, which stops it
export function drawPerfDue(nowMs) {
  if (!measuring()) return false
  if (nowMs >= S.drawPerfUntil) stopDrawPerf(S.drawPerfUntil)
  return true
}

// The seconds the measure under way has left at nowMs
export const measureLeft = (nowMs) => Math.max(0, Math.ceil((S.drawPerfUntil - nowMs) / 1000))
// Read as drawn, as the pane ids come from a module that may still be loading as this one does
const names = () => ({
  [PANE_ID]: 'Pokémon',
  [BAND_DRAW]: 'Band',
  [DEX_PANE_ID]: 'Pokédex',
  [BOX_PANE_ID]: 'Box',
  [JOURNAL_PANE_ID]: 'Journal',
  [YEAR_PANE_ID]: 'Year',
  [BAG_PANE_ID]: 'Bag',
  [SETTINGS_PANE_ID]: 'Settings',
  [NEWS_PANE_ID]: "What's new",
  [GARDEN_PANE_ID]: 'Garden',
  [GYMS_PANE_ID]: 'Gyms',
  [MAP_PANE_ID]: 'Map',
  ranch: 'Ranch',
  ranchband: 'Ranch on the band',
  [PARTY_PANE_ID]: 'Party',
  [CARD_PANE_ID]: 'Trainer Card',
  [FRIENDS_PANE_ID]: 'Friends',
  [LAB_PANE_ID]: 'Lab',
  [JOHTO_PANE_ID]: 'Johto',
  [ELM_PANE_ID]: 'Elm',
})

// A draw of id that began at started, its tree as drawn, which it answers. The tree's size is
// weighed once every KB_EVERY_MS at most, as weighing the scene's pictures on every draw would
// slow the drawing it times.
const KB_EVERY_MS = 5000
export function drawTimed(id, started, tree) {
  if (!measuring() || started === undefined) return tree
  const ms = Date.now() - started
  const was = S.drawPerf.get(id) ?? { draws: 0, totalMs: 0, maxMs: 0, kb: 0, kbAt: null }
  const weigh = was.kbAt === null || started - was.kbAt >= KB_EVERY_MS
  const kb = weigh ? JSON.stringify(tree ?? null).length / 1024 : was.kb
  S.drawPerf.set(id, { draws: was.draws + 1, totalMs: was.totalMs + ms, maxMs: Math.max(was.maxMs, ms), kb, kbAt: weigh ? started : was.kbAt })
  return tree
}

// The draws timed by the last measure, most time first: each one's name, draws a minute, the
// mean and longest ms, and the size of its last tree in KB
export function drawPerfRows(nowMs) {
  const minutes = Math.max(1 / 60, measuredMs(nowMs) / 60000)
  return [...S.drawPerf.entries()]
    .toSorted(([, a], [, b]) => b.totalMs - a.totalMs)
    .map(([id, p]) => ({ name: names()[id] ?? id, perMinute: p.draws / minutes, meanMs: p.totalMs / p.draws, maxMs: p.maxMs, kb: p.kb }))
}

// How long the last measure has run, up to nowMs while it still does
export const measuredMs = (nowMs) => (measuring() ? nowMs : S.drawPerfEnded ?? nowMs) - (S.drawPerfSince ?? nowMs)
