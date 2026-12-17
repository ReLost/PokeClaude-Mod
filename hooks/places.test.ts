import { test, expect } from '../tests/kit.ts'
import { RIBBONS, trainerStats } from './card.js'
import { dexInfoLines } from './dexinfo.js'
import { bobberStamps, isFishing, rodNow } from './fishing.js'
import { reelIn } from './play/fishing.js'
import { hasScope, isGhostHere, placeFind, placeIndex, placeLegend, placeNamed, placeNow, placesOf, realPlaceIndex, ROUTES } from './routes.js'
import { attackCommand } from './commands.js'
import { catchCommand } from './encounter.js'
import { daySummary } from './journal.js'
import { placeLine } from './ahead.js'
import { diaryLines } from './texts.js'
import { battleButtons } from './play/buttons.js'
import { boxEntries } from './play/panes.js'
import { cardHtml } from './card.js'
import { ballNamed, ballNow, hasKey, hasMasterBall, keyItemsComing, keyItemsHeld } from './keyitems.js'
import { thrownWild } from './wild.js'
import { tripIndex, visitNow, wildPool } from './routes.js'
import { JOHTO_ROUTES } from './routes-johto.js'
import { STONES } from './items.js'
import { metLevel, WILD, wildWith } from './dex.js'
import { moodStamps } from './scenery.js'
import { S } from './state.js'
import { storyOf } from './stories.js'

const NOON = new Date(2026, 10, 2, 12).getTime()
const at = (name: string) => {
  S.cozy = false
  S.nowMs = NOON
  S.route = { index: ROUTES.findIndex((p) => p.name === name), day: '2026-11-02' }
}
// A random() giving the values in turn, then the last one
const rolls = (...values: number[]) => () => (values.length > 1 ? values.shift() : values[0])

test('a legendary mon comes at its place until caught, one in 8 before the first legend, one in 12 after', () => {
  at('Power Plant')
  expect(placeLegend({}, false, () => 0.12)).toBe('zapdos')
  expect(placeLegend({}, false, () => 0.13)).toBeNull()
  // A legendary caught, the odds fall to one in 12
  expect(placeLegend({ articuno: { seen: 1, caught: 1 } }, false, () => 0.12)).toBeNull()
  expect(placeLegend({ articuno: { seen: 1, caught: 1 } }, false, () => 0.08)).toBe('zapdos')
  // Caught, it comes no more
  expect(placeLegend({ zapdos: { seen: 1, caught: 1 } }, false, () => 0)).toBeNull()
  // Mewtwo waits for the Hall of Fame
  at('Cerulean Cave')
  expect(placeLegend({}, false, () => 0)).toBeNull()
  expect(placeLegend({}, true, () => 0)).toBe('mewtwo')
  // A place with none, and Cozy mode, bring none
  at('Route 1')
  expect(placeLegend({}, true, () => 0)).toBeNull()
  at('Power Plant')
  S.cozy = true
  expect(placeLegend({}, true, () => 0)).toBeNull()
  S.cozy = false
  expect(storyOf('zapdos', { place: '⚡ Power Plant', cwd: '/work/mod' })).toBe('Came at ⚡ Power Plant, in mod')
})

test("Pickup finds a place's item one time in three, an evolution stone kept one time in six of those", () => {
  at('Mt. Moon')
  expect(placeFind(rolls(0.3, 0, 0.1))).toBe('Moon Stone')
  expect(placeFind(rolls(0.3, 0, 0.2))).toBeNull()
  expect(placeFind(() => 0.4)).toBeNull()
  at('Celadon City')
  expect(placeFind(rolls(0, 0.99, 0))).toBe('Sun Stone')
  at('Cinnabar Mansion')
  expect(placeFind(rolls(0, 0.99))).toBe('Up-Grade')
  at('Route 1')
  expect(placeFind(() => 0)).toBeNull()
})

test('six places of Johto each keep an evolution stone of their own for Pickup, every stone one of them', () => {
  const stones = JOHTO_ROUTES.filter((place) => place.finds).map((place) => [place.name, place.finds])
  expect(stones).toEqual([['Ilex Forest', ['Leaf Stone']], ['National Park', ['Sun Stone']], ['Burned Tower', ['Fire Stone']], ['Olivine City', ['Thunder Stone']], ['Whirl Islands', ['Water Stone']], ['Mt. Mortar', ['Moon Stone']]])
  expect(stones.map(([, [stone]]) => stone).sort()).toEqual([...STONES].sort())
  const was = S.regionMove
  try {
    S.cozy = false
    S.nowMs = NOON
    S.regionMove = { name: 'johto', from: 'kanto', day: '2026-11-01' }
    S.placeTried = JOHTO_ROUTES.findIndex((place) => place.name === 'Mt. Mortar')
    expect(placeFind(rolls(0.3, 0, 0.1))).toBe('Moon Stone')
    expect(placeFind(rolls(0.3, 0, 0.2))).toBeNull()
  } finally {
    S.regionMove = was
    S.placeTried = null
  }
})

test('the Pokédex tells the places a mon is found at, but not in Cozy mode', () => {
  expect(placesOf('pikachu').map((p) => p.name)).toEqual(['Viridian Forest', 'Power Plant'])
  expect(placesOf('zapdos').map((p) => p.name)).toEqual(['Power Plant'])
  // An evolved form never comes wild, so it's found nowhere
  expect(placesOf('raichu')).toEqual([])
  S.cozy = false
  const lines = dexInfoLines({ pikachu: { seen: 1 } }, 'pikachu', () => null)
  expect(lines).toContain('Found at: 🌲 Viridian Forest, ⚡ Power Plant')
  S.cozy = true
  expect(dexInfoLines({ pikachu: { seen: 1 } }, 'pikachu', () => null).some((l) => l.startsWith('Found at'))).toBe(false)
  S.cozy = false
})

test('every place worked a day at earns the Kanto Tour Ribbon', () => {
  const tour = RIBBONS.find((r) => r.name === 'Kanto Tour')
  expect(tour.earned(trainerStats({ tour: ROUTES.map((_, i) => i).slice(1) }))).toBe(false)
  expect(tour.earned(trainerStats({ tour: [...ROUTES.map((_, i) => i), 3, 'x', 99] }))).toBe(true)
  expect(trainerStats({ tour: 'garbage' }).tour).toBe(0)
})

test('a tool call of a minute at a place to fish casts a line, its bobber on the band, and a bite brings a mon', async () => {
  at('Seafoam Islands')
  S.wild = null
  S.tick = 5000
  S.fishFrom = S.tick - 1199
  expect(isFishing()).toBe(false)
  S.fishFrom = S.tick - 1200
  expect(isFishing()).toBe(true)
  expect(bobberStamps(60, 16, S.tick)).toHaveLength(1)
  at('Route 1')
  expect(isFishing()).toBe(false)
  // Reeled in at Seafoam, a bite brings a Water-type wild mon of the place, hooked
  at('Seafoam Islands')
  const kept: Record<string, unknown> = {}
  const $ = { clock: { now: async () => NOON }, store: { get: async (key: string) => kept[key] ?? {}, set: async (key: string, value: unknown) => void (kept[key] = value) } }
  S.lastFishAt = -Infinity
  // As in a pane the scene fills, so any foe fits
  S.sceneFills = true
  S.buddies = []
  await reelIn($, () => 0)
  expect(S.fishFrom).toBeNull()
  // With no badge, the Old Rod, mostly a Magikarp
  expect(S.wild).toMatchObject({ fished: 'Old Rod', mon: 'magikarp' })
  // Its own roll at a shiny, won as every roll is here, with no Shiny Charm nor research
  expect(S.wild.variant).toBe('shiny')
  expect(kept.fishAt).toBe(NOON)
  // Another session's bite a minute ago keeps this one's line empty
  S.wild = null
  S.fishFrom = S.tick - 1200
  S.lastFishAt = -Infinity
  kept.fishAt = NOON - 60 * 1000
  await reelIn($, () => 0)
  expect(S.wild).toBeNull()
  delete kept.fishAt
  // Three badges bring the Good Rod, hooking the place's own Water types
  S.wild = null
  S.gyms = { boulder: {}, cascade: {}, thunder: {} }
  S.fishFrom = S.tick - 1200
  S.lastFishAt = -Infinity
  await reelIn($, () => 0)
  expect(S.wild).toMatchObject({ fished: 'Good Rod' })
  expect(ROUTES.find((p) => p.name === 'Seafoam Islands').mons).toContain(S.wild.mon)
  S.wild = null
  S.gyms = {}
})

test("a place's mood moves slowly, and a night one draws nothing of its own", () => {
  S.ink = { ...S.ink }
  const snow = moodStamps('snow', 60, 16, 0)
  expect(snow.length).toBeGreaterThan(0)
  expect(moodStamps('snow', 60, 16, 7)).toEqual(snow)
  expect(moodStamps('snow', 60, 16, 8)).not.toEqual(snow)
  expect(moodStamps('embers', 60, 16, 0).length).toBeGreaterThan(0)
  expect(moodStamps('night', 60, 16, 0)).toEqual([])
})

test('/pokemon place tries a place in the session, by its name however typed, the journey as it was', () => {
  at('Route 1')
  expect(placeNamed('pokemon tower')).toEqual({ region: 'kanto', index: ROUTES.findIndex((p) => p.name === 'Pokémon Tower') })
  expect(placeNamed("DIGLETT'S CAVE")).toEqual({ region: 'kanto', index: ROUTES.findIndex((p) => p.name === "Diglett's Cave") })
  expect(placeNamed('nowhere')).toBeNull()
  S.placeTried = placeNamed('seafoam islands').index
  expect(placeNow().name).toBe('Seafoam Islands')
  expect(S.route.index).toBe(0)
  // What the save keeps, the day's tally and the diaries, stays with the journey's own place
  expect(placeIndex()).not.toBe(realPlaceIndex())
  expect(realPlaceIndex()).toBe(0)
  S.placeTried = null
  expect(placeNow().name).toBe('Route 1')
})

test('the rod in hand grows with the badges, Old, Good, then Super, and the Today line of a place to fish names it', () => {
  S.gyms = {}
  expect(rodNow().name).toBe('Old Rod')
  at('Seafoam Islands')
  expect(placeLine({})).toMatch(/^Today: ❄️ Seafoam Islands, 🎣 Old Rod\. /)
  at('Route 1')
  expect(placeLine({})).toMatch(/^Today: 🌿 Route 1\. /)
  S.gyms = { a: {}, b: {}, c: {} }
  expect(rodNow().name).toBe('Good Rod')
  S.gyms = { a: {}, b: {}, c: {}, d: {}, e: {}, f: {} }
  expect(rodNow()).toMatchObject({ name: 'Super Rod', special: ['dratini', 1 / 8] })
  S.gyms = {}
})

test('at the Pokémon Tower its mons come as ghosts until the Rocket Hideout brings the Silph Scope', () => {
  at('Pokémon Tower')
  S.gyms = { a: {}, b: {}, c: {}, d: {} }
  S.story = { beats: {}, jjAt: null, loot: [] }
  expect(hasScope()).toBe(false)
  expect(isGhostHere('gastly')).toBe(true)
  // A mon that isn't the Tower's comes as itself
  expect(isGhostHere('pidgey')).toBe(false)
  S.story = { beats: { hideout: { step: 3, won: 1 } }, jjAt: null, loot: [] }
  expect(isGhostHere('gastly')).toBe(false)
  S.story = { beats: {}, jjAt: null, loot: [] }
  S.gyms = {}
  S.wild = { mon: 'gastly', ghost: true, phase: 'battle' }
  expect(attackCommand('').text).toMatch(/^Nothing touches the Ghost\./)
  S.wild = null
  at('Route 1')
  expect(isGhostHere('gastly')).toBe(false)
})

test('a sleeping foe gets a Poké Flute button while the bag holds one', () => {
  const elements = { Client: (p) => p, Text: (p) => p }
  S.cozy = false
  S.showAll = true
  S.wild = { mon: 'snorlax', phase: 'battle', asleep: true }
  S.bagRead = { version: 0, bag: { 'Poké Flute': 1 } }
  const keys = () => battleButtons(elements)[0].props.buttons.map((b) => b.key)
  expect(keys()).toEqual(['play-flute', 'catch', 'attack'])
  S.bagRead = { version: 0, bag: {} }
  expect(keys()).toEqual(['catch', 'attack'])
  // Nothing touches a ghost, so it has no buttons
  S.wild = { mon: 'gastly', phase: 'battle', ghost: true }
  expect(battleButtons(elements)).toEqual([])
  S.wild = null
  S.showAll = false
})

test("the day's summary tells the place it was worked at the most, and a mon's diary its favorite", () => {
  const summary = daySummary({ day: '2026-11-02', turns: 12, places: { 3: 10, 0: 2 }, levels: {} }, (n) => n)
  expect(summary.text).toBe('Day at 🌲 Viridian Forest: 12 turns')
  expect(daySummary({ day: '2026-11-02', turns: 12, levels: {} }, (n) => n).text).toBe('Day: 12 turns')
  S.cozy = false
  S.stats = { abra: { xp: 1000, met: 0, together: { ms: 9000, turns: 3, days: 1, day: '2026-11-02', places: { 0: 3000, 19: 6000 } } } }
  expect(diaryLines('abra', {})).toContain('Favorite place: ❄️ Seafoam Islands')
  S.cozy = true
  expect(diaryLines('abra', {}).some((l) => l.startsWith('Favorite place'))).toBe(false)
  S.cozy = false
})

test('the box shows the mons of one type, and the card shows Kanto', () => {
  S.boxOrder = 'level'
  S.boxFilter = 'all'
  S.boxType = 'Water'
  const stats = { squirtle: { xp: 1000 }, pidgey: { xp: 2000 }, psyduck: { xp: 3000 } }
  expect(boxEntries(stats, {}, {}).map((m) => m.key)).toEqual(['psyduck', 'squirtle'])
  S.boxType = null
  expect(boxEntries(stats, {}, {})).toHaveLength(3)
  const html = cardHtml({ tour: [0, 1, 2], dex: { zapdos: { seen: 1, caught: 1 } } }, NOON)
  expect(html).toContain('Kanto · 3 / 25 places · 1 / 4 legends')
  expect(html).toContain('<span class="on" title="Zapdos, at Power Plant">⚡ Zapdos</span>')
})

test('key items come with progress: balls by badges, Flash, the Itemfinder, and the Super Repel by species, the Bicycle by streak', () => {
  S.cozy = false
  S.gyms = {}
  S.caughtCount = 0
  S.streakBest = 0
  S.league = { ...S.league, fame: [] }
  S.masterBallsUsed = 0
  expect(ballNow().name).toBe('Poké Ball')
  expect(keyItemsHeld()).toEqual([])
  expect(keyItemsComing()[0]).toBe('Great Ball with the second badge')
  S.gyms = { a: {}, b: {} }
  expect(ballNow()).toMatchObject({ name: 'Great Ball', boost: 1.5 })
  S.gyms = { a: {}, b: {}, c: {}, d: {}, e: {} }
  S.caughtCount = 30
  S.streakBest = 15
  expect(keyItemsHeld().map((k) => k.name)).toEqual(['Ultra Ball', 'HM Surf', 'HM Flash', 'Itemfinder', 'Safari Pass', 'Bicycle'])
  expect(hasKey('repel')).toBe(false)
  // Cozy mode sets them aside, but for the balls
  S.cozy = true
  expect(hasKey('surf')).toBe(false)
  expect(ballNow().name).toBe('Ultra Ball')
  S.cozy = false
  // The Master Ball comes with the Hall of Fame, and goes once thrown
  S.league = { ...S.league, fame: [{ at: 1 }] }
  expect(hasMasterBall()).toBe(true)
  S.masterBallsUsed = 1
  expect(hasMasterBall()).toBe(false)
  S.gyms = {}
  S.caughtCount = 0
  S.streakBest = 0
  S.league = { ...S.league, fame: [] }
  S.masterBallsUsed = 0
})

test('a better ball holds a mon better, Surf and Flash bring more of a place, and the Safari Pass its rarest', () => {
  const wild = { tier: 'rare', hp: 5, maxHp: 10, throws: 0, seed: 1 }
  const tries = (boost) => Array.from({ length: 400 }, (_, seed) => thrownWild({ ...wild, seed }, 0, 0, boost).throw.caught).filter(Boolean).length
  expect(tries(2)).toBeGreaterThan(tries(1))
  expect(tries(Infinity)).toBe(400)
  at('Seafoam Islands')
  S.gyms = {}
  expect(wildPool(() => 0.7)).toEqual(wildWith(WILD, undefined))
  S.gyms = { a: {}, b: {}, c: {}, d: {}, e: {} }
  expect(wildPool(() => 0.7)).not.toEqual(wildWith(WILD, undefined))
  at('Safari Zone')
  S.gyms = {}
  expect(wildPool(() => 0)).not.toContain('scyther')
  expect(placeLine({})).toMatch(/ The Safari Pass brings more\.$/)
  S.gyms = { a: {}, b: {}, c: {}, d: {}, e: {} }
  expect(wildPool(() => 0)).toContain('scyther')
  expect(placeLine({})).not.toMatch(/Safari Pass/)
  S.gyms = {}
})

test('a sure ball, as the Master Ball is, holds a mon even at full HP, where any other breaks free', () => {
  const full = { tier: 'legendary', hp: 10, maxHp: 10, throws: 0, seed: 7 }
  expect(thrownWild(full, 0, 0, Infinity).throw).toMatchObject({ caught: true, shakes: 3 })
  expect(thrownWild(full, 0, 0, 2).throw.caught).toBe(false)
})

test('the ball thrown is the ball held, and the throw is drawn in its colors', () => {
  S.cozy = false
  S.attack = null
  S.mon = 'pikachu'
  const foe = (mon) => ({ mon, variant: 'default', tier: 'common', phase: 'battle', hp: 5, maxHp: 10, throws: 0, seed: 1 })
  S.gyms = { a: {}, b: {}, c: {}, d: {}, e: {} }
  S.wild = foe('pidgey')
  expect(catchCommand().text).toBe('You threw an Ultra Ball!')
  expect(ballNamed(S.wild.ball)).toMatchObject({ name: 'Ultra Ball', top: 0x303038 })
  S.league = { ...S.league, fame: [{ at: 1, team: [] }] }
  S.masterBallsUsed = 0
  // Your own Mewtwo come back keeps the Master Ball
  S.wild = { ...foe('mewtwo'), runaway: true }
  expect(catchCommand().text).toBe('You threw an Ultra Ball!')
  S.wild = foe('mewtwo')
  expect(catchCommand().text).toBe('You threw the Master Ball!')
  expect(S.wild.ball).toBe('Master Ball')
  S.gyms = {}
  S.wild = foe('pidgey')
  expect(catchCommand().text).toBe('You threw a Poké Ball!')
  expect(ballNamed(S.wild.ball).name).toBe('Poké Ball')
  S.wild = null
  S.masterBallsUsed = 0
  S.league = { ...S.league, fame: [] }
})

test('a wild mon is met at your Trainer level and 5, up to 3 more, never under its own first level, and under the level it evolves at', () => {
  expect(metLevel('pidgey', 10, () => 0)).toBe(15)
  expect(metLevel('pidgey', 10, () => 0.99)).toBe(17)
  expect(metLevel('magikarp', 10, () => 0.99)).toBe(18)
  expect(metLevel('pidgey', 1, () => 0)).toBe(6)
  // Caterpie stays one, Metapod too, and Pidgeotto comes at no less than its own level
  expect(metLevel('caterpie', 10, () => 0.99)).toBe(6)
  expect(metLevel('metapod', 10, () => 0.99)).toBe(9)
  expect(metLevel('pidgeotto', 1, () => 0)).toBe(18)
})

test("a day's trip brings its place's wild mons and fishing, the journey, its legend, and the story staying where they are", () => {
  at('Route 1')
  const seafoam = ROUTES.findIndex((p) => p.name === 'Seafoam Islands')
  S.trip = { index: seafoam, day: '2026-11-02' }
  expect(tripIndex()).toBe(seafoam)
  expect(visitNow().name).toBe('Seafoam Islands')
  expect(placeNow().name).toBe('Route 1')
  expect(realPlaceIndex()).toBe(0)
  expect(wildPool(rolls(0)).every((key) => ROUTES[seafoam].mons.includes(key))).toBe(true)
  expect(placeLine({})).toMatch(/^✈ On a trip to .+ Seafoam Islands/)
  // Its legend stays with the journey, so a trip can't farm it
  S.trip = { index: ROUTES.findIndex((p) => p.name === 'Power Plant'), day: '2026-11-02' }
  expect(placeLegend({}, false, rolls(0))).toBe(null)
  // Back, or the next day, the journey's place again
  S.trip = { ...S.trip, back: true }
  expect(visitNow().name).toBe('Route 1')
  S.trip = { index: seafoam, day: '2026-11-01' }
  expect(tripIndex()).toBe(null)
  S.trip = null
})

test("a trip to the Pokémon Tower brings its mons as ghosts until the Silph Scope, and a trip away from it none", () => {
  const tower = ROUTES.findIndex((p) => p.name === 'Pokémon Tower')
  const ghostly = ROUTES[tower].mons.find((key) => WILD.includes(key))
  at('Route 1')
  S.gyms = {}
  S.trip = { index: tower, day: '2026-11-02' }
  expect(isGhostHere(ghostly)).toBe(true)
  at('Pokémon Tower')
  S.trip = { index: 0, day: '2026-11-02' }
  expect(isGhostHere(ghostly)).toBe(false)
  S.trip = null
})
