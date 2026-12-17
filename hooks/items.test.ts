import { test, expect, mock } from '../tests/kit.ts'
import { cardHtml } from './card.js'
import { bagOf, dropFor, ITEM_KINDS, ITEMS, itemNamed, STONES, withItem } from './items.js'
import { xpAt } from './levels.js'
import { bagText } from './texts.js'
import { changeBag } from './play/bag.js'
import { savedBox, turnsAgain } from './play/jobs.js'

const NOON = new Date(2026, 9, 28, 12, 0).getTime()

// A store whose bag another session writes between this session's first read and its write
function racedStore(first: Record<string, any>, meanwhile: Record<string, any>) {
  const values: Record<string, any> = { bag: first }
  let reads = 0
  return {
    values,
    store: {
      get: async (key: string) => {
        if (key === 'bag' && ++reads === 2) values.bag = meanwhile
        return values[key]
      },
      set: async (key: string, value: unknown) => {
        values[key] = value
      },
    },
  }
}

test("an item put in the Bag keeps one another session put in meanwhile, the change made again on the Bag as it reads now", async () => {
  const { values, store } = racedStore({ Potion: 1 }, { Potion: 1, 'Ice Cream': 1 })
  await changeBag({ store }, (bag) => withItem(bag, 'Rare Candy'))
  expect(values.bag).toEqual({ Potion: 1, 'Ice Cream': 1, 'Rare Candy': 1 })
})

test('a helper picked by hand counts as in the Box while it evolves, its record moved before the jobs rename it', async () => {
  const store = { get: async (key: string) => ({ stats: { piloswine: { xp: 1 }, seel: { xp: 1, dead: true } }, evolved: { swinub: 'piloswine' } })[key] }
  const inSave = await savedBox({ store })
  expect(['swinub', 'piloswine', 'seel', 'jynx'].map(inSave)).toEqual([true, true, false, false])
  expect(turnsAgain({ auto: false, helper: 'swinub', helpers: {} }, inSave).auto).toBe(false)
  expect(turnsAgain({ auto: false, helper: 'jynx', helpers: {} }, inSave).auto).toBe(true)
})
const full = (at = NOON) => ({ food: { value: 90, at }, happiness: { value: 90, at } })

// A session showing saved.mon, its store as saved
async function startedWith($, on, saved: Record<string, any>) {
  const toasts: string[] = []
  const clock = mock.clock(on, { now: NOON })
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
  on('tool.call', { tool: 'Bash' }, () => ({ result: { stdout: 'ok', stderr: '', interrupted: false } }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  return { toasts, clock }
}

const run = async ($, args: string) => (await $.command.run({ command: 'pokemon', args })).text
const answer = ($) => $.turn.complete({ turnId: 't', answer: 'ok', durationMs: 30000, isAborted: false, reason: 'answer' })

test('the bag keeps counts of the items it knows, and names are matched loosely', () => {
  expect(bagOf({ 'Fire Stone': 2, 'Rare Candy': 0, 'Master Ball': 3, 'Moon Stone': 1.5 })).toEqual({ 'Fire Stone': 2 })
  expect(withItem({ 'Fire Stone': 1 }, 'Fire Stone', -1)).toEqual({})
  expect(withItem({}, 'Everstone')).toEqual({ Everstone: 1 })
  expect(['rare candy', 'RareCandy', 'fire-stone', 'link cable'].map(itemNamed)).toEqual(['Rare Candy', 'Rare Candy', 'Fire Stone', 'Link Cable'])
  expect(itemNamed('super-potion')).toBe('Super Potion')
  expect(itemNamed('master ball')).toBe(null)
})

test('a catch gives an item a fifth of the time, and a rarer source a better one', () => {
  expect(dropFor('catch', 'common', () => 0.5)).toBe(null)
  expect(dropFor('catch', 'common', () => 0.1)).toBe('Potion')
  expect(['Rare Candy', 'Lucky Egg', 'Link Cable', 'Everstone']).toContain(dropFor('catch', 'rare', () => 0.1))
  expect(['Lucky Egg', 'Link Cable', 'Revive']).toContain(dropFor('hatch', 'rare', () => 0.99))
  for (let k = 0; k < 200; k++) expect(ITEMS).toContain(dropFor('unlock', 'common', Math.random))
})

test('no catch, Bug, Egg but an uncommon one, unlock, quest, or gym gives an evolution stone, rare finds of their places alone', () => {
  const sources = { catch: ['common', 'uncommon', 'rare', 'legendary'], bug: ['common'], hatch: ['common', 'rare'], unlock: ['common'], quest: ['common'], gym: ['common'] }
  for (const [source, tiers] of Object.entries(sources)) {
    for (const tier of tiers) for (let i = 0; i < 20; i++) expect(STONES).not.toContain(dropFor(source, tier, ((n) => () => n)((i + 0.5) / 20 / 5)) ?? '')
  }
  // An uncommon Egg one time in ten, any of the six
  const rolls = (...values: number[]) => () => (values.length > 1 ? values.shift() : values[0])
  expect(dropFor('hatch', 'uncommon', rolls(0.05, 0.99))).toBe('Sun Stone')
  expect(dropFor('hatch', 'uncommon', rolls(0.1, 0))).toBe('Rare Candy')
  const shells = Array.from({ length: 1000 }, (_, i) => dropFor('hatch', 'uncommon', rolls(i / 1000, 0.5)))
  expect(shells.filter((item) => STONES.includes(item)).length).toBe(100)
})

test('/pokemon bag lists each item, its count, and what it evolves or does', () => {
  expect(bagText({})).toMatch(/^Your bag is empty\. Items turn up from catches, fixed Bugs, hatched Eggs, and Trainer Card unlocks\.\n🎣 Old Rod: /)
  const text = bagText({ 'Fire Stone': 2, 'Rare Candy': 1, 'Link Cable': 1 })
  expect(text).toContain('Fire Stone ×2')
  expect(text).toContain('Evolves Vulpix, Growlithe, or Eevee')
  expect(text).toContain('Evolves Kadabra, Machoke, Graveler, or Haunter, as a trade would')
  expect(text).toContain('Raises a mon a level')
  // The rod in hand, as the badges give it, and the next one
  expect(text).toMatch(/\n🎣 Old Rod: A bite one time in three, mostly a Magikarp, at .+ The Good Rod comes with the third badge\.\nStill to come: Great Ball with the second badge, /)
})

test('a stone evolution needs the stone from the bag, and spends it', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { mon: 'pikachu', stats: { pikachu: { xp: xpAt(20), caught: true, ...full() } } }
  const { clock } = await startedWith($, on, saved)
  expect(await run($, 'evolve')).toBe('Pikachu needs a Thunder Stone to evolve into Raichu. Evolution stones are rare: your mon finds one now and then at a place that has it.')
  expect(await run($, 'use thunder stone')).toBe('You have no Thunder Stone. /pokemon bag lists your items.')
  saved.bag = { 'Thunder Stone': 1, 'Fire Stone': 1 }
  expect(await run($, 'use fire stone')).toBe('A Fire Stone does nothing for Pikachu.')
  expect(await run($, 'use thunder stone')).toBe('You use a Thunder Stone on Pikachu.')
  expect(saved.bag).toEqual({ 'Fire Stone': 1 })
  await clock.advance(20000)
  expect(saved.mon).toBe('raichu')
})

test('Rare Candy raises a mon a level at once, the one on show or another in the box', async ($, on) => {
  const saved: Record<string, any> = {
    mon: 'dratini',
    bag: { 'Rare Candy': 2 },
    stats: { dratini: { xp: xpAt(10) + 5, caught: true, ...full() }, pidgey: { xp: xpAt(5), caught: true, parked: true, ...full() } },
  }
  const { toasts } = await startedWith($, on, saved)
  expect(await run($, 'use rare candy')).toBe('You give Dratini a Rare Candy.')
  expect(saved.stats.dratini.xp).toBe(xpAt(11))
  expect(toasts).toContain('Dratini grew to Lv. 11!')
  expect(await run($, 'use rare candy pidgey')).toBe('You give Pidgey a Rare Candy.')
  expect(saved.stats.pidgey.xp).toBe(xpAt(6))
  expect(saved.bag).toEqual({})
  expect(await run($, 'use rare candy')).toBe('You have no Rare Candy. /pokemon bag lists your items.')
})

test('a Lucky Egg doubles the XP of the next turns, and the stats and the pane count them down', async ($, on) => {
  const saved: Record<string, any> = { mon: 'dragonair', bag: { 'Lucky Egg': 1 }, stats: { dragonair: { xp: xpAt(40) + 10, caught: true, ...full() } } }
  await startedWith($, on, saved)
  const pane = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'pokemon', props: { title: 'Dragonair', isFocused: false, bodyColumns: 60, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} } })
  const shown = async () => JSON.stringify(await pane.drawn())
  await answer($)
  expect(await shown()).not.toContain('🥚')
  const plain = saved.stats.dragonair.xp - (xpAt(40) + 10)
  expect(await run($, 'use lucky egg')).toBe('You use a Lucky Egg. Dragonair earns double the XP for 20 turns.')
  const before = saved.stats.dragonair.xp
  await answer($)
  expect(saved.stats.dragonair.xp - before).toBe(plain * 2)
  expect(saved.lucky).toBe(19)
  expect(await run($, 'stats')).toContain('\n  Lucky Egg   Double the XP for 19 more turns\n')
  // The turns left show under the mon's level in the pane
  expect(await shown()).toMatch(/"🥚",[^↑]{0,80}"success"[^↑]{0,40}"↑"[^9]{0,20}" 19"/)
})

test('an Everstone held keeps a mon from evolving until it is taken back', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { mon: 'charmander', bag: { Everstone: 1 }, stats: { charmander: { xp: 16 ** 3 - 1, caught: true, ...full() } } }
  const { clock } = await startedWith($, on, saved)
  expect(await run($, 'use everstone')).toBe("Charmander holds the Everstone. It won't evolve until you take it back.")
  expect(saved.bag).toEqual({})
  await answer($)
  await clock.advance(20000)
  expect(saved.mon).toBe('charmander')
  expect(await run($, 'evolve')).toBe("Charmander holds an Everstone, so it won't evolve. The Bag's Everstone takes it back.")
  expect(await run($, 'stats')).toContain("\n  Holds       An Everstone, so it won't evolve\n")
  expect(await run($, 'use everstone')).toBe('You take the Everstone back from Charmander.')
  expect(saved.bag).toEqual({ Everstone: 1 })
  // Past its level as it held the stone, it evolves now it's taken back, as autoevolve has it
  await clock.advance(20000)
  expect(saved.mon).toBe('charmeleon')
})

test('a hatched Egg leaves an item, in the bag and the journal', { timeoutMs: 60000 }, async ($, on) => {
  const egg = { mon: 'pidgey', key: 'pidgey', tier: 'rare', variant: 'default', steps: 799, total: 800 }
  const saved: Record<string, any> = { mon: 'haunter', egg, journal: [], bugs: false, stats: { haunter: { xp: 21333, ...full() } } }
  const { clock, toasts } = await startedWith($, on, saved)
  await $.tool.call({ tool: 'Bash', command: 'ok' })
  await run($, 'hatch')
  await clock.advance(4000)
  // Toasts close together come out as one a moment later
  await clock.advance(1600)
  const [item] = Object.keys(saved.bag)
  expect(['Lucky Egg', 'Link Cable', "King's Rock", 'Metal Coat', 'Dragon Scale', 'Up-Grade', 'Revive']).toContain(item)
  const anItem = (/^[AEIOU]/.test(item) ? 'an ' : 'a ') + item
  expect(toasts).toContain('You found ' + anItem + " in the Egg's shell! The Bag tab holds it.")
  await clock.advance(100)
  expect(saved.journal.map((e) => e.text)).toContain('Found ' + anItem + " in the Egg's shell")
})

test('the Trainer Card shows the bag as chips, each item with its count, what it does on hover', () => {
  const bagged = cardHtml({ bag: { 'Fire Stone': 2, 'Rare Candy': 1 } }, NOON)
  expect(bagged).toContain('<span class="label">Bag</span>')
  expect(bagged).toContain('<span class="item" title="Evolves Vulpix, Growlithe, or Eevee"><i style="background:#e0623a"></i>Fire Stone <b>×2</b></span>')
  expect(bagged).toContain('title="Raises a mon a level"><i style="background:#e86aa6"></i>Rare Candy <b>×1</b></span>')
  expect(bagged.indexOf('Fire Stone')).toBeLessThan(bagged.indexOf('Rare Candy'))
  expect(cardHtml({}, NOON)).toContain('No items yet.')
  expect(cardHtml({ bag: { 'Poké Flute': 1 } }, NOON)).toContain('background:#5a9ad8')
  // Shuckle's juice, kept apart from the bag, among the items
  expect(cardHtml({ berryJuice: { count: 2, day: null, made: 2 } }, NOON)).toContain('background:#f0a030')
})

test('every item is of one kind in the bag, so each has a tile under one heading', () => {
  const kinded = ITEM_KINDS.flatMap((kind) => kind.items)
  expect([...kinded].sort()).toEqual([...ITEMS].sort())
})

// The pane on the desktop, and the labels of its stone evolution buttons, none when there are none
async function stonePane($) {
  const pane = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'pokemon', props: { title: 'Pokémon', isFocused: false, bodyColumns: 60, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} } })
  const labels = async () => (JSON.stringify(await pane.drawn()).includes('evolve-into-') ? (await pane.drawn({ in: 'evolve' })).children.map((b) => (b.props ?? b).label) : [])
  return { pane, labels }
}

test("a button offers a stone's evolution from Lv. 30 with the stone in the bag, and a press spends it", { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { mon: 'pikachu', bag: { 'Thunder Stone': 1, 'Rare Candy': 1 }, stats: { pikachu: { xp: xpAt(29), caught: true, ...full() } } }
  const { clock, toasts } = await startedWith($, on, saved)
  const { pane, labels } = await stonePane($)
  expect(await labels()).toEqual([])
  await run($, 'use rare candy')
  expect(await labels()).toEqual(['✨ Raichu'])
  await pane.press({ key: 'evolve-into-raichu', in: 'evolve' })
  expect(toasts.at(-1)).toBe('You use a Thunder Stone on Pikachu.')
  expect(saved.bag).toEqual({})
  await clock.advance(20000)
  expect(saved.mon).toBe('raichu')
  expect(await labels()).toEqual([])
})

test("a family's third form waits for Lv. 40 before its button shows, and one with no stone in the bag shows none", { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { mon: 'gloom', bag: { 'Leaf Stone': 1, 'Rare Candy': 1 }, stats: { gloom: { xp: xpAt(39), caught: true, ...full() } } }
  await startedWith($, on, saved)
  const { labels } = await stonePane($)
  expect(await labels()).toEqual([])
  await run($, 'use rare candy')
  expect(await labels()).toEqual(['✨ Vileplume'])
})

test("in Cozy mode the button needs no stone, and /pokemon stones turns it off", async ($, on) => {
  const saved: Record<string, any> = { mode: 'cozy', mon: 'pikachu', stats: { pikachu: { xp: xpAt(30), caught: true, ...full() } } }
  await startedWith($, on, saved)
  const { labels } = await stonePane($)
  expect(await labels()).toEqual(['✨ Raichu'])
  expect(await run($, 'stones')).toMatch(/^No button offers/)
  expect(saved.stoneButton).toBe(false)
  expect(await labels()).toEqual([])
})

test('with autoevolve off, a mon at its evolution level gets a button for it, which evolves it', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { mon: 'charmander', autoEvolve: false, bag: { 'Rare Candy': 1 }, stats: { charmander: { xp: xpAt(15), caught: true, ...full() } } }
  const { clock, toasts } = await startedWith($, on, saved)
  const { pane, labels } = await stonePane($)
  expect(await labels()).toEqual([])
  await run($, 'use rare candy')
  expect(await labels()).toEqual(['✨ Charmeleon'])
  await pane.press({ key: 'evolve-into-charmeleon', in: 'evolve' })
  expect(toasts.at(-1)).toBe('You let Charmander evolve.')
  await clock.advance(20000)
  expect(saved.mon).toBe('charmeleon')
  expect(await labels()).toEqual([])
})

test("a Lucky Egg used with turns left adds its turns to them", async ($, on) => {
  const saved: Record<string, any> = { mon: 'dragonair', lucky: 15, bag: { 'Lucky Egg': 1 }, stats: { dragonair: { xp: xpAt(40) + 10, caught: true, ...full() } } }
  await startedWith($, on, saved)
  expect(await run($, 'use lucky egg')).toBe('You use a Lucky Egg. Dragonair earns double the XP for 35 turns.')
  expect(saved.lucky).toBe(35)
  expect(saved.bag['Lucky Egg'] ?? 0).toBe(0)
})
