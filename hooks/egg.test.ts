import { test, expect, mock } from '../tests/kit.ts'
import { anotherSession, modTree, paintedIn } from '../tests/helpers.ts'
import { DEX, hasShinyCharm, isCaught, LEGENDARY, SHINY_ODDS, shinyRolled } from './dex.js'
import { baseOf, canBreed, daycareEgg, EGG_MONS, EGG_STEPS, eggRowStamps, giftEgg, newEgg, ROW_HEIGHT, ROW_WIDTH, tierEgg } from './egg.js'
import { fromAnotherTrainer } from './records.js'
import { S } from './state.js'
import { BABIES, preEvolutionOf } from './evolutions.js'
import { stampsSvg } from './svg.js'
import { withoutEgg } from './play/hatching.js'

const STATS = { haunter: { xp: 21333, food: { value: 90, at: 0 }, happiness: { value: 90, at: 0 } } }
const PIDGEY_EGG = { mon: 'pidgey', key: 'pidgey', tier: 'common', variant: 'default', steps: 0, total: 300 }

// A session showing Haunter on the desktop, whose Bash calls work but for `false`
async function startedWith($, on, extra: Record<string, unknown> = {}) {
  const saved: Record<string, any> = { mon: 'haunter', stats: structuredClone(STATS), ...extra }
  const toasts: string[] = []
  const clock = mock.clock(on, { now: 0 })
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
const answer = ($) => $.turn.complete({ turnId: 't', answer: 'ok', durationMs: 1000, isAborted: false, reason: 'answer' })
const bash = ($, command: string, agentId?: string) => $.tool.call({ tool: 'Bash', command, ...(agentId ? { agentId } : {}) })

test('an Egg holds a gen 1 base form or a gen 2 baby not caught yet, never a legendary, with steps by its rarity', () => {
  const bases = [...DEX.filter((key) => preEvolutionOf(key) === null && !LEGENDARY.includes(key)), ...BABIES]
  const dex = Object.fromEntries(bases.filter((key) => key !== 'pidgey').map((key) => [key, { seen: 1, caught: 1 }]))
  for (let k = 0; k < 20; k++) {
    const egg = newEgg(dex, Math.random)
    expect(egg.mon).toBe('pidgey')
    expect(egg).toMatchObject({ key: 'pidgey', tier: 'common', steps: 0, total: EGG_STEPS.common })
  }
  // With every base form caught, any of them comes
  const all = Object.fromEntries(bases.map((key) => [key, { seen: 1, caught: 1 }]))
  for (let k = 0; k < 50; k++) {
    const egg = newEgg(all, Math.random)
    expect(bases).toContain(egg.key)
    expect(egg.total).toBe(EGG_STEPS[egg.tier])
  }
})

test("before Johto an Egg never holds a gen 2 baby, Oak's gift of an uncommon one neither, so none tells of Johto early", () => {
  const bases = DEX.filter((key) => preEvolutionOf(key) === null && !LEGENDARY.includes(key))
  // Every gen 1 base form caught, the babies not
  const dex = Object.fromEntries(bases.map((key) => [key, { seen: 1, caught: 1 }]))
  for (let k = 0; k < 50; k++) {
    expect(BABIES).not.toContain(newEgg(dex, Math.random, false).key)
    expect(BABIES).not.toContain(tierEgg(dex, 'uncommon', Math.random, false).key)
  }
  // Once Johto has opened, the babies not caught come first
  expect(BABIES).toContain(newEgg(dex, Math.random, true).key)
  expect(BABIES).toContain(tierEgg(dex, 'uncommon', Math.random, true).key)
})

test('every 40 answered turns with no Egg carried, the mon finds one', async ($, on) => {
  const { saved, toasts } = await startedWith($, on, { eggTurns: 38 })
  await answer($)
  expect(saved.eggTurns).toBe(39)
  expect(saved.egg).toBeUndefined()
  await answer($)
  expect(saved.eggTurns).toBe(0)
  expect(saved.egg).toMatchObject({ steps: 0, total: EGG_STEPS[saved.egg.tier] })
  expect(preEvolutionOf(saved.egg.key)).toBe(null)
  // It never tells how many steps, since that would tell how rare a mon is inside
  expect(toasts.at(-1)).toBe('Haunter found an Egg! It hatches as you work, a step for each tool call that works.')
  // Carrying one, the turns aren't counted
  await answer($)
  expect(saved.eggTurns).toBe(0)
})

test('each tool call that works is a step, and one that fails or a subagent\'s is not', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { egg: PIDGEY_EGG, bugs: false })
  await bash($, 'ok')
  await bash($, 'ok')
  // Steps are counted here and saved half a minute on, with no other session open to show them
  // sooner, so a run of calls costs one write
  expect(saved.egg.steps).toBe(0)
  await clock.advance(30000)
  expect(saved.egg.steps).toBe(2)
  await bash($, 'false')
  await bash($, 'ok', 'a1')
  await clock.advance(30000)
  expect(saved.egg.steps).toBe(2)
  expect(await run($, 'stats')).toContain('\n  Egg         It looks like it will take a while to hatch.\n')
})

test('the last step leaves the Egg ready, and once told it hatches, the mon in it joining the box as a catch does', async ($, on) => {
  const { saved, toasts, clock } = await startedWith($, on, { egg: { ...PIDGEY_EGG, steps: 299 } })
  expect(await run($, 'hatch')).toBe("The Egg isn't ready yet. Sounds come from inside! It's going to hatch soon!")
  await bash($, 'ok')
  // Saved beside the call, which doesn't wait for it
  await clock.advance(100)
  expect(toasts.at(-1)).toBe('The Egg is ready to hatch! Press Hatch, or /pokemon hatch.')
  expect(saved.egg).toMatchObject({ steps: 300, ready: true })
  expect(saved.egg.hatching).toBeUndefined()
  // It waits, however much more work is done
  await bash($, 'ok')
  await clock.advance(4000)
  expect(saved.egg).toMatchObject({ steps: 300, ready: true })
  expect(await run($, 'stats')).toContain("It's ready to hatch!")
  expect(await run($, 'hatch')).toBe('Oh? The Egg is hatching!')
  expect(saved.egg.hatching).toEqual(expect.any(String))
  expect(await run($, 'hatch')).toBe('The Egg is hatching already!')
  await clock.advance(4000)
  expect(toasts).toContain('Congratulations! A Pidgey hatched from the Egg! It joined your box.')
  expect(saved.egg).toBeUndefined()
  expect(saved.stats.pidgey).toEqual({ xp: 125, caught: true, met: expect.any(Number), parked: true, ball: 'Poké Ball' })
  expect(isCaught(saved.dex.pidgey)).toBe(true)
  expect(saved.hatched).toBe(1)
})

test('a shiny Egg hatches a shiny mon, marked shiny in the Pokédex', async ($, on) => {
  const { saved, toasts, clock } = await startedWith($, on, { egg: { ...PIDGEY_EGG, variant: 'shiny', steps: 299 } })
  await bash($, 'ok')
  await run($, 'hatch')
  await clock.advance(4000)
  expect(toasts).toContain('Congratulations! A shiny Pidgey hatched from the Egg! It joined your box.')
  expect(saved.dex.pidgey.shiny).toBe(true)
})

test('the first baby of a save hatched is said so in the Journal, and Professor Elm calls of it', async ($, on) => {
  const PICHU_EGG = { ...PIDGEY_EGG, mon: 'pichu', key: 'pichu', tier: 'uncommon' }
  const { saved, clock } = await startedWith($, on, { egg: { ...PICHU_EGG, steps: 299 } })
  await bash($, 'ok')
  await run($, 'hatch')
  await clock.advance(4000)
  const notes = () => (saved.journal ?? []).map((e) => e.text)
  expect(notes()).toContain('A Pichu hatched from the Egg, your first baby Pokémon')
  expect(saved.loreTold).toContain('first-baby')
  expect(saved.oakNews).toContain('lore:first-baby')
})

// A save older than Elm's word of the first baby, with a baby caught before, another or the same
for (const [kind, dex] of [['another', { togepi: { seen: 1, caught: 1, catches: 1 } }], ['the same', { pichu: { seen: 1, caught: 1, catches: 1 } }]]) {
  test(`a save with ${kind} baby caught before hears nothing of a first baby`, async ($, on) => {
    const { saved, clock } = await startedWith($, on, { egg: { ...PIDGEY_EGG, mon: 'pichu', key: 'pichu', tier: 'uncommon', steps: 299 }, dex })
    await bash($, 'ok')
    await run($, 'hatch')
    await clock.advance(4000)
    expect((saved.journal ?? []).map((e) => e.text)).toContain('A Pichu hatched from the Egg')
    expect(saved.loreTold ?? []).not.toContain('first-baby')
  })
}

test('before Johto the Egg a mon finds holds no baby, though every other kind is caught', async ($, on) => {
  const bases = DEX.filter((key) => preEvolutionOf(key) === null && !LEGENDARY.includes(key))
  const dex = Object.fromEntries(bases.map((key) => [key, { seen: 1, caught: 1 }]))
  const { saved } = await startedWith($, on, { eggTurns: 39, dex })
  await answer($)
  expect(saved.egg).toBeDefined()
  expect(BABIES).not.toContain(saved.egg.mon)
})

test('a baby hatched once Elm told of the first is told as any mon hatched is', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { egg: { ...PIDGEY_EGG, mon: 'pichu', key: 'pichu', tier: 'uncommon', steps: 299 }, loreTold: ['first-baby'] })
  await bash($, 'ok')
  await run($, 'hatch')
  await clock.advance(4000)
  expect((saved.journal ?? []).map((e) => e.text)).toContain('A Pichu hatched from the Egg')
  expect(saved.oakNews ?? []).not.toContain('lore:first-baby')
})

test('a mon hatched not a baby tells nothing of babies', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { egg: { ...PIDGEY_EGG, steps: 299 } })
  await bash($, 'ok')
  await run($, 'hatch')
  await clock.advance(4000)
  expect((saved.journal ?? []).map((e) => e.text)).toContain('A Pidgey hatched from the Egg')
  expect(saved.loreTold ?? []).not.toContain('first-baby')
})

test('an Egg left hatching when its session closed hatches as the next one starts', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { egg: { ...PIDGEY_EGG, steps: 300, hatching: true } })
  await clock.advance(4000)
  expect(saved.egg).toBeUndefined()
  expect(saved.stats.pidgey).toBeDefined()
})

const mountPane = ($, bodyRows = 60) =>
  $.ui.mount({
    plugin: 'pokeclaude-mod',
    surface: 'desktop',
    component: 'Pane',
    requestId: 'pokemon',
    props: { title: 'Pokémon', isFocused: false, bodyColumns: 53, placement: 'dock', scroll: { offset: 0, bodyRows }, view: {} },
  })
function nodesOf(tree) {
  const nodes: any[] = []
  const walk = (node) => {
    if (!node || typeof node !== 'object') return
    nodes.push(node)
    for (const child of node.children ?? node.props?.children ?? []) walk(child)
  }
  walk(tree)
  return nodes
}
const textOf = (nodes) => nodes.flatMap((n) => (n.children ?? n.props?.children ?? []).filter((c) => typeof c === 'string')).join('\n')
const propsOf = (n) => n.props ?? n
const SHELL = 'fill="#f3ead2"'

test('on the desktop band the Egg stands at its left end, small, with a bar, and its Hatch button once ready', async ($, on) => {
  on('ui.render', () => ({ type: 'Text', props: {}, children: ['drawn by Claude Code'] }))
  const { clock, saved } = await startedWith($, on, { pane: false, egg: { ...PIDGEY_EGG, steps: 150 } })
  const band = await $.ui.mount({
    plugin: 'pokeclaude-mod', surface: 'desktop', component: 'AbovePrompt', requestId: 'band', viewport: { columns: 120, rows: 40 },
    props: { hasSurvey: false, isWorking: false, maxRows: 20, bodyColumns: 120, scroll: { offset: 0, bodyRows: 20 }, view: {} },
  })
  await clock.advance(100)
  let tree = await band.drawn()
  const mine = modTree(tree)
  const left = (mine.props?.children ?? mine.children)[0]
  const first = (left.props?.children ?? left.children)[0]
  expect(first.key ?? propsOf(first).key).toBe('band-egg')
  const svgs = nodesOf(tree).filter((n) => n.type === 'Svg')
  // The Egg's own picture has its shell, and the scene's has none
  expect(svgs.some((n) => propsOf(n).alt === 'Egg' && propsOf(n).source.includes(SHELL))).toBe(true)
  expect(svgs.filter((n) => propsOf(n).alt !== 'Egg').every((n) => !propsOf(n).source.includes(SHELL))).toBe(true)
  expect(textOf(nodesOf(tree))).toContain('■■■')
  expect(textOf(nodesOf(tree))).toContain('□□□')
  expect(nodesOf(tree).some((n) => n.type === 'Client' && (n.key ?? propsOf(n).key) === 'hatch')).toBe(false)
  saved.egg = { ...PIDGEY_EGG, steps: 300, ready: true }
  await clock.advance(2100)
  tree = await band.drawn()
  expect(nodesOf(tree).some((n) => n.type === 'Client' && (n.key ?? propsOf(n).key) === 'hatch')).toBe(true)
})

test('on the desktop band a present stands beside the Egg with its Open button, and shows what was inside once open', async ($, on) => {
  on('ui.render', () => ({ type: 'Text', props: {}, children: ['drawn by Claude Code'] }))
  const { clock, saved, toasts } = await startedWith($, on, { pane: false, egg: { ...PIDGEY_EGG, steps: 150 }, presents: [{ event: 'Halloween' }] })
  const band = await $.ui.mount({
    plugin: 'pokeclaude-mod', surface: 'desktop', component: 'AbovePrompt', requestId: 'band', viewport: { columns: 120, rows: 40 },
    props: { hasSurvey: false, isWorking: false, maxRows: 20, bodyColumns: 120, scroll: { offset: 0, bodyRows: 20 }, view: {} },
  })
  await clock.advance(100)
  const tree = await band.drawn()
  const mine = modTree(tree)
  const left = (mine.props?.children ?? mine.children)[0]
  expect((left.props?.children ?? left.children).map((n) => n.key ?? propsOf(n).key)).toEqual(['band-egg', 'band-present'])
  expect(nodesOf(tree).some((n) => n.type === 'Svg' && propsOf(n).alt === 'Present')).toBe(true)
  await band.press({ key: 'open-present', in: 'open-present' })
  expect(toasts.at(-1)).toBe('You untie the ribbon...')
  await clock.advance(3000)
  expect(saved.presents).toEqual([])
  expect(textOf(nodesOf(await band.drawn()))).toMatch(/Inside: an? .+!/)
})

test('on the desktop band the mon just hatched stands a while at its left end in the Egg\'s place, named under it', async ($, on) => {
  on('ui.render', () => ({ type: 'Text', props: {}, children: ['drawn by Claude Code'] }))
  const { clock } = await startedWith($, on, { pane: false, egg: { ...PIDGEY_EGG, steps: 300, ready: true } })
  const band = await $.ui.mount({
    plugin: 'pokeclaude-mod', surface: 'desktop', component: 'AbovePrompt', requestId: 'band', viewport: { columns: 120, rows: 40 },
    props: { hasSurvey: false, isWorking: false, maxRows: 20, bodyColumns: 120, scroll: { offset: 0, bodyRows: 20 }, view: {} },
  })
  await clock.advance(100)
  await band.press({ key: 'hatch-egg', in: 'hatch' })
  await clock.advance(4000)
  const shown = nodesOf(await band.drawn())
  const hatched = shown.find((n) => (n.key ?? propsOf(n).key) === 'band-hatched')
  expect(nodesOf(hatched).some((n) => n.type === 'Svg' && propsOf(n).alt === 'Pidgey')).toBe(true)
  expect(textOf(nodesOf(hatched))).toBe('Pidgey!')
  expect(shown.some((n) => (n.key ?? propsOf(n).key) === 'band-egg')).toBe(false)
  await clock.advance(6000)
  expect(nodesOf(await band.drawn()).some((n) => (n.key ?? propsOf(n).key) === 'band-hatched')).toBe(false)
})

test('with room in the desktop pane, the Egg gets a row of its own, with a bar and words but no numbers', async ($, on) => {
  const { clock } = await startedWith($, on, { egg: { ...PIDGEY_EGG, steps: 150 } })
  const view = await mountPane($)
  await clock.advance(100)
  const nodes = nodesOf(await view.drawn())
  const svgs = nodes.filter((n) => n.type === 'Svg')
  expect(propsOf(svgs[0]).source).not.toContain(SHELL)
  expect(svgs.some((n) => propsOf(n).alt === 'Egg' && propsOf(n).source.includes(SHELL))).toBe(true)
  const text = textOf(nodes)
  expect(text).toContain('■■■■■')
  expect(text).toContain('□□□□□')
  expect(text).toContain('It moves around inside sometimes.')
  expect(text).not.toMatch(/\d+\s*\/\s*\d+ steps|Pidgey/)
  // The row says how the Egg is doing, so the mon's card doesn't
  const spot = nodes.find((n) => n.type === 'Client' && (n.key ?? propsOf(n).key) === 'touch-haunter')
  expect(propsOf(spot).props.spots[0].card.some((line) => line.startsWith('Egg:'))).toBe(false)
})

test('the desktop pane, its pictures scaled to its width, gives the Egg its own row however short it is', async ($, on) => {
  const { clock } = await startedWith($, on, { egg: PIDGEY_EGG })
  const view = await mountPane($, 14)
  await clock.advance(100)
  const nodes = nodesOf(await view.drawn())
  const svgs = nodes.filter((n) => n.type === 'Svg')
  expect(svgs.some((n) => propsOf(n).alt === 'Egg')).toBe(true)
  expect(propsOf(svgs[0]).source).not.toContain(SHELL)
  // The row tells how the Egg is doing, so the mon's card doesn't
  const spot = nodes.find((n) => n.type === 'Client' && (n.key ?? propsOf(n).key) === 'touch-haunter')
  expect(propsOf(spot).props.spots[0].card.join(' ')).not.toContain('Egg:')
})

test('a step makes the Egg hop with sparkles, and the mon hatched shows in its row a while', async ($, on) => {
  const { clock } = await startedWith($, on, { egg: { ...PIDGEY_EGG, steps: 298 } })
  const view = await mountPane($)
  const eggSvg = async () => propsOf(nodesOf(await view.drawn()).find((n) => n.type === 'Svg' && propsOf(n).alt === 'Egg')).source
  const still = await eggSvg()
  await bash($, 'ok')
  await clock.advance(100)
  expect(await eggSvg()).not.toBe(still)
  expect(await eggSvg()).toContain('fill="#fff2a0"')
  await bash($, 'ok')
  // Ready, its row has a button that hatches it
  await clock.advance(100)
  expect(textOf(nodesOf(await view.drawn()))).toContain("It's ready to hatch!")
  await view.press({ key: 'hatch-egg', in: 'hatch' })
  await clock.advance(4000)
  const shown = nodesOf(await view.drawn())
  expect(shown.some((n) => n.type === 'Svg' && propsOf(n).alt === 'Pidgey')).toBe(true)
  expect(textOf(shown)).toContain('A Pidgey hatched!')
  await clock.advance(6000)
  expect(textOf(nodesOf(await view.drawn()))).not.toContain('hatched')
})

test('the big Egg\'s crack grows with its steps, and its shell glows near hatching', () => {
  const drawn = (steps, tick = 0) => stampsSvg(eggRowStamps({ ...PIDGEY_EGG, steps }, { hatching: null, tick, steppedAt: -Infinity }), ROW_WIDTH, ROW_HEIGHT)
  const crack = (svg) => paintedIn(svg, '#4a3a28')
  expect(crack(drawn(0))).toBe(0)
  const half = crack(drawn(150))
  const most = crack(drawn(270))
  expect(half).toBeGreaterThan(0)
  expect(most).toBeGreaterThan(half)
  const glow = 'fill="#fff6c8"'
  expect(drawn(200, 0)).not.toContain(glow)
  expect([0, 10].some((tick) => drawn(290, tick).includes(glow))).toBe(true)
})

test('an Egg\'s shell shows its rarity, and a rarer one shines, twinkles, and bursts bigger', () => {
  const egg = (tier) => ({ ...PIDGEY_EGG, tier, steps: 0, total: EGG_STEPS[tier] })
  const drawn = (tier, tick, opts = {}) => stampsSvg(eggRowStamps(egg(tier), { hatching: null, tick, steppedAt: -Infinity, ...opts }), ROW_WIDTH, ROW_HEIGHT)
  const pixels = paintedIn
  // Cream, blue, and gold shells
  expect(drawn('common', 30)).toContain('fill="#f3ead2"')
  expect(drawn('uncommon', 30)).toContain('fill="#a9d2f5"')
  expect(drawn('rare', 30)).toContain('fill="#f2c43c"')
  // A shine sweeps across an uncommon Egg now and then, never a common one
  const shine = (tier, tick) => pixels(drawn(tier, tick), '#ffffff')
  expect(shine('uncommon', 8)).toBeGreaterThan(shine('uncommon', 30))
  expect(shine('common', 8)).toBe(shine('common', 30))
  // A rare Egg twinkles in gold while idle, half the time
  const gold = 'fill="#ffd54f"'
  expect(drawn('rare', 36)).toContain(gold)
  expect(drawn('rare', 30)).not.toContain(gold)
  expect(drawn('common', 30)).not.toContain('fill="#fff2a0"')
  // A step's sparks take the rarity's color
  expect(drawn('uncommon', 31, { steppedAt: 30 })).toContain('fill="#dfe6ef"')
  // Bursting, a rare Egg throws off more sparks than a common one
  const burst = (tier) => stampsSvg(eggRowStamps(egg(tier), { hatching: { start: 0 }, tick: 50, steppedAt: -Infinity }), ROW_WIDTH, ROW_HEIGHT)
  expect(pixels(burst('rare'), '#ffd54f')).toBeGreaterThan(pixels(burst('common'), '#fff2a0'))
})

const PAIR = { dratini: { xp: 30 ** 3, friendship: 160 }, onix: { xp: 30 ** 3, friendship: 160 } }

test('a Day Care pair of friendly buddies finds an Egg of one of their families every 20 turns together', async ($, on) => {
  const stats = { ...structuredClone(STATS), ...structuredClone(PAIR) }
  const { saved, toasts } = await startedWith($, on, { stats, buddies: ['dratini', 'onix'], daycareTurns: 18 })
  expect(await run($, 'stats')).toContain('\n  Day Care    Dratini and Onix are getting along\n')
  await answer($)
  expect(saved.daycareTurns).toBe(19)
  expect(saved.egg).toBeUndefined()
  await answer($)
  expect(['dratini', 'onix']).toContain(saved.egg.mon)
  expect(saved.egg).toMatchObject({ daycare: true, steps: 0, total: EGG_STEPS[saved.egg.tier] })
  expect(saved.daycareTurns).toBe(0)
  expect(saved.eggTurns).toBe(0)
  expect(toasts.at(-1)).toBe('Your Day Care pair, Dratini and Onix, found an Egg! It hatches as you work, a step for each tool call that works.')
})

test('buddies not yet friendly enough make no Day Care pair', async ($, on) => {
  const stats = { ...structuredClone(STATS), ...structuredClone(PAIR), onix: { xp: 30 ** 3, friendship: 120 } }
  const { saved } = await startedWith($, on, { stats, buddies: ['dratini', 'onix'] })
  await answer($)
  expect(saved.daycareTurns).toBeUndefined()
  expect(await run($, 'stats')).not.toContain('Day Care')
})

test('every mon caught but Mew gives the Shiny Charm, and it and an Egg from another trainer roll more for a shiny', () => {
  const full = Object.fromEntries(DEX.filter((key) => key !== 'mew').map((key) => [key, { seen: 1, caught: 1 }]))
  expect(hasShinyCharm(full)).toBe(true)
  expect(hasShinyCharm({ ...full, pidgey: { seen: 1 } })).toBe(false)
  expect(hasShinyCharm(null)).toBe(false)
  // A roll just past the odds is a shiny only with the charm's rolls, and one that ran away comes back as it was
  const roll = () => SHINY_ODDS * 1.5
  expect(shinyRolled({ variant: 'default' }, {}, roll)).toBe(false)
  expect(shinyRolled({ variant: 'default' }, full, roll)).toBe(true)
  expect(shinyRolled({ variant: 'default', runaway: true }, full, roll)).toBe(false)
  // Day Care odds are 1 in 32: the Masuda method's rolls make 4 in 32, and the charm's 6 in 32
  const egg = (at, options) => daycareEgg(['dratini', 'onix'], ((n) => () => (n++ === 0 ? 0 : at))(0), options).variant
  expect(egg(3 / 32, {})).toBe('default')
  expect(egg(3 / 32, { masuda: true })).toBe('shiny')
  expect(egg(5 / 32, { masuda: true })).toBe('default')
  expect(egg(5 / 32, { masuda: true, dex: full })).toBe('shiny')
  // Only a mon sent by another trainer counts, not your own code, nor a trade from before senders were kept
  S.stats = { abra: { traded: { from: 'Ash', at: 1, trainer: 7 } }, onix: { traded: { from: 'You', at: 1, trainer: 5 } }, pidgey: { traded: { from: 'Old', at: 1 } }, rattata: {} }
  expect(['abra', 'onix', 'pidgey', 'rattata'].filter(fromAnotherTrainer(5))).toEqual(['abra'])
})

test('a Day Care Egg holds the first of a family, and a legendary never breeds', () => {
  expect(baseOf('dragonite')).toBe('dratini')
  expect(baseOf('raichu')).toBe('pikachu')
  expect(baseOf('crobat')).toBe('zubat')
  expect(canBreed('dragonair')).toBe(true)
  expect(canBreed('mewtwo')).toBe(false)
})

test('an Egg holding a baby another session found walks on here too', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { bugs: false, sessions: anotherSession() })
  saved.egg = { mon: 'pichu', key: 'pichu', tier: 'common', variant: 'default', steps: 10, total: 300 }
  await clock.advance(2100)
  await bash($, 'ok')
  await clock.advance(5000)
  expect(saved.egg.steps).toBe(11)
  // So it isn't taken for no Egg, and no new one is found over it
  saved.eggTurns = 39
  await answer($)
  expect(saved.egg.mon).toBe('pichu')
})

test("an Egg another session is hatching now is left to it, and one whose session closed partway is taken over", async ($, on) => {
  const { saved, clock } = await startedWith($, on, { egg: { ...PIDGEY_EGG, steps: 300, ready: true, hatching: 'another', hatchAt: 0 } })
  await clock.advance(4000)
  expect(saved.egg).toMatchObject({ hatching: 'another' })
  expect(await run($, 'hatch')).toBe('The Egg is hatching already!')
  // A minute on, that session never finished it
  await clock.advance(60000)
  expect(await run($, 'hatch')).toBe('Oh? The Egg is hatching!')
  await clock.advance(4000)
  expect(saved.egg).toBeUndefined()
  expect(saved.stats.pidgey).toBeDefined()
  expect(saved.hatched).toBe(1)
})

test('an evolution owed as a session closed plays once the save loads and the mon is free, and a mon only past its level, as /pokemon stop leaves it, waits', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { mon: 'charmander', stats: { charmander: { xp: 16 ** 3 + 5, caught: true, evolveOwed: 'charmeleon', food: { value: 90, at: 0 }, happiness: { value: 90, at: 0 } }, squirtle: { xp: 16 ** 3 + 5, caught: true, parked: true } } })
  await clock.advance(30000)
  expect(saved.stats.charmeleon).toBeDefined()
  expect(saved.stats.charmander).toBeUndefined()
  expect(saved.evolved).toEqual({ charmander: 'charmeleon' })
  expect(saved.stats.charmeleon.evolveOwed).toBeUndefined()
  await run($, 'squirtle')
  await clock.advance(30000)
  expect(saved.stats.wartortle).toBeUndefined()
})

const ONIX_EGG = { mon: 'onix', key: 'onix', tier: 'uncommon', variant: 'default', steps: 0, total: 500 }
const EEVEE_EGG = { mon: 'eevee', key: 'eevee', tier: 'rare', variant: 'default', steps: 0, total: 800 }

test('as the Egg carried hatches, the next Egg waiting in line starts at once, a rare one first, then the oldest', async ($, on) => {
  const { saved, toasts, clock } = await startedWith($, on, { egg: { ...PIDGEY_EGG, steps: 300, ready: true }, eggsWaiting: [ONIX_EGG, EEVEE_EGG, 'garbage'] })
  expect(await run($, 'stats')).toContain("It's ready to hatch!")
  expect(await run($, 'stats')).not.toContain('waiting')
  expect(await run($, 'bag')).toContain('🥚 2 Eggs wait their turn, each starting as the one you carry hatches.')
  expect(await run($, 'hatch')).toBe('Oh? The Egg is hatching!')
  await clock.advance(4000)
  expect(saved.stats.pidgey).toBeDefined()
  expect(saved.egg).toEqual(EEVEE_EGG)
  expect(saved.eggsWaiting).toEqual([ONIX_EGG])
  // Told with the hatch's item, as the toasts of a burst go out together
  await clock.advance(2000)
  expect(toasts).toContain('The next Egg waiting starts to hatch as you work.')
  expect(await run($, 'stats')).toContain('It looks like it will take a while to hatch.')
  expect(await run($, 'bag')).toContain('🥚 1 Egg waits its turn, starting as the one you carry hatches.')
  // The last one waiting starts as that one hatches in turn
  saved.egg = { ...EEVEE_EGG, steps: 800, ready: true }
  expect(await run($, 'hatch')).toBe('Oh? The Egg is hatching!')
  await clock.advance(4000)
  expect(saved.stats.eevee).toBeDefined()
  expect(saved.egg).toEqual(ONIX_EGG)
  expect(saved.eggsWaiting).toEqual([])
  expect(await run($, 'bag')).not.toContain('waiting')
})

test('an Egg waiting with none carried, as a restore can leave it, starts at the next answered turn, and no Egg is found over it', async ($, on) => {
  const { saved } = await startedWith($, on, { eggsWaiting: [ONIX_EGG], eggTurns: 39 })
  await answer($)
  expect(saved.egg).toEqual(ONIX_EGG)
  expect(saved.eggsWaiting).toEqual([])
  expect(saved.eggTurns).toBe(39)
})

test("the Egg's row shows the Egg alone, the Eggs waiting in line told in the Bag", async ($, on) => {
  const { clock } = await startedWith($, on, { egg: { ...PIDGEY_EGG, steps: 150 }, eggsWaiting: [ONIX_EGG] })
  const view = await mountPane($)
  await clock.advance(100)
  // The pane's Egg row titled Egg alone, as it was ", 1 more waiting" before
  const row = nodesOf(await view.drawn()).find((n) => (n.key ?? n.props?.key) === 'egg-row')
  expect(textOf(nodesOf(row))).toContain('Egg')
  expect(textOf(nodesOf(row))).not.toContain('waiting')
  expect(await run($, 'stats')).not.toContain('waiting')
  expect(await run($, 'bag')).toContain('🥚 1 Egg waits its turn, starting as the one you carry hatches.')
})

test("gen 2's babies are uncommon Eggs of their own, the ones not caught first, and a parent's Egg hatches the parent", () => {
  for (const baby of BABIES) expect(EGG_MONS).toContain(baby)
  // With every gen 1 mon of the Eggs caught, an uncommon Egg holds a baby, blue with an
  // uncommon one's steps
  const gen1 = Object.fromEntries(EGG_MONS.filter((key) => !BABIES.includes(key)).map((key) => [key, { seen: 1, caught: 1 }]))
  for (let k = 0; k < 20; k++) {
    const egg = tierEgg(gen1, 'uncommon', Math.random)
    expect(BABIES).toContain(egg.mon)
    expect(egg).toMatchObject({ key: egg.mon, tier: 'uncommon', total: EGG_STEPS.uncommon })
  }
  expect(newEgg({ ...gen1, ...Object.fromEntries(BABIES.filter((b) => b !== 'togepi').map((b) => [b, { seen: 1, caught: 1 }])) }, Math.random)).toMatchObject({
    mon: 'togepi', key: 'togepi', tier: 'uncommon', total: EGG_STEPS.uncommon,
  })
  // A Pikachu Egg, as Pokémon Day's present holds, hatches a Pikachu
  expect(giftEgg(['pikachu'], {}, () => 0.5)).toMatchObject({ mon: 'pikachu', key: 'pikachu', tier: 'common', total: EGG_STEPS.common })
})

test('an Egg taken from the line takes one of two alike, the other still waiting', () => {
  const egg = { mon: 'togepi', key: 'togepi', tier: 'rare', variant: 'default', steps: 0, total: 900 }
  const other = { ...egg, mon: 'pichu', key: 'pichu' }
  expect(withoutEgg([egg, other, { ...egg }], egg)).toEqual([other, egg])
  expect(withoutEgg([other], egg)).toEqual([other])
})
