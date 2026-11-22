// The debug probe: while /pokemon debug is on, every PROBE_TICKS the session takes a sample, added
// to the store under probe a minute's worth at a time, of how its last stretch went, so a desktop slow to draw can be told from a
// mod slow to tick: the ticks run against the time gone by, the frames the scene put out and
// those held back for a frame not drawn yet, the draws of the pane and the band the desktop
// asked for, how long after a frame its draw came, and the Clients that failed. The newest PROBE_SAMPLES are kept, ten minutes of them.

import { TICK_MS } from '../constants.js'
import { S } from '../state.js'
import { stopDrawPerf } from './drawperf.js'

const PROBE_TICKS = 5000 / TICK_MS
const PROBE_SAMPLES = 120

const fresh = (at) => ({ at, ticks: 0, frames: 0, held: 0, pane: 0, band: 0, lagged: 0, lagMs: 0, maxLagMs: 0, faults: 0, frameAt: null })

// The probe on, from at, or off; turned on, the draws' timing starts over
export function setProbe(on, at) {
  if (!on) stopDrawPerf(at ?? S.nowMs)
  S.probe = on ? fresh(at) : null
}

export function probeTick() {
  if (S.probe) S.probe.ticks += 1
}

// A frame put out, timed from the first one no draw has shown yet
export function probeFrame() {
  if (!S.probe) return
  S.probe.frames += 1
  S.probe.frameAt ??= Date.now()
}

// A frame held back for one the desktop hasn't drawn yet
export function probeHeld() {
  if (S.probe) S.probe.held += 1
}

// A draw the desktop asked for, of kind pane or band
export function probeDraw(kind) {
  if (!S.probe) return
  S.probe[kind] += 1
  if (S.probe.frameAt === null) return
  const lag = Date.now() - S.probe.frameAt
  S.probe.frameAt = null
  S.probe.lagged += 1
  S.probe.lagMs += lag
  S.probe.maxLagMs = Math.max(S.probe.maxLagMs, lag)
}

export function probeFault() {
  if (S.probe) S.probe.faults += 1
}

// The stretch since the last sample, kept as one, and a fresh one started; saved once
// PROBE_WRITE_SAMPLES have gathered, a minute's worth
const PROBE_WRITE_SAMPLES = 12
const unsaved = []
export async function saveProbe($) {
  if (!S.probe || S.tick % PROBE_TICKS !== 0) return
  // Debug turned off in another session stops this one's probe too
  if ((await $.store.get('debug')) !== true) {
    S.probe = null
    unsaved.length = 0
    return
  }
  const p = S.probe
  const now = await $.clock.now()
  S.probe = fresh(now)
  const wallMs = now - p.at
  const sample = {
    at: now,
    wallMs,
    ticks: p.ticks,
    ticksDue: Math.round(wallMs / TICK_MS),
    frames: p.frames,
    held: p.held,
    pane: p.pane,
    band: p.band,
    avgLagMs: p.lagged > 0 ? Math.round(p.lagMs / p.lagged) : null,
    maxLagMs: p.maxLagMs,
    faults: p.faults,
    working: S.turnRunning,
    wild: S.wild?.phase ?? null,
    attacking: Boolean(S.attack || S.wild?.attack),
  }
  // The samples wait here and go in a few at a time: a write is the whole save's, and one every
  // sample was the most often the mod wrote it
  unsaved.push(sample)
  if (unsaved.length < PROBE_WRITE_SAMPLES) return
  const saved = await $.store.get('probe')
  await $.store.set('probe', [...(Array.isArray(saved) ? saved : []), ...unsaved.splice(0)].slice(-PROBE_SAMPLES))
}
