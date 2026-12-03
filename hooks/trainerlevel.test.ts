import { test, expect, mock } from '../tests/kit.ts'
import { cardHtml, trainerXp } from './card.js'
import { emblemSvg } from './emblem.js'
import { inBattle } from '../tests/helpers.ts'
import { levelEarned, roadmapLines, TRAINER_LEVELS } from './trainerlevel.js'

const PANE = { title: 'Pokémon', isFocused: false, bodyColumns: 110, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} }

// A session showing Pidgey on the desktop, its pane's buttons out, every feature opening by the
// Trainer level unless the save says showAll
async function startedWith($, on, extra: Record<string, unknown> = {}) {
  pane = null
  const saved: Record<string, any> = { mon: 'pidgey', stats: { pidgey: { xp: 125, caught: true } }, showAll: false, paneButtons: true, ...extra }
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
  on('session.surfaces', () => ({ value: ['desktop'] }))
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
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  return { saved, toasts, clock }
}

const run = async ($, args: string) => (await $.command.run({ command: 'pokemon', args })).text
const answer = ($) => $.turn.complete({ turnId: 't', answer: 'ok', durationMs: 1000, isAborted: false, reason: 'answer' })
let pane = null
const topRow = async ($) => {
  pane ??= await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'pokemon', props: PANE })
  const walk = (node) => {
    if (!node || typeof node !== 'object') return null
    const p = node.props ?? node
    if (node.type === 'Client' && String(p.key).startsWith('card')) return p.props.buttons.map((b) => b.label)
    for (const child of node.children ?? p.children ?? []) {
      const hit = walk(child)
      if (hit) return hit
    }
    return null
  }
  return walk(await pane.drawn())
}

test('trainer XP counts turns, catches, levels grown, evolutions and Eggs, and care by fives, and each level opens at its XP', () => {
  const save = {
    turnsTotal: 10,
    dex: { pidgey: { seen: 1, caught: 1, catches: 2 }, rattata: { seen: 1 } },
    stats: { pidgeotto: { xp: 20 ** 3, caught: true } },
    pets: 7,
    feeds: 4,
    hatched: 1,
  }
  // 10 turns, 2 catches, Pidgeotto grown from Lv. 18 to 20, one evolved mon and one Egg, 11 care
  expect(trainerXp(save)).toBe(10 + 5 * 2 + 2 * 2 + 10 * 2 + 2)
  // Lv. 2 waits for a wild catch, whatever the XP, and each level after it opens at its XP
  expect(levelEarned(TRAINER_LEVELS[9].xp, false)).toBe(1)
  expect(TRAINER_LEVELS.slice(1).map((l) => levelEarned(l.xp, true))).toEqual(TRAINER_LEVELS.slice(1).map((l) => l.level))
  expect(levelEarned(TRAINER_LEVELS[2].xp - 1, true)).toBe(2)
  const lines = roadmapLines(2, 60)
  expect(lines[0]).toBe('Trainer Lv. 2, 60 XP, 10 to Lv. 3')
  expect(lines[2]).toBe('✅ Lv. 2: 📦 Box, 📕 Pokédex, and 👥 Party')
  expect(lines[3]).toMatch(/^🔒 Lv\. 3: 🪪 Trainer Card/)
})

test('a new trainer starts with the mon alone: the tabs, items, and Eggs wait for their levels, and say when they open', async ($, on) => {
  const { saved } = await startedWith($, on)
  expect(saved.trainerLevel).toBe(1)
  expect(await topRow($)).toEqual(['⚙ Settings', '⌃'])
  expect(await run($, 'box')).toBe('🔒 That opens at Trainer Lv. 2. /pokemon trainer shows what each level opens.')
  expect(await run($, 'bag')).toBe('🔒 That opens at Trainer Lv. 5. /pokemon trainer shows what each level opens.')
  expect(await run($, 'trainer')).toMatch(/^Trainer Lv\. 1, \d+ XP, a wild mon to catch for Lv\. 2\n✅ Lv\. 1: /)
  // No Egg turns up, however many turns go by, until Eggs open
  saved.eggTurns = 39
  await answer($)
  expect(saved.egg).toBeUndefined()
  // Show everything opens it all at once
  expect(await run($, 'showall')).toBe('Every feature is open, whatever your Trainer level.')
  expect(await topRow($)).toContain('🎒 Bag')
})

test('Lv. 2 comes with the first wild mon caught, at once, and no number of turns brings it', async ($, on) => {
  const saved: Record<string, any> = { showAll: false, autoCatch: true, turnsTotal: TRAINER_LEVELS[2].xp }
  on('turn.complete', () => ({ text: '' }))
  const { clock, toasts } = await inBattle($, on, saved)
  await $.turn.complete({ turnId: 't', answer: 'ok', durationMs: 1000, isAborted: false, reason: 'answer' })
  expect(saved.trainerLevel).toBe(1)
  for (let k = 0; k < 12 && !toasts.some((t) => t.startsWith('Gotcha!')); k++) {
    await $.tool.call({ tool: 'Read', file_path: '/work/a.ts' })
    await clock.advance(9000)
  }
  expect(toasts.some((t) => t.startsWith('Gotcha! Pidgey was caught!'))).toBe(true)
  expect(typeof saved.wildCaught).toBe('number')
  // The next wild mon at the usual pace, 20 minutes on at the least, or later as the gate was
  expect(saved.wildAt.at - saved.wildCaught).toBeGreaterThanOrEqual(20 * 60 * 1000)
  // The catch counts its own XP too, past Lv. 3's mark, each level told
  await clock.advance(2000)
  expect(saved.trainerLevel).toBe(3)
  expect(toasts).toContain('🎓 Trainer Lv. 2! Open now: 📦 Box, 📕 Pokédex, and 👥 Party.')
})

test('the first catch leaves an encounter another session claimed as it is', async ($, on) => {
  const claim = { at: 10 * 60 * 60 * 1000, by: 'other' }
  const saved: Record<string, any> = { showAll: false, autoCatch: true, wildAt: claim }
  on('turn.complete', () => ({ text: '' }))
  const { clock, toasts } = await inBattle($, on, saved)
  for (let k = 0; k < 12 && !toasts.some((t) => t.startsWith('Gotcha!')); k++) {
    await $.tool.call({ tool: 'Read', file_path: '/work/a.ts' })
    await clock.advance(9000)
  }
  expect(typeof saved.wildCaught).toBe('number')
  expect(saved.wildAt).toEqual(claim)
})

test('a save kept at Lv. 1 from before the gate, its Pokédex counting a wild catch, opens Lv. 2 on its own', async ($, on) => {
  const dex = { pidgey: { seen: 1, caught: 1, catches: 1 }, rattata: { seen: 1, caught: 1, catches: 1 } }
  const { saved } = await startedWith($, on, { trainerLevel: 1, dex, turnsTotal: 30 })
  await answer($)
  expect(saved.trainerLevel).toBe(2)
})

test('a save begun since the gate opens no Lv. 2 for its starter evolving, as no wild mon was caught', async ($, on) => {
  const dex = { charmander: { seen: 1, caught: 1, catches: 1 }, charmeleon: { seen: 1, caught: 1 } }
  const { saved } = await startedWith($, on, { wildGate: true, trainerLevel: 1, dex, turnsTotal: 30 })
  await answer($)
  expect(saved.trainerLevel).toBe(1)
  expect(saved.wildCaught).toBeUndefined()
})

test('reaching a level says what it opens, once, and the Eggs\' level gives an uncommon Egg', async ($, on) => {
  const { saved, toasts } = await startedWith($, on, { trainerLevel: 3, turnsTotal: 149, stats: { pidgey: { xp: 8, caught: true } } })
  expect(saved.egg).toBeUndefined()
  await answer($)
  expect(saved.trainerLevel).toBe(4)
  expect(toasts).toContain("🎓 Trainer Lv. 4! Open now: 🥚 Eggs, the first a gift, 🔬 the Pokédex's research tasks, and 🧪 Professor Oak's Lab.")
  expect(toasts.some((t) => t.startsWith('Professor Oak sends you an Egg as a gift!'))).toBe(true)
  expect(saved.egg).toMatchObject({ tier: 'uncommon', steps: 0 })
  await answer($)
  expect(toasts.filter((t) => t.startsWith('🎓'))).toHaveLength(1)
})

test("with an Egg carried, Professor Oak's uncommon Egg waits in line for it to hatch", async ($, on) => {
  const egg = { mon: 'pidgey', key: 'pidgey', tier: 'common', variant: 'default', steps: 0, total: 300 }
  const { saved, toasts } = await startedWith($, on, { trainerLevel: 3, turnsTotal: 149, stats: { pidgey: { xp: 8, caught: true } }, egg })
  await answer($)
  expect(saved.trainerLevel).toBe(4)
  expect(saved.egg).toEqual(egg)
  expect(saved.eggsWaiting).toHaveLength(1)
  expect(saved.eggsWaiting[0]).toMatchObject({ tier: 'uncommon', steps: 0, total: 500 })
  expect(toasts).toContain('Professor Oak sends you an Egg as a gift! It waits in line for the Egg you carry to hatch.')
})

test('a save from before Trainer levels counts its whole past at once, telling nothing', async ($, on) => {
  const stats = Object.fromEntries(['charizard', 'blastoise', 'venusaur', 'pidgeot'].map((name) => [name, { xp: 50 ** 3, caught: true }]))
  const dex = Object.fromEntries(['charmander', 'squirtle', 'bulbasaur', 'pidgey'].map((key) => [key, { seen: 1, caught: 1 }]))
  const { saved, toasts } = await startedWith($, on, { mon: 'charizard', stats, dex, turnsTotal: 1100 })
  expect(saved.trainerLevel).toBe(10)
  expect(toasts.some((t) => t.startsWith('🎓'))).toBe(false)
  expect(await topRow($)).toContain('🪪 Card')
})

test('the emblem grows a part with each level, Settings shows the one reached with each level\'s beside it, and the card shows it too', async ($, on) => {
  const sizes = Array.from({ length: 10 }, (_, i) => emblemSvg(i + 1).length)
  // Each level's emblem differs from the one before, a level not reached is a grey silhouette,
  // and all eight gym badges crown it
  expect(new Set(Array.from({ length: 10 }, (_, i) => emblemSvg(i + 1))).size).toBe(10)
  expect(emblemSvg(10, false, true)).not.toBe(emblemSvg(10))
  expect(sizes[9]).toBeGreaterThan(sizes[0])
  expect(emblemSvg(7, true)).not.toBe(emblemSvg(7))
  await startedWith($, on, { trainerLevel: 3, showAll: false })
  const settings = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'settings', props: { ...PANE, title: 'Settings', placement: 'tab' } })
  const alts: string[] = []
  const texts: string[] = []
  const walk = (node) => {
    if (typeof node === 'string') return texts.push(node)
    if (!node || typeof node !== 'object') return
    const p = node.props ?? node
    if (node.type === 'Svg') alts.push(p.alt)
    for (const child of node.children ?? p.children ?? []) walk(child)
  }
  walk(await settings.drawn())
  expect(alts.slice(0, 2)).toEqual(['Trainer emblem, Lv. 3', 'Trainer emblem, Lv. 1'])
  expect(alts.filter((a) => a.startsWith('Trainer emblem'))).toHaveLength(21)
  // What the levels open, a word each, the ones still shut locked with their level
  expect(texts).toEqual(expect.arrayContaining(['🐣 Your mon', '📦 Box', '🏟 Gyms', '🔒 Eggs Lv. 4', '🔒 Challenge Lv. 10']))
  expect(texts.some((t) => t.includes('Challenge:'))).toBe(false)
  const html = cardHtml({ trainerLevel: 3, stats: {} }, 0)
  expect(html).toContain('Trainer Lv. 3')
  expect(html).toContain(emblemSvg(3))
})

test("levels reached in Cozy mode tell what Cozy set aside once it ends: Oak's word for them all and the Eggs' gift", async ($, on) => {
  const { saved } = await startedWith($, on, { mode: 'cozy', trainerLevel: 2, turnsTotal: TRAINER_LEVELS[3].xp })
  await answer($)
  expect(saved.trainerLevel).toBe(4)
  expect(saved.cozyLevels).toEqual([3, 4])
  expect(saved.egg).toBeUndefined()
  await run($, 'mode trainer')
  await answer($)
  expect(saved.cozyLevels).toBeUndefined()
  expect(saved.oakNews).toContain('cozylevels:3-4')
  expect(saved.oakNews).not.toContain('unlock:card')
  expect(saved.egg).toBeDefined()
})
