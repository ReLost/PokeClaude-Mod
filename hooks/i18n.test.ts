import { test, expect } from '../tests/kit.ts'
import { itemName, languageOfLocale, plural, t } from './i18n.js'
import { TYPE_FORMS, typePl } from './lang/types-pl.js'
import { itemCase } from './lang/items-pl.js'
import { PL } from './lang/pl.js'
import { COZY_DOES, HELP, SETTINGS } from './texts.js'
import { groupsOf, NEWS } from './news.js'
import { MODE_INFO, MODE_ROWS } from './modes.js'
import { DIFFICULTIES, DIFFICULTY_ROWS } from './difficulty.js'
import { LOOK_PARTS } from './trainer-art.js'
import { TRAINER_LEVELS } from './trainerlevel.js'
import { ALL_TYPES } from './types.js'
import { GAMES, OWN_WORDS, VOICES } from './diarywords.js'
import { MON_PET_LINES, PET_LINES, PET_SLEEP_LINES, TYPE_PET_LINES } from './petlines.js'
import { SLOWPOKE_LINES, STUDY_LINES } from './play/apricorns.js'
import { ACHIEVEMENTS, MEDAL_TIERS, RIBBONS, unlockName } from './card.js'
import { S } from './state.js'

test("every word of the interface's tables has its Polish", () => {
  const missing: string[] = []
  const need = (text) => {
    if (!Object.hasOwn(PL, text)) missing.push(text)
  }
  for (const [, does] of SETTINGS) need(does)
  for (const does of Object.values(COZY_DOES)) need(does)
  for (const [label, value] of MODE_ROWS) {
    need(label)
    for (const mode of Object.values(MODE_INFO)) need(value(mode))
  }
  for (const [label, value] of DIFFICULTY_ROWS) {
    need(label)
    for (const difficulty of Object.values(DIFFICULTIES)) if (!/^\d/.test(value(difficulty))) need(value(difficulty))
  }
  // A part's title and choices, but the colors' swatches and the types, which are names
  for (const [, title, choices] of LOOK_PARTS) {
    need(title)
    for (const [, label] of choices) if (/[a-z]/i.test(label) && !ALL_TYPES.includes(label)) need(label)
  }
  for (const level of TRAINER_LEVELS) for (const [, word] of level.unlocks) need(word)
  for (const [title, rows] of HELP) {
    need(title)
    for (const [, does] of rows) need(does)
  }
  need('Usage: /pokemon <option>')
  for (const entry of NEWS) for (const group of groupsOf(entry)) for (const text of [group.title, ...group.items]) need(text)
  expect(missing).toEqual([])
})

test('every type has its Polish in each form, none left English', () => {
  const missing = ALL_TYPES.flatMap((type) => TYPE_FORMS.filter((form) => !typePl(type, form) || typePl(type, form) === type).map((form) => type + ' ' + form))
  expect(missing).toEqual([])
  expect([typePl('Fire'), typePl('Fire', 'word'), typePl('Fire', 'of')]).toEqual(['Ognisty', 'ognisty', 'ognistego'])
})

test('the items Polish names have theirs through itemName, declined as a sentence takes them, the rest staying English', () => {
  const POLISH = {
    'Poké Ball': 'Pokéball',
    'Poké Flute': 'Poké flet',
    'Helix Fossil': 'Skamieniałość Helix',
    'Dome Fossil': 'Skamieniałość Dome',
    'Old Amber': 'Stary Bursztyn',
    'Old Rod': 'Stara wędka',
    'Good Rod': 'Dobra wędka',
    'Super Rod': 'Super wędka',
    'Safari Pass': 'Wejściówka Safari',
    Bicycle: 'Rower',
  }
  const names = Object.keys(POLISH)
  const kept = ['Potion', 'Rare Candy', 'Fire Stone', 'Silph Scope', 'Link Cable']
  expect([...names, ...kept].map(itemName)).toEqual([...names, ...kept])
  const look = S.look
  S.language = 'pl'
  try {
    expect(Object.fromEntries(names.map((name) => [name, itemName(name)]))).toEqual(POLISH)
    expect(kept.map(itemName)).toEqual(kept)
    expect(itemCase('Stara wędka, Poké flet i Potion', 'whom')).toBe('Starą wędkę, Poké flet i Potion')
    expect(itemCase('Skamieniałość Helix', 'of')).toBe('Skamieniałości Helix')
    expect(t('Your {item} opens more at {place}', { item: itemName('Safari Pass'), place: 'Safari Zone' })).toBe('Dzięki Wejściówce Safari więcej czeka w miejscu Safari Zone')
    S.look = { ...look, build: 'girl' }
    expect(t('You got {item} {when}! {does}.', { item: itemName('Super Rod'), when: 'z szóstą odznaką', does: 'Bierze' })).toBe('Zdobyłaś Super wędkę z szóstą odznaką! Bierze.')
  } finally {
    S.language = 'en'
    S.look = look
  }
})

test('every unlock the Trainer Card tells of is named in Polish, and as saved in English', () => {
  const names = [
    ...RIBBONS.map((r) => r.name + ' Ribbon'),
    ...ACHIEVEMENTS.map((a) => a.name),
    ...MEDAL_TIERS.flatMap((tier) => ALL_TYPES.map((type) => tier[0].toUpperCase() + tier.slice(1) + ' ' + type + ' Medal')),
  ]
  expect(names.map(unlockName)).toEqual(names)
  S.language = 'pl'
  try {
    expect(names.filter((name) => unlockName(name) === name)).toEqual([])
    expect(unlockName('Gold Fire Medal')).toBe('złoty medal typu ognistego')
  } finally {
    S.language = 'en'
  }
})

test("a new save speaks the system's language, Polish for a Polish locale and English for any other", () => {
  expect(['pl-PL', 'pl', 'PL_pl', 'en-US', 'de-DE', '', undefined].map(languageOfLocale)).toEqual(['pl', 'pl', 'pl', 'en', 'en', 'en', 'en'])
})

test("a Polish count's word: one, a few, or many, 12 to 14 counting as many", () => {
  const kinds = (n) => plural(n, 'gatunek', 'gatunki', 'gatunków')
  expect([1, 2, 4, 5, 12, 14, 22, 25, 101, 112].map(kinds)).toEqual(['gatunek', 'gatunki', 'gatunki', 'gatunków', 'gatunków', 'gatunków', 'gatunki', 'gatunków', 'gatunków', 'gatunków'])
})

test("the band's, the buddies', and the errands' tips have their Polish", () => {
  const words = [
    'vs. {foe}',
    'Oak',
    '{task}. In return: {reward}.',
    'out in the Pokémon pane, which /pokemon pane opens',
    '{name} comes out to keep {mon} company in the Pokémon pane, which /pokemon pane opens.',
    'The wild {name} walked off, as {buddy} only comes out in the Pokémon pane.',
  ]
  expect(words.filter((text) => !Object.hasOwn(PL, text))).toEqual([])
  S.language = 'pl'
  try {
    expect(t('{task}. In return: {reward}.', { task: 'Kop', reward: 'Hitmonlee' })).toBe('Kop. W zamian: Hitmonlee.')
    expect(t('The wild {name} walked off, as {buddy} only comes out in the Pokémon pane.', { name: 'Pidgey', buddy: 'Squirtle' })).toBe('Dziki Pidgey odszedł, bo Squirtle wychodzi tylko w panelu Pokémon.')
  } finally {
    S.language = 'en'
  }
})

test("every line of the mon's diary says itself in Polish too", () => {
  S.language = 'pl'
  try {
    const lines = [...Object.values(VOICES), ...Object.values(OWN_WORDS)].flatMap((topics) => Object.values(topics).flat())
    for (const line of [...lines, ...Object.values(GAMES)]) if (line !== '{name}.txt') expect(t(line)).not.toBe(line)
  } finally {
    S.language = 'en'
  }
})

test('every petting line, awake and asleep, says itself in Polish too', () => {
  S.language = 'pl'
  try {
    for (const line of [...PET_LINES, ...PET_SLEEP_LINES, ...Object.values(TYPE_PET_LINES).flat(), ...Object.values(MON_PET_LINES).flat()]) expect(t(line)).not.toBe(line)
  } finally {
    S.language = 'en'
  }
})

test("Kurt's every line on his study of the GS Ball and on the Slowpoke by his door says itself in Polish too", () => {
  S.language = 'pl'
  try {
    for (const line of [...STUDY_LINES, ...SLOWPOKE_LINES]) expect(t(line)).not.toBe(line)
  } finally {
    S.language = 'en'
  }
})

test("a text named like one of an object's own, as a name typed may be, stays as it is in Polish", () => {
  S.language = 'pl'
  try {
    expect(['constructor', 'toString', '__proto__', 'hasOwnProperty'].map((text) => t(text))).toEqual(['constructor', 'toString', '__proto__', 'hasOwnProperty'])
  } finally {
    S.language = 'en'
  }
})
