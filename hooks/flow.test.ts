import { test, expect } from '../tests/kit.ts'
import { clickSpot, run } from '../tests/helpers.ts'
import { clientIn, mount, startedWith, STATS, textOf } from '../tests/desktop.ts'
import { kudosCode } from './kudos.js'
import { dayNumber, makeCode } from './mystery.js'

// The flow's rough edges smoothed: what a press asks first, what a tab shows, and how loud a toast is
const FULL = { value: 90, at: 0 }
const labels = async (view, client: string) => (await clientIn(view, client)).props.buttons.map((b) => b.label)

test("a mon's card in the Box makes it the Trainer Card's partner, the one shown so marked", async ($, on) => {
  const stats = { ...structuredClone(STATS), dratini: { xp: 15 ** 3, caught: true, food: FULL, happiness: FULL } }
  const { saved, toasts, clock } = await startedWith($, on, { stats })
  const view = await mount($, 'box', 'Box')
  await clickSpot(view, 'box-pick-dratini')
  expect(await labels(view, 'box-actions')).toContain('⭐ Make Card partner')
  await view.press({ key: 'box-partner-dratini', in: 'box-actions' })
  expect(saved.favorite).toBe('dratini')
  expect(toasts.at(-1)).toBe('Dratini is the partner your Trainer Card shows now.')
  await clock.advance(100)
  expect(await labels(view, 'box-actions')).toContain('⭐ Card partner')
  expect(await labels(view, 'box-actions')).not.toContain('⭐ Make Card partner')
})

test('Cozy mode, with no Trainer Card, offers no partner button in the Box', async ($, on) => {
  const stats = { ...structuredClone(STATS), dratini: { xp: 15 ** 3, caught: true, food: FULL, happiness: FULL } }
  await startedWith($, on, { stats, mode: 'cozy' })
  const view = await mount($, 'box', 'Box')
  await clickSpot(view, 'box-pick-dratini')
  expect((await labels(view, 'box-actions')).some((label) => label.includes('⭐'))).toBe(false)
})

test('a Bag item picked and then filtered out leaves no card behind, and comes back with its kind', async ($, on) => {
  await startedWith($, on, { bag: { Potion: 2, 'Fire Stone': 1 } })
  const bag = await mount($, 'bag', 'Bag')
  await clickSpot(bag, 'bag-medicine-pick-potion')
  expect(textOf(await bag.drawn())).toContain('Gives a mon back 20 HP')
  await bag.press({ key: 'bag-filter-evolution', in: 'bag-filter' })
  expect(textOf(await bag.drawn())).not.toContain('Gives a mon back 20 HP')
  expect(textOf(await bag.drawn())).toContain('Click an item to see what it does and use it.')
  await bag.press({ key: 'bag-filter-all', in: 'bag-filter' })
  expect(textOf(await bag.drawn())).toContain('Gives a mon back 20 HP')
})

test('Nuzlocke turned on with a mon fainted already asks first, naming it, and Cancel keeps it off', async ($, on) => {
  const stats = { ...structuredClone(STATS), dratini: { xp: 15 ** 3, caught: true, fainted: true, food: FULL, happiness: FULL } }
  const { saved, toasts, clock } = await startedWith($, on, { stats, settingsFolded: [] })
  const view = await mount($, 'settings', 'Settings')
  await view.press({ key: 'setting-to:nuzlocke on', in: 'setting-nuzlocke' })
  expect(saved.nuzlocke).toBeUndefined()
  expect(toasts.at(-1)).toBe('Nuzlocke would lose for good the mons fainted already: Dratini. Its Yes in Settings turns it on.')
  await clock.advance(100)
  expect(textOf(await view.drawn())).toContain('Nuzlocke would lose for good the mons fainted already: Dratini.')
  await view.press({ key: 'nuzlocke-no', in: 'nuzlocke-ask' })
  await clock.advance(100)
  expect(textOf(await view.drawn())).not.toContain('would lose for good')
  expect(saved.nuzlocke).toBeUndefined()
  await view.press({ key: 'setting-to:nuzlocke on', in: 'setting-nuzlocke' })
  await clock.advance(100)
  await view.press({ key: 'setting:nuzlocke confirm', in: 'nuzlocke-ask' })
  expect(saved.nuzlocke).toBe(true)
  expect(toasts.at(-1)).toMatch(/^Nuzlocke is on\./)
})

test('typed, Nuzlocke asks first too, and confirm turns it on', async ($, on) => {
  const stats = { ...structuredClone(STATS), dratini: { xp: 15 ** 3, caught: true, fainted: true, food: FULL, happiness: FULL } }
  const { saved } = await startedWith($, on, { stats })
  expect(await run($, 'nuzlocke')).toMatch(/^Nuzlocke would lose for good the mons fainted already: Dratini\. /)
  expect(saved.nuzlocke).toBeUndefined()
  expect(await run($, 'nuzlocke confirm')).toMatch(/^Nuzlocke is on\./)
  expect(saved.nuzlocke).toBe(true)
  expect(await run($, 'nuzlocke')).toMatch(/^Nuzlocke is off\./)
})

test('with every feature open at once, the Trainer section locks only the rewards ahead', async ($, on) => {
  await startedWith($, on, { settingsFolded: [], showAll: true, mode: 'free' })
  const open = textOf(await (await mount($, 'settings', 'Settings')).drawn())
  expect(open).toContain('🔒 Green Lv. 11')
  expect(open).not.toContain('🔒 Bag Lv. 5')
})

test('with the features opening by the level, the Trainer section locks the ones ahead', async ($, on) => {
  await startedWith($, on, { settingsFolded: [], showAll: false, mode: 'free' })
  const open = textOf(await (await mount($, 'settings', 'Settings')).drawn())
  expect(open).toContain('🔒 Bag Lv. 5')
  expect(open).toContain('🔒 Green Lv. 11')
})

test('a plain wild mon walking in is a small toast, which important-only toasts leave out', async ($, on) => {
  const { toasts, clock } = await startedWith($, on, { debug: true, toasts: 'important' })
  await mount($, 'pokemon', 'Pokémon', 80)
  await run($, 'wild pidgey')
  await clock.advance(6000)
  expect(toasts.some((line) => line.includes('appeared!'))).toBe(false)
})

test('a plain wild mon walking in is toasted while every toast is on', async ($, on) => {
  const { toasts, clock } = await startedWith($, on, { debug: true })
  await mount($, 'pokemon', 'Pokémon', 80)
  await run($, 'wild pidgey')
  await clock.advance(6000)
  expect(toasts.some((line) => line.includes('Pidgey (Lv.') && line.includes('appeared!'))).toBe(true)
})

test("the Pokédex's rows of choices say what each chooses", async ($, on) => {
  await startedWith($, on)
  const drawn = JSON.stringify(await (await mount($, 'pokedex', 'Pokédex')).drawn())
  for (const label of ['Filter:', 'Order:']) expect(drawn).toContain('"' + label + '"')
})

test("the Friends tab's one field opens a cheer pasted bare, as it adds a friend's code", async ($, on) => {
  const { saved, toasts } = await startedWith($, on, { debug: true })
  const tab = await mount($, 'friends', 'Friends')
  await tab.post({ friendLine: kudosCode('cheer', 0x1234abcd, 99, dayNumber(0)) }, { in: 'friendLine' })
  expect(toasts.at(-1)).toBe('📣 A friend cheers you on! Haunter warms to you twice as fast for 10 turns.')
  expect(saved.soothe).toBe(10)
  expect(saved.friends ?? []).toEqual([])
})

test("at Lv. 3 a box pasted in the Friends field goes to Mom, its thank-you offered at once, and showall on brings it with her word", async ($, on) => {
  const { saved, clock } = await startedWith($, on, { trainerLevel: 3, wildCaught: 1, showAll: false, mode: 'free' })
  const tab = await mount($, 'friends', 'Friends')
  await tab.post({ friendLine: '/pokemon redeem ' + makeCode(0x1234abcd, dayNumber(0), 7) }, { in: 'friendLine' })
  expect(saved.heldBoxes).toEqual([{}])
  expect(saved.presents ?? []).toEqual([])
  await clock.advance(100)
  expect(JSON.stringify(await tab.drawn())).toContain("💌 Copy a thank-you for today's box")
  expect(textOf(await tab.drawn())).toContain('🎁 Mom keeps a Mystery box from a friend for you.')
  await run($, 'showall on')
  expect(saved.heldBoxes).toEqual([])
  expect(saved.presents).toHaveLength(1)
  const pane = await mount($, 'pokemon', 'Pokémon', 80)
  await clock.advance(100)
  const drawn = textOf(await pane.drawn())
  expect(drawn).toContain('Mom')
  expect(drawn).toContain("Your Bag has come! Here's the Mystery box a friend sent you.")
})

test("the pointer's card over a mon fully evolved leaves out its evolution line, which the Box's card keeps", async ($, on) => {
  const stats = { ...structuredClone(STATS), gengar: { xp: 47 ** 3, caught: true, food: FULL, happiness: FULL } }
  await startedWith($, on, { mon: 'gengar', stats })
  const view = await mount($, 'pokemon', 'Pokémon')
  const card = (await clientIn(view, 'touch-gengar')).props.spots[0].card
  expect(card[0]).toBe('Gengar, Lv. 47')
  expect(card).not.toContain('Fully evolved')
  const box = await mount($, 'box', 'Box')
  await clickSpot(box, 'box-pick-gengar')
  expect(textOf(await box.drawn())).toContain('Fully evolved')
})
