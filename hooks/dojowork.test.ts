import { test, expect } from '../tests/kit.ts'
import { ANSWERED, nodesOf, propsOf, run } from '../tests/helpers.ts'
import { mount, startedWith, STATS, textOf } from '../tests/desktop.ts'
import { roundOf, sparringSvg } from './dojo-art.js'
import { settleDojo } from './play/dojowork.js'
import { DOJO_JOBS, dojoWorkOf, friendshipCap, trainingCap, trainingXp, trainingXpMost } from './dojowork.js'
import { levelAt, MAX_LEVEL, turnXp, xpAt } from './levels.js'
import { FRIENDSHIP } from './records.js'
import { S } from './state.js'
import { atWork } from './status.js'

// The dojo's training partners: Fighting mons from your Box sparring with a Box mon by the gym, the
// trainee growing a little with each of your turns, never as far as evolving

const HOUR = 60 * 60 * 1000
const FED = { food: { value: 90, at: 0 }, happiness: { value: 90, at: 0 } }
const NOON = new Date(1970, 0, 1, 12).getTime()
const TODAY = '1970-01-01'
const BASE = { route: { index: 0, day: TODAY }, trainerLevel: 10, showAll: false, partyPicks: [], specimen: { last: TODAY } }
// The mon on show, Haunter, is at Lv. 27
const SHOWN = levelAt(STATS.haunter.xp)
const withMons = (mons: Record<string, number>) => ({ stats: { ...STATS, ...Object.fromEntries(Object.entries(mons).map(([name, xp]) => [name, { xp, ...FED }])) } })
const buttonsOf = (tree, prefix: string) => propsOf(nodesOf(tree).find((n) => n.type === 'Client' && propsOf(n).props?.buttons?.some((b) => b.key.startsWith(prefix))) ?? { props: { props: { buttons: [] } } }).props.buttons
const FRESH = { helper: null, auto: true, helpers: {} }
async function turn($, clock) {
  await clock.advance(30000)
  await $.turn.complete(ANSWERED)
}

test("a trainee's cap is a level short of its first evolution by level, and no higher than the mon on show's", () => {
  expect(SHOWN).toBe(27)
  expect(trainingCap('charmander', 27)).toBe(15)
  expect(trainingCap('charmander', 10)).toBe(10)
  expect(trainingCap('machop', 50)).toBe(27)
  expect(trainingCap('tyrogue', 50)).toBe(19)
  expect(trainingCap('tauros', 27)).toBe(27)
  expect(trainingCap('eevee', 40)).toBe(40)
  expect(trainingXpMost(15)).toBe(xpAt(16) - 1)
  expect(friendshipCap('pichu')).toBe(219)
  expect(friendshipCap('eevee')).toBe(219)
  // Zubat's Golbat evolves by friendship, which goes with it as it evolves
  expect(friendshipCap('zubat')).toBe(219)
  expect(friendshipCap('charmander')).toBe(Infinity)
})

test("a turn gives the trainee a twentieth of a shown mon's XP by the partner's pace, half again with the intense knack, at least 1", () => {
  const state = { ...FRESH, helpers: { machop: { dug: 0, at: 0, total: 0 }, mankey: { dug: 0, at: 0, total: 0 } } }
  const full = turnXp({ level: 30, durationMs: 30000, care: 1 })
  expect(trainingXp({ state, partner: 'machop', level: 30, durationMs: 30000 })).toBe(Math.max(1, Math.round(full * 0.05 * 1.4)))
  expect(trainingXp({ state, partner: 'mankey', level: 30, durationMs: 30000 })).toBe(Math.max(1, Math.round(full * 0.05 * 1.4 * 1.5)))
  expect(trainingXp({ state, partner: 'machop', level: 1, durationMs: 1 })).toBeGreaterThanOrEqual(1)
  expect(trainingXp({ state, partner: 'machop', level: 30, durationMs: 30000, part: 0.5 })).toBe(Math.max(1, Math.round(full * 0.05 * 1.4 * 0.5)))
  // A partner's rank speeds it: a tenth more as a Sparring partner, a fifth as a Sensei
  const ranked = (total: number) => trainingXp({ state: { ...FRESH, helpers: { machop: { dug: 0, at: 0, total } } }, partner: 'machop', level: 50, durationMs: 120000 })
  const at50 = turnXp({ level: 50, durationMs: 120000, care: 1 }) * 0.05 * 1.4
  expect([ranked(0), ranked(20 * HOUR), ranked(60 * HOUR)]).toEqual([Math.round(at50), Math.round(at50 * 1.1), Math.round(at50 * 1.2)])
  // At the top level, as far as the top level's own XP and no further
  expect(trainingXpMost(MAX_LEVEL)).toBe(xpAt(MAX_LEVEL))
  expect(DOJO_JOBS.fighting.can('heracross') && DOJO_JOBS.fighting.can('hitmontop') && !DOJO_JOBS.fighting.can('pidgey')).toBe(true)
})

test("the dojo's work as saved: sound, a later version's fields kept, the trainee a name or null", () => {
  const saved = { later: 1, trainee: 'rattata', roles: { fighting: { helper: 'machop', auto: false, helpers: { machop: { dug: 5, at: 1, total: 9 }, pidgey: { dug: 1, at: 1 } } } } }
  expect(dojoWorkOf(saved)).toEqual({ later: 1, trainee: 'rattata', roles: { fighting: { helper: 'machop', auto: false, helpers: { machop: { dug: 5, at: 1, total: 9 } } } } })
  expect(dojoWorkOf(null)).toEqual({ roles: { fighting: FRESH }, trainee: null })
  expect(dojoWorkOf({ trainee: 5 }).trainee).toBe(null)
})

test("a round's beats come from its seed, the same each time, never a breather first or twice running", () => {
  for (let seed = 1; seed < 300; seed++) {
    const beats = roundOf(seed)
    expect(beats).toHaveLength(6)
    expect(beats[0]).not.toBe('breather')
    expect(beats.some((beat, i) => beat === 'breather' && beats[i - 1] === 'breather')).toBe(false)
  }
  expect(roundOf(42)).toEqual(roundOf(42))
  expect(new Set(Array.from({ length: 20 }, (_, i) => roundOf(i + 1).join())).size).toBeGreaterThan(10)
  const scene = (seed) => sparringSvg({ partner: { name: 'machop', variant: 'default' }, trainee: { name: 'rattata', variant: 'default' }, seed })
  expect(scene(1)).toContain('<animate')
  expect(scene(1)).not.toBe(scene(2))
})

test('a partner spars by your work and the lowest level mon of your Box trains a little, the rest as they were', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...BASE, ...withMons({ machop: 1000, rattata: 125, pidgey: 1000 }) }, {}, { now: NOON })
  await turn($, clock)
  expect(saved.dojoWork.roles.fighting.helpers.machop.dug).toBeGreaterThan(0)
  // At the trainee's own level, by the partner's pace as a Novice
  const state = { ...FRESH, helpers: { machop: { dug: 0, at: 0, total: 0 } } }
  expect(saved.stats.rattata.xp - 125).toBe(trainingXp({ state, partner: 'machop', level: 5, durationMs: ANSWERED.durationMs }))
  expect(saved.stats.pidgey.xp).toBe(1000)
  expect(saved.stats.machop.xp).toBe(1000)
})

test("a trainee stops a level short of evolving, owes no evolution, and the next lowest steps in", { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...BASE, ...withMons({ machop: 1000, charmander: xpAt(16) - 2, meowth: xpAt(17) }) }, {}, { now: NOON })
  await turn($, clock)
  expect(saved.stats.charmander.xp).toBe(xpAt(16) - 1)
  expect(saved.stats.charmander.evolveOwed).toBeUndefined()
  expect(saved.stats.charmeleon).toBeUndefined()
  await turn($, clock)
  expect(saved.stats.charmander.xp).toBe(xpAt(16) - 1)
  expect(saved.stats.meowth.xp).toBeGreaterThan(xpAt(17))
})

test("a trainee grows no higher than the mon on show's level", async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...BASE, ...withMons({ machop: 1000, tauros: xpAt(SHOWN + 1) - 2 }) }, {}, { now: NOON })
  await turn($, clock)
  await turn($, clock)
  expect(saved.stats.tauros.xp).toBe(xpAt(SHOWN + 1) - 1)
  expect(await run($, 'dojo train')).toBe('🥋 No mon of your Box can train now.')
  expect(await run($, 'dojo train tauros')).toContain("tauros can't train now")
})

test('a friendly partner grows its trainee\'s friendship too, short of an evolution by friendship', async ($, on) => {
  const stats = { ...withMons({ machop: 1000 }).stats, eevee: { xp: 125, ...FED, friendship: 219 }, rattata: { xp: 1000, ...FED, friendship: 100 } }
  const { saved, clock } = await startedWith($, on, { ...BASE, stats, dojoWork: { roles: { fighting: FRESH }, trainee: 'eevee' } }, {}, { now: NOON })
  await turn($, clock)
  expect(saved.stats.eevee.xp).toBeGreaterThan(125)
  expect(saved.stats.eevee.friendship).toBe(219)
  expect(await run($, 'dojo train rattata')).toBe('Rattata trains at the dojo now.')
  await turn($, clock)
  expect(saved.stats.rattata.friendship).toBe(101)
})

test('a partner or trainee evolving trains on as what it became', { timeoutMs: 60000 }, async ($, on) => {
  const stats = { ...STATS, machop: { xp: 1000, ...FED }, charmander: { xp: 4000, caught: true, ...FED, evolveOwed: 'charmeleon' } }
  const fighting = { helper: 'machop', auto: false, helpers: { machop: { dug: 0, at: 0, total: 50 } } }
  const { saved, clock } = await startedWith($, on, { ...BASE, stats, mon: 'charmander', dojoWork: { roles: { fighting }, trainee: 'charmander' } }, {}, { now: NOON })
  await clock.advance(30000)
  expect(saved.stats.charmeleon).toBeDefined()
  expect(saved.dojoWork.trainee).toBe('charmeleon')
})

test('a partner picked by hand evolving spars on as what it became, its work with it', { timeoutMs: 60000 }, async ($, on) => {
  const stats = { ...STATS, machop: { xp: 30000, caught: true, ...FED, evolveOwed: 'machoke' }, rattata: { xp: 125, ...FED } }
  const fighting = { helper: 'machop', auto: false, helpers: { machop: { dug: 0, at: 0, total: 50 } } }
  const { saved, clock } = await startedWith($, on, { ...BASE, stats, mon: 'machop', dojoWork: { roles: { fighting }, trainee: null } }, {}, { now: NOON })
  await clock.advance(30000)
  expect(saved.stats.machoke).toBeDefined()
  expect(saved.dojoWork.roles.fighting).toMatchObject({ helper: 'machoke', helpers: { machoke: { total: 50 } } })
})

test("a partner's rank reached is told in the Journal", async ($, on) => {
  const fighting = { ...FRESH, helpers: { machop: { dug: 0, at: NOON, total: 20 * HOUR - 10000 } } }
  const { saved, clock } = await startedWith($, on, { ...BASE, ...withMons({ machop: 1000 }), dojoWork: { roles: { fighting } } }, {}, { now: NOON })
  await turn($, clock)
  expect((saved.journal ?? []).map((e) => e.text)).toContain('🥊 Machop rises to Sparring partner at the dojo!')
})

test('the Gyms tab keeps the dojo last, folded with its trainee in view, and unfolded its picture, partners, and trainee radio buttons', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...BASE, ...withMons({ machop: 1000, rattata: 125, meowth: 1000 }) }, {}, { now: NOON })
  await turn($, clock)
  const tab = await mount($, 'gyms', 'Gyms', 80)
  const folded = await tab.drawn()
  expect(buttonsOf(folded, 'tab-fold-gyms-dojo').map((b) => b.label)).toEqual(['▸ 🥊 DOJO · Machop'])
  expect(textOf(folded).endsWith('🥋 Training now: Rattata, Lv. 5 of 19')).toBe(true)
  await tab.press({ key: 'tab-fold-gyms-dojo', in: 'tab-fold-gyms-dojo' })
  await clock.advance(100)
  const drawn = await tab.drawn()
  expect(textOf(drawn)).toContain('🥊 Training partners · ')
  expect(nodesOf(drawn).some((n) => n.type === 'Svg' && propsOf(n).alt === 'The dojo by the gym')).toBe(true)
  expect(buttonsOf(drawn, 'gyms-dojo-mode:fighting:').map((b) => b.label)).toEqual(['● 🔄 Take turns by themselves', '○ ✋ Picked by hand', '○ 🚫 No helper'])
  expect(buttonsOf(drawn, 'gyms-dojo-trainee:').map((b) => b.label)).toEqual(['● 🔄 Lowest level first', '○ Rattata Lv. 5', '○ Meowth Lv. 10'])
  await tab.press({ key: 'gyms-dojo-trainee:meowth', in: 'gyms-dojo-trainee' })
  await clock.advance(100)
  expect(saved.dojoWork.trainee).toBe('meowth')
  expect(textOf(await tab.drawn())).toContain('🥋 Training now: Meowth, Lv. 10 of 27')
})

test('/pokemon dojo tells the partners and trainee, picks them, and lists the register', async ($, on) => {
  const { saved } = await startedWith($, on, { ...BASE, ...withMons({ hitmonlee: 1000, rattata: 125 }) }, {}, { now: NOON })
  expect(await run($, 'dojo')).toContain('🥊 Training partners · ')
  expect(await run($, 'dojo list')).toContain('💪 strength · ⏱️ stamina · 😴 rest · 🎯 knack')
  expect(await run($, 'dojo hitmonlee')).toBe('Hitmonlee spars at the dojo now.')
  expect(saved.dojoWork.roles.fighting).toMatchObject({ helper: 'hitmonlee', auto: false })
  expect(await run($, 'dojo train rattata')).toBe('Rattata trains at the dojo now.')
  expect(saved.dojoWork.trainee).toBe('rattata')
  expect(await run($, 'dojo train haunter')).toContain("haunter can't train now")
  expect(await run($, 'dojo train auto')).toBe('The lowest level mon of your Box trains first now.')
  expect(saved.dojoWork.trainee).toBe(null)
  expect(await run($, 'dojo none')).toContain('🚫 No partner: /pokemon dojo auto')
})

test('in Cozy mode the dojo is set aside, no one sparring or training', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...BASE, mode: 'cozy', ...withMons({ machop: 1000, rattata: 125 }) }, {}, { now: NOON })
  await turn($, clock)
  expect(saved.dojoWork).toBeUndefined()
  expect(saved.stats.rattata.xp).toBe(125)
  expect(await run($, 'dojo')).toContain('Cozy mode')
})

test('a resting partner trains no one, and one tiring mid-turn trains only while it spars', async ($, on) => {
  const tiring = { helper: 'machop', auto: true, helpers: { machop: { dug: 10 * HOUR - 1000, at: NOON - 1000, total: 10 * HOUR } } }
  const { saved, clock } = await startedWith($, on, { ...BASE, ...withMons({ machop: 1000, rattata: 125 }), dojoWork: { roles: { fighting: tiring } } }, {}, { now: NOON })
  await turn($, clock)
  const state = { ...FRESH, helpers: { machop: { dug: 0, at: 0, total: 0 } } }
  expect(saved.stats.rattata.xp - 125).toBe(trainingXp({ state, partner: 'machop', level: 5, durationMs: ANSWERED.durationMs, part: 1000 / ANSWERED.durationMs }))
  const after = saved.stats.rattata.xp
  await turn($, clock)
  expect(saved.stats.rattata.xp).toBe(after)
  expect(await run($, 'dojo train')).toBe('🥋 With no partner sparring, no one trains now.')
})

test('while the one picked by hand is away the lowest level one trains, and the one picked trains again once back', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...BASE, ...withMons({ machop: 1000, rattata: 125, meowth: 1000 }), partyPicks: ['meowth'], dojoWork: { roles: { fighting: FRESH }, trainee: 'meowth' } }, {}, { now: NOON })
  await turn($, clock)
  expect(saved.stats.meowth.xp).toBe(1000)
  expect(saved.stats.rattata.xp).toBeGreaterThan(125)
  expect(await run($, 'dojo train')).toBe('🥋 Training now: Rattata, Lv. 5 of 19 · Meowth trains again once it can.')
})

test('one picked by hand and gone for good leaves the lowest level first', async ($, on) => {
  const stats = { ...withMons({ machop: 1000, rattata: 125 }).stats, meowth: { xp: 1000, ...FED, ranAway: true } }
  const { saved, clock } = await startedWith($, on, { ...BASE, stats, dojoWork: { roles: { fighting: FRESH }, trainee: 'meowth' } }, {}, { now: NOON })
  await turn($, clock)
  expect(saved.stats.rattata.xp).toBeGreaterThan(125)
  expect(await run($, 'dojo train')).toBe('🥋 Training now: Rattata, Lv. 5 of 19')
})

test('a Fighting mon picked to train stays the trainee while another can spar', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...BASE, ...withMons({ hitmonlee: 1000, machop: 1000 }), dojoWork: { roles: { fighting: FRESH }, trainee: 'hitmonlee' } }, {}, { now: NOON })
  await turn($, clock)
  await turn($, clock)
  expect(saved.dojoWork.roles.fighting.helpers.hitmonlee).toBeUndefined()
  expect(saved.stats.hitmonlee.xp).toBeGreaterThan(1000)
})

test("the trainee is at work, so the Ranch and Professor Oak's study leave it be", () => {
  const kept = { dojoTrainee: S.dojoTrainee, jobWorkers: S.jobWorkers }
  try {
    Object.assign(S, { dojoTrainee: 'rattata', jobWorkers: {} })
    expect([atWork('rattata'), atWork('meowth')]).toEqual([true, false])
  } finally {
    Object.assign(S, kept)
  }
})

test("the friendly knack's friendship, an event's boost, and its levels' all stop a point short of an evolution by friendship, told only as far as it goes", { timeoutMs: 60000 }, async ($, on) => {
  const valentines = new Date(1970, 1, 14, 12).getTime()
  const stats = { ...withMons({ machop: 1000 }).stats, eevee: { xp: xpAt(10) - 1, ...FED, friendship: 216 } }
  const { saved, clock } = await startedWith($, on, { ...BASE, events: true, route: { index: 0, day: '1970-02-14' }, specimen: { last: '1970-02-14' }, stats, dojoWork: { roles: { fighting: FRESH }, trainee: 'eevee' } }, {}, { now: valentines })
  await turn($, clock)
  await clock.advance(70000)
  expect(saved.stats.eevee.xp).toBeGreaterThanOrEqual(xpAt(10))
  expect(saved.stats.eevee.friendship).toBe(219)
  expect((saved.journal ?? []).map((e) => e.text).some((text) => text.includes('very friendly') || text.includes('flip'))).toBe(false)
})

test('an intense partner grows no friendship', async ($, on) => {
  const stats = { ...withMons({ mankey: 1000 }).stats, rattata: { xp: 1000, ...FED, friendship: 100 } }
  const { saved, clock } = await startedWith($, on, { ...BASE, stats }, {}, { now: NOON })
  await turn($, clock)
  expect(saved.stats.rattata.xp).toBeGreaterThan(1000)
  expect(saved.stats.rattata.friendship).toBe(100)
})

test('a level grown in training is told by a small toast and a milestone in the Journal', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock, toasts } = await startedWith($, on, { ...BASE, ...withMons({ machop: 1000, rattata: xpAt(10) - 1 }) }, {}, { now: NOON })
  await turn($, clock)
  expect(saved.stats.rattata.xp).toBeGreaterThanOrEqual(xpAt(10))
  await clock.advance(70000)
  expect(toasts).toContain('Rattata grew to Lv. 10 in training!')
  expect((saved.journal ?? []).map((e) => e.text)).toContain('Rattata reached Lv. 10')
})

test('a saved trainee is told right after the session starts', async ($, on) => {
  const fighting = { helper: 'machop', auto: true, helpers: { machop: { dug: 0, at: 0, total: 0 } } }
  const { clock } = await startedWith($, on, { ...BASE, ...withMons({ machop: 1000, rattata: 125 }), dojoWork: { roles: { fighting } } }, {}, { now: NOON })
  await clock.advance(10)
  expect(await run($, 'dojo train')).toBe('🥋 Training now: Rattata, Lv. 5 of 19')
})

test("another session's mon on show never trains here", async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...BASE, ...withMons({ machop: 1000, rattata: 125, meowth: 1000 }), sessions: { other: { at: NOON, place: 'other', mon: 'rattata' } } }, {}, { now: NOON })
  await turn($, clock)
  expect(saved.stats.rattata.xp).toBe(125)
  expect(saved.stats.meowth.xp).toBeGreaterThan(1000)
})

test('the terminal Gyms tab tells the dojo and its trainee', async ($, on) => {
  const { clock } = await startedWith($, on, { ...BASE, ...withMons({ machop: 1000, rattata: 125 }) }, {}, { now: NOON })
  await turn($, clock)
  const tab = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'terminal', component: 'Pane', requestId: 'gyms', props: { title: 'Gyms', isFocused: false, bodyColumns: 80, placement: 'dock', scroll: { offset: 0, bodyRows: 60 }, view: {} } })
  const text = textOf(await tab.drawn())
  expect(text).toContain('🥊 Training partners · ')
  expect(text).toContain('🥋 Training now: Rattata, Lv. 5 of 19')
})

test('with no Fighting mon the dojo tells what could spar, with no trainee to pick', async ($, on) => {
  const { clock } = await startedWith($, on, { ...BASE, ...withMons({ rattata: 125 }), tabsOpen: ['gyms-dojo'] }, {}, { now: NOON })
  await clock.advance(1000)
  const drawn = await (await mount($, 'gyms', 'Gyms', 80)).drawn()
  expect(textOf(drawn)).toContain('could spar with the mons of your Box')
  expect(buttonsOf(drawn, 'gyms-dojo-trainee:')).toEqual([])
})

// Each mon's x extent in the picture as drawn at rest, the partner's, then the trainee's
function monsOf(svg: string) {
  return [...svg.matchAll(/<g>(?:<animateTransform[^>]*\/>)?((?:<path[^>]*\/>)+)<\/g>/g)].slice(0, 2).map(([, body]) => {
    let lo = Infinity
    let hi = -Infinity
    for (const [, d] of body.matchAll(/ d="([^"]+)"/g)) {
      let x = 0
      for (const [, c, a] of d.matchAll(/([MmHh])(-?\d+)/g)) {
        x = c === 'M' ? Number(a) : x + Number(a)
        lo = Math.min(lo, x)
        hi = Math.max(hi, x)
      }
    }
    return [lo, hi]
  })
}
test('a big trainee is drawn whole, as far right as its beats still keep it in the picture, the partner a gap short of it', () => {
  for (const [partner, trainee] of [['machamp', 'lugia'], ['hitmonlee', 'lugia'], ['machamp', 'steelix'], ['tyrogue', 'rattata']]) {
    const [left, right] = monsOf(sparringSvg({ partner: { name: partner, variant: 'default' }, trainee: { name: trainee, variant: 'default' }, seed: 5 }))
    expect(left[0]).toBeGreaterThanOrEqual(0)
    // A kick steps the trainee 3 pixels right
    expect(right[1] + 3).toBeLessThanOrEqual(158)
    expect(right[0] - left[1]).toBeGreaterThanOrEqual(4)
  }
})

test('one picked by hand at its cap stands aside, told so, while the lowest level one trains', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...BASE, ...withMons({ machop: 1000, charmander: xpAt(16) - 1, meowth: 1000 }), dojoWork: { roles: { fighting: FRESH }, trainee: 'charmander' } }, {}, { now: NOON })
  await turn($, clock)
  expect(saved.stats.charmander.xp).toBe(xpAt(16) - 1)
  expect(saved.stats.meowth.xp).toBeGreaterThan(1000)
  expect(await run($, 'dojo train')).toBe('🥋 Training now: Meowth, Lv. 10 of 27 · Charmander has trained as far as it can: Lv. 15, a level short of evolving.')
})

test('one picked by hand past the mon on show stands aside till your mon on show reaches its level', async ($, on) => {
  const { clock } = await startedWith($, on, { ...BASE, ...withMons({ machop: 1000, tauros: xpAt(40), meowth: 1000 }), dojoWork: { roles: { fighting: FRESH }, trainee: 'tauros' } }, {}, { now: NOON })
  await turn($, clock)
  expect(await run($, 'dojo train')).toBe('🥋 Training now: Meowth, Lv. 10 of 27 · Tauros trains again once your mon on show reaches Lv. 40.')
})

test('the partner and the trainee picked by hand being one mon, it spars, the lowest level one training meanwhile', async ($, on) => {
  const fighting = { helper: 'machop', auto: false, helpers: {} }
  const { saved, clock } = await startedWith($, on, { ...BASE, ...withMons({ machop: 1000, mankey: 1000, rattata: 125 }), dojoWork: { roles: { fighting }, trainee: 'machop' } }, {}, { now: NOON })
  await turn($, clock)
  await turn($, clock)
  expect(saved.dojoWork.roles.fighting.helpers.machop.dug).toBeGreaterThan(0)
  expect(saved.stats.rattata.xp).toBeGreaterThan(125)
})

test('a partner tiring mid-turn never trains itself, though it rests now and is the lowest level', async ($, on) => {
  const tiring = { helper: 'machop', auto: true, helpers: { machop: { dug: 10 * HOUR - 1000, at: NOON - 1000, total: 10 * HOUR } } }
  const { saved, clock } = await startedWith($, on, { ...BASE, ...withMons({ machop: 64, mankey: 1000, rattata: 1000 }), dojoWork: { roles: { fighting: tiring } } }, {}, { now: NOON })
  await clock.advance(1000)
  expect(await run($, 'dojo train')).toBe('🥋 Training now: Mankey, Lv. 10 of 27')
  await turn($, clock)
  expect(saved.stats.machop.xp).toBe(64)
  expect(saved.dojoWork.roles.fighting.helper).toBe('mankey')
  expect(saved.stats.rattata.xp).toBeGreaterThan(1000)
})

test('the trainee picked by hand keeps to the dojo over another job taking turns by itself', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...BASE, difficulty: 'indigo', ...withMons({ machop: 1000, chansey: 1000, rattata: 125 }), dojoWork: { roles: { fighting: FRESH }, trainee: 'chansey' } }, {}, { now: NOON })
  // The Center takes it on the first turn, as no partner spars yet to hold it, and leaves it after
  await turn($, clock)
  const helped = saved.centerWork?.roles.normal.helpers.chansey?.total ?? 0
  const trained = saved.stats.chansey.xp
  await turn($, clock)
  await turn($, clock)
  expect(saved.stats.chansey.xp).toBeGreaterThan(trained)
  expect(saved.centerWork?.roles.normal.helpers.chansey?.total ?? 0).toBe(helped)
})

test('a Fighting mon picked to train with no other partner spars itself, the lowest level one training', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...BASE, ...withMons({ hitmonlee: 1000, rattata: 125 }), dojoWork: { roles: { fighting: FRESH }, trainee: 'hitmonlee' } }, {}, { now: NOON })
  await turn($, clock)
  expect(saved.dojoWork.roles.fighting.helpers.hitmonlee.dug).toBeGreaterThan(0)
  expect(saved.stats.rattata.xp).toBeGreaterThan(125)
})

test('one picked by hand released or traded away leaves the lowest level first, told so', async ($, on) => {
  const { clock } = await startedWith($, on, { ...BASE, ...withMons({ machop: 1000, rattata: 125 }), dojoWork: { roles: { fighting: FRESH }, trainee: 'meowth' } }, {}, { now: NOON })
  await turn($, clock)
  expect(await run($, 'dojo train')).toBe('🥋 Training now: Rattata, Lv. 5 of 19')
})

test('before the Gyms tab opens no one spars or trains', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...BASE, trainerLevel: 1, ...withMons({ machop: 1000, rattata: 125 }) }, {}, { now: NOON })
  await turn($, clock)
  expect(saved.dojoWork).toBeUndefined()
  expect(saved.stats.rattata.xp).toBe(125)
})

test('this session marks its mon on show, again as it changes, for the dojo of another session to leave be', async ($, on) => {
  const { saved, clock } = await startedWith($, on, { ...BASE, ...withMons({ rattata: 125 }) }, {}, { now: NOON })
  await clock.advance(10000)
  expect(Object.values(saved.sessions ?? {}).map((mark: any) => mark.mon)).toEqual(['haunter'])
  await run($, 'rattata')
  await clock.advance(10000)
  expect(Object.values(saved.sessions ?? {}).map((mark: any) => mark.mon)).toEqual(['rattata'])
})

test('a level grown in training grows friendship by a level, with no knack of friendship', async ($, on) => {
  const stats = { ...withMons({ mankey: 1000 }).stats, rattata: { xp: xpAt(10) - 1, ...FED, friendship: 100 } }
  const { saved, clock } = await startedWith($, on, { ...BASE, stats }, {}, { now: NOON })
  await turn($, clock)
  expect(saved.stats.rattata.xp).toBeGreaterThanOrEqual(xpAt(10))
  expect(saved.stats.rattata.friendship).toBe(100 + FRIENDSHIP.level)
})

test('with its partner resting the dojo holds no trainee, so the Ranch and the Lab have it', () => {
  const tired = { helper: 'machop', auto: true, helpers: { machop: { dug: 10 * HOUR, at: NOON, total: 10 * HOUR } } }
  const keys = ['stats', 'dojoWork', 'cozy', 'trainerLevel', 'nowMs', 'mon', 'dojoWorking', 'dojoResting', 'dojoTrainee', 'jobWorkers', 'partyPicks']
  const kept = Object.fromEntries(keys.map((key) => [key, S[key]]))
  try {
    Object.assign(S, { stats: { haunter: { xp: 20000 }, machop: { xp: 1000 }, rattata: { xp: 125 } }, mon: 'haunter', cozy: false, trainerLevel: null, nowMs: NOON, jobWorkers: {}, partyPicks: [], dojoWork: { roles: { fighting: tired }, trainee: null } })
    settleDojo()
    expect([S.dojoWorking, S.dojoTrainee]).toEqual([null, null])
    Object.assign(S, { dojoWork: { roles: { fighting: { ...FRESH, helper: 'machop' } }, trainee: null } })
    settleDojo()
    expect([S.dojoWorking, S.dojoTrainee]).toEqual(['machop', 'rattata'])
  } finally {
    Object.assign(S, kept)
  }
})

test('every Gyms fold stands in a frame of its own', async ($, on) => {
  const { clock } = await startedWith($, on, { ...BASE, ...withMons({ machop: 1000, rattata: 125 }) }, {}, { now: NOON })
  await turn($, clock)
  const drawn = await (await mount($, 'gyms', 'Gyms', 80)).drawn()
  const folds = ['gyms-rematches', 'gyms-tower', 'gyms-indigo', 'gyms-dojo']
  const framed = folds.filter((name) => nodesOf(drawn).some((node) => node.type === 'Box' && propsOf(node).borderStyle === 'round' && JSON.stringify((node.children ?? propsOf(node).children)?.[0] ?? null).includes('"tab-fold-' + name + '"')))
  expect(framed).toEqual(folds)
})

test('one picked by hand above the lowest eight stays among the trainee radio buttons, picked', async ($, on) => {
  const low = ['rattata', 'caterpie', 'weedle', 'ekans', 'sandshrew', 'oddish', 'paras', 'venonat', 'poliwag', 'bellsprout']
  const { clock } = await startedWith($, on, { ...BASE, ...withMons({ machop: 1000, meowth: 1000, ...Object.fromEntries(low.map((name) => [name, 125])) }), dojoWork: { roles: { fighting: FRESH }, trainee: 'meowth' }, tabsOpen: ['gyms-dojo'] }, {}, { now: NOON })
  await turn($, clock)
  const labels = buttonsOf(await (await mount($, 'gyms', 'Gyms', 80)).drawn(), 'gyms-dojo-trainee:').map((button) => button.label)
  expect(labels).toHaveLength(10)
  expect(labels.at(-1)).toBe('● Meowth Lv. 10')
})

for (const dojoWork of ['garbage', 7, [], { roles: 'x' }, { roles: { fighting: 7 } }, { trainee: {} }, { roles: null, trainee: 'machop' }]) {
  test(`a broken dojo save, ${JSON.stringify(dojoWork)}, is read as a fresh one, the dojo sparring on, its commands and tab sound`, async ($, on) => {
    const { saved, clock } = await startedWith($, on, { ...BASE, ...withMons({ machop: 1000, rattata: 125 }), dojoWork, tabsOpen: ['gyms-dojo'] }, {}, { now: NOON })
    await turn($, clock)
    expect(saved.stats.rattata.xp).toBeGreaterThan(125)
    for (const args of ['dojo', 'dojo list', 'dojo train']) expect(await run($, args)).toBeTruthy()
    expect(textOf(await (await mount($, 'gyms', 'Gyms', 80)).drawn())).toContain('Training now: Rattata')
  })
}
