// Drawing the scene out: the terminal band's frame, Image, and hearts, a buddy's row, a
// redraw asked for after a refused frame, and the desktop's frames, drawn through $.state.

import { eggRowSvg, presentRowSvg } from '../band.js'
import { buddyRows } from '../buddy.js'
import { hearts } from '../card.js'
import { IMAGE_WAIT_TICKS, TICK_MS } from '../constants.js'
import { bandZoom } from '../layout.js'
import { filledIcons, STAT_ICONS } from '../meters.js'
import { buddyCells, buddySvg, cellsNow, drawsHearts, drawsImage, heartsImage, imageNow, lookAt, svgNow } from '../paint.js'
import { S } from '../state.js'
import { logOnce } from './errors.js'
import { probeFrame, probeHeld } from './probe.js'

// Send the frame only when it differs from the last one sent or drawn. A resize can
// remount the band, and the host then refuses frames for the old one, so a refused
// frame asks for a redraw, at most once a second, which draws the band anew.
const REDRAW_AFTER_REFUSAL_TICKS = 20
let refusedAt = -Infinity
export function blitFrame($) {
  const zoom = bandZoom()
  if (!zoom) return
  if (S.imageRetryAt !== null && S.tick >= S.imageRetryAt) S.imageRetryAt = null
  // Going between the Image and cells takes a redraw, so the blits wait for it
  if (drawsImage() !== S.drawnImage || drawsHearts() !== S.drawnHearts) return $.ui.invalidate('ui.render')
  if (S.drawnHearts) blitHearts($)
  if (S.drawnImage) return blitImage($, zoom)
  const cells = cellsNow()
  if (cells === S.sentCells) return
  S.sentCells = cells
  $.ui
    .blit({ requestId: S.bandId, key: 'pokemon', columns: zoom.columns, rows: zoom.rows, cells })
    .then((result) => {
      if (!result?.deny) return
      S.sentCells = null
      redrawRefused($, result.deny)
    })
    .catch((err) => logOnce($, err))
}

function redrawRefused($, deny) {
  if (S.tick - refusedAt < REDRAW_AFTER_REFUSAL_TICKS) return
  refusedAt = S.tick
  logOnce($, 'frame refused: ' + deny)
  $.ui.invalidate('ui.render')
}

// Swap the small band's Image to the frame now, when it differs from the last one sent
// or drawn. A terminal that draws the Image's alt gets half blocks for a while.
function blitImage($, zoom) {
  const source = imageNow(zoom)
  if (source.png === S.sentImage) return
  S.sentImage = source.png
  $.ui
    .blit({ requestId: S.bandId, key: 'pokemon', columns: zoom.columns, rows: zoom.rows, source })
    .then((result) => {
      if (!result?.deny) {
        S.imagesDrawn = true
        return
      }
      S.sentImage = null
      deniedImage($, result.deny)
    })
    .catch((err) => logOnce($, err))
}

// Send the pixel hearts as drawn, once per PNG, to learn whether the terminal draws them
function blitHearts($) {
  const source = heartsImage(filledIcons('happiness'))
  if (source.png === S.sentHearts) return
  S.sentHearts = source.png
  $.ui
    .blit({ requestId: S.bandId, key: 'hearts', columns: STAT_ICONS, rows: 1, source })
    .then((result) => {
      if (!result?.deny) {
        S.imagesDrawn = true
        return
      }
      S.sentHearts = null
      deniedImage($, result.deny)
    })
    .catch((err) => logOnce($, err))
}

// A buddy's row, sent like the scene's frames when it differs from the last one sent
export function blitBuddy($, b) {
  const cells = buddyCells(b)
  if (cells === b.sentCells) return
  b.sentCells = cells
  $.ui
    .blit({ requestId: S.bandId, key: 'buddy-' + b.name, columns: b.columns, rows: buddyRows(b), cells })
    .then((result) => {
      if (!result?.deny) return
      b.sentCells = null
      redrawRefused($, result.deny)
    })
    .catch((err) => logOnce($, err))
}

function deniedImage($, deny) {
  if (!/draws its alt/.test(deny)) return redrawRefused($, deny)
  if (S.imageRetryAt !== null) return
  // A terminal that has drawn Images denies one only for a while, as when its focus
  // resets, so the wait starts over
  if (S.imagesDrawn) S.imageWait = IMAGE_WAIT_TICKS[0]
  S.imagesDrawn = false
  S.imageRetryAt = S.tick + S.imageWait
  S.imageWait = Math.min(IMAGE_WAIT_TICKS[1], S.imageWait * 2)
  logOnce($, 'drawing half blocks and text hearts: ' + deny)
  $.ui.invalidate('ui.render')
}

// How often the frame is looked at, in ticks, at each /pokemon motion: on the desktop, where
// a changed frame draws the band again and the host draws a plugin's band ten times a second
// at most, and in the terminal, where a changed frame is sent. Balanced, the desktop's
// a little under seven a second and the terminal's ten, about as often as the scene changes.
export const MOTIONS = {
  smooth: { desktop: 2, terminal: 1 },
  balanced: { desktop: 3, terminal: 2 },
  saver: { desktop: 5, terminal: 4 },
}
export const frameTicks = (surface) => MOTIONS[S.motion][surface]

// The desktop has no Raster to repaint, so a changed frame draws the band again
export function redrawSvg($) {
  const buddyMoved = () => S.paneShown && S.buddies.filter((b) => b.shown).map((b) => buddySvg(b) !== b.sentSvg).includes(true)
  // Stepped aside for a leader they aren't drawn, and a present is looked at only while one is left
  const eggMoved = () => S.eggInRow && !S.rowsAside && S.egg !== null && eggRowSvg() !== S.eggSentSvg
  const presentMoved = () => S.presentInRow && !S.rowsAside && S.presents.length > 0 && presentRowSvg() !== S.presentSentSvg
  if (!bandZoom()) return
  // A frame still waiting to be drawn holds the next back, so none is made only to be held
  if (frameHeld()) {
    probeHeld()
    return
  }
  // Each looked at, none passed over once another has moved, so the draw that follows takes them all
  if (!lookAt(() => [svgNow() !== S.sentSvg, buddyMoved(), eggMoved(), presentMoved()]).includes(true)) return
  nextFrame($)
}

// A new frame draws again only what reads the frame count while drawing, the scene in the
// pane or the band, where an invalidate would draw every one of the mod's tabs too, a turn's
// streaming reply waiting behind them on the way to the desktop. A frame the desktop hasn't
// drawn yet holds the next one back, so a desktop slow to draw is never sent frames faster
// than it draws them, and gets the newest scene once it's ready; one not drawn in
// FRAME_WAIT_TICKS, a second, as in a pane not shown, is let go of.
const FRAME_WAIT_TICKS = 1000 / TICK_MS
let frame = 0
let waitingSince = null
const frameHeld = () => waitingSince !== null && S.tick - waitingSince < FRAME_WAIT_TICKS
export function nextFrame($) {
  if (frameHeld()) {
    probeHeld()
    return
  }
  waitingSince = S.tick
  frame += 1
  probeFrame()
  $.state.set({ plugin: 'pokeclaude-mod', key: 'frame' }, frame).catch((err) => logOnce($, err))
}
// The pane or the band drawn, which lets the next frame go
export function frameDrawn() {
  waitingSince = null
}
export function readFrame($) {
  return $.state.get({ plugin: 'pokeclaude-mod', key: 'frame' })
}
