// MissingNo.'s glitch over a picture: its colors turned inside out and some of its rows slipped
// sideways, which rows and how far by seed, so a new seed slips them anew. It works on the SVG
// paint.js makes with svg.js, a path per color of runs "M<x> <y>h<w>v<h>h-<w>", each starting
// where it stands or by a move "m<dx> <dy>" from the last one's end.

const SLIP_ONE_IN = 3
const SLIP_MOST = 3

const inverted = (hex) => '#' + (0xffffff ^ parseInt(hex, 16)).toString(16).padStart(6, '0')

// The pictures glitched with the seed on now, each kept till the seed moves on
let kept = { seed: null, svgs: new Map() }

export function glitchSvg(svg, seed) {
  if (kept.seed !== seed) kept = { seed, svgs: new Map() }
  if (!kept.svgs.has(svg)) kept.svgs.set(svg, slipped(svg, seed))
  return kept.svgs.get(svg)
}

// The pictures kept let go of, as the glitch ends
export function forgetGlitched() {
  kept = { seed: null, svgs: new Map() }
}

function slipped(svg, seed) {
  return svg
    .replace(/fill="#([0-9a-fA-F]{6})"/g, (_, hex) => `fill="${inverted(hex)}"`)
    .replace(/ d="([^"]*)"/g, (_, d) => ` d="${slippedPath(d, seed)}"`)
}
// How far a row slips, by seed
function slipOf(y, seed) {
  const roll = (Math.imul(y + 1, 2654435761) ^ Math.imul(seed + 1, 40503)) >>> 0
  return roll % SLIP_ONE_IN === 0 ? ((roll >>> 8) % (SLIP_MOST * 2 + 1)) - SLIP_MOST : 0
}
// A path's runs, each written where it stands, slipped by its top row
const RUN = /([Mm])(-?\d+) ?(-?\d+)h(\d+)v(\d+)h(-\d+)/g
function slippedPath(d, seed) {
  let [x, y] = [0, 0]
  return d.replace(RUN, (_, move, a, b, wide, tall, back) => {
    ;[x, y] = move === 'M' ? [Number(a), Number(b)] : [x + Number(a), y + Number(b)]
    const run = `M${x + slipOf(y, seed)} ${y}h${wide}v${tall}h${back}`
    y += Number(tall)
    return run
  })
}
