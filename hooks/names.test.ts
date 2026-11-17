import { test, expect } from '../tests/kit.ts'
import { run } from '../tests/helpers.ts'
import { mount, startedWith } from '../tests/desktop.ts'
import { DEFAULT_LOOK } from './trainer-art.js'

const FRESH = { mode: 'trainer', mon: null, stats: null, trainerLook: null, trainer: null }
const ASH = { cap: 'cap', capColor: 'red', hair: 'spiky', jacket: 'blue', legs: 'blue', pack: 'green' }
const MISTY = { build: 'girl', hair: 'side', top: 'suspenders', jacket: 'red', legs: 'blue', pack: 'yellow' }
const BROCK = { eyes: 'squint', hair: 'spiky', jacket: 'green', legs: 'black', pack: 'orange' }

// A fresh save's welcome on the desktop, up to its name given
async function named($, on, name: string) {
  const started = await startedWith($, on, { ...FRESH })
  const view = await mount($, 'pokemon', 'Pokémon')
  await view.press({ key: 'welcome-next-oak', in: 'welcome-next' })
  await view.post({ trainerName: name }, { in: 'trainer-name' })
  return { ...started, view }
}

test("an Ash named in the welcome starts in Ash's look, which the look step keeps", async ($, on) => {
  const { saved, view } = await named($, on, ' ash ketchum ')
  expect(saved.trainerLook).toMatchObject(ASH)
  await view.press({ key: 'welcome-next-look', in: 'welcome-look-actions' })
  expect(saved.trainerLook).toMatchObject(ASH)
})

test("a Misty starts in her gym leader's look before its outfit is earned, and a part picked over it is kept", async ($, on) => {
  const { saved, view } = await named($, on, 'Misty')
  expect(saved.trainerLook).toMatchObject(MISTY)
  // Her outfit's choices are not tried yet, so they still shine as new once her gym is won
  expect(saved.looksTried ?? []).not.toContain('top:suspenders')
  await view.press({ key: 'look-jacket-green', in: 'welcome-look-jacket' })
  await view.press({ key: 'welcome-next-look', in: 'welcome-look-actions' })
  expect(saved.trainerLook).toMatchObject({ ...MISTY, jacket: 'green' })
  // Nor once the look step saves it again
  expect(saved.looksTried ?? []).not.toContain('top:suspenders')
  expect(saved.looksTried ?? []).not.toContain('hair:side')
})

test("a Brock starts in his gym leader's look", async ($, on) => {
  const { saved } = await named($, on, 'BROCK')
  expect(saved.trainerLook).toMatchObject(BROCK)
})

test("a name's look goes with the name: renamed in the welcome, the look step starts afresh", async ($, on) => {
  const { saved, view } = await named($, on, 'Ash')
  expect(saved.trainerLook).toMatchObject(ASH)
  await view.press({ key: 'welcome-back-look', in: 'welcome-back' })
  await view.post({ trainerName: 'Leaf' }, { in: 'trainer-name' })
  expect(saved.trainerLook ?? null).toBeNull()
  // A Misty after an Ash wears Misty's
  await view.press({ key: 'welcome-back-look', in: 'welcome-back' })
  await view.post({ trainerName: 'Misty' }, { in: 'trainer-name' })
  expect(saved.trainerLook).toMatchObject(MISTY)
})

test('a look you picked in the welcome stays, whatever name is given after it', async ($, on) => {
  const { saved, view } = await named($, on, 'Leaf')
  await view.press({ key: 'look-jacket-green', in: 'welcome-look-jacket' })
  await view.press({ key: 'welcome-next-look', in: 'welcome-look-actions' })
  const picked = saved.trainerLook
  expect(picked).toMatchObject({ jacket: 'green' })
  await run($, 'name Misty')
  expect(saved.trainer).toBe('Misty')
  expect(saved.trainerLook).toEqual(picked)
})

test('any other name leaves the look to the look step, none kept before it', async ($, on) => {
  const { saved, toasts } = await named($, on, 'Leaf')
  expect(saved.trainerLook ?? null).toBeNull()
  expect(toasts).toContain('Nice to meet you, Leaf!')
})

test("a Brock named in Cozy mode's short welcome, by /pokemon name, starts in his look instead of one rolled", async ($, on) => {
  const { saved } = await startedWith($, on, { ...FRESH })
  const view = await mount($, 'pokemon', 'Pokémon')
  await view.press({ key: 'welcome-mode-cozy', in: 'welcome-mode' })
  await view.press({ key: 'welcome-next-oak', in: 'welcome-next' })
  await run($, 'name Brock')
  await view.press({ key: 'starter-pick-bulbasaur', in: 'starters' })
  expect(saved.mode).toBe('cozy')
  expect(saved.trainerLook).toMatchObject(BROCK)
})

test('a name given after the welcome leaves your look as it is', async ($, on) => {
  const look = { ...DEFAULT_LOOK, jacket: 'green' }
  const { saved } = await startedWith($, on, { mode: 'trainer', trainerLook: look })
  await run($, 'name Ash')
  expect(saved.trainer).toBe('Ash')
  expect(saved.trainerLook).toEqual(look)
})

test("Professor Oak greets a Red who says nothing, and can't place a Blue or a Gary, his grandson's name", async ($, on) => {
  const { toasts } = await named($, on, 'Red')
  expect(toasts).toContain('Red! … … … Not much of a talker, are you? Nice to meet you all the same!')
  expect(await run($, 'name Gary')).toBe(
    "Nice to meet you, Gary! …Wait, Gary? That is my grandson's name! Or… what was his name again? Never mind, nice to meet you! Your Trainer Card and your friend codes carry your name.",
  )
  await run($, 'language pl')
  expect(await run($, 'name blue')).toBe(
    'Miło Cię poznać, blue! …Chwila, blue? Tak ma na imię mój wnuk! Albo… jak on miał na imię? Mniejsza z tym, miło Cię poznać! Twoje imię pojawi się na Karcie Trenera i w kodach znajomych.',
  )
  expect(await run($, 'name Redd')).toBe('Miło Cię poznać, Redd! Twoje imię pojawi się na Karcie Trenera i w kodach znajomych.')
})
