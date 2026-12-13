// Professor Elm's line to the Ruins of Alph, a quicker way to the Unown letters still to catch:
// once a week his riddle, a Pokémon's name spelled in Unown, the letters caught in their colors
// and the rest in shadow, read by typing it; once a week a strange radio signal, a quarter of an
// hour to tune in, back once in a day or two when missed; and once a week a panel's sliding puzzle,
// taken on or not. Each brings a wild Unown of a letter still to catch; the signal, once the 26
// are in, ! and then ?, and once all 28 are, now and then a shiny one.
import { DEX, JOHTO_DEX } from './dex.js'
import { rnd } from './effects/draw.js'
import { displayName } from './names.js'
import { hasGlyph, lettersCaught, openLetters, openPanels, panelLetters, signsOpen } from './unown.js'

const HOUR_MS = 60 * 60 * 1000
const DAY_MS = 24 * HOUR_MS

// The letters still to catch of the panels open
export const lettersWanted = (report, caught) => openLetters(caught, report).filter((letter) => !hasGlyph(report, letter))
// The radio's too: those, and once the 26 are in, ! and ? still to catch, in that order
export const signalWanted = (report, caught) => [...lettersWanted(report, caught), ...signsOpen(report).filter((sign) => !hasGlyph(report, sign))]

// The riddle's names grow with the Report: up to 5 letters while it holds under 9, 5 to 7 under
// 18, and 7 or more after
export const RIDDLE_TRIES = 3
const NAME_LENGTHS = [[9, 3, 5], [18, 5, 7], [Infinity, 7, 12]]
const lengthsFor = (n) => NAME_LENGTHS.find(([below]) => n < below)
// A name as Unown spell it, A to Z alone, or null for one they can't, as Mr. Mime or Ho-Oh
export function spelled(mon) {
  const name = displayName(mon).toUpperCase()
  return /^[A-Z]+$/.test(name) ? name : null
}
// The week's riddle, by its seed: a mon the Pokédex has seen whose name holds a letter still to
// catch, its length as the Report has grown if one fits, and that letter, the one it brings
export function riddleFor(seed, report, seen, caught) {
  const wanted = lettersWanted(report, caught)
  const holds = (mon) => [...(spelled(mon) ?? '').toLowerCase()].some((letter) => wanted.includes(letter))
  const names = [...DEX, ...JOHTO_DEX].filter((mon) => seen.includes(mon) && holds(mon))
  const [, shortest, longest] = lengthsFor(lettersCaught(report))
  const fit = names.filter((mon) => spelled(mon).length >= shortest && spelled(mon).length <= longest)
  const pool = fit.length > 0 ? fit : names
  if (pool.length === 0) return null
  const mon = pool[Math.floor(rnd(seed, 0, 41) * pool.length)]
  const letters = [...new Set(spelled(mon).toLowerCase())].filter((letter) => wanted.includes(letter))
  return { mon, letter: letters[Math.floor(rnd(seed, 1, 41) * letters.length)] }
}
export const riddleRegion = (mon) => (JOHTO_DEX.includes(mon) ? 'Johto' : 'Kanto')
// Whether a typed answer reads the name, spaces and case aside
export const readsRiddle = (riddle, typed) => typed.replace(/\s+/g, '').toUpperCase() === spelled(riddle.mon)

// The signal lasts a quarter of an hour, longer with a reader at the Ruins; tuned in, or missed a
// second time, the next comes a week on, give or take half a day, and missed once, in one to two
// days, at another hour, half that with a reader
export const SIGNAL_MS = 15 * 60 * 1000
export const nextSignal = (at, tuned, seed, sooner = false) => at + (tuned ? 7 * DAY_MS + (rnd(seed, 2, 41) - 0.5) * DAY_MS : ((DAY_MS + rnd(seed, 3, 41) * DAY_MS) * (sooner ? 0.5 : 1)))
// With all 28 in, a week's signal comes now and then, by when it's due, bringing a shiny Unown;
// one missed comes back, and after six silent weeks one comes for sure
const SHINY_SIGNAL_ODDS = 1 / 4
export const SILENT_WEEKS_MOST = 6
export const shinySignalAirs = (at) => rnd(at, 5, 41) < SHINY_SIGNAL_ODDS
export const shinySignalDue = (signal) => signal.missed === true || (signal.silent ?? 0) >= SILENT_WEEKS_MOST || shinySignalAirs(signal.at)

// The week's panel to slide back together, by its seed: one open with letters still to catch
export function puzzlePanel(seed, report, caught) {
  const panels = openPanels(caught, report).filter((panel) => panelLetters(panel).some((letter) => !hasGlyph(report, letter)))
  return panels.length > 0 ? panels[Math.floor(rnd(seed, 4, 41) * panels.length)] : null
}
// A 3 by 3 puzzle, its tiles by place, 0 the gap, solved as 1 to 8 with the gap last. Shuffled
// by moves from solved, so it can always be solved.
export const PUZZLE_SIDE = 3
const SOLVED = [1, 2, 3, 4, 5, 6, 7, 8, 0]
const SHUFFLE_MOVES = 60
export const isSolved = (tiles) => tiles.every((tile, i) => tile === SOLVED[i])
const nextTo = (a, b) => Math.abs((a % PUZZLE_SIDE) - (b % PUZZLE_SIDE)) + Math.abs(Math.floor(a / PUZZLE_SIDE) - Math.floor(b / PUZZLE_SIDE)) === 1
// The tiles with the one at a place slid into the gap beside it, or as they were
export function slid(tiles, at) {
  const gap = tiles.indexOf(0)
  if (!nextTo(at, gap)) return tiles
  const moved = [...tiles]
  ;[moved[gap], moved[at]] = [moved[at], 0]
  return moved
}
// Whether tiles as saved are a puzzle that can be solved: each tile once, and an even count of
// pairs out of order, as moves from solved leave it; one that can't would be searched through whole
const solvable = (tiles) => Array.isArray(tiles) && tiles.length === SOLVED.length && SOLVED.every((tile) => tiles.includes(tile))
  && tiles.filter(Boolean).reduce((pairs, tile, i, numbered) => pairs + numbered.slice(i + 1).filter((after) => after < tile).length, 0) % 2 === 0
// The tiles to slide, in turn, on a shortest way back to solved, at most most of them: found by A*,
// each tile's steps from its own place the guess of the moves left, a guess never too many, so the
// first way to solved taken from the open ones is a shortest, as each is done with once taken
const placeOf = (tile) => (tile === 0 ? SOLVED.length - 1 : tile - 1)
const stepsHome = (tiles) => tiles.reduce((sum, tile, at) => sum + (tile === 0 ? 0 : Math.abs((at % PUZZLE_SIDE) - (placeOf(tile) % PUZZLE_SIDE)) + Math.abs(Math.floor(at / PUZZLE_SIDE) - Math.floor(placeOf(tile) / PUZZLE_SIDE))), 0)
export function slidesAhead(tiles, most) {
  if (!solvable(tiles)) return []
  // The open ones by cost, each cost's taken in the order they came, a cost's next the one at its
  // place in it
  const open = []
  const taken = []
  const add = (one) => (open[one.cost] ??= []).push(one)
  add({ tiles, moves: [], cost: stepsHome(tiles) })
  const done = new Set()
  for (let cost = 0; cost < open.length; ) {
    taken[cost] ??= 0
    if (taken[cost] >= (open[cost]?.length ?? 0)) {
      cost++
      continue
    }
    const here = open[cost][taken[cost]++]
    if (done.has(here.tiles.join())) continue
    done.add(here.tiles.join())
    if (isSolved(here.tiles)) return here.moves.slice(0, most)
    const gap = here.tiles.indexOf(0)
    for (let at = 0; at < here.tiles.length; at++) {
      if (!nextTo(at, gap)) continue
      const next = slid(here.tiles, at)
      if (done.has(next.join())) continue
      const moves = [...here.moves, here.tiles[at]]
      add({ tiles: next, moves, cost: moves.length + stepsHome(next) })
    }
  }
  return []
}
export function shuffled(seed) {
  let tiles = SOLVED
  let last = -1
  for (let i = 0; i < SHUFFLE_MOVES || isSolved(tiles); i++) {
    const gap = tiles.indexOf(0)
    const moves = tiles.map((_, at) => at).filter((at) => nextTo(at, gap) && at !== last)
    const at = moves[Math.floor(rnd(seed, 5 + i, 41) * moves.length)]
    last = gap
    tiles = slid(tiles, at)
  }
  return tiles
}
