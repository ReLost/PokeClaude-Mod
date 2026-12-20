import { BUBBLE_SPAN, INKS } from './art.js'
import { buddyHomeX, buddyReach, buddyRows, canShowBuddy, resetBuddy, visitedBuddy } from './buddy.js'
import { DESKTOP_CELL_PX, DESKTOP_LINE_PX, PIXEL_PX } from './constants.js'
import { buttonCells, cellsOf } from './cells.js'
import { eggRowStamps, eggShare, eggWords, ROW_HEIGHT, ROW_WIDTH } from './egg.js'
import { SPRITES } from './frames.js'
import {
  bandRows, bandZoom, baseStrip, clampX, gapRightOf, homeX, isHome, isSmall, leadFloor, leadWild, partnerFits, partnerStop, sceneColumns,
  sceneRoom, smallZoom, stripTarget,
} from './layout.js'
import { filledIcons, iconsFor, meterColumns, meterStyle, STAT_ICONS } from './meters.js'
import { displayName } from './names.js'
import { buddyCells, buddySvg, cellsNow, drawsHearts, drawsImage, heartsImage, imageNow, onceATick, stillSvg, svgNow } from './paint.js'
import { festiveStamps } from './festive.js'
import { presentName, presentRowStamps } from './present.js'
import { conditionOf, goneLine, levelLine, nameOf } from './records.js'
import { S } from './state.js'
import { isGone } from './status.js'
import { placeStamps } from './scene.js'
import { pastSvg } from './past-art.js'
import { memoryRowRows } from './play/memoryrow.js'
import { signalRowRows } from './play/alph.js'
import { isAtBuddy, isOnStage } from './wild.js'
import { t } from './i18n.js'
import { wildName } from './encounter.js'
import { stampsSvg } from './svg.js'

// The scene laid out in the band or the pane, with the level and meters beside or over it

// The foe as the pictures' alt names it, a ghost no one can tell as a Ghost, and a trainer's
// mon as theirs
const foeAlt = () => (S.wild.ghost ? t('Ghost') : S.wild.trainer ? wildName() : t('wild {name}', { name: displayName(S.wild.mon) }))

// Any light theme takes the light ink. Every other theme, or none, takes the dark.
export const inkFor = (theme) => (typeof theme === 'string' && theme.startsWith('light') ? INKS.light : INKS.dark)

// The site's spot for a mon, laid over the whole of its image, when the site has one
const over = ({ Box }, spot) => (spot ? [Box({ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, children: [spot] })] : [])

// A meter with the site's button to fill it on its right, when the site has one for it
const beside = ({ Box }, meter, button) => (button ? Box({ flexDirection: 'row', gap: 1, children: [meter, button] }) : meter)

// The food and happiness rows side by side with one Client holding both their buttons, which
// line up with the rows as a button in each row did. The terminal, and a mon with both meters
// full, get the bare rows.
const cared = ({ Box }, site, name, rows) => {
  const column = site.careColumn?.(name)
  return column ? [Box({ flexDirection: 'row', gap: 1, children: [Box({ flexDirection: 'column', children: rows }), column] })] : rows
}

// The mon's card on the desktop's band, the site's one line for it shown by the desktop itself
// while the pointer is on the picture, standing over its top, its right edge on the picture's,
// as wide as the line or the room the site gives it, which it wraps in; none in less room than
// CARD_LEAST, where it would wrap a word a line
const CARD_LEAST = 12
const bandCard = (elements, site) => {
  if (!site.cardLine || site.cardRoom < CARD_LEAST) return []
  const line = site.cardLine(S.mon)
  return [hoverCard(elements, line, { top: 0, right: 0, width: Math.min(cellsOf(line) + 2, site.cardRoom) })]
}

// The columns a picture px CSS pixels wide takes, and the rows one px tall takes, on the desktop
const pictureColumns = (px) => Math.ceil(px / DESKTOP_CELL_PX)
const pictureRows = (px) => Math.ceil(px / DESKTOP_LINE_PX)

// Lays out the scene, the mon with its meters beside or over it, in the room the band
// or the pane gives it, and returns its parts, drawn with the surface's elements, for the
// site to wrap. The desktop draws the site's battle buttons under the meters, and its care
// buttons beside them.
export function drawScene(elements, e, site) {
  const desktop = e.surface === 'desktop'
  const { Box, Text } = elements
  const wasHome = isHome()
  S.bandId = e.requestId
  S.bandSurface = e.surface
  S.sceneFills = Boolean(site.fill)
  S.maxRows = site.maxRows
  // The panel goes over the scene's right end when the band shows at full size and
  // has room for it, and beside a shrunk band otherwise. The desktop draws text in its
  // own font, so its meters can't line up with the pixels and always sit beside them.
  // A small band at its own size lays out as a full-size one and shows it at its scale,
  // so its panel and margin take more of the scene's columns per band column.
  const panelColumns = meterColumns() + 1
  const fullSize = !isSmall() && bandRows() <= S.maxRows
  const small = smallZoom()
  // It goes over the scene only when the mon at home still keeps its gap from it.
  const atHome = SPRITES[S.mon].width + gapRightOf(S.mon)
  S.panel = !desktop && fullSize && site.bodyColumns >= atHome + panelColumns ? panelColumns : 0
  if (small && !desktop && site.bodyColumns >= atHome * small.scale + panelColumns) S.panel = Math.ceil(panelColumns / small.scale)
  S.lastBodyColumns = site.bodyColumns
  S.columns = stripTarget(site.bodyColumns)
  S.drawnColumns = S.columns
  // The party mons' columns open up on the strip's left, so the lead keeps its spot on screen
  const hadCrew = S.crewWidth
  S.crewWidth = Math.max(0, S.columns - baseStrip(sceneRoom(site.bodyColumns)))
  S.margin = fullSize ? Math.max(0, Math.min(BUBBLE_SPAN, site.bodyColumns - S.panel - S.columns)) : 0
  if (small) {
    const room = Math.floor((site.bodyColumns - (S.panel > 0 ? 0 : panelColumns)) / small.scale) - S.columns - S.panel - 1
    S.margin = Math.max(0, Math.min(BUBBLE_SPAN, room))
  }
  const shift = S.crewWidth - hadCrew
  if (wasHome) S.x = homeX()
  else S.x += shift
  if (shift !== 0 && S.wanderTarget !== null) S.wanderTarget = Math.max(leadFloor(), Math.min(homeX(), S.wanderTarget + shift))
  if (S.food) S.food.x += shift
  clampX()
  // A friend's partner stands in its columns as laid out now, or with no room for it there any
  // more, as in a band narrower than the pane it came in, goes at once, its visit had
  if (S.visitor && !S.visitor.buddy && !partnerFits(S.visitor)) S.visitor = null
  else if (S.visitor && !S.visitor.buddy) S.visitor.stop = partnerStop(S.visitor)

  const zoom = bandZoom()
  // Pixel hearts go out with the band's blits, so a band too short for them has none
  S.drawnHearts = Boolean(zoom) && drawsHearts()
  const meter = (key, lead = '') => beside(elements, meterIcons(key, lead), site.careButton?.(key, S.mon))
  const meterIcons = (key, lead) => {
    const text = Text({ color: meterStyle()[key].color, children: [lead + iconsFor(key)] })
    if (key !== 'happiness' || !S.drawnHearts) return text
    const source = heartsImage(filledIcons(key))
    // Until a blit says the terminal draws Images, the next tick asks with one
    S.sentHearts = S.imagesDrawn ? source.png : null
    return elements.Image({ key: 'hearts', source, columns: STAT_ICONS, rows: 1, alt: iconsFor(key) })
  }
  const level = Text({ dimColor: true, children: [levelLine()] })
  // The turns left of a boost, a line each under the level while it works on the mon on show:
  // rested after a compact, then a Lucky Egg's and a Soothe Bell's, which Cozy mode, setting
  // items aside, pauses. A green ↑ by each says it's a boost, a plain one a column wide anywhere.
  const boostLine = (icon, turns) => (turns > 0 ? [Text({ dimColor: true, children: [icon, Text({ color: 'success', children: ['↑'] }), ' ' + turns] })] : [])
  const boosts = [...boostLine('💤', S.restedTurns), ...(S.cozy ? [] : [...boostLine('🥚', S.luckyTurns), ...boostLine('🔔', S.sootheTurns)])]
  let corner
  S.drawnImage = false
  if (isGone(S.mon)) {
    // Ran away or lost with no other mon in the box, the band is just a line saying so
    S.bandId = null
    S.drawnHearts = false
    corner = [Text({ dimColor: true, children: [goneLine(S.mon)] })]
  } else if (zoom) {
    let sprite
    if (desktop) {
      const svg = svgNow()
      if (svg !== S.sentSvg) S.svgFrame += 1
      S.sentSvg = svg
      const alt = isOnStage(leadWild()) ? t('{mon} vs. {foe}', { mon: nameOf(S.mon), foe: foeAlt() }) : nameOf(S.mon) + (conditionOf(S.mon) ? ', ' + conditionOf(S.mon) : '')
      // Filling, the image has no size of its own, so it takes the width the meters leave
      // and keeps its aspect
      const size = site.fill ? {} : { width: zoom.columns * PIXEL_PX, height: zoom.rows * 2 * PIXEL_PX }
      const image = elements.Svg({ source: svg, alt, ...size })
      // The spot spans the stretch the mon walks rather than following it: the desktop draws
      // a Client again whenever its props change, and its frame drops every Client when one
      // draw is slow, so a spot moving with each step would court that many times a second
      const spot = site.touchSpot?.(S.mon, (S.margin + leadFloor()) / sceneColumns(), (S.margin + homeX() + SPRITES[S.mon].width) / sceneColumns())
      // Only the picture goes under each frame's key, so the spot's Client over it keeps its
      // place, and the desktop isn't handed a new one to start with every frame
      // Filling, it shrinks with the pane but grows no bigger than its own size, the room left
      // over going to its left
      const fill = site.fill ? { flexShrink: 1, minWidth: 0 } : {}
      sprite = Box({ key: 'scene', position: 'relative', ...fill, children: [Box({ key: 'pokemon-' + S.svgFrame, ...fill, children: [image] }), ...over(elements, spot), ...bandCard(elements, site)] })
    } else if (drawsImage()) {
      const source = imageNow(zoom)
      // Until a blit says the terminal draws Images, the next tick asks with one
      S.sentImage = S.imagesDrawn ? source.png : null
      S.drawnImage = true
      sprite = elements.Image({ key: 'pokemon', source, columns: zoom.columns, rows: zoom.rows, alt: ' ' })
    } else {
      S.sentCells = cellsNow()
      sprite = elements.Raster({ key: 'pokemon', columns: zoom.columns, rows: zoom.rows, cells: S.sentCells })
    }
    // The battle buttons go under the meters of the mon facing the foe, here or the buddy's. On
    // the desktop their line is kept empty without a battle, so the mon and its meters stay
    // put, and the pane keeps its size, as one starts.
    const buttons = desktop && !isAtBuddy(S.wild) ? (site.buttons ?? []) : []
    // An evolution's button goes under them, in their empty line without a battle
    const evolve = site.evolveButton ? [site.evolveButton] : []
    const slot = desktop && buttons.length === 0 && evolve.length === 0 ? [Text({ children: [' '] })] : [...buttons, ...evolve]
    const meterRows = S.needsOn ? cared(elements, site, S.mon, [meterIcons('food', ''), meterIcons('happiness', '')]) : []
    const meterLines = [level, ...boosts, ...meterRows, ...slot]
    // The care column is one line standing two rows tall, so counting the lines alone would
    // leave the band a row short of its own meters
    const meterHeight = meterLines.length + (meterRows.length === 1 ? 1 : 0)
    if (S.panel > 0) {
      const meters = Box({ position: 'absolute', right: 0, bottom: 0, width: panelColumns, paddingLeft: 1, flexDirection: 'column', children: meterLines })
      corner = [Box({ position: 'relative', children: [sprite, meters] })]
    } else {
      // The site may keep the meters' column as wide as the battle's buttons, so nothing beside it
      // moves as they or a meter's button come and go
      const wide = site.metersColumns ? { minWidth: site.metersColumns + 1 } : {}
      const meters = Box({ flexDirection: 'column', justifyContent: 'flex-end', flexShrink: 0, paddingLeft: 1, ...wide, children: meterLines })
      // A filling image shrinks to fit beside the meters, so there they always show
      corner = site.fill || site.bodyColumns >= zoom.columns + panelColumns ? [sprite, meters] : [sprite]
      // The desktop clips the band's right edge, so its meters keep clear of it, and a picture
      // shorter than their lines, as a small band's, keeps the row tall enough for them all,
      // standing on its floor, where the ground of the decorations beside it runs
      if (desktop) corner = [Box({ flexDirection: 'row', ...(site.fill ? { flexGrow: 1, minWidth: 0, justifyContent: 'flex-end' } : { flexShrink: 0, alignItems: 'flex-end' }), minHeight: meterHeight, paddingRight: 2, children: corner })]
    }
  } else {
    // Too short even for a shrunk mon: its name, level, and meters on one line, and no blits,
    // the foe it faces named after them, and on the desktop the battle's buttons after it all
    S.bandId = null
    const foe = isOnStage(leadWild()) ? ' · ' + t('vs. {foe}', { foe: foeAlt() }) : ''
    const name = Text({ children: [nameOf(S.mon) + ' ' + levelLine() + (conditionOf(S.mon) ? ' ' + conditionOf(S.mon) : '') + foe] })
    const meters = S.needsOn ? [meter('food', ' '), meter('happiness', ' ')] : []
    const buttons = desktop && !isAtBuddy(S.wild) && site.buttons?.length > 0 ? [Box({ paddingLeft: 1, children: site.buttons })] : []
    corner = [Box({ flexDirection: 'row', children: [name, ...meters, ...buttons, ...(site.evolveButton ? [site.evolveButton] : [])] })]
  }

  return corner
}

// The buddies' rows under the scene, one under the other in the order picked, each with a
// row between, while the pane has the rows for them below a full-size scene. A buddy that
// doesn't fit, and every one after it, stays out of sight, and one that loses its row goes
// back in its ball, to come out again once there's room.
export function drawBuddies(elements, e, site) {
  const fullSize = bandZoom()?.scale === 1 && !isSmall()
  let used = bandRows()
  let fits = fullSize
  const rows = []
  // Each buddy teleporting out keeps its row, where it was, till its ring has passed, as the tick
  // lets it go
  const all = [...S.buddies]
  for (const l of S.buddiesLeaving) all.splice(Math.min(l.index, all.length), 0, l.b)
  for (const b of all) {
    const shows = S.buddiesLeaving.some((l) => l.b === b) || canShowBuddy(b)
    fits = fits && (!shows || used + 1 + buddyRows(b) <= site.maxRows)
    if (!fits || !shows) {
      if (b.shown) resetBuddy(b)
      b.shown = false
      continue
    }
    b.shown = true
    used += 1 + buddyRows(b)
    rows.push(buddyRow(elements, e, site, b))
  }
  return rows
}

// A buddy's row: its pixels with its level and meters beside them, laid out like the
// scene's on the surface. The desktop draws the battle buttons under the meters of the
// buddy facing a foe.
function buddyRow(elements, e, site, b) {
  const desktop = e.surface === 'desktop'
  const { Box, Text } = elements
  // As wide as the scene, so on the desktop, where both fill the pane's width, their pixels
  // draw the same size. In the terminal it keeps clear of its meters. A battle in the row
  // grows the scene, and so the row, as wide as it takes.
  const panelColumns = meterColumns() + 1
  const scene = desktop ? sceneColumns() : Math.min(sceneColumns(), site.bodyColumns - panelColumns)
  // A buddy at home, as when it faces a foe, stays at home as the row grows or shrinks
  const m = b.crew[0]
  const wasHome = m && m.x === buddyHomeX(b)
  b.columns = Math.max(SPRITES[b.name].width, scene)
  if (wasHome) b.crew = [{ ...m, x: buddyHomeX(b) }]
  const rows = buddyRows(b)
  b.drawnRows = rows
  const fighting = visitedBuddy() === b
  let sprite
  if (desktop) {
    const svg = buddySvg(b)
    if (svg !== b.sentSvg) b.svgFrame += 1
    b.sentSvg = svg
    const size = site.fill ? {} : { width: b.columns * PIXEL_PX, height: rows * 2 * PIXEL_PX }
    const alt = nameOf(b.name) + (fighting && isOnStage(S.wild) ? ' vs. ' + foeAlt() : '')
    const image = elements.Svg({ source: svg, alt, ...size })
    // As the lead's, the spot spans the stretch the buddy walks
    const reach = buddyReach(b)
    const spot = m ? site.touchSpot?.(b.name, Math.max(0, reach.lo) / b.columns, (reach.hi + SPRITES[b.name].width) / b.columns) : null
    const fill = site.fill ? { flexShrink: 1, minWidth: 0 } : {}
    sprite = Box({ key: 'buddy-scene-' + b.name, position: 'relative', ...fill, children: [Box({ key: 'buddy-' + b.name + '-' + b.svgFrame, ...fill, children: [image] }), ...over(elements, spot)] })
  } else {
    b.sentCells = buddyCells(b)
    sprite = elements.Raster({ key: 'buddy-' + b.name, columns: b.columns, rows, cells: b.sentCells })
  }
  const icons = (key) => Text({ color: meterStyle()[key].color, children: [iconsFor(key, b.name)] })
  const level = Text({ dimColor: true, children: [levelLine(b.name)] })
  const buttons = desktop && fighting ? (site.buttons ?? []) : []
  const lines = [...(S.needsOn ? [level, ...cared(elements, site, b.name, [icons('food'), icons('happiness')])] : [level]), ...buttons]
  const meters = Box({ flexDirection: 'column', justifyContent: 'flex-end', flexShrink: 0, paddingLeft: 1, children: lines })
  // The desktop clips the pane's right edge, so its meters keep clear of it, as the scene's do
  const row = Box({ flexDirection: 'row', ...(site.fill ? { flexGrow: 1, minWidth: 0, justifyContent: 'flex-end' } : { flexShrink: 0 }), paddingRight: desktop ? 2 : 0, children: [sprite, meters] })
  return Box({ key: 'buddy-row-' + b.name, flexDirection: 'row', justifyContent: 'flex-end', marginTop: 1, children: [row] })
}

// The Egg's row under the buddies on the desktop, while the pane has room for it under a
// full-size scene: the Egg with its hops, sparkles, and cracks, and beside it how far along
// it is, as a bar and in words, never what's inside. The mon just hatched shows there for
// a moment. Without the room, the Egg stays in the scene beside the mon.
const EGG_PX = 6
const EGG_ROW_ROWS = 7
const EGG_BAR_CELLS = 10
const HATCHED_PX = 3

// The present's row under the Egg's, as the Egg's is drawn: the present wobbling, shaking as
// it opens, its lid flying off, and then what was inside
const PRESENT_ROW_ROWS = EGG_ROW_ROWS
const shownPresent = () => S.opened?.present ?? S.presents[0] ?? null
export const presentRowSvg = () =>
  onceATick('present', '', () => pastSvg(stampsSvg(presentRowStamps(shownPresent(), { opening: S.opening, opened: S.opened, tick: S.tick, width: ROW_WIDTH, height: ROW_HEIGHT }), ROW_WIDTH, ROW_HEIGHT)))

// The rows the scene and every row under it ahead of a trainer's want, all buddies that can
// show, the Egg, and a present, whether or not the pane has room for them now: a trainer's big
// row takes only what they leave, so it never pushes one out. The pictures' rows as pictureRows
// counts them, as drawn where that's not one a strip row.
export const rowsWanted = (pictureRows = (rows) => rows) =>
  pictureRows(bandRows()) +
  S.buddies.filter(canShowBuddy).reduce((rows, b) => rows + 1 + pictureRows(buddyRows(b)), 0) +
  (S.egg || S.hatched ? 1 + EGG_ROW_ROWS : 0) +
  (S.presents.length > 0 || S.opened ? 1 + PRESENT_ROW_ROWS : 0) +
  memoryRowRows() +
  signalRowRows()

export function drawPresentRow(elements, site) {
  const { Box, Text } = elements
  const present = shownPresent()
  const used = bandRows() + S.buddies.filter((b) => b.shown).reduce((rows, b) => rows + 1 + buddyRows(b), 0) + (S.eggInRow ? 1 + EGG_ROW_ROWS : 0)
  S.presentInRow = present !== null && (site.fill || (bandZoom()?.scale === 1 && !isSmall() && used + 1 + PRESENT_ROW_ROWS <= site.maxRows))
  if (!S.presentInRow) return []
  const picture = presentPicture(elements, EGG_PX)
  const more = S.presents.length - (S.opened ? 0 : 1)
  const title = Text({ bold: true, children: [presentName(present) + (more > 0 ? t(', {n} more waiting', { n: more }) : '')] })
  const words = S.opened ? (S.opened.found ? t('Inside was {found}!', { found: S.opened.found }) : t('Opening...')) : S.opening ? t('The ribbon comes undone...') : t('What could be inside?')
  const lines = [title, Text({ dimColor: true, children: [words] }), ...(site.openButton ? [site.openButton] : [])]
  const info = Box({ flexDirection: 'column', justifyContent: 'center', paddingLeft: 1, minWidth: 0, children: lines })
  return [Box({ key: 'present-row', flexDirection: 'row', alignItems: 'center', marginTop: 1, paddingLeft: 2, children: [picture, info] })]
}

// On the desktop's band, an event's decorations, today's place, its scenery and mood, and the
// sky's stars, bats, and clouds run on behind the band's left side up to the scene, at the
// scene's size, shrunk as it is: drawn
// BACKDROP_COLUMNS wide and cut on the left where the band's room ends, so the scene and the
// mon's walk stay as they are. The moon stays in the scene's sky alone.
const BACKDROP_COLUMNS = 120
export function festiveBackdrop({ Box, Svg }) {
  const zoom = bandZoom()
  if (!zoom) return []
  const pixels = bandRows() * 2
  const svg = onceATick('backdrop', pixels, () => {
    const stamps = [...festiveStamps(BACKDROP_COLUMNS, pixels, S.tick, S.nowMs, { upTo: BACKDROP_COLUMNS, salt: 1 }), ...placeStamps(BACKDROP_COLUMNS, pixels, 0, 'backdrop')]
    return stamps.length === 0 ? null : pastSvg(stampsSvg(stamps, BACKDROP_COLUMNS, pixels))
  })
  if (svg === null) return []
  const height = zoom.rows * 2 * PIXEL_PX
  const image = Svg({ source: svg, alt: t('Event decorations'), width: Math.round((BACKDROP_COLUMNS * height) / pixels), height })
  return [Box({ key: 'backdrop', flexGrow: 1, minWidth: 0, overflow: 'hidden', flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'flex-end', children: [image] })]
}

// The present's picture, at px screen pixels a pixel, kept as one element while it doesn't move
function presentPicture({ Box, Svg }, px) {
  const svg = presentRowSvg()
  if (svg !== S.presentSentSvg) S.presentSvgFrame += 1
  S.presentSentSvg = svg
  return Box({ key: 'present-' + S.presentSvgFrame, children: [Svg({ source: svg, alt: t('Present'), width: ROW_WIDTH * px, height: ROW_HEIGHT * px })] })
}

// What stands at the desktop band's left end, the Egg, a present, or the mon just hatched, as
// play/bandfit.js takes it: its key, its parts, and the columns and rows they take, a button
// given as { client, label }
const bandItem = (key, parts, columns, rows) => ({ key, parts, columns: BAND_ITEM_PADDING + columns, rows })
const BAND_ITEM_PADDING = 1
const bandColumn = ({ Box }, key, children) => [Box({ key, flexDirection: 'column', alignItems: 'center', paddingLeft: BAND_ITEM_PADDING, children })]
// Screen pixels a pixel of the Egg's and the present's pictures there, and how tall they are
const BAND_EGG_PX = 3
const BAND_PICTURE_PX = ROW_HEIGHT * BAND_EGG_PX

// On the desktop's band a present stands beside the Egg at its left end, small, with its Open
// button under it, and once open what was inside, rather than in the scene; null with none
export function bandPresent(elements, open) {
  const present = shownPresent()
  if (present === null) return null
  const words = S.opened ? (S.opened.found ? t('Inside: {found}!', { found: S.opened.found }) : t('Opening...')) : null
  const found = words ? [elements.Text({ dimColor: true, children: [words] })] : []
  const parts = bandColumn(elements, 'band-present', [presentPicture(elements, BAND_EGG_PX), ...found, ...(open ? [open.client] : [])])
  const columns = Math.max(pictureColumns(ROW_WIDTH * BAND_EGG_PX), words ? cellsOf(words) : 0, open ? buttonCells(open.label) : 0)
  return bandItem('present', parts, columns, pictureRows(BAND_PICTURE_PX) + found.length + (open ? 1 : 0))
}

// The mon just hatched, at the band's left end in the Egg's place while its moment lasts, as
// the pane's row shows it: its picture as tall as the Egg's, and its name, a shiny's sparkling;
// null with none
export function bandHatched(elements) {
  if (!S.hatched) return null
  const { mon, variant } = S.hatched
  const sprite = SPRITES[mon]
  const width = Math.round((sprite.width * BAND_PICTURE_PX) / sprite.height)
  const words = (variant === 'shiny' ? '✨ ' : '') + displayName(mon) + '!'
  const parts = bandColumn(elements, 'band-hatched', [elements.Svg({ source: pastSvg(stillSvg(mon, variant)), alt: displayName(mon), width, height: BAND_PICTURE_PX }), elements.Text({ bold: true, children: [words] })])
  return bandItem('hatched', parts, Math.max(pictureColumns(width), cellsOf(words)), pictureRows(BAND_PICTURE_PX) + 1)
}

// The Egg's picture, at px screen pixels a pixel, kept as one element while it doesn't move
function eggPicture({ Box, Svg }, px) {
  const svg = eggRowSvg()
  if (svg !== S.eggSentSvg) S.eggSvgFrame += 1
  S.eggSentSvg = svg
  return Box({ key: 'egg-' + S.eggSvgFrame, children: [Svg({ source: svg, alt: t('Egg'), width: ROW_WIDTH * px, height: ROW_HEIGHT * px })] })
}

// How far along the Egg is, as a bar of cells
function eggBar({ Box, Text }, cells) {
  const filled = Math.floor(eggShare(S.egg) * cells)
  return Box({
    flexDirection: 'row',
    children: [Text({ color: 'success', children: ['■'.repeat(filled)] }), Text({ dimColor: true, children: ['□'.repeat(cells - filled)] })],
  })
}

// On the desktop's band the Egg stands at its left end, small, with a short bar under it and its
// Hatch button once it's ready, rather than in the scene beside the mon; null with none
const BAND_BAR_CELLS = 6
export function bandEgg(elements, hatch) {
  if (S.egg === null) return null
  const bar = eggBar(elements, BAND_BAR_CELLS)
  const parts = bandColumn(elements, 'band-egg', [eggPicture(elements, BAND_EGG_PX), bar, ...(hatch ? [hatch.client] : [])])
  const columns = Math.max(pictureColumns(ROW_WIDTH * BAND_EGG_PX), BAND_BAR_CELLS, hatch ? buttonCells(hatch.label) : 0)
  return bandItem('egg', parts, columns, pictureRows(BAND_PICTURE_PX) + 1 + (hatch ? 1 : 0))
}

export const eggRowSvg = () => onceATick('egg', '', () => pastSvg(stampsSvg(eggRowStamps(S.egg, { hatching: S.hatching, tick: S.tick, steppedAt: S.eggSteppedAt }), ROW_WIDTH, ROW_HEIGHT)))

export function drawEggRow(elements, site) {
  const { Box, Svg, Text } = elements
  const used = bandRows() + S.buddies.filter((b) => b.shown).reduce((rows, b) => rows + 1 + buddyRows(b), 0)
  // A pane whose pictures fill its width draws them smaller than their rows count, so there
  // the Egg always has its row, the pane scrolling to it if it must
  S.eggInRow = Boolean(S.egg || S.hatched) && (site.fill || (bandZoom()?.scale === 1 && !isSmall() && used + 1 + EGG_ROW_ROWS <= site.maxRows))
  if (!S.eggInRow) return []
  let picture
  let lines
  if (S.hatched) {
    const { mon, variant } = S.hatched
    const sprite = SPRITES[mon]
    picture = Svg({ source: pastSvg(stillSvg(mon, variant)), alt: displayName(mon), width: sprite.width * HATCHED_PX, height: sprite.height * HATCHED_PX })
    lines = [Text({ bold: true, children: [t(variant === 'shiny' ? 'A shiny {name} hatched!' : 'A {name} hatched!', { name: displayName(mon) })] }), Text({ dimColor: true, children: [t('It joined your box.')] })]
  } else {
    picture = eggPicture(elements, EGG_PX)
    lines = [Text({ bold: true, children: [t('Egg')] }), eggBar(elements, EGG_BAR_CELLS), Text({ dimColor: true, children: [eggWords(S.egg, S.hatching)] }), ...(site.hatchButton ? [site.hatchButton] : [])]
  }
  const info = Box({ flexDirection: 'column', justifyContent: 'center', paddingLeft: 1, minWidth: 0, children: lines })
  return [Box({ key: 'egg-row', flexDirection: 'row', alignItems: 'center', marginTop: 1, paddingLeft: 2, children: [picture, info] })]
}

// A card the desktop shows by itself while the pointer is over the keyed Box it's drawn in, no
// hook running and nothing moving, placed by place's offsets and width: light words on a dark
// card, or dark on a light one in a light theme, set as colors, since the desktop draws the
// theme's inverted ones dark on dark
const CARD_COLORS = { dark: { card: '#3a3d44', words: '#f2f2f2' }, light: { card: '#f2f2f2', words: '#24262b' } }
export function hoverCard({ Box, Text }, words, place) {
  const colors = CARD_COLORS[S.ink === INKS.light ? 'light' : 'dark']
  return Box({ position: 'absolute', ...place, display: 'none', hover: { display: 'flex' }, paddingX: 1, backgroundColor: colors.card, children: [Text({ color: colors.words, children: [words] })] })
}

// What someone says, a gym's leader or someone of an errand, in a speech bubble: a rounded
// frame in the theme's grey, or the colour given, as Oak's gold for a turn of the story, its tail
// pointing back at them
const BUBBLE = 'inactive'
export const speechBubble = ({ Box, Text }, words, color = BUBBLE) =>
  Box({
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    children: [Text({ color, children: ['◀'] }), Box({ borderStyle: 'round', borderColor: color, paddingX: 1, flexShrink: 1, children: [Text({ children: [words] })] })],
  })
