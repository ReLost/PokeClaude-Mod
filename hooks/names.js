import { t } from './i18n.js'

// How a mon's key reads in messages: "nidoran_female" is "Nidoran♀", "abra" is "Abra"
const DISPLAY_NAMES = {
  nidoran_female: 'Nidoran♀',
  nidoran_male: 'Nidoran♂',
  mrmime: 'Mr. Mime',
  farfetchd: "Farfetch'd",
  porygonz: 'Porygon-Z',
  pikachu_female: 'Pikachu',
  venusaur_female: 'Venusaur',
}

export function displayName(mon) {
  return DISPLAY_NAMES[mon] ?? mon.split('_').map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')
}

// Joins items as "A", "A and B", or "A, B, and C", in the language picked
export const andList = (items) => (items.length < 3 ? items.join(t(' and ')) : items.slice(0, -1).join(', ') + t(', and ') + items.at(-1))
