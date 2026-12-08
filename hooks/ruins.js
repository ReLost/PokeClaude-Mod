// The Ruins of Alph as Professor Elm's tab shows them, open for good from your first Unown letter
// caught, out of Cozy mode, which sets them aside: the four chambers, each awake once its panel is,
// and the word carved on each one's wall in Unown, read by itself once its chamber is awake and
// every letter of it is in your Unown Report, rewarding you once from a niche behind it. Saved
// under alphWords, each word read and when. And the inner chamber, sealed till the 26 are in the
// Report, open after, done with ! and ? in their niches.
import { rnd } from './effects/draw.js'
import { S } from './state.js'
import { hasGlyph, isFull, isWhole, lettersCaught, panelOpen, PANELS } from './unown.js'

// Each chamber's word, and what its niche holds: the Ho-Oh chamber's a carving for your room too
export const WORDS = [
  { mon: 'kabuto', word: 'escape', items: { 'Old Amber': 1 } },
  { mon: 'omastar', word: 'water', items: { 'Water Stone': 1 } },
  { mon: 'aerodactyl', word: 'light', items: { 'Sun Stone': 1 } },
  { mon: 'hooh', word: 'ho-oh', items: { 'Rare Candy': 3 }, carving: true },
]
export const wordOf = (mon) => WORDS.find((entry) => entry.mon === mon)
// The inner chamber, picked as a chamber is, and how far it stands
export const INNER_CHAMBER = 'inner'
export const innerState = (report) => (isWhole(report) ? 'done' : isFull(report) ? 'open' : 'sealed')
export const panelOf = (mon) => PANELS.find((panel) => panel.mon === mon)

export const ruinsOpen = () => !S.cozy && (S.alphDebug || lettersCaught(S.unownPreview ?? S.unown) > 0)

// A word's letters, each once, the dash aside
export const wordLetters = (word) => [...new Set(word.replace(/-/g, ''))]
// The word as read so far: each letter caught in capitals, the rest a dot
export const wordSoFar = (word, report) => [...word].map((ch) => (ch === '-' || hasGlyph(report, ch) ? ch.toUpperCase() : '·')).join(' ')
export const wordCaught = (word, report) => wordLetters(word).filter((letter) => hasGlyph(report, letter))
// Readable: its chamber awake and every letter of it caught
export const wordReadable = (entry, caught = S.caughtKinds, report = S.unown) =>
  panelOpen(panelOf(entry.mon), caught, report) && wordLetters(entry.word).every((letter) => hasGlyph(report, letter))

// The words read as saved, each with when, anything else none
export function wordsOf(saved) {
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return {}
  return Object.fromEntries(WORDS.filter(({ word }) => Number.isFinite(saved[word]) && saved[word] > 0).map(({ word }) => [word, saved[word]]))
}

// The letters floating over the grass, at most many of those caught, another few of them every
// FLOAT_MS once there are more
export const FLOAT_MS = 10 * 60 * 1000
export const floatPeriod = (nowMs) => Math.floor(nowMs / FLOAT_MS)
export const periodStart = (period) => period * FLOAT_MS
export function floatingLetters(report, nowMs, many) {
  const caught = Object.keys(report.caught).filter((letter) => hasGlyph(report, letter)).sort()
  if (caught.length <= many) return caught
  const period = floatPeriod(nowMs)
  return caught.map((letter) => [rnd(period, letter.charCodeAt(0)), letter]).sort((a, b) => a[0] - b[0]).slice(0, many).map(([, letter]) => letter)
}
