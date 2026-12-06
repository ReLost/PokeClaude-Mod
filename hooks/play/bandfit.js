// The desktop band's left end: the Egg or the mon just hatched, a present, the person of an
// errand, and an evolution's button, each small, as many as fit beside the scene, its meters,
// and the buttons past them without running under them, and the rows the tallest takes. A band
// too narrow for them all lets the errand go first, then the present, then the Egg, the present
// and the Egg going back into the scene, as the terminal's band has them; but a person waiting
// on your pick stays past the present, as the one waiting on you. The evolution's button stays,
// naming the form alone if it must.

import { bandEgg, bandHatched, bandPresent } from '../band.js'
import { buttonRowCells, cellsOf, tipColumn } from '../cells.js'
import { DESKTOP_CELL_PX, PIXEL_PX } from '../constants.js'
import { bandZoom, leadWild } from '../layout.js'
import { levelLine, nameOf } from '../records.js'
import { S } from '../state.js'
import { isOnStage } from '../wild.js'
import { evolveSpecs } from './buttons.js'
import { bandErrand } from './errandpane.js'
import { buttonsClient } from '../clients.js'

// The column kept clear between the left end and the scene
const GAP = 1
// The meters' column's padding on its left, and the band's margin on the right past them
const METERS_PADDING = 1
const RIGHT_MARGIN = 2
// The one-line band's two meters, each a space and its icons, and a foe named after them
const ONE_LINE_METERS = 12
const ONE_LINE_FOE = 24

// The columns the buttons past the meters take, each in a column as wide as the tip under it,
// as buttons-client.js lays a tipBelow out
const toPaneColumns = (buttons) => buttons.reduce((n, b) => n + tipColumn(b.tip, b.label), 0) + Math.max(0, buttons.length - 1)

// The columns the mon's meters and the buttons past them take, right of its picture
const pastPicture = ({ metersColumns, toPane }) => METERS_PADDING + metersColumns + RIGHT_MARGIN + toPaneColumns(toPane)

// The columns the scene, its meters, and the buttons past them take at the band's right end:
// the picture as wide as the zoom draws it, or the one-line band's name, level, and meters
function rightColumns(site) {
  const zoom = bandZoom()
  if (zoom) return Math.ceil((zoom.columns * PIXEL_PX) / DESKTOP_CELL_PX) + pastPicture(site)
  return cellsOf(nameOf(S.mon) + ' ' + levelLine()) + ONE_LINE_METERS + (isOnStage(leadWild()) ? ONE_LINE_FOE + site.metersColumns : 0) + RIGHT_MARGIN + toPaneColumns(site.toPane)
}

// The room the band's mon card has, standing over its picture with its right edge on the
// picture's: the band's width but for what's right of the picture and the left end's columns
// kept, never under none
export const cardRoom = (site, leftColumns = 0) => Math.max(0, site.bodyColumns - pastPicture(site) - leftColumns)

// The left end's parts, the rows its tallest takes, and the columns they all take with the gap
// past them, given the band's site: its columns, the meters' column's width, the buttons past
// the meters, the Egg's Hatch and a present's Open as { client, label } or null, and the bag for
// the evolutions waiting. Whether the Egg and a present stand here, or in the scene, it sets as
// it goes.
const DROPPED_FIRST = ['errand', 'present', 'egg', 'hatched']
const PICK_DROPPED_FIRST = ['present', 'errand', 'egg', 'hatched']
export function bandLeft(elements, site) {
  const room = site.bodyColumns - rightColumns(site) - GAP
  const items = [bandHatched(elements) ?? bandEgg(elements, site.hatch), bandPresent(elements, site.open), bandErrand(elements)].filter(Boolean)
  const wide = (list) => list.reduce((n, item) => n + item.columns, 0)
  const full = evolveSpecs(site.bag)
  const evolveWide = full ? buttonRowCells(full) : 0
  let kept = items
  const order = items.some((item) => item.key === 'errand' && item.waits) ? PICK_DROPPED_FIRST : DROPPED_FIRST
  for (const key of order) {
    if (wide(kept) + evolveWide <= room) break
    kept = kept.filter((item) => item.key !== key)
  }
  const specs = full && wide(kept) + evolveWide > room ? evolveSpecs(site.bag, true) : full
  const evolve = specs ? [buttonsClient(elements, 'evolve', specs)] : []
  const has = (key) => kept.some((item) => item.key === key)
  // The mon just hatched stands in the Egg's place, a next Egg kept out of the scene meanwhile
  S.eggInRow = has('egg') || has('hatched')
  S.presentInRow = has('present')
  const columns = wide(kept) + (specs ? buttonRowCells(specs) : 0)
  return { parts: [...kept.flatMap((item) => item.parts), ...evolve], rows: Math.max(0, ...kept.map((item) => item.rows), evolve.length), columns: columns > 0 ? columns + GAP : 0 }
}
