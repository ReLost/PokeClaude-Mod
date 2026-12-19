// The folds of the Pokédex, its types, its legends, and the map's marks while the map is drawn
// there, as in a Map tab of its own the marks are that tab's only fold, and the Gyms', one open at
// a time in each
import { savedFold, tabFolds } from './folds.js'
import { S } from '../state.js'
import { DEX_LEGENDS_OPEN_KEY, DEX_TYPES_OPEN_KEY, MAP_LEGEND_OPEN_KEY } from '../storekeys.js'

export function dexFolds() {
  const folds = { types: savedFold('dexTypesOpen', DEX_TYPES_OPEN_KEY), legends: savedFold('dexLegendsOpen', DEX_LEGENDS_OPEN_KEY) }
  return S.mapOn ? { ...folds, marks: savedFold('mapLegendOpen', MAP_LEGEND_OPEN_KEY) } : folds
}
export function gymsFolds() {
  return tabFolds(['gyms-rematches', 'gyms-tower', 'gyms-indigo', 'gyms-silver', 'gyms-dojo', 'gyms-orange'])
}
