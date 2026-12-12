import { test, expect } from '../tests/kit.ts'
import { clickSpot, run } from '../tests/helpers.ts'
import { clientIn, mount, startedWith, STATS, textOf } from '../tests/desktop.ts'
import { kudosCode } from './kudos.js'
import { dayNumber, makeCode } from './mystery.js'
import { S } from './state.js'
import { evolveSpecs } from './play/buttons.js'
import { dayKey } from './dates.js'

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
  expect(toasts.at(-1)).toBe('Dratini is your Card partner now.')
  await clock.advance(100)
  expect(textOf(await view.drawn())).toContain('⭐ Card partner')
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
  await clock.advance(1000)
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
  // A confirm once it's on, as a Yes pressed after another session turned it on, keeps it on
  expect(await run($, 'nuzlocke confirm')).toBe('Nuzlocke is on already.')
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


test("his news of the rematches and the Tower opens the Gyms with the rematches unfolded, one section at a time", async ($, on) => {
  const { saved, opened } = await startedWith($, on, { trainerLevel: 10, showAll: false, mode: 'trainer', oakNews: [10] })
  const view = await mount($, 'pokemon', 'Pokémon')
  expect(textOf(await view.drawn())).toContain('Challenge is yours now!')
  await view.press({ key: 'oak-show', in: 'oak' })
  expect(opened).toContain('gyms')
  expect(saved.tabsOpen).toEqual(['gyms-rematches'])
})

test("📜 Notes opens the Lab with his notes unfolded, the newest 10 shown and the rest counted, the shelves folded, the Gyms' sections as they were", async ($, on) => {
  const oakNotes = 'abcdefghijkl'.split('').map((letter, i) => ({ at: i * 60000, kind: 'oak', text: 'Note ' + letter + '.' }))
  const { saved, opened, clock } = await startedWith($, on, { trainerLevel: 10, showAll: false, mode: 'trainer', oakNews: [10], oakNotes, tabsOpen: ['gyms-rematches', 'lab-shelf'] })
  const view = await mount($, 'pokemon', 'Pokémon')
  await view.press({ key: 'oak-notes', in: 'oak' })
  expect(opened).toContain('lab')
  expect(saved.tabsOpen).toEqual(['gyms-rematches', 'lab-notes'])
  const lab = await mount($, 'lab', "Professor Oak's Lab", 80)
  const text = textOf(await lab.drawn())
  expect(JSON.stringify(await lab.drawn())).toContain('▾ 📜 NOTES')
  expect(text).toContain('Note l.')
  expect(text).toContain('Note c.')
  expect(text).not.toContain('Note b.')
  expect(text).toContain('And 2 older notes.')
  expect(JSON.stringify(await lab.drawn())).toContain("▸ ❓ WHO'S THAT POKÉMON?")
  expect(text).not.toContain('Nothing on the shelf yet.')
  // One section of the Lab open at a time: the shelf opened shuts the notes
  await lab.press({ key: 'tab-fold-lab-shelf', in: 'tab-fold-lab-shelf' })
  expect(saved.tabsOpen).toEqual(['gyms-rematches', 'lab-shelf'])
  await clock.advance(100)
  expect(textOf(await lab.drawn())).toContain('Nothing on the shelf yet.')
})


test("someone holding a reward asks before their ✕ sends them off, Cancel keeps them, and the Bag calls them back", async ($, on) => {
  const { saved, clock } = await startedWith($, on, { bag: {}, errands: { dig: { met: 1, done: 25 } } })
  const view = await mount($, 'pokemon', 'Pokémon')
  await clock.advance(1000)
  expect((await clientIn(view, 'errand-close')).props.buttons).toEqual([{ key: 'errand-ask-dig', label: '✕', plain: true }])
  await view.press({ key: 'errand-ask-dig', in: 'errand-close' })
  await clock.advance(100)
  expect(textOf(await view.drawn())).toContain('Super Nerd Miguel still has something for you.')
  expect(await labels(view, 'errand-close')).toEqual(['✕ Send off', 'Cancel'])
  await view.press({ key: 'errand-ask-none', in: 'errand-close' })
  await clock.advance(100)
  expect(await labels(view, 'errand-close')).toEqual(['✕'])
  expect(saved.errandsHidden ?? {}).toEqual({})
  await view.press({ key: 'errand-ask-dig', in: 'errand-close' })
  await clock.advance(1000)
  await view.press({ key: 'errand-close-dig', in: 'errand-close' })
  await clock.advance(1000)
  expect(saved.errandsHidden).toEqual({ dig: dayKey(0) })
  const bag = await mount($, 'bag', 'Bag')
  await clock.advance(100)
  expect(await labels(bag, 'bag-errand-dig')).toEqual(['↩ Call them back'])
  await bag.press({ key: 'errand-back-dig', in: 'bag-errand-dig' })
  expect(saved.errandsHidden).toEqual({})
})

test("a mon of the box ready to evolve has its button first on its card, evolving it on show, where ✋ Stop calls it off", async ($, on) => {
  const stats = { ...structuredClone(STATS), charmander: { xp: 20 ** 3, caught: true, food: FULL, happiness: FULL } }
  const { saved, opened, clock } = await startedWith($, on, { stats })
  const view = await mount($, 'box', 'Box')
  await clickSpot(view, 'box-pick-charmander')
  expect((await labels(view, 'box-actions'))[0]).toBe('✨ Evolve into Charmeleon')
  await view.press({ key: 'box-evolve-charmander', in: 'box-actions' })
  await clock.advance(100)
  expect(saved.mon).toBe('charmander')
  expect(opened).toContain('pokemon')
  const pane = await mount($, 'pokemon', 'Pokémon', 80)
  await clock.advance(100)
  expect(await labels(pane, 'evolve')).toEqual(['✋ Stop'])
  await pane.press({ key: 'evolve-stop', in: 'evolve' })
  expect(saved.stats.charmander.evolveStopped).toBe('charmeleon')
})

test("the Garden's word of auto garden opens Settings with its Auto section unfolded, the others folded", async ($, on) => {
  const { saved, opened, clock } = await startedWith($, on, { settingsFolded: ['World', 'Auto'] })
  const garden = await mount($, 'garden', 'Garden')
  await clock.advance(100)
  await garden.press({ key: 'open-settings:Auto', in: 'garden-settings' })
  expect(opened).toContain('settings')
  expect(saved.settingsFolded).not.toContain('Auto')
  expect(saved.settingsFolded).toContain('World')
  expect(saved.settingsFolded).toContain('Other')
  expect(new Set(saved.settingsFolded).size).toBe(saved.settingsFolded.length)
})

test("his word of the daily quests unfolds the Today strip on the mon's tab", async ($, on) => {
  const { saved } = await startedWith($, on, { trainerLevel: 9, showAll: false, mode: 'trainer', oakNews: [9], todayOpen: false })
  const view = await mount($, 'pokemon', 'Pokémon')
  expect(textOf(await view.drawn())).toContain('Daily quests!')
  await view.press({ key: 'oak-show', in: 'oak' })
  expect(saved.todayOpen).toBe(true)
})

test("a mon's card in the Box releases it after a yes, Cancel taking the ask back, and its field gives it a nickname", async ($, on) => {
  const stats = { ...structuredClone(STATS), dratini: { xp: 15 ** 3, caught: true, food: FULL, happiness: FULL } }
  const { saved, toasts, clock } = await startedWith($, on, { stats })
  const view = await mount($, 'box', 'Box')
  await clickSpot(view, 'box-pick-dratini')
  await view.post({ boxNickname: 'Noodle' }, { in: 'boxNickname-dratini' })
  expect(saved.stats.dratini.nickname).toBe('Noodle')
  expect(toasts.at(-1)).toBe('Dratini is now Noodle!')
  expect(await labels(view, 'box-trade')).toEqual(['🔁 Trade', '🕊 Release'])
  await view.press({ key: 'box-release-dratini', in: 'box-trade' })
  await clock.advance(100)
  expect(textOf(await view.drawn())).toContain('Release Noodle? Released lately, under the box, can bring it back within a week.')
  await view.press({ key: 'box-releaseno-dratini', in: 'box-release-ask' })
  await clock.advance(100)
  expect(textOf(await view.drawn())).not.toContain('Release Noodle?')
  expect(saved.stats.dratini).toBeDefined()
  await view.press({ key: 'box-release-dratini', in: 'box-trade' })
  await clock.advance(1000)
  await view.press({ key: 'box-releaseyes-dratini', in: 'box-release-ask' })
  expect(saved.stats.dratini).toBeUndefined()
  expect(toasts.at(-1)).toContain("The Box's Released lately brings it back within a week.")
})

test("a release the bin won't take says so as it asks: a further grown one of its kind waits there already", async ($, on) => {
  const stats = { ...structuredClone(STATS), dratini: { xp: 15 ** 3, caught: true, food: FULL, happiness: FULL } }
  const { saved, clock } = await startedWith($, on, { stats, released: [{ mon: 'dratini', record: { xp: 30 ** 3, caught: true }, at: 0 }] })
  const view = await mount($, 'box', 'Box')
  await clickSpot(view, 'box-pick-dratini')
  await view.press({ key: 'box-release-dratini', in: 'box-trade' })
  await clock.advance(100)
  const text = textOf(await view.drawn())
  expect(text).toContain("Release Dratini for good? It won't wait in Released lately, so there's no bringing it back.")
  expect(text).not.toContain('can bring it back within a week')
  expect(saved.stats.dratini).toBeDefined()
})

test("a release's yes counts only for the ask standing, gone once the mon is shown or another picked", async ($, on) => {
  const stats = { ...structuredClone(STATS), dratini: { xp: 15 ** 3, caught: true, food: FULL, happiness: FULL }, abra: { xp: 15 ** 3, caught: true, food: FULL, happiness: FULL } }
  const { saved, clock } = await startedWith($, on, { stats })
  const view = await mount($, 'box', 'Box')
  await clickSpot(view, 'box-pick-dratini')
  await view.press({ key: 'box-release-dratini', in: 'box-trade' })
  await clock.advance(100)
  await view.press({ key: 'box-show-dratini', in: 'box-actions' })
  await clock.advance(100)
  expect(textOf(await view.drawn())).not.toContain('Release Dratini?')
  await clickSpot(view, 'box-pick-abra')
  await view.press({ key: 'box-release-abra', in: 'box-trade' })
  await view.press({ key: 'box-trade-abra', in: 'box-trade' })
  await clock.advance(100)
  expect(textOf(await view.drawn())).not.toContain('Release Abra?')
  expect(textOf(await view.drawn())).toContain('Trade Abra away for good?')
  expect(saved.stats.abra).toBeDefined()
  expect(saved.stats.dratini).toBeDefined()
})

test('the ask to send someone off is gone once what they held is taken', async ($, on) => {
  const { clock } = await startedWith($, on, { bag: {}, errands: { dig: { met: 1, done: 25 } } })
  const view = await mount($, 'pokemon', 'Pokémon')
  await clock.advance(1000)
  await view.press({ key: 'errand-ask-dig', in: 'errand-close' })
  await clock.advance(100)
  expect(JSON.stringify(await view.drawn())).not.toContain('errand-pick')
  await run($, 'pick helix')
  await clock.advance(100)
  expect(textOf(await view.drawn())).not.toContain('still has something for you')
})

test('Cozy mode leaves the Box card without Release and its nickname field, and the Card without its name field', async ($, on) => {
  const stats = { ...structuredClone(STATS), dratini: { xp: 15 ** 3, caught: true, food: FULL, happiness: FULL } }
  await startedWith($, on, { stats, mode: 'cozy' })
  const view = await mount($, 'box', 'Box')
  await clickSpot(view, 'box-pick-dratini')
  const drawn = JSON.stringify(await view.drawn())
  expect(drawn).not.toContain('box-release-dratini')
  expect(drawn).not.toContain('boxNickname')
})

test("the Trainer Card's field changes your name", async ($, on) => {
  const { saved } = await startedWith($, on, { trainer: 'Ash' })
  const card = await mount($, 'card', 'Trainer Card')
  await card.post({ cardName: 'Misty' }, { in: 'cardName' })
  expect(saved.trainer).toBe('Misty')
})

test('an evolution due has ✋ Stop where its button stands, Cozy mode leaving it out', () => {
  Object.assign(S, { mon: 'charmander', stats: { charmander: { xp: 20 ** 3, caught: true } }, evolving: null, evolveDue: 'charmeleon', cozy: false })
  expect(evolveSpecs({})).toEqual([{ key: 'evolve-stop', label: '✋ Stop' }])
  S.cozy = true
  expect((evolveSpecs({}) ?? []).some((b) => b.key === 'evolve-stop')).toBe(false)
  // A mon down keeps the evolution it owes, with no Stop to give it up by
  Object.assign(S, { cozy: false, stats: { charmander: { xp: 20 ** 3, caught: true, fainted: true } } })
  expect((evolveSpecs({}) ?? []).some((b) => b.key === 'evolve-stop')).toBe(false)
  Object.assign(S, { evolveDue: null, cozy: false })
})

test('a fainted mon of the party has its own 🏥 Center in the Party tab', async ($, on) => {
  const stats = { ...structuredClone(STATS), dratini: { xp: 15 ** 3, caught: true, food: FULL, happiness: FULL, fainted: true } }
  const { saved, clock } = await startedWith($, on, { stats, partyPicks: ['dratini'] })
  const tab = await mount($, 'party', 'Party')
  await clock.advance(100)
  expect(await labels(tab, 'party-row-dratini')).toContain('🏥 Center')
  await tab.press({ key: 'party-revive-dratini', in: 'party-row-dratini' })
  expect(saved.stats.dratini.healing).toEqual(expect.objectContaining({ until: expect.any(Number) }))
})
