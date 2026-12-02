import { test, expect } from '../tests/kit.ts'
import { ANSWERED, run, startedWith as startedAt, toastsOf } from '../tests/helpers.ts'
import { clientIn, mount, startedWith, textOf } from '../tests/desktop.ts'
import { beddings, isEarned, nextDecor, roomDecor, roomLooks, roomNewsFor, roomNewsOf, roomSetupOf, roomShows } from './roomdecor.js'
import { ROUTES } from './routes.js'
import { EVENT_PROPS, roomPicture, roomSpots } from './room-art.js'
import { ROOM, roomRows } from './rooms.js'
import { eatRoomSnack, ROOM_FRAME_TICKS, stepRoomTab, touchSpots } from './play/roompane.js'
import { pressWakes } from './play/buttons.js'
import { DEX } from './dex.js'
import { DEFAULT_LOOK } from './trainer-art.js'
import { labTrophies } from './labwork.js'
import { S } from './state.js'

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
  expect(text).toContain('Your room')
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

test('the things of the room a click lands on, who is in it first, Mom only while she is at the door', () => {
  const decor = roomShows(roomDecor(FACTS), { favorite: null })
  const scene = { frame: 0, sky: 'day', rain: false, decor, trophies: TROPHIES, trainer: { look: DEFAULT_LOOK, at: 'tv' }, mon: { name: 'pikachu', variant: 'default', at: 'rug', asleep: false }, mom: false }
  const things = roomSpots(scene).map((spot) => spot.thing)
  expect(things.slice(0, 2)).toEqual(['trainer', 'mon'])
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
  expect(told[0].text).toContain('new looks: Starry wallpaper.')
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
  // At night the TV is off, whatever the show
  expect(roomPicture({ ...SCENE, decor, sky: 'night', tv: 'snorlax' }).back).toBe(roomPicture({ ...SCENE, decor, sky: 'night', tv: 'magikarp' }).back)
  expect(front({ decor: { ...decor, bedding: 'Fire' } })).not.toBe(front({ decor: { ...decor, bedding: 'red' } }))
  for (const event of [...Object.keys(EVENT_PROPS), 'New Year', "Programmers' Day"]) expect(back({ event })).not.toBe(plain)
  // April Fools' hangs the posters upside down
  const posters = { decor: { ...decor, posters: ['league'] } }
  expect(back({ ...posters, event: 'April Fools' })).not.toBe(back(posters))
  for (const season of ['winter', 'spring', 'autumn']) expect(back({ season })).not.toBe(back({ season: 'summer' }))
  // Rain hides the season's specks
  expect(back({ season: 'winter', rain: true })).toBe(back({ season: 'summer', rain: true }))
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
  expect(roomNewsOf('room:bedding-fire').says).toBe('Half of all Fire kinds caught! I sewed you bedding in their colors.')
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
  Object.assign(S, { openTabs: new Set(['room']), desktopOn: true, choosing: false, cozy: false, roomFrames: 0, tick: 1000 * ROOM_FRAME_TICKS, nowMs: NOON, roomDrawnAt: 0, roomAskedAt: null, roomHeld: { key: '', data }, roomSent: null, roomStep: 0, roomMom: null, roomSnack: null, roomSnackDue: false })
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
  await click('room-thing:tv')
  const first = textOf(await tab.drawn())
  expect(first).toContain('A click on the TV turns to another channel.')
  await click('room-thing:tv')
  const second = textOf(await tab.drawn())
  expect(second).toContain('A click on the TV turns to another channel.')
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

