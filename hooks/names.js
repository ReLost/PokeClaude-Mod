import { t } from './i18n.js'

// How a mon's key reads in messages: "nidoran_female" is "Nidoran♀", "abra" is "Abra"
const DISPLAY_NAMES = {
  nidoran_female: 'Nidoran♀',
  nidoran_male: 'Nidoran♂',
  mrmime: 'Mr. Mime',
  farfetchd: "Farfetch'd",
  hooh: 'Ho-Oh',
  porygonz: 'Porygon-Z',
  pikachu_female: 'Pikachu',
  venusaur_female: 'Venusaur',
}

// A command's words with a mon named as it reads, "mr. mime" or "nidoran♀", put as its key,
// "mrmime" or "nidoran_female"; a name that reads as a key already, as Pikachu's, stays as typed
const TYPED_NAMES = Object.entries(DISPLAY_NAMES)
  .map(([key, name]) => [name.toLowerCase(), key])
  .filter(([name]) => /[^a-z0-9_]/.test(name))
export const withMonKeys = (words) => TYPED_NAMES.reduce((text, [name, key]) => text.split(name).join(key), words)

export function displayName(mon) {
  return DISPLAY_NAMES[mon] ?? mon.split('_').map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')
}

// An item's name with a or an before it
export const withArticle = (item) => (/^[AEIOU]/.test(item) ? 'an ' : 'a ') + item

// Joins items as "A", "A and B", or "A, B, and C", in the language picked
export const andList = (items) => (items.length < 3 ? items.join(t(' and ')) : items.slice(0, -1).join(', ') + t(', and ') + items.at(-1))

// Joins items as "A", "A or B", or "A, B, or C", in the language picked
const joined = (items, two, last) => (items.length < 3 ? items.join(two) : items.slice(0, -1).join(', ') + last + items.at(-1))
export const orList = (items) => joined(items, t(' or '), t(', or '))
