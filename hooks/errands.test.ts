import { test, expect } from '../tests/kit.ts'
import { ANSWERED, BAND, inBattle, run, startedWith, toastsOf, wearOut } from '../tests/helpers.ts'
import { ERRANDS, errandsAfter, errandsOf, errandToMeet, fossilsIn } from './errands.js'
import { xpAt } from './levels.js'
import { npcSvg } from './npc-art.js'
import { ROUTES } from './routes.js'
import { errandsAhead, placeLine, waitingAt } from './ahead.js'
import { mapSvg } from './map-art.js'
import { S } from './state.js'

const FULL = { value: 100, at: 0 }
const NOON = new Date(2026, 10, 2, 12).getTime()
const HOUR = 60 * 60 * 1000
const indexOf = (name: string) => ROUTES.findIndex((p) => p.name === name)
const open = () => true
// Every Trader and starter gift met and done, for the tests of the other errands
const TRADED = Object.fromEntries(Object.keys(ERRANDS).filter((key) => ERRANDS[key].trade || key.startsWith('gift')).map((key) => [key, { met: 1, done: 0, given: 1 }]))

test("an errand is met at its place once what it waits for holds, and the Lab again for each fossil", () => {
  S.gyms = {}
  S.nowMs = NOON
  expect(errandToMeet({}, 'Mt. Moon', open, {})).toBe('dig')
  expect(errandToMeet({ dig: { met: 1, done: 3 } }, 'Mt. Moon', open, {})).toBe(null)
  expect(errandToMeet({ dig: { met: 1, done: 25, given: 2, pick: 'Helix Fossil' } }, 'Mt. Moon', open, {})).toBe('dig2')
  // The museum waits for Brock's badge, the dojo for Sabrina's
  expect(errandToMeet({}, 'Route 3', open, {})).toBe(null)
  S.gyms = { brock: {}, sabrina: {} }
  expect(errandToMeet({}, 'Route 3', open, {})).toBe('amber')
  expect(errandToMeet({}, 'Route 5', open, {})).toBe('dojo')
  S.gyms = {}
  // The Lab only with a fossil in the bag, and the fossil errands only once the Bag opens
  expect(errandToMeet(TRADED, 'Cinnabar Mansion', open, {})).toBe(null)
  expect(errandToMeet(TRADED, 'Cinnabar Mansion', open, { 'Old Amber': 1 })).toBe('lab')
  expect(errandToMeet({}, 'Mt. Moon', (feature) => feature !== 'bag', {})).toBe(null)
  expect(errandToMeet({}, 'Route 4', (feature) => feature !== 'bag', {})).toBe('magikarp')
  expect(fossilsIn({ 'Dome Fossil': 1, 'Old Amber': 0, Potion: 2 })).toEqual(['Dome Fossil'])
})

test('a task moves on by its own events only: turns, hours of work, Rock-type catches, care, clean wins', () => {
  const running = { dig: { met: 1, done: 24 }, lab: { met: 1, done: 0, took: ['Old Amber'] }, amber: { met: 1, done: 0 }, eevee: { met: 1, done: 9 }, dojo: { met: 1, done: 0 } }
  const turned = errandsAfter(errandsAfter(running, 'turn'), 'work', 2 * HOUR)
  expect(turned.dig.done).toBe(25)
  expect(turned.lab.done).toBe(2 * HOUR)
  expect(errandsAfter(running, 'caught', 'pidgey').amber.done).toBe(0)
  expect(errandsAfter(running, 'caught', 'geodude').amber.done).toBe(1)
  expect(errandsAfter(running, 'care').eevee.done).toBe(10)
  expect(errandsAfter(running, 'wornOut').dojo.done).toBe(0)
  expect(errandsAfter(running, 'cleanWin').dojo.done).toBe(1)
  // A done one moves no further
  expect(errandsAfter(turned, 'turn').dig.done).toBe(25)
  // A broken save keeps only what is an errand
  expect(errandsOf({ dig: { met: 1, done: 2 }, nope: { done: 1 }, eevee: 'x', revived: ['Old Amber'] })).toEqual({ dig: { met: 1, done: 2 }, revived: ['Old Amber'] })
  // A count below 0 is 0, the Lab's fossils only fossils, and a count not a number no errand
  expect(errandsOf({ dig: { done: -3 }, lab: { done: 5, took: 'Helix' }, eevee: { done: NaN }, revived: ['Pidgey', 'Dome Fossil'] })).toEqual({ dig: { done: 0 }, lab: { done: 5, took: [] }, revived: ['Dome Fossil'] })
  expect(errandsOf('garbage')).toEqual({})
  // Every person has a picture
  for (const errand of Object.values(ERRANDS)) expect(npcSvg(errand.npc)).toContain('<svg')
})

test('Miguel digs fossils with you at Mt. Moon, and once your work has dug them out you pick one', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const toasts = toastsOf(on)
  const saved: Record<string, any> = { mon: 'haunter', wander: false, journal: [], bag: {}, route: { index: indexOf('Mt. Moon'), day: '2026-11-02' }, stats: { haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true } } }
  on('ui.open', () => ({ value: { isPlaced: true } }))
  const logged: string[] = []
  on('ui.log', ($, e) => {
    logged.push(e.text)
    return { value: undefined }
  })
  await startedWith($, on, saved, NOON)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  await $.turn.complete(ANSWERED)
  expect(toasts).toContain("💬 Super Nerd Miguel at 🌙 Mt. Moon: “Hey, these fossils are mine! ...Fine, they're stuck fast. Dig with me for 25 turns of your work and we'll share.” Dig for fossils: 0/25 turns of work.")
  expect(saved.errands.dig).toMatchObject({ done: 0 })
  saved.errands = { dig: { ...saved.errands.dig, done: 23 } }
  await $.turn.complete(ANSWERED)
  expect(saved.errands.dig.done).toBe(24)
  expect(await run($, 'bag')).toContain('💬 Super Nerd Miguel: Dig for fossils: 24/25 turns of work')
  await $.turn.complete(ANSWERED)
  expect(toasts.at(-1)).toBe('💬 Super Nerd Miguel at 🌙 Mt. Moon: “We did it, two fossils! Pick one, and I keep the other for now.” Pick Helix Fossil or Dome Fossil with /pokemon pick.')
  expect(await run($, 'pick shellder')).toBe('Pick Helix Fossil or Dome Fossil, like /pokemon pick helix.')
  // A bare pick asks, taking nothing
  expect(await run($, 'pick')).toBe('Pick Helix Fossil or Dome Fossil, like /pokemon pick helix.')
  expect(saved.errands.dig.given).toBeUndefined()
  expect(await run($, 'pick helix')).toBe('You took the Helix Fossil. The Cinnabar Lab can bring it back to life.')
  expect(saved.bag['Helix Fossil']).toBe(1)
  expect(await run($, 'use helix fossil')).toBe('The Cinnabar Lab brings it back to life as Omanyte, on a Cinnabar Mansion day.')
  expect(await run($, 'pick dome')).toBe('Nobody is waiting on a pick of yours.')
  // The other fossil waits for a later visit, not the next turn of the same day
  await $.turn.complete(ANSWERED)
  expect(saved.errands.dig2).toBeUndefined()
  // Debug sets an errand met aside, as if never met, what it gave staying
  await run($, 'debug')
  expect(await run($, 'errand off dig')).toBe('Super Nerd Miguel is gone, as if never met.')
  expect(saved.errands).toEqual({})
  expect(saved.bag['Helix Fossil']).toBe(1)
  expect(await run($, 'errand off dig')).toBe('Errands met: none. /pokemon errand off <name> sets one aside.')
  expect(logged).toEqual([])
})

test('the Cinnabar Lab takes the fossils in the bag and in 3 hours of work brings them back to life, for you to take', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const toasts = toastsOf(on)
  on('ui.open', () => ({ value: { isPlaced: true } }))
  const logged: string[] = []
  on('ui.log', ($, e) => {
    logged.push(e.text)
    return { value: undefined }
  })
  const dig = { met: 1, done: 25, given: 2, pick: 'Helix Fossil' }
  const saved: Record<string, any> = { mon: 'haunter', wander: false, journal: [], bag: { 'Helix Fossil': 1 }, errands: { dig }, route: { index: indexOf('Cinnabar Mansion'), day: '2026-11-02' }, stats: { haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true } } }
  await startedWith($, on, saved, NOON)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  await $.turn.complete(ANSWERED)
  expect(saved.bag['Helix Fossil'] ?? 0).toBe(0)
  expect(saved.errands.lab).toMatchObject({ took: ['Helix Fossil'] })
  // Each turn counting an hour of work at most
  for (let hours = 0; hours < 3; hours++) await $.turn.complete({ ...ANSWERED, durationMs: HOUR })
  // Brought back, it waits for you to take it
  expect(saved.stats.omanyte).toBeUndefined()
  expect(toasts).toContain("💬 Cinnabar Lab Scientist at 🔥 Cinnabar Mansion: “It's ready for you!” Take Omanyte with /pokemon pick.")
  expect(await run($, 'pick')).toBe('Omanyte (Lv. 30) joined your box!')
  expect(saved.stats.omanyte).toMatchObject({ caught: true, xp: xpAt(30) })
  expect(saved.dex.omanyte.story).toBe('Revived from the Helix Fossil at the Cinnabar Lab')
  expect(saved.errands.lab).toBeUndefined()
  expect(saved.errands.revived).toEqual(['Helix Fossil'])
  expect(logged).toEqual([])
  expect(toasts).toContain("💬 Cinnabar Lab Scientist at 🔥 Cinnabar Mansion: “It's alive! Here, your mon from long ago.” Omanyte (Lv. 30) joined your box!")
})

test('the Magikarp salesman gives his Magikarp at once, and Cozy mode meets nobody', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  // Trainer mode opens what it opens by the Trainer level alone
  const saved: Record<string, any> = { mon: 'haunter', wander: false, journal: [], trainerLevel: 10, route: { index: indexOf('Route 4'), day: '2026-11-02' }, stats: { haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true } } }
  await startedWith($, on, saved, NOON)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  await run($, 'mode cozy')
  await $.turn.complete(ANSWERED)
  expect(saved.errands).toBeUndefined()
  await run($, 'mode trainer')
  await $.turn.complete(ANSWERED)
  expect(saved.stats.magikarp).toMatchObject({ caught: true, xp: xpAt(5) })
  expect(saved.errands.magikarp).toMatchObject({ given: expect.any(Number) })
  expect(saved.journal.some((e) => e.kind === 'gift' && e.text === 'A gift from the Magikarp Salesman at Route 4: Magikarp')).toBe(true)
})

test('the Dojo counts a wild mon worn out before it lands a hit, and only while wild mons hit back', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { foesFight: true, stats: { abra: { xp: 1000, food: FULL, happiness: FULL } }, gyms: { sabrina: { at: 1, mon: 'haunter' } }, errands: { dojo: { met: 1, done: 0 } } }
  const { clock, toasts } = await inBattle($, on, saved)
  await wearOut($, clock, toasts)
  await clock.advance(1000)
  expect(toasts.some((t) => t.startsWith('Wild Pidgey used '))).toBe(false)
  expect(saved.errands.dojo.done).toBe(1)
  // The next one lands a hit before it is worn out, and counts for nothing
  await run($, 'run')
  await clock.advance(5000)
  await run($, 'wild pidgey')
  await clock.advance(70000)
  expect(toasts.some((t) => t.startsWith('Wild Pidgey used '))).toBe(true)
  toasts.length = 0
  await wearOut($, clock, toasts)
  await clock.advance(1000)
  expect(saved.errands.dojo.done).toBe(1)
})

test('a wild mon worn out while wild mons hit back no more is no clean win', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { foesFight: false, gyms: { sabrina: { at: 1, mon: 'haunter' } }, errands: { dojo: { met: 1, done: 0 } } }
  const { clock, toasts } = await inBattle($, on, saved)
  await wearOut($, clock, toasts)
  await clock.advance(1000)
  expect(saved.errands.dojo.done).toBe(0)
})

test("the Bag tells who waits ahead, where and in how many days of work, and the Today line who is here", () => {
  S.cozy = false
  S.showAll = true
  S.nowMs = NOON
  S.gyms = {}
  S.errands = TRADED
  S.placeTried = null
  S.route = { index: indexOf('Route 2'), day: '2026-11-02' }
  const days = (name: string) => indexOf(name) - indexOf('Route 2')
  expect(errandsAhead({})).toEqual([
    '💬 Someone waits at 🌙 Mt. Moon, in ' + days('Mt. Moon') + ' days of work',
    '💬 Someone waits at 🌿 Route 4, in ' + days('Route 4') + ' days of work',
    '💬 Someone waits at 🏙️ Celadon City, in ' + days('Celadon City') + ' days of work',
    "💬 Someone waits at 🌿 Route 3, after Brock's badge",
    "💬 Someone waits at 🌿 Route 5, after Sabrina's badge",
    '💬 Someone waits at 🌉 Route 24, after your rival on Nugget Bridge',
    "💬 Someone waits at 🔥 Cinnabar Mansion, after Sabrina's badge",
    '💬 Someone waits at 🌿 Route 5, once Silph Co. is freed',
  ])
  // The Lab once a fossil waits in the bag, nobody met already
  S.errands = { ...TRADED, dig: { met: 1, done: 25, given: 2, pick: 'Helix Fossil' }, magikarp: { met: 1, done: 0, given: 1 } }
  expect(errandsAhead({ 'Helix Fossil': 1 })).toContain('💬 Someone waits at 🔥 Cinnabar Mansion, in ' + days('Cinnabar Mansion') + ' days of work')
  expect(errandsAhead({}).some((line) => line.includes('Route 4'))).toBe(false)
  S.route = { index: indexOf('Mt. Moon'), day: '2026-11-02' }
  expect(errandsAhead({})[0]).toBe('💬 Someone waits at 🌙 Mt. Moon, today')
  expect(placeLine({})).toMatch(/ 💬 Super Nerd Miguel is here\.$/)
  // The map marks the places someone waits at with a small bubble
  expect(mapSvg({}, { today: indexOf('Mt. Moon'), waiting: (name) => Boolean(waitingAt(name)) }).match(/fill="#4a90d9"/g)?.length).toBeGreaterThan(0)
  S.cozy = true
  expect(errandsAhead({})).toEqual([])
  S.cozy = false
  S.errands = {}
  S.route = null
})

test('a gift of a kind already in the box comes as a Rare Candy', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const toasts = toastsOf(on)
  const saved: Record<string, any> = { mon: 'haunter', wander: false, journal: [], bag: {}, errands: { eevee: { met: 1, done: 9 } }, stats: { haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true }, eevee: { xp: xpAt(12), food: FULL, happiness: FULL, caught: true, parked: true } } }
  const { clock } = await startedWith($, on, saved, NOON)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  await run($, 'pet')
  await $.turn.complete(ANSWERED)
  expect(saved.bag['Rare Candy']).toBeUndefined()
  await clock.advance(5000)
  expect(await run($, 'pick')).toBe('You have an Eevee already? Then take this Rare Candy instead!')
  expect(saved.stats.eevee.xp).toBe(xpAt(12))
  expect(saved.bag['Rare Candy']).toBe(1)
  expect(toasts.some((t) => t.endsWith('You have an Eevee already? Then take this Rare Candy instead!'))).toBe(true)
})

test("a bare pick takes the reward you can take now, not one the shut Bag holds back", { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = { mon: 'geodude', showAll: false, trainerLevel: 4, wander: false, journal: [], bag: {}, errands: { ...TRADED, amber: { met: 1, done: 3 }, eevee: { met: 1, done: 10 } }, gyms: { brock: { at: 1 } }, stats: { geodude: { xp: xpAt(20), food: FULL, happiness: FULL, caught: true } } }
  await startedWith($, on, saved, NOON)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect(await run($, 'pick')).toBe('Eevee (Lv. 25) joined your box!')
  expect(await run($, 'pick')).toBe('The Old Amber waits for your Bag to open.')
})

test('a Take gives the reward of the errand it names, and a word naming nothing waiting gives nothing', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = { mon: 'geodude', showAll: false, trainerLevel: 4, wander: false, journal: [], bag: {}, errands: { ...TRADED, amber: { met: 1, done: 3 }, eevee: { met: 1, done: 10 } }, gyms: { brock: { at: 1 } }, stats: { geodude: { xp: xpAt(20), food: FULL, happiness: FULL, caught: true } } }
  await startedWith($, on, saved, NOON)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect(await run($, 'pick helix')).toMatch(/^Nothing waiting goes by that name\./)
  expect(await run($, 'pick take eevee')).toBe('Eevee (Lv. 25) joined your box!')
  expect(saved.errands.eevee.given).toEqual(expect.any(Number))
  expect(saved.errands.amber.given).toBeUndefined()
})

test("a task's reward waits for your Take, anywhere, and one of the Bag's for the Bag to open", { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = { mon: 'geodude', showAll: false, trainerLevel: 4, wander: false, journal: [], bag: {}, errands: { ...TRADED, amber: { met: 1, done: 3 } }, gyms: { brock: { at: 1 } }, stats: { geodude: { xp: xpAt(20), food: FULL, happiness: FULL, caught: true } } }
  await startedWith($, on, saved, NOON)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect(await run($, 'pick')).toBe('The Old Amber waits for your Bag to open.')
  expect(saved.errands.amber.given).toBeUndefined()
  await run($, 'showall')
  expect(await run($, 'pick amber')).toBe('You took the Old Amber.')
  expect(saved.bag['Old Amber']).toBe(1)
  expect(saved.errands.amber.given).toEqual(expect.any(Number))
  expect(await run($, 'pick')).toBe('Nobody is waiting on a pick of yours.')
})

test('a pick typed or pressed goes to its own errand, though a task done waits for its Take too', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = { mon: 'haunter', wander: false, journal: [], bag: {}, gyms: { sabrina: { at: 1 } }, errands: { ...TRADED, eevee: { met: 1, done: 10 }, dojo: { met: 1, done: 10 } }, stats: { haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true } } }
  await startedWith($, on, saved, NOON)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect(await run($, 'pick hitmonchan')).toBe('You picked Hitmonchan.')
  expect(saved.errands.eevee.given).toBeUndefined()
  expect(await run($, 'pick eevee')).toBe('Eevee (Lv. 25) joined your box!')
  expect(saved.stats.hitmonchan).toMatchObject({ caught: true })
})
