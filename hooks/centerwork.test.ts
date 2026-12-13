import { test, expect } from '../tests/kit.ts'
import { ANSWERED, nodesOf, propsOf, run } from '../tests/helpers.ts'
import { mount, startedWith, STATS, textOf } from '../tests/desktop.ts'
import { CENTER_JOBS, centerWorkOf, healPace, restPace } from './centerwork.js'
import { COURIER_JOBS } from './courierwork.js'
import { difficultyOf } from './difficulty.js'
import { centerSpan, centerStamps } from './joy.js'
import { easeRest } from './jobs.js'
import { S } from './state.js'

// Nurse Joy's helpers: healing mons from your Box at the Pokémon Center, a mon taken there back
// sooner and every other job's helpers resting sooner

const HOUR = 60 * 60 * 1000
const FED = { food: { value: 90, at: 0 }, happiness: { value: 90, at: 0 } }
const NOON = new Date(1970, 0, 1, 12).getTime()
const TODAY = '1970-01-01'
const BASE = { route: { index: 0, day: TODAY }, trainerLevel: 10, showAll: false, partyPicks: [], specimen: { last: TODAY }, difficulty: 'indigo' }
const withMons = (...names: string[]) => ({ stats: { ...STATS, ...Object.fromEntries(names.map((name) => [name, { xp: 1000, ...FED }])) } })
const notes = (saved) => (saved.journal ?? []).map((e) => e.text)
const buttonsOf = (tree, prefix: string) => propsOf(nodesOf(tree).find((n) => n.type === 'Client' && propsOf(n).props?.buttons?.some((b) => b.key.startsWith(prefix))) ?? { props: { props: { buttons: [] } } }).props.buttons
const FRESH = { helper: null, auto: true, helpers: {} }
const near = (n: number) => Math.round(n * 1000) / 1000
async function turn($, clock) {
  await clock.advance(30000)
  await $.turn.complete(ANSWERED)
}

test('a helper heals faster by its care and rank, a quarter more with healing its knack, and eases the rest by half its pace past one, all of it with rest its knack', () => {
  const novice = { ...FRESH, helpers: { chansey: { dug: 0, at: 0, total: 0 }, clefairy: { dug: 0, at: 0, total: 0 } } }
  expect(near(healPace(novice, 'chansey'))).toBe(2)
  expect(near(restPace(novice, 'chansey'))).toBe(1.3)
  expect(near(healPace(novice, 'clefairy'))).toBe(1.4)
  expect(near(restPace(novice, 'clefairy'))).toBe(1.4)
  const healer = { ...FRESH, helpers: { chansey: { dug: 0, at: 0, total: 60 * HOUR } } }
  expect(near(healPace(healer, 'chansey'))).toBe(2.4)
  expect(CENTER_JOBS.normal.can('blissey') && CENTER_JOBS.normal.can('miltank') && !CENTER_JOBS.normal.can('pidgey')).toBe(true)
})

test("eased rest has every other job's helpers rest sooner, the Center's own as ever", () => {
  const [pidgey, chansey] = [COURIER_JOBS.flying.restOf('pidgey'), CENTER_JOBS.normal.restOf('chansey')]
  easeRest(1.5)
  try {
    expect(COURIER_JOBS.flying.restOf('pidgey')).toBe(pidgey / 1.5)
    expect(CENTER_JOBS.normal.restOf('chansey')).toBe(chansey)
  } finally {
    easeRest(1)
  }
  expect(COURIER_JOBS.flying.restOf('pidgey')).toBe(pidgey)
})

test("the helpers' work as saved: sound, a later version's fields kept, kinds that don't heal left out", () => {
  const saved = { later: 1, roles: { normal: { helper: 'chansey', auto: false, helpers: { chansey: { dug: 5, at: 1, total: 9 }, pidgey: { dug: 1, at: 1 } } } } }
  expect(centerWorkOf(saved)).toEqual({ later: 1, roles: { normal: { helper: 'chansey', auto: false, helpers: { chansey: { dug: 5, at: 1, total: 9 } } } } })
  expect(centerWorkOf(null)).toEqual({ roles: { normal: FRESH } })
  expect(centerWorkOf([1])).toEqual({ roles: { normal: FRESH } })
})

test('a helper at the Center tires by your work, and a mon taken there is back sooner by its pace', { timeoutMs: 60000 }, async ($, on) => {
  const stats = { ...withMons('chansey').stats, pidgey: { xp: 1000, ...FED, fainted: { ms: 0, at: NOON } } }
  const { saved, clock } = await startedWith($, on, { ...BASE, stats }, {}, { now: NOON })
  await turn($, clock)
  expect(saved.centerWork.roles.normal.helpers.chansey.dug).toBeGreaterThan(0)
  await clock.advance(3000)
  expect(await run($, 'revive pidgey')).toContain('back on its feet in 5 minutes')
  const { from, until } = saved.stats.pidgey.healing
  expect(until - from).toBe(difficultyOf('indigo').centerMs / 2)
})

test("a helper's rank reached is told in the Journal", async ($, on) => {
  const normal = { ...FRESH, helpers: { chansey: { dug: 0, at: NOON, total: 20 * HOUR - 10000 } } }
  const { saved, clock } = await startedWith($, on, { ...BASE, ...withMons('chansey'), centerWork: { roles: { normal } } }, {}, { now: NOON })
  await turn($, clock)
  expect(notes(saved)).toContain('🏥 Chansey rises to Center aide at the Pokémon Center!')
})

test('a helper evolving helps on as what it became', { timeoutMs: 60000 }, async ($, on) => {
  const stats = { ...STATS, chansey: { xp: 1000, caught: true, ...FED, evolveOwed: 'blissey' } }
  const normal = { helper: 'chansey', auto: false, helpers: { chansey: { dug: 0, at: 0, total: 50 } } }
  const { saved, clock } = await startedWith($, on, { ...BASE, stats, mon: 'chansey', centerWork: { roles: { normal } } }, {}, { now: NOON })
  await clock.advance(30000)
  expect(saved.stats.blissey).toBeDefined()
  expect(saved.centerWork.roles.normal).toMatchObject({ helper: 'blissey', auto: false, helpers: { blissey: { total: 50 } } })
})

test("the Party tab shows Nurse Joy's helpers in a frame, picked with radio buttons, with their register", async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...BASE, ...withMons('chansey', 'jigglypuff') }, {}, { now: NOON })
  await clock.advance(30000)
  const tab = await mount($, 'party', 'Party', 80)
  const drawn = await tab.drawn()
  expect(textOf(drawn)).toContain('POKÉMON CENTER')
  expect(textOf(drawn)).toContain("🏥 Nurse Joy's helpers · A mon you take to the Pokémon Center is back on its feet sooner, and every other job's helpers rest sooner.")
  expect(buttonsOf(drawn, 'party-joy-mode:normal:').map((b) => b.label)).toEqual(['● 🔄 Take turns by themselves', '○ ✋ Picked by hand', '○ 🚫 No helper'])
  await tab.press({ key: 'party-joy-mode:normal:manual', in: 'party-joy-mode-normal' })
  await clock.advance(100)
  expect(saved.centerWork.roles.normal.auto).toBe(false)
  await tab.press({ key: 'party-joy-help:normal:jigglypuff', in: 'party-joy-help-normal' })
  await clock.advance(100)
  expect(saved.centerWork.roles.normal.helper).toBe('jigglypuff')
  expect(textOf(await tab.drawn())).toContain('Helping Nurse Joy now: Jigglypuff')
  expect(buttonsOf(await tab.drawn(), 'party-joy-register-fold:normal').map((b) => b.label)).toEqual(["▸ 📒 Healers' register 2/11"])
  await tab.press({ key: 'party-joy-register-fold:normal', in: 'party-joy-register-fold-normal' })
  await clock.advance(100)
  expect(textOf(await tab.drawn())).toContain('💗 care · 🍬 patience · 😴 rest · 🎯 knack')
  expect(buttonsOf(await tab.drawn(), 'party-joy-register-sort:normal:').map((b) => b.label)).toEqual(['● 📖 Pokédex', '○ 💗 Care', '○ 🍬 Patience', '○ 😴 Rest', '○ 🎯 Knack', '○ 🏅 Rank'])
})

test('/pokemon joy tells the helpers, picks one, and lists its register', async ($, on) => {
  const { saved } = await startedWith($, on, { ...BASE, ...withMons('miltank') }, {}, { now: NOON })
  expect(await run($, 'joy')).toContain("🏥 Nurse Joy's helpers · ")
  expect(await run($, 'joy list')).toContain('💗 care · 🍬 patience · 😴 rest · 🎯 knack')
  expect(await run($, 'joy miltank')).toBe('Miltank helps Nurse Joy now.')
  expect(saved.centerWork.roles.normal).toMatchObject({ helper: 'miltank', auto: false })
  expect(await run($, 'joy none')).toContain('🚫 No helper: /pokemon joy auto')
})

test('in Cozy mode no helper works at the Pokémon Center', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...BASE, mode: 'cozy', ...withMons('chansey') }, {}, { now: NOON })
  await turn($, clock)
  expect(saved.centerWork).toBeUndefined()
  expect(await run($, 'joy')).toContain('Cozy mode')
  expect(S.centerWorking).toBe(null)
})

test("the helper peeks over a counter 16 longer, between the machine and Joy, Joy as far right as ever", () => {
  const heal = { startTick: 0, endTick: 10000 }
  const plain = centerStamps(heal, 100, { ground: 40, right: 79 })
  const helped = centerStamps(heal, 100, { ground: 40, right: 79, helper: { name: 'chansey', variant: 'default' } })
  expect(centerSpan(true)).toBe(centerSpan() + 16)
  expect(helped).toHaveLength(plain.length + 1)
  expect(helped[1].x).toBe(plain[1].x)
  expect(helped[2].rows[0].length).toBe(plain[2].rows[0].length + 16)
  expect(helped[3].x).toBe(helped[2].x + 15)
  expect(helped[3].y).toBeGreaterThanOrEqual(helped[2].y + 7 - 24)
  expect(Math.min(...helped.map((s) => s.x))).toBe(79 - centerSpan(true) + 1)
})
