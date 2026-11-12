// The mod's toasts for what happens, as a catch, a level, or an item found. The first goes
// out at once, and any that come within GROUP_MS of it go out together after it, a line each
// in one toast, or as soon as the turn, command, or click that brought them ends, so a burst,
// like a catch with its item and a quest done, reads as two toasts at most. A small one, as
// an item found or a foe's move, is left out in Cozy mode, with the Important toasts setting,
// and while focus is on; a tip, see tips.js, waits out the Important toasts setting and focus. A reply to a button pressed goes out at once with replyToast,
// after what the press brought.

import { focusOn } from '../focus.js'
import { S } from '../state.js'

const GROUP_MS = 1500
let waiting = []
let open = false

export function toast($, text) {
  if (open) {
    waiting.push(text)
    return
  }
  $.ui.toast(text)
  holdOpen($)
}

// The window stays open while toasts keep coming in it, each group out as it closes
function holdOpen($) {
  open = true
  $.clock.after(GROUP_MS, () => {
    if (waiting.length === 0) {
      open = false
      return
    }
    // Taken first, so a toast that throws leaves the window to close as it should
    const text = waiting.join('\n')
    waiting = []
    holdOpen($)
    $.ui.toast(text)
  })
}

// What waits goes out now, as one, as a turn, a command, or a click ends, so all it brought
// reads as one toast with no wait
export function flushToasts($) {
  if (waiting.length === 0) return
  $.ui.toast(waiting.join('\n'))
  waiting = []
}

// The answer to a button pressed, out at once, after what the press brought, as an evolution
// it started
export function replyToast($, text) {
  flushToasts($)
  $.ui.toast(text)
}

// Whether the small toasts are left out now: in Cozy mode, with the Important toasts setting,
// or while focus is on
export const quietToasts = () => S.cozy || S.toastsImportant || focusOn()

// A small toast, left out while quietToasts says so
export function smallToast($, text) {
  if (!quietToasts()) toast($, text)
}
