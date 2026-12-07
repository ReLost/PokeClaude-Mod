// Unown's letters, a long hunt at the Ruins of Alph: each Unown met is one of the letters its
// panels have opened, and the Unown Report, kept under unown, holds every letter caught, the one
// the Box's Unown shows, and the day the last of the 26 came.
import { rnd } from './effects/draw.js'
import { S } from './state.js'

export const LETTERS = 'abcdefghijklmnopqrstuvwxyz'.split('')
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
// The letter of an Unown met, picked by its seed from those open
export const letterFor = (seed, open = openLetters()) => open[Math.floor(rnd(seed, 0, 26) * open.length)]

// The Report as saved: when each letter was first caught, the letter shown, and when it was full
export function reportOf(saved) {
  const caught = Object.fromEntries(LETTERS.filter((letter) => Number.isFinite(saved?.caught?.[letter])).map((letter) => [letter, saved.caught[letter]]))
  const shown = LETTERS.includes(saved?.shown) && caught[saved.shown] ? saved.shown : (Object.keys(caught)[0] ?? null)
  return { caught, shown, fullAt: Number.isFinite(saved?.fullAt) ? saved.fullAt : null }
}
export const lettersCaught = (report) => Object.keys(report.caught).length
export const isFull = (report) => lettersCaught(report) === LETTERS.length
// A letter caught into the Report, the first shown, and the day the last came
export function withLetter(report, letter, at) {
  const caught = { ...report.caught, [letter]: report.caught[letter] ?? at }
  const next = { ...report, caught, shown: report.shown ?? letter }
  return isFull(next) && next.fullAt === null ? { ...next, fullAt: at } : next
}
export const letterName = (letter) => 'Unown ' + letter.toUpperCase()
