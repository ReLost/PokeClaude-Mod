import { test, expect } from '../tests/kit.ts'
import { ANSWERED, paintedOf, run, startedWith as startedAt, toastsOf } from '../tests/helpers.ts'
import { clientIn, mount, startedWith, textOf } from '../tests/desktop.ts'
import { beddings, isEarned, nextDecor, roomDecor, roomLooks, roomNewsFor, roomNewsOf, roomSetupOf, roomShows } from './roomdecor.js'
import { ROUTES } from './routes.js'
import { EVENT_PROPS, roomPicture, roomSpots } from './room-art.js'
import { ROOM, ROOM_SIZE, roomRows } from './rooms.js'
import { detailLines, eatRoomSnack, pointAtRoomTip, pressRoom, ROOM_FRAME_TICKS, roomData, roomDataHeld, roomPhoto, roomScene, roomScreen, roomText, stepRoomTab, touchSpots } from './play/roompane.js'
import { refreshTabs, setDrawn } from './play/panes.js'
import { tendGarden } from './play/garden.js'
import { WATER_UNITS } from './garden.js'
import { wordsFor } from './surface.js'
import { addNews } from './play/guide.js'
import { loreOf } from './play/lore.js'
import { t } from './i18n.js'
import { pressWakes } from './play/buttons.js'
import { DEX } from './dex.js'
import { DEFAULT_LOOK } from './trainer-art.js'
import { labTrophies } from './labwork.js'
import { S } from './state.js'
import { dayKey } from './dates.js'

// Your room in Pallet Town: you, your mon, Mom now and then, and decorations earned as you play

const FACTS = { dex: {}, champion: false, bestRun: 0, trainerLevel: 1, toured: 0, visited: [] as string[], garden: false, towerBest: 0 }
const CAUGHT = { seen: 1, caught: 1 }
const NOON = new Date(2026, 11, 1, 12).getTime()
const TROPHIES = labTrophies({ gyms: {}, champion: false, dex: {}, researched: 0 })

test('a decoration comes once what it asks is done: a plush for a family caught whole, posters, rugs, consoles, the bush, the cup', () => {
  const none = roomDecor(FACTS)
  expect(none.filter(isEarned)).toEqual([])
  const facts = { ...FACTS, dex: { pikachu: CAUGHT, raichu: CAUGHT, bulbasaur: CAUGHT, ivysaur: CAUGHT }, champion: true, bestRun: 31, trainerLevel: 9, toured: 25, garden: true, towerBest: 7 }
  const earned = roomDecor(facts).filter(isEarned).map((one) => one.key)
  expect(earned).toContain('plush-pikachu')
  // One of its family still to catch, no plush
  expect(earned).not.toContain('plush-bulbasaur')
  expect(earned).toEqual(expect.arrayContaining(['poster-league', 'poster-tour', 'rug-ball', 'rug-great', 'console-nes', 'console-snes', 'plant', 'cup']))
  expect(earned).not.toContain('rug-ultra')
  expect(earned).not.toContain('console-n64')
})

test('the room shows the best rug and console earned, every plush with your favorite first, and the nearest decorations come first', () => {
  const facts = { ...FACTS, dex: { pikachu: CAUGHT, raichu: CAUGHT, magikarp: CAUGHT, gyarados: CAUGHT }, bestRun: 31, trainerLevel: 9 }
  const decor = roomDecor(facts)
  const shows = roomShows(decor, { favorite: 'gyarados' })
  expect(shows).toMatchObject({ rug: 'great', console: 'snes', plant: false, cup: false })
  expect(shows.plushes).toEqual(['magikarp', 'pikachu'])
  expect(roomShows(roomDecor(FACTS), { favorite: null })).toMatchObject({ rug: 'plain', console: null, plushes: [], posters: [] })
  // Most of the way first: the Trainer level 14's console at 9
  const next = nextDecor(decor, 3).map((one) => one.key)
  expect(next[0]).toBe('console-n64')
  expect(next).toHaveLength(3)
})

test('the picture by day and by night, you by the TV, by the PC, or asleep, your mon awake or asleep, Mom at the door', () => {
  const shows = roomShows(roomDecor(FACTS), { favorite: null })
  const scene = { frame: 0, sky: 'day', rain: false, decor: shows, trophies: TROPHIES, trainer: { look: DEFAULT_LOOK, at: 'tv' }, mon: { name: 'pikachu', variant: 'default', at: 'rug', asleep: false }, mom: false }
  const day = roomPicture(scene)
  expect(day.light).toBeNull()
  expect(roomPicture({ ...scene, sky: 'night' }).light).not.toBeNull()
  expect(roomPicture({ ...scene, trainer: { look: DEFAULT_LOOK, at: 'desk' } }).front).not.toBe(day.front)
  expect(roomPicture({ ...scene, trainer: { look: DEFAULT_LOOK, at: 'bed' }, mon: { ...scene.mon, at: 'bed', asleep: true } }).front).not.toBe(day.front)
  expect(roomPicture({ ...scene, mom: true }).front).not.toBe(day.front)
  // A decoration earned changes the back
  expect(roomPicture({ ...scene, decor: { ...shows, rug: 'ball' } }).back).not.toBe(day.back)
  expect(roomPicture({ ...scene, decor: { ...shows, plushes: ['pikachu'] } }).back).not.toBe(day.back)
  // Your trophies in your room: a badge won, the League's cup, a fossil, a legend
  const won = labTrophies({ gyms: { brock: { at: 1 } }, champion: false, dex: {}, researched: 0 })
  expect(roomPicture({ ...scene, trophies: won }).back).not.toBe(day.back)
  expect(roomPicture({ ...scene, trophies: { ...TROPHIES, champion: true } }).back).not.toBe(day.back)
  expect(roomPicture({ ...scene, trophies: { ...TROPHIES, fossils: [true, false, false] } }).back).not.toBe(day.back)
  expect(roomPicture({ ...scene, trophies: { ...TROPHIES, legends: [true, false, false, false, false] } }).back).not.toBe(day.back)
})

test('the Room tab shows the room and its decorations, and /pokemon room says them and the TV in words', async ($, on) => {
  await startedWith($, on, { trainerLevel: 1, showAll: false, mode: 'trainer' }, {}, { now: NOON })
  const tab = await mount($, 'room', 'Your room', 80)
  const drawn = await tab.drawn()
  const text = textOf(drawn)
  // The tab's own title names it, so the tab doesn't again
  expect(text).not.toContain('🏠 Your room')
  expect(text).toContain('DECORATIONS · ')
  expect(JSON.stringify(drawn)).toContain('"alt":"Your room"')
  const words = await run($, 'room')
  expect(words).toContain('🧸 Decorations · ')
  expect(words).toContain('📺 ')
})

test('the room moves on a frame at a time while its tab is open: Mom comes up now and then by day, never at night', () => {
  const data = { decor: [], shows: roomShows(roomDecor(FACTS), { favorite: null }), trophies: TROPHIES, work: [], tv: 'tv' }
  Object.assign(S, { openTabs: new Set(['room']), desktopOn: true, choosing: false, roomFrames: 0, tick: 1000 * ROOM_FRAME_TICKS, nowMs: NOON, roomDrawnAt: 0, roomAskedAt: null, roomHeld: { key: '', data }, roomSent: null, roomStep: 0, roomMom: null, look: DEFAULT_LOOK, mon: 'pikachu' })
  stepRoomTab(() => 0)
  expect(S.roomMom).not.toBeNull()
  expect(S.roomFrames).toBe(1)
  // Between frames nothing moves
  S.tick += 5
  stepRoomTab(() => 0)
  expect(S.roomStep).toBe(1)
  // At night she's gone, and none comes
  Object.assign(S, { tick: 2000 * ROOM_FRAME_TICKS, nowMs: new Date(2026, 11, 1, 2).getTime(), roomDrawnAt: S.tick })
  stepRoomTab(() => 0)
  expect(S.roomMom).toBeNull()
})

test('the room set up as you like it, among what you earned, each part left to it by itself until set', () => {
  const facts = { ...FACTS, dex: { pikachu: CAUGHT, raichu: CAUGHT, magikarp: CAUGHT, gyarados: CAUGHT, snorlax: CAUGHT }, bestRun: 31, trainerLevel: 9, champion: true, garden: true }
  const decor = roomDecor(facts)
  const setup = { rug: 'plain', console: 'none', posters: ['league', 'tour'], plushes: ['snorlax', 'mewtwo'], plant: false }
  expect(roomShows(decor, { favorite: null, setup })).toMatchObject({ rug: 'plain', console: null, posters: ['league'], plushes: ['snorlax'], plant: false })
  // One not earned is no choice: the room's own instead
  expect(roomShows(decor, { favorite: null, setup: { rug: 'ultra', console: 'n64' } })).toMatchObject({ rug: 'great', console: 'snes' })
  expect(roomSetupOf({ rug: 'ball', posters: ['league', 7], plant: 'yes', cup: true, junk: 1 })).toEqual({ rug: 'ball', posters: ['league'], cup: true })
  expect(roomSetupOf('broken')).toEqual({})
})

test('the Room tab sets the room up as you like it: a rug picked, a plush taken down, Automatically again, and the shelf full', async ($, on) => {
  const dex = { pikachu: CAUGHT, raichu: CAUGHT, magikarp: CAUGHT, gyarados: CAUGHT, snorlax: CAUGHT, dratini: CAUGHT, dragonair: CAUGHT, dragonite: CAUGHT, gastly: CAUGHT, haunter: CAUGHT, gengar: CAUGHT }
  const { saved, clock } = await startedWith($, on, { trainerLevel: 10, showAll: false, mode: 'trainer', dex, streak: { run: 10, best: 10, last: '2026-11-30' } }, {}, { now: NOON })
  const tab = await mount($, 'room', 'Your room', 80)
  expect(textOf(await tab.drawn())).not.toContain('Shelf')
  await tab.press({ key: 'room-setup-fold', in: 'room-setup-fold' })
  expect(saved.roomSetupOpen).toBe(true)
  await clock.advance(100)
  expect(textOf(await tab.drawn())).toContain('Shelf')
  await tab.press({ key: 'room-set:rug:plain', in: 'room-set-Rug' })
  expect(saved.roomSetup).toEqual({ rug: 'plain' })
  // Four of the five earned on the shelf: one taken down
  await tab.press({ key: 'room-set:plushes:pikachu', in: 'room-set-Shelf' })
  expect(saved.roomSetup.plushes).toEqual(['gastly', 'dratini', 'magikarp'])
  await tab.press({ key: 'room-set:rug:auto', in: 'room-set-Rug' })
  expect(saved.roomSetup).toEqual({ plushes: ['gastly', 'dratini', 'magikarp'] })
  // Put up again, the shelf full, a fifth waits for one to come down
  await tab.press({ key: 'room-set:plushes:snorlax', in: 'room-set-Shelf' })
  expect(saved.roomSetup.plushes).toEqual(['gastly', 'dratini', 'magikarp', 'snorlax'])
  await tab.press({ key: 'room-set:plushes:pikachu', in: 'room-set-Shelf' })
  expect(saved.roomSetup.plushes).toEqual(['gastly', 'dratini', 'magikarp', 'snorlax'])
})

test("your room's walls and floor: its own look at first, unlike the Lab's, those from the start to pick, and those seen at a place once worked a day at", () => {
  const decor = roomDecor(FACTS)
  const shows = roomShows(decor, { favorite: null })
  expect(shows).toMatchObject({ wall: 'blue', floor: 'light' })
  expect(roomLooks(decor, 'wall').map(([look]) => look)).toEqual(['blue', 'mint', 'peach', 'lilac', 'cream'])
  expect(roomShows(decor, { favorite: null, setup: { wall: 'peach', floor: 'pink' } })).toMatchObject({ wall: 'peach', floor: 'pink' })
  // One not seen yet is no choice
  expect(roomShows(decor, { favorite: null, setup: { wall: 'dots', floor: 'tatami' } })).toMatchObject({ wall: 'blue', floor: 'light' })
  const seen = roomDecor({ ...FACTS, visited: ['Mt. Moon', 'Route 5'] })
  expect(seen.filter(isEarned).map((one) => one.key)).toEqual(['wall-dots', 'floor-tatami'])
  expect(roomShows(seen, { favorite: null, setup: { wall: 'dots', floor: 'tatami' } })).toMatchObject({ wall: 'dots', floor: 'tatami' })
  expect(roomSetupOf({ wall: 'dots', floor: 3 })).toEqual({ wall: 'dots' })
  // Each look draws its own room
  const base = roomShows(seen, { favorite: null })
  const scene = { frame: 0, sky: 'day', rain: false, trophies: TROPHIES, trainer: { look: DEFAULT_LOOK, at: 'tv' }, mon: { name: 'pikachu', variant: 'default', at: 'rug', asleep: false }, mom: false }
  const backs = [...roomLooks(seen, 'wall').map(([wall]) => ({ ...base, wall })), ...roomLooks(seen, 'floor').slice(1).map(([floor]) => ({ ...base, floor }))].map((decor) => roomPicture({ ...scene, decor }).back)
  expect(new Set(backs).size).toBe(backs.length)
})

test('the Room tab picks the walls and the floor', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { trainerLevel: 2, showAll: false, mode: 'trainer', roomSetupOpen: true }, {}, { now: NOON })
  const tab = await mount($, 'room', 'Your room', 80)
  expect(textOf(await tab.drawn())).toContain('Walls')
  await tab.press({ key: 'room-set:wall:mint', in: 'room-set-Walls' })
  await tab.press({ key: 'room-set:floor:pink', in: 'room-set-Floor' })
  expect(saved.roomSetup).toEqual({ wall: 'mint', floor: 'pink' })
  // Tiles not seen yet are no choice
  await clock.advance(100)
  await expect(tab.press({ key: 'room-set:floor:tiles', in: 'room-set-Floor' })).rejects.toThrow()
})

test("a day's work at Mt. Moon the first time has Mom tell of the starry wallpaper she found, the room's from then on", { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const moon = ROUTES.findIndex((place) => place.name === 'Mt. Moon')
  const saved: Record<string, any> = { mon: 'pikachu', wander: false, journal: [], roomTold: [], tour: ROUTES.slice(0, moon).map((_, i) => i), route: { index: moon - 1, day: '2026-11-01' } }
  const { clock } = await startedAt($, on, saved, new Date(2026, 10, 1, 23, 58).getTime())
  await $.turn.complete(ANSWERED)
  await clock.advance(3 * 60 * 1000)
  await $.turn.complete(ANSWERED)
  await clock.advance(60 * 1000)
  expect(saved.route.index).toBe(moon)
  expect(saved.roomTold).toContain('wall-dots')
  expect(saved.journal.filter((entry: { text: string }) => entry.text.includes('I found starry wallpaper for your room!'))).toHaveLength(1)
})

test("Mom's news of your room: each thing new by itself in her words, and a save from before the room only its journey's looks, together", () => {
  expect(roomNewsFor(['plush-pikachu', 'wall-dots'], ['plush-pikachu'])).toEqual(['room:wall-dots'])
  expect(roomNewsFor(['plush-pikachu'], ['plush-pikachu'])).toEqual([])
  expect(roomNewsFor(['plush-pikachu', 'wall-dots', 'floor-tatami'], null)).toEqual(['room:looks:wall-dots,floor-tatami'])
  expect(roomNewsFor(['plush-pikachu'], null)).toEqual([])
  expect(roomNewsOf('room:plush-pikachu')).toMatchObject({ from: 'mom', cozy: false, show: { key: 'open-room' }, says: 'You caught the whole Pikachu family! I sewed you a Pikachu plush for your room.' })
  expect(roomNewsOf('room:rug-great').says).toBe('30 days of work in a row! I found you a Great Ball rug, nice and soft.')
  expect(roomNewsOf('room:wall-stripes').says).toContain('Pick it in Set up your room.')
  expect(roomNewsOf('room:looks:wall-dots,floor-tatami').says).toContain('new looks: Starry wallpaper and Tatami.')
  expect(roomNewsOf('room:nothing')).toBeNull()
})

test('the things of the room a click lands on, who is in it first, your mon over you, Mom only while she is at the door', () => {
  const decor = roomShows(roomDecor(FACTS), { favorite: null })
  const scene = { frame: 0, sky: 'day', rain: false, decor, trophies: TROPHIES, trainer: { look: DEFAULT_LOOK, at: 'tv' }, mon: { name: 'pikachu', variant: 'default', at: 'rug', asleep: false }, mom: false }
  const things = roomSpots(scene).map((spot) => spot.thing)
  expect(things.slice(0, 2)).toEqual(['mon', 'trainer'])
  expect(things).toEqual(expect.arrayContaining(['badges', 'wardrobe', 'tv', 'pc', 'bed', 'window', 'rug']))
  // None of what isn't there: no cup, plush, fossil, or gem yet
  expect(things).not.toEqual(expect.arrayContaining(['league']))
  expect(things.filter((thing) => ['mom', 'league', 'tower', 'plushes', 'fossils', 'legends', 'console', 'plant'].includes(thing))).toEqual([])
  expect(roomSpots({ ...scene, mom: true })[0].thing).toBe('mom')
  // Asleep, the head on the pillow is you, the rest of the bed the bed
  const asleep = roomSpots({ ...scene, trainer: { look: DEFAULT_LOOK, at: 'bed' } })
  const trainer = asleep.find((spot) => spot.thing === 'trainer')
  const bed = asleep.find((spot) => spot.thing === 'bed')
  expect(asleep.indexOf(trainer)).toBeLessThan(asleep.indexOf(bed))
  expect(trainer.box[1]).toBeGreaterThanOrEqual(bed.box[1])
})

test('a click on a thing in the room shows its section under it, a click again or its ✕ closes it, and the wardrobe opens your look', async ($, on) => {
  const { clock } = await startedWith($, on, { trainerLevel: 3, showAll: false, mode: 'trainer', gyms: { brock: { at: NOON, mon: 'onix', tm: true } } }, {}, { now: NOON })
  const tab = await mount($, 'room', 'Your room', 80)
  const spots = (await clientIn(tab, 'room-spots')).props.spots
  const of = (press: string) => spots.find((spot) => spot.press === press)
  expect(of('room-thing:badges').card).toEqual(['🏅 Badges'])
  expect(of('room-go:look-edit').card).toEqual(['👕 Wardrobe: change your look'])
  expect(of('room-go:open-card')).toBeTruthy()
  // Till the first click, a word that the room takes clicks
  expect(textOf(await tab.drawn())).toContain('👆 Click what is in your room for a closer look.')
  expect(of('room-go:call-mom')).toBeUndefined()
  await tab.resize({ columns: 80, rows: 24, in: 'room-spots' })
  const click = async (press: string) => {
    const spot = of(press)
    const x = Math.floor(((spot.left + spot.right) / 2) * 80)
    const y = Math.floor(((spot.top + spot.bottom) / 2) * 24)
    for (const type of ['down', 'up']) await tab.pointer({ type, x, y, button: 'left', in: 'room-spots' })
    await clock.advance(100)
  }
  await click('room-thing:badges')
  expect(textOf(await tab.drawn())).toContain('Boulder Badge · Leader Brock')
  expect(textOf(await tab.drawn())).not.toContain('👆 Click what is in your room')
  // Another thing in its place
  await click('room-thing:pc')
  const week = textOf(await tab.drawn())
  expect(week).toContain('This week')
  expect(week).not.toContain('Leader Brock')
  // Again, it closes
  await click('room-thing:pc')
  expect(textOf(await tab.drawn())).not.toContain('This week')
  await click('room-thing:window')
  expect(textOf(await tab.drawn())).toContain("It's day.")
  await tab.press({ key: 'room-thing-close', in: 'room-thing-close' })
  await clock.advance(100)
  expect(textOf(await tab.drawn())).not.toContain("It's day.")
})

test('below Trainer Lv. 3 a click on you or Mom says when the card and the phone open; a thing of two boxes has a press for each', async ($, on) => {
  const { clock } = await startedWith($, on, { trainerLevel: 1, showAll: false, mode: 'trainer' }, {}, { now: NOON })
  const tab = await mount($, 'room', 'Your room', 80)
  const spots = (await clientIn(tab, 'room-spots')).props.spots
  const presses = spots.map((spot) => spot.press)
  expect(presses).toContain('room-thing:trainer')
  expect(presses).not.toContain('room-go:open-card')
  // The TV and its cabinet, each its own spot, both the TV's
  expect(presses).toEqual(expect.arrayContaining(['room-thing:tv', 'room-thing:tv#2', 'room-thing:pc', 'room-thing:pc#2']))
  await tab.resize({ columns: 80, rows: 24, in: 'room-spots' })
  const click = async (press: string) => {
    const spot = spots.find((one) => one.press === press)
    const x = Math.floor(((spot.left + spot.right) / 2) * 80)
    const y = Math.floor(((spot.top + spot.bottom) / 2) * 24)
    for (const type of ['down', 'up']) await tab.pointer({ type, x, y, button: 'left', in: 'room-spots' })
    await clock.advance(100)
  }
  await click('room-thing:trainer')
  expect(textOf(await tab.drawn())).toContain('🔒 That opens at Trainer Lv. 3.')
  await click('room-thing:tv#2')
  expect(textOf(await tab.drawn())).toContain('📺 TV')
  // Its ✕ closes it
  await tab.press({ key: 'room-thing-close', in: 'room-thing-close' })
  await clock.advance(100)
  expect(textOf(await tab.drawn())).not.toContain('📺 TV')
})

test('you and Mom take their presses once the Trainer level opens the card and the phone, Mom brought to the pane for her call', () => {
  const was = { trainerLevel: S.trainerLevel, showAll: S.showAll, trainerMode: S.trainerMode }
  const decor = roomShows(roomDecor(FACTS), { favorite: null })
  const scene = { frame: 0, sky: 'day', rain: false, decor, trophies: TROPHIES, trainer: { look: DEFAULT_LOOK, at: 'tv' }, mon: null, mom: true }
  Object.assign(S, { showAll: false, trainerMode: true, trainerLevel: 3 })
  expect(touchSpots(scene).map((spot) => spot.press)).toEqual(expect.arrayContaining(['room-go:call-mom', 'room-go:open-card', 'room-go:look-edit']))
  Object.assign(S, { trainerLevel: 2 })
  const locked = touchSpots(scene).map((spot) => spot.press)
  expect(locked).toEqual(expect.arrayContaining(['room-thing:mom', 'room-thing:trainer', 'room-go:look-edit']))
  expect(locked).not.toContain('room-go:call-mom')
  Object.assign(S, was)
})

test("a save from before the room hears of its journey's looks once, from Mom, the rest it earned untold", { timeoutMs: 60000 }, async ($, on) => {
  const moon = ROUTES.findIndex((place) => place.name === 'Mt. Moon')
  const saved: Record<string, any> = { mon: 'pikachu', wander: false, journal: [], trainerLevel: 9, tour: ROUTES.slice(0, moon + 1).map((_, i) => i), route: { index: moon, day: '2026-11-01' } }
  const { clock } = await startedAt($, on, saved, new Date(2026, 10, 1, 12).getTime())
  await clock.advance(60 * 1000)
  expect(saved.roomTold).toEqual(expect.arrayContaining(['wall-dots', 'console-nes', 'console-snes']))
  const told = saved.journal.filter((entry: { text: string }) => entry.text.startsWith('👩 '))
  expect(told).toHaveLength(1)
  expect(told[0].text).toContain('a new look: Starry wallpaper.')
  // The journal, read on both surfaces, names no button of the desktop's
  expect(told[0].text).not.toContain('Set up')
})

test('what Mom told of your room already she never tells again', { timeoutMs: 60000 }, async ($, on) => {
  const moon = ROUTES.findIndex((place) => place.name === 'Mt. Moon')
  const saved: Record<string, any> = { mon: 'pikachu', wander: false, journal: [], roomTold: ['wall-dots'], tour: ROUTES.slice(0, moon + 1).map((_, i) => i), route: { index: moon, day: '2026-11-01' } }
  const { clock } = await startedAt($, on, saved, new Date(2026, 10, 1, 12).getTime())
  await clock.advance(2 * 60 * 1000)
  expect(saved.journal.some((entry: { text: string }) => entry.text.includes('starry wallpaper'))).toBe(false)
  // What came since, told once however often she looks
  const told = saved.journal.filter((entry: { text: string }) => entry.text.startsWith('👩 ')).map((entry: { text: string }) => entry.text)
  expect(told.length).toBeGreaterThan(0)
  expect(new Set(told).size).toBe(told.length)
})

test('Cozy mode sets your room aside: its tab, /pokemon room, and its button', async ($, on) => {
  await startedWith($, on, { trainerLevel: 3, showAll: false, mode: 'cozy' }, {}, { now: NOON })
  expect(await run($, 'room')).toContain('Your room and its decorations are set aside in Cozy mode.')
  const tab = await mount($, 'room', 'Your room', 80)
  expect(textOf(await tab.drawn())).toContain('set aside in Cozy mode')
})

test("Mom's news of your room comes in her own row under the scene, with a button to it", async ($, on) => {
  await startedWith($, on, { trainerLevel: 3, showAll: false, mode: 'trainer', oakNews: ['room:plush-pikachu'] }, {}, { now: NOON })
  const view = await mount($, 'pokemon', 'Pokémon', 80)
  const text = textOf(await view.drawn())
  expect(text).toContain('Mom')
  expect(text).toContain('I sewed you a Pikachu plush for your room.')
  expect(text).not.toContain('Professor Oak')
  expect(JSON.stringify(await view.drawn())).toContain('🏠 See your room')
})

test("a wallpaper covers the side walls too, in their shade, while a plain wall's sides stay plain, as Professor Oak's do", () => {
  const sides = (rows: string[]) => rows.slice(0, 38).map((row) => row.slice(0, 10) + row.slice(-10)).join('')
  for (const wall of ['stripes', 'dots', 'balls']) expect(sides(roomRows(wall, 'light'))).toMatch(/P/)
  for (const wall of ['blue', 'cream']) expect(sides(roomRows(wall, 'light'))).toMatch(/^v+$/)
  expect(sides(ROOM)).toMatch(/^v+$/)
})

// 0.95.1: the room comes alive
const SCENE = { frame: 0, sky: 'day', rain: false, trophies: TROPHIES, trainer: { look: DEFAULT_LOOK, at: 'tv' }, mon: { name: 'pikachu', variant: 'default', at: 'rug', asleep: false }, mom: false }
const FIRE = { charmander: CAUGHT, vulpix: CAUGHT, growlithe: CAUGHT, ponyta: CAUGHT, magmar: CAUGHT, flareon: CAUGHT }

test("the picture: the Pokédex's books, the garden's bush, the day's show, the bedding, the day's happening, and the season in the window", () => {
  const decor = { ...roomShows(roomDecor(FACTS), { favorite: null }), plant: true }
  const back = (more: Record<string, any>) => roomPicture({ ...SCENE, decor, ...more }).back
  const front = (more: Record<string, any>) => roomPicture({ ...SCENE, decor, ...more }).front
  const plain = back({})
  expect(back({ books: [0xf08030, 0x6890f0] })).not.toBe(plain)
  expect(new Set([0, 1, 2, 3, 4].map((stage) => back({ bush: { stage, berry: null } }))).size).toBe(5)
  expect(back({ bush: { stage: 4, berry: 0x4a63d8 } })).not.toBe(back({ bush: { stage: 4, berry: null } }))
  expect(back({ tv: 'snorlax' })).not.toBe(back({ tv: 'magikarp' }))
  // In the evening the TV is on; while you sleep it is off, whatever the show
  expect(roomPicture({ ...SCENE, decor, sky: 'night', tv: 'snorlax' }).back).not.toBe(roomPicture({ ...SCENE, decor, sky: 'night', tv: 'magikarp' }).back)
  expect(roomPicture({ ...SCENE, decor, sky: 'night', asleep: true, tv: 'snorlax' }).back).toBe(roomPicture({ ...SCENE, decor, sky: 'night', asleep: true, tv: 'magikarp' }).back)
  expect(front({ decor: { ...decor, bedding: 'Fire' } })).not.toBe(front({ decor: { ...decor, bedding: 'red' } }))
  for (const event of [...Object.keys(EVENT_PROPS), 'New Year', "Programmers' Day"]) expect(back({ event })).not.toBe(plain)
  // April Fools' hangs the posters upside down
  const posters = { decor: { ...decor, posters: ['league'] } }
  expect(back({ ...posters, event: 'April Fools' })).not.toBe(back(posters))
  for (const season of ['winter', 'spring', 'autumn']) expect(front({ season })).not.toBe(front({ season: 'summer' }))
  // Rain hides the season's specks
  expect(front({ season: 'winter', rain: true })).toBe(front({ season: 'summer', rain: true }))
  // Mom's snack and the party resting are in front
  expect(front({ snack: true })).not.toBe(front({}))
  expect(front({ resting: [{ name: 'charmander', variant: 'default' }] })).not.toBe(front({}))
})

test('the things of the new room take clicks: the bookcase, the party resting, and the happening', () => {
  const decor = roomShows(roomDecor(FACTS), { favorite: null })
  const things = (more: Record<string, any>) => roomSpots({ ...SCENE, decor, ...more }).map((spot) => spot.thing)
  expect(things({})).toContain('dexshelf')
  expect(things({})).not.toContain('rest')
  expect(things({ resting: [{ name: 'charmander', variant: 'default' }, { name: 'squirtle', variant: 'default' }] }).filter((thing) => thing === 'rest')).toHaveLength(2)
  expect(things({ event: 'Halloween' }).filter((thing) => thing === 'event')).toHaveLength(2)
  expect(things({ event: 'New Year' })).not.toContain('event')
})

test("bedding in a type's colors comes with half its kinds caught, set up by hand, red till then", () => {
  const none = roomDecor(FACTS)
  expect(beddings(none)).toEqual([['red', 'Red bedding']])
  const fire = roomDecor({ ...FACTS, dex: FIRE })
  expect(fire.filter(isEarned).map((one) => one.key)).toContain('bedding-fire')
  expect(beddings(fire).map(([type]) => type)).toEqual(['red', 'Fire'])
  expect(roomShows(fire, { favorite: null }).bedding).toBe('red')
  expect(roomShows(fire, { favorite: null, setup: { bedding: 'Fire' } }).bedding).toBe('Fire')
  // One not earned is no choice
  expect(roomShows(fire, { favorite: null, setup: { bedding: 'Water' } }).bedding).toBe('red')
  expect(roomSetupOf({ bedding: 'Fire' })).toEqual({ bedding: 'Fire' })
  expect(roomNewsOf('room:bedding-fire').says).toMatch(/^Half of all Fire kinds caught! I sewed you bedding in their colors\./)
})

test('past three things new at once, Mom tells them together', () => {
  const four = ['plush-pikachu', 'bedding-fire', 'bedding-water', 'rug-ball']
  expect(roomNewsFor(four, [])).toEqual(['room:many:' + four.join(',')])
  expect(roomNewsFor(four.slice(0, 3), [])).toHaveLength(3)
  expect(roomNewsOf('room:many:' + four.join(','))?.says).toMatch(/^So much has come to your room! Pikachu plush, Poké Ball rug, and 2 new beddings\./)
})

test("once a day Mom brings cookies up: a plate on the desk, your mon by it, and the snack due once eaten", () => {
  const shows = roomShows(roomDecor(FACTS), { favorite: null })
  const data = { decor: [], shows, trophies: TROPHIES, work: [], tv: 'tv', snackDay: null }
  return withS({ openTabs: new Set(['room']), desktopOn: true, choosing: false, cozy: false, roomFrames: 0, tick: 1000 * ROOM_FRAME_TICKS, nowMs: NOON, roomDrawnAt: 0, roomAskedAt: null, roomHeld: { key: '', data }, roomSent: null, roomStep: 0, roomMom: null, roomSnack: null, roomSnackDue: false }, () => {
    stepRoomTab(() => 0)
    expect(S.roomMom.line).toBe('I baked cookies. Here, for you and {name}!')
    expect(S.roomSnack).not.toBeNull()
    for (let i = 0; i < 12; i++) {
      S.tick += ROOM_FRAME_TICKS
      S.roomDrawnAt = S.tick
      stepRoomTab(() => 0.99)
    }
    expect(S.roomSnack).toBeNull()
    expect(S.roomSnackDue).toBe(true)
    // Had today, Mom says another word
    Object.assign(S, { roomMom: null, roomSnackDue: false, roomHeld: { key: '', data: { ...data, snackDay: '2026-12-01' } } })
    S.tick += ROOM_FRAME_TICKS
    S.roomDrawnAt = S.tick
    stepRoomTab(() => 0)
    expect(S.roomMom.line).not.toBe('I baked cookies. Here, for you and {name}!')
    expect(S.roomSnack).toBeNull()
  })
})

test('a click on your mon pets it, on the TV turns to another show, on the bookcase or the bush tells of them', async ($, on) => {
  const garden = { plots: [{ berry: 'oran', water: 200 }, { berry: null, water: 0 }, { berry: null, water: 0 }] }
  const { saved, clock } = await startedWith($, on, { trainerLevel: 9, showAll: false, mode: 'trainer', garden, dex: { pikachu: CAUGHT, rattata: CAUGHT, pidgey: CAUGHT, caterpie: CAUGHT, weedle: CAUGHT } }, {}, { now: NOON })
  const tab = await mount($, 'room', 'Your room', 80)
  await tab.resize({ columns: 80, rows: 24, in: 'room-spots' })
  // A click on a cell of the spot no spot before it covers, as your mon may stand in front of it
  const inside = (spot, x: number, y: number) => (x + 0.5) / 80 >= spot.left && (x + 0.5) / 80 <= spot.right && (y + 0.5) / 24 >= spot.top && (y + 0.5) / 24 <= spot.bottom
  // Your mon walks about the room a minute at a time, so one it covers whole waits for the next
  const click = async (press: string) => {
    for (let minute = 0; minute < 10; minute++) {
      const now = (await clientIn(tab, 'room-spots')).props.spots
      const at = now.findIndex((one) => one.press === press)
      const cells = Array.from({ length: 80 * 24 }, (_, i) => [i % 80, Math.floor(i / 80)])
      const free = cells.find(([cx, cy]) => inside(now[at], cx, cy) && !now.slice(0, at).some((one) => inside(one, cx, cy)))
      if (free) {
        for (const type of ['down', 'up']) await tab.pointer({ type, x: free[0], y: free[1], button: 'left', in: 'room-spots' })
        await clock.advance(100)
        return
      }
      await clock.advance(60 * 1000)
    }
    throw new Error('no free cell of ' + press)
  }
  const pets = Number(saved.pets ?? 0)
  await click('room-thing:mon')
  expect(Number(saved.pets ?? 0)).toBe(pets + 1)
  expect(textOf(await tab.drawn())).toContain('🐾 ')
  // The show's line, the one over the word of the channel
  const show = (text: string) => {
    const lines = text.split('\n')
    return lines[lines.findIndex((line) => line.includes('A click on the TV turns to another channel.')) - 1]
  }
  await click('room-thing:tv')
  const first = show(textOf(await tab.drawn()))
  expect(first).toMatch(/[.!]$/)
  await click('room-thing:tv')
  const second = show(textOf(await tab.drawn()))
  expect(second).toMatch(/[.!]$/)
  expect(second).not.toBe(first)
  await click('room-thing:dexshelf')
  expect(textOf(await tab.drawn())).toContain('Your Pokédex: 5 of 151 kinds caught.')
  expect(textOf(await tab.drawn())).toContain('the next at 8.')
  await click('room-thing:plant')
  expect(textOf(await tab.drawn())).toContain('A bush, as in your garden.')
})

test("a pet from the room leaves a dozing mon asleep, as the scene's does; another click there wakes it", () => {
  expect(pressWakes('room-thing:mon')).toBe(false)
  expect(pressWakes('room-thing:tv')).toBe(true)
})

test("Mom's cookies feed your mon a little once a day of all sessions, told in a toast", async () => {
  const store = new Map<string, unknown>([['roomSnack', '2026-11-30']])
  const toasts: string[] = []
  const fake = { store: { get: async (key: string) => store.get(key), set: async (key: string, value: unknown) => void store.set(key, value) }, session: { id: async () => 'me' }, ui: { toast: (text: string) => toasts.push(text) }, clock: { after: () => {} } }
  const was = { owed: S.owed, mon: S.mon, nowMs: S.nowMs, roomSnackDue: S.roomSnackDue }
  Object.assign(S, { owed: [], mon: 'pikachu', nowMs: NOON, roomSnackDue: true })
  await eatRoomSnack(fake)
  expect(S.roomSnackDue).toBe(false)
  expect(store.get('roomSnack')).toBe('2026-12-01')
  expect(S.owed).toEqual([{ name: 'pikachu', food: 8 }])
  expect(toasts.some((line) => line.includes("Pikachu ate Mom's cookies."))).toBe(true)
  // Had today, none again
  await eatRoomSnack(fake)
  expect(S.owed).toHaveLength(1)
  Object.assign(S, was)
})

test('the bed tells the beddings earned in a line and the two nearest, the rest left out', async ($, on) => {
  const { clock } = await startedWith($, on, { trainerLevel: 9, showAll: false, mode: 'trainer', dex: FIRE }, {}, { now: NOON })
  const tab = await mount($, 'room', 'Your room', 80)
  await tab.resize({ columns: 80, rows: 24, in: 'room-spots' })
  const spots = (await clientIn(tab, 'room-spots')).props.spots
  const at = spots.findIndex((one) => one.press === 'room-thing:bed')
  const inside = (spot, x: number, y: number) => (x + 0.5) / 80 >= spot.left && (x + 0.5) / 80 <= spot.right && (y + 0.5) / 24 >= spot.top && (y + 0.5) / 24 <= spot.bottom
  const cells = Array.from({ length: 80 * 24 }, (_, i) => [i % 80, Math.floor(i / 80)])
  const [x, y] = cells.find(([cx, cy]) => inside(spots[at], cx, cy) && !spots.slice(0, at).some((one) => inside(one, cx, cy)))
  for (const type of ['down', 'up']) await tab.pointer({ type, x, y, button: 'left', in: 'room-spots' })
  await clock.advance(100)
  const bed = textOf(await tab.drawn()).split('\n')
  expect(bed).toContain('✓ Fire bedding')
  expect(bed.filter((line) => line.includes(' bedding · Catch half')).length).toBe(2)
})

test('a full bookcase says so', async ($, on) => {
  const all = Object.fromEntries(DEX.slice(0, 148).map((key) => [key, CAUGHT]))
  const { clock } = await startedWith($, on, { trainerLevel: 9, showAll: false, mode: 'trainer', dex: all }, {}, { now: NOON })
  const tab = await mount($, 'room', 'Your room', 80)
  await tab.resize({ columns: 80, rows: 24, in: 'room-spots' })
  const inside = (spot, x: number, y: number) => (x + 0.5) / 80 >= spot.left && (x + 0.5) / 80 <= spot.right && (y + 0.5) / 24 >= spot.top && (y + 0.5) / 24 <= spot.bottom
  const click = async (press: string) => {
    const now = (await clientIn(tab, 'room-spots')).props.spots
    const at = now.findIndex((one) => one.press === press)
    const cells = Array.from({ length: 80 * 24 }, (_, i) => [i % 80, Math.floor(i / 80)])
    const [x, y] = cells.find(([cx, cy]) => inside(now[at], cx, cy) && !now.slice(0, at).some((one) => inside(one, cx, cy)))
    for (const type of ['down', 'up']) await tab.pointer({ type, x, y, button: 'left', in: 'room-spots' })
    await clock.advance(100)
  }
  await click('room-thing:dexshelf')
  expect(textOf(await tab.drawn())).toContain('Your bookcase is full: no more books to come.')
})

// 0.95.2: your journey's things, the Egg, a friend's partner, the window alive, curtains, and quiet
test("the picture: your journey's things, the rod by its tier, the Egg shaking once ready, a friend's partner, the sign, and the curtains", () => {
  const decor = roomShows(roomDecor(FACTS), { favorite: null })
  const back = (more: Record<string, any>) => roomPicture({ ...SCENE, decor, ...more }).back
  const front = (more: Record<string, any>) => roomPicture({ ...SCENE, decor, ...more }).front
  expect(back({ items: ['rod', 'bicycle', 'master'] })).not.toBe(back({ items: ['rod'] }))
  expect(back({ items: ['rod'], rod: 'Super Rod' })).not.toBe(back({ items: ['rod'], rod: 'Old Rod' }))
  expect(front({ egg: { ready: false } })).not.toBe(front({}))
  // Ready, it shakes from frame to frame; not yet, it lies still
  expect(front({ egg: { ready: true }, frame: 0 })).not.toBe(front({ egg: { ready: true }, frame: 3 }))
  expect(front({ egg: { ready: false }, frame: 0, mon: null })).toBe(front({ egg: { ready: false }, frame: 1, mon: null }))
  expect(front({ guest: { name: 'eevee', variant: 'default' } })).not.toBe(front({}))
  expect(back({ quiet: true })).not.toBe(back({}))
  expect(back({ curtains: true })).not.toBe(back({}))
})

test("the window alive: rain and snow falling frame by frame, gone behind the curtains, which dim the room; the low sun's rays at dawn and dusk", () => {
  const decor = roomShows(roomDecor(FACTS), { favorite: null })
  const scene = { ...SCENE, decor, mon: null }
  const front = (more: Record<string, any>) => roomPicture({ ...scene, ...more }).front
  // A step of the weather every third frame, on the frames the room is drawn anew anyway
  expect(front({ rain: true, frame: 0 })).toBe(front({ rain: true, frame: 1 }))
  expect(front({ rain: true, frame: 0 })).not.toBe(front({ rain: true, frame: 3 }))
  // Two steps on, the sideways sway is back where it was, so only the fall tells them apart
  expect(front({ season: 'winter', frame: 0 })).not.toBe(front({ season: 'winter', frame: 6 }))
  expect(front({ season: 'winter', frame: 0 })).toBe(front({ season: 'winter', frame: 2 }))
  expect(front({ rain: true, curtains: true })).toBe(front({ curtains: true }))
  expect(front({ season: 'winter', curtains: true })).toBe(front({ curtains: true }))
  const light = (more: Record<string, any>) => roomPicture({ ...scene, ...more }).light
  expect(light({})).toBeNull()
  expect(light({ curtains: true })).toContain('opacity="0.22"')
  expect(light({ sky: 'dusk' })).toContain('<polygon')
  expect(light({ sky: 'dawn' })).toContain('<polygon')
  expect(light({ sky: 'dusk', rain: true })).not.toContain('<polygon')
  expect(light({ sky: 'dusk', curtains: true })).not.toContain('<polygon')
  expect(light({ sky: 'night' })).not.toContain('<polygon')
})

test('the boxes Mom keeps sit wrapped by the bed till the Bag opens, a click on them telling how many', async () => {
  const { $, store } = fakeSession()
  await withS({ ...ROOM_S, trainerLevel: 3, showAll: false }, async () => {
    store.set('heldBoxes', [{}, { note: 'Misty: Hi!' }])
    const data = await roomData($)
    const scene = roomScene(data)
    expect(scene.present).toBe(true)
    expect(roomPicture(scene).back).not.toBe(roomPicture({ ...scene, present: false }).back)
    expect(touchSpots(scene).map((spot) => spot.press)).toContain('room-thing:present')
    expect(detailLines(data, 'present')).toEqual(["2 Mystery boxes your friends sent you. Mom keeps them safe till Trainer Lv. 5, when your Bag comes to hold what's inside."])
    expect(roomText(data)).toContain('🎁 Mom keeps 2 Mystery boxes from friends for you.')
    store.set('heldBoxes', [{}])
    expect(detailLines(await roomData($), 'present')).toEqual(["A Mystery box a friend sent you. Mom keeps it safe till Trainer Lv. 5, when your Bag comes to hold what's inside."])
    store.set('heldBoxes', [])
    const none = await roomData($)
    expect(roomScene(none).present).toBe(false)
    expect(detailLines(none, 'present')).toEqual([])
    expect(roomText(none)).not.toContain('🎁')
  })
})

test('a box another session leaves with Mom, or she hands over, draws the Friends and Room tabs again', async () => {
  const { $, store } = fakeSession()
  await withS({ ...ROOM_S, trainerLevel: 3, showAll: false, openTabs: new Set(['room', 'friends']), tabsDirty: new Set(), tabDraws: new Map() }, async () => {
    await refreshTabs($)
    S.tabsDirty.clear()
    store.set('heldBoxes', [{}])
    await refreshTabs($)
    expect(S.tabsDirty.has('room')).toBe(true)
    expect(S.tabsDirty.has('friends')).toBe(true)
    S.tabsDirty.clear()
    store.set('heldBoxes', [])
    await refreshTabs($)
    expect(S.tabsDirty.has('room')).toBe(true)
    expect(S.tabsDirty.has('friends')).toBe(true)
  })
})

test("the box Mom keeps stands clear of the bed and of every happening's things on the floor, a pixel between at least", () => {
  const decor = roomShows(roomDecor(FACTS), { favorite: null })
  const meets = ([ax, ay, aw, ah]: number[], [bx, by, bw, bh]: number[]) => ax < bx + bw && bx < ax + aw && ay < by + bh && by < ay + ah
  const around = ([x, y, w, h]: number[]) => [x - 1, y - 1, w + 2, h + 2]
  for (const event of Object.keys(EVENT_PROPS)) {
    const spots = roomSpots({ ...SCENE, decor, event, present: true })
    const present = spots.find((spot) => spot.thing === 'present').box
    expect(present[0] + present[2]).toBeLessThanOrEqual(ROOM_SIZE[0])
    for (const spot of spots.filter((one) => one.thing === 'event' || one.thing === 'bed')) expect(meets(around(present), spot.box)).toBe(false)
  }
})

test("the new things take clicks: your journey's things, the Egg, a friend's partner, and the door", () => {
  const decor = roomShows(roomDecor(FACTS), { favorite: null })
  const things = (more: Record<string, any>) => roomSpots({ ...SCENE, decor, ...more }).map((spot) => spot.thing)
  expect(things({})).toContain('door')
  expect(things({})).not.toContain('egg')
  expect(things({ items: ['rod', 'bicycle'] }).filter((thing) => thing === 'keyitems')).toHaveLength(2)
  expect(things({ egg: { ready: false } })).toContain('egg')
  expect(things({ guest: { name: 'eevee', variant: 'default' } })).toContain('guest')
})

test('do not disturb keeps Mom away, and your mon on the rug', () => {
  const shows = roomShows(roomDecor(FACTS), { favorite: null })
  const data = { decor: [], shows, trophies: TROPHIES, work: [], tv: 'tv', snackDay: null, quiet: true }
  return withS({ openTabs: new Set(['room']), desktopOn: true, choosing: false, cozy: false, roomFrames: 0, tick: 1000 * ROOM_FRAME_TICKS, nowMs: NOON, roomDrawnAt: 0, roomAskedAt: null, roomHeld: { key: '', data }, roomSent: null, roomStep: 0, roomMom: null, roomSnack: null, roomSnackDue: false }, () => {
    stepRoomTab(() => 0)
    expect(S.roomMom).toBeNull()
    expect(S.roomSnack).toBeNull()
    for (let minute = 0; minute < 6; minute++) {
      S.tick += 30 * ROOM_FRAME_TICKS
      expect(roomScene({ ...data, books: [], bush: null }).mon.at).toBe('rug')
    }
  })
})

test('a click on the window draws the curtains and opens them, on the door hangs the sign and takes it down, saved for every session', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { trainerLevel: 3, showAll: false, mode: 'trainer' }, {}, { now: NOON })
  const tab = await mount($, 'room', 'Your room', 80)
  await tab.resize({ columns: 80, rows: 24, in: 'room-spots' })
  const inside = (spot, x: number, y: number) => (x + 0.5) / 80 >= spot.left && (x + 0.5) / 80 <= spot.right && (y + 0.5) / 24 >= spot.top && (y + 0.5) / 24 <= spot.bottom
  const click = async (press: string) => {
    const now = (await clientIn(tab, 'room-spots')).props.spots
    const at = now.findIndex((one) => one.press === press)
    const cells = Array.from({ length: 80 * 24 }, (_, i) => [i % 80, Math.floor(i / 80)])
    const [x, y] = cells.find(([cx, cy]) => inside(now[at], cx, cy) && !now.slice(0, at).some((one) => inside(one, cx, cy)))
    for (const type of ['down', 'up']) await tab.pointer({ type, x, y, button: 'left', in: 'room-spots' })
    await clock.advance(100)
  }
  await click('room-thing:window')
  expect(saved.roomCurtains).toBe(true)
  expect(textOf(await tab.drawn())).toContain('The curtains are drawn. A click opens them.')
  await click('room-thing:window')
  expect(saved.roomCurtains).toBe(false)
  await click('room-thing:door')
  expect(saved.roomQuiet).toBe(true)
  expect(textOf(await tab.drawn())).toContain('Do not disturb: Mom and visitors stay away')
  await click('room-thing:door')
  expect(saved.roomQuiet).toBe(false)
})

test("the room's 📷 saves it as a page, its light too", async () => {
  const files = new Map<string, string>()
  const fake: any = {
    clock: { now: async () => NOON },
    env: { get: async (name: string) => (name === 'USERPROFILE' ? 'C:/home' : undefined) },
    fs: { exists: async () => true, mkdir: async () => {}, write: async (path: string, text: string) => void files.set(path, text) },
    process: { run: async () => ({ exitCode: 0 }), spawn: async () => ({ exitCode: 0 }) },
    platform: { os: async () => 'windows' },
  }
  const was = S.roomSent
  S.roomSent = null
  expect((await roomPhoto(fake)).text).toBe('Open your room first.')
  S.roomSent = { back: '<svg>back</svg>', front: '<svg>front</svg>', light: '<svg>light</svg>' }
  await roomPhoto(fake)
  const [page] = [...files.values()]
  expect(page).toContain('<svg>back</svg>')
  expect(page).toContain('<svg>front</svg>')
  expect(page).toContain('<svg>light</svg>')
  expect(page).toContain('🏠 Your room · ')
  S.roomSent = was
})

test("the room's 📷 stands in the tab's bottom corner, as the Ranch's, its words over it while the pointer is", async ($, on) => {
  await startedWith($, on, { trainerLevel: 3, showAll: false, mode: 'trainer' }, {}, { now: NOON })
  const tab = await mount($, 'room', 'Your room', 80)
  const tree = JSON.stringify(await tab.drawn())
  expect(tree).toContain('"room-photo"')
  // Last of the tab, under setting it up
  expect(tree.lastIndexOf('room-photo')).toBeGreaterThan(tree.lastIndexOf('room-setup-fold'))
  const was = S.roomTip
  pointAtRoomTip('photo', true)
  expect(S.roomTip).toBe('photo')
  pointAtRoomTip('photo', false)
  expect(S.roomTip).toBeNull()
  S.roomTip = was
})

test("behind drawn curtains the window's sparks and the sill's gems are gone, the gems' clicks too; the bicycle takes clicks on itself alone", () => {
  const decor = roomShows(roomDecor(FACTS), { favorite: null })
  const legends = { ...TROPHIES, legends: [true, true, false, false, false] }
  const back = (more: Record<string, any>) => roomPicture({ ...SCENE, decor, ...more }).back
  expect(back({ event: 'New Year', curtains: true })).toBe(back({ curtains: true }))
  expect(back({ event: "Programmers' Day", curtains: true })).toBe(back({ curtains: true }))
  expect(back({ trophies: legends, curtains: true })).toBe(back({ curtains: true }))
  expect(back({ trophies: legends })).not.toBe(back({}))
  const things = (more: Record<string, any>) => roomSpots({ ...SCENE, decor, ...more }).map((spot) => spot.thing)
  expect(things({ trophies: legends })).toContain('legends')
  expect(things({ trophies: legends, curtains: true })).not.toContain('legends')
  const bike = roomSpots({ ...SCENE, decor, items: ['bicycle'] }).find((spot) => spot.thing === 'keyitems')
  const [x, y, w, h] = bike.box
  // The bed's corner, left of the bike's wheels, is the bed's
  expect(x <= 145 && x + w > 145 && y <= 55 && y + h > 55).toBe(false)
})

test('hanging the sign sends Mom back down at once, her snack with her, uneaten', () => {
  const shows = roomShows(roomDecor(FACTS), { favorite: null })
  const data = { decor: [], shows, trophies: TROPHIES, work: [], tv: 'tv', snackDay: null, quiet: true }
  return withS({ openTabs: new Set(['room']), desktopOn: true, choosing: false, cozy: false, roomFrames: 0, tick: 1000 * ROOM_FRAME_TICKS, nowMs: NOON, roomDrawnAt: 0, roomAskedAt: null, roomHeld: { key: '', data }, roomSent: null, roomStep: 3, roomMom: { until: 20, line: 'x' }, roomSnack: { until: 15 }, roomSnackDue: false }, () => {
    stepRoomTab(() => 0)
    expect(S.roomMom).toBeNull()
    expect(S.roomSnack).toBeNull()
    expect(S.roomSnackDue).toBe(false)
  })
})

test("the scene: a friend's partner visiting comes up, but not under the sign nor a buddy of yours; your journey's things as earned; the Egg's words", () => {
  const shows = roomShows(roomDecor(FACTS), { favorite: null })
  const data = { decor: [], shows, trophies: TROPHIES, work: [], tv: 'tv', books: [], bush: null, curtains: false, quiet: false }
  const was = { visitor: S.visitor, gyms: S.gyms, egg: S.egg, nowMs: S.nowMs }
  Object.assign(S, { nowMs: NOON, visitor: { name: 'Ash', mon: 'eevee', variant: 'default' }, gyms: {} })
  expect(roomScene(data).guest).toEqual({ name: 'eevee', variant: 'default' })
  expect(roomScene({ ...data, quiet: true }).guest).toBeNull()
  S.visitor = { name: 'Ash', mon: 'eevee', variant: 'default', buddy: true }
  expect(roomScene(data).guest).toBeNull()
  expect(roomScene(data).items[0]).toBe('rod')
  expect(detailLines(data, 'keyitems')[0]).toBe('· Old Rod')
  S.gyms = { brock: {}, misty: {}, surge: {} }
  expect(detailLines(data, 'keyitems')[0]).toBe('· Good Rod, with the third badge')
  S.egg = { mon: 'pidgey', steps: 30, total: 100 }
  expect(detailLines(data, 'egg')).toEqual(['30% of the way to hatching.'])
  expect(roomScene(data).egg).toEqual({ ready: false })
  S.egg = { mon: 'pidgey', steps: 100, total: 100 }
  expect(detailLines(data, 'egg')).toEqual(['Ready to hatch!'])
  expect(roomScene(data).egg).toEqual({ ready: true })
  Object.assign(S, was)
})

// S as a test found it, put back once it's done, so no test leans on what another left
async function withS(fields: Record<string, unknown>, body: () => unknown) {
  const was = Object.fromEntries(Object.keys(fields).map((key) => [key, (S as Record<string, unknown>)[key]]))
  Object.assign(S, fields)
  try {
    return await body()
  } finally {
    Object.assign(S, was)
  }
}
// A save in a Map, with the clock, toasts, and the pane's opening counted
function fakeSession() {
  const store = new Map<string, unknown>()
  const toasts: string[] = []
  const opened: unknown[] = []
  const $: any = {
    store: { get: async (key: string) => store.get(key), set: async (key: string, value: unknown) => void store.set(key, value), delete: async (key: string) => void store.delete(key) },
    session: { id: async () => 'me', surfaces: async () => ['desktop'] },
    clock: { now: async () => NOON, after: () => {} },
    ui: { toast: (text: string) => toasts.push(text), open: async (options: unknown) => (opened.push(options), { isPlaced: true }), invalidate: () => {}, close: async () => {}, panes: async () => [...S.openTabs].map((id) => ({ id })) },
  }
  return { $, store, toasts, opened }
}
const ROOM_S = { cozy: false, desktopOn: true, showAll: true, trainerLevel: 9, nowMs: NOON, tick: 1000, call: null, phoneOpen: false, roomDetail: null, roomTapped: true, calls: null }

test("a click on Mom on the band calls her in a toast, the pane left closed; with the pane on, it's brought to the front for her call", async () => {
  await withS({ ...ROOM_S, paneOn: false, paneShown: false }, async () => {
    const { $, toasts, opened } = fakeSession()
    await pressRoom($, 'room-go:call-mom')
    expect(opened).toEqual([])
    expect(S.call).toBeNull()
    expect(toasts.some((line) => line.startsWith('📞 '))).toBe(true)
  })
  await withS({ ...ROOM_S, paneOn: true, paneShown: true }, async () => {
    const { $, opened } = fakeSession()
    await pressRoom($, 'room-go:call-mom')
    expect(opened).toHaveLength(1)
    expect(S.call).not.toBeNull()
  })
})

test('a click on Mom while a call rings or is on the line leaves that call as it is', async () => {
  const ringing = { who: 'mom', ring: { birthday: true }, says: 'Happy birthday!' }
  await withS({ ...ROOM_S, paneOn: true, paneShown: true, call: ringing }, async () => {
    const { $, toasts, opened } = fakeSession()
    await pressRoom($, 'room-go:call-mom')
    expect(S.call).toBe(ringing)
    expect(opened).toHaveLength(1)
    expect(toasts.at(-1)).toBe('Mom is calling you right now: answer with the 📞 first.')
  })
  const talking = { who: 'oak', ring: null, says: 'Hello!' }
  await withS({ ...ROOM_S, paneOn: true, paneShown: true, call: talking }, async () => {
    const { $, toasts, opened } = fakeSession()
    await pressRoom($, 'room-go:call-mom')
    expect(S.call).toBe(talking)
    expect(opened).toHaveLength(1)
    expect(toasts).toEqual([])
  })
})

test("your own team's visit to the scene isn't a friend's partner in your room; a guest's or the party's section goes once they do", async () => {
  const shows = roomShows(roomDecor(FACTS), { favorite: null })
  const data = { decor: [], shows, trophies: TROPHIES, work: [], tv: 'tv', books: [], bush: null, curtains: false, quiet: false }
  await withS({ nowMs: NOON, gyms: {}, egg: null, visitor: { mon: 'bulbasaur', variant: 'default', team: true } }, () => {
    expect(roomScene(data).guest).toBeNull()
    expect(detailLines(data, 'guest')).toEqual([])
    S.visitor = { name: 'Ash', mon: 'eevee', variant: 'default' }
    expect(detailLines(data, 'guest')).toEqual(["Ash's Eevee came to say hi!"])
    S.visitor = null
    expect(detailLines(data, 'guest')).toEqual([])
    expect(detailLines(data, 'egg')).toEqual([])
  })
  // The party all out, none rests
  await withS({ partyPicks: [], crew: [] }, () => expect(detailLines(data, 'rest')).toEqual([]))
})

test('your mon, your party resting, and a guest lie one over another by depth, the nearest taking the click', () => {
  const decor = roomShows(roomDecor(FACTS), { favorite: null })
  const order = (more: Record<string, any>) => roomSpots({ ...SCENE, decor, ...more }).map((spot) => spot.thing).filter((thing) => ['mon', 'rest', 'guest'].includes(thing))
  const guest = { name: 'eevee', variant: 'default' }
  // By the TV your mon stands nearer than the guest; on the rug, behind it
  expect(order({ guest, mon: { ...SCENE.mon, at: 'watch' } })).toEqual(['mon', 'guest'])
  expect(order({ guest, mon: { ...SCENE.mon, at: 'rug' } })).toEqual(['guest', 'mon'])
  // While you sleep your party rests on the rug, before your mon asleep on the bed
  const resting = [{ name: 'charmander', variant: 'default' }]
  expect(order({ resting, asleep: true, mon: { ...SCENE.mon, at: 'bed', asleep: true } })).toEqual(['rest', 'mon'])
})

test("your party sleeps on the rug at night whether or not you've made your look", () => {
  const decor = roomShows(roomDecor(FACTS), { favorite: null })
  const resting = [{ name: 'charmander', variant: 'default' }]
  const restBox = (more: Record<string, any>) => roomSpots({ ...SCENE, decor, resting, ...more }).find((spot) => spot.thing === 'rest').box
  expect(restBox({ trainer: null, asleep: true })).toEqual(restBox({ asleep: true, trainer: { look: DEFAULT_LOOK, at: 'bed' } }))
  expect(restBox({ trainer: null, asleep: true })).not.toEqual(restBox({ trainer: null, asleep: false }))
})

test("the desk's things stand apart: the Egg under it, the birthday's cake and the pączki clear of the night lamp; the gems clear of the TV; the bookcase's things on it", () => {
  const decor = roomShows(roomDecor(FACTS), { favorite: null })
  const meets = ([ax, ay, aw, ah]: number[], [bx, by, bw, bh]: number[]) => ax < bx + bw && bx < ax + aw && ay < by + bh && by < ay + ah
  const LAMP_BOX = [108, 40, 8, 6]
  for (const event of ['Birthday', 'Fat Thursday']) {
    const spots = roomSpots({ ...SCENE, decor, event, egg: { ready: false } })
    const egg = spots.find((spot) => spot.thing === 'egg').box
    const prop = spots.find((spot) => spot.thing === 'event').box
    expect(meets(egg, prop)).toBe(false)
    expect(meets(egg, LAMP_BOX)).toBe(false)
    expect(meets(prop, LAMP_BOX)).toBe(false)
  }
  const spots = roomSpots({ ...SCENE, decor, trophies: { ...TROPHIES, legends: [true, true, true, true, true] }, items: ['rod', 'scope', 'radar', 'master', 'oval'] })
  const box = (thing: string) => spots.find((spot) => spot.thing === thing).box
  expect(box('legends')[1] + box('legends')[3]).toBeLessThanOrEqual(box('tv')[1])
  const shelfTop = box('dexshelf')[1]
  const onShelf = spots.filter((spot) => spot.thing === 'keyitems' && spot.box[0] < 45)
  expect(onShelf).toHaveLength(4)
  for (const item of onShelf) expect(item.box[1] + item.box[3]).toBe(shelfTop)
})

test('in Polish the walls are named as walls, and a leader by who leads', async () => {
  await withS({ language: 'pl', look: null }, () => {
    expect(roomLooks(roomDecor(FACTS), 'wall').map(([, words]) => words)).toEqual(['Błękit', 'Mięta', 'Brzoskwinia', 'Lila', 'Krem'])
    expect(t('Mint')).toBe('Miętowy')
    expect(t('Leader {leader}', { leader: 'Misty' })).toBe('Liderka Misty')
    expect(t('Leader {leader}', { leader: 'Brock' })).toBe('Lider Brock')
  })
})

test("Mom's bedding and looks say where to pick them on the desktop, and not in a terminal, which has no Set up", async () => {
  await withS({ desktopOn: true }, () => {
    expect(roomNewsOf('room:bedding-fire').says).toBe('Half of all Fire kinds caught! I sewed you bedding in their colors. Pick it in Set up your room.')
    expect(roomNewsOf('room:looks:wall-dots,floor-tatami').says).toBe("You've told me so much about your journey that your room has new looks: Starry wallpaper and Tatami. Pick them in Set up your room!")
    // A plush is put up by itself
    expect(roomNewsOf('room:plush-pikachu').says).not.toContain('Set up')
  })
  await withS({ desktopOn: false, terminalOn: true }, () => {
    expect(roomNewsOf('room:bedding-fire').says).toBe('Half of all Fire kinds caught! I sewed you bedding in their colors.')
    expect(roomNewsOf('room:looks:wall-dots').says).not.toContain('Set up')
  })
})

test("in Cozy mode, which sets the Party aside, Professor Oak's word of the first subagent leaves the Party out", async () => {
  await withS({ cozy: false, showAll: true }, () => {
    expect(loreOf('party-ball').show).toEqual({ key: 'open-party', label: '👥 Open the Party' })
    expect(loreOf('party-ball').says).toContain('The Party tab picks who comes.')
    S.cozy = true
    expect(loreOf('party-ball').show).toBeNull()
    expect(loreOf('party-ball').says).not.toContain('Party')
    expect(loreOf('party-ball').says).toContain('On a narrow pane it waits in its ball.')
  })
})

test("pointing at the room's 📷 draws it again without reading the save again", async () => {
  const data = { held: true }
  await withS({ roomTip: null, paneVersion: 1, tabDraws: new Map([['room', 5]]), roomFrames: 2, tabsDirty: new Set(), roomHeld: { key: '1 3', data } }, async () => {
    pointAtRoomTip('photo', true)
    expect(S.tabsDirty.has('room')).toBe(true)
    const unread: any = { store: { get: async () => { throw new Error('read') } }, clock: { now: async () => NOON } }
    expect(await roomDataHeld(unread)).toBe(data)
  })
})

test('the bush and the cup turn on and off in Set up your room, saved as such', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { trainerLevel: 20, mode: 'trainer', roomSetupOpen: true, tower: { best: 7 } }, {}, { now: NOON })
  const tab = await mount($, 'room', 'Your room', 80)
  await clock.advance(100)
  for (const [part, row] of [['plant', 'Berry bush'], ['cup', 'Battle Tower cup']]) {
    const keys = JSON.stringify(await clientIn(tab, 'room-set-' + row))
    expect(keys).toContain('"room-set:' + part + ':on"')
    expect(keys).toContain('"room-set:' + part + ':off"')
    await tab.press({ key: 'room-set:' + part + ':off', in: 'room-set-' + row })
    expect(saved.roomSetup[part]).toBe(false)
    await tab.press({ key: 'room-set:' + part + ':on', in: 'room-set-' + row })
    expect(saved.roomSetup[part]).toBe(true)
    await clock.advance(100)
  }
})

test("your party resting: two at most, none out for a subagent; Mom goes back down once her time at the door is up", async () => {
  const shows = roomShows(roomDecor(FACTS), { favorite: null })
  const data = { decor: [], shows, trophies: TROPHIES, work: [], tv: 'tv', books: [], bush: null, curtains: false, quiet: false, snackDay: '2026-12-01' }
  const box = { xp: 1000, food: { value: 90, at: 0 }, happiness: { value: 50, at: 0 } }
  const stats = { pikachu: box, charmander: box, squirtle: box, bulbasaur: box, eevee: box }
  await withS({ nowMs: NOON, mon: 'pikachu', stats, buddies: [], partyAgents: {}, partyPicks: ['charmander', 'squirtle', 'bulbasaur', 'eevee'], crew: [{ mon: 'squirtle' }] }, () => {
    expect(roomScene(data).resting.map((one) => one.name)).toEqual(['charmander', 'bulbasaur'])
  })
  await withS({ openTabs: new Set(['room']), desktopOn: true, choosing: false, cozy: false, nowMs: NOON, tick: 1000 * ROOM_FRAME_TICKS, roomDrawnAt: 0, roomAskedAt: null, roomHeld: { key: '', data }, roomSent: null, roomStep: 0, roomMom: { until: 2, line: 'x' }, roomSnack: null, roomSnackDue: false, roomFrames: 0 }, () => {
    stepRoomTab(() => 0.99)
    expect(S.roomMom).not.toBeNull()
    S.tick += ROOM_FRAME_TICKS
    stepRoomTab(() => 0.99)
    expect(S.roomMom).toBeNull()
  })
})

// A front layer as its pixels' colors, row by row, as stampsSvg drew it
function pixelsOf(svg: string) {
  const grid: (string | null)[] = new Array(ROOM_SIZE[0] * ROOM_SIZE[1]).fill(null)
  for (const [at, fill] of paintedOf(svg)) {
    const [x, y] = at.split(',').map(Number)
    grid[y * ROOM_SIZE[0] + x] = fill
  }
  return grid
}
// What adding top to the scene draws lies over what adding under draws, wherever both show, and a
// click there takes the thing named: how many such pixels there are
function liesOver(scene: Record<string, any>, top: Record<string, any>, under: Record<string, any>, thing: string) {
  const front = (more: Record<string, any>) => pixelsOf(roomPicture({ ...scene, ...more }).front)
  const [bare, alone, below, both] = [front({}), front(top), front(under), front({ ...top, ...under })]
  const spots = roomSpots({ ...scene, ...top, ...under })
  let shared = 0
  for (let i = 0; i < bare.length; i++) {
    if (alone[i] === bare[i] || below[i] === bare[i]) continue
    shared++
    expect(both[i]).toBe(alone[i])
    const [x, y] = [i % ROOM_SIZE[0], Math.floor(i / ROOM_SIZE[0])]
    expect(spots.find(({ box: [bx, by, bw, bh] }) => x >= bx && x < bx + bw && y >= by && y < by + bh)?.thing).toBe(thing)
  }
  return shared
}

test('who is in the room lies over what is behind them and takes its clicks: your mon over the Egg and over you, the nearest mon over the farther', () => {
  const decor = roomShows(roomDecor(FACTS), { favorite: null })
  const base = { ...SCENE, decor, mon: null, trainer: null }
  // Your mon at Mom's snack, in front of the Egg under the desk
  expect(liesOver(base, { mon: { ...SCENE.mon, name: 'charizard', at: 'snack' } }, { egg: { ready: false } }, 'mon')).toBeGreaterThan(0)
  // By the TV, in front of you
  expect(liesOver(base, { mon: { ...SCENE.mon, name: 'arcanine', at: 'watch' } }, { trainer: { look: DEFAULT_LOOK, at: 'tv' } }, 'mon')).toBeGreaterThan(0)
  // Nearer than your party resting on the rug at night
  const night = { ...base, asleep: true }
  expect(liesOver(night, { mon: { ...SCENE.mon, name: 'charizard', at: 'watch' } }, { resting: [{ name: 'snorlax', variant: 'default' }] }, 'mon')).toBeGreaterThan(0)
})

test("the guest keeps clear of your party on the rug, you at the desk clear of the birthday's cake and the pączki, and Dyngus Day's puddle takes a click", () => {
  const decor = roomShows(roomDecor(FACTS), { favorite: null })
  const meets = ([ax, ay, aw, ah]: number[], [bx, by, bw, bh]: number[]) => ax < bx + bw && bx < ax + aw && ay < by + bh && by < ay + ah
  const resting = [{ name: 'snorlax', variant: 'default' }, { name: 'snorlax', variant: 'default' }]
  const night = roomSpots({ ...SCENE, decor, asleep: true, resting, guest: { name: 'snorlax', variant: 'default' } })
  const guest = night.find((spot) => spot.thing === 'guest').box
  expect(night.filter((spot) => spot.thing === 'rest')).toHaveLength(2)
  for (const rest of night.filter((spot) => spot.thing === 'rest')) expect(meets(guest, rest.box)).toBe(false)
  for (const event of ['Birthday', 'Fat Thursday']) {
    const spots = roomSpots({ ...SCENE, decor, event, trainer: { look: DEFAULT_LOOK, at: 'desk' } })
    expect(meets(spots.find((spot) => spot.thing === 'trainer').box, spots.find((spot) => spot.thing === 'event').box)).toBe(false)
  }
  const puddle = EVENT_PROPS['Dyngus Day'].under.at
  expect(roomSpots({ ...SCENE, decor, event: 'Dyngus Day' }).find(({ box: [x, y, w, h] }) => puddle[0] >= x && puddle[0] < x + w && puddle[1] >= y && puddle[1] < y + h)?.thing).toBe('event')
})

test("rain and snow keep off the sill's gems; you at the PC, a ready Egg, and the Zs change the picture only on the weather's steps", () => {
  const decor = roomShows(roomDecor(FACTS), { favorite: null })
  const trophies = { ...TROPHIES, legends: [true, true, true, true, true] }
  const scene = { ...SCENE, decor, trophies }
  const [gx, gy, gw, gh] = roomSpots(scene).find((spot) => spot.thing === 'legends').box
  const gems = (svg: string) => {
    const grid = pixelsOf(svg)
    return Array.from({ length: gh }, (_, y) => grid.slice((gy + y) * ROOM_SIZE[0] + gx, (gy + y) * ROOM_SIZE[0] + gx + gw).join()).join('|')
  }
  for (let frame = 0; frame < 24; frame++) {
    const dry = gems(roomPicture({ ...scene, frame, season: 'summer' }).front)
    expect(gems(roomPicture({ ...scene, frame, rain: true }).front)).toBe(dry)
    expect(gems(roomPicture({ ...scene, frame, season: 'winter' }).front)).toBe(dry)
  }
  // You at the desk while Claude works, the Egg ready, your mon asleep on the bed: no hop, no weather
  const busy = { ...scene, season: 'summer', trainer: { look: DEFAULT_LOOK, at: 'desk' }, egg: { ready: true }, mon: { ...SCENE.mon, at: 'bed', asleep: true } }
  const changed = Array.from({ length: 24 }, (_, frame) => frame).filter((frame) => frame > 0 && roomPicture({ ...busy, frame }).front !== roomPicture({ ...busy, frame: frame - 1 }).front)
  expect(changed.length).toBeGreaterThan(0)
  expect(changed.every((frame) => frame % 3 === 0)).toBe(true)
})

test("a click on Mom with a call on the line but the pane closed by hand calls her in a toast, the pane left closed", async () => {
  const talking = { who: 'oak', ring: null, says: 'Hello!' }
  await withS({ ...ROOM_S, paneOn: false, paneShown: false, call: talking }, async () => {
    const { $, toasts, opened } = fakeSession()
    await pressRoom($, 'room-go:call-mom')
    expect(opened).toEqual([])
    expect(S.call).toBeNull()
    expect(toasts.some((line) => line.startsWith('📞 '))).toBe(true)
  })
})

test("a thing's section gone with the thing is closed, so the next of it opens at the first click; a press draws the room alone", async () => {
  const { $ } = fakeSession()
  const elements: any = new Proxy({}, { get: () => (props: unknown) => props })
  await withS({ ...ROOM_S, roomDetail: 'egg', egg: null, tabsDirty: new Set(), tabDraws: new Map(), gyms: {} }, async () => {
    const data = await roomData($)
    roomScreen(elements, data, 80)
    expect(S.roomDetail).toBeNull()
    S.egg = { steps: 10, total: 100 }
    await pressRoom($, 'room-thing:egg')
    expect(S.roomDetail).toBe('egg')
    roomScreen(elements, data, 80)
    expect(S.roomDetail).toBe('egg')
    // The room's tab alone, the pane and the band left as they are
    expect(S.tabsDirty.has('room')).toBe(true)
    expect(S.tabsDirty.has('main')).toBe(false)
  })
})

test("what a press here saved isn't drawn again as the refresh finds it; another session's write is, and your week moving on within the minute", async () => {
  const { $, store } = fakeSession()
  await withS({ ...ROOM_S, openTabs: new Set(['room']), tabsDirty: new Set(), tabDraws: new Map() }, async () => {
    await refreshTabs($)
    await refreshTabs($)
    S.tabsDirty.clear()
    await setDrawn($, 'roomCurtains', true)
    await refreshTabs($)
    expect(S.tabsDirty.has('room')).toBe(false)
    store.set('roomCurtains', false)
    await refreshTabs($)
    expect(S.tabsDirty.has('room')).toBe(true)
    S.tabsDirty.clear()
    // Another session putting back what this one wrote earlier
    store.set('roomCurtains', true)
    await refreshTabs($)
    expect(S.tabsDirty.has('room')).toBe(true)
    // The week's work, written as work goes, is looked at once a minute, not at every refresh
    const MINUTE = 60000 / 50
    S.tick += MINUTE
    await refreshTabs($)
    S.tabsDirty.clear()
    store.set('day', { day: dayKey(NOON), turns: 1 })
    await refreshTabs($)
    expect(S.tabsDirty.has('room')).toBe(false)
    S.tick += MINUTE
    await refreshTabs($)
    expect(S.tabsDirty.has('room')).toBe(true)
  })
})

test('a bush grown by another session draws the Garden tab and the room, though this one has no water to save, not every tab', async () => {
  const { $, store } = fakeSession()
  const plots = (water: number) => ({ plots: [0, 1, 2].map(() => ({ berry: 'oran', water })), units: WATER_UNITS })
  await withS({ ...ROOM_S, trainerLevel: 99, garden: plots(0), gardenWater: 0, autoGarden: false, paneVersion: 1 }, async () => {
    store.set('gardenPlots', plots(0))
    await tendGarden($)
    const room = S.tabDraws.get('room') ?? 0
    store.set('gardenPlots', plots(1000))
    await tendGarden($)
    expect(S.tabDraws.get('room')).toBe(room + 1)
    expect(S.paneVersion).toBe(1)
  })
})

test("Mom's cookies eaten are kept in the room's held data, so she doesn't bring them again while the tab is out of sight", async () => {
  const { $ } = fakeSession()
  await withS({ ...ROOM_S, roomHeld: { key: 'held', data: { snackDay: null } }, owed: [], mon: 'pikachu', roomSnackDue: true }, async () => {
    await eatRoomSnack($)
    expect(S.roomHeld.data.snackDay).toBe(dayKey(NOON))
  })
})

test("Mom's news of many things and of one look names Set up on the desktop alone, and her journal's word as a terminal has it", async () => {
  await withS({ desktopOn: true, terminalOn: false, wordsFor: null }, () => {
    expect(roomNewsOf('room:many:wall-dots,wall-stripes,floor-dark,floor-light').says).toContain('set it up as you like')
    expect(wordsFor('terminal', () => roomNewsOf('room:many:wall-dots,wall-stripes,floor-dark,floor-light').says)).not.toContain('set it up')
    expect(wordsFor('terminal', () => roomNewsOf('room:bedding-fire').says)).not.toContain('Set up')
    expect(roomNewsOf('room:looks:wall-dots').says).toBe("You've told me so much about your journey that your room has a new look: Starry wallpaper. Pick it in Set up your room!")
  })
})

test('the room frame unchanged sends nothing, and the curtains and the sign come from the save into the picture', async () => {
  const shows = roomShows(roomDecor(FACTS), { favorite: null })
  const data = { decor: [], shows, trophies: TROPHIES, work: [], tv: 'tv', books: [], bush: null, curtains: true, quiet: true, snackDay: dayKey(NOON) }
  await withS({ ...ROOM_S, nowMs: NOON, gyms: {}, egg: null, visitor: null, openTabs: new Set(['room']), choosing: false, roomHeld: { key: 'held', data }, roomSent: null, roomFrames: 0, roomDrawnAt: null, roomAskedAt: null, roomMom: null, roomSnack: null, tick: 10 * ROOM_FRAME_TICKS, tabsDirty: new Set(), tabDraws: new Map() }, () => {
    expect(roomScene(data)).toMatchObject({ curtains: true, quiet: true })
    stepRoomTab(() => 1)
    expect(S.roomFrames).toBe(1)
    S.roomDrawnAt = S.tick
    stepRoomTab(() => 1)
    expect(S.roomFrames).toBe(1)
  })
})

test("Mom's news in the journal, read on both surfaces, names no button of the desktop's, though a desktop session told it", async () => {
  const { $, store } = fakeSession()
  await withS({ ...ROOM_S, terminalOn: false, wordsFor: null, oakNews: [], journal: [] }, async () => {
    await addNews($, 'room:looks:wall-dots')
    await new Promise((done) => setTimeout(done, 50))
    const told = JSON.stringify(store.get('journal') ?? [])
    expect(told).toContain('a new look: Starry wallpaper.')
    expect(told).not.toContain('Set up')
  })
})
