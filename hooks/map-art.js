// The Pokédex's map of Kanto as an SVG: the places of the routes where Red and Blue's map has
// them, joined by the roads between neighbors, each a dot filled by how many of its mons you
// have caught, today's ringed and the next day's faintly, each name above its dot or on the
// side the place gives.
// The desktop draws it as wide as the pane has room for, its height keeping the proportions.

import { placeCaught, ROADS, ROUTES, wildOf } from './routes.js'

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
// The map's own size in CSS pixels, and its viewBox's left and size, for where a dot is drawn
export const MAP_SIZE = [360, 306]
const VIEW = { left: -10, width: 120, height: 102 }
// Each place's dot as shares of the picture's width and height
export const mapSpots = () => ROUTES.map((place) => ({ x: (place.at[0] - VIEW.left) / VIEW.width, y: place.at[1] / VIEW.height, name: place.icon + ' ' + place.name }))
const atOf = (name) => ROUTES.find((place) => place.name === name).at

// With picked, that place's dot ringed in white, its card shown under the map
// A place not known yet, known saying so by its index, has a faint dot
export function mapSvg(dex, { today = -1, next = -1, waiting = () => false, picked = -1, known = () => true } = {}) {
  const roads = ROADS.map(([a, b]) => {
    const [[x1, y1], [x2, y2]] = [atOf(a), atOf(b)]
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`
  })
  const dots = ROUTES.map((place, i) => {
    const caught = placeCaught(place, dex)
    const fill = caught === 0 ? NONE : caught === wildOf(place).length ? ALL : SOME
    const [x, y] = place.at
    // Today's place ringed, and the next day's faintly, in a thin dashed ring
    const ring =
      i === today
        ? `<circle cx="${x}" cy="${y}" r="3.6" fill="none" stroke="${TODAY}" stroke-width="0.9"/>`
        : i === next
          ? `<circle cx="${x}" cy="${y}" r="3.1" fill="none" stroke="${TODAY}" stroke-width="0.45" stroke-dasharray="0.9 0.7" opacity="0.6"/>`
          : ''
    const [lx, ly, anchor] = LABELS[place.label ?? 'above'](place.at)
    const label = `<text x="${lx}" y="${ly}" text-anchor="${anchor}">${escaped(place.name)}</text>`
    // Someone of an errand waiting there, as a small speech bubble by the dot
    const talk = waiting(place.name) ? `<rect x="${x + 1.6}" y="${y - 4.6}" width="3.6" height="2.4" rx="0.8" fill="${TALK}"/><path d="M${x + 2.2} ${y - 2.3}l0.2 1.1l1-1.1z" fill="${TALK}"/>` : ''
    const mark = i === picked ? `<circle cx="${x}" cy="${y}" r="2.7" fill="none" stroke="${PICKED}" stroke-width="0.6"/>` : ''
    const faint = known(i) ? '' : ' opacity="0.35"'
    return `${ring}${mark}<circle cx="${x}" cy="${y}" r="2" fill="${fill}"${faint}/>${label}${talk}`
  })
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${VIEW.left} 0 ${VIEW.width} ${VIEW.height}" width="${MAP_SIZE[0]}" height="${MAP_SIZE[1]}">` +
    `<g stroke="${LINE}" stroke-width="0.5" stroke-dasharray="1.2 1">${roads.join('')}</g>` +
    `<g font-size="2.6" fill="${LINE}" font-family="sans-serif">${dots.join('')}</g></svg>`
  )
}
