import { MEDAL_TIERS, typeMedals } from './card.js'
import { DEX, dexNumber, isCaught } from './dex.js'
import { dexInfoLines } from './dexinfo.js'
import { displayName } from './names.js'
import { pagesWithin } from './pages.js'
import { stillSvg } from './paint.js'
import { dexEntryLines } from './texts.js'

// The Pokédex pane's pages, for play/: the gen 1 mons in dex order, as many to a page
// as the pane has room for. A caught mon shows in its colors, shiny if caught shiny, and
// every other mon as a silhouette, lighter once seen.

const SEEN_SHADE = 0x9a9ab0
const UNSEEN_SHADE = 0x4a4a5a
// The characters a page's pictures may take, under the 100,000 a drawn tree may hold. A
// mon's SVG takes up to 7,000 in color and about 500 as a silhouette.
export const PAGE_BUDGET = 80000

// A character cell's width over its height on the desktop, and the rows the pane gives the
// count, the arrows, and the entry around the grid
const CELL_ASPECT = 0.45
const AROUND_GRID_ROWS = 14
// About how many columns wide a mon's cell is, and the fewest across
const CELL_COLUMNS = 11
const FEWEST_ACROSS = 3

// The most mons a page of the Pokédex or the box shows, however big the pane: the desktop
// draws the whole pane again on every change, a click's included, and fewer pictures make
// that quicker
const PAGE_MONS = 40
export const pageFit = (grid) => Math.min(PAGE_MONS, grid.across * grid.down)

// The grid for a pane columns wide and rows tall: cells about CELL_COLUMNS wide across it,
// and as many rows of them as fit under the rest. A cell is as tall as its picture, nearly
// square, with a row for its number and one between.
export function dexGrid(columns, rows) {
  const across = Math.max(FEWEST_ACROSS, Math.floor(columns / CELL_COLUMNS))
  const cellRows = Math.ceil((columns / across) * CELL_ASPECT) + 2
  return { across, down: Math.max(1, Math.floor((rows - AROUND_GRID_ROWS) / cellRows)) }
}

const pictureOf = (dex, key) => {
  const entry = dex[key] && typeof dex[key] === 'object' ? dex[key] : null
  if (isCaught(entry)) return stillSvg(key, entry.shiny ? 'shiny' : 'default')
  return stillSvg(key, 'default', entry ? SEEN_SHADE : UNSEEN_SHADE)
}

// The dex in pages of at most fit mons, each page's pictures within PAGE_BUDGET
export const dexPages = (dex, fit) => pagesWithin(DEX, fit, (key) => pictureOf(dex, key).length, PAGE_BUDGET)

// A mon's cell: its number, its name once met, its picture, and its entry, the lines of
// dexinfo.js after the first, with the entry's text from flavorLine
function entryOf(dex, key, flavorLine) {
  const label = '#' + String(dexNumber(key)).padStart(3, '0')
  const alt = dex[key] && typeof dex[key] === 'object' ? displayName(key) : label + ' ???'
  const [head, ...met] = dexEntryLines(dex, key)
  return { key, label, alt, svg: pictureOf(dex, key), detail: [head, ...dexInfoLines(dex, key, flavorLine), ...met] }
}

// How far along the Pokédex is: caught of all as a bar, how many seen are still to catch,
// and the Type Medal nearest its next tier, as the Trainer Card counts them
const BAR = 20
function dexGoals(dex, seen, caught) {
  const filled = Math.round((caught / DEX.length) * BAR)
  const lines = ['█'.repeat(filled) + '░'.repeat(BAR - filled) + ' ' + Math.round((caught / DEX.length) * 100) + '%']
  if (seen > caught) lines.push(seen - caught + ' seen but not caught yet. Click one to see how to get it.')
  const next = typeMedals(dex)
    .filter((m) => m.tier !== 'gold')
    .map((m) => {
      const tier = m.tier === null ? 0 : MEDAL_TIERS.indexOf(m.tier) + 1
      return { ...m, next: MEDAL_TIERS[tier], left: m.goals[tier] - m.caught }
    })
    .sort((a, b) => a.left - b.left || a.type.localeCompare(b.type))[0]
  if (next) lines.push('Next Type Medal: ' + next.type + ' ' + next.next + ', ' + next.left + ' more ' + next.type + ' species to catch.')
  return lines
}

// The page holding the mon first, or the first page, with each page's first mon so the
// arrows can turn to the next or the last
export function dexPage(dex, fit, first = null, flavorLine = () => null) {
  const pages = dexPages(dex, fit)
  const page = Math.max(0, pages.findIndex((keys) => keys.includes(first)))
  const met = DEX.filter((key) => dex[key] && typeof dex[key] === 'object')
  const caught = met.filter((key) => isCaught(dex[key])).length
  return {
    page,
    pages: pages.length,
    firsts: pages.map((keys) => keys[0]),
    head: 'Seen ' + met.length + ', caught ' + caught + ' of ' + DEX.length + '.',
    goals: dexGoals(dex, met.length, caught),
    entries: pages[page].map((key) => entryOf(dex, key, flavorLine)),
  }
}
