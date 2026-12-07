import { test, expect } from '../tests/kit.ts'
import { HOUR, inBattle, MINUTE, oakSaid, PANE, run, startedWith, toastsOf } from '../tests/helpers.ts'
import { DIFFICULTIES } from './difficulty.js'
import { foeDamage, hpOf, maxHpOf, withHp } from './hp.js'
import { S } from './state.js'
import { aimsAhead } from './attacks.js'
import { foeMoves } from './encounter.js'
import { movesOf } from './moves.js'

const FULL = { value: 100, at: 0 }
// Abra at Lv. 10, 30 HP at most, fed and happy
const ABRA = { xp: 1000, food: FULL, happiness: FULL }

function textOf(tree) {
  const texts: string[] = []
  const walk = (node) => {
    if (typeof node === 'string') return texts.push(node)
    if (!node || typeof node !== 'object') return
    for (const child of node.children ?? node.props?.children ?? []) walk(child)
  }
  walk(tree)
  return texts.join('\n')
}

// The labels of every button the tree's Clients draw
function labelsOf(tree) {
  const labels: string[] = []
  const walk = (node) => {
    if (!node || typeof node !== 'object') return
    if (node.type === 'Client') labels.push(...((node.props ?? node).props?.buttons ?? []).map((b) => b.label))
    for (const child of node.children ?? node.props?.children ?? []) walk(child)
  }
  walk(tree)
  return labels
}

test("a mon's HP grows with its level, comes back over the difficulty's time, twice as fast asleep", () => {
  S.difficulty = 'pallet'
  S.stats = { abra: { xp: 1000, hp: { value: 0, at: 0 } } }
  expect(maxHpOf('abra')).toBe(30)
  expect(hpOf('abra', 15 * MINUTE)).toBe(15)
  expect(hpOf('abra', HOUR)).toBe(30)
  S.stats.abra.asleep = true
  expect(hpOf('abra', 15 * MINUTE)).toBe(30)
  S.difficulty = 'indigo'
  S.stats = { abra: { xp: 1000, hp: { value: 0, at: 0 } } }
  expect(hpOf('abra', 90 * MINUTE)).toBe(15)
  // Full HP keeps no record of it
  expect(withHp('abra', 99)).toEqual({ xp: 1000 })
})

test('a wild hit is a share of the HP, half as hard in Pallet Town, and in Indigo League harder against a lower level', () => {
  S.stats = { abra: { xp: 1000 } }
  S.difficulty = 'pallet'
  expect(foeDamage('abra', 1, 50)).toBe(2)
  S.difficulty = 'indigo'
  expect(foeDamage('abra', 1, 10)).toBe(5)
  expect(foeDamage('abra', 1, 50)).toBe(9)
  expect(foeDamage('abra', 2, 1)).toBe(5)
})

test('with foes on, the wild mon plays a move at yours now and then, which takes HP', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { foesFight: true, stats: { abra: { ...ABRA } } }
  const { clock, toasts } = await inBattle($, on, saved)
  for (let k = 0; k < 60 && !saved.stats.abra.hp; k++) await clock.advance(1000)
  expect(toasts.some((t) => /^Wild Pidgey used .+!$/.test(t))).toBe(true)
  expect(saved.stats.abra.hp.value).toBeLessThan(30)
  expect(await run($, 'stats')).toMatch(/\n {2}HP {10}\d+\/30\n/)
})

test('with foes off, as tests run unless they say, the wild mon never hits back', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { stats: { abra: { ...ABRA } } }
  const { clock, toasts } = await inBattle($, on, saved)
  for (let k = 0; k < 3; k++) await clock.advance(9000)
  expect(toasts.some((t) => t.startsWith('Wild Pidgey used'))).toBe(false)
  expect(saved.stats.abra.hp).toBeUndefined()
})

test('a mon with no HP left faints in battle, and the foe leaves', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { foesFight: true, difficulty: 'indigo', stats: { abra: { ...ABRA, hp: { value: 1, at: 0 } } } }
  const { clock, toasts } = await inBattle($, on, saved)
  for (let k = 0; k < 60 && !saved.stats.abra.fainted; k++) await clock.advance(1000)
  expect(saved.stats.abra.fainted).toBeTruthy()
  // Toasts close together come out as one a moment later
  await clock.advance(1600)
  expect(toasts).toContain('Abra fainted! /pokemon revive takes it to a Pokémon Center.')
  expect(saved.loreTold).toContain('faint')
  expect(oakSaid(saved).some((said) => said.startsWith('Your mon fainted'))).toBe(true)
  await clock.advance(1000)
  expect(toasts).toContain('Wild Pidgey fled!')
})

test('Potions give HP back, and a Revive or Max Revive wakes a fainted mon at once', async ($, on) => {
  const saved: Record<string, any> = {
    bag: { Potion: 1, 'Super Potion': 1, Revive: 1, 'Max Revive': 1 },
    stats: { abra: { ...ABRA, hp: { value: 5, at: 0 } }, pidgey: { xp: 216, fainted: { ms: 0, at: 0 }, food: FULL, happiness: FULL, parked: true } },
  }
  await startedWith($, on, saved, 0)
  expect(await run($, 'use potion')).toBe('You use a Potion. Abra is back to HP 25/30.')
  expect(await run($, 'use super potion')).toBe('You use a Super Potion. Abra is back to HP 30/30.')
  expect(saved.stats.abra.hp).toBeUndefined()
  expect(await run($, 'use revive abra')).toBe("Abra hasn't fainted.")
  expect(await run($, 'use revive pidgey')).toBe('You use a Revive. Pidgey is back on its feet with HP 11/22!')
  expect(saved.stats.pidgey.fainted).toBeUndefined()
  expect(saved.bag).toEqual({ 'Max Revive': 1 })
})

test("/pokemon center takes a hurt mon away and brings it back at full HP, its meters as they were, in the difficulty's time", { timeoutMs: 60000 }, async ($, on) => {
  const toasts = toastsOf(on)
  const saved: Record<string, any> = { stats: { abra: { ...ABRA, hp: { value: 5, at: 0 } } } }
  const { clock } = await startedWith($, on, saved, 0)
  expect(await run($, 'center')).toBe("You take Abra to a Pokémon Center. It'll be back at full HP in 1 minute.")
  expect(await run($, 'feed')).toBe("Abra is resting at the Pokémon Center. It's back in 1 min.")
  await clock.advance(MINUTE + 1000)
  expect(toasts).toContain('Abra is healed and back on its feet!')
  expect(saved.stats.abra.hp).toBeUndefined()
  expect(saved.stats.abra.healing).toBeUndefined()
  expect(saved.stats.abra.food).toEqual(FULL)
  expect(await run($, 'center')).toBe('Abra is in full health already.')
})

test('an evolution due as the mon is at the Pokémon Center plays once it is back on its feet', { timeoutMs: 60000 }, async ($, on) => {
  const toasts = toastsOf(on)
  const saved: Record<string, any> = { mode: 'free', mon: 'charmander', autoEvolve: true, stats: { charmander: { xp: 16 ** 3 + 10, food: FULL, happiness: FULL, evolveOwed: 'charmeleon', healing: { from: 0, until: MINUTE } } } }
  const { clock } = await startedWith($, on, saved, 0)
  await clock.advance(2000)
  expect(toasts).not.toContain('What? Charmander is evolving!')
  await clock.advance(MINUTE)
  expect(toasts).toContain('Charmander is healed and back on its feet!')
  for (let k = 0; k < 100 && !toasts.includes('What? Charmander is evolving!'); k++) await clock.advance(100)
  expect(toasts).toContain('What? Charmander is evolving!')
})

test('a Pokémon Center stay set days ahead, as a clock put back leaves one, is over at once', async ($, on) => {
  const toasts = toastsOf(on)
  const saved: Record<string, any> = { mode: 'free', mon: 'abra', stats: { abra: { ...ABRA, healing: { from: 3 * 24 * HOUR, until: 3 * 24 * HOUR + MINUTE } } } }
  const { clock } = await startedWith($, on, saved, 0)
  await clock.advance(3000)
  expect(toasts).toContain('Abra is healed and back on its feet!')
  expect(saved.stats.abra.healing).toBeUndefined()
})

test('the only mon in the box, run away, walks back on its own once it may, as no wild one comes to be it', async ($, on) => {
  const toasts = toastsOf(on)
  const saved: Record<string, any> = { mon: 'abra', stats: { abra: { ...ABRA, caught: true, ranAway: { at: 0, variant: 'default' } } } }
  const { clock } = await startedWith($, on, saved, 28 * MINUTE)
  await clock.advance(15000)
  expect(saved.stats.abra.ranAway).toBeDefined()
  for (let k = 0; k < 20 && saved.stats.abra.ranAway; k++) await clock.advance(15000)
  expect(toasts).toContain('Abra came back to you on its own!')
  expect(saved.stats.abra.ranAway).toBeUndefined()
  expect(saved.stats.abra.food.value).toBeGreaterThan(0)
})

test('a box whose mons all fainted for good under Nuzlocke gets a new partner to choose', async ($, on) => {
  const saved: Record<string, any> = { mode: 'trainer', mon: 'abra', nuzlocke: true, tutorial: false, stats: { abra: { dead: { at: 0 } } } }
  const { clock } = await startedWith($, on, saved, HOUR)
  await clock.advance(15000)
  expect(await run($, 'choose squirtle')).toContain('Squirtle is your partner!')
  expect(saved.mon).toBe('squirtle')
  expect(saved.stats.squirtle.caught).toBe(true)
  expect(saved.stats.abra.dead).toBeDefined()
  expect(saved.tutorial).toBe(false)
})

test('/pokemon difficulty tells the one on and picks another, and /pokemon foes turns the hits back on', async ($, on) => {
  const saved: Record<string, any> = { stats: { abra: { ...ABRA } } }
  await startedWith($, on, saved, 0)
  expect(await run($, 'difficulty')).toBe('Pallet Town: ' + DIFFICULTIES.pallet.about + ' /pokemon difficulty pallet or indigo picks one.')
  expect(await run($, 'difficulty indigo league')).toBe('Indigo League it is. ' + DIFFICULTIES.indigo.about)
  expect(saved.difficulty).toBe('indigo')
  expect(await run($, 'difficulty hoenn')).toBe('Pick pallet or indigo, like /pokemon difficulty indigo.')
  expect(await run($, 'foes')).toBe('Wild mons fight back: their moves take HP, and a mon with none left faints.')
  expect(saved.foesFight).toBe(true)
})

test('/pokemon settings lists every setting with its value, and the Settings tab has a button for each', async ($, on) => {
  const saved: Record<string, any> = { stats: { abra: { ...ABRA } }, settingsFolded: [] }
  await startedWith($, on, saved, 0)
  const text = await run($, 'settings')
  expect(text).toMatch(/^Settings, \/pokemon <option> to change one:\n/)
  expect(text).toContain('difficulty')
  expect(text).toContain('Pallet Town')
  const view = await $.ui.mount({ ...PANE, requestId: 'settings', surface: 'desktop' })
  const tree = await view.drawn()
  const drawn = textOf(tree)
  expect(drawn).toContain('A wild mon plays its own moves at yours in a battle, so HP drops and a mon can faint; off, wild mons only take hits')
  // In sections, each title a button that folds it, each setting with its icon, and none left over
  for (const title of ['⚔️  GAME', '🐾  CARE', '🌍  WORLD', '🖥️  DISPLAY', '⚡  PERFORMANCE', '🔗  SESSIONS']) expect(labelsOf(tree)).toContain('▾ ' + title)
  for (const title of ['🥊 Wild mons hit back', '🎞️ Smoothness']) expect(drawn).toContain(title)
  // The settings only the terminal heeds are left out, /pokemon images and width still there
  for (const title of ['↔️ Pane width', '🖼️ Pixel images']) expect(drawn).not.toContain(title)
  expect(drawn).not.toContain('OTHER')
  await view.press({ key: 'setting:difficulty indigo', in: 'setting-difficulty' })
  expect(saved.difficulty).toBe('indigo')
  await view.press({ key: 'setting-to:weather on', in: 'setting-weather' })
  expect(saved.weather).toBe(true)
  // Pressed again, as a double click would, on stays on
  await view.press({ key: 'setting-to:weather on', in: 'setting-weather' })
  expect(saved.weather).toBe(true)
  await view.press({ key: 'setting:motion saver', in: 'setting-motion' })
  expect(saved.motion).toBe('saver')
})

test('the welcome asks the difficulty before the partner, Pallet Town lit until another is picked', async ($, on) => {
  const saved: Record<string, any> = { mode: 'trainer' }
  await startedWith($, on, saved, 0)
  const view = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await view.press({ key: 'welcome-next-oak', in: 'welcome-next' })
  // Skipped, the name is none
  await view.post({ trainerName: '' }, { in: 'trainer-name' })
  await view.press({ key: 'welcome-next-look', in: 'welcome-look-actions' })
  expect(saved.trainer).toBeUndefined()
  const drawn = textOf(await view.drawn())
  expect(drawn).toContain('How hard should your journey be?')
  // The two side by side, a bulleted row for each thing they set, the one on bright
  const cells = async () => {
    const found: string[] = []
    const walk = (node) => {
      if (!node || typeof node !== 'object') return
      const props = node.props ?? node
      const kids = node.children ?? props.children ?? []
      if (node.type === 'Text' && kids.some((c) => ['30 min', '3 h', '1 min', '10 min'].includes(c))) found.push(kids[0] + (props.dimColor ? ' dim' : ' lit'))
      for (const child of node.children ?? props.children ?? []) walk(child)
    }
    walk(await view.drawn())
    return found
  }
  for (const row of ['Wild hits', 'A hit every', 'Higher-level foes', 'HP refills in', 'Pokémon Center', 'Neglect faints in']) expect(drawn).toContain(row)
  for (const value of ['soft', 'hard', '45 s', '25 s']) expect(drawn).toContain(value)
  // HP, the Center, then neglect, which Pallet Town lets go 3 h
  expect(await cells()).toEqual(['30 min lit', '3 h dim', '1 min lit', '10 min dim', '3 h lit'])
  // A choice of one, radio style: the one on with a full dot, the other dim with an empty one
  expect(drawn).toContain('Choose one:')
  const choices = async () => (await view.drawn({ in: 'welcome-difficulty' })).children.map((b) => [(b.props ?? b).label, (b.props ?? b).dimColor ?? false])
  expect(await choices()).toEqual([['● Pallet Town', false], ['○ Indigo League', true]])
  await view.press({ key: 'setting:difficulty indigo', in: 'welcome-difficulty' })
  expect(saved.difficulty).toBe('indigo')
  expect(await cells()).toEqual(['30 min dim', '3 h lit', '1 min dim', '10 min lit', '3 h dim'])
  expect(await choices()).toEqual([['○ Pallet Town', true], ['● Indigo League', false]])
})

test('Splash does nothing in a battle: never aimed at a foe, so a Magikarp with only Splash tackles', () => {
  expect(aimsAhead({ name: 'Splash', effect: 'splash' })).toBe(false)
  expect(aimsAhead({ name: 'Tackle', effect: 'tackle' })).toBe(true)
  const known = movesOf('magikarp').filter((move) => move.name === 'Splash')
  expect(known).toHaveLength(1)
  expect(foeMoves('magikarp').map((move) => move.name)).not.toContain('Splash')
})
