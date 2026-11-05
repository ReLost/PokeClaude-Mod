// The garden's pictures: a plot at each stage of its berry's growth, as SVG

import { stamp } from './art.js'
import { GARDEN_BERRIES, stageOf } from './garden.js'
import { stampsSvg } from './paint.js'

// A plot's picture at each stage, 16x16: d soil, E its shade, l its light, g leaf, G dark leaf,
// f petal, y flower's heart, b the berry's rim, B its body, h its shine
const PLOT_SIZE = 16
const STAGES = [
  [
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '.......EE.......',
    '...lldddddddll..',
    '.ldddEddddEdddl.',
    'ddEdddddEdddddEd',
  ],
  [
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '......gg.gg.....',
    '.....gGGgGGg....',
    '......ggGgg.....',
    '........G.......',
    '........G.......',
    '...lldddddddll..',
    '.ldddEddddEdddl.',
    'ddEdddddEdddddEd',
  ],
  [
    '................',
    '................',
    '................',
    '......gggg......',
    '....ggGgggGg....',
    '...gGgggGgggg...',
    '..gggGgggggGgg..',
    '..gGggggGgggGg..',
    '..ggggGgggGggg..',
    '...gGgggggggG...',
    '....ggGgGgggg...',
    '......ggGg......',
    '.......GG.......',
    '...lldddddddll..',
    '.ldddEddddEdddl.',
    'ddEdddddEdddddEd',
  ],
  [
    '................',
    '................',
    '................',
    '......gfyf......',
    '....ggGgfgGg....',
    '...gGgggGggfyf..',
    '..fyfGgggggGfg..',
    '..gfggggGgggGg..',
    '..ggggGgfyfGgg..',
    '...gGgggfggfG...',
    '....ggGgGgfyf...',
    '......ggGg......',
    '.......GG.......',
    '...lldddddddll..',
    '.ldddEddddEdddl.',
    'ddEdddddEdddddEd',
  ],
  [
    '................',
    '................',
    '................',
    '......gggg......',
    '....gbbgggGbbg..',
    '...gbhBbGggbhBb.',
    '..ggbBBbggGbBBb.',
    '..gGgbbgGbbgbbg.',
    '..ggggGgbhBbGgg.',
    '...gbbggbBBbG...',
    '...bhBbgGbbgg...',
    '...bBBbggGg.....',
    '....bb.GG.......',
    '...lldddddddll..',
    '.ldddEddddEdddl.',
    'ddEdddddEdddddEd',
  ],
]
const PLANT_COLORS = { d: 0x7a5230, E: 0x5a3a20, l: 0x9a7048, g: 0x58a040, G: 0x3a7a2a, f: 0xf06292, y: 0xffeb3b }
const plotSvgs = new Map()
export function plotSvg(plot) {
  const stage = stageOf(plot)
  const id = stage + ' ' + plot.berry
  if (!plotSvgs.has(id)) {
    const { b, B, h } = plot.berry ? GARDEN_BERRIES[plot.berry].colors : { b: 0, B: 0, h: 0 }
    plotSvgs.set(id, stampsSvg([stamp(0, 0, STAGES[stage], { ...PLANT_COLORS, b, B, h })], PLOT_SIZE, PLOT_SIZE))
  }
  return plotSvgs.get(id)
}
