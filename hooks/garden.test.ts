import { test, expect, mock } from '../tests/kit.ts'
import { bedsOf, GARDEN_BERRIES, gardenOf, harvestMore, juiceOf, pickSeed, stageOf, toNextBed, WATER_UNITS, weatherMore, withWater } from './garden.js'
import { gardenMovingSvg, gardenRoom, lanternSvg } from './garden-art.js'
import { gardenWorkOf, nightChance, NIGHT_KINDS, ROLE_JOBS, ROLES, scaresOff, seedMore, twiceChance, waterMore } from './gardenwork.js'
import { S } from './state.js'
import { atWork } from './status.js'
import { ranchCandidates } from './ranch.js'
import { digOf } from './ruinsdig.js'
import { settleDigHelper } from './play/ruinsdig.js'
import { nightOdds, settleGardenHelpers } from './play/gardenwork.js'
import { nightPick } from './play/spawning.js'
import { ANSWERED, HOUR, MINUTE, nodesOf, propsOf, working } from '../tests/helpers.ts'
import { followerOf, GARDEN_GUESTS, GUEST_SLOT_MS, GUEST_STAY_MS, guestAt, guestOf, spearowRoll, spearowSnatches } from './gardenguests.js'
import { dayKey } from './dates.js'
import { textOf } from '../tests/desktop.ts'
import { momCall } from './calls.js'
import { seasonOf } from './weather.js'
import { furtherHerbarium, herbariumNews, herbariumOf, withPicks } from './herbarium.js'
import { cardHtml } from './card.js'
import { detailLines } from './play/roompane.js'

const STATS = { haunter: { xp: 21333, food: { value: 50, at: 0 }, happiness: { value: 90, at: 0 } } }
const TAB = { title: 'Garden', isFocused: false, bodyColumns: 60, placement: 'tab', scroll: { offset: 0, bodyRows: 40 }, view: {} }

// A session showing Haunter on the desktop, whose Bash calls work but for `false`, its clock at
// now: the test clock's start, in winter, or a summer's day where the season would change the sums
const SUMMER = new Date(2026, 6, 1, 12).getTime()
async function startedWith($, on, extra: Record<string, unknown> = {}, now = 0) {
  const saved: Record<string, any> = { mon: 'haunter', stats: structuredClone(STATS), ...extra }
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
  on('ui.blit', () => ({ value: {} }))
  on('turn.complete', () => ({ text: '' }))
  on('agent.list', () => ({ value: [] }))
  on('tool.call', { tool: 'Bash' }, (_, e) => (e.command === 'false' ? { isError: true as const, result: 'Exit code 1', text: 'Exit code 1' } : { result: { stdout: 'ok', stderr: '', interrupted: false } }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  return { saved, toasts, clock }
}

const run = async ($, args: string) => (await $.command.run({ command: 'pokemon', args })).text
const bash = ($, command: string) => $.tool.call({ tool: 'Bash', command })

test('a garden as saved keeps its sound plots, two at first, water fills the planted ones up to ripe, and seeds come by weight', () => {
  const ORAN = GARDEN_BERRIES.oran.water
  expect(gardenOf(undefined)).toEqual({ plots: [{ berry: null, water: 0 }, { berry: null, water: 0 }], units: WATER_UNITS })
  expect(gardenOf(undefined, 20).plots).toHaveLength(3)
  // Never fewer plots than saved, whatever the berries picked say
  expect(gardenOf({ plots: [{ berry: null, water: 0 }, { berry: null, water: 0 }, { berry: 'oran', water: 5 }], units: WATER_UNITS }, 0).plots).toHaveLength(3)
  expect(gardenOf({ plots: [{ berry: 'oran', water: 999 }, { berry: 'mango', water: 3 }], units: WATER_UNITS }).plots).toEqual([{ berry: 'oran', water: 999 }, { berry: null, water: 0 }])
  const watered = withWater({ plots: [{ berry: 'oran', water: ORAN - 1 }, { berry: null, water: 0 }, { berry: 'sitrus', water: 10 }], units: WATER_UNITS }, 5)
  expect(watered).toEqual({ plots: [{ berry: 'oran', water: ORAN }, { berry: null, water: 0 }, { berry: 'sitrus', water: 15 }], units: WATER_UNITS })
  expect([0, 0.2, 0.5, 0.8].map((w) => stageOf({ berry: 'oran', water: w * ORAN }))).toEqual([1, 1, 2, 3])
  expect(stageOf({ berry: 'oran', water: ORAN })).toBe(4)
  expect(stageOf({ berry: null, water: 0 })).toBe(0)
  expect(pickSeed(0)).toBe('oran')
  expect(pickSeed(0.999)).toBe('sitrus')
  expect(Object.keys(GARDEN_BERRIES)).toEqual(['oran', 'pecha', 'razz', 'sitrus'])
})

test('auto garden plants every plot, work waters them, and a ripe one is picked into the bag and planted again', async ($, on) => {
  const { saved, toasts, clock } = await startedWith($, on, {}, SUMMER)
  await clock.advance(30000)
  expect(saved.gardenPlots.plots.every((p) => GARDEN_BERRIES[p.berry] && p.water === 0)).toBe(true)
  await bash($, 'ok')
  await bash($, 'ok')
  await bash($, 'false')
  await clock.advance(30000)
  // A new garden has its two plots
  expect(saved.gardenPlots.plots.map((p) => p.water)).toEqual([2, 2])
  saved.gardenPlots = { plots: [{ berry: 'oran', water: GARDEN_BERRIES.oran.water - 1 }, saved.gardenPlots.plots[1]], units: WATER_UNITS }
  await bash($, 'ok')
  await clock.advance(30000)
  expect(saved.bag['Oran Berry']).toBeGreaterThanOrEqual(2)
  expect(saved.gardenPlots.plots[0].water).toBe(0)
  expect(GARDEN_BERRIES[saved.gardenPlots.plots[0].berry]).toBeDefined()
  expect(toasts.find((t) => t.startsWith('🧺 You picked'))).toMatch(/^🧺 You picked [23] Oran Berries from your garden\.$/)
})

test('with auto garden off, the Garden tab plants a berry and picks the ripe ones at a press', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { autoGarden: false, garden: { plots: [{ berry: null, water: 0 }, { berry: 'pecha', water: 400 }, { berry: null, water: 0 }] } })
  await clock.advance(30000)
  // Nothing to write yet, the garden as the version before saved it
  expect(saved.gardenPlots).toBeUndefined()
  const tab = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'garden', props: TAB })
  await tab.press({ key: 'garden-plant-razz', in: 'garden-plant' })
  expect(saved.gardenPlots.plots[0]).toEqual({ berry: 'razz', water: 0 })
  await tab.press({ key: 'garden-harvest', in: 'garden-harvest' })
  expect(saved.bag['Pecha Berry']).toBeGreaterThanOrEqual(2)
  // Pressed in the herbarium as auto garden's picks are
  expect(saved.gardenWork.herbarium.pecha.total).toBe(saved.bag['Pecha Berry'])
  expect(saved.gardenPlots.plots[1]).toEqual({ berry: null, water: 0 })
  expect(await run($, 'garden')).toContain(`Plot 1: Razz Berry, 0/${GARDEN_BERRIES.razz.water} 💧`)
  expect(await run($, 'autogarden')).toMatch(/^Auto garden is on/)
  expect(saved.autoGarden).toBe(true)
})

test('a feed uses a berry from the garden first, which fills twice as much', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { bag: { 'Sitrus Berry': 1 } })
  expect(await run($, 'feed')).toBe('You toss Haunter a sitrus berry 🍋 from your garden')
  expect(saved.bag).toEqual({})
  await clock.advance(10000)
  expect(saved.stats.haunter.food.value).toBeGreaterThan(85)
  // With none left, a feed tosses a berry from nowhere, as ever
  expect(await run($, 'feed')).not.toContain('from your garden')
})

test('Cozy mode sets the garden aside: work waters nothing, the feed keeps the garden berries, and the garden waits as it was', async ($, on) => {
  const garden = { plots: [{ berry: 'oran', water: 10 }, { berry: null, water: 0 }, { berry: 'razz', water: 5 }] }
  // Its own auto feed off, so the feed below is yours
  const { saved, clock } = await startedWith($, on, { ...withMons('squirtle', 'oddish'), mode: 'cozy', cozyAutos: { feed: false }, garden: structuredClone(garden), bag: { 'Oran Berry': 2 } })
  await bash($, 'ok')
  await clock.advance(30000)
  // Nothing written, not even the helpers' work, with helpers in the Box
  expect(saved.garden).toEqual(garden)
  expect(saved.gardenPlots).toBeUndefined()
  expect(saved.gardenWork).toBeUndefined()
  expect(await run($, 'garden')).toBe('The garden and its berries are set aside in Cozy mode. /pokemon mode trainer brings them back as they were.')
  await run($, 'feed')
  expect(saved.bag['Oran Berry']).toBe(2)
  const tab = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'garden', props: TAB })
  expect(JSON.stringify(await tab.drawn())).toContain('The garden and its berries are set aside in Cozy mode.')
})

// The garden's helpers and its beds
const FED = { food: { value: 90, at: 0 }, happiness: { value: 90, at: 0 } }
const withMons = (...names: string[]) => ({ partyPicks: [], stats: { ...structuredClone(STATS), ...Object.fromEntries(names.map((name) => [name, { xp: 1000, ...FED }])) } })
const NEW_WORK = gardenWorkOf(undefined, undefined)
const near = (n: number) => Math.round(n * 1000) / 1000
// Long enough for the helpers' work, due, to be saved
const SAVED_MS = 5 * 60 * 1000
const buttonsOf = (tree, prefix: string) => propsOf(nodesOf(tree).find((n) => n.type === 'Client' && propsOf(n).props?.buttons?.some((b) => b.key.startsWith(prefix))) ?? { props: { props: { buttons: [] } } }).props.buttons

test('the berries picked grow the garden a plot at a time, from two to six', () => {
  expect([0, 19, 20, 59, 60, 119, 120, 200, 999].map(bedsOf)).toEqual([2, 2, 3, 3, 4, 4, 5, 6, 6])
  expect([0, 25, 199, 200].map(toNextBed)).toEqual([20, 35, 1, null])
  // The helpers' work as saved: every role taking turns with none picked yet, nothing picked, and with
  // none saved, counted as the berries the garden's plots take
  expect(NEW_WORK).toEqual({ picked: 0, roles: Object.fromEntries(ROLES.map((role) => [role, { helper: null, auto: true, helpers: {} }])), scarecrow: null, guest: null, herbarium: {} })
  const empty = { berry: null, water: 0 }
  // A version before's three plots count as four's berries, so its garden gives about what it gave
  expect(gardenWorkOf('garbage', { plots: [empty, empty, empty] }).picked).toBe(60)
  expect(gardenWorkOf(undefined, { plots: [empty, empty, empty, empty, empty], units: WATER_UNITS }).picked).toBe(120)
  expect(gardenWorkOf(undefined, { plots: [empty, empty], units: WATER_UNITS }).picked).toBe(0)
  expect(gardenWorkOf(undefined, undefined).picked).toBe(0)
  expect(gardenWorkOf({ picked: 64.7 }, { plots: [] }).picked).toBe(64)
  expect(gardenWorkOf({ picked: 'x' }, { plots: [], units: WATER_UNITS }).picked).toBe(0)
})

test('each role does its part by its helper: water a plot takes faster, rarer seeds, ripe plots giving twice', () => {
  const { water, grass, bug } = NEW_WORK.roles
  // Squirtle waters faster, Oran Berries, its favorite, a quarter faster still
  expect(near(waterMore(water, 'squirtle')('pecha'))).toBe(1.14)
  expect(near(waterMore(water, 'squirtle')('oran'))).toBe(1.39)
  // Bulbasaur picks Oran Berries twice as often, the rarer ones by its power
  expect(seedMore(grass, 'bulbasaur')('oran')).toBe(2)
  expect(seedMore(grass, 'bulbasaur')('pecha')).toBe(1)
  expect(near(seedMore(grass, 'bulbasaur')('razz'))).toBe(1.3)
  expect(pickSeed(0.999, seedMore(grass, 'venusaur'))).toBe('sitrus')
  // Butterfree has a ripe plot give twice now and then, Pecha Berries, its favorite, more often
  expect(near(twiceChance(bug, 'butterfree', 'oran'))).toBe(0.18)
  expect(near(twiceChance(bug, 'butterfree', 'pecha'))).toBe(0.27)
})

test('a garden saved before it grew keeps its three plots as far along, its water four times over, and starts with four plots', async ($, on) => {
  const old = { plots: [{ berry: 'oran', water: 100 }, { berry: 'pecha', water: 400 }, { berry: null, water: 0 }] }
  const { saved, clock } = await startedWith($, on, { autoGarden: false, garden: structuredClone(old) }, SUMMER)
  await bash($, 'ok')
  await clock.advance(30000)
  const grown = { plots: [{ berry: 'oran', water: 401 }, { berry: 'pecha', water: GARDEN_BERRIES.pecha.water }, { berry: null, water: 0 }, { berry: null, water: 0 }], units: WATER_UNITS }
  expect(saved.gardenPlots).toEqual(grown)
  expect(saved.garden).toEqual(old)
  expect(await run($, 'garden')).toContain('🌱 Plots 4/6 · 60 more berries picked grow the next')
  // A session of the version before, still open, writing its garden changes nothing of today's
  saved.garden = { plots: [{ berry: 'sitrus', water: 3 }, { berry: null, water: 0 }, { berry: null, water: 0 }] }
  await bash($, 'ok')
  await clock.advance(30000)
  expect(saved.gardenPlots.plots[0]).toEqual({ berry: 'oran', water: 402 })
})

test('the berries picked grow a new plot, told, and the garden saved with it empty', async ($, on) => {
  const ripe = { berry: 'pecha', water: GARDEN_BERRIES.pecha.water }
  const { saved, toasts, clock } = await startedWith($, on, { autoGarden: false, gardenWork: { picked: 18 }, gardenPlots: { plots: [ripe, ripe], units: WATER_UNITS } })
  await clock.advance(30000)
  const tab = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'garden', props: TAB })
  expect(textOf(await tab.drawn())).toContain('🌱 Plots 2/6 · 2 more berries picked grow the next')
  await tab.press({ key: 'garden-harvest', in: 'garden-harvest' })
  expect(saved.gardenWork.picked).toBeGreaterThanOrEqual(22)
  expect(saved.gardenPlots.plots).toEqual([{ berry: null, water: 0 }, { berry: null, water: 0 }, { berry: null, water: 0 }])
  expect(toasts).toContain('🌱 Your garden grew a new plot: 3 of 6 now!')
  expect(saved.journal.some((entry) => JSON.stringify(entry).includes('Your garden grew a new plot: 3 of 6 now!'))).toBe(true)
})

test('a Water mon from the Box steps in by itself and waters faster, its favorite berry faster still', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...withMons('squirtle'), autoGarden: false, gardenWork: { picked: 0 }, gardenPlots: { plots: [{ berry: 'oran', water: 0 }, { berry: 'pecha', water: 0 }], units: WATER_UNITS } }, SUMMER)
  await bash($, 'ok')
  await bash($, 'ok')
  await clock.advance(SAVED_MS)
  const more = waterMore(NEW_WORK.roles.water, 'squirtle')
  expect(near(saved.gardenPlots.plots[0].water)).toBe(near(2 * more('oran')))
  expect(near(saved.gardenPlots.plots[1].water)).toBe(near(2 * more('pecha')))
  expect(saved.gardenWork.roles.water).toMatchObject({ helper: 'squirtle', auto: true })
  expect(saved.gardenWork.roles.water.helpers.squirtle.total).toBe(2)
  expect(await run($, 'garden')).toContain('💧 Watering now: Squirtle')
})

test('a Bug mon pollinating has a ripe plot give twice its berries now and then', async ($, on) => {
  const ripe = { berry: 'pecha', water: GARDEN_BERRIES.pecha.water }
  const { saved, toasts, clock } = await startedWith($, on, { ...withMons('butterfree'), autoGarden: false, gardenWork: { picked: 200 }, gardenPlots: { plots: [ripe, ripe], units: WATER_UNITS } })
  await clock.advance(30000)
  const tab = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'garden', props: TAB })
  // Its favorite's two ripe plots picked over and over, more than a chance in three each of giving twice
  const twice = () => toasts.find((line) => line.includes('Pollinated'))
  for (let i = 0; i < 30 && !twice(); i++) {
    await tab.press({ key: 'garden-harvest', in: 'garden-harvest' })
    saved.gardenPlots = { plots: [ripe, ripe], units: WATER_UNITS }
  }
  expect(twice()).toMatch(/^🧺 You picked [46] Pecha Berries from your garden\. Pollinated: twice the berries!$/)
})

test("the Garden tab picks each role's helpers with radio buttons, draws them at work in the scene, and folds each register open", async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...withMons('squirtle', 'wartortle', 'oddish'), autoGarden: false, gardenWork: { picked: 0 } })
  await clock.advance(30000)
  const tab = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'garden', props: TAB })
  const drawn = await tab.drawn()
  expect(textOf(drawn)).toContain("💧 Watering · The plots grow faster, the helper's favorite berry faster still.")
  expect(textOf(drawn)).toContain('A Bug mon in your Box, out of your party, could pollinate the garden.')
  expect(buttonsOf(drawn, 'garden-mode:water:').map((b) => b.label)).toEqual(['● 🔄 Take turns by themselves', '○ ✋ Picked by hand', '○ 🚫 No helper'])
  expect(buttonsOf(drawn, 'garden-mode:bug:')).toEqual([])
  await tab.press({ key: 'garden-mode:water:manual', in: 'garden-mode-water' })
  await clock.advance(100)
  expect(saved.gardenWork.roles.water.auto).toBe(false)
  const byHand = await tab.drawn()
  expect(buttonsOf(byHand, 'garden-help:water:').map((b) => b.label.split(' ').slice(0, 2).join(' '))).toEqual(['○ Squirtle', '● Wartortle'])
  await tab.press({ key: 'garden-help:water:squirtle', in: 'garden-help-water' })
  await clock.advance(100)
  expect(saved.gardenWork.roles.water.helper).toBe('squirtle')
  const working = await tab.drawn()
  expect(textOf(working)).toContain('💧 Watering now: Squirtle')
  expect(propsOf(nodesOf(working).find((n) => n.type === 'Svg' && propsOf(n).isInteractive)).source).toContain('animateTransform')
  expect(textOf(working)).not.toContain('💧 watering power · 🪣 water supply')
  expect(buttonsOf(working, 'garden-register-fold:water').map((b) => b.label)).toEqual(["▸ 📒 Waterers' register 2/50"])
  await tab.press({ key: 'garden-register-fold:water', in: 'garden-register-fold-water' })
  await clock.advance(100)
  const open = textOf(await tab.drawn())
  expect(open).toContain('💧 watering power · 🪣 water supply · 😴 rest · 🎯 favorite')
  expect(open).toMatch(/Squirtle · Novice 💧\n {3}💧 [▰▱]{5} {2}🪣 [▰▱]{5} {2}😴 [▰▱]{5} {2}🎯 Oran Berry/)
  // The one working framed in the register, the rest not
  const framed = nodesOf(await tab.drawn()).filter((n) => n.type === 'Box' && propsOf(n).borderColor === 'suggestion').map((n) => textOf(n))
  expect(framed).toHaveLength(1)
  expect(framed[0]).toMatch(/^Squirtle · Novice 💧\n/)
  expect(buttonsOf(await tab.drawn(), 'garden-register-sort:water:').map((b) => b.label)).toEqual(['● 📖 Pokédex', '○ 💧 Watering power', '○ 🪣 Water supply', '○ 😴 Rest', '○ 🎯 Favorite', '○ 🏅 Rank'])
  expect(await run($, 'garden bug list')).toContain('🐝 pollinating power · 🦋 wings · 😴 rest · 🎯 favorite')
  expect(open).toContain('48 more Water kinds still to find for the register.')
  // One fold of the garden open at a time: the herbarium opened shuts the register
  await tab.press({ key: 'garden-register-fold:herbarium', in: 'garden-herbarium-fold' })
  await clock.advance(100)
  expect(textOf(await tab.drawn())).not.toContain('💧 watering power · 🪣 water supply')
  await tab.press({ key: 'garden-register-fold:water', in: 'garden-register-fold-water' })
  await clock.advance(100)
  await tab.press({ key: 'garden-mode:water:none', in: 'garden-mode-water' })
  await clock.advance(100)
  expect(saved.gardenWork.roles.water).toMatchObject({ auto: false, helper: null })
})

test('/pokemon garden picks a helper for a role, has them take turns, or none, and lists its register', async ($, on) => {
  const { saved } = await startedWith($, on, withMons('oddish', 'bulbasaur'))
  expect(await run($, 'garden grass Bulbasaur')).toBe('Bulbasaur helps in the garden now.')
  expect(saved.gardenWork.roles.grass).toMatchObject({ helper: 'bulbasaur', auto: false })
  expect(await run($, 'garden grass pikachu')).toBe("pikachu can't help in that role now: a mon of the role's type in your Box can, while it's out of your party, off the show, at no other job, and not down.")
  expect(await run($, 'garden grass auto')).toContain('🔄 They take turns by themselves')
  expect(await run($, 'garden grass none')).toContain('🚫 No helper')
  expect(saved.gardenWork.roles.grass).toMatchObject({ helper: null, auto: false })
  expect(await run($, 'garden water auto')).toBe('A Water mon in your Box, out of your party, could water the garden.')
  expect(await run($, 'garden grass list')).toContain("📒 Seed pickers' register 2/24")
  expect(await run($, 'garden fire')).toBe('The garden has four roles: water, grass, bug, night.')
})

test('one mon, one job: a mon helping at the dig is no helper in the garden', async ($, on) => {
  const open = { unown: { caught: { a: 1 }, shown: 'a', fullAt: null }, dex: { kabuto: { seen: 1, caught: 1 }, unown: { seen: 1, caught: 1 } }, mode: 'trainer', trainerLevel: 6 }
  await startedWith($, on, { ...withMons('wooper'), ...open, alphDig: { worked: 0, helper: 'wooper', auto: false, finds: [] } })
  expect(await run($, 'dig')).toContain('Digging now: Wooper')
  expect(await run($, 'garden water')).toContain('A Water mon in your Box, out of your party, could water the garden.')
  expect(await run($, 'garden water wooper')).toContain("wooper can't help in that role now")
})

test("the garden's scene draws as many beds as it has, and its helpers at work, sparkling once all three are", () => {
  const plots = (n: number) => Array.from({ length: n }, () => ({ berry: 'oran', water: 0 }))
  expect(gardenRoom({ sky: 'day', plots: plots(2) }).back).not.toBe(gardenRoom({ sky: 'day', plots: plots(6) }).back)
  expect(gardenMovingSvg({ workers: {}, rain: false })).toBeNull()
  const two = gardenMovingSvg({ workers: { water: 'squirtle', grass: 'oddish' }, rain: false })
  // The pollinator flies lower over a garden of only its front row
  expect(gardenMovingSvg({ workers: { bug: 'butterfree' }, rain: false, beds: 3 })).not.toBe(gardenMovingSvg({ workers: { bug: 'butterfree' }, rain: false, beds: 6 }))
  const three = gardenMovingSvg({ workers: { water: 'squirtle', grass: 'oddish', bug: 'butterfree' }, rain: false })
  expect(two).toContain('animateTransform')
  expect(three.length).toBeGreaterThan(two.length + 100)
})

test('each kind of berry gives as many as its rarity earns, the rarer more for their water', () => {
  expect(Object.fromEntries(Object.entries(GARDEN_BERRIES).map(([key, berry]) => [key, berry.harvest]))).toEqual({ oran: [2, 3], pecha: [2, 3], razz: [5, 6], sitrus: [9, 11] })
  expect(WATER_UNITS).toBe(4)
  expect(ROLE_JOBS.water.staminaOf('squirtle')).toBeGreaterThanOrEqual(400)
})

test('a Grass mon picks the seeds auto garden plants, tiring by the waterings', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...withMons('bulbasaur'), gardenWork: { picked: 0 } })
  await bash($, 'ok')
  await clock.advance(SAVED_MS)
  expect(saved.gardenPlots.plots.every((p) => GARDEN_BERRIES[p.berry])).toBe(true)
  expect(saved.gardenWork.roles.grass).toMatchObject({ helper: 'bulbasaur', auto: true })
  expect(saved.gardenWork.roles.grass.helpers.bulbasaur.total).toBe(1)
  expect(await run($, 'garden')).toContain('🌱 Picking the seeds now: Bulbasaur')
})

test('a helper tired out rests, and the next steps in', async ($, on) => {
  const stamina = ROLE_JOBS.water.staminaOf('squirtle')
  const water = { helper: 'squirtle', auto: true, helpers: { squirtle: { dug: stamina - 1, at: 0, total: stamina - 1 } } }
  const { saved, clock } = await startedWith($, on, { ...withMons('squirtle', 'wartortle'), autoGarden: false, gardenWork: { picked: 0, roles: { water } } })
  await bash($, 'ok')
  await bash($, 'ok')
  await clock.advance(SAVED_MS)
  expect(saved.gardenWork.roles.water.helper).toBe('wartortle')
  expect(saved.gardenWork.roles.water.helpers.squirtle.dug).toBe(stamina)
  expect(await run($, 'garden water')).toContain('💧 Watering now: Wartortle')
})

test('a mon of two roles, as Paras is, works the first only, the other doing without it', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...withMons('paras'), gardenWork: { picked: 0 } })
  await bash($, 'ok')
  await clock.advance(SAVED_MS)
  await bash($, 'ok')
  await clock.advance(SAVED_MS)
  expect(saved.gardenWork.roles.grass.helpers.paras.total).toBe(2)
  expect(saved.gardenWork.roles.bug.helpers.paras).toBeUndefined()
  const told = await run($, 'garden')
  expect(told).toContain('Picking the seeds now: Paras')
  expect(told).not.toContain('Pollinating now: Paras')
})

test('a helper evolving helps on as what it became, its work and its pick with it', { timeoutMs: 60000 }, async ($, on) => {
  const stats = { ...structuredClone(STATS), squirtle: { xp: 16 ** 3, caught: true, ...FED, evolveOwed: 'wartortle' } }
  const water = { helper: 'squirtle', auto: false, helpers: { squirtle: { dug: 0, at: 0, total: 50 } } }
  const { saved, clock } = await startedWith($, on, { stats, partyPicks: [], mon: 'squirtle', gardenWork: { picked: 0, roles: { water } } })
  await clock.advance(30000)
  expect(saved.stats.wartortle).toBeDefined()
  expect(saved.gardenWork.roles.water).toMatchObject({ helper: 'wartortle', auto: false, helpers: { wartortle: { total: 50 } } })
  expect(saved.gardenWork.roles.water.helpers.squirtle).toBeUndefined()
})

test('a helper evolving in Cozy mode keeps its garden work, waiting with the garden', { timeoutMs: 60000 }, async ($, on) => {
  const stats = { ...structuredClone(STATS), squirtle: { xp: 16 ** 3, caught: true, ...FED, evolveOwed: 'wartortle' } }
  const water = { helper: 'squirtle', auto: false, helpers: { squirtle: { dug: 0, at: 0, total: 50 } } }
  const { saved, clock } = await startedWith($, on, { stats, partyPicks: [], mon: 'squirtle', mode: 'cozy', gardenWork: { picked: 0, roles: { water } } })
  await clock.advance(30000)
  expect(saved.stats.wartortle).toBeDefined()
  expect(saved.gardenWork.roles.water).toMatchObject({ helper: 'wartortle', helpers: { wartortle: { total: 50 } } })
})

test("a mon at work in the garden, or picked for it by hand and resting, goes neither to the Ranch nor to Professor Oak's Lab", () => {
  const before = { jobWorkers: S.jobWorkers, stats: S.stats, mon: S.mon, buddies: S.buddies, tick: S.tick }
  try {
    Object.assign(S, { jobWorkers: { 'garden-water': 'squirtle' }, stats: { haunter: STATS.haunter, squirtle: { xp: 1000, caught: true, ...FED }, oddish: { xp: 1000, caught: true, ...FED } }, mon: 'haunter', buddies: [], tick: S.tick + 1_000_000 })
    expect(atWork('squirtle')).toBe(true)
    expect(atWork('oddish')).toBe(false)
    expect(ranchCandidates()).toContain('oddish')
    expect(ranchCandidates()).not.toContain('squirtle')
  } finally {
    Object.assign(S, before)
  }
})

test("a register sorted by its role's power lists the strongest first", async ($, on) => {
  const { clock } = await startedWith($, on, { ...withMons('squirtle', 'blastoise'), autoGarden: false, gardenWork: { picked: 0 } })
  await clock.advance(30000)
  const tab = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'garden', props: TAB })
  await tab.press({ key: 'garden-register-fold:water', in: 'garden-register-fold-water' })
  await clock.advance(100)
  await tab.press({ key: 'garden-register-sort:water:power', in: 'garden-register-sort-water' })
  await clock.advance(100)
  const drawn = await tab.drawn()
  expect(buttonsOf(drawn, 'garden-register-sort:water:').find((b) => b.label.startsWith('●')).label).toBe('● 💧 Watering power')
  const text = textOf(drawn)
  expect(text.indexOf('Blastoise ·')).toBeLessThan(text.indexOf('Squirtle ·'))
  expect(await run($, 'garden water list power')).toMatch(/Blastoise[\s\S]*Squirtle/)
})


test("a mon picked by hand to pollinate works there while it rests from the seeds it picked by turns", async ($, on) => {
  const stamina = ROLE_JOBS.grass.staminaOf('paras')
  const grass = { helper: 'paras', auto: true, helpers: { paras: { dug: stamina, at: 0, total: stamina } } }
  const bug = { helper: 'paras', auto: false, helpers: {} }
  const { saved, clock } = await startedWith($, on, { ...withMons('paras'), gardenWork: { picked: 0, roles: { grass, bug } } })
  await bash($, 'ok')
  await bash($, 'ok')
  await clock.advance(SAVED_MS)
  expect(saved.gardenWork.roles.bug.helpers.paras.total).toBe(2)
  expect(await run($, 'garden')).toContain('Pollinating now: Paras')
})

test("the helpers' work is saved once ten waterings are due, not at every tending, the waterer at work meanwhile", async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...withMons('squirtle'), autoGarden: false, gardenWork: { picked: 0 }, gardenPlots: { plots: [{ berry: 'oran', water: 0 }, { berry: null, water: 0 }], units: WATER_UNITS } }, SUMMER)
  // The first watering's work saved at once, the next ones together
  await bash($, 'ok')
  await clock.advance(30000)
  expect(saved.gardenWork.roles.water.helpers.squirtle.total).toBe(1)
  for (let i = 0; i < 3; i++) await bash($, 'ok')
  await clock.advance(60000)
  expect(saved.gardenWork.roles.water.helpers.squirtle.total).toBe(1)
  expect(near(saved.gardenPlots.plots[0].water)).toBe(near(4 * waterMore(NEW_WORK.roles.water, 'squirtle')('oran')))
  for (let i = 0; i < 6; i++) await bash($, 'ok')
  await clock.advance(30000)
  expect(saved.gardenWork.roles.water.helpers.squirtle.total).toBe(1)
  await bash($, 'ok')
  await clock.advance(30000)
  expect(saved.gardenWork.roles.water.helpers.squirtle.total).toBe(11)
})

test('with auto garden off, the seed picker waits, neither tiring nor held', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...withMons('bulbasaur'), autoGarden: false, gardenWork: { picked: 0 } })
  await bash($, 'ok')
  await clock.advance(SAVED_MS)
  expect(saved.gardenWork?.roles?.grass?.helpers?.bulbasaur).toBeUndefined()
  expect(await run($, 'garden')).toContain('⏸️ Seed picking waits for auto garden; you plant by hand now.')
})

test("helpers' work saved unsound counts the berries picked as the garden's plots have them", async ($, on) => {
  const empty = { berry: null, water: 0 }
  await startedWith($, on, { autoGarden: false, gardenWork: 'garbage', gardenPlots: { plots: [empty, empty, empty, empty], units: WATER_UNITS } })
  expect(await run($, 'garden')).toContain('🌱 Plots 4/6 · 60 more berries picked grow the next')
})

test('auto garden picking the berries grows a plot, planted at the next tending', async ($, on) => {
  const ripe = { berry: 'pecha', water: GARDEN_BERRIES.pecha.water }
  const { saved, clock } = await startedWith($, on, { gardenWork: { picked: 18 }, gardenPlots: { plots: [ripe, ripe], units: WATER_UNITS } })
  await clock.advance(30000)
  expect(saved.gardenWork.picked).toBeGreaterThanOrEqual(22)
  expect(saved.journal.some((entry) => JSON.stringify(entry).includes('Your garden grew a new plot: 3 of 6 now!'))).toBe(true)
  await clock.advance(30000)
  expect(saved.gardenPlots.plots).toHaveLength(3)
  expect(saved.gardenPlots.plots.every((p) => GARDEN_BERRIES[p.berry])).toBe(true)
})

test('a tired helper rests its hours, then works again', async ($, on) => {
  const stamina = ROLE_JOBS.water.staminaOf('squirtle')
  const rest = ROLE_JOBS.water.restOf('squirtle')
  const tired = (at: number) => ({ picked: 0, roles: { water: { helper: 'squirtle', auto: false, helpers: { squirtle: { dug: stamina, at, total: stamina } } } } })
  const first = await startedWith($, on, { ...withMons('squirtle'), autoGarden: false, gardenWork: tired(-rest + 60 * 60 * 1000) })
  expect(await run($, 'garden water')).toContain('😴 Squirtle is resting; the garden does without meanwhile.')
  first.saved.gardenWork = tired(-rest - 1)
  expect(await run($, 'garden water')).toContain('💧 Watering now: Squirtle')
})

test('of two jobs wanting one mon, the one it last worked at keeps it, whichever settles first', () => {
  const keys = ['jobWorkers', 'stats', 'mon', 'buddies', 'partyPicks', 'ruinsDig', 'gardenWork', 'nowMs', 'cozy', 'trainerLevel', 'gardenWorking'] as const
  const before = Object.fromEntries(keys.map((key) => [key, S[key]]))
  try {
    const helped = (at: number) => ({ helper: 'wooper', auto: false, helpers: { wooper: { dug: 0, at, total: 5 } } })
    Object.assign(S, { stats: { haunter: STATS.haunter, wooper: { xp: 1000, caught: true, ...FED } }, mon: 'haunter', buddies: [], partyPicks: [], nowMs: 3000, cozy: false, trainerLevel: null, gardenWorking: {} })
    S.ruinsDig = digOf({ worked: 0, finds: [], ...helped(1000) })
    S.gardenWork = gardenWorkOf({ picked: 0, roles: { water: helped(2000) } }, null)
    for (const order of [[settleDigHelper, settleGardenHelpers], [settleGardenHelpers, settleDigHelper]]) {
      S.jobWorkers = {}
      for (const settle of [...order, ...order]) settle()
      expect(S.jobWorkers).toMatchObject({ dig: null, 'garden-water': 'wooper' })
    }
  } finally {
    Object.assign(S, before)
  }
})

test('the season and the weather grow the garden: spring faster, winter slower but in the greenhouse, rain faster still, the heat doubling a waterer’s help, autumn a berry more', () => {
  expect([0, 2, 5, 8, 11].map((month) => seasonOf(new Date(2026, month, 15).getTime()))).toEqual(['winter', 'spring', 'summer', 'autumn', 'winter'])
  const at = (weather: Record<string, unknown>, more?: () => number) => weatherMore({ season: 'summer', beds: 2, rain: false, hot: false, ...weather }, more)('oran')
  expect(at({})).toBe(1)
  expect(near(at({ season: 'spring' }))).toBe(1.1)
  expect(at({ season: 'winter' })).toBe(0.75)
  expect(at({ season: 'winter', beds: 6 })).toBe(1)
  expect(at({ rain: true })).toBe(1.5)
  // The heat costs a garden with no waterer nothing, and doubles a waterer's extra
  expect(at({ hot: true })).toBe(1)
  expect(near(at({ hot: true }, () => 1.2))).toBe(1.4)
  expect(near(at({ season: 'spring', rain: true, hot: true }, () => 1.2))).toBe(near(1.4 * 1.1 * 1.5))
  expect(['spring', 'summer', 'autumn', 'winter'].map(harvestMore)).toEqual([0, 0, 1, 0])
})

test('rain from failed calls waters the plots half again as fast, as the tab and the command say', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { weather: true, autoGarden: false, gardenWork: { picked: 0 }, gardenPlots: { plots: [{ berry: 'oran', water: 0 }, { berry: null, water: 0 }], units: WATER_UNITS } }, SUMMER)
  await clock.advance(200)
  for (let i = 0; i < 3; i++) await bash($, 'false')
  await clock.advance(200)
  await bash($, 'ok')
  await bash($, 'ok')
  await clock.advance(30000)
  expect(saved.gardenPlots.plots[0].water).toBe(3)
  expect(await run($, 'garden')).toContain('🌧️ The rain waters the plots: they grow faster.')
})

test('in autumn each ripe plot gives a berry more', async ($, on) => {
  const ripe = { berry: 'oran', water: GARDEN_BERRIES.oran.water }
  // Six plots, so a berry fewer would show in one of them all but once in 64
  const { saved, toasts, clock } = await startedWith($, on, { gardenWork: { picked: 200 }, gardenPlots: { plots: Array(6).fill(ripe), units: WATER_UNITS } }, new Date(2026, 9, 1, 12).getTime())
  await clock.advance(30000)
  // As the Journal tells each plot's, a berry a Spearow snatched counted back
  const notes = saved.journal.map((entry) => entry.text)
  const picks = notes.filter((text) => text.startsWith('Picked ')).map((text) => Number(/Picked (\d+)/.exec(text)![1]))
  const snatched = notes.filter((text) => text.includes('Spearow')).length
  expect(picks).toHaveLength(6)
  expect(picks.reduce((sum, n) => sum + n, 0) + snatched).toBeGreaterThanOrEqual(18)
  expect(picks.every((n) => n >= 2 && n <= 4)).toBe(true)
  expect(picks.some((n) => n === 2) && snatched === 0).toBe(false)
  expect(saved.bag['Oran Berry']).toBe(picks.reduce((sum, n) => sum + n, 0))
  expect(await run($, 'garden')).toContain('🍂 Autumn: each ripe plot gives a berry more.')
})

test('the winter slows a young garden, as the tab says, and the greenhouse of one grown in full keeps it growing', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { autoGarden: false, gardenWork: { picked: 200 }, gardenPlots: { plots: [{ berry: 'oran', water: 0 }], units: WATER_UNITS } })
  await bash($, 'ok')
  await clock.advance(30000)
  expect(saved.gardenPlots.plots[0].water).toBe(1)
  expect(await run($, 'garden')).toContain('🏡 Winter: the greenhouse keeps your garden growing as ever.')
  saved.gardenWork = { ...saved.gardenWork, picked: 0 }
  saved.gardenPlots = { plots: [{ berry: 'oran', water: 0 }, { berry: null, water: 0 }], units: WATER_UNITS }
  for (let i = 0; i < 4; i++) await bash($, 'ok')
  await clock.advance(30000)
  expect(saved.gardenPlots.plots[0].water).toBe(3)
  expect(await run($, 'garden')).toContain('❄️ Winter: the plots grow slower. Once grown in full, the garden keeps them warm in its greenhouse.')
})

test('a garden of four plots gets the scarecrow Mom sends, told once, and she asks of it on her next call', async ($, on) => {
  const { saved, toasts, clock } = await startedWith($, on, { autoGarden: false, gardenWork: { picked: 60 } }, SUMMER)
  await bash($, 'ok')
  await clock.advance(30000)
  await bash($, 'ok')
  await clock.advance(30000)
  expect(saved.gardenWork.scarecrow).toBe('sent')
  expect(toasts.filter((t) => t.includes('Mom sent a scarecrow'))).toEqual(['🧺 Mom sent a scarecrow for your garden! It stands by the plots now.'])
  expect(saved.journal.some((entry) => JSON.stringify(entry).includes('Mom sent a scarecrow'))).toBe(true)
  const facts = { wins: {}, hour: 12, month: 5, weekday: 2 }
  expect(momCall({ ...facts, scarecrow: true }, () => 0.9)).toContain('Did the scarecrow reach you?')
  expect(momCall(facts, () => 0.9)).not.toContain('scarecrow')
})

test("the garden's scene dresses for the season and the heat, grows its greenhouse and its scarecrow, and seats your mon on the bench, asleep at night", () => {
  const plots = Array.from({ length: 4 }, () => ({ berry: 'oran', water: 0 }))
  const back = (scene: Record<string, unknown>) => gardenRoom({ sky: 'day', plots, ...scene }).back
  const summer = back({ season: 'summer' })
  for (const scene of [{ season: 'spring' }, { season: 'autumn' }, { season: 'winter' }, { season: 'summer', dry: true }, { season: 'summer', glass: true }, { season: 'summer', scarecrow: true }]) expect(back(scene)).not.toBe(summer)
  const bench = (asleep: boolean) => gardenMovingSvg({ workers: {}, rain: false, bench: { name: 'pikachu', variant: 'default', asleep } })
  expect(bench(false)).toContain('animateTransform')
  expect(bench(true)).not.toBe(bench(false))
  expect(gardenMovingSvg({ workers: {}, rain: true, snow: true })).not.toBe(gardenMovingSvg({ workers: {}, rain: true }))
})

test('wild mons visit the garden one quarter of an hour in three, for its first minutes, of the kinds the season and the hour bring', () => {
  const day = new Date(2026, 6, 1).getTime()
  const kanto = (guest) => !guest.johto
  const slots = Array.from({ length: 96 }, (_, k) => day + k * GUEST_SLOT_MS)
  const visits = slots.map((at) => guestAt(at, kanto)).filter(Boolean)
  expect(visits.length).toBeGreaterThan(16)
  expect(visits.length).toBeLessThan(48)
  for (const at of slots) {
    const guest = guestAt(at, kanto)
    expect(guestAt(at + GUEST_STAY_MS - 1, kanto)).toBe(guest)
    expect(guestAt(at + GUEST_STAY_MS, kanto)).toBeNull()
    if (!guest) continue
    const hour = new Date(at).getHours()
    expect(guest.seasons).toContain('summer')
    expect(guest.johto).toBeUndefined()
    if (guest.hours !== 'any') expect(guest.hours).toBe(hour < 6 || hour >= 20 ? 'night' : 'day')
  }
  // Johto's kinds once you set off for it
  expect(slots.map((at) => guestAt(at)).some((guest) => guest?.johto)).toBe(true)
  // A winter's day without Johto has Pidgey alone, by day
  const winter = Array.from({ length: 96 }, (_, k) => guestAt(new Date(2026, 0, 10).getTime() + k * GUEST_SLOT_MS, kanto)).filter(Boolean)
  expect(new Set(winter.map((guest) => guest.mon))).toEqual(new Set(['pidgey']))
  expect(GARDEN_GUESTS.every((guest) => guest.seasons.length > 0)).toBe(true)
  // The kinds in no set turn: over a week of days, one kind is followed by more than one other
  const week = Array.from({ length: 7 * 96 }, (_, k) => guestAt(day + k * GUEST_SLOT_MS, kanto)).filter(Boolean)
  const next = new Map<string, Set<string>>()
  week.slice(1).forEach((guest, i) => next.set(week[i].mon, new Set([...(next.get(week[i].mon) ?? []), guest.mon])))
  expect([...next.values()].some((after) => after.size > 1)).toBe(true)
})

test('nothing in the garden is written while a restore lands, the plots and the bag waiting for the save it brings back', async ($, on) => {
  const ripe = { berry: 'oran', water: GARDEN_BERRIES.oran.water }
  const plots = { plots: [ripe, ripe], units: WATER_UNITS }
  const { saved, clock } = await startedWith($, on, { gardenWork: { picked: 200 }, gardenPlots: structuredClone(plots), restoredAt: { restoring: SUMMER, slot: 'recent-0' } }, SUMMER)
  await bash($, 'true')
  await clock.advance(30000)
  expect(saved.gardenPlots).toEqual(plots)
  expect(saved.bag).toBeUndefined()
  expect(saved.gardenWork).toEqual({ picked: 200 })
  // Its berries picked once it has landed, the water counted meanwhile with them
  delete saved.restoredAt
  await clock.advance(30000)
  expect(saved.bag['Oran Berry']).toBeGreaterThanOrEqual(4)
  expect(saved.gardenWork.picked).toBe(200 + saved.bag['Oran Berry'])
})

test('a pick by hand while a restore lands picks nothing', async ($, on) => {
  const ripe = { berry: 'pecha', water: GARDEN_BERRIES.pecha.water }
  const plots = { plots: [ripe, { berry: null, water: 0 }], units: WATER_UNITS }
  const { saved, clock } = await startedWith($, on, { autoGarden: false, gardenWork: { picked: 0 }, gardenPlots: structuredClone(plots) }, SUMMER)
  await clock.advance(30000)
  const tab = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'garden', props: TAB })
  saved.restoredAt = { restoring: SUMMER + 30000, slot: 'recent-0' }
  await tab.press({ key: 'garden-harvest', in: 'garden-harvest' })
  await tab.press({ key: 'garden-plant-razz', in: 'garden-plant' })
  expect(saved.gardenPlots).toEqual(plots)
  expect(saved.bag).toBeUndefined()
})

test("the day's visitor to follow you is kept sound, and follows you on its day till it came", () => {
  expect(guestOf({ day: '2026-07-01', mon: 'oddish' })).toEqual({ day: '2026-07-01', mon: 'oddish', came: false })
  expect(guestOf({ day: '2026-07-01', mon: 'mewtwo' })).toBeNull()
  expect(guestOf('garbage')).toBeNull()
  expect(followerOf(guestOf({ day: '2026-07-01', mon: 'oddish' }), '2026-07-01')).toBe('oddish')
  expect(followerOf(guestOf({ day: '2026-07-01', mon: 'oddish' }), '2026-07-02')).toBeNull()
  expect(followerOf(guestOf({ day: '2026-07-01', mon: 'oddish', came: true }), '2026-07-01')).toBeNull()
  expect([0, 0.05, 0.1].map((random) => spearowSnatches(random, false))).toEqual([true, true, false])
  expect([0, 0.05].map((random) => spearowSnatches(random, true))).toEqual([true, false])
  // One plot in about twelve picked, the same for a minute in every session
  const rolls = Array.from({ length: 6000 }, (_, k) => spearowRoll(SUMMER + k * MINUTE, k % 6))
  const share = rolls.filter((roll) => spearowSnatches(roll, false)).length / rolls.length
  expect(share).toBeGreaterThan(0.07)
  expect(share).toBeLessThan(0.1)
  expect(new Set([0, 1, 2, 3, 4, 5].map((plot) => spearowRoll(SUMMER, plot))).size).toBe(6)
  expect(spearowRoll(SUMMER + 59000, 2)).toBe(spearowRoll(SUMMER, 2))
})

test('a visitor at a plot in flower is named, seen in the Pokédex, and kept as the day’s to follow you', async ($, on) => {
  const kanto = (guest) => !guest.johto
  const summer = new Date(2026, 6, 1, 12).getTime()
  const at = Array.from({ length: 96 }, (_, k) => summer + k * GUEST_SLOT_MS).find((slot) => guestAt(slot, kanto) && guestAt(slot + 40000, kanto)) as number
  const mon = guestAt(at, kanto).mon
  const flower = { berry: 'oran', water: GARDEN_BERRIES.oran.water - 1 }
  const { saved, clock } = await startedWith($, on, { autoGarden: false, gardenWork: { picked: 0 }, gardenPlots: { plots: [flower, { berry: null, water: 0 }], units: WATER_UNITS } }, at - 1000)
  await clock.advance(32000)
  expect(saved.gardenWork.guest).toEqual({ day: dayKey(at), mon, came: false })
  expect(await run($, 'garden')).toContain('A wild ' + mon[0].toUpperCase() + mon.slice(1) + ' visits your garden.')
  expect(Number.isFinite(saved.dex[mon].seen)).toBe(true)
})

test("the day's garden visitor comes as the next wild mon, once, told as it follows you", { timeoutMs: 120000 }, async ($, on) => {
  const saved: Record<string, any> = { trainerLevel: 5, wildAt: { at: HOUR - MINUTE, by: 'other' }, gardenWork: { picked: 0, guest: { day: dayKey(HOUR), mon: 'pidgey', came: false } } }
  const { clock, toasts, read } = await working($, on, saved)
  for (let k = 0; k < 6 && !toasts.some((t) => / appeared!/.test(t)); k++) {
    await read()
    await clock.advance(30000)
  }
  expect(toasts.find((t) => / appeared!/.test(t))).toMatch(/wild Pidgey/)
  expect(toasts).toContain('🌼 The Pidgey from your garden followed you!')
  expect(saved.gardenWork.guest.came).toBe(true)
})

test("in Cozy mode the day's garden visitor never follows you, and is left for after", { timeoutMs: 120000 }, async ($, on) => {
  // A box of mons, so Cozy mode has no starter to choose
  const saved: Record<string, any> = { ...withMons('squirtle'), trainerLevel: 5, mode: 'cozy', wildAt: { at: HOUR - MINUTE, by: 'other' }, gardenWork: { picked: 0, guest: { day: dayKey(HOUR), mon: 'pidgey', came: false } } }
  const { clock, toasts, read } = await working($, on, saved)
  for (let k = 0; k < 6 && !toasts.some((t) => / appeared!/.test(t)); k++) {
    await read()
    await clock.advance(30000)
  }
  // A wild mon's gate came, and the visitor wasn't it
  expect(saved.wildAt.by).not.toBe('other')
  expect(toasts.some((t) => t.includes('from your garden followed you'))).toBe(false)
  expect(saved.gardenWork.guest.came).toBe(false)
})

// The visitor claimed as the next wild mon, then, before it shows, Cozy mode on or the day's
// visitor another as the day turned
const CLAIMED_THEN: [string, ($, saved) => Promise<unknown>, string][] = [
  ['Cozy mode came on', ($) => run($, 'mode cozy'), 'pidgey'],
  ["another kind became the day's visitor", async (_, saved) => (saved.gardenWork = { ...saved.gardenWork, guest: { day: dayKey(HOUR), mon: 'oddish', came: false } }), 'oddish'],
]
for (const [what, change, left] of CLAIMED_THEN) {
  test('a garden visitor claimed before ' + what + ' never shows, the day’s visitor left to follow you', { timeoutMs: 120000 }, async ($, on) => {
    const saved: Record<string, any> = { ...withMons('squirtle'), trainerLevel: 5, wildAt: { at: HOUR - MINUTE, by: 'other' }, gardenWork: { picked: 0, guest: { day: dayKey(HOUR), mon: 'pidgey', came: false } } }
    const { clock, toasts, read } = await working($, on, saved)
    for (let k = 0; k < 40 && saved.wildAt.by === 'other'; k++) {
      await read()
      await clock.advance(1000)
    }
    expect(saved.wildAt.by).not.toBe('other')
    expect(toasts.some((t) => / appeared!/.test(t))).toBe(false)
    await change($, saved)
    for (let k = 0; k < 4; k++) {
      await read()
      await clock.advance(30000)
    }
    expect(toasts.some((t) => t.includes('from your garden followed you'))).toBe(false)
    expect(saved.gardenWork.guest).toEqual({ day: dayKey(HOUR), mon: left, came: false })
  })
}

test('a Spearow snatching a berry circles the garden in its scene, and a visitor stands by its plant or hovers over it', () => {
  const svg = (scene: Record<string, unknown>) => gardenMovingSvg({ workers: {}, rain: false, ...scene })
  expect(svg({ spearow: true })).toContain('animateTransform')
  expect(svg({ guest: { mon: 'oddish', flies: false, bed: 0 } })).not.toBe(svg({ guest: { mon: 'oddish', flies: true, bed: 0 } }))
  expect(svg({ guest: { mon: 'oddish', flies: false, bed: 0 } })).not.toBe(svg({ guest: { mon: 'oddish', flies: false, bed: 3 } }))
})

test("Shuckle's juice as saved is kept sound, and the helpers' work keeps the fields a later version adds", () => {
  expect(juiceOf(undefined)).toEqual({ count: 0, day: null, made: 0 })
  expect(juiceOf({ count: 1, day: '2026-07-01', made: 3 })).toEqual({ count: 1, day: '2026-07-01', made: 3 })
  expect(juiceOf({ count: -2, day: 7, made: 1.5 })).toEqual({ count: 0, day: null, made: 0 })
  expect(gardenWorkOf({ picked: 3, later: { x: 1 } }, undefined).later).toEqual({ x: 1 })
  expect(gardenWorkOf('garbage', undefined)).toEqual(NEW_WORK)
})

test('a Shuckle in the box makes Berry Juice from an Oran Berry once a day, kept apart from the bag, the first told with a toast and Oak’s word', async ($, on) => {
  const lateEvening = new Date(2026, 6, 1, 23, 57).getTime()
  const { saved, clock, toasts } = await startedWith($, on, { ...withMons('shuckle'), bag: { 'Oran Berry': 3, 'Mystery Mail': 2 } }, lateEvening)
  await clock.advance(5000)
  // The bag keeps an item a later version gave, unknown here
  expect(saved.bag).toEqual({ 'Oran Berry': 2, 'Mystery Mail': 2 })
  expect(saved.berryJuice).toEqual({ count: 1, day: dayKey(lateEvening), made: 1 })
  expect(toasts).toContain('🧃 Shuckle made Berry Juice from an Oran Berry! The next feed reaches for it first.')
  expect(saved.loreTold).toContain('berryJuice')
  expect(await run($, 'bag')).toContain('Berry Juice')
  // No more that day
  await clock.advance(60000)
  expect(saved.bag['Oran Berry']).toBe(2)
  // The next day another, in the Journal alone
  await clock.advance(2 * MINUTE)
  expect(saved.bag['Oran Berry']).toBe(1)
  expect(saved.berryJuice).toEqual({ count: 2, day: dayKey(lateEvening + 3 * MINUTE), made: 2 })
  expect(toasts.filter((t) => t.startsWith('🧃'))).toHaveLength(1)
})

test('the clock set back in an open session keeps no juice waiting: a look it has ahead is looked again', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...withMons('shuckle'), bag: {} }, SUMMER)
  await clock.advance(5000)
  expect(saved.berryJuice).toBeUndefined()
  // The last look an hour ahead, as the clock set back an hour leaves it
  S.juiceTriedAt = S.nowMs + 60 * MINUTE
  saved.bag = { 'Oran Berry': 1 }
  await clock.advance(2 * MINUTE)
  expect(saved.berryJuice).toMatchObject({ count: 1 })
})

const NO_JUICE: [string, Record<string, unknown>][] = [
  ['without a Shuckle', withMons('squirtle')],
  ['with no Oran Berry', { ...withMons('shuckle'), bag: {} }],
  ['with Shuckle run away', { partyPicks: [], stats: { ...structuredClone(STATS), shuckle: { xp: 1000, ...FED, ranAway: { at: SUMMER - HOUR, variant: 'default' } } } }],
  ['while a restore lands', { ...withMons('shuckle'), restoredAt: { restoring: SUMMER, slot: 'recent-0' } }],
]
for (const [when, extra] of NO_JUICE) {
  test('no juice ' + when + ', the bag never written', async ($, on) => {
    const { saved, clock } = await startedWith($, on, { bag: { 'Oran Berry': 3 }, ...extra }, SUMMER)
    const before = structuredClone(saved.bag)
    await clock.advance(5000)
    expect(saved.bag).toEqual(before)
    expect(saved.berryJuice).toBeUndefined()
  })
}

test('the day given back as no Oran Berry was left after all, no juice made', async ($, on) => {
  const lateEvening = new Date(2026, 6, 1, 23, 57).getTime()
  const today = { count: 0, day: dayKey(lateEvening), made: 1 }
  const { saved, clock } = await startedWith($, on, { ...withMons('shuckle'), bag: { 'Oran Berry': 1 }, berryJuice: today }, lateEvening)
  await clock.advance(5000)
  // Taken in another session, as this one's bag may not show yet
  saved.bag = {}
  await clock.advance(3 * MINUTE)
  expect(saved.bag).toEqual({})
  expect(saved.berryJuice).toEqual(today)
})

test("a feed takes Shuckle's juice before any berry, filling three times as much and giving back HP", async ($, on) => {
  const stats = { haunter: { ...STATS.haunter, food: { value: 10, at: SUMMER }, hp: { value: 5, at: SUMMER } }, shuckle: { xp: 1000, ...FED, nickname: 'Shelly' } }
  const { saved, clock } = await startedWith($, on, { stats, bag: { 'Sitrus Berry': 1 }, berryJuice: { count: 1, day: null, made: 1 } }, SUMMER)
  expect(await run($, 'feed')).toBe('You give Haunter the Berry Juice 🧃 Shelly made')
  expect(saved.bag).toEqual({ 'Sitrus Berry': 1 })
  expect(saved.berryJuice.count).toBe(0)
  await clock.advance(10000)
  expect(saved.stats.haunter.hp.value).toBeGreaterThanOrEqual(25)
  // A berry from nowhere fills 15, the garden's 30, the juice 45
  expect(saved.stats.haunter.food.value).toBeGreaterThan(10 + 30)
  // The next takes the garden's berry
  expect(await run($, 'feed')).toBe('You toss Haunter a sitrus berry 🍋 from your garden')
})

test('the herbarium as saved is kept sound, counts its picks, and tells a first card, a gold one, and the whole', () => {
  expect(herbariumOf(undefined)).toEqual({})
  // A card with no first pick is none; a later version's berry kept as saved
  expect(herbariumOf({ oran: { first: 5, total: -1, best: 2.5 }, pecha: { total: 3 }, cheri: { first: 1 } })).toEqual({ cheri: { first: 1 }, oran: { first: 5, total: 0, best: 0 } })
  const one = withPicks({}, [{ berry: 'oran', count: 3 }, { berry: 'oran', count: 2 }, { berry: 'nope', count: 9 }], 7)
  expect(one).toEqual({ oran: { first: 7, total: 5, best: 3 } })
  expect(herbariumNews({}, one)).toEqual({ stamped: ['oran'], gold: [], complete: false })
  const card = (total: number) => ({ first: 1, total, best: 3 })
  const almost = { oran: card(100), pecha: card(100), razz: card(100), sitrus: card(97) }
  const full = withPicks(almost, [{ berry: 'sitrus', count: 10 }], 9)
  expect(full.sitrus).toEqual({ first: 1, total: 107, best: 10 })
  expect(herbariumNews(almost, full)).toEqual({ stamped: [], gold: ['sitrus'], complete: true })
  expect(herbariumNews(full, withPicks(full, [{ berry: 'oran', count: 2 }], 10))).toEqual({ stamped: [], gold: [], complete: false })
  // A pick held back is dated by when it was made
  expect(withPicks({}, [{ berry: 'oran', count: 2, at: 3 }], 7)).toEqual({ oran: { first: 3, total: 2, best: 2 } })
  // A restore: the backup's, each berry's card the save's where that one has more picked, from the earlier first
  expect(furtherHerbarium(almost, one)).toBe(almost)
  expect(furtherHerbarium(one, almost)).toEqual(almost)
  expect(furtherHerbarium({ oran: card(40), sitrus: { first: 0, total: 150, best: 9 } }, { oran: { first: 5, total: 100, best: 4 } })).toEqual({ oran: { first: 1, total: 100, best: 4 }, sitrus: { first: 0, total: 150, best: 9 } })
  expect(furtherHerbarium(undefined, undefined)).toBeUndefined()
})

test("picking the garden stamps a berry's first card in the herbarium, in the Journal alone, and the command shows it", async ($, on) => {
  const ripe = { berry: 'oran', water: GARDEN_BERRIES.oran.water }
  const { saved, toasts, clock } = await startedWith($, on, { gardenWork: { picked: 200 }, gardenPlots: { plots: [ripe, ripe], units: WATER_UNITS } }, SUMMER)
  await clock.advance(30000)
  const card = saved.gardenWork.herbarium.oran
  expect(card.total).toBe(saved.bag['Oran Berry'])
  expect(card.first).toBeGreaterThanOrEqual(SUMMER)
  expect(card.best).toBeGreaterThanOrEqual(Math.ceil(card.total / 2))
  expect(saved.journal.filter((entry) => entry.text === 'Pressed the first Oran Berry in your herbarium')).toHaveLength(1)
  // None, the toasts queued behind the session's first ones shown by now
  await clock.advance(60000)
  expect(toasts.some((text) => text.startsWith('🧺 You picked'))).toBe(true)
  expect(toasts.some((text) => text.includes('herbarium'))).toBe(false)
  const text = await run($, 'garden')
  expect(text).toContain('🌿 Herbarium · 0/4 gold')
  expect(text).toContain('  Oran Berry: ' + card.total + '/100 picked · Best: ' + card.best + ' at once · First: Jul 1, 2026')
  expect(text).toContain('  Razz Berry: Not picked yet')
})

const BOTANIST = (value: number) => new RegExp('<b>Botanist</b><span>[^<]*</span><meter min="0" max="4" value="' + value + '">')

test("a card gone gold is told with a small toast", async ($, on) => {
  const ripe = { berry: 'sitrus', water: GARDEN_BERRIES.sitrus.water }
  const herbarium = { sitrus: { first: SUMMER - HOUR, total: 99, best: 10 } }
  const { saved, toasts, clock } = await startedWith($, on, { gardenWork: { picked: 200, herbarium }, gardenPlots: { plots: [ripe], units: WATER_UNITS } }, SUMMER)
  await clock.advance(30000)
  // The toasts queued behind the session's first ones
  await clock.advance(60000)
  expect(toasts).toContain('🌿 Sitrus Berry went gold in your herbarium: 100 picked!')
  expect(saved.journal.map((entry) => entry.text)).toContain('Sitrus Berry went gold in your herbarium: 100 picked!')
  expect(toasts.some((text) => text.includes('complete'))).toBe(false)
})

test("the herbarium complete is told with a toast and Oak's word, its last card's gold in the Journal alone, on the bookcase and the Trainer Card from then on", async ($, on) => {
  const gold = { first: SUMMER - HOUR, total: 100, best: 3 }
  const ripe = { berry: 'sitrus', water: GARDEN_BERRIES.sitrus.water }
  const herbarium = { oran: gold, pecha: gold, razz: gold, sitrus: { first: SUMMER - HOUR, total: 99, best: 10 } }
  const { saved, toasts, clock } = await startedWith($, on, { gardenWork: { picked: 200, herbarium }, gardenPlots: { plots: [ripe], units: WATER_UNITS }, unlocked: [] }, SUMMER)
  expect(cardHtml({ gardenWork: saved.gardenWork }, SUMMER)).toMatch(BOTANIST(3))
  await clock.advance(30000)
  // The toasts queued behind the session's first ones
  await clock.advance(60000)
  expect(toasts.some((text) => text.includes('went gold'))).toBe(false)
  expect(toasts).toContain('📗 Your herbarium is complete, every card gold! It stands on your bookcase now.')
  expect(saved.journal.map((entry) => entry.text)).toEqual(expect.arrayContaining(['Sitrus Berry went gold in your herbarium: 100 picked!', 'Your herbarium is complete, every card gold! It stands on your bookcase now.']))
  expect(saved.loreTold).toContain('herbarium')
  // On the bookcase: its volume, its tooltip, its cards under the title, and the room in words
  const room = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'room', props: TAB })
  await clock.advance(100)
  expect(JSON.stringify(await room.drawn())).toMatch(/"press":"room-thing:herbarium"[^}]*"card":\["📗 Your herbarium"\]/)
  expect(detailLines({ herbarium: saved.gardenWork.herbarium }, 'herbarium')[0]).toMatch(/^  Oran Berry: 100 picked ✓ · /)
  expect(await run($, 'room')).toContain('🌿 Herbarium · 4/4 gold')
  // On the Trainer Card, as saved, and unlocked as the turn ends
  expect(cardHtml({ gardenWork: saved.gardenWork }, SUMMER)).toMatch(BOTANIST(4))
  await $.turn.complete(ANSWERED)
  expect(saved.unlocked).toContain('Botanist')
  // Told with the herbarium already, its unlock goes into the Journal alone
  await clock.advance(60000)
  expect(toasts.some((text) => text.startsWith('Unlocked on your Trainer Card:') && text.includes('Botanist'))).toBe(false)
  expect(saved.journal.map((entry) => entry.text)).toContain('Unlocked Botanist')
})

test('picks whose count another session held off are counted with the next, once, dated when they were picked', async ($, on) => {
  const ripe = { berry: 'oran', water: GARDEN_BERRIES.oran.water }
  const another = (at: number) => ({ another: { at, place: 'other', mon: 'rattata' } })
  const { saved, clock } = await startedWith($, on, { gardenWork: { picked: 200 }, gardenPlots: { plots: [ripe, ripe], units: WATER_UNITS }, sessions: another(SUMMER) }, SUMMER)
  // Another session holds the garden helpers' work a while
  let held = true
  let claim = saved.gardenWorkClaim
  Object.defineProperty(saved, 'gardenWorkClaim', { enumerable: true, configurable: true, get: () => (held ? { by: 'another', at: SUMMER } : claim), set: (value) => (claim = value) })
  await clock.advance(30000)
  const heldBack = saved.bag['Oran Berry']
  expect(heldBack).toBeGreaterThanOrEqual(4)
  expect(saved.gardenWork).toEqual({ picked: 200 })
  const pickedAt = SUMMER + 30000
  held = false
  saved.sessions = { ...saved.sessions, ...another(pickedAt) }
  saved.gardenPlots = { plots: [ripe, { berry: null, water: 0 }, { berry: null, water: 0 }], units: WATER_UNITS }
  await clock.advance(60000)
  const card = saved.gardenWork.herbarium.oran
  expect(card.total).toBe(saved.bag['Oran Berry'])
  expect(card.total).toBeGreaterThan(heldBack)
  expect(saved.gardenWork.picked).toBe(200 + card.total)
  expect(card.first).toBeLessThanOrEqual(pickedAt)
  expect(saved.journal.filter((entry) => entry.text === 'Pressed the first Oran Berry in your herbarium')).toHaveLength(1)
})

test("the Garden tab folds the herbarium under its head, a card for each berry, framed grey once stamped and gold at 100, the frame gold once complete", async ($, on) => {
  const herbarium = { oran: { first: SUMMER - HOUR, total: 100, best: 4 }, razz: { first: SUMMER - HOUR, total: 12, best: 6 } }
  const { clock } = await startedWith($, on, { autoGarden: false, gardenWork: { picked: 0, herbarium } }, SUMMER)
  await clock.advance(30000)
  const tab = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'garden', props: TAB })
  expect(buttonsOf(await tab.drawn(), 'garden-register-fold:herbarium').map((b) => b.label)).toEqual(['▸ 🌿 Herbarium · 1/4 gold'])
  expect(textOf(await tab.drawn())).not.toContain('Not picked yet')
  await tab.press({ key: 'garden-register-fold:herbarium', in: 'garden-herbarium-fold' })
  await clock.advance(100)
  const drawn = await tab.drawn()
  const text = textOf(drawn)
  // Past gold, the count alone, ticked
  expect(text).toContain('100 picked ✓')
  expect(text).toContain('12/100 picked')
  expect(text).toContain('Best: 6 at once')
  expect(text.match(/Not picked yet/g)).toHaveLength(2)
  expect(nodesOf(drawn).some((n) => propsOf(n).borderColor === 'warning' && JSON.stringify(n).includes('garden-herbarium-fold'))).toBe(false)
  // Oran gold, Razz pressed, the two not picked and the section's own frame grey
  const frames = nodesOf(drawn).filter((n) => propsOf(n).borderStyle === 'round' && ['warning', 'success', 'inactive'].includes(propsOf(n).borderColor)).map((n) => propsOf(n).borderColor)
  expect(frames.filter((color) => color === 'warning')).toHaveLength(1)
  expect(frames.filter((color) => color === 'success')).toHaveLength(1)
  expect(frames.filter((color) => color === 'inactive').length).toBeGreaterThanOrEqual(3)
  // No touch layer over cards nothing is pressed on
  expect(JSON.stringify(drawn)).not.toContain('garden-herbarium-row-')
})

test('the Garden tab frames the herbarium gold once complete', async ($, on) => {
  const gold = { first: SUMMER - HOUR, total: 100, best: 3 }
  const { clock } = await startedWith($, on, { autoGarden: false, gardenWork: { picked: 0, herbarium: { oran: gold, pecha: gold, razz: gold, sitrus: gold } } }, SUMMER)
  await clock.advance(30000)
  const tab = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'garden', props: TAB })
  expect(nodesOf(await tab.drawn()).some((n) => propsOf(n).borderColor === 'warning' && JSON.stringify(n).includes('garden-herbarium-fold'))).toBe(true)
})

test("the night watch: night mons more often by night by its pace, half again with that knack, the other scaring Spearows off", () => {
  const novice = (name: string) => ({ helper: null, auto: true, helpers: { [name]: { dug: 0, at: 0, total: 0 } } })
  expect(near(nightChance(novice('gengar'), 'gengar'))).toBe(near(0.18 * 1.5))
  expect(near(nightChance(novice('murkrow'), 'murkrow'))).toBe(0.16)
  expect([scaresOff('gengar'), scaresOff('murkrow')]).toEqual([false, true])
  // Those that come by night and never by day, and the Ghost and Dark ones
  expect(['hoothoot', 'spinarak', 'gastly', 'umbreon', 'sneasel', 'tyranitar'].every((key) => NIGHT_KINDS.has(key))).toBe(true)
  expect(['pidgey', 'rattata', 'zubat', 'oddish', 'wooper'].some((key) => NIGHT_KINDS.has(key))).toBe(false)
  expect(ROLE_JOBS.night.can('houndoom') && !ROLE_JOBS.night.can('pidgey')).toBe(true)
})

test('with the night watch at its post no Spearow snatches a berry, a minute one would', async ($, on) => {
  const ripe = { berry: 'oran', water: GARDEN_BERRIES.oran.water }
  // A summer minute when a Spearow snatches from the first plot without a watch, Mom's scarecrow there or not
  let at = SUMMER
  while (!spearowSnatches(spearowRoll(at, 0), true)) at += MINUTE
  const { saved, clock } = await startedWith($, on, { ...withMons('gengar'), gardenWork: { picked: 200 }, gardenPlots: { plots: Array(6).fill(ripe), units: WATER_UNITS } }, at)
  await clock.advance(30000)
  const notes = saved.journal.map((entry) => entry.text)
  expect(notes.filter((text) => text.startsWith('Picked '))).toHaveLength(6)
  expect(notes.some((text) => text.includes('Spearow'))).toBe(false)
})

test('a Spearow the scaring watch scares off drops a berry of its own, told with the pick', async ($, on) => {
  const ripe = { berry: 'oran', water: GARDEN_BERRIES.oran.water }
  let at = SUMMER
  while (!spearowSnatches(spearowRoll(at, 0), true)) at += MINUTE
  // Misdreavus, of Johto, in your Box once you set off for it
  const { toasts, clock } = await startedWith($, on, { ...withMons('misdreavus'), johto: { departed: '2026-01-01' }, gardenWork: { picked: 200 }, gardenPlots: { plots: [ripe], units: WATER_UNITS } }, at)
  await clock.advance(30000)
  // The pick told once the burst of toasts at the start has had its turn
  await clock.advance(60000)
  expect(toasts.some((text) => text.includes('A Spearow scared off by Misdreavus dropped one more!'))).toBe(true)
})

test('by night the watch brings the night’s wild mons in place of one by chance, never by day nor in Cozy mode', () => {
  const kept = { gardenWork: S.gardenWork, gardenWorking: S.gardenWorking, nowMs: S.nowMs, trainerLevel: S.trainerLevel, cozy: S.cozy }
  try {
    Object.assign(S, { gardenWork: gardenWorkOf({}, null), gardenWorking: { night: 'gengar' }, nowMs: new Date(2026, 6, 1, 23).getTime(), trainerLevel: null, cozy: false })
    expect(near(nightOdds())).toBe(near(0.18 * 1.5))
    const picks = Array.from({ length: 300 }, () => nightPick({})).filter(Boolean)
    expect(picks.length).toBeGreaterThan(40)
    // Each one of them, or the final form one by chance may come as
    expect(picks.every((pick) => NIGHT_KINDS.has(pick.key) || ['noctowl', 'ariados'].includes(pick.key))).toBe(true)
    S.nowMs = new Date(2026, 6, 1, 12).getTime()
    expect(nightOdds()).toBe(0)
    expect(Array.from({ length: 50 }, () => nightPick({})).some(Boolean)).toBe(false)
    Object.assign(S, { nowMs: new Date(2026, 6, 1, 23).getTime(), cozy: true })
    expect(nightOdds()).toBe(0)
  } finally {
    Object.assign(S, kept)
  }
})

test('the night watch sits on the fence with its lantern, lit at dusk and by night, and /pokemon garden night tells it', async ($, on) => {
  const svg = (scene: Record<string, unknown>) => gardenMovingSvg({ workers: {}, rain: false, ...scene })
  expect(svg({ workers: { night: 'umbreon' } })).not.toBeNull()
  // The lantern a layer of its own, over the night's light
  expect(lanternSvg(true)).toContain('<circle')
  expect(lanternSvg(false)).not.toContain('<circle')
  const { saved } = await startedWith($, on, withMons('murkrow'))
  expect(await run($, 'garden night')).toContain("🌙 Night watch · No Spearow snatches a berry, and after dark the wild mons of the night come more often.")
  expect(await run($, 'garden night list')).toContain('👁️ watchfulness · 🕯️ wakefulness · 😴 rest · 🎯 knack')
  expect(await run($, 'garden night murkrow')).toBe('Murkrow helps in the garden now.')
  expect(saved.gardenWork.roles.night).toMatchObject({ helper: 'murkrow', auto: false })
})
