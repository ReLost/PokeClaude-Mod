import { test, expect } from '../tests/kit.ts'
import { run } from '../tests/helpers.ts'
import { clientIn, mount, startedWith, textOf } from '../tests/desktop.ts'

// What a Trainer level opens framed in gold till first seen, Professor Oak's last word of the
// welcome and his word on a mode switched to, and the birthday in Settings
const buttonsIn = async (view, key: string) => (await clientIn(view, key)).props.buttons
const TRAINER = { mode: 'trainer', showAll: false, debug: true, paneButtons: true }

test('a save meeting new options counts all it shows as seen, and a tab a level opens is framed in gold till it opens', async ($, on) => {
  const { saved } = await startedWith($, on, { ...TRAINER, trainerLevel: 4 })
  expect(saved.optionsSeen).toContain('tab:pokedex')
  const view = await mount($, 'pokemon', 'Pokémon', 110)
  expect((await buttonsIn(view, 'card')).filter((b) => b.frame)).toEqual([])
  await run($, 'trainerlevel 5')
  const bag = (await buttonsIn(view, 'card')).find((b) => b.key === 'open-bag')
  expect(bag.frame).toBeTruthy()
  expect((await buttonsIn(view, 'card')).find((b) => b.key === 'open-box').frame).toBeUndefined()
  await view.press({ key: 'open-bag', in: 'card' })
  expect(saved.optionsSeen).toContain('tab:bag')
})

// The kit closes no tab, so what the Settings tab's closing sees is left to the desktop
test('a setting a level opens stands framed as new in Settings, its section marked', async ($, on) => {
  const { saved } = await startedWith($, on, { ...TRAINER, trainerLevel: 4, settingsFolded: [] })
  await run($, 'trainerlevel 5')
  const settings = await mount($, 'settings', 'Settings', 80)
  const shown = textOf(await settings.drawn())
  expect(shown).toContain('✨ New')
  expect((await buttonsIn(settings, 'settings-fold-Auto'))[0].label).toBe('▾ 🤖  AUTO  ✨')
  expect(saved.optionsSeen).not.toContain('setting:autoopen')
  // One a save has seen is not
  expect((await buttonsIn(settings, 'settings-fold-Game'))[0].label).toBe('▾ ⚔️  GAME  ✨')
  expect((await buttonsIn(settings, 'settings-fold-World'))[0].label).toBe('▾ 🌍  WORLD')
})

test("a new save's Settings start with the Trainer section folded as the others are, its emblems a click away", async ($, on) => {
  const { saved } = await startedWith($, on, { ...TRAINER, trainerLevel: 4, mon: null, stats: null })
  expect(saved.settingsFolded).toContain('Trainer')
  const settings = await mount($, 'settings', 'Settings', 80)
  const emblems = async () => JSON.stringify(await settings.drawn()).includes('Trainer emblem, Lv. 4')
  // Folded, its title keeps the level in view
  expect((await buttonsIn(settings, 'settings-fold-Trainer'))[0].label).toMatch(/^▸ 🎓 {2}TRAINER {2}· {2}Lv\. 4, \d+ XP$/)
  expect(await emblems()).toBe(false)
  await settings.press({ key: 'settings-fold-Trainer', in: 'settings-fold-Trainer' })
  expect((await buttonsIn(settings, 'settings-fold-Trainer'))[0].label).toBe('▾ 🎓  TRAINER')
  expect(await emblems()).toBe(true)
  expect(saved.settingsFolded).not.toContain('Trainer')
})

test("a new option another session saw loses its gold frame here too", { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...TRAINER, trainerLevel: 4 })
  const view = await mount($, 'pokemon', 'Pokémon', 110)
  await run($, 'trainerlevel 5')
  expect((await buttonsIn(view, 'card')).find((b) => b.key === 'open-bag').frame).toBeTruthy()
  saved.optionsSeen = [...saved.optionsSeen, 'tab:bag']
  await clock.advance(30000)
  expect((await buttonsIn(view, 'card')).find((b) => b.key === 'open-bag').frame).toBeUndefined()
})

test('with every feature open at once in Free mode nothing is framed as new', async ($, on) => {
  await startedWith($, on, { mode: 'free', showAll: false, debug: true, paneButtons: true, trainerLevel: 4 })
  const view = await mount($, 'pokemon', 'Pokémon', 110)
  await run($, 'showall on')
  expect((await buttonsIn(view, 'card')).filter((b) => b.frame)).toEqual([])
})

test("the welcome ends with Professor Oak's word for the way to play chosen", async ($, on) => {
  const { saved } = await startedWith($, on, { mode: 'trainer', mon: null, stats: null })
  const view = await mount($, 'pokemon', 'Pokémon')
  await view.press({ key: 'welcome-mode-cozy', in: 'welcome-mode' })
  await view.press({ key: 'welcome-next-oak', in: 'welcome-next' })
  await view.press({ key: 'starter-pick-bulbasaur', in: 'starters' })
  expect(saved.oakNews).toContain('lore:farewell-cozy')
  expect(textOf(await view.drawn())).toContain('Sit back and enjoy!')
})

test('a mode switched to has Professor Oak tell what changes, only the latest switch waiting', async ($, on) => {
  const { saved } = await startedWith($, on, { mode: 'trainer', showAll: false })
  await run($, 'mode cozy')
  expect(saved.oakNews).toContain('lore:mode-cozy')
  await run($, 'mode free')
  expect(saved.oakNews).toContain('lore:mode-free-back')
  expect(saved.oakNews).not.toContain('lore:mode-cozy')
  await run($, 'mode trainer')
  expect(saved.oakNews.filter((n) => typeof n === 'string' && n.startsWith('lore:mode-'))).toEqual(['lore:mode-trainer'])
})

test('Settings saves a birthday in any mode, picked as the welcome does, its section gone once saved and back once forgotten', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { mode: 'cozy', settingsFolded: [] })
  const settings = await mount($, 'settings', 'Settings', 80)
  expect(textOf(await settings.drawn())).toContain('No birthday saved.')
  await settings.press({ key: 'bday-month-next', in: 'settings-birthday' })
  await settings.press({ key: 'bday-day-next', in: 'settings-birthday' })
  await settings.press({ key: 'bday-save', in: 'settings-birthday' })
  expect(saved.birthday).toEqual([2, 2])
  await clock.advance(100)
  expect(textOf(await settings.drawn())).not.toContain('BIRTHDAY')
  // /pokemon birthday changes it from then on, and forgets it
  expect(await run($, 'birthday 03-14')).toContain('Mar 14')
  expect(await run($, 'birthday off')).toBe('Birthday forgotten.')
  await clock.advance(100)
  expect(textOf(await settings.drawn())).toContain('No birthday saved.')
})
