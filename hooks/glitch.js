// MissingNo.'s glitch over a picture: its colors turned inside out and some of its rows slipped
// sideways, which rows and how far by seed, so a new seed slips them anew. It works on the SVG
// paint.js makes, a path per color whose runs each start with an absolute "M<x> <y>".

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
    .replace(/M(-?\d+) (\d+)/g, (run, x, y) => {
      const roll = (Math.imul(Number(y) + 1, 2654435761) ^ Math.imul(seed + 1, 40503)) >>> 0
      if (roll % SLIP_ONE_IN !== 0) return run
      const slip = ((roll >>> 8) % (SLIP_MOST * 2 + 1)) - SLIP_MOST
      return 'M' + (Number(x) + slip) + ' ' + y
    })
}
