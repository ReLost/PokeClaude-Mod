import { dayKey } from '../dates.js'
import { nextSketch, sketchesOf, traceyHere } from '../sketch.js'
import { S } from '../state.js'
import { DEX_KEY, SKETCHES_KEY } from '../storekeys.js'

// Tracey's sketch of the day, at an answered turn's end, from 1.5.3: the first turn of a day of work
// while he's at the lab, the next kind added to his sketchbook. A day sketched already, here or in
// another session, reads nothing more in this one; a save that fails is tried again the next turn.
// The sketches saved stay as they are, one of a kind whose picture this session lacks too.
export async function sketchTurn($) {
  if (!traceyHere()) return
  const today = dayKey(await $.clock.now())
  if (S.sketchedDay === today) return
  const saved = await $.store.get(SKETCHES_KEY)
  const drawn = sketchesOf(saved)
  if (!drawn.some((one) => one.day === today)) {
    const dex = await $.store.get(DEX_KEY)
    const key = nextSketch(drawn, dex && typeof dex === 'object' ? dex : {}, S.orange.crew.drake.at)
    if (key) await $.store.set(SKETCHES_KEY, { drawn: [...(Array.isArray(saved?.drawn) ? saved.drawn : []), { key, day: today }] })
  }
  S.sketchedDay = today
}
