import { test, expect } from '../tests/kit.ts'
import { run, startedWith, toastsOf } from '../tests/helpers.ts'
import { xpAt } from './levels.js'
import { tradeCode } from './trade.js'

// A mon shown in Free or Cozy mode with no record of its own is a guest: it never takes a box
// mon's place, in this session or in another one's save, and none of the box's ways reach it
const FULL = { value: 100, at: 0 }
const PIDGEY = { xp: 216, caught: true, food: FULL, happiness: FULL }

test("releasing a guest is refused, its record left as it was, and the bin keeps a box mon of its kind", async ($, on) => {
  const real = { mon: 'charizard', record: { xp: 36 ** 3, caught: true, nickname: 'Real' }, at: 0 }
  const saved: Record<string, any> = { mode: 'free', mon: 'pidgey', stats: { pidgey: PIDGEY }, released: [real] }
  await startedWith($, on, saved, 0)
  await run($, 'charizard')
  expect(await run($, 'release charizard')).toBe("Charizard isn't in your box.")
  expect(saved.released).toEqual([real])
  expect(saved.stats.charizard).toEqual({ guest: true })
  expect(saved.mon).toBe('charizard')
})

test('a save with only guests chooses its partner once Trainer mode comes on, and as it loads', async ($, on) => {
  const saved: Record<string, any> = { mode: 'free', mon: 'eevee', stats: { eevee: { guest: true, xp: 1000 } } }
  await startedWith($, on, saved, 0)
  await run($, 'mode trainer')
  expect(await run($, 'pet')).toBe('Choose your partner: /pokemon choose bulbasaur, charmander, or squirtle.')
  expect(await run($, 'choose bulbasaur')).toContain('Bulbasaur is your partner!')
  expect(saved.stats.bulbasaur).toMatchObject({ xp: 125, caught: true })
})

test('a new save holding only a guest starts by choosing its partner', async ($, on) => {
  await startedWith($, on, { mode: 'trainer', mon: null, stats: { eevee: { guest: true } } }, 0)
  expect(await run($, '')).toBe('Choose your partner: /pokemon choose bulbasaur, charmander, or squirtle.')
})

test("a guest can't be the favorite on the Trainer Card", async ($, on) => {
  const saved: Record<string, any> = { mode: 'free', mon: 'pidgey', stats: { pidgey: PIDGEY } }
  await startedWith($, on, saved, 0)
  await run($, 'mewtwo')
  await run($, 'pidgey')
  expect(await run($, 'favorite mewtwo')).toBe("Mewtwo isn't in your box.")
  expect(saved.favorite).toBeUndefined()
})

test("a guest can't challenge a gym or the Plateau", async ($, on) => {
  const saved: Record<string, any> = { mode: 'free', mon: 'pidgey', stats: { pidgey: { ...PIDGEY, xp: xpAt(20) } } }
  await startedWith($, on, saved, 0)
  await run($, 'onix')
  expect(await run($, 'gym')).toBe("Onix is a guest, and a guest can't challenge a gym or the Indigo Plateau. Catch one of its kind first, or show a mon from your box.")
  await run($, 'pidgey')
  expect(await run($, 'gym')).not.toContain('guest')
})

test('an evolution another session showing the same mon told already goes in the journal and the counts once', { timeoutMs: 30000 }, async ($, on) => {
  const toasts = toastsOf(on)
  const saved: Record<string, any> = { mode: 'free', mon: 'charmander', autoEvolve: true, evolveTold: { value: 'charmander>charmeleon@', by: 'other' }, stats: { charmander: { xp: 16 ** 3 + 10, food: FULL, happiness: FULL, evolveOwed: 'charmeleon' } } }
  const { clock } = await startedWith($, on, saved, 0)
  for (let k = 0; k < 400 && !toasts.includes('Congratulations! Your Charmander evolved into Charmeleon!'); k++) await clock.advance(100)
  expect(toasts).toContain('Congratulations! Your Charmander evolved into Charmeleon!')
  await clock.advance(70000)
  expect(JSON.stringify(saved.journal ?? [])).not.toContain('evolved into')
  expect(saved.day?.evolved ?? 0).toBe(0)
  expect(saved.day?.kinds?.evolve).toBeUndefined()
})

test('an evolution this session alone plays goes in the journal', { timeoutMs: 30000 }, async ($, on) => {
  const toasts = toastsOf(on)
  const saved: Record<string, any> = { mode: 'free', mon: 'charmander', autoEvolve: true, stats: { charmander: { xp: 16 ** 3 + 10, food: FULL, happiness: FULL, evolveOwed: 'charmeleon' } } }
  const { clock } = await startedWith($, on, saved, 0)
  for (let k = 0; k < 400 && !toasts.includes('Congratulations! Your Charmander evolved into Charmeleon!'); k++) await clock.advance(100)
  await clock.advance(70000)
  expect(JSON.stringify(saved.journal)).toContain('Charmander evolved into Charmeleon')
  expect(saved.evolveTold?.value).toBe('charmander>charmeleon@')
  expect(saved.day.evolved).toBe(1)
})

test("a guest evolving never takes the record of a box mon of its kind another session brought in meanwhile", { timeoutMs: 30000 }, async ($, on) => {
  const toasts = toastsOf(on)
  const saved: Record<string, any> = { mode: 'free', mon: 'charmander', autoEvolve: true, stats: { charmander: { guest: true, xp: 16 ** 3 + 10, food: FULL, happiness: FULL, evolveOwed: 'charmeleon' } } }
  const { clock } = await startedWith($, on, saved, 0)
  for (let k = 0; k < 100 && !toasts.includes('What? Charmander is evolving!'); k++) await clock.advance(100)
  expect(toasts).toContain('What? Charmander is evolving!')
  // Caught in another session as it evolves, a little less grown than the guest
  const caught = { xp: 4000, caught: true }
  saved.stats = { ...saved.stats, charmeleon: caught }
  await clock.advance(20000)
  expect(saved.stats.charmeleon).toEqual(caught)
})

test('a guest is never saved over a box mon of its kind another session saved meanwhile', async ($, on) => {
  const store: Record<string, any> = { mode: 'free', mon: 'pidgey', stats: { pidgey: PIDGEY } }
  const caught = { xp: 1000, caught: true }
  // Another session's catch lands between this session's reads of the box, as it shows the guest,
  // and its save of it, the box's fourth read since the command came
  let reads = null
  const saved = new Proxy(store, {
    get(target, key) {
      if (reads !== null && key === 'stats' && ++reads === 4) target.stats = { ...target.stats, eevee: caught }
      return target[key]
    },
  })
  await startedWith($, on, saved, 0)
  reads = 0
  await run($, 'eevee')
  expect(reads).toBeGreaterThanOrEqual(4)
  expect(store.stats.eevee).toEqual(caught)
  expect(await run($, 'box')).toContain('Eevee')
})

test('a mon traded in for the guest of its kind on show drains as the mon on show, not parked', async ($, on) => {
  const saved: Record<string, any> = { mode: 'free', mon: 'pidgey', trainer: 'SEBA', trainerId: 99, stats: { pidgey: PIDGEY } }
  await startedWith($, on, saved, 0)
  await run($, 'abra')
  const code = tradeCode({ trainer: 4242, ot: 'Misty', nonce: 7, mon: 'abra', xp: xpAt(30), nickname: 'Spoony', learned: [] })
  expect(await run($, 'trade import ' + code)).toContain('arrived from Misty')
  expect(saved.stats.abra).toMatchObject({ caught: true, nickname: 'Spoony' })
  expect(saved.stats.abra.parked).toBeUndefined()
  expect(saved.stats.abra.guest).toBeUndefined()
})

test('a guest faints but is never lost under Nuzlocke, and can be revived', { timeoutMs: 30000 }, async ($, on) => {
  const saved: Record<string, any> = { mode: 'free', mon: 'pidgey', debug: true, nuzlocke: true, stats: { pidgey: PIDGEY } }
  const { clock } = await startedWith($, on, saved, 0)
  await run($, 'charizard')
  expect(await run($, 'kill')).toBe('Charizard fainted.')
  await clock.advance(10000)
  expect(saved.stats.charizard.fainted).toBeTruthy()
  expect(saved.stats.charizard.dead).toBeUndefined()
  expect(saved.graveyard).toBeUndefined()
  expect(await run($, 'revive')).toMatch(/^You take Charizard to a Pokémon Center/)
})

test('a guest never faints from neglect, nor gets a met day of its own', { timeoutMs: 60000 }, async ($, on) => {
  const empty = { value: 0, at: 0 }
  const saved: Record<string, any> = {
    mode: 'free', mon: 'charizard', dex: { charizard: { seen: 1, caught: 1 } },
    stats: { pidgey: PIDGEY, charizard: { guest: true, food: empty, happiness: empty, starving: { ms: 1e12, at: 0 } } },
  }
  const { clock } = await startedWith($, on, saved, 0)
  await clock.advance(2 * 60 * 1000)
  expect(saved.stats.charizard.fainted).toBeUndefined()
  expect(saved.stats.charizard.met).toBeUndefined()
})
