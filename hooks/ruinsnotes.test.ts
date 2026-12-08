import { test, expect } from '../tests/kit.ts'
import { nodesOf, propsOf, quickTools, run } from '../tests/helpers.ts'
import { mount, startedWith, textOf } from '../tests/desktop.ts'
import './frames.js'
import { shrunk } from './rooms.js'
import { letterKey } from './unown-art.js'
import { ENTRIES_KEPT, newNotebook, nextTheory, notebookOf, THEORIES, withEntry, withSeen } from './ruinsnotes.js'
import { CUE_WORDS, dictionaryOf, isLateNight, NIGHT_WORDS, OCCASION_WORDS, ONCE_AFTER, ONCE_ROWS, rowsWords, SKY_WORDS, skyRows, spellable } from './ruinssky.js'
import { isFullMoon } from './moon.js'
import { MOSAIC_PIECES } from './ruinsdig.js'
import { RUINS_SIZE, ruinsRoom } from './ruins-art.js'
import { floatPeriod, periodStart } from './ruins.js'
import { GLYPHS, LETTERS } from './unown.js'

// The Ruins of Alph's sky words, the letters lined up now and then, and the researchers' notebook,
// an entry each Monday

const DAY = 24 * 60 * 60 * 1000
const at = (month: number, day: number, hour = 12) => new Date(2026, month - 1, day, hour).getTime()
const reportOf = (glyphs: string, when = 1) => ({ caught: Object.fromEntries([...glyphs].map((glyph) => [glyph, when])), shown: glyphs[0] ?? null, fullAt: null, shiny: {} })
const EVERY = reportOf(GLYPHS.join(''))
const NO_SKY = { once: null, spelled: 0 }
const sky = (language = 'en', more = {}) => ({ language, sky: NO_SKY, ...more })
// The events' names but your birthday's, none saved
const BIRTHDAYLESS = Object.keys(OCCASION_WORDS).filter((name) => name !== 'Birthday')
// The first period from from on whose rows the sky has, as the Report and the notebook allow
function wordPeriod(from: number, report = EVERY, options = sky()) {
  for (let period = floatPeriod(from); ; period++) if (skyRows(report, period, options)) return period
}

test("every word the sky may spell is Unown's glyphs alone, 10 at most, once each, and fits across the scene", () => {
  for (const [language, words] of Object.entries(SKY_WORDS)) {
    expect(words.length).toBeGreaterThan(100)
    expect(new Set(words).size).toBe(words.length)
    for (const word of dictionaryOf(language)) {
      expect(word, language).toMatch(/^[a-z!?]{1,10}$/)
      const across = [...word].reduce((sum, glyph) => sum + shrunk(letterKey(glyph), 'default', 18).rows[0].length + 1, -1)
      expect(across, word).toBeLessThanOrEqual(RUINS_SIZE[0])
    }
  }
})

test('the letters spell a word in about one period in 12, the same for the period, of the language picked, its letters all caught', () => {
  const start = floatPeriod(at(12, 9))
  const periods = Array.from({ length: 6000 }, (_, i) => start + i)
  const words = periods.map((period) => skyRows(EVERY, period, sky()))
  const share = words.filter(Boolean).length / periods.length
  expect(share).toBeGreaterThan(0.06)
  expect(share).toBeLessThan(0.11)
  const period = wordPeriod(at(12, 9))
  expect(skyRows(EVERY, period, sky())).toEqual(skyRows(EVERY, period, sky()))
  expect(SKY_WORDS.en).toContain(skyRows(EVERY, period, sky()).rows[0])
  expect(SKY_WORDS.pl).toContain(skyRows(EVERY, period, sky('pl')).rows[0])
  // Only words whose letters are caught; none with none to spell
  const few = reportOf('hellosun')
  for (const period of periods.slice(0, 2000)) {
    const word = skyRows(few, period, sky())
    if (word) expect(spellable(word.rows[0], few)).toBe(true)
  }
  expect(periods.every((period) => skyRows(reportOf('x'), period, sky()) === null)).toBe(true)
})

test('about one word in 50 comes shiny, marked with a sparkle, POKE and CLAUDE never', () => {
  const start = floatPeriod(at(12, 9))
  const words = Array.from({ length: 60000 }, (_, i) => skyRows(EVERY, start + i, sky())).filter(Boolean)
  const shiny = words.filter((word) => word.shiny)
  expect(shiny.length / words.length).toBeGreaterThan(0.01)
  expect(shiny.length / words.length).toBeLessThan(0.035)
  expect(rowsWords(shiny[0])).toBe(shiny[0].rows[0].toUpperCase() + ' ✨')
  const shinyAt = Array.from({ length: 60000 }, (_, i) => start + i).find((period) => skyRows(EVERY, period, sky())?.shiny)
  expect(skyRows(EVERY, shinyAt, { language: 'en', sky: { once: null, spelled: ONCE_AFTER } })).toMatchObject({ rows: ONCE_ROWS, shiny: false })
})

test("on an event's day the words are the day's, after your work the first word is its own, POKE and CLAUDE still first", () => {
  const start = floatPeriod(at(10, 31))
  const periods = Array.from({ length: 3000 }, (_, i) => start + i).filter((period) => skyRows(EVERY, period, sky()))
  for (const period of periods) {
    expect(OCCASION_WORDS.Halloween.en).toContain(skyRows(EVERY, period, sky('en', { occasion: 'Halloween' })).rows[0])
    expect(OCCASION_WORDS.Birthday.pl).toContain(skyRows(EVERY, period, sky('pl', { occasion: 'Birthday' })).rows[0])
  }
  expect(new Set(periods.map((period) => skyRows(EVERY, period, sky('en', { occasion: 'Halloween' })).rows[0])).size).toBe(OCCASION_WORDS.Halloween.en.length)
  // A day without words of its own keeps the usual ones, as do the day's words not yet spellable
  expect(SKY_WORDS.en).toContain(skyRows(EVERY, periods[0], sky('en', { occasion: 'Grandparents' })).rows[0])
  const few = reportOf('hellosun')
  expect(SKY_WORDS.en).toContain(skyRows(few, wordPeriod(at(10, 31), few), sky('en', { occasion: 'Halloween' })).rows[0])
  // The cue's period spells its word, in the language picked, the next word period not
  const [first, next] = periods
  expect(skyRows(EVERY, first, sky('en', { cue: { kind: 'test', period: first }, occasion: 'Halloween' })).rows).toEqual([CUE_WORDS.test.en])
  expect(skyRows(EVERY, first, sky('pl', { cue: { kind: 'test', period: first } })).rows).toEqual(['testy'])
  expect(skyRows(EVERY, first, sky('en', { cue: { kind: 'commit', period: first } })).rows).toEqual(['commit'])
  expect(skyRows(EVERY, next, sky('en', { cue: { kind: 'commit', period: first } })).rows).not.toEqual(['commit'])
  expect(skyRows(EVERY, first, { language: 'en', sky: { once: null, spelled: ONCE_AFTER }, cue: { kind: 'commit', period: first } }).rows).toBe(ONCE_ROWS)
})

test('POKE and CLAUDE wait for a period not noted yet, and a word noted stays in its period, sparkle and all, whatever letter is caught', () => {
  const period = wordPeriod(at(12, 9))
  const book = withSeen({ ...newNotebook(1), spelled: ONCE_AFTER - 1 }, skyRows(EVERY, period, sky()), period)
  expect(book.spelled).toBe(ONCE_AFTER)
  const word = skyRows(EVERY, period, sky())
  expect(skyRows(EVERY, period, sky('en', { sky: book }))).toEqual(word)
  expect(skyRows(reportOf('ab'), period, sky('en', { sky: book }))).toEqual(word)
  expect(skyRows(EVERY, wordPeriod(periodStart(period + 1)), sky('en', { sky: book })).rows).toBe(ONCE_ROWS)
  const shiny = withSeen(newNotebook(1), { rows: ['hello'], shiny: true, once: false }, period)
  expect(skyRows(EVERY, period, sky('en', { sky: shiny }))).toEqual({ rows: ['hello'], shiny: true, once: false })
  // A period begun before the last entry ended isn't noted again
  const written = withEntry(newNotebook(periodStart(period) - DAY), { from: periodStart(period) - DAY, to: periodStart(period) + 1000, finds: [], report: EVERY, whole: false })
  expect(withSeen(written, word, period)).toBe(written)
})

test('a notebook whose beginning is lost keeps its entries, and the mosaic made whole is told in the week its latest piece came, however saved', () => {
  expect(notebookOf({ entries: [{ from: 5, to: 10 }] })).toMatchObject({ since: 5, entries: [{ from: 5, to: 10 }] })
  expect(notebookOf({ entries: [] })).toBeNull()
  const whole = Array.from({ length: MOSAIC_PIECES }, (_, piece) => ({ piece, at: piece === 0 ? 50 : 5 }))
  const entryOf = (from: number, to: number) => withEntry(newNotebook(1), { from, to, finds: [], mosaic: whole, report: reportOf(''), whole: false }).entries[0]
  expect(entryOf(40, 60)).toMatchObject({ pieces: 1, mosaicDone: true })
  expect(entryOf(1, 40)).toMatchObject({ pieces: 11, mosaicDone: false })
})

test('POKE and CLAUDE come once ever, a few words seen in, with their letters caught, in a word period', () => {
  const period = wordPeriod(at(12, 9))
  const rowsWith = (report, sky) => skyRows(report, period, { language: 'en', sky }).rows
  expect(rowsWith(EVERY, { once: null, spelled: ONCE_AFTER })).toBe(ONCE_ROWS)
  expect(rowsWith(EVERY, { once: null, spelled: ONCE_AFTER - 1 })).not.toBe(ONCE_ROWS)
  expect(rowsWith(reportOf(LETTERS.join('').replace('k', '')), { once: null, spelled: 9 })).not.toBe(ONCE_ROWS)
  // The period they came in shows them still; any after, never again
  expect(rowsWith(EVERY, { once: period, spelled: 9 })).toBe(ONCE_ROWS)
  const later = wordPeriod(periodStart(period + 1))
  expect(skyRows(EVERY, later, { language: 'en', sky: { once: period, spelled: 9 } }).rows).not.toBe(ONCE_ROWS)
  // Seen, the notebook keeps the period apart from the words, counts it, and puts both words in
  // the dictionary
  const book = withSeen(newNotebook(1), { rows: ONCE_ROWS, shiny: false, once: true }, period)
  expect(book).toMatchObject({ once: period, spelled: 1, seen: [], dictionary: ['poke', 'claude'] })
  expect(withSeen(book, { rows: ONCE_ROWS, shiny: false, once: true }, period)).toBe(book)
  // A word seen goes in with its sparkle, the dictionary keeping each word once, in any language
  const more = withSeen(withSeen(book, { rows: ['hello'], shiny: true, once: false }, period + 1), { rows: ['hello'], shiny: false, once: false }, period + 2)
  expect(more).toMatchObject({ spelled: 3, seen: [{ words: 'HELLO ✨', period: period + 1 }, { words: 'HELLO', period: period + 2 }], dictionary: ['poke', 'claude', 'hello'] })
  expect(notebookOf(JSON.parse(JSON.stringify({ ...more, dictionary: [...more.dictionary, 'h3llo', 5] }))).dictionary).toEqual(['poke', 'claude', 'hello'])
})

test("an entry holds the dig's finds, the letters caught or caught shiny, and the words seen in its days, with a theory", () => {
  const [from, to] = [at(11, 30, 0), at(12, 7, 0)]
  const book = { ...newNotebook(from), seen: [{ words: 'HELLO', period: floatPeriod(at(12, 2)) }, { words: 'HELLO', period: floatPeriod(at(12, 3)) }, { words: 'KTO?', period: floatPeriod(at(12, 8)) }] }
  const finds = [{ item: 'Rare Candy', at: at(11, 29) }, { item: 'Rare Candy', at: at(12, 1) }, { ornament: 'bell', at: at(12, 2) }, { letter: 'q', at: at(12, 3) }, { item: 'Fire Stone', at: at(12, 8) }]
  const report = { caught: { a: at(11, 1), b: at(12, 3), c: at(12, 9) }, shown: 'a', fullAt: null, shiny: { a: at(12, 4) } }
  const next = withEntry(book, { from, to, finds, report, whole: false })
  const [entry] = next.entries
  expect(entry).toMatchObject({ from, to, finds: [{ item: 'Rare Candy' }, { ornament: 'bell' }, { letter: 'q' }], letters: [{ letter: 'a', shiny: true }, { letter: 'b', shiny: false }], words: ['HELLO'] })
  expect(THEORIES[entry.theory].hoenn).toBeFalsy()
  expect(next.seen).toEqual([{ words: 'KTO?', period: floatPeriod(at(12, 8)) }])
  expect(next.theories).toEqual([entry.theory])
  // Saved and read back the same; a broken save reads as none
  expect(notebookOf(JSON.parse(JSON.stringify(next)))).toEqual(next)
  expect(notebookOf({ since: 'x' })).toBeNull()
  expect(notebookOf({ since: 5, entries: [{ from: 9, to: 3 }, 'x'], theories: [999, 1] })).toMatchObject({ entries: [], theories: [1] })
})

test("the theories come each once before any again, Hoenn's only with all 28, and a year of entries is kept", () => {
  const open = THEORIES.filter((theory) => !theory.hoenn).length
  let told: number[] = []
  for (let i = 0; i < open; i++) ({ told } = nextTheory(told, false, i))
  expect(new Set(told).size).toBe(open)
  expect(told.every((n) => !THEORIES[n].hoenn)).toBe(true)
  expect(nextTheory(told, false, 99).told).toHaveLength(1)
  expect(nextTheory(told, true, 99).theory).toBeGreaterThanOrEqual(open)
  let book = newNotebook(1)
  for (let week = 0; week < ENTRIES_KEPT + 3; week++) book = withEntry(book, { from: 1 + week * 7 * DAY, to: 1 + (week + 1) * 7 * DAY, finds: [], report: reportOf(''), whole: false })
  expect(book.entries).toHaveLength(ENTRIES_KEPT)
})

// Unown caught, Kabuto's panel awake, out of Johto
const RUINS = { unown: reportOf(LETTERS.join('')), dex: { kabuto: { seen: 1, caught: 1 }, unown: { seen: 1, caught: 1 } }, trainerLevel: 10, showAll: false, mode: 'trainer' }
const labelsOf = async (tab, key: string) => propsOf(nodesOf(await tab.drawn()).find((n) => n.type === 'Client' && propsOf(n).key === key)).props.buttons.map((button) => button.label)
const pagesOf = (tab) => labelsOf(tab, 'ruins-notebook-pages')
const terminalOf = ($) => $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'terminal', component: 'Pane', requestId: 'elm', props: { title: 'Ruins of Alph', isFocused: false, bodyColumns: 60, placement: 'dock', scroll: { offset: 0, bodyRows: 60 }, view: {} } })

test('the notebook begins with the Ruins, and says its first entry comes on Monday', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, RUINS, {}, { now: at(12, 9) })
  await clock.advance(60000)
  expect(saved.alphNotebook).toMatchObject({ entries: [], once: null, spelled: 0 })
  expect(saved.alphNotebook.since).toBeGreaterThanOrEqual(at(12, 9))
  const tab = await mount($, 'elm', 'Ruins of Alph', 80)
  expect(textOf(await tab.drawn())).toContain("📓 Researchers' notebook")
  expect(textOf(await tab.drawn())).toContain('The researchers write their first entry on Monday.')
})

test("Monday's entry tells the week at the Ruins under the dig, the terminal its words, in Polish too", { timeoutMs: 60000 }, async ($, on) => {
  const report = { ...RUINS.unown, caught: { ...RUINS.unown.caught, q: at(12, 3) }, shiny: { a: at(12, 4) } }
  const dig = { worked: 0, finds: [{ item: 'Rare Candy', at: at(12, 1) }, { item: 'Rare Candy', at: at(12, 2) }, { item: 'Old Amber', at: at(12, 5) }, { item: 'Fire Stone', at: at(12, 8) }], found: 4 }
  const notebook = { ...newNotebook(at(11, 30, 9)), seen: [{ words: 'HELLO', period: floatPeriod(at(12, 2)) }] }
  const { saved, clock } = await startedWith($, on, { ...RUINS, unown: report, alphDig: dig, alphNotebook: notebook }, {}, { now: at(12, 9) })
  await clock.advance(60000)
  const [entry] = saved.alphNotebook.entries
  expect(entry).toMatchObject({ from: at(11, 30, 9), to: at(12, 7, 0), words: ['HELLO'] })
  const tab = await mount($, 'elm', 'Ruins of Alph', 80)
  const text = textOf(await tab.drawn())
  expect(text).toContain('Nov 30 – Dec 6')
  expect(text).toContain('⛏️ The dig turned up: Old Amber, Rare Candy ×2')
  expect(text).toContain('🔤 Unown caught: A ✨, Q')
  expect(text).toContain('🌌 The letters spelled in the sky: HELLO')
  expect(text).toContain('💭 ' + THEORIES[entry.theory].text)
  expect(text.indexOf('⛏️ The dig site')).toBeLessThan(text.indexOf("Researchers' notebook"))
  expect(textOf(await (await terminalOf($)).drawn())).toContain("📓 Researchers' notebook, Nov 30 – Dec 6:")
  await run($, 'language pl')
  await clock.advance(100)
  const polish = textOf(await tab.drawn())
  expect(polish).toContain('📓 Notatnik badaczy')
  expect(polish).toContain('⛏️ Wykopaliska odsłoniły: Stary Bursztyn')
  // The next minute writes nothing more
  await clock.advance(60000)
  expect(saved.alphNotebook.entries).toHaveLength(1)
})

test('a gap of weeks is one quiet entry, the older entries a page of four at a time', { timeoutMs: 60000 }, async ($, on) => {
  const old = Array.from({ length: 5 }, (_, i) => ({ from: at(9, 7 + i * 7, 0), to: at(9, 14 + i * 7, 0), finds: [], letters: [], words: [], theory: i }))
  const { saved, clock } = await startedWith($, on, { ...RUINS, alphNotebook: { ...newNotebook(at(9, 1)), entries: old } }, {}, { now: at(12, 9) })
  await clock.advance(60000)
  expect(saved.alphNotebook.entries).toHaveLength(6)
  expect(saved.alphNotebook.entries[5]).toMatchObject({ from: at(10, 12, 0), to: at(12, 7, 0) })
  const tab = await mount($, 'elm', 'Ruins of Alph', 80)
  const text = textOf(await tab.drawn())
  expect(text).toContain('A quiet stretch at the Ruins: nothing new to note.')
  expect(await pagesOf(tab)).toEqual(['Older entries (2) ▸'])
  expect(text).not.toContain('Sep 7 – Sep 13')
  await tab.press({ key: 'ruins-notebook-older', in: 'ruins-notebook-pages' })
  await clock.advance(100)
  const older = textOf(await tab.drawn())
  expect(older).toContain('Sep 7 – Sep 13')
  expect(older).toContain('A quiet week at the Ruins: nothing new to note.')
  expect(older).not.toContain('Oct 12 – Dec 6')
  expect(await pagesOf(tab)).toEqual(['◂ Newer entries'])
  await tab.press({ key: 'ruins-notebook-newer', in: 'ruins-notebook-pages' })
  await clock.advance(100)
  expect(textOf(await tab.drawn())).toContain('Oct 12 – Dec 6')
})

test('a word in the sky is noted once the scene shows it, the terminal telling it', { timeoutMs: 60000 }, async ($, on) => {
  const period = wordPeriod(at(12, 9))
  const { saved, clock } = await startedWith($, on, { ...RUINS, alphNotebook: newNotebook(at(12, 1)) }, {}, { now: periodStart(period) + 1000 })
  await clock.advance(60000)
  expect(saved.alphNotebook.seen).toEqual([])
  await mount($, 'elm', 'Ruins of Alph', 80)
  await clock.advance(60000)
  const word = skyRows(RUINS.unown, period, sky())
  const words = rowsWords(word)
  expect(saved.alphNotebook).toMatchObject({ seen: [{ words, period }], spelled: 1, dictionary: word.rows })
  expect(textOf(await (await terminalOf($)).drawn())).toContain('🌌 The Unown letters line up in the sky: ' + words)
  await clock.advance(60000)
  expect(saved.alphNotebook.spelled).toBe(1)
})

test('Cozy mode keeps no notebook', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...RUINS, mode: 'cozy' }, {}, { now: at(12, 9) })
  await clock.advance(60000)
  expect(saved.alphNotebook).toBeUndefined()
})

test('debug spells a word in the sky, or two, and writes the entry up to now, only while debug is on', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...RUINS, debug: true, alphNotebook: newNotebook(at(12, 7, 0)) }, {}, { now: at(12, 9) })
  expect(await run($, 'unown spell poke claude')).toBe('The Unown letters spell POKE CLAUDE over the Ruins of Alph for 10 minutes, in this session.')
  const words = await terminalOf($)
  expect(textOf(await words.drawn())).toContain('🌌 The Unown letters line up in the sky: POKE CLAUDE')
  expect(await run($, 'unown spell h3llo')).toContain('Try /pokemon unown spell')
  expect(await run($, 'alph notebook')).toBe("The researchers wrote their notebook's entry up to now.")
  expect(saved.alphNotebook.entries).toHaveLength(1)
  expect(saved.alphNotebook.entries[0].to).toBe(at(12, 9))
  for (let minute = 0; minute < 10; minute++) await clock.advance(60000)
  await words.unmount()
  expect(textOf(await (await terminalOf($)).drawn())).not.toContain('POKE CLAUDE')
  saved.debug = false
  expect(await run($, 'unown spell hello')).not.toContain('over the Ruins of Alph')
})

test('the scene draws a word in the sky in place of the letters floating, standing still', { timeoutMs: 60000 }, async ($, on) => {
  // The tab open in the pane, so the scene's frames run
  on('ui.panes', () => ({ value: [{ id: 'elm' }] }))
  const { clock } = await startedWith($, on, { ...RUINS, debug: true, alphNotebook: newNotebook(at(12, 1)) }, {}, { now: at(12, 9) })
  const tab = await mount($, 'elm', 'Ruins of Alph', 80)
  const front = async () => JSON.stringify(nodesOf(await tab.drawn()).filter((n) => n.type === 'Svg' || propsOf(n)?.props?.front).map((n) => propsOf(n)))
  const before = await front()
  await clock.advance(2100)
  expect(await front()).not.toBe(before)
  await run($, 'unown spell hello')
  await clock.advance(2100)
  const word = await front()
  expect(word).not.toBe(before)
  await clock.advance(2100)
  expect(await front()).toBe(word)
})

test('the dictionary folds open on the words seen, a dot a letter for the rest, and POKE CLAUDE shine in their entry', { timeoutMs: 60000 }, async ($, on) => {
  const entry = { from: at(11, 30, 0), to: at(12, 7, 0), finds: [], letters: [], words: [], theory: null }
  const notebook = { ...newNotebook(at(11, 30, 0)), entries: [entry], once: floatPeriod(at(12, 2)), spelled: 6, dictionary: ['hello', 'poke', 'claude'] }
  const { clock } = await startedWith($, on, { ...RUINS, alphNotebook: notebook }, {}, { now: at(12, 9) })
  const tab = await mount($, 'elm', 'Ruins of Alph', 80)
  const all = dictionaryOf('en', []).length
  const text = textOf(await tab.drawn())
  expect(await labelsOf(tab, 'ruins-notebook-dictionary')).toEqual(['▸ 📖 Unown dictionary 3/' + all])
  expect(text).toContain('🌟 Once ever, the letters spelled POKE in the sky and CLAUDE under the buildings!')
  expect(text).not.toContain('A quiet week')
  expect(text).not.toContain('HELLO')
  await tab.press({ key: 'ruins-notebook-dictionary', in: 'ruins-notebook-dictionary' })
  await clock.advance(100)
  const open = textOf(await tab.drawn())
  expect(await labelsOf(tab, 'ruins-notebook-dictionary')).toEqual(['▾ 📖 Unown dictionary 3/' + all])
  expect(open).toContain('CLAUDE, ')
  expect(open).toContain('HELLO')
  expect(open).toContain(', ·····, ')
  expect(open).not.toContain('AMBER')
  expect(textOf(await (await terminalOf($)).drawn())).toContain('📖 Unown dictionary 3/' + all)
  await run($, 'language pl')
  await clock.advance(100)
  const polish = textOf(await tab.drawn())
  expect(await labelsOf(tab, 'ruins-notebook-dictionary')).toEqual(['▾ 📖 Słownik Unown 2/' + dictionaryOf('pl', []).length])
  expect(polish).toContain('🌟 Raz w życiu litery ułożyły na niebie POKE, a pod budynkami CLAUDE!')
})

test("the dictionary counts an event's words while events are on, your birthday's once it's saved, and any seen", { timeoutMs: 60000 }, async ($, on) => {
  const notebook = { ...newNotebook(at(11, 30, 0)), dictionary: ['candles'] }
  const { clock } = await startedWith($, on, { ...RUINS, events: true, alphNotebook: notebook }, {}, { now: at(12, 9) })
  const tab = await mount($, 'elm', 'Ruins of Alph', 80)
  const withCandles = (occasions: string[]) => new Set([...dictionaryOf('en', occasions), 'candles']).size
  const head = async () => {
    await tab.press({ key: 'ruins-notebook-dictionary', in: 'ruins-notebook-dictionary' })
    await clock.advance(100)
    return (await labelsOf(tab, 'ruins-notebook-dictionary'))[0].slice(2)
  }
  expect(await head()).toBe('📖 Unown dictionary 1/' + withCandles(BIRTHDAYLESS))
  await run($, 'birthday 03-12')
  expect(await head()).toBe('📖 Unown dictionary 1/' + dictionaryOf('en').length)
  await run($, 'events')
  expect(await head()).toBe('📖 Unown dictionary 1/' + withCandles([]))
  expect(withCandles([])).toBeLessThan(withCandles(BIRTHDAYLESS))
})

test("a trip west, Monday's midnight coming hours later, writes no extra entry", { timeoutMs: 60000 }, async ($, on) => {
  const monday = new Date(2026, 11, 7).getTime()
  const entry = { from: monday - 7 * DAY - 6 * 3600000, to: monday - 6 * 3600000, finds: [], letters: [], words: [], theory: 0 }
  const { saved, clock } = await startedWith($, on, { ...RUINS, alphNotebook: { ...newNotebook(entry.from), entries: [entry] } }, {}, { now: monday + 10 * 3600000 })
  await clock.advance(60000)
  expect(saved.alphNotebook.entries).toHaveLength(1)
})

// What the terminal tells of the Ruins, the pane mounted and gone again
async function ruinsText($) {
  const terminal = await terminalOf($)
  const text = textOf(await terminal.drawn())
  await terminal.unmount()
  return text
}
// A session half a minute before a word period, with the Bash calls working
async function beforeWord($, on) {
  quickTools(on)
  const period = wordPeriod(at(12, 9))
  const { clock } = await startedWith($, on, { ...RUINS, alphNotebook: newNotebook(at(12, 1)) }, {}, { now: periodStart(period) - 30000 })
  return { clock, period }
}

test('a commit that works has the next word period spell commit', { timeoutMs: 60000 }, async ($, on) => {
  const { clock, period } = await beforeWord($, on)
  expect(skyRows(RUINS.unown, period, sky()).rows).not.toEqual(['commit'])
  await $.tool.call({ tool: 'Bash', command: 'git commit -m "Add the dictionary"' })
  await clock.advance(60000)
  expect(await ruinsText($)).toContain('🌌 The Unown letters line up in the sky: COMMIT')
})

test('tests that pass have it spell test, in Polish testy', { timeoutMs: 60000 }, async ($, on) => {
  const { clock, period } = await beforeWord($, on)
  expect(skyRows(RUINS.unown, period, sky('pl')).rows).not.toEqual(['testy'])
  await run($, 'language pl')
  await $.tool.call({ tool: 'Bash', command: 'npm test' })
  await clock.advance(60000)
  expect(await ruinsText($)).toContain('🌌 Litery Unown układają się na niebie: TESTY')
})

test('another command leaves the usual word', { timeoutMs: 60000 }, async ($, on) => {
  const { clock, period } = await beforeWord($, on)
  await $.tool.call({ tool: 'Bash', command: 'git status' })
  await clock.advance(60000)
  expect(await ruinsText($)).toContain('🌌 The Unown letters line up in the sky: ' + rowsWords(skyRows(RUINS.unown, period, sky())))
})

test("late at night the words are sleepy ones, the day's words still ahead of them", () => {
  expect([2, 4, 5, 12, 23].map((hour) => isLateNight(at(12, 9, hour)))).toEqual([true, true, false, false, false])
  const period = wordPeriod(at(12, 9))
  expect(NIGHT_WORDS.en).toContain(skyRows(EVERY, period, sky('en', { night: true })).rows[0])
  expect(NIGHT_WORDS.pl).toContain(skyRows(EVERY, period, sky('pl', { night: true })).rows[0])
  expect(OCCASION_WORDS.Halloween.en).toContain(skyRows(EVERY, period, sky('en', { night: true, occasion: 'Halloween' })).rows[0])
  expect(dictionaryOf('pl')).toEqual(expect.arrayContaining(NIGHT_WORDS.pl))
})

test('an entry tells the pieces of the mosaic uncovered in its days, the one that made it whole in gold', { timeoutMs: 60000 }, async ($, on) => {
  const [from, to] = [at(11, 30, 0), at(12, 7, 0)]
  const mosaic = Array.from({ length: 12 }, (_, piece) => ({ piece, at: piece < 9 ? at(11, 1) : at(12, 2) }))
  const entry = withEntry(newNotebook(from), { from, to, finds: [], mosaic, report: reportOf(''), whole: false }).entries[0]
  expect(entry).toMatchObject({ pieces: 3, mosaicDone: true })
  expect(withEntry(newNotebook(from), { from, to, finds: [], mosaic: mosaic.slice(0, 11), report: reportOf(''), whole: false }).entries[0]).toMatchObject({ pieces: 2, mosaicDone: false })
  await startedWith($, on, { ...RUINS, alphNotebook: { ...newNotebook(from), entries: [{ ...entry, finds: [{ item: 'Rare Candy' }] }] } }, {}, { now: at(12, 9) })
  const tab = await mount($, 'elm', 'Ruins of Alph', 80)
  const text = textOf(await tab.drawn())
  expect(text).toContain("🧩 The ancient mosaic on the dig's floor is whole!")
  expect(text).toContain('🧩 Pieces of the ancient mosaic uncovered: 3')
})

test('on a night of the full moon the letters go round the moon across the sky, a word still first', () => {
  const scene = { sky: 'night', rain: false, frame: 0, chambers: {}, letters: [...'abcdefgh'], layer: 0, word: null, moon: true }
  const front = (more = {}) => ruinsRoom({ ...scene, ...more }).front
  expect(front()).toContain('#fff8d8')
  expect(front({ moon: false })).not.toContain('#fff8d8')
  expect(front({ frame: 1 })).not.toBe(front())
  expect(front({ frame: 48 })).toBe(front())
  const word = { rows: ['hello'], shiny: false, once: false }
  expect(front({ word })).toBe(front({ word, moon: false }))
})

test("the Ruins' tab has the letters go round the moon on a full moon's night", { timeoutMs: 60000 }, async ($, on) => {
  let night = at(12, 1, 23)
  while (!isFullMoon(night)) night += DAY
  await startedWith($, on, { ...RUINS, alphNotebook: newNotebook(at(11, 1)) }, {}, { now: night })
  const tab = await mount($, 'elm', 'Ruins of Alph', 80)
  expect(JSON.stringify(await tab.drawn())).toContain('fff8d8')
})
