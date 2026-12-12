// Professor Elm's line in play, once you're in Johto and an Unown letter is caught: his weekly
// riddle, asked by his call on the phone and read in his tab or with /pokemon unown read; the
// strange radio signal, a quarter of an hour under the scene, tuned in with its button or
// /pokemon radio; and from Thursday on the desktop a panel's puzzle, asked the same way. His tab,
// the Ruins of Alph, opens as you agree to help and keeps his thanks till you close them, the
// Ruins staying open in it from your first letter caught, out of Cozy mode. Each
// brings a wild Unown of a letter still to catch; the signal, with the 26 in, ! and then ?, and with
// all 28, now and then a shiny one. Cozy mode sets them aside. Saved under
// alphRiddle { week, mon, letter, ask, taken, rang, told, tries, solved, closed }, alphPuzzle { week,
// panel, ask, taken, rang, told, tiles, moves, solved, picked, closed }, alphSignal { at, on, missed }, and
// alphDue, the letters earned and not come yet, a shiny one's marked ✨.
import { isSolved, lettersWanted, nextSignal, puzzlePanel, readsRiddle, riddleRegion, RIDDLE_TRIES, riddleFor, shinySignalDue, shuffled, SIGNAL_MS, signalWanted, slid, spelled } from '../alph.js'
import { wrappedRows } from '../cells.js'
import { TICK_MS } from '../constants.js'
import { encounterOf } from '../dex.js'
import { focusOn } from '../focus.js'
import { t, typeName } from '../i18n.js'
import { departed } from '../johto.js'
import { ruinsOpen } from '../ruins.js'
import { displayName } from '../names.js'
import { inPast } from '../past-art.js'
import { S } from '../state.js'
import { isAsleep, isDown, isTuckedIn, stripTaken } from '../status.js'
import { caughtShiny, GLYPHS, hasGlyph, isWhole, letterName, lettersCaught, PANELS, panelLetters, SIGNS } from '../unown.js'
import { weekOf } from '../weekly.js'
import { cozyAside } from '../modes.js'
import { MON_TYPES } from '../types.js'
import { newWild } from '../wild.js'
import { note } from './journaling.js'
import { openElmPane, panesChanged, setDrawn, tabChangedAlone } from './panes.js'
import { claimedAsRead, claimOnce } from './saving.js'
import { metPick, visitOf } from './spawning.js'
import { toast } from './toasts.js'
import { dayKey } from '../dates.js'
import { buttonsClient, FRAME_GREY, FRAME_ROWS } from '../clients.js'
import { ELM_PANE_ID } from './paneids.js'
import { keepNotebook, readNotebook } from './ruinsnotes.js'
import { readerNow, readLine, riddlePlacesRead } from './ruinswork.js'
import { signalMs } from '../ruinswork.js'
import { ALPH_DUE_CLAIM_KEY, ALPH_DUE_KEY, ALPH_PUZZLE_CLAIM_KEY, ALPH_PUZZLE_KEY, ALPH_RIDDLE_CLAIM_KEY, ALPH_RIDDLE_KEY, ALPH_SIGNAL_CLAIM_KEY, ALPH_SIGNAL_KEY, ALPH_TUNE_CLAIM_KEY, DEBUG_KEY, DEX_KEY } from '../storekeys.js'

const CHECK_TICKS = 60000 / TICK_MS
// The puzzle comes from Thursday to Sunday, as the riddle from Monday
const puzzleDay = () => [4, 5, 6, 0].includes(new Date(S.nowMs).getDay())
const seed = () => Math.floor(Math.random() * 0x7fffffff)
// Elm asks from the Ruins of Alph, saying so, in one of his ways, how long it takes said so you know what you agree to
const RIDDLE_MINUTES = 2
const PUZZLE_MINUTES = 5
const RIDDLE_ASKS = [
  "I'm at the Ruins of Alph, and there's a name carved in Unown on the wall that I can't read alone! It takes {minutes} minutes at most. Have you got the time?",
  "Here in the Ruins of Alph I'm standing before a word in Unown, and I'm stuck. Would you help me read it? {minutes} minutes, no more.",
  'New Unown writing turned up on a wall of the Ruins of Alph! Reading it with me takes {minutes} minutes at most. Can you spare them?',
  'Hello from the Ruins of Alph! The Unown spelled out a name overnight, and two pairs of eyes read faster than one. {minutes} minutes at most. Will you help?',
  "I've been staring at a line of Unown in the Ruins of Alph for ages! Read it with me? It's {minutes} minutes at most.",
  "The Ruins of Alph have a new inscription, a Pokémon's name, I think. Help me make it out? {minutes} minutes at most.",
]
const PUZZLE_ASKS = [
  'At the Ruins of Alph the {panel} panel was just uncovered, its tiles all slid apart. Putting it back takes {minutes} minutes at most. Would you have the time?',
  "I've got the {panel} panel here in the Ruins of Alph, in pieces. Will you slide it back together with me? It's {minutes} minutes at most.",
  "The {panel} panel in the Ruins of Alph! Its tiles are scattered. Give me {minutes} minutes at most, and we'll have it whole. Can you?",
  'Someone bumped the {panel} panel in the Ruins of Alph, and now its tiles are all mixed up! Help me set them right? {minutes} minutes at most.',
  "I'm in a chamber of the Ruins of Alph with the {panel} panel in pieces. With you sliding too, it's {minutes} minutes at most. Shall we?",
  'The tiles of the {panel} panel in the Ruins of Alph have shifted again. Will you help me put it back? It takes {minutes} minutes at most.',
]
const askOf = () => Math.floor(Math.random() * RIDDLE_ASKS.length)
// His words asking, for the riddle or the puzzle as saved
function elmAsks(kind) {
  if (kind === 'riddle') return t(RIDDLE_ASKS[S.alphRiddle?.ask] ?? RIDDLE_ASKS[0], { minutes: RIDDLE_MINUTES })
  return t(PUZZLE_ASKS[S.alphPuzzle?.ask] ?? PUZZLE_ASKS[0], { panel: displayName(S.alphPuzzle?.panel ?? 'kabuto'), minutes: PUZZLE_MINUTES })
}
const weekNow = () => weekOf(dayKey(S.nowMs))

// The line open: out of Cozy mode, in Johto with a letter caught, or for a debug try this session
const alphOpen = () => !S.cozy && (S.alphDebug || (departed() && lettersCaught(S.unown) > 0))
// Asked, or taken on, and not yet read or tried out, while a letter is still to catch
const riddleWaits = (riddle = S.alphRiddle) => riddle?.week === weekNow() && riddle.taken !== false && !riddle.solved && riddle.tries < RIDDLE_TRIES && lettersWanted(S.unown).length > 0
// The puzzle waits till its letter is picked, or none of its panel's is left to pick
const puzzleWaits = (puzzle = S.alphPuzzle) => puzzle?.week === weekNow() && puzzle.taken !== false && !puzzle.picked && !puzzleWhole(puzzle)
// Taken on and done this week, read, tried out, or whole with its letter picked or none left to
// pick, his thanks not yet closed
export const riddleDone = (riddle = S.alphRiddle) => riddle?.week === weekNow() && riddle.taken === true && (riddle.solved || riddle.tries >= RIDDLE_TRIES) && !riddle.closed
// The Ruins silent for the week, this week's riddle tried out unread
const ruinsSilent = (riddle = S.alphRiddle) => riddle?.week === weekNow() && !riddle.solved && riddle.tries >= RIDDLE_TRIES
const puzzleDone = (puzzle = S.alphPuzzle) => puzzle?.week === weekNow() && puzzle.taken === true && (Boolean(puzzle.picked) || puzzleWhole(puzzle)) && !puzzle.closed
// Whole, with none of its panel's letters left to pick, as caught elsewhere meanwhile
export const puzzleWhole = (puzzle) => puzzle.solved && panelWanted(puzzle).length === 0
// This week's riddle as a reader at the Ruins reads it while it waits, once taken on from Professor
// Elm's call, so a reader never tells of one not asked yet: its week, its name's letters, and those
// caught; or null
export const riddleToRead = () => (alphOpen() && riddleWaits() && S.alphRiddle.taken === true ? { week: S.alphRiddle.week, letters: [...spelled(S.alphRiddle.mon).toLowerCase()], caught: S.unown.caught } : null)
// What his tab shows: each taken on, at work or done with his thanks, the puzzle on the desktop
export const riddleShown = () => (riddleWaits() && S.alphRiddle.taken === true) || riddleDone()
export const puzzleShown = () => S.desktopOn && ((puzzleWaits() && S.alphPuzzle.taken === true) || puzzleDone())
export const elmShows = () => alphOpen() && (riddleShown() || puzzleShown())

// Elm's call due, the ring its kind: the riddle or the puzzle asked this week and not answered
// yet, rung once a day till it is, or off the desktop told once as a toast (`told`), as a terminal
// has no way to turn him down; a call of his let ring keeps him from calling again that day
const ELM_RING = 'elm-'
// Whether his call of the riddle or the puzzle rang today
export const elmRangToday = (kind) => S[RECORDS[kind]]?.rang === dayKey(S.nowMs)
export const elmKindOf = (ring) => (typeof ring === 'string' && ring.startsWith(ELM_RING) ? ring.slice(ELM_RING.length) : null)
const unasked = (record) => record.taken === null && record.rang !== dayKey(S.nowMs) && !(record.told && !S.desktopOn)
const letRing = (record) => record?.week === weekNow() && record.taken === null && record.rang === dayKey(S.nowMs)
export function elmRingDue() {
  if (!alphOpen() || [S.alphRiddle, S.alphPuzzle].some(letRing)) return null
  if (riddleWaits() && unasked(S.alphRiddle)) return ELM_RING + 'riddle'
  // Not with the puzzle while the Ruins he said silent for the week stay so
  return S.desktopOn && !ruinsSilent() && puzzleWaits() && unasked(S.alphPuzzle) ? ELM_RING + 'puzzle' : null
}
const RECORDS = { riddle: 'alphRiddle', puzzle: 'alphPuzzle' }
export async function elmRang($, kind, away) {
  await readAlph($)
  const record = S[RECORDS[kind]]
  if (record) await saveAlph($, RECORDS[kind], { ...record, rang: dayKey(S.nowMs), ...(away ? { told: true } : {}) })
}
// His words on the call, and off the desktop, how to help from the terminal
export const elmCallWords = (kind, terminal = false) => elmAsks(kind) + (terminal ? ' ' + t('Type /pokemon unown read to help him.') : '')
// The answers to his call: help, his tab then opening on it, or not now
export const elmCallButtons = (kind) =>
  kind === 'riddle'
    ? [{ key: 'elm-riddle-take', label: t("🗿 I'll help"), primary: true }, { key: 'elm-riddle-pass', label: t('Not this week') }]
    : [{ key: 'elm-puzzle-take', label: t("🧩 I'll take it on"), primary: true }, { key: 'elm-puzzle-pass', label: t('Not this week') }]

// His thanks in his tab, for the riddle read or tried out, and the panel whole with its letter
export function elmRiddleThanks(riddle) {
  const name = spelled(riddle.mon)
  if (!riddle.solved) return t("So it read {name}... {gate} I'll call you then!", { name, gate: silentWords() })
  return t("{name}! That's it! The Unown here stirred as you read it, and a wild {unown} is on its way. Catch it in the scene. Thank you!", { name, unown: letterName(riddle.letter) })
}
export const elmPuzzleThanks = (puzzle) => !puzzle.picked ? t('The {panel} panel is whole again, thanks to you! Every letter it calls is in your Unown Report already.', { panel: displayName(puzzle.panel) }) : t('The {panel} panel is whole again, thanks to you! It called a wild {unown} out to you. Catch it in the scene!', { panel: displayName(puzzle.panel), unown: letterName(puzzle.picked) })

// His word on a wrong reading, in his tab till the next, warning with one try left that the Ruins
// fall silent
export function elmMissed(riddle) {
  if (!riddle.missed) return null
  return t(RIDDLE_TRIES - riddle.tries === 1 ? 'Not {guess} either... Careful: one more wrong reading, and the Ruins fall silent for the week!' : "{guess}? Hmm, that doesn't fit the letters on the wall. Look again at the ones you know!", { guess: riddle.missed })
}
// The riddle tried out: the Ruins silent till next week's riddle, Monday's
const daysToNextWeek = () => 7 - ((new Date(S.nowMs).getDay() + 6) % 7)
function silentWords() {
  const n = daysToNextWeek()
  return n === 1 ? t("The Unown on the walls went still: the Ruins stay silent till next week's riddle, tomorrow.") : t("The Unown on the walls went still: the Ruins stay silent till next week's riddle, in about {n} days.", { n })
}
// A wrong reading as he repeats it, as long as a name gets
const MISSED_MAX = 12

// The three as saved, anything else none
const recordOf = (saved) => (saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : null)
export async function readAlph($) {
  S.alphRiddle = recordOf(await $.store.get(ALPH_RIDDLE_KEY))
  S.alphPuzzle = recordOf(await $.store.get(ALPH_PUZZLE_KEY))
  S.alphSignal = recordOf(await $.store.get(ALPH_SIGNAL_KEY))
}
async function saveAlph($, key, record) {
  S[key] = record
  await $.store.set(key, record)
  panesChanged()
}

// A wild Unown of a letter earned, saved till it comes: at once if a scene in sight has room for it,
// else as soon as one has while you work, as a wild one would, staying as long as a rare one does;
// brought by one session, the first with room, one of a letter caught since coming as another
// still to catch, and one that got away uncaught saved again, first in line; a shiny one comes
// shiny whatever it is
const SHINY_DUE = '✨'
const dueLetter = (due) => due.replace(SHINY_DUE, '')
const dueOf = (saved) => (Array.isArray(saved) ? saved.filter((due) => typeof due === 'string' && GLYPHS.includes(dueLetter(due))) : [])
const dueRoom = () => (S.desktopOn || S.terminalOn) && !stripTaken() && !isDown() && !isTuckedIn() && !isAsleep() && !focusOn() && !inPast()
export async function callUnown($, letter) {
  await $.store.set(ALPH_DUE_KEY, [...dueOf(await $.store.get(ALPH_DUE_KEY)), letter])
  await unownDue($, true)
}
async function unownBack($, letter) {
  await $.store.set(ALPH_DUE_KEY, [letter, ...dueOf(await $.store.get(ALPH_DUE_KEY))])
}
// An Unown the line called, leaving uncaught however it leaves, as your mon dozing, a switch, a
// run, its stay over, or the session ending, comes again
export function calledGone($) {
  if (!S.wild?.called || S.wild.phase === 'fleeing') return Promise.resolve()
  return unownBack($, S.wild.letter + (S.wild.variant === 'shiny' ? SHINY_DUE : ''))
}
// Cozy mode sets the line aside, a letter it owes waiting for Cozy to end
async function unownDue($, earned = false) {
  if (S.cozy || !dueRoom() || !(earned || S.turnRunning)) return
  const saved = await $.store.get(ALPH_DUE_KEY)
  const [due, ...rest] = dueOf(saved)
  if (!due) return
  const variant = due.endsWith(SHINY_DUE) ? 'shiny' : 'default'
  const letter = variant === 'default' && hasGlyph(S.unown, due) ? (signalWanted(S.unown).find((wanted) => !rest.includes(wanted)) ?? due) : dueLetter(due)
  const visit = visitOf({ mon: 'unown', letter, variant })
  if (!visit || !(await claimedAsRead($, ALPH_DUE_CLAIM_KEY, ALPH_DUE_KEY, saved))) return
  await $.store.set(ALPH_DUE_KEY, rest)
  // A mon that came meanwhile keeps the scene, the letter waiting again
  if (!dueRoom()) return $.store.set(ALPH_DUE_KEY, [due, ...dueOf(await $.store.get(ALPH_DUE_KEY))])
  S.wild = { ...newWild({ ...metPick(encounterOf('unown')), variant }, seed()), letter, called: true, ...visit }
  S.wanderTarget = null
}

// Each answered turn: the week's riddle as it begins, and the puzzle from Thursday on the desktop,
// each for his call to ask
export async function weeklyAlph($) {
  if (S.choosing || !alphOpen() || S.alphDebug) return
  const week = weekNow()
  await readAlph($)
  if (S.alphRiddle?.week !== week) {
    const riddle = await riddleNow($)
    if (riddle && (await claimOnce($, ALPH_RIDDLE_CLAIM_KEY, (claim) => claim?.value === week, week))) await saveAlph($, ALPH_RIDDLE_KEY, newRiddle(week, riddle))
  }
  if (S.desktopOn && puzzleDay() && S.alphPuzzle?.week !== week) {
    const panel = puzzlePanel(seed(), S.unown, S.caughtKinds)
    if (panel && (await claimOnce($, ALPH_PUZZLE_CLAIM_KEY, (claim) => claim?.value === week, week))) await saveAlph($, ALPH_PUZZLE_KEY, newPuzzle(week, panel))
  }
}
// A riddle from the names the Pokédex has seen, or null when none holds a letter still to catch
async function riddleNow($) {
  const dex = await $.store.get(DEX_KEY)
  return riddleFor(seed(), S.unown, Object.keys(dex && typeof dex === 'object' ? dex : {}), S.caughtKinds)
}
const newRiddle = (week, riddle) => ({ week, ...riddle, ask: askOf(), taken: null, rang: null, tries: 0, solved: false, closed: false })
const newPuzzle = (week, panel) => ({ week, panel: panel.mon, ask: askOf(), taken: null, rang: null, tiles: shuffled(seed()), moves: 0, solved: false, picked: null, closed: false })

// /pokemon unown read <name>: the riddle taken on, as reading it is, and answered, or with no name
// told
export async function readRiddle($, typed) {
  if (S.cozy) return cozyAside("Professor Elm's line", 'is')
  await readAlph($)
  if (!alphOpen() || !riddleWaits()) return { text: t('No riddle waits on Professor Elm\'s line now. He has a new one each week.') }
  if (S.alphRiddle.taken === null) await takeOn($, 'riddle')
  const riddle = S.alphRiddle
  if (!typed) return { text: riddleText(riddle) }
  if (readsRiddle(riddle, typed)) {
    // Its letter caught since Monday, one still to catch comes in its place
    const letter = S.unown.caught[riddle.letter] ? (lettersWanted(S.unown)[0] ?? riddle.letter) : riddle.letter
    await saveAlph($, ALPH_RIDDLE_KEY, { ...riddle, letter, solved: true })
    await callUnown($, letter)
    return { text: t('Right, {name}! An Unown heard you read it: a wild {unown} is on its way.', { name: spelled(riddle.mon), unown: letterName(letter) }) }
  }
  const tries = riddle.tries + 1
  await saveAlph($, ALPH_RIDDLE_KEY, { ...riddle, tries, missed: typed.trim().toUpperCase().slice(0, MISSED_MAX) })
  if (tries < RIDDLE_TRIES) return { text: t('Not quite. Tries left this week: {n}.', { n: RIDDLE_TRIES - tries }) }
  return { text: t('Not quite. It read {name}. {gate} Professor Elm will have another riddle then.', { name: spelled(riddle.mon), gate: silentWords() }) }
}
// The riddle's clue: its types, its region, and how long it is
export const riddleClue = (riddle) => t('A Pokémon of {region}, of the type {types}, with {n} letters.', { region: riddleRegion(riddle.mon), types: (MON_TYPES[riddle.mon] ?? []).map((type) => typeName(type)).join('/'), n: spelled(riddle.mon).length })
// The riddle in words, as a terminal reads it: the letters caught, a dot for each still to catch
// and those a reader at the Ruins read
function riddleText(riddle) {
  const read = riddlePlacesRead(riddle)
  const spelt = [...spelled(riddle.mon)].map((letter, i) => (S.unown.caught[letter.toLowerCase()] || read.includes(i) ? letter : '·')).join(' ')
  return ['🗿 ' + t("Professor Elm's riddle:") + ' ' + spelt, riddleClue(riddle), ...(read.length > 0 ? [readLine(read.length)] : []), t('Type /pokemon unown read <name>. Tries left this week: {n}.', { n: RIDDLE_TRIES - riddle.tries })].join('\n')
}

// The riddle or the puzzle taken on, his tab opening on it, or let go; a tile slid, the letter
// its panel calls picked, and his thanks closed, the tab with them were the Ruins shut; one
// press after another, so a double click slides one tile and earns one Unown
let pressing = Promise.resolve()
export function pressElm($, key) {
  pressing = pressing.catch(() => {}).then(() => pressOnce($, key))
  return pressing
}
async function pressOnce($, key) {
  await readAlph($)
  const [, kind, act] = key.split('-')
  const record = S[RECORDS[kind]]
  if (act === 'take' || act === 'pass') {
    if (!alphOpen() || !(kind === 'riddle' ? riddleWaits() : puzzleWaits()) || record.taken !== null) return
    if (act === 'pass') return saveAlph($, RECORDS[kind], { ...record, taken: false })
    await takeOn($, kind)
    await openElmPane($, true)
    return
  }
  if (act === 'close') {
    if (record) await saveAlph($, RECORDS[kind], { ...record, closed: true })
    if (!ruinsOpen()) await $.ui.close({ id: ELM_PANE_ID })
    return
  }
  const puzzle = S.alphPuzzle
  if (!alphOpen() || !puzzleWaits(puzzle)) return
  if (key.startsWith('elm-tile-pick-') && puzzle.taken && !puzzle.solved) {
    const tiles = slid(puzzle.tiles, Number(key.slice('elm-tile-pick-'.length)))
    if (tiles === puzzle.tiles) return
    const solved = isSolved(tiles)
    const slide = { ...puzzle, tiles, moves: puzzle.moves + 1, solved }
    // A slide short of whole draws his tab alone; the last one every tab, its (!) going
    if (!solved) {
      S.alphPuzzle = slide
      await setDrawn($, ALPH_PUZZLE_KEY, slide)
      return tabChangedAlone(ELM_PANE_ID)
    }
    await saveAlph($, ALPH_PUZZLE_KEY, slide)
    if (solved) note($, 'quest', t('The {panel} panel at the Ruins of Alph slid back together', { panel: displayName(puzzle.panel) }), 'unown')
    return
  }
  const letter = key.slice('elm-letter-'.length)
  if (key.startsWith('elm-letter-') && puzzle.solved && panelWanted(puzzle).includes(letter)) {
    await saveAlph($, ALPH_PUZZLE_KEY, { ...puzzle, picked: letter })
    await callUnown($, letter)
  }
}
// The riddle or the puzzle taken on, one at a time: the other of this week, taken on before, lets
// go, as Not this week does, its thanks closed with it; a panel slid whole keeps the letter it
// earned to pick
async function takeOn($, kind) {
  await saveAlph($, RECORDS[kind], { ...S[RECORDS[kind]], taken: true })
  const other = RECORDS[kind === 'riddle' ? 'puzzle' : 'riddle']
  const record = S[other]
  if (record?.week !== weekNow() || record.taken !== true || record.closed) return
  if (other === RECORDS.puzzle && record.solved && puzzleWaits(record)) return
  await saveAlph($, other, { ...record, taken: false, closed: true })
}
// The letters still to catch of the puzzle's panel
export const panelWanted = (puzzle) => panelLetters(PANELS.find((panel) => panel.mon === puzzle.panel || panel.was === puzzle.panel)).filter((letter) => !S.unown.caught[letter])

// /pokemon radio, or 📻 under the scene: the signal tuned in while it lasts
const signalOn = (signal = S.alphSignal) => alphOpen() && Number.isFinite(signal?.on) && S.nowMs < signal.on + (Number.isFinite(signal.ms) ? signal.ms : SIGNAL_MS)
let tuning = Promise.resolve()
export function tuneIn($) {
  tuning = tuning.catch(() => {}).then(() => tuneOnce($))
  return tuning
}
async function tuneOnce($) {
  if (S.cozy) return cozyAside("Professor Elm's line", 'is')
  await readAlph($)
  const wanted = signalWanted(S.unown)
  const whole = isWhole(S.unown)
  // Of two sessions tuning in at once, one brings the Unown
  const tuned = signalOn() && (wanted.length > 0 || whole) && (await claimOnce($, ALPH_TUNE_CLAIM_KEY, (claim) => claim?.value === S.alphSignal.on, S.alphSignal.on))
  if (!tuned) return { text: t('Only static on the radio now.') }
  await saveAlph($, ALPH_SIGNAL_KEY, S.alphSignal.debug ? { ...S.alphSignal, on: null, debug: false } : { at: nextSignal(S.nowMs, true, seed()), on: null })
  const onScene = S.wild?.called && S.wild.variant === 'shiny' ? [S.wild.letter] : []
  const letter = whole ? shinyWanted([...dueOf(await $.store.get(ALPH_DUE_KEY)).filter((due) => due.endsWith(SHINY_DUE)).map(dueLetter), ...onScene]) : SIGNS.includes(wanted[0]) ? wanted[0] : wanted[Math.floor(Math.random() * wanted.length)]
  await callUnown($, letter + (whole ? SHINY_DUE : ''))
  S.tabsDirty.add('main')
  if (whole) return { text: '📻 ' + t('The signal clears into a strange call, and something glitters in it: a shiny wild {unown} is on its way.', { unown: letterName(letter) }) }
  return { text: '📻 ' + t('The signal clears into a strange call: a wild {unown} is on its way.', { unown: letterName(letter) }) }
}
// A letter not yet caught shiny nor on its way shiny, or with none such, any
function shinyWanted(coming) {
  const plain = GLYPHS.filter((glyph) => !caughtShiny(S.unown, glyph) && !coming.includes(glyph))
  const among = plain.length > 0 ? plain : GLYPHS
  return among[Math.floor(Math.random() * among.length)]
}

// Once a minute: Elm's tab closed were the Ruins shut, as a debug try ends, an Unown earned brought, and the
// signal begun as it's due while you work, out of Focus mode and the past, or missed as its
// quarter of an hour ends; with all 28 in, one due that doesn't air waits a week more, while one
// missed comes back as ever, and none stays silent more than six weeks running. A debug signal
// gone by leaves the real one as it was.
let shownSeen = null
export async function stepAlph($) {
  if (S.tick % CHECK_TICKS !== 0 || S.choosing) return
  await unownDue($)
  await readAlph($)
  // The signal's row and the 🗿 in the corner as another session or the day changed them
  const shown = JSON.stringify([signalOn(), elmShows()])
  if (shownSeen !== null && shown !== shownSeen) S.tabsDirty.add('main')
  shownSeen = shown
  if (S.openTabs.has(ELM_PANE_ID) && !ruinsOpen()) await $.ui.close({ id: ELM_PANE_ID })
  if (!alphOpen() || S.alphDebug || (signalWanted(S.unown).length === 0 && !isWhole(S.unown))) return
  const signal = S.alphSignal
  if (!Number.isFinite(signal?.at)) return saveAlph($, ALPH_SIGNAL_KEY, { at: nextSignal(S.nowMs, false, seed()), on: null })
  if (Number.isFinite(signal.on) && !signalOn(signal)) {
    S.tabsDirty.add('main')
    if (signal.debug) return saveAlph($, ALPH_SIGNAL_KEY, { ...signal, on: null, debug: false })
    return saveAlph($, ALPH_SIGNAL_KEY, { at: nextSignal(S.nowMs, signal.missed === true, seed(), readerNow() !== null), on: null, missed: signal.missed !== true })
  }
  if (Number.isFinite(signal.on) || S.nowMs < signal.at || !S.turnRunning || focusOn() || inPast()) return
  if (!(await claimOnce($, ALPH_SIGNAL_CLAIM_KEY, (claim) => claim?.value === signal.at, signal.at))) return
  if (!isWhole(S.unown) || shinySignalDue(signal)) return beginSignal($)
  return saveAlph($, ALPH_SIGNAL_KEY, { at: nextSignal(S.nowMs, true, seed()), on: null, silent: (signal.silent ?? 0) + 1 })
}
// The signal on, glittering with all 28 in, as it brings a shiny Unown then
// A reader at the Ruins keeps it on longer, as long as the one reading as it begins has it
async function beginSignal($, debug = false) {
  const ms = readerNow() ? signalMs(readerNow()) : SIGNAL_MS
  await saveAlph($, ALPH_SIGNAL_KEY, { ...S.alphSignal, at: S.alphSignal?.at ?? S.nowMs, on: S.nowMs, ms, debug })
  S.tabsDirty.add('main')
  const glitters = isWhole(S.unown)
  const n = Math.round(ms / 60000)
  if (S.desktopOn) toast($, '📻 ' + (glitters ? t('A strange signal crackles on the radio, and something glitters in it... Tune in within {n} minutes: 📻 under the scene, or /pokemon radio.', { n }) : t('A strange signal crackles on the radio... Tune in within {n} minutes: 📻 under the scene, or /pokemon radio.', { n })))
  else toast($, '📻 ' + (glitters ? t('A strange signal crackles on the radio, and something glitters in it... Tune in within {n} minutes with /pokemon radio.', { n }) : t('A strange signal crackles on the radio... Tune in within {n} minutes with /pokemon radio.', { n })))
}

// The signal's row under the scene on the desktop, and the rows it takes there: its margin, its
// words, and its framed button
const signalWords = () => (isWhole(S.unown) ? t('A strange signal crackles on the radio, and something glitters in it...') : t('A strange signal crackles on the radio...'))
const PADDING = 2
export const signalRowRows = () => (signalOn() ? 1 + wrappedRows('📻 ' + signalWords(), (S.paneColumns ?? Infinity) - 2 * PADDING) + 1 + FRAME_ROWS : 0)
export function drawSignalRow(elements) {
  if (!signalOn()) return []
  const { Box, Text } = elements
  return [Box({
    key: 'signal-row',
    flexDirection: 'column',
    marginTop: 1,
    paddingLeft: PADDING,
    paddingRight: PADDING,
    children: [Text({ italic: true, children: ['📻 ' + signalWords()] }), buttonsClient(elements, 'radio', [{ key: 'radio-tune', label: t('📻 Tune in'), variant: 'primary', frame: FRAME_GREY }])],
  })]
}

// /pokemon alph riddle|puzzle|signal|notebook, while debug is on: each brought now, as in play,
// for this session, in Johto or not, the riddle and the puzzle for his call to ring with them, and
// the researchers' notebook's entry written up to now
export async function alphDebugCommand($, what) {
  if ((await $.store.get(DEBUG_KEY)) !== true) return null
  if (S.cozy) return { text: 'Cozy mode sets Professor Elm\'s line aside.' }
  const week = weekNow()
  if (what === 'riddle') {
    const riddle = await riddleNow($)
    if (!riddle) return { text: 'No name the Pokédex has seen holds a letter still to catch.' }
    S.alphDebug = true
    await saveAlph($, ALPH_RIDDLE_KEY, newRiddle(week, riddle))
    return { ring: 'riddle' }
  }
  if (what === 'puzzle') {
    const panel = puzzlePanel(seed(), S.unown, S.caughtKinds)
    if (!panel) return { text: 'No panel open holds a letter still to catch.' }
    S.alphDebug = true
    await saveAlph($, ALPH_PUZZLE_KEY, newPuzzle(week, panel))
    return { ring: 'puzzle' }
  }
  if (what === 'signal') {
    S.alphDebug = true
    await beginSignal($, true)
    return { text: `The strange signal is on for ${Math.round(S.alphSignal.ms / 60000)} minutes.` }
  }
  if (what === 'notebook') {
    const before = (await readNotebook($))?.entries.length ?? null
    await keepNotebook($, S.nowMs)
    const after = S.alphNotebook?.entries.length ?? null
    if (before === null || after === null) return { text: 'The researchers begin their notebook: try again in a minute.' }
    return { text: after > before ? "The researchers wrote their notebook's entry up to now." : 'No entry written: its days are already written, or another session is writing it.' }
  }
  return { text: 'Try /pokemon alph riddle, puzzle, signal, or notebook.' }
}
