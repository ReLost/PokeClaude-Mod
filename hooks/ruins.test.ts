import { test, expect } from '../tests/kit.ts'
import { nodesOf, propsOf, run } from '../tests/helpers.ts'
import { mount, startedWith, textOf } from '../tests/desktop.ts'
import { floatingLetters, wordCaught, wordLetters, wordReadable, WORDS, wordSoFar, wordsOf } from './ruins.js'
import { LETTERS } from './unown.js'

// The Ruins of Alph in Professor Elm's tab: their scene from the first letter caught, the chambers'
// walls, and the words read once, each with its niche's reward

const reportOf = (letters: string) => ({ caught: Object.fromEntries([...letters].map((letter, i) => [letter, i + 1])), shown: letters[0] ?? null, fullAt: null })
const CAUGHT = { seen: 1, caught: 1 }
const word = (mon: string) => WORDS.find((entry) => entry.mon === mon)
// The tabs drawn again from now, by id, 'main' for the pane and the band
function tabsDrawn(on) {
  const drawn: string[] = []
  on('state.set', ($, e, next) => {
    if (e.key === 'tab') drawn.push(e.id)
    return next(e)
  })
  return drawn
}
// A spot of the scene clicked, as the pointer does it
async function clickScene(tab, press: string) {
  const doors = nodesOf(await tab.drawn()).find((n) => n.type === 'Client' && propsOf(n).props?.spots)
  const key = doors.key ?? propsOf(doors).key
  const spot = propsOf(doors).props.spots.find((s) => s.press === press)
  await tab.resize({ columns: 40, rows: 6, in: key })
  const at = { x: Math.floor(((spot.left + spot.right) / 2) * 40), y: Math.floor(((spot.top + spot.bottom) / 2) * 6) }
  await tab.pointer({ type: 'down', ...at, button: 'left', in: key })
  await tab.pointer({ type: 'up', ...at, button: 'left', in: key })
}
// The label of the Report's fold under the Ruins
const foldOf = (tree: any) => propsOf(nodesOf(tree).find((n) => n.type === 'Client' && propsOf(n).props?.buttons?.[0]?.key === 'ruins-report-fold')).props.buttons[0].label

test("a chamber's word reads once its panel is awake and every letter of it is caught", () => {
  expect(WORDS.map((entry) => entry.word)).toEqual(['escape', 'water', 'light', 'ho-oh'])
  expect(wordLetters('escape')).toEqual(['e', 's', 'c', 'a', 'p'])
  expect(wordLetters('ho-oh')).toEqual(['h', 'o'])
  const report = reportOf('escap')
  expect(wordReadable(word('kabuto'), ['kabuto'], report)).toBe(true)
  expect(wordReadable(word('kabuto'), [], report)).toBe(false)
  expect(wordReadable(word('kabuto'), ['kabuto'], reportOf('esca'))).toBe(false)
  // The spiral's chamber wakes with Omastar, not Omanyte
  expect(wordReadable(word('omastar'), ['omanyte'], reportOf('water'))).toBe(false)
  expect(wordReadable(word('omastar'), ['omastar'], reportOf('water'))).toBe(true)
  expect(wordSoFar('ho-oh', reportOf('o'))).toBe('· O - O ·')
  expect(wordCaught('escape', reportOf('ae'))).toEqual(['e', 'a'])
  expect(wordsOf({ escape: 5, water: 'no', nonsense: 3 })).toEqual({ escape: 5 })
  expect(wordsOf([1, 2])).toEqual({})
  // A time of 0, as no reading has, reads as none
  expect(wordsOf({ escape: 0, water: 5 })).toEqual({ water: 5 })
})

test('the letters floating over the Ruins are all those caught up to eight, another eight of them now and then', () => {
  expect(floatingLetters(reportOf('abc'), 0, 8)).toEqual(['a', 'b', 'c'])
  const every = reportOf(LETTERS.join(''))
  const now = floatingLetters(every, 0, 8)
  expect(now).toHaveLength(8)
  expect(floatingLetters(every, 60 * 1000, 8)).toEqual(now)
  const later = Array.from({ length: 6 }, (_, k) => floatingLetters(every, (k + 1) * 10 * 60 * 1000, 8).join(''))
  expect(later.some((letters) => letters !== now.join(''))).toBe(true)
})

// Unown A caught, out of Johto, Kabuto's panel awake
const FIRST = { unown: { caught: { a: 1 }, shown: 'a', fullAt: null }, dex: { kabuto: CAUGHT, unown: CAUGHT }, trainerLevel: 10, showAll: false, mode: 'trainer' }

test("the Ruins' 🗿 shows from the first Unown letter, framed in gold till their tab shows, and opens them", { timeoutMs: 60000 }, async ($, on) => {
  const { saved, opened, clock } = await startedWith($, on, { ...FIRST, paneButtons: true, optionsSeen: [] })
  const view = await mount($, 'pokemon', 'Pokémon', 110)
  const ruins = async () => propsOf(nodesOf(await view.drawn()).find((n) => n.type === 'Client' && propsOf(n).key === 'corner-elm')).props.buttons[0]
  expect(await ruins()).toMatchObject({ key: 'open-elm', frame: 'warning' })
  await view.press({ key: 'open-elm', in: 'corner-elm' })
  expect(opened).toContain('elm')
  const tab = await mount($, 'elm', 'Ruins of Alph', 80)
  const drawn = await tab.drawn()
  expect(JSON.stringify(drawn)).toContain('The Ruins of Alph')
  expect(propsOf(nodesOf(drawn).find((n) => n.type === 'Client' && propsOf(n).props?.spots)).props.spots.map((s) => s.press)).toEqual(['ruins-door:kabuto', 'ruins-door:omastar', 'ruins-door:aerodactyl', 'ruins-door:hooh', 'ruins-door:inner'])
  expect(textOf(drawn)).toContain('Letters 1/26 · 🚪 Chambers awake 1/4 · 📜 Words read 0/4')
  expect(textOf(drawn)).not.toContain("Professor Elm's riddle")
  await clock.advance(100)
  expect(saved.optionsSeen).toContain('tab:ruins')
})

test('with no letter caught the Ruins stay shut and their 🗿 hidden', { timeoutMs: 60000 }, async ($, on) => {
  await startedWith($, on, { ...FIRST, unown: { caught: {}, shown: null, fullAt: null }, paneButtons: true })
  const view = await mount($, 'pokemon', 'Pokémon', 110)
  expect(JSON.stringify(await view.drawn())).not.toContain('open-elm')
  expect(textOf(await (await mount($, 'elm', 'Ruins of Alph', 80)).drawn())).toContain('The Ruins of Alph open with your first Unown letter caught.')
})

test("a chamber's door, or its button, shows its wall under the scene, and again hides it", { timeoutMs: 60000 }, async ($, on) => {
  const drawn = tabsDrawn(on)
  const { clock } = await startedWith($, on, { ...FIRST, unown: { caught: { a: 1, e: 2, c: 3 }, shown: 'a', fullAt: null } })
  const tab = await mount($, 'elm', 'Ruins of Alph', 80)
  const doors = nodesOf(await tab.drawn()).find((n) => n.type === 'Client' && propsOf(n).props?.spots)
  const key = doors.key ?? propsOf(doors).key
  const kabuto = propsOf(doors).props.spots[0]
  await tab.resize({ columns: 40, rows: 6, in: key })
  const at = { x: Math.floor(((kabuto.left + kabuto.right) / 2) * 40), y: Math.floor(((kabuto.top + kabuto.bottom) / 2) * 6) }
  await tab.pointer({ type: 'down', ...at, button: 'left', in: key })
  await tab.pointer({ type: 'up', ...at, button: 'left', in: key })
  await clock.advance(100)
  const wall = textOf(await tab.drawn())
  expect(wall).toContain('🗿 The Kabuto chamber')
  expect(wall).toContain('The wall reads: E · C A · E')
  expect(wall).toContain('Catch the letters still missing')
  // A door clicked draws the Ruins' tab alone, not every tab and the pane
  drawn.length = 0
  await tab.press({ key: 'ruins-door:kabuto', in: 'ruins-walls' })
  await clock.advance(100)
  expect(textOf(await tab.drawn())).not.toContain('🗿 The Kabuto chamber')
  expect(drawn).toContain('elm')
  expect(drawn).not.toContain('main')
  await tab.press({ key: 'ruins-door:aerodactyl', in: 'ruins-walls' })
  await clock.advance(100)
  const picked = await tab.drawn()
  expect(textOf(picked)).toContain('Sealed. Its panel wakes once you catch Aerodactyl.')
  // The chambers' buttons each in its frame, the one picked in gold
  const walls = propsOf(nodesOf(picked).find((n) => n.type === 'Client' && propsOf(n).props?.buttons?.some((b) => b.key === 'ruins-door:kabuto'))).props.buttons
  expect(walls.map((b) => [b.label, b.frame, b.variant ?? null])).toEqual([['Kabuto', 'inactive', null], ['Omastar', 'inactive', null], ['Aerodactyl', 'warning', 'primary'], ['Ho-Oh', 'inactive', null]])
})

test('the Unown Report lies folded under the Ruins, opens with a click, and a letter clicked in it goes on your Unown', { timeoutMs: 60000 }, async ($, on) => {
  const drawn = tabsDrawn(on)
  const { saved, clock } = await startedWith($, on, { ...FIRST, unown: { caught: { a: 1, e: 2, c: 3 }, shown: 'a', fullAt: null } })
  const tab = await mount($, 'elm', 'Ruins of Alph', 80)
  const folded = await tab.drawn()
  expect(foldOf(folded)).toBe('▸ 🗿 Unown Report: 3 of 26 letters')
  expect(textOf(folded)).not.toContain('Click a letter you caught')
  await tab.press({ key: 'ruins-report-fold', in: 'ruins-report-fold' })
  await clock.advance(100)
  const open = await tab.drawn()
  expect(foldOf(open)).toBe('▾ 🗿 Unown Report: 3 of 26 letters')
  expect(textOf(open)).toContain('Click a letter you caught, and your Unown shows it.')
  const row = nodesOf(open).find((n) => n.type === 'Client' && propsOf(n).props?.spots?.some((spot: any) => spot.press === 'ruins-unown-pick-e'))
  const key = row.key ?? propsOf(row).key
  const e = propsOf(row).props.spots.find((spot: any) => spot.press === 'ruins-unown-pick-e')
  await tab.resize({ columns: 40, rows: 6, in: key })
  const at = { x: Math.floor(((e.left + e.right) / 2) * 40), y: 3 }
  await tab.pointer({ type: 'down', ...at, button: 'left', in: key })
  await tab.pointer({ type: 'up', ...at, button: 'left', in: key })
  await clock.advance(100)
  expect(saved.unown.shown).toBe('e')
  // Folded again, it draws the Ruins' tab alone, not every tab and the pane
  drawn.length = 0
  await tab.press({ key: 'ruins-report-fold', in: 'ruins-report-fold' })
  await clock.advance(100)
  expect(textOf(await tab.drawn())).not.toContain('Click a letter you caught')
  expect(drawn).toContain('elm')
  expect(drawn).not.toContain('main')
})

test("a wall's word read whole gives its niche's item once, says so, and shows it read", { timeoutMs: 60000 }, async ($, on) => {
  const { saved, toasts, clock } = await startedWith($, on, { ...FIRST, unown: { caught: reportOf('escaplight').caught, shown: 'a', fullAt: null }, bag: {} })
  await clock.advance(61000)
  expect(Object.keys(saved.alphWords)).toEqual(['escape'])
  expect(saved.bag['Old Amber']).toBe(1)
  expect(saved.bag['Sun Stone']).toBeUndefined()
  expect(toasts.some((line) => line.includes('Old Amber in a niche of the Kabuto chamber at the Ruins of Alph'))).toBe(true)
  expect(saved.journal.some((entry) => entry.text?.includes('reads ESCAPE'))).toBe(true)
  await clock.advance(61000)
  expect(saved.bag['Old Amber']).toBe(1)
  const tab = await mount($, 'elm', 'Ruins of Alph', 80)
  await tab.press({ key: 'ruins-door:kabuto', in: 'ruins-walls' })
  await clock.advance(100)
  const wall = textOf(await tab.drawn())
  expect(wall).toContain('The wall reads: E S C A P E')
  expect(wall).toContain('A niche opened behind it, holding Old Amber.')
  expect(wall).toContain('Words read 1/4')
})

test('a word another session read is never read again here', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...FIRST, unown: { caught: reportOf('escap').caught, shown: 'a', fullAt: null }, bag: {}, alphWords: { escape: 5 } })
  await clock.advance(61000)
  expect(saved.alphWords).toEqual({ escape: 5 })
  expect(saved.bag['Old Amber']).toBeUndefined()
})

test('a word another session claimed is put back in the save, its niche never given again', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...FIRST, dex: { ...FIRST.dex, omastar: CAUGHT }, unown: { caught: reportOf('water').caught, shown: 'w', fullAt: null }, bag: {}, 'alphWordClaim:water': { value: 5, by: 'another' } })
  await clock.advance(61000)
  expect(saved.alphWords).toEqual({ water: 5 })
  expect(saved.bag['Water Stone']).toBeUndefined()
})

test('two words readable at once are both read, each niche given once', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...FIRST, dex: { ...FIRST.dex, aerodactyl: CAUGHT }, unown: { caught: reportOf('escaplight').caught, shown: 'a', fullAt: null }, bag: {} })
  await clock.advance(61000)
  expect(Object.keys(saved.alphWords).sort()).toEqual(['escape', 'light'])
  // Each claimed for good under its own key
  expect(Number.isFinite(saved['alphWordClaim:escape'].value)).toBe(true)
  expect(Number.isFinite(saved['alphWordClaim:light'].value)).toBe(true)
  await clock.advance(61000)
  expect([saved.bag['Old Amber'], saved.bag['Sun Stone']]).toEqual([1, 1])
})

test("a wall read before the Bag opens owes its find and says so itself", { timeoutMs: 60000 }, async ($, on) => {
  const { saved, toasts, clock } = await startedWith($, on, { ...FIRST, trainerLevel: 2, unown: { caught: reportOf('escap').caught, shown: 'a', fullAt: null } })
  await clock.advance(61000)
  expect(Object.keys(saved.alphWords)).toEqual(['escape'])
  expect(saved.itemsOwed).toEqual([{ item: 'Old Amber', from: 'in a niche of the Kabuto chamber at the Ruins of Alph' }])
  expect(toasts.filter((line) => line.includes('The wall of the Kabuto chamber at the Ruins of Alph reads ESCAPE'))).toHaveLength(1)
})

test("HO-OH read gives three Rare Candy and hangs Ho-Oh's carving in your room", { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...FIRST, dex: { ...FIRST.dex, hooh: CAUGHT }, unown: { caught: reportOf('aho').caught, shown: 'a', fullAt: null }, bag: {} })
  await clock.advance(61000)
  expect(saved.bag['Rare Candy']).toBe(3)
  expect(Number.isFinite(saved.alphWords['ho-oh'])).toBe(true)
  const room = await mount($, 'room', 'Your room', 80)
  const spots = propsOf(nodesOf(await room.drawn()).find((n) => n.type === 'Client' && propsOf(n).props?.spots)).props.spots
  const carving = spots.find((s) => s.press === 'room-thing:carving')
  expect(carving).toBeDefined()
  // Hung where the PC's monitor stands clear of it
  const overlaps = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
  expect(spots.filter((s) => s !== carving && overlaps(s, carving)).map((s) => s.press)).toEqual([])
})

test('Cozy mode sets the Ruins aside: no button, no wall read, and their tab says so', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, toasts, clock } = await startedWith($, on, { ...FIRST, mode: 'cozy', paneButtons: true, unown: { caught: reportOf('escap').caught, shown: 'a', fullAt: null }, bag: {} })
  const view = await mount($, 'pokemon', 'Pokémon', 110)
  expect(JSON.stringify(await view.drawn())).not.toContain('open-elm')
  await clock.advance(61000)
  expect(saved.alphWords).toBeUndefined()
  expect(saved.bag).toEqual({})
  expect(toasts.some((line) => line.includes('reads ESCAPE'))).toBe(false)
  const tab = await mount($, 'elm', 'Ruins of Alph', 80)
  expect(textOf(await tab.drawn())).toContain('The Ruins of Alph are set aside in Cozy mode')
})

// The Report with the 26 in, and more
const reportWith = (more: string) => ({ caught: { ...reportOf(LETTERS.join('')).caught, ...reportOf(more).caught }, shown: 'a', fullAt: 26 })
const doorButtons = async (tab) => nodesOf(await tab.drawn()).filter((n) => n.type === 'Client').flatMap((n) => propsOf(n).props?.buttons ?? []).filter((b) => b.key?.startsWith('ruins-door:'))
const wallButtons = async (tab) => (await doorButtons(tab)).map((b) => b.key)
const innerButton = async (tab) => (await doorButtons(tab)).find((b) => b.key === 'ruins-door:inner')
const innerRow = async (tab) => propsOf(nodesOf(await tab.drawn()).find((n) => n.type === 'Client' && propsOf(n).props?.buttons?.some((b) => b.key === 'ruins-door:inner'))).props.buttons.map((b) => b.text ?? b.key)

test("the inner chamber's slab stays sealed till the 26 are in, with no button of its own", { timeoutMs: 60000 }, async ($, on) => {
  const { clock } = await startedWith($, on, { ...FIRST, unown: reportOf('abc') })
  const tab = await mount($, 'elm', 'Ruins of Alph', 80)
  expect(await wallButtons(tab)).not.toContain('ruins-door:inner')
  await clickScene(tab, 'ruins-door:inner')
  await clock.advance(100)
  expect(textOf(await tab.drawn())).toContain("A stone slab set in the grass, Unown's eye carved in it. It won't budge.")
})

test('with the 26 in, the inner chamber opens, its niches lit as ! and ? are caught', { timeoutMs: 60000 }, async ($, on) => {
  const { clock } = await startedWith($, on, { ...FIRST, unown: reportWith('!') })
  const tab = await mount($, 'elm', 'Ruins of Alph', 80)
  expect(await innerButton(tab)).toMatchObject({ label: 'Inner chamber', frame: 'merged' })
  expect(await innerRow(tab)).toEqual(['✨ 🏆', 'ruins-door:inner', '🏆 ✨'])
  await tab.press({ key: 'ruins-door:inner', in: 'ruins-inner' })
  await clock.advance(100)
  const open = textOf(await tab.drawn())
  expect(open).toContain('🗿 The inner chamber')
  expect(open).toContain('The niches hold: ! ·')
  expect(open).toContain('Letters 27/28')
})

test('with ! and ? in, the stone falls from the relief, and the terminal tells the niches', { timeoutMs: 60000 }, async ($, on) => {
  const { clock } = await startedWith($, on, { ...FIRST, unown: reportWith('!?') })
  const tab = await mount($, 'elm', 'Ruins of Alph', 80)
  await tab.press({ key: 'ruins-door:inner', in: 'ruins-inner' })
  await clock.advance(100)
  expect(textOf(await tab.drawn())).toContain('The stone fell away from a relief')
  expect(await innerButton(tab)).toMatchObject({ frame: 'warning', variant: 'primary' })
  const words = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'terminal', component: 'Pane', requestId: 'elm', props: { title: 'Ruins of Alph', isFocused: false, bodyColumns: 60, placement: 'dock', scroll: { offset: 0, bodyRows: 60 }, view: {} } })
  expect(textOf(await words.drawn())).toContain('The inner chamber: ! ? ✓')
})

test('the inner chamber the preview opened closes with it, the Ruins as they are again', { timeoutMs: 60000 }, async ($, on) => {
  const { clock } = await startedWith($, on, { ...FIRST, debug: true })
  const tab = await mount($, 'elm', 'Ruins of Alph', 80)
  await run($, 'unown preview whole')
  await clock.advance(100)
  await tab.press({ key: 'ruins-door:inner', in: 'ruins-inner' })
  await clock.advance(100)
  expect(textOf(await tab.drawn())).toContain('The stone fell away from a relief')
  await run($, 'unown preview off')
  await clock.advance(100)
  const after = textOf(await tab.drawn())
  expect(after).toContain("Click a chamber's door, or its button, to see its wall.")
  expect(after).not.toContain("It won't budge")
})

test('off the desktop the Ruins come in words', { timeoutMs: 60000 }, async ($, on) => {
  await startedWith($, on, { ...FIRST, unown: { caught: reportOf('escap').caught, shown: 'a', fullAt: null }, alphWords: { escape: 5 } })
  const tab = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'terminal', component: 'Pane', requestId: 'elm', props: { title: 'Ruins of Alph', isFocused: false, bodyColumns: 60, placement: 'dock', scroll: { offset: 0, bodyRows: 60 }, view: {} } })
  const text = textOf(await tab.drawn())
  expect(text).toContain('The Kabuto chamber: ESCAPE ✓')
  expect(text).toContain('The Omastar chamber: sealed')
  expect(text).not.toContain('The inner chamber')
})
