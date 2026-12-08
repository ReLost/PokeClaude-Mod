import { test, expect } from '../tests/kit.ts'
import { clickSpot, inBattle, nodesOf, propsOf, run, startedWith, toastsOf } from '../tests/helpers.ts'
import { mount, startedWith as desktopStart, textOf } from '../tests/desktop.ts'
import { trainerXp } from './card.js'
import { eyesOf } from './eyes.js'
import { SPRITES } from './frames.js'
import { JOHTO_SPRITES } from './frames-johto.js'
import { UNOWN_SPRITES } from './frames-unown.js'
import { hasMasterBall } from './keyitems.js'
import { stillSvg } from './paint.js'
import { roomSpots } from './room-art.js'
import { roomDecor, roomShows } from './roomdecor.js'
import { labTrophies } from './labwork.js'
import { DEFAULT_LOOK } from './trainer-art.js'
import { listJohto, MONS } from './sprites.js'
import { S } from './state.js'
import { loadUnown, pickLetter } from './play/unown.js'
import { dexText, panelWords } from './texts.js'
import { loreOf } from './play/lore.js'
import { GLYPHS, isFull, isWhole, LETTERS, letterFor, lettersCaught, openLetters, PANELS, reportGlyphs, reportOf, SIGNS, withLetter } from './unown.js'
import { letterKey, letterSprite, wildDrawn } from './unown-art.js'
import { newWild } from './wild.js'
import { revealedDitto } from './events.js'
import { caughtKindsOf } from './terrain.js'

// Unown's letters: the panels at the Ruins of Alph, the Unown Report, the letter Unown shows, and
// the Report full

const caughtAll = (but: string[] = []) => Object.fromEntries(LETTERS.filter((letter) => !but.includes(letter)).map((letter, i) => [letter, i + 1]))
const CAUGHT = { seen: 1, caught: 1 }

// Work until the foe is worn out, as a Read a turn wears it
async function wearOut($, clock, toasts: string[], name: string) {
  for (let k = 0; k < 8 && !toasts.some((t) => t.startsWith('Wild ' + name + ' is worn out!')); k++) {
    await $.tool.call({ tool: 'Read', file_path: '/work/a.ts' })
    await clock.advance(9000)
  }
}
// A wild Unown worn out and caught: before any panel opens, an A
async function caughtUnown($, on, saved: Record<string, any>) {
  const { clock, toasts } = await inBattle($, on, saved, 'unown')
  await wearOut($, clock, toasts, 'Unown')
  await run($, 'catch')
  await clock.advance(70000)
  return { clock, toasts }
}
// The store, as a session reads and writes it, outside the engine
const storeOf = (saved: Record<string, any>) => ({ store: { get: async (key: string) => saved[key], set: async (key: string, value: unknown) => void (saved[key] = value) } })

test("the Ruins' panels open their letters as their mons are caught, A alone before any", () => {
  expect(openLetters([])).toEqual(['a'])
  expect(openLetters(['kabuto']).join('')).toBe('abcdefghijk')
  expect(openLetters(['omastar']).join('')).toBe('lmnopqr')
  // The spiral's panel wakes for Omastar alone, an Omanyte raised to it
  expect(openLetters(['omanyte'])).toEqual(['a'])
  expect(openLetters(['kabuto', 'omastar', 'aerodactyl', 'hooh']).join('')).toBe(LETTERS.join(''))
  const open = openLetters(['aerodactyl', 'hooh'])
  const met = new Set(Array.from({ length: 400 }, (_, seed) => letterFor(seed, open)))
  expect([...met].sort().join('')).toBe('stuvwxyz')
})

test('a wild Unown comes as a letter open, drawn by its own name, unlisted, with its eye', () => {
  S.caughtKinds = []
  expect(newWild({ mon: 'unown' }, 7).letter).toBe('a')
  expect(newWild({ mon: 'pidgey' }, 7).letter).toBeUndefined()
  S.caughtKinds = ['omastar']
  expect('lmnopqr').toContain(newWild({ mon: 'unown' }, 7).letter)
  S.caughtKinds = []
  expect(wildDrawn({ mon: 'unown', letter: 'q' })).toBe('unown_q')
  expect(wildDrawn({ mon: 'pidgey' })).toBe('pidgey')
  expect(SPRITES.unown_q).toBe(UNOWN_SPRITES.q)
  expect(MONS).not.toContain('unown_q')
})

test("every letter's eye box holds the whole of its eye, in both frames, so each one blinks and sleeps", () => {
  for (const letter of GLYPHS) {
    const key = letterKey(letter)
    const { palette, idle } = letterSprite(letter).variants.default
    const white = 'abcdefghijklmnopqrstuvwxyz'[palette.findIndex((hex) => hex.toLowerCase() === '#e8e8f8')]
    idle.forEach(({ rows }, frame) => {
      const [[x, y, w, h]] = eyesOf(key, 'default', 'idle', frame)
      const whites = rows.flatMap((row, py) => [...row].flatMap((c, px) => (c === white ? [[px, py]] : [])))
      // A letter's eye is a ring of 12, ! and ?'s the lower half of one, 7
      expect(whites.length).toBe(SIGNS.includes(letter) ? 7 : 12)
      expect(whites.every(([px, py]) => px >= x && px < x + w && py >= y && py < y + h)).toBe(true)
    })
  }
})

test('the Report keeps the first letter shown, each first catch, and the day the last came', () => {
  let report = reportOf(null)
  expect(report).toEqual({ caught: {}, shown: null, fullAt: null, shiny: {} })
  report = withLetter(report, 'q', 5)
  report = withLetter(report, 'a', 6)
  report = withLetter(report, 'q', 9)
  expect(report).toEqual({ caught: { q: 5, a: 6 }, shown: 'q', fullAt: null, shiny: {} })
  const full = withLetter(reportOf({ caught: caughtAll(['z']), shown: 'b' }), 'z', 50)
  expect([isFull(full), full.fullAt, lettersCaught(full)]).toEqual([true, 50, 26])
  expect(withLetter(full, 'a', 60).fullAt).toBe(50)
  // A save gone wrong keeps what it can: a letter it never caught isn't shown, one it caught is,
  // and a shiny only of one caught
  expect(reportOf({ caught: { q: 3, '#': 4, b: 'x' }, shown: 'z', fullAt: 'soon', shiny: { q: 3, z: 4, '#': 5 } })).toEqual({ caught: { q: 3 }, shown: 'q', fullAt: null, shiny: { q: 3 } })
})

test('! and ? join the Report once the 26 are in: whole with them, full and its Master Ball with the 26 alone', () => {
  const full = reportOf({ caught: caughtAll(), fullAt: 50 })
  expect([isFull(full), isWhole(full), reportGlyphs(full).length]).toEqual([true, false, 28])
  expect(reportGlyphs(reportOf({ caught: caughtAll(['z']) }))).toEqual(LETTERS)
  const whole = withLetter(withLetter(full, '!', 60), '?', 70, true)
  expect([isFull(whole), isWhole(whole), whole.fullAt, lettersCaught(whole), whole.shiny]).toEqual([true, true, 50, 28, { '?': 70 }])
  // A shiny caught of a letter held already is marked when it came
  expect(withLetter(whole, 'b', 80, true).shiny).toEqual({ '?': 70, b: 80 })
  expect(reportOf(whole)).toEqual(whole)
})

test('a new letter caught goes in the Report, told in place of the Box knowing Unown', async ($, on) => {
  const saved: Record<string, any> = { dex: { unown: CAUGHT }, unown: { caught: { q: 1 }, shown: 'q' }, stats: { haunter: { xp: 125, caught: true }, unown: { xp: 125, caught: true } } }
  const { toasts } = await caughtUnown($, on, saved)
  expect(toasts).toContain('Gotcha! Unown A was caught! A new letter for your Unown Report: 2 of 26.')
  expect(Object.keys(saved.unown.caught).sort()).toEqual(['a', 'q'])
  expect(saved.unown.shown).toBe('q')
  S.unown = reportOf(saved.unown)
  listJohto(['unown'])
  const johto = S.johto
  S.johto = { departed: '2026-11-01' }
  expect(dexText(saved.dex, 'unown', [])).toContain('Unown Report: 2 of 26 letters')
  expect(dexText(saved.dex, 'unown', [])).toContain('A · · · · · · · · · ·   · · · · · Q ·')
  S.johto = johto
  S.unown = reportOf(null)
})

test('a new letter is told as one after your Unown was released too', async ($, on) => {
  const saved: Record<string, any> = { dex: { unown: CAUGHT }, unown: { caught: { q: 1 }, shown: 'q' }, stats: { haunter: { xp: 125, caught: true } } }
  const { toasts } = await caughtUnown($, on, saved)
  expect(toasts).toContain('Gotcha! Unown A was caught! A new letter for your Unown Report: 2 of 26.')
})

test('a letter held already is told as the Box knowing Unown', async ($, on) => {
  const saved: Record<string, any> = { dex: { unown: CAUGHT }, unown: { caught: { a: 1 }, shown: 'a' }, stats: { haunter: { xp: 125, caught: true }, unown: { xp: 125, caught: true } } }
  const { toasts } = await caughtUnown($, on, saved)
  expect(toasts).toContain("Gotcha! Unown A was caught! Unown A is already in your box, so it's marked in your Pokédex.")
  expect(saved.unown.caught).toEqual({ a: 1 })
})

test('the first letter caught is shown, and Professor Elm tells of the Report', async ($, on) => {
  const saved: Record<string, any> = { dex: { unown: { seen: 1 } }, johto: { departed: '2026-11-01' } }
  const { toasts } = await caughtUnown($, on, saved)
  expect(toasts).toContain('Gotcha! Unown A was caught! It joined your box.')
  expect(saved.unown.caught.a).toBeGreaterThan(0)
  expect(saved.unown.shown).toBe('a')
  expect(saved.loreTold).toContain('unown')
})

test('a letter picked goes on your Unown, drawn anew with its eye, and one not caught never does', async () => {
  const saved: Record<string, any> = { unown: { caught: { a: 1, q: 2 }, shown: 'a' } }
  const engine = storeOf(saved)
  await loadUnown(engine)
  expect(SPRITES.unown).toBe(JOHTO_SPRITES.unown)
  const before = stillSvg('unown', 'default')
  expect((await pickLetter(engine, 'Q')).text).toBe('Your Unown shows the letter Q now.')
  expect(saved.unown.shown).toBe('q')
  expect(SPRITES.unown).toBe(UNOWN_SPRITES.q)
  expect(stillSvg('unown', 'default')).not.toBe(before)
  expect(eyesOf('unown', 'default', 'idle', 1)).toEqual(eyesOf(letterKey('q'), 'default', 'idle', 1))
  expect((await pickLetter(engine, 'z')).text).toBe("Unown Z isn't in your Unown Report yet.")
  expect((await pickLetter(engine, '7')).text).toBe('Unown come as the letters A to Z, ! and ?: /pokemon unown <letter> shows one you caught.')
  expect((await pickLetter(engine, '!')).text).toBe("Unown ! isn't in your Unown Report yet.")
  expect(saved.unown.shown).toBe('q')
  // A save showing no letter loads with Unown as A again
  await loadUnown(storeOf({}))
  expect(SPRITES.unown).toBe(JOHTO_SPRITES.unown)
})

test('/pokemon unown <letter> answers as the Report has it', async ($, on) => {
  const saved: Record<string, any> = { unown: { caught: { a: 1, q: 2 }, shown: 'a' } }
  await startedWith($, on, saved, 0)
  expect(await run($, 'unown q')).toBe('Your Unown shows the letter Q now.')
  expect(saved.unown.shown).toBe('q')
})

test('the last letter fills the Report: a Master Ball, 50 Trainer XP, a frame in your room, and a word from Professor Elm', async ($, on) => {
  const saved: Record<string, any> = { dex: { unown: CAUGHT }, unown: { caught: caughtAll(['a']), shown: 'b' }, stats: { haunter: { xp: 125, caught: true }, unown: { xp: 125, caught: true } } }
  const { toasts } = await caughtUnown($, on, saved)
  expect(saved.unown.fullAt).toBeGreaterThan(0)
  expect(saved.loreTold).toContain('unown-full')
  expect(toasts).toContain('🗿 Something stirred at the Ruins of Alph: a slab slid aside, and steps go down to an inner chamber with two empty niches.')
  expect(await run($, 'bag')).toContain('Master Ball')
  expect(trainerXp({ unown: saved.unown }) - trainerXp({})).toBe(50)
  expect(trainerXp({ unown: { caught: caughtAll(['a']) } }) - trainerXp({})).toBe(0)
  S.unown = reportOf(saved.unown)
  expect(hasMasterBall()).toBe(true)
  const decor = roomShows(roomDecor({ dex: {}, champion: false, bestRun: 0, trainerLevel: 9, toured: 0, visited: [], garden: false, towerBest: 0 }), {})
  const room = (report: boolean) => ({ frame: 0, sky: 'day', decor, books: [], trophies: { ...labTrophies({ gyms: {}, champion: false, dex: {}, researched: 0 }), report }, trainer: { look: DEFAULT_LOOK, at: 'tv' }, mon: { name: 'pikachu', variant: 'default', at: 'rug', asleep: false }, resting: [], items: [] })
  expect([true, false].map((report) => roomSpots(room(report)).some((spot) => spot.thing === 'report'))).toEqual([true, false])
  S.unown = reportOf(null)
})

test('once the 26 are in, about one Unown met in 20 comes as ! or ?, and never before', () => {
  const met = (report) => Array.from({ length: 2000 }, (_, seed) => letterFor(seed, LETTERS, report))
  const signs = met(reportOf({ caught: caughtAll() })).filter((letter) => SIGNS.includes(letter))
  expect(signs.length).toBeGreaterThan(50)
  expect(signs.length).toBeLessThan(160)
  expect([...new Set(signs)].sort()).toEqual(['!', '?'])
  expect(met(reportOf({ caught: caughtAll(['z']) })).some((letter) => SIGNS.includes(letter))).toBe(false)
})

// A wild Unown of the letter given, worn out and caught
async function caughtAs($, on, saved: Record<string, any>, letter: string, shiny = '') {
  const { clock, toasts } = await inBattle($, on, saved, 'unown ' + letter + shiny)
  await wearOut($, clock, toasts, 'Unown')
  await run($, 'catch')
  await clock.advance(70000)
  return { clock, toasts }
}
const STATS = { haunter: { xp: 125, caught: true }, unown: { xp: 125, caught: true } }

test('the last of the 28 brings a Journal line, Professor Elm\'s call of Hoenn, and a spot in your room for the postcard', async ($, on) => {
  const saved: Record<string, any> = { dex: { unown: CAUGHT }, johto: { departed: '2026-11-01' }, unown: { caught: { ...caughtAll(), '!': 30 }, shown: 'b', fullAt: 26 }, stats: STATS }
  const { toasts } = await caughtAs($, on, saved, '?')
  expect(toasts).toContain('Gotcha! Unown ? was caught! A new letter for your Unown Report: 28 of 28.')
  expect(saved.loreTold).toContain('hoenn')
  expect(saved.unown.fullAt).toBe(26)
  expect(JSON.stringify(saved.journal)).toContain('! and ? caught: all 28 in the Unown Report')
  const decor = roomShows(roomDecor({ dex: {}, champion: false, bestRun: 0, trainerLevel: 9, toured: 0, visited: [], garden: false, towerBest: 0 }), {})
  const room = (postcard: boolean) => ({ frame: 0, sky: 'day', decor, books: [], trophies: { ...labTrophies({ gyms: {}, champion: false, dex: {}, researched: 0 }), postcard }, trainer: { look: DEFAULT_LOOK, at: 'tv' }, mon: { name: 'pikachu', variant: 'default', at: 'rug', asleep: false }, resting: [], items: [] })
  expect([true, false].map((postcard) => roomSpots(room(postcard)).some((spot) => spot.thing === 'postcard'))).toEqual([true, false])
  S.unown = reportOf(null)
})

test('a shiny Unown of a letter held already is marked ✨ in the Report, told as the Box knowing Unown', async ($, on) => {
  const saved: Record<string, any> = { dex: { unown: CAUGHT }, unown: { caught: { a: 1, b: 2 }, shown: 'a' }, stats: STATS }
  const { toasts } = await caughtAs($, on, saved, 'b', ' shiny')
  expect(toasts).toContain("Gotcha! Unown B was caught! Unown B is already in your box, so it's marked in your Pokédex.")
  expect(saved.unown.caught).toEqual({ a: 1, b: 2 })
  expect(saved.unown.shiny.b).toBeGreaterThan(0)
  S.unown = reportOf(saved.unown)
  listJohto(['unown'])
  const johto = S.johto
  S.johto = { departed: '2026-11-01' }
  expect(dexText(saved.dex, 'unown', [])).toContain('A B✨ · ·')
  S.johto = johto
  S.unown = reportOf(null)
})

const SLAB_TOAST = '🗿 Something stirred at the Ruins of Alph: a slab slid aside, and steps go down to an inner chamber with two empty niches.'
test('in Cozy mode the 26th opens no chamber, the Ruins being set aside, and the slab is told as Cozy ends', async ($, on) => {
  const saved: Record<string, any> = { mode: 'cozy', dex: { unown: CAUGHT }, unown: { caught: caughtAll(['z']), shown: 'b' }, stats: STATS }
  const { clock, toasts } = await caughtAs($, on, saved, 'z')
  expect(saved.unown.fullAt).toBeGreaterThan(0)
  expect(toasts.some((toast) => toast.includes('inner chamber'))).toBe(false)
  expect(JSON.stringify(saved.journal)).not.toContain('A slab slid aside')
  await run($, 'mode free')
  await clock.advance(1000)
  expect(toasts.filter((toast) => toast === SLAB_TOAST)).toHaveLength(1)
  expect(JSON.stringify(saved.journal)).toContain('A slab slid aside')
  S.unown = reportOf(null)
})

test('in Cozy mode the 28th brings no call of Hoenn and its Journal line no chamber, the call coming as Cozy ends', async ($, on) => {
  const saved: Record<string, any> = { mode: 'cozy', dex: { unown: CAUGHT }, unown: { caught: { ...caughtAll(), '!': 30 }, shown: 'b', fullAt: 26 }, innerChamberTold: { value: true, by: 'other' }, stats: STATS }
  const { clock } = await caughtAs($, on, saved, '?')
  expect(saved.unown.caught['?']).toBeGreaterThan(0)
  expect(saved.loreTold ?? []).not.toContain('hoenn')
  expect(JSON.stringify(saved.journal)).toContain('! and ? caught: all 28 in the Unown Report"')
  await run($, 'mode free')
  await clock.advance(1000)
  expect(saved.loreTold).toContain('hoenn')
  S.unown = reportOf(null)
})

test('a Report full before the inner chamber was tells its slab once, as the save loads', async ($, on) => {
  const toasts = toastsOf(on)
  const saved: Record<string, any> = { dex: { unown: CAUGHT }, unown: { caught: caughtAll(), shown: 'a', fullAt: 1 } }
  const { clock } = await startedWith($, on, saved, 0)
  await clock.advance(1000)
  expect(toasts.filter((toast) => toast === SLAB_TOAST)).toHaveLength(1)
  expect(saved.innerChamberTold.value).toBe(true)
  expect(JSON.stringify(saved.journal)).toContain('A slab slid aside')
  S.unown = reportOf(null)
})

test('the inner chamber told already, by any session, is never told again', async ($, on) => {
  const toasts = toastsOf(on)
  const saved: Record<string, any> = { dex: { unown: CAUGHT }, unown: { caught: caughtAll(), shown: 'a', fullAt: 1 }, innerChamberTold: { value: true, by: 'other' } }
  const { clock } = await startedWith($, on, saved, 0)
  await clock.advance(1000)
  expect(toasts).not.toContain(SLAB_TOAST)
  S.unown = reportOf(null)
})

test('your own shiny Unown that ran away, caught back, marks no letter of the Report shiny', async ($, on) => {
  const saved: Record<string, any> = { dex: { unown: CAUGHT }, unown: { caught: { a: 1, b: 2 }, shown: 'b' }, stats: { haunter: STATS.haunter, unown: { xp: 125, parked: true, ranAway: { at: 0, variant: 'shiny' } } } }
  const { clock, toasts } = await inBattle($, on, saved, 'unown')
  await wearOut($, clock, toasts, 'Unown')
  const back = (toast: string) => toast.includes('came back to you')
  for (let k = 0; k < 16 && !toasts.some(back); k++) {
    await run($, 'catch')
    await clock.advance(5000)
  }
  expect(toasts.some(back)).toBe(true)
  expect(saved.unown.shiny ?? {}).toEqual({})
  S.unown = reportOf(null)
})

test("debug's wild Unown comes as ! or ? only once the 26 are in", async ($, on) => {
  await startedWith($, on, { debug: true, dex: { unown: CAUGHT }, unown: { caught: caughtAll(['z']), shown: 'a' } }, 0)
  expect(await run($, 'wild unown !')).toBe('Unown ! and ? come once all 26 letters are in your Unown Report.')
  S.unown = reportOf(null)
})

test('the postcard from Hoenn hangs in your room once all 28 are in, clear of the rest, and not in Cozy mode', async ($, on) => {
  const whole = { caught: { ...caughtAll(), '!': 30, '?': 31 }, shown: 'a', fullAt: 26 }
  await desktopStart($, on, { dex: { unown: CAUGHT }, unown: whole, innerChamberTold: { value: true, by: 'other' } })
  const room = await mount($, 'room', 'Your room', 80)
  const spots = propsOf(nodesOf(await room.drawn()).find((n) => n.type === 'Client' && propsOf(n).props?.spots)).props.spots
  const card = spots.find((s) => s.press === 'room-thing:postcard')
  expect(card).toBeDefined()
  const overlaps = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
  expect(spots.filter((s) => s !== card && overlaps(s, card)).map((s) => s.press)).toEqual([])
  S.unown = reportOf(null)
})

test('Cozy mode hangs no postcard from Hoenn', async ($, on) => {
  const whole = { caught: { ...caughtAll(), '!': 30, '?': 31 }, shown: 'a', fullAt: 26 }
  await desktopStart($, on, { mode: 'cozy', dex: { unown: CAUGHT }, unown: whole })
  const room = await mount($, 'room', 'Your room', 80)
  expect(JSON.stringify(await room.drawn())).not.toContain('room-thing:postcard')
  S.unown = reportOf(null)
})

test("the Report's 28 show seven a row, a shiny one in its colors and marked", async ($, on) => {
  const { clock } = await desktopStart($, on, { debug: true })
  await run($, 'unown preview whole')
  const view = await mount($, 'pokedex', 'Pokédex')
  await clock.advance(100)
  const tree = await view.drawn()
  expect(textOf(tree)).toContain('🗿 Unown Report: 28 of 28 letters ✓')
  const alts = nodesOf(tree).filter((n) => n.type === 'Svg' && /^Unown .$/.test(propsOf(n).alt ?? '')).map((n) => propsOf(n).alt)
  expect([alts.length, alts.at(-2), alts.at(-1)]).toEqual([28, 'Unown !', 'Unown ?'])
  expect(textOf(tree)).toContain('K ✨')
  // Seven a row: the Report's cells a seventh wide, its 26 a ninth before the 26 are in
  const wide = (drawn) => ['14%', '11%'].map((width) => nodesOf(drawn).filter((n) => propsOf(n).width === width).length)
  const [whole14, whole11] = wide(tree)
  await run($, 'unown preview')
  await clock.advance(100)
  const [full14, full11] = wide(await view.drawn())
  expect([whole14 - full14, full11 - whole11]).toEqual([28, 26])
  await run($, 'unown preview off')
})

test("a Master Ball holds Johto's legends too", async ($, on) => {
  const saved: Record<string, any> = { johto: { departed: '2026-11-01' }, unown: { caught: caughtAll(), shown: 'a', fullAt: 1 } }
  await inBattle($, on, saved, 'lugia')
  expect(await run($, 'catch')).toBe('You threw the Master Ball!')
})

test("the debug preview opens the Pokédex on Unown, as though it were clicked, before Johto too, its Report under the entry and in the reply, saving nothing, and only while debug is on", async ($, on) => {
  const { saved, clock, opened } = await desktopStart($, on, { debug: true, dexShow: 'unresearched' })
  await mount($, 'pokemon', 'Pokémon')
  const reply = await run($, 'unown preview')
  expect(reply).toContain('Unown Report: 12 of 26 letters')
  expect(reply).toContain('A preview, nothing saved: the Pokédex shows it. /pokemon unown preview off ends it.')
  expect(opened).toContain('pokedex')
  const view = await mount($, 'pokedex', 'Pokédex')
  await clock.advance(100)
  expect(textOf(await view.drawn())).toContain('🗿 Unown Report: 12 of 26 letters')
  expect(await run($, 'unown preview full')).toContain('Unown Report: 26 of 28 letters ✓\nA B C D E F G H I J K   L M N O P Q R   S T U V W   X Y Z   · ·')
  expect(await run($, 'unown preview whole')).toContain('Unown Report: 28 of 28 letters ✓\nA B C D E F G H I J K✨   L M N O P Q R   S T U V W   X Y Z   ! ?')
  expect(await run($, 'unown preview off')).toBe('The Unown Report preview is over.')
  await clock.advance(100)
  expect(textOf(await view.drawn())).not.toContain('Unown Report')
  expect(saved.unown).toBeUndefined()
  expect(saved.dexShow).toBe('unresearched')
  saved.debug = false
  expect(await run($, 'unown preview')).toBe('Unown come as the letters A to Z, ! and ?: /pokemon unown <letter> shows one you caught.')
})

test('a panel opening is told once the hunt for letters began', async ($, on) => {
  const saved: Record<string, any> = { unown: { caught: { a: 1 }, shown: 'a' } }
  const { clock, toasts } = await inBattle($, on, saved, 'kabuto')
  await wearOut($, clock, toasts, 'Kabuto')
  await run($, 'catch')
  await clock.advance(70000)
  expect(toasts).toContain('🗿 Something stirred at the Ruins of Alph: the Kabuto panel woke, and with it Unown A to K!')
})

test('in Cozy mode, where Ho-Oh never comes, its panel wakes once every other letter is caught', async ($, on) => {
  const others = LETTERS.filter((letter) => !'axyz'.includes(letter))
  const saved: Record<string, any> = { mode: 'cozy', dex: { unown: CAUGHT }, stats: { haunter: { xp: 125, caught: true }, unown: { xp: 125, caught: true } }, unown: { caught: Object.fromEntries(others.map((letter, i) => [letter, i + 1])), shown: 'b' } }
  const { toasts } = await caughtUnown($, on, saved)
  expect(Object.keys(saved.unown.caught)).toHaveLength(23)
  expect(toasts).toContain('🗿 Something stirred at the Ruins of Alph: the Ho-Oh panel woke, and with it Unown X to Z!')
})

test('the Ho-Oh panel waits for its legend out of Cozy mode, and tells Cozy mode the letters it waits for', () => {
  const [, , , hooh] = PANELS
  const kept = { cozy: S.cozy, unown: S.unown, kinds: S.caughtKinds }
  try {
    S.caughtKinds = ['kabuto', 'omastar', 'aerodactyl']
    S.unown = reportOf({ caught: caughtAll(['x', 'y', 'z']) })
    S.cozy = false
    expect(openLetters()).not.toContain('x')
    S.cozy = true
    expect(openLetters()).toContain('x')
    expect(panelWords(hooh)).toBe('✨ Ho-Oh panel awake: letters X to Z')
    S.unown = reportOf({ caught: caughtAll(['a', 'x', 'y', 'z']) })
    expect(openLetters()).not.toContain('x')
    expect(panelWords(hooh)).toBe('🌈 In Cozy mode this panel wakes once every other letter is caught.')
  } finally {
    S.cozy = kept.cozy
    S.unown = kept.unown
    S.caughtKinds = kept.kinds
  }
})

test("Ho-Oh caught counts for its panel, as Johto's kinds do, and a Ditto unmasked drops the letter it wore", () => {
  expect(caughtKindsOf({ hooh: CAUGHT, kabuto: CAUGHT, onix: { seen: 1 } })).toEqual(['kabuto', 'hooh'])
  expect(openLetters(caughtKindsOf({ hooh: CAUGHT }))).toEqual(['x', 'y', 'z'])
  const ditto = revealedDitto({ mon: 'unown', key: 'unown', variant: 'default', letter: 'q', ditto: true })
  expect(ditto).toMatchObject({ mon: 'ditto', ditto: false })
  expect('letter' in ditto).toBe(false)
  expect(wildDrawn(ditto)).toBe('ditto')
})

test("in Cozy mode Elm's word on the 26th letter keeps to the Master Ball, no room and no Ruins", () => {
  const kept = S.cozy
  try {
    S.cozy = false
    expect(loreOf('unown-full').says).toContain('look in your room')
    S.cozy = true
    expect(loreOf('unown-full').says).not.toContain('room')
    expect(loreOf('unown-full').says).not.toContain('Ruins')
    expect(loreOf('unown-full').says).toContain('Take this Master Ball!')
  } finally {
    S.cozy = kept
  }
})

test("the Report's panels are a riddle, plainer as you come closer, and awake once their mon is caught", () => {
  const kept = S.caughtKinds
  try {
    S.caughtKinds = []
    const [kabuto, omastar, aerodactyl, hooh] = PANELS
    expect(panelWords(kabuto)).toBe('🪨 A small Pokémon under a dome-shaped shell, as if from ancient seas.')
    expect(panelWords(kabuto, { bag: { 'Dome Fossil': 1 } })).toBe('🪨 That dome... just like your Dome Fossil! The Cinnabar Lab could bring it back to life.')
    expect(panelWords(aerodactyl, { bag: { 'Old Amber': 1 } })).toContain('just like your Old Amber')
    expect(panelWords(hooh)).toBe('🌈 A great bird in rainbow colors. Not Articuno, Zapdos, or Moltres... A legend of Johto, maybe?')
    expect(panelWords(hooh, { seen: ['hooh'] })).toBe("🌈 Why, it's the rainbow bird in your Pokédex: Ho-Oh!")
    expect(loreOf('unown').says).toContain('Only A has shown itself so far. Four panels on the walls of the Ruins')
    expect(loreOf('unown').says).toContain('Maybe something of them is left in the rocks?')
    expect(panelWords(omastar, { bag: { 'Helix Fossil': 1 } })).toBe('🌀 That spiral... just like your Helix Fossil! The Cinnabar Lab could bring it back to life, and in time it might grow into this one.')
    S.caughtKinds = ['omanyte']
    // Omanyte caught, the spiral's panel still waits for it raised to Omastar
    expect(panelWords(omastar)).toBe('🌀 Your Omanyte has that spiral shell, only smaller. Raised well, it might grow into the one carved here.')
    expect(panelWords(kabuto)).toBe('🪨 Another ancient Pokémon, like your Omanyte. Look for what is left of it.')
    S.caughtKinds = ['omanyte', 'omastar']
    expect(panelWords(omastar)).toBe('✨ Omastar panel awake: letters L to R')
    expect(loreOf('unown').says).not.toContain('Only A')
    expect(loreOf('unown').says).toContain('look just like the fossils from Mt. Moon')
    S.caughtKinds = ['omanyte', 'kabuto', 'aerodactyl']
    expect(loreOf('unown').says).not.toContain('woken three panels already!')
    S.caughtKinds = ['omanyte', 'omastar', 'kabuto', 'aerodactyl']
    expect(loreOf('unown').says).toContain('woken three panels already!')
  } finally {
    S.caughtKinds = kept
  }
})

test("the Pokédex shows the Report under Unown's entry, and a letter clicked goes on your Unown", async ($, on) => {
  const { saved, clock } = await desktopStart($, on, { dex: { unown: CAUGHT }, dexShow: 'caught', dexRegion: 'johto', johto: { departed: '2026-11-01' }, unown: { caught: { a: 1, q: 2 }, shown: 'a' } })
  const view = await mount($, 'pokedex', 'Pokédex')
  await clickSpot(view, 'dex-pick-unown')
  await clock.advance(100)
  const text = textOf(await view.drawn())
  expect(text).toContain('🗿 Unown Report: 2 of 26 letters')
  expect(text).toContain('🪨 A small Pokémon under a dome-shaped shell, as if from ancient seas.')
  expect(text).not.toContain('Kabuto')
  // The letters still to catch in their shade's own color
  expect(JSON.stringify(await view.drawn())).toContain('fill=\\"#4a4a5c\\"')
  await clickSpot(view, 'dex-unown-pick-q')
  await clock.advance(100)
  expect(saved.unown.shown).toBe('q')
})
