import { test, expect, mock } from '../tests/kit.ts'
import { compareVersions, LATEST_NEWS, NEWS } from './news.js'
import { dayKey } from './journal.js'
import { ACHIEVEMENTS, cardHtml, RIBBONS, trainerStats, typeMedals } from './card.js'
import { BUGS, DEX, mergedDexEntry } from './dex.js'
import { flavorFrom, dexInfoLines } from './dexinfo.js'
import { dexGrid, dexPage, dexPages, pageFit } from './pokedex.js'
import { dexEntryLines, monCard } from './texts.js'
import { MON_TYPES, TYPES } from './types.js'
import { clientKey } from './clients.js'
import { buttonsClient, clientFaulted, retryClients, stepClients, touchSpots } from './play/buttons.js'
import { S } from './state.js'
import { builtInPresets, outfitsEarned } from './play/outfits.js'
import { oakNewsOf } from './play/guide.js'
import { TRAINER_LEVELS } from './trainerlevel.js'
import { choicesOpen, DEFAULT_LOOK, LOOK_PARTS, lookOf, OUTFITS, randomLook } from './trainer-art.js'
import { clickSpot, nodesOf, propsOf, spotFor } from '../tests/helpers.ts'

const STATS = {
  haunter: { xp: 21333, food: { value: 90, at: 0 }, happiness: { value: 50, at: 0 } },
}

// A session showing Haunter on the desktop, with env as its environment and surfaces the
// ones drawing as it starts. saved is the store, opened the panes opened, files what was
// written, ran the commands run, closed the panes closed, and focused the ones opened asking
// to come to the front.
async function startedWith($, on, extra: Record<string, unknown> = {}, env: Record<string, string> = {}, surfaces = ['terminal', 'desktop']) {
  const saved: Record<string, any> = { mon: 'haunter', stats: structuredClone(STATS), ...extra }
  const files: Record<string, string> = {}
  const ran: string[][] = []
  const toasts: string[] = []
  const opened: string[] = []
  // Each tab's title as opened, in the language of the moment
  const titles: string[] = []
  const closed: string[] = []
  const focused: string[] = []
  const clock = mock.clock(on, { now: 0 })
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
  on('env.get', ($, e) => ({ value: env[e.name] }))
  on('process.run', ($, e) => {
    ran.push([...e.argv])
    return { value: { exitCode: 0, stdout: e.argv[0] === 'uname' ? 'Linux\n' : '', stderr: '' } }
  })
  on('fs.write', ($, e) => {
    files[e.path.replaceAll('\\', '/')] = e.text
    return { value: undefined }
  })
  // Of all the folders only the photos' is there, once something is written in it, so nothing
  // written is read back
  on('fs.exists', ($, e) => ({ value: e.path.endsWith('pokemon-photos') && Object.keys(files).some((path) => path.startsWith(e.path.replaceAll('\\', '/') + '/')) }))
  on('session.start', () => ({ cwd: '/' }))
  on('session.surfaces', () => ({ value: surfaces }))
  on('command.register', () => ({ value: undefined }))
  on('ui.open', ($, e) => {
    opened.push(e.id)
    titles.push(e.title)
    if (e.focus) focused.push(e.id)
    return { value: { isPlaced: true } }
  })
  on('ui.close', ($, e) => {
    closed.push(e.id)
    return { value: undefined }
  })
  on('ui.toast', ($, e) => {
    // A toast of several, as the mod groups a burst, counts as each of them
    toasts.push(...e.text.split('\n'))
    return { value: undefined }
  })
  on('ui.log', () => ({ value: undefined }))
  on('ui.blit', () => ({ value: {} }))
  on('turn.complete', () => ({ text: '' }))
  on('agent.list', () => ({ value: [] }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  return { saved, toasts, opened, titles, closed, focused, clock, files, ran }
}

const run = async ($, args: string) => (await $.command.run({ command: 'pokemon', args })).text
const MAP = 'Map of Kanto'
const LEGEND = 'What the marks on the map mean'
const isMapPart = (n) => n.type === 'Svg' && [MAP, LEGEND].includes(propsOf(n).alt)

// A pane bodyColumns wide, 53 unless said, wide enough for the top row's names at 110
const mount = ($, requestId: string, title: string, bodyColumns = 53) =>
  $.ui.mount({
    plugin: 'pokemon-mod',
    surface: 'desktop',
    component: 'Pane',
    requestId,
    props: { title, isFocused: false, bodyColumns, placement: 'dock', scroll: { offset: 0, bodyRows: 60 }, view: {} },
  })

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
const clientIn = async (view, key: string) => propsOf(nodesOf(await view.drawn()).find((n) => n.type === 'Client' && (n.key ?? propsOf(n).key) === key))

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
  const { opened, clock } = await startedWith($, on, {}, {}, ['terminal'])
  await clock.advance(100)
  expect(opened).toEqual(['pokemon'])
  await $.session.attach({ surface: 'desktop', clientId: 'desktop:default' })
  expect(opened).toEqual(['pokemon'])
})

test('the row along the pane\'s top opens the Pokédex, Box, Journal, and Settings tabs in front, the Journal counting what\'s new, and leaves out a tab open', async ($, on) => {
  const { opened, closed, focused, clock, saved } = await startedWith($, on, { journal: [], debug: true })
  const view = await mount($, 'pokemon', 'Pokémon', 110)
  // Folded as it starts, only ⋯ shows, in the corner, and it unfolds the row, saved
  expect((await clientIn(view, 'card')).props.buttons).toEqual([{ key: 'fold-buttons', label: '⋯', plain: true }])
  expect(nodesOf(await view.drawn()).some((n) => n.type === 'Client' && (n.key ?? propsOf(n).key) === 'to-band')).toBe(false)
  await view.press({ key: 'fold-buttons', in: 'card' })
  expect(saved.paneButtons).toBe(true)
  const row = await clientIn(view, 'card')
  expect(row.props.buttons.map((b) => b.label)).toEqual(['📕 Pokédex', '📦 Box', '👥 Party', '🎒 Bag', '🌱 Garden', '🏟 Gyms (!)', '📓 Journal', '💌 Friends', '🪪 Card', '⚙ Settings', '⌃'])
  // The band's button stands apart, on the row's left, the rest on its right
  const nodes = nodesOf(await view.drawn())
  const keyOf = (n) => n.key ?? propsOf(n).key
  const rowBox = nodes.find((n) => (n.props?.children ?? n.children ?? []).some((c) => c?.type === 'Client' && keyOf(c) === 'card'))
  expect((rowBox.props?.children ?? rowBox.children).map(keyOf)).toEqual(['to-band', 'card'])
  expect(propsOf(rowBox).justifyContent).toBe('space-between')
  // A new entry while the Journal's tab isn't open counts on its button
  await run($, 'kill')
  await clock.advance(100)
  expect((await clientIn(view, 'card')).props.buttons[6].label).toMatch(/^📓 Journal \(\d+\)$/)
  opened.length = 0
  closed.length = 0
  for (const key of ['open-dex', 'open-box', 'open-journal', 'open-settings']) await view.press({ key, in: 'card' })
  // Each asks to come to the front, and stays where it is among the tabs
  expect(focused).toEqual(['pokedex', 'box', 'journal', 'settings'])
  expect(closed).toEqual([])
  expect(opened).toEqual(['pokedex', 'box', 'journal', 'settings'])
  // A tab open leaves its button out of the row
  await clock.advance(100)
  expect((await clientIn(view, 'card')).props.buttons.map((b) => b.label)).toEqual(['👥 Party', '🎒 Bag', '🌱 Garden', '🏟 Gyms', '💌 Friends', '🪪 Card', '⌃'])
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
    plugin: 'pokemon-mod', surface: 'desktop', component: 'AbovePrompt', requestId: 'band', viewport: { columns: 120, rows: 40 },
    props: { hasSurvey: false, isWorking: false, maxRows: 20, bodyColumns: 120, scroll: { offset: 0, bodyRows: 20 }, view: {} },
  })
  const back = await clientIn(band, 'to-pane')
  expect(back.props.buttons).toEqual([{ key: 'to-pane', label: '⇧', tip: 'Pane', tipBelow: true, plain: true }])
  // It stands at the band's right end, past the mon and its meters
  const tree = await band.drawn()
  const right = (tree.props?.children ?? tree.children).at(-1)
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
  const { toasts, clock } = await startedWith($, on, { pane: false }, {}, ['terminal'])
  await clock.advance(100)
  expect(toasts.filter((t) => t.includes('above the prompt'))).toEqual([])
})

test('a mon seen shows its types and how to get it, and one caught its family and its entry too', () => {
  const dex = { squirtle: { seen: 1, caught: 1 }, blastoise: { seen: 2 }, eevee: { seen: 3, caught: 3 }, jolteon: { seen: 4 } }
  const flavor = (key) => 'Entry of ' + key
  expect(dexInfoLines(dex, 'blastoise', flavor)).toEqual(['Type: Water', 'Evolve Wartortle into Blastoise at Lv. 36', 'Catch it to read its Pokédex entry.'])
  expect(dexInfoLines(dex, 'squirtle', flavor)).toEqual(['Entry of squirtle', 'Type: Water', 'Family: Squirtle → ??? → Blastoise', 'Found in the wild'])
  expect(dexInfoLines(dex, 'eevee', flavor)[2]).toBe('Family: Eevee → (??? / Jolteon / ??? / Espeon / Umbreon)')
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
  expect(dexPages({}, 151)).toHaveLength(1)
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
  expect(await run($, 'favorite')).toBe('No favorite picked, so your Trainer Card shows your highest level mon. /pokemon favorite <mon> picks one.')
  expect(await run($, 'favorite pidgey')).toBe("Pidgey isn't in your box.")
  expect(await run($, 'favorite nope')).toBe('Unknown mon "nope". /pokemon box lists yours.')
  expect(await run($, 'favorite dratini')).toBe('Dratini is your favorite now. /pokemon card shows it on your Trainer Card.')
  expect(saved.favorite).toBe('dratini')
  expect(await run($, 'favorite')).toBe('Dratini is your favorite. /pokemon favorite <mon> picks one.')
})

test('/pokemon card saves the Trainer Card under ~/.claude, with the gym badges won and the ribbons the save has earned', async ($, on) => {
  const dex = { caterpie: { seen: 1, caught: 2 }, pikachu: { seen: 1, caught: 2, shiny: true }, rattata: { seen: 1 } }
  const stats = { ...structuredClone(STATS), dratini: { xp: 3375, nickname: 'Noodle' } }
  const gyms = { brock: { at: 1, mon: 'haunter' } }
  const { saved, files } = await startedWith($, on, { dex, stats, pets: 120, feeds: 7, favorite: 'dratini', gyms }, { USERPROFILE: 'C:\\Users\\trainer' })
  const path = 'C:/Users/trainer/.claude/pokemon-photos/trainer-cards/pokemon-trainer-card.html'
  expect(await run($, 'card Ash <Ketchum>')).toBe('Saved your Trainer Card to ' + path + '. Ask Claude to publish it as an Artifact to share it.')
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
  expect(toasts.at(-1)).toBe('Opened your Trainer Card.')
})

test("the Card tab's folder button shows the photos' folder, the cards' folder in it", async ($, on) => {
  const { ran, files } = await startedWith($, on, {}, { OS: 'Windows_NT', USERPROFILE: 'C:\\Users\\trainer' })
  const card = await mount($, 'card', 'Trainer Card')
  await card.press({ key: 'card-save-simple', in: 'card-actions' })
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
  await card.press({ key: 'card-save-simple', in: 'card-actions' })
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
  Object.assign(S, { tick: 1000, clientGen: 0, clientsFaulted: false, clientsRedrawnAt: -Infinity, clientsWait: 200, paneVersion: 0 })
  expect(clientKey('card')).toBe('card')
  clientFaulted($, 'render')
  expect([clientKey('card'), redraws, S.paneVersion]).toEqual(['card~1', 1, 1])
  // Another soon after waits out the ten seconds since the last
  S.tick += 100
  clientFaulted($, 'render')
  expect(clientKey('card')).toBe('card~1')
  S.tick += 99
  stepClients($)
  expect(clientKey('card')).toBe('card~1')
  S.tick += 1
  stepClients($)
  expect(clientKey('card')).toBe('card~2')
  // Faults keeping on, the next wait is twice as long
  clientFaulted($, 'load')
  S.tick += 399
  stepClients($)
  expect(clientKey('card')).toBe('card~2')
  S.tick += 1
  stepClients($)
  expect(clientKey('card')).toBe('card~3')
  // After a calm spell a fault is answered at once, and the wait is back to ten seconds
  S.tick += 10000
  clientFaulted($, 'run')
  expect(clientKey('card')).toBe('card~4')
  expect(S.clientsWait).toBe(200)
  // With no fault, nothing is drawn anew
  const before = redraws
  S.tick += 10000
  stepClients($)
  expect(redraws).toBe(before)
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

test('an item clicked in the Bag shows what it does and a button for each mon it works on now, and a press uses it', async ($, on) => {
  const { saved, toasts } = await startedWith($, on, { stats: structuredClone(BAG_STATS), bag: { ...BAG } })
  const bag = await mount($, 'bag', 'Bag')
  const uses = async () => (await bag.drawn({ in: 'bag-use' })).children.map(buttonLabel)
  // A Potion works on the hurt Dratini alone
  await clickSpot(bag, 'bag-medicine-pick-potion')
  expect(textOf(await bag.drawn())).toContain('Gives a mon back 20 HP')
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
  expect(toasts.at(-1)).toBe('You have no Fire Stone. /pokemon bag lists your items.')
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
    plugin: 'pokemon-mod',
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

test('every gen 1 mon has its Red and Blue types, one or two of the 15', () => {
  expect(Object.keys(MON_TYPES).sort()).toEqual([...DEX].sort())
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
  expect(await run($, 'card theme purple')).toBe('Pick a theme of red, blue, yellow, or gold, like /pokemon card theme blue.')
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
  await view.press({ key: 'box-buddy-dratini', in: 'box-actions' })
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
    plugin: 'pokemon-mod',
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
  expect(await run($, 'settings')).toMatch(/ map on\|off +off +Where the map of Kanto/)
  expect(await run($, 'map on')).toBe('The Pokédex tab shows the map of Kanto under its mons, Fast Travel with it.')
  expect(saved.kantoMap).toBe(true)
  expect(textOf(await view.drawn())).toContain('Today: 🌲 Viridian Forest. Not caught here yet: Caterpie, Metapod, Weedle, and Kakuna.')
  expect(nodesOf(await view.drawn()).filter((n) => n.type === 'Svg' && propsOf(n).alt === MAP)).toHaveLength(1)
  // What its marks mean, under it
  expect(nodesOf(await view.drawn()).filter((n) => n.type === 'Svg' && propsOf(n).alt === LEGEND)).toHaveLength(1)
  await run($, 'mode cozy')
  expect(textOf(await view.drawn())).not.toContain('🗺 Kanto')
})

test('the Bicycle shows in Settings once a 15-day streak brings it, on until put away, and not in Cozy mode', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { streak: { best: 14, run: 14, last: dayKey(0) } })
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

test("the Pokémon tab shows who waits on your pick under the scene, with a button for each", async ($, on) => {
  const { saved, clock } = await startedWith($, on, { bag: {}, errands: { dojo: { met: 1, done: 10 } } })
  const view = await mount($, 'pokemon', 'Pokémon')
  expect(textOf(await view.drawn())).toContain('Karate Master at 🌿 Route 5')
  expect(nodesOf(await view.drawn()).some((n) => n.type === 'Svg' && propsOf(n).alt === 'Karate Master')).toBe(true)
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
    plugin: 'pokemon-mod', surface: 'desktop', component: 'AbovePrompt', requestId: 'band', viewport: { columns: 120, rows: 40 },
    props: { hasSurvey: false, isWorking: false, maxRows: 20, bodyColumns: 120, scroll: { offset: 0, bodyRows: 20 }, view: {} },
  })
  await clock.advance(100)
  let tree = await band.drawn()
  expect(nodesOf(tree).some((n) => (n.key ?? propsOf(n).key) === 'band-errand')).toBe(true)
  expect(textOf(tree)).toContain('Miguel 10/25')
  expect(textOf(tree)).toContain('■■\n□□□□')
  saved.errands = { dig: { met: 1, done: 25 } }
  await clock.advance(20000)
  tree = await band.drawn()
  expect(textOf(tree)).not.toContain('Miguel 25/25')
  await band.press({ key: 'errand-pick-Dome Fossil', in: 'band-errand-pick' })
  expect(saved.bag['Dome Fossil']).toBe(1)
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
  expect(textOf(await view.drawn())).toContain(story)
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
  await startedWith($, on, { difficulty: 'pallet' })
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
  const view = await $.ui.mount({ plugin: 'pokemon-mod', surface: 'desktop', component: 'Pane', requestId: 'settings', props: props(48) })
  const narrow = await textsOf(view)
  expect(narrow).toContain('Pallet Town: soft')
  expect(narrow).toContain('Indigo League: 25 s (dim)')
  // Tests play in Free mode unless told otherwise
  expect(narrow).toContain('Trainer: your box (dim)')
  expect(narrow).toContain('Free: any mon')
  // Quests are turned on and off with one button, as every other setting is
  const quests = (await view.drawn({ in: 'setting-quests' })).children.map((b) => (b.props ?? b).label)
  expect(quests).toEqual(['Turn on'])
  await view.press({ key: 'setting:quests on', in: 'setting-quests' })
  expect((await view.drawn({ in: 'setting-quests' })).children.map((b) => (b.props ?? b).label)).toEqual(['Turn off'])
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
  const tab = await mount($, 'whatsnew', "What's new")
  const drawn = JSON.stringify(await tab.drawn())
  expect(drawn).toContain(LATEST_NEWS)
  expect(drawn).toContain(NEWS[0].items[0])
  // With the mon's pane drawn on the desktop, the command opens the tab too
  await mount($, 'pokemon', 'Pokémon')
  expect(await run($, 'news')).toContain('• ' + NEWS[0].items[0])
  expect(opened.filter((id) => id === 'whatsnew')).toHaveLength(2)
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
  Object.assign(S, { tick: 1000, clientGen: 0, clientsFaulted: false, clientsRedrawnAt: -Infinity, clientsWait: 200, paneVersion: 0 })
  // A first fault draws them anew at once; a second soon after leaves them out until the wait passes
  clientFaulted(fake, 'render')
  expect(buttonsClient(elements, 'card', buttons).type).toBe('Client')
  clientFaulted(fake, 'render')
  expect(buttonsClient(elements, 'card', buttons)).toEqual({ type: 'Text', dimColor: true, children: ['⚙ Settings   ⌃'] })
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
  expect(await shown()).toMatch(/Fire +/)
  await run($, 'mode cozy')
  expect(await json()).not.toContain('By type')
})

// The guidance after the welcome, for a save started with it
const TUTORIAL = { tutorial: true, guided: true, trainerLevel: 1, showAll: false }
const TRAINER_CHECK_MS = 31000

test('Professor Oak tells each Trainer level as it opens, under the scene, with a button to its tab', async ($, on) => {
  // Haunter's levels and its evolution count 14 XP, 11 turns more Lv. 2
  const { saved, clock, opened } = await startedWith($, on, { ...TUTORIAL, turnsTotal: 11 })
  const view = await mount($, 'pokemon', 'Pokémon')
  expect(textOf(await view.drawn())).not.toContain('Professor Oak')
  await clock.advance(TRAINER_CHECK_MS)
  // A word for each tab the level opens, each with its own button
  expect(saved.oakNews).toEqual(['unlock:box', 'unlock:dex'])
  const shown = textOf(await view.drawn())
  expect(shown).toContain('Professor Oak')
  expect(shown).toContain('Trainer Lv. 2! Your Box is open')
  await view.press({ key: 'oak-show', in: 'oak' })
  expect(opened).toContain('box')
  expect(saved.oakNews).toEqual(['unlock:dex'])
  await clock.advance(100)
  expect(textOf(await view.drawn())).toContain('And your Pokédex is open')
  await view.press({ key: 'oak-show', in: 'oak' })
  expect(opened).toContain('pokedex')
  expect(saved.oakNews).toEqual([])
  expect(textOf(await view.drawn())).not.toContain('Professor Oak')
})

test('in Cozy mode Professor Oak tells only what Cozy mode has', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...TUTORIAL, mode: 'cozy', trainerLevel: 2, turnsTotal: 56 })
  await clock.advance(TRAINER_CHECK_MS)
  expect(saved.trainerLevel).toBe(3)
  expect(saved.oakNews).toBeUndefined()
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

test('a save from before the welcome gets no first look at its tabs', async ($, on) => {
  await startedWith($, on, { trainerLevel: 2, showAll: false })
  const box = await mount($, 'box', 'Box')
  expect(textOf(await box.drawn())).not.toContain('Your Box: every mon')
})

test("a new trainer's Today line tells the next level's unlocks, in Cozy mode too, till the Trainer Card takes over", async ($, on) => {
  const { clock } = await startedWith($, on, { ...TUTORIAL, turnsTotal: 10 })
  const view = await mount($, 'pokemon', 'Pokémon')
  await clock.advance(TRAINER_CHECK_MS)
  expect(textOf(await view.drawn())).toContain('⭐ Lv. 2 in 1 XP: 📦 Box, 📕 Pokédex')
  expect(await run($, 'mode cozy')).toContain('Cozy')
  await clock.advance(1000)
  expect(textOf(await view.drawn())).toContain('⭐ Lv. 2 in 1 XP: 📦 Box, 📕 Pokédex')
})

test('with the Trainer Card open the Today line leaves the next level to its Journey', async ($, on) => {
  const { clock } = await startedWith($, on, { ...TUTORIAL, trainerLevel: 3, turnsTotal: 30 })
  const view = await mount($, 'pokemon', 'Pokémon')
  await clock.advance(1000)
  expect(textOf(await view.drawn())).not.toContain('⭐ Lv. 4')
})

test("Cozy mode hears the welcome's tips too", async ($, on) => {
  const { toasts } = await startedWith($, on, { mode: 'cozy', mon: null, stats: {} })
  await run($, 'choose bulbasaur')
  expect(toasts.some((t) => t.startsWith('💡 Click Bulbasaur to pet it'))).toBe(true)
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
  expect(await run($, 'guide')).toBe('Professor Oak tells Trainer Lv. 2 under the scene, and each tab shows its first look, in this session. /pokemon guide <2-10> tells another level, /pokemon guide off ends it.')
  await clock.advance(1000)
  expect(textOf(await view.drawn())).toContain('Trainer Lv. 2! Your Box is open')
  expect(textOf(await box.drawn())).toContain('Your Box: every mon you caught')
  expect(await run($, 'guide 5')).toContain('Trainer Lv. 5')
  await clock.advance(1000)
  expect(textOf(await view.drawn())).toContain('Your Bag is open!')
  expect(await run($, 'guide 11')).toBe('Professor Oak tells Trainer Lv. 2 to 10, travel, key, call, rating, or queue.')
  expect(await run($, 'guide key')).toContain('a key item')
  await clock.advance(1000)
  expect(textOf(await view.drawn())).toContain('You got HM Flash at 10 species caught! At caves, more of their own mons.')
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
  expect(textOf(await view.drawn())).toContain('The Cascade Badge is yours, and with it TM11 Bubble Beam! The next gym opens once a mon of yours is strong enough.')
  await view.press({ key: 'oak-ok', in: 'oak' })
  expect(saved.oakNews).toEqual(['key:Great Ball'])
  expect(textOf(await view.drawn())).toContain('You got the Great Ball with the second badge!')
  await view.press({ key: 'oak-ok', in: 'oak' })
  expect(saved.oakNews).toEqual([])
  expect(textOf(await view.drawn())).not.toContain('Professor Oak')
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
  expect(textOf(await view.drawn())).toContain('A wild Abra! It comes after Claude thinks for over a minute.')
  await view.press({ key: 'oak-ok', in: 'oak' })
  expect(textOf(await view.drawn())).toContain("A Bug crawled out of a failed command! Each command that works hits it, and each one that fails heals it. Wear it out, then catch it. A Bug fixed always leaves an item in the Bag.")
})

test('Professor Oak tells a mon is strong enough to be a buddy, his button opening the Party', async ($, on) => {
  const { clock, opened } = await startedWith($, on, { trainerLevel: 10, showAll: false, oakNews: ['lore:buddyReady'] })
  const view = await mount($, 'pokemon', 'Pokémon')
  await clock.advance(1000)
  expect(textOf(await view.drawn())).toContain('A mon of yours reached Lv. 30, strong enough to be a buddy!')
  await view.press({ key: 'oak-show', in: 'oak' })
  expect(opened).toContain('party')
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

test('in Cozy mode Professor Oak tells of a buddy without the Party tab Cozy sets aside', async ($, on) => {
  const { clock } = await startedWith($, on, { mode: 'cozy', trainerLevel: 10, showAll: false, oakNews: ['lore:buddyReady'] })
  const view = await mount($, 'pokemon', 'Pokémon')
  await clock.advance(1000)
  const shown = textOf(await view.drawn())
  expect(shown).toContain('/pokemon buddy and its name make it walk beside your mon')
  expect(shown).not.toContain('Party tab')
})

test("the Save section's folder button opens the backups' folder in Explorer, shown, on Windows", async ($, on) => {
  const { ran, clock } = await startedWith($, on, {}, { OS: 'Windows_NT', USERPROFILE: 'C:\\Users\\trainer' })
  const settings = await mount($, 'settings', 'Settings', 80)
  await clock.advance(100)
  await settings.drawn()
  await settings.press({ key: 'backup-folder', in: 'backup-actions' })
  const shown = ran.find((argv) => argv[0] === 'powershell')
  expect(shown?.at(-1)).toContain("$p = 'C:\\Users\\trainer\\.claude\\pokemon-mod-backups'")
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
  expect(textOf(await view.drawn())).toContain('/pokemon buddy and its name pick one.')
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

test('someone waiting on your Take stands under Professor Oak, with no ✕ to send them off', async ($, on) => {
  const { clock } = await startedWith($, on, { trainerLevel: 10, showAll: false, oakNews: ['lore:rain'], errands: { eevee: { met: 1, done: 10 } } })
  const view = await mount($, 'pokemon', 'Pokémon')
  await clock.advance(1000)
  const shown = textOf(await view.drawn())
  expect(shown).toContain('Professor Oak')
  expect(shown).toContain('Girl in Celadon Mansion')
  expect(shown.indexOf('Professor Oak')).toBeLessThan(shown.indexOf('Girl in Celadon Mansion'))
  expect(nodesOf(await view.drawn()).some((n) => n.type === 'Client' && (n.key ?? propsOf(n).key) === 'errand-close')).toBe(false)
})

// Oak's picture as drawn, its width in CSS pixels
const oakWidth = async (view) => propsOf(nodesOf(await view.drawn()).find((n) => n.type === 'Svg' && propsOf(n).alt === 'Professor Oak'))?.width

test("Professor Oak's picture is a trainer's size when the pane has room under the scene, and an errand's when it hasn't", async ($, on) => {
  const { clock } = await startedWith($, on, { ...TUTORIAL, trainerLevel: 2, oakNews: [2] })
  const tall = await mount($, 'pokemon', 'Pokémon')
  await clock.advance(1000)
  expect(await oakWidth(tall)).toBe(60)
  await tall.unmount()
  const short = await $.ui.mount({ plugin: 'pokemon-mod', surface: 'desktop', component: 'Pane', requestId: 'pokemon', props: { title: 'Pokémon', isFocused: false, bodyColumns: 53, placement: 'dock', scroll: { offset: 0, bodyRows: 22 }, view: {} } })
  await clock.advance(1000)
  expect(await oakWidth(short)).toBe(24)
})

test("the feed button shows the berry the next feed tosses, the garden's best in the bag first", async ($, on) => {
  const hungry = { haunter: { ...STATS.haunter, food: { value: 10, at: 0 } } }
  const { clock } = await startedWith($, on, { stats: hungry, bag: { 'Sitrus Berry': 1, 'Oran Berry': 1 } })
  const view = await mount($, 'pokemon', 'Pokémon')
  await clock.advance(1000)
  const label = async () => (await clientIn(view, 'care-feed-haunter')).props.buttons[0].label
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
  await view.press({ key: 'errand-close', in: 'errand-close' })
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
  await tab.press({ key: 'look-forget-0', in: 'look-preset-0' })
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

test('/pokemon look in the terminal says the trainer is made on the desktop', async ($, on) => {
  await startedWith($, on, {}, {}, ['terminal'])
  expect(await run($, 'look')).toBe('Your trainer is made on the desktop: /pokemon look there opens it in a tab.')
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
  expect(await run($, 'trainerlevel 11')).toBe('A Trainer level from 1 to 10, like /pokemon trainerlevel 5.')
  expect(await run($, 'trainerlevel 4')).toBe('Trainer Lv. 4 set.')
  expect(saved.trainerLevel).toBe(4)
  for (const level of [2, 3, 4]) expect(toasts.some((t) => t.startsWith('🎓 Trainer Lv. ' + level + '!'))).toBe(true)
  // Each level told in its turn, a word for each tab it opens
  expect(saved.oakNews).toEqual(['unlock:box', 'unlock:dex', 'unlock:card', 'unlock:friends', 'unlock:gyms', 4])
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
  await tab.press({ key: 'look-forget-0', in: 'look-preset-0' })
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
  expect(await run($, 'trainerlevel 2')).toBe('Your XP counts Trainer Lv. 4 already, so a lower level would come straight back.')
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

test("the Journal shows Professor Oak's notes among its entries, and under its Oak filter, which his 📜 Notes opens", async ($, on) => {
  const { clock } = await startedWith($, on, { trainerLevel: 10, showAll: false, oakNotes: [{ at: 0, kind: 'oak', text: 'Rain! It comes when a few commands fail close together.' }], oakNews: ['lore:bug'] })
  const view = await mount($, 'pokemon', 'Pokémon', 110)
  await clock.advance(1000)
  await view.press({ key: 'oak-notes', in: 'oak' })
  const journal = await mount($, 'journal', 'Journal', 110)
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
  const { saved, titles } = await startedWith($, on, { trainerLevel: 10, showAll: false, paneButtons: true })
  const pane = await mount($, 'pokemon', 'Pokémon', 110)
  await pane.press({ key: 'open-settings', in: 'card' })
  expect(titles).toContain('Settings')
  const settings = await mount($, 'settings', 'Settings', 110)
  expect(await run($, 'language pl')).toBe('Język moda to teraz polski.')
  expect(saved.language).toBe('pl')
  expect(titles).toContain('Ustawienia')
  const shown = textOf(await settings.drawn())
  for (const words of ['Ustawienia', '🌐 Język', 'Język moda: angielski albo polski', 'Wybierz jedno:', 'Rodzaj gry', 'pełna fabuła']) expect(shown).toContain(words)
  // The top row in Polish, Settings left out as its tab is open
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
  const { clock } = await startedWith($, on, { language: 'pl', kantoMap: true })
  const tab = await mount($, 'look', 'Your Trainer', 110)
  const creator = textOf(await tab.drawn())
  for (const words of ['CIAŁO', 'Płeć', 'Kolor włosów', 'PRESETY  ']) expect(creator).toContain(words)
  expect(JSON.stringify(await tab.drawn())).toContain('Chłopak')
  const dex = await mount($, 'pokedex', 'Pokédex', 110)
  await clock.advance(1000)
  const legend = nodesOf(await dex.drawn()).find((n) => n.type === 'Svg' && propsOf(n).alt === 'Co znaczą oznaczenia na mapie')
  expect(propsOf(legend).source).toContain('Dzisiejsze miejsce')
})
