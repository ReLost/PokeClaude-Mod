import { isCaught } from './dex.js'
import { SPRITES } from './frames.js'
import { S } from './state.js'

// Tracey's sketchbook, from 1.5.3: once the Orange League is won, Tracey stays on at Oak's lab and
// sketches one of your kinds a day of work, those first caught since he came first, then the rest
// by when they were first caught. Saved as the sketches made, each a kind and its day.

// Whether Tracey is at the lab: the Orange League won, and Cozy mode, with no islands, off
export const traceyHere = () => !S.cozy && Number.isFinite(S.orange.crew.drake?.at)

// The sketches as saved, each kind once, the first kept; one of a kind no longer shown dropped
export function sketchesOf(saved) {
  const drawn = Array.isArray(saved?.drawn) ? saved.drawn : []
  const kept = drawn.filter((one) => one && typeof one.key === 'string' && Object.hasOwn(SPRITES, one.key) && typeof one.day === 'string')
  return kept.filter((one, i) => kept.findIndex((other) => other.key === one.key) === i)
}

// The kinds caught that he can sketch, a picture of each held
export const sketchable = (dex) => Object.keys(dex).filter((key) => isCaught(dex[key]) && Object.hasOwn(SPRITES, key))

// The kind he sketches next, or null with every one sketched: the first caught since he came, since
// a time, then the first caught of the rest
export function nextSketch(drawn, dex, since) {
  const done = new Set(drawn.map((one) => one.key))
  const left = sketchable(dex).filter((key) => !done.has(key)).map((key) => ({ key, at: dex[key].caught }))
  const fresh = left.filter((one) => one.at >= since)
  return (fresh.length > 0 ? fresh : left).toSorted((a, b) => a.at - b.at)[0]?.key ?? null
}
