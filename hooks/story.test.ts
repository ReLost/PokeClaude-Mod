import { test, expect } from '../tests/kit.ts'
import { ANSWERED, BAND, HOUR, MINUTE, run, startedWith, working } from '../tests/helpers.ts'
import { trainerStats, trainerXp } from './card.js'
import { dayKey } from './journal.js'
import { xpAt } from './levels.js'
import { ROUTES } from './routes.js'
import { JOHTO_ROUTES } from './routes-johto.js'
import { dueBeats, jjDue, jjTrainer, JJ_EVERY_MS, storyBeats, storyOf } from './story.js'

const FULL = { value: 100, at: 0 }
const indexOf = (name: string) => ROUTES.findIndex((p) => p.name === name)
const BEATS = storyBeats('charmander')
const fresh = storyOf(null)

test("the rival's starter beats yours, at the stage each stop has it, and every beat's place is its region's", () => {
  const starter = (key: string) => BEATS.find((b) => b.key === key).trainers[0].team.at(-1)[0]
  expect(starter('rival1')).toBe('squirtle')
  expect(starter('rival3')).toBe('wartortle')
  expect(starter('rival6')).toBe('blastoise')
  expect(storyBeats('squirtle')[5].trainers[0].team.at(-1)[0]).toBe('venusaur')
  for (const beat of BEATS) expect((beat.johto ? JOHTO_ROUTES : ROUTES).some((p) => p.name === beat.at)).toBe(true)
  // Each trainer knows its beat and kind, Jessie and James theirs too
  expect(BEATS.find((b) => b.key === 'hideout').trainers.map((t) => [t.key, t.beat, t.kind])).toEqual([
    ['hideout-1', 'hideout', 'rocket'],
    ['hideout-2', 'hideout', 'rocket'],
    ['hideout-boss', 'hideout', 'rocket'],
  ])
  expect(jjTrainer(0).team).toEqual([['ekans', 12], ['koffing', 12]])
  expect(jjTrainer(8).team.map(([mon]) => mon)).toEqual(['arbok', 'weezing', 'persian'])
})

test("a beat is due on its place's day once its badges are won and the one before it is done, again the day after a loss, and on until done once begun", () => {
  const at = (place: string, badges = 0, story = fresh, today = '2026-11-02') => dueBeats(story, BEATS, { places: [place], badges, today })[0]?.beat.key ?? null
  expect(at('Route 22')).toBe('rival1')
  expect(at('Route 1')).toBe(null)
  // The next stop waits for the one before and for its badges
  const won = (...keys: string[]) => storyOf({ beats: Object.fromEntries(keys.map((key) => [key, { step: 1, won: 1 }])) })
  expect(at('Route 24', 0, won('rival1'))).toBe(null)
  expect(at('Route 24', 1, won('rival1'))).toBe('rival2')
  expect(at('Mt. Moon', 1, won('rival1'))).toBe('rocket1')
  // Lost today it waits; lost before, it comes anywhere
  const lost = storyOf({ beats: { rival1: { step: 0, lost: '2026-11-02' } } })
  expect(at('Route 22', 0, lost)).toBe(null)
  expect(at('Route 1', 0, lost, '2026-11-03')).toBe('rival1')
  // A beat of three trainers, one beaten, brings the next one anywhere
  const begun = storyOf({ beats: { rocket1: { step: 1, won: 1 }, hideout: { step: 1 }, rival1: { step: 1, won: 1 } } })
  expect(dueBeats(begun, BEATS, { places: ['Route 1'], badges: 4, today: '2026-11-02' })[0]?.trainer.key).toBe('hideout-2')
  // Jessie and James a week after your rival's first stop is won, then once a week
  expect(jjDue(fresh, JJ_EVERY_MS * 9)).toBe(false)
  expect(jjDue(won('rival1'), JJ_EVERY_MS)).toBe(false)
  expect(jjDue(won('rival1'), JJ_EVERY_MS + 1)).toBe(true)
  expect(jjDue(storyOf({ jjAt: 0 }), JJ_EVERY_MS - 1)).toBe(false)
  expect(jjDue(storyOf({ jjAt: 0 }), JJ_EVERY_MS)).toBe(true)
  // A broken save keeps what it can
  expect(storyOf({ beats: { rival1: { step: -2, won: 'x', lost: 3 }, rival2: 'x' }, jjAt: 'x', loot: ['Potion', 'Gold'] })).toEqual({ beats: { rival1: { step: 0 } }, jjAt: null, loot: ['Potion'] })
})

test('the story counts on the Trainer Card: Trainer XP for each beat, and the Rival and Rocket Buster ribbons', () => {
  const rival = Object.fromEntries(BEATS.filter((b) => b.kind === 'rival').map((b) => [b.key, { step: 1, won: 1 }]))
  const save = { story: { beats: { ...rival, silph: { step: 3, won: 2 } } } }
  expect(trainerStats(save)).toMatchObject({ rivalWins: 6, rocketBusted: true })
  expect(trainerXp(save) - trainerXp({})).toBe(70)
})

test("your rival comes instead of a wild mon on his stop's day, says his piece, and sends out his first mon", { timeoutMs: 60000 }, async ($, on) => {
  // Before the first wild catch too: the story still meets you, only the moment's mons waiting
  const saved: Record<string, any> = { wildAt: { at: HOUR - MINUTE, by: 'other' }, route: { index: indexOf('Route 22'), day: dayKey(HOUR) } }
  const { clock, toasts, read } = await working($, on, saved)
  await read()
  await clock.advance(30000)
  await read()
  await clock.advance(10000)
  expect(toasts.some((t) => t.startsWith('⚔️ Rival Blue: “Hey! Heading for the Pokémon League?'))).toBe(true)
  expect(toasts.some((t) => t.startsWith('Rival Blue sent out Pidgey'))).toBe(true)
  expect(saved.wildAt.by).not.toBe('other')
  expect(await run($, 'catch')).toBe("You can't catch a trainer's Pokémon!")
})

// Bank work until the trainer is beaten, or the tries run out
async function beat($, clock, toasts: string[], words: string) {
  for (let k = 0; k < 40 && !toasts.some((t) => t.startsWith(words)); k++) {
    await $.tool.call({ tool: 'Read', file_path: '/work/a.ts' })
    await clock.advance(9000)
  }
}

test('Team Rocket beaten moves the story on and gives back what they stole', { timeoutMs: 120000 }, async ($, on) => {
  const saved: Record<string, any> = {
    debug: true, mon: 'haunter', bag: {}, story: { beats: {}, loot: ['Rare Candy'] },
    stats: { haunter: { xp: xpAt(40), food: FULL, happiness: FULL, caught: true } },
  }
  const { clock, toasts } = await working($, on, saved)
  expect(await run($, 'story rocket1')).toBe('You meet Team Rocket Grunt.')
  await clock.advance(10000)
  await beat($, clock, toasts, 'You beat Team Rocket Grunt!')
  expect(toasts).toContain('You beat Team Rocket Grunt! “Urgh! Team Rocket will remember this!”')
  expect(saved.story.beats.rocket1).toMatchObject({ step: 1, won: expect.any(Number) })
  expect(saved.story.loot).toEqual([])
  expect(toasts.some((t) => t.startsWith('You found a Rare Candy back from Team Rocket!'))).toBe(true)
  expect(saved.journal.some((e) => e.kind === 'trainer' && e.text === 'Beat Team Rocket Grunt with Haunter')).toBe(true)
})

test('lost to Team Rocket on the Indigo League, they steal an item, never a key item, and the Bag tells it', { timeoutMs: 120000 }, async ($, on) => {
  const saved: Record<string, any> = {
    debug: true, mon: 'abra', difficulty: 'indigo', bag: { Potion: 2, 'Poké Flute': 1 }, story: { beats: {} },
    stats: { abra: { xp: xpAt(40), food: FULL, happiness: FULL, caught: true, hp: { value: 1, at: HOUR } } },
  }
  const { clock, toasts } = await working($, on, saved)
  await run($, 'story rocket1')
  for (let k = 0; k < 12 && !toasts.some((t) => t.includes('wins this time')); k++) await clock.advance(5000)
  expect(toasts.some((t) => t.endsWith('Team Rocket Grunt wins this time. Team Rocket will be back tomorrow.'))).toBe(true)
  await clock.advance(1000)
  expect(saved.story.loot).toEqual(['Potion'])
  expect(saved.bag).toMatchObject({ Potion: 1, 'Poké Flute': 1 })
  expect(saved.story.beats.rocket1).toEqual({ step: 0, lost: dayKey(HOUR) })
  expect(toasts).toContain('🚀 Team Rocket stole your Potion! Beat them next time to get it back.')
  expect(await run($, 'bag')).toContain('🚀 Stolen by Team Rocket: Potion. Beat them to get it back.')
})

test('a stop missed at its place, on a day with no encounter, comes the next day of work wherever you are', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = { mon: 'haunter', wander: false, journal: [], route: { index: indexOf('Route 22'), day: '2026-11-01' }, stats: { haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true } } }
  await startedWith($, on, saved, new Date(2026, 10, 2, 12).getTime())
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  await $.turn.complete(ANSWERED)
  expect(saved.route.index).toBe(indexOf('Route 2'))
  expect(saved.story.beats.rival1).toEqual({ step: 0 })
  expect(await run($, 'bag')).toContain('⚔️ Your rival Blue is looking for you, any encounter now')
  expect(dueBeats(storyOf(saved.story), BEATS, { places: ['Route 2'], badges: 0, today: '2026-11-02' })[0]?.beat.key).toBe('rival1')
})

test('a battle lost after its beat was won in another session leaves the beat won, and the story goes on', { timeoutMs: 120000 }, async ($, on) => {
  const saved: Record<string, any> = {
    debug: true, mon: 'abra', difficulty: 'indigo', bag: {}, story: { beats: {} },
    stats: { abra: { xp: xpAt(40), food: FULL, happiness: FULL, caught: true, hp: { value: 1, at: HOUR } } },
  }
  const { clock, toasts } = await working($, on, saved)
  await run($, 'story rocket1')
  // Another session wins it meanwhile
  saved.story = { beats: { rocket1: { step: 1, won: HOUR } }, loot: [] }
  for (let k = 0; k < 12 && !toasts.some((t) => t.includes('wins this time')); k++) await clock.advance(5000)
  await clock.advance(1000)
  expect(saved.story.beats.rocket1).toEqual({ step: 1, won: HOUR })
  expect(await run($, 'story rocket1')).toBe('The rocket1 beat is won already. /pokemon story off rocket1 sets it aside first.')
})

test('Trainer XP counts the levels a mon grew from the level it joined at, not the levels it was met at', () => {
  const save = (record: object) => ({ stats: { pidgey: record } })
  expect(trainerXp(save({ xp: xpAt(15), joined: 15 }))).toBe(trainerXp(save({ xp: xpAt(5) })))
  expect(trainerXp(save({ xp: xpAt(20), joined: 15 })) - trainerXp(save({ xp: xpAt(15), joined: 15 }))).toBe(10)
})
