// Whether the session shows on the desktop app, whose pane has buttons, tabs, and Professor Oak
// under the scene, or in a terminal alone, whose player has the commands, the band, and toasts.
// The words that point at a button or a tab name the command instead in a terminal. The desktop
// app may join a session after it starts, so the session counts as the desktop's from the first
// sign of it on: its surfaces as read, the desktop joining, or a draw there. A session counts as
// a terminal's only once a terminal is seen drawing it, and the desktop never: one nobody sees,
// as a -p run, or the desktop app's before it joins, has the desktop's words and nothing a
// terminal alone does.

import { S } from './state.js'

export const onDesktop = () => S.desktopOn

// A terminal's session: a terminal seen, and the desktop not
export const inTerminal = () => S.terminalOn && !S.desktopOn

// The words for the session's surface: the terminal's naming the commands in a terminal's
// session, the desktop's in any other, unless wordsFor asks for one of them
export const bySurface = (desktop, terminal) => ((S.wordsFor ? S.wordsFor === 'terminal' : inTerminal()) ? terminal : desktop)

// An entry's words, as Professor Oak's: says, or term where it has one for a terminal
export const termWords = ({ says, term }) => (term ? bySurface(says, term) : says)

// What words() says as the surface named has it, desktop or terminal, whatever the session's is,
// as Professor Oak's notes keep both
export function wordsFor(surface, words) {
  const was = S.wordsFor
  S.wordsFor = surface
  try {
    return words()
  } finally {
    S.wordsFor = was
  }
}

// A draw or a join on a surface, the desktop's marking the session as the desktop's, and a
// terminal's as a terminal's unless the desktop is there too
export function seenOn(surface) {
  if (surface === 'desktop') S.desktopOn = true
  if (surface === 'terminal') S.terminalOn = true
}

// The session's surfaces read now, a refused read leaving it as it was
export async function readSurfaces($) {
  for (const surface of await $.session.surfaces().catch(() => [])) seenOn(surface)
}
