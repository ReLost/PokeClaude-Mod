import { test, expect } from '../tests/kit.ts'
import { ANSWERED, nodesOf, propsOf, run } from '../tests/helpers.ts'
import { mount, startedWith, textOf } from '../tests/desktop.ts'
import { buttonOrderOf, buttonPlacesOf, swapButtons } from './buttonplaces.js'

// Settings' Buttons section: each of the pane's buttons on the top row with its name, in the
// corner as its icon, or, the Ranch, the Lab, Friends, and the photo, off; the top row ten at most

const clientOf = async (view, key) => nodesOf(await view.drawn()).find((n) => n.type === 'Client' && propsOf(n).key === key)
const topKeys = async (view) => propsOf(await clientOf(view, 'card')).props.buttons.map((b) => b.key)

test('the places as saved keep only what each button may have, the rest where it starts', () => {
  expect(buttonPlacesOf(null)).toMatchObject({ dex: 'top', settings: 'top', garden: 'corner', friends: 'corner', ranch: 'corner', lab: 'corner', focus: 'corner' })
  expect(buttonPlacesOf({ dex: 'corner', ranch: 'off', settings: 'off', photo: 'off', friends: 'off', party: 'off', focus: 'off', box: 'up', nobody: 'top', constructor: 'top' })).toMatchObject({ dex: 'corner', ranch: 'off', settings: 'top', photo: 'off', friends: 'off', party: 'top', focus: 'corner', box: 'top' })
  expect(Object.hasOwn(buttonPlacesOf({ nobody: 'top' }), 'nobody')).toBe(false)
  expect(buttonPlacesOf('garbage')).toEqual(buttonPlacesOf(null))
})

test('Settings moves the Pokédex to the corner, as its icon there, and back to the top row', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { paneButtons: true })
  const view = await mount($, 'pokemon', 'Pokémon', 110)
  const settings = await mount($, 'settings', 'Settings', 110)
  expect(await topKeys(view)).toContain('open-dex')
  await settings.press({ key: 'place:dex corner', in: 'place-dex' })
  expect(saved.buttonPlaces.dex).toBe('corner')
  await clock.advance(100)
  expect(await topKeys(view)).not.toContain('open-dex')
  expect(propsOf(await clientOf(view, 'corner-dex')).props.buttons[0]).toMatchObject({ key: 'open-dex', label: '📕' })
  await settings.press({ key: 'place:dex top', in: 'place-dex' })
  await clock.advance(100)
  expect(await topKeys(view)).toContain('open-dex')
  expect(await clientOf(view, 'corner-dex')).toBeUndefined()
})

test('with ten on the top row, Top is greyed for the rest till one leaves it', async ($, on) => {
  const { clock } = await startedWith($, on, { paneButtons: true, buttonPlaces: { garden: 'top', friends: 'top' } })
  const settings = await mount($, 'settings', 'Settings', 110)
  const ranchRow = async () => JSON.stringify(await clientOf(settings, 'place-ranch'))
  expect(await ranchRow()).not.toContain('place:ranch top')
  expect(textOf(await settings.drawn())).toContain('The top row is full')
  await settings.press({ key: 'place:dex corner', in: 'place-dex' })
  await clock.advance(100)
  expect(await ranchRow()).toContain('place:ranch top')
})

test('more than ten saved on top: the top row draws ten, the rest standing in the corner', async ($, on) => {
  const { saved } = await startedWith($, on, { paneButtons: true, buttonPlaces: { garden: 'top', friends: 'top', photo: 'top' } })
  const view = await mount($, 'pokemon', 'Pokémon', 110)
  const top = await topKeys(view)
  expect(saved.buttonPlaces.photo).toBe('top')
  expect(top.filter((key) => key !== 'fold-buttons')).toHaveLength(10)
  expect(top.slice(-2)).toEqual(['open-settings', 'fold-buttons'])
  expect(top).not.toContain('photo')
  expect(await clientOf(view, 'photo')).toBeDefined()
  // Settings says where it stands, the corner
  const settings = await mount($, 'settings', 'Settings', 110)
  expect(JSON.stringify(await clientOf(settings, 'place-photo'))).toContain('"key":"place:photo corner","label":"● Corner"')
})

test("a place a button can't have, or the full top row, changes nothing, as a stale tab might post", async ($, on) => {
  const { saved, clock } = await startedWith($, on, { paneButtons: true, buttonPlaces: { garden: 'top', friends: 'top' } })
  const settings = await mount($, 'settings', 'Settings', 110)
  for (const [press, row] of [['place:ranch top', 'place-ranch'], ['place:settings off', 'place-settings'], ['place:dex up', 'place-dex'], ['place:dex', 'place-dex'], ['place:nobody top', 'place-dex']]) {
    await settings.post({ press }, { in: row })
    await clock.advance(100)
  }
  expect(saved.buttonPlaces).toEqual({ garden: 'top', friends: 'top' })
})

test("the Lab on the top row stays on it while its tab is open, as the rest do", async ($, on) => {
  const { clock } = await startedWith($, on, { paneButtons: true, trainerLevel: 4, showAll: false, mode: 'trainer', buttonPlaces: { lab: 'top' } })
  const view = await mount($, 'pokemon', 'Pokémon', 110)
  expect(await topKeys(view)).toContain('open-lab')
  await view.press({ key: 'open-lab', in: 'card' })
  await clock.advance(100)
  expect(await topKeys(view)).toContain('open-lab')
})

test('focus on the top row keeps its minutes left beside its icon while it lasts', async ($, on) => {
  const { clock } = await startedWith($, on, { paneButtons: true, buttonPlaces: { focus: 'top', garden: 'corner' } })
  const view = await mount($, 'pokemon', 'Pokémon', 110)
  await view.press({ key: 'focus-start', in: 'card' })
  await clock.advance(100)
  // The row gone to icons while focus keeps the pane quiet
  const focus = propsOf(await clientOf(view, 'card-icons')).props.buttons.find((b) => b.key === 'focus-stop')
  expect(focus.label).toMatch(/^🎧 \d+ min$/)
})

test('the Ranch and the photo off stand nowhere on the pane, the Ranch still a press away in the Box; Settings is never off', async ($, on) => {
  const { clock } = await startedWith($, on, { paneButtons: true })
  const view = await mount($, 'pokemon', 'Pokémon', 110)
  const settings = await mount($, 'settings', 'Settings', 110)
  expect(JSON.stringify(await clientOf(settings, 'place-settings'))).not.toContain('place:settings off')
  expect(JSON.stringify(await clientOf(settings, 'place-photo'))).toContain('place:photo off')
  await settings.press({ key: 'place:photo off', in: 'place-photo' })
  await clock.advance(100)
  expect(await clientOf(view, 'photo')).toBeUndefined()
  expect(await clientOf(view, 'ranch-corner')).toBeDefined()
  await settings.press({ key: 'place:ranch off', in: 'place-ranch' })
  await clock.advance(100)
  expect(await clientOf(view, 'ranch-corner')).toBeUndefined()
  expect(await topKeys(view)).not.toContain('open-ranch')
  const box = await mount($, 'box', 'Box', 110)
  await clock.advance(100)
  expect(JSON.stringify(await box.drawn())).toContain('"open-ranch"')
})

test('a tab in the corner keeps its mark short beside its icon, and its name over the corner under the pointer', async ($, on) => {
  const { clock } = await startedWith($, on, { journal: [], debug: true, buttonPlaces: { journal: 'corner' } })
  const view = await mount($, 'pokemon', 'Pokémon', 110)
  await run($, 'kill')
  await clock.advance(100)
  expect(propsOf(await clientOf(view, 'corner-journal')).props.buttons[0].label).toMatch(/^📓\d+$/)
  await view.post({ hover: 'corner-journal', over: true }, { in: 'corner-journal' })
  await clock.advance(100)
  expect(JSON.stringify(await view.drawn())).toMatch(/"Journal \(\d+\)"/)
})

test("in a corner wrapped onto more lines, a button's words hang a row over the whole corner, ending over it", async ($, on) => {
  const { clock } = await startedWith($, on, { trainerLevel: 4, showAll: false, mode: 'trainer' })
  const view = await mount($, 'pokemon', 'Pokémon', 20)
  await view.post({ hover: 'focus', over: true }, { in: 'focus' })
  await clock.advance(100)
  const kids = (n: any) => n.children ?? propsOf(n).children ?? []
  const corner = nodesOf(await view.drawn()).filter((n) => n.type === 'Box' && propsOf(n).flexDirection === 'column' && propsOf(n).alignItems === 'flex-end' && JSON.stringify(n).includes('focus-start')).at(-1)
  const rows = kids(corner)
  const at = rows.findIndex((row: any) => JSON.stringify(row).includes('"focus-start"'))
  expect(at).toBeGreaterThan(0)
  const above = rows.slice(0, at).reduce((n: number, row: any) => n + (JSON.stringify(row).includes('"frame"') ? 3 : 1), 0)
  const words = nodesOf(rows[at]).find((n) => n.type === 'Box' && propsOf(n).position === 'absolute')
  expect(JSON.stringify(words)).toMatch(/Focus for \d+ min/)
  expect(propsOf(words).top).toBe(-1 - above)
  expect(propsOf(words).right).toBe(0)
})

test('the order as saved keeps each known key once, and one not saved where it starts, as your room first', () => {
  const start = buttonOrderOf(null)
  expect(start.slice(0, 4)).toEqual(['room', 'dex', 'box', 'party'])
  const saved = start.filter((key) => key !== 'room')
  expect(buttonOrderOf(saved)).toEqual(start)
  expect(buttonOrderOf(['focus', 'nobody', 'dex', 'focus']).slice(0, 2)).toEqual(['room', 'focus'])
  expect(new Set(buttonOrderOf(['focus', 'dex']))).toEqual(new Set(start))
  expect(buttonOrderOf({ dex: 1 })).toEqual(start)
})

test('a trade asked twice, as a double click on one drawing sends it, moves the buttons once', async () => {
  const data = new Map<string, unknown>([['buttonOrder', ['dex', 'box']]])
  const $ = { store: { get: async (key: string) => data.get(key) ?? null, set: async (key: string, value: unknown) => void data.set(key, value) } }
  await swapButtons($, ['box', 'dex'], [])
  await swapButtons($, ['box', 'dex'], [])
  const order = data.get('buttonOrder') as string[]
  expect(order.indexOf('box')).toBeLessThan(order.indexOf('dex'))
})

test('▲ and ▼ trade places along a row, dim at its ends, and a button moved to another place goes last there', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { paneButtons: true })
  const view = await mount($, 'pokemon', 'Pokémon', 110)
  const settings = await mount($, 'settings', 'Settings', 110)
  const row = async (key) => JSON.stringify(await clientOf(settings, 'place-' + key))
  // The first of the top row and the last of the corner can't go further
  expect(await row('dex')).toContain('"key":"order:dex dex","label":"▲","dimColor":true')
  expect(await row('focus')).toContain('"key":"order:focus focus down","label":"▼","dimColor":true')
  await settings.press({ key: 'order:box dex', in: 'place-box' })
  await clock.advance(100)
  expect((await topKeys(view)).slice(0, 2)).toEqual(['open-box', 'open-dex'])
  expect(saved.buttonOrder.filter((key) => key !== 'room').slice(0, 2)).toEqual(['box', 'dex'])
  // ▼ says so in its key, and takes it back after the Pokédex
  await settings.press({ key: 'order:box dex down', in: 'place-box' })
  await clock.advance(100)
  expect(saved.buttonOrder.filter((key) => key !== 'room').slice(0, 2)).toEqual(['dex', 'box'])
  await settings.press({ key: 'order:box dex', in: 'place-box' })
  await clock.advance(100)
  // Settings moves as the rest do, and never leaves the top row for the corner
  await settings.press({ key: 'order:settings card', in: 'place-settings' })
  await clock.advance(100)
  expect((await topKeys(view)).slice(-3)).toEqual(['open-settings', 'open-card', 'fold-buttons'])
  // The chosen place pressed again moves nothing
  await settings.press({ key: 'place:box top', in: 'place-box' })
  expect(saved.buttonOrder.filter((key) => key !== 'room').slice(0, 2)).toEqual(['box', 'dex'])
  await settings.press({ key: 'place:box corner', in: 'place-box' })
  await clock.advance(100)
  expect(saved.buttonOrder.at(-1)).toBe('box')
  const corner = nodesOf(await view.drawn()).filter((n) => n.type === 'Client' && /^(corner-|ranch-corner|lab-corner|phone|photo|focus)/.test(propsOf(n).key)).map((n) => propsOf(n).key)
  expect(corner.at(-1)).toBe('corner-box')
})

test("Settings lists the top row's buttons, then the corner's, then those off, a row apart", async ($, on) => {
  await startedWith($, on, { paneButtons: true, buttonPlaces: { photo: 'off', dex: 'corner' } })
  const settings = await mount($, 'settings', 'Settings', 110)
  const nodes = nodesOf(await settings.drawn())
  const rows = nodes.filter((n) => n.type === 'Client' && /^place-/.test(propsOf(n).key)).map((n) => propsOf(n).key)
  expect(rows.indexOf('place-settings')).toBeLessThan(rows.indexOf('place-garden'))
  // Your room first of the corner's, as first in the order, then the Pokédex
  expect(rows.indexOf('place-settings') + 1).toBe(rows.indexOf('place-room'))
  expect(rows.indexOf('place-settings') + 2).toBe(rows.indexOf('place-dex'))
  expect(rows.at(-1)).toBe('place-photo')
  const kids = (n: any) => n.children ?? propsOf(n).children ?? []
  // Each row in a box of its own, every other one of a group striped
  const rowIn = (box: any) => kids(box).find((c: any) => c.type === 'Client' && /^place-/.test(propsOf(c).key))
  const list = nodes.find((n) => n.type === 'Box' && kids(n).some((c: any) => propsOf(rowIn(c) ?? {}).key === 'place-dex'))
  const keys = kids(list).map((c: any) => (rowIn(c) ? propsOf(rowIn(c)).key : propsOf(c).height === 1 ? 'gap' : 'text'))
  expect(keys.filter((k) => k === 'gap')).toHaveLength(2)
  expect(keys[keys.indexOf('place-settings') + 1]).toBe('gap')
  expect(keys[keys.indexOf('place-photo') - 1]).toBe('gap')
  const striped = kids(list).filter((c: any) => rowIn(c) && propsOf(c).backgroundColor).map((c: any) => propsOf(rowIn(c)).key)
  expect(striped).toContain('place-party')
  expect(striped).not.toContain('place-box')
  expect(striped).not.toContain('place-room')
})

test('Settings, last in the order past ten on the top row, keeps its place there, the one before it cut', async ($, on) => {
  const order = [...buttonOrderOf(null).filter((key) => key !== 'settings'), 'settings']
  await startedWith($, on, { paneButtons: true, buttonPlaces: { garden: 'top', friends: 'top', photo: 'top' }, buttonOrder: order })
  const view = await mount($, 'pokemon', 'Pokémon', 110)
  const top = await topKeys(view)
  expect(top).toContain('open-settings')
  expect(top).not.toContain('photo')
})

test('▲ on a button the full top row put in the corner moves it along the corner, the top row as it was', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { paneButtons: true, buttonPlaces: { friends: 'top', focus: 'top', photo: 'top' } })
  const view = await mount($, 'pokemon', 'Pokémon', 110)
  const settings = await mount($, 'settings', 'Settings', 110)
  const before = await topKeys(view)
  expect(before).not.toContain('focus-start')
  const up = propsOf(await clientOf(settings, 'place-focus')).props.buttons[0].group.find((b) => b.label === '▲')
  await settings.press({ key: up.key, in: 'place-focus' })
  await clock.advance(100)
  expect(await topKeys(view)).toEqual(before)
  expect(saved.buttonPlaces.focus).toBe('corner')
})

test('Cozy mode lists only the buttons it shows', async ($, on) => {
  await startedWith($, on, { mode: 'cozy' })
  const settings = await mount($, 'settings', 'Settings', 110)
  const drawn = JSON.stringify(await settings.drawn())
  expect(drawn).toContain('place:dex top')
  expect(drawn).not.toContain('place-party')
  expect(drawn).not.toContain('place-lab')
})

test('the places outlive a turn, kept with what the save already said', async ($, on) => {
  const { saved } = await startedWith($, on, { buttonPlaces: { lab: 'off' } })
  await $.turn.complete(ANSWERED)
  expect(saved.buttonPlaces).toMatchObject({ lab: 'off' })
})
