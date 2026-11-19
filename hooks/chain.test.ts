import { test, expect } from '../tests/kit.ts'
import { inBattle, startedWith } from '../tests/helpers.ts'
import { chainAfterCatch, chainHolds, chainOf, chainRolls, chainShare } from './chain.js'
import { chainCaught, chainHoldsWild, chainPick, loadChain } from './play/chaining.js'
import { encounterOf } from './dex.js'
import { ROUTES } from './routes.js'
import { S } from './state.js'

const run = async ($, args: string) => (await $.command.run({ command: 'pokemon', args })).text

test('a chain grows with each catch of its species, a catch of another starting anew, its shinies and share growing with it', () => {
  expect(chainAfterCatch(null, 'pidgey')).toEqual({ key: 'pidgey', n: 1 })
  expect(chainAfterCatch({ key: 'pidgey', n: 4 }, 'pidgey')).toEqual({ key: 'pidgey', n: 5 })
  expect(chainAfterCatch({ key: 'pidgey', n: 4 }, 'rattata')).toEqual({ key: 'rattata', n: 1 })
  expect([1, 4, 5, 9, 10, 19, 20, 40].map((n) => chainRolls({ key: 'pidgey', n }, 'pidgey'))).toEqual([0, 0, 1, 1, 2, 2, 3, 3])
  expect(chainRolls({ key: 'pidgey', n: 20 }, 'rattata')).toBe(0)
  // A catch alone is no chain yet: its share comes from two in a row
  expect([chainShare(null), chainShare({ key: 'pidgey', n: 1 }), chainShare({ key: 'pidgey', n: 2 }), chainShare({ key: 'pidgey', n: 5 })]).toEqual([0, 0, 1 / 4, 1 / 2])
  expect([chainHolds({ key: 'pidgey', n: 1 }, 'rattata'), chainHolds({ key: 'pidgey', n: 2 }, 'rattata'), chainHolds({ key: 'pidgey', n: 2 }, 'pidgey')]).toEqual([false, true, false])
  expect([chainOf(null), chainOf({ key: 'pidgey', n: 0 }), chainOf({ key: 'pidgey', n: 3 })]).toEqual([null, null, { key: 'pidgey', n: 3 }])
})

// Work until the foe is worn out, as a Read a turn wears it
async function wearOut($, clock, toasts: string[], name: string) {
  for (let k = 0; k < 8 && !toasts.some((t) => t.startsWith('Wild ' + name + ' is worn out!')); k++) {
    await $.tool.call({ tool: 'Read', file_path: '/work/a.ts' })
    await clock.advance(9000)
  }
}

test('the fifth Pidgey caught in a row says its shinies come twice as often', async ($, on) => {
  const saved: Record<string, any> = { autoCatch: true, catchChain: { key: 'pidgey', n: 4 } }
  const { clock, toasts } = await inBattle($, on, saved)
  await wearOut($, clock, toasts, 'Pidgey')
  await clock.advance(8000)
  expect(saved.catchChain).toEqual({ key: 'pidgey', n: 5 })
  expect(toasts).toContain('🔗 A chain of 5 Pidgey! Its shinies now come 2× as often.')
})

test('auto catch leaves another species be for a chain, which goes on as that one leaves, and one of its own fleeing ends it', async ($, on) => {
  // A Pidgey already in the box, so a plain one the hold leaves be
  const saved: Record<string, any> = { autoCatch: true, catchChain: { key: 'rattata', n: 3 }, dex: { pidgey: { seen: 1, caught: 1 } }, stats: { pidgey: { xp: 125, caught: true, parked: true } } }
  const { clock, toasts } = await inBattle($, on, saved)
  await wearOut($, clock, toasts, 'Pidgey')
  expect(toasts.some((t) => t.startsWith('Wild Pidgey is worn out! Auto catch leaves it be for your chain of 3 Rattata'))).toBe(true)
  await clock.advance(8000)
  expect(saved.dex.pidgey.catches).toBeUndefined()
  expect(await run($, 'run')).toBe('Got away safely!')
  expect(saved.catchChain).toEqual({ key: 'rattata', n: 3 })
  await clock.advance(10000)
  expect(await run($, 'wild rattata')).toBe('A wild Rattata is on its way.')
  await clock.advance(10000)
  expect(await run($, 'run')).toBe('Got away safely!')
  await clock.advance(100)
  expect(saved.catchChain).toBeUndefined()
  expect(toasts).toContain('🔗 The chain of 3 Rattata broke.')
})

test("the chain's species comes at its share where it comes wild, in its female form as often as the pool's, and auto catch's hold spares the special", async () => {
  const before = S.catchChain
  const tried = S.placeTried
  try {
    // Only where it lives: none at a place with no Pikachu, then at one with it
    S.placeTried = ROUTES.findIndex((place) => !place.mons.includes('pikachu'))
    S.catchChain = { key: 'pikachu', n: 5 }
    expect(chainPick({}, () => 0.1)).toBeNull()
    S.placeTried = ROUTES.findIndex((place) => place.mons.includes('pikachu'))
    expect(chainPick({}, () => 0.6)).toBeNull()
    expect(chainPick({}, () => 0.4)).toMatchObject({ mon: 'pikachu_female', key: 'pikachu' })
    expect(chainPick({}, () => 0.1)?.key).toBe('pikachu')
    // Cozy mode, with no journey, has it anywhere it comes wild
    const cozy = S.cozy
    S.cozy = true
    expect(chainPick({}, () => 0.1)?.key).toBe('pikachu')
    S.cozy = cozy
    // A species that never comes wild, as a legend, is never picked for its chain
    S.catchChain = { key: 'mewtwo', n: 5 }
    expect(chainPick({}, () => 0)).toBeNull()
    // The hold leaves a plain one of another species be, never a shiny, a legend, the mon of the day, or the story's
    S.catchChain = { key: 'rattata', n: 3 }
    const pidgey = encounterOf('pidgey')
    expect(chainHoldsWild(pidgey)).toBe(true)
    expect(chainHoldsWild({ ...pidgey, variant: 'shiny' })).toBe(false)
    expect(chainHoldsWild({ ...pidgey, daily: true })).toBe(false)
    expect(chainHoldsWild({ ...pidgey, story: 'x' })).toBe(false)
    expect(chainHoldsWild(encounterOf('zapdos'))).toBe(false)
    expect(chainHoldsWild(encounterOf('rattata'))).toBe(false)
    // Another session's chain read as saved
    await loadChain({ store: { get: async () => ({ key: 'oddish', n: 7 }) }, ui: { invalidate: () => {} } })
    expect(S.catchChain).toEqual({ key: 'oddish', n: 7 })
  } finally {
    S.placeTried = tried
    S.catchChain = before
  }
})

test('a catch of a spared kind of another species leaves the chain as it is, one of its own counting whatever it is', async () => {
  const before = S.catchChain
  try {
    const store: Record<string, any> = { catchChain: { key: 'pidgey', n: 15 } }
    const $ = { store: { get: async (k: string) => store[k], set: async (k: string, v: any) => void (store[k] = v) }, ui: { toast: () => {}, invalidate: () => {} }, clock: { after: () => ({ cancel() {} }) } }
    await chainCaught($, { ...encounterOf('oddish'), daily: true })
    await chainCaught($, { ...encounterOf('rattata'), variant: 'shiny' })
    await chainCaught($, { ...encounterOf('magikarp'), fished: true })
    // A kind that never comes wild, as Porygon, neither starts a chain nor ends one
    await chainCaught($, encounterOf('porygon'))
    expect(store.catchChain).toEqual({ key: 'pidgey', n: 15 })
    await chainCaught($, { ...encounterOf('pidgey'), variant: 'shiny' })
    expect(store.catchChain).toEqual({ key: 'pidgey', n: 16 })
    // Your own come back, or one fished, is never left be
    S.catchChain = { key: 'pidgey', n: 16 }
    expect(chainHoldsWild({ ...encounterOf('rattata'), runaway: true })).toBe(false)
    expect(chainHoldsWild({ ...encounterOf('magikarp'), fished: true })).toBe(false)
    // A chain of such a kind, as one saved before, holds nothing back
    S.catchChain = { key: 'porygon', n: 3 }
    expect(chainHoldsWild(encounterOf('rattata'))).toBe(false)
  } finally {
    S.catchChain = before
  }
})

test("the hold leaves be no kind still to catch, nor a quest's, an event's, the moon's, a Bug, or a Ditto in disguise", () => {
  const before = [S.catchChain, S.quests]
  try {
    S.catchChain = { key: 'rattata', n: 3 }
    const pidgey = encounterOf('pidgey')
    for (const mark of ['newKind', 'event', 'moon', 'bug', 'ditto']) expect(chainHoldsWild({ ...pidgey, [mark]: true })).toBe(false)
    S.quests = { day: 'd', list: [{ kind: 'catchType', type: 'Flying', goal: 1, done: 0 }] }
    expect(chainHoldsWild(pidgey)).toBe(false)
    S.quests = { day: 'd', list: [{ kind: 'catchType', type: 'Flying', goal: 1, done: 1 }] }
    expect(chainHoldsWild(pidgey)).toBe(true)
  } finally {
    ;[S.catchChain, S.quests] = before
  }
})

const PIKACHU = { mon: 'pikachu', stats: { pikachu: { xp: 125, caught: true } } }

test('a chain of 4 gives nothing yet, so the Today strip leaves it out', async ($, on) => {
  await startedWith($, on, { ...PIKACHU, catchChain: { key: 'pidgey', n: 4 } }, 0)
  expect(await run($, 'today')).not.toContain('🔗')
})

test("from 5 on the Today strip counts the chain and what it gives, Cozy mode's too", async ($, on) => {
  await startedWith($, on, { ...PIKACHU, catchChain: { key: 'pidgey', n: 12 } }, 0)
  const today = await run($, 'today')
  expect(today).toContain('🔗 12× Pidgey ✨3×')
  expect(today).toContain('🔗 A chain of 12 Pidgey: its shinies come 3× as often')
  await run($, 'mode cozy')
  expect(await run($, 'today')).toContain('🔗 12× Pidgey ✨3×')
})
