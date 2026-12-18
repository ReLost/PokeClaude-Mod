import { test, expect } from '../tests/kit.ts'
import { ANSWERED, clickSpot, run } from '../tests/helpers.ts'
import { mount, startedWith } from '../tests/desktop.ts'
import { apricornsOf, forgedBall } from './apricorns.js'
import { dayKey } from './dates.js'
import { BALL_MS, FORGE_JOBS, forgeWorked, forgeWorkOf } from './forgework.js'
import { basketOf, workshopSvg } from './kurt-art.js'
import { xpAt } from './levels.js'
import { JOHTO_ROUTES } from './routes-johto.js'

// The helpers at Kurt's forge: Steel mons from your Box working its fire, now and then having Kurt
// make a second ball in a day

const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR
const NOON = new Date(2026, 10, 2, 12).getTime()
const today = dayKey(NOON)
const yesterday = dayKey(NOON - DAY)
const FULL = { value: 100, at: NOON }
const AZALEA = JOHTO_ROUTES.findIndex((place) => place.name === 'Azalea Town')
const CHAMPION = { next: 0, run: [], fame: [{ at: NOON - 2 * DAY, team: ['pikachu'] }] }
const FRESH = { helper: null, auto: true, helpers: {} }
// Magneton picked by hand, so the incubator, which takes Electric mons too, leaves it to the forge
const PICKED = { helper: 'magneton', auto: false, helpers: {} }
const nearlyMade = (made: Record<string, unknown> = {}) => ({ roles: { steel: PICKED }, made: { progress: BALL_MS - 1, total: 0, day: null, ...made } })
// A Champion in Johto at Azalea Town today, every place before it toured, Kurt's box given yesterday
// with three White Apricorns and today's tree picked, and Magneton in the Box
const atAzalea = (extra: Record<string, any> = {}): Record<string, any> => ({
  mon: 'pikachu', wander: false, trainerLevel: 10, showAll: true, mode: 'free', partyPicks: [], league: structuredClone(CHAMPION), route: { index: 3, day: yesterday }, tour: [0, 1, 2, 3],
  stats: { pikachu: { xp: xpAt(60), caught: true, food: FULL, happiness: FULL }, magneton: { xp: xpAt(30), caught: true, food: FULL, happiness: FULL } },
  johto: { departed: yesterday }, region: { name: 'johto', day: today, from: 'kanto' },
  johtoRoute: { index: AZALEA, day: today }, johtoTour: Array.from({ length: AZALEA + 1 }, (_, i) => i),
  apricorns: { met: yesterday, box: { White: 3 }, picked: { 'Azalea Town': today }, kurt: { making: { ball: 'Fast Ball', day: today } } },
  ...extra,
})
async function turn($, clock) {
  await clock.advance(30000)
  await $.turn.complete(ANSWERED)
}

test('a second ball for each six hours of work at the pace, a quarter sooner when quick, one a day, none with no Apricorn, a thrifty one sparing it now and then', () => {
  const ball = { day: today, madeDay: null, held: true, random: () => 1 }
  expect(forgeWorked({ ...ball, progress: 0, work: HOUR, name: 'onix' })).toEqual({ progress: HOUR, ball: false, spared: false })
  // Magneton is quick
  expect(forgeWorked({ ...ball, progress: 0, work: HOUR, name: 'magneton' })).toEqual({ progress: 1.25 * HOUR, ball: false, spared: false })
  expect(forgeWorked({ ...ball, progress: BALL_MS - 1, work: 3, name: 'onix' })).toEqual({ progress: 2, ball: true, spared: false })
  // Onix is thrifty
  expect(forgeWorked({ ...ball, progress: BALL_MS - 1, work: 3, name: 'onix', random: () => 0 })).toEqual({ progress: 2, ball: true, spared: true })
  expect(forgeWorked({ ...ball, progress: BALL_MS - 1, work: 3, name: 'magneton', random: () => 0 }).spared).toBe(false)
  // Today's made, or no Apricorn held: the work waits a moment short of the next
  expect(forgeWorked({ ...ball, progress: BALL_MS - 1, work: HOUR, name: 'onix', madeDay: today })).toEqual({ progress: BALL_MS - 1, ball: false, spared: false })
  // A day far ahead, as a clock set wrong once leaves, is passed
  expect(forgeWorked({ ...ball, progress: BALL_MS - 1, work: 3, name: 'onix', madeDay: '2099-01-01' }).ball).toBe(true)
  expect(forgeWorked({ ...ball, progress: 0, work: 9 * HOUR, name: 'onix', held: false })).toEqual({ progress: BALL_MS - 1, ball: false, spared: false })
  expect(forgeWorked({ ...ball, progress: 0, work: 20 * HOUR, name: 'onix' })).toEqual({ progress: BALL_MS - 1, ball: true, spared: false })
  expect(['magnemite', 'steelix', 'scizor', 'skarmory', 'pineco'].every((name) => FORGE_JOBS.steel.can(name))).toBe(true)
  expect(FORGE_JOBS.steel.can('pikachu')).toBe(false)
})

test("the forge's work as saved: sound, a later version's fields kept, the work toward the next short of one", () => {
  expect(forgeWorkOf(null)).toEqual({ roles: { steel: FRESH }, made: { progress: 0, total: 0, day: null } })
  const saved = { later: 1, made: { progress: 5, total: 2, day: today, extra: 'x' }, roles: { steel: { helper: 'onix', auto: false, helpers: { onix: { dug: 5, at: 1, total: 9 }, pidgey: { dug: 1, at: 1 } } } } }
  expect(forgeWorkOf(saved)).toEqual({ later: 1, made: { progress: 5, total: 2, day: today, extra: 'x' }, roles: { steel: { helper: 'onix', auto: false, helpers: { onix: { dug: 5, at: 1, total: 9 } } } } })
  expect(forgeWorkOf({ made: { progress: BALL_MS * 2, total: 1.5, day: 3 } }).made).toEqual({ progress: BALL_MS - 1, total: 1, day: null })
  // A role a later version adds stays as it was
  expect(forgeWorkOf({ roles: { fire: { x: 1 } } }).roles).toEqual({ fire: { x: 1 }, steel: FRESH })
})

test("a forged ball is of the color Kurt's next would be of, its Apricorn spent unless spared", () => {
  const record = apricornsOf({ box: { White: 2, Red: 1 } })
  expect(forgedBall(record, false)).toEqual({ ball: 'Fast Ball', record: { ...record, box: { White: 1, Red: 1 }, balls: { 'Fast Ball': 1 }, made: { 'Fast Ball': 1 } } })
  expect(forgedBall(record, true)?.record.box).toEqual({ White: 2, Red: 1 })
  expect(forgedBall(apricornsOf({}), false)).toBe(null)
})

test('the workshop draws its helper before the forge', () => {
  const alone = workshopSvg()
  const helped = workshopSvg({ helper: { name: 'magneton', variant: 'default' } })
  expect(helped.length).toBeGreaterThan(alone.length)
  expect(helped).toContain('animateTransform')
  expect(workshopSvg({ helper: { name: 'steelix', variant: 'default' } })).not.toBe(helped)
  expect(workshopSvg()).toBe(alone)
})

test("the workshop as held, from 1.4.8: the basket's fruit each color once before any twice, most first, the vice's ball in its colors, and the season by the door", () => {
  expect(basketOf({})).toEqual([])
  expect(basketOf({ Red: 3, Blue: 1 })).toEqual(['Red', 'Blue', 'Red', 'Red'])
  expect(basketOf({ Pink: 1, Red: 1, White: 5, Black: 2, Green: 4 })).toEqual(['White', 'Green', 'Black', 'Red'])
  // A Pink Apricorn's shade in the basket, none without it
  expect(workshopSvg({ basket: ['Pink'] })).toContain('#c85a8a')
  expect(workshopSvg()).not.toContain('#c85a8a')
  // The Lure Ball's blue in the vice, no ball there with none to make
  expect(workshopSvg({ vice: 'Lure Ball' })).toContain('#2e8ad0')
  expect(workshopSvg({ vice: null })).not.toContain('#2e8ad0')
  // Autumn's leaves before the door, winter's snow, none in summer
  expect(workshopSvg({ season: 'autumn' })).toContain('#d0782a')
  expect(workshopSvg({ season: 'winter' })).toContain('#c8d4e4')
  expect(workshopSvg({ season: 'summer' })).not.toContain('#d0782a')
})

test('Kurt hammers the ball he is making, dozes with nothing to make, and shelves each ball he ever made', () => {
  const working = workshopSvg({ making: 'Lure Ball' })
  expect(working.match(/attributeName="opacity"/g)?.length).toBe(2)
  expect(working).toContain('#2e8ad0')
  expect(workshopSvg({ dozing: true })).toContain('#6a6ac0')
  expect(workshopSvg()).not.toContain('attributeName="opacity"')
  expect(workshopSvg({ shelf: ['Love Ball'] })).toContain('#f08ab8')
  expect(workshopSvg({ night: true })).not.toBe(workshopSvg())
  // The GS Ball on the anvil while he studies it, glinting in turn, in place of his work, his
  // granddaughter's tea steaming in turn by it
  const studying = workshopSvg({ studying: true, making: 'Lure Ball' })
  expect(studying).toContain('#eef0f6')
  expect(studying).not.toContain('#2e8ad0')
  expect(studying).toContain('#9a6a3a')
  expect(studying.match(/attributeName="opacity"/g)?.length).toBe(4)
  // While he dozes she polishes a ball, its glint in turn with his Zs
  expect(workshopSvg({ dozing: true })).toContain('#e8783a')
  expect(workshopSvg({ making: 'Lure Ball' })).not.toContain('#e8783a')
  // The Slowpoke dozing in the open doorway, the grass outside seen, its Zs in turn
  const slowpoke = workshopSvg({ slowpoke: true })
  expect(slowpoke).toContain('#6aa850')
  expect(workshopSvg()).not.toContain('#6aa850')
  expect(slowpoke.match(/attributeName="opacity"/g)?.length).toBe(2)
  // The bench's hammer is in Kurt's hand while he works, and the second look starts hidden
  expect(working).toContain('<g opacity="0">')
  expect(workshopSvg({ dozing: true })).toContain('<g opacity="0">')
})

test("a Steel mon of your Box at the forge has Kurt make a second ball, told in the Journal, the first with a small toast, and no other that day", async ($, on) => {
  const { saved, clock, toasts } = await startedWith($, on, atAzalea({ forgeWork: nearlyMade() }), {}, { now: NOON })
  await turn($, clock)
  expect(saved.apricorns.balls).toEqual({ 'Fast Ball': 1 })
  expect(saved.apricorns.box).toEqual({ White: 2 })
  expect(saved.forgeWork.made).toMatchObject({ total: 1, day: today })
  expect(saved.forgeWork.roles.steel.helpers.magneton.dug).toBeGreaterThan(0)
  expect((saved.journal ?? []).map((e) => e.text)).toContain('⚒️ Magneton helps Kurt make an extra Fast Ball today')
  expect(toasts).toContain('⚒️ Magneton helps Kurt make an extra Fast Ball today!')
  saved.forgeWork.made.progress = BALL_MS - 1
  await turn($, clock)
  expect(saved.apricorns.balls).toEqual({ 'Fast Ball': 1 })
  expect(saved.forgeWork.made.total).toBe(1)
  expect(await run($, 'forge')).toContain("Today's second ball is made; the next comes another day.")
})

test('with no Apricorn held the forge makes no ball, its work waiting short of the next', async ($, on) => {
  const { saved, clock } = await startedWith($, on, atAzalea({ forgeWork: nearlyMade(), apricorns: { met: yesterday, picked: { 'Azalea Town': today } } }), {}, { now: NOON })
  await turn($, clock)
  expect(saved.apricorns.balls ?? {}).toEqual({})
  expect(saved.forgeWork.made).toEqual({ progress: BALL_MS - 1, total: 0, day: null })
  expect(await run($, 'forge')).toContain('⚒️ The second ball waits for an Apricorn to be made of.')
})

test('a ball the forge counted whose Apricorn another session spent meanwhile is given back to its work, to come at the next turn it can', async ($, on) => {
  const { saved, clock, toasts } = await startedWith($, on, atAzalea({ forgeWork: nearlyMade() }), {}, { now: NOON })
  // The Apricorns as another session leaves them the moment the forge has counted its ball
  let apricorns = saved.apricorns
  Object.defineProperty(saved, 'apricorns', {
    get: () => (saved.forgeWork?.made?.day === today ? { ...apricorns, box: {} } : apricorns),
    set: (value) => { apricorns = value },
  })
  await turn($, clock)
  expect(apricorns.balls ?? {}).toEqual({})
  expect(saved.forgeWork.made).toEqual({ progress: BALL_MS - 1, total: 0, day: null })
  expect(toasts.some((text) => text.startsWith('⚒️'))).toBe(false)
})

test("a ball the forge couldn't make leaves the forge's record be once another session counted one since", async ($, on) => {
  const { saved, clock } = await startedWith($, on, atAzalea({ forgeWork: nearlyMade() }), {}, { now: NOON })
  // Another session, its turn past midnight, makes the next day's ball with the last Apricorn
  const theirs = { progress: 0, total: 2, day: dayKey(NOON + DAY) }
  let apricorns = saved.apricorns
  Object.defineProperty(saved, 'apricorns', {
    get: () => {
      if (saved.forgeWork?.made?.day !== today) return apricorns
      saved.forgeWork = { ...saved.forgeWork, made: theirs }
      return { ...apricorns, box: {} }
    },
    set: (value) => { apricorns = value },
  })
  await turn($, clock)
  expect(saved.forgeWork.made).toEqual(theirs)
})

test("/pokemon forge tells the helpers and the next second ball, picks one, and lists the register", async ($, on) => {
  await startedWith($, on, atAzalea(), {}, { now: NOON })
  const told = await run($, 'forge')
  expect(told).toContain("⚒️ Kurt's forge · A mon of your Box works the fire")
  expect(told).toContain('⚒️ Second ball: 0%')
  expect(await run($, 'forge list')).toContain('⚙️ strength · 🔥 stamina · 😴 rest · 🎯 knack')
  expect(await run($, 'forge magneton')).toBe('Magneton works at the forge now.')
})

test("before Kurt gives his box the forge is locked", async ($, on) => {
  await startedWith($, on, atAzalea({ apricorns: null }), {}, { now: NOON })
  expect(await run($, 'forge')).toBe("🔒 Kurt's forge opens once Kurt in Azalea Town gives you his box for Apricorns.")
})

test("the Bag's workshop shows the helper's frame under Kurt's lines once its fold opens", { timeoutMs: 60000 }, async ($, on) => {
  const { clock } = await startedWith($, on, atAzalea({ forgeWork: { roles: { steel: PICKED } } }), {}, { now: NOON })
  await turn($, clock)
  const bag = await mount($, 'bag', 'Bag')
  await bag.press({ key: 'tab-fold-bag-workshop', in: 'tab-fold-bag-workshop' })
  await clock.advance(100)
  const drawn = JSON.stringify(await bag.drawn())
  expect(drawn).toContain("⚒️ Kurt's forge · ")
  expect(drawn).toContain('At the fire now: Magneton')
  expect(drawn).toContain('kurt-forge-mode:steel:auto')
  await bag.press({ key: 'kurt-forge-register-fold:steel', in: 'kurt-forge-register-fold-steel' })
  await clock.advance(100)
  expect(JSON.stringify(await bag.drawn())).toContain('⚙️ strength · 🔥 stamina · 😴 rest · 🎯 knack')
})

test("an item's card and Kurt's workshop never open at once in the Bag, as both could draw past what a drawing may hold", { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, atAzalea({ bag: { 'Rare Candy': 2 } }), {}, { now: NOON })
  const bag = await mount($, 'bag', 'Bag')
  await bag.press({ key: 'tab-fold-bag-workshop', in: 'tab-fold-bag-workshop' })
  await clock.advance(100)
  expect(saved.tabsOpen).toContain('bag-workshop')
  await clickSpot(bag, 'bag-training-pick-rarecandy')
  await clock.advance(100)
  expect(saved.tabsOpen ?? []).not.toContain('bag-workshop')
  expect(JSON.stringify(await bag.drawn())).toContain('bag-use-rarecandy')
  await bag.press({ key: 'tab-fold-bag-workshop', in: 'tab-fold-bag-workshop' })
  await clock.advance(100)
  expect(JSON.stringify(await bag.drawn())).not.toContain('bag-use-rarecandy')
})

test('in Cozy mode the forge is set aside', async ($, on) => {
  const { saved, clock } = await startedWith($, on, atAzalea({ forgeWork: nearlyMade(), mode: 'cozy' }), {}, { now: NOON })
  await turn($, clock)
  expect(saved.forgeWork.made.total).toBe(0)
  expect(await run($, 'forge')).toContain('Cozy mode')
})
