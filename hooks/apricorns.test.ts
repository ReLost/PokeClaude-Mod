import { test, expect } from '../tests/kit.ts'
import { ANSWERED, quickTools, run } from '../tests/helpers.ts'
import { mount, startedWith } from '../tests/desktop.ts'
import { apricornDay, apricornsOf, ballsMade, forgedBall, heldApricorns, kurtBallFor, nextColor, orchardDay, suitedColor, TREE_WATER, treeAt, treeStage } from './apricorns.js'
import { KURT_DAYS, studyDay } from './celebi.js'
import { dayKey } from './dates.js'
import { dayNumber } from './mystery.js'
import { gardenRoom } from './garden-art.js'
import { catchCommand } from './encounter.js'
import { shownBagOf } from './items.js'
import { ballNamed } from './keyitems.js'
import { xpAt } from './levels.js'
import { GRANDDAUGHTER_LINES, PROUD_LINES, SLOWPOKE_LINES, STUDY_LINES } from './play/apricorns.js'
import { JOHTO_ROUTES } from './routes-johto.js'
import { S } from './state.js'

// Apricorns picked from the trees of Johto, Kurt making a ball a day of them, and his balls
// thrown at the wild mons they suit

const DAY = 24 * 60 * 60 * 1000
const NOON = new Date(2026, 10, 2, 12).getTime()
const today = dayKey(NOON)
const yesterday = dayKey(NOON - DAY)
const FULL = { value: 100, at: NOON }
const AZALEA = JOHTO_ROUTES.findIndex((place) => place.name === 'Azalea Town')
const CHAMPION = { next: 0, run: [], fame: [{ at: NOON - 2 * DAY, team: ['pikachu'] }] }
// A Champion in Johto at Azalea Town today, every place before it toured
const atAzalea = (extra: Record<string, any> = {}): Record<string, any> => ({
  mon: 'pikachu', wander: false, trainerLevel: 10, showAll: true, mode: 'free', league: structuredClone(CHAMPION), route: { index: 3, day: yesterday }, tour: [0, 1, 2, 3],
  stats: { pikachu: { xp: xpAt(60), caught: true, food: FULL, happiness: FULL } },
  johto: { departed: yesterday }, region: { name: 'johto', day: today, from: 'kanto' },
  johtoRoute: { index: AZALEA, day: today }, johtoTour: Array.from({ length: AZALEA + 1 }, (_, i) => i),
  ...extra,
})
const balls = (named: Record<string, number>) => apricornsOf({ balls: named }).balls
const wildOf = (extra: Record<string, any> = {}) => ({ mon: 'pidgey', fished: false, level: 20, foeLevel: 20, shown: 'pikachu', fullMoon: false, ...extra })

test("the ball of Kurt's that holds the wild mon best beats the badges' ball, the Friend Ball thrown at a friendship evolver otherwise", () => {
  const all = balls({ 'Level Ball': 1, 'Lure Ball': 1, 'Moon Ball': 1, 'Friend Ball': 1, 'Love Ball': 1, 'Heavy Ball': 1, 'Fast Ball': 1 })
  expect(kurtBallFor(all, wildOf({ fished: true, mon: 'magikarp' }), 1)?.ball.name).toBe('Lure Ball')
  expect(kurtBallFor(all, wildOf({ level: 40, foeLevel: 10 }), 1)).toMatchObject({ ball: { name: 'Level Ball' }, boost: 3 })
  expect(kurtBallFor(all, wildOf({ level: 30, foeLevel: 20 }), 1)).toMatchObject({ ball: { name: 'Level Ball' }, boost: 2 })
  // A ball made for the mon wins a tie with the Level Ball
  expect(kurtBallFor(all, wildOf({ level: 40, foeLevel: 10, fished: true, mon: 'magikarp' }), 1)?.ball.name).toBe('Lure Ball')
  expect(kurtBallFor(all, wildOf({ level: 40, foeLevel: 10, mon: 'onix' }), 1)?.ball.name).toBe('Heavy Ball')
  expect(kurtBallFor(all, wildOf({ mon: 'clefairy' }), 1)?.boost).toBe(4)
  expect(kurtBallFor(all, wildOf({ mon: 'clefairy', fullMoon: true }), 1)).toMatchObject({ boost: 6 })
  expect(kurtBallFor(all, wildOf({ mon: 'pidgeotto', shown: 'pidgey' }), 1)?.ball.name).toBe('Love Ball')
  expect(kurtBallFor(all, wildOf({ mon: 'onix' }), 1)?.ball.name).toBe('Heavy Ball')
  expect(kurtBallFor(all, wildOf({ mon: 'suicune' }), 1)?.boost).toBe(4)
  // A form counts as its kind, Ho-Oh as heavy as Lugia
  expect(kurtBallFor(all, wildOf({ mon: 'pikachu_female', shown: 'onix' }), 1)?.ball.name).toBe('Fast Ball')
  expect(kurtBallFor(all, wildOf({ mon: 'hooh' }), 1)?.ball.name).toBe('Heavy Ball')
  expect(kurtBallFor(all, wildOf({ mon: 'wigglytuff' }), 1)?.ball.name).toBe('Moon Ball')
  // None fits better than an Ultra Ball: the Friend Ball for a mon that evolves by friendship
  expect(kurtBallFor(all, wildOf({ mon: 'golbat' }), 2)).toMatchObject({ ball: { name: 'Friend Ball' }, boost: 2 })
  expect(kurtBallFor(all, wildOf({ mon: 'rattata' }), 2)).toBe(null)
  expect(kurtBallFor({}, wildOf({ fished: true }), 1)).toBe(null)
})

test("Apricorns as saved: sound, a later version's colors, balls, places and fields kept, Kurt's next color picked by hand while held, else the one held most", () => {
  const saved = apricornsOf({ later: 1, box: { White: 2, Purple: 3, Red: -1, Blue: 1.5 }, balls: { 'Lure Ball': 1, 'Dream Ball': 2 }, picked: { 'Azalea Town': today, Nowhere: today, Bad: 3 }, kurt: { next: 'Gold', making: { ball: 'Dream Ball', day: today } } })
  expect(saved).toEqual({ later: 1, met: null, box: { White: 2, Purple: 3 }, balls: { 'Lure Ball': 1, 'Dream Ball': 2 }, made: {}, picked: { 'Azalea Town': today, Nowhere: today }, kurt: { next: null, making: { ball: 'Dream Ball', day: today } }, garden: [] })
  // Only those this version knows are shown, made, or picked from
  expect(shownBagOf({}, null, null, saved)).toEqual({ 'White Apricorn': 2, 'Lure Ball': 1 })
  expect(nextColor(apricornsOf({ box: { Purple: 9, Red: 1 } }))).toBe('Red')
  expect(ballsMade(apricornsOf({ made: { 'Moon Ball': 2, 'Dream Ball': 1, 'Lure Ball': 1 } }))).toBe(2)
  expect(treeAt('toString')).toBe(null)
  expect(apricornsOf(null)).toEqual({ met: null, box: {}, balls: {}, made: {}, picked: {}, kurt: { next: null, making: null }, garden: [] })
  expect(nextColor(apricornsOf({ box: { Red: 1, White: 3, Blue: 3 } }))).toBe('Blue')
  expect(nextColor(apricornsOf({ box: { Red: 1, White: 3 }, kurt: { next: 'Red' } }))).toBe('Red')
  expect(nextColor(apricornsOf({ box: { White: 3 }, kurt: { next: 'Red' } }))).toBe('White')
  expect(nextColor(apricornsOf({}))).toBe(null)
  expect(treeAt('Azalea Town')).toBe('White')
  expect(treeAt('Union Cave')).toBe(null)
})

test("the first turn at Azalea Town brings Kurt's box, the tree there picked once a day, and Kurt making a ball of what was picked, given the next day", { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock, toasts } = await startedWith($, on, atAzalea(), {}, { now: NOON })
  await $.turn.complete(ANSWERED)
  expect(saved.apricorns.met).toBe(today)
  expect(saved.apricorns.picked).toEqual({ 'Azalea Town': today })
  expect(saved.apricorns.kurt.making).toEqual({ ball: 'Fast Ball', day: today })
  const picked = (saved.apricorns.box.White ?? 0) + 1
  expect([1, 2]).toContain(picked)
  expect(toasts.some((line) => line.startsWith('🍑 Kurt in Azalea Town gives you a box for Apricorns'))).toBe(true)
  expect(saved.journal.map((e) => e.text)).toContain('🍑 Pikachu picks ' + picked + ' × White Apricorn at Azalea Town')
  // Another turn the same day picks nothing more
  await clock.advance(30000)
  await $.turn.complete(ANSWERED)
  expect((saved.apricorns.box.White ?? 0) + 1).toBe(picked)
})

test("the day after, Kurt's ball is yours, the tree picked again, and his next ball started", { timeoutMs: 60000 }, async ($, on) => {
  const apricorns = { met: yesterday, box: { Red: 1, White: 3 }, picked: { 'Azalea Town': yesterday }, kurt: { making: { ball: 'Fast Ball', day: yesterday } } }
  const { saved } = await startedWith($, on, atAzalea({ apricorns }), {}, { now: NOON })
  await $.turn.complete(ANSWERED)
  expect(saved.apricorns.balls).toEqual({ 'Fast Ball': 1 })
  expect(saved.apricorns.made).toEqual({ 'Fast Ball': 1 })
  expect(saved.apricorns.picked).toEqual({ 'Azalea Town': today })
  expect(saved.journal.map((e) => e.text)).toContain('⚾ Kurt has a Fast Ball ready for you')
  expect(shownBagOf({}, null, null, saved.apricorns)['Fast Ball']).toBe(1)
  // His next started at once, the ball the mons ahead want most though White is held most
  expect(saved.apricorns.kurt.making).toEqual({ ball: 'Level Ball', day: today })
})

test("Kurt's auto pick makes the ball the wild mons ahead want most, less those held, the color held most when every want is met", () => {
  const want = (mon: string, extra: Record<string, unknown> = {}) => wildOf({ mon, level: 40, foeLevel: 15, ...extra })
  const wants = [want('rattata'), want('zubat'), want('magikarp', { fished: true }), want('slowpoke', { fished: true }), want('onix'), want('clefairy')]
  const record = apricornsOf({ box: { Red: 2, Blue: 2, Black: 1, Yellow: 1, White: 5 } })
  expect(suitedColor(record, { wants, badgeBoost: 1 })).toEqual({ color: 'Red', n: 2 })
  expect(suitedColor({ ...record, balls: { 'Level Ball': 2 } }, { wants, badgeBoost: 1 })).toEqual({ color: 'Blue', n: 2 })
  const met = { ...record, balls: { 'Level Ball': 2, 'Lure Ball': 2, 'Heavy Ball': 1, 'Moon Ball': 1 } }
  expect(suitedColor(met, { wants, badgeBoost: 1 })).toBe(null)
  expect(nextColor(met, { wants, badgeBoost: 1 })).toBe('White')
  // One picked by hand still comes first, and with no mons ahead it is the color held most
  expect(nextColor({ ...record, kurt: { ...record.kurt, next: 'Black' } }, { wants, badgeBoost: 1 })).toBe('Black')
  expect(nextColor(record, { wants: [], badgeBoost: 1 })).toBe('White')
  // A want the badges' ball holds as well wants none of Kurt's, but a friendship evolver the Friend Ball
  expect(suitedColor(record, { wants: [want('rattata', { level: 20, foeLevel: 15 })], badgeBoost: 2 })).toBe(null)
  expect(suitedColor({ ...record, box: { ...record.box, Green: 1 } }, { wants: [want('eevee', { level: 20, foeLevel: 15 })], badgeBoost: 2 })).toEqual({ color: 'Green', n: 1 })
  // The ball Kurt is making counts as held
  const making = { ...record, kurt: { next: null, making: { ball: 'Level Ball', day: today } } }
  expect(suitedColor(making, { wants, badgeBoost: 1 })).toEqual({ color: 'Blue', n: 2 })
  expect(forgedBall({ ...making, balls: { 'Level Ball': 1 } }, false, { wants, badgeBoost: 1 })?.ball).toBe('Lure Ball')
})

test('/pokemon kurt tells his work and picks the color of his next ball, auto going back to his own pick', { timeoutMs: 60000 }, async ($, on) => {
  const { saved } = await startedWith($, on, atAzalea({ apricorns: { met: yesterday, box: { Red: 1, White: 3 }, picked: { 'Azalea Town': today } } }), {}, { now: NOON })
  // The mons ahead want Level Balls most, though White is held most
  expect(await run($, 'kurt')).toMatch(/Next: a Level Ball, from a Red Apricorn · for \d+ more kinds ahead not yet yours/)
  expect(await run($, 'kurt red')).toContain('Next: a Level Ball, from a Red Apricorn')
  expect(saved.apricorns.kurt.next).toBe('Red')
  expect(await run($, 'kurt lure')).toContain('You have no Blue Apricorn yet: Kurt picks the color himself till you do.')
  expect(saved.apricorns.kurt.next).toBe('Blue')
  await run($, 'kurt red apricorn')
  expect(saved.apricorns.kurt.next).toBe('Red')
  expect(await run($, 'kurt purple')).toContain('Pick a color, or a ball')
  await run($, 'kurt auto')
  expect(saved.apricorns.kurt.next).toBe(null)
})

test('Apricorns wait for a visit to Azalea Town', { timeoutMs: 60000 }, async ($, on) => {
  const { saved } = await startedWith($, on, atAzalea({ johtoRoute: { index: AZALEA - 1, day: today }, johtoTour: Array.from({ length: AZALEA }, (_, i) => i) }), {}, { now: NOON })
  await $.turn.complete(ANSWERED)
  expect(saved.apricorns).toBeUndefined()
  expect(await run($, 'kurt')).toContain('once you have been there')
})

test('Apricorns are set aside in Cozy mode', { timeoutMs: 60000 }, async ($, on) => {
  const { saved } = await startedWith($, on, atAzalea({ mode: 'cozy' }), {}, { now: NOON })
  await $.turn.complete(ANSWERED)
  expect(saved.apricorns).toBeUndefined()
})

test("a turn's end at Johto's trees: the box given once, a tree picked once a day, Kurt's ball of a day before given and his next started", () => {
  const two = () => 0
  const fresh = apricornsOf(null)
  const first = apricornDay(fresh, { trees: ['Azalea Town'], day: today, random: two })!
  expect(first.told).toEqual([{ met: true }, { place: 'Azalea Town', color: 'White', n: 2 }])
  expect(first.record).toMatchObject({ met: today, box: { White: 1 }, picked: { 'Azalea Town': today }, kurt: { making: { ball: 'Fast Ball', day: today } } })
  expect(apricornDay(apricornsOf(first.record), { trees: ['Azalea Town'], day: today, random: two })).toBe(null)
  const next = apricornDay(apricornsOf(first.record), { trees: [], day: dayKey(NOON + DAY), random: two })!
  expect(next.told).toEqual([{ ball: 'Fast Ball' }])
  expect(next.record).toMatchObject({ box: {}, balls: { 'Fast Ball': 1 }, made: { 'Fast Ball': 1 }, kurt: { making: { ball: 'Fast Ball', day: dayKey(NOON + DAY) } } })
  expect(apricornDay(apricornsOf({ met: today }), { trees: [], day: today, random: two })).toBe(null)
})

test("the garden's Apricorn trees: one planted of a color held five times, growing with the waterings to bear an Apricorn a day, the next planted once the last bears, three at most", () => {
  const record = apricornsOf({ met: today, box: { Red: 5, Blue: 6, White: 4 } })
  const planted = orchardDay(record, { day: today, water: 0 })!
  expect(planted.told).toEqual([{ planted: 'Blue' }])
  expect(planted.record.box).toEqual({ Red: 5, Blue: 5, White: 4 })
  expect(planted.record.garden).toEqual([{ color: 'Blue', water: 0, picked: null }])
  // No other while it grows, and nothing done with no water
  expect(orchardDay(planted.record, { day: today, water: 0 })).toBe(null)
  const grown = orchardDay(planted.record, { day: today, water: TREE_WATER / 2 })!
  expect(grown.told).toEqual([])
  expect(treeStage(grown.record.garden[0])).toBe(2)
  // Bearing, then the next planted of the color held most that has no tree
  const bearing = orchardDay(grown.record, { day: today, water: TREE_WATER })!
  expect(bearing.told).toEqual([{ ripe: 'Blue' }, { planted: 'Red' }])
  expect(bearing.record.garden.map((tree) => tree.color)).toEqual(['Blue', 'Red'])
  // An Apricorn a day from it
  const picked = orchardDay(bearing.record, { day: today, water: 0 })!
  expect(picked.told).toEqual([{ fruit: ['Blue'] }])
  expect(picked.record.box.Blue).toBe(6)
  expect(orchardDay(picked.record, { day: today, water: 0 })).toBe(null)
  expect(orchardDay(picked.record, { day: dayKey(NOON + DAY), water: 0 })!.told).toEqual([{ fruit: ['Blue'] }])
  // Nor again with the clock set back a day
  expect(orchardDay(picked.record, { day: dayKey(NOON - DAY), water: 0 })).toBe(null)
  // While a day far ahead, as a clock set wrong once leaves, is passed, the tree bearing again
  expect(orchardDay(picked.record, { day: dayKey(NOON - 300 * DAY), water: 0 })!.told).toEqual([{ fruit: ['Blue'] }])
  // Its stages as a plot's: a sapling under three tenths of its water, young under seven, then in flower
  expect([0, 0.29, 0.3, 0.69, 0.7, 1].map((share) => treeStage({ water: share * TREE_WATER }))).toEqual([1, 1, 2, 2, 3, 4])
  // Three at most
  const full = apricornsOf({ box: { Pink: 9 }, garden: ['Red', 'Blue', 'Green'].map((color) => ({ color, water: TREE_WATER, picked: today })) })
  expect(orchardDay(full, { day: today, water: 10 })).toBe(null)
  // A later version's color left as it is
  expect(orchardDay(apricornsOf({ garden: [{ color: 'Gold', water: 5 }] }), { day: today, water: 100 })).toBe(null)
  // As saved: sound, a color twice kept once, a later version's color kept
  expect(apricornsOf({ garden: [{ color: 'Red', water: -3 }, { color: 'Red', water: 9 }, { color: 'Gold' }, 'x'] }).garden).toEqual([{ color: 'Red', water: 0, picked: null }, { color: 'Gold', water: 0, picked: null }])
})

test("the garden's picture shows its Apricorn trees over the fence, a Green one's fruit lighter, snow on them in winter", () => {
  const scene = { sky: 'day', season: 'summer', dry: false, glass: false, scarecrow: false, plots: [{ berry: null, water: 0 }, { berry: null, water: 0 }] }
  const bare = gardenRoom(scene).back
  const green = gardenRoom({ ...scene, trees: [{ color: 'Green', stage: 4 }] }).back
  expect(green).not.toBe(bare)
  expect(green).toContain('#b8dc40')
  expect(gardenRoom({ ...scene, trees: [{ color: 'Green', stage: 1 }] }).back).not.toContain('#b8dc40')
  expect(gardenRoom({ ...scene, season: 'winter', trees: [{ color: 'Green', stage: 4 }] }).back).not.toBe(gardenRoom({ ...scene, season: 'winter' }).back)
})

test("a turn's end grows the garden's Apricorn trees with the work's waterings, told in the Journal and shown in the garden", { timeoutMs: 60000 }, async ($, on) => {
  const apricorns = { met: yesterday, box: { White: 6 }, picked: { 'Azalea Town': today }, garden: [{ color: 'Red', water: TREE_WATER - 1, picked: null }] }
  quickTools(on)
  const { saved } = await startedWith($, on, atAzalea({ apricorns }), {}, { now: NOON })
  // Waterings fewer than a batch wait for more
  await $.tool.call({ tool: 'Bash', command: 'ls' })
  await $.turn.complete(ANSWERED)
  expect(saved.apricorns.garden[0].water).toBe(TREE_WATER - 1)
  for (let i = 0; i < 100; i++) await $.tool.call({ tool: 'Bash', command: 'ls' })
  await $.turn.complete(ANSWERED)
  expect(saved.apricorns.garden.map((tree) => [tree.color, tree.water])).toEqual([['Red', TREE_WATER], ['White', 0]])
  const lines = saved.journal.map((e) => e.text)
  expect(lines).toContain('🌳 The Red Apricorn tree in your garden bears fruit: an Apricorn a day from now on.')
  expect(lines).toContain('🌱 Pikachu plants a White Apricorn in your garden: your work grows it into a tree.')
  expect(await run($, 'garden')).toContain('🌳 Red Apricorn tree: bearing fruit')
})

test("the garden trees' waterings short of a batch go in as the session ends", { timeoutMs: 60000 }, async ($, on) => {
  const apricorns = { met: yesterday, box: {}, picked: { 'Azalea Town': today }, garden: [{ color: 'Red', water: 0, picked: null }] }
  on('session.end', () => ({ sessionId: 's' }))
  quickTools(on)
  const { saved } = await startedWith($, on, atAzalea({ apricorns }), {}, { now: NOON })
  for (let i = 0; i < 3; i++) await $.tool.call({ tool: 'Bash', command: 'ls' })
  await $.turn.complete(ANSWERED)
  expect(saved.apricorns.garden[0].water).toBe(0)
  await $.session.end({ reason: 'other' })
  expect(saved.apricorns.garden[0].water).toBeGreaterThan(0)
})

// The scene as a throw reads it: Cozy mode off, no attack under way, no buddy, a day without a
// full moon, and no badges, so the Poké Ball's hold is the one to beat
const THROW_SCENE = { cozy: false, attack: null, mon: 'pikachu', buddies: [], gyms: {}, nowMs: NOON, kurtThrown: [] }
const foe = (mon, hp = 5) => ({ mon, variant: 'default', tier: 'common', phase: 'battle', hp, maxHp: 10, throws: 0, seed: 1, level: 20 })
test("a ball of Kurt's is thrown by itself at a kind a catch makes new, never at one in your Box, at one at full HP, or in Cozy mode, the one suiting it best at one with no HP left too, as auto catch throws, and goes from those held at once", () => {
  Object.assign(S, THROW_SCENE, { stats: { pikachu: { xp: xpAt(20) } }, apricorns: apricornsOf({ balls: { 'Heavy Ball': 1, 'Friend Ball': 1 } }) })
  S.wild = foe('onix', 10)
  expect(catchCommand().text).toBe('You threw a Poké Ball!')
  S.wild = foe('onix')
  expect(catchCommand().text).toBe('You threw a Heavy Ball!')
  expect(S.apricorns.balls).toEqual({ 'Friend Ball': 1 })
  expect(S.kurtThrown).toEqual(['Heavy Ball'])
  expect(ballNamed('Heavy Ball').name).toBe('Heavy Ball')
  S.wild = foe('pikachu')
  expect(catchCommand().text).toBe('You threw a Poké Ball!')
  S.cozy = true
  S.wild = foe('golbat')
  expect(catchCommand().text).toBe('You threw a Poké Ball!')
  S.cozy = false
  // A mon with no HP left is held by any ball, and the one suiting it best goes all the same, the
  // Friend Ball at a kind evolving by friendship, none at a kind none suits
  S.apricorns = apricornsOf({ balls: { 'Heavy Ball': 1, 'Friend Ball': 1 } })
  S.wild = foe('onix', 0)
  expect(catchCommand().text).toBe('You threw a Heavy Ball!')
  S.wild = foe('golbat', 0)
  expect(catchCommand().text).toBe('You threw a Friend Ball!')
  expect(S.apricorns.balls).toEqual({})
  S.apricorns = apricornsOf({ balls: { 'Heavy Ball': 1 } })
  S.wild = foe('rattata', 0)
  expect(catchCommand().text).toBe('You threw a Poké Ball!')
  // From 1.4.8 at a kind of your Box too while its ball may rise to his: a plain ball, never joined
  // to the party nor on show; not at one in a prized ball or kept for good, nor at one in the party
  S.partyPicks = []
  S.stats.onix = { xp: xpAt(10), caught: true, ball: 'Great Ball' }
  S.wild = foe('onix', 0)
  expect(catchCommand().text).toBe('You threw a Heavy Ball!')
  // Only a ball made for the mon: the general Level Ball kept for kinds new to your Box
  S.apricorns = apricornsOf({ balls: { 'Level Ball': 1 } })
  S.stats.rattata = { xp: xpAt(5), caught: true, ball: 'Poké Ball' }
  S.wild = { ...foe('rattata', 0), level: 5 }
  expect(catchCommand().text).toBe('You threw a Poké Ball!')
  delete S.stats.rattata
  S.wild = { ...foe('rattata', 0), level: 5 }
  expect(catchCommand().text).toBe('You threw a Level Ball!')
  for (const record of [{ ball: 'Moon Ball' }, { ball: 'Poké Ball', ballKept: true }]) {
    S.apricorns = apricornsOf({ balls: { 'Heavy Ball': 1 } })
    S.stats.onix = { xp: xpAt(10), caught: true, ...record }
    S.wild = foe('onix', 0)
    expect(catchCommand().text).toBe('You threw a Poké Ball!')
  }
  S.apricorns = apricornsOf({ balls: { 'Heavy Ball': 1 } })
  S.stats.onix = { xp: xpAt(10), caught: true, ball: 'Poké Ball' }
  S.partyPicks = ['onix']
  S.wild = foe('onix', 0)
  expect(catchCommand().text).toBe('You threw a Poké Ball!')
  S.partyPicks = []
  S.mon = 'onix'
  S.wild = foe('onix', 0)
  expect(catchCommand().text).toBe('You threw a Poké Ball!')
  Object.assign(S, THROW_SCENE, { wild: null, stats: {}, apricorns: apricornsOf(null), partyPicks: null })
})

test('the balls held in this session are those saved less the ones thrown and not yet spent from the save', () => {
  S.kurtThrown = ['Lure Ball', 'Heavy Ball']
  expect(heldApricorns({ balls: { 'Lure Ball': 2, 'Moon Ball': 1 } }).balls).toEqual({ 'Lure Ball': 1, 'Moon Ball': 1 })
  S.kurtThrown = []
})

test("the Bag tab shows Kurt's workshop once he gave the box, folded till opened, its radio buttons picking his next ball", { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, atAzalea({ apricorns: { met: yesterday, box: { Red: 1, White: 3 }, picked: { 'Azalea Town': today } } }), {}, { now: NOON })
  const bag = await mount($, 'bag', 'Bag')
  // Folded till its title is pressed
  expect(JSON.stringify(await bag.drawn())).not.toContain('bag-kurt-auto')
  await bag.press({ key: 'tab-fold-bag-workshop', in: 'tab-fold-bag-workshop' })
  await clock.advance(100)
  const drawn = JSON.stringify(await bag.drawn())
  expect(drawn).toContain("🔨 KURT'S WORKSHOP")
  expect(drawn).toContain('"key":"bag-kurt-auto","label":"● Auto: what suits the mons ahead"')
  await bag.press({ key: 'bag-kurt-red', in: 'bag-kurt' })
  await clock.advance(100)
  expect(saved.apricorns.kurt.next).toBe('Red')
  expect(JSON.stringify(await bag.drawn())).toContain('"key":"bag-kurt-red","label":"● Level Ball"')
})

test("a ball Kurt started on a day the clock, set back since, has as tomorrow is still being made, as the Bag tab's workshop says", { timeoutMs: 60000 }, async ($, on) => {
  const making = { met: yesterday, box: {}, picked: { 'Azalea Town': today }, kurt: { making: { ball: 'Lure Ball', day: dayKey(NOON + DAY) } } }
  const { saved, clock } = await startedWith($, on, atAzalea({ apricorns: making }), {}, { now: NOON })
  await $.turn.complete(ANSWERED)
  expect(saved.apricorns.kurt.making).toEqual({ ball: 'Lure Ball', day: dayKey(NOON + DAY) })
  const bag = await mount($, 'bag', 'Bag')
  await bag.press({ key: 'tab-fold-bag-workshop', in: 'tab-fold-bag-workshop' })
  await clock.advance(100)
  expect(JSON.stringify(await bag.drawn())).toContain('Kurt is making a Lure Ball; it is yours tomorrow.')
})

test("the Bag tab's workshop shows Kurt hammering the ball he makes today and the balls he made on the shelf", { timeoutMs: 60000 }, async ($, on) => {
  const making = { met: yesterday, box: { Red: 1 }, made: { 'Love Ball': 2 }, picked: { 'Azalea Town': today }, kurt: { making: { ball: 'Lure Ball', day: today } } }
  const { clock } = await startedWith($, on, atAzalea({ apricorns: making }), {}, { now: NOON })
  const bag = await mount($, 'bag', 'Bag')
  await bag.press({ key: 'tab-fold-bag-workshop', in: 'tab-fold-bag-workshop' })
  await clock.advance(100)
  const drawn = JSON.stringify(await bag.drawn())
  expect(drawn).toContain('#f08ab8')
  expect(drawn).toContain('#2e8ad0')
  expect(drawn).toContain('attributeName=\\"opacity\\"')
  // At work he has no granddaughter by
  expect(drawn).not.toContain('#e8783a')
  expect(await run($, 'kurt')).not.toContain('👧')
})

test("once mons of your Box rest in Kurt's balls, his dozing granddaughter's lines take pride in them, the rack too once all seven hold one", { timeoutMs: 60000 }, async ($, on) => {
  const apricorns = { met: yesterday, box: {}, picked: { 'Azalea Town': today } }
  const kinds = ['clefairy', 'magikarp', 'rattata', 'pidgey', 'spearow', 'zubat', 'geodude']
  const stats = { ...atAzalea().stats, ...Object.fromEntries(kinds.map((name, i) => [name, { xp: xpAt(10), caught: true, ball: ['Moon Ball', 'Lure Ball', 'Level Ball', 'Friend Ball', 'Love Ball', 'Heavy Ball', 'Fast Ball'][i] }])) }
  await startedWith($, on, atAzalea({ apricorns, stats }), {}, { now: NOON })
  const day = dayNumber(NOON)
  expect(await run($, 'kurt')).toContain('👧 ' + proudPool(stats, kinds, day, true)[day % 7])
})

// Her dozing lines with her pride in the given mons, their mon picked by the day over the whole count
function proudPool(stats, kinds, day, rack) {
  const count = GRANDDAUGHTER_LINES.dozing.length + PROUD_LINES.mon.length + 1 + (rack ? 1 : 0)
  const sorted = [...kinds].sort()
  const mon = sorted[Math.floor(day / count) % sorted.length]
  const name = mon[0].toUpperCase() + mon.slice(1)
  return [
    ...GRANDDAUGHTER_LINES.dozing,
    ...PROUD_LINES.mon.map((line) => line.replace('{mon}', name).replace('{ball}', stats[mon].ball)),
    PROUD_LINES.many.replace('{n}', String(kinds.length)),
    ...(rack ? [PROUD_LINES.rack] : []),
  ]
}

test('with three mons in his balls, each is named with each of her lines in turn, day after day', { timeoutMs: 60000 }, async ($, on) => {
  const apricorns = { met: yesterday, box: {}, picked: { 'Azalea Town': today } }
  const kinds = ['clefairy', 'magikarp', 'rattata']
  const stats = { ...atAzalea().stats, ...Object.fromEntries(kinds.map((name, i) => [name, { xp: xpAt(10), caught: true, ball: ['Moon Ball', 'Lure Ball', 'Level Ball'][i] }])) }
  await startedWith($, on, atAzalea({ apricorns, stats }), {}, { now: NOON })
  const day = dayNumber(NOON)
  expect(await run($, 'kurt')).toContain('👧 ' + proudPool(stats, kinds, day, false)[day % 6])
  // Over eighteen days every mon meets every line
  const seen = new Set()
  for (let d = 0; d < 18; d++) seen.add(proudPool(stats, kinds, d, false)[d % 6])
  expect(seen.size).toBe(3 + 2 * 3 + 1)
})

test("with a ball of a day before waiting to be given and no Apricorn, Kurt neither works nor dozes, his granddaughter away", { timeoutMs: 60000 }, async ($, on) => {
  const waiting = { met: yesterday, box: {}, picked: { 'Azalea Town': today }, kurt: { making: { ball: 'Lure Ball', day: yesterday } } }
  const { clock } = await startedWith($, on, atAzalea({ apricorns: waiting }), {}, { now: NOON })
  expect(await run($, 'kurt')).not.toContain('👧')
  const bag = await mount($, 'bag', 'Bag')
  await bag.press({ key: 'tab-fold-bag-workshop', in: 'tab-fold-bag-workshop' })
  await clock.advance(100)
  expect(JSON.stringify(await bag.drawn())).not.toContain('#e8783a')
})

test("once Kurt is done with the GS Ball, till he calls, his granddaughter says so, not that he studies it", { timeoutMs: 60000 }, async ($, on) => {
  const apricorns = { met: yesterday, box: { Red: 1 }, picked: { 'Azalea Town': today } }
  await startedWith($, on, atAzalea({ apricorns, celebi: { kurtAt: NOON - (KURT_DAYS + 1) * DAY - 1000 } }), {}, { now: NOON })
  const said = await run($, 'kurt')
  expect(said).toContain('🔍 ' + STUDY_LINES[KURT_DAYS])
  expect(said).toContain('👧 ' + GRANDDAUGHTER_LINES.studied[0])
})

test("while Kurt dozes with no Apricorn his granddaughter polishes a ball by the bench and says a line of the day", { timeoutMs: 60000 }, async ($, on) => {
  const apricorns = { met: yesterday, box: {}, made: { 'Level Ball': 1 }, picked: { 'Azalea Town': today } }
  const { clock } = await startedWith($, on, atAzalea({ apricorns }), {}, { now: NOON })
  expect(await run($, 'kurt')).toContain('👧 ' + GRANDDAUGHTER_LINES.dozing[dayNumber(NOON) % GRANDDAUGHTER_LINES.dozing.length])
  const bag = await mount($, 'bag', 'Bag')
  await bag.press({ key: 'tab-fold-bag-workshop', in: 'tab-fold-bag-workshop' })
  await clock.advance(100)
  expect(JSON.stringify(await bag.drawn())).toContain('#e8783a')
})

test("while Kurt studies the GS Ball his workshop shows it on the anvil and tells a line of each day, none once he gave it back", { timeoutMs: 60000 }, async ($, on) => {
  const apricorns = { met: yesterday, box: { Red: 1 }, picked: { 'Azalea Town': today } }
  const { saved, clock } = await startedWith($, on, atAzalea({ apricorns, celebi: { kurtAt: NOON - DAY - 1000 } }), {}, { now: NOON })
  const said = await run($, 'kurt')
  expect(said).toContain('🔍 Kurt hears something stir inside the GS Ball, like leaves in the wind.')
  // His granddaughter brings him tea, her line before his
  const tea = '👧 ' + GRANDDAUGHTER_LINES.studying[dayNumber(NOON) % GRANDDAUGHTER_LINES.studying.length]
  expect(said.indexOf(tea)).toBe(0)
  const bag = await mount($, 'bag', 'Bag')
  await bag.press({ key: 'tab-fold-bag-workshop', in: 'tab-fold-bag-workshop' })
  await clock.advance(100)
  expect(JSON.stringify(await bag.drawn())).toContain('#eef0f6')
  // A lone session syncs Celebi every 30 s, so a whole round of it has passed by then
  saved.celebi = { ...saved.celebi, ballAt: NOON }
  await clock.advance(31000)
  expect(await run($, 'kurt')).not.toContain('GS Ball')
  expect(JSON.stringify(await bag.drawn())).not.toContain('#eef0f6')
})

// The grass outside Kurt's open door in autumn, as NOON is in November
const AUTUMN_GRASS = '#9a8a40'
// Once Team Rocket is beaten at the Slowpoke Well, a day the Slowpoke visits Kurt's door and one it
// stays away
const slowpokeBack = { beats: { slowpoke: { step: 3, won: NOON - 2 * DAY } } }
const [visitDay, awayDay] = dayNumber(NOON) % 2 === 0 ? [NOON, NOON + DAY] : [NOON + DAY, NOON]

test("every other day once Team Rocket is beaten at the Slowpoke Well a Slowpoke dozes in Kurt's door, and he says a line of it", { timeoutMs: 60000 }, async ($, on) => {
  const apricorns = { met: yesterday, box: { Red: 1 }, picked: { 'Azalea Town': today } }
  const { clock } = await startedWith($, on, atAzalea({ apricorns, story: slowpokeBack }), {}, { now: visitDay })
  const said = await run($, 'kurt')
  expect(SLOWPOKE_LINES.filter((line) => said.includes('💤 ' + line))).toHaveLength(1)
  const bag = await mount($, 'bag', 'Bag')
  await bag.press({ key: 'tab-fold-bag-workshop', in: 'tab-fold-bag-workshop' })
  await clock.advance(100)
  expect(JSON.stringify(await bag.drawn())).toContain(AUTUMN_GRASS)
})

// The Bag tab, the workshop open, as it is drawn a few seconds past 7 in the evening, night falling,
// the session started a little before it
async function drawnPastDusk($: any, on: any) {
  const before = 30000
  const dusk = new Date(NOON).setHours(19, 0, 0, 0)
  const apricorns = { met: yesterday, box: { Red: 1 }, picked: { 'Azalea Town': today } }
  const { clock } = await startedWith($, on, atAzalea({ apricorns }), {}, { now: dusk - before })
  const bag = await mount($, 'bag', 'Bag')
  await bag.press({ key: 'tab-fold-bag-workshop', in: 'tab-fold-bag-workshop' })
  await clock.advance(before + 5500)
  return JSON.stringify(await bag.drawn())
}

test("the hour's redraw draws Kurt's workshop at the time it is: night's planks as night falls", { timeoutMs: 60000 }, async ($, on) => {
  expect(await drawnPastDusk($, on)).toContain('#8a7050')
})

test("on the days between its visits Kurt says nothing of the Slowpoke", { timeoutMs: 60000 }, async ($, on) => {
  const apricorns = { met: yesterday, box: { Red: 1 }, picked: { 'Azalea Town': today } }
  const { clock } = await startedWith($, on, atAzalea({ apricorns, story: slowpokeBack }), {}, { now: awayDay })
  const said = await run($, 'kurt')
  expect(said).toContain('🔨')
  expect(said).not.toContain('💤')
  const bag = await mount($, 'bag', 'Bag')
  await bag.press({ key: 'tab-fold-bag-workshop', in: 'tab-fold-bag-workshop' })
  await clock.advance(100)
  const drawn = JSON.stringify(await bag.drawn())
  expect(drawn).toContain('#a04a34')
  expect(drawn).not.toContain(AUTUMN_GRASS)
})

test("Kurt says nothing of a Slowpoke while Team Rocket is still at the well", { timeoutMs: 60000 }, async ($, on) => {
  const apricorns = { met: yesterday, box: { Red: 1 }, picked: { 'Azalea Town': today } }
  await startedWith($, on, atAzalea({ apricorns, story: { beats: { slowpoke: { step: 1 } } } }), {}, { now: visitDay })
  const said = await run($, 'kurt')
  expect(said).toContain('🔨')
  expect(said).not.toContain('💤')
})

test("the days of Kurt's study of the GS Ball: none before he takes it or once he gave it back, the first on a clock behind his call, and a day past the study's end once done", () => {
  const celebi = { kurtAt: NOON, ballAt: null }
  expect(studyDay({ kurtAt: null, ballAt: null }, NOON)).toBe(null)
  expect([-DAY, -1, 0, DAY - 1, DAY, 2 * DAY, 3 * DAY, 9 * DAY].map((after) => studyDay(celebi, NOON + after))).toEqual([1, 1, 1, 1, 2, 3, 4, 4])
  expect(studyDay({ ...celebi, ballAt: NOON + DAY }, NOON + 2 * DAY)).toBe(null)
  expect(STUDY_LINES.length).toBe(KURT_DAYS + 1)
})

test("with debug on, /pokemon kurt preview shows Kurt's workshop in the Bag before his box is yours, the Slowpoke as asked, its color picks saved nowhere, off ending it", { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { bag: { Potion: 1 } }, {}, { now: NOON })
  expect(await run($, 'kurt preview slowpoke')).toContain('Kurt makes his balls in Azalea Town')
  saved.debug = true
  const said = await run($, 'kurt preview slowpoke')
  expect(said).toContain('🔨 Kurt is making a Level Ball')
  expect(said).toContain('💤 ' + SLOWPOKE_LINES[0])
  expect(said).toContain("nothing of Kurt's saved")
  const bag = await mount($, 'bag', 'Bag')
  await clock.advance(100)
  const drawn = JSON.stringify(await bag.drawn())
  expect(drawn).toContain("KURT'S WORKSHOP")
  expect(drawn).toContain(AUTUMN_GRASS)
  await bag.press({ key: 'bag-kurt-blue', in: 'bag-kurt' })
  await clock.advance(100)
  // Off ends it once debug is off too, as another session may turn it off, and a pick in the
  // preview left then ends it, saving nothing
  saved.debug = false
  await bag.press({ key: 'bag-kurt-red', in: 'bag-kurt' })
  await clock.advance(100)
  expect(saved.apricorns).toBeUndefined()
  expect(await run($, 'kurt preview off')).toContain('over')
  expect(saved.apricorns).toBeUndefined()
  await clock.advance(100)
  expect(JSON.stringify(await bag.drawn())).not.toContain("KURT'S WORKSHOP")
  // Kurt dozing with nothing held, his granddaughter by
  saved.debug = true
  expect(await run($, 'kurt preview doze')).toContain('👧 ')
})

test("the Bag tab has no workshop before Kurt gives the box", { timeoutMs: 60000 }, async ($, on) => {
  await startedWith($, on, atAzalea({ bag: { Potion: 1 } }), {}, { now: NOON })
  const bag = await mount($, 'bag', 'Bag')
  expect(JSON.stringify(await bag.drawn())).not.toContain("KURT'S WORKSHOP")
})

test("a day saved far ahead, as a clock set wrong once leaves, is passed: the tree picked, Kurt's ball yours", () => {
  const ahead = dayKey(NOON + 365 * DAY)
  const saved = apricornsOf({ met: yesterday, box: { White: 2 }, picked: { 'Azalea Town': ahead }, kurt: { making: { ball: 'Fast Ball', day: ahead } } })
  const { record, told } = apricornDay(saved, { trees: ['Azalea Town'], day: today, random: () => 1 })!
  expect(told.map((one) => Object.keys(one)[0])).toEqual(['place', 'ball'])
  expect(record.picked).toEqual({ 'Azalea Town': today })
  expect(record.balls).toEqual({ 'Fast Ball': 1 })
  expect(record.kurt.making?.day).toBe(today)
  // Tomorrow's, as a clock set back a day leaves, is today still
  const tomorrow = dayKey(NOON + DAY)
  const back = apricornsOf({ met: yesterday, box: {}, picked: { 'Azalea Town': tomorrow }, kurt: { making: { ball: 'Fast Ball', day: tomorrow } } })
  expect(apricornDay(back, { trees: ['Azalea Town'], day: today, random: () => 1 })).toBe(null)
})
