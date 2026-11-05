import { test, expect, mock } from '../tests/kit.ts'
import { dexKey, isCaught, pickWild, WILD, WILD_BUGS } from './dex.js'
import { babyEgg } from './egg.js'
import { levelEvolutionOf, preEvolutionOf } from './evolutions.js'
import { SPRITES } from './frames.js'

// A gen 2 mon as /pokemon new saves it, here with a gen 1 sprite, so no test fetches one
const fetched = (like: string) => ({ gen: 2, sprite: SPRITES[like], moves: ['Tackle', 'Bite'] })
const NOON = new Date(2026, 9, 27, 12, 0).getTime()
const MIDNIGHT = new Date(2026, 9, 27, 23, 30).getTime()
// Meters filled as the session starts, at the time at
const full = (at = NOON) => ({ food: { value: 90, at }, happiness: { value: 90, at } })

// A session showing saved.mon, its store as saved, at the time now
async function startedWith($, on, saved: Record<string, any>, now = NOON) {
  const toasts: string[] = []
  const clock = mock.clock(on, { now })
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
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  return { toasts, clock }
}

const run = async ($, args: string) => (await $.command.run({ command: 'pokemon', args })).text
const answer = ($) => $.turn.complete({ turnId: 't', answer: 'ok', durationMs: 30000, isAborted: false, reason: 'answer' })

test('a mon counted before friendship starts at 70 and a point a level, at most 150', async ($, on) => {
  await startedWith($, on, { mon: 'golbat', stats: { golbat: { xp: 22 ** 3, ...full() }, dragonite: { xp: 90 ** 3 } } })
  expect(await run($, 'stats')).toContain('\n  Friendship  92/255, wary of you\n')
  await run($, 'dragonite')
  expect(await run($, 'stats')).toContain('\n  Friendship  150/255, friendly\n')
})

test('petting raises friendship by 3 once the hearts have floated, and fainting takes 10', async ($, on) => {
  const saved: Record<string, any> = { mon: 'golbat', debug: true, stats: { golbat: { xp: 22 ** 3, food: { value: 90, at: NOON }, happiness: { value: 40, at: NOON } } } }
  const { clock } = await startedWith($, on, saved)
  await run($, 'pet')
  await clock.advance(5000)
  expect(saved.stats.golbat.friendship).toBe(95)
  await run($, 'kill')
  expect(saved.stats.golbat.friendship).toBe(85)
})

test('a turn answered while cared for raises friendship by 1, and each level grown by 2', async ($, on) => {
  const saved: Record<string, any> = { mon: 'golbat', stats: { golbat: { xp: 23 ** 3 - 1, ...full() } } }
  await startedWith($, on, saved)
  await answer($)
  // Lv. 23 now, so it counts from 93, then 1 for the turn and 2 for the level
  expect(saved.stats.golbat.friendship).toBe(96)
  await answer($)
  expect(saved.stats.golbat.friendship).toBe(97)
})

test('a turn answered while hungry raises no friendship', async ($, on) => {
  const saved: Record<string, any> = { mon: 'golbat', stats: { golbat: { xp: 22 ** 3, friendship: 100, food: { value: 20, at: NOON }, happiness: { value: 90, at: NOON } } } }
  await startedWith($, on, saved)
  await answer($)
  expect(saved.stats.golbat.friendship).toBe(100)
})

test('a Golbat close enough evolves into Crobat when it grows a level, and its friendship comes along', async ($, on) => {
  const saved: Record<string, any> = { mon: 'golbat', stats: { golbat: { xp: 23 ** 3 - 1, friendship: 220, ...full() } }, 'custom:crobat': fetched('golbat') }
  const { clock, toasts } = await startedWith($, on, saved)
  await answer($)
  await clock.advance(20000)
  expect(toasts).toContain('Congratulations! Your Golbat evolved into Crobat!')
  expect(saved.mon).toBe('crobat')
  expect(saved.stats.crobat.friendship).toBe(223)
})

test('a friendship evolution whose mon can\'t be fetched waits, and says so', async ($, on) => {
  const saved: Record<string, any> = { mon: 'golbat', stats: { golbat: { xp: 23 ** 3 - 1, friendship: 220, ...full() } } }
  on('http.fetch', () => ({ value: { status: 503, ok: false, text: 'down' } }))
  const { clock, toasts } = await startedWith($, on, saved)
  await answer($)
  await clock.advance(5000)
  expect(toasts.at(-1)).toBe("Couldn't fetch Crobat, so Golbat waits to evolve. /pokemon evolve tries again.")
  expect(saved.mon).toBe('golbat')
})

test('/pokemon evolve tells how close a mon is to a friendship evolution', async ($, on) => {
  await startedWith($, on, { mon: 'golbat', stats: { golbat: { xp: 22 ** 3, ...full() } } })
  expect(await run($, 'evolve')).toBe("Golbat needs a friendship of 220 to evolve into Crobat. It's 92.")
})

test('Eevee becomes Espeon with high friendship by day, and Umbreon only by night', async ($, on) => {
  const saved: Record<string, any> = { mon: 'eevee', stats: { eevee: { xp: 30 ** 3, friendship: 230, ...full() } }, 'custom:espeon': fetched('eevee') }
  const { clock, toasts } = await startedWith($, on, saved, NOON)
  expect(await run($, 'evolve')).toContain('Espeon with high friendship by day, or Umbreon with high friendship by night')
  expect(await run($, 'evolve umbreon')).toBe("Eevee becomes Umbreon only by night, and it's day now.")
  expect(await run($, 'evolve espeon')).toBe('Eevee looks at you, glowing with trust.')
  await clock.advance(20000)
  expect(toasts).toContain('Congratulations! Your Eevee evolved into Espeon!')
  expect(saved.mon).toBe('espeon')
})

test('at night Eevee\'s friendship takes it to Umbreon when it grows a level', async ($, on) => {
  const saved: Record<string, any> = { mon: 'eevee', stats: { eevee: { xp: 31 ** 3 - 1, friendship: 230, ...full(MIDNIGHT) } }, 'custom:umbreon': fetched('eevee') }
  const { clock } = await startedWith($, on, saved, MIDNIGHT)
  await answer($)
  await clock.advance(20000)
  expect(saved.mon).toBe('umbreon')
})

test('/pokemon evolve fetches the evolved mon first, and says when it can\'t', async ($, on) => {
  const saved: Record<string, any> = { mon: 'chansey', stats: { chansey: { xp: 30 ** 3, friendship: 240, ...full() } } }
  on('http.fetch', () => ({ value: { status: 503, ok: false, text: 'down' } }))
  await startedWith($, on, saved)
  expect(await run($, 'evolve blissey')).toBe("Couldn't fetch Blissey. Check the connection and try again.")
  expect(saved.mon).toBe('chansey')
})

test('the wild has every mon but the last form of a family, which only comes of evolving', () => {
  for (const key of ['blastoise', 'raichu', 'arcanine', 'gengar', 'dragonite', 'vaporeon', 'butterfree']) expect(WILD).not.toContain(key)
  for (const key of ['squirtle', 'wartortle', 'pikachu', 'dragonair', 'golbat', 'eevee', 'tauros']) expect(WILD).toContain(key)
  // The legendaries and Snorlax come only of their conditions
  for (const key of ['mewtwo', 'mew', 'zapdos', 'snorlax']) expect(WILD).not.toContain(key)
  expect(WILD_BUGS).toEqual(expect.arrayContaining(['caterpie', 'metapod', 'paras', 'scyther']))
  expect(WILD_BUGS).not.toContain('beedrill')
  for (let k = 0; k < 2000; k++) expect(WILD).toContain(dexKey(pickWild(Math.random).mon))
})

test('a caught mon evolving marks what it becomes as caught in the Pokédex, but not as a catch', async ($, on) => {
  const dex = { charmander: { seen: 1, caught: 1 } }
  const saved: Record<string, any> = { mon: 'charmander', dex, stats: { charmander: { xp: 16 ** 3 - 1, caught: true, ...full() } } }
  const { clock } = await startedWith($, on, saved)
  await answer($)
  await clock.advance(20000)
  expect(saved.mon).toBe('charmeleon')
  expect(isCaught(saved.dex.charmeleon)).toBe(true)
  expect(saved.dex.charmeleon.catches).toBeUndefined()
})

test('a mon only picked to show marks nothing in the Pokédex as it evolves', async ($, on) => {
  const saved: Record<string, any> = { mon: 'charmander', stats: { charmander: { xp: 16 ** 3 - 1, ...full() } } }
  const { clock } = await startedWith($, on, saved)
  await answer($)
  await clock.advance(20000)
  expect(saved.mon).toBe('charmeleon')
  expect(isCaught(saved.dex?.charmeleon)).toBe(false)
})

test('an Egg holds the baby of its mon in its place, and now and then a Togepi', () => {
  const egg = (mon: string) => ({ mon, key: mon, tier: 'common', variant: 'default', steps: 0, total: 300 })
  expect(babyEgg(egg('pikachu'), () => 0.5)).toMatchObject({ mon: 'pichu', key: 'pichu', total: 300 })
  expect(babyEgg(egg('jynx'), () => 0.5).mon).toBe('smoochum')
  expect(babyEgg(egg('hitmonchan'), () => 0.5).mon).toBe('tyrogue')
  expect(babyEgg(egg('pidgey'), () => 0.5).mon).toBe('pidgey')
  expect(babyEgg(egg('pidgey'), () => 0.01)).toMatchObject({ mon: 'togepi', tier: 'rare', total: 800 })
  // The babies leave the gen 1 families as they were
  expect(preEvolutionOf('pikachu')).toBe(null)
  expect(WILD).toEqual(expect.arrayContaining(['pikachu', 'electabuzz']))
  expect(preEvolutionOf('hitmonlee')).toBe(null)
  expect(levelEvolutionOf('tyrogue', NOON)?.into).toBe('hitmonlee')
  expect(levelEvolutionOf('tyrogue', MIDNIGHT)?.into).toBe('hitmonchan')
})

test('a hatched Pichu evolves into Pikachu with high friendship, marking Pikachu caught', async ($, on) => {
  const saved: Record<string, any> = {
    mon: 'pichu',
    'custom:pichu': fetched('pikachu'),
    stats: { pichu: { xp: 6 ** 3 - 1, friendship: 220, caught: true, ...full() } },
  }
  const { clock, toasts } = await startedWith($, on, saved)
  await answer($)
  await clock.advance(20000)
  expect(toasts).toContain('Congratulations! Your Pichu evolved into Pikachu!')
  expect(saved.mon).toBe('pikachu')
  expect(isCaught(saved.dex?.pikachu)).toBe(true)
})

test('/pokemon evolve keeps to the time of day a level evolution needs, as Tyrogue does', async ($, on) => {
  const saved: Record<string, any> = { mon: 'tyrogue', 'custom:tyrogue': fetched('machop'), stats: { tyrogue: { xp: 20 ** 3, caught: true, ...full() } } }
  await startedWith($, on, saved)
  expect(await run($, 'evolve hitmonchan')).toBe("Tyrogue becomes Hitmonchan only by night, and it's day now.")
})
