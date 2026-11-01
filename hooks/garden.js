// The berry garden: plots that grow a berry each with the work you do, a tool call that works
// watering every plot planted, and give a few berries once ripe. Kept in the store as
// { plots: [{ berry, water }] }, berry a key of GARDEN_BERRIES or null for a plot empty.

import { BERRIES, BERRY } from './art.js'

// Each berry the garden grows: its bag item, the waterings it takes to ripen, how often auto
// seeding picks it, and its colors, as the fed berries' art has them. A busy day's thousand
// tool calls ripen a plot or two of each, some 15 berries, a lighter day's a few.
const kind = (key) => BERRIES.find((b) => b.name === key + ' berry')
export const GARDEN_BERRIES = {
  oran: { item: 'Oran Berry', water: 400, weight: 35, ...kind('oran') },
  pecha: { item: 'Pecha Berry', water: 400, weight: 35, ...kind('pecha') },
  razz: { item: 'Razz Berry', water: 600, weight: 20, ...kind('razz') },
  sitrus: { item: 'Sitrus Berry', water: 1000, weight: 10, ...kind('sitrus') },
}
export const BERRY_ITEMS = Object.values(GARDEN_BERRIES).map((b) => b.item)
const PLOTS = 3
// The berries a ripe plot gives, from the first to the second
export const HARVEST = [2, 3]

// The garden as saved, every plot there and each one sound
export function gardenOf(saved) {
  const plots = Array.isArray(saved?.plots) ? saved.plots : []
  return {
    plots: Array.from({ length: PLOTS }, (_, i) => {
      const plot = plots[i]
      return GARDEN_BERRIES[plot?.berry] ? { berry: plot.berry, water: Math.max(0, Math.min(GARDEN_BERRIES[plot.berry].water, Number(plot.water) || 0)) } : { berry: null, water: 0 }
    }),
  }
}

export const isRipe = (plot) => plot.berry !== null && plot.water >= GARDEN_BERRIES[plot.berry].water

// Each plot planted and not ripe yet takes drops more water
export const withWater = (garden, drops) => ({
  plots: garden.plots.map((p) => (p.berry === null || isRipe(p) ? p : { ...p, water: Math.min(GARDEN_BERRIES[p.berry].water, p.water + drops) })),
})

// A berry to plant, by each one's weight, random a number from 0 to 1
export function pickSeed(random) {
  const keys = Object.keys(GARDEN_BERRIES)
  let left = random * keys.reduce((sum, key) => sum + GARDEN_BERRIES[key].weight, 0)
  return keys.find((key) => (left -= GARDEN_BERRIES[key].weight) < 0) ?? keys[0]
}

// How far a plot has grown: 0 bare soil, 1 a sprout, 2 a bush, 3 in flower, 4 ripe
export function stageOf(plot) {
  if (plot.berry === null) return 0
  if (isRipe(plot)) return 4
  const share = plot.water / GARDEN_BERRIES[plot.berry].water
  return share < 0.3 ? 1 : share < 0.7 ? 2 : 3
}

// A berry item's picture for the bag, the fed berry's art in its colors
export const berryIcon = (item) => ({ rows: BERRY, colors: Object.values(GARDEN_BERRIES).find((b) => b.item === item).colors })

// A plot in words, like "Oran Berry, 12/40 💧", "Sitrus Berry, ripe", or "Empty"
export const plotText = (plot) => (plot.berry === null ? 'Empty' : GARDEN_BERRIES[plot.berry].item + (isRipe(plot) ? ', ripe' : ', ' + plot.water + '/' + GARDEN_BERRIES[plot.berry].water + ' 💧'))

// The garden as /pokemon garden says it in the terminal
export const gardenText = (garden, auto) =>
  'Your garden:\n' + garden.plots.map((p, i) => '  Plot ' + (i + 1) + ': ' + plotText(p)).join('\n') +
  '\nEach tool call that works waters every plot. ' + (auto ? 'Auto garden plants and picks them for you; /pokemon autogarden turns it off.' : 'Plant and pick them in the Garden tab, or /pokemon autogarden does it for you.')
