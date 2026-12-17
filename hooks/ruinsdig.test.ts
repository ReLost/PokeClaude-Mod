import { test, expect } from '../tests/kit.ts'
import { ANSWERED, nodesOf, propsOf, run } from '../tests/helpers.ts'
import { mount, startedWith, STATS, textOf } from '../tests/desktop.ts'
import { ranchCandidates } from './ranch.js'
import { atTheDig } from './status.js'
import { S } from './state.js'
import { MOSAIC_PIECE, MOSAIC_SIZE, ruinsRoom } from './ruins-art.js'
import { diggers, digLines, digView, pickHelper, readDig, registerLines, setMode, settleDigHelper } from './play/ruinsdig.js'
import { ELM_PANE_ID } from './play/paneids.js'
import { ruinsPicture } from './play/ruinspane.js'
import { gardenWorkOf } from './gardenwork.js'
import { settleGardenHelpers } from './play/gardenwork.js'
import { canDig, DIG_FIND_MS, digOf, digOn, findAt, isMosaicWhole, isRareFind, isResting, KNACKS, LAYERS, layerOf, MOSAIC_LAYER, MOSAIC_PIECES, nextHelper, ORNAMENTS, ornamentsOf, paceOf, pickFind, rankOf, restOf, staminaOf, strengthOf, withPiece } from './ruinsdig.js'

// The dig at the Ruins of Alph: dug by your work, a find about every three days of it, half again
// as fast with a helper from the Box, most finds put in the Bag quietly and the rare ones told

const CAUGHT = { seen: 1, caught: 1 }
const FULL = { value: 90, at: 0 }
// Unown A caught, Kabuto's panel awake, the party empty, at Trainer Lv. 5 with the Bag open and
// none of the Box borrowed by Professor Oak yet
const OPEN = { unown: { caught: { a: 1 }, shown: 'a', fullAt: null }, dex: { kabuto: CAUGHT, unown: CAUGHT }, trainerLevel: 5, showAll: false, mode: 'trainer', partyPicks: [], bag: {} }
// Geodude in the Box beside Haunter, on show
const GEODUDE = { stats: { ...STATS, geodude: { xp: 1000, food: FULL, happiness: FULL } } }
// And Graveler, evolved once
const GRAVELER = { stats: { ...GEODUDE.stats, graveler: { xp: 30000, food: FULL, happiness: FULL } } }
const HOUR = 60 * 60 * 1000
const almostDug = (extra = {}) => ({ alphDig: { worked: DIG_FIND_MS - 1000, helper: null, finds: [] }, ...extra })

// A find is rolled from the time it's dug at: the first time from noon on, a second at a time,
// whose find is the one wanted, with every ornament still missing and Kabuto's panel's letters but A,
// dug in the sand, as a dig with nothing found yet is
const NOON = new Date(2026, 11, 7, 12).getTime()
const MISSING = { ornaments: ORNAMENTS, letters: [...'bcdefghijk'] }
function noonFinding(wanted: (find) => boolean, missing = MISSING, layer = LAYERS[0]) {
  let at = NOON
  while (!wanted(findAt(at, missing, null, layer))) at += 1000
  return { now: at }
}
const turn = ($) => $.turn.complete(ANSWERED)
// The finds before the ancient floor
const MOSAIC_FROM = LAYERS.at(-1).at
// The tabs drawn again from now, by id, 'main' for the pane and the band
function tabsDrawn(on) {
  const drawn: string[] = []
  on('state.set', ($, e, next) => {
    if (e.key === 'tab') drawn.push(e.id)
    return next(e)
  })
  return drawn
}

test('a find is mostly Rare Candy, an Everstone, or a Revive, now and then a fossil or an ornament, rarely an evolution stone, Old Amber, or a letter stone', () => {
  const every = { ornaments: true, letters: true }
  const at = (roll: number, open = every) => pickFind(() => roll, open)
  expect(at(0)).toMatchObject({ item: 'Fire Stone' })
  expect(at(0.06)).toMatchObject({ item: 'Sun Stone' })
  expect(at(0.1)).toMatchObject({ item: 'Rare Candy' })
  expect(at(0.27)).toMatchObject({ item: 'Helix Fossil' })
  expect(at(0.45)).toMatchObject({ ornament: true })
  expect(at(0.54)).toMatchObject({ item: 'Old Amber' })
  expect(at(0.565)).toMatchObject({ letter: true })
  expect(at(0.7)).toMatchObject({ item: 'Everstone' })
  expect(at(0.9)).toMatchObject({ item: 'Revive' })
  // An evolution stone some one find in sixteen
  const stones = Array.from({ length: 1000 }, (_, i) => at(i / 1000)).filter((find) => find.item?.endsWith(' Stone')).length
  expect(stones).toBeLessThan(70)
  // Every ornament had and no letter left to call, neither comes
  const finds = Array.from({ length: 100 }, (_, i) => at(i / 100, { ornaments: false, letters: false }))
  expect(finds.some((find) => find.ornament || find.letter)).toBe(false)
  expect([{ item: 'Old Amber' }, { ornament: 'pot' }, { letter: 'b' }, { item: 'Rare Candy' }, { item: 'Helix Fossil' }].map(isRareFind)).toEqual([true, true, true, false, false])
  expect(['geodude', 'onix', 'sandslash', 'diglett', 'pikachu', 'haunter'].map(canDig)).toEqual([true, true, true, true, false, false])
  // Rolled from its time, an ornament or a letter one of those still missing
  const rolled = Array.from({ length: 400 }, (_, i) => findAt(NOON + i * 1000, { ornaments: ['bell'], letters: ['q'] }))
  expect(new Set(rolled.filter((find) => find.ornament).map((find) => find.ornament))).toEqual(new Set(['bell']))
  expect(new Set(rolled.filter((find) => find.letter).map((find) => find.letter))).toEqual(new Set(['q']))
  expect(findAt(NOON, MISSING)).toEqual(findAt(NOON, MISSING))
})

test('the dig as saved keeps to its range, anything else read as none', () => {
  expect(digOf('garbage')).toEqual({ worked: 0, helper: null, finds: [], found: 0, auto: true, helpers: {}, mosaic: [] })
  expect(digOf({ worked: -5, helper: 7, finds: [{ item: 'Potion', at: 1 }, { at: 'x' }, null, { ornament: 'vase', at: 2 }, { letter: 'q', at: 3 }] })).toEqual({ worked: 0, helper: null, finds: [{ item: 'Potion', at: 1 }, { letter: 'q', at: 3 }], found: 2, auto: true, helpers: {}, mosaic: [] })
  const kept = digOf({ auto: false, helpers: { geodude: { dug: 1e12, at: 5 }, onix: { dug: 'x', at: 1 }, golem: null, pikachu: { dug: 1, at: 1 } } })
  expect(kept.auto).toBe(false)
  expect(kept.helpers).toEqual({ geodude: { dug: staminaOf('geodude'), at: 5, total: 0 } })
  expect(digOf({ worked: DIG_FIND_MS * 3 }).worked).toBe(DIG_FIND_MS * 3)
  expect(ornamentsOf({ pot: 5, vase: 3, bell: 0 })).toEqual({ pot: 5 })
  expect(ornamentsOf([1])).toEqual({})
})

test('the dig goes on by your work, its find put in the Bag quietly', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, toasts } = await startedWith($, on, { ...OPEN, ...almostDug() }, {}, noonFinding((find) => find.item === 'Fire Stone'))
  await turn($)
  expect(saved.bag['Fire Stone']).toBe(1)
  expect(saved.alphDig.worked).toBe(ANSWERED.durationMs - 1000)
  expect(saved.alphDig.finds.map((find) => find.item)).toEqual(['Fire Stone'])
  expect(toasts.some((line) => line.includes('Fire Stone'))).toBe(false)
  // A turn short of a find just digs on
  await turn($)
  expect(saved.alphDig.worked).toBe(2 * ANSWERED.durationMs - 1000)
  expect(saved.bag['Fire Stone']).toBe(1)
})

test('a turn left waiting overnight, as on a question, digs an hour of work at most', { timeoutMs: 60000 }, async ($, on) => {
  const { saved } = await startedWith($, on, { ...OPEN, alphDig: { worked: 0, helper: null, finds: [], auto: false } }, {}, { now: NOON })
  await $.turn.complete({ ...ANSWERED, durationMs: 10 * HOUR })
  expect(saved.alphDig.worked).toBe(HOUR)
})

test('with the Ruins shut nothing is dug', { timeoutMs: 60000 }, async ($, on) => {
  const { saved } = await startedWith($, on, { ...OPEN, unown: { caught: {}, shown: null, fullAt: null } }, {}, { now: NOON })
  await turn($)
  expect(saved.alphDig).toBeUndefined()
})

test('a Ground or Rock helper from the Box digs faster by its power', { timeoutMs: 60000 }, async ($, on) => {
  const { saved } = await startedWith($, on, { ...OPEN, ...GEODUDE, alphDig: { worked: 0, helper: 'geodude', finds: [] } }, {}, { now: NOON })
  await turn($)
  expect(saved.alphDig.worked).toBe(ANSWERED.durationMs * paceOf(digOf({}), 'geodude'))
})

test('a helper in your party digs no more, still picked for when it is back in the Box', { timeoutMs: 60000 }, async ($, on) => {
  const { saved } = await startedWith($, on, { ...OPEN, ...GEODUDE, partyPicks: ['geodude'], alphDig: { worked: 0, helper: 'geodude', finds: [] } }, {}, { now: NOON })
  await turn($)
  expect(saved.alphDig).toEqual({ worked: ANSWERED.durationMs, helper: 'geodude', finds: [], found: 0, auto: true, helpers: {}, mosaic: [] })
})

test('an ornament dug up stands in the case in your room, told once, clear of the rest of the room', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, toasts } = await startedWith($, on, { ...OPEN, ...almostDug() }, {}, noonFinding((find) => find.ornament === 'idol'))
  await turn($)
  expect(Object.keys(saved.alphOrnaments)).toEqual(['idol'])
  expect(saved.alphDig.finds.map((find) => find.ornament)).toEqual(['idol'])
  expect(toasts.filter((line) => line.includes('an ancient ornament: Golden Unown idol!'))).toHaveLength(1)
  const room = await mount($, 'room', 'Your room', 80)
  const spots = propsOf(nodesOf(await room.drawn()).find((n) => n.type === 'Client' && propsOf(n).props?.spots)).props.spots
  const ornaments = spots.find((s) => s.press === 'room-thing:ornaments')
  expect(ornaments).toBeDefined()
  const overlaps = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
  expect(spots.filter((s) => s !== ornaments && overlaps(s, ornaments)).map((s) => s.press)).toEqual([])
})

test('a letter stone calls an Unown of a letter the panels awake still miss', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, toasts } = await startedWith($, on, { ...OPEN, ...almostDug() }, {}, noonFinding((find) => find.letter === 'k'))
  await turn($)
  expect(saved.alphDig.finds.map((find) => find.letter)).toEqual(['k'])
  expect(toasts.filter((line) => line.includes('the letter K came up at the dig') && line.includes('Unown K'))).toHaveLength(1)
})

test('Old Amber is told as it comes', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, toasts } = await startedWith($, on, { ...OPEN, ...almostDug() }, {}, noonFinding((find) => find.item === 'Old Amber'))
  await turn($)
  expect(saved.bag['Old Amber']).toBe(1)
  expect(toasts.filter((line) => line.includes('Old Amber') && line.includes('at the dig site of the Ruins of Alph'))).toHaveLength(1)
})

test('Cozy mode sets the dig aside with the Ruins: nothing dug, and /pokemon dig says so', { timeoutMs: 60000 }, async ($, on) => {
  const dig = almostDug()
  const { saved } = await startedWith($, on, { ...OPEN, ...dig, mode: 'cozy' }, {}, noonFinding((find) => find.item === 'Fire Stone'))
  await turn($)
  expect(saved.alphDig).toEqual(dig.alphDig)
  expect(saved.bag).toEqual({})
  expect(await run($, 'dig')).toContain('The Ruins of Alph are set aside in Cozy mode')
})

test("the Ruins' tab picks how the helpers dig with radio buttons, each mon by hand, drawing the tab alone and digging in the scene", { timeoutMs: 60000 }, async ($, on) => {
  const drawnTabs = tabsDrawn(on)
  const { saved, clock } = await startedWith($, on, { ...OPEN, ...GRAVELER, alphDig: { worked: DIG_FIND_MS / 2, helper: null, auto: false, finds: [{ item: 'Rare Candy', at: 1 }] } })
  const tab = await mount($, 'elm', 'Ruins of Alph', 80)
  const drawn = await tab.drawn()
  expect(textOf(drawn)).toContain('50% of the way to the next find')
  expect(textOf(drawn)).toContain('Latest finds: Rare Candy')
  // No ornament found yet, and no gallery of them
  expect(textOf(drawn)).not.toContain('Ancient ornaments')
  const buttonsOf = (tree, prefix) => propsOf(nodesOf(tree).find((n) => n.type === 'Client' && propsOf(n).props?.buttons?.some((b) => b.key.startsWith(prefix))) ?? { props: { props: { buttons: [] } } }).props.buttons
  expect(buttonsOf(drawn, 'ruins-mode:').map((b) => b.label)).toEqual(['○ 🔄 Take turns by themselves', '○ ✋ Picked by hand', '● 🚫 No helper'])
  expect(buttonsOf(drawn, 'ruins-dig:')).toEqual([])
  expect(textOf(drawn)).not.toContain('%,')
  expect(nodesOf(drawn).some((n) => n.type === 'Svg' && propsOf(n).isInteractive)).toBe(false)
  // The first press wakes your mon, which draws everything: a press changing nothing first
  await tab.press({ key: 'ruins-mode:none', in: 'ruins-mode' })
  await clock.advance(100)
  drawnTabs.length = 0
  // By hand: the next rested one picked, the fastest, each mon a button of its own
  await tab.press({ key: 'ruins-mode:manual', in: 'ruins-mode' })
  await clock.advance(100)
  expect(saved.alphDig).toMatchObject({ auto: false, helper: 'graveler' })
  expect(drawnTabs).toContain('elm')
  expect(drawnTabs).not.toContain('main')
  const byHand = await tab.drawn()
  expect(buttonsOf(byHand, 'ruins-dig:').map((b) => b.label)).toEqual(['○ Geodude', '● Graveler'])
  expect(textOf(byHand)).toContain('⛏️ Digging now: Graveler ▰▰▰▰▰')
  expect(propsOf(nodesOf(byHand).find((n) => n.type === 'Svg' && propsOf(n).isInteractive)).source).toContain('animateTransform')
  await tab.press({ key: 'ruins-dig:geodude', in: 'ruins-dig' })
  await clock.advance(100)
  expect(saved.alphDig.helper).toBe('geodude')
  // Taking turns: the fastest rested steps in at once; none, and the picture goes
  await tab.press({ key: 'ruins-mode:auto', in: 'ruins-mode' })
  await clock.advance(100)
  expect(saved.alphDig).toMatchObject({ auto: true, helper: 'geodude' })
  expect(buttonsOf(await tab.drawn(), 'ruins-dig:')).toEqual([])
  await tab.press({ key: 'ruins-mode:none', in: 'ruins-mode' })
  await clock.advance(100)
  expect(saved.alphDig).toMatchObject({ auto: false, helper: null })
  expect(nodesOf(await tab.drawn()).some((n) => n.type === 'Svg' && propsOf(n).isInteractive)).toBe(false)
})

test('/pokemon dig tells the dig and picks a helper, or none', { timeoutMs: 60000 }, async ($, on) => {
  const { saved } = await startedWith($, on, { ...OPEN, ...GEODUDE })
  expect(await run($, 'dig')).toContain('0% of the way to the next find')
  expect(await run($, 'dig pikachu')).toBe("pikachu can't help at the dig now: a Ground or Rock mon in your Box can, while it's out of your party, off the show, at no other job, and not down.")
  expect(await run($, 'dig Geodude')).toBe('Geodude helps at the dig now.')
  expect(saved.alphDig.helper).toBe('geodude')
  expect(await run($, 'dig')).toContain('⛏️ Digging now: Geodude ▰▰▰▰▰')
  expect(await run($, 'dig none')).toBe('The dig goes on without a helper.')
  expect(saved.alphDig.helper).toBeNull()
})

test('each kind digs by its own gifts: power for its pace, stamina before it tires, rest before it digs again; hours dug raise its rank', () => {
  const fresh = digOf({ helper: 'geodude', auto: false })
  const pct = (n: number) => Math.round(n * 100)
  expect(['geodude', 'graveler', 'golem', 'dugtrio', 'shuckle'].map((name) => pct(paceOf(fresh, name)))).toEqual([155, 170, 185, 200, 140])
  expect([staminaOf('diglett'), staminaOf('golem'), restOf('wooper'), restOf('rhydon')].map((ms) => ms / HOUR)).toEqual([6, 14, 6, 30])
  const stamina = staminaOf('geodude')
  const rest = restOf('geodude')
  const tired = digOn(fresh, stamina - HOUR, { diggers: ['geodude'], now: NOON })
  expect(tired.worked).toBe((stamina - HOUR) * paceOf(fresh, 'geodude'))
  expect(pct(strengthOf(tired, 'geodude', NOON))).toBe(pct(HOUR / stamina))
  const spent = digOn(tired, 2 * HOUR, { diggers: ['geodude'], now: NOON + HOUR })
  expect(isResting(spent, 'geodude', NOON + HOUR)).toBe(true)
  // Resting, picked by hand, it stays the helper while the dig goes at its own pace
  const meanwhile = digOn(spent, HOUR, { diggers: ['geodude'], now: NOON + 2 * HOUR })
  expect(meanwhile.helper).toBe('geodude')
  expect(meanwhile.worked - spent.worked).toBe(HOUR)
  expect(isResting(meanwhile, 'geodude', NOON + HOUR + rest)).toBe(false)
  expect(strengthOf(meanwhile, 'geodude', NOON + HOUR + rest)).toBe(1)
  // Partly spent and its rest gone by without digging, it's whole again
  expect(strengthOf(tired, 'geodude', NOON + rest)).toBe(1)
  // Its hours dug kept, those past its strength not, its rank rises with them, a tenth faster each
  expect(spent.helpers.geodude.total).toBe(stamina)
  expect(rankOf(spent, 'geodude').name).toBe('Novice')
  const digger = digOf({ helpers: { geodude: { dug: 0, at: 0, total: 20 * HOUR } } })
  expect(rankOf(digger, 'geodude').name).toBe('Digger')
  expect(pct(paceOf(digger, 'geodude'))).toBe(pct(1.55 * 1.1))
  expect(rankOf(digOf({ helpers: { geodude: { dug: 0, at: 0, total: 60 * HOUR } } }), 'geodude').name).toBe('Archaeologist')
})

test("a helper's knack turns up its finds twice as often", () => {
  const share = (knack, kind) => Array.from({ length: 1000 }, (_, i) => pickFind(() => i / 1000, { ornaments: true, letters: true }, knack)).filter(KNACKS[kind]).length
  expect(share('fossils', 'fossils')).toBeGreaterThan(share(null, 'fossils') * 1.7)
  expect(share('ornaments', 'ornaments')).toBeGreaterThan(share(null, 'ornaments') * 1.7)
  expect(share('candy', 'candy')).toBeGreaterThan(share(null, 'candy') * 1.5)
  expect(share('stones', 'fossils')).toBeLessThan(share(null, 'fossils'))
})

test('with the helpers rotating, one tiring hands over to the fastest rested, then the one with the most strength left', () => {
  const diggers = ['geodude', 'graveler', 'sandshrew', 'onix']
  const dig = digOf({ helper: 'geodude', helpers: { geodude: { dug: staminaOf('geodude') - HOUR, at: NOON }, graveler: { dug: staminaOf('graveler'), at: NOON } } })
  // Graveler, the fastest, rests: Onix and Sandshrew dig alike, Onix with more strength left
  const handed = digOn(digOf({ ...dig, helpers: { ...dig.helpers, sandshrew: { dug: HOUR, at: NOON } } }), HOUR, { diggers, now: NOON })
  expect(handed.helper).toBe('onix')
  expect(isResting(handed, 'geodude', NOON)).toBe(true)
  expect(nextHelper(handed, diggers, NOON + 30 * HOUR)).toBe('graveler')
  // None rested: the helper stays, resting; picked by hand, it stays too
  expect(digOn(dig, HOUR, { diggers: ['geodude', 'graveler'], now: NOON }).helper).toBe('geodude')
  expect(digOn({ ...dig, auto: false }, HOUR, { diggers, now: NOON }).helper).toBe('geodude')
})

test('a tired helper hands over at the turn it tires, 😴 by it picked by hand, and none at all digs alone', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...OPEN, ...GRAVELER, alphDig: { worked: 0, helper: 'geodude', finds: [], helpers: { geodude: { dug: staminaOf('geodude') - 1000, at: NOON, total: 20 * HOUR - 1000 } } } }, {}, { now: NOON })
  await turn($)
  expect(saved.alphDig.helper).toBe('graveler')
  expect(saved.alphDig.helpers.geodude.dug).toBe(staminaOf('geodude'))
  // Its hours reaching a rank, the journal tells it
  expect(JSON.stringify(saved.journal)).toContain('Geodude rises to Digger at the dig of the Ruins of Alph!')
  const tab = await mount($, 'elm', 'Ruins of Alph', 80)
  expect(textOf(await tab.drawn())).toContain('⛏️ Digging now: Graveler ▰▰▰▰▰')
  await tab.press({ key: 'ruins-mode:manual', in: 'ruins-mode' })
  await clock.advance(100)
  expect(saved.alphDig).toMatchObject({ auto: false, helper: 'graveler' })
  await tab.press({ key: 'ruins-dig:geodude', in: 'ruins-dig' })
  await clock.advance(100)
  expect(saved.alphDig).toMatchObject({ auto: false, helper: 'geodude' })
  const resting = await tab.drawn()
  expect(textOf(resting)).toContain('😴 Geodude is resting; the dig goes at its own pace meanwhile.')
  const picks = propsOf(nodesOf(resting).find((n) => n.type === 'Client' && propsOf(n).props?.buttons?.some((b) => b.key === 'ruins-dig:geodude'))).props.buttons
  expect(picks.map((b) => b.label)).toEqual(['● Geodude 😴', '○ Graveler'])
  expect(await run($, 'dig auto')).toBe('Your helpers take turns at the dig now, each resting as it tires.')
  expect(saved.alphDig).toMatchObject({ auto: true, helper: 'graveler' })
  expect(await run($, 'dig none')).toBe('The dig goes on without a helper.')
  expect(saved.alphDig).toMatchObject({ auto: false, helper: null })
  await turn($)
  expect(saved.alphDig.helper).toBeNull()
})

test("the diggers' register unfolds under the dig, each kind with its rank, what it does, and its gifts, and /pokemon dig list tells it", { timeoutMs: 60000 }, async ($, on) => {
  const { clock } = await startedWith($, on, { ...OPEN, ...GRAVELER, alphDig: { worked: 0, helper: 'graveler', finds: [], helpers: { geodude: { dug: staminaOf('geodude'), at: NOON, total: 60 * HOUR } } } }, {}, { now: NOON + HOUR })
  const tab = await mount($, 'elm', 'Ruins of Alph', 80)
  const foldOf = (tree) => propsOf(nodesOf(tree).find((n) => n.type === 'Client' && propsOf(n).props?.buttons?.some((b) => b.key === 'ruins-diggers-fold'))).props.buttons[0].label
  const shut = await tab.drawn()
  expect(foldOf(shut)).toBe("▸ 📒 Diggers' register 2/34")
  // In a frame of its own under the Unown Report, grey till every kind is in it
  const json = JSON.stringify(shut)
  expect(json.indexOf('ruins-diggers-fold')).toBeGreaterThan(json.indexOf('Unown Report'))
  expect(textOf(shut)).not.toContain('Geodude · Archaeologist')
  await tab.press({ key: 'ruins-diggers-fold', in: 'ruins-diggers-fold' })
  await clock.advance(100)
  const open = await tab.drawn()
  const text = textOf(open)
  expect(foldOf(open)).toBe("▾ 📒 Diggers' register 2/34")
  expect(text).toContain('Geodude · Archaeologist 😴')
  expect(text).toContain('Graveler · Novice ⛏️')
  // The one digging framed, so its gifts show at a glance
  expect(nodesOf(open).filter((n) => n.type === 'Box' && propsOf(n).borderColor === 'suggestion').map((n) => textOf(n))).toEqual(['Graveler · Novice ⛏️\n   ⛏️ ▰▰▰▱▱  💪 ▰▰▰▰▱  😴 ▰▰▱▱▱  🎯 stones'])
  expect(text).toContain('⛏️ ▰▰▰▱▱  💪 ▰▰▰▰▱  😴 ▰▰▱▱▱  🎯 stones')
  expect(text).toContain('❔ 32 more Ground or Rock kinds still to find for the register.')
  expect(await run($, 'dig list')).toContain('Geodude · Archaeologist 😴')
})

test('taking turns, with none digging yet, the fastest rested steps in before the turn is dug', () => {
  const dug = digOn(digOf({}), HOUR, { diggers: ['geodude', 'graveler'], now: NOON })
  expect(dug.helper).toBe('graveler')
  expect(dug.worked).toBe(HOUR * paceOf(dug, 'graveler'))
  expect(digOn(digOf({ auto: false }), HOUR, { diggers: ['geodude'], now: NOON })).toMatchObject({ helper: null, worked: HOUR })
})

test('the helper digging stays off the Ranch while the Ruins are open, and Cozy mode, shutting them, has it back', () => {
  Object.assign(S, { stats: { geodude: { xp: 1000 }, sandshrew: { xp: 1000 } }, mon: 'haunter', buddies: [], tick: 0, cozy: false, alphDebug: false, labAway: null, unown: { caught: { a: 1 }, shown: 'a', fullAt: null }, unownPreview: null, digHelper: 'geodude' })
  expect(ranchCandidates()).toEqual(['sandshrew'])
  Object.assign(S, { stats: { ...S.stats }, cozy: true })
  expect(ranchCandidates()).toEqual(['geodude', 'sandshrew'])
})

test('a mon fainted, healing, or kept on the Ranch never helps at the dig', { timeoutMs: 60000 }, async ($, on) => {
  const stats = {
    ...STATS,
    geodude: { xp: 1000, food: FULL, happiness: FULL, fainted: true },
    graveler: { xp: 30000, food: FULL, happiness: FULL, healing: { from: NOON, until: NOON + 10 * HOUR } },
    golem: { xp: 90000, food: FULL, happiness: FULL },
    onix: { xp: 1000, food: FULL, happiness: FULL },
  }
  const { saved } = await startedWith($, on, { ...OPEN, stats, ranchKept: 'golem', alphDig: { worked: 0, helper: null, finds: [] } }, {}, { now: NOON })
  await turn($)
  expect(saved.alphDig.helper).toBe('onix')
})

test('a helper evolving digs on as what it became, its hours and its pick with it', { timeoutMs: 60000 }, async ($, on) => {
  const stats = { ...STATS, geodude: { xp: 30 ** 3, caught: true, food: FULL, happiness: FULL, evolveOwed: 'graveler' } }
  const helpers = { geodude: { dug: 0, at: NOON, total: 60 * HOUR } }
  const { saved, clock } = await startedWith($, on, { ...OPEN, stats, mon: 'geodude', alphDig: { worked: 0, helper: 'geodude', auto: false, finds: [], helpers } }, {}, { now: NOON })
  await clock.advance(30000)
  expect(saved.stats.graveler).toBeDefined()
  expect(saved.alphDig).toMatchObject({ helper: 'graveler', auto: false, helpers: { graveler: helpers.geodude } })
  expect(saved.alphDig.helpers.geodude).toBeUndefined()
})

test('picked by hand with every helper resting, the first is picked, resting; taking turns, the tab says none steps in till one is rested', { timeoutMs: 60000 }, async ($, on) => {
  const { saved } = await startedWith($, on, { ...OPEN, ...GEODUDE, alphDig: { worked: 0, helper: null, auto: true, finds: [], helpers: { geodude: { dug: staminaOf('geodude'), at: NOON, total: 0 } } } }, {}, { now: NOON + HOUR })
  expect(await run($, 'dig')).toContain('😴 Every helper is resting; the first one rested steps in as a turn ends.')
  expect(await run($, 'dig')).not.toContain('A helper steps in')
  await run($, 'dig none')
  expect(await run($, 'dig manual')).toBe('The helper you pick keeps to the dig now, resting as it tires.')
  expect(saved.alphDig).toMatchObject({ auto: false, helper: 'geodude' })
  expect(await run($, 'dig')).toContain('😴 Geodude is resting')
})

test('with no mon that could help, /pokemon dig manual and auto say what could', { timeoutMs: 60000 }, async ($, on) => {
  await startedWith($, on, OPEN, {}, { now: NOON })
  expect(await run($, 'dig manual')).toBe('A Ground or Rock mon in your Box, out of your party, could help at the dig.')
  expect(await run($, 'dig auto')).toBe('A Ground or Rock mon in your Box, out of your party, could help at the dig.')
})

test('the helper picked by hand gone to your party is told away from the dig', { timeoutMs: 60000 }, async ($, on) => {
  await startedWith($, on, { ...OPEN, ...GRAVELER, partyPicks: ['geodude'], alphDig: { worked: 0, helper: 'geodude', auto: false, finds: [] } }, {}, { now: NOON })
  expect(await run($, 'dig')).toContain('🚶 Geodude is away from the dig; it helps again once it can.')
})

test('a letter stone never rolls a letter an Unown is already on its way with', { timeoutMs: 60000 }, async ($, on) => {
  const { saved } = await startedWith($, on, { ...OPEN, ...almostDug(), alphDue: ['k'] }, {}, { surfaces: [], ...noonFinding((find) => find.letter === 'k') })
  await turn($)
  const [find] = saved.alphDig.finds
  expect(find.letter).toBeDefined()
  expect(find.letter).not.toBe('k')
})

test('as a session loads, the helper digging is the one picked in your Box, rested', () => {
  Object.assign(S, { ...DIG_STATE, stats: { geodude: { xp: 1000 }, graveler: { xp: 30000 } } })
  const saved = (helper) => ({ helper, auto: false, helpers: { geodude: { dug: staminaOf('geodude'), at: NOON, total: 0 } } })
  const helperOf = (helper) => {
    S.ruinsDig = digOf(saved(helper))
    settleDigHelper()
    return S.digHelper
  }
  expect(helperOf('graveler')).toBe('graveler')
  expect(helperOf('geodude')).toBeNull()
  expect(helperOf('onix')).toBeNull()
})

test("a mon away at Professor Oak's Lab never digs, nor can it be picked, and he never borrows the one digging", { timeoutMs: 60000 }, async ($, on) => {
  const specimen = { name: 'graveler', until: NOON + 20 * HOUR, last: '2026-12-07' }
  const away = await startedWith($, on, { ...OPEN, ...GRAVELER, trainerLevel: 6, specimen, alphDig: { worked: 0, helper: 'graveler', auto: true, finds: [] } }, {}, { now: NOON })
  await turn($)
  expect(away.saved.specimen.name).toBe('graveler')
  expect(away.saved.alphDig.helper).toBe('geodude')
  expect(await run($, 'dig graveler')).toBe("graveler can't help at the dig now: a Ground or Rock mon in your Box can, while it's out of your party, off the show, at no other job, and not down.")
})

test('a mon Professor Oak asks for stays free to be sent, never taken to dig meanwhile', { timeoutMs: 60000 }, async ($, on) => {
  const specimen = { name: 'graveler', askedAt: NOON - HOUR, last: '2026-12-07' }
  const { saved } = await startedWith($, on, { ...OPEN, ...GRAVELER, trainerLevel: 6, specimenAsk: true, specimen, alphDig: { worked: 0, helper: null, auto: true, finds: [] } }, {}, { now: NOON })
  await turn($)
  expect(saved.specimen).toMatchObject({ name: 'graveler', askedAt: NOON - HOUR })
  expect(saved.alphDig.helper).toBe('geodude')
  expect(await run($, 'specimen send')).toContain("Graveler went to Professor Oak's Lab for a day of study.")
})

test('Professor Oak borrows a mon of the Box other than the one digging', { timeoutMs: 60000 }, async ($, on) => {
  const { saved } = await startedWith($, on, { ...OPEN, ...GRAVELER, trainerLevel: 6, alphDig: { worked: 0, helper: 'graveler', auto: true, finds: [] } }, {}, { now: NOON })
  await turn($)
  expect(saved.specimen.name).toBe('geodude')
  expect(saved.alphDig.helper).toBe('graveler')
})

test('the ornaments dug up fill a gallery of their own under the dig, folded till clicked, those still to find in shadow, gold once all are found', { timeoutMs: 60000 }, async ($, on) => {
  const { clock } = await startedWith($, on, { ...OPEN, alphOrnaments: { idol: NOON, bell: NOON } }, {}, { now: NOON })
  const tab = await mount($, 'elm', 'Ruins of Alph', 80)
  const foldOf = (tree) => propsOf(nodesOf(tree).find((n) => n.type === 'Client' && propsOf(n).props?.buttons?.some((b) => b.key === 'ruins-ornaments-fold'))).props.buttons[0].label
  const pictures = (tree) => nodesOf(tree).filter((n) => n.type === 'Svg' && propsOf(n).width === 40).map((n) => propsOf(n).alt)
  const shut = await tab.drawn()
  expect(foldOf(shut)).toBe('▸ 🏺 Ancient ornaments 2/8')
  expect(pictures(shut)).toEqual([])
  await tab.press({ key: 'ruins-ornaments-fold', in: 'ruins-ornaments-fold' })
  await clock.advance(100)
  const open = await tab.drawn()
  expect(foldOf(open)).toBe('▾ 🏺 Ancient ornaments 2/8')
  expect(pictures(open)).toEqual(['?', '?', 'Bronze bell', '?', '?', '?', 'Golden Unown idol', '?'])
  expect(textOf(open)).toContain('Each one found stands in the glass case in your room too.')
})

test('every ornament found, the gallery gets its ✓ and a gold frame', { timeoutMs: 60000 }, async ($, on) => {
  await startedWith($, on, { ...OPEN, alphOrnaments: Object.fromEntries(ORNAMENTS.map((key) => [key, NOON])) }, {}, { now: NOON })
  const tab = await mount($, 'elm', 'Ruins of Alph', 80)
  const drawn = await tab.drawn()
  const frame = nodesOf(drawn).find((n) => n.type === 'Box' && JSON.stringify(n).includes('ruins-ornaments-fold') && propsOf(n).borderStyle === 'round' && !JSON.stringify(n).includes('ruins-dig'))
  expect(propsOf(frame).borderColor).toBe('warning')
  expect(JSON.stringify(frame)).toContain('🏺 Ancient ornaments 8/8 ✓')
})

test('the pit goes down a layer as finds come up, a dig saved before they were counted starting from those it kept', () => {
  expect([0, 2, 3, 8, 9, 18, 19, 500].map(layerOf)).toEqual([0, 0, 1, 1, 2, 2, 3, 3])
  const finds = Array.from({ length: 4 }, (_, i) => ({ item: 'Rare Candy', at: i + 1 }))
  expect(digOf({ finds }).found).toBe(4)
  expect(digOf({ finds, found: 30 }).found).toBe(30)
  expect(digOf({ finds, found: 1 }).found).toBe(4)
  expect(digOf({ finds, found: 'x' }).found).toBe(4)
})

test('each layer turns up its own finds more often: sand stones and candy, bedrock fossils, the ancient floor ornaments, letter stones and Old Amber', () => {
  const kinds = { ...KNACKS, letters: (find) => Boolean(find.letter), amber: (find) => find.item === 'Old Amber' }
  const share = (layer, kind) => Array.from({ length: 2000 }, (_, i) => pickFind(() => i / 2000, { ornaments: true, letters: true }, null, LAYERS[layer])).filter(kinds[kind]).length
  // Clay as the finds were before the layers; the ancient floor's favours weigh in more of the
  // whole, so a little short of twice
  expect(share(1, 'fossils')).toBe(Array.from({ length: 2000 }, (_, i) => pickFind(() => i / 2000, { ornaments: true, letters: true })).filter(KNACKS.fossils).length)
  expect(share(0, 'stones')).toBeGreaterThan(share(1, 'stones'))
  expect(share(0, 'candy')).toBeGreaterThan(share(1, 'candy'))
  expect(share(0, 'ornaments')).toBeLessThan(share(1, 'ornaments') * 0.6)
  expect(share(2, 'fossils')).toBeGreaterThan(share(1, 'fossils') * 1.7)
  expect(share(3, 'ornaments')).toBeGreaterThan(share(1, 'ornaments') * 1.5)
  expect(share(3, 'letters')).toBeGreaterThan(share(1, 'letters') * 1.5)
  expect(share(3, 'amber')).toBeGreaterThan(share(1, 'amber') * 1.5)
  // A helper's knack on top of the layer's
  const fossils = (knack) => Array.from({ length: 2000 }, (_, i) => pickFind(() => i / 2000, { ornaments: true, letters: true }, knack, LAYERS[2])).filter(KNACKS.fossils).length
  expect(fossils('fossils')).toBeGreaterThan(fossils(null))
})

test('a find counts toward the next layer, the one reached told in the journal with what it turns up, and the tab, the scene and /pokemon dig show the layer', { timeoutMs: 60000 }, async ($, on) => {
  const finds = [1, 2].map((at) => ({ item: 'Rare Candy', at }))
  const { saved, toasts } = await startedWith($, on, { ...OPEN, alphDig: { worked: DIG_FIND_MS - 1000, helper: null, finds, found: 2 } }, {}, noonFinding((find) => find.item === 'Fire Stone'))
  await turn($)
  expect(saved.alphDig.found).toBe(3)
  expect(JSON.stringify(saved.journal)).toContain('The dig at the Ruins of Alph reached a new layer: Clay! A little of everything turns up here.')
  expect(toasts.some((line) => line.includes('new layer'))).toBe(false)
  const text = await run($, 'dig')
  expect(text).toContain('🟫 Layer 2/4: Clay · next, Bedrock, after 6 more finds')
  expect(text).toContain('A little of everything turns up here.')
  // A turn short of a find tells no layer again
  await turn($)
  expect(JSON.stringify(saved.journal).match(/reached a new layer/g)).toHaveLength(1)
  const tab = await mount($, 'elm', 'Ruins of Alph', 80)
  expect(textOf(await tab.drawn())).toContain('🟫 Layer 2/4: Clay · next, Bedrock, after 6 more finds')
})

test('one find short of the next layer the tab says so, and the deepest says it is', { timeoutMs: 60000 }, async ($, on) => {
  const { saved } = await startedWith($, on, { ...OPEN, alphDig: { worked: 0, helper: null, finds: [], found: 8 } }, {}, { now: NOON })
  expect(await run($, 'dig')).toContain('🟫 Layer 2/4: Clay · next, Bedrock, after one more find')
  saved.alphDig = { ...saved.alphDig, found: 40 }
  const text = await run($, 'dig')
  expect(text).toContain('🟪 Layer 4/4: Ancient floor · the deepest')
  expect(text).toContain('Ornaments, letter stones and Old Amber turn up twice as often here.')
})

test('the scene shows the pit as deep as the layer dug: a ladder from the bedrock on, and a lantern on the ancient floor, lit at night', () => {
  const room = (layer, sky = 'day') => ruinsRoom({ sky, rain: false, frame: 0, chambers: {}, letters: [], layer })
  const LADDER = '#8a5a30'
  const LANTERN = '#4a3a2a'
  expect([0, 1, 2, 3].map((layer) => room(layer).back.includes(LADDER))).toEqual([false, false, true, true])
  expect([0, 1, 2, 3].map((layer) => room(layer).back.includes(LANTERN))).toEqual([false, false, false, true])
  expect(new Set([0, 1, 2, 3].map((layer) => room(layer).back)).size).toBe(4)
  expect(room(3, 'night').glow).toContain(LANTERN)
  expect(room(2, 'night').glow ?? '').not.toContain(LANTERN)
  expect(room(3, 'day').glow).toBeNull()
})

test('a helper digs at its pace only as far as its strength lasts, the rest of the turn at your own, and only that counts to its rank', () => {
  const dig = digOn(digOf({}), 30 * HOUR, { diggers: ['dugtrio'], now: NOON })
  const strong = staminaOf('dugtrio')
  expect(dig.worked).toBe(strong * paceOf(digOf({}), 'dugtrio') + (30 * HOUR - strong))
  expect(dig.helpers.dugtrio).toEqual({ dug: strong, at: NOON, total: strong })
})

test('a helper that last dug ahead of the clock, set wrong once, is rested', () => {
  const dig = digOf({ helpers: { geodude: { dug: staminaOf('geodude'), at: NOON + 100 * HOUR, total: 0 } } })
  expect(isResting(dig, 'geodude', NOON)).toBe(false)
  expect(strengthOf(dig, 'geodude', NOON)).toBe(1)
})

test('the work past a find carries on to the next turn, one find a turn', { timeoutMs: 60000 }, async ($, on) => {
  const { saved } = await startedWith($, on, { ...OPEN, alphDig: { worked: 2 * DIG_FIND_MS, helper: null, finds: [] } }, {}, { now: NOON })
  await turn($)
  expect(saved.alphDig.finds).toHaveLength(1)
  expect(saved.alphDig.worked).toBe(DIG_FIND_MS + ANSWERED.durationMs)
  await turn($)
  expect(saved.alphDig.finds).toHaveLength(2)
  expect(saved.alphDig.worked).toBe(2 * ANSWERED.durationMs)
})

test('work carried well past a find, after a long turn, shows as the whole way, /pokemon dig still told', { timeoutMs: 60000 }, async ($, on) => {
  const { saved } = await startedWith($, on, { ...OPEN, alphDig: { worked: 2.5 * DIG_FIND_MS, helper: null, finds: [] } }, {}, { now: NOON })
  await turn($)
  expect(saved.alphDig.worked).toBeGreaterThan(1.1 * DIG_FIND_MS)
  expect(await run($, 'dig')).toContain('⛏️ ██████████ 100% of the way to the next find')
})

const DIG_STATE = { stats: { geodude: { xp: 1000 }, sandshrew: { xp: 1000 } }, mon: 'haunter', buddies: [], crew: [], partyPicks: [], partyAgents: {}, sessionsOpen: [], tick: 0, cozy: false, alphDebug: false, labAway: null, labAsking: null, ranchKept: null, shownLast: null, unown: { caught: { a: 1 }, shown: 'a', fullAt: null }, unownPreview: null, nowMs: NOON }

test('a mon kept on the Ranch, given to an agent type, out for a subagent, out on the scene beside the one shown, or on show in another session never digs, and the one kept leaves the dig for the Ranch once settled', () => {
  Object.assign(S, { ...DIG_STATE, ruinsDig: digOf({ helper: 'geodude', auto: false }) })
  settleDigHelper()
  expect(atTheDig('geodude')).toBe(true)
  expect(ranchCandidates()).toEqual(['sandshrew'])
  Object.assign(S, { ranchKept: 'geodude', stats: { ...S.stats } })
  settleDigHelper()
  expect(atTheDig('geodude')).toBe(false)
  expect(ranchCandidates()).toContain('geodude')
  for (const away of [{ partyAgents: { explore: 'geodude' } }, { crew: [{ mon: 'geodude' }] }, { buddies: [{ name: 'geodude' }] }, { shownLast: 'geodude' }]) {
    Object.assign(S, { ...DIG_STATE, ...away, ruinsDig: digOf({ helper: 'geodude', auto: false }) })
    expect(diggers()).toEqual(['sandshrew'])
  }
})

test("the dig read again, as the sessions' sync does, brings the helper another session picked, and the mon on show there while it's open", async () => {
  Object.assign(S, { ...DIG_STATE, sessionsOpen: ['a', 'b'], ruinsDig: null, digHelper: null })
  const store = { alphDig: { helper: 'geodude', auto: false }, mon: 'sandshrew' }
  const $ = { store: { get: async (key) => store[key] } }
  await readDig($)
  expect(S.digHelper).toBe('geodude')
  expect(S.shownLast).toBe('sandshrew')
  expect(diggers()).toEqual(['geodude'])
  S.sessionsOpen = ['a']
  await readDig($)
  expect(S.shownLast).toBeNull()
  expect(diggers()).toEqual(['geodude', 'sandshrew'])
})

test('picked by hand again while the one picked is away, the pick is kept for when it is back', async () => {
  Object.assign(S, { ...DIG_STATE, labAsking: 'geodude', ruinsDig: null })
  const store = { alphDig: { worked: 0, helper: 'geodude', auto: false, finds: [] } }
  const $ = { store: { get: async (key) => store[key], set: async (key, value) => void (store[key] = value), delete: async (key) => void delete store[key] } }
  await setMode($, 'manual')
  expect(store.alphDig.helper).toBe('geodude')
  expect(S.digHelper).toBeNull()
})

test("the helper settling to another draws the Ruins' tab again, the same one never", () => {
  Object.assign(S, { ...DIG_STATE, ruinsDig: digOf({ helper: 'geodude', auto: false }), digHelper: null })
  const draws = () => S.tabDraws.get(ELM_PANE_ID) ?? 0
  const before = draws()
  settleDigHelper()
  expect(S.digHelper).toBe('geodude')
  expect(draws()).toBe(before + 1)
  settleDigHelper()
  expect(draws()).toBe(before + 1)
  S.ranchKept = 'geodude'
  settleDigHelper()
  expect(S.digHelper).toBeNull()
  expect(draws()).toBe(before + 2)
})

test('the bar never shows more than the whole way to the next find', async () => {
  Object.assign(S, { ...DIG_STATE, ruinsDig: null })
  const store = { alphDig: { worked: 1.3 * DIG_FIND_MS, helper: null, finds: [] } }
  const dig = await digView({ store: { get: async (key) => store[key] } })
  expect(dig.share).toBe(1)
  expect(digLines(dig)[0]).toBe('⛏️ ██████████ 100% of the way to the next find')
})

test('a button for a mon that can no longer help changes nothing', async () => {
  Object.assign(S, { ...DIG_STATE, ruinsDig: null })
  const store = { alphDig: { worked: 0, helper: 'geodude', auto: false, finds: [] } }
  const $ = { store: { get: async (key) => store[key], set: async (key, value) => void (store[key] = value), delete: async (key) => void delete store[key] } }
  expect(await pickHelper($, 'onix')).toBeNull()
  expect(store.alphDig).toEqual({ worked: 0, helper: 'geodude', auto: false, finds: [] })
  expect(await pickHelper($, 'sandshrew')).toBe('sandshrew')
  expect(store.alphDig.helper).toBe('sandshrew')
})

test("a pick saved as another session's find lands keeps the find, the pick made again on it", async () => {
  Object.assign(S, { ...DIG_STATE, ruinsDig: null })
  const found = { worked: 0, helper: 'geodude', auto: false, finds: [{ item: 'Fire Stone', at: NOON }], found: 1 }
  const store: Record<string, any> = { alphDig: { worked: 19 * HOUR, helper: 'geodude', auto: false, finds: [], found: 0 } }
  let reads = 0
  // The other session's find saved between this one's reading the dig and its claim
  const get = async (key) => {
    if (key === 'alphDig' && ++reads === 2) store.alphDig = found
    return store[key]
  }
  const $ = { store: { get, set: async (key, value) => void (store[key] = value), delete: async (key) => void delete store[key] } }
  expect(await pickHelper($, 'sandshrew')).toBe('sandshrew')
  expect(store.alphDig).toMatchObject({ helper: 'sandshrew', found: 1, finds: found.finds })
})

test('while a backup is being written back, a pick or a mode changes nothing', async () => {
  Object.assign(S, { ...DIG_STATE, ruinsDig: null })
  const store = { alphDig: { worked: 0, helper: 'geodude', auto: false, finds: [] }, restoredAt: { restoring: NOON, slot: 'b1' } }
  const $ = { store: { get: async (key) => store[key], set: async (key, value) => void (store[key] = value), delete: async (key) => void delete store[key] } }
  await pickHelper($, 'sandshrew')
  await setMode($, 'auto')
  expect(store.alphDig).toEqual({ worked: 0, helper: 'geodude', auto: false, finds: [] })
})

test('one picked by hand and gone from the Box for good has the helpers take turns again', { timeoutMs: 60000 }, async ($, on) => {
  const { saved } = await startedWith($, on, { ...OPEN, ...GRAVELER, alphDig: { worked: 0, helper: 'onix', auto: false, finds: [] } }, {}, { now: NOON })
  const text = await run($, 'dig')
  expect(text).toContain('🔄 Your helpers take turns by themselves')
  expect(text).not.toContain('away from the dig')
  await turn($)
  expect(saved.alphDig).toMatchObject({ auto: true, helper: 'graveler' })
})

test('with no mon that may help, /pokemon dig manual leaves the dig as it was', { timeoutMs: 60000 }, async ($, on) => {
  const { saved } = await startedWith($, on, { ...OPEN, alphDig: { worked: 0, helper: null, auto: true, finds: [] } }, {}, { now: NOON })
  expect(await run($, 'dig manual')).toBe('A Ground or Rock mon in your Box, out of your party, could help at the dig.')
  expect(saved.alphDig.auto).toBe(true)
})

test("the helper's picture stays the same while the tab's data is, so the scene's frames never start its loop over", () => {
  Object.assign(S, { ...DIG_STATE, caughtKinds: ['kabuto', 'unown'], ruinsDigDrawn: null })
  const elements = new Proxy({}, { get: (_, type) => (props) => ({ type, props }) })
  const data = { report: S.unown, words: {}, dig: { helper: 'geodude', found: 0, mosaic: [] } }
  const moving = () => JSON.stringify(ruinsPicture(elements, data, 80)).match(/animateTransform[^>]*begin=\\"([-\d.]+)s/)?.[1]
  const first = moving()
  expect(first).toBeDefined()
  S.nowMs += 1500
  expect(moving()).toBe(first)
  expect(JSON.stringify(ruinsPicture(elements, { ...data }, 80))).not.toContain('begin=\\"' + first + 's')
})

test("the diggers' register sorts by each gift, best first, by knack, or by hours dug, kinds alike in the Pokédex's order", async () => {
  Object.assign(S, { ...DIG_STATE, stats: { sandshrew: { xp: 1000 }, geodude: { xp: 1000 }, onix: { xp: 1000 } }, ruinsDig: null })
  const store = { alphDig: { worked: 0, helper: null, auto: false, finds: [], helpers: { onix: { dug: 0, at: NOON - 40 * HOUR, total: 30 * HOUR }, geodude: { dug: 0, at: NOON - 40 * HOUR, total: 60 * HOUR } } } }
  const dig = await digView({ store: { get: async (key) => store[key] } })
  const order = (by?) => registerLines(dig, by).map((line) => line.match(/^(\w+) · /)?.[1]).filter(Boolean)
  expect(order()).toEqual(['Sandshrew', 'Geodude', 'Onix'])
  expect(order('power')).toEqual(['Sandshrew', 'Onix', 'Geodude'])
  expect(order('stamina')).toEqual(['Onix', 'Geodude', 'Sandshrew'])
  expect(order('rest')).toEqual(['Sandshrew', 'Onix', 'Geodude'])
  expect(order('knack')).toEqual(['Geodude', 'Onix', 'Sandshrew'])
  expect(order('rank')).toEqual(['Geodude', 'Onix', 'Sandshrew'])
})

test("the register's radio buttons sort it in the tab, drawing the tab alone, and /pokemon dig list sorts it by a word", { timeoutMs: 60000 }, async ($, on) => {
  const drawn = tabsDrawn(on)
  const { clock } = await startedWith($, on, { ...OPEN, ...GRAVELER, alphDig: { worked: 0, helper: null, auto: false, finds: [], helpers: { geodude: { dug: 0, at: NOON - 40 * HOUR, total: 60 * HOUR } } } }, {}, { now: NOON })
  const tab = await mount($, 'elm', 'Ruins of Alph', 80)
  await tab.press({ key: 'ruins-diggers-fold', in: 'ruins-diggers-fold' })
  await clock.advance(100)
  const before = textOf(await tab.drawn())
  expect(before).toContain('Sort by:')
  expect(before.indexOf('Geodude · ')).toBeLessThan(before.indexOf('Graveler · '))
  const from = drawn.length
  await tab.press({ key: 'ruins-diggers-sort:stamina', in: 'ruins-diggers-sort' })
  await clock.advance(100)
  const after = textOf(await tab.drawn())
  expect(after.indexOf('Graveler · ')).toBeLessThan(after.indexOf('Geodude · '))
  expect(drawn.slice(from)).toEqual(['elm'])
  const listed = (words) => run($, 'dig ' + words)
  const stamina = await listed('list stamina')
  expect(stamina.indexOf('Graveler · ')).toBeLessThan(stamina.indexOf('Geodude · '))
  const rank = await listed('list Rank')
  expect(rank.indexOf('Geodude · ')).toBeLessThan(rank.indexOf('Graveler · '))
  expect(await listed('list colour')).toBe('The register sorts by dex, power, stamina, rest, knack, rank.')
})

test('the mosaic on the ancient floor comes a piece a find, each at random among those still hidden, kept as saved', () => {
  let mosaic = []
  for (const random of [0.99, 0, 0.5]) mosaic = withPiece(mosaic, mosaic.length + 1, random)
  expect(mosaic).toEqual([{ piece: 11, at: 1 }, { piece: 0, at: 2 }, { piece: 6, at: 3 }])
  for (let i = 0; i < 20; i++) mosaic = withPiece(mosaic, i + 10, 0.3)
  expect(mosaic).toHaveLength(MOSAIC_PIECES)
  expect(new Set(mosaic.map(({ piece }) => piece)).size).toBe(MOSAIC_PIECES)
  expect(isMosaicWhole(mosaic)).toBe(true)
  expect(withPiece(mosaic, 99, 0.5)).toBe(mosaic)
  // As saved: each piece once, in range, with its time; a dig saved before it has none
  expect(digOf({ mosaic: [{ piece: 3, at: 1 }, { piece: 3, at: 2 }, { piece: 12, at: 3 }, { piece: 1 }, 'x'] }).mosaic).toEqual([{ piece: 3, at: 1 }])
  expect(digOf({}).mosaic).toEqual([])
})

test('a find on the ancient floor uncovers a piece; the tab folds the mosaic open and /pokemon dig tells it', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...OPEN, ...almostDug(), alphDig: { worked: DIG_FIND_MS - 1000, helper: null, finds: [], found: MOSAIC_FROM } }, {}, { now: NOON })
  await turn($)
  expect(saved.alphDig.found).toBe(MOSAIC_FROM + 1)
  expect(saved.alphDig.mosaic).toHaveLength(1)
  expect(saved.alphDig.mosaic[0].at).toBeGreaterThanOrEqual(NOON)
  expect(await run($, 'dig')).toContain('🧩 Ancient mosaic 1/12')
  const tab = await mount($, 'elm', 'Ruins of Alph', 80)
  const foldOf = (tree) => propsOf(nodesOf(tree).find((n) => n.type === 'Client' && propsOf(n).props?.buttons?.some((b) => b.key === 'ruins-mosaic-fold'))).props.buttons[0].label
  expect(foldOf(await tab.drawn())).toBe('▸ 🧩 Ancient mosaic 1/12')
  await tab.press({ key: 'ruins-mosaic-fold', in: 'ruins-mosaic-fold' })
  await clock.advance(100)
  const open = await tab.drawn()
  expect(foldOf(open)).toBe('▾ 🧩 Ancient mosaic 1/12')
  expect(nodesOf(open).some((n) => n.type === 'Svg' && propsOf(n).alt === '🧩 Ancient mosaic 1/12')).toBe(true)
  expect(textOf(open)).toContain('Each find on the ancient floor uncovers a piece of it.')
})

test('the find that reaches the ancient floor uncovers no piece yet, the mosaic shown from then on, and none above it', { timeoutMs: 60000 }, async ($, on) => {
  const { saved } = await startedWith($, on, { ...OPEN, alphDig: { worked: DIG_FIND_MS - 1000, helper: null, finds: [], found: MOSAIC_FROM - 1 } }, {}, { now: NOON })
  await turn($)
  expect(saved.alphDig.mosaic).toEqual([])
  expect(await run($, 'dig')).toContain('🧩 Ancient mosaic 0/12')
  saved.alphDig = { ...saved.alphDig, found: MOSAIC_FROM - 1 }
  expect(await run($, 'dig')).not.toContain('🧩')
  const tab = await mount($, 'elm', 'Ruins of Alph', 80)
  expect(JSON.stringify(await tab.drawn())).not.toContain('ruins-mosaic-fold')
})

test('the piece a find uncovers is picked at random, so each dig fills the mosaic in an order of its own', { timeoutMs: 60000 }, async ($, on) => {
  const dug = { worked: DIG_FIND_MS - 1000, helper: null, finds: [], found: MOSAIC_FROM }
  const { saved, clock } = await startedWith($, on, { ...OPEN, alphDig: dug }, {}, { now: NOON })
  const pieces = new Set()
  for (let i = 0; i < 8; i++) {
    saved.alphDig = { ...dug, mosaic: [] }
    await clock.advance(7 * 60 * 1000 + 1)
    await turn($)
    expect(saved.alphDig.mosaic).toHaveLength(1)
    pieces.add(saved.alphDig.mosaic[0].piece)
  }
  expect(pieces.size).toBeGreaterThan(3)
})
test("the mosaic's art has a tile for each piece", () => {
  expect((MOSAIC_SIZE[0] / MOSAIC_PIECE[0]) * (MOSAIC_SIZE[1] / MOSAIC_PIECE[1])).toBe(MOSAIC_PIECES)
  expect(MOSAIC_LAYER).toBe(LAYERS.length - 1)
})

test('the whole mosaic gets its ✓ and a gold frame, and the scene shows the pieces on the pit floor', { timeoutMs: 60000 }, async ($, on) => {
  const mosaic = Array.from({ length: MOSAIC_PIECES }, (_, piece) => ({ piece, at: NOON - piece }))
  await startedWith($, on, { ...OPEN, alphDig: { worked: 0, helper: null, finds: [], found: MOSAIC_FROM + 12, mosaic } }, {}, { now: NOON })
  const tab = await mount($, 'elm', 'Ruins of Alph', 80)
  const frame = nodesOf(await tab.drawn()).find((n) => n.type === 'Box' && JSON.stringify(n).includes('ruins-mosaic-fold') && propsOf(n).borderStyle === 'round' && !JSON.stringify(n).includes('ruins-dig'))
  expect(propsOf(frame).borderColor).toBe('warning')
  expect(JSON.stringify(frame)).toContain('🧩 Ancient mosaic 12/12 ✓')
  const room = (pieces: number[]) => ruinsRoom({ sky: 'day', rain: false, frame: 0, chambers: {}, letters: [], layer: 3, mosaic: pieces }).back
  expect(new Set([room([]), room([0]), room([1]), room([0, 1])]).size).toBe(4)
})

test('of two jobs wanting one mon, the one that picked it by hand keeps it over one it took turns at, whichever settles first', () => {
  const keys = ['jobWorkers', 'stats', 'mon', 'buddies', 'partyPicks', 'ruinsDig', 'gardenWork', 'nowMs', 'cozy', 'trainerLevel', 'gardenWorking'] as const
  const before = Object.fromEntries(keys.map((key) => [key, S[key]]))
  try {
    const fed = { food: { value: 100, at: 3000 }, happiness: { value: 100, at: 3000 } }
    Object.assign(S, { stats: { haunter: STATS.haunter, wooper: { xp: 1000, caught: true, ...fed } }, mon: 'haunter', buddies: [], partyPicks: [], nowMs: 3000, cozy: false, trainerLevel: null, gardenWorking: {} })
    // Picked by hand at the dig, never worked there yet; the garden's waterer by turns, worked there last
    S.ruinsDig = digOf({ worked: 0, finds: [], helper: 'wooper', auto: false, helpers: {} })
    S.gardenWork = gardenWorkOf({ picked: 0, roles: { water: { helper: 'wooper', auto: true, helpers: { wooper: { at: 2000, total: 5 } } } } }, null)
    for (const order of [[settleDigHelper, settleGardenHelpers], [settleGardenHelpers, settleDigHelper]]) {
      S.jobWorkers = {}
      for (const settle of [...order, ...order]) settle()
      expect(S.jobWorkers).toMatchObject({ dig: 'wooper' })
      expect(S.jobWorkers['garden-water']).not.toBe('wooper')
    }
  } finally {
    Object.assign(S, before)
  }
})
