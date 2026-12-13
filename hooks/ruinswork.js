// The readers at the Ruins of Alph: Psychic mons from your Box reading the Ruins with you, a job as
// hooks/jobs.js has them, its helpers taking turns, tiring by your work's time they read through.
// The one reading lets Professor Elm's radio signal last longer, a missed one coming back sooner;
// reads a letter of his riddle still in shadow every so often, once taken on from his call, as many
// a week as its insight and rank let it, never more than half of those in shadow; frames the next
// good tile of his puzzle; and has the letters line up into words in the sky more often. Each kind's
// knack, one of those four, weighs twice. Kept in the store under ruinsWork as { roles: { psychic },
// riddle }: the role's { helper, auto, helpers }, and the week's riddle as read, { week, worked,
// places }, the places in its name read, in turn.
import { SIGNAL_MS } from './alph.js'
import { jobOf, jobStateOf } from './jobs.js'
import { rnd } from './effects/draw.js'
import { hashBy } from './periods.js'

const HOUR_MS = 60 * 60 * 1000
const MINUTE_MS = 60 * 1000
export const RUINS_ROLES = ['psychic']
export const READER_KNACKS = ['signal', 'riddle', 'puzzle', 'sky']

// Each Psychic kind of gens 1 and 2 but Unown, whose letters are what the Ruins hold, in the
// Pokédex's order, by its gifts out of 5, insight, focus, and rest, and its knack
const READERS = {
  abra: [2, 1, 5, 'signal'],
  kadabra: [3, 3, 3, 'riddle'],
  alakazam: [5, 4, 2, 'riddle'],
  slowpoke: [1, 5, 1, 'sky'],
  slowbro: [2, 5, 2, 'sky'],
  drowzee: [2, 3, 3, 'sky'],
  hypno: [3, 3, 3, 'signal'],
  exeggcute: [1, 2, 4, 'puzzle'],
  exeggutor: [3, 3, 3, 'puzzle'],
  starmie: [4, 3, 3, 'signal'],
  mrmime: [3, 3, 3, 'puzzle'],
  jynx: [3, 2, 4, 'sky'],
  mewtwo: [5, 5, 4, 'riddle'],
  mew: [5, 4, 5, 'puzzle'],
  natu: [2, 2, 4, 'sky'],
  xatu: [4, 3, 3, 'sky'],
  espeon: [5, 3, 3, 'signal'],
  slowking: [4, 4, 3, 'riddle'],
  wobbuffet: [2, 5, 2, 'signal'],
  girafarig: [3, 3, 3, 'signal'],
  smoochum: [1, 2, 5, 'sky'],
  lugia: [5, 5, 5, 'signal'],
  celebi: [5, 5, 5, 'sky'],
}

// Its ranks by the hours it read, each a little faster, as the dig's; reading 1.25 + 0.15 × insight
// times as fast as you alone, 4 + 2 × focus hours before it tires, and resting 36 − 6 × rest hours
const RANKS = [
  { name: 'Novice', at: 0, pace: 1 },
  { name: 'Translator', at: 20 * HOUR_MS, pace: 1.1 },
  { name: 'Ruin scholar', at: 60 * HOUR_MS, pace: 1.2 },
]
export const RUINS_JOBS = {
  psychic: jobOf({ kinds: READERS, ranks: RANKS, pace: (power) => 1.25 + 0.15 * power, stamina: (focus) => (4 + 2 * focus) * HOUR_MS, rest: (rest) => (36 - 6 * rest) * HOUR_MS }),
}
const READING = RUINS_JOBS.psychic
const knackOf = (name) => READING.giftsOf(name).knack
const insightOf = (name) => READING.giftsOf(name).power

// The riddle's letters: one read for every LETTER_MS of the reader's work at its pace, at most half
// its insight rounded up a week, one more for its knack, and one more for a Ruin scholar
export const LETTER_MS = 6 * HOUR_MS
export const lettersMost = (state, name) => Math.ceil(insightOf(name) / 2) + (knackOf(name) === 'riddle' ? 1 : 0) + (READING.rankOf(state, name) === RANKS.at(-1) ? 1 : 0)
// The places of a riddle's name read, { letters, caught } given, as its line shows them: those still
// in shadow, as a letter caught since shows itself
export const placesRead = (riddle, places) => places.filter((i) => i < riddle.letters.length && !riddle.caught[riddle.letters[i]])
// The places a reader may read next: those in shadow not read yet, in an order the week sets
export function placesToRead(riddle, places, week) {
  const seed = hashBy(week, 7)
  return riddle.letters.flatMap((letter, i) => (riddle.caught[letter] || places.includes(i) ? [] : [i])).toSorted((a, b) => rnd(seed, a, 29) - rnd(seed, b, 29))
}
// Whether one more letter may be read, the reader at work given: within its letters a week, and
// leaving at least half of those in shadow unread
export function mayReadMore(state, name, riddle, places) {
  const shadowed = riddle.letters.filter((letter) => !riddle.caught[letter]).length
  return places.length < lettersMost(state, name) && placesRead(riddle, places).length < Math.floor(shadowed / 2)
}

// The radio's signal, lasting 5 minutes more for each point of insight, twice that for its knack
export const signalMs = (name) => SIGNAL_MS + 5 * insightOf(name) * (knackOf(name) === 'signal' ? 2 : 1) * MINUTE_MS
// How many tiles of the puzzle are framed ahead: the next good one, two with its knack
export const tilesAhead = (name) => (knackOf(name) === 'puzzle' ? 2 : 1)
// How much more often the letters spell a word in the sky: a tenth for each point of insight, a
// fifth with its knack
export const skyMore = (name) => 1 + 0.1 * insightOf(name) * (knackOf(name) === 'sky' ? 2 : 1)

// The week's riddle as read: its week, the reader's work on it, at its pace, and the places in its
// name read, in turn
const riddleOf = (saved) => (typeof saved?.week === 'string' && Number.isFinite(saved.worked) && Array.isArray(saved.places) ? { week: saved.week, worked: Math.max(0, saved.worked), places: [...new Set(saved.places.filter((i) => Number.isInteger(i) && i >= 0))] } : null)
// The readers' work as saved, sound. Fields it doesn't know, as a later version's, are kept as
// saved, so this version writing it back never drops them.
export function ruinsWorkOf(saved) {
  const later = saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {}
  return { ...later, roles: Object.fromEntries(RUINS_ROLES.map((role) => [role, jobStateOf(RUINS_JOBS[role], saved?.roles?.[role])])), riddle: riddleOf(saved?.riddle) }
}
