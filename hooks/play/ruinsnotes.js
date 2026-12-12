// The researchers' notebook at the Ruins of Alph, kept once a minute while the Ruins are open:
// begun the first time, a word the letters spell in the sky noted once the scene in Professor Elm's
// tab showed it, and each Monday an entry written by one session. Shown under the dig, the latest
// entries first, the older a page at a time, with the dictionary of the words seen folded under its
// head; in a terminal, the latest in words.
import { TICK_MS } from '../constants.js'
import { buttonsClient, FRAME_GOLD, FRAME_GREY } from '../clients.js'
import { shortDate } from '../dates.js'
import { activeEvent } from '../events.js'
import { t } from '../i18n.js'
import { FLOAT_MS, floatPeriod, periodStart, ruinsOpen } from '../ruins.js'
import { digOf, isRareFind } from '../ruinsdig.js'
import { DAY_MS, newNotebook, nextFrom, notebookOf, THEORIES, withEntry, withSeen } from '../ruinsnotes.js'
import { dictionaryOf, isLateNight, ONCE_ROWS, rowsWords, skyRows, wordPeriodFrom } from '../ruinssky.js'
import { ruinsWorkOf, skyMore } from '../ruinswork.js'
import { S } from '../state.js'
import { isWhole } from '../unown.js'
import { mondayOf } from '../weekly.js'
import { findName } from './ruinsdig.js'
import { readerNow } from './ruinswork.js'
import { setDrawn, tabChangedAlone } from './panes.js'
import { ELM_PANE_ID } from './paneids.js'
import { claimedAsRead, restoreSettled } from './saving.js'
import { ALPH_DIG_KEY, ALPH_NOTEBOOK_CLAIM_KEY, ALPH_NOTEBOOK_KEY, DEBUG_KEY, RUINS_WORK_KEY } from '../storekeys.js'

const CHECK_TICKS = 60000 / TICK_MS

// The notebook as saved, kept as last read or written here, null before it began
export async function readNotebook($) {
  S.alphNotebook = notebookOf(await $.store.get(ALPH_NOTEBOOK_KEY))
  return S.alphNotebook
}
async function saveNotebook($, book) {
  S.alphNotebook = book
  await setDrawn($, ALPH_NOTEBOOK_KEY, book)
}

export async function stepNotebook($) {
  if (S.tick % CHECK_TICKS !== 0 || !ruinsOpen() || S.unownPreview || !(await restoreSettled($))) return
  await keepNotebook($)
}
// An entry due up to to: past where the next starts, and a day past it but for the first or one
// written early, so a trip west, its Monday's midnight later, writes none
const isDue = (book, to, early) => to > nextFrom(book) && (early || book.entries.length === 0 || to - nextFrom(book) >= DAY_MS)
// The notebook begun, its entry up to the week's Monday written, or up to upTo, and the word in the
// sky now noted
export async function keepNotebook($, upTo = null) {
  const saved = await $.store.get(ALPH_NOTEBOOK_KEY)
  const book = notebookOf(saved)
  if (!book) return saveNotebook($, newNotebook(S.nowMs))
  // Begun or written up to days ahead, as a clock once set wrong leaves, begun again from now, the
  // entries before it kept
  if (nextFrom(book) > S.nowMs + DAY_MS) return saveNotebook($, sinceNow(book))
  S.alphNotebook = book
  const to = upTo ?? mondayOf(S.nowMs)
  if (isDue(book, to, upTo !== null) && (await claimedAsRead($, ALPH_NOTEBOOK_CLAIM_KEY, ALPH_NOTEBOOK_KEY, saved))) {
    const dig = digOf(await $.store.get(ALPH_DIG_KEY))
    const readers = Object.keys(ruinsWorkOf(await $.store.get(RUINS_WORK_KEY)).roles.psychic.helpers).length > 0
    await saveNotebook($, withEntry(book, { from: nextFrom(book), to, finds: dig.finds, mosaic: dig.mosaic, report: S.unown, whole: isWhole(S.unown), readers }))
    tabChangedAlone(ELM_PANE_ID)
  }
  await noteSky($, S.alphNotebook)
}
const sinceNow = (book) => ({ ...book, since: S.nowMs, entries: book.entries.filter((entry) => entry.to <= S.nowMs), seen: [] })
// The word the letters spell in the sky now, noted once, the scene or its words shown since the
// period began, within the minute, not while a debug word stands in for it
const SHOWN_MS = 60000
async function noteSky($, book) {
  const period = floatPeriod(S.nowMs)
  const shownAt = Math.max(S.ruinsShownMs ?? -Infinity, S.ruinsTextMs ?? -Infinity)
  if (shownAt < periodStart(period) || S.nowMs - shownAt > SHOWN_MS || isSpelling()) return
  if (!skyRows(S.unown, period, skyOf(book))) return
  // Read again, so another session's entry written meanwhile stays
  const latest = notebookOf(await $.store.get(ALPH_NOTEBOOK_KEY)) ?? book
  const noted = withSeen(latest, skyRows(S.unown, period, skyOf(latest)), period)
  if (noted === latest) return
  await saveNotebook($, noted)
  tabChangedAlone(ELM_PANE_ID)
}
// How many times as often words come now, with a reader at the Ruins or not
const moreNow = () => (readerNow() ? skyMore(readerNow()) : 1)
const skyOf = (book) => ({ language: S.language, sky: book, occasion: activeEvent(S.nowMs)?.name ?? null, cue: S.skyCue, night: isLateNight(S.nowMs), more: moreNow() })
const isSpelling = () => Boolean(S.skySpell) && S.nowMs < S.skySpell.until

// What the letters spell in the sky now, from the Report shown, a debug word while it lasts
export function skyNow(report) {
  if (isSpelling()) return { rows: S.skySpell.rows, shiny: false, once: false }
  return S.alphNotebook ? skyRows(report, floatPeriod(S.nowMs), skyOf(S.alphNotebook)) : null
}
export const skyLine = (word) => t('🌌 The Unown letters line up in the sky: {words}', { words: rowsWords(word) })
// A commit or a push that works, or tests that pass, kind commit or test: the first word period
// after now spells its word, in this session
export function cueSky(kind) {
  S.skyCue = { kind, period: wordPeriodFrom(floatPeriod(S.nowMs) + 1, moreNow()) }
}

// /pokemon unown spell <word> [word], while debug is on: the letters spell it in the sky for a
// period, in this session alone, a second word in a row under the buildings
export async function spellCommand($, typed) {
  if ((await $.store.get(DEBUG_KEY)) !== true) return null
  const rows = typed.toLowerCase().split(/\s+/).filter(Boolean)
  if (rows.length === 0 || rows.length > ONCE_ROWS.length || rows.some((row) => !/^[a-z!?]{1,10}$/.test(row))) return { text: 'Try /pokemon unown spell <word>, or two words: a to z, ! and ?, 10 at most each.' }
  S.skySpell = { rows, until: S.nowMs + FLOAT_MS }
  tabChangedAlone(ELM_PANE_ID)
  return { text: 'The Unown letters spell ' + rowsWords({ rows }) + ' over the Ruins of Alph for 10 minutes, in this session.' }
}

// An entry's days, from its first to its last
const dayWords = (ms) => shortDate([new Date(ms).getMonth() + 1, new Date(ms).getDate()])
function entryDays({ from, to }) {
  const [first, last] = [dayWords(from), dayWords(to - 1)]
  return first === last ? first : first + ' – ' + last
}
// The finds, the rare first, each named once with how many
function findsWords(finds) {
  const counts = new Map()
  for (const find of [...finds.filter(isRareFind), ...finds.filter((find) => !isRareFind(find))]) counts.set(findName(find), (counts.get(findName(find)) ?? 0) + 1)
  return [...counts].map(([name, n]) => name + (n > 1 ? ' ×' + n : '')).join(', ')
}
const WORDS_SHOWN = 10
const wordsShown = (words) => words.slice(0, WORDS_SHOWN).join(', ') + (words.length > WORDS_SHOWN ? ' ' + t('and {n} more', { n: words.length - WORDS_SHOWN }) : '')
// Longer than this, a quiet entry is a quiet stretch rather than a week
const WEEK_MS = 8 * DAY_MS
// What an entry's days saw once ever, told in gold: the once-ever rows, if they came then, and the
// mosaic made whole
const onceIn = (entry, once) => once !== null && periodStart(once) >= entry.from && periodStart(once) < entry.to
const goldLines = (entry, once) => [
  ...(onceIn(entry, once) ? [t('🌟 Once ever, the letters spelled POKE in the sky and CLAUDE under the buildings!')] : []),
  ...(entry.mosaicDone ? [t("🧩 The ancient mosaic on the dig's floor is whole!")] : []),
]
function entryLines(entry, once) {
  const lines = [
    ...(entry.finds.length > 0 ? [t('⛏️ The dig turned up: {finds}', { finds: findsWords(entry.finds) })] : []),
    ...(entry.pieces > 0 ? [t('🧩 Pieces of the ancient mosaic uncovered: {n}', { n: entry.pieces })] : []),
    ...(entry.letters.length > 0 ? [t('🔤 Unown caught: {letters}', { letters: entry.letters.map(({ letter, shiny }) => letter.toUpperCase() + (shiny ? ' ✨' : '')).join(', ') })] : []),
    ...(entry.words.length > 0 ? [t('🌌 The letters spelled in the sky: {words}', { words: wordsShown(entry.words) })] : []),
  ]
  if (lines.length > 0 || goldLines(entry, once).length > 0) return lines
  return [t(entry.to - entry.from > WEEK_MS ? 'A quiet stretch at the Ruins: nothing new to note.' : 'A quiet week at the Ruins: nothing new to note.')]
}
const theoryOf = (entry) => (entry.theory === null ? null : '💭 ' + t(THEORIES[entry.theory].text))
const FIRST_ENTRY = 'The researchers write their first entry on Monday.'

// The dictionary: the words of the mod's language seen in the sky, a to z, folded under its head until
// clicked, and how many, never how many there are; none seen, no dictionary
export const DICTIONARY_FOLD = 'ruins-notebook-dictionary'
function dictionaryShown(book) {
  const seen = new Set(book?.dictionary ?? [])
  const words = dictionaryOf(S.language).filter((word) => seen.has(word))
  return words.length === 0 ? null : { head: t('📖 Unown dictionary, words seen: {n}', { n: words.length }), words: words.map((word) => word.toUpperCase()).join(', ') }
}
function dictionaryFold(elements, shown) {
  const { Box, Text } = elements
  const { head, words } = shown
  const fold = buttonsClient(elements, DICTIONARY_FOLD, [{ key: DICTIONARY_FOLD, label: (S.ruinsDictionaryOpen ? '▾ ' : '▸ ') + head, plain: true, bold: true }])
  return S.ruinsDictionaryOpen ? Box({ flexDirection: 'column', children: [fold, Text({ children: [words] })] }) : fold
}

// Under the dig: the entries a page at a time, newest first, the latest page first, and buttons to
// the older page and back
export const ENTRIES_SHOWN = 4
export const NOTEBOOK_OLDER = 'ruins-notebook-older'
export const NOTEBOOK_NEWER = 'ruins-notebook-newer'
export const lastNotebookPage = (book) => Math.max(0, Math.ceil((book?.entries.length ?? 0) / ENTRIES_SHOWN) - 1)
export function notebookSection(elements, book) {
  const { Box, Text } = elements
  const entries = (book?.entries ?? []).toReversed()
  const page = Math.min(S.ruinsNotebookPage, lastNotebookPage(book))
  const shown = entries.slice(page * ENTRIES_SHOWN, (page + 1) * ENTRIES_SHOWN)
  const dictionary = dictionaryShown(book)
  const entryBox = (entry) => {
    const theory = theoryOf(entry)
    const gold = goldLines(entry, book.once).map((line) => Text({ bold: true, color: FRAME_GOLD, children: [line] }))
    return Box({ flexDirection: 'column', children: [Text({ bold: true, children: [entryDays(entry)] }), ...gold, ...entryLines(entry, book.once).map((line) => Text({ children: [line] })), ...(theory ? [Text({ dimColor: true, italic: true, children: [theory] })] : [])] })
  }
  const pages = [
    ...(page > 0 ? [{ key: NOTEBOOK_NEWER, label: t('◂ Newer entries'), frame: FRAME_GREY }] : []),
    ...(entries.length > (page + 1) * ENTRIES_SHOWN ? [{ key: NOTEBOOK_OLDER, label: t('Older entries ({n}) ▸', { n: entries.length - (page + 1) * ENTRIES_SHOWN }), frame: FRAME_GREY }] : []),
  ]
  return Box({
    flexDirection: 'column',
    gap: 1,
    borderStyle: 'round',
    borderColor: FRAME_GREY,
    paddingX: 1,
    children: [
      Text({ bold: true, children: [t("📓 Researchers' notebook")] }),
      ...(dictionary ? [dictionaryFold(elements, dictionary)] : []),
      ...(entries.length === 0 ? [Text({ dimColor: true, children: [t(FIRST_ENTRY)] })] : []),
      ...shown.map(entryBox),
      ...(pages.length > 0 ? [buttonsClient(elements, 'ruins-notebook-pages', pages)] : []),
    ],
  })
}
// In a terminal, the latest entry in words, and how many words the dictionary holds
export function notebookText(book) {
  const entry = book?.entries.at(-1)
  const shown = dictionaryShown(book)
  const dictionary = shown ? '\n  ' + shown.head : ''
  if (!entry) return t("📓 Researchers' notebook") + ': ' + t(FIRST_ENTRY) + dictionary
  const theory = theoryOf(entry)
  return [t("📓 Researchers' notebook") + ', ' + entryDays(entry) + ':', ...goldLines(entry, book.once), ...entryLines(entry, book.once), ...(theory ? [theory] : [])].join('\n  ') + dictionary
}
