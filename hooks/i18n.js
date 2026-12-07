// The words the player reads, in the language picked: English as the code writes it, or Polish
// from lang/pl.js, keyed by the English text, so the tables of words stay as they are and are
// put in the language as they're drawn. A text with no Polish yet stays English. Names stay as
// the games have them: mons, moves, items, and places.
//
// A text may hold {name} marks, filled from vars. A Polish entry is the text, a pair for the
// trainer's gender, { boy, girl }, as Polish says "you caught" by who caught, or a function of
// vars for what turns on a number, with plural (lang/plural.js) to pick the form.

import { S } from './state.js'
import { PL } from './lang/pl.js'
import { typePl } from './lang/types-pl.js'
import { itemPl } from './lang/items-pl.js'

export const LANGUAGES = { en: 'English', pl: 'Polski' }
export const languageOf = (saved) => (Object.hasOwn(LANGUAGES, saved) ? saved : 'en')

// The language a locale like "pl-PL" speaks, of those the mod has, English for any other
export const languageOfLocale = (locale) => languageOf(String(locale ?? '').toLowerCase().split(/[-_]/)[0])

// The system's language, as a new save starts in it, English where the system can't tell
export function systemLanguage() {
  try {
    return languageOfLocale(Intl.DateTimeFormat().resolvedOptions().locale)
  } catch {
    return 'en'
  }
}

export { plural } from './lang/plural.js'

// A Pokémon type's name, never through t, where 'Ghost' is the Pokémon Tower's ghost: English as
// the code has it in every form, or Polish in the form asked, lang/types-pl.js's 'name' for a
// label, 'word' inside a sentence, or 'of' after "typu"
export const typeName = (type, form = 'name') => (S.language === 'pl' ? typePl(type, form) : type)

// An item's name as shown, English as the code has it, or in Polish the name lang/items-pl.js
// gives the few Polish names, the rest staying English; keys, the store, and comparisons keep
// the English
// Text typed as its plain letters, in any case, its Polish ones and spaces aside, as "Walczący"
// typed "walczacy"
export const plainLetters = (text) => String(text).replace(/ł/g, 'l').replace(/Ł/g, 'L').normalize('NFD').toLowerCase().replace(/[^a-z]/g, '')
export const itemName = (item) => (S.language === 'pl' ? itemPl(item) : item)

const fill = (text, vars) => text.replace(/\{(\w+)\}/g, (mark, key) => (Object.hasOwn(vars, key) ? String(vars[key]) : mark))

// text in the language picked, its marks filled from vars; a gender's form may be a function
// of vars too
export function t(text, vars = {}) {
  const polish = S.language === 'pl' && Object.hasOwn(PL, text) ? PL[text] : undefined
  const picked = polish && typeof polish === 'object' ? polish[S.look?.build === 'girl' ? 'girl' : 'boy'] : polish
  const chosen = typeof picked === 'function' ? picked(vars) : picked
  return fill(chosen ?? text, vars)
}
