import { test, expect } from '../tests/kit.ts'
import { errandsAhead } from './ahead.js'
import { dayKey } from './journal.js'
import { placeLegend, placesToday, ROUTES } from './routes.js'
import { legendPlace } from './play/spawning.js'
import { S } from './state.js'
import { dueBeats, storyBeats, storyOf } from './story.js'

const NOON = new Date(2026, 10, 2, 12).getTime()
const BEATS = storyBeats('charmander')
const index = (name: string) => ROUTES.findIndex((p) => p.name === name)
// The journey at one place, on a trip to another today, or back from it
const day = (journey: string, trip: string | null, back = false) => {
  S.cozy = false
  S.nowMs = NOON
  S.placeTried = null
  S.route = { index: index(journey), day: dayKey(NOON) }
  S.trip = trip ? { index: index(trip), day: dayKey(NOON), back } : null
}

test("a day's trip is one of the day's places, beside the journey's, for the story and the errands", () => {
  day('Route 1', 'Route 5')
  expect(placesToday().map((p) => p.name)).toEqual(['Route 1', 'Route 5'])
  day('Route 1', 'Route 5', true)
  expect(placesToday().map((p) => p.name)).toEqual(['Route 1'])
  day('Route 1', null)
  expect(placesToday().map((p) => p.name)).toEqual(['Route 1'])
  S.cozy = true
  expect(placesToday()).toEqual([])
  S.cozy = false
})

test("a beat of the story is met at the trip's place too", () => {
  const won = storyOf({ beats: { rival1: { step: 1, won: 1 } } })
  expect(dueBeats(won, BEATS, { places: ['Route 1'], badges: 1, today: '2026-11-02' })[0]?.beat.key).toBeUndefined()
  expect(dueBeats(won, BEATS, { places: ['Route 1', 'Route 24'], badges: 1, today: '2026-11-02' })[0]?.beat.key).toBe('rival2')
})

test("a place's legend comes on a trip only once the story is won and the Hall of Fame reached", () => {
  day('Route 1', 'Seafoam Islands')
  S.storyBeats = BEATS
  S.story = storyOf({ beats: {} })
  S.league = { ...S.league, fame: [] }
  expect(legendPlace().name).toBe('Route 1')
  S.league = { ...S.league, fame: [{ at: 1 }] }
  expect(legendPlace().name).toBe('Route 1')
  S.story = storyOf({ beats: Object.fromEntries(BEATS.map((beat) => [beat.key, { step: beat.trainers.length, won: 1 }])) })
  expect(legendPlace().name).toBe('Seafoam Islands')
  expect(placeLegend({}, true, () => 0, legendPlace())).toBe('articuno')
  S.league = { ...S.league, fame: [] }
  expect(legendPlace().name).toBe('Route 1')
  S.storyBeats = []
  S.story = storyOf({ beats: {} })
  S.trip = null
})

test('with Fast Travel open, who waits ahead says a trip gets you there sooner', () => {
  day('Route 1', null)
  S.showAll = true
  S.errands = {}
  S.tourCount = 0
  expect(errandsAhead({})[0]).toMatch(/ of work$/)
  S.tourCount = ROUTES.length
  S.toured = new Set(ROUTES.keys())
  expect(errandsAhead({})[0]).toMatch(/ of work, or ✈ on a trip$/)
  S.tourCount = 0
  S.toured = new Set()
})
