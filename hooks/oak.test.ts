import { test, expect } from '../tests/kit.ts'
import { cardHtml } from './card.js'
import { DEX } from './dex.js'
import { S } from './state.js'
import { builtInPresets, outfitsEarned } from './play/outfits.js'
import { oakNewsOf } from './play/guide.js'
import { TRAINER_LEVELS } from './trainerlevel.js'
import { choicesOpen, DEFAULT_LOOK, LOOK_PARTS, lookOf, OUTFITS, randomLook } from './trainer-art.js'
import { nodesOf, propsOf, run } from '../tests/helpers.ts'
import { clientIn, mount, startedWith, STATS, textOf } from '../tests/desktop.ts'

// The guidance after the welcome, for a save started with it
const TUTORIAL = { tutorial: true, guided: true, trainerLevel: 1, showAll: false }
const TRAINER_CHECK_MS = 31000

test('Professor Oak tells each Trainer level as it opens, under the scene, with a button to its tab', async ($, on) => {
  // A wild mon caught, Lv. 2 comes at the next count
  const { saved, clock, opened } = await startedWith($, on, { ...TUTORIAL, turnsTotal: 11, wildCaught: 0 })
  const view = await mount($, 'pokemon', 'Pokémon')
  expect(textOf(await view.drawn())).not.toContain('Professor Oak')
  await clock.advance(TRAINER_CHECK_MS)
  // A word for each tab the level opens, each with its own button
  expect(saved.oakNews).toEqual(['unlock:box', 'unlock:dex', 'unlock:party'])
  const shown = textOf(await view.drawn())
  expect(shown).toContain('Professor Oak')
  expect(shown).toContain('Trainer Lv. 2! Your Box is open')
  await view.press({ key: 'oak-show', in: 'oak' })
  expect(opened).toContain('box')
  expect(saved.oakNews).toEqual(['unlock:dex', 'unlock:party'])
  await clock.advance(100)
  expect(textOf(await view.drawn())).toContain('And your Pokédex is open')
  await view.press({ key: 'oak-show', in: 'oak' })
  expect(opened).toContain('pokedex')
  expect(saved.oakNews).toEqual(['unlock:party'])
  await clock.advance(100)
  expect(textOf(await view.drawn())).toContain('And your Party: up to five mons of your Box')
  await view.press({ key: 'oak-show', in: 'oak' })
  expect(opened).toContain('party')
  expect(saved.oakNews).toEqual([])
  expect(textOf(await view.drawn())).not.toContain('Professor Oak')
})

test("while Professor Oak has news he stands right under the scene, ahead of the Egg's row, where the band's 💬 leads", async ($, on) => {
  const egg = { mon: 'pidgey', key: 'pidgey', tier: 'common', variant: 'default', steps: 0, total: 300 }
  const { saved } = await startedWith($, on, { trainerLevel: 10, showAll: false, oakNews: ['lore:bug'], egg })
  const view = await mount($, 'pokemon', 'Pokémon')
  const order = async () => nodesOf(await view.drawn()).map((n) => n.key ?? propsOf(n).key).filter((k) => ['oak-row', 'egg-row'].includes(k))
  expect(await order()).toEqual(['oak-row', 'egg-row'])
  await view.press({ key: 'oak-ok', in: 'oak' })
  expect(saved.oakNews).toEqual([])
  expect(await order()).toEqual(['egg-row'])
})

test('in Cozy mode Professor Oak tells only what Cozy mode has', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...TUTORIAL, mode: 'cozy', trainerLevel: 2, turnsTotal: 56 })
  await clock.advance(TRAINER_CHECK_MS)
  expect(saved.trainerLevel).toBe(3)
  // Only the Ranch its Box opened, told in Cozy mode's own words, and the phone, which Cozy mode has
  expect(saved.oakNews).toEqual(['lore:ranchCozy', 'unlock:phone'])
})

test("a tab opened for the first time says what it's for, till its Got it", async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...TUTORIAL, trainerLevel: 2 })
  const box = await mount($, 'box', 'Box')
  expect(textOf(await box.drawn())).toContain('Your Box: every mon you caught, hatched, or raised.')
  await box.press({ key: 'intro-ok-box', in: 'intro-box' })
  await clock.advance(1000)
  expect(saved.tipsSeen).toContain('tab-box')
  expect(textOf(await box.drawn())).not.toContain('Your Box: every mon')
})

test("the Ranch says what it is the first time it opens, the Lab what it holds first, till their Got it", async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...TUTORIAL, mode: 'free', showAll: true, trainerLevel: 4 })
  const ranch = await mount($, 'ranch', 'Ranch')
  expect(textOf(await ranch.drawn())).toContain('The Ranch: mons of your box live on its meadow a few at a time, taking turns.')
  await ranch.press({ key: 'intro-ok-ranch', in: 'intro-ranch' })
  await clock.advance(1000)
  expect(saved.tipsSeen).toContain('tab-ranch')
  expect(textOf(await ranch.drawn())).not.toContain('The Ranch: mons of your box')
  const lab = await mount($, 'lab', "Professor Oak's Lab", 80)
  expect(textOf(await lab.drawn())).toContain("Professor Oak's Lab: an assignment a day, what to catch next,")
})

test('a save from before the welcome gets no first look at its tabs', async ($, on) => {
  await startedWith($, on, { trainerLevel: 2, showAll: false })
  const box = await mount($, 'box', 'Box')
  expect(textOf(await box.drawn())).not.toContain('Your Box: every mon')
})

test("a new trainer's Today strip tells the next level's unlocks, in Cozy mode too, till the Trainer Card takes over", async ($, on) => {
  const { clock } = await startedWith($, on, { ...TUTORIAL, turnsTotal: 10, wildCaught: 1, trainerLevel: 2 })
  const view = await mount($, 'pokemon', 'Pokémon')
  await clock.advance(TRAINER_CHECK_MS)
  expect(textOf(await view.drawn())).toContain('⭐ Lv. 3')
  expect(await run($, 'mode cozy')).toContain('Cozy')
  await clock.advance(1000)
  expect(textOf(await view.drawn())).toContain('⭐ Lv. 3')
})

test("while the first steps show at Lv. 1, the Today strip leaves out the first catch's goal, one of them already", async ($, on) => {
  const { clock } = await startedWith($, on, { ...TUTORIAL, turnsTotal: 10 })
  const view = await mount($, 'pokemon', 'Pokémon')
  await clock.advance(TRAINER_CHECK_MS)
  const drawn = textOf(await view.drawn())
  expect(drawn).toContain('Catch your first wild mon')
  expect(drawn).not.toContain('⭐ Lv. 2')
})

test('with the Trainer Card open the Today line leaves the next level to its Journey', async ($, on) => {
  const { clock } = await startedWith($, on, { ...TUTORIAL, trainerLevel: 3, turnsTotal: 30 })
  const view = await mount($, 'pokemon', 'Pokémon')
  await clock.advance(1000)
  expect(textOf(await view.drawn())).not.toContain('⭐ Lv. 4')
})

test("Cozy mode hears the welcome's tips too, its care tip saying the autos look after the mon", async ($, on) => {
  const { toasts } = await startedWith($, on, { mode: 'cozy', mon: null, stats: {} })
  await run($, 'choose bulbasaur')
  expect(toasts.some((t) => t.startsWith('💡 Bulbasaur is fed and petted for you, up to a berry and a pet short of full.'))).toBe(true)
})

test('a first buddy brings its tip', async ($, on) => {
  const { toasts, clock } = await startedWith($, on, { ...TUTORIAL, trainerLevel: 8, stats: { ...structuredClone(STATS), pikachu: { xp: 30 ** 3, caught: true, parked: true } } })
  await run($, 'buddy pikachu')
  await clock.advance(2000)
  expect(toasts.some((t) => t.startsWith('💡 A buddy walks in a row of its own'))).toBe(true)
})

test('with debug on, /pokemon guide shows Professor Oak and the tabs\' first looks in a save past them, till guide off', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { debug: true, trainerLevel: 10, showAll: false })
  const view = await mount($, 'pokemon', 'Pokémon')
  const box = await mount($, 'box', 'Box')
  expect(await run($, 'guide')).toBe('Professor Oak tells Trainer Lv. 2 under the scene, and each tab shows its first look, in this session. /pokemon guide <2-20> tells another level, /pokemon guide off ends it.')
  await clock.advance(1000)
  expect(textOf(await view.drawn())).toContain('Trainer Lv. 2! Your Box is open')
  expect(textOf(await box.drawn())).toContain('Your Box: every mon you caught')
  expect(await run($, 'guide 5')).toContain('Trainer Lv. 5')
  await clock.advance(1000)
  expect(textOf(await view.drawn())).toContain('Your Bag is open!')
  expect(await run($, 'guide 21')).toBe('Professor Oak tells Trainer Lv. 2 to 20, travel, key, call, rating, or queue.')
  expect(await run($, 'guide key')).toContain('a key item')
  await clock.advance(1000)
  expect(textOf(await view.drawn())).toContain("You got HM Flash at 10 species caught! Lights Rock Tunnel on the way to Erika's gym, and at caves brings more of their own mons.")
  expect(await run($, 'guide off')).toBe("Professor Oak and the tabs' first looks are put away.")
  await clock.advance(1000)
  expect(textOf(await view.drawn())).not.toContain('Professor Oak')
  expect(textOf(await box.drawn())).not.toContain('Your Box: every mon')
  // A try in this session writes nothing to the save
  expect(saved.oakNews).toBeUndefined()
  expect(saved.tipsSeen).toBeUndefined()
})

test('with debug off, guide is no command', async ($, on) => {
  const { saved } = await startedWith($, on, { trainerLevel: 10, showAll: false })
  expect(await run($, 'guide')).not.toContain('Professor Oak')
  expect(saved.oakNews).toBeUndefined()
})

test("a save the welcome started before the guide hears no tab's first look nor the guide's new tips", async ($, on) => {
  const { toasts, clock } = await startedWith($, on, { tutorial: true, trainerLevel: 8, showAll: false, stats: { ...structuredClone(STATS), pikachu: { xp: 30 ** 3, caught: true, parked: true } } })
  const box = await mount($, 'box', 'Box')
  expect(textOf(await box.drawn())).not.toContain('Your Box: every mon')
  await run($, 'buddy pikachu')
  await clock.advance(2000)
  expect(toasts.some((t) => t.startsWith('💡 '))).toBe(false)
})

test('Professor Oak tells a key item earned, his button opening the Bag', async ($, on) => {
  const { saved, opened, clock } = await startedWith($, on, { trainerLevel: 10, showAll: false, gyms: { brock: { at: 1 } }, keysTold: [] })
  const view = await mount($, 'pokemon', 'Pokémon')
  saved.gyms = { brock: { at: 1 }, misty: { at: 2 } }
  await clock.advance(15000)
  expect(saved.oakNews).toEqual(['key:Great Ball'])
  expect(textOf(await view.drawn())).toContain('You got the Great Ball with the second badge! Holds a mon half again as well as a Poké Ball.')
  await view.press({ key: 'oak-show', in: 'oak' })
  expect(opened).toContain('bag')
  expect(saved.oakNews).toEqual([])
})

test("Oak's news waits in a queue, Got it bringing the next: a badge, then the key item it brought", async ($, on) => {
  const { saved, clock } = await startedWith($, on, { trainerLevel: 10, showAll: false, gyms: { brock: { at: 1 }, misty: { at: 2 } }, keysTold: ['Great Ball'], oakNews: ['badge:misty', 'key:Great Ball'] })
  const view = await mount($, 'pokemon', 'Pokémon')
  await clock.advance(1000)
  expect(textOf(await view.drawn())).toContain('The Cascade Badge is yours, and with it TM11 Bubble Beam! The next gym opens once a mon of yours is strong enough and its way is open.')
  await view.press({ key: 'oak-ok', in: 'oak' })
  expect(saved.oakNews).toEqual(['key:Great Ball'])
  expect(textOf(await view.drawn())).toContain('You got the Great Ball with the second badge!')
  await view.press({ key: 'oak-ok', in: 'oak' })
  expect(saved.oakNews).toEqual([])
  expect(textOf(await view.drawn())).not.toContain('Professor Oak')
})

test("in Cozy mode, Oak's word of a Trainer level's looks sends to your trainer's look, the Card set aside there", async ($, on) => {
  const { clock } = await startedWith($, on, { debug: true, mode: 'cozy', trainerLevel: 13, showAll: false })
  const view = await mount($, 'pokemon', 'Pokémon')
  await run($, 'guide 11')
  await clock.advance(1000)
  const drawn = JSON.stringify(await view.drawn())
  expect(drawn).toContain('Trainer Lv. 11! New for you: 🎨 The Green card theme.')
  expect(drawn).toContain('🎨 Try it on')
  expect(drawn).not.toContain('Open the Trainer Card')
})

test("with more of Oak's news waiting, his row says how many, and Got all is done with them at once", async ($, on) => {
  const { saved, clock } = await startedWith($, on, { trainerLevel: 10, showAll: false, gyms: { brock: { at: 1 }, misty: { at: 2 } }, keysTold: ['Great Ball'], oakNews: ['badge:misty', 'key:Great Ball', 'lore:rain'] })
  const view = await mount($, 'pokemon', 'Pokémon')
  await clock.advance(1000)
  expect(textOf(await view.drawn())).toContain('2 more waiting')
  await view.press({ key: 'oak-ok', in: 'oak' })
  await clock.advance(100)
  expect(textOf(await view.drawn())).toContain('1 more waiting')
  await view.press({ key: 'oak-all', in: 'oak' })
  expect(saved.oakNews).toEqual([])
  await clock.advance(100)
  expect(textOf(await view.drawn())).not.toContain('Professor Oak')
})

test("Got all leaves a quiz's question waiting, as only you can answer it", async ($, on) => {
  const quiz = 'quiz:pikachu:eevee,pikachu,onix,abra,gengar'
  const { saved, clock } = await startedWith($, on, { trainerLevel: 10, showAll: false, gyms: { brock: { at: 1 }, misty: { at: 2 } }, oakNews: ['badge:misty', quiz, 'lore:rain'] })
  const view = await mount($, 'pokemon', 'Pokémon')
  await clock.advance(1000)
  await view.press({ key: 'oak-all', in: 'oak' })
  expect(saved.oakNews).toEqual([quiz])
})

test("with debug on, /pokemon guide queue shows three of Oak's news in turn, saving nothing", async ($, on) => {
  const { saved, clock } = await startedWith($, on, { debug: true, trainerLevel: 10, showAll: false })
  const view = await mount($, 'pokemon', 'Pokémon')
  expect(await run($, 'guide queue')).toMatch(/^Professor Oak tells three news in turn/)
  await clock.advance(1000)
  expect(textOf(await view.drawn())).toContain('The Cascade Badge is yours')
  await view.press({ key: 'oak-ok', in: 'oak' })
  expect(textOf(await view.drawn())).toContain('You got the Great Ball with the second badge!')
  await view.press({ key: 'oak-ok', in: 'oak' })
  expect(textOf(await view.drawn())).toContain('A reward from Mr. Fuji')
  await view.press({ key: 'oak-ok', in: 'oak' })
  expect(textOf(await view.drawn())).not.toContain('Professor Oak')
  expect(saved.oakNews).toBeUndefined()
})

test('Professor Oak tells what a special mon or a Bug is, and in Cozy mode only what Cozy mode has', async ($, on) => {
  const { clock } = await startedWith($, on, { trainerLevel: 10, showAll: false, oakNews: ['lore:special:abra', 'lore:bug'] })
  const view = await mount($, 'pokemon', 'Pokémon')
  await clock.advance(1000)
  expect(textOf(await view.drawn())).toContain('A wild Abra! It comes after Claude thinks a long while without a break.')
  await view.press({ key: 'oak-ok', in: 'oak' })
  expect(textOf(await view.drawn())).toContain("A Bug crawled out of a failed command! Each command that works hits it, and each one that fails heals it. Wear it out, then catch it. A Bug fixed always leaves an item in the Bag.")
})

// Haunter on show at Lv. 27, with a box of a Snorlax at Lv. 35 and a Pidgey at Lv. 31
const BUDDY_BOX = { ...STATS, snorlax: { xp: 35 ** 3, caught: true }, pidgey: { xp: 31 ** 3, caught: true } }

test("the welcome's Pikachu out by itself is no buddy picked: Professor Oak still offers the first one", async ($, on) => {
  const stats = { ...structuredClone(BUDDY_BOX), pikachu: { xp: 40 ** 3, caught: true, wilful: true } }
  const { saved, clock } = await startedWith($, on, { trainerLevel: 10, showAll: false, mode: 'trainer', buddies: ['pikachu'], stats })
  await mount($, 'pokemon', 'Pokémon')
  await clock.advance(TRAINER_CHECK_MS)
  expect(saved.oakNews).toEqual(['lore:buddy:snorlax'])
})

test("Professor Oak offers the box's highest level mon as the first buddy, his button making it one", async ($, on) => {
  const { saved, clock } = await startedWith($, on, { trainerLevel: 10, showAll: false, stats: structuredClone(BUDDY_BOX) })
  const view = await mount($, 'pokemon', 'Pokémon')
  await clock.advance(TRAINER_CHECK_MS)
  expect(saved.oakNews).toEqual(['lore:buddy:snorlax'])
  expect(saved.loreTold).toContain('buddyReady')
  expect(textOf(await view.drawn())).toContain('Snorlax is Lv. 35, strong enough to be your buddy! As a buddy it walks beside Haunter')
  await view.press({ key: 'oak-show', in: 'oak' })
  await clock.advance(1000)
  expect(saved.buddies).toEqual(['snorlax'])
})

test('no buddy is offered while only the mon on show is strong enough', async ($, on) => {
  // Only the mon on show is strong enough
  const alone = await startedWith($, on, { trainerLevel: 10, showAll: false, mon: 'snorlax', stats: { snorlax: { xp: 35 ** 3, caught: true } } })
  await alone.clock.advance(TRAINER_CHECK_MS)
  expect(alone.saved.oakNews ?? []).toEqual([])
})

test('Cozy mode keeps the buddy offer for later, told never there', async ($, on) => {
  const cozy = await startedWith($, on, { mode: 'cozy', trainerLevel: 10, showAll: false, stats: structuredClone(BUDDY_BOX) }, {}, { buttonsTip: true })
  await cozy.clock.advance(TRAINER_CHECK_MS)
  // The Ranch its Box opened aside, told in Cozy mode's own words
  const other = (list: unknown[] | undefined) => (list ?? []).filter((n) => !String(n).includes('ranchCozy'))
  expect([other(cozy.saved.oakNews), other(cozy.saved.loreTold)]).toEqual([[], []])
})

test('a buddy picked already hears no offer from Professor Oak', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { trainerLevel: 10, showAll: false, buddies: ['pidgey'], stats: structuredClone(BUDDY_BOX) })
  await clock.advance(TRAINER_CHECK_MS)
  expect(saved.oakNews ?? []).toEqual([])
})

test('a double press of Got it leaves the next news for its turn', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { trainerLevel: 10, showAll: false, oakNews: [2, 'lore:rain'] })
  const view = await mount($, 'pokemon', 'Pokémon')
  await clock.advance(1000)
  await view.drawn()
  await Promise.all([view.press({ key: 'oak-ok', in: 'oak' }), view.press({ key: 'oak-ok', in: 'oak' })])
  expect(saved.oakNews).toEqual(['lore:rain'])
})

test("a save at Lv. 5 or 6 when the Bag moved there hears of it from Professor Oak once, and one past them doesn't", async ($, on) => {
  const { saved, clock } = await startedWith($, on, { trainerLevel: 6, showAll: false })
  expect(saved.bagMoved).toBe(true)
  expect(saved.oakNews).toEqual(['moved'])
  const view = await mount($, 'pokemon', 'Pokémon')
  await clock.advance(1000)
  expect(textOf(await view.drawn())).toContain('The Journal now opens at Lv. 7.')
})

test("the Save section's folder button opens the backups' folder in Explorer, shown, on Windows", async ($, on) => {
  const { ran, clock } = await startedWith($, on, { settingsFolded: [] }, { OS: 'Windows_NT', USERPROFILE: 'C:\\Users\\trainer' })
  const settings = await mount($, 'settings', 'Settings', 80)
  await clock.advance(100)
  await settings.drawn()
  await settings.press({ key: 'backup-folder', in: 'backup-actions' })
  const shown = ran.find((argv) => argv[0] === 'powershell')
  expect(shown?.at(-1)).toContain("$p = 'C:\\Users\\trainer\\.claude\\pokeclaude-mod-backups'")
  expect(shown?.at(-1)).toContain('$_.Visible = $true')
})

test("with debug on the Settings tab times each pane's drawing for two minutes once Measure is pressed, and with it off says nothing of it", async ($, on) => {
  const { clock } = await startedWith($, on, { debug: true })
  const view = await mount($, 'pokemon', 'Pokémon')
  const settings = await mount($, 'settings', 'Settings', 80)
  const pokemonRow = /Pokémon\s+[\d.]+\/min  ·  mean [\d.]+ ms  ·  max \d+ ms  ·  ([\d.]+) KB/
  // Nothing is timed till the measure starts
  await view.drawn()
  await clock.advance(6000)
  let shown = textOf(await settings.drawn())
  expect(shown).toContain('Nothing is timed till you measure')
  expect(shown).not.toMatch(pokemonRow)
  await settings.press({ key: 'drawperf-start', in: 'drawperf' })
  await view.drawn()
  await clock.advance(1000)
  await view.drawn()
  await clock.advance(6000)
  shown = textOf(await settings.drawn())
  expect(shown).toContain('s left')
  expect(Number(shown.match(pokemonRow)?.[1])).toBeGreaterThan(1)
  // Two minutes on, the measure stops by itself and its numbers stay
  await clock.advance(2 * 60 * 1000)
  shown = textOf(await settings.drawn())
  expect(shown).toContain('over 120 s of measuring')
  expect(JSON.stringify(await settings.drawn())).toContain('drawperf-start')
  expect(shown).toMatch(pokemonRow)
  await run($, 'debug')
  await clock.advance(6000)
  expect(textOf(await settings.drawn())).not.toContain('DRAWING')
})

test('a save told of the Bag moving hears it no more', async ($, on) => {
  const { saved } = await startedWith($, on, { trainerLevel: 6, showAll: false, bagMoved: true })
  expect(saved.oakNews).toBeUndefined()
})

test("with the Bag still shut Oak's news of key items has no button to it", async ($, on) => {
  const { clock } = await startedWith($, on, { trainerLevel: 3, showAll: false, oakNews: ['key:Ultra Ball|HM Surf|Safari Pass'] })
  const view = await mount($, 'pokemon', 'Pokémon')
  await clock.advance(1000)
  expect(textOf(await view.drawn())).toContain('The Bag tells what each does once it opens.')
  let pressed = true
  try {
    await view.press({ key: 'oak-show', in: 'oak' })
  } catch {
    pressed = false
  }
  expect(pressed).toBe(false)
})

test("in Cozy mode Professor Oak tells of buddies at Lv. 8, as Cozy has them", async ($, on) => {
  const { clock } = await startedWith($, on, { mode: 'cozy', trainerLevel: 8, showAll: false, oakNews: [8] })
  const view = await mount($, 'pokemon', 'Pokémon')
  await clock.advance(1000)
  expect(textOf(await view.drawn())).toContain('Buddy, on its card in the Box, picks one.')
})

test('in Cozy mode Professor Oak passes over what Cozy mode sets aside', async ($, on) => {
  const { clock } = await startedWith($, on, { mode: 'cozy', trainerLevel: 10, showAll: false, oakNews: ['lore:pickup', 'lore:bug'] })
  const view = await mount($, 'pokemon', 'Pokémon')
  await clock.advance(1000)
  const shown = textOf(await view.drawn())
  expect(shown).not.toContain('dug something up')
  expect(shown).toContain('Wear it out, then catch it.')
  expect(shown).not.toContain('leaves an item')
})

test("Silph Co.'s reward names the President's Master Ball apart from the worker's Lapras", async ($, on) => {
  const { clock } = await startedWith($, on, { trainerLevel: 10, showAll: false, oakNews: ['story:silph'] })
  const view = await mount($, 'pokemon', 'Pokémon')
  await clock.advance(1000)
  expect(textOf(await view.drawn())).toContain('A reward from Silph Co. Worker: Lapras at Lv. 15! And from the President of Silph Co., the Master Ball! The Bag tells what it does.')
})

test("Professor Oak tells the story's reward of items, with a button to the Bag", async ($, on) => {
  const { clock, opened } = await startedWith($, on, { trainerLevel: 10, showAll: false, oakNews: ['story:tower'] })
  const view = await mount($, 'pokemon', 'Pokémon')
  await clock.advance(1000)
  expect(textOf(await view.drawn())).toContain('A reward from Mr. Fuji: a Soothe Bell and a Poké Flute! The Bag tells what each does.')
  await view.press({ key: 'oak-show', in: 'oak' })
  expect(opened).toContain('bag')
})

test("Got it on Oak's news leaves a newer level another session told, for its turn", async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...TUTORIAL, trainerLevel: 2, oakNews: 2 })
  const view = await mount($, 'pokemon', 'Pokémon')
  await clock.advance(1000)
  saved.oakNews = 3
  await view.press({ key: 'oak-ok', in: 'oak' })
  expect(saved.oakNews).toEqual([3])
})

test("Professor Oak stands in the place of a person who only has words for you, who says them once he's done", async ($, on) => {
  const { clock } = await startedWith($, on, { ...TUTORIAL, trainerLevel: 3, oakNews: [2, 3], errands: { eevee: { met: 1, done: 10 } } })
  const view = await mount($, 'pokemon', 'Pokémon')
  await clock.advance(1000)
  // Waiting on her Take she stands under Oak; once taken, only her thanks are left
  await view.press({ key: 'errand-pick-take eevee', in: 'errand-pick' })
  await clock.advance(1000)
  const shown = textOf(await view.drawn())
  expect(shown).toContain('Professor Oak')
  expect(shown).not.toContain('Girl in Celadon Mansion')
  await view.press({ key: 'oak-ok', in: 'oak' })
  await view.press({ key: 'oak-ok', in: 'oak' })
  expect(textOf(await view.drawn())).toContain('Girl in Celadon Mansion')
})

test('someone waiting on your Take stands under Professor Oak, with a ✕ to send them off till tomorrow', async ($, on) => {
  const { clock } = await startedWith($, on, { trainerLevel: 10, showAll: false, oakNews: ['lore:rain'], errands: { eevee: { met: 1, done: 10 } } })
  const view = await mount($, 'pokemon', 'Pokémon')
  await clock.advance(1000)
  const shown = textOf(await view.drawn())
  expect(shown).toContain('Professor Oak')
  expect(shown).toContain('Girl in Celadon Mansion')
  expect(shown.indexOf('Professor Oak')).toBeLessThan(shown.indexOf('Girl in Celadon Mansion'))
  expect(propsOf(nodesOf(await view.drawn()).find((n) => n.type === 'Client' && (n.key ?? propsOf(n).key) === 'errand-close')).props.buttons).toEqual([{ key: 'errand-ask-eevee', label: '✕', plain: true }])
})

// Oak's picture as drawn, its width in CSS pixels
// A preset's ✕ as drawn, its place and a mark of the look it was drawn for, pressed and then its yes
const dropPreset = async (tab, i: number, clock) => {
  const ask = JSON.stringify(await tab.drawn()).match(new RegExp('look-ask-' + i + '-[a-z0-9]+'))[0]
  await tab.press({ key: ask, in: 'look-preset-' + i })
  expect(textOf(await tab.drawn())).toContain('It cannot be put back.')
  await clock.advance(1000)
  await tab.press({ key: ask.replace('look-ask-', 'look-forget-'), in: 'look-ask' })
}
const oakWidth = async (view) => propsOf(nodesOf(await view.drawn()).find((n) => n.type === 'Svg' && propsOf(n).alt === 'Professor Oak'))?.width

test("Professor Oak's picture is a trainer's size when the pane has room under the scene, and an errand's when it hasn't", async ($, on) => {
  const { clock } = await startedWith($, on, { ...TUTORIAL, trainerLevel: 2, oakNews: [2] })
  const tall = await mount($, 'pokemon', 'Pokémon')
  await clock.advance(1000)
  expect(await oakWidth(tall)).toBe(60)
  await tall.unmount()
  const short = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'pokemon', props: { title: 'Pokémon', isFocused: false, bodyColumns: 53, placement: 'dock', scroll: { offset: 0, bodyRows: 22 }, view: {} } })
  await clock.advance(1000)
  expect(await oakWidth(short)).toBe(24)
})

test("the feed button shows the berry the next feed tosses, the garden's best in the bag first", async ($, on) => {
  const hungry = { haunter: { ...STATS.haunter, food: { value: 10, at: 0 } } }
  const { clock } = await startedWith($, on, { stats: hungry, bag: { 'Sitrus Berry': 1, 'Oran Berry': 1 } })
  const view = await mount($, 'pokemon', 'Pokémon')
  await clock.advance(1000)
  const label = async () => (await clientIn(view, 'care-haunter')).props.buttons[0].label
  expect(await label()).toBe('🍋')
  await run($, 'feed')
  await clock.advance(10000)
  expect(await label()).toBe('🫐')
})

test('after a reward is taken its giver stays under the scene 2 minutes with their thanks, or till its ✕', async ($, on) => {
  const { clock } = await startedWith($, on, { trainerLevel: 10, errands: { eevee: { met: 1, done: 10 } } })
  const view = await mount($, 'pokemon', 'Pokémon')
  await clock.advance(1000)
  await view.press({ key: 'errand-pick-take eevee', in: 'errand-pick' })
  await clock.advance(1000)
  expect(textOf(await view.drawn())).toContain('Girl in Celadon Mansion')
  await clock.advance(108 * 1000)
  expect(textOf(await view.drawn())).toContain('Girl in Celadon Mansion')
  await clock.advance(12 * 1000)
  expect(textOf(await view.drawn())).not.toContain('Girl in Celadon Mansion')
})

test("a giver's ✕ sends them off at once", async ($, on) => {
  const { clock } = await startedWith($, on, { errands: { eevee: { met: 1, done: 10 } } })
  const view = await mount($, 'pokemon', 'Pokémon')
  await clock.advance(1000)
  await view.press({ key: 'errand-pick-take eevee', in: 'errand-pick' })
  await clock.advance(1000)
  await view.press({ key: 'errand-close-eevee', in: 'errand-close' })
  await clock.advance(1000)
  expect(textOf(await view.drawn())).not.toContain('Girl in Celadon Mansion')
})

test("a save made before trainers had a look hears from Oak once, whose 🎨 opens the creator in a tab of its own, closed by ✔ Done", async ($, on) => {
  const { saved, clock, opened, closed } = await startedWith($, on, { trainerLook: null, trainerLevel: 10, showAll: false })
  const view = await mount($, 'pokemon', 'Pokémon', 110)
  await clock.advance(1000)
  expect(saved.oakNews).toEqual(['lore:look'])
  expect(saved.loreTold).toContain('look')
  expect(textOf(await view.drawn())).toContain('Let me get a look at you! Make your trainer')
  await view.press({ key: 'oak-show', in: 'oak' })
  expect(opened).toContain('look')
  // The Pokémon tab keeps its scene
  expect(textOf(await view.drawn())).not.toContain('Pick each part')
  const tab = await mount($, 'look', 'Your Trainer', 110)
  const creator = textOf(await tab.drawn())
  expect(creator).toContain('Pick each part, or roll the dice.')
  // The cap's color shows only while a cap or a scarf wears it, which a look rolled at random may not
  for (const title of ['BODY', 'Gender', 'Skin', 'HAIR', 'Hair color', 'CAP', 'CLOTHES', 'Top color', 'Legs', 'BACKPACK', 'Color']) expect(creator).toContain(title)
  // A look rolled at random to start from, saved as each part is picked
  await tab.press({ key: 'look-build-girl', in: 'look-build' })
  await tab.press({ key: 'look-skin-3', in: 'look-skin' })
  expect(saved.trainerLook).toMatchObject({ build: 'girl', skin: 3 })
  await tab.press({ key: 'look-done', in: 'look-actions' })
  expect(closed).toContain('look')
})

test("the creator keeps up to six presets beside Ash's, which is always there, each worn again with a press, the kept ones dropped, the one worn marked", async ($, on) => {
  const { saved, clock, toasts } = await startedWith($, on, { lookPresets: [] })
  const tab = await mount($, 'look', 'Your Trainer', 110)
  let shown = JSON.stringify(await tab.drawn())
  expect(shown).toContain('PRESETS  0 / 6 kept')
  expect(shown).toContain('"alt":"Ash"')
  expect(shown).not.toContain('look-forget-ash')
  await tab.press({ key: 'look-wear-ash', in: 'look-preset-ash' })
  expect(saved.trainerLook).toMatchObject({ hair: 'spiky', capColor: 'red', jacket: 'blue', pack: 'green' })
  // Ash's look is a preset already
  await tab.press({ key: 'look-keep', in: 'look-actions' })
  expect(toasts.at(-1)).toBe('That look is a preset already.')
  await tab.press({ key: 'look-hair-long', in: 'look-hair' })
  await tab.press({ key: 'look-keep', in: 'look-actions' })
  await tab.press({ key: 'look-hair-bob', in: 'look-hair' })
  await tab.press({ key: 'look-keep', in: 'look-actions' })
  expect(saved.lookPresets.map((p) => p.hair)).toEqual(['long', 'bob'])
  await clock.advance(100)
  shown = JSON.stringify(await tab.drawn())
  expect(shown).toContain('PRESETS  2 / 6 kept')
  expect(shown).toContain('"key":"look-wear-1","label":"● Worn"')
  await tab.press({ key: 'look-wear-0', in: 'look-preset-0' })
  expect(saved.trainerLook.hair).toBe('long')
  await dropPreset(tab, 0, clock)
  expect(saved.lookPresets.map((p) => p.hair)).toEqual(['bob'])
  // Six kept at most
  for (const hair of ['short', 'ponytail']) {
    await tab.press({ key: 'look-hair-' + hair, in: 'look-hair' })
    await tab.press({ key: 'look-keep', in: 'look-actions' })
  }
  for (const cap of ['none', 'beanie', 'hat']) {
    await tab.press({ key: 'look-cap-' + cap, in: 'look-cap' })
    await tab.press({ key: 'look-keep', in: 'look-actions' })
  }
  expect(saved.lookPresets).toHaveLength(6)
  await tab.press({ key: 'look-jacket-red', in: 'look-jacket' })
  await tab.press({ key: 'look-keep', in: 'look-actions' })
  expect(saved.lookPresets).toHaveLength(6)
  expect(toasts.at(-1)).toBe('6 presets are kept already: ✕ one to make room.')
})

test('a saved look keeps each part that is one of its choices and fills the rest, and anything else is no look', () => {
  for (const wrong of [null, 'garbage', 7, [], undefined]) expect(lookOf(wrong)).toBeNull()
  expect(lookOf({ build: 'girl', skin: 9, hair: 'long', cap: 'crown' })).toEqual({ ...DEFAULT_LOOK, build: 'girl', hair: 'long' })
})

test('the Trainer Card shows your trainer beside the emblem, with 🎨 to change the look, and the saved card does too', async ($, on) => {
  await startedWith($, on)
  const card = await mount($, 'card', 'Trainer Card')
  const tree = await card.drawn()
  expect(JSON.stringify(tree)).toContain('"alt":"Your trainer"')
  expect(JSON.stringify(tree)).toContain('look-edit')
  expect(cardHtml({ trainerLook: DEFAULT_LOOK }, 0)).toContain('<div class="trainer"><svg')
  expect(cardHtml({}, 0)).not.toContain('class="trainer"')
})

test('an outfit earned, the goggles at Mt. Moon, is told by Oak once and opens its choice in the creator, the rest kept out of reach', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { trainerLevel: 1, showAll: false, outfitsTold: [], story: { beats: { rocket1: { step: 3, won: 1 } } } })
  const view = await mount($, 'pokemon', 'Pokémon', 110)
  await clock.advance(1000)
  expect(saved.oakNews).toEqual(['lore:outfit:goggles'])
  expect(saved.outfitsTold).toEqual(['goggles'])
  expect(textOf(await view.drawn())).toContain('Take these goggles')
  await view.press({ key: 'oak-show', in: 'oak' })
  const tab = await mount($, 'look', 'Your Trainer', 110)
  const creator = JSON.stringify(await tab.drawn())
  expect(creator).toContain('look-extra-goggles')
  expect(creator).not.toContain('look-cap-champion')
  expect(creator).not.toContain('look-jacket-khaki')
  // New till first worn: a ✨ in a gold frame
  expect(creator).toContain('"label":"○ ✨ Goggles","dimColor":true,"frame":"warning"')
  await tab.press({ key: 'look-extra-goggles', in: 'look-extra' })
  expect(saved.trainerLook.extra).toBe('goggles')
  expect(saved.looksTried).toEqual(['extra:goggles'])
  await clock.advance(100)
  expect(JSON.stringify(await tab.drawn())).not.toContain('✨ Goggles')
})

test('the Your Trainer tab marks every new choice seen at once, its button there only while some are new', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { trainerLevel: 4, showAll: false, outfitsTold: ['hairstyles', 'brights'], trainerLook: DEFAULT_LOOK })
  const tab = await mount($, 'look', 'Your Trainer', 110)
  await clock.advance(100)
  let creator = JSON.stringify(await tab.drawn())
  expect(creator).toMatch(/✨ \d+ new to try/)
  expect(creator).toContain('✨ Messy')
  await tab.press({ key: 'look-seen', in: 'look-seen' })
  await clock.advance(100)
  creator = JSON.stringify(await tab.drawn())
  expect(creator).not.toContain('new to try')
  expect(creator).not.toContain('✨ Messy')
  for (const choice of ['hair:messy', 'hair:braids', 'jacket:pink']) expect(saved.looksTried).toContain(choice)
  // Marked seen, nothing is worn for it
  expect(saved.trainerLook.hair).toBe(DEFAULT_LOOK.hair)
})

test("a look rolled at random keeps to the outfits earned, and each outfit's choices open only with it", () => {
  let seed = 3
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const rolled = Array.from({ length: 300 }, () => randomLook(rand))
  expect(rolled.some((look) => look.cap === 'champion' || look.cap === 'safari' || look.extra === 'goggles' || Object.values(look).includes('khaki'))).toBe(false)
  const caps = LOOK_PARTS.find(([part]) => part === 'cap')[2]
  expect(choicesOpen('cap', caps, ['champion']).map(([value]) => value)).toEqual(['none', 'cap', 'beanie', 'hat', 'champion'])
  expect(rolled.every((look) => lookOf(look) !== null)).toBe(true)
})


test('a save meeting the outfits with some earned already hears one word for them all, each then marked new in the creator', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { trainerLevel: 10, showAll: false, outfitsTold: null, gyms: { brock: { at: 1 } } })
  await mount($, 'pokemon', 'Pokémon', 110)
  await clock.advance(1000)
  expect(saved.oakNews).toEqual(['lore:outfit:catchup'])
  expect(saved.outfitsTold).toEqual(expect.arrayContaining(['hairstyles', 'brights', 'glasses', 'scarf', 'metals', 'brock']))
  const tab = await mount($, 'look', 'Your Trainer', 110)
  const creator = JSON.stringify(await tab.drawn())
  expect(creator).toContain('✨ Squint')
  expect(creator).toContain('✨ Messy')
  expect(creator).toContain('"alt":"Brock"')
})

test("a gym's leader beaten is told by Oak, and brings their look as a preset built in, named, with no ✕", async ($, on) => {
  const { saved, clock } = await startedWith($, on, { trainerLevel: 1, showAll: false, outfitsTold: [], gyms: { misty: { at: 1 } } })
  await mount($, 'pokemon', 'Pokémon', 110)
  await clock.advance(1000)
  expect(saved.oakNews).toEqual(['lore:outfit:misty'])
  const tab = await mount($, 'look', 'Your Trainer', 110)
  const shown = JSON.stringify(await tab.drawn())
  expect(shown).toContain('"alt":"Misty"')
  expect(shown).not.toContain('"alt":"Brock"')
  expect(shown).not.toContain('look-forget-misty')
  await tab.press({ key: 'look-wear-misty', in: 'look-preset-misty' })
  expect(saved.trainerLook).toMatchObject({ build: 'girl', hair: 'side', top: 'suspenders' })
})

test("an outfit of the year's days is earned while they last, and kept for good once told", () => {
  Object.assign(S, { nowMs: new Date(2026, 9, 31, 12).getTime(), eventsOn: true, birthday: null, outfitFacts: { caught: 0, shiny: false, golds: [], tour: 0, bestFriends: false, traded: false, told: [] } })
  expect(outfitsEarned()).toContain('halloween')
  S.nowMs = new Date(2026, 10, 20, 12).getTime()
  expect(outfitsEarned()).not.toContain('halloween')
  S.outfitFacts = { ...S.outfitFacts, told: ['halloween'] }
  expect(outfitsEarned()).toContain('halloween')
})

test("the creator leaves the cap's color out while nothing wears it, and shows it again for a scarf", async ($, on) => {
  const { clock } = await startedWith($, on)
  const tab = await mount($, 'look', 'Your Trainer', 110)
  expect(JSON.stringify(await tab.drawn())).toContain('look-capColor-red')
  await tab.press({ key: 'look-cap-none', in: 'look-cap' })
  await clock.advance(100)
  expect(JSON.stringify(await tab.drawn())).not.toContain('look-capColor-red')
  await tab.press({ key: 'look-extra-scarf', in: 'look-extra' })
  await clock.advance(100)
  expect(JSON.stringify(await tab.drawn())).toContain('look-capColor-red')
})

test('Your Trainer tab shows what is next to earn, each with its goal and a bar', async ($, on) => {
  await startedWith($, on, { trainerLevel: 3, showAll: false, outfitsTold: [] })
  const tab = await mount($, 'look', 'Your Trainer', 110)
  const shown = textOf(await tab.drawn())
  expect(shown).toContain('NEXT TO EARN')
  expect(shown).toContain('🔒 Pink, teal, and grey · Trainer Lv. 4  ▰▰▰▱▱ 3/4')
})

test('/pokemon trainerlevel with debug on sets the Trainer level, each level up to it told as if reached', async ($, on) => {
  const { saved, toasts } = await startedWith($, on, { debug: true, trainerLevel: 1, showAll: false })
  expect(await run($, 'trainerlevel 21')).toBe('A Trainer level from 1 to 20, like /pokemon trainerlevel 5.')
  expect(await run($, 'trainerlevel 4')).toBe('Trainer Lv. 4 set.')
  expect(saved.trainerLevel).toBe(4)
  for (const level of [2, 3, 4]) expect(toasts.some((t) => t.startsWith('🎓 Trainer Lv. ' + level + '!'))).toBe(true)
  // Each level told in its turn, a word for each tab it opens
  expect(saved.oakNews).toEqual(['unlock:box', 'unlock:dex', 'unlock:party', 'unlock:card', 'unlock:friends', 'unlock:gyms', 'unlock:phone', 4])
})

test('with debug on, /pokemon guide 2 tells each tab Trainer Lv. 2 opens in turn, Got it bringing the next', async ($, on) => {
  const { clock } = await startedWith($, on, { debug: true, trainerLevel: 10, showAll: false })
  const view = await mount($, 'pokemon', 'Pokémon')
  await run($, 'guide 2')
  await clock.advance(1000)
  expect(textOf(await view.drawn())).toContain('Your Box is open')
  await view.press({ key: 'oak-ok', in: 'oak' })
  await clock.advance(1000)
  expect(textOf(await view.drawn())).toContain('your Pokédex is open')
})

test("Oak's queue, past its eight, lets a tip go before an outfit earned", () => {
  const tips = ['rain', 'downpour', 'rainbow', 'bug', 'pickup', 'fishing', 'daycare', 'tired'].map((lore) => 'lore:' + lore)
  const kept = oakNewsOf(['lore:outfit:goggles', ...tips])
  expect(kept).toHaveLength(8)
  expect(kept[0]).toBe('lore:outfit:goggles')
  expect(kept).not.toContain('lore:rain')
})

test('a creator opened with no look yet saves the look it rolled, so ✔ Done with nothing pressed keeps it', async ($, on) => {
  const { saved, closed } = await startedWith($, on, { trainerLook: null })
  await mount($, 'pokemon', 'Pokémon', 110)
  expect(await run($, 'look')).toBe('Make your trainer in the Your Trainer tab.')
  const rolled = saved.trainerLook
  expect(lookOf(rolled)).toEqual(rolled)
  const tab = await mount($, 'look', 'Your Trainer', 110)
  await tab.press({ key: 'look-done', in: 'look-actions' })
  expect(closed).toContain('look')
  expect(saved.trainerLook).toEqual(rolled)
})

test("a press in the creator keeps what another session saved since: its look's parts, its presets, and the one it moved dropped by its look", async ($, on) => {
  const { saved, clock } = await startedWith($, on, { lookPresets: [] })
  const tab = await mount($, 'look', 'Your Trainer', 110)
  await clock.advance(100)
  // Another session dresses the trainer as a girl with long hair, and keeps it
  saved.trainerLook = { ...DEFAULT_LOOK, build: 'girl', hair: 'long' }
  saved.lookPresets = [saved.trainerLook]
  await tab.press({ key: 'look-skin-3', in: 'look-skin' })
  expect(saved.trainerLook).toMatchObject({ build: 'girl', hair: 'long', skin: 3 })
  await tab.press({ key: 'look-keep', in: 'look-actions' })
  expect(saved.lookPresets.map((p) => p.skin)).toEqual([DEFAULT_LOOK.skin, 3])
  // The other session puts a preset ahead of the two; ✕ on the first shown drops that one still
  await clock.advance(100)
  const ahead = { ...DEFAULT_LOOK, hair: 'bob' }
  saved.lookPresets = [ahead, ...saved.lookPresets]
  await dropPreset(tab, 0, clock)
  expect(saved.lookPresets.map((p) => [p.hair, p.skin])).toEqual([['bob', DEFAULT_LOOK.skin], ['long', 3]])
})

test("each preset built in wears only what's open from the start or with its own outfit", () => {
  Object.assign(S, { trainerLevel: 10, gyms: Object.fromEntries(['brock', 'misty', 'surge', 'erika', 'koga', 'sabrina', 'blaine', 'giovanni'].map((gym) => [gym, { at: 1 }])), cozy: false, outfitFacts: { caught: 151, shiny: true, golds: [], medals: {}, tour: 0, bond: 0, traded: false, told: Object.keys(OUTFITS) } })
  const presets = builtInPresets()
  expect(presets.length).toBeGreaterThan(8)
  for (const preset of presets) {
    const own = preset.outfit ? [preset.outfit] : []
    for (const [part, , choices] of LOOK_PARTS) expect([preset.id, part, choicesOpen(part, choices, own).some(([v]) => v === preset.look[part])]).toEqual([preset.id, part, true])
  }
})

test("a year since the first mon was met earns the Poké Ball pin, an anniversary celebrated or not", () => {
  const day = 24 * 3600 * 1000
  const now = new Date(2026, 10, 6, 12).getTime()
  Object.assign(S, { nowMs: now, trainerLevel: 1, gyms: {}, eventsOn: false, outfitFacts: { caught: 1, shiny: false, golds: [], medals: {}, tour: 0, bond: 0, traded: false, told: [] } })
  S.stats = { pikachu: { met: now - 364 * day } }
  expect(outfitsEarned()).not.toContain('anniversary')
  S.stats = { pikachu: { met: now - 365 * day } }
  expect(outfitsEarned()).toContain('anniversary')
})

test('an outfit told keeps the ones another session told meanwhile', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { trainerLevel: 1, showAll: false, outfitsTold: [] })
  await mount($, 'pokemon', 'Pokémon', 110)
  await clock.advance(1000)
  // Another session reaches Trainer Lv. 2, and tells one just after this one read what was told just after this one read what was told
  let told: string[] = []
  let read = false
  Object.defineProperty(saved, 'outfitsTold', {
    get: () => {
      const now = told
      if (!read) told = [...told, 'halloween']
      read = true
      return now
    },
    set: (value) => (told = value),
  })
  saved.trainerLevel = 2
  await clock.advance(30000)
  expect(saved.outfitsTold).toEqual(['halloween', 'hairstyles'])
})

test('/pokemon trainerlevel turns down a level under what the XP counts, which would only come back', async ($, on) => {
  const { saved } = await startedWith($, on, { debug: true, trainerLevel: 4, turnsTotal: TRAINER_LEVELS.find((l) => l.level === 4).xp, showAll: false })
  expect(await run($, 'trainerlevel 2')).toBe('Your save counts Trainer Lv. 4 already, so a lower level would come straight back.')
  expect(saved.trainerLevel).toBe(4)
  expect(await run($, 'trainerlevel 5')).toBe('Trainer Lv. 5 set.')
})

test('a creator drawn with no look yet, as a tab the desktop opens again with the session, keeps the look it rolled on ✔ Done', async ($, on) => {
  const { saved, closed } = await startedWith($, on, { trainerLook: null })
  const tab = await mount($, 'look', 'Your Trainer', 110)
  await tab.drawn()
  expect(saved.trainerLook).toBeNull()
  await tab.press({ key: 'look-done', in: 'look-actions' })
  expect(closed).toContain('look')
  expect(lookOf(saved.trainerLook)).toEqual(saved.trainerLook)
})

test('two picks pressed together in the creator are both kept, each saved before the next reads the look', async ($, on) => {
  const { saved } = await startedWith($, on)
  const tab = await mount($, 'look', 'Your Trainer', 110)
  await Promise.all([tab.press({ key: 'look-hair-ponytail', in: 'look-hair' }), tab.press({ key: 'look-skin-3', in: 'look-skin' })])
  expect(saved.trainerLook).toMatchObject({ hair: 'ponytail', skin: 3 })
})

test("the Journal shows Professor Oak's notes among its entries, and under its Oak filter", async ($, on) => {
  const { clock } = await startedWith($, on, { trainerLevel: 10, showAll: false, oakNotes: [{ at: 0, kind: 'oak', text: 'Rain! It comes when a few commands fail close together.' }], oakNews: ['lore:bug'] })
  const journal = await mount($, 'journal', 'Journal', 110)
  await journal.press({ key: 'journal-filter-Oak', in: 'journal-filters' })
  await clock.advance(1000)
  const shown = textOf(await journal.drawn())
  expect(shown).toContain('Rain! It comes when a few commands fail close together.')
  expect(shown).not.toContain('Caught a wild')
  expect(JSON.stringify(await journal.drawn())).toContain('"key":"journal-filter-Oak","label":"● Oak"')
})

test("with debug on, /pokemon guide call and guide rating show Professor Oak's week's call and his rating as the save stands, saving nothing", async ($, on) => {
  const dex = Object.fromEntries(DEX.slice(0, 30).map((key) => [key, { seen: 1, caught: 1 }]))
  const { saved, clock } = await startedWith($, on, { debug: true, trainerLevel: 10, showAll: false, dex, dexRated: 25 })
  const view = await mount($, 'pokemon', 'Pokémon', 110)
  expect(await run($, 'guide call')).toContain("Professor Oak tells this week's call under the scene")
  await clock.advance(1000)
  expect(textOf(await view.drawn())).toContain('📞 ')
  expect(await run($, 'guide rating')).toContain('Professor Oak tells his rating of your Pokédex under the scene')
  await clock.advance(1000)
  expect(textOf(await view.drawn())).toContain('25 kinds! Your Pokédex is filling up nicely.')
  expect(saved.oakNotes).toBeUndefined()
  expect(saved.oakCall).toBeUndefined()
})

test('/pokemon language pl puts the interface in Polish, saved, the open tabs retitled, and en back in English', async ($, on) => {
  const { saved, titles } = await startedWith($, on, { trainerLevel: 10, showAll: false, paneButtons: true, settingsFolded: [] })
  const pane = await mount($, 'pokemon', 'Pokémon', 110)
  await pane.press({ key: 'open-settings', in: 'card' })
  expect(titles).toContain('Settings')
  const settings = await mount($, 'settings', 'Settings', 110)
  expect(await run($, 'language pl')).toBe('Język moda to teraz polski.')
  expect(saved.language).toBe('pl')
  expect(titles).toContain('Ustawienia')
  const shown = textOf(await settings.drawn())
  for (const words of ['🌐 Język', 'Język moda: angielski albo polski', 'Wybierz jedno:', 'Rodzaj gry', 'pełna fabuła']) expect(shown).toContain(words)
  // The top row in Polish too
  expect(JSON.stringify(await pane.drawn())).toContain('🎒 Plecak')
  expect(await run($, 'language en')).toBe('The mod speaks English now.')
  expect(textOf(await settings.drawn())).toContain('Choose one:')
})

test('a tab the desktop kept open from before the mod loaded takes the new language too', async ($, on) => {
  on('ui.panes', () => ({ value: [{ id: 'settings' }, { id: 'journal' }] }))
  const { titles } = await startedWith($, on)
  await run($, 'language pl')
  expect(titles).toEqual(expect.arrayContaining(['Ustawienia', 'Dziennik']))
})

test("the creator and the map's legend speak Polish too, names left as the games have them", async ($, on) => {
  const { clock } = await startedWith($, on, { language: 'pl', kantoMap: true, mapLegendOpen: true })
  const tab = await mount($, 'look', 'Your Trainer', 110)
  const creator = textOf(await tab.drawn())
  for (const words of ['CIAŁO', 'Płeć', 'Kolor włosów', 'PRESETY  ']) expect(creator).toContain(words)
  expect(JSON.stringify(await tab.drawn())).toContain('Chłopak')
  const dex = await mount($, 'pokedex', 'Pokédex', 110)
  await clock.advance(1000)
  const legend = nodesOf(await dex.drawn()).find((n) => n.type === 'Svg' && propsOf(n).alt === 'Co oznaczają znaki na mapie')
  expect(propsOf(legend).source).toContain('Dzisiejsze miejsce')
})

test('a save at Lv. 10 before the rematches and the Battle Tower came hears of them from Professor Oak once, and one below it hears nothing', async ($, on) => {
  const top = await startedWith($, on, { trainerLevel: 10, showAll: false, bagMoved: true, challengesTold: false })
  expect([top.saved.challengesTold, top.saved.oakNews]).toEqual([true, ['challenges']])
})

test('a save below Lv. 10 is told nothing of the challenges, its level telling them as it comes', async ($, on) => {
  const low = await startedWith($, on, { trainerLevel: 9, showAll: false, bagMoved: true, challengesTold: false })
  expect([low.saved.challengesTold, low.saved.oakNews ?? []]).toEqual([true, []])
})

test("the creator offers the round glasses' color while they're worn, and leaves it out without them", async ($, on) => {
  const { clock } = await startedWith($, on, { trainerLook: { ...DEFAULT_LOOK, extra: 'specs' } })
  const tab = await mount($, 'look', 'Your Trainer', 110)
  expect(JSON.stringify(await tab.drawn())).toContain('look-specsColor-red')
  await tab.press({ key: 'look-extra-none', in: 'look-extra' })
  await clock.advance(100)
  expect(JSON.stringify(await tab.drawn())).not.toContain('look-specsColor-red')
})

test("once the desktop's pane shows a dozen buttons Professor Oak tells of Settings' Buttons section", async ($, on) => {
  const { saved, clock } = await startedWith($, on, { trainerLevel: 30, showAll: false }, {}, { buttonsTip: true })
  await mount($, 'pokemon', 'Pokémon', 110)
  await clock.advance(31000)
  expect(saved.loreTold).toContain('buttons')
  expect(oakNewsOf(saved.oakNews)).toContain('lore:buttons')
})

test("a pane with few buttons hears nothing of Settings' Buttons section", async ($, on) => {
  const { saved, clock } = await startedWith($, on, { trainerLevel: 1, showAll: false }, {}, { buttonsTip: true })
  await mount($, 'pokemon', 'Pokémon', 110)
  await clock.advance(31000)
  expect(saved.loreTold ?? []).not.toContain('buttons')
})

test("Professor Oak's button opens Settings on its Buttons section, unfolded, the others folded", async ($, on) => {
  const { saved, opened } = await startedWith($, on, { trainerLevel: 30, showAll: false, oakNews: ['lore:buttons'], settingsFolded: ['Buttons', 'Save'] })
  const view = await mount($, 'pokemon', 'Pokémon', 110)
  expect(textOf(await view.drawn())).toContain('Your pane has gathered quite a few buttons!')
  await view.press({ key: 'oak-show', in: 'oak' })
  expect(saved.settingsFolded).not.toContain('Buttons')
  expect(saved.settingsFolded).toContain('Save')
  expect(saved.settingsFolded).toContain('Other')
  expect(opened).toContain('settings')
})

test("a turn of the story, as the Hall of Fame, comes in Oak's gold bubble, his other news in the grey one", async ($, on) => {
  const { clock } = await startedWith($, on, { trainerLevel: 10, showAll: false, league: { next: 0, run: [], fame: [{ at: 1, team: ['pikachu'] }] }, oakNews: ['fame', 'lore:bug'] })
  const view = await mount($, 'pokemon', 'Pokémon')
  await clock.advance(1000)
  const bubble = async () => nodesOf(await view.drawn()).find((n) => n.type === 'Box' && propsOf(n).borderStyle === 'round' && JSON.stringify(n).includes('Professor Oak') === false && /Champion|Bug/.test(JSON.stringify(n)))
  expect(textOf(await view.drawn())).toContain('You are the Champion!')
  expect(propsOf(await bubble()).borderColor).toBe('warning')
  await view.press({ key: 'oak-ok', in: 'oak' })
  expect(propsOf(await bubble()).borderColor).toBe('inactive')
})
