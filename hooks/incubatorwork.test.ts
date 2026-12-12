import { test, expect } from '../tests/kit.ts'
import { ANSWERED, nodesOf, propsOf, run } from '../tests/helpers.ts'
import { mount, startedWith, textOf } from '../tests/desktop.ts'
import { roomOf } from '../tests/labscene.ts'
import { INCUBATOR_JOBS, INCUBATOR_ROLES, incubatorWorkOf, rarerChance, rarerTier, sharesType, turnsCounted, twiceChance, warmthMore } from './incubatorwork.js'
import { incubatorPerks, INCUBATOR_MS, oakEgg } from './labwork.js'
import { tierOf } from './dex.js'

// Professor Oak's incubator's helpers from your Box: Fire mons warming its Egg, Electric mons
// powering it while it stands empty

const NOON = new Date(2026, 10, 20, 12).getTime()
const FED = { food: { value: 90, at: 0 }, happiness: { value: 90, at: 0 } }
const HAUNTER = { xp: 21333, ...FED }
// Mons in the Box out of the party, Oak's specimen asked for today already so none is away at his Lab
const withMons = (...names: string[]) => ({ partyPicks: [], specimen: { last: '2026-11-20' }, stats: { haunter: HAUNTER, ...Object.fromEntries(names.map((name) => [name, { xp: 1000, ...FED }])) } })
const VULPIX_EGG = { mon: 'vulpix', key: 'vulpix', tier: 'common', variant: 'default', steps: 0, total: 300 }
const PIDGEY_EGG = { mon: 'pidgey', key: 'pidgey', tier: 'common', variant: 'default', steps: 0, total: 300 }
const RATTATA_EGG = { mon: 'rattata', key: 'rattata', tier: 'common', variant: 'default', steps: 10, total: 300 }
const HOUR = 3600000
const OPEN = { trainerLevel: 10, showAll: false, mode: 'trainer' }
// A turn of 30 seconds' work, the session's clock moved on first
async function turn($, clock) {
  await clock.advance(30000)
  await $.turn.complete(ANSWERED)
}
const notes = (saved) => (saved.journal ?? []).map((e) => e.text)
const FRESH = { helper: null, auto: true, helpers: {} }
const buttonsOf = (tree, prefix: string) => propsOf(nodesOf(tree).find((n) => n.type === 'Client' && propsOf(n).props?.buttons?.some((b) => b.key.startsWith(prefix))) ?? { props: { props: { buttons: [] } } }).props.buttons
const near = (n: number) => Math.round(n * 1000) / 1000

test('each helper works by its gifts: a Fire mon warms faster, an Egg of its type faster still, and more beside an Electric mon', () => {
  // Growlithe, power 2: 1.4 times as fast, a quarter more on a Vulpix Egg, a tenth more powered
  expect(near(warmthMore(FRESH, 'growlithe', { mon: 'pidgey' }, false))).toBe(1.4)
  expect(near(warmthMore(FRESH, 'growlithe', VULPIX_EGG, false))).toBe(1.65)
  expect(near(warmthMore(FRESH, 'growlithe', VULPIX_EGG, true))).toBe(1.75)
  // Pikachu, power 2: an empty turn counts twice 40% of the time, a tier rarer 20%
  expect(near(twiceChance(FRESH, 'pikachu'))).toBe(0.4)
  expect(near(rarerChance(FRESH, 'pikachu'))).toBe(0.2)
  expect([turnsCounted({ state: FRESH, name: 'pikachu' }, 0), turnsCounted({ state: FRESH, name: 'pikachu' }, 0.39), turnsCounted({ state: FRESH, name: 'pikachu' }, 0.4), turnsCounted(null, 0)]).toEqual([2, 2, 1, 1])
  expect([rarerTier('common', false), rarerTier('uncommon', false), rarerTier('uncommon', true), rarerTier('rare', true)]).toEqual(['uncommon', 'uncommon', 'rare', 'rare'])
  expect(sharesType('charizard', 'pidgey')).toBe(true)
  expect(sharesType('magnemite', 'pikachu')).toBe(true)
  expect(sharesType('ponyta', 'pikachu')).toBe(false)
  // The registers: the Fire and Electric kinds of gens 1 and 2; tiring in hours of work and in
  // turns, and resting 6 to 30 hours
  expect(Object.keys(INCUBATOR_JOBS.fire.kinds)).toHaveLength(22)
  expect(Object.keys(INCUBATOR_JOBS.electric.kinds)).toHaveLength(17)
  expect([INCUBATOR_JOBS.fire.staminaOf('magby'), INCUBATOR_JOBS.fire.staminaOf('magcargo')]).toEqual([6 * 3600000, 14 * 3600000])
  expect([INCUBATOR_JOBS.electric.staminaOf('pichu'), INCUBATOR_JOBS.electric.restOf('pichu'), INCUBATOR_JOBS.electric.restOf('magneton')]).toEqual([30, 6 * 3600000, 24 * 3600000])
})

test("the helpers' work as saved: each role sound, a later version's fields kept, kinds of another role left out", () => {
  expect(incubatorWorkOf(undefined)).toEqual({ roles: { fire: FRESH, electric: FRESH } })
  const saved = { roles: { fire: { helper: 'ponyta', auto: false, helpers: { ponyta: { dug: 10, at: 5, total: 10 }, pikachu: { dug: 1, at: 5, total: 1 } } } }, later: 7 }
  const work = incubatorWorkOf(saved)
  expect(work.later).toBe(7)
  expect(work.roles.fire).toEqual({ helper: 'ponyta', auto: false, helpers: { ponyta: { dug: 10, at: 5, total: 10 } } })
  expect(work.roles.electric).toEqual(FRESH)
  expect(INCUBATOR_ROLES).toEqual(['fire', 'electric'])
})

test("an Electric helper powering it makes Oak's own Egg one of its types now and then, else a tier rarer more often, rare only once the incubator takes rare Eggs", () => {
  const perks = incubatorPerks(0)
  const eggs = (powering, upgrades = perks) => Array.from({ length: 3000 }, () => oakEgg({}, upgrades, powering, true))
  const share = (list, has) => list.filter(has).length / list.length
  const alone = eggs(null)
  // Once in three, a mon sharing a type with Pikachu
  const electric = (egg) => sharesType('pikachu', egg.mon)
  expect(share(eggs({ state: FRESH, name: 'pikachu' }), electric)).toBeGreaterThan(share(alone, electric) + 0.2)
  // Zapdos, power 5, makes it a tier rarer 35% of the time, its kin with a rare kind among them,
  // none rare before the upgrade and each Egg of its own mon's tier
  const zapdos = eggs({ state: FRESH, name: 'zapdos' })
  const uncommon = (egg) => egg.tier === 'uncommon'
  expect(share(zapdos, uncommon)).toBeGreaterThan(share(alone, uncommon) + 0.1)
  expect(zapdos.every((egg) => egg.tier !== 'rare' && tierOf(egg.mon) === egg.tier)).toBe(true)
  expect(eggs({ state: FRESH, name: 'zapdos' }, incubatorPerks(100)).some((egg) => egg.tier === 'rare')).toBe(true)
})

test('a Fire helper warms the Egg faster as your work goes on, faster still one of its type, and the Egg comes to you with its name, told at its hatch', async ($, on) => {
  // 30 seconds of work warm a Vulpix Egg 49.5 seconds with Growlithe, but 42 with no type shared:
  // 45 seconds short is reached only with it
  const incubator = { egg: VULPIX_EGG, worked: INCUBATOR_MS.common - 45000, empty: 0 }
  const { saved, clock } = await startedWith($, on, { ...OPEN, ...withMons('growlithe'), incubator }, {}, { now: NOON })
  await turn($, clock)
  expect(saved.egg).toMatchObject({ mon: 'vulpix', ready: true, warmedBy: ['growlithe'] })
  expect(saved.incubatorWork.roles.fire.helpers.growlithe).toMatchObject({ dug: 30000, total: 30000 })
  expect(saved.incubatorWork.roles.electric).toEqual(FRESH)
  await run($, 'hatch')
  await clock.advance(4000)
  expect(notes(saved)).toContain("A Vulpix hatched from the Egg · warmed in Professor Oak's incubator by Growlithe")
})

test('an Electric helper beside a Fire one warming powers it, tiring a turn each turn, and the Egg warms a little faster still', async ($, on) => {
  // 52.5 seconds with Pikachu beside Growlithe, 49.5 without: 51 short is reached only with it
  const incubator = { egg: VULPIX_EGG, worked: INCUBATOR_MS.common - 51000, empty: 0 }
  const { saved, clock } = await startedWith($, on, { ...OPEN, ...withMons('growlithe', 'pikachu'), incubator }, {}, { now: NOON })
  await turn($, clock)
  expect(saved.egg).toMatchObject({ mon: 'vulpix', ready: true })
  expect(saved.incubatorWork.roles.electric.helpers.pikachu).toMatchObject({ dug: 1, total: 1 })
})

test('a Fire helper tiring within a turn warms at its pace only as far as its strength lasts, the rest at yours', async ($, on) => {
  const pace = INCUBATOR_JOBS.fire.paceOf(FRESH, 'magby')
  const fire = { helper: null, auto: true, helpers: { magby: { dug: INCUBATOR_JOBS.fire.staminaOf('magby') - 1000, at: NOON, total: 1000 } } }
  const { saved, clock } = await startedWith($, on, { ...OPEN, ...withMons('magby'), incubator: { egg: PIDGEY_EGG, worked: 0, empty: 0 }, incubatorWork: { roles: { fire } } }, {}, { now: NOON })
  await turn($, clock)
  expect(Math.round(saved.incubator.worked)).toBe(Math.round(29000 + 1000 * pace))
  expect(saved.incubatorWork.roles.fire.helpers.magby.dug).toBe(INCUBATOR_JOBS.fire.staminaOf('magby'))
})

test('without a helper the Egg warms by your work alone, an Electric mon idle with no Fire one warming, and none is named at its hatch', async ($, on) => {
  const incubator = { egg: VULPIX_EGG, worked: INCUBATOR_MS.common - 40000, empty: 0 }
  const { saved, clock } = await startedWith($, on, { ...OPEN, ...withMons('pidgey', 'pikachu'), incubator }, {}, { now: NOON })
  await turn($, clock)
  expect(saved.egg ?? null).toBeNull()
  expect(saved.incubator).toMatchObject({ worked: INCUBATOR_MS.common - 10000, warmers: [] })
  expect(saved.incubatorWork?.roles?.electric?.helpers?.pikachu).toBeUndefined()
  const lab = textOf(await (await mount($, 'lab', "Professor Oak's Lab", 80)).drawn())
  expect(lab).toContain('⏸️ Nothing to power now: the helpers wait for the incubator to stand empty, or for a warmer beside them.')
})

test('with its Egg ready and one carried, the incubator holds no helper, its Lab section saying they wait, and the Egg comes later with who warmed it', async ($, on) => {
  const incubator = { egg: VULPIX_EGG, worked: INCUBATOR_MS.common - 45000, empty: 0 }
  const { saved, clock } = await startedWith($, on, { ...OPEN, ...withMons('growlithe'), egg: RATTATA_EGG, incubator }, {}, { now: NOON })
  await turn($, clock)
  expect(saved.incubator).toMatchObject({ worked: INCUBATOR_MS.common, warmers: ['growlithe'] })
  expect(saved.egg.mon).toBe('rattata')
  // Ready, it has nothing to warm: no work done, nobody held from the other jobs
  const before = saved.incubatorWork.roles.fire.helpers.growlithe
  await turn($, clock)
  expect(saved.incubatorWork.roles.fire.helpers.growlithe).toEqual(before)
  const lab = textOf(await (await mount($, 'lab', "Professor Oak's Lab", 80)).drawn())
  expect(lab).toContain('⏸️ Nothing to warm now: the helpers wait for an Egg in the incubator.')
  // Once none is carried it comes, still naming Growlithe
  delete saved.egg
  await turn($, clock)
  expect(saved.egg).toMatchObject({ mon: 'vulpix', ready: true, warmedBy: ['growlithe'] })
})

test('an Electric helper powers the empty incubator a turn at a time, tiring by the turns and resting once spent', async ($, on) => {
  const stamina = INCUBATOR_JOBS.electric.staminaOf('pikachu')
  const electric = { helper: null, auto: true, helpers: { pikachu: { dug: stamina - 2, at: NOON, total: 10 } } }
  const { saved, clock } = await startedWith($, on, { ...OPEN, ...withMons('pikachu'), incubator: { egg: null, worked: 0, empty: 0 }, incubatorWork: { roles: { electric } } }, {}, { now: NOON })
  await turn($, clock)
  expect(saved.incubatorWork.roles.electric.helpers.pikachu).toMatchObject({ dug: stamina - 1, total: 11 })
  await turn($, clock)
  expect(saved.incubatorWork.roles.electric.helpers.pikachu).toMatchObject({ dug: stamina, total: 12 })
  // Spent, it rests: the next turn counts once, by your work alone
  const empty = saved.incubator.empty
  await turn($, clock)
  expect(saved.incubatorWork.roles.electric.helpers.pikachu.total).toBe(12)
  expect(saved.incubator.empty).toBe(empty + 1)
})

test("a helper's rank reached is told in the Journal", async ($, on) => {
  const fire = { helper: null, auto: true, helpers: { growlithe: { dug: 0, at: NOON, total: 20 * HOUR - 10000 } } }
  const { saved, clock } = await startedWith($, on, { ...OPEN, ...withMons('growlithe'), incubator: { egg: PIDGEY_EGG, worked: 0, empty: 0 }, incubatorWork: { roles: { fire } } }, {}, { now: NOON })
  await turn($, clock)
  expect(notes(saved)).toContain("🥚 Growlithe rises to Lab assistant at Professor Oak's incubator!")
})

test('a helper evolving helps on as what it became, and the Egg it warmed names it once so', { timeoutMs: 60000 }, async ($, on) => {
  const stats = { haunter: HAUNTER, charmander: { xp: 16 ** 3, caught: true, ...FED, evolveOwed: 'charmeleon' } }
  const fire = { helper: 'charmander', auto: false, helpers: { charmander: { dug: 0, at: 0, total: 50 } } }
  const incubator = { egg: PIDGEY_EGG, worked: 0, empty: 0, warmers: ['charmander', 'growlithe'] }
  const { saved, clock } = await startedWith($, on, { ...OPEN, stats, partyPicks: [], mon: 'charmander', incubatorWork: { roles: { fire } }, incubator }, {}, { now: NOON })
  await clock.advance(30000)
  expect(saved.stats.charmeleon).toBeDefined()
  expect(saved.incubatorWork.roles.fire).toMatchObject({ helper: 'charmeleon', auto: false, helpers: { charmeleon: { total: 50 } } })
  expect(saved.incubator.warmers).toEqual(['charmeleon', 'growlithe'])
})

test("the Lab shows the incubator's helpers in a frame each, picked with radio buttons, and draws them beside it", async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...OPEN, ...withMons('ponyta', 'growlithe'), incubator: { egg: PIDGEY_EGG, worked: 0, empty: 0 } }, {}, { now: NOON })
  await clock.advance(30000)
  const tab = await mount($, 'lab', "Professor Oak's Lab", 80)
  const drawn = await tab.drawn()
  expect(textOf(drawn)).toContain('🧑‍🔬 Helpers from your Box')
  expect(textOf(drawn)).toContain('🔥 Warming · The Egg in the incubator warms faster, an Egg of a mon sharing a type with the helper faster still.')
  expect(textOf(drawn)).toContain('An Electric mon in your Box, out of your party, could power the incubator.')
  expect(buttonsOf(drawn, 'incubator-mode:fire:').map((b) => b.label)).toEqual(['● 🔄 Take turns by themselves', '○ ✋ Picked by hand', '○ 🚫 No helper'])
  await tab.press({ key: 'incubator-mode:fire:manual', in: 'incubator-mode-fire' })
  await clock.advance(100)
  expect(saved.incubatorWork.roles.fire.auto).toBe(false)
  await tab.press({ key: 'incubator-help:fire:ponyta', in: 'incubator-help-fire' })
  await clock.advance(100)
  expect(saved.incubatorWork.roles.fire.helper).toBe('ponyta')
  expect(textOf(await tab.drawn())).toContain('🔥 Warming the Egg now: Ponyta')
  expect(buttonsOf(await tab.drawn(), 'incubator-register-fold:fire').map((b) => b.label)).toEqual(["▸ 📒 Warmers' register 2/22"])
  await tab.press({ key: 'incubator-register-fold:fire', in: 'incubator-register-fold-fire' })
  await clock.advance(100)
  const open = textOf(await tab.drawn())
  expect(open).toContain('🔥 warmth · 🪵 embers · 😴 rest · 🎯 favorite Eggs')
  expect(open).toMatch(/Ponyta · Novice 🔥\n {3}🔥 [▰▱]{5} {2}🪵 [▰▱]{5} {2}😴 [▰▱]{5} {2}🎯 Fire/)
  const framed = nodesOf(await tab.drawn()).filter((n) => n.type === 'Box' && propsOf(n).borderColor === 'suggestion').map((n) => textOf(n))
  expect(framed).toHaveLength(1)
  expect(framed[0]).toMatch(/^Ponyta · Novice 🔥\n/)
  expect(buttonsOf(await tab.drawn(), 'incubator-register-sort:fire:').map((b) => b.label)).toEqual(['● 📖 Pokédex', '○ 🔥 Warmth', '○ 🪵 Embers', '○ 😴 Rest', '○ 🏅 Rank'])
  // The helpers at work stand beside the incubator in the picture
  const incubator = { egg: VULPIX_EGG, share: 0.5, level: 0 }
  expect(roomOf({ incubator, helpers: [{ role: 'fire', name: 'ponyta', variant: 'default' }] }).front).not.toBe(roomOf({ incubator }).front)
  expect(roomOf({ incubator, helpers: [{ role: 'electric', name: 'pikachu', variant: 'default' }] }).front).not.toBe(roomOf({ incubator }).front)
})

test('/pokemon incubator tells each role, picks its helpers, and lists its register', async ($, on) => {
  const { saved } = await startedWith($, on, { trainerLevel: 10, showAll: false, mode: 'trainer', ...withMons('magnemite') }, {}, { now: NOON })
  expect(await run($, 'incubator')).toContain("⚡ Powering · While the incubator stands empty, Oak's own Egg comes sooner")
  expect(await run($, 'incubator water')).toBe('The incubator has two roles: fire, electric.')
  expect(await run($, 'incubator electric list')).toContain('⚡ power · 🔋 charge · 😴 rest · 🎯 favorite Eggs')
  expect(await run($, 'incubator electric magnemite')).toBe('Magnemite helps at the incubator now.')
  expect(saved.incubatorWork.roles.electric).toMatchObject({ helper: 'magnemite', auto: false })
  expect(await run($, 'incubator fire auto')).toBe("A Fire mon in your Box, out of your party, could warm the incubator's Egg.")
  expect(await run($, 'incubator electric none')).toContain('🚫 No helper: /pokemon incubator electric auto')
})

test('in Cozy mode no helper works at the incubator', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { trainerLevel: 10, showAll: false, mode: 'cozy', ...withMons('growlithe'), incubator: { egg: VULPIX_EGG, worked: 0, empty: 0 } }, {}, { now: NOON })
  await turn($, clock)
  expect(saved.incubatorWork).toBeUndefined()
  expect(await run($, 'incubator')).toContain('Cozy mode')
})
