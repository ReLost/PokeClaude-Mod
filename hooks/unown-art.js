// Unown's letters drawn: A as frames-johto.js draws Unown, B to Z as frames-unown.js does. A wild
// Unown is drawn by its letter's own name, unlisted, so it shows its letter whichever one the Box's
// Unown shows.
import { eyeLetter } from './eyes.js'
import { SPRITES } from './frames.js'
import { JOHTO_SPRITES } from './frames-johto.js'
import { UNOWN_SPRITES } from './frames-unown.js'
import { addSprite } from './sprites.js'

export const letterSprite = (letter) => (letter === 'a' ? JOHTO_SPRITES.unown : UNOWN_SPRITES[letter])
// The name a letter is drawn by, measured with its eyes the first time it's asked for
export function letterKey(letter) {
  const key = 'unown_' + letter
  if (!SPRITES[key]) {
    addSprite(key, letterSprite(letter), false)
    eyeLetter(key, letter)
  }
  return key
}
// The name a wild mon is drawn by: an Unown's its letter's, any other's its own
export const wildDrawn = (wild) => (wild.letter ? letterKey(wild.letter) : wild.mon)
