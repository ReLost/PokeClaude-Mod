import { HEART_CELL, HEART_ICON, HEART_TOP, METER_STYLES, stampPixel } from './art.js'
import { buddyRows } from './buddy.js'
import { DEFAULT_COLOR, IMAGE_UP, IMAGE_WAIT_TICKS, TICK_MS } from './constants.js'
import { SPRITES } from './frames.js'
import { bandRows, bandZoom, isSmall, sceneColumns, sceneMaxPx, underPanel } from './layout.js'
import { STAT_ICONS } from './meters.js'
import { encodePng } from './png.js'
import { idleFade, idleJolt, idleStamps } from './idlemoves.js'
import { buddyFrame, fadeOrder, frameNow, soloFrame } from './scene.js'
import { boxOf, COLORS } from './sprites.js'
import { S } from './state.js'
import { zoomedAt } from './zoom.js'

// The frame packed for the surface it shows on: Raster cells, a PNG for the small band's
// Image, or an Svg on the desktop, and the happiness meter's pixel hearts

const UPPER_HALF = 0x2580
const LOWER_HALF = 0x2584
const SPACE = 0x20

// A desktop picture made at most once a tick. A look whether it changed makes it afresh, and the
// draw that follows, as late as the desktop comes to it, takes the one that look made, for up to
// LOOK_KEPT_TICKS, so none is made twice; a press between them shows once the next look catches
// it. Only the last of each kind is kept, made at the size it names, and one made before the save
// loaded, of the defaults, is never reused.
const LOOK_KEPT_TICKS = 1000 / TICK_MS
const lastMade = new Map()
let looking = false
export function lookAt(look) {
  looking = true
  try {
    return look()
  } finally {
    looking = false
  }
}
export function onceATick(kind, size, make) {
  const made = lastMade.get(kind)
  const kept = made?.size === size && made.loaded === S.saveLoaded && (made.tick === S.tick || (!looking && made.looked && S.tick - made.tick < LOOK_KEPT_TICKS))
  if (kept) {
    made.looked ||= looking
    return made.picture
  }
  const picture = make()
  lastMade.set(kind, { tick: S.tick, size, loaded: S.saveLoaded, picture, looked: looking })
  return picture
}

export const drawsImage = () => S.bandSurface === 'terminal' && isSmall() && !S.noImages && S.imageRetryAt === null
// The text hearts are pixel hearts on the same terminals, which learn from the hearts'
// blits whether the terminal draws them, even while the band is large
export const drawsHearts = () => S.bandSurface === 'terminal' && !S.emojiOn && S.needsOn && !S.noImages && S.imageRetryAt === null

// Only kitty, Ghostty, and newer iTerm2 builds draw kitty's image placeholders. Other
// terminals print them as boxes, as xterm.js does in VS Code and Obsidian, even when
// CLAUDE_CODE_FORCE_TERMINAL_IMAGES has the host send them and report them drawn. iTerm2
// 3.7 and older, before the 2026-09-18 nightly, freezes a swapped Image's source.
export function drawsImages({ program, version, term, kittyWindow }) {
  if (kittyWindow || term === 'xterm-kitty' || term === 'xterm-ghostty' || program === 'ghostty') return true
  if (program !== 'iTerm.app') return false
  const [major, minor, patch = ''] = String(version ?? '').split('.')
  if (Number(major) > 3 || (Number(major) === 3 && Number(minor) > 7)) return true
  const nightly = /^(\d{8})-nightly$/.exec(patch)
  return Boolean(nightly && Number(nightly[1]) >= 20260918)
}

// /pokemon images auto trusts the terminal list above, and on and off override it
export const IMAGE_MODES = { auto: () => S.knownImages, on: () => true, off: () => false }
export function applyImageMode() {
  S.noImages = !IMAGE_MODES[S.imageMode]()
  S.imageRetryAt = null
  S.imageWait = IMAGE_WAIT_TICKS[0]
}

// The full-size frame, padded on the left and top to fill the zoomed box at its scale, so
// every pixel keeps its shape in it, the top's padding an even count of pixel rows, so the
// glyphs' cells, two pixel rows each, stay on the rows of the pixels they stand over
function fullFrame(zoom) {
  const { at, glyphs } = frameNow(true)
  const scene = sceneColumns()
  const sceneRows = bandRows() * 2
  const width = Math.max(scene, Math.round(zoom.columns / zoom.scale))
  const tall = Math.max(sceneRows, Math.round((zoom.rows * 2) / zoom.scale))
  const height = tall - ((tall - sceneRows) % 2)
  const [dx, dy] = [width - scene, height - sceneRows]
  // The glyphs' cells move with the frame
  const moved = new Map([...glyphs].map(([cell, glyph]) => {
    const [cx, cy] = cell.split(',').map(Number)
    return [cx + dx + ',' + (cy + dy / 2), glyph]
  }))
  return { at: (cx, py) => at(cx - dx, py - dy), glyphs: moved, width, height }
}

// The last frame encoded, a color or -1 per full-size pixel, and its Image source
let encodedPixels = null
let encodedWidth = 0
let encodedSource = null

// The full-size frame as a PNG, each pixel IMAGE_UP wide and tall. A frame like the last
// one encoded reuses its PNG.
export function imageNow(zoom) {
  const { at, width, height } = fullFrame(zoom)
  const pixels = new Int32Array(width * height)
  const blank = underPanel(zoom)
  let same = encodedPixels?.length === pixels.length && encodedWidth === width
  for (let py = 0; py < height; py++) {
    for (let cx = 0; cx < width; cx++) {
      const c = at(cx, py)
      const i = py * width + cx
      pixels[i] = c === null || blank(zoomedAt(cx, zoom.scale), zoomedAt(py, zoom.scale) >> 1) ? -1 : c
      if (same && pixels[i] !== encodedPixels[i]) same = false
    }
  }
  if (same) return encodedSource
  const span = width * IMAGE_UP * 4
  const bytes = new Uint8Array(span * height * IMAGE_UP)
  for (let py = 0; py < height; py++) {
    const line = py * IMAGE_UP * span
    for (let cx = 0; cx < width; cx++) {
      const c = pixels[py * width + cx]
      if (c < 0) continue
      for (let o = line + cx * IMAGE_UP * 4, end = o + IMAGE_UP * 4; o < end; o += 4) {
        bytes[o] = c >> 16
        bytes[o + 1] = (c >> 8) & 255
        bytes[o + 2] = c & 255
        bytes[o + 3] = 255
      }
    }
    for (let k = 1; k < IMAGE_UP; k++) bytes.copyWithin(line + k * span, line, line + span)
  }
  encodedPixels = pixels
  encodedWidth = width
  encodedSource = { png: encodePng(width * IMAGE_UP, height * IMAGE_UP, bytes) }
  return encodedSource
}

// Pack pixels into Raster cells, two pixels per cell with half blocks. special gives the
// words of a cell drawn some other way, from its top and bottom colors, or null.
function packCells(at, columns, rows, special = () => null) {
  const words = new Uint32Array(columns * rows * 3)
  for (let cy = 0; cy < rows; cy++) {
    for (let cx = 0; cx < columns; cx++) {
      const i = (cy * columns + cx) * 3
      const upper = at(cx, cy * 2)
      const lower = at(cx, cy * 2 + 1)
      const own = special(cx, cy, upper, lower)
      if (own) words.set(own, i)
      // A cell one color top and bottom is a space on that background, which every
      // terminal fills edge to edge. Only a cell split in two needs a half block, whose
      // shape depends on the font and can leave thin seams between rows.
      else if (upper !== null && upper === lower) words.set([SPACE, DEFAULT_COLOR, upper], i)
      else if (upper !== null) words.set([UPPER_HALF, upper, lower ?? DEFAULT_COLOR], i)
      else if (lower !== null) words.set([LOWER_HALF, lower, DEFAULT_COLOR], i)
      else words.set([SPACE, DEFAULT_COLOR, DEFAULT_COLOR], i)
    }
  }
  return new Uint8Array(words.buffer).toBase64()
}

// Pack a frame into Raster cells, drawing the effects' glyphs and leaving the cells blank
// says blank
function frameCells(at, glyphs, columns, rows, blank = () => false) {
  return packCells(at, columns, rows, (cx, cy, upper, lower) => {
    if (blank(cx, cy)) return [SPACE, DEFAULT_COLOR, DEFAULT_COLOR]
    const glyph = glyphs.get(cx + ',' + cy)
    return glyph ? [glyph[0], glyph[1], upper ?? lower ?? DEFAULT_COLOR] : null
  })
}

// Pack the current frame into Raster cells, leaving the cells under the panel blank
export function cellsNow() {
  const { at, glyphs, zoom } = frameNow()
  return frameCells(at, glyphs, zoom.columns, zoom.rows, underPanel(zoom))
}

const hexOf = (color) => '#' + color.toString(16).padStart(6, '0')

// Each color's pixels as one path of rectangles, the colors painted one over another, the one
// with the most pixels first, so the SVG sent many times a second stays small: a run of a color
// in a row reaches from a pixel of its own to its last one before an empty pixel or one of a
// color painted earlier, under the pixels of the colors painted after it, and grows down over
// the rows under it that repeat the run. A ground many specks lie on is so a few wide rectangles,
// not the pieces left between them. Each rectangle's path is left open, as a fill closes it all
// the same, and starts by a move from the last one's end where that's shorter to write than
// where it stands.
const EMPTY = -1
function runsOf(pixelAt, width, height) {
  // Each pixel read once and kept as its color's number, the colors numbered as they're met,
  // whatever a caller has for one, and each color's pixels counted, a run of it at a time
  const [across, rows] = [Math.ceil(width), Math.ceil(height)]
  const pixels = new Int32Array(across * rows)
  const colors = []
  const counts = []
  const numbers = new Map()
  const numberOf = (color) => {
    if (!numbers.has(color)) {
      numbers.set(color, colors.length)
      colors.push(color)
      counts.push(0)
    }
    return numbers.get(color)
  }
  for (let py = 0, i = 0; py < rows; py++) {
    let [last, number, run] = [null, EMPTY, 0]
    for (let cx = 0; cx < across; cx++, i++) {
      const color = pixelAt(cx, py) ?? null
      if (color !== last) {
        if (number !== EMPTY) counts[number] += run
        ;[last, number, run] = [color, color === null ? EMPTY : numberOf(color), 0]
      }
      pixels[i] = number
      run++
    }
    if (number !== EMPTY) counts[number] += run
  }
  const painted = colors.map((_, number) => number).sort((a, b) => counts[b] - counts[a])
  const turn = new Int32Array(colors.length)
  painted.forEach((number, at) => (turn[number] = at))
  const rects = painted.map(() => [])
  const below = new Map()
  // A run ended in row py: one more row of the rectangle over it that it repeats, or a new one
  const close = (run, py) => {
    const id = run.left + ' ' + run.end + ' ' + run.turn
    const rect = below.get(id)
    if (rect?.bottom === py) return rect.bottom++
    const fresh = { left: run.left, top: py, width: run.end - run.left, bottom: py + 1 }
    below.set(id, fresh)
    rects[run.turn].push(fresh)
  }
  // The runs open at a pixel, the one painted first at the bottom, top the last: a pixel ends
  // those painted after its color, and an empty one ends them all
  const open = []
  for (let py = 0, i = 0; py < rows; py++) {
    let top = null
    for (let cx = 0; cx < across; cx++, i++) {
      const number = pixels[i]
      if (top !== null && top.number === number) {
        top.end = cx + 1
        continue
      }
      const at = number === EMPTY ? -1 : turn[number]
      while (top !== null && top.turn > at) {
        close(open.pop(), py)
        top = open.length > 0 ? open[open.length - 1] : null
      }
      if (number === EMPTY) continue
      if (top !== null && top.turn === at) top.end = cx + 1
      else open.push((top = { number, turn: at, left: cx, end: cx + 1 }))
    }
    while (open.length > 0) close(open.pop(), py)
  }
  const runs = new Map()
  painted.forEach((number, at) => {
    let d = ''
    let end = null
    for (const { left, top, width: w, bottom } of rects[at]) {
      const down = end ? top - end[1] : 0
      const there = `M${left} ${top}`
      const along = end ? `m${left - end[0]}${down < 0 ? '' : ' '}${down}` : there
      d += `${along.length < there.length ? along : there}h${w}v${bottom - top}h${-w}`
      end = [left, bottom]
    }
    runs.set(colors[number], d)
  })
  return runs
}

// The runs as paths, one a color, in the order they're painted
function pathsOf(runs) {
  let paths = ''
  for (const [color, d] of runs) paths += `<path fill="${hexOf(color)}" d="${d}"/>`
  return paths
}

// The SVG of runs over a width by height pixel box, with text drawn over them
function svgOf(runs, width, height, text = '') {
  const paths = pathsOf(runs)
  const font = text ? `<g font-family="monospace" font-size="2" text-anchor="middle">${text}</g>` : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges">${paths}${font}</svg>`
}

// A frame as SVG for the desktop, which has no Raster. Each pixel is a unit square, runs
// of one color in a row merged into one path per color. A glyph takes its whole cell, two
// pixels tall, over the cell's top color or else its bottom. The cells blank says are left out.
// Its own size is the largest it's drawn at, a narrower slot drawing it smaller.
function frameSvg(at, glyphs, width, height, blank = () => false) {
  const pixelAt = (cx, py) => {
    const cy = py >> 1
    return blank(cx, cy) || (glyphs.size > 0 && glyphs.has(cx + ',' + cy)) ? null : at(cx, py)
  }
  const runs = runsOf(pixelAt, width, height)
  const fill = (color, d) => runs.set(color, (runs.get(color) ?? '') + d)
  let text = ''
  for (const [cell, [code, color]] of glyphs) {
    const [cx, cy] = cell.split(',').map(Number)
    if (cx < 0 || cx >= width || cy < 0 || cy >= height / 2) continue
    const under = at(cx, cy * 2) ?? at(cx, cy * 2 + 1)
    if (under !== null) fill(under, `M${cx} ${cy * 2}h1v2h-1`)
    text += `<text x="${cx + 0.5}" y="${cy * 2 + 1.6}" fill="${hexOf(color)}">&#${code};</text>`
  }
  return svgOf(runs, width, height, text).replace('<svg ', `<svg width="${Math.round(width * sceneMaxPx())}" height="${Math.round(height * sceneMaxPx())}" `)
}

// Stamps over a width by height pixel box as SVG, the first stamp holding a pixel drawing it:
// painted onto a grid from the last to the first, each over its own pixels alone, as asking
// every stamp for every pixel takes seconds with a meadow's many stamps. A stamp between pixels
// starts on the next whole one down and right, as stampPixel has it.
export const stampsSvg = (stamps, width, height) => svgOf(stampRuns(stamps, width, height), width, height)
// The same as paths alone, for a picture whose layers move apart
export const stampsPaths = (stamps, width, height) => pathsOf(stampRuns(stamps, width, height))
function stampRuns(stamps, width, height) {
  const across = Math.ceil(width)
  const grid = new Array(across * Math.ceil(height)).fill(null)
  for (let i = stamps.length - 1; i >= 0; i--) {
    const { rows, colors } = stamps[i]
    const [left, top] = [Math.ceil(stamps[i].x), Math.ceil(stamps[i].y)]
    for (let y = Math.max(0, -top); y < rows.length && top + y < height; y++) {
      const row = rows[y]
      for (let x = Math.max(0, -left); x < row.length && left + x < width; x++) {
        const color = colors[row[x]] ?? null
        if (color !== null) grid[(top + y) * across + left + x] = color
      }
    }
  }
  return runsOf((x, y) => grid[y * across + x], width, height)
}

// A mon standing still, its first idle frame or the one asked, as SVG for the Pokédex and the
// welcome, in its colors or all in shade, a silhouette. Kept once made, since the Pokédex
// draws a page of them at a time.
const stillSvgs = new Map()
export function stillSvg(name, variant, shade = null, frame = 0) {
  const id = name + ' ' + variant + ' ' + shade + ' ' + frame
  if (stillSvgs.has(id)) return stillSvgs.get(id)
  const { width, height, variants } = SPRITES[name]
  const rows = variants[variant].idle[frame].rows
  const colors = COLORS[name][variant]
  const svg = svgOf(runsOf((x, y) => (rows[y][x] === '.' ? null : (shade ?? colors[rows[y][x]])), width, height), width, height)
  stillSvgs.set(id, svg)
  return svg
}

// The room the Trainer Card leaves around your partner, still or not, so the card holds still
// around it: to its left and above for its flourish, and ahead, to its right, for its signature
// move, as the welcome leaves a starter's
const CARD_ROOM = { left: 6, top: 6, ahead: 18 }
export const partnerCanvas = (name) => [CARD_ROOM.left + SPRITES[name].width + CARD_ROOM.ahead, SPRITES[name].height + CARD_ROOM.top]

// A mon as the Trainer Card shows it, still or in a flourish of one of its types, as the idle
// moves of idlemoves.js play it around the mon on show: lifted lift pixels as it hops, a Ghost
// fading and a Fighting jolting
const restingSvgs = new Map()
export function flourishSvg(name, variant, move = null, lift = 0) {
  if (move || lift !== 0) return flourishDrawn(name, variant, move, lift)
  const id = name + ' ' + variant
  if (!restingSvgs.has(id)) restingSvgs.set(id, flourishDrawn(name, variant, null, 0))
  return restingSvgs.get(id)
}
// A mon's pictures above forgotten, as when Unown shows another letter
export function forgetPictures(name) {
  for (const made of [stillSvgs, restingSvgs]) {
    for (const id of made.keys()) if (id.startsWith(name + ' ')) made.delete(id)
  }
}
function flourishDrawn(name, variant, move, lift) {
  const { width, height, variants } = SPRITES[name]
  const rows = variants[variant].idle[0].rows
  const colors = COLORS[name][variant]
  const [canvasWidth, canvasHeight] = partnerCanvas(name)
  const left = CARD_ROOM.left + (move ? idleJolt(move, 'left') : 0)
  const top = CARD_ROOM.top - lift
  const box = boxOf(rows, colors)
  const art = move ? idleStamps(move, { left: left + box.left, right: left + box.right, top: top + box.top, bottom: top + box.bottom }, 'left') : { over: [], under: [] }
  const fade = move ? idleFade(move) : 0
  const mon = (cx, py) => {
    const [x, y] = [cx - left, py - top]
    if (x < 0 || y < 0 || x >= width || y >= height || (fade > 0 && fadeOrder(x, y) < fade)) return null
    return colors[rows[y][x]] ?? null
  }
  const stampAt = (stamps, cx, py) => {
    for (const one of stamps) {
      const color = stampPixel(one, cx, py)
      if (color !== null) return color
    }
    return null
  }
  return svgOf(runsOf((cx, py) => stampAt(art.over, cx, py) ?? mon(cx, py) ?? stampAt(art.under, cx, py), canvasWidth, canvasHeight), canvasWidth, canvasHeight)
}

// Your partner on the Trainer Card playing its signature move, as the welcome shows a starter's:
// scene.js's soloFrame, its feet on the card's canvas's bottom
export function signatureSvg(name, attack) {
  const [width, height] = partnerCanvas(name)
  const rows = Math.ceil(height / 2)
  const solo = soloFrame(name, attack, width - CARD_ROOM.left, rows)
  const below = rows * 2 - height
  return svgOf(runsOf((cx, py) => solo(cx - CARD_ROOM.left, py + below), width, height), width, height)
}

// A buddy's row, as wide as it's laid out and as tall as the buddy and any foe in it, as
// Raster cells or an SVG
export function buddyCells(b) {
  const { at, glyphs } = buddyFrame(b)
  return frameCells(at, glyphs, b.columns, buddyRows(b))
}
export function buddySvg(b) {
  return onceATick('buddy ' + b.name, b.columns + ' ' + buddyRows(b), () => {
    const { at, glyphs } = buddyFrame(b)
    return frameSvg(at, glyphs, b.columns, buddyRows(b) * 2)
  })
}

// A mon alone in its row, playing attack or standing, as SVG, as scene.js's soloFrame draws it
export function soloSvg(mon, attack, columns, rows) {
  return frameSvg(soloFrame(mon, attack, columns, rows), new Map(), columns, rows * 2)
}

// The current frame as SVG, the cells under the panel left out. A small band draws every
// full-size pixel, and the Svg's size scales them down.
export function svgNow() {
  const zoom = bandZoom()
  return onceATick('scene', isSmall() + ' ' + zoom?.columns + ' ' + zoom?.rows + ' ' + zoom?.scale, () => {
    // A band drawn smaller than its scene, small or shrunk to fit a short band, sends the
    // whole frame for the desktop to scale down, keeping the outlines and eyes a vote of
    // pixels would lose
    if (zoom && zoom.scale < 1) {
      const full = fullFrame(zoom)
      return frameSvg(full.at, full.glyphs, full.width, full.height)
    }
    const { at, glyphs, zoom: drawn } = frameNow()
    return frameSvg(at, glyphs, drawn.columns, drawn.rows * 2, underPanel(drawn))
  })
}

// The happiness meter as pixel hearts, one PNG per number filled, each pixel IMAGE_UP
// wide and tall like the small band's
const heartPngs = new Map()
export function heartsImage(filled) {
  if (heartPngs.has(filled)) return heartPngs.get(filled)
  const color = Number.parseInt(METER_STYLES.text.happiness.color.slice(1), 16)
  const width = STAT_ICONS * HEART_CELL * IMAGE_UP
  const height = 2 * HEART_CELL * IMAGE_UP
  const inHeart = (rx, ry) => (HEART_ICON[ry]?.[rx] ?? '.') !== '.'
  const bytes = new Uint8Array(width * height * 4)
  for (let k = 0; k < STAT_ICONS; k++) {
    HEART_ICON.forEach((row, ry) => {
      for (let rx = 0; rx < row.length; rx++) {
        if (!inHeart(rx, ry)) continue
        const rim = [1, 2].some((d) => !inHeart(rx - d, ry) || !inHeart(rx + d, ry) || !inHeart(rx, ry - d) || !inHeart(rx, ry + d))
        if (k >= filled && !rim) continue
        for (let py = (HEART_TOP + ry) * IMAGE_UP; py < (HEART_TOP + ry + 1) * IMAGE_UP; py++) {
          for (let px = (k * HEART_CELL + rx) * IMAGE_UP; px < (k * HEART_CELL + rx + 1) * IMAGE_UP; px++) {
            const o = (py * width + px) * 4
            bytes.set([color >> 16, (color >> 8) & 255, color & 255, 255], o)
          }
        }
      }
    })
  }
  const source = { png: encodePng(width, height, bytes) }
  heartPngs.set(filled, source)
  return source
}
