import { test, expect } from '../tests/kit.ts'
import { advanceMinutes, BAND, inBattle, oakSaid, PARTY_BOX, quickTools, runningAgents, spawnOf, startedWith, toastsOf } from '../tests/helpers.ts'
import { mount, startedWith as deskStarted, textOf } from '../tests/desktop.ts'
import { awayCaughtNewsOf } from './play/awaycatch.js'

const run = async ($, args: string) => (await $.command.run({ command: 'pokemon', args })).text
const LOW = { value: 10, at: 0 }
const PIDGEY_EGG = { mon: 'pidgey', key: 'pidgey', tier: 'common', variant: 'default', steps: 300, total: 300, ready: true }

test('each auto follows the mode until set, on in Cozy mode and off in the others, a choice made in Cozy mode its own', async ($, on) => {
  const saved: Record<string, any> = { mon: 'abra', stats: { abra: { xp: 125 } } }
  await startedWith($, on, saved, 0)
  expect(await run($, 'settings')).toMatch(/autocatch\s+off/)
  expect(await run($, 'autocatch')).toMatch(/^Auto catch is on/)
  expect(saved.autoCatch).toBe(true)
  await run($, 'mode cozy')
  expect(await run($, 'settings')).toMatch(/autofeed\s+on/)
  expect(await run($, 'autofeed')).toMatch(/^Auto feed is off/)
  expect(saved.cozyAutos).toEqual({ feed: false })
  expect(saved.autoFeed).toBeUndefined()
  // Eggs are set aside in Cozy mode, and so is turning their auto on and off
  expect(await run($, 'autohatch')).toMatch(/^Eggs are set aside in Cozy mode/)
  await run($, 'mode free')
  const settings = await run($, 'settings')
  expect(settings).toMatch(/autocatch\s+on/)
  expect(settings).toMatch(/autofeed\s+off/)
  expect(settings).toMatch(/autopet\s+off/)
})

test('in Cozy mode a hungry, lonely mon is fed and petted for you up to a berry and a pet short of full, the last left to you', { timeoutMs: 60000 }, async ($, on) => {
  const NEEDY = { value: 28, at: 0 }
  const saved: Record<string, any> = { mode: 'cozy', bag: { 'Sitrus Berry': 1 }, stats: { abra: { xp: 125, food: NEEDY, happiness: NEEDY } } }
  const { clock } = await startedWith($, on, saved, 0)
  await clock.advance(40000)
  // Whole berries of 20 while one fits under 80, and whole pets of 25 while one fits under 75
  expect(saved.feeds).toBe(2)
  expect(saved.pets).toBeGreaterThanOrEqual(1)
  // Plain berries, the garden's kept for you
  expect(saved.bag['Sitrus Berry']).toBe(1)
  expect(saved.stats.abra.food.value).toBeGreaterThan(60)
  expect(saved.stats.abra.food.value).toBeLessThanOrEqual(80)
  expect(saved.stats.abra.happiness.value).toBeGreaterThan(50)
  expect(saved.stats.abra.happiness.value).toBeLessThanOrEqual(75)
  // Your own feed is a plain berry too, Cozy mode setting the garden aside, and tops it off
  expect(await run($, 'feed')).not.toContain('from your garden')
  expect(saved.bag['Sitrus Berry']).toBe(1)
  await clock.advance(10000)
  expect(saved.stats.abra.food.value).toBeGreaterThan(80)
})

test('in the other modes a hungry mon waits for you, until auto feed is turned on', async ($, on) => {
  // A berry from nowhere fills 20, so one is enough from 20
  const saved: Record<string, any> = { stats: { abra: { xp: 125, food: { value: 20, at: 0 }, happiness: { value: 90, at: 0 } } } }
  const { clock } = await startedWith($, on, saved, 0)
  await clock.advance(10000)
  expect(saved.feeds).toBeUndefined()
  await run($, 'autofeed')
  await clock.advance(10000)
  expect(saved.feeds).toBe(1)
  expect(saved.pets).toBeUndefined()
})

test('auto catch throws a ball at a worn out foe, which is a sure catch', async ($, on) => {
  const { clock, toasts } = await inBattle($, on, { autoCatch: true })
  const worn = 'Wild Pidgey is worn out!'
  for (let k = 0; k < 6 && !toasts.includes(worn); k++) {
    await $.tool.call({ tool: 'Read', file_path: '/work/a.ts' })
    await clock.advance(9000)
  }
  expect(toasts).toContain(worn)
  await clock.advance(8000)
  expect(toasts).toContain('Gotcha! Pidgey was caught! It joined your box.')
})

test('auto hatch hatches a ready Egg, and auto open opens a present as it waits', async ($, on) => {
  const toasts = toastsOf(on)
  const saved: Record<string, any> = { autoHatch: true, autoOpen: true, egg: PIDGEY_EGG, presents: [{ event: 'Halloween' }] }
  const { clock } = await startedWith($, on, saved, 0)
  await clock.advance(15000)
  expect(saved.stats.pidgey).toBeDefined()
  expect(toasts.some((t) => t.startsWith('Congratulations! A Pidgey hatched from the Egg!'))).toBe(true)
  expect(saved.presents).toEqual([])
})

test('a party mon earns XP for the subagent it came out for, once the subagent is done', async ($, on) => {
  runningAgents(on)
  on('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = { wander: false, stats: structuredClone(PARTY_BOX) }
  const { clock } = await startedWith($, on, saved, 0)
  await $.agent.spawn(spawnOf('t1'))
  await clock.advance(3000)
  await $.turn.complete({ turnId: 's1', answer: 'done', durationMs: 60000, isAborted: false, reason: 'answer', agentId: 'agent-t1' })
  await clock.advance(1000)
  expect(saved.stats.pikachu.xp).toBeGreaterThan(PARTY_BOX.pikachu.xp)
  expect(saved.stats.charmander.xp).toBe(PARTY_BOX.charmander.xp)
})

test("two worn out wild mons gone uncaught, all told, bring Professor Oak's offer of Auto catch once, never once it was set", { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { wornFled: 1 }
  const { clock, toasts } = await inBattle($, on, saved)
  const worn = () => toasts.some((t) => t.startsWith('Wild Pidgey is worn out!'))
  for (let k = 0; k < 6 && !worn(); k++) {
    await $.tool.call({ tool: 'Read', file_path: '/work/a.ts' })
    await clock.advance(9000)
  }
  expect(worn()).toBe(true)
  for (let k = 0; k < 20 && !toasts.includes('Wild Pidgey fled!'); k++) await clock.advance(10000)
  expect(toasts).toContain('Wild Pidgey fled!')
  await clock.advance(1000)
  expect(saved.wornFled).toBe(2)
  expect(saved.loreTold).toContain('autocatch')
  expect(oakSaid(saved).some((said) => said.startsWith('Two worn out wild mons got away before a ball came!'))).toBe(true)
})

test("Professor Oak's offer of Auto catch turns it on with its button", async ($, on) => {
  const { saved } = await deskStarted($, on, { oakNews: ['lore:autocatch'] })
  const view = await mount($, 'pokemon', 'Pokémon')
  expect(textOf(await view.drawn())).toContain('Two worn out wild mons got away before a ball came!')
  await view.press({ key: 'oak-show', in: 'oak' })
  expect(saved.autoCatch).toBe(true)
})

test("Professor Oak's offer of Auto catch is no news once it was turned on before he told it", async ($, on) => {
  await deskStarted($, on, { oakNews: ['lore:autocatch'], autoCatch: true })
  const view = await mount($, 'pokemon', 'Pokémon')
  expect(textOf(await view.drawn())).not.toContain('Two worn out wild mons')
})

test('with Auto catch set either way, no offer comes', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { wornFled: 1, autoCatch: false }
  const { clock, toasts } = await inBattle($, on, saved)
  const worn = () => toasts.some((t) => t.startsWith('Wild Pidgey is worn out!'))
  for (let k = 0; k < 6 && !worn(); k++) {
    await $.tool.call({ tool: 'Read', file_path: '/work/a.ts' })
    await clock.advance(9000)
  }
  expect(worn()).toBe(true)
  for (let k = 0; k < 20 && !toasts.includes('Wild Pidgey fled!'); k++) await clock.advance(10000)
  expect(toasts).toContain('Wild Pidgey fled!')
  expect(saved.wornFled).toBe(1)
  expect(saved.oakNews ?? []).not.toContain('lore:autocatch')
})

test("a worn out mon a chain left be is no miss, so no offer of Auto catch comes of it", { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { wornFled: 1, catchChain: { key: 'rattata', n: 3 }, dex: { pidgey: { seen: 1, caught: 1 } }, stats: { pidgey: { xp: 125, caught: true, parked: true } } }
  const { clock, toasts } = await inBattle($, on, saved)
  const worn = () => toasts.some((t) => t.startsWith('Wild Pidgey is worn out!'))
  for (let k = 0; k < 6 && !worn(); k++) {
    await $.tool.call({ tool: 'Read', file_path: '/work/a.ts' })
    await clock.advance(9000)
  }
  expect(worn()).toBe(true)
  for (let k = 0; k < 20 && !toasts.includes('Wild Pidgey fled!'); k++) await clock.advance(10000)
  expect(toasts).toContain('Wild Pidgey fled!')
  await clock.advance(1000)
  expect(saved.wornFled).toBe(1)
  expect(saved.oakNews ?? []).not.toContain('lore:autocatch')
})

// A wild Pidgey worn out and caught by Auto catch, minutes after the session started with no
// prompt of yours
async function autoCaughtAfter($, on, idleMinutes: number) {
  const toasts = toastsOf(on)
  quickTools(on)
  const saved: Record<string, any> = { autoCatch: true, wander: false, debug: true }
  const started = await startedWith($, on, saved, 0)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  await advanceMinutes(started.clock, idleMinutes)
  await run($, 'wild pidgey')
  await started.clock.advance(10000)
  const caught = 'Gotcha! Pidgey was caught! It joined your box.'
  for (let k = 0; k < 12 && !toasts.includes(caught); k++) {
    await $.tool.call({ tool: 'Read', file_path: '/work/a.ts' })
    await started.clock.advance(9000)
  }
  expect(toasts).toContain(caught)
  return { ...started, saved }
}

test("what Auto catch caught out of your sight, after ten minutes with no prompt of yours, Professor Oak tells once you're back", { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await autoCaughtAfter($, on, 11)
  expect(saved.awayCatches).toEqual(['pidgey+'])
  await clock.advance(6000)
  expect(oakSaid(saved).some((said) => said.startsWith('While you were away'))).toBe(false)
  // A prompt sent from the desktop app, which hosts the session as the Agent SDK does
  await $.prompt.submit({ text: 'hi', origin: { kind: 'sdk' }, wait: false }).catch(() => {})
  await clock.advance(6000)
  expect(saved.awayCatches).toBeUndefined()
  expect(oakSaid(saved).some((said) => said.startsWith('While you were away, Auto catch caught Pidgey 🆕. They wait in your Box. 🆕 marks a kind new to your Pokédex.'))).toBe(true)
})

test('what Auto catch catches while you are there is no news', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await autoCaughtAfter($, on, 0)
  await clock.advance(6000)
  expect(saved.awayCatches).toBeUndefined()
  expect(oakSaid(saved).some((said) => said.startsWith('While you were away'))).toBe(false)
})

test("a catch while another tab hides the mon's pane is out of your sight too, told once the pane shows again", { timeoutMs: 60000 }, async ($, on) => {
  let shown = false
  on('ui.panes', () => ({ value: [{ id: 'pokemon', title: 'Pokémon', isShown: shown, isFocused: false, isPlaced: true }] }))
  const { saved, clock } = await autoCaughtAfter($, on, 0)
  expect(saved.awayCatches).toEqual(['pidgey+'])
  await clock.advance(6000)
  expect(saved.awayCatches).toEqual(['pidgey+'])
  shown = true
  await clock.advance(6000)
  expect(saved.awayCatches).toBeUndefined()
  expect(oakSaid(saved).some((said) => said.startsWith('While you were away, Auto catch caught Pidgey 🆕. They wait in your Box. 🆕 marks a kind new to your Pokédex.'))).toBe(true)
})

test("a notification's prompt is not you back, so what Auto catch caught waits", { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await autoCaughtAfter($, on, 11)
  await $.prompt.submit({ text: 'done', origin: { kind: 'task-notification' }, wait: false }).catch(() => {})
  await clock.advance(6000)
  expect(saved.awayCatches).toEqual(['pidgey+'])
})

test("Professor Oak's word of what Auto catch caught away counts each kind and marks a shiny", () => {
  expect(awayCaughtNewsOf('awaycaught:pidgey,rattata*,pidgey')?.says).toBe('While you were away, Auto catch caught Pidgey ×2 and Rattata ✨. They wait in your Box.')
})

test('his word marks a kind new to your Pokédex at its first mention, shiny or not, and says what the mark means', () => {
  expect(awayCaughtNewsOf('awaycaught:pidgey+,rattata*+,pidgey,rattata')?.says).toBe('While you were away, Auto catch caught Pidgey 🆕 ×2, Rattata ✨ 🆕, and Rattata. They wait in your Box. 🆕 marks a kind new to your Pokédex.')
})

test("catches kept by another session are told as you're there, taken into his word of them still waiting", { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await deskStarted($, on, { awayCatches: ['pidgey'], oakNews: ['awaycaught:rattata'] })
  await advanceMinutes(clock, 2)
  expect(saved.awayCatches).toBeUndefined()
  expect((saved.oakNews ?? []).filter((news: string) => news.startsWith('awaycaught:'))).toEqual(['awaycaught:rattata,pidgey'])
})
