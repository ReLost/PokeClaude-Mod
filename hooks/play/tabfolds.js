// The folds of the Pokédex, its types, its legends, and the map's marks, shown under the map too,
// and the Gyms', one open at a time in each
import { savedFold, tabFolds } from './folds.js'
import { DEX_LEGENDS_OPEN_KEY, DEX_TYPES_OPEN_KEY, MAP_LEGEND_OPEN_KEY } from '../storekeys.js'

export function dexFolds() {
  return { types: savedFold('dexTypesOpen', DEX_TYPES_OPEN_KEY), legends: savedFold('dexLegendsOpen', DEX_LEGENDS_OPEN_KEY), marks: savedFold('mapLegendOpen', MAP_LEGEND_OPEN_KEY) }
}
export function gymsFolds() {
  return tabFolds(['gyms-rematches', 'gyms-tower', 'gyms-indigo', 'gyms-silver', 'gyms-dojo'])
}
