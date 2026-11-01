// The Pokédex's map of Kanto as an SVG: the places of the routes where Red and Blue's map has
// them, joined by the roads between neighbors, each a dot filled by how many of its mons you
// have caught, today's ringed, each name above its dot or on the side the place gives.
// It's 360 px wide, or as wide as a narrower pane, as the desktop draws an SVG no wider
// than its room.

import { placeCaught, ROADS, ROUTES, wildOf } from './routes.js'

const LINE = '#8a8aa0'
const NONE = '#5a5a6a'
const SOME = '#e0b040'
const ALL = '#5fc35a'
const TODAY = '#ff6a6a'

const escaped = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/'/g, '&#39;')

// Where a place's name goes, by the side it's on: its anchor point and alignment
const LABELS = {
  above: ([x, y]) => [x, y - 3.4, 'middle'],
  below: ([x, y]) => [x, y + 5.4, 'middle'],
  left: ([x, y]) => [x - 4.4, y + 0.9, 'end'],
  right: ([x, y]) => [x + 4.4, y + 0.9, 'start'],
}

const TALK = '#4a90d9'
const atOf = (name) => ROUTES.find((place) => place.name === name).at

export function mapSvg(dex, today, waiting = () => false) {
  const roads = ROADS.map(([a, b]) => {
    const [[x1, y1], [x2, y2]] = [atOf(a), atOf(b)]
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`
  })
  const dots = ROUTES.map((place, i) => {
    const caught = placeCaught(place, dex)
    const fill = caught === 0 ? NONE : caught === wildOf(place).length ? ALL : SOME
    const [x, y] = place.at
    const ring = i === today ? `<circle cx="${x}" cy="${y}" r="3.6" fill="none" stroke="${TODAY}" stroke-width="0.9"/>` : ''
    const [lx, ly, anchor] = LABELS[place.label ?? 'above'](place.at)
    const label = `<text x="${lx}" y="${ly}" text-anchor="${anchor}">${escaped(place.name)}</text>`
    // Someone of an errand waiting there, as a small speech bubble by the dot
    const talk = waiting(place.name) ? `<rect x="${x + 1.6}" y="${y - 4.6}" width="3.6" height="2.4" rx="0.8" fill="${TALK}"/><path d="M${x + 2.2} ${y - 2.3}l0.2 1.1l1-1.1z" fill="${TALK}"/>` : ''
    return `${ring}<circle cx="${x}" cy="${y}" r="2" fill="${fill}"/>${label}${talk}`
  })
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-10 0 120 102" width="360" height="306">` +
    `<g stroke="${LINE}" stroke-width="0.5" stroke-dasharray="1.2 1">${roads.join('')}</g>` +
    `<g font-size="2.6" fill="${LINE}" font-family="sans-serif">${dots.join('')}</g></svg>`
  )
}
