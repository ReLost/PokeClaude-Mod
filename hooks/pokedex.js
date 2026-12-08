import { DEX, dexNumber, hasShinyCharm, isCaught, JOHTO_DEX } from './dex.js'
import { dexInfoLines } from './dexinfo.js'
import { habitatCaught, HABITATS } from './habitats.js'
import { displayName } from './names.js'
import { pagesWithin } from './pages.js'
import { GLYPHS } from './unown.js'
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
// Pokédex, when shown, takes its own length of it, and the rest of the tab, its entry and research,
// the types, and Fast Travel, stays within the 23,000 left.
export const PAGE_BUDGET = 77000
const CELL_CHARS = 450
// The Unown Report under Unown's entry, every letter's picture and cell, taken off the page's
// while it shows
export const REPORT_CHARS = GLYPHS.length * (850 + CELL_CHARS)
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
export const DEX_SHOWS = ['all', 'missing', 'caught', 'unresearched', 'researched']
export const RESEARCH_SHOWS = ['unresearched', 'researched']
export const dexShowOf = (saved) => (DEX_SHOWS.includes(saved) ? saved : 'all')
export const DEX_SHOW_WORDS = { all: 'All', missing: 'Missing', caught: 'Caught', unresearched: 'To research', researched: 'Researched' }
// The orders the Pokédex comes in: by number, by habitat, each habitat's mons on pages of their
// own under its name, or by research, those nearest their ★ first, as saved
export const DEX_ORDERS = ['number', 'habitat', 'research']
export const RESEARCH_ORDERS = ['research']
export const dexOrderOf = (saved) => (DEX_ORDERS.includes(saved) ? saved : 'number')
export const DEX_ORDER_WORDS = { number: 'By number', habitat: 'By habitat', research: 'By research' }
// The regions the Pokédex shows once Johto opens: Kanto's kinds, Johto's, or both, as saved
export const DEX_REGIONS = ['kanto', 'johto', 'all']
export const dexRegionOf = (saved) => (DEX_REGIONS.includes(saved) ? saved : 'kanto')
export const DEX_REGION_WORDS = { kanto: 'Kanto', johto: 'Johto', all: 'Kanto + Johto' }
export const REGION_DEX = { kanto: DEX, johto: JOHTO_DEX, all: [...DEX, ...JOHTO_DEX] }
// The kinds of a region's a filter shows: those still to catch, those caught, those seen and not
// researched yet, those researched, or all
const SHOWN = {
  missing: (dex, researched, keys) => keys.filter((key) => !isCaught(dex[key])),
  caught: (dex, researched, keys) => keys.filter((key) => isCaught(dex[key])),
  unresearched: (dex, researched, keys) => keys.filter((key) => dex[key] && typeof dex[key] === 'object' && !researched.includes(key)),
  researched: (dex, researched, keys) => keys.filter((key) => researched.includes(key)),
}
const shownKeys = (dex, show, researched, keys) => SHOWN[show]?.(dex, researched, keys) ?? keys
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

// The presses of a shiny kind's entry, its usual colors or its shiny ones, each followed by the kind
export const DEX_PLAIN = 'dex-colors-plain:'
export const DEX_SHINY = 'dex-colors-shiny:'
// The dex as its pictures are drawn: the kinds in plain shown in their usual colors, though
// caught shiny
const drawnDex = (dex, plain) =>
  plain.length === 0 ? dex : { ...dex, ...Object.fromEntries(plain.filter((key) => isCaught(dex[key])).map((key) => [key, { ...dex[key], shiny: false }])) }

// A mon's cell: its number, a ✨ by it once caught shiny, its name once met, its picture as drawn
// has it, and its entry, the lines of dexinfo.js after the first, with the entry's text from
// flavorLine
function entryOf(dex, key, flavorLine, drawn) {
  const number = '#' + String(dexNumber(key)).padStart(3, '0')
  const label = number + (isCaught(dex[key]) && dex[key].shiny ? '✨' : '')
  const alt = dex[key] && typeof dex[key] === 'object' ? displayName(key) : number + ' ???'
  // Its lines only as they are asked for, as the tab shows the one cell opened of a page of forty
  return {
    key, label, alt, svg: pictureOf(drawn, key),
    get detail() {
      const [head, ...met] = dexEntryLines(dex, key)
      return [head, ...dexInfoLines(dex, key, flavorLine), ...met]
    },
  }
}

// How far along the Pokédex is: caught of all as a bar, and how many seen are still to catch
const BAR = 20
function dexGoals(seen, caught, total) {
  const filled = Math.round((caught / total) * BAR)
  const lines = ['█'.repeat(filled) + '░'.repeat(BAR - filled) + ' ' + Math.round((caught / total) * 100) + '%']
  if (seen > caught) lines.push(t('{n} seen but not caught yet. Click one to see how to get it.', { n: seen - caught }))
  return lines
}

// The page holding the mon first, or the first page, with each page's first mon so the
// arrows can turn to the next or the last, the mons shown and their order as view has them, the
// kinds researched for the research's filters, every kind in the research's order for it, and the
// mon opened, whose page it stays on as the order moves under it;
// by habitat, the page's habitat with how many of it are caught; the region's kinds alone, its
// count in the head; the kinds in plain drawn in their usual colors
export function dexPage(dex, fit, first = null, flavorLine = () => null, budget = PAGE_BUDGET, { show = 'all', order = 'number', researched = [], ranked = DEX, keep = null, region = 'kanto', plain = [] } = {}) {
  const drawn = drawnDex(dex, plain)
  const keys = REGION_DEX[region]
  const shown = shownKeys(dex, show, researched, keys)
  const groups = order === 'habitat' ? HABITATS.map((habitat) => ({ habitat, keys: habitat.mons.filter((key) => shown.includes(key)) })) : [{ habitat: null, keys: order === 'research' ? ranked.filter((key) => shown.includes(key)) : shown }]
  // A habitat is one page, the tab scrolling past the room it has, unless its pictures outgrow the
  // budget, as all of Grassland's 35 in color do
  const fitOf = (group) => (group.habitat ? Math.max(fit, Math.min(PAGE_MONS, group.keys.length)) : fit)
  const paged = groups.filter((group) => group.keys.length > 0).flatMap((group) => dexPages(drawn, fitOf(group), budget, group.keys).map((keys) => ({ keys, habitat: group.habitat })))
  const pages = paged.length > 0 ? paged.map((p) => p.keys) : [[]]
  const kept = keep ? pages.findIndex((keys) => keys.includes(keep)) : -1
  const page = kept >= 0 ? kept : Math.max(0, pages.findIndex((keys) => keys.includes(first)))
  const habitat = paged[page]?.habitat ?? null
  const met = keys.filter((key) => dex[key] && typeof dex[key] === 'object')
  const caught = met.filter((key) => isCaught(dex[key])).length
  return {
    page,
    pages: pages.length,
    firsts: pages.map((keys) => keys[0]),
    head: t('Seen {seen}, caught {caught} of {total}.', { seen: met.length, caught, total: keys.length }) + (hasShinyCharm(dex) ? t(' ✨ Shiny Charm: shinies come three times as often.') : ''),
    goals: dexGoals(met.length, caught, keys.length),
    entries: pages[page].map((key) => entryOf(dex, key, flavorLine, drawn)),
    habitat: habitat ? { key: habitat.key, icon: habitat.icon, name: habitat.name, caught: habitatCaught(habitat, dex), total: habitat.mons.length } : null,
  }
}
