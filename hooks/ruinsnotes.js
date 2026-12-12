// The researchers' notebook at the Ruins of Alph, out of Cozy mode with the Ruins: an entry each
// Monday about the time since the last, one for a gap of weeks, the first on the first Monday after
// it began, nothing written for before: what the dig turned up, the Unown letters caught, shiny
// ones marked, the pieces of the dig's mosaic uncovered, the words the letters spelled in the sky as
// seen, and one of the researchers'
// theories, none again till each was told, Hoenn's once the Report holds all 28. A year of entries
// is kept. Saved under alphNotebook { since, entries, seen, once, spelled, theories, dictionary }:
// seen the words seen since the last entry, each with its period; once the period POKE and CLAUDE
// came in, noted apart from the words; spelled how many words were ever seen; theories those told
// since all were last; dictionary every word ever seen, in any language.
import { rnd } from './effects/draw.js'
import { periodStart } from './ruins.js'
import { isMosaicWhole, ORNAMENTS } from './ruinsdig.js'
import { rowsWords } from './ruinssky.js'
import { GLYPHS } from './unown.js'

export const ENTRIES_KEPT = 52
// The words seen kept at most till the next entry
const SEEN_KEPT = 200
const DICTIONARY_KEPT = 1000
export const DAY_MS = 24 * 60 * 60 * 1000

// The researchers' theories, Hoenn's told once the Report holds all 28, the readers' once a Psychic
// mon has read the Ruins with you
export const THEORIES = [
  { text: 'Perhaps the Unown are not shaped like our letters: our letters are shaped like the Unown, copied by people long ago.' },
  { text: 'Perhaps the chambers were built by people who lived alongside Kabuto, Omastar and Aerodactyl, and honored them.' },
  { text: 'Perhaps the Unown live in a world of their own and slip into ours only where someone writes.' },
  { text: 'Perhaps the Unown gather wherever people read and write a lot. Someone nearby must write a great deal.' },
  { text: 'Perhaps the Ruins are older than the towers of Ecruteak City, and the carving of Ho-Oh came first.' },
  { text: "Perhaps Ho-Oh's chamber is the biggest because its builders saw it fly over Johto every day." },
  { text: "Perhaps the Unown's shapes follow the language of whoever watches them. That would explain the words in the sky." },
  { text: 'Perhaps one Unown alone can do little, but many together can change what is real.' },
  { text: 'Perhaps the ancient floor at the dig was a market, and the ornaments were traded all over Johto.' },
  { text: 'Perhaps the Old Amber found here means the builders kept Aerodactyl as companions.' },
  { text: "Perhaps Professor Elm's strange radio signal is the Unown calling to each other across the Ruins." },
  { text: 'Perhaps Ground and Rock types dig better here because they hear the hollows under the stone.' },
  { text: 'Perhaps ESCAPE, WATER, LIGHT and HO-OH were never stories, but instructions for opening the chambers.' },
  { text: "Perhaps the Unown come closer to the Research Center's lights at night." },
  { text: 'Perhaps the letters floating over the grass watch us as closely as we watch them.' },
  { text: 'Perhaps the last pages of the Unown Report were left empty on purpose, for signs nobody had seen yet.' },
  { text: "Perhaps ! and ? are the Unown's own marks: one for wonder, one for doubt." },
  { text: "Perhaps Professor Elm's coffee keeps more researchers awake than the Unown do." },
  { text: 'Perhaps whoever reads every wall will one day hear the Ruins speak.' },
  { text: "Perhaps the relief shows the very titans of Hoenn's oldest legends, and the builders once traveled far to the south.", hoenn: true },
  { text: 'Perhaps the serpent of the sky lives so high above Hoenn that nobody sees it from the ground.', hoenn: true },
  { text: 'Perhaps the titans of land and sea still sleep somewhere in Hoenn, one under the earth, one under the sea.', hoenn: true },
  { text: 'Professor Birch suspects the Unown carved the relief themselves, as a message for whoever gathers all 28.', hoenn: true },
  { text: 'Perhaps Psychic mons read the walls by hearing the Unown rather than seeing them.', reader: true },
  { text: 'Perhaps the strange signal lasts longer because a Psychic mon nearby holds it steady.', reader: true },
  { text: 'Perhaps the letters circle the readers because they are glad to be understood at last.', reader: true },
]

const isTime = (at) => Number.isFinite(at) && at > 0
// A word seen as rowsWords gives it: a row of glyphs, ✨ after a shiny one
const SEEN_WORDS = /^[A-Z!?]{1,10}( ✨)?$/
const findOf = (find) => (typeof find?.item === 'string' ? { item: find.item } : ORNAMENTS.includes(find?.ornament) ? { ornament: find.ornament } : typeof find?.letter === 'string' && find.letter.length === 1 ? { letter: find.letter } : null)
const letterOf = (entry) => (GLYPHS.includes(entry?.letter) ? { letter: entry.letter, shiny: entry.shiny === true } : null)
const listOf = (list, of) => (Array.isArray(list) ? list.map(of).filter(Boolean) : [])
function entryOf(saved) {
  if (!isTime(saved?.from) || !isTime(saved?.to) || saved.to <= saved.from) return null
  return {
    from: saved.from,
    to: saved.to,
    finds: listOf(saved.finds, findOf),
    letters: listOf(saved.letters, letterOf),
    words: listOf(saved.words, (word) => (typeof word === 'string' && word ? word : null)),
    theory: Number.isInteger(saved.theory) && THEORIES[saved.theory] ? saved.theory : null,
    pieces: Number.isInteger(saved.pieces) && saved.pieces > 0 ? saved.pieces : 0,
    mosaicDone: saved.mosaicDone === true,
  }
}
// The notebook as saved, or null before it began
export function notebookOf(saved) {
  const entries = listOf(saved?.entries, entryOf).slice(-ENTRIES_KEPT)
  // Its beginning lost, the entries kept from the first's
  const since = isTime(saved?.since) ? saved.since : entries[0]?.from
  if (!isTime(since)) return null
  return {
    since,
    entries,
    seen: listOf(saved.seen, (seen) => (typeof seen?.words === 'string' && SEEN_WORDS.test(seen.words) && Number.isInteger(seen.period) ? { words: seen.words, period: seen.period } : null)).slice(-SEEN_KEPT),
    once: Number.isInteger(saved.once) ? saved.once : null,
    spelled: Number.isInteger(saved.spelled) && saved.spelled > 0 ? saved.spelled : 0,
    theories: listOf(saved.theories, (n) => (Number.isInteger(n) && THEORIES[n] ? n : null)),
    dictionary: listOf(saved.dictionary, (word) => (typeof word === 'string' && /^[a-z!?]{1,10}$/.test(word) ? word : null)).slice(-DICTIONARY_KEPT),
  }
}
export const newNotebook = (since) => ({ since, entries: [], seen: [], once: null, spelled: 0, theories: [], dictionary: [] })
// Where the next entry starts: where the last ended, or where the notebook began
export const nextFrom = (book) => book.entries.at(-1)?.to ?? book.since

// A theory not told since all were last, among those open, picked by seed, and those told with it;
// readers whether a Psychic mon has read the Ruins with you
export function nextTheory(told, whole, seed, readers = false) {
  const open = THEORIES.flatMap((theory, i) => ((!theory.hoenn || whole) && (!theory.reader || readers) ? [i] : []))
  const fresh = open.filter((i) => !told.includes(i))
  const among = fresh.length > 0 ? fresh : open
  const theory = among[Math.floor(rnd(seed, 3, 17) * among.length)]
  return { theory, told: [...(fresh.length > 0 ? told : []), theory] }
}

// The entry for from to to: the dig's finds then, how many pieces of its mosaic came then and
// whether the last of them did, the letters first caught or caught shiny then, and the words seen
// then, each once, with a theory; the notebook with it, its theory told, the words seen then gone
// from seen
export function withEntry(book, { from, to, finds, mosaic = [], report, whole, readers = false }) {
  const within = (at) => at >= from && at < to
  const letters = GLYPHS.filter((glyph) => within(report.caught[glyph]) || within(report.shiny?.[glyph])).map((letter) => ({ letter, shiny: within(report.shiny?.[letter]) }))
  const words = [...new Set(book.seen.filter((seen) => within(periodStart(seen.period))).map((seen) => seen.words))]
  const { theory, told } = nextTheory(book.theories, whole, Math.floor(to / DAY_MS), readers)
  const pieces = mosaic.filter((piece) => within(piece.at)).length
  const entry = { from, to, finds: finds.filter((find) => within(find.at)).map(findOf).filter(Boolean), letters, words, theory, pieces, mosaicDone: isMosaicWhole(mosaic) && within(Math.max(...mosaic.map((piece) => piece.at))) }
  return { ...book, entries: [...book.entries, entry].slice(-ENTRIES_KEPT), seen: book.seen.filter((seen) => periodStart(seen.period) >= to), theories: told }
}
// What the letters spelled in a period noted once, as the sky's rows give it: its words in the
// dictionary, and the words with the period, or for the once-ever rows the period alone. A period
// begun before the last entry ended is left out, that entry written.
export function withSeen(book, word, period) {
  if (book.once === period || book.seen.some((seen) => seen.period === period) || periodStart(period) < nextFrom(book)) return book
  const dictionary = [...new Set([...book.dictionary, ...word.rows])].slice(-DICTIONARY_KEPT)
  const seen = word.once ? book.seen : [...book.seen, { words: rowsWords(word), period }].slice(-SEEN_KEPT)
  return { ...book, seen, dictionary, spelled: book.spelled + 1, once: word.once ? period : book.once }
}
