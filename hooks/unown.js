// Unown's letters, a long hunt at the Ruins of Alph: each Unown met is one of the letters its
// panels have opened, and the Unown Report, kept under unown, holds every letter caught, the one
// the Box's Unown shows, the day the last of the 26 came, and each one caught shiny. With the 26
// in, ! and ? come too, the inner chamber's two, and the Report holds 28.
import { rnd } from './effects/draw.js'
import { S } from './state.js'

export const LETTERS = 'abcdefghijklmnopqrstuvwxyz'.split('')
export const SIGNS = ['!', '?']
export const GLYPHS = [...LETTERS, ...SIGNS]
// The Ruins' four panels, each opened by catching its mon, as in Gold and Silver, the spiral's by
// Omastar, so an Omanyte raised to it, Omanyte's before (was, as a puzzle saved then names it); in
// Cozy mode, where Ho-Oh never comes, its panel opens once every other letter is in the Report
export const PANELS = [
  { mon: 'kabuto', from: 'a', to: 'k' },
  { mon: 'omastar', was: 'omanyte', from: 'l', to: 'r' },
  { mon: 'aerodactyl', from: 's', to: 'w' },
  { mon: 'hooh', from: 'x', to: 'z', cozyByLetters: true },
]
export const panelLetters = ({ from, to }) => LETTERS.slice(LETTERS.indexOf(from), LETTERS.indexOf(to) + 1)
export const panelOpen = (panel, caught = S.caughtKinds, report = S.unown) =>
  caught.includes(panel.mon) || (S.cozy && Boolean(panel.cozyByLetters) && LETTERS.every((letter) => panelLetters(panel).includes(letter) || Number.isFinite(report?.caught?.[letter])))
export const openPanels = (caught = S.caughtKinds, report = S.unown) => PANELS.filter((panel) => panelOpen(panel, caught, report))
// The letters an Unown met may be: those of the panels open, or A alone before any is
export function openLetters(caught = S.caughtKinds, report = S.unown) {
  const open = openPanels(caught, report).flatMap(panelLetters)
  return open.length > 0 ? open : ['a']
}
// The letter of an Unown met, picked by its seed from those open, or now and then, once the 26
// are in, a ! or a ?
const SIGN_ODDS = 1 / 20
export const letterFor = (seed, open = openLetters(), report = S.unown) =>
  isFull(report) && rnd(seed, 1, 26) < SIGN_ODDS ? SIGNS[Math.floor(rnd(seed, 2, 26) * SIGNS.length)] : open[Math.floor(rnd(seed, 0, 26) * open.length)]

// The Report as saved: when each letter was first caught, the letter shown, when it was full, and
// when each caught shiny was
const timesOf = (saved, among = GLYPHS) => Object.fromEntries(among.filter((glyph) => Number.isFinite(saved?.[glyph])).map((glyph) => [glyph, saved[glyph]]))
export function reportOf(saved) {
  const caught = timesOf(saved?.caught)
  const shown = GLYPHS.includes(saved?.shown) && Number.isFinite(caught[saved.shown]) ? saved.shown : (Object.keys(caught)[0] ?? null)
  return { caught, shown, fullAt: Number.isFinite(saved?.fullAt) ? saved.fullAt : null, shiny: timesOf(saved?.shiny, Object.keys(caught)) }
}
export const lettersCaught = (report) => Object.keys(report.caught).length
export const hasGlyph = (report, glyph) => Number.isFinite(report.caught[glyph])
export const caughtShiny = (report, letter) => Number.isFinite(report.shiny?.[letter])
const holds = (report, glyphs) => glyphs.every((glyph) => hasGlyph(report, glyph))
// Full with the 26, the Master Ball's; whole with ! and ? too
export const isFull = (report) => holds(report, LETTERS)
export const isWhole = (report) => holds(report, GLYPHS)
// ! and ?, in reach once the 26 are in; the Report's cells, the 26 and those
export const signsOpen = (report) => (isFull(report) ? SIGNS : [])
export const reportGlyphs = (report) => [...LETTERS, ...signsOpen(report)]
// A letter caught into the Report, the first shown, the day the last came, and a shiny one marked
export function withLetter(report, letter, at, shiny = false) {
  const caught = { ...report.caught, [letter]: report.caught[letter] ?? at }
  const next = { ...report, caught, shown: report.shown ?? letter, shiny: shiny ? { ...report.shiny, [letter]: report.shiny[letter] ?? at } : report.shiny }
  return isFull(next) && next.fullAt === null ? { ...next, fullAt: at } : next
}
export const letterName = (letter) => 'Unown ' + letter.toUpperCase()
