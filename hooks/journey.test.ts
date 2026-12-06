import { test, expect } from '../tests/kit.ts'
import { oakSaid, run, working } from '../tests/helpers.ts'
import { itemSize } from './item-icons.js'
import { ballsUsedOf, hasMasterBall, KEY_ITEMS, keyItemsComing, keyItemsHeld } from './keyitems.js'
import { xpAt } from './levels.js'
import { journeyBars, nextGoals } from './play/journey.js'
import { hasScope } from './routes.js'
import { S } from './state.js'
import { inMainStory, storyBeats, storyOf } from './story.js'

const FULL = { value: 100, at: 0 }
const BEATS = storyBeats('charmander')
const EIGHT = Object.fromEntries(['brock', 'misty', 'surge', 'erika', 'koga', 'sabrina', 'blaine', 'giovanni'].map((key) => [key, { at: 1 }]))
const won = (...keys: string[]) => storyOf({ beats: Object.fromEntries(keys.map((key) => [key, { step: 9, won: 1 }])) })
// Battles on, a turn of work at a time, till a toast starts with words
async function beat($, clock, toasts: string[], words: string) {
  for (let k = 0; k < 60 && !toasts.some((t) => t.startsWith(words)); k++) {
    await $.tool.call({ tool: 'Read', file_path: '/work/a.ts' })
    await clock.advance(9000)
  }
}

test('the Silph Scope comes from the Rocket Hideout, not the fourth badge', () => {
  S.cozy = false
  S.gyms = EIGHT
  S.story = won('rocket1')
  expect(hasScope()).toBe(false)
  expect(keyItemsComing()).toContain('Silph Scope from the Rocket Hideout')
  S.story = won('rocket1', 'hideout')
  expect(hasScope()).toBe(true)
  expect(keyItemsHeld().map((item) => item.name)).toContain('Silph Scope')
  S.gyms = {}
  S.story = storyOf(null)
})

test('every key item the Bag can hold has its picture', () => {
  for (const name of ['Master Ball', ...Object.values(KEY_ITEMS).map((item) => item.name)]) expect(itemSize(name)).toEqual([expect.any(Number), expect.any(Number)])
})

test('Master Balls: one from Silph Co., one with the Hall of Fame, each spent once', () => {
  expect(ballsUsedOf('used')).toBe(1)
  expect(ballsUsedOf(2)).toBe(2)
  expect(ballsUsedOf(null)).toBe(0)
  S.league = { ...S.league, fame: [] }
  S.masterBallsUsed = 0
  S.story = storyOf(null)
  expect(hasMasterBall()).toBe(false)
  expect(keyItemsComing()).toEqual(expect.arrayContaining(['Master Ball from Silph Co.', 'Master Ball with the Hall of Fame']))
  S.story = won('silph')
  expect(hasMasterBall()).toBe(true)
  S.masterBallsUsed = 1
  expect(hasMasterBall()).toBe(false)
  S.league = { ...S.league, fame: [{ at: 1 }] }
  expect(hasMasterBall()).toBe(true)
  S.masterBallsUsed = 0
  expect(keyItemsHeld().find((item) => item.name === 'Master Ball')).toMatchObject({ label: 'Master Ball ×2' })
  S.league = { ...S.league, fame: [] }
  S.story = storyOf(null)
})

test("the story's rewards: the Scope from the Hideout, the Poké Flute and Soothe Bell from Mr. Fuji, a Master Ball from Silph Co.", { timeoutMs: 240000 }, async ($, on) => {
  expect(BEATS.find((beat) => beat.key === 'silph').reward.key).toEqual({ name: 'Master Ball', from: 'the President of Silph Co.' })
  const saved: Record<string, any> = {
    debug: true, mon: 'haunter', bag: {}, gyms: EIGHT, story: { beats: { rocket1: { step: 1, won: 1 }, hideout: { step: 2 } }, loot: [] },
    stats: { haunter: { xp: xpAt(60), food: FULL, happiness: FULL, caught: true } },
  }
  const { clock, toasts } = await working($, on, saved)
  expect(await run($, 'story hideout')).toMatch(/^You meet /)
  await clock.advance(10000)
  await beat($, clock, toasts, '🔑 You got the Silph Scope')
  expect(toasts.some((t) => t.startsWith('🔑 You got the Silph Scope from the Rocket Hideout! Shows what the ghosts at the Pokémon Tower are.'))).toBe(true)
  expect(saved.story.beats.hideout.won).toEqual(expect.any(Number))
  expect(saved.bag['Rare Candy']).toBeGreaterThanOrEqual(1)
  // Oak tells the Scope with the rest of the reward, not on its own
  expect(oakSaid(saved).some((said) => said.startsWith('A reward from') && said.includes('Silph Scope'))).toBe(true)
  expect(oakSaid(saved).some((said) => said.startsWith('You got the Silph Scope'))).toBe(false)
  saved.story = { ...saved.story, beats: { ...saved.story.beats, tower: { step: 2 } } }
  expect(await run($, 'story tower')).toMatch(/^You meet /)
  await clock.advance(10000)
  await beat($, clock, toasts, 'You found a Poké Flute from Mr. Fuji!')
  expect(saved.bag['Poké Flute']).toBeGreaterThanOrEqual(1)
  expect(saved.bag['Soothe Bell']).toBeGreaterThanOrEqual(1)
  expect(oakSaid(saved).some((said) => said.startsWith('A reward from') && said.includes('Poké Flute'))).toBe(true)
})

test("the Trainer Card's journey: badges, story, Kanto, and Pokédex as bars, and the next three goals", () => {
  S.cozy = false
  S.trainerLevel = 7
  S.trainerXp = 500
  S.gyms = { brock: { at: 1 } }
  S.storyBeats = BEATS
  S.story = won('rival1', 'rocket1')
  S.nowMs = new Date(2026, 10, 2, 12).getTime()
  S.route = { index: 0, day: '2026-11-02' }
  S.placeTried = null
  S.tourCount = 5
  S.caughtCount = 30
  S.errands = {}
  const bars = journeyBars()
  expect(bars).toEqual([
    ['Badges', '■□□□□□□□□□  1/8'],
    // Before the Hall of Fame, Team Rocket's return not yet counted
    ['Story', '■□□□□□□□□□  2/' + BEATS.filter(inMainStory).length],
    ['Kanto', '■■□□□□□□□□  5/25 places'],
    ['Pokédex', '■□□□□□□□□□  30/151'],
  ])
  const goals = nextGoals({})
  expect(goals).toHaveLength(3)
  expect(goals[0]).toBe('⭐ Trainer Lv. 8 in 150 XP: 🐾 Buddies, 🥚 Incubator')
  expect(goals[1]).toMatch(/Route 24/)
  expect(goals[2]).toMatch(/^🏟 Leader Misty/)
  S.storyBeats = []
  S.story = storyOf(null)
  S.gyms = {}
})
