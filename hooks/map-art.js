// The Pokédex's map of a region as an SVG, Kanto's places where Red and Blue's map has them and
// Johto's where Gold and Silver's does, joined by the roads between neighbors, each a dot filled
// by how many of its mons you have caught, today's ringed and the next day's faintly, each name
// above its dot or on the side the place gives. A place not worked at yet lies under fog, its
// name not known, and a road between two such places is faint, the map clearing as the journey
// goes. Once you set off for Johto, each map shows the way to the other at its edge. The Orange
// Islands lie south of Kanto, on its map only once you set sail for them, the map growing taller to
// hold them, joined by Lapras's sea lanes.
// The desktop draws it as wide as the pane has room for, its height keeping the proportions.

import { islandsKnown, placeKnown } from './orange.js'
import { placeCaught, REGIONS, wildOf } from './routes.js'
import { t } from './i18n.js'

const LINE = '#8a8aa0'
const NONE = '#5a5a6a'
const SOME = '#e0b040'
const ALL = '#5fc35a'
const TODAY = '#ff6a6a'
const PICKED = '#ffffff'

const escaped = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/'/g, '&#39;')

// Where a place's name goes, by the side it's on: its anchor point and alignment
const LABELS = {
  above: ([x, y]) => [x, y - 3.4, 'middle'],
  below: ([x, y]) => [x, y + 5.4, 'middle'],
  left: ([x, y]) => [x - 4.4, y + 0.9, 'end'],
  right: ([x, y]) => [x + 4.4, y + 0.9, 'start'],
}

const TALK = '#4a90d9'
// Each region's viewBox, its left and size, for where a dot is drawn: Johto's reaching further
// east, where Mt. Silver and Blackthorn City's name stand at its edge
const VIEWS = { kanto: { left: -10, width: 120, height: 102 }, johto: { left: -10, width: 142, height: 102 } }
// Kanto's height with the Orange Islands under it
const ISLANDS_HEIGHT = 154
const viewOf = (region) => (region === 'kanto' && islandsKnown() ? { ...VIEWS.kanto, height: ISLANDS_HEIGHT } : VIEWS[region])
// The map's own size in CSS pixels, so many to a unit of its viewBox
const UNIT_PX = 3
export const mapSize = (region = 'kanto') => [viewOf(region).width * UNIT_PX, viewOf(region).height * UNIT_PX]
// Each place's dot on the map as shares of the picture's width and height, with its index
export function mapSpots(clear = () => true, region = 'kanto') {
  const view = viewOf(region)
  return REGIONS[region].places
    .map((place, i) => ({ i, x: (place.at[0] - view.left) / view.width, y: place.at[1] / view.height, name: clear(i) ? place.icon + ' ' + place.name : UNKNOWN_NAME, place }))
    .filter(({ place }) => placeKnown(place))
    .map(({ place, ...spot }) => spot)
}

// The way to the other region at a map's edge: the place it leaves from, where it ends, and the
// side its name goes on
const EXITS = {
  kanto: { from: 'Route 22', to: [-8, 54], label: [-9, 51, 'start'], name: 'Johto' },
  johto: { from: 'New Bark Town', to: [130, 64], label: [131, 70, 'end'], name: 'Kanto' },
}
function exitSvg(region) {
  const { from, to, label, name } = EXITS[region]
  const [x1, y1] = REGIONS[region].places.find((place) => place.name === from).at
  return `<line x1="${x1}" y1="${y1}" x2="${to[0]}" y2="${to[1]}" stroke="${LINE}" stroke-width="0.5" stroke-dasharray="0.6 1"/><text x="${label[0]}" y="${label[1]}" text-anchor="${label[2]}" font-size="2.6" fill="${LINE}" font-family="sans-serif">${region === 'kanto' ? '◂ ' + name : name + ' ▸'}</text>`
}

// The marks a place's dot can carry, each at x, y, so the map and its legend draw them alike:
// today's place ringed, the next day's faintly in a thin dashed ring, the one picked ringed in
// white, someone of an errand waiting there as a small speech bubble, and the dot itself, faint
// for a place not worked at yet
const todayRing = (x, y) => `<circle cx="${x}" cy="${y}" r="3.6" fill="none" stroke="${TODAY}" stroke-width="0.9"/>`
const nextRing = (x, y) => `<circle cx="${x}" cy="${y}" r="3.1" fill="none" stroke="${TODAY}" stroke-width="0.45" stroke-dasharray="0.9 0.7" opacity="0.6"/>`
const pickedRing = (x, y) => `<circle cx="${x}" cy="${y}" r="2.7" fill="none" stroke="${PICKED}" stroke-width="0.6"/>`
const talkMark = (x, y) => `<rect x="${x + 1.6}" y="${y - 4.6}" width="3.6" height="2.4" rx="0.8" fill="${TALK}"/><path d="M${x + 2.2} ${y - 2.3}l0.2 1.1l1-1.1z" fill="${TALK}"/>`
const placeDot = (x, y, fill, faint = false) => `<circle cx="${x}" cy="${y}" r="2" fill="${fill}"${faint ? ' opacity="0.35"' : ''}/>`
// The fog over a place not worked at yet: three puffs of grey over its dot
const FOG = '#9a9ab0'
const fogPuff = (x, y) =>
  `<g fill="${FOG}" opacity="0.45"><circle cx="${x - 1.7}" cy="${y + 0.3}" r="2.5"/><circle cx="${x + 1.5}" cy="${y - 0.5}" r="2.8"/><circle cx="${x + 0.2}" cy="${y + 1.5}" r="2.2"/></g>`
// Its name while the fog hides it
const UNKNOWN_NAME = '???'
// A legend living at a place, as the Legend Radar marks it: a small diamond at the dot's upper
// left, grey while not met, in the legend's own color once seen, with a white tick once caught
export const LEGEND_COLORS = { zapdos: '#f2c230', articuno: '#6ec6ff', moltres: '#ff7a2f', mewtwo: '#b48ae0', mew: '#ff9ad5', lugia: '#a8c0f0', hooh: '#f0a030', raikou: '#f8d848', entei: '#c8603a', suicune: '#48c0d8', celebi: '#7fd36b' }
const UNSEEN = '#9a9ab0'
const legendMark = (x, y, color, caught = false) =>
  `<path d="M${x - 3.6} ${y - 5.2}l1.5 1.5l-1.5 1.5l-1.5 -1.5z" fill="${color}"/>` +
  (caught ? `<path d="M${x - 4.3} ${y - 3.8}l0.5 0.5l1 -1.1" fill="none" stroke="#ffffff" stroke-width="0.4"/>` : '')

// With picked, that place's dot ringed in white, its card shown under the map
// A place not known yet, known saying so by its index, lies under fog with no name, but for
// today's, which the journey has reached
// With legends, a place's legend as the Legend Radar marks it, { mon, state }, or null
// With exit, the way to the other region at the map's edge
export function mapSvg(dex, { region = 'kanto', today = -1, next = -1, waiting = () => false, picked = -1, known = () => true, legends = () => null, exit = false } = {}) {
  const { places, roads: ways } = REGIONS[region]
  const clear = (i) => i === today || known(i)
  const indexOf = (name) => places.findIndex((place) => place.name === name)
  const atOf = (name) => places[indexOf(name)].at
  const shown = ways.filter(([a, b]) => placeKnown(places[indexOf(a)]) && placeKnown(places[indexOf(b)]))
  // A road on land dashed, a sea lane to an island dotted in the sea's blue
  const roads = shown.map(([a, b]) => {
    const [[x1, y1], [x2, y2]] = [atOf(a), atOf(b)]
    const fogged = !clear(indexOf(a)) && !clear(indexOf(b))
    const sea = places[indexOf(b)].orange ? ` stroke="${SEA}" stroke-dasharray="0.6 1.2"` : ''
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"${sea}${fogged ? ' opacity="0.3"' : ''}/>`
  })
  const dots = places.map((place, i) => {
    if (!placeKnown(place)) return ''
    const caught = placeCaught(place, dex)
    const fill = caught === 0 ? NONE : caught === wildOf(place).length ? ALL : SOME
    const [x, y] = place.at
    const ring = i === today ? todayRing(x, y) : i === next ? nextRing(x, y) : ''
    const [lx, ly, anchor] = LABELS[place.label ?? 'above'](place.at)
    const label = `<text x="${lx}" y="${ly}" text-anchor="${anchor}">${escaped(clear(i) ? place.name : UNKNOWN_NAME)}</text>`
    const talk = waiting(place.name) ? talkMark(x, y) : ''
    const mark = i === picked ? pickedRing(x, y) : ''
    const legend = legends(i)
    const lives = legend ? legendMark(x, y, legend.state === 'unseen' ? UNSEEN : LEGEND_COLORS[legend.mon], legend.state === 'caught') : ''
    return `${ring}${mark}${placeDot(x, y, fill, !clear(i))}${clear(i) ? '' : fogPuff(x, y)}${label}${talk}${lives}`
  })
  const view = viewOf(region)
  const [width, height] = mapSize(region)
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view.left} 0 ${view.width} ${view.height}" width="${width}" height="${height}">` +
    (view.height === ISLANDS_HEIGHT ? islandsSea(view, places) : '') +
    `<g stroke="${LINE}" stroke-width="0.5" stroke-dasharray="1.2 1">${roads.join('')}</g>` +
    (exit ? exitSvg(region) : '') +
    `<g font-size="2.6" fill="${LINE}" font-family="sans-serif">${dots.join('')}</g></svg>`
  )
}

// The sea under Kanto once the Orange Islands are on its map: the coast's line, a sandy shoal under
// each island, and the archipelago's name
const SEA = '#4a90d9'
const SHOAL = '#f0c878'
const ORANGE = '#e8913a'
const KANTO_COAST = 103
function islandsSea(view, places) {
  const coast = `<line x1="${view.left}" y1="${KANTO_COAST}" x2="${view.left + view.width}" y2="${KANTO_COAST}" stroke="${SEA}" stroke-width="0.3" opacity="0.35"/>`
  const shoals = places.filter((place) => place.orange).map(({ at: [x, y] }) => `<ellipse cx="${x}" cy="${y}" rx="4.2" ry="2.6" fill="${SHOAL}" opacity="0.28"/>`)
  const name = `<text x="${view.left + view.width - 8}" y="${view.height - 2}" text-anchor="end" font-size="3.2" fill="${ORANGE}" font-family="sans-serif" opacity="0.85">Orange Islands</text>`
  return coast + shoals.join('') + name
}

// What each mark on the map means, as a strip under it in the map's own scale and look: the
// dots by the mons caught there, a place not worked at yet, today's and the next day's place,
// the one picked, and someone waiting there
const LEGEND = [
  [(x, y) => placeDot(x, y, NONE), 'No mons caught there yet'],
  [(x, y) => placeDot(x, y, SOME), 'Some of its mons caught'],
  [(x, y) => placeDot(x, y, ALL), 'Every one of its mons caught'],
  [(x, y) => placeDot(x, y, NONE, true) + fogPuff(x, y), 'Under fog: not worked at yet, no Fast Travel'],
  [(x, y) => todayRing(x, y) + placeDot(x, y, SOME), "Today's place"],
  [(x, y) => nextRing(x, y) + placeDot(x, y, SOME), "The next day's place"],
  [(x, y) => pickedRing(x, y) + placeDot(x, y, SOME), 'Picked, its card under the map'],
  [(x, y) => talkMark(x, y) + placeDot(x, y, SOME), 'Someone waits there for you'],
]
// The Legend Radar's mark, told only while the radar is held, as the map draws it only then
const RADAR_ENTRY = [(x, y) => legendMark(x, y, LEGEND_COLORS.zapdos) + placeDot(x, y, SOME), 'A legendary mon lives there']
const LEGEND_ROW = 7
export function mapLegendSvg(radar = false, region = 'kanto') {
  const view = viewOf(region)
  const [width] = mapSize(region)
  const shown = radar ? [...LEGEND, RADAR_ENTRY] : LEGEND
  const rows = Math.ceil(shown.length / 2)
  const height = rows * LEGEND_ROW + 3
  const entries = shown.map(([mark, words], i) => {
    const x = view.left + 6 + (i >= rows ? view.width / 2 : 0)
    const y = 5 + (i % rows) * LEGEND_ROW
    return `${mark(x, y)}<text x="${x + 6}" y="${y + 0.9}">${escaped(t(words))}</text>`
  })
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view.left} 0 ${view.width} ${height}" width="${width}" height="${Math.round((width * height) / view.width)}">` +
    `<g font-size="2.6" fill="${LINE}" font-family="sans-serif">${entries.join('')}</g></svg>`
  )
}
