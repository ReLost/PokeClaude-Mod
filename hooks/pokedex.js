import { DEX, dexNumber, hasShinyCharm, isCaught } from './dex.js'
import { dexInfoLines } from './dexinfo.js'
import { habitatCaught, HABITATS } from './habitats.js'
import { displayName } from './names.js'
import { pagesWithin } from './pages.js'
import { stillSvg } from './paint.js'
import { dexEntryLines } from './texts.js'
import { t } from './i18n.js'

// The Pokédex pane's pages, for play/: the gen 1 mons in dex order, as many to a page
// as the pane has room for. A caught mon shows in its colors, shiny if caught shiny, and
// every other mon as a silhouette, lighter once seen.

export const SEEN_SHADE = 0x9a9ab0
const UNSEEN_SHADE = 0x4a4a5a
// The characters a page's cells may take, under the 100,000 a drawn tree may hold: each mon's
// picture as the tree carries it, up to about 7,500 in color and 600 as a silhouette, and
// CELL_CHARS more for its cell, its number, and the spot over it. The map of Kanto under the
// Pokédex, when shown, takes its own length of it, and the rest of the tab, its entry, the
// types, and Fast Travel, stays within the 20,000 left.
export const PAGE_BUDGET = 80000
const CELL_CHARS = 450
// The characters a picture takes in a drawn tree, as JSON, and a grid's cell with it
export const drawnLength = (svg) => (svg ? JSON.stringify(svg).length : 0)
export const cellLength = (svg) => drawnLength(svg) + CELL_CHARS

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

// The dex in pages of at most fit mons, each page's cells within budget
export const dexPages = (dex, fit, budget = PAGE_BUDGET, keys = DEX) => pagesWithin(keys, fit, (key) => cellLength(pictureOf(dex, key)), budget)
// The mons the Pokédex shows: all of them, those still to catch, or those caught, as saved
export const DEX_SHOWS = ['all', 'missing', 'caught']
export const dexShowOf = (saved) => (DEX_SHOWS.includes(saved) ? saved : 'all')
export const DEX_SHOW_WORDS = { all: 'All', missing: 'Missing', caught: 'Caught' }
// The orders the Pokédex comes in: by number, or by habitat, each habitat's mons on pages of
// their own under its name, as saved
export const DEX_ORDERS = ['number', 'habitat']
export const dexOrderOf = (saved) => (DEX_ORDERS.includes(saved) ? saved : 'number')
export const DEX_ORDER_WORDS = { number: 'By number', habitat: 'By habitat' }
const shownKeys = (dex, show) => (show === 'missing' ? DEX.filter((key) => !isCaught(dex[key])) : show === 'caught' ? DEX.filter((key) => isCaught(dex[key])) : DEX)
// Every mon of the dex in its colors, as the welcome lists them to choose a partner from in Free
// and Cozy mode, in pages of as many as the Pokédex's at most, each page's cells within budget
// and room left for the biggest picture once more, as the welcome frames the one picked. The
// same every time, so made once.
let colored = null
export function colorPages() {
  const sizeOf = (key) => drawnLength(stillSvg(key, 'default'))
  colored ??= pagesWithin(DEX, PAGE_MONS, (key) => sizeOf(key) + CELL_CHARS, PAGE_BUDGET - Math.max(...DEX.map(sizeOf)))
  return colored
}

// A mon's cell: its number, its name once met, its picture, and its entry, the lines of
// dexinfo.js after the first, with the entry's text from flavorLine
function entryOf(dex, key, flavorLine) {
  const label = '#' + String(dexNumber(key)).padStart(3, '0')
  const alt = dex[key] && typeof dex[key] === 'object' ? displayName(key) : label + ' ???'
  // Its lines only as they are asked for, as the tab shows the one cell opened of a page of forty
  return {
    key, label, alt, svg: pictureOf(dex, key),
    get detail() {
      const [head, ...met] = dexEntryLines(dex, key)
      return [head, ...dexInfoLines(dex, key, flavorLine), ...met]
    },
  }
}

// How far along the Pokédex is: caught of all as a bar, and how many seen are still to catch
const BAR = 20
function dexGoals(seen, caught) {
  const filled = Math.round((caught / DEX.length) * BAR)
  const lines = ['█'.repeat(filled) + '░'.repeat(BAR - filled) + ' ' + Math.round((caught / DEX.length) * 100) + '%']
  if (seen > caught) lines.push(t('{n} seen but not caught yet. Click one to see how to get it.', { n: seen - caught }))
  return lines
}

// The page holding the mon first, or the first page, with each page's first mon so the
// arrows can turn to the next or the last, the mons shown and their order as view has them;
// by habitat, the page's habitat with how many of it are caught
export function dexPage(dex, fit, first = null, flavorLine = () => null, budget = PAGE_BUDGET, { show = 'all', order = 'number' } = {}) {
  const shown = shownKeys(dex, show)
  const groups = order === 'habitat' ? HABITATS.map((habitat) => ({ habitat, keys: habitat.mons.filter((key) => shown.includes(key)) })) : [{ habitat: null, keys: shown }]
  // A habitat is one page, the tab scrolling past the room it has, unless its pictures outgrow the
  // budget, as all of Grassland's 35 in color do
  const fitOf = (group) => (group.habitat ? Math.max(fit, Math.min(PAGE_MONS, group.keys.length)) : fit)
  const paged = groups.filter((group) => group.keys.length > 0).flatMap((group) => dexPages(dex, fitOf(group), budget, group.keys).map((keys) => ({ keys, habitat: group.habitat })))
  const pages = paged.length > 0 ? paged.map((p) => p.keys) : [[]]
  const page = Math.max(0, pages.findIndex((keys) => keys.includes(first)))
  const habitat = paged[page]?.habitat ?? null
  const met = DEX.filter((key) => dex[key] && typeof dex[key] === 'object')
  const caught = met.filter((key) => isCaught(dex[key])).length
  return {
    page,
    pages: pages.length,
    firsts: pages.map((keys) => keys[0]),
    head: t('Seen {seen}, caught {caught} of {total}.', { seen: met.length, caught, total: DEX.length }) + (hasShinyCharm(dex) ? t(' ✨ Shiny Charm: shinies come three times as often.') : ''),
    goals: dexGoals(met.length, caught),
    entries: pages[page].map((key) => entryOf(dex, key, flavorLine)),
    habitat: habitat ? { key: habitat.key, icon: habitat.icon, name: habitat.name, caught: habitatCaught(habitat, dex), total: habitat.mons.length } : null,
  }
}
