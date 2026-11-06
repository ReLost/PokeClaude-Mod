import { test, expect, mock } from '../tests/kit.ts'
import { BERRIES, HEART_COLORS, INKS } from './art.js'
import { ballAt, danceAt, gamesOf, hideAt, liftAt, raceAt, rideAt } from './buddy.js'
import { knownMoves, moveLabel } from './records.js'
import { S } from './state.js'
import { dayKey } from './journal.js'

const STATS = {
  haunter: { xp: 21333, food: { value: 90, at: 0 }, happiness: { value: 90, at: 0 } },
  dratini: { xp: 3375, food: { value: 30, at: 0 }, happiness: { value: 30, at: 0 }, parked: true },
  rattata: { xp: 125, caught: true, parked: true },
  onix: { xp: 27000, food: { value: 60, at: 0 }, happiness: { value: 60, at: 0 }, parked: true },
}

// A session showing Haunter, with Dratini, Rattata, and Onix at Lv. 30 in the box, answering
// the engine the way a placed pane does. saved is the store, as every session shares it. A
// buddy given as buddy is saved as a session from before more than one could be.
async function startedWith($, on, extra: Record<string, unknown> = {}, now = 0) {
  const saved: Record<string, any> = { mon: 'haunter', stats: structuredClone(STATS), ...extra }
  const blits: any[] = []
  const toasts: string[] = []
  const clock = mock.clock(on, { now })
  on('store.get', ($, e) => ({ value: saved[e.key] }))
  on('store.set', ($, e) => {
    saved[e.key] = structuredClone(e.value)
    return { value: undefined }
  })
  on('store.keys', () => ({ value: Object.keys(saved) }))
  on('store.delete', ($, e) => {
    delete saved[e.key]
    return { value: undefined }
  })
  on('env.get', () => ({ value: undefined }))
  on('session.start', () => ({ cwd: '/' }))
  on('session.surfaces', () => ({ value: ['terminal'] }))
  on('command.register', () => ({ value: undefined }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.close', () => ({ value: undefined }))
  on('ui.toast', ($, e) => {
    // A toast of several, as the mod groups a burst, counts as each of them
    toasts.push(...e.text.split('\n'))
    return { value: undefined }
  })
  on('ui.log', () => ({ value: undefined }))
  on('ui.blit', ($, e) => {
    blits.push(e)
    return { value: {} }
  })
  on('turn.complete', () => ({ text: '' }))
  on('agent.list', () => ({ value: [] }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  return { saved, blits, clock, toasts }
}

const run = async ($, args: string) => (await $.command.run({ command: 'pokemon', args })).text

const pane = ($, surface: 'desktop' | 'terminal', bodyRows = 60, bodyColumns = 53) =>
  $.ui.mount({
    plugin: 'pokemon-mod',
    surface,
    component: 'Pane',
    requestId: 'pokemon',
    props: { title: 'Pokémon', isFocused: false, bodyColumns, placement: 'dock', scroll: { offset: 0, bodyRows }, view: {} },
  })

// Every node of a drawn tree, and the text under it
function nodesOf(tree) {
  const nodes: any[] = []
  const walk = (node) => {
    if (!node || typeof node !== 'object') return
    nodes.push(node)
    for (const child of node.children ?? node.props?.children ?? []) walk(child)
  }
  walk(tree)
  return nodes
}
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
  expect(await run($, 'buddy onix')).toBe('Onix comes out to keep Haunter company.')
  expect(saved.buddies).toEqual(['onix'])
  expect(saved.stats.onix.parked).toBeUndefined()
  expect(saved.stats.onix.xp).toBe(27000)
  expect(saved.stats.haunter.xp).toBe(21333)
  expect(await run($, 'buddy')).toContain('Your buddies, under Haunter:\nOnix, Lv. 30')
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
  const svg = nodesOf(await view.drawn()).filter((n) => n.type === 'Svg')[1]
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

// The alt of each Svg drawn now, the mon's first and the buddy's second
// The scene's figures, Professor Oak under it left out
const altsOf = async (view) => nodesOf(await view.drawn()).filter((n) => n.type === 'Svg').map((n) => (n.props ?? n).alt).filter((alt) => alt !== 'Professor Oak')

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

// The pixels of one color in an Svg, as its runs of that color add up
const pixelsOf = (svg: string, color: string) =>
  [...(svg.match(new RegExp('fill="' + color + '" d="([^"]*)"'))?.[1] ?? '').matchAll(/h(\d+)/g)].reduce((sum, m) => sum + Number(m[1]), 0)

test('with foes on, the wild mon in a buddy\'s row hits the buddy as it does the mon, both HP bars showing, and a buddy with none left faints and the foe leaves', { timeoutMs: 60000 }, async ($, on) => {
  const stats = { ...structuredClone(STATS), dratini: { ...STATS.dratini, hp: { value: 3, at: 0 } } }
  const { view, toasts, clock, saved } = await buddyBattle($, on, 80, { foesFight: true, difficulty: 'indigo', stats })
  const buddySvg = async () => nodesOf(await view.drawn()).filter((n) => n.type === 'Svg').map((n) => n.props ?? n).find((p) => p.alt === 'Dratini vs. wild Pidgey')?.source ?? ''
  // The foe's bar, full, and the buddy's, low on HP
  expect(pixelsOf(await buddySvg(), '#48c858')).toBeGreaterThanOrEqual(12)
  expect(pixelsOf(await buddySvg(), '#e04040')).toBeGreaterThan(0)
  for (let k = 0; k < 90 && !saved.stats.dratini.fainted; k++) await clock.advance(1000)
  expect(toasts.some((t) => /^Wild Pidgey used .+!$/.test(t))).toBe(true)
  expect(saved.stats.dratini.fainted).toBeTruthy()
  // Toasts close together come out a moment later, as one
  await clock.advance(2000)
  expect(toasts).toContain('Dratini fainted! /pokemon revive dratini takes it to a Pokémon Center.')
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
  expect(toasts.some((t) => t === 'Wild Pidgey is worn out! Throw a ball with /pokemon catch.')).toBe(true)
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
  expect(await run($, 'buddy dratini')).toBe('Your party is full at 5, and a buddy is one of it. /pokemon party remove <mon> makes room.')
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
  await view.post({ press: 'pet-dratini' }, { in: 'care-pet-dratini' })
  expect(toasts.at(-1)).toMatch(/^Dratini .* ♥$/)
  await clock.advance(5000)
  expect(saved.stats.dratini.happiness.value).toBeGreaterThan(30)
  await view.post({ press: 'nonsense' }, { in: 'care-pet-dratini' })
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

test("now and then a buddy walks off its row into the mon's strip, they kick a ball to each other, and it goes back, each a little happier", { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { buddy: 'dratini', debug: true }, new Date(2026, 5, 15, 12).getTime())
  const view = await pane($, 'desktop', 60, 80)
  await clock.advance(50 * 40)
  // With debug, now rather than after the free minutes
  // Ball, as Haunter, a Ghost, would play hide-and-seek
  expect(await run($, 'play ball')).toBe('Dratini comes to kick a ball around with Haunter.')
  const ball = '#f4f4f4'
  let kicked = false
  for (let k = 0; k < 60 && !kicked; k++) {
    await clock.advance(500)
    kicked = JSON.stringify(await view.drawn()).includes(ball)
  }
  expect(kicked).toBe(true)
  // Back in its own row once the play is done
  await clock.advance(30000)
  expect(await altsOf(view)).toEqual(['Haunter', 'Dratini'])
  // Noted in the journal, as the meters saved at time 0 have long drained by June
  expect(saved.journal.some((e) => e.text === 'Dratini and Haunter kicked a ball around')).toBe(true)
})

test('while the mon fights a foe in its strip, each buddy out cheers it on, a Helping Hand to its hits', async ($, on) => {
  const { clock, toasts } = await startedWith($, on, { buddy: 'dratini', debug: true })
  await pane($, 'desktop', 60, 80)
  await clock.advance(50 * 40)
  await run($, 'wild pidgey')
  await clock.advance(15000)
  expect(toasts.some((t) => t.startsWith('A wild Pidgey (Lv.') && t.endsWith('Dratini cheers Haunter on.'))).toBe(true)
})

test('in a strip just wide enough for both, a buddy over to play stands as close as it must, a ball between them, and goes back', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { buddy: 'dratini', debug: true }, new Date(2026, 5, 15, 12).getTime())
  const view = await pane($, 'desktop', 60, 72)
  await clock.advance(50 * 40)
  const buddy = saved.stats.dratini.happiness.value
  // Ball, as Haunter, a Ghost, would play hide-and-seek
  expect(await run($, 'play ball')).toBe('Dratini comes to kick a ball around with Haunter.')
  let headed = false
  for (let k = 0; k < 60 && !headed; k++) {
    await clock.advance(500)
    headed = JSON.stringify(await view.drawn()).includes('#f4f4f4')
  }
  expect(headed).toBe(true)
  await clock.advance(30000)
  expect(await altsOf(view)).toEqual(['Haunter', 'Dratini'])
  expect(saved.stats.dratini.happiness.value).toBeGreaterThan(buddy)
})

test('a play begun while the mon is free goes on once Claude starts working', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.start', ($, e) => ({ turnId: e.turnId }))
  const { saved, clock } = await startedWith($, on, { buddy: 'dratini', debug: true }, new Date(2026, 5, 15, 12).getTime())
  const view = await pane($, 'desktop', 60, 80)
  await clock.advance(50 * 40)
  const buddy = saved.stats.dratini.happiness.value
  // Ball, as Haunter, a Ghost, would play hide-and-seek
  expect(await run($, 'play ball')).toBe('Dratini comes to kick a ball around with Haunter.')
  await $.turn.start({ text: 'hi', turnId: 't' })
  let kicked = false
  for (let k = 0; k < 60 && !kicked; k++) {
    await clock.advance(500)
    kicked = JSON.stringify(await view.drawn()).includes('#f4f4f4')
  }
  expect(kicked).toBe(true)
  await clock.advance(30000)
  expect(saved.stats.dratini.happiness.value).toBeGreaterThan(buddy)
})

test('a full mon nibbles half its berry all the same and drops the rest to the buddy', { timeoutMs: 60000 }, async ($, on) => {
  const stats = structuredClone(STATS)
  stats.haunter.food.value = 100
  const { saved, clock } = await startedWith($, on, { buddy: 'dratini', stats })
  await pane($, 'desktop')
  await clock.advance(50 * 40)
  const before = saved.stats.dratini.food.value
  expect(await run($, 'feed')).toMatch(/Haunter is already full, so it nibbles half and drops the rest to Dratini\.$/)
  await clock.advance(30000)
  expect(saved.stats.dratini.food.value).toBeGreaterThan(before)
  expect(saved.feeds ?? 0).toBe(0)
})

test('a buddy comes over for each game and reason, each noted in the journal once a day, a gift in the Bag and a spar\'s XP for both', { timeoutMs: 120000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { buddy: 'dratini', debug: true, showAll: true, journal: [] })
  await pane($, 'desktop', 60, 80)
  await clock.advance(50 * 40)
  const xp = { haunter: saved.stats.haunter.xp, dratini: saved.stats.dratini.xp }
  for (const what of ['float', 'hide', 'splash', 'spark', 'ball', 'cheer', 'greet', 'spar', 'gift']) {
    let reply = await run($, 'play ' + what)
    for (let k = 0; k < 20 && reply.startsWith('No buddy'); k++) {
      await clock.advance(2000)
      reply = await run($, 'play ' + what)
    }
    expect(reply).toMatch(/^Dratini comes/)
    await clock.advance(45000)
  }
  const notes = saved.journal.map((e) => e.text)
  for (const words of ['played catch with a floating ball', 'played hide-and-seek with Haunter', 'splashed about', 'high-fived, sparks flying', 'kicked a ball around', 'cheered Haunter on', 'came over to say hi to Haunter', 'had a friendly spar']) {
    expect(notes.filter((t) => t.includes(words))).toHaveLength(1)
  }
  expect(saved.buddyGift).toBeDefined()
  expect(Object.keys(saved.bag ?? {}).some((item) => /Berry|Potion/.test(item))).toBe(true)
  expect(saved.stats.haunter.xp).toBeGreaterThan(xp.haunter)
  expect(saved.stats.dratini.xp).toBeGreaterThan(xp.dratini)
  expect(await run($, 'play nonsense')).toMatch(/^Play what\?/)
})

test('Cozy mode leaves spars and gifts out', async ($, on) => {
  const { clock } = await startedWith($, on, { buddy: 'dratini', debug: true, mode: 'cozy' })
  await pane($, 'desktop', 60, 80)
  await clock.advance(50 * 40)
  expect(await run($, 'play spar')).toMatch(/^No buddy can come over/)
  expect(await run($, 'play gift')).toMatch(/^No buddy can come over/)
})

test("a buddy put away mid-visit, or a foe coming, ends the visit, leaving the mon free for the next", { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { buddy: 'dratini', debug: true }, new Date(2026, 5, 15, 12).getTime())
  const view = await pane($, 'desktop', 60, 80)
  await clock.advance(50 * 40)
  expect(await run($, 'play ball')).toBe('Dratini comes to kick a ball around with Haunter.')
  await clock.advance(20000)
  await run($, 'buddy off dratini')
  // Picked again in another session, it comes back here
  saved.buddies = ['dratini']
  await clock.advance(15000)
  await view.drawn()
  await clock.advance(3000)
  expect(await run($, 'play ball')).toBe('Dratini comes to kick a ball around with Haunter.')
  await clock.advance(20000)
  // A foe sends it back to its row
  await run($, 'wild pidgey')
  await clock.advance(3000)
  expect(await altsOf(view)).toEqual(['Haunter vs. wild Pidgey', 'Dratini'])
})

test("a play picks at random from ball, a game two types make together, and the games of either one's types", async () => {
  expect(gamesOf('charmander', 'squirtle')).toEqual(['ball', 'steam', 'splash'])
  expect(gamesOf('squirtle', 'charmander')).toEqual(['ball', 'steam', 'splash'])
  expect(gamesOf('pikachu', 'squirtle')).toEqual(['ball', 'storm', 'spark', 'splash'])
  expect(gamesOf('bulbasaur', 'psyduck')).toEqual(['ball', 'bloom', 'splash'])
  expect(gamesOf('gengar', 'kadabra')).toEqual(['ball', 'hide', 'float'])
  expect(gamesOf('rattata', 'pidgey')).toEqual(['ball'])
})

test('a race: each runs to where the other stood, past it, and back, the winner home first and hopping', () => {
  const race = { winner: 'lead', won: 60, lead: { from: 40, way: -10, end: 60 }, buddy: { from: 30, way: 10, end: 70 }, stay: 100 }
  expect(raceAt(race, 0).lead).toEqual({ x: 40, facing: 'left', hop: false })
  expect(raceAt(race, 30).lead).toEqual({ x: 35, facing: 'left', hop: false })
  expect(raceAt(race, 40).lead).toEqual({ x: 30, facing: 'right', hop: false })
  expect(raceAt(race, 60).lead).toEqual({ x: 40, facing: 'left', hop: true })
  expect(raceAt(race, 40).buddy.dx).toBe(8)
  expect(raceAt(race, 40).buddy.facing).toBe('right')
  expect(raceAt(race, 60).buddy.running).toBe(true)
  expect(raceAt(race, 70).buddy.running).toBe(false)
  expect(raceAt(race, 70).buddy.dx).toBe(0)
})

test('a race, a berry brought, and the games two types make are noted in the journal, the berry fed to the mon', { timeoutMs: 120000 }, async ($, on) => {
  const stats = { ...structuredClone(STATS), haunter: { ...STATS.haunter, food: { value: 10, at: 0 } } }
  const { saved, clock } = await startedWith($, on, { buddy: 'dratini', debug: true, showAll: true, journal: [], stats })
  await pane($, 'desktop', 60, 80)
  await clock.advance(50 * 40)
  for (const what of ['race', 'feed', 'storm']) {
    let reply = await run($, 'play ' + what)
    for (let k = 0; k < 20 && reply.startsWith('No buddy'); k++) {
      await clock.advance(2000)
      reply = await run($, 'play ' + what)
    }
    expect(reply).toMatch(/^Dratini comes/)
    await clock.advance(45000)
  }
  const notes = saved.journal.map((e) => e.text)
  expect(notes.some((t) => /won a race against/.test(t))).toBe(true)
  expect(notes).toContain('Dratini brought Haunter a berry')
  expect(notes).toContain('Dratini and Haunter made a little storm, rain and sparks')
  expect(saved.feeds).toBe(1)
})

test('with auto feed on, a hungry mon gets its berry brought by a buddy free to come over', { timeoutMs: 60000 }, async ($, on) => {
  // Dratini fed, so every feed is Haunter's
  const stats = { ...structuredClone(STATS), haunter: { ...STATS.haunter, food: { value: 10, at: 0 } }, dratini: { ...STATS.dratini, food: { value: 90, at: 0 } } }
  const { saved, clock } = await startedWith($, on, { buddy: 'dratini', showAll: true, journal: [], stats })
  await pane($, 'desktop', 60, 80)
  // The greeting at the session's start over, the buddy is free to come
  await clock.advance(25000)
  await run($, 'autofeed')
  await clock.advance(60000)
  expect(saved.journal.map((e) => e.text)).toContain('Dratini brought Haunter a berry')
  // As many berries as half its food takes
  expect(saved.feeds).toBeGreaterThan(0)
})

test('tests that pass call a buddy over to cheer, and tests that fail call it to comfort', { timeoutMs: 60000 }, async ($, on) => {
  let output = '12 passed'
  on('tool.call', () => ({ result: { stdout: output, stderr: '', interrupted: false } }))
  const { saved, clock } = await startedWith($, on, { buddy: 'dratini', showAll: true, journal: [] })
  await pane($, 'desktop', 60, 80)
  await clock.advance(50 * 40)
  await $.tool.call({ tool: 'Bash', command: 'npm test' })
  await clock.advance(15000)
  output = '2 failed, 10 passed'
  await $.tool.call({ tool: 'Bash', command: 'npm test' })
  await clock.advance(40000)
  const notes = saved.journal.map((e) => e.text)
  expect(notes).toContain('Dratini cheered Haunter on')
  expect(notes).toContain('Dratini kept Haunter company')
})

test('once a battle, a buddy close to the mon and to you joins its move, and the hit lands harder', { timeoutMs: 60000 }, async ($, on) => {
  const stats = { ...structuredClone(STATS), haunter: { ...STATS.haunter, friendship: 230 }, dratini: { ...STATS.dratini, friendship: 230 } }
  on('tool.call', () => ({ result: { stdout: 'ok', stderr: '', interrupted: false } }))
  const { clock, toasts } = await startedWith($, on, { buddy: 'dratini', debug: true, stats })
  await pane($, 'desktop', 60, 80)
  await clock.advance(50 * 40)
  await run($, 'wild pidgey')
  await clock.advance(12000)
  for (let k = 0; k < 6; k++) {
    await $.tool.call({ tool: 'Bash', command: 'ls' })
    await clock.advance(4000)
  }
  expect(toasts.filter((t) => t === '💥 Haunter and Dratini attack together!')).toHaveLength(1)
})

test('hide-and-seek: the buddy fades away pixel by pixel while the mon looks about with a "?", then pops up on one side of it, the mon starting with a "!"', { timeoutMs: 60000 }, async ($, on) => {
  expect([0, 27, 28, 52, 83, 84].map((t) => [hideAt(t).phase, hideAt(t).age, Math.round(hideAt(t).fade * 12)])).toEqual([
    ['seen', 0, 0], ['seen', 27, 11], ['gone', 0, 12], ['behind', 0, 0], ['behind', 31, 11], ['back', 0, 12],
  ])
  const { clock } = await startedWith($, on, { buddy: 'dratini', debug: true }, new Date(2026, 5, 15, 12).getTime())
  const view = await pane($, 'desktop', 60, 80)
  await clock.advance(25000)
  expect(await run($, 'play hide')).toMatch(/^Dratini comes/)
  let asked = 0
  let started = 0
  for (let k = 0; k < 120; k++) {
    await clock.advance(250)
    // The mon's own picture, where the buddy over is drawn too
    const scene = nodesOf(await view.drawn()).filter((n) => n.type === 'Svg')[0]
    const svg = (scene.props ?? scene).source as string
    if (svg.includes('#5aa0ff')) asked++
    if (svg.includes('#ff3d3d')) started++
  }
  expect(asked).toBeGreaterThan(0)
  expect(started).toBeGreaterThan(0)
})

test('a play says which game the buddy comes for, picked as it sets off', async ($, on) => {
  const { clock } = await startedWith($, on, { buddy: 'dratini', debug: true }, new Date(2026, 5, 15, 12).getTime())
  await pane($, 'desktop', 60, 80)
  await clock.advance(25000)
  expect(await run($, 'play hide')).toBe('Dratini comes to play hide-and-seek with Haunter.')
  await clock.advance(30000)
  expect(await run($, 'play')).toMatch(/^Dratini comes to (kick a ball around|play hide-and-seek) with Haunter\.$/)
})

test('a short kick: the kicker runs after the ball, kicks it on from there, walks back, and the other kicks next', () => {
  const ball = { from: 10, to: 40, home: 50, dist: 12, missAt: 2, block: 2 * 16 + 2 * 12 * 2 }
  expect(ballAt(ball, 16)).toMatchObject({ kicker: 'lead', chaser: null })
  // Kick 2 is Dratini's, falling short at 22
  expect(ballAt(ball, 32 + 15).x).toBeLessThanOrEqual(22)
  expect(ballAt(ball, 32 + 16 + 12).chaser).toEqual({ who: 'buddy', gone: 6, facing: 'right' })
  expect(ballAt(ball, 32 + 16 + 24 + 15).x).toBeGreaterThan(35)
  expect(ballAt(ball, 32 + 16 + 24 + 16 + 23).chaser).toMatchObject({ who: 'buddy', facing: 'left' })
  const next = ballAt(ball, 32 + ball.block)
  expect(next.kicker).toBe('lead')
  expect(next.kickedAt).toBe(32 + ball.block)
  expect(next.chaser).toBe(null)
})

test('a dance turns them about in turn, a ride carries the buddy left and back, and a lift rises and comes down', () => {
  expect(danceAt(0)).toMatchObject({ lead: 'left', buddy: 'right', leadHop: true })
  expect(danceAt(8)).toMatchObject({ lead: 'right', buddy: 'left', buddyHop: true })
  const v = { ride: { from: 40, way: 10 }, stay: 4 * 8 + 2 * 10 * 3 }
  expect(rideAt(v, 4).riding).toBe(false)
  expect(rideAt(v, 16).riding).toBe(true)
  expect(rideAt(v, 16 + 30).lead).toEqual({ x: 30, facing: 'right' })
  expect(rideAt(v, v.stay - 8).riding).toBe(false)
  expect([0, 85, 110, 200].map(liftAt)).toEqual([0, 5, 0, 0])
})

test('games finished together grow the pair\'s bond, its steps told, the bond in the Party tab, and none of it in Cozy mode', { timeoutMs: 120000 }, async ($, on) => {
  const { saved, clock, toasts } = await startedWith($, on, { buddy: 'dratini', debug: true, showAll: true, journal: [], buddyBonds: { 'dratini+haunter': 9 } }, new Date(2026, 5, 15, 12).getTime())
  await pane($, 'desktop', 60, 80)
  await clock.advance(25000)
  expect(await run($, 'play splash')).toMatch(/^Dratini comes/)
  await clock.advance(45000)
  expect(saved.buddyBonds['dratini+haunter']).toBe(10)
  expect(toasts).toContain('🤝 Dratini and Haunter are close enough to dance together now!')
  expect(saved.journal.map((e) => e.text)).toContain('Dratini and Haunter are close enough to dance together now!')
  // Professor Oak tells what a game and the bond's first step mean, once
  expect(saved.loreTold).toEqual(expect.arrayContaining(['buddyPlay', 'bondDance']))
  await run($, 'mode cozy')
  expect(await run($, 'play splash')).toMatch(/^Dratini comes/)
  await clock.advance(45000)
  expect(saved.buddyBonds['dratini+haunter']).toBe(10)
})

test('a move a buddy taught says so wherever the moves are listed', () => {
  S.stats = { haunter: { xp: 21333, learned: ['Wrap'], taughtBy: { Wrap: 'dratini' } } }
  expect(knownMoves('haunter').map(moveLabel)).toContain('Wrap (from Dratini)')
})

test("an evolution carries the mon's bonds with its buddies along", { timeoutMs: 60000 }, async ($, on) => {
  const stats = { ...structuredClone(STATS), charmander: { xp: 4913, food: { value: 90, at: 0 }, happiness: { value: 90, at: 0 }, caught: true } }
  const { saved, clock } = await startedWith($, on, { mon: 'charmander', buddy: 'dratini', showAll: true, stats, buddyBonds: { 'charmander+dratini': 12, 'dratini+onix': 3 } })
  await pane($, 'desktop', 60, 80)
  await clock.advance(2000)
  await run($, 'evolve')
  await clock.advance(20000)
  expect(saved.mon).toBe('charmeleon')
  expect(saved.buddyBonds).toEqual({ 'charmeleon+dratini': 12, 'dratini+onix': 3 })
})

test("a dance draws at any tick, not just a frame's, its notes on whole pixels", { timeoutMs: 120000 }, async ($, on) => {
  const { clock } = await startedWith($, on, { buddy: 'dratini', debug: true, showAll: true, buddyBonds: { 'dratini+haunter': 60 } }, new Date(2026, 5, 15, 12).getTime())
  const view = await pane($, 'desktop', 60, 100)
  await clock.advance(25000)
  let reply = await run($, 'play dance')
  for (let k = 0; k < 20 && reply.startsWith('No buddy'); k++) {
    await clock.advance(2000)
    reply = await run($, 'play dance')
  }
  expect(reply).toMatch(/^Dratini comes/)
  // A draw between frames, as any redraw may ask for, finds the scene whole
  for (let k = 0; k < 400; k++) {
    await clock.advance(50)
    const scene = nodesOf(await view.drawn()).filter((n) => n.type === 'Svg')[0]
    expect(typeof (scene.props ?? scene).source).toBe('string')
  }
})

test('every kind of visit and game draws its frames from walking in to walking out', { timeoutMs: 300000 }, async ($, on) => {
  const { clock } = await startedWith($, on, { buddy: 'dratini', debug: true, showAll: true, buddyBonds: { 'dratini+haunter': 60 } }, new Date(2026, 5, 15, 12).getTime())
  const view = await pane($, 'desktop', 60, 100)
  await clock.advance(25000)
  for (const what of ['race', 'feed', 'cake', 'cheer', 'comfort', 'greet', 'spar', 'gift', ...['ball', 'float', 'hide', 'splash', 'spark', 'steam', 'storm', 'bloom', 'dance', 'ride']]) {
    let reply = await run($, 'play ' + what)
    for (let k = 0; k < 20 && reply.startsWith('No buddy'); k++) {
      await clock.advance(2000)
      reply = await run($, 'play ' + what)
    }
    expect(reply).toMatch(/^Dratini comes/)
    for (let k = 0; k < 120; k++) {
      await clock.advance(250)
      const scene = nodesOf(await view.drawn()).filter((n) => n.type === 'Svg')[0]
      expect(typeof (scene.props ?? scene).source).toBe('string')
    }
  }
})
