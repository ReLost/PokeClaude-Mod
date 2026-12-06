// Pixels as SVG: a picture's pixels, or stamps laid over each other, as one path of rectangles
// a color, for the desktop, which has no Raster.

export const hexOf = (color) => '#' + color.toString(16).padStart(6, '0')

// Each color's pixels as one path of rectangles, the colors painted one over another, the one
// with the most pixels first, so the SVG sent many times a second stays small: a run of a color
// in a row reaches from a pixel of its own to its last one before an empty pixel or one of a
// color painted earlier, under the pixels of the colors painted after it, and grows down over
// the rows under it that repeat the run. A ground many specks lie on is so a few wide rectangles,
// not the pieces left between them. Each rectangle's path is left open, as a fill closes it all
// the same, and starts by a move from the last one's end where that's shorter to write than
// where it stands.
const EMPTY = -1
export function pixelRuns(pixelAt, width, height) {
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
export function svgOf(runs, width, height, text = '') {
  const paths = pathsOf(runs)
  const font = text ? `<g font-family="monospace" font-size="2" text-anchor="middle">${text}</g>` : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges">${paths}${font}</svg>`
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
  return pixelRuns((x, y) => grid[y * across + x], width, height)
}
