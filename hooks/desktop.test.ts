import { test, expect } from '../tests/kit.ts'
import { compareVersions, groupsOf, headlineOf, LATEST_NEWS, NEWS, newsFitting, newsText, seriesUnder } from './news.js'
import { ACHIEVEMENTS, CARD_KEYS, CARD_WATCH_KEYS, cardHtml, RIBBONS, trainerStats, typeMedals } from './card.js'
import { BUGS, DEX, JOHTO_DEX, mergedDexEntry } from './dex.js'
import { flavorFrom, dexInfoLines } from './dexinfo.js'
import { dexGrid, dexPage, dexPages, pageFit } from './pokedex.js'
import { dexEntryLines, monCard } from './texts.js'
import { MON_TYPES, TYPES } from './types.js'
import { buttonsClient, clientKey, clientsBusyLine } from './clients.js'
import { clientFaulted, pressWakes, retryClients, stepClients, touchSpots } from './play/buttons.js'
import { S } from './state.js'
import { cardRoom } from './play/bandfit.js'
import { drawScene } from './band.js'
import { bandZoom } from './layout.js'
import { svgNow } from './paint.js'
import { clickSpot, modTree, nodesOf, propsOf, run, spotFor } from '../tests/helpers.ts'
import { clientIn, mount, startedWith, STATS, textOf } from '../tests/desktop.ts'
import { widened } from './play/panes.js'
import { openOnly } from './play/folds.js'
import { dexFolds } from './play/tabfolds.js'
import { dayKey } from './dates.js'

const MAP = 'Map of Kanto'
const LEGEND = 'What the marks on the map mean'
const isMapPart = (n) => n.type === 'Svg' && [MAP, LEGEND].includes(propsOf(n).alt)

test('the pointer over the mon shows its card, and a click on it pets it', async ($, on) => {
  const { saved, toasts } = await startedWith($, on)
  const view = await mount($, 'pokemon', 'Pokémon')
  const spot = await clientIn(view, 'touch-haunter')
  expect(spot.props.spots[0].card).toEqual(['Haunter, Lv. 27', 'HP 64/64', '619 XP to Lv. 28', 'Evolves into Gengar with a Link Cable, its button from Lv. 40', 'Friendship 97/255, wary of you'])
  await view.resize({ columns: 40, rows: 10, in: 'touch-haunter' })
  const onMon = Math.floor(((spot.props.spots[0].left + spot.props.spots[0].right) / 2) * 40)

  await view.pointer({ type: 'move', x: 0, y: 5, in: 'touch-haunter' })
  expect(textOf(await view.drawn({ in: 'touch-haunter' }))).not.toContain('Haunter, Lv. 27')
  await view.pointer({ type: 'move', x: onMon, y: 5, in: 'touch-haunter' })
  expect(textOf(await view.drawn({ in: 'touch-haunter' }))).toContain('619 XP to Lv. 28')

  // A click beside the mon pets nothing, one on it pets it
  await view.pointer({ type: 'down', x: 0, y: 5, button: 'left', in: 'touch-haunter' })
  await view.pointer({ type: 'up', x: 0, y: 5, button: 'left', in: 'touch-haunter' })
  expect(saved.pets).toBeUndefined()
  await view.pointer({ type: 'down', x: onMon, y: 5, button: 'left', in: 'touch-haunter' })
  await view.pointer({ type: 'up', x: onMon, y: 5, button: 'left', in: 'touch-haunter' })
  expect(saved.pets).toBe(1)
  expect(toasts.at(-1)).toMatch(/^Haunter .* ♥$/)

  await view.pointer({ type: 'leave', x: onMon, y: 5, in: 'touch-haunter' })
  expect(textOf(await view.drawn({ in: 'touch-haunter' }))).not.toContain('Haunter, Lv. 27')
})

test("a small mon's short picture fits its card in two columns, or as many lines as fit with an ellipsis", async ($, on) => {
  await startedWith($, on)
  const view = await mount($, 'pokemon', 'Pokémon')
  const spot = await clientIn(view, 'touch-haunter')
  const at = (columns) => Math.floor(((spot.props.spots[0].left + spot.props.spots[0].right) / 2) * columns)
  // Five lines on a picture three rows high, with room across: two columns, every line kept
  await view.resize({ columns: 100, rows: 3, in: 'touch-haunter' })
  await view.pointer({ type: 'move', x: at(100), y: 1, in: 'touch-haunter' })
  const wide = textOf(await view.drawn({ in: 'touch-haunter' }))
  expect(wide).toContain('Haunter, Lv. 27')
  expect(wide).toContain('Friendship 97/255, wary of you')
  expect(JSON.stringify(await view.drawn({ in: 'touch-haunter' }))).toContain('"flexDirection":"row","columnGap":2')
  // Too narrow for two: the lines that fit, the last an ellipsis
  await view.resize({ columns: 40, rows: 3, in: 'touch-haunter' })
  await view.pointer({ type: 'move', x: at(40), y: 1, in: 'touch-haunter' })
  const narrow = textOf(await view.drawn({ in: 'touch-haunter' }))
  expect(narrow).toContain('Haunter, Lv. 27')
  expect(narrow).toContain('…')
  expect(narrow).not.toContain('Friendship')
})

test('a pointer passing over the mon fast, gone before the card draws, leaves no card behind', async ($, on) => {
  await startedWith($, on)
  const view = await mount($, 'pokemon', 'Pokémon')
  const spot = await clientIn(view, 'touch-haunter')
  await view.resize({ columns: 40, rows: 10, in: 'touch-haunter' })
  const onMon = Math.floor(((spot.props.spots[0].left + spot.props.spots[0].right) / 2) * 40)
  // The leave comes before the Client draws again after the move
  await Promise.all([
    view.pointer({ type: 'move', x: onMon, y: 5, in: 'touch-haunter' }),
    view.pointer({ type: 'leave', x: onMon, y: 5, in: 'touch-haunter' }),
  ])
  expect(textOf(await view.drawn({ in: 'touch-haunter' }))).not.toContain('Haunter, Lv. 27')
})

test('the spot over the mon spans the stretch it walks, so it stays put as the mon moves', async ($, on) => {
  const { clock } = await startedWith($, on)
  const view = await mount($, 'pokemon', 'Pokémon')
  const first = await clientIn(view, 'touch-haunter')
  const pictures = new Set<string>()
  for (let k = 0; k < 60; k++) {
    await clock.advance(1000)
    pictures.add(propsOf(nodesOf(await view.drawn()).find((n) => n.type === 'Svg')).source)
    expect(await clientIn(view, 'touch-haunter')).toEqual(first)
  }
  expect(pictures.size).toBeGreaterThan(1)
})

test('the card counts the levels to a level evolution', async ($, on) => {
  await startedWith($, on, { mon: 'dratini', stats: { dratini: { xp: 3375 } } })
  const view = await mount($, 'pokemon', 'Pokémon')
  expect((await clientIn(view, 'touch-dratini')).props.spots[0].card).toEqual(['Dratini, Lv. 15', 'HP 40/40', '721 XP to Lv. 16', 'Evolves into Dragonair in 15 levels', 'Friendship 85/255, wary of you'])
})

test('on the desktop only the mon\'s pane opens, at the start and with /pokemon pane, the other tabs waiting for its buttons', async ($, on) => {
  // The app already draws, as at a reload
  const { opened, clock } = await startedWith($, on)
  await clock.advance(100)
  expect(opened).toEqual(['pokemon'])
  await mount($, 'pokemon', 'Pokémon')
  await run($, 'pane')
  opened.length = 0
  await run($, 'pane')
  expect(opened).toEqual(['pokemon'])
})

test('the desktop app joining after the session starts opens no tabs beside the mon\'s', async ($, on) => {
  on('session.attach', ($, e) => ({ clientId: e.clientId }))
  const { opened, clock } = await startedWith($, on, {}, {}, { surfaces: ['terminal'] })
  await clock.advance(100)
  expect(opened).toEqual(['pokemon'])
  await $.session.attach({ surface: 'desktop', clientId: 'desktop:default' })
  expect(opened).toEqual(['pokemon'])
})

test("in focus the Journal's icon keeps its count beside it", async ($, on) => {
  const { clock } = await startedWith($, on, { journal: [], debug: true, paneButtons: true })
  const view = await mount($, 'pokemon', 'Pokémon', 110)
  await run($, 'kill')
  await clock.advance(100)
  await run($, 'focus 60')
  await clock.advance(100)
  const icons = await clientIn(view, 'card-icons')
  expect(icons.props.buttons.find((b) => b.key === 'open-journal').label).toMatch(/^📓 \d+$/)
})

test("the pane's buttons start unfolded for a save that never folded them, and ⌃ folds them for good", async ($, on) => {
  // null for a save that never said, as the kit fills in folded for one that has no word at all
  const { saved } = await startedWith($, on, { journal: [], paneButtons: null })
  const view = await mount($, 'pokemon', 'Pokémon', 110)
  expect((await clientIn(view, 'card')).props.buttons.map((b) => b.label)).toContain('⚙ Settings')
  await view.press({ key: 'fold-buttons', in: 'card' })
  expect(saved.paneButtons).toBe(false)
  expect((await clientIn(view, 'card')).props.buttons).toEqual([{ key: 'fold-buttons', label: '⋯', plain: true }])
})

test('opening the Pokédex ticks a new trainer\'s first step, its first look still to come', async ($, on) => {
  const { saved } = await startedWith($, on, { journal: [], paneButtons: true, guided: true, tutorial: true })
  const view = await mount($, 'pokemon', 'Pokémon', 110)
  await view.press({ key: 'open-dex', in: 'card' })
  expect(saved.tipsSeen).toContain('dex-opened')
  expect(saved.tipsSeen ?? []).not.toContain('tab-pokedex')
})

test('the row along the pane\'s top opens the Pokédex, Box, Journal, and Settings tabs in front, the Journal counting what\'s new, and keeps a tab open in its place', async ($, on) => {
  const { opened, closed, focused, clock, saved } = await startedWith($, on, { journal: [], debug: true })
  const view = await mount($, 'pokemon', 'Pokémon', 110)
  // Folded, as the kit starts it, only ⋯ shows, in the corner, and it unfolds the row, saved
  expect((await clientIn(view, 'card')).props.buttons).toEqual([{ key: 'fold-buttons', label: '⋯', plain: true }])
  expect(nodesOf(await view.drawn()).some((n) => n.type === 'Client' && (n.key ?? propsOf(n).key) === 'to-band')).toBe(false)
  await view.press({ key: 'fold-buttons', in: 'card' })
  expect(saved.paneButtons).toBe(true)
  const row = await clientIn(view, 'card')
  expect(row.props.buttons.map((b) => b.label)).toEqual(['📕 Pokédex', '📦 Box', '👥 Party', '🎒 Bag', '🏟 Gyms (!)', '📓 Journal', '🪪 Card', '⚙ Settings', '⌃'])
  // The band's button stands apart, on the row's left, the rest on its right
  const nodes = nodesOf(await view.drawn())
  const keyOf = (n) => n.key ?? propsOf(n).key
  const rowBox = nodes.find((n) => (n.props?.children ?? n.children ?? []).some((c) => c?.type === 'Client' && keyOf(c) === 'card'))
  expect((rowBox.props?.children ?? rowBox.children).map(keyOf)).toEqual(['to-band', 'card'])
  expect(propsOf(rowBox).justifyContent).toBe('space-between')
  // A new entry while the Journal's tab isn't open counts on its button
  await run($, 'kill')
  await clock.advance(100)
  expect((await clientIn(view, 'card')).props.buttons[5].label).toMatch(/^📓 Journal \(\d+\)$/)
  opened.length = 0
  closed.length = 0
  for (const key of ['open-dex', 'open-box', 'open-journal', 'open-settings']) await view.press({ key, in: 'card' })
  // Each asks to come to the front, and stays where it is among the tabs
  expect(focused).toEqual(['pokedex', 'box', 'journal', 'settings'])
  expect(closed).toEqual([])
  expect(opened).toEqual(['pokedex', 'box', 'journal', 'settings'])
  // A tab open keeps its button where it stands, a press bringing it to the front
  await clock.advance(100)
  expect((await clientIn(view, 'card')).props.buttons.map((b) => b.label)).toEqual(['📕 Pokédex', '📦 Box', '👥 Party', '🎒 Bag', '🏟 Gyms', expect.stringMatching(/^📓 Journal/), '🪪 Card', '⚙ Settings', '⌃'])
})

test('⇩ Band moves the mon to the band above the prompt, and the band\'s ⇧ Pane moves it back', async ($, on) => {
  on('ui.render', () => ({ type: 'Text', props: {}, children: ['drawn by Claude Code'] }))
  const { opened, saved, toasts } = await startedWith($, on, { paneButtons: true })
  const view = await mount($, 'pokemon', 'Pokémon')
  await view.press({ key: 'to-band', in: 'to-band' })
  expect(saved.pane).toBe(false)
  // The desktop draws the band again only with the next message, so the toast says so
  expect(toasts.at(-1)).toBe('Haunter is back above the prompt, where it shows once you send your next message.')
  // A last draw of the closing pane leaves the mon on the band
  await view.redraw()
  const band = await $.ui.mount({
    plugin: 'pokeclaude-mod', surface: 'desktop', component: 'AbovePrompt', requestId: 'band', viewport: { columns: 120, rows: 40 },
    props: { hasSurvey: false, isWorking: false, maxRows: 20, bodyColumns: 120, scroll: { offset: 0, bodyRows: 20 }, view: {} },
  })
  const back = await clientIn(band, 'to-pane')
  expect(back.props.buttons).toEqual([{ key: 'to-pane', label: '⇧', tip: 'Pane', tipBelow: true, plain: true }])
  // It stands at the band's right end, past the mon and its meters
  const tree = await band.drawn()
  const mine = modTree(tree)
  const right = (mine.props?.children ?? mine.children).at(-1)
  const last = (right.props?.children ?? right.children).at(-1)
  expect(last.type === 'Client' && (last.key ?? propsOf(last).key)).toBe('to-pane')
  opened.length = 0
  await band.press({ key: 'to-pane', in: 'to-pane' })
  expect(saved.pane).toBe(true)
  expect(opened).toEqual(['pokemon'])
  // A second press of a button drawn before the move does nothing
  await band.press({ key: 'to-pane', in: 'to-pane' })
  expect(opened).toEqual(['pokemon'])
})

test("on the band a 💬 beside ⇧ counts Professor Oak's news waiting in the pane, and a press on it moves the mon there too", async ($, on) => {
  on('ui.render', () => ({ type: 'Text', props: {}, children: ['drawn by Claude Code'] }))
  const { opened, saved, clock } = await startedWith($, on, { pane: false, trainerLevel: 10, showAll: false, oakNews: ['lore:rain', 'lore:bug'] })
  const band = await $.ui.mount({
    plugin: 'pokeclaude-mod', surface: 'desktop', component: 'AbovePrompt', requestId: 'band', viewport: { columns: 120, rows: 40 },
    props: { hasSurvey: false, isWorking: false, maxRows: 20, bodyColumns: 120, scroll: { offset: 0, bodyRows: 20 }, view: {} },
  })
  await clock.advance(100)
  expect((await clientIn(band, 'to-pane')).props.buttons).toEqual([
    { key: 'to-pane-oak', label: '💬 2', tip: 'Oak', tipBelow: true, plain: true },
    { key: 'to-pane', label: '⇧', tip: 'Pane', tipBelow: true, plain: true },
  ])
  opened.length = 0
  await band.press({ key: 'to-pane-oak', in: 'to-pane' })
  expect(saved.pane).toBe(true)
  expect(opened).toEqual(['pokemon'])
})

test("on the band the small Egg stands alone, the Eggs waiting behind it told in the Bag, and the one-line band names the foe it faces", async ($, on) => {
  on('ui.render', () => ({ type: 'Text', props: {}, children: ['drawn by Claude Code'] }))
  const egg = { mon: 'eevee', key: 'eevee', tier: 'uncommon', variant: 'default', steps: 30, total: 100 }
  const { clock } = await startedWith($, on, { pane: false, debug: true, egg, eggsWaiting: [{ ...egg, mon: 'onix', key: 'onix' }, { ...egg, mon: 'pidgey', key: 'pidgey' }] })
  const props = { hasSurvey: false, isWorking: false, maxRows: 20, bodyColumns: 120, scroll: { offset: 0, bodyRows: 20 }, view: {} }
  const band = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'AbovePrompt', requestId: 'band', viewport: { columns: 120, rows: 40 }, props })
  await clock.advance(100)
  expect(textOf(await band.drawn())).not.toMatch(/waiting|\+2/)
  expect(await run($, 'stats')).not.toContain('waiting')
  expect(await run($, 'bag')).toContain('🥚 2 Eggs wait their turn, each starting as the one you carry hatches.')
  await band.unmount()
  const line = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'AbovePrompt', requestId: 'band', viewport: { columns: 120, rows: 40 }, props: { ...props, maxRows: 3 } })
  expect(await run($, 'wild pidgey')).toBe('A wild Pidgey is on its way.')
  await clock.advance(15000)
  expect(textOf(await line.drawn())).toMatch(/Haunter Lv \d+ · vs\. wild Pidgey/)
  // With the battle's buttons after it all
  expect((await clientIn(line, 'battle')).props.buttons.map((b) => b.key)).toEqual(['catch', 'attack'])
})

test('the mon fainted has 🏥 Center where Catch and Attack stand, a press taking it to a Pokémon Center', async ($, on) => {
  on('ui.render', () => ({ type: 'Text', props: {}, children: ['drawn by Claude Code'] }))
  const { saved, clock } = await startedWith($, on, { pane: false, debug: true, stats: { haunter: { ...STATS.haunter, fainted: { ms: 0, at: 0 } } } })
  const band = await $.ui.mount({
    plugin: 'pokeclaude-mod', surface: 'desktop', component: 'AbovePrompt', requestId: 'band', viewport: { columns: 120, rows: 40 },
    props: { hasSurvey: false, isWorking: false, maxRows: 6, bodyColumns: 120, scroll: { offset: 0, bodyRows: 6 }, view: {} },
  })
  await clock.advance(100)
  expect((await clientIn(band, 'center')).props.buttons).toEqual([{ key: 'party-center', label: '🏥 Center', variant: 'primary' }])
  await band.press({ key: 'party-center', in: 'center' })
  await clock.advance(1000)
  expect(saved.stats.haunter.healing?.until).toBeGreaterThan(0)
  expect(nodesOf(await band.drawn()).some((n) => n.type === 'Client' && (n.key ?? propsOf(n).key) === 'center')).toBe(false)
})

test("on the band the meters keep the battle buttons' width, the picture stands on the row's floor, and the card over it is one line", async ($, on) => {
  on('ui.render', () => ({ type: 'Text', props: {}, children: ['drawn by Claude Code'] }))
  const { clock } = await startedWith($, on, { pane: false, debug: true })
  const band = await $.ui.mount({
    plugin: 'pokeclaude-mod', surface: 'desktop', component: 'AbovePrompt', requestId: 'band', viewport: { columns: 120, rows: 40 },
    props: { hasSurvey: false, isWorking: false, maxRows: 6, bodyColumns: 120, scroll: { offset: 0, bodyRows: 6 }, view: {} },
  })
  await clock.advance(100)
  const metersWidth = async () => nodesOf(await band.drawn()).find((n) => propsOf(n).minWidth > 1 && textOf(n).includes('Lv '))
  // Catch and Attack, each a native button's two more, a column between
  expect(propsOf(await metersWidth()).minWidth).toBe('Catch'.length + 2 + 'Attack'.length + 2 + 1 + 1)
  const row = nodesOf(await band.drawn()).find((n) => propsOf(n).minHeight > 0 && nodesOf(n).some((c) => (c.key ?? propsOf(c).key) === 'scene'))
  expect(propsOf(row).alignItems).toBe('flex-end')
  // The card shows by itself as the pointer is on the picture, the spot's Client having none
  const scene = nodesOf(await band.drawn()).find((n) => (n.key ?? propsOf(n).key) === 'scene')
  const card = nodesOf(scene).find((n) => propsOf(n).display === 'none' && n.hover?.display === 'flex')
  expect(textOf(card)).toBe('Haunter, Lv. 27 · HP 64/64')
  expect(propsOf(card)).toMatchObject({ position: 'absolute', top: 0, right: 0 })
  expect((await clientIn(band, 'touch-haunter')).props.spots[0].card).toEqual([])
  expect(await run($, 'wild pidgey')).toBe('A wild Pidgey is on its way.')
  await clock.advance(15000)
  expect(await clientIn(band, 'battle')).toBeDefined()
  expect(propsOf(await metersWidth()).minWidth).toBe(17)
})

test('a narrow band lets the errand go first, then the present, which goes back into the scene', async ($, on) => {
  on('ui.render', () => ({ type: 'Text', props: {}, children: ['drawn by Claude Code'] }))
  const egg = { mon: 'eevee', key: 'eevee', tier: 'uncommon', variant: 'default', steps: 30, total: 100 }
  const { clock } = await startedWith($, on, { pane: false, bag: {}, route: { index: 5, day: dayKey(0) }, errands: { dig: { met: 1, done: 10 } }, egg, presents: [{ event: 'Halloween' }] })
  const keysAt = async (columns) => {
    const band = await $.ui.mount({
      plugin: 'pokeclaude-mod', surface: 'desktop', component: 'AbovePrompt', requestId: 'band', viewport: { columns, rows: 40 },
      props: { hasSurvey: false, isWorking: false, maxRows: 8, bodyColumns: columns, scroll: { offset: 0, bodyRows: 8 }, view: {} },
    })
    await clock.advance(200)
    const tree = await band.drawn()
    await band.unmount()
    return { tree, keys: nodesOf(tree).map((n) => n.key ?? propsOf(n).key).filter((k) => ['band-egg', 'band-present', 'band-errand'].includes(k)) }
  }
  // The present's orange box, in the scene's picture or not
  const WRAP = '#f28c28'
  const sceneOf = (tree) => propsOf(nodesOf(tree).find((n) => n.type === 'Svg' && propsOf(n).alt.startsWith('Haunter'))).source
  const wide = await keysAt(120)
  expect(wide.keys).toEqual(['band-egg', 'band-present', 'band-errand'])
  expect(sceneOf(wide.tree)).not.toContain(WRAP)
  expect((await keysAt(70)).keys).toEqual(['band-egg', 'band-present'])
  const narrow = await keysAt(60)
  expect(narrow.keys).toEqual(['band-egg'])
  // The present, out of the band's left end, stands in the scene by the mon
  expect(sceneOf(narrow.tree)).toContain(WRAP)
})

test('a narrow band keeps a person waiting on your pick past the present, the one waiting on you', async ($, on) => {
  on('ui.render', () => ({ type: 'Text', props: {}, children: ['drawn by Claude Code'] }))
  const egg = { mon: 'eevee', key: 'eevee', tier: 'uncommon', variant: 'default', steps: 30, total: 100 }
  const { clock } = await startedWith($, on, { pane: false, bag: {}, route: { index: 5, day: dayKey(0) }, errands: { dig: { met: 1, done: 25 } }, egg, presents: [{ event: 'Halloween' }] })
  const keysAt = async (columns) => {
    const band = await $.ui.mount({
      plugin: 'pokeclaude-mod', surface: 'desktop', component: 'AbovePrompt', requestId: 'band', viewport: { columns, rows: 40 },
      props: { hasSurvey: false, isWorking: false, maxRows: 8, bodyColumns: columns, scroll: { offset: 0, bodyRows: 8 }, view: {} },
    })
    await clock.advance(200)
    const tree = await band.drawn()
    await band.unmount()
    return nodesOf(tree).map((n) => n.key ?? propsOf(n).key).filter((k) => ['band-egg', 'band-present', 'band-errand'].includes(k))
  }
  expect(await keysAt(160)).toEqual(['band-egg', 'band-present', 'band-errand'])
  // The widest band too narrow for them all lets the present go first
  let keys: string[] = []
  for (let columns = 160; columns >= 40 && keys.length !== 2; columns -= 2) keys = await keysAt(columns)
  expect(keys).toEqual(['band-egg', 'band-errand'])
})

test("the band's card has the room left of the picture but for the left end's columns, and none in a band too narrow for it", () => {
  const site = { bodyColumns: 60, metersColumns: 16, toPane: [{ label: '⇧', tip: 'Pane' }] }
  // The meters' padding and the margin, the meters, and ⇧ with its tip
  expect(cardRoom(site)).toBe(60 - (1 + 16 + 2 + 6))
  expect(cardRoom(site, 20)).toBe(60 - 25 - 20)
  expect(cardRoom({ ...site, bodyColumns: 24 })).toBe(0)
})

test('the band with no room for the mon draws its picture for a photo all the same', () => {
  const el = new Proxy({}, { get: (_, k) => (props) => ({ k, props }) })
  const kept = { ...S }
  Object.assign(S, { mon: 'pikachu', variant: 'default', visitor: null, wild: null, attack: null, evolving: null, crew: [], size: 'large', crewWidth: 0, x: 0 })
  S.stats = { ...S.stats, pikachu: { xp: 3000, caught: true } }
  try {
    drawScene(el, { surface: 'desktop', requestId: 'band' }, { maxRows: 3, bodyColumns: 120 })
    expect(bandZoom()).toBeNull()
    expect(svgNow()).toContain('<svg')
  } finally {
    Object.assign(S, kept)
  }
})

test('a session that left the scene on the band opens no tab on start, and on the desktop says the band shows with the next message', async ($, on) => {
  const { opened, toasts, clock } = await startedWith($, on, { pane: false })
  await clock.advance(100)
  expect(opened).toEqual([])
  expect(toasts).toContain('Haunter is above the prompt, where it shows once you send your next message.')
})

test('a present waits in a row of its own with an Open button, and shows what was inside once open', async ($, on) => {
  const { saved, toasts, clock } = await startedWith($, on, { presents: [{ event: 'Halloween' }] })
  const view = await mount($, 'pokemon', 'Pokémon')
  expect(textOf(await view.drawn())).toContain('Halloween present')
  expect(textOf(await view.drawn())).toContain('What could be inside?')
  await view.press({ key: 'open-present', in: 'open-present' })
  expect(toasts.at(-1)).toBe('You untie the ribbon...')
  await clock.advance(3000)
  expect(saved.presents).toEqual([])
  expect(textOf(await view.drawn())).toMatch(/Inside was an? .+!/)
  expect(nodesOf(await view.drawn()).some((n) => n.type === 'Client' && (n.key ?? propsOf(n).key) === 'open-present')).toBe(false)
})

test('a terminal session with the scene on the band says nothing of it', async ($, on) => {
  const { toasts, clock } = await startedWith($, on, { pane: false }, {}, { surfaces: ['terminal'] })
  await clock.advance(100)
  expect(toasts.filter((t) => t.includes('above the prompt'))).toEqual([])
})

test('a mon seen shows its types and how to get it, and one caught its family and its entry too', () => {
  const dex = { squirtle: { seen: 1, caught: 1 }, blastoise: { seen: 2 }, eevee: { seen: 3, caught: 3 }, jolteon: { seen: 4 } }
  const flavor = (key) => 'Entry of ' + key
  expect(dexInfoLines(dex, 'blastoise', flavor)).toEqual(['Type: Water', 'Evolve Wartortle into Blastoise at Lv. 36, or meet it in the wild after a pass of the whole map', 'Catch it to read its Pokédex entry.'])
  expect(dexInfoLines(dex, 'squirtle', flavor)).toEqual(['Entry of squirtle', 'Type: Water', 'Family: Squirtle → ??? → Blastoise', 'Found in the wild'])
  expect(dexInfoLines(dex, 'eevee', flavor)[2]).toBe('Family: Eevee → (??? / Jolteon / ??? / ??? / ???)')
  expect(dexInfoLines(dex, 'rattata', flavor)).toEqual([])
  const species = {
    flavor_text_entries: [
      { language: { name: 'ja' }, version: { name: 'red' }, flavor_text: '...' },
      { language: { name: 'en' }, version: { name: 'yellow' }, flavor_text: 'Yellow text' },
      { language: { name: 'en' }, version: { name: 'red' }, flavor_text: 'After birth, its back swells\nand hardens into a\fshell.' },
    ],
  }
  expect(flavorFrom(species)).toBe('After birth, its back swells and hardens into a shell.')
})

test('a caught mon clicked in the Pokédex reads its entry from PokéAPI once, and keeps it', async ($, on) => {
  const fetched: string[] = []
  on('http.fetch', ($, e) => {
    fetched.push(e.url)
    const species = { flavor_text_entries: [{ language: { name: 'en' }, version: { name: 'red' }, flavor_text: 'Its tail\nburns.' }] }
    return { value: { status: 200, ok: true, text: JSON.stringify(species) } }
  })
  const dex = { charmander: { seen: 1, caught: 1 } }
  const { saved, clock } = await startedWith($, on, { dex })
  const view = await mount($, 'pokedex', 'Pokédex')
  const pick = async () => {
    await clickSpot(view, 'dex-pick-charmander')
    await clock.advance(100)
  }
  await pick()
  expect(saved.dexFlavor).toEqual({ charmander: 'Its tail burns.' })
  expect(textOf(await view.drawn())).toContain('Its tail burns.')
  expect(textOf(await view.drawn())).toContain('Family: Charmander → ??? → ???')
  await pick()
  expect(fetched).toEqual(['https://pokeapi.co/api/v2/pokemon-species/4'])
})

test('a Pokédex entry PokéAPI never answers is given up after 15 s, and a click asks again', async ($, on) => {
  let asked = 0
  on('http.fetch', () => {
    asked++
    return new Promise(() => {})
  })
  const { clock } = await startedWith($, on, { dex: { charmander: { seen: 1, caught: 1 } } })
  const view = await mount($, 'pokedex', 'Pokédex')
  await clickSpot(view, 'dex-pick-charmander')
  await clock.advance(100)
  expect(textOf(await view.drawn())).toContain('Reading its entry…')
  await clock.advance(15000)
  expect(textOf(await view.drawn())).toContain("Its entry couldn't be read. Click it to try again.")
  await clickSpot(view, 'dex-pick-charmander')
  await clock.advance(100)
  expect(asked).toBe(2)
})

test('a page of the Pokédex has one click layer a row, not one a cell, each spot a cell of it', async ($, on) => {
  await startedWith($, on, { dex: { pidgey: { seen: 1, caught: 1 } } })
  const view = await mount($, 'pokedex', 'Pokédex')
  const nodes = nodesOf(await view.drawn())
  const pictures = nodes.filter((n) => n.type === 'Svg' && !isMapPart(n)).length
  const layers = nodes.filter((n) => n.type === 'Client' && (n.key ?? propsOf(n).key).startsWith('dex-row-'))
  expect(layers.length).toBeLessThan(pictures)
  expect(layers.reduce((sum, n) => sum + propsOf(n).props.spots.length, 0)).toBe(pictures)
  const [first] = propsOf(layers[0]).props.spots
  expect(first).toMatchObject({ press: 'dex-pick-bulbasaur', left: 0, card: ['#001 ???'] })
})

test('/pokemon dex on the desktop opens the Pokédex grid, a page at a time, with an entry for the mon clicked', async ($, on) => {
  const dex = { rattata: { seen: 1 }, pikachu: { seen: 1, caught: 2, shiny: true } }
  const { opened } = await startedWith($, on, { dex })
  await mount($, 'pokemon', 'Pokémon')
  expect(await run($, 'dex')).toMatch(/^Pokédex: seen 2, caught 1 of 151/)
  expect(opened).toContain('pokedex')

  const view = await mount($, 'pokedex', 'Pokédex')
  const pictures = async () => nodesOf(await view.drawn()).filter((n) => n.type === 'Svg' && !isMapPart(n)).map((n) => propsOf(n).alt)
  const shown = async () => textOf(await view.drawn())
  expect(await shown()).toContain('Seen 2, caught 1 of 151.')
  expect(await shown()).toContain('Page 1 of 8')
  const first = await pictures()
  expect(first).toHaveLength(20)
  expect(first[0]).toBe('#001 ???')
  expect(first[18]).toBe('Rattata')

  // The arrows are buttons in a Client, and each picture has a spot over it that takes a click
  await view.press({ key: 'dex-next', in: 'dex-pager' })
  expect(await shown()).toContain('Page 2 of 8')
  expect(await shown()).toContain('Click a mon to see its entry.')
  expect((await pictures())[4]).toBe('Pikachu')
  const pikachu = await spotFor(view, 'dex-pick-pikachu')
  await view.pointer({ type: 'move', x: pikachu.x, y: 3, in: pikachu.key })
  expect(textOf(await view.drawn({ in: pikachu.key }))).toContain('Pikachu')
  await view.pointer({ type: 'down', x: pikachu.x, y: 3, button: 'left', in: pikachu.key })
  await view.pointer({ type: 'up', x: pikachu.x, y: 3, button: 'left', in: pikachu.key })
  const entry = await shown()
  expect(entry).toContain('#025 Pikachu, common. Caught ◓ ✦.')
  expect(entry).toMatch(/First seen \d{4}-\d{2}-\d{2} \d{2}:\d{2}/)
  expect(entry).toMatch(/First caught \d{4}-\d{2}-\d{2} \d{2}:\d{2}/)
  expect(entry).toContain('Caught at least once')

  await view.press({ key: 'dex-prev', in: 'dex-pager' })
  await view.press({ key: 'dex-prev', in: 'dex-pager' })
  expect(await shown()).toContain('Page 8 of 8')
  expect((await pictures()).at(-1)).toBe('#151 ???')
})

test("a kind caught shiny has a ✨ by its number, and its entry picks its usual colors or its shiny ones; one not shiny has no choice", async ($, on) => {
  const dex = { pikachu: { seen: 1, caught: 2, shiny: true }, raichu: { seen: 1, caught: 2 } }
  await startedWith($, on, { dex })
  await mount($, 'pokemon', 'Pokémon')
  await run($, 'dex')
  const view = await mount($, 'pokedex', 'Pokédex')
  await view.press({ key: 'dex-next', in: 'dex-pager' })
  const picture = async (alt: string) => JSON.stringify(nodesOf(await view.drawn()).find((n) => n.type === 'Svg' && propsOf(n).alt === alt))
  expect(textOf(await view.drawn())).toContain('#025✨')
  expect(textOf(await view.drawn())).not.toContain('#026✨')
  const shiny = await picture('Pikachu')
  await clickSpot(view, 'dex-pick-pikachu')
  const colors = async () => JSON.stringify(await view.drawn({ in: 'dex-colors' }))
  expect(await colors()).toContain('● ✨ Shiny')
  expect(await colors()).toContain('Pikachu colors:')
  // In its own frame atop the tab, over the Pokédex's head
  const tree = JSON.stringify(await view.drawn())
  expect(tree.indexOf('dex-colors')).toBeGreaterThan(-1)
  expect(tree.indexOf('dex-colors')).toBeLessThan(tree.indexOf('Seen 2, caught 2 of 151.'))
  await view.press({ key: 'dex-colors-plain:pikachu', in: 'dex-colors' })
  expect(await colors()).toContain('● Plain')
  const plain = await picture('Pikachu')
  expect(plain).not.toBe(shiny)
  // The ✨ stays by its number, as it was caught shiny all the same
  expect(textOf(await view.drawn())).toContain('#025✨')
  await view.press({ key: 'dex-colors-shiny:pikachu', in: 'dex-colors' })
  expect(await picture('Pikachu')).toBe(shiny)
  await clickSpot(view, 'dex-pick-raichu')
  expect(nodesOf(await view.drawn()).some((n) => n.type === 'Client' && (n.key ?? propsOf(n).key) === 'dex-colors')).toBe(false)
})

test("a Pokédex entry tells Professor Oak's latest study of its kind", async ($, on) => {
  const dex = { pikachu: { seen: 1, caught: 2 } }
  const specimens = [
    { key: 'pikachu', day: '2026-11-20', note: '{name} made friends with Daisy at once.' },
    { key: 'pikachu', day: '2026-11-24', note: '{name} sorted my books by color. Helpful, I suppose.' },
  ]
  await startedWith($, on, { dex, specimens })
  await mount($, 'pokemon', 'Pokémon')
  await run($, 'dex')
  const view = await mount($, 'pokedex', 'Pokédex')
  await view.press({ key: 'dex-next', in: 'dex-pager' })
  await clickSpot(view, 'dex-pick-pikachu')
  const entry = textOf(await view.drawn())
  expect(entry).toContain('📌 Studied by Professor Oak on Nov 24: Pikachu sorted my books by color. Helpful, I suppose.')
  expect(entry).not.toContain('Nov 20')
})

test("in Cozy mode, which sets his Lab aside, a Pokédex entry tells nothing of Professor Oak's study", async ($, on) => {
  const dex = { pikachu: { seen: 1, caught: 2 } }
  await startedWith($, on, { dex, mode: 'cozy', specimens: [{ key: 'pikachu', day: '2026-11-20', note: '{name} made friends with Daisy at once.' }] })
  await mount($, 'pokemon', 'Pokémon')
  await run($, 'dex')
  const view = await mount($, 'pokedex', 'Pokédex')
  await view.press({ key: 'dex-next', in: 'dex-pager' })
  await clickSpot(view, 'dex-pick-pikachu')
  const entry = textOf(await view.drawn())
  expect(entry).toContain('#025 Pikachu')
  expect(entry).not.toContain('📌 Studied by')
})

test('the Pokédex pane fits more mons to a page as it grows, and keeps the page it was on', async ($, on) => {
  await startedWith($, on)
  await mount($, 'pokemon', 'Pokémon')
  await run($, 'dex')
  const view = await mount($, 'pokedex', 'Pokédex')
  const pictures = async () => nodesOf(await view.drawn()).filter((n) => n.type === 'Svg' && !isMapPart(n)).length
  expect(await pictures()).toBe(20)
  await view.press({ key: 'dex-next', in: 'dex-pager' })
  await view.press({ key: 'dex-next', in: 'dex-pager' })
  expect(textOf(await view.drawn())).toContain('Page 3 of 8')
  // Wider and taller: the page grows to 40 mons at most, from the mon it started with, #041
  await view.redraw({ title: 'Pokédex', isFocused: false, bodyColumns: 130, placement: 'dock', scroll: { offset: 0, bodyRows: 90 }, view: {} })
  expect(await pictures()).toBe(40)
  expect(textOf(await view.drawn())).toContain('Page 2 of 4')
  expect(nodesOf(await view.drawn()).filter((n) => n.type === 'Svg').map((n) => propsOf(n).alt)[0]).toBe('#041 ???')
})

test('the grid takes cells about 11 columns wide, and as many rows as fit under the rest', () => {
  expect(dexGrid(53, 60)).toEqual({ across: 4, down: 5 })
  expect(dexGrid(130, 90)).toEqual({ across: 11, down: 9 })
  expect(dexGrid(20, 10)).toEqual({ across: 3, down: 1 })
})

test('a page of the Pokédex shows caught mons in color, and the rest as silhouettes', () => {
  const page = dexPage({ rattata: { seen: 1 }, pidgey: { seen: 1, caught: 2 } }, 20)
  expect(page.entries.map((m) => m.key)).toEqual(DEX.slice(0, 20))
  expect(page.entries[0]).toMatchObject({ label: '#001', alt: '#001 ???', detail: ['#001 ???. Not seen yet.'] })
  expect(page.entries[18]).toMatchObject({ label: '#019', alt: 'Rattata' })
  expect(page.entries[18].detail[0]).toBe('#019 Rattata, common. Seen, not caught yet.')
  const fills = (svg) => new Set([...svg.matchAll(/fill="(#[0-9a-f]{6})"/g)].map((m) => m[1]))
  expect([...fills(page.entries[0].svg)]).toEqual(['#4a4a5a'])
  expect([...fills(page.entries[18].svg)]).toEqual(['#9a9ab0'])
  expect(fills(page.entries[15].svg).size).toBeGreaterThan(3)
})

test('a page holds fewer mons when their pictures would pass what a drawn tree may hold', () => {
  const all = Object.fromEntries(DEX.map((key) => [key, { seen: 1, caught: 1, shiny: true }]))
  const pages = dexPages(all, 151)
  expect(pages.length).toBeGreaterThan(1)
  expect(pages.flat()).toEqual(DEX)
  for (const keys of pages) expect(JSON.stringify(dexPage(all, 151, keys[0])).length).toBeLessThan(95000)
  // Silhouettes are small, so a dex with nothing caught fits on one page
  expect(dexPages({}, 40).map((keys) => keys.length)).toEqual([40, 40, 40, 31])
})

test('a catch counts in the dex and moves its last catch on; one from before counting counts once', () => {
  expect(mergedDexEntry(undefined, { caught: 5 })).toEqual({ caught: 5, catches: 1, lastCaught: 5 })
  expect(mergedDexEntry({ seen: 1, caught: 5, catches: 1, lastCaught: 5 }, { caught: 9 })).toEqual({ seen: 1, caught: 5, catches: 2, lastCaught: 9 })
  expect(mergedDexEntry({ seen: 1, caught: 5 }, { caught: 9 })).toEqual({ seen: 1, caught: 5, catches: 2, lastCaught: 9 })
  expect(mergedDexEntry({ seen: 1 }, { seen: 3 })).toEqual({ seen: 1 })
})

test('an entry tells when its mon was first seen, first and last caught, and how many times', () => {
  const at = (h) => new Date(2026, 9, 27, h, 5).getTime()
  const dex = { pikachu: { seen: at(9), caught: at(10), catches: 3, lastCaught: at(12) } }
  expect(dexEntryLines(dex, 'pikachu')).toEqual([
    '#025 Pikachu, common. Caught ◓.',
    'First seen 2026-10-27 09:05',
    'First caught 2026-10-27 10:05',
    'Last caught 2026-10-27 12:05',
    'Caught 3 times',
  ])
})

test('/pokemon favorite picks a mon from the box for the Trainer Card', async ($, on) => {
  const { saved } = await startedWith($, on, { stats: { ...structuredClone(STATS), dratini: { xp: 3375 } } })
  expect(await run($, 'favorite')).toBe('No Card partner picked, so your Trainer Card shows your highest level mon. /pokemon favorite <mon> picks one.')
  expect(await run($, 'favorite pidgey')).toBe("Pidgey isn't in your box.")
  expect(await run($, 'favorite nope')).toBe('Unknown mon "nope". /pokemon box lists yours.')
  expect(await run($, 'favorite dratini')).toBe('Dratini is your Card partner now.')
  expect(saved.favorite).toBe('dratini')
  expect(await run($, 'favorite')).toBe('Dratini is your Card partner. /pokemon favorite <mon> picks one.')
})

test('/pokemon card saves the Trainer Card under ~/.claude, with the gym badges won and the ribbons the save has earned', async ($, on) => {
  const dex = { caterpie: { seen: 1, caught: 2 }, pikachu: { seen: 1, caught: 2, shiny: true }, rattata: { seen: 1 } }
  const stats = { ...structuredClone(STATS), dratini: { xp: 3375, nickname: 'Noodle' } }
  const gyms = { brock: { at: 1, mon: 'haunter' } }
  const { saved, files } = await startedWith($, on, { dex, stats, pets: 120, feeds: 7, favorite: 'dratini', gyms }, { USERPROFILE: 'C:\\Users\\trainer' })
  const path = 'C:/Users/trainer/.claude/pokemon-photos/trainer-cards/pokemon-trainer-card.html'
  expect(await run($, 'card Ash <Ketchum>')).toBe('Saved your Trainer Card to ' + path + '. Ask Claude to publish it as an Artifact to share it. It is in the name of Ash <Ketchum> now.')
  expect(saved.trainer).toBe('Ash <Ketchum>')
  const html = files[path]
  // A whole document, so a browser shows the file as it is, then the page an Artifact takes
  expect(html.startsWith('<!doctype html>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>')).toBe(true)
  expect(html).toContain("<title>Ash &lt;Ketchum&gt;'s Trainer Card</title>")
  expect(html).not.toContain('<Ketchum>')
  // The Boulder Badge from Brock, the next gyms still a secret
  expect(html).toContain('Badges 1 / 8')
  expect(html).toContain('<b>Boulder</b><span>Brock</span>')
  expect(html).toContain('<b>???</b><span>A gym to beat</span>')
  // First Catch for a catch, Evolution for Haunter, Care for 100 pets, Bug Catcher for Caterpie
  for (const ribbon of ['First Catch', 'Evolution', 'Care', 'Bug Catcher']) expect(html).toContain('<div class="ribbon on"><i></i><b>' + ribbon + '</b>')
  expect(html).toContain('Noodle <small>Dratini</small>')
  expect(html).toContain('<dt>Pokédex caught</dt><dd>2 / 151</dd>')
  expect(html).toContain('<dt>Shiny caught</dt><dd>1</dd>')

  expect(await run($, 'card')).toMatch(/^Saved your Trainer Card/)
  expect(files[path]).toContain("<title>Ash &lt;Ketchum&gt;'s Trainer Card</title>")
})

test('the pane\'s card button opens the Trainer Card tab, whose button saves a fresh full card and opens it in the browser', async ($, on) => {
  const windows = { USERPROFILE: 'C:\\Users\\trainer', OS: 'Windows_NT' }
  const { files, ran, toasts, saved } = await startedWith($, on, { paneButtons: true }, windows)
  const view = await mount($, 'pokemon', 'Pokémon', 110)
  expect(await clientIn(view, 'card')).toBeDefined()
  saved.pets = 100
  await view.press({ key: 'open-card', in: 'card' })
  const card = await mount($, 'card', 'Trainer Card')
  await card.press({ key: 'card-full', in: 'card-actions' })
  expect(files['C:/Users/trainer/.claude/pokemon-photos/trainer-cards/pokemon-trainer-card.html']).toContain('<div class="ribbon on"><i></i><b>Care</b>')
  expect(ran).toEqual([['rundll32', 'url.dll,FileProtocolHandler', 'C:\\Users\\trainer\\.claude\\pokemon-photos\\trainer-cards\\pokemon-trainer-card.html']])
  expect(toasts.at(-1)).toBe('Opened your Trainer Card, saved at C:/Users/trainer/.claude/pokemon-photos/trainer-cards/pokemon-trainer-card.html.')
})

test("the Card tab's folder button shows the photos' folder, the cards' folder in it", async ($, on) => {
  const { ran, files } = await startedWith($, on, {}, { OS: 'Windows_NT', USERPROFILE: 'C:\\Users\\trainer' })
  const card = await mount($, 'card', 'Trainer Card')
  await card.press({ key: 'card-png', in: 'card-actions' })
  expect(Object.keys(files)).toContain('C:/Users/trainer/.claude/pokemon-photos/trainer-cards/pokemon-trainer-card-simple.html')
  await card.press({ key: 'card-folder', in: 'card-actions' })
  expect(ran.at(-1)[0]).toBe('powershell')
  expect(ran.at(-1).at(-1)).toContain("$p = 'C:\\Users\\trainer\\.claude\\pokemon-photos'")
})

test("the Card tab's folder button says so while there's no photo nor card yet", async ($, on) => {
  const { ran, toasts } = await startedWith($, on, {}, { OS: 'Windows_NT', USERPROFILE: 'C:\\Users\\trainer' })
  const card = await mount($, 'card', 'Trainer Card')
  await card.press({ key: 'card-folder', in: 'card-actions' })
  expect(ran.some((argv) => argv[0] === 'powershell')).toBe(false)
  expect(toasts.at(-1)).toBe('No photos yet: a 📷 or a saved card makes the folder.')
})

test('a folder opened on Windows has its straight and curly quotes doubled, so PowerShell reads its path whole', async ($, on) => {
  const { ran } = await startedWith($, on, {}, { OS: 'Windows_NT', USERPROFILE: "C:\\Users\\O'Bri\u2019en" })
  const card = await mount($, 'card', 'Trainer Card')
  await card.press({ key: 'card-png', in: 'card-actions' })
  await card.press({ key: 'card-folder', in: 'card-actions' })
  expect(ran.at(-1).at(-1)).toContain("$p = 'C:\\Users\\O''Bri\u2019\u2019en\\.claude\\pokemon-photos'")
})

test('the card button opens the card with open on macOS and xdg-open elsewhere', async ($, on) => {
  const { ran } = await startedWith($, on, { paneButtons: true }, { HOME: '/home/ash' })
  const card = await mount($, 'card', 'Trainer Card')
  await card.press({ key: 'card-full', in: 'card-actions' })
  expect(ran).toEqual([['uname', '-s'], ['xdg-open', '/home/ash/.claude/pokemon-photos/trainer-cards/pokemon-trainer-card.html']])
})

test('a Client the desktop says failed has every Client drawn anew under fresh keys, at once, then after a wait that doubles while faults keep coming', () => {
  // The kit can't fail a Client, so the ui.fault hook's work runs here on the module's state
  let redraws = 0
  const $ = { ui: { invalidate: () => redraws++, log: () => {} } }
  Object.assign(S, { tick: 1000, clientGen: 0, clientsFaulted: false, clientsRedrawnAt: -Infinity, clientsWait: 60, paneVersion: 0 })
  expect(clientKey('card')).toBe('card')
  clientFaulted($, 'render')
  expect([clientKey('card'), redraws, S.paneVersion]).toEqual(['card~1', 1, 1])
  // Another soon after waits out the three seconds since the last
  S.tick += 30
  clientFaulted($, 'render')
  expect(clientKey('card')).toBe('card~1')
  S.tick += 29
  stepClients($)
  expect(clientKey('card')).toBe('card~1')
  S.tick += 1
  stepClients($)
  expect(clientKey('card')).toBe('card~2')
  // Faults keeping on, the next wait is twice as long
  clientFaulted($, 'load')
  S.tick += 119
  stepClients($)
  expect(clientKey('card')).toBe('card~2')
  S.tick += 1
  stepClients($)
  expect(clientKey('card')).toBe('card~3')
  // After a calm spell a fault is answered at once, and the wait is back to three seconds
  S.tick += 10000
  clientFaulted($, 'run')
  expect(clientKey('card')).toBe('card~4')
  expect(S.clientsWait).toBe(60)
  // With no fault, nothing is drawn anew
  const before = redraws
  S.tick += 10000
  stepClients($)
  expect(redraws).toBe(before)
})

test("the rest of a failed frame's Clients, reporting with the old keys, wait for no second redraw", () => {
  let redraws = 0
  const $ = { ui: { invalidate: () => redraws++, log: () => {} } }
  Object.assign(S, { tick: 1000, clientGen: 0, clientsFaulted: false, clientsRedrawnAt: -Infinity, clientsWait: 60, paneVersion: 0 })
  clientFaulted($, 'load', { element: 'card' })
  expect([clientKey('card'), S.clientsFaulted]).toEqual(['card~1', false])
  S.tick += 1
  clientFaulted($, 'load', { element: 'focus' })
  clientFaulted($, 'load', { element: 'touch-pikachu' })
  expect([clientKey('card'), S.clientsFaulted, redraws]).toEqual(['card~1', false, 1])
  // One of the new generation failing is a fault of its own
  clientFaulted($, 'load', { element: 'card~1' })
  expect(S.clientsFaulted).toBe(true)
})

// A box with a hurt Dratini, a Vulpix a Fire Stone evolves, and a bag of three items
const BAG_STATS = {
  haunter: { xp: 21333, food: { value: 90, at: 0 }, happiness: { value: 50, at: 0 } },
  dratini: { xp: 3375, caught: true, hp: { value: 5, at: 0 } },
  vulpix: { xp: 1000, caught: true },
}
const BAG = { Potion: 2, 'Rare Candy': 1, 'Fire Stone': 1, Revive: 0 }

test('the Bag tab opens from the pane\'s top row and /pokemon bag, a tile for each item held and none for one used up', async ($, on) => {
  const { focused } = await startedWith($, on, { stats: structuredClone(BAG_STATS), bag: { ...BAG }, paneButtons: true })
  const pane = await mount($, 'pokemon', 'Pokémon', 110)
  const row = nodesOf(await pane.drawn()).find((n) => n.type === 'Client' && propsOf(n).key === 'card')
  expect(propsOf(row).props.buttons.map((b) => b.label)).toContain('🎒 Bag')
  await pane.press({ key: 'open-bag', in: 'card' })
  expect(focused).toContain('bag')
  await run($, 'bag')
  expect(focused.filter((id) => id === 'bag')).toHaveLength(2)
  const bag = await mount($, 'bag', 'Bag')
  const tree = await bag.drawn()
  const tiles = async () => nodesOf(await bag.drawn()).filter((n) => n.type === 'Svg').map((n) => propsOf(n).alt)
  // Under their kinds, and only kinds with an item held
  expect(await tiles()).toEqual(['Fire Stone', 'Potion', 'Rare Candy', 'Old Rod'])
  expect(textOf(tree)).toContain('Evolution')
  expect(textOf(tree)).toContain('×2')
  expect(textOf(tree)).toContain('Click an item to see what it does and use it.')
  // The filters along the top are a choice of one, All lit, and one shows that kind alone
  const filters = async () => (await bag.drawn({ in: 'bag-filter' })).children.map((b) => (b.props ?? b).label)
  expect(await filters()).toEqual(['● All', '○ Evolution', '○ Medicine', '○ Training'])
  await bag.press({ key: 'bag-filter-medicine', in: 'bag-filter' })
  expect(await filters()).toEqual(['○ All', '○ Evolution', '● Medicine', '○ Training'])
  // The rod in hand shows whatever the filter, as a key item
  expect(await tiles()).toEqual(['Potion', 'Old Rod'])
  await bag.press({ key: 'bag-filter-all', in: 'bag-filter' })
  expect(await tiles()).toEqual(['Fire Stone', 'Potion', 'Rare Candy', 'Old Rod'])
})

test('the Bag shows the rod the badges give, the Super Rod with six', async ($, on) => {
  const gyms = Object.fromEntries(['brock', 'misty', 'surge', 'erika', 'koga', 'sabrina'].map((key) => [key, { at: 1, mon: 'haunter', tm: true }]))
  await startedWith($, on, { gyms, bag: { Potion: 1 } })
  const bag = await mount($, 'bag', 'Bag')
  expect(textOf(await bag.drawn())).toContain('🎣 Super Rod')
  expect(nodesOf(await bag.drawn()).some((n) => n.type === 'Svg' && propsOf(n).alt === 'Super Rod')).toBe(true)
})

test("the Bag's key items and what's still ahead stand in frames, open till a title folds one for every session", async ($, on) => {
  const gyms = Object.fromEntries(['brock', 'misty', 'surge', 'erika', 'koga', 'sabrina'].map((key) => [key, { at: 1, mon: 'haunter', tm: true }]))
  const { saved, clock } = await startedWith($, on, { gyms, bag: { Potion: 1 } })
  const bag = await mount($, 'bag', 'Bag')
  const drawn = async () => JSON.stringify(await bag.drawn())
  expect(await drawn()).toContain('▾ 🗝 EARNED AS YOU GO')
  expect(await drawn()).toContain('▾ 🧭 STILL AHEAD')
  expect(textOf(await bag.drawn())).toContain('🎣 Super Rod')
  await bag.press({ key: 'tab-shut-bag-earned', in: 'tab-shut-bag-earned' })
  await clock.advance(100)
  expect(await drawn()).toContain('▸ 🗝 EARNED AS YOU GO')
  expect(textOf(await bag.drawn())).not.toContain('🎣 Super Rod')
  expect(await drawn()).toContain('▾ 🧭 STILL AHEAD')
  expect(saved.tabsFolded).toEqual(['bag-earned'])
  await bag.press({ key: 'tab-shut-bag-earned', in: 'tab-shut-bag-earned' })
  await clock.advance(100)
  expect(textOf(await bag.drawn())).toContain('🎣 Super Rod')
  expect(saved.tabsFolded).toEqual([])
})

test('an item clicked in the Bag shows what it does and a button for each mon it works on now, and a press uses it', async ($, on) => {
  const { saved, toasts } = await startedWith($, on, { stats: structuredClone(BAG_STATS), bag: { ...BAG } })
  const bag = await mount($, 'bag', 'Bag')
  const uses = async () => (await bag.drawn({ in: 'bag-use' })).children.map(buttonLabel)
  // A Potion works on the hurt Dratini alone
  await clickSpot(bag, 'bag-medicine-pick-potion')
  const shown = textOf(await bag.drawn())
  expect(shown).toContain('Gives a mon back 20 HP')
  // Under its own kind's grid, the kinds after it below
  expect(shown.indexOf('Training', shown.indexOf('Gives a mon back 20 HP'))).toBeGreaterThan(-1)
  expect(await uses()).toEqual(['Dratini Lv. 15'])
  await bag.press({ key: 'bag-use-potion-dratini', in: 'bag-use' })
  expect(saved.bag.Potion).toBe(1)
  expect(saved.stats.dratini.hp.value).toBeGreaterThan(5)
  expect(toasts.at(-1)).toMatch(/^You use a Potion\. Dratini is back to/)
  // Rare Candy on any of them, the mon on show first
  await clickSpot(bag, 'bag-training-pick-rarecandy')
  expect(await uses()).toEqual(['Haunter Lv. 27', 'Dratini Lv. 15', 'Vulpix Lv. 10'])
  await bag.press({ key: 'bag-use-rarecandy-vulpix', in: 'bag-use' })
  expect(saved.bag['Rare Candy']).toBeUndefined()
  expect(saved.stats.vulpix.xp).toBe(11 ** 3)
  // Used up, its tile is gone
  expect(nodesOf(await bag.drawn()).filter((n) => n.type === 'Svg').map((n) => propsOf(n).alt)).toEqual(['Fire Stone', 'Potion', 'Old Rod'])
  // A kind filtered to whose last item was used up shows them all again
  expect((await bag.drawn({ in: 'bag-filter' })).children.map((b) => (b.props ?? b).label)).toEqual(['● All', '○ Evolution', '○ Medicine'])
})

test('a stone from the Bag lists only the mons it evolves, and puts the one pressed on show to evolve it', async ($, on) => {
  const { saved } = await startedWith($, on, { stats: structuredClone(BAG_STATS), bag: { 'Fire Stone': 1 } })
  const bag = await mount($, 'bag', 'Bag')
  await clickSpot(bag, 'bag-evolution-pick-firestone')
  expect((await bag.drawn({ in: 'bag-use' })).children.map(buttonLabel)).toEqual(['Vulpix Lv. 10'])
  await bag.press({ key: 'bag-use-firestone-vulpix', in: 'bag-use' })
  expect(saved.mon).toBe('vulpix')
})

test('a stone from the Bag that would be turned down leaves the mon on show as it was', async ($, on) => {
  const { saved, toasts } = await startedWith($, on, { stats: structuredClone(BAG_STATS), bag: { 'Fire Stone': 1 } })
  const bag = await mount($, 'bag', 'Bag')
  await clickSpot(bag, 'bag-evolution-pick-firestone')
  // Another session spends the stone meanwhile
  saved.bag = {}
  await bag.press({ key: 'bag-use-firestone-vulpix', in: 'bag-use' })
  expect(toasts.at(-1)).toBe('You have no Fire Stone.')
  expect(saved.mon).toBe('haunter')
})

test('an item no mon can use now says so in the Bag, and a Lucky Egg has one button for the mon on show', async ($, on) => {
  await startedWith($, on, { stats: structuredClone(BAG_STATS), bag: { Revive: 1, 'Lucky Egg': 1 } })
  const bag = await mount($, 'bag', 'Bag')
  await clickSpot(bag, 'bag-medicine-pick-revive')
  expect(textOf(await bag.drawn())).toContain('No mon in your box can use it now.')
  await clickSpot(bag, 'bag-training-pick-luckyegg')
  expect((await bag.drawn({ in: 'bag-use' })).children.map(buttonLabel)).toEqual(['Use on Haunter'])
})

test('the terminal pane has no card button', async ($, on) => {
  await startedWith($, on)
  const view = await $.ui.mount({
    plugin: 'pokeclaude-mod',
    surface: 'terminal',
    component: 'Pane',
    requestId: 'pokemon',
    props: { title: 'Pokémon', isFocused: false, bodyColumns: 53, placement: 'dock', scroll: { offset: 0, bodyRows: 60 }, view: {} },
  })
  expect(nodesOf(await view.drawn()).some((n) => n.type === 'Client' && (n.key ?? propsOf(n).key) === 'card')).toBe(false)
})

test('the ribbons come from the save: catches, levels, an evolved mon, pets, and a Bug', () => {
  const earned = (save) => RIBBONS.filter((r) => r.earned(trainerStats(save))).map((r) => r.was)
  expect(earned({})).toEqual([])
  const dex = Object.fromEntries(['caterpie', 'pidgey', 'rattata', 'spearow', 'ekans', 'zubat', 'oddish', 'paras', 'diglett', 'meowth'].map((k) => [k, { seen: 1, caught: 1 }]))
  expect(earned({ dex, stats: { pidgeot: { xp: 125000 } }, pets: 99 })).toEqual(['Boulder', 'Cascade', 'Thunder', 'Rainbow', 'Marsh', 'Volcano'])
  expect(earned({ stats: { abra: { xp: 125 } }, pets: 100 })).toEqual(['Soul'])
  // A mon lost or run away counts for nothing
  expect(earned({ stats: { pidgeot: { xp: 125000, dead: { at: 0 } } } })).toEqual([])
})

test('every gen 1 mon has its Red and Blue types, one or two of the 15, gen 2 its Gold and Silver ones, and the later mons an event brings theirs', () => {
  expect(Object.keys(MON_TYPES).sort()).toEqual([...DEX, ...JOHTO_DEX, 'porygonz'].sort())
  for (const key of JOHTO_DEX) expect(MON_TYPES[key].every((type) => [...TYPES, 'Dark', 'Steel'].includes(type))).toBe(true)
  for (const key of DEX) {
    expect(MON_TYPES[key].length).toBeGreaterThan(0)
    expect(MON_TYPES[key].every((type) => TYPES.includes(type))).toBe(true)
  }
  const count = (type) => DEX.filter((key) => MON_TYPES[key].includes(type)).length
  expect(TYPES.map(count)).toEqual([24, 12, 32, 14, 9, 5, 8, 33, 14, 19, 14, 12, 11, 3, 3])
  expect(BUGS).toEqual(['caterpie', 'metapod', 'butterfree', 'weedle', 'kakuna', 'beedrill', 'paras', 'parasect', 'venonat', 'venomoth', 'scyther', 'pinsir'])
})

test('a Type Medal is bronze for a species of the type, silver for half of them, and gold for all', () => {
  const caught = (...keys) => Object.fromEntries(keys.map((key) => [key, { seen: 1, caught: 1 }]))
  const medal = (dex, type) => typeMedals(dex).find((m) => m.type === type)
  expect(medal({}, 'Ghost')).toEqual({ type: 'Ghost', caught: 0, total: 3, goals: [1, 2, 3], tier: null })
  expect(medal(caught('gastly'), 'Ghost').tier).toBe('bronze')
  expect(medal(caught('gastly', 'haunter'), 'Ghost').tier).toBe('silver')
  expect(medal(caught('gastly', 'haunter', 'gengar'), 'Ghost').tier).toBe('gold')
  // Two types count for both, and a mon only seen counts for neither
  expect(medal(caught('gastly'), 'Poison')).toMatchObject({ caught: 1, total: 33, goals: [1, 17, 33], tier: 'bronze' })
  expect(medal({ psyduck: { seen: 1 } }, 'Water').tier).toBe(null)
})

test('the card is drawn from the tallies of work but not drawn again for them, as the day moves every few seconds', () => {
  for (const key of ['day', 'month', 'year', 'lastYear', 'archive']) {
    expect(CARD_KEYS).toContain(key)
    expect(CARD_WATCH_KEYS).not.toContain(key)
  }
  // Everything else the card shows still draws it again when another session writes it
  expect(CARD_WATCH_KEYS).toContain('stats')
  expect(CARD_WATCH_KEYS).toContain('trophies')
})

test('the page carries the trophy case and the bonds, and the case says from when it counts', () => {
  const NOW = new Date(2026, 10, 20).getTime()
  const save = {
    journeyStart: new Date(2026, 6, 1).getTime(),
    trophies: { since: '2026-09-01', streak: 2, best: 4, bestAt: '2026-10-02', league: {}, rematch: {} },
    stats: { dratini: { xp: 30 ** 3, together: { ms: 0, turns: 9, days: 12 } } },
  } as any
  const html = cardHtml(save, NOW)
  // The case, with the note that it did not count from the beginning: the page is the copy
  // handed to someone else, so it must not read as the whole journey's record
  expect(html).toContain('<span class="label">Trophies · 1</span>')
  expect(html).toContain('Longest run of wins: 4')
  expect(html).toContain('<p class="label">Elite Four wins and runs of wins counted since Sep 1, 2026</p>')
  // And the bonds, counted by the days a mon was really out
  expect(html).toContain('<span class="label">Bonds · 1</span>')
  expect(html).toContain('12 days with you')
  // The Work rhythm section never goes on the page, as it knows the hours of the day you work:
  // given hours enough to make its line, the page still carries none of it
  const worked = { ...save, archive: { since: '2026-09-01', years: [], months: [], marks: {}, reached: {} }, day: { day: '2026-11-20', turns: 60, hours: { '15': 30, '16': 30 } } }
  const page = cardHtml(worked, NOW)
  expect(page).not.toContain('Mostly at work between')
  expect(page).not.toContain('Work rhythm')
  // A journey begun after the counting has nothing missing to own up to, so the note goes
  expect(cardHtml({ ...save, journeyStart: new Date(2026, 9, 1).getTime() }, NOW)).not.toContain('counted since')
})

test('the Trainer Card shows each Type Medal with its tier and the next goal', () => {
  const dex = { gastly: { seen: 1, caught: 1 }, haunter: { seen: 1, caught: 1 }, gengar: { seen: 1, caught: 1 }, psyduck: { seen: 1, caught: 1 } }
  const html = cardHtml({ dex }, 0)
  expect(html).toContain('<span class="label">Type Medals · 1 gold · 2 bronze</span>')
  expect(html).toContain('<div class="medal gold"><i></i><b>Ghost</b><span>3 / 3 · Complete</span></div>')
  expect(html).toContain('<div class="medal bronze"><i></i><b>Water</b><span>1 / 32 · Silver at 16</span></div>')
  expect(html).toContain('<div class="medal none"><i></i><b>Dragon</b><span>0 / 3 · Bronze at 1</span></div>')
  expect(html.match(/class="medal /g)).toHaveLength(15)
})

test('the card tells the achievements, friendship in hearts, the shinies, the Pokédex as a strip, and the mons lost', () => {
  const dex = { pikachu: { seen: 1, caught: 2, shiny: true }, rattata: { seen: 1 } }
  const stats = { dratini: { xp: 30 ** 3, friendship: 230 }, abra: { xp: 20 ** 3 } }
  const graveyard = [{ mon: 'pidgey', level: 12, nickname: 'Birdie', at: 0 }]
  const html = cardHtml({ dex, stats, hatched: 10, bugsFixed: 3, pets: 300, feeds: 250, graveyard, favorite: 'dratini' }, 0)
  // Egg Hatcher and Caretaker are done
  expect(html).toContain('Achievements · 2 / ' + ACHIEVEMENTS.length)
  expect(html).toContain('<div class="feat on"><b>Egg Hatcher</b>')
  expect(html).toContain('<b>Bug Fixer</b><span>Fix 25 Bugs</span><meter min="0" max="25" value="3"></meter><span>3 / 25</span>')
  // 230 of 255 is four and a half hearts, rounded to five
  expect(html).toContain('<span class="hearts">♥♥♥♥♥</span> 230 · Best friend')
  expect(html).toContain('<dt>Eggs hatched</dt><dd>10</dd><dt>Bugs fixed</dt><dd>3</dd><dt>Best friend</dt><dd>Dratini · 230</dd>')
  expect(html).toContain('<span class="label">Shiny gallery</span>')
  expect(html.match(/<i class="(caught|seen|none)"/g)).toHaveLength(151)
  expect(html).toContain('<i class="caught" title="#025 Pikachu">')
  expect(html).toContain('<i class="seen" title="#019 Rattata">')
  expect(html).toContain('<i class="none" title="#001 ???">')
  expect(html).toContain('<li>Birdie (Pidgey), Lv. 12</li>')
})

test('a card with no shinies and no losses leaves those sections out', () => {
  const html = cardHtml({ stats: { abra: { xp: 125 } } }, 0)
  expect(html).not.toContain('Shiny gallery')
  expect(html).not.toContain('In memory')
})

test('/pokemon card theme colors the frame, and saves it for later cards', async ($, on) => {
  const { saved, files } = await startedWith($, on, {}, { USERPROFILE: 'C:\\Users\\trainer' })
  expect(await run($, 'card theme purple')).toBe('Pick a theme of red, blue, yellow, gold, or default, like /pokemon card theme blue.')
  expect(await run($, 'card theme blue')).toMatch(/^Saved your Trainer Card/)
  expect(saved.cardTheme).toBe('blue')
  expect(saved.trainer).toBeUndefined()
  expect(files['C:/Users/trainer/.claude/pokemon-photos/trainer-cards/pokemon-trainer-card.html']).toContain(':root { --frame: #2f5fb8 }')
})

test('the box pane shows your mons with their levels, marks, and hearts, and a click opens a card that shows one or makes it a buddy', async ($, on) => {
  const stats = {
    ...structuredClone(STATS),
    dratini: { xp: 31 ** 3, friendship: 160, food: { value: 90, at: 0 }, happiness: { value: 90, at: 0 } },
    pidgey: { xp: 6 ** 3, everstone: true, food: { value: 90, at: 0 }, happiness: { value: 90, at: 0 } },
  }
  const { saved, toasts } = await startedWith($, on, { stats })
  const view = await mount($, 'box', 'Box')
  const shown = async () => textOf(await view.drawn())
  expect(await shown()).toContain('3 mons in your box.')
  const cells = nodesOf(await view.drawn()).filter((n) => n.type === 'Svg').map((n) => propsOf(n).alt)
  expect(cells).toEqual(['Dratini', 'Haunter', 'Pidgey'])
  expect(await shown()).toContain('Lv. 31')
  expect(await shown()).toContain('Lv. 6 ◆')
  expect(await shown()).toContain('♥♥♥♡♡')
  expect(await shown()).toContain('Click a mon to see its card.')

  const pick = (name: string) => clickSpot(view, 'box-pick-' + name)
  await pick('dratini')
  expect(await shown()).toContain('Dratini, Lv. 31')
  await view.press({ key: 'box-buddy-dratini', in: 'box-actions' })
  expect(saved.buddies).toEqual(['dratini'])
  expect(await shown()).toContain('Lv. 31 ☆')
  await view.press({ key: 'box-unbuddy-dratini', in: 'box-actions' })
  expect(saved.buddies ?? []).toEqual([])
  await pick('pidgey')
  await view.press({ key: 'box-show-pidgey', in: 'box-actions' })
  expect(saved.mon).toBe('pidgey')
  expect(await shown()).toContain('Lv. 6 ★◆')
  expect(toasts.join(' ')).toContain('Dratini goes back in its ball.')
})

test('a page of the Pokédex shows 40 mons at most, however big the pane', async ($, on) => {
  expect(pageFit(dexGrid(200, 200))).toBe(40)
  expect(pageFit(dexGrid(60, 40))).toBe(dexGrid(60, 40).across * dexGrid(60, 40).down)
  await startedWith($, on)
  const view = await $.ui.mount({
    plugin: 'pokeclaude-mod',
    surface: 'desktop',
    component: 'Pane',
    requestId: 'pokedex',
    props: { title: 'Pokédex', isFocused: false, bodyColumns: 200, placement: 'dock', scroll: { offset: 0, bodyRows: 200 }, view: {} },
  })
  expect(nodesOf(await view.drawn()).filter((n) => n.type === 'Svg' && !isMapPart(n))).toHaveLength(40)
  expect(textOf(await view.drawn())).toContain('Page 1 of 4')
})

test("the Pokédex shows the map of Kanto with today's place once turned on, but not in Cozy mode", async ($, on) => {
  const { saved } = await startedWith($, on, { route: { index: 3, day: dayKey(0) }, dex: { pikachu: { seen: 1, caught: 1 } } })
  const view = await mount($, 'pokedex', 'Pokédex')
  // The map is off by default, today's place told all the same
  expect(nodesOf(await view.drawn()).filter((n) => n.type === 'Svg' && propsOf(n).alt === MAP)).toHaveLength(0)
  expect(textOf(await view.drawn())).toContain('Today: 🌲 Viridian Forest. Not caught here yet: Caterpie, Metapod, Weedle, and Kakuna.')
  expect(await run($, 'settings')).toMatch(/ map on\|off +off +Where the map and Fast Travel show/)
  expect(await run($, 'map on')).toBe('The Pokédex tab shows the map of Kanto under its mons, Fast Travel with it.')
  expect(saved.kantoMap).toBe(true)
  expect(textOf(await view.drawn())).toContain('Today: 🌲 Viridian Forest. Not caught here yet: Caterpie, Metapod, Weedle, and Kakuna.')
  expect(nodesOf(await view.drawn()).filter((n) => n.type === 'Svg' && propsOf(n).alt === MAP)).toHaveLength(1)
  // What its marks mean, under it, folded away till its title is pressed, and kept so
  expect(nodesOf(await view.drawn()).filter((n) => n.type === 'Svg' && propsOf(n).alt === LEGEND)).toHaveLength(0)
  expect(JSON.stringify(await view.drawn())).toContain('▸ ' + LEGEND)
  await view.press({ key: 'dex-legend-fold', in: 'dex-legend-fold-' })
  expect(saved.mapLegendOpen).toBe(true)
  expect(nodesOf(await view.drawn()).filter((n) => n.type === 'Svg' && propsOf(n).alt === LEGEND)).toHaveLength(1)
  await run($, 'mode cozy')
  expect(nodesOf(await view.drawn()).filter((n) => n.type === 'Svg' && propsOf(n).alt === MAP)).toHaveLength(0)
})

test('the Bicycle shows in Settings once a 15-day streak brings it, on until put away, and not in Cozy mode', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { streak: { best: 14, run: 14, last: dayKey(0) }, settingsFolded: [] })
  const view = await mount($, 'settings', 'Settings')
  expect(textOf(await view.drawn())).not.toContain('Bicycle')
  expect(await run($, 'bicycle off')).toBe('The Bicycle comes at a 15-day streak.')
  expect(saved.bicycle).toBeUndefined()
  saved.streak = { best: 15, run: 15, last: dayKey(0) }
  await clock.advance(20000)
  expect(textOf(await view.drawn())).toContain('Bicycle')
  expect(await run($, 'settings')).toMatch(/ bicycle on\|off +on +Ride the Bicycle/)
  expect(await run($, 'bicycle off')).toBe('The Bicycle is put away: wild mons come every 20 to 40 minutes of work.')
  expect(saved.bicycle).toBe(false)
  expect(await run($, 'settings')).toMatch(/ bicycle on\|off +off +Ride the Bicycle/)
  await run($, 'mode cozy')
  expect(textOf(await view.drawn())).not.toContain('Bicycle')
})

test("the Cinnabar Lab's fossils, all brought back, are taken with one button that says so, and told in one toast, one already in the box as a Rare Candy", async ($, on) => {
  const lab = { met: 1, done: 3 * 60 * 60 * 1000, took: ['Helix Fossil', 'Old Amber'] }
  const { saved, toasts } = await startedWith($, on, { bag: {}, errands: { lab }, stats: { pikachu: { xp: 125, caught: true }, aerodactyl: { xp: 3375, caught: true } }, mon: 'pikachu' })
  const view = await mount($, 'pokemon', 'Pokémon')
  const drawn = await view.drawn()
  // Both pictures side by side, said to be both yours, under one button that takes both
  expect(nodesOf(drawn).filter((n) => n.type === 'Svg' && ['Omanyte', 'Aerodactyl'].includes(propsOf(n).alt))).toHaveLength(2)
  expect(textOf(drawn)).toContain('All of them are yours, with one Take.')
  const take = nodesOf(drawn).find((n) => n.type === 'Client' && propsOf(n).props?.buttons?.some((b) => String(b.key).startsWith('errand-pick-take')))
  expect(propsOf(take).props.buttons).toMatchObject([{ label: '🎁 Take both' }])
  await view.press({ key: propsOf(take).props.buttons[0].key, in: 'errand-pick' })
  expect(saved.stats.omanyte).toMatchObject({ caught: true })
  expect(saved.bag['Rare Candy']).toBe(1)
  const told = toasts.filter((text) => text.includes("It's alive!"))
  expect(told).toEqual(["💬 Cinnabar Lab Scientist at 🔥 Cinnabar Mansion: “It's alive! Here, your mon from long ago.” Omanyte (Lv. 30) joined your box! You have an Aerodactyl already? Then take this Rare Candy instead!"])
})

test("the Pokémon tab shows who waits on your pick under the scene, with a button for each", async ($, on) => {
  const { saved, clock } = await startedWith($, on, { bag: {}, errands: { dojo: { met: 1, done: 10 } } })
  const view = await mount($, 'pokemon', 'Pokémon')
  expect(textOf(await view.drawn())).toContain('Karate Master at 🌿 Route 5')
  expect(nodesOf(await view.drawn()).some((n) => n.type === 'Svg' && propsOf(n).alt === 'Karate Master')).toBe(true)
  // Pointed at, they say how to take what they give
  const tip = nodesOf(await view.drawn()).find((n) => propsOf(n).display === 'none' && n.hover?.display === 'flex')
  expect(textOf(tip)).toBe('Pick Hitmonlee or Hitmonchan in the Pokémon tab, or with /pokemon pick.')
  // The two choices side by side, each with its picture, and a Take button spread under each
  expect(nodesOf(await view.drawn()).filter((n) => n.type === 'Svg' && ['Hitmonlee', 'Hitmonchan'].includes(propsOf(n).alt))).toHaveLength(2)
  const picks = nodesOf(await view.drawn()).find((n) => n.type === 'Client' && propsOf(n).props?.buttons?.some((b) => b.key === 'errand-pick-hitmonlee'))
  expect(propsOf(picks).props).toMatchObject({ spread: true, buttons: [{ key: 'errand-pick-hitmonlee', label: 'Take' }, { key: 'errand-pick-hitmonchan', label: 'Take' }] })
  await view.press({ key: 'errand-pick-hitmonchan', in: 'errand-pick' })
  expect(saved.stats.hitmonchan).toMatchObject({ caught: true })
  expect(saved.errands.dojo).toMatchObject({ pick: 'hitmonchan' })
  await clock.advance(1000)
  expect(textOf(await view.drawn())).not.toContain('Hitmonlee')
})

test("on the desktop band someone of an errand stands at its left end, small, with a count and a bar, or their pick's buttons", async ($, on) => {
  on('ui.render', () => ({ type: 'Text', props: {}, children: ['drawn by Claude Code'] }))
  const { saved, clock } = await startedWith($, on, { pane: false, bag: {}, route: { index: 5, day: dayKey(0) }, errands: { dig: { met: 1, done: 10 } } })
  const band = await $.ui.mount({
    plugin: 'pokeclaude-mod', surface: 'desktop', component: 'AbovePrompt', requestId: 'band', viewport: { columns: 120, rows: 40 },
    props: { hasSurvey: false, isWorking: false, maxRows: 20, bodyColumns: 120, scroll: { offset: 0, bodyRows: 20 }, view: {} },
  })
  await clock.advance(100)
  let tree = await band.drawn()
  expect(nodesOf(tree).some((n) => (n.key ?? propsOf(n).key) === 'band-errand')).toBe(true)
  expect(textOf(tree)).toContain('Miguel 10/25')
  expect(textOf(tree)).toContain('■■\n□□□□')
  // A ✕ beside their name sends them off till tomorrow
  expect((await clientIn(band, 'band-errand-close')).props.buttons).toEqual([{ key: 'errand-close-dig', label: '✕', plain: true }])
  // Pointed at, their picture alone the hover's scope, the desktop reveals what their task asks
  // and gives, no hook running, beside the picture with a column clear between, as the band
  // clips what's drawn past its edges
  const tipOf = (drawn) => nodesOf(drawn).find((n) => propsOf(n).display === 'none' && n.hover?.display === 'flex' && !textOf(n).includes('HP'))
  expect(propsOf(tipOf(tree))).toMatchObject({ position: 'absolute', top: 0 })
  expect(propsOf(tipOf(tree)).left).toBeGreaterThan(1)
  const scope = nodesOf(tree).find((n) => (n.key ?? propsOf(n).key) === 'band-errand-tip')
  expect(nodesOf(scope).some((n) => n.type === 'Svg')).toBe(true)
  expect(textOf(scope)).not.toContain('Miguel')
  expect(textOf(tipOf(tree))).toBe('Dig for fossils: 10/25 turns of work. In return: Helix Fossil or Dome Fossil.')
  saved.errands = { dig: { met: 1, done: 25 } }
  await clock.advance(20000)
  tree = await band.drawn()
  expect(textOf(tree)).not.toContain('Miguel 25/25')
  expect(textOf(tipOf(tree))).toBe('Pick Helix Fossil or Dome Fossil in the Pokémon tab, or with /pokemon pick.')
  await band.press({ key: 'errand-pick-Dome Fossil', in: 'band-errand-pick' })
  expect(saved.bag['Dome Fossil']).toBe(1)
})

test("someone's ✕ sends them off till tomorrow, a reward they hold still in the Bag", async ($, on) => {
  const { saved, clock } = await startedWith($, on, { bag: {}, errands: { dig: { met: 1, done: 25 } } })
  const view = await mount($, 'pokemon', 'Pokémon')
  await clock.advance(1000)
  expect(textOf(await view.drawn())).toContain('Super Nerd Miguel')
  await view.press({ key: 'errand-ask-dig', in: 'errand-close' })
  await clock.advance(1000)
  await view.press({ key: 'errand-close-dig', in: 'errand-close' })
  await clock.advance(1000)
  expect(saved.errandsHidden).toEqual({ dig: dayKey(0) })
  expect(textOf(await view.drawn())).not.toContain('Super Nerd Miguel')
  expect(await run($, 'bag')).toContain('Helix Fossil or Dome Fossil')
})

test('someone sent off in any session stays away the rest of that day, and is back the next', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { bag: {}, errands: { dig: { met: 1, done: 25 } }, errandsHidden: { dig: dayKey(0) } })
  const view = await mount($, 'pokemon', 'Pokémon')
  await clock.advance(1000)
  expect(textOf(await view.drawn())).not.toContain('Super Nerd Miguel')
  // Sent off on a day gone by, they're here today
  saved.errandsHidden = { dig: dayKey(-24 * 3600 * 1000) }
  await clock.advance(20000)
  expect(textOf(await view.drawn())).toContain('Super Nerd Miguel')
  // And sent off in another session meanwhile, gone here too
  saved.errandsHidden = { dig: dayKey(0) }
  await clock.advance(20000)
  expect(textOf(await view.drawn())).not.toContain('Super Nerd Miguel')
})

test('the line under the meters stays, empty without a battle, so the battle buttons take it and nothing moves', async ($, on) => {
  const { clock } = await startedWith($, on, { debug: true })
  const view = await mount($, 'pokemon', 'Pokémon')
  // The meters' column: the one holding the level's line
  const meters = async () => nodesOf(await view.drawn()).find((n) => (propsOf(n).children ?? n.children ?? []).some((c) => typeof (c.children ?? propsOf(c).children)?.[0] === 'string' && /^Lv ?\d+$/.test((c.children ?? propsOf(c).children)[0])))
  const lines = async () => (propsOf(await meters()).children ?? (await meters()).children)
  const calm = await lines()
  expect(calm.at(-1).type).toBe('Text')
  await run($, 'wild pidgey')
  await clock.advance(10000)
  const battle = await lines()
  expect(battle).toHaveLength(calm.length)
  expect(battle.at(-1).type).toBe('Client')
})

test('the box lists the mons released lately, and a click brings one back', async ($, on) => {
  const stats = { ...structuredClone(STATS), dratini: { xp: 31 ** 3, food: { value: 90, at: 0 }, happiness: { value: 90, at: 0 } } }
  const { saved } = await startedWith($, on, { stats })
  await run($, 'release dratini')
  const view = await mount($, 'box', 'Box')
  expect(textOf(await view.drawn())).toContain('↩ RELEASED LATELY')
  await view.press({ key: 'box-back-dratini', in: 'box-released' })
  expect(saved.stats.dratini.xp).toBe(31 ** 3)
  expect(textOf(await view.drawn())).not.toContain('↩ RELEASED LATELY')
})

test('a mon\'s card in the box tells the story of its first catch, as the Pokédex keeps it', async ($, on) => {
  const story = 'Came when Claude first used the skill translate, in work'
  await startedWith($, on, { dex: { haunter: { seen: 1, caught: 1, story } } })
  const view = await mount($, 'box', 'Box')
  await clickSpot(view, 'box-pick-haunter')
  const drawn = textOf(await view.drawn())
  expect(drawn).toContain(story)
  // Its name by the ball it was caught in, a Poké Ball from before mons kept theirs, then how it is
  // and what you've been through together, each under a title of its own
  expect(drawn).toContain('Caught in a Poké Ball')
  expect(JSON.stringify(await view.drawn())).toContain('"alt":"Poké Ball"')
  expect(drawn.indexOf('📊 State')).toBeLessThan(drawn.indexOf('HP '))
  expect(drawn.indexOf('📖 Together')).toBeLessThan(drawn.indexOf(story))
})

test("the scene's frames draw again only what reads them, not every pane of the mod", async ($, on) => {
  let invalidates = 0
  let frames = 0
  on('ui.invalidate', ($, e, next) => {
    invalidates++
    return next(e)
  })
  on('state.set', ($, e, next) => {
    frames++
    return next(e)
  })
  const { clock } = await startedWith($, on, { wander: false })
  const pane = await mount($, 'pokemon', 'Haunter')
  await mount($, 'box', 'Box')
  await clock.advance(1000)
  const before = JSON.stringify(await pane.drawn())
  invalidates = 0
  frames = 0
  expect(await run($, 'attack')).toMatch(/^Haunter used /)
  await clock.advance(1500)
  // The move plays in the pane frame by frame, and the box isn't asked to draw again for it
  expect(frames).toBeGreaterThan(5)
  expect(invalidates).toBeLessThan(3)
  expect(JSON.stringify(await pane.drawn())).not.toBe(before)
})

test('the Settings tab compares the choices side by side when wide enough, and lists them under each row when narrow', async ($, on) => {
  await startedWith($, on, { difficulty: 'pallet', settingsFolded: [] })
  const textsOf = async (view) => {
    const found: string[] = []
    const walk = (node) => {
      if (!node || typeof node !== 'object') return
      const props = node.props ?? node
      const kids = node.children ?? props.children ?? []
      if (node.type === 'Text') found.push(kids.filter((k) => typeof k === 'string').join('') + (props.dimColor ? ' (dim)' : ''))
      for (const child of kids) walk(child)
    }
    walk(await view.drawn())
    return found
  }
  const props = (bodyColumns) => ({ title: 'Settings', isFocused: false, bodyColumns, placement: 'tab', scroll: { offset: 0, bodyRows: 60 }, view: {} })
  const view = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'settings', props: props(48) })
  const narrow = await textsOf(view)
  expect(narrow).toContain('Pallet Town: soft')
  expect(narrow).toContain('Indigo League: 25 s (dim)')
  // Tests play in Free mode unless told otherwise
  expect(narrow).toContain('Trainer: your box (dim)')
  expect(narrow).toContain('Free: any mon')
  // Quests are turned on and off with one button, as every other setting is
  // On and off as a choice of two, the one on marked, a press on it changing nothing
  const labels = async () => (await view.drawn({ in: 'setting-quests' })).children.map((b) => (b.props ?? b).label)
  expect(await labels()).toEqual(['○ on', '● off'])
  await view.press({ key: 'setting:quests on', in: 'setting-quests' })
  expect(await labels()).toEqual(['● on', '○ off'])
  await view.press({ key: 'setting-now:quests', in: 'setting-quests' })
  expect(await labels()).toEqual(['● on', '○ off'])
  await view.redraw(props(100))
  const wide = await textsOf(view)
  expect(wide).toContain('45 s')
  expect(wide).not.toContain('Pallet Town: 45 s')
})

test("What's new opens in front once after an update, and /pokemon news again any time", async ($, on) => {
  const { saved, opened, focused } = await startedWith($, on, { newsSeen: '0.52.0', pane: true })
  expect(opened).toContain('whatsnew')
  expect(focused).toContain('whatsnew')
  expect(saved.newsSeen).toBe(LATEST_NEWS)
  expect(saved.newsTold).toBe(LATEST_NEWS)
  const tab = await mount($, 'whatsnew', "What's new")
  const drawn = JSON.stringify(await tab.drawn())
  expect(drawn).toContain(LATEST_NEWS)
  expect(drawn).toContain(NEWS[0].items[0])
  // With the mon's pane drawn on the desktop, the command opens the tab too
  await mount($, 'pokemon', 'Pokémon')
  expect(await run($, 'news')).toContain('• ' + NEWS[0].items[0])
  expect(opened.filter((id) => id === 'whatsnew')).toHaveLength(2)
})

test("a version seen past the mod's own, as a later build gone back from leaves, is the mod's, so the next update is told", async ($, on) => {
  const { saved, opened } = await startedWith($, on, { newsSeen: '9.9.9', pane: true })
  expect(saved.newsSeen).toBe(LATEST_NEWS)
  expect(opened).not.toContain('whatsnew')
})

test("What's new told for this version stays told though an older session open set the news seen back to its own", async ($, on) => {
  const { saved, opened } = await startedWith($, on, { newsSeen: '1.0.0', newsTold: LATEST_NEWS, pane: true })
  expect(opened).not.toContain('whatsnew')
  expect(saved.newsSeen).toBe('1.0.0')
})

// A version's minor series, like 0.94 for 0.94.2
const minorOf = (version: string) => version.split('.').slice(0, 2).join('.')

test("What's new shows what came since the version you had before, a gold line naming it under them, its minor series under the line, kept till the next update, and a button showing every update", async ($, on) => {
  const before = NEWS[2].version
  const { saved } = await startedWith($, on, { newsSeen: before, pane: true })
  expect(saved.newsBefore).toBe(before)
  const view = await mount($, 'whatsnew', "What's new")
  const drawn = JSON.stringify(await view.drawn())
  const label = 'Your version before: ' + before
  expect(drawn).toContain(label)
  expect(drawn).toContain('"color":"warning"')
  // Under what came after it, its own entry and the rest of its minor series under it, the older
  // ones a press away, the line in its place
  expect(drawn.indexOf(label)).toBeGreaterThan(drawn.indexOf('"' + NEWS[1].version + '"'))
  expect(drawn.indexOf(label)).toBeLessThan(drawn.indexOf('"' + before + '"'))
  for (const n of NEWS.slice(2).filter((n) => minorOf(n.version) === minorOf(before))) expect(drawn).toContain('"' + n.version + '"')
  expect(drawn).not.toContain('"' + NEWS.slice(2).find((n) => minorOf(n.version) !== minorOf(before))!.version + '"')
  // A dim rule stands between the last entry and the button
  const rule = drawn.indexOf('"props":{"dimColor":true,"wrap":"truncate"},"children":["─')
  expect(rule).toBeGreaterThan(drawn.lastIndexOf('"• '))
  expect(drawn.indexOf('Show every update')).toBeGreaterThan(rule)
  await view.press({ key: 'news-all', in: 'news-all' })
  const all = JSON.stringify(await view.drawn())
  expect(all.indexOf(label)).toBeGreaterThan(all.indexOf('"' + NEWS[1].version + '"'))
  expect(all.indexOf(label)).toBeLessThan(all.indexOf('"' + before + '"'))
  // Every one while a drawn tree holds them all; past that the older ones are left to the terminal,
  // a note saying so, the tree kept under its 100,000 either way
  expect(all.length).toBeLessThan(100000)
  const every = all.includes('"' + NEWS.at(-1).version + '"')
  expect(all.includes('Older updates: /pokemon news all lists every one.')).toBe(!every)
  // A short rule over each version shown but the first and the one under the gold line
  if (every) expect(all.split('"props":{"dimColor":true},"children":["' + '─'.repeat(10) + '"]').length - 1).toBe(NEWS.length - 2)
  expect(newsFitting(NEWS, () => 50000)).toEqual(NEWS.slice(0, 1))
  expect(all).not.toContain('Show every update')
  const text = await run($, 'news all')
  expect(text.indexOf('── ' + label + ' ──')).toBeGreaterThan(text.indexOf('\n' + NEWS[1].version))
  expect(text.indexOf('── ' + label + ' ──')).toBeLessThan(text.indexOf('\n' + before))
  // /pokemon news says those since the version before, the line under them, and no older
  const since = await run($, 'news')
  expect(since.indexOf('── ' + label + ' ──')).toBeGreaterThan(since.indexOf(NEWS[1].version + '\n'))
  expect(since).not.toContain(NEWS[NEWS.length - 1].version + '\n')
})

test("What's new marks the version last run when it brought no news of its own, past the news last seen", async ($, on) => {
  const { saved } = await startedWith($, on, { newsSeen: NEWS[2].version, versionBefore: NEWS[1].version, pane: true })
  expect(saved.newsBefore).toBe(NEWS[1].version)
  const drawn = JSON.stringify(await (await mount($, 'whatsnew', "What's new")).drawn())
  const label = 'Your version before: ' + NEWS[1].version
  expect(drawn.indexOf(label)).toBeGreaterThan(drawn.indexOf('"' + NEWS[0].version + '"'))
  expect(drawn.indexOf(label)).toBeLessThan(drawn.indexOf('"' + NEWS[1].version + '"'))
})

test("every update in What's new has an icon, a title, and a rank from 1 to 3, each of its groups too, with something in it", () => {
  for (const n of NEWS) for (const g of groupsOf(n)) expect([n.version, typeof g.icon, typeof g.title, [1, 2, 3].includes(g.rank), g.items.length > 0]).toEqual([n.version, 'string', 'string', true, true])
})

test("an update that brought several things frames each under its own headline, its items under it, in the tab and the terminal", async ($, on) => {
  const n = NEWS.find((entry) => entry.more?.length)!
  const [first, second] = groupsOf(n)
  const at = (text: string, s: string) => s.indexOf(text)
  const text = newsText([n])
  expect(at(headlineOf(first), text)).toBeLessThan(at(first.items[0], text))
  expect(at(first.items.at(-1), text)).toBeLessThan(at(headlineOf(second), text))
  expect(at(headlineOf(second), text)).toBeLessThan(at(second.items[0], text))
  // Every update shown, so the one found is drawn however many came since
  await startedWith($, on, { newsSeen: n.version, pane: true })
  const view = await mount($, 'whatsnew', "What's new")
  await view.press({ key: 'news-all', in: 'news-all' })
  const drawn = JSON.stringify(await view.drawn())
  expect(at(JSON.stringify(headlineOf(first)), drawn)).toBeGreaterThan(-1)
  expect(at(first.items.at(-1), drawn)).toBeLessThan(at(JSON.stringify(headlineOf(second)), drawn))
  expect(at(JSON.stringify(headlineOf(second)), drawn)).toBeLessThan(at(second.items[0], drawn))
})

test("What's new frames each update's headline under its version by its rank: gray, blue, a new adventure's gold and double", async ($, on) => {
  await startedWith($, on, { newsSeen: '0.96.6', pane: true })
  const view = await mount($, 'whatsnew', "What's new")
  await view.press({ key: 'news-all', in: 'news-all' })
  const drawn = JSON.stringify(await view.drawn())
  const between = (headline: string, version: string, item: string) => {
    expect(drawn.indexOf(headline)).toBeGreaterThan(drawn.indexOf('"' + version + '"'))
    expect(drawn.indexOf(headline)).toBeLessThan(drawn.indexOf(item))
  }
  between('🗿 Unown letters', '0.96.5', 'Unown come in 26 letters')
  between('⛵ A new adventure: Johto', '0.96.0', 'Gen 2 arrives')
  between('🔧 Steadier questions', '0.97.2', 'A question asked before')
  const frameOf = (headline: string) => {
    const before = drawn.slice(0, drawn.indexOf(headline))
    return before.slice(before.lastIndexOf('"borderColor":"') + 15).split('"')[0]
  }
  expect([frameOf('🔧 Steadier questions'), frameOf('🗿 Unown letters'), frameOf('⛵ A new adventure: Johto')]).toEqual(['inactive', '#6fa8dc', 'warning'])
  expect(drawn.split('⛵ A new adventure: Johto').length).toBe(2)
  expect(drawn.split('"borderStyle":"double"').length).toBe(1 + NEWS.filter((entry) => entry.rank === 3).length)
  expect(drawn).toContain('Your version before: 0.96.6')
  expect(drawn.indexOf('⛵ A new adventure: Johto')).toBeGreaterThan(drawn.indexOf('Your version before: 0.96.6'))
  expect(drawn.indexOf("🎁 Mom's boxes")).toBeGreaterThan(drawn.indexOf('⛵ A new adventure: Johto'))
  const said = newsText(NEWS.filter((n) => n.version === '0.96.5' || n.version === '0.96.0'))
  expect(said).toContain('0.96.5\n  [🗿 Unown letters]\n  • ')
  expect(said).toContain('0.96.0\n  [⛵ A new adventure: Johto]\n  • ')
  expect(newsText(NEWS.filter((n) => n.version === '0.95.5'))).toContain("0.95.5\n  [🎁 Mom's boxes]\n  • ")
})

test("What's new past ten versions since the version before shows every one since it over the gold line, as /pokemon news does", async ($, on) => {
  const before = NEWS[12].version
  await startedWith($, on, { newsSeen: before, pane: true })
  const view = await mount($, 'whatsnew', "What's new")
  const label = 'Your version before: ' + before
  const drawn = JSON.stringify(await view.drawn())
  expect(drawn).toContain('"' + NEWS[11].version + '"')
  expect(drawn.indexOf(label)).toBeGreaterThan(drawn.indexOf('"' + NEWS[11].version + '"'))
  expect(drawn.indexOf(label)).toBeLessThan(drawn.indexOf('"' + before + '"'))
  const said = await run($, 'news')
  expect(said).toContain(NEWS[11].version + '\n')
  expect(said.indexOf('── ' + label + ' ──')).toBeGreaterThan(said.indexOf(NEWS[11].version + '\n'))
  await view.press({ key: 'news-all', in: 'news-all' })
  const all = JSON.stringify(await view.drawn())
  expect(all.indexOf(label)).toBeGreaterThan(all.indexOf('"' + NEWS[11].version + '"'))
  expect(all.indexOf(label)).toBeLessThan(all.indexOf('"' + before + '"'))
})

test("What's new with nothing since the version before, or no version before, shows the latest update alone", async ($, on) => {
  await startedWith($, on, { newsSeen: LATEST_NEWS, pane: true })
  const drawn = JSON.stringify(await (await mount($, 'whatsnew', "What's new")).drawn())
  expect(drawn).toContain('"' + NEWS[0].version + '"')
  expect(drawn).not.toContain('"' + NEWS[1].version + '"')
  expect(drawn).not.toContain('Your version before')
})

test("What's new keeps the line in a later session, under the updates shown since yours, and draws none without one", async ($, on) => {
  const { saved } = await startedWith($, on, { newsSeen: LATEST_NEWS, newsBefore: NEWS[3].version, pane: true })
  expect(saved.newsBefore).toBe(NEWS[3].version)
  const drawn = JSON.stringify(await (await mount($, 'whatsnew', "What's new")).drawn())
  expect(drawn).toContain('Your version before: ' + NEWS[3].version)
  const line = drawn.indexOf('Your version before')
  for (const n of NEWS.slice(0, 3)) expect(drawn.indexOf('"' + n.version + '"')).toBeLessThan(line)
  expect(drawn.indexOf('"' + NEWS[3].version + '"')).toBeGreaterThan(line)
  expect(newsText(NEWS, null)).not.toContain('Your version before')
})

test("What's new's minor series under the line runs from your version down to its x.y.0", () => {
  const entries = ['0.94.5', '0.94.4', '0.94.2', '0.94.1', '0.94.0', '0.93.4', '0.93.0', '0.92.0'].map((version) => ({ version, items: [] }))
  expect(seriesUnder(entries, '0.94.2')).toBe(3)
  expect(seriesUnder(entries, '0.94.3')).toBe(3)
  expect(seriesUnder(entries, '0.93.4')).toBe(2)
  expect(seriesUnder(entries, '0.92.0')).toBe(1)
  expect(seriesUnder(entries, '0.91.9')).toBe(0)
  expect(seriesUnder(entries, null)).toBe(0)
})

test("What's new stays shut once seen, and for a save still choosing its partner", async ($, on) => {
  const { saved, opened } = await startedWith($, on, { newsSeen: '0.52.0', mode: 'trainer', mon: undefined, stats: {} })
  expect(opened).not.toContain('whatsnew')
  // Everything is new to it, so it starts having seen this update's
  expect(saved.newsSeen).toBe(LATEST_NEWS)
  expect(compareVersions('0.53.10', '0.53.3')).toBeGreaterThan(0)
  expect(compareVersions('0.53', '0.53.0')).toBe(0)
})

test('the box orders its mons by level, Pokédex number, friendship, or newest catch, and shows only those that can evolve now when asked', async ($, on) => {
  const full = { food: { value: 90, at: 0 }, happiness: { value: 90, at: 0 } }
  const stats = {
    ...structuredClone(STATS),
    dratini: { xp: 31 ** 3, friendship: 160, ...full },
    pidgey: { xp: 6 ** 3, friendship: 220, ...full },
    abra: { xp: 10 ** 3, friendship: 90, ...full },
  }
  const dex = { pidgey: { seen: 1, caught: 100, lastCaught: 900 }, abra: { seen: 1, caught: 500 }, dratini: { seen: 1, caught: 300 } }
  await startedWith($, on, { stats, dex })
  const view = await mount($, 'box', 'Box')
  const cells = async () => nodesOf(await view.drawn()).filter((n) => n.type === 'Svg').map((n) => propsOf(n).alt)
  expect(await cells()).toEqual(['Dratini', 'Haunter', 'Abra', 'Pidgey'])
  // Each row of choices says what it chooses
  const drawn = JSON.stringify(await view.drawn())
  for (const label of ['Order:', 'Filter:', 'Type:']) expect(drawn).toContain('"' + label + '"')
  await view.press({ key: 'box-order-dex', in: 'box-order' })
  expect(await cells()).toEqual(['Pidgey', 'Abra', 'Haunter', 'Dratini'])
  await view.press({ key: 'box-order-friendship', in: 'box-order' })
  expect((await cells())[0]).toBe('Pidgey')
  // The newest catch first, and Haunter, never caught here, last
  await view.press({ key: 'box-order-newest', in: 'box-order' })
  expect(await cells()).toEqual(['Pidgey', 'Abra', 'Dratini', 'Haunter'])
  // Dratini is past its level, Lv. 30; Abra waits for a trade's Link Cable, and Pidgey for Lv. 18
  await view.press({ key: 'box-filter-ready', in: 'box-filter' })
  expect(await cells()).toEqual(['Dratini'])
  expect(textOf(await view.drawn())).toContain('Lv. 31 ✨')
  expect(textOf(await view.drawn())).toContain('4 mons in your box.')
  await view.press({ key: 'box-filter-all', in: 'box-filter' })
  expect(await cells()).toHaveLength(4)
})

test("the Pokédex shows how far along it is, the seen still to catch, and the mon of the day, but no Type Medal", async ($, on) => {
  await startedWith($, on, { dex: { pidgey: { seen: 1, caught: 1 }, rattata: { seen: 1 } } })
  const view = await mount($, 'pokedex', 'Pokédex')
  const shown = textOf(await view.drawn())
  expect(shown).toContain('Seen 2, caught 1 of 151.')
  expect(shown).toContain('1%')
  expect(shown).toContain('1 seen but not caught yet. Click one to see how to get it.')
  expect(shown).not.toContain('Type Medal')
  expect(shown).toMatch(/🌟 Mon of the day: .+, (turning up more often today\.|caught ✓)/)
})

test("the mon's card tells how far a friendship's or a stone's evolution is, an Everstone holding it back, and a kind held already", () => {
  const was = { stats: S.stats, cozy: S.cozy }
  S.stats = { pichu: { xp: 1000, friendship: 200 }, haunter: { xp: 45 ** 3, everstone: true } }
  S.cozy = false
  expect(monCard('pichu')).toContain('Evolves into Pikachu at friendship 220: 200/220')
  S.stats = { ...S.stats, pikachu: { xp: 20 ** 3 } }
  expect(monCard('pichu')).toContain('Would evolve into Pikachu, but you have one already')
  expect(monCard('pikachu')).toContain('Evolves into Raichu with a Thunder Stone, its button from Lv. 30')
  expect(monCard('haunter')).toContain("Holds an Everstone, so it won't evolve")
  S.cozy = true
  expect(monCard('pikachu')).toContain('Evolves into Raichu, no Thunder Stone needed in Cozy mode, its button from Lv. 30')
  Object.assign(S, was)
})

test("the card over the mon on show tells a Lucky Egg's and a Soothe Bell's turns left", async ($, on) => {
  await startedWith($, on, { lucky: 5, soothe: 12 })
  const view = await mount($, 'pokemon', 'Pokémon')
  const card = (await clientIn(view, 'touch-haunter')).props.spots[0].card
  expect(card).toContain('🥚 Lucky Egg: Double the XP for 5 more turns')
  expect(card).toContain('🔔 Soothe Bell: Double the friendship for 12 more turns')
})

test("only the picture takes each frame's key, so the spot's Client over the mon keeps its place as the frames change", async ($, on) => {
  const { clock } = await startedWith($, on, { wander: true })
  const view = await mount($, 'pokemon', 'Pokémon')
  const keyOf = (n) => n.key ?? propsOf(n).key
  const frameBoxes = async () => nodesOf(await view.drawn()).filter((n) => /^pokemon-\d+$/.test(String(keyOf(n))))
  const first = (await frameBoxes()).map(keyOf)
  expect(await run($, 'attack')).toMatch(/^Haunter used /)
  await clock.advance(1500)
  // The frames moved on, each under a key of its own holding the picture alone
  expect((await frameBoxes()).map(keyOf)).not.toEqual(first)
  for (const box of await frameBoxes()) expect(nodesOf(box).some((n) => n.type === 'Client')).toBe(false)
  const scene = nodesOf(await view.drawn()).find((n) => keyOf(n) === 'scene')
  expect(nodesOf(scene).some((n) => n.type === 'Client' && keyOf(n) === 'touch-haunter')).toBe(true)
})

test('while a fault waits for its redraw, buttons draw as plain text and the spots not at all, and a turn ending draws the Clients again at the next tick', () => {
  const elements = { Text: (p) => ({ type: 'Text', ...p }), Client: (p) => ({ type: 'Client', ...p }) }
  const fake = { ui: { invalidate: () => {}, log: () => {} } }
  const buttons = [{ key: 'open-settings', label: '⚙ Settings' }, { key: 'fold-buttons', label: '⌃' }]
  Object.assign(S, { tick: 1000, clientGen: 0, clientsFaulted: false, clientsRedrawnAt: -Infinity, clientsWait: 60, paneVersion: 0 })
  // A first fault draws them anew at once; a second soon after leaves them out until the wait passes
  clientFaulted(fake, 'render')
  expect(buttonsClient(elements, 'card', buttons).type).toBe('Client')
  const desk = { surface: 'desktop' }
  expect(clientsBusyLine(elements, desk)).toEqual([])
  clientFaulted(fake, 'render')
  // Marked paused, with a line saying so
  expect(buttonsClient(elements, 'card', buttons)).toEqual({ type: 'Text', dimColor: true, children: ['⏳ ⚙ Settings   ⌃'] })
  // On the desktop alone, the only one with Clients
  expect(clientsBusyLine(elements, { surface: 'terminal' })).toEqual([])
  expect(clientsBusyLine(elements, desk)[0].children[0]).toBe('⏳ The app is busy, so the buttons are paused. They come back in a moment.')
  // Bright and bold over the greyed buttons, so it is the first thing the eye meets
  expect(clientsBusyLine(elements, desk)[0]).toMatchObject({ bold: true })
  expect(clientsBusyLine(elements, desk)[0].dimColor).toBeUndefined()
  expect(touchSpots(elements)('haunter', 0, 1)).toBeNull()
  retryClients()
  stepClients(fake)
  expect(S.clientsFaulted).toBe(false)
  expect(buttonsClient(elements, 'card', buttons).type).toBe('Client')
})

// A drawn button's label, the button itself or the frame it stands in
function buttonLabel(node) {
  return node.props?.label ?? node.label ?? buttonLabel((node.children ?? node.props.children)[0])
}

test("the Pokédex folds each type's species caught under its pager, opened by its title, and leaves it out in Cozy mode", async ($, on) => {
  const dex = { bulbasaur: { seen: 1, caught: 1 }, charmander: { seen: 1, caught: 1 } }
  const { saved } = await startedWith($, on, { dex })
  const view = await mount($, 'pokedex', 'Pokédex')
  const shown = async () => textOf(await view.drawn())
  // The fold's title is a button in a Client, its label in the Client's props
  const json = async () => JSON.stringify(await view.drawn())
  expect(await json()).toContain('▸ By type: 0 of 15 complete')
  expect(await shown()).not.toContain('Fire ')
  await view.press({ key: 'dex-types-fold', in: 'dex-types-fold' })
  expect(saved.dexTypesOpen).toBe(true)
  expect(await shown()).toContain('🥉')
  // Each type's name in a column of the longest's width, so every bar starts at the same place, framed
  const names = nodesOf(await view.drawn()).filter((n) => n.type === 'Box' && n.props?.width && ['Fire', 'Electric'].includes(textOf(n)))
  // Two cells to spare, for the desktop's own font
  expect(names.map((n) => n.props.width)).toEqual(['Electric'.length + 2, 'Electric'.length + 2])
  expect(nodesOf(await view.drawn()).some((n) => n.type === 'Box' && n.props?.borderStyle === 'round' && textOf(n).includes('Electric'))).toBe(true)
  await run($, 'mode cozy')
  expect(await json()).not.toContain('By type')
})

test("one fold of the Pokédex open at a time: its legends opened shut its types and the map's marks, as any session last saved them, those shut saved", async () => {
  // This session has the types folded, another opened them since; the map's marks folded in both
  Object.assign(S, { dexTypesOpen: false, mapLegendOpen: false, dexLegendsOpen: true })
  const store: Record<string, unknown> = { dexTypesOpen: true, mapLegendOpen: false, dexLegendsOpen: true }
  const sets: [string, unknown][] = []
  await openOnly({ store: { get: async (key: string) => store[key], set: async (key: string, value: unknown) => { sets.push([key, value]) } } }, dexFolds(), 'legends')
  expect([S.dexTypesOpen, S.mapLegendOpen, S.dexLegendsOpen]).toEqual([false, false, true])
  expect(sets).toEqual([['dexTypesOpen', false]])
})

test("with the map in a tab of its own, its marks are none of the Pokédex's folds: its legends opened leave them open", async () => {
  Object.assign(S, { mapOn: false, dexTypesOpen: true, mapLegendOpen: true, dexLegendsOpen: true })
  const store: Record<string, unknown> = { dexTypesOpen: true, mapLegendOpen: true, dexLegendsOpen: true }
  const sets: [string, unknown][] = []
  const $ = { store: { get: async (key: string) => store[key], set: async (key: string, value: unknown) => { sets.push([key, value]) } } }
  await openOnly($, dexFolds(), 'legends')
  expect([S.dexTypesOpen, S.mapLegendOpen]).toEqual([false, true])
  expect(sets).toEqual([['dexTypesOpen', false]])
  // Drawn under the map in the Pokédex, they are one of its folds
  Object.assign(S, { mapOn: true, dexTypesOpen: false })
  await openOnly($, dexFolds(), 'legends')
  expect(S.mapLegendOpen).toBe(false)
  Object.assign(S, { mapOn: false, mapLegendOpen: false, dexLegendsOpen: false })
})

test('a click on a mon pets it and leaves it asleep, while any other press wakes a dozing mon', () => {
  retryClients()
  const pet = touchSpots({ Client: (p) => p })('pikachu', 0, 1).props.spots[0].press
  expect(pressWakes(pet)).toBe(false)
  for (const key of ['bday-skip', 'open-dex', 'today-fold', 'feed-pikachu']) expect(pressWakes(key)).toBe(true)
})

test("a tab title is widened with no-break spaces, more on its right, so the desktop's ✕ has room", () => {
  const spaces = (n: number) => '\u00a0'.repeat(n)
  expect([widened('Box'), widened('Sale'), widened('Johto'), widened('Pokédex')]).toEqual([spaces(2) + 'Box' + spaces(4), spaces(1) + 'Sale' + spaces(3), 'Johto' + spaces(2), 'Pokédex' + spaces(1)])
})
