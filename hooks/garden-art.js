// The garden's pictures: a plot at each stage of its berry's growth, as SVG

import { stamp } from './art.js'
import { GARDEN_BERRIES, stageOf } from './garden.js'
import { stampsSvg } from './paint.js'

// A plot's picture at each stage, 8x8: d soil, g leaf, G dark leaf, f petal, y flower's heart,
// B the berry's body, h its shine
const STAGES = [
  ['........', '........', '........', '........', '........', '........', '.d.dd.d.', 'dddddddd'],
  ['........', '........', '........', '...g.g..', '....g...', '....g...', '..dddd..', 'dddddddd'],
  ['........', '........', '..gggg..', '.gGggGg.', '.gggGgg.', '..gGgg..', '..dddd..', 'dddddddd'],
  ['..f...f.', '.fyf.fyf', '.gfggGf.', '.gGggGg.', '.gggGgg.', '..gGgg..', '..dddd..', 'dddddddd'],
  ['........', '.BB..BB.', '.Bh.gBh.', '.gGBBGg.', '.gBhGgg.', '..gGgg..', '..dddd..', 'dddddddd'],
]
const PLANT_COLORS = { d: 0x7a5230, g: 0x58a040, G: 0x3a7a2a, f: 0xf06292, y: 0xffeb3b }
const plotSvgs = new Map()
export function plotSvg(plot) {
  const stage = stageOf(plot)
  const id = stage + ' ' + plot.berry
  if (!plotSvgs.has(id)) {
    const { B, h } = plot.berry ? GARDEN_BERRIES[plot.berry].colors : { B: 0, h: 0 }
    plotSvgs.set(id, stampsSvg([stamp(0, 0, STAGES[stage], { ...PLANT_COLORS, B, h })], 8, 8))
  }
  return plotSvgs.get(id)
}
