import { test, expect } from '../tests/kit.ts'
import { ANSWERED, nodesOf, propsOf, run, working } from '../tests/helpers.ts'
import { mount, startedWith, STATS, textOf } from '../tests/desktop.ts'
import { betterParcelOdds, COURIER_JOBS, COURIER_KNACKS, COURIER_ROLES, courierWorkOf, ERRAND_LEG_MS, legsOn, morningCome, morningMon, morningOdds, PARCEL_AFTER_MS, POSTCARD_LEG_MS, scoutable, scoutsFor } from './courierwork.js'
import { courierSvg, perchStamps } from './courier-art.js'
import { incubatorWorkOf } from './incubatorwork.js'
import { movedOn } from './play/jobs.js'
import { ruinsWorkOf } from './ruinswork.js'
import { layeredShot } from './play/photo.js'
import { errandsHelped, errandStepsLeft, errandToHelp } from './errands.js'
import { roomPicture } from './room-art.js'
import { roomDecor, roomShows } from './roomdecor.js'
import { labTrophies } from './labwork.js'
import { DEFAULT_LOOK } from './trainer-art.js'

// The couriers in your room: Flying mons from your Box bringing Mom's parcel, running errands,
// scouting today's place and bringing postcards, and a Sky courier finding a mon you name

const HOUR = 60 * 60 * 1000
const FRESH = { helper: null, auto: true, helpers: {} }
const FED = { food: { value: 90, at: 0 }, happiness: { value: 90, at: 0 } }
const CAUGHT = { seen: 1, caught: 1 }
const NOON = new Date(1970, 0, 1, 12).getTime()
const TODAY = '1970-01-01'
// At noon on the clock's first day, on Route 1, Pidgey caught, the Bag open, Oak's specimen asked for today already
const BASE = { route: { index: 0, day: TODAY }, dex: { pidgey: CAUGHT }, trainerLevel: 10, showAll: false, partyPicks: [], specimen: { last: TODAY } }
const withMons = (...names: string[]) => ({ stats: { ...STATS, ...Object.fromEntries(names.map((name) => [name, { xp: 1000, ...FED }])) } })
const notes = (saved) => (saved.journal ?? []).map((e) => e.text)
const buttonsOf = (tree, prefix: string) => propsOf(nodesOf(tree).find((n) => n.type === 'Client' && propsOf(n).props?.buttons?.some((b) => b.key.startsWith(prefix))) ?? { props: { props: { buttons: [] } } }).props.buttons
const day = (extra = {}) => ({ key: TODAY, flown: 0, parcel: false, mon: 'rattata', by: 'pidgey', delivered: false, ...extra })
const legs = (extra = {}) => ({ errand: 0, postcard: 0, ...extra })

test('each kind flies by its gifts: speed for its pace and the better parcel, wings before it tires, rest before it flies again', () => {
  expect(COURIER_ROLES).toEqual(['flying'])
  expect(COURIER_KNACKS).toEqual(['parcel', 'errand', 'morning', 'postcard'])
  const kinds = Object.keys(COURIER_JOBS.flying.kinds)
  expect(kinds).toHaveLength(37)
  expect(kinds).not.toContain('gyarados')
  // Pidgey, speed 2: 1.55 times as fast, tiring after 8 hours, resting 12
  expect(Math.round(COURIER_JOBS.flying.paceOf(FRESH, 'pidgey') * 100)).toBe(155)
  expect([COURIER_JOBS.flying.staminaOf('pidgey'), COURIER_JOBS.flying.restOf('pidgey')]).toEqual([8 * HOUR, 12 * HOUR])
  // A better parcel a tenth a point of speed, a fifth with the parcel knack
  expect([betterParcelOdds('spearow'), betterParcelOdds('pidgey')].map((odds) => Math.round(odds * 100))).toEqual([30, 40])
  // The day's scouted mon 5% and 2% a point of speed, twice that with the scouting knack
  expect([morningOdds('pidgey'), morningOdds('noctowl')].map((odds) => Math.round(odds * 100))).toEqual([9, 22])
  // Sent scouting for a mon you name only at the top rank
  expect(scoutsFor(FRESH, 'pidgeot')).toBe(false)
  expect(scoutsFor({ ...FRESH, helpers: { pidgeot: { dug: 0, at: 0, total: 60 * HOUR } } }, 'pidgeot')).toBe(true)
})

test("the legs flown toward an errand and a postcard, each knack's twice, and the day's scouted mon one still to catch, no legend", () => {
  // Spearow's errand knack: two hours count four toward an errand, two toward a postcard
  expect(legsOn(legs({ errand: HOUR }), 'spearow', 2 * HOUR)).toEqual({ legs: { errand: HOUR, postcard: 2 * HOUR }, errands: 1, postcards: 0 })
  expect(legsOn(legs({ postcard: POSTCARD_LEG_MS - HOUR }), 'hoppip', HOUR)).toEqual({ legs: { errand: HOUR, postcard: HOUR }, errands: 0, postcards: 1 })
  expect(scoutable(['pidgey', 'moltres', 'lugia'])).toEqual(['pidgey'])
  const caught = (key: string) => key === 'pidgey'
  expect(morningMon(['pidgey', 'rattata', 'moltres'], caught, 0.99)).toBe('rattata')
  expect(morningMon(['pidgey'], caught, 0.5)).toBe('pidgey')
  expect(morningMon(['moltres'], caught, 0.5)).toBeNull()
  // The day's scouted mon comes as often as its courier has it, today, while one of the place's
  const today = { today: TODAY, here: () => ['pidgey', 'rattata'] }
  expect(morningCome(day(), { ...today, random: () => 0.08 })).toBe('rattata')
  expect(morningCome(day(), { ...today, random: () => 0.1 })).toBeNull()
  expect(morningCome(day({ key: '1969-12-31' }), { ...today, random: () => 0 })).toBeNull()
  expect(morningCome(day({ by: 'scizor' }), { ...today, random: () => 0 })).toBeNull()
  expect(morningCome(day({ mon: 'zubat' }), { ...today, random: () => 0 })).toBeNull()
  expect(morningCome(null, { ...today, random: () => 0 })).toBeNull()
})

test("a courier picked by hand that evolves into a kind that can't fly errands leaves the couriers to take turns, and the photo holds the one flying", () => {
  const state = { helper: 'scyther', auto: false, helpers: { scyther: { dug: 0, at: 0, total: HOUR } } }
  expect(movedOn(COURIER_JOBS.flying, state, 'scyther', 'scizor')).toEqual({ helper: null, auto: true, helpers: {} })
  expect(layeredShot('<b/>', '<f/>', '<l/>', '<a/>').indexOf('<a/>')).toBeGreaterThan(layeredShot('<b/>', '<f/>', '<l/>', '<a/>').indexOf('<f/>'))
  expect(layeredShot('<b/>', '<f/>', '<l/>')).not.toContain('<a/>')
})

test("the couriers' work as saved: its role sound, a later version's fields kept, today's flying and the day's scout", () => {
  const sound = courierWorkOf(null)
  expect(sound).toEqual({ roles: { flying: FRESH }, legs: legs(), day: null, scout: null })
  const later = courierWorkOf({ roles: { flying: { helper: 'pidgey', auto: false, helpers: {} } }, legs: { errand: -5, postcard: 'x' }, day: { key: TODAY, flown: 10, parcel: true, mon: 'rattata', by: 'pidgey' }, scout: { key: TODAY, mon: 'rattata', by: 'pidgeot' }, letters: 3 })
  expect(later).toMatchObject({ letters: 3, legs: legs(), day: day({ flown: 10, parcel: true }), scout: { key: TODAY, mon: 'rattata', by: 'pidgeot', came: false } })
  expect(courierWorkOf({ scout: { key: TODAY } }).scout).toBeNull()
})

test("the helpers' work of each job as saved by hand or an old version, anything at all, reads sound", () => {
  for (const wrong of [null, undefined, 'garbage', 7, [], { a: 1 }, { roles: 'x', legs: [], day: 5, scout: 'y', riddle: { week: 'w', worked: 1, places: [-1, 99, 99, 'a'] } }]) {
    expect(courierWorkOf(wrong).roles.flying).toEqual(expect.objectContaining({ auto: true }))
    expect(Object.keys(incubatorWorkOf(wrong).roles)).toEqual(['fire', 'electric'])
    expect(ruinsWorkOf(wrong).roles.psychic).toEqual(expect.objectContaining({ auto: true }))
  }
  // A riddle's places each read once, none before the name's first letter
  expect(ruinsWorkOf({ riddle: { week: 'w', worked: 1, places: [-1, 99, 99, 2] } }).riddle.places).toEqual([99, 2])
})

test("a helper's last work a little ahead of now, as another session's clock runs, still tires it; far ahead, a clock set wrong, it is rested", () => {
  const core = COURIER_JOBS.flying
  const state = (at: number) => ({ helper: 'pidgey', auto: false, helpers: { pidgey: { dug: HOUR, at, total: HOUR } } })
  const now = 100 * HOUR
  expect(core.workOn(state(now + 5000), HOUR, { helping: ['pidgey'], now }).state.helpers.pidgey).toMatchObject({ dug: 2 * HOUR, at: now + 5000 })
  expect(core.workOn(state(now + 24 * HOUR), HOUR, { helping: ['pidgey'], now }).state.helpers.pidgey).toMatchObject({ dug: HOUR, at: now })
})

test('a courier runs a step of the running errand furthest from done, a tenth of its goal, none of a trade or a task done', () => {
  const errands = { dig: { met: 0, done: 20 }, eevee: { met: 0, done: 0 } }
  expect(errandToHelp(errands)).toBe('eevee')
  expect(errandsHelped(errands).eevee.done).toBe(1)
  expect(errandsHelped({ dig: { met: 0, done: 5 } }).dig.done).toBe(8)
  expect(errandToHelp({ dig: { met: 0, done: 25 } })).toBeNull()
  expect(errandsHelped({})).toEqual({})
  // The steps couriers may still run: a tenth of a goal each, the last one short
  expect([errandStepsLeft({ dig: { met: 0, done: 5 } }), errandStepsLeft({ dig: { met: 0, done: 24 }, eevee: { met: 0, done: 0 } }), errandStepsLeft({})]).toEqual([7, 11, 0])
})

test("the perch and the mailbox in your room's front, its flag up as something came today, and the one flying looping over it", () => {
  const decor = roomShows(roomDecor({ dex: {}, champion: false, bestRun: 0, trainerLevel: 1, toured: 0, visited: [], garden: false, towerBest: 0 }), { favorite: null })
  const trophies = labTrophies({ gyms: {}, champion: false, dex: {}, researched: 0 })
  const scene = { frame: 0, sky: 'day', rain: false, decor, trophies, books: [], trainer: { look: DEFAULT_LOOK, at: 'tv' }, mon: null, mom: false }
  const bare = roomPicture(scene).front
  const perched = roomPicture({ ...scene, perch: true }).front
  expect(perched).not.toBe(bare)
  expect(roomPicture({ ...scene, perch: true, flag: true }).front).not.toBe(perched)
  expect(perchStamps(true)).toHaveLength(3)
  const svg = courierSvg('pidgeotto', 30)
  expect(svg).toContain('animateTransform')
  expect(svg).toContain('begin="-6s"')
})

test("a courier's first turn of the day scouts today's place, a kind still to catch, told in the Journal", { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...BASE, ...withMons('pidgeotto') }, {}, { now: NOON })
  await $.turn.complete(ANSWERED)
  await clock.advance(100)
  expect(saved.courierWork.day).toMatchObject({ key: TODAY, mon: 'rattata', by: 'pidgeotto' })
  expect(saved.courierWork.roles.flying.helpers.pidgeotto.total).toBe(30000)
  expect(notes(saved)).toContain('🌅 Pidgeotto scouted Route 1 today: a Rattata is about, and comes by more often.')
  // The next turn scouts no more
  await $.turn.complete(ANSWERED)
  await clock.advance(100)
  expect(notes(saved).filter((text) => text.startsWith('🌅'))).toHaveLength(1)
})

test("a courier brings Mom's parcel once it flew an hour today, as her call would, saved as sent", { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...BASE, ...withMons('pidgey'), courierWork: { roles: { flying: FRESH }, legs: legs(), day: day({ flown: PARCEL_AFTER_MS - 1000 }) } }, {}, { now: NOON })
  await $.turn.complete(ANSWERED)
  await clock.advance(100)
  expect(saved.courierWork.day).toMatchObject({ parcel: true, delivered: true })
  expect(saved.calls.parcel).toBe(TODAY)
  expect(notes(saved)).toContain("📦 Pidgey flew home and brought Mom's parcel.")
  expect(notes(saved).some((text) => text.includes('from Mom'))).toBe(true)
  // Once a day
  await $.turn.complete(ANSWERED)
  await clock.advance(100)
  expect(notes(saved).filter((text) => text.startsWith('📦'))).toHaveLength(1)
})

test('a courier runs an errand step and brings a postcard from one of the people met, each told in the Journal', { timeoutMs: 60000 }, async ($, on) => {
  const courierWork = { roles: { flying: FRESH }, legs: legs({ errand: ERRAND_LEG_MS - 1000, postcard: POSTCARD_LEG_MS - 1000 }), day: day() }
  const { saved, clock } = await startedWith($, on, { ...BASE, ...withMons('pidgey'), errands: { dig: { met: 0, done: 5 } }, courierWork }, {}, { now: NOON })
  await $.turn.complete(ANSWERED)
  await clock.advance(100)
  // Three turns of digging run by the courier, one more by your turn
  expect(saved.errands.dig.done).toBe(9)
  expect(notes(saved)).toContain('🗺️ Pidgey ran an errand for Super Nerd Miguel.')
  expect(notes(saved).some((text) => text.startsWith('✉️ Pidgey brought a postcard from Super Nerd Miguel: “'))).toBe(true)
  expect(notes(saved).some((text) => text.includes('with the postcard'))).toBe(true)
  expect(saved.courierWork.day.delivered).toBe(true)
  expect(saved.courierWork.legs.errand).toBeLessThan(ERRAND_LEG_MS)
})

test("with Mom's parcel sent by her call today, a courier brings none and the mailbox's flag stays down", { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...BASE, ...withMons('pidgey'), calls: { parcel: TODAY }, courierWork: { roles: { flying: FRESH }, legs: legs(), day: day({ flown: PARCEL_AFTER_MS - 1000 }) } }, {}, { now: NOON })
  await $.turn.complete(ANSWERED)
  await clock.advance(100)
  expect(saved.courierWork.day).toMatchObject({ parcel: true, delivered: false })
  expect(notes(saved).some((text) => text.startsWith('📦'))).toBe(false)
})

test("a clock set back a day neither scouts nor sends Mom's parcel again: the day saved later is the day still", { timeoutMs: 60000 }, async ($, on) => {
  const later = '1970-01-02'
  const { saved, clock } = await startedWith($, on, { ...BASE, ...withMons('pidgey'), calls: { parcel: later }, courierWork: { roles: { flying: FRESH }, legs: legs(), day: day({ key: later, flown: PARCEL_AFTER_MS - 1000 }) } }, {}, { now: NOON })
  await $.turn.complete(ANSWERED)
  await clock.advance(100)
  expect(saved.courierWork.day).toMatchObject({ key: later, parcel: true })
  expect(saved.calls.parcel).toBe(later)
  expect(notes(saved).some((text) => text.startsWith('📦') || text.startsWith('🌅'))).toBe(false)
})

test("a day saved a month ahead, as a clock set wrong once leaves, is passed: today's place scouted and Mom's parcel flown again", { timeoutMs: 60000 }, async ($, on) => {
  const ahead = '1970-02-01'
  const { saved, clock } = await startedWith($, on, { ...BASE, ...withMons('pidgey'), calls: { parcel: ahead }, courierWork: { roles: { flying: FRESH }, legs: legs(), day: day({ key: ahead, flown: 5 * HOUR, parcel: true, mon: 'pidgey', delivered: true }), scout: { key: ahead } } }, {}, { now: NOON })
  await $.turn.complete(ANSWERED)
  await clock.advance(100)
  expect(saved.courierWork.day).toMatchObject({ key: TODAY, by: 'pidgey' })
  expect(notes(saved).some((text) => text.startsWith('🌅'))).toBe(true)
})

test("a new day's first turn starts the day's flying anew: the parcel to come again and today's place scouted", { timeoutMs: 60000 }, async ($, on) => {
  const yesterday = day({ key: '1969-12-31', flown: 5 * HOUR, parcel: true, mon: 'pidgey', delivered: true })
  const { saved, clock } = await startedWith($, on, { ...BASE, ...withMons('pidgey'), courierWork: { roles: { flying: FRESH }, legs: legs(), day: yesterday } }, {}, { now: NOON })
  await $.turn.complete(ANSWERED)
  await clock.advance(100)
  expect(saved.courierWork.day).toMatchObject({ key: TODAY, parcel: false, mon: 'rattata', by: 'pidgey', delivered: false })
  expect(saved.courierWork.day.flown).toBeLessThan(HOUR)
  expect(notes(saved)).toContain('🌅 Pidgey scouted Route 1 today: a Rattata is about, and comes by more often.')
})

test('before the phone opens no courier flies', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...BASE, ...withMons('pidgey'), trainerLevel: 1 }, {}, { now: NOON })
  await $.turn.complete(ANSWERED)
  await clock.advance(100)
  expect(saved.courierWork).toBeUndefined()
  expect(notes(saved).some((text) => text.startsWith('🌅'))).toBe(false)
  // Nor are they picked, as the phone isn't open yet
  expect(await run($, 'courier pidgey')).toContain('🔒')
  expect(saved.courierWork).toBeUndefined()
})

test('with no errand to run nor anyone met, the legs wait just short of done', { timeoutMs: 60000 }, async ($, on) => {
  const courierWork = { roles: { flying: FRESH }, legs: legs({ errand: ERRAND_LEG_MS - 1000, postcard: POSTCARD_LEG_MS - 1000 }), day: day() }
  const { saved, clock } = await startedWith($, on, { ...BASE, ...withMons('pidgey'), courierWork }, {}, { now: NOON })
  await $.turn.complete(ANSWERED)
  await clock.advance(100)
  expect(saved.courierWork.legs).toEqual({ errand: ERRAND_LEG_MS - 1, postcard: POSTCARD_LEG_MS - 1 })
  expect(notes(saved).some((text) => text.startsWith('🗺️') || text.startsWith('✉️'))).toBe(false)
})

test("your room's tab has the couriers, picked with radio buttons, its register one fold with setting up the room, the one flying over the room, and /pokemon courier tells and picks them", { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...BASE, ...withMons('pidgey', 'spearow'), roomSetupOpen: true }, {}, { now: NOON })
  await $.turn.complete(ANSWERED)
  await clock.advance(100)
  const view = await mount($, 'room', 'Your room', 80)
  const drawn = await view.drawn()
  expect(textOf(drawn)).toContain('🪽 Flying for you now: Spearow')
  expect(buttonsOf(drawn, 'room-courier-mode:flying:').map((b) => b.label[0])).toEqual(['●', '○', '○'])
  expect(nodesOf(drawn).some((n) => n.type === 'Svg' && propsOf(n).isInteractive && propsOf(n).source.includes('animateTransform'))).toBe(true)
  // The register opened folds setting up your room
  await view.press({ key: 'room-courier-register-fold:flying', in: 'room-courier-register-fold-flying' })
  await clock.advance(100)
  expect(textOf(await view.drawn())).toContain('💨 speed · 🪽 wings · 😴 rest · 🎯 knack')
  expect(saved.roomSetupOpen).toBe(false)
  // And setting it up opened folds the register
  await view.press({ key: 'room-setup-fold', in: 'room-setup-fold' })
  await clock.advance(100)
  expect(saved.roomSetupOpen).toBe(true)
  expect(textOf(await view.drawn())).not.toContain('💨 speed · 🪽 wings · 😴 rest · 🎯 knack')
  expect(await run($, 'courier pidgey')).toBe('Pidgey flies errands for you now.')
  expect(saved.courierWork.roles.flying).toMatchObject({ helper: 'pidgey', auto: false })
  expect(await run($, 'courier list')).toContain('💨 speed · 🪽 wings · 😴 rest · 🎯 knack')
  expect(await run($, 'courier geodude')).toContain("geodude can't fly errands now")
  expect(await run($, 'courier scout')).toBe('A courier of the top rank, a Sky courier, can find a mon for you once a day.')
  // Debug's test lets any courier scout, the save's debug on
  expect(await run($, 'courier test')).toContain("can't fly errands now")
  saved.debug = true
  expect(await run($, 'courier test')).toBe('Debug: any courier may scout for a mon in this session, once a day as ever.')
  expect(await run($, 'courier scout')).toContain('can find a mon of Route 1 for you today')
  expect(await run($, 'courier none')).toContain('No courier')
  expect(await run($, 'room')).toContain('🪽 Couriers')
})

test("the couriers' perch in your room takes a click, on it or on the one sitting there, opening what it is", { timeoutMs: 60000 }, async ($, on) => {
  const { clock } = await startedWith($, on, { ...BASE, ...withMons('spearow') }, {}, { now: NOON })
  await $.turn.complete(ANSWERED)
  await clock.advance(100)
  const view = await mount($, 'room', 'Your room', 80)
  const layer = nodesOf(await view.drawn()).find((n) => n.type === 'Client' && propsOf(n).props?.spots?.some((s) => s.press === 'room-thing:perch'))
  const perches = propsOf(layer).props.spots.filter((s) => s.press.startsWith('room-thing:perch'))
  expect(perches.map((s) => s.press)).toEqual(['room-thing:perch', 'room-thing:perch#2'])
  expect(perches[0].card).toEqual(["🪽 The couriers' perch"])
  await view.post({ press: 'room-thing:perch#2' }, { in: layer.key ?? propsOf(layer).key })
  await clock.advance(100)
  const text = textOf(await view.drawn())
  expect(text).toContain('Spearow flies your errands from here.')
  expect(text).toContain('The mailbox flag goes up when something comes.')
})

test('a Sky courier sent for a mon of today\'s place brings it as the next wild mon, once a day, by its button or /pokemon courier scout', { timeoutMs: 120000 }, async ($, on) => {
  const sky = { roles: { flying: { ...FRESH, helpers: { pidgeot: { dug: 0, at: 0, total: 60 * HOUR } } } } }
  const saved: Record<string, any> = { ...BASE, ...withMons('pidgeot'), courierWork: sky, wildAt: { at: HOUR - 60000, by: 'other' } }
  const { clock, toasts, read } = await working($, on, saved)
  expect(await run($, 'courier scout')).toBe('🔭 Pidgeot can find a mon of Route 1 for you today: the next wild mon to come.\nToday: Pidgey, Rattata.')
  expect(await run($, 'courier scout mewtwo')).toContain("mewtwo isn't about at Route 1 today.")
  expect(await run($, 'courier scout rattata')).toBe('🔭 Pidgeot is out finding a Rattata: the next wild mon to come.')
  expect(saved.courierWork.scout).toMatchObject({ mon: 'rattata', by: 'pidgeot', came: false })
  for (let k = 0; k < 6 && !toasts.some((t) => / appeared!/.test(t)); k++) {
    await read()
    await clock.advance(30000)
  }
  expect(toasts.find((t) => / appeared!/.test(t))).toMatch(/wild Rattata/)
  expect(saved.courierWork.scout.came).toBe(true)
  expect(notes(saved)).toContain('🔭 Pidgeot found a Rattata and led it your way!')
  expect(await run($, 'courier scout')).toBe('🔭 Pidgeot led a Rattata your way today.')
})

test("the room's tab offers a Sky courier's scouting as a button for each mon of today's place", { timeoutMs: 60000 }, async ($, on) => {
  const sky = { roles: { flying: { ...FRESH, helpers: { pidgeot: { dug: 0, at: 0, total: 60 * HOUR } } } } }
  const { saved, clock } = await startedWith($, on, { ...BASE, ...withMons('pidgeot'), courierWork: sky }, {}, { now: NOON })
  const view = await mount($, 'room', 'Your room', 80)
  const drawn = await view.drawn()
  expect(textOf(drawn)).toContain('🔭 Pidgeot can find a mon of Route 1 for you today: the next wild mon to come.')
  expect(buttonsOf(drawn, 'room-courier-scout:').map((b) => [b.label, b.frame])).toEqual([['Pidgey', 'inactive'], ['Rattata', 'inactive']])
  // Framed under its title in the couriers' section
  expect(textOf(drawn)).toContain('Scouting for a mon')
  expect(nodesOf(drawn).some((n) => n.type === 'Box' && propsOf(n).borderStyle === 'round' && textOf(n).startsWith('🔭 Pidgeot can find'))).toBe(true)
  await view.press({ key: 'room-courier-scout:rattata', in: 'room-courier-scout' })
  await clock.advance(100)
  expect(saved.courierWork.scout).toMatchObject({ key: TODAY, mon: 'rattata', by: 'pidgeot' })
  expect(buttonsOf(await view.drawn(), 'room-courier-scout:')).toEqual([])
})

test('the couriers speak Polish: the Journal, the room tab, and /pokemon courier', { timeoutMs: 60000 }, async ($, on) => {
  const sky = { roles: { flying: { ...FRESH, helpers: { pidgeot: { dug: 0, at: 0, total: 60 * HOUR } } } } }
  const { saved, clock } = await startedWith($, on, { ...BASE, ...withMons('pidgeot'), courierWork: sky, language: 'pl' }, {}, { now: NOON })
  await $.turn.complete(ANSWERED)
  await clock.advance(100)
  expect(notes(saved)).toContain('🌅 Pidgeot rozgląda się dziś po Route 1: kręci się tam Rattata i częściej się pojawia.')
  expect(await run($, 'courier pidgeot')).toBe('Pidgeot lata teraz dla Ciebie ze zleceniami.')
  const view = await mount($, 'room', 'Your room', 80)
  const drawn = await view.drawn()
  expect(textOf(drawn)).toContain('Zwiad po mona')
  expect(textOf(drawn)).toContain('🔭 Pidgeot może dziś wypatrzyć dla Ciebie mona z Route 1: przyjdzie jako następny dziki mon.')
})

test('Cozy mode sets the couriers aside with your room: nothing flown, and /pokemon courier says so', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...BASE, ...withMons('pidgey'), mode: 'cozy' }, {}, { now: NOON })
  await $.turn.complete(ANSWERED)
  await clock.advance(100)
  expect(saved.courierWork).toBeUndefined()
  expect(await run($, 'courier')).toContain('Your room and its decorations are set aside in Cozy mode')
})

for (const cozy of [false, true]) {
  test(`a courier evolving flies on as what it became, its hours and its pick with it${cozy ? ', in Cozy mode too' : ''}`, { timeoutMs: 60000 }, async ($, on) => {
    const stats = { ...STATS, pidgey: { xp: 30 ** 3, caught: true, ...FED, evolveOwed: 'pidgeotto' } }
    const helpers = { pidgey: { dug: 0, at: NOON, total: 20 * HOUR } }
    const scout = { key: TODAY, mon: 'rattata', by: 'pidgey', came: false }
    const { saved, clock } = await startedWith($, on, { ...BASE, stats, mon: 'pidgey', ...(cozy ? { mode: 'cozy' } : {}), courierWork: { roles: { flying: { helper: 'pidgey', auto: false, helpers } }, day: day(), scout } }, {}, { now: NOON })
    await clock.advance(30000)
    expect(saved.stats.pidgeotto).toBeDefined()
    expect(saved.courierWork.roles.flying).toMatchObject({ helper: 'pidgeotto', auto: false, helpers: { pidgeotto: helpers.pidgey } })
    // The day's scouting and the scout sent its own still
    expect([saved.courierWork.day.by, saved.courierWork.scout.by]).toEqual(['pidgeotto', 'pidgeotto'])
  })
}
