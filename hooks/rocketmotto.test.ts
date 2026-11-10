import { test, expect } from '../tests/kit.ts'
import { run, toastsOf } from '../tests/helpers.ts'
import { mount, startedWith, textOf } from '../tests/desktop.ts'
import { startedWith as startedInTerminal } from '../tests/helpers.ts'

// Jessie and James saying their motto a beat at a time before their battle: the whole of it the
// first time, from their names on after
const FULL = { value: 100, at: 0 }
const SAVE = { debug: true, mode: 'trainer', showAll: false, trainerLevel: 10, mon: 'charmeleon', stats: { charmeleon: { xp: 30 ** 3, food: FULL, happiness: FULL, caught: true } } }

test('the first time Jessie and James come they say their whole motto a beat at a time, and battle once it ends', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...SAVE })
  const view = await mount($, 'pokemon', 'Pokémon', 80)
  expect(await run($, 'story jj')).toBe('You meet Team Rocket Jessie & James.')
  let shown = textOf(await view.drawn())
  expect(shown).toContain('Prepare for trouble!')
  // No balls under them, as the battle shows, till the motto ends
  expect(shown).not.toContain('● ●')
  await clock.advance(3000)
  // James's lines with his rose beside him, Jessie's without
  expect(textOf(await view.drawn())).toContain('And make it double!')
  expect(textOf(await view.drawn())).toContain('🌹')
  await clock.advance(15000)
  expect(textOf(await view.drawn())).toContain('Jessie!')
  expect(textOf(await view.drawn())).not.toContain('🌹')
  await clock.advance(7000)
  shown = textOf(await view.drawn())
  expect(shown).toContain('Team Rocket, here to steal the show!')
  expect(shown).toContain('🌹')
  await clock.advance(2000)
  expect(textOf(await view.drawn())).toContain("Meowth, that's right!")
  expect(saved.rocketMotto).toBeUndefined()
  await clock.advance(3000)
  expect(saved.rocketMotto).toBe(true)
  expect(textOf(await view.drawn())).toContain('● ●')
})

test('after the first time they start from their names, and their first mon walks in once it ends', { timeoutMs: 60000 }, async ($, on) => {
  const { clock, saved } = await startedWith($, on, { ...SAVE, rocketMotto: true })
  const view = await mount($, 'pokemon', 'Pokémon', 80)
  await run($, 'story jj')
  expect(textOf(await view.drawn())).toContain('Jessie!')
  await clock.advance(12000)
  expect(textOf(await view.drawn())).toContain('● ●')
  // Their first mon walks in once the mon, wandered off meanwhile, is home for it
  for (let k = 0; k < 30 && !saved.dex?.ekans; k++) await clock.advance(1000)
  expect(saved.dex.ekans.seen).toBeTruthy()
})

test('no mode is switched and no bite comes while their motto plays, and their battle comes after it', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...SAVE, rocketMotto: true })
  const view = await mount($, 'pokemon', 'Pokémon', 80)
  await run($, 'story jj')
  expect(await run($, 'mode cozy')).toBe('Wait for Team Rocket to finish their motto.')
  expect(saved.mode).toBe('trainer')
  await run($, 'fish old')
  await clock.advance(4000)
  expect(textOf(await view.drawn())).toContain('Team Rocket, here to steal the show!')
  for (let k = 0; k < 30 && !saved.dex?.ekans; k++) await clock.advance(1000)
  expect(saved.dex.ekans.seen).toBeTruthy()
})

test("a terminal's session hears the motto in one toast", async ($, on) => {
  const toasts = toastsOf(on)
  const saved: Record<string, any> = { ...SAVE, rocketMotto: true }
  await startedInTerminal($, on, saved, 0)
  await run($, 'story jjmotto')
  expect(toasts).toContain("🚀 Team Rocket Jessie & James: “Prepare for trouble! And make it double! Bugs in your code and storms in the sky! Team Rocket's the reason, don't ask us why! Your Pokémon look lonely, your Poké Balls look light! So hand them over, it's only right! Jessie! James! Team Rocket, here to steal the show! Hand over your Pokémon, twerp! Meowth, that's right!”")
})
