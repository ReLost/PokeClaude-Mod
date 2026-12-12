import { test, expect } from '../tests/kit.ts'
import { ANSWERED, nodesOf, propsOf, run } from '../tests/helpers.ts'
import { mount, startedWith, STATS, textOf } from '../tests/desktop.ts'
import { isSolved, nextSignal, slid, slidesAhead, shuffled, SIGNAL_MS } from './alph.js'
import { LETTER_MS, lettersMost, mayReadMore, placesRead, placesToRead, READER_KNACKS, RUINS_JOBS, RUINS_ROLES, ruinsWorkOf, signalMs, skyMore, tilesAhead } from './ruinswork.js'
import { skyRows } from './ruinssky.js'
import { GLYPHS } from './unown.js'

// The readers at the Ruins of Alph: Psychic mons from your Box reading with you, lengthening
// Professor Elm's signal, reading his riddle's letters, pointing at his puzzle's next tile, and
// having the sky spell more words

const HOUR = 60 * 60 * 1000
const MINUTE = 60 * 1000
const FRESH = { helper: null, auto: true, helpers: {} }
const FED = { food: { value: 90, at: 0 }, happiness: { value: 90, at: 0 } }
const CAUGHT = { seen: 1, caught: 1 }
// In Johto at noon on the clock's first day, a Thursday, with Unown A caught, Onix seen for Elm's
// riddle, and mons in the Box out of the party, Oak's specimen asked for today already
const NOON = new Date(1970, 0, 1, 12).getTime()
const IN_JOHTO = { johto: { departed: '1970-01-01' }, unown: { caught: { a: 1 }, shown: 'a' }, dex: { kabuto: CAUGHT, unown: CAUGHT, onix: { seen: 1 } }, trainerLevel: 10, showAll: false, debug: true, partyPicks: [], specimen: { last: '1970-01-01' } }
const withMons = (...names: string[]) => ({ stats: { ...STATS, ...Object.fromEntries(names.map((name) => [name, { xp: 1000, ...FED }])) } })
const notes = (saved) => (saved.journal ?? []).map((e) => e.text)
const buttonsOf = (tree, prefix: string) => propsOf(nodesOf(tree).find((n) => n.type === 'Client' && propsOf(n).props?.buttons?.some((b) => b.key.startsWith(prefix))) ?? { props: { props: { buttons: [] } } }).props.buttons
// Elm's call picked up on the main screen, his riddle taken on
async function riddleTaken($, on, extra: Record<string, any> = {}) {
  const started = await startedWith($, on, { ...IN_JOHTO, ...extra }, {}, { now: NOON })
  const band = await mount($, 'pokemon', 'Pokémon')
  await $.turn.complete(ANSWERED)
  await started.clock.advance(100)
  await band.press({ key: 'call-answer', in: 'call' })
  await band.press({ key: 'elm-riddle-take', in: 'call' })
  await started.clock.advance(100)
  return started
}

test('each kind reads by its gifts: insight for its pace, its letters a week and how much more it does, focus before it tires, rest before it reads again', () => {
  expect(RUINS_ROLES).toEqual(['psychic'])
  expect(READER_KNACKS).toEqual(['signal', 'riddle', 'puzzle', 'sky'])
  const kinds = Object.keys(RUINS_JOBS.psychic.kinds)
  expect(kinds).toHaveLength(23)
  expect(kinds).not.toContain('unown')
  // Abra, insight 2: 1.55 times as fast, tiring after 6 hours, resting 6
  expect(Math.round(RUINS_JOBS.psychic.paceOf(FRESH, 'abra') * 100)).toBe(155)
  expect([RUINS_JOBS.psychic.staminaOf('abra'), RUINS_JOBS.psychic.restOf('abra')]).toEqual([6 * HOUR, 6 * HOUR])
  // Letters a week: half its insight rounded up, one more for the riddle knack, one more at the top rank
  expect([lettersMost(FRESH, 'abra'), lettersMost(FRESH, 'kadabra'), lettersMost(FRESH, 'alakazam')]).toEqual([1, 3, 4])
  const scholar = { ...FRESH, helpers: { alakazam: { dug: 0, at: 0, total: 60 * HOUR } } }
  expect(lettersMost(scholar, 'alakazam')).toBe(5)
  // The signal 5 minutes longer a point of insight, twice that with its knack
  expect([signalMs('abra'), signalMs('kadabra'), signalMs('lugia')]).toEqual([SIGNAL_MS + 20 * MINUTE, SIGNAL_MS + 15 * MINUTE, SIGNAL_MS + 50 * MINUTE])
  // Two tiles ahead with the puzzle knack, one without
  expect([tilesAhead('exeggcute'), tilesAhead('abra')]).toEqual([2, 1])
  // Words in the sky a tenth more often a point of insight, a fifth with its knack
  expect([skyMore('abra'), skyMore('celebi')]).toEqual([1.2, 2])
})

test("the riddle's letters read are kept by their places, picked from those in shadow in an order the week sets, never more than half of them, a letter caught since showing itself", () => {
  const riddle = { letters: [...'pikachu'], caught: { a: 1, c: 1 } }
  const order = placesToRead(riddle, [], '1970-W01')
  expect(order.toSorted()).toEqual([0, 1, 2, 5, 6])
  expect(placesToRead(riddle, [], '1970-W01')).toEqual(order)
  expect(placesToRead(riddle, [order[0]], '1970-W01')).toEqual(order.slice(1))
  expect(placesToRead({ letters: [...'abc'], caught: { a: 1, b: 1, c: 1 } }, [], '1970-W01')).toEqual([])
  // Two read of five in shadow: no more, though Kadabra may read three a week
  const read = order.slice(0, 2)
  expect(placesRead(riddle, read)).toEqual(read)
  expect([mayReadMore(FRESH, 'kadabra', riddle, []), mayReadMore(FRESH, 'kadabra', riddle, read)]).toEqual([true, false])
  // One of them caught since shows itself, none other comes to light, and one more may be read
  const caughtSince = { ...riddle, caught: { ...riddle.caught, [riddle.letters[read[0]]]: 1 } }
  expect(placesRead(caughtSince, read)).toEqual(read.slice(1))
  expect(mayReadMore(FRESH, 'kadabra', caughtSince, read)).toBe(true)
  // Abra reads one a week
  expect([mayReadMore(FRESH, 'abra', riddle, []), mayReadMore(FRESH, 'abra', riddle, [order[0]])]).toEqual([true, false])
})

// Every puzzle's moves from whole, by a search of them all
function movesFromWhole() {
  const whole = [1, 2, 3, 4, 5, 6, 7, 8, 0]
  const moves = new Map([[whole.join(), 0]])
  for (let ring = [whole], n = 1; ring.length > 0; n++) {
    ring = ring.flatMap((tiles) => tiles.map((_, at) => slid(tiles, at)).filter((next) => !moves.has(next.join()) && moves.set(next.join(), n)))
  }
  return moves
}

test("the puzzle's next tiles are those on a shortest way back to whole, none for tiles that can't be put whole, the sky's words more often with more", () => {
  const nearly = [1, 2, 3, 4, 5, 6, 7, 0, 8]
  expect(slidesAhead(nearly, 1)).toEqual([8])
  expect(slidesAhead([1, 2, 3, 4, 5, 6, 7, 8, 0], 2)).toEqual([])
  const fromWhole = movesFromWhole()
  // As many as the fewest moves back, for every shuffled puzzle, one that once came out two longer too
  for (const seed of [...Array.from({ length: 60 }, (_, i) => i + 1)]) {
    let tiles = shuffled(seed)
    const way = slidesAhead(tiles, 50)
    expect(way).toHaveLength(fromWhole.get(tiles.join()))
    for (const tile of way) tiles = slid(tiles, tiles.indexOf(tile))
    expect(isSolved(tiles)).toBe(true)
  }
  expect(slidesAhead([3, 0, 4, 8, 2, 5, 1, 7, 6], 50)).toHaveLength(fromWhole.get('3,0,4,8,2,5,1,7,6'))
  // Tiles from a save gone wrong, two swapped, or not a puzzle at all, are given up at once
  const began = performance.now()
  expect(slidesAhead([2, 1, 3, 4, 5, 6, 7, 8, 0], 2)).toEqual([])
  expect(slidesAhead([1, 2, 3], 2)).toEqual([])
  expect(slidesAhead('tiles', 2)).toEqual([])
  expect(performance.now() - began).toBeLessThan(100)
  const every = { caught: Object.fromEntries(GLYPHS.map((glyph, i) => [glyph, i + 1])) }
  const sky = { once: 1, spelled: 0, seen: [] }
  const words = (more: number) => Array.from({ length: 2400 }, (_, period) => skyRows(every, period + 10, { language: 'en', sky, more })).filter(Boolean).length
  expect(words(2)).toBeGreaterThan(words(1) * 1.5)
  // A word seen in a period only a reader made one of stays there once the reader goes
  const readerOnly = Array.from({ length: 2400 }, (_, period) => period + 10).find((period) => skyRows(every, period, { language: 'en', sky, more: 2 }) && !skyRows(every, period, { language: 'en', sky, more: 1 }))
  const seen = skyRows(every, readerOnly, { language: 'en', sky, more: 2 })
  const noted = { ...sky, seen: [{ period: readerOnly, words: seen.rows.join(' ').toUpperCase() }] }
  expect(skyRows(every, readerOnly, { language: 'en', sky: noted, more: 1 })?.rows).toEqual(seen.rows)
})

test('a signal missed with a reader at the Ruins comes back in half the wait, a week apart as ever once tuned in', () => {
  for (let seed = 1; seed < 20; seed++) {
    expect(nextSignal(0, false, seed, true)).toBe(nextSignal(0, false, seed) / 2)
    expect(nextSignal(0, true, seed, true)).toBe(nextSignal(0, true, seed))
  }
})

test("the readers' work as saved: its role sound, a later version's fields kept, the week's riddle as read", () => {
  expect(ruinsWorkOf(undefined)).toEqual({ roles: { psychic: FRESH }, riddle: null })
  const saved = { roles: { psychic: { helper: 'abra', auto: false, helpers: { abra: { dug: 10, at: 5, total: 10 }, geodude: { dug: 1, at: 5, total: 1 } } } }, riddle: { week: 'w', worked: 7, places: [2, 'x', 0] }, later: 7 }
  const work = ruinsWorkOf(saved)
  expect(work.later).toBe(7)
  expect(work.roles.psychic).toEqual({ helper: 'abra', auto: false, helpers: { abra: { dug: 10, at: 5, total: 10 } } })
  expect(work.riddle).toEqual({ week: 'w', worked: 7, places: [2, 0] })
  expect(ruinsWorkOf({ riddle: { week: 3 } }).riddle).toBeNull()
  expect(ruinsWorkOf({ riddle: { week: 'w', worked: 7, read: 1 } }).riddle).toBeNull()
})

test("a reader reads a letter of Elm's riddle once it has read far enough, told in the Journal, lit in his tab and in the terminal", { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await riddleTaken($, on, withMons('kadabra'))
  const week = saved.alphRiddle.week
  // Kadabra reads 1.7 times as fast: 30 seconds of yours read 51 of its
  saved.ruinsWork = { roles: { psychic: FRESH }, riddle: { week, worked: LETTER_MS - 50000, places: [] } }
  await $.turn.complete(ANSWERED)
  await clock.advance(100)
  expect(saved.ruinsWork.riddle).toMatchObject({ week })
  expect(saved.ruinsWork.riddle.places).toHaveLength(1)
  expect(saved.ruinsWork.roles.psychic.helpers.kadabra.total).toBe(30000)
  expect(notes(saved)).toContain("🔮 Kadabra read a letter of Professor Elm's riddle for you.")
  const view = await mount($, 'elm', 'Ruins of Alph', 80)
  expect(textOf(await view.drawn())).toContain('🔮 Your readers at the Ruins read one of its letters.')
  // The letter read framed, the one the terminal shows
  const letter = 'ONIX'[saved.ruinsWork.riddle.places[0]]
  const framed = nodesOf(await view.drawn()).filter((n) => n.type === 'Box' && propsOf(n).borderColor === 'suggestion')
  expect(framed).toHaveLength(1)
  expect(JSON.stringify(framed[0])).toContain('"alt":"' + letter + '"')
  const told = await run($, 'unown read')
  expect(told).toContain('🔮 Your readers at the Ruins read one of its letters.')
  expect(told.split('\n')[0].replace(/[^ONIX]/g, '')).toBe(letter)
})

test('a reader never reads more than half the letters in shadow, nor more than its letters a week', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await riddleTaken($, on, withMons('kadabra'))
  const week = saved.alphRiddle.week
  // ONIX, none of it caught: four in shadow, so two at most, though Kadabra may read three
  saved.ruinsWork = { roles: { psychic: FRESH }, riddle: { week, worked: 3 * LETTER_MS - 50000, places: [0, 1] } }
  await $.turn.complete(ANSWERED)
  await clock.advance(100)
  expect(saved.ruinsWork.riddle).toMatchObject({ places: [0, 1], worked: 3 * LETTER_MS })
  expect(notes(saved).some((text) => text.includes('read a letter'))).toBe(false)
})

test("a reader reads nothing of a riddle Professor Elm hasn't asked yet, his call not picked up", { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...IN_JOHTO, ...withMons('kadabra') }, {}, { now: NOON })
  await mount($, 'pokemon', 'Pokémon')
  await $.turn.complete(ANSWERED)
  await clock.advance(100)
  expect(saved.alphRiddle.taken).toBeNull()
  saved.ruinsWork = { roles: { psychic: FRESH }, riddle: { week: saved.alphRiddle.week, worked: LETTER_MS - 50000, places: [] } }
  await $.turn.complete(ANSWERED)
  await clock.advance(100)
  expect(saved.ruinsWork.riddle.places).toEqual([])
  expect(notes(saved).some((text) => text.includes('read a letter'))).toBe(false)
})

test("with a reader the strange signal lasts longer, told in its toast, and one missed comes back sooner", { timeoutMs: 120000 }, async ($, on) => {
  on('turn.start', ($, e) => ({ turnId: e.turnId }))
  const { saved, clock, toasts } = await startedWith($, on, { ...IN_JOHTO, ...withMons('abra'), alphSignal: { at: 0, on: null } }, {}, { now: NOON })
  await mount($, 'pokemon', 'Pokémon')
  // Abra steps in as the first turn is read
  await $.turn.complete(ANSWERED)
  await $.turn.start({ text: 'hi', turnId: 't' })
  await clock.advance(61000)
  expect(toasts).toContain('📻 A strange signal crackles on the radio... Tune in within 35 minutes: 📻 under the scene, or /pokemon radio.')
  expect(saved.alphSignal.ms).toBe(35 * MINUTE)
  // Begun 20 minutes ago it still crackles, as it would have faded at 15 without a reader; begun
  // 36 minutes ago it fades
  const began = saved.alphSignal.on - 20 * MINUTE
  saved.alphSignal = { ...saved.alphSignal, on: began }
  await clock.advance(60000)
  expect(saved.alphSignal.on).toBe(began)
  saved.alphSignal = { ...saved.alphSignal, on: began - 16 * MINUTE }
  await clock.advance(60000)
  expect(saved.alphSignal.on).toBeNull()
  expect(saved.alphSignal.missed).toBe(true)
  // Back in 12 to 24 hours of fading, half the usual wait
  const faded = began - 16 * MINUTE + 35 * MINUTE
  expect(saved.alphSignal.at - faded).toBeGreaterThanOrEqual(12 * HOUR - MINUTE)
  expect(saved.alphSignal.at - faded).toBeLessThanOrEqual(24 * HOUR + 2 * MINUTE)
})

test("a reader points at the next tile of Elm's puzzle, framed, two with the puzzle knack", { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...IN_JOHTO, ...withMons('exeggcute') }, {}, { now: NOON })
  const band = await mount($, 'pokemon', 'Pokémon')
  await $.turn.complete(ANSWERED)
  await clock.advance(100)
  await band.press({ key: 'call-answer', in: 'call' })
  await band.press({ key: 'elm-riddle-pass', in: 'call' })
  await $.turn.complete(ANSWERED)
  await clock.advance(100)
  await band.press({ key: 'call-answer', in: 'call' })
  await band.press({ key: 'elm-puzzle-take', in: 'call' })
  await clock.advance(100)
  saved.alphPuzzle = { ...saved.alphPuzzle, tiles: [1, 2, 3, 4, 0, 5, 7, 8, 6] }
  const view = await mount($, 'elm', 'Ruins of Alph', 80)
  const tree = await view.drawn()
  expect(textOf(tree)).toContain('Exeggcute points at the next two tiles to slide, framed.')
  const framed = nodesOf(tree).filter((n) => n.type === 'Box' && propsOf(n).borderColor === 'suggestion' && JSON.stringify(n).includes('"Tile '))
  expect(framed.map((n) => JSON.stringify(n).match(/"Tile (\d)"/)[1]).sort()).toEqual(['5', '6'])
})

test("the Ruins' tab has the readers under the dig, picked with radio buttons, its register unfolding, and /pokemon reader tells and picks them", { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...IN_JOHTO, ...withMons('abra', 'drowzee') }, {}, { now: NOON })
  await $.turn.complete(ANSWERED)
  await clock.advance(100)
  const view = await mount($, 'elm', 'Ruins of Alph', 80)
  const text = textOf(await view.drawn())
  expect(text).toContain('Reading the Ruins now: Abra')
  expect(buttonsOf(await view.drawn(), 'ruins-reader-mode:psychic:').map((b) => b.label[0])).toEqual(['●', '○', '○'])
  expect(text).not.toContain('🔮 insight · 🧘 focus · 😴 rest · 🎯 knack')
  await view.press({ key: 'ruins-reader-register-fold:psychic', in: 'ruins-reader-register-fold-psychic' })
  await clock.advance(100)
  const open = await view.drawn()
  expect(textOf(open)).toContain('🔮 insight · 🧘 focus · 😴 rest · 🎯 knack')
  // The one reading framed in the register
  expect(nodesOf(open).filter((n) => n.type === 'Box' && propsOf(n).borderColor === 'suggestion').map((n) => textOf(n).split(' ')[0])).toEqual(['Abra'])
  expect(await run($, 'reader drowzee')).toBe('Drowzee reads the Ruins with you now.')
  expect(saved.ruinsWork.roles.psychic).toMatchObject({ helper: 'drowzee', auto: false })
  expect(await run($, 'reader')).toContain('Reading the Ruins now: Drowzee')
  expect(await run($, 'reader list')).toContain('🔮 insight · 🧘 focus · 😴 rest · 🎯 knack')
  expect(await run($, 'reader geodude')).toContain("geodude can't read the Ruins now")
  expect(await run($, 'reader none')).toContain('No reader')
})

test('Cozy mode sets the readers aside with the Ruins: nothing read, and /pokemon reader says so', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...IN_JOHTO, ...withMons('abra'), mode: 'cozy' }, {}, { now: NOON })
  await $.turn.complete(ANSWERED)
  await clock.advance(100)
  expect(saved.ruinsWork).toBeUndefined()
  expect(await run($, 'reader')).toContain('The Ruins of Alph are set aside in Cozy mode')
})

for (const cozy of [false, true]) {
  test(`a reader evolving reads on as what it became, its hours and its pick with it${cozy ? ', in Cozy mode too' : ''}`, { timeoutMs: 60000 }, async ($, on) => {
    const stats = { ...STATS, abra: { xp: 30 ** 3, caught: true, ...FED, evolveOwed: 'kadabra' } }
    const helpers = { abra: { dug: 0, at: NOON, total: 20 * HOUR } }
    const { saved, clock } = await startedWith($, on, { ...IN_JOHTO, stats, mon: 'abra', ...(cozy ? { mode: 'cozy' } : {}), ruinsWork: { roles: { psychic: { helper: 'abra', auto: false, helpers } } } }, {}, { now: NOON })
    await clock.advance(30000)
    expect(saved.stats.kadabra).toBeDefined()
    expect(saved.ruinsWork.roles.psychic).toMatchObject({ helper: 'kadabra', auto: false, helpers: { kadabra: helpers.abra } })
  })
}
