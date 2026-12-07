import { test, expect } from '../tests/kit.ts'
import { BERRIES, HEART_COLORS, INKS } from './art.js'
import { FEED_FOOD } from './meters.js'
import { nodesOf, paintedIn, run } from '../tests/helpers.ts'
import { altsOf, pane, startedWith, STATS } from '../tests/buddy.ts'
import { S } from './state.js'
import { buddyBattleFits, buddyBattleNeeds, newBuddy } from './buddy.js'
import { baseStrip } from './layout.js'
import { dayKey } from './dates.js'

// The text under a drawn tree
function textOf(tree) {
  const texts: string[] = []
  const walk = (node) => {
    if (typeof node === 'string') return texts.push(node)
    if (!node || typeof node !== 'object') return
    for (const child of node.children ?? node.props?.children ?? []) walk(child)
  }
  walk(tree)
  return texts.join('\n')
}

test('/pokemon buddy picks a mon of Lv. 30 or more from the box, starts its meters draining, and saves the pick', async ($, on) => {
  const { saved } = await startedWith($, on)
  expect(await run($, 'buddy dratini')).toBe("Dratini needs to be Lv. 30 to be a buddy. It's Lv. 15.")
  // Buddies show in the Pokémon pane alone, so with the mon on the band, the reply says where
  expect(await run($, 'buddy onix')).toBe('Onix comes out to keep Haunter company in the Pokémon pane, which /pokemon pane opens.')
  expect(saved.buddies).toEqual(['onix'])
  expect(saved.stats.onix.parked).toBeUndefined()
  expect(saved.stats.onix.xp).toBe(27000)
  expect(saved.stats.haunter.xp).toBe(21333)
  expect(await run($, 'buddy')).toContain('Your buddies, under Haunter:\nOnix, Lv. 30, out in the Pokémon pane, which /pokemon pane opens')
  // With the pane drawn, it comes out there, as it says
  await (await pane($, 'desktop')).drawn()
  expect(await run($, 'buddy')).toContain('Onix, Lv. 30\n')
})

test('a buddy picked with the pane drawn just comes out', async ($, on) => {
  await startedWith($, on)
  await pane($, 'terminal')
  expect(await run($, 'buddy onix')).toBe('Onix comes out to keep Haunter company.')
})

test('a session saved with one buddy moves it over to the list of buddies', async ($, on) => {
  const { saved } = await startedWith($, on, { buddy: 'dratini' })
  expect(saved.buddies).toEqual(['dratini'])
  expect(saved.buddy).toBeUndefined()
})

test('a second buddy stacks under the first while the pane has rows for it, and goes away on its own', async ($, on) => {
  const { saved } = await startedWith($, on, { buddies: ['dratini', 'onix'] })
  const tall = await pane($, 'desktop')
  expect(await altsOf(tall)).toEqual(['Haunter', 'Dratini', 'Onix'])
  await tall.unmount()
  expect(await altsOf(await pane($, 'desktop', 26))).toEqual(['Haunter', 'Dratini'])
  expect(await run($, 'buddy')).toContain('Onix, Lv. 30, waiting for room in the pane')
  expect(await run($, 'buddy off onix')).toBe('Onix goes back in its ball.')
  expect(saved.buddies).toEqual(['dratini'])
  expect(saved.stats.onix.parked).toBe(true)
  expect(saved.stats.dratini.parked).toBeUndefined()
})

test('each buddy earns a tenth of the XP the mon on show earns for an answer', async ($, on) => {
  const { saved } = await startedWith($, on, { buddies: ['dratini', 'onix'] })
  await $.turn.complete({ turnId: 't', answer: 'ok', durationMs: 30000, isAborted: false, reason: 'answer' })
  const gained = saved.stats.haunter.xp - 21333
  expect(gained).toBeGreaterThan(0)
  expect(saved.stats.dratini.xp).toBe(3375 + Math.round(gained * 0.1))
  expect(saved.stats.onix.xp).toBe(27000 + Math.round(gained * 0.1))
})

test('the buddy draws in a row of its own under the mon, with its level and meters', async ($, on) => {
  await startedWith($, on, { buddy: 'dratini' })
  const tree = await (await pane($, 'desktop')).drawn()
  const svgs = nodesOf(tree).filter((n) => n.type === 'Svg')
  expect(svgs.map((n) => (n.props ?? n).alt)).toEqual(['Haunter', 'Dratini'])
  // Both fill the pane's width, so their pixels draw the same size
  for (const svg of svgs) expect((svg.props ?? svg).width).toBeUndefined()
  // Dratini's level from its XP, under Haunter's
  expect(textOf(tree)).toMatch(/Lv 27[\s\S]*Lv 15/)
})

test('a terminal pane draws the buddy in a Raster and blits its row as it moves', async ($, on) => {
  const { blits, clock } = await startedWith($, on, { buddy: 'dratini' })
  const tree = await (await pane($, 'terminal')).drawn()
  const raster = nodesOf(tree).find((n) => n.type === 'Raster' && (n.key ?? n.props?.key) === 'buddy-dratini')
  expect(raster).toBeDefined()
  await clock.advance(50 * 60)
  expect(blits.some((b) => b.key === 'buddy-dratini')).toBe(true)
})

test('a pane too short for both rows leaves the buddy out', async ($, on) => {
  await startedWith($, on, { buddy: 'dratini' })
  const tree = await (await pane($, 'desktop', 14)).drawn()
  expect(nodesOf(tree).filter((n) => n.type === 'Svg')).toHaveLength(1)
})

test('pet and feed by name fill the buddy\'s meters once its hearts float off or it eats the berry, as the mon\'s do, and leave the mon on show alone', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { buddy: 'dratini' })
  const haunter = structuredClone(saved.stats.haunter)
  expect(await run($, 'pet dratini')).toMatch(/^Dratini .* ♥$/)
  expect(Math.round(saved.stats.dratini.happiness.value)).toBe(30)
  await clock.advance(5000)
  expect(saved.stats.dratini.happiness.value).toBeGreaterThan(30)
  expect(await run($, 'feed dratini')).toMatch(/^You toss Dratini an? .+/)
  expect(Math.round(saved.stats.dratini.food.value)).toBe(30)
  await clock.advance(15000)
  expect(saved.stats.dratini.food.value).toBeGreaterThan(30)
  expect(saved.stats.haunter).toEqual(haunter)
  expect(await run($, 'pet rattata')).toContain('Only Haunter and Dratini are out to pet.')
})

test('showing a buddy as the mon ends it being a buddy, and buddy off puts them all away', async ($, on) => {
  const { saved } = await startedWith($, on, { buddy: 'dratini' })
  await run($, 'dratini')
  expect(saved.mon).toBe('dratini')
  expect(saved.buddies).toEqual([])
  expect(saved.stats.dratini.parked).toBeUndefined()
  await run($, 'buddy onix')
  expect(await run($, 'buddy off')).toBe('Onix goes back in its ball.')
  expect(saved.buddies).toEqual([])
  expect(saved.stats.onix.parked).toBe(true)
})

test('/pokemon buddy turns down the mon on show and a mon not in the box', async ($, on) => {
  await startedWith($, on)
  expect(await run($, 'buddy haunter')).toBe('Haunter is already on show.')
  expect(await run($, 'buddy mew')).toContain("Mew isn't in your box.")
  expect(await run($, 'buddy')).toContain('No buddies yet.')
})

const hex = (color: number) => '#' + color.toString(16).padStart(6, '0')
// The buddy's Svg markup in a desktop pane as drawn now
async function buddySvgOf(view) {
  // The buddy's own row, Professor Oak's news standing over it under the scene at times
  const row = nodesOf(await view.drawn()).find((n) => String(n.key ?? n.props?.key).startsWith('buddy-row-'))
  const svg = nodesOf(row).find((n) => n.type === 'Svg')
  return (svg.props ?? svg).source as string
}

test('petting the buddy sends hearts up around it', async ($, on) => {
  const { clock } = await startedWith($, on, { buddy: 'dratini' })
  const view = await pane($, 'desktop')
  await clock.advance(50 * 40)
  const before = await buddySvgOf(view)
  expect(HEART_COLORS.some((c) => before.includes(hex(c)))).toBe(false)
  await run($, 'pet dratini')
  await clock.advance(50 * 10)
  const during = await buddySvgOf(view)
  expect(HEART_COLORS.some((c) => during.includes(hex(c)))).toBe(true)
})

test('feeding the buddy drops a berry that it walks to and eats', async ($, on) => {
  const { clock } = await startedWith($, on, { buddy: 'dratini' })
  const view = await pane($, 'desktop')
  await clock.advance(50 * 40)
  const text = await run($, 'feed dratini')
  const berry = BERRIES.find((b) => text.includes(b.name))!
  await clock.advance(50 * 20)
  expect(await buddySvgOf(view)).toContain(hex(berry.colors.B))
  // Landed, walked over, and eaten bite by bite well within ten seconds
  await clock.advance(10000)
  expect(await buddySvgOf(view)).not.toContain(hex(berry.colors.B))
})

test('the buddy falls asleep with the tucked-in mon, draining slower, and wakes with it', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { buddy: 'dratini' })
  const view = await pane($, 'desktop')
  await clock.advance(50 * 40)
  const zs = [INKS.dark.z, INKS.light.z].map(hex)
  const awake = await buddySvgOf(view)
  expect(zs.some((z) => awake.includes(z))).toBe(false)
  await run($, 'sleep')
  expect(saved.stats.dratini.asleep).toBe(true)
  // It walks home under the mon first
  await clock.advance(15000)
  const asleep = await buddySvgOf(view)
  expect(zs.some((z) => asleep.includes(z))).toBe(true)
  await run($, 'sleep')
  expect(saved.stats.dratini.asleep).toBe(false)
})

// A session with debug on and Dratini as the buddy, its pane drawn, and a wild Pidgey
// called to the buddy's row and walked in
async function buddyBattle($, on, columns = 80, extra: Record<string, unknown> = {}) {
  const started = await startedWith($, on, { buddy: 'dratini', debug: true, ...extra })
  const view = await pane($, 'desktop', 60, columns)
  await started.clock.advance(50 * 40)
  await view.drawn()
  const called = await run($, 'wild pidgey buddy')
  await started.clock.advance(15000)
  return { ...started, view, called }
}

test('a wild mon called to the buddy walks into its row, and the mon on show stays free', async ($, on) => {
  const { view, called, toasts } = await buddyBattle($, on)
  expect(called).toBe('A wild Pidgey is on its way.')
  expect(toasts.some((t) => t.startsWith('A wild Pidgey (Lv.') && t.includes('Dratini stands up to it.'))).toBe(true)
  expect(await altsOf(view)).toEqual(['Haunter', 'Dratini vs. wild Pidgey'])
  // The foe is the buddy's to fight, so the mon on show can still be fed, and the buddy can't
  expect(await run($, 'feed')).toMatch(/^You toss Haunter/)
  expect(await run($, 'feed dratini')).toBe('Not now, a wild Pidgey is right there!')
})

test('the pane left for the band mid-battle in the buddy\'s row, the foe walks off, the toast saying why', async ($, on) => {
  const { toasts, clock } = await buddyBattle($, on)
  expect(await run($, 'pane')).toContain('back above the prompt')
  await clock.advance(3000)
  expect(toasts).toContain('The wild Pidgey walked off, as Dratini only comes out in the Pokémon pane.')
  expect(toasts).not.toContain('Wild Pidgey fled!')
})

test('with foes on, the wild mon in a buddy\'s row hits the buddy as it does the mon, both HP bars showing, and a buddy with none left faints and the foe leaves', { timeoutMs: 60000 }, async ($, on) => {
  const stats = { ...structuredClone(STATS), dratini: { ...STATS.dratini, hp: { value: 3, at: 0 } } }
  const { view, toasts, clock, saved } = await buddyBattle($, on, 80, { foesFight: true, difficulty: 'indigo', stats })
  const buddySvg = async () => nodesOf(await view.drawn()).filter((n) => n.type === 'Svg').map((n) => n.props ?? n).find((p) => p.alt === 'Dratini vs. wild Pidgey')?.source ?? ''
  // The foe's bar, full, and the buddy's, low on HP
  expect(paintedIn(await buddySvg(), '#48c858')).toBeGreaterThanOrEqual(12)
  expect(paintedIn(await buddySvg(), '#e04040')).toBeGreaterThan(0)
  for (let k = 0; k < 90 && !saved.stats.dratini.fainted; k++) await clock.advance(1000)
  expect(toasts.some((t) => /^Wild Pidgey used .+!$/.test(t))).toBe(true)
  expect(saved.stats.dratini.fainted).toBeTruthy()
  // Toasts close together come out a moment later, as one
  await clock.advance(2000)
  expect(toasts).toContain('Dratini fainted! Show it, then 🏥 Center in the Party tab takes it to a Pokémon Center.')
  expect(toasts).toContain('Wild Pidgey fled!')
  // The mon on show was never in it
  expect(saved.stats.haunter.hp).toBeUndefined()
  expect(saved.stats.haunter.fainted).toBeUndefined()
})

test('the buddy fights the foe in its row with its own moves until it\'s worn out, then the ball catches it', async ($, on) => {
  const { clock, toasts, saved } = await buddyBattle($, on)
  for (let i = 0; i < 12 && !toasts.some((t) => t.includes('is worn out')); i++) {
    expect(await run($, 'attack')).toMatch(/^Dratini used .+!/)
    await clock.advance(4000)
  }
  // On the desktop the toast names its Catch button
  expect(toasts.some((t) => t === 'Wild Pidgey is worn out! Throw a ball with the Catch button.')).toBe(true)
  expect(await run($, 'catch')).toBe('You threw a Poké Ball!')
  await clock.advance(10000)
  expect(toasts.some((t) => t.startsWith('Gotcha! Pidgey was caught!'))).toBe(true)
  expect(saved.stats.pidgey).toMatchObject({ caught: true, parked: true })
  expect(saved.stats.haunter.xp).toBe(21333)
})

test('the foe leaves the buddy\'s row once the buddy falls asleep', async ($, on) => {
  const { clock, toasts } = await buddyBattle($, on)
  await run($, 'sleep')
  await clock.advance(1000)
  expect(toasts).toContain('Wild Pidgey fled!')
})

test('the debug call says when the buddy has no row with room for the foe', async ($, on) => {
  await startedWith($, on, { debug: true })
  expect(await run($, 'wild pidgey buddy')).toContain('No buddy row with room for a wild Pidgey.')
})

test('on the desktop the battle buttons sit under the buddy facing the foe, and act on its battle', async ($, on) => {
  const { view } = await buddyBattle($, on)
  const tree = await view.drawn()
  const buddyRow = nodesOf(tree).find((n) => n.type === 'Box' && nodesOf(n).some((c) => c.type === 'Svg' && (c.props ?? c).alt?.startsWith('Dratini')) && !nodesOf(n).some((c) => c.type === 'Svg' && (c.props ?? c).alt?.startsWith('Haunter')))
  expect(clientsOf(buddyRow).map(keyOf)).toContain('battle')
  expect(clientsOf(tree).filter((n) => keyOf(n) === 'battle')).toHaveLength(1)
  expect((await buttonsIn(view, 'battle')).map((b) => b.key)).toEqual(['catch', 'attack'])
  await view.press({ key: 'attack' })
  expect(await run($, 'attack')).toBe('Dratini is still attacking.')
})

test('the buddy is one of the party, walking beside the mon rather than working, and no agent type takes it', async ($, on) => {
  const { saved } = await startedWith($, on, { buddy: 'dratini' })
  expect(await run($, 'party add dratini')).toBe('Dratini is already in your party.')
  expect(await run($, 'party')).toContain('your buddy, beside')
  expect(await run($, 'party assign explore dratini')).toBe('Dratini is your buddy. Put it away with /pokemon buddy off dratini first.')
  // Taken out of the party, it goes back in its ball
  await run($, 'party picked')
  expect(await run($, 'party remove dratini')).toBe('Dratini leaves your party.')
  expect(saved.buddies).toEqual([])
})

test('a buddy takes a place of the party, so none comes past a full one', async ($, on) => {
  const stats = Object.fromEntries(['abra', 'pidgey', 'rattata', 'oddish', 'zubat', 'dratini'].map((name) => [name, { xp: 30000, food: { value: 100, at: 0 }, happiness: { value: 100, at: 0 } }]))
  const { saved } = await startedWith($, on, { stats, partyPicks: ['abra', 'pidgey', 'rattata', 'oddish', 'zubat'] })
  expect(await run($, 'buddy dratini')).toBe('Your party is full at 5, and a buddy is one of it. ➖ Party on a mon in the Box makes room.')
  await run($, 'party remove zubat')
  expect(await run($, 'buddy dratini')).toContain('comes out to keep')
  expect(saved.partyPicks).toEqual(['abra', 'pidgey', 'rattata', 'oddish', 'dratini'])
})

test('a buddy picked before it was of the party is ordered with the picks', async ($, on) => {
  const stats = Object.fromEntries(['abra', 'pidgey', 'dratini'].map((name) => [name, { xp: 30000, food: { value: 100, at: 0 }, happiness: { value: 100, at: 0 } }]))
  const { saved } = await startedWith($, on, { stats, buddies: ['dratini'], partyPicks: ['abra', 'pidgey'] })
  expect(await run($, 'party up dratini')).toBe('Dratini is 2nd in your party now.')
  expect(saved.partyPicks).toEqual(['abra', 'dratini', 'pidgey'])
})

// The desktop's buttons are drawn by Clients: each one's key, and the Buttons its module draws
const keyOf = (n) => n.key ?? n.props?.key
const clientsOf = (tree) => nodesOf(tree).filter((n) => n.type === 'Client')
const buttonsIn = async (view, client) =>
  nodesOf(await view.drawn({ in: client })).filter((n) => n.type === 'Button').map((n) => ({ key: keyOf(n), label: (n.props ?? n).label }))
async function careButtonsOf(view) {
  const buttons = []
  for (const client of clientsOf(await view.drawn())) if (keyOf(client).startsWith('care-')) buttons.push(...(await buttonsIn(view, keyOf(client))))
  return buttons
}

test('on the desktop a meter short of full has a button beside it that fills it, the feed one showing its berry', async ($, on) => {
  const { saved, toasts, clock } = await startedWith($, on, { buddy: 'dratini' })
  const view = await pane($, 'desktop')
  // Haunter's meters are full, so only Dratini's have buttons
  const buttons = await careButtonsOf(view)
  expect(buttons.map((b) => b.key).sort()).toEqual(['feed-dratini', 'pet-dratini'])
  const berry = BERRIES.find((b) => b.emoji === buttons.find((b) => b.key === 'feed-dratini').label)
  expect(berry).toBeDefined()
  await view.press({ key: 'feed-dratini' })
  expect(toasts.at(-1)).toContain('You toss Dratini a' + (/^[aeiou]/.test(berry.name) ? 'n ' : ' ') + berry.name)
  await clock.advance(15000)
  expect(saved.stats.dratini.food.value).toBeGreaterThan(30)
  await view.press({ key: 'pet-dratini' })
  expect(toasts.at(-1)).toMatch(/^Dratini .* ♥$/)
  await clock.advance(5000)
  expect(saved.stats.dratini.happiness.value).toBeGreaterThan(30)
})

test("a buddy takes one berry at a time, its feed counted once it's eaten", async ($, on) => {
  const { saved, toasts, clock } = await startedWith($, on, { buddy: 'dratini' })
  const view = await pane($, 'desktop')
  await view.press({ key: 'feed-dratini' })
  await view.press({ key: 'feed-dratini' })
  expect(toasts.at(-1)).toBe('Dratini is busy eating. Try again in a moment.')
  expect(saved.feeds).toBeUndefined()
  await clock.advance(15000)
  expect(saved.feeds).toBe(1)
})

test('the mon on show gets a button once its meter drops, a full meter none, and a terminal pane draws none', async ($, on) => {
  const stats = { ...structuredClone(STATS), haunter: { ...STATS.haunter, food: { value: 50, at: 0 } } }
  const { toasts } = await startedWith($, on, { stats })
  const view = await pane($, 'desktop')
  const buttons = await careButtonsOf(view)
  expect(buttons.map((b) => b.key)).toEqual(['feed-haunter'])
  await view.press({ key: 'feed-haunter' })
  expect(toasts.at(-1)).toContain('You toss Haunter a')
  expect(toasts.at(-1)).toContain(buttons[0].label)
  await view.press({ key: 'feed-haunter' })
  expect(toasts.at(-1)).toBe('Haunter is busy eating. Try again in a moment.')
  await view.unmount()
  expect(await careButtonsOf(await pane($, 'terminal'))).toEqual([])
})

test('a mon with both meters short has one Client for its two care buttons, not one each', async ($, on) => {
  const { saved } = await startedWith($, on, { buddy: 'dratini' })
  const view = await pane($, 'desktop')
  const care = clientsOf(await view.drawn()).map(keyOf).filter((key) => key.startsWith('care-'))
  expect(care).toEqual(['care-dratini'])
  expect(await buttonsIn(view, 'care-dratini')).toEqual([
    { key: 'feed-dratini', label: expect.any(String) },
    { key: 'pet-dratini', label: expect.any(String) },
  ])
})

test('the desktop\'s buttons keep their Client and its props while the mon moves, so the desktop never draws them anew', async ($, on) => {
  const stats = { ...structuredClone(STATS), haunter: { ...STATS.haunter, food: { value: 50, at: 0 } } }
  const { clock } = await startedWith($, on, { stats })
  const view = await pane($, 'desktop')
  const clientNow = async () => {
    const tree = await view.drawn()
    // A touch spot follows the mon, so only the buttons' Clients are held still
    const buttons = clientsOf(tree).filter((n) => !keyOf(n).startsWith('touch-'))
    return { svg: (nodesOf(tree).find((n) => n.type === 'Svg').props ?? {}).source, client: JSON.stringify(buttons.map((n) => n.props ?? n)) }
  }
  const first = await clientNow()
  let next = first
  for (let i = 0; i < 40 && next.svg === first.svg; i++) {
    await clock.advance(500)
    next = await clientNow()
  }
  expect(next.svg).not.toBe(first.svg)
  expect(next.client).toBe(first.client)
})

test('a press the Client posts acts as the button\'s own press does', async ($, on) => {
  const { saved, toasts, clock } = await startedWith($, on, { buddy: 'dratini' })
  const view = await pane($, 'desktop')
  await view.post({ press: 'pet-dratini' }, { in: 'care-dratini' })
  expect(toasts.at(-1)).toMatch(/^Dratini .* ♥$/)
  await clock.advance(5000)
  expect(saved.stats.dratini.happiness.value).toBeGreaterThan(30)
  await view.post({ press: 'nonsense' }, { in: 'care-dratini' })
  expect(toasts.at(-1)).toMatch(/^Dratini .* ♥$/)
})

test("a buddy's row has today's place behind it too, as the lead's scene does", async ($, on) => {
  const { clock } = await startedWith($, on, { buddy: 'dratini', route: { index: 0, day: dayKey(0) } })
  const view = await pane($, 'desktop')
  await clock.advance(50 * 40)
  // Route 1's grass along the row's ground
  expect(await buddySvgOf(view)).toContain(hex(0x3f7a45))
})

test('a party picking itself makes room for a buddy by its last, and lists a mon given an agent type once', async ($, on) => {
  const names = ['abra', 'pidgey', 'rattata', 'oddish', 'zubat', 'dratini']
  const stats = Object.fromEntries(names.map((name, i) => [name, { xp: 30000 + (10 - i) * 1000, food: { value: 100, at: 0 }, happiness: { value: 100, at: 0 } }]))
  const { saved } = await startedWith($, on, { stats })
  expect(await run($, 'buddy dratini')).toContain('comes out to keep')
  const party = await run($, 'party')
  expect(party).toMatch(/^5 mons in your party/)
  expect(party).toContain('Dratini, Lv. ')
  expect(party).not.toContain('Zubat')
  expect(saved.partyPicks ?? null).toBe(null)
  // Given an agent type, a pick is listed once
  await run($, 'party picked')
  await run($, 'party assign explore abra')
  expect((await run($, 'party')).match(/Abra, Lv\./g)).toHaveLength(1)
})

test('the mon eats half its berry and drops the other half to the buddy, which walks over and eats it, filling half', { timeoutMs: 60000 }, async ($, on) => {
  // Haunter hungry enough to make use of the berry
  const stats = structuredClone(STATS)
  stats.haunter.food.value = 40
  const { saved, clock } = await startedWith($, on, { buddy: 'dratini', stats })
  const view = await pane($, 'desktop')
  await clock.advance(50 * 40)
  const before = saved.stats.dratini.food.value
  const text = await run($, 'feed')
  const berry = BERRIES.find((b) => text.includes(b.name))!
  // The half lands in the buddy's row
  let dropped = false
  for (let k = 0; k < 40 && !dropped; k++) {
    await clock.advance(250)
    dropped = (await buddySvgOf(view)).includes(hex(berry.colors.B))
  }
  expect(dropped).toBe(true)
  await clock.advance(30000)
  expect(saved.stats.dratini.food.value).toBeGreaterThan(before)
  // Not counted as a feed of its own
  expect(saved.feeds).toBe(1)
})

test('two buddies out split the dropped half between them, so one berry never feeds more than one and a half', { timeoutMs: 60000 }, async ($, on) => {
  const stats = structuredClone(STATS)
  stats.haunter.food.value = 40
  const { saved, clock } = await startedWith($, on, { buddies: ['dratini', 'onix'], stats })
  await pane($, 'desktop')
  await clock.advance(50 * 40)
  const before = { dratini: saved.stats.dratini.food.value, onix: saved.stats.onix.food.value }
  await run($, 'feed')
  await clock.advance(30000)
  // A quarter of a feed each, FEED_FOOD / 4, where one buddy alone would get a half
  for (const name of ['dratini', 'onix']) {
    const gained = saved.stats[name].food.value - before[name]
    expect(gained).toBeGreaterThan(0)
    expect(gained).toBeLessThanOrEqual(FEED_FOOD / 4)
  }
})

test("a battle in a buddy's row of a pane its picture fills takes the columns it needs however narrow the pane is, as the lead's does", () => {
  const was = { ...S }
  Object.assign(S, { mon: 'pikachu', variant: 'default', stats: { pikachu: { xp: 30000 }, bulbasaur: { xp: 30000 } }, crew: [], visitor: null, sceneFills: true })
  S.buddies = [newBuddy('bulbasaur')]
  S.wild = { mon: 'onix', variant: 'default', phase: 'battle', to: 'buddy', buddy: 'bulbasaur' }
  const needs = buddyBattleNeeds(S.buddies[0], 'onix', 'default')
  expect(needs).toBeGreaterThan(36)
  expect(baseStrip(36)).toBe(needs)
  // A band, its strip as wide as its room, keeps to it
  S.sceneFills = false
  expect(baseStrip(36)).toBe(36)
  Object.assign(S, was)
})

test("a fainted buddy's row takes no wild mon, which would only leave it unseen", () => {
  const was = { ...S }
  Object.assign(S, { mon: 'pikachu', variant: 'default', stats: { pikachu: { xp: 30000 }, bulbasaur: { xp: 30000, caught: true } }, crew: [], visitor: null, lastBodyColumns: 200, maxRows: 400 })
  S.buddies = [{ ...newBuddy('bulbasaur'), shown: true }]
  expect(buddyBattleFits(S.buddies[0], 'pidgey', 'default')).toBe(true)
  S.stats.bulbasaur.fainted = true
  expect(buddyBattleFits(S.buddies[0], 'pidgey', 'default')).toBe(false)
  Object.assign(S, was)
})
