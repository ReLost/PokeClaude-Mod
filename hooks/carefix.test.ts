import { test, expect, mock } from '../tests/kit.ts'
import { clickSpot, run, working } from '../tests/helpers.ts'
import { mount, startedWith as onDesktop, textOf } from '../tests/desktop.ts'
import { GARDEN_BERRIES, WATER_UNITS } from './garden.js'
import { kudosCode } from './kudos.js'
import { xpAt } from './levels.js'
import { dayNumber } from './mystery.js'
import { S } from './state.js'
import { DEFAULT_LOOK } from './trainer-art.js'
import { gymHit } from './play/gyms.js'
import { stepTrainerWalk } from './play/trainerwalking.js'

const NOON = new Date(2026, 10, 2, 12).getTime()
const MIDNIGHT = new Date(2026, 10, 2, 23, 30).getTime()
const HOUR = 60 * 60 * 1000
const full = (at = NOON) => ({ food: { value: 100, at }, happiness: { value: 100, at } })
const GARDEN_TAB = { title: 'Garden', isFocused: false, bodyColumns: 60, placement: 'tab', scroll: { offset: 0, bodyRows: 40 }, view: {} }

// A session on the desktop at now, its store saved. Each read of the store is answered by
// whenRead as it is set, which may answer otherwise, or write the store as another session
// would right after this one read it.
async function session($, on, saved: Record<string, any>, now = NOON) {
  const toasts: string[] = []
  const files: Record<string, string> = {}
  let whenRead = (_key: string, value: unknown) => value
  const clock = mock.clock(on, { now })
  on('store.get', ($, e) => ({ value: whenRead(e.key, structuredClone(saved[e.key])) }))
  on('store.set', ($, e) => {
    saved[e.key] = structuredClone(e.value)
    return { value: undefined }
  })
  on('store.keys', () => ({ value: Object.keys(saved) }))
  on('store.delete', ($, e) => {
    delete saved[e.key]
    return { value: undefined }
  })
  on('env.get', ($, e) => ({ value: e.name === 'USERPROFILE' ? 'C:\\Users\\trainer' : undefined }))
  const at = (e) => e.path.replaceAll('\\', '/')
  on('fs.exists', ($, e) => ({ value: at(e) in files || Object.keys(files).some((path) => path.startsWith(at(e) + '/')) }))
  on('fs.list', ($, e) => ({ value: Object.keys(files).filter((path) => path.startsWith(at(e) + '/')).map((path) => ({ name: path.slice(at(e).length + 1), kind: 'file', size: files[path].length, mtimeMs: 0, isLink: false })) }))
  on('fs.read', ($, e) => {
    if (!(at(e) in files)) throw new Error('ENOENT: ' + at(e))
    return { value: files[at(e)] }
  })
  on('fs.write', ($, e) => {
    files[at(e)] = e.text
    return { value: undefined }
  })
  on('session.start', () => ({ cwd: '/' }))
  on('session.surfaces', () => ({ value: ['terminal'] }))
  on('command.register', () => ({ value: undefined }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.close', () => ({ value: undefined }))
  on('ui.toast', ($, e) => {
    toasts.push(...e.text.split('\n'))
    return { value: undefined }
  })
  on('ui.log', () => ({ value: undefined }))
  on('ui.blit', () => ({ value: {} }))
  on('turn.complete', () => ({ text: '' }))
  on('agent.list', () => ({ value: [] }))
  on('tool.call', { tool: 'Bash' }, () => ({ result: { stdout: 'ok', stderr: '', interrupted: false } }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  return { toasts, clock, read: (answer: typeof whenRead) => (whenRead = answer) }
}

// The next read of key answered as it was, the store then written by change, as another session
// writing just after this one read
const thenWritten = (key: string, change: () => void) => {
  let done = false
  return (read: string, value: unknown) => {
    if (read === key && !done) {
      done = true
      change()
    }
    return value
  }
}

test('a thanks or a cheer never cuts the turns Soothe Bells left', async ($, on) => {
  const saved: Record<string, any> = { mon: 'haunter', trainerId: 99, soothe: 100, stats: { haunter: { xp: xpAt(30), caught: true, ...full() } } }
  await session($, on, saved)
  expect(await run($, 'redeem ' + kudosCode('cheer', 5, 99, dayNumber(NOON)))).toContain('cheers you on')
  expect(saved.soothe).toBe(100)
})

test("a released mon's Everstone goes back in the Bag, and bringing the mon back makes no second one", async ($, on) => {
  const saved: Record<string, any> = { mon: 'haunter', bag: {}, stats: { haunter: { xp: xpAt(30), caught: true, ...full() }, charmander: { xp: xpAt(10), caught: true, parked: true, everstone: true } } }
  await session($, on, saved)
  expect(await run($, 'release charmander')).toContain('You release Charmander.')
  expect(saved.bag).toEqual({ Everstone: 1 })
  expect(saved.released[0].record.everstone).toBeUndefined()
  expect(await run($, 'release undo charmander')).toBe('Charmander comes back to your box, just as it was.')
  expect(saved.stats.charmander.everstone).toBeUndefined()
  expect(saved.bag).toEqual({ Everstone: 1 })
})

test("a mon in the box grown to its evolution's level owes the one of the time of day, and none holding an Everstone", async ($, on) => {
  const saved: Record<string, any> = {
    mon: 'haunter',
    bag: { 'Rare Candy': 2 },
    stats: {
      haunter: { xp: xpAt(30), caught: true, ...full(MIDNIGHT) },
      tyrogue: { xp: xpAt(19), caught: true, parked: true },
      charmander: { xp: xpAt(15), caught: true, parked: true, everstone: true },
    },
  }
  const { toasts, clock } = await session($, on, saved, MIDNIGHT)
  expect(await run($, 'use rare candy tyrogue')).toBe('You give Tyrogue a Rare Candy.')
  // Saved once the save under way lands
  await clock.advance(5000)
  expect(saved.stats.tyrogue.evolveOwed).toBe('hitmonchan')
  expect(toasts).toContain('Tyrogue grew to Lv. 20! To evolve it into Hitmonchan: Box, its card, ✨ Evolve into Hitmonchan.')
  expect(await run($, 'use rare candy charmander')).toBe('You give Charmander a Rare Candy.')
  await clock.advance(5000)
  expect(saved.stats.charmander.evolveOwed).toBeUndefined()
  expect(toasts).toContain('Charmander grew to Lv. 16!')
})

test('the water of a tending lands on the garden as saved by then, never bringing back plots another session picked', async ($, on) => {
  const ripe = GARDEN_BERRIES.pecha.water
  const saved: Record<string, any> = { mon: 'haunter', autoGarden: false, stats: { haunter: { xp: xpAt(30), caught: true, ...full() } }, gardenWork: { picked: 20 }, gardenPlots: { plots: [{ berry: 'oran', water: 10 }, { berry: 'pecha', water: ripe }, { berry: null, water: 0 }], units: WATER_UNITS } }
  const { clock, read } = await session($, on, saved)
  await $.tool.call({ tool: 'Bash', command: 'ok' })
  read(thenWritten('gardenPlots', () => {
    saved.gardenPlots = { plots: [{ berry: 'oran', water: 10 }, { berry: null, water: 0 }, { berry: null, water: 0 }], units: WATER_UNITS }
    saved.bag = { 'Pecha Berry': 2 }
  }))
  await clock.advance(30000)
  expect(saved.gardenPlots.plots).toEqual([{ berry: 'oran', water: 11 }, { berry: null, water: 0 }, { berry: null, water: 0 }])
})

test('the ripe plots picked at a press wait while another session picks them', async ($, on) => {
  const saved: Record<string, any> = { mon: 'haunter', autoGarden: false, stats: { haunter: { xp: xpAt(30), caught: true, ...full() } }, garden: { plots: [{ berry: 'pecha', water: GARDEN_BERRIES.pecha.water }, { berry: null, water: 0 }, { berry: null, water: 0 }] } }
  const { toasts, read } = await session($, on, saved)
  read((key, value) => (key === 'gardenClaim' ? { by: 'another session', at: NOON } : value))
  const tab = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'garden', props: GARDEN_TAB })
  await tab.press({ key: 'garden-harvest', in: 'garden-harvest' })
  expect(toasts).toContain('Another session is picking your berries now.')
  expect(saved.bag?.['Pecha Berry']).toBeUndefined()
})

test('the Bag offers a stone only to a mon whose evolution by it you have yet to own', async ($, on) => {
  const stats = { haunter: { xp: 21333, ...full(0) }, eevee: { xp: xpAt(20), caught: true }, vaporeon: { xp: xpAt(30), caught: true } }
  await onDesktop($, on, { stats, bag: { 'Water Stone': 1, 'Fire Stone': 1 } })
  const bag = await mount($, 'bag', 'Bag')
  await clickSpot(bag, 'bag-evolution-pick-waterstone')
  expect(textOf(await bag.drawn())).toContain('No mon in your box can use it now.')
  await clickSpot(bag, 'bag-evolution-pick-firestone')
  expect(JSON.stringify(await bag.drawn({ in: 'bag-use' }))).toContain('bag-use-firestone-eevee')
})

test("the Cinnabar Lab's mons, taken in another session meanwhile, aren't given again", async ($, on) => {
  const dig = { met: 1, done: 25, given: 2, pick: 'Helix Fossil' }
  const saved: Record<string, any> = { mon: 'haunter', wander: false, bag: {}, errands: { dig, lab: { met: 1, done: 3 * HOUR, took: ['Helix Fossil'] } }, stats: { haunter: { xp: xpAt(30), caught: true, ...full() } } }
  const { read } = await session($, on, saved)
  read(thenWritten('errands', () => {
    saved.errands = { dig, revived: ['Helix Fossil'] }
    saved.stats = { ...saved.stats, omanyte: { xp: xpAt(30), caught: true, parked: true } }
  }))
  expect(await run($, 'pick')).toBe("That's been taken already.")
  expect(saved.bag['Rare Candy']).toBeUndefined()
})

test("the Cinnabar Lab's visit, claimed by another session still giving it, isn't given twice", async ($, on) => {
  const dig = { met: 1, done: 25, given: 2, pick: 'Helix Fossil' }
  const saved: Record<string, any> = { mon: 'haunter', wander: false, bag: {}, errands: { dig, lab: { met: 1, done: 3 * HOUR, took: ['Helix Fossil'] } }, labTakeClaim: { value: 1, by: 'another session' }, stats: { haunter: { xp: xpAt(30), caught: true, ...full() } } }
  await session($, on, saved)
  expect(await run($, 'pick')).toBe("That's been taken already.")
  expect(saved.stats.omanyte).toBeUndefined()
  expect(saved.errands.lab).toBeDefined()
})

test('the ripe plots picked at a press are saved empty before the berries go in the bag', async ($, on) => {
  const saved: Record<string, any> = { mon: 'haunter', autoGarden: false, stats: { haunter: { xp: xpAt(30), caught: true, ...full() } }, garden: { plots: [{ berry: 'pecha', water: GARDEN_BERRIES.pecha.water }, { berry: null, water: 0 }, { berry: null, water: 0 }] } }
  const { read } = await session($, on, saved)
  let atBag: any = null
  read((key, value) => {
    if (key === 'bag' && !atBag) atBag = structuredClone(saved.gardenPlots)
    return value
  })
  const tab = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'garden', props: GARDEN_TAB })
  await tab.press({ key: 'garden-harvest', in: 'garden-harvest' })
  expect(atBag.plots[0]).toEqual({ berry: null, water: 0 })
  expect(saved.bag['Pecha Berry']).toBeGreaterThan(0)
})

test('a badge won turns the cheer into the high five at once, before the tick could send it off', async () => {
  const store: Record<string, any> = {}
  const $ = {
    store: { get: async (key) => store[key], set: async (key, value) => void (store[key] = value), delete: async (key) => void delete store[key], keys: async () => Object.keys(store) },
    clock: { now: async () => NOON, after: async () => {} },
    ui: { toast: async () => {}, log: async () => {}, invalidate: () => {} },
    state: { set: async () => {} },
  }
  Object.assign(S, { nowMs: NOON, tick: 0, look: DEFAULT_LOOK, x: 30, columns: 60, mon: 'pikachu', visitor: null, attack: null, evolving: null, trainerWalk: null, trainerCalls: [], choosing: false, maxRows: Infinity, focusUntil: 0, gyms: {}, leagueRoster: [], wild: { trainer: { key: 'brock', index: 1 }, phase: 'battle', mon: 'onix', hp: 1 } })
  for (; S.tick < 300; S.tick++) stepTrainerWalk()
  expect(S.trainerWalk.kind).toBe('cheer')
  gymHit($, 0)
  expect(S.trainerWalk.kind).toBe('highfive')
  stepTrainerWalk()
  expect(S.trainerWalk.stay).toBeGreaterThan(0)
  // The rest of the win, its toasts and the badge saved, let finish
  await new Promise((resolve) => setTimeout(resolve, 50))
  expect(S.trainerCalls).toEqual([])
})

test('a walk on the strip as a battle with a trainer starts walks off, and the cheer comes after it', () => {
  Object.assign(S, { nowMs: NOON, tick: 0, look: DEFAULT_LOOK, x: 30, columns: 60, mon: 'pikachu', visitor: null, wild: null, attack: null, evolving: null, trainerWalk: null, trainerCalls: [{ kind: 'catch', at: NOON }], choosing: false, maxRows: Infinity, focusUntil: 0 })
  stepTrainerWalk()
  for (; S.tick < 60; S.tick++) stepTrainerWalk()
  expect(S.trainerWalk).toMatchObject({ kind: 'catch' })
  expect(S.trainerWalk.stay).toBeUndefined()
  S.wild = { trainer: { key: 'brock', index: 0 }, phase: 'battle' }
  stepTrainerWalk()
  expect(S.trainerWalk.stay).toBeDefined()
  for (const end = S.tick + 2000; S.trainerWalk?.kind !== 'cheer' && S.tick < end; S.tick++) stepTrainerWalk()
  expect(S.trainerWalk?.kind).toBe('cheer')
  S.wild = null
})

test('a story battle Cozy mode ends here lets its beat go for the other sessions', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { debug: true, mon: 'haunter', bag: {}, story: { beats: {}, loot: [] }, stats: { haunter: { xp: xpAt(40), caught: true, ...full(HOUR) } } }
  await working($, on, saved)
  expect(await run($, 'story rocket1')).toBe('You meet Team Rocket Grunt.')
  expect(saved.storyFight).toMatchObject({ beat: 'rocket1' })
  // Another session switches to Cozy, read here as the mode is put in play again
  saved.mode = 'cozy'
  await run($, 'showall')
  expect(saved.storyFight).toBeUndefined()
})
