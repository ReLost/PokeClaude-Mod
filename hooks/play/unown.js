// Unown's letters in play: the Unown Report read in as the save loads, a wild Unown's letter caught
// into it, the letter the Box's Unown shows picked from it, a panel at the Ruins of Alph told as
// its mon is caught, and the Report full, told by Professor Elm
import { eyeLetter } from '../eyes.js'
import { SPRITES } from '../frames.js'
import { t } from '../i18n.js'
import { displayName } from '../names.js'
import { forgetPictures } from '../paint.js'
import { forgetShapes } from '../past-art.js'
import { forgetKept } from '../rooms.js'
import { S } from '../state.js'
import { addSprite, forgetMeasures } from '../sprites.js'
import { isFull, LETTERS, letterName, lettersCaught, panelOpen, PANELS, reportOf, withLetter } from '../unown.js'
import { letterSprite } from '../unown-art.js'
import { note } from './journaling.js'
import { oakExplains } from './lore.js'
import { openDexPane, panesChanged } from './panes.js'
import { toast } from './toasts.js'
import { unownText } from '../texts.js'
import { bagNow } from './bag.js'
import { DEBUG_KEY, DEX_KEY, UNOWN_KEY } from '../storekeys.js'

// The Report read in as the save loads, Unown drawn as the letter it shows, A till one is caught
export async function loadUnown($) {
  S.unown = reportOf(await $.store.get(UNOWN_KEY))
  showLetter(S.unown.shown ?? 'a')
}
// The Report as another session left it, Unown drawn here as the letter it shows there
export async function syncUnown($) {
  const report = reportOf(await $.store.get(UNOWN_KEY))
  if (JSON.stringify(report) === JSON.stringify(S.unown)) return
  S.unown = report
  showLetter(report.shown ?? 'a')
  panesChanged()
}

// Unown drawn as the letter, everything drawn from its old one forgotten
function showLetter(letter) {
  const sprite = letterSprite(letter)
  if (SPRITES.unown === sprite) return
  addSprite('unown', sprite, false)
  eyeLetter('unown', letter)
  forgetPictures('unown')
  forgetMeasures('unown')
  forgetShapes('unown')
  forgetKept()
}

// A wild Unown's letter caught into the Report. Answers how many letters it holds, or null when
// it held this one already. The first letter caught is the one shown, and Professor Elm tells of
// the Report; the last brings his word of it full.
export async function reportLetter($, letter) {
  const was = reportOf(await $.store.get(UNOWN_KEY))
  S.unown = was
  if (was.caught[letter]) return null
  const report = withLetter(was, letter, S.nowMs)
  await $.store.set(UNOWN_KEY, report)
  S.unown = report
  showLetter(report.shown)
  const n = lettersCaught(report)
  // His word, which reads the Bag for the fossils it nudges you to
  if (n === 1) {
    await bagNow($)
    await oakExplains($, 'unown')
  }
  if (isFull(report) && was.fullAt === null) await reportFull($)
  // Cozy mode's Ho-Oh panel, woken by the letters
  for (const panel of PANELS) if (panelOpen(panel, S.caughtKinds, report) && !panelOpen(panel, S.caughtKinds, was)) tellPanel($, panel)
  panesChanged()
  return n
}

async function reportFull($) {
  note($, 'quest', t('Every Unown letter caught: the Unown Report is full'), 'unown')
  await oakExplains($, 'unown-full')
}

// /pokemon unown <letter>, or a letter pressed in the Report: the Box's Unown shows that letter
export async function pickLetter($, typed) {
  const letter = typed.toLowerCase()
  if (!LETTERS.includes(letter)) return { text: t('Unown come as the letters A to Z: /pokemon unown <letter> shows one you caught.') }
  const report = reportOf(await $.store.get(UNOWN_KEY))
  S.unown = report
  if (!report.caught[letter]) return { text: t("{name} isn't in your Unown Report yet.", { name: letterName(letter) }) }
  if (report.shown !== letter) {
    S.unown = { ...report, shown: letter }
    await $.store.set(UNOWN_KEY, S.unown)
    showLetter(letter)
    panesChanged()
  }
  return { text: t('Your Unown shows the letter {letter} now.', { letter: letter.toUpperCase() }) }
}

// /pokemon unown preview [full|off], while debug is on: the Pokédex, opened on Unown as though it
// were clicked, the room, and this reply show a Report of a dozen letters, or of all 26, in place
// of yours for this session, nothing saved
const PREVIEW_LETTERS = 'abcdefgkqrsx'
export async function previewCommand($, rest) {
  if ((await $.store.get(DEBUG_KEY)) !== true) return null
  if (rest === 'off') {
    S.unownPreview = null
    panesChanged()
    return { text: 'The Unown Report preview is over.' }
  }
  const full = rest === 'full'
  const at = await $.clock.now()
  const caught = Object.fromEntries((full ? LETTERS : [...PREVIEW_LETTERS]).map((letter) => [letter, at]))
  S.unownPreview = { caught, shown: 'q', fullAt: full ? at : null }
  S.dexPicked = 'unown'
  panesChanged()
  if (S.bandSurface === 'desktop') await openDexPane($, true)
  return { text: unownText(S.unownPreview, await panelCluesOf($)) + '\nA preview, nothing saved: the Pokédex shows it' + (full ? ', and your room its frame' : '') + '. /pokemon unown preview off ends it.' }
}

// The panels whose mons were caught between two reads of the Pokédex, told once the hunt for
// letters began
export function panelsOpened($, before, now) {
  if (lettersCaught(S.unown) === 0) return
  for (const panel of PANELS) {
    if (now.includes(panel.mon) && !before.includes(panel.mon)) tellPanel($, panel)
  }
}
function tellPanel($, panel) {
  toast($, '🗿 ' + t('Something stirred at the Ruins of Alph: the {mon} panel woke, and with it Unown {from} to {to}!', { mon: displayName(panel.mon), from: panel.from.toUpperCase(), to: panel.to.toUpperCase() }))
}
// What the panels' clues know: your Bag, for a fossil in it, and the kinds your Pokédex has seen
export async function panelCluesOf($) {
  const dex = await $.store.get(DEX_KEY)
  return { bag: await bagNow($), seen: Object.keys(dex && typeof dex === 'object' ? dex : {}) }
}
