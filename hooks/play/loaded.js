// The save loads as a session starts, and is ready once the start has settled it: the mon
// on show unparked, the meters caught up with the time the session was closed. A hook
// arriving before that, as the end of the turn the mod was turned on in can, would count on
// the defaults, Abra and an empty box, or on a mon not yet unparked, and write them into the
// save. What reads or writes the save waits for it instead.

import { S } from '../state.js'

let markLoaded
const loading = new Promise((resolve) => {
  markLoaded = resolve
})

export function saveLoaded() {
  S.saveLoaded = true
  markLoaded()
}

// Resolves once the save is loaded, however long that takes, for work done in the background
export const untilLoaded = () => loading

// Whether the save is loaded, waiting up to LOAD_WAIT_MS for it, for a hook the engine
// waits on, which must not wait on a session that never starts. Once a wait ran out, as
// when the start failed, no hook waits again.
const LOAD_WAIT_MS = 5000
let waitedOut = false
export async function loadedWithin($) {
  if (S.saveLoaded || waitedOut) return S.saveLoaded
  await Promise.race([loading, $.clock.sleep(LOAD_WAIT_MS)])
  if (!S.saveLoaded) waitedOut = true
  return S.saveLoaded
}
