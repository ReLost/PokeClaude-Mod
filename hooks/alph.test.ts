import { test, expect } from '../tests/kit.ts'
import { ANSWERED, clickSpot, nodesOf, propsOf, quickTools, run, startedWith as terminalStart, toastsOf } from '../tests/helpers.ts'
import { mount, startedWith, textOf } from '../tests/desktop.ts'
import { isSolved, lettersWanted, nextSignal, puzzlePanel, readsRiddle, riddleFor, shinySignalAirs, shinySignalDue, shuffled, SIGNAL_MS, SILENT_WEEKS_MOST, slid, spelled } from './alph.js'
import { DEX, JOHTO_DEX } from './dex.js'
import { panelWanted } from './play/alph.js'
import { S } from './state.js'
import { GLYPHS, LETTERS } from './unown.js'
import { weekOf } from './weekly.js'
import { dayKey } from './dates.js'

// Professor Elm's line to the Ruins of Alph: his riddle, the strange signal, and a panel's puzzle

const HOUR_MS = 60 * 60 * 1000
const reportOf = (letters: string) => ({ caught: Object.fromEntries([...letters].map((letter, i) => [letter, i + 1])) })
const EVERY = [...DEX, ...JOHTO_DEX]

test('Unown spell a name of A to Z alone', () => {
  expect(spelled('pikachu')).toBe('PIKACHU')
  expect(spelled('mrmime')).toBeNull()
  expect(spelled('hooh')).toBeNull()
  expect(spelled('nidoran_female')).toBeNull()
})

test("Elm's riddle is a name seen holding a letter still to catch, longer as the Report grows", () => {
  const caught = ['kabuto', 'omastar']
  for (const [letters, shortest, longest] of [['a', 3, 5], ['abcdefghij', 5, 7], ['abcdefghijklmnopq', 5, 7]] as const) {
    const report = reportOf(letters)
    for (let seed = 1; seed < 40; seed++) {
      const riddle = riddleFor(seed * 7919, report, EVERY, caught)
      const name = spelled(riddle.mon)
      expect(name.length >= shortest && name.length <= longest).toBe(true)
      expect(name.toLowerCase()).toContain(riddle.letter)
      expect(lettersWanted(report, caught)).toContain(riddle.letter)
    }
  }
  expect(riddleFor(1, reportOf('abcdefghijklmnopqr'), EVERY, caught)).toBeNull()
  expect(riddleFor(1, reportOf('abcdefghijklmnpq'), ['onix'], caught)).toEqual({ mon: 'onix', letter: 'o' })
  expect(riddleFor(1, reportOf('a'), [], caught)).toBeNull()
  expect(readsRiddle({ mon: 'onix' }, ' o n i X ')).toBe(true)
  expect(readsRiddle({ mon: 'onix' }, 'onyx')).toBe(false)
})

test('the signal comes back in a day or two when missed, and a week on, give or take half a day, when tuned in', () => {
  for (let seed = 1; seed < 50; seed++) {
    const missed = nextSignal(0, false, seed)
    expect(missed >= 24 * HOUR_MS && missed <= 48 * HOUR_MS).toBe(true)
    const tuned = nextSignal(0, true, seed)
    expect(tuned >= 156 * HOUR_MS && tuned <= 180 * HOUR_MS).toBe(true)
  }
  expect(SIGNAL_MS).toBe(15 * 60 * 1000)
})

test("a panel's puzzle comes shuffled but solvable, a tile sliding only into the gap beside it", () => {
  for (let seed = 1; seed < 30; seed++) {
    const tiles = shuffled(seed)
    expect(isSolved(tiles)).toBe(false)
    expect([...tiles].sort().join('')).toBe('012345678')
  }
  const nearly = [1, 2, 3, 4, 5, 6, 7, 0, 8]
  expect(slid(nearly, 0)).toBe(nearly)
  expect(isSolved(slid(nearly, 8))).toBe(true)
  expect(puzzlePanel(1, reportOf('abcdefghijk'), ['kabuto', 'omastar'])).toMatchObject({ mon: 'omastar' })
  expect(puzzlePanel(1, reportOf(LETTERS.join('')), ['kabuto'])).toBeNull()
  expect(puzzlePanel(1, reportOf(''), [])).toBeNull()
})

// In Johto with Unown A caught and Kabuto's panel open, Onix seen, the phone open: the riddle comes
// as Onix, its I the letter still to catch; at noon on the clock's first day, a Thursday, the
// puzzle comes too
const NOON = new Date(1970, 0, 1, 12).getTime()
const CAUGHT = { seen: 1, caught: 1 }
const IN_JOHTO = { johto: { departed: '1970-01-01' }, unown: { caught: { a: 1 }, shown: 'a' }, dex: { kabuto: CAUGHT, unown: CAUGHT, onix: { seen: 1 } }, trainerLevel: 10, showAll: false, debug: true }

async function weekBegun($, on, extra: Record<string, any> = {}, width?: number) {
  const started = await startedWith($, on, { ...IN_JOHTO, ...extra }, {}, { now: NOON })
  const band = await mount($, 'pokemon', 'Pokémon', width)
  await $.turn.complete(ANSWERED)
  await started.clock.advance(100)
  return { ...started, band }
}
// Elm's call picked up on the main screen, and answered as key says
async function answered(band, key: string) {
  await band.press({ key: 'call-answer', in: 'call' })
  await band.press({ key, in: 'call' })
}

test("Elm rings on the main screen as the week's first turn ends, and I'll help on his call opens his tab at the Ruins of Alph", { timeoutMs: 60000 }, async ($, on) => {
  const { saved, opened, toasts, band, clock } = await weekBegun($, on)
  expect(saved.alphRiddle).toMatchObject({ mon: 'onix', letter: 'i', taken: null, tries: 0, solved: false })
  expect(typeof saved.alphRiddle.rang).toBe('string')
  expect(toasts).toContain('📞 Professor Elm is calling!')
  expect(opened).not.toContain('elm')
  expect(textOf(await band.drawn())).toContain('Ring ring!')
  await band.press({ key: 'call-answer', in: 'call' })
  const asked = textOf(await band.drawn())
  expect(asked).toContain('2 minutes')
  expect(JSON.stringify(await band.drawn())).toContain('elm-riddle-pass')
  await band.press({ key: 'elm-riddle-take', in: 'call' })
  await clock.advance(100)
  expect(saved.alphRiddle.taken).toBe(true)
  expect(opened).toContain('elm')
  expect(JSON.stringify(await band.drawn())).not.toContain('elm-riddle-take')
  const view = await mount($, 'elm', 'Ruins of Alph', 80)
  const drawn = JSON.stringify(await view.drawn())
  expect(drawn).toContain('The Ruins of Alph')
  expect(drawn).toContain('"backgroundColor"')
  const text = textOf(await view.drawn())
  expect(text).toContain("Professor Elm's riddle")
  expect(text).toContain('A Pokémon of Kanto, of the type Rock/Ground, with 4 letters.')
  expect(text).toContain('Tries left this week: 3.')
})

test('a name read right brings his thanks in his tab and a wild Unown of its letter, and saying goodbye closes them', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, band, clock } = await weekBegun($, on)
  await answered(band, 'elm-riddle-take')
  await clock.advance(100)
  const view = await mount($, 'elm', 'Ruins of Alph')
  expect(await run($, 'unown read')).toContain("🗿 Professor Elm's riddle: · · · ·")
  expect(await run($, 'unown read onyx')).toBe('Not quite. Tries left this week: 2.')
  expect(await run($, 'unown read Onix')).toBe('Right, ONIX! An Unown heard you read it: a wild Unown I is on its way.')
  expect(saved.alphRiddle.solved).toBe(true)
  expect(await run($, 'wild')).toBe('A wild Unown is already here.')
  expect(await run($, 'unown read onix')).toBe("No riddle waits on Professor Elm's line now. He has a new one each week.")
  await clock.advance(70000)
  const thanks = textOf(await view.drawn())
  expect(thanks).toContain("ONIX! That's it!")
  expect(thanks).toContain('a wild Unown I is on its way. Catch it in the scene.')
  expect(thanks).not.toContain('Tries left')
  await view.press({ key: 'elm-riddle-close', in: 'elm-riddle-close' })
  expect(saved.alphRiddle.closed).toBe(true)
  // The Ruins stay in his tab, his thanks gone
  const after = textOf(await view.drawn())
  expect(after).not.toContain("ONIX! That's it!")
  expect(after).toContain('Words read 0/4')
})

test('an Unown earned while the scene is busy is saved till it has room, and a letter caught since Monday gives way to one still to catch', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.start', ($, e) => ({ turnId: e.turnId }))
  const { saved, band, clock } = await weekBegun($, on)
  await answered(band, 'elm-riddle-take')
  await clock.advance(100)
  saved.unown = { caught: { a: 1, i: 2 }, shown: 'a' }
  await clock.advance(11000)
  await run($, 'wild pidgey')
  expect(await run($, 'unown read Onix')).toBe('Right, ONIX! An Unown heard you read it: a wild Unown B is on its way.')
  expect(saved.alphRiddle.letter).toBe('b')
  expect(saved.alphDue).toEqual(['b'])
  await run($, 'run')
  await clock.advance(61000)
  expect(saved.alphDue).toEqual(['b'])
  await $.turn.start({ text: 'hi', turnId: 't' })
  await clock.advance(61000)
  expect(saved.alphDue).toEqual([])
  expect(await run($, 'wild')).toBe('A wild Unown is already here.')
})

test('an Unown earned whose letter was caught before it came comes as another still to catch', { timeoutMs: 60000 }, async ($, on) => {
  quickTools(on)
  on('turn.start', ($, e) => ({ turnId: e.turnId }))
  const { saved, clock, toasts } = await startedWith($, on, { ...IN_JOHTO, unown: { caught: { a: 1, b: 2 }, shown: 'a' }, alphDue: ['b'] }, {}, { now: NOON })
  await mount($, 'pokemon', 'Pokémon')
  await $.turn.start({ text: 'hi', turnId: 't' })
  await clock.advance(61000)
  expect(saved.alphDue).toEqual([])
  for (let k = 0; k < 8 && !toasts.some((toast) => toast.startsWith('Wild Unown is worn out!')); k++) {
    await $.tool.call({ tool: 'Read', file_path: '/work/a.ts' })
    await clock.advance(9000)
  }
  await run($, 'catch')
  await clock.advance(70000)
  expect(Object.keys(saved.unown.caught).sort()).toEqual(['a', 'b', 'c'])
})

test('an Unown his line called that got away uncaught is saved to come again', { timeoutMs: 120000 }, async ($, on) => {
  on('turn.start', ($, e) => ({ turnId: e.turnId }))
  const { saved, clock } = await startedWith($, on, { ...IN_JOHTO, alphDue: ['b'] }, {}, { now: NOON })
  await mount($, 'pokemon', 'Pokémon')
  await $.turn.start({ text: 'hi', turnId: 't' })
  await clock.advance(61000)
  expect(saved.alphDue).toEqual([])
  expect(await run($, 'wild')).toBe('A wild Unown is already here.')
  // It gets away with no turn running, and waits for the next one to come again
  await $.turn.complete(ANSWERED)
  for (let minute = 0; minute < 10 && (saved.alphDue ?? []).length === 0; minute++) await clock.advance(60000)
  expect(saved.alphDue).toEqual(['b'])
  await clock.advance(61000)
  expect(saved.alphDue).toEqual(['b'])
})

test('an Unown his line called comes again however it leaves uncaught, not only as its stay ends', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.start', ($, e) => ({ turnId: e.turnId }))
  const { saved, clock } = await startedWith($, on, { ...IN_JOHTO, alphDue: ['b'] }, {}, { now: NOON })
  await mount($, 'pokemon', 'Pokémon')
  await $.turn.start({ text: 'hi', turnId: 't' })
  await clock.advance(61000)
  expect(saved.alphDue).toEqual([])
  expect(await run($, 'wild')).toBe('A wild Unown is already here.')
  // Run from, as your mon dozing off or a switch sends it off too, before its stay is over
  expect(await run($, 'run')).toBe('Got away safely!')
  await clock.advance(100)
  expect(saved.alphDue).toEqual(['b'])
})

test('an Unown his line called, on the scene as the session ends, waits for another session', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.start', ($, e) => ({ turnId: e.turnId }))
  on('session.end', () => ({ sessionId: 's' }))
  const { saved, clock } = await startedWith($, on, { ...IN_JOHTO, alphDue: ['b'] }, {}, { now: NOON })
  await mount($, 'pokemon', 'Pokémon')
  await $.turn.start({ text: 'hi', turnId: 't' })
  await clock.advance(61000)
  expect(saved.alphDue).toEqual([])
  await $.session.end({ reason: 'other' })
  expect(saved.alphDue).toEqual(['b'])
})

test('an Unown his line called stays on the scene through a /clear, owed to no other session', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.start', ($, e) => ({ turnId: e.turnId }))
  on('session.end', () => ({ sessionId: 's' }))
  const { saved, clock } = await startedWith($, on, { ...IN_JOHTO, alphDue: ['b'] }, {}, { now: NOON })
  await mount($, 'pokemon', 'Pokémon')
  await $.turn.start({ text: 'hi', turnId: 't' })
  await clock.advance(61000)
  expect(saved.alphDue).toEqual([])
  await $.session.end({ reason: 'clear' })
  expect(saved.alphDue).toEqual([])
})

test('Cozy mode leaves a letter his line owes waiting, its Unown not brought', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.start', ($, e) => ({ turnId: e.turnId }))
  const { saved, clock } = await startedWith($, on, { ...IN_JOHTO, alphDue: ['b'], mode: 'cozy' }, {}, { now: NOON })
  await mount($, 'pokemon', 'Pokémon')
  await $.turn.start({ text: 'hi', turnId: 't' })
  await clock.advance(61000)
  expect(saved.alphDue).toEqual(['b'])
})

test("Elm's riddle waits no more once every letter of the panels awake is caught", { timeoutMs: 60000 }, async ($, on) => {
  const { saved, band, clock } = await weekBegun($, on)
  await answered(band, 'elm-riddle-take')
  await clock.advance(100)
  saved.unown = { caught: Object.fromEntries([...'abcdefghijk'].map((letter, i) => [letter, i + 1])), shown: 'a' }
  await clock.advance(11000)
  expect(await run($, 'unown read onix')).toBe("No riddle waits on Professor Elm's line now. He has a new one each week.")
})

test("three wrong readings end the week's riddle with its answer, Elm saying each in his tab, and the Ruins fall silent till next week's", { timeoutMs: 60000 }, async ($, on) => {
  const { saved, band, clock } = await weekBegun($, on)
  await answered(band, 'elm-riddle-take')
  await clock.advance(100)
  const view = await mount($, 'elm', 'Ruins of Alph')
  await run($, 'unown read abra')
  await clock.advance(100)
  expect(textOf(await view.drawn())).toContain("ABRA? Hmm, that doesn't fit the letters on the wall.")
  await run($, 'unown read zubat')
  await clock.advance(100)
  expect(textOf(await view.drawn())).toContain('Not ZUBAT either... Careful: one more wrong reading, and the Ruins fall silent for the week!')
  // A Thursday, Monday's riddle four days off
  expect(await run($, 'unown read eevee')).toBe("Not quite. It read ONIX. The Unown on the walls went still: the Ruins stay silent till next week's riddle, in about 4 days. Professor Elm will have another riddle then.")
  expect(saved.alphRiddle.tries).toBe(3)
  await clock.advance(100)
  expect(textOf(await view.drawn())).toContain('So it read ONIX... The Unown on the walls went still')
  expect(textOf(await view.drawn())).toContain("till next week's riddle, in about 4 days. I'll call you then!")
  const terminal = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'terminal', component: 'Pane', requestId: 'elm', props: { title: 'Ruins of Alph', isFocused: false, bodyColumns: 60, placement: 'dock', scroll: { offset: 0, bodyRows: 60 }, view: {} } })
  expect(textOf(await terminal.drawn())).toContain("Professor Elm's riddle is done for this week; a new one comes on Monday.")
})

test("taking on Elm's riddle lets go of a panel's puzzle taken on before, one at a time", { timeoutMs: 60000 }, async ($, on) => {
  const puzzle = { week: weekOf(dayKey(NOON)), panel: 'kabuto', ask: 0, taken: true, rang: null, tiles: shuffled(1), moves: 3, solved: false, picked: null, closed: false }
  const { saved, band, clock } = await weekBegun($, on, { alphPuzzle: puzzle })
  await answered(band, 'elm-riddle-take')
  await clock.advance(100)
  expect(saved.alphRiddle.taken).toBe(true)
  expect(saved.alphPuzzle).toMatchObject({ taken: false, closed: true })
  const view = await mount($, 'elm', 'Ruins of Alph')
  expect(textOf(await view.drawn())).not.toContain('The Kabuto panel')
})

test("taking on Elm's riddle leaves a panel slid whole its letter to pick", { timeoutMs: 60000 }, async ($, on) => {
  const puzzle = { week: weekOf(dayKey(NOON)), panel: 'kabuto', ask: 0, taken: true, rang: null, tiles: [0, 1, 2, 3, 4, 5, 6, 7, 8], moves: 9, solved: true, picked: null, closed: false }
  const { saved, band, clock } = await weekBegun($, on, { alphPuzzle: puzzle })
  await answered(band, 'elm-riddle-take')
  await clock.advance(100)
  expect(saved.alphRiddle.taken).toBe(true)
  expect(saved.alphPuzzle).toMatchObject({ taken: true, closed: false })
})

test("Elm's call turned down asks no more this week, and reading the riddle takes it on all the same", { timeoutMs: 60000 }, async ($, on) => {
  const { saved, band, clock } = await weekBegun($, on)
  await answered(band, 'elm-riddle-pass')
  await clock.advance(100)
  expect(saved.alphRiddle.taken).toBe(false)
  expect(JSON.stringify(await band.drawn())).not.toContain('call-row')
  expect(await run($, 'unown read onix')).toBe("No riddle waits on Professor Elm's line now. He has a new one each week.")
  saved.alphRiddle = { ...saved.alphRiddle, taken: null }
  expect(await run($, 'unown read')).toContain("🗿 Professor Elm's riddle:")
  expect(saved.alphRiddle.taken).toBe(true)
  // Read with a name before it's taken on, it stays taken on as the reading counts
  saved.alphRiddle = { ...saved.alphRiddle, taken: null }
  expect(await run($, 'unown read abra')).toBe('Not quite. Tries left this week: 2.')
  expect(saved.alphRiddle).toMatchObject({ taken: true, tries: 1 })
})

test("Elm's tab closed with his riddle still in it, as an app restart leaves it, comes back with 🗿 in the pane's corner", { timeoutMs: 60000 }, async ($, on) => {
  const taken = { week: weekOf(dayKey(NOON)), mon: 'onix', letter: 'i', ask: 0, taken: true, rang: null, tries: 0, solved: false, closed: false }
  const { band: wide, clock, opened } = await weekBegun($, on, { paneButtons: true, alphRiddle: taken }, 110)
  expect(opened).not.toContain('elm')
  expect(JSON.stringify(await wide.drawn())).toContain('open-elm')
  await wide.press({ key: 'open-elm', in: 'corner-elm' })
  await clock.advance(100)
  expect(opened).toContain('elm')
  expect(JSON.stringify(await wide.drawn())).not.toContain('open-elm')
})

test('a button in his tab leaves a call of his ringing be', { timeoutMs: 60000 }, async ($, on) => {
  const solved = { week: weekOf(dayKey(NOON)), mon: 'onix', letter: 'i', ask: 0, taken: true, rang: null, tries: 0, solved: true, closed: false }
  const { band, saved } = await weekBegun($, on, { alphRiddle: solved })
  expect(textOf(await band.drawn())).toContain('Ring ring!')
  const view = await mount($, 'elm', 'Ruins of Alph')
  await view.press({ key: 'elm-riddle-close', in: 'elm-riddle-close' })
  expect(saved.alphRiddle.closed).toBe(true)
  expect(textOf(await band.drawn())).toContain('Ring ring!')
})

test("Elm's call let ring rings again the next day, not the same one", { timeoutMs: 60000 }, async ($, on) => {
  const { saved, toasts, clock } = await weekBegun($, on)
  for (let minute = 0; minute < 4; minute++) await clock.advance(60000)
  await $.turn.complete(ANSWERED)
  await clock.advance(100)
  expect(toasts.filter((toast) => toast === '📞 Professor Elm is calling!').length).toBe(1)
  saved.alphRiddle = { ...saved.alphRiddle, rang: '1969-12-31' }
  await $.turn.complete(ANSWERED)
  await clock.advance(100)
  expect(toasts.filter((toast) => toast === '📞 Professor Elm is calling!').length).toBe(2)
})

test("off the desktop Elm's call comes as a toast, telling how to read his riddle, once a week", { timeoutMs: 60000 }, async ($, on) => {
  const toasts = toastsOf(on)
  on('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = { ...IN_JOHTO }
  await terminalStart($, on, saved, NOON)
  await $.turn.complete(ANSWERED)
  const elmToasts = () => toasts.filter((toast) => toast.startsWith('📞 Professor Elm: ') && toast.endsWith('Type /pokemon unown read to help him.')).length
  expect(elmToasts()).toBe(1)
  expect(typeof saved.alphRiddle.rang).toBe('string')
  expect(saved.alphRiddle.told).toBe(true)
  saved.alphRiddle = { ...saved.alphRiddle, rang: '1969-12-31' }
  await $.turn.complete(ANSWERED)
  expect(elmToasts()).toBe(1)
  expect(await run($, 'unown read')).toContain("🗿 Professor Elm's riddle:")
})

test("a panel's puzzle rings once the riddle's call is answered, is slid whole in his tab, and its letter picked brings his thanks", { timeoutMs: 60000 }, async ($, on) => {
  const { saved, band, clock } = await weekBegun($, on)
  expect(saved.alphPuzzle).toMatchObject({ panel: 'kabuto', taken: null, moves: 0, solved: false, picked: null })
  await answered(band, 'elm-riddle-pass')
  await $.turn.complete(ANSWERED)
  await clock.advance(100)
  await band.press({ key: 'call-answer', in: 'call' })
  expect(textOf(await band.drawn())).toContain('5 minutes')
  await band.press({ key: 'elm-puzzle-take', in: 'call' })
  await clock.advance(100)
  expect(saved.alphPuzzle.taken).toBe(true)
  // The tiles nearly whole as the tab first draws, so the click lands on tile 8 and not on a gap
  // the shuffle left there
  saved.alphPuzzle = { ...saved.alphPuzzle, tiles: [1, 2, 3, 4, 5, 6, 7, 0, 8] }
  // The picture whole beside the tiles as wide as their grid on a wide pane, under them at about half their size on a narrow one
  const whole = (tree) => propsOf(nodesOf(tree).find((n) => n.type === 'Svg' && propsOf(n).alt === 'Kabuto')).width
  const wide = await mount($, 'elm', 'Ruins of Alph', 120)
  expect(whole(await wide.drawn())).toBe(255)
  await wide.unmount()
  const view = await mount($, 'elm', 'Ruins of Alph')
  expect(textOf(await view.drawn())).toContain('The Kabuto panel')
  expect(whole(await view.drawn())).toBe(90)
  expect(JSON.stringify(await view.drawn())).toContain('"elm-tile-pick-8"')
  await clickSpot(view, 'elm-tile-pick-8')
  await clock.advance(100)
  expect(saved.alphPuzzle).toMatchObject({ solved: true, moves: 1 })
  expect(textOf(await view.drawn())).toContain('Whole again! Moves: 1.')
  await view.press({ key: 'elm-letter-b', in: 'elm-letters' })
  expect(saved.alphPuzzle.picked).toBe('b')
  expect(await run($, 'wild')).toBe('A wild Unown is already here.')
  await clock.advance(100)
  expect(textOf(await view.drawn())).toContain('The Kabuto panel is whole again, thanks to you! It called a wild Unown B out to you.')
  await view.press({ key: 'elm-puzzle-close', in: 'elm-puzzle-close' })
  expect(saved.alphPuzzle.closed).toBe(true)
})

test('the strange signal comes while you work once due, lasts a quarter of an hour under the scene, and tuned in brings a wild Unown', async ($, on) => {
  on('turn.start', ($, e) => ({ turnId: e.turnId }))
  const { saved, clock, toasts } = await startedWith($, on, { ...IN_JOHTO, alphSignal: { at: 0, on: null } })
  const band = await mount($, 'pokemon', 'Pokémon')
  await $.turn.start({ text: 'hi', turnId: 't' })
  await clock.advance(61000)
  expect(toasts).toContain('📻 A strange signal crackles on the radio... Tune in within 15 minutes: 📻 under the scene, or /pokemon radio.')
  expect(Number.isFinite(saved.alphSignal.on)).toBe(true)
  expect(JSON.stringify(await band.drawn())).toContain('radio-tune')
  await band.press({ key: 'radio-tune', in: 'radio' })
  expect(toasts.some((toast) => /^📻 The signal clears into a strange call: a wild Unown [B-K] is on its way\.$/.test(toast))).toBe(true)
  expect(saved.alphSignal.on).toBeNull()
  expect(saved.alphSignal.at > 6 * 24 * HOUR_MS).toBe(true)
  expect(await run($, 'radio')).toBe('Only static on the radio now.')
})

const ALL_LETTERS = { caught: Object.fromEntries(LETTERS.map((letter, i) => [letter, i + 1])), shown: 'a', fullAt: 26 }
test('with the 26 in, the signal brings the !, then the ?', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.start', ($, e) => ({ turnId: e.turnId }))
  const { saved, clock, toasts } = await startedWith($, on, { ...IN_JOHTO, unown: ALL_LETTERS, alphSignal: { at: 0, on: null } })
  await mount($, 'pokemon', 'Pokémon')
  await $.turn.start({ text: 'hi', turnId: 't' })
  await clock.advance(61000)
  expect(Number.isFinite(saved.alphSignal.on)).toBe(true)
  expect(await run($, 'radio')).toBe('📻 The signal clears into a strange call: a wild Unown ! is on its way.')
})

test('with the 26 and the ! in, the signal brings the ?', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.start', ($, e) => ({ turnId: e.turnId }))
  const { saved, clock } = await startedWith($, on, { ...IN_JOHTO, unown: { ...ALL_LETTERS, caught: { ...ALL_LETTERS.caught, '!': 27 } }, alphSignal: { at: 0, on: null } })
  await mount($, 'pokemon', 'Pokémon')
  await $.turn.start({ text: 'hi', turnId: 't' })
  await clock.advance(61000)
  expect(Number.isFinite(saved.alphSignal.on)).toBe(true)
  expect(await run($, 'radio')).toBe('📻 The signal clears into a strange call: a wild Unown ? is on its way.')
})

test('with all 28 in, a signal due airs now and then, bringing a shiny Unown, and otherwise waits a week', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.start', ($, e) => ({ turnId: e.turnId }))
  const whole = { ...ALL_LETTERS, caught: { ...ALL_LETTERS.caught, '!': 27, '?': 28 } }
  const airs = Array.from({ length: 60 }, (_, at) => at).filter(shinySignalAirs)
  const silent = Array.from({ length: 60 }, (_, at) => at).find((at) => !shinySignalAirs(at))
  expect(airs.length).toBeGreaterThan(5)
  expect(airs.length).toBeLessThan(30)
  const { saved, clock, toasts } = await startedWith($, on, { ...IN_JOHTO, unown: whole, alphSignal: { at: silent, on: null } })
  await mount($, 'pokemon', 'Pokémon')
  await $.turn.start({ text: 'hi', turnId: 't' })
  await clock.advance(61000)
  expect(saved.alphSignal.on).toBeNull()
  expect(saved.alphSignal.at > 6 * 24 * HOUR_MS).toBe(true)
  expect(saved.alphSignal.silent).toBe(1)
  saved.alphSignal = { at: airs[0], on: null }
  saved.alphSignalClaim = null
  await clock.advance(61000)
  expect(Number.isFinite(saved.alphSignal.on)).toBe(true)
  expect(toasts.some((toast) => toast.startsWith('📻 A strange signal crackles on the radio, and something glitters in it... Tune in within 15 minutes'))).toBe(true)
  expect(await run($, 'radio')).toMatch(/^📻 The signal clears into a strange call, and something glitters in it: a shiny wild Unown [A-Z!?] is on its way\.$/)
})

test('with all 28 in, a signal silent six weeks running airs the next for sure, and one missed always does', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.start', ($, e) => ({ turnId: e.turnId }))
  const whole = { ...ALL_LETTERS, caught: { ...ALL_LETTERS.caught, '!': 27, '?': 28 } }
  const silent = Array.from({ length: 60 }, (_, at) => at).find((at) => !shinySignalAirs(at))
  expect([SILENT_WEEKS_MOST - 1, SILENT_WEEKS_MOST].map((weeks) => shinySignalDue({ at: silent, silent: weeks }))).toEqual([false, true])
  expect(shinySignalDue({ at: silent, missed: true })).toBe(true)
  const { saved, clock } = await startedWith($, on, { ...IN_JOHTO, unown: whole, alphSignal: { at: silent, on: null, silent: SILENT_WEEKS_MOST } })
  await mount($, 'pokemon', 'Pokémon')
  await $.turn.start({ text: 'hi', turnId: 't' })
  await clock.advance(61000)
  expect(Number.isFinite(saved.alphSignal.on)).toBe(true)
})

test('with all 28 in, a shiny Unown already on its way is never the one the signal brings', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.start', ($, e) => ({ turnId: e.turnId }))
  const caught = Object.fromEntries(GLYPHS.map((glyph, i) => [glyph, i + 1]))
  const shiny = Object.fromEntries(GLYPHS.filter((glyph) => glyph !== 'k' && glyph !== 'q').map((glyph) => [glyph, 40]))
  const { saved, clock } = await startedWith($, on, { ...IN_JOHTO, unown: { caught, shown: 'a', fullAt: 26, shiny }, alphSignal: { at: 0, on: null, missed: true }, alphDue: ['k✨'] })
  await mount($, 'pokemon', 'Pokémon')
  // A wild mon on the scene keeps the K waiting
  await run($, 'wild pidgey')
  await $.turn.start({ text: 'hi', turnId: 't' })
  await clock.advance(61000)
  expect(Number.isFinite(saved.alphSignal.on)).toBe(true)
  expect(await run($, 'radio')).toBe('📻 The signal clears into a strange call, and something glitters in it: a shiny wild Unown Q is on its way.')
  expect(saved.alphDue).toEqual(['k✨', 'q✨'])
})

test('a debug signal gone by untuned leaves the real one as it was, never counted missed', { timeoutMs: 120000 }, async ($, on) => {
  const due = 120 * HOUR_MS
  const { saved, clock } = await startedWith($, on, { ...IN_JOHTO, alphSignal: { at: due, on: 0, debug: true } })
  await mount($, 'pokemon', 'Pokémon')
  for (let minute = 0; minute < 17; minute++) await clock.advance(60000)
  expect(saved.alphSignal).toEqual({ at: due, on: null, debug: false })
})

test('a signal missed fades after its quarter of an hour and comes back once in a day or two, then a week on', { timeoutMs: 120000 }, async ($, on) => {
  on('turn.start', ($, e) => ({ turnId: e.turnId }))
  const { saved, clock } = await startedWith($, on, { ...IN_JOHTO, alphSignal: { at: 0, on: null } })
  await mount($, 'pokemon', 'Pokémon')
  await $.turn.start({ text: 'hi', turnId: 't' })
  await clock.advance(61000)
  const began = saved.alphSignal.on
  expect(Number.isFinite(began)).toBe(true)
  for (let minute = 0; minute < 16; minute++) await clock.advance(60000)
  expect(saved.alphSignal.on).toBeNull()
  expect(saved.alphSignal.at >= began + 24 * HOUR_MS).toBe(true)
  expect(saved.alphSignal.at <= began + 50 * HOUR_MS).toBe(true)
  expect(saved.alphSignal.missed).toBe(true)
  // Missed a second time, it waits a week
  saved.alphSignal = { ...saved.alphSignal, at: 1 }
  await clock.advance(60000)
  const again = saved.alphSignal.on
  expect(Number.isFinite(again)).toBe(true)
  for (let minute = 0; minute < 16; minute++) await clock.advance(60000)
  expect(saved.alphSignal.at >= again + 6 * 24 * HOUR_MS).toBe(true)
  expect(saved.alphSignal.missed).toBe(false)
})

test('the strange signal waits for Focus mode to end, so it is never missed in it', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.start', ($, e) => ({ turnId: e.turnId }))
  const { saved, clock } = await startedWith($, on, { ...IN_JOHTO, alphSignal: { at: 0, on: null } })
  await mount($, 'pokemon', 'Pokémon')
  await run($, 'focus 30')
  await $.turn.start({ text: 'hi', turnId: 't' })
  await clock.advance(61000)
  expect(saved.alphSignal.on).toBeNull()
  await run($, 'focus off')
  await clock.advance(61000)
  expect(Number.isFinite(saved.alphSignal.on)).toBe(true)
})

test("Cozy mode keeps Elm's line shut, debug tries too", async ($, on) => {
  const { saved } = await weekBegun($, on, { mode: 'cozy' })
  expect(saved.alphRiddle).toBeUndefined()
  expect(await run($, 'alph riddle')).toBe("Cozy mode sets Professor Elm's line aside.")
})

test('debug rings Elm with his riddle and puzzle, and brings the signal, before Johto too, and only while debug is on', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, opened, toasts, clock } = await startedWith($, on, { ...IN_JOHTO, johto: undefined, unown: undefined }, {}, { now: NOON })
  const band = await mount($, 'pokemon', 'Pokémon')
  expect(await run($, 'alph riddle')).toBe('Professor Elm is calling on the phone.')
  expect(opened).not.toContain('elm')
  await clock.advance(100)
  await answered(band, 'elm-riddle-take')
  expect(opened).toContain('elm')
  expect(await run($, 'alph puzzle')).toBe('Professor Elm is calling on the phone.')
  expect(await run($, 'alph signal')).toBe('The strange signal is on for 15 minutes.')
  expect(toasts.some((toast) => toast.startsWith('📻 A strange signal'))).toBe(true)
  saved.debug = false
  expect(await run($, 'alph riddle')).not.toBe('Professor Elm is calling on the phone.')
})

test("debug's call held by a wild mon on the scene says so, and rings at a turn's end once it's gone", { timeoutMs: 60000 }, async ($, on) => {
  const { toasts, clock } = await startedWith($, on, IN_JOHTO, {}, { now: NOON })
  await mount($, 'pokemon', 'Pokémon')
  await run($, 'wild pidgey')
  await clock.advance(10000)
  expect(await run($, 'alph puzzle')).toBe('Professor Elm calls at the end of a turn once the wild Pokémon on the scene is gone.')
  await run($, 'run')
  await clock.advance(10000)
  await $.turn.complete(ANSWERED)
  await clock.advance(100)
  expect(toasts).toContain('📞 Professor Elm is calling!')
})

test('a puzzle saved before the spiral panel woke with Omastar still calls its letters', () => {
  const before = S.unown
  S.unown = { caught: { l: 1 }, shown: 'l', fullAt: null }
  try {
    expect(panelWanted({ panel: 'omanyte' })).toEqual(['m', 'n', 'o', 'p', 'q', 'r'])
  } finally {
    S.unown = before
  }
})

test("off the desktop the Ruins' tab points to Elm's riddle while it waits", { timeoutMs: 60000 }, async ($, on) => {
  const { band, clock } = await weekBegun($, on)
  await answered(band, 'elm-riddle-take')
  await clock.advance(100)
  const tab = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'terminal', component: 'Pane', requestId: 'elm', props: { title: 'Ruins of Alph', isFocused: false, bodyColumns: 60, placement: 'dock', scroll: { offset: 0, bodyRows: 60 }, view: {} } })
  expect(textOf(await tab.drawn())).toContain("Professor Elm's riddle waits: /pokemon unown read shows it.")
})
