import { test, expect } from '../tests/kit.ts'
import './register.js'
import { clickSpot, inBattle, nodesOf, run, wearOut } from '../tests/helpers.ts'
import { bagOf, STONES } from './items.js'
import { cellsOf } from './cells.js'
import { SHINY_ODDS, shinyRolled } from './dex.js'
import { cardSummary, TRAINER_KEYS, trainerXp } from './card.js'
import { chainCaught } from './play/chaining.js'
import { noteFrom } from './dexinfo.js'
import { favoriteBerryOf } from './records.js'
import { berryTitle } from './texts.js'
import { stepDefense } from './play/defending.js'
import { stepWildPhase } from './play/battling.js'
import { encounterOf } from './dex.js'
import { newWild, thrownWild } from './wild.js'
import { startBuddyAttack } from './buddy.js'
import { aimsAhead } from './attacks.js'
import { stepOwed } from './play/growth.js'
import { fedOwed, startAttack } from './motion.js'
import { BERRIES } from './art.js'
import { mount, startedWith, textOf } from '../tests/desktop.ts'
import { S } from './state.js'
import { DEX, JOHTO_IN_KANTO, WILD } from './dex.js'
import { xpAt } from './levels.js'
import { MOVES, movesOf, SIGNATURE_MOVES, signatureOf } from './moves.js'
import { PL } from './lang/pl.js'
import { nextCardFlourish } from './play/cardpane.js'
import { sawCaught, settleResearch } from './play/researching.js'
import { journalSettled } from './play/journaling.js'
import { isEarned, nextToEarn, readOutfitFacts } from './play/outfits.js'
import { choicesOpen, DEFAULT_LOOK, LOOK_PARTS, OUTFITS, trainerStamps } from './trainer-art.js'
import { flushToasts } from './play/toasts.js'
import { PAL_MOMENTS } from './ranchlife.js'
import { dexPaneProps } from './play/panes.js'
import { dexPage, PAGE_BUDGET } from './pokedex.js'
import { hasKey, keyItemsComing } from './keyitems.js'
import { countResearched } from './play/researching.js'
import { loreOf } from './play/lore.js'
import { stepDexMove } from './play/dexmove.js'
import { eggStep } from './play/hatching.js'
import { trainerSvg } from './trainer-art.js'
import { dailyTrimmed, researchFacts, researchOrder, RESEARCH_MILESTONES, RESEARCH_RANKS, RESEARCH_XP, RESEARCHED_AT, researchRolls, researchRollsOf, researchShiny, shinyRoll, shinyWay, nearestTask, researchGoals, shinyKindToday, shinyOfDay, hasPerk, entryOf, perfectKeys, rankOf, researchedKeys, researchHead, researchLines, researchMark, researchOf, researchSaw, researchSummary, sawMove, taskLine, tasksOf, typeTaskOf, withBest, withDue } from './research.js'
import { RESTORED_AT_KEY } from './storekeys.js'

// Each species' research tasks, as Legends: Arceus has them: what applies to which, how each
// counts and is kept at its best, the points and the ★, what the game sees for them, and where
// they show

const NOON = new Date(2026, 10, 20, 12).getTime()
// The tasks a species shows now, the mode's set aside left out
const keysOf = (key: string) => researchOf(key, {}).tasks.map((task: any) => task.key)
const taskOf = (research: any, key: string) => research.tasks.find((task: any) => task.key === key)
const due = () => S.researchDue.map((d: any) => d.key + ':' + d.event)
function fresh(extra: Record<string, unknown> = {}) {
  Object.assign(S, { researchDue: [], tabDraws: new Map(), tabsDirty: new Set(), dexPicked: null, cozy: false, weatherOn: true, nowMs: NOON, rainUntil: 0, tick: 0, trainerLevel: null, showAll: false, trainerMode: false, restoredSeen: null, stats: {}, ...extra })
}
// A save as the store keeps it, behind a $ with what settling the research reaches for
function store(initial: Record<string, unknown> = {}) {
  const data = new Map(Object.entries(structuredClone(initial)))
  const toasts: string[] = []
  const $ = {
    store: {
      get: async (key: string) => (data.has(key) ? structuredClone(data.get(key)) : null),
      set: async (key: string, value: unknown) => void data.set(key, structuredClone(value)),
      delete: async (key: string) => void data.delete(key),
      keys: async () => [...data.keys()],
    },
    clock: { now: async () => S.nowMs, after: () => ({ cancel() {} }), every() {} },
    ui: { invalidate() {}, toast: async (text: unknown) => void toasts.push(...String(text).split('\n')), log() {} },
    state: { set: async () => {}, get: async () => null },
    log: { error() {}, warn() {}, info() {} },
  }
  return { $, data, toasts }
}
const settled = () => new Promise((done) => setTimeout(done, 30))
// The days the daily tasks of a saved entry last counted, so settling keeps their counts as they are
const DAYS = { move: '2026-11-19', ranch: '2026-11-19', type: '2026-11-19', fav: '2026-11-19' }

test('every species one can have has a signature move, one of its own, and a mon of a form plays its kind\'s', () => {
  // Gen 2's mons a Kanto mon evolves into or an Egg holds; the rest get theirs with Johto
  expect(Object.keys(SIGNATURE_MOVES).sort()).toEqual([...DEX, ...JOHTO_IN_KANTO].sort())
  for (const key of Object.keys(SIGNATURE_MOVES)) expect(MOVES[key].map((entry: any) => (typeof entry === 'string' ? entry : entry.name))).toContain(SIGNATURE_MOVES[key])
  // Not always the first of its moves, and with its options filled in
  expect(signatureOf('squirtle')).toMatchObject({ name: 'Water Gun', effect: 'watergun' })
  expect(movesOf('squirtle')[0].name).toBe('Tackle')
  expect(signatureOf('bulbasaur')).toMatchObject({ name: 'Vine Whip', from: 'top' })
  expect(signatureOf('pikachu_female').name).toBe('Thunderbolt')
  // One with no moves of its own has none
  expect(signatureOf('missingno')).toBeNull()
})

test("the Trainer Card's partner shows off its signature move every other click, seen for its research", () => {
  fresh({ cardFlourishes: 0, cardFlourish: null })
  nextCardFlourish('squirtle')
  expect(S.cardFlourish.attack).toBeUndefined()
  expect(due()).toEqual([])
  nextCardFlourish('squirtle')
  expect(S.cardFlourish.attack.effect).toBe('watergun')
  expect(due()).toEqual(['squirtle:move'])
})

test('which tasks a species has: the catches for one that comes wild, evolving for one that evolves, rain while the weather is on', () => {
  fresh()
  // Pidgeotto comes wild and evolves, and flies
  expect(keysOf('pidgeotto')).toEqual(['seen', 'caught', 'night', 'rain', 'places', 'pet', 'berry', 'level', 'evolve', 'days', 'ranch', 'win', 'move', 'oak', 'type'])
  expect(taskOf(researchOf('pidgeotto', {}), 'caught').tiers).toEqual([1, 3, 5, 10])
  // Charizard never comes wild nor evolves: one catch, by evolving into it
  expect(keysOf('charizard')).toEqual(['seen', 'caught', 'pet', 'berry', 'level', 'days', 'ranch', 'win', 'move', 'oak', 'type'])
  expect(taskOf(researchOf('charizard', {}), 'caught').tiers).toEqual([1])
  // Professor Oak's, a point only after three times
  expect(taskOf(researchOf('charizard', {}), 'oak').tiers).toEqual([3, 6, 10])
  // Magikarp's own, its leaps
  expect(tasksOf('magikarp').at(-1)).toMatchObject({ key: 'fav', events: ['leap'], tiers: [10, 25, 50] })
  expect(tasksOf('slowbro').at(-1)).toMatchObject({ key: 'fav', events: ['fish'] })
  expect(keysOf('rattata')).not.toContain('fav')
  fresh({ weatherOn: false })
  expect(keysOf('pidgeotto')).not.toContain('rain')
  // Still among its tasks, for the points it has
  expect(tasksOf('pidgeotto').map((task) => task.key)).toContain('rain')
})

test("a species' type task is its first type's way on the Ranch, a flier's perching, the chore its type does, one with none of its own making friends", () => {
  fresh()
  const events = (key: string) => typeTaskOf(key).events
  expect([events('oddish'), events('squirtle'), events('pikachu'), events('vulpix'), events('geodude'), events('diglett')]).toEqual([['chore'], ['chore'], ['chore'], ['chore'], ['chore'], ['chore']])
  expect([events('machop'), events('abra'), events('gastly')]).toEqual([['spar', 'train'], ['blink'], ['fade']])
  // Fliers perch, whatever their first type, Charizard among them
  expect([events('pidgey'), events('zubat'), events('charizard')]).toEqual([['perch'], ['perch'], ['perch']])
  // Jynx is Ice first, with no way of its own; a bug none either: they make friends, counted from
  // the friendships the Ranch saved, those made before the research too
  expect([typeTaskOf('jynx').words, typeTaskOf('caterpie').words]).toEqual(['Made friends on the Ranch', 'Made friends on the Ranch'])
  expect(typeTaskOf('jynx').tiers).toEqual([1, 3, 5])
  const pals = { 'caterpie+pidgey': PAL_MOMENTS, 'caterpie+rattata': PAL_MOMENTS - 1, 'metapod+rattata': PAL_MOMENTS }
  expect(taskOf(researchOf('caterpie', {}, { dex: {}, evolved: {}, records: {}, pals }), 'type').count).toBe(1)
  expect(taskOf(researchOf('caterpie', { n: { type: 4 } }, { dex: {}, evolved: {}, records: {}, pals }), 'type').count).toBe(4)
  expect(typeTaskOf('oddish').tiers).toEqual([1, 5, 15])
  expect([typeTaskOf('oddish').words, typeTaskOf('geodude').words, typeTaskOf('vulpix').words]).toEqual(['Tended the berries on the Ranch', 'Moved the rocks on the Ranch', 'Warmed the night by the campfire'])
  expect(keysOf('geodude')).toContain('type')
})

test('a task the weather turned off sets aside keeps its points, a gold star asking nothing of it while aside', () => {
  // Fifteen points, one of them from the rain
  const saved = { n: { seen: 1, caught: 3, pet: 5, berry: 1, win: 15, rain: 1, move: 1, level: 50, days: 30 } }
  fresh()
  expect(researchOf('pidgey', saved)).toMatchObject({ points: 15, done: true })
  fresh({ weatherOn: false })
  const aside = researchOf('pidgey', saved)
  expect(aside).toMatchObject({ points: 15, done: true })
  expect(aside.tasks.map((task: any) => task.key)).not.toContain('rain')
  // Every tier but the rain's: gold while the weather is off, not with it on
  const all = { seen: 1, caught: 10, night: 1, places: 3, pet: 30, berry: 15, level: 50, evolve: 1, days: 30, ranch: 15, win: 15, move: 15, oak: 10, chore: 15 }
  expect(researchOf('geodude', { n: all })).toMatchObject({ perfect: true })
  fresh()
  expect(researchOf('geodude', { n: all })).toMatchObject({ perfect: false })
  expect(researchOf('geodude', { n: { ...all, rain: 1 } })).toMatchObject({ perfect: true, points: 35 })
  // Cozy mode sets no task aside: the research doesn't show there
  fresh({ cozy: true })
  expect(keysOf('geodude')).toContain('win')
  expect(keysOf('geodude')).toContain('type')
})

test("a species' research counts its events and reads the save, each tier reached a point, 15 making it researched, every tier a gold star", () => {
  fresh()
  const facts = {
    dex: { oddish: { seen: 1, caught: 1, catches: 3 } },
    evolved: {},
    records: { oddish: { xp: xpAt(26), together: { days: 4 } } },
  }
  const oddish = researchOf('oddish', { n: { pet: 7, chore: 2, move: 1 } }, facts)
  expect(['seen', 'caught', 'pet', 'level', 'days', 'type', 'move'].map((key) => [key, taskOf(oddish, key).count, taskOf(oddish, key).reached])).toEqual([
    ['seen', 1, 1], ['caught', 3, 2], ['pet', 7, 1], ['level', 26, 1], ['days', 4, 1], ['type', 2, 1], ['move', 1, 1],
  ])
  expect(oddish).toMatchObject({ points: 8, level: 8, done: false, perfect: false })
  // Seven more tiers, researched, one short not; past fifteen the level stays at fifteen
  expect(researchOf('oddish', { n: { pet: 30, chore: 15, move: 5, berry: 5 } }, facts)).toMatchObject({ points: 15, level: 15, done: true })
  expect(researchOf('oddish', { n: { pet: 30, chore: 15, move: 5, berry: 1 } }, facts)).toMatchObject({ points: 14, level: 14, done: false })
  expect(researchOf('oddish', { n: { pet: 30, chore: 15, move: 15, berry: 15 } }, facts)).toMatchObject({ points: 17, level: RESEARCHED_AT, done: true, perfect: false })
  // A record of a form counts for its kind, the best of them
  const pikachu = researchOf('pikachu', {}, { dex: { pikachu: { seen: 1 } }, evolved: {}, records: { pikachu_female: { xp: xpAt(51) }, pikachu: { xp: xpAt(12) } } })
  expect(taskOf(pikachu, 'level')).toMatchObject({ count: 51, reached: 2 })
  // Evolved, as the evolutions saved say, of its kind or a form of it
  expect(taskOf(researchOf('pidgey', {}, { dex: {}, evolved: { pidgey: 'pidgeotto' }, records: {} }), 'evolve').count).toBe(1)
  expect(taskOf(researchOf('pidgey', {}, { dex: {}, evolved: { rattata: 'raticate' }, records: {} }), 'evolve').count).toBe(0)
  expect(taskOf(researchOf('pikachu', {}, { dex: {}, evolved: { pikachu_female: 'raichu' }, records: {} }), 'evolve').count).toBe(1)
  // Shiny only once caught so; Eevee's evolutions caught
  // No task asks for a shiny: the research brings them instead
  expect(keysOf('pidgey')).not.toContain('shiny')
  expect(taskOf(researchOf('eevee', {}, { dex: { vaporeon: { caught: 1 }, flareon: { seen: 1 }, jolteon: { caught: 2 } }, evolved: {}, records: {} }), 'fav').count).toBe(2)
  // An entry caught before catches were counted counts one
  expect(taskOf(researchOf('oddish', {}, { dex: { oddish: { seen: 1, caught: 1 } }, evolved: {}, records: {} }), 'caught').count).toBe(1)
})

test("what the save reads is kept at its best: a mon let go keeps its level's tiers, and without the save's facts the best kept stands", () => {
  fresh()
  const kept = { n: { level: 30, days: 12 } }
  const gone = researchOf('oddish', kept, { dex: { oddish: { seen: 1 } }, evolved: {}, records: {} })
  expect([taskOf(gone, 'level').count, taskOf(gone, 'days').count]).toEqual([30, 12])
  expect(taskOf(researchOf('oddish', kept), 'level').count).toBe(30)
  expect(taskOf(researchOf('oddish', kept), 'seen').count).toBe(0)
  // Only a save-read task is kept so; withBest writes what rose, and nothing for a kind never seen,
  // a record of it or not
  const facts = { dex: { oddish: { seen: 1, caught: 1, catches: 2 }, pidgey: { seen: 1 } }, evolved: {}, records: { oddish: { xp: xpAt(20), together: { days: 15 } }, haunter: { xp: xpAt(30) } } }
  const research = { oddish: entryOf(kept), rattata: entryOf({ n: { pet: 2 } }) }
  const best = withBest(research, facts)
  expect(best.oddish.n).toEqual({ level: 30, days: 15, seen: 1, caught: 2 })
  expect(best.pidgey.n).toEqual({ seen: 1 })
  expect(best.rattata).toBe(research.rattata)
  expect(Object.keys(best).sort()).toEqual(['oddish', 'pidgey', 'rattata'])
  expect(research.oddish.n).toEqual({ level: 30, days: 12 })
})

test('what was seen adds up: each event a count, one counted once a day once that day, each place caught at once; nothing it reads changed', () => {
  const saved = { oddish: entryOf({ n: { pet: 1 }, days: { ranch: '2026-11-19' }, places: ['Route 1'] }) }
  const next = withDue(saved, [
    { key: 'oddish', event: 'pet' },
    { key: 'oddish', event: 'pet' },
    { key: 'oddish', event: 'ranch', day: '2026-11-20' },
    { key: 'oddish', event: 'ranch', day: '2026-11-20' },
    { key: 'oddish', event: 'place', place: 'Route 1' },
    { key: 'oddish', event: 'place', place: 'Route 2' },
    { key: 'pidgey', event: 'ranch', day: '2026-11-19' },
    { key: 'pidgey', event: 'moon' },
    { key: 'oddish', event: 'perch' },
    { key: 'pidgey', event: 'perch', day: '2026-11-19' },
    // The signature move and the ways on the Ranch once a day, each task's day its own
    { key: 'pidgey', event: 'perch', day: '2026-11-19' },
    { key: 'oddish', event: 'move', day: '2026-11-20' },
    { key: 'oddish', event: 'move', day: '2026-11-20' },
    { key: 'oddish', event: 'chore', day: '2026-11-20' },
    { key: 'oddish', event: 'chore', day: '2026-11-20' },
    { key: 'oddish', event: 'chore', day: '2026-11-21' },
  ])
  expect(next.oddish).toEqual({ n: { pet: 3, ranch: 1, move: 1, chore: 2 }, places: ['Route 1', 'Route 2'], days: { ranch: '2026-11-20', move: '2026-11-20', type: '2026-11-21' } })
  // None of the events no task of its kind reads: the moon, and an oddish perching
  expect(next.pidgey).toEqual({ n: { ranch: 1, perch: 1 }, places: [], days: { ranch: '2026-11-19', type: '2026-11-19' } })
  expect(next.oddish.n.perch).toBeUndefined()
  expect(saved.oddish).toEqual({ n: { pet: 1 }, places: ['Route 1'], days: { ranch: '2026-11-19' } })
  // The places caught at count three for their tier
  expect(taskOf(researchOf('oddish', withDue(next, [{ key: 'oddish', event: 'place', place: 'Route 3' }]).oddish, { dex: {}, evolved: {}, records: {} }), 'places')).toMatchObject({ count: 3, reached: 1 })
  // A saved entry read whole, anything else left out
  expect(entryOf({ n: { pet: 2, bad: 'x', none: 0 }, places: ['A', 3], days: { ranch: 5, chore: '2026-11-20' } })).toEqual({ n: { pet: 2 }, places: ['A'], days: { chore: '2026-11-20' } })
  expect(entryOf(null)).toEqual({ n: {}, places: [], days: {} })
})

test("what the game sees is kept for the research: a kind's signature move by any mon of it, gen 1 kinds alone, and a catch's night, rain, and place", () => {
  fresh()
  sawMove('pikachu_female', { name: 'Thunderbolt' })
  sawMove('pikachu', { name: 'Quick Attack' })
  sawMove('pikachu', { effect: 'evolve' })
  researchSaw('pichu', 'pet')
  researchSaw('nidoran_male', 'mate')
  expect(due()).toEqual(['pikachu:move', 'nidoran_male:mate'])
  fresh({ nowMs: new Date(2026, 10, 20, 23).getTime(), rainUntil: 100, tick: 5 })
  sawCaught('pidgey', 'Route 1')
  expect(S.researchDue).toEqual([{ key: 'pidgey', event: 'night', day: '2026-11-20' }, { key: 'pidgey', event: 'rain', day: '2026-11-20' }, { key: 'pidgey', event: 'place', day: '2026-11-20', place: 'Route 1' }])
  fresh({ nowMs: new Date(2026, 10, 20, 21).getTime(), rainUntil: 100, tick: 100 })
  sawCaught('pidgey', null)
  expect(S.researchDue).toEqual([])
  // The weather off, no rain
  fresh({ nowMs: NOON, rainUntil: 100, tick: 5, weatherOn: false })
  sawCaught('pidgey', 'Route 1')
  expect(due()).toEqual(['pidgey:place'])
})

test("your mon's move, the signature one, is seen as it starts", () => {
  fresh({ mon: 'squirtle', x: 10, wild: null, attack: null })
  startAttack(movesOf('squirtle')[0])
  expect(due()).toEqual([])
  startAttack(signatureOf('squirtle'))
  expect(due()).toEqual(['squirtle:move'])
})

test("a task's line, the research's head, and a cell's mark", () => {
  fresh()
  const research = researchOf('oddish', { n: { pet: 7, move: 15 } }, { dex: { oddish: { seen: 1 } }, evolved: {}, records: {} })
  expect(taskLine(taskOf(research, 'pet'), 'oddish')).toBe('💗 Times petted  ●○○  7 / 15')
  expect(taskLine(taskOf(research, 'move'), 'oddish')).toBe('💥 Seen using Absorb  ●●●  15 ✓')
  expect(taskLine(taskOf(research, 'night'), 'oddish')).toBe('🌙 Caught at night  ○  0 / 1')
  expect(researchHead(research)).toBe('🔬 Research Lv. 5 / 15  ▰▰▰▰▰▱▱▱▱▱▱▱▱▱▱')
  expect(researchLines(research)[0]).toBe(researchHead(research))
  expect(researchLines(research).length).toBe(research.tasks.length + 1)
  expect(researchMark(research)).toBe('')
  expect(researchMark({ done: true, perfect: false })).toBe(' ★')
  expect(researchMark({ done: true, perfect: true })).toBe(' ⭐')
  expect(researchHead({ ...research, level: 15, done: true })).toBe('🔬 Research Lv. 15 / 15  ▰▰▰▰▰▰▰▰▰▰▰▰▰▰▰ ★')
  expect(researchHead({ ...research, level: 15, done: true, perfect: true })).toBe('🔬 Research Lv. 15 / 15  ▰▰▰▰▰▰▰▰▰▰▰▰▰▰▰ ⭐')
})

test('the ranks by the kinds researched, and the counts Professor Oak speaks of', () => {
  expect([0, 1, 9, 10, 24, 25, 50, 99, 100, 150, 151].map((n) => rankOf(n)?.name ?? null)).toEqual([
    null, 'Research Assistant', 'Research Assistant', 'Field Researcher', 'Field Researcher', 'Senior Researcher', 'Lead Researcher', 'Lead Researcher', "Professor Oak's Right Hand", "Professor Oak's Right Hand", 'Pokédex Scholar',
  ])
  expect(RESEARCH_MILESTONES).toEqual([10, 25, 50, 100, 151])
})

test('every word of the research has its Polish', () => {
  const missing: string[] = []
  const need = (text: string) => {
    if (!Object.hasOwn(PL, text)) missing.push(text)
  }
  for (const cozy of [false, true]) {
    fresh({ cozy })
    for (const key of DEX) for (const task of tasksOf(key)) need(task.words)
  }
  for (const rank of RESEARCH_RANKS) need(rank.name)
  expect(missing).toEqual([])
})

// A mon researched: seen, caught ten times, petted 30 times, and the like, past fifteen points
const DONE = { n: { seen: 1, caught: 10, pet: 30, berry: 15, level: 50, days: 30, win: 15 } }

test("the day's assignment, reached as the research is saved, is told done and rewarded once", async () => {
  fresh({ stats: { pidgey: { xp: xpAt(20) } } })
  const { $, data, toasts } = store({ dex: { pidgey: { seen: 1, caught: 1 } }, research: { pidgey: { n: { seen: 1, pet: 4 } } }, labTask: { day: '2026-11-20', key: 'pidgey', task: 'pet', target: 5 }, bag: {} })
  researchSaw('pidgey', 'pet')
  await settleResearch($)
  await settled()
  expect(data.get('labTask')).toMatchObject({ key: 'pidgey', done: true })
  expect(toasts.filter((text) => text.includes("Professor Oak's assignment done: Pidgey"))).toHaveLength(1)
  expect(Object.values(data.get('bag')).reduce((n: number, k: any) => n + k, 0)).toBe(1)
  researchSaw('pidgey', 'pet')
  await settleResearch($)
  await settled()
  expect(toasts.filter((text) => text.includes("Professor Oak's assignment done"))).toHaveLength(1)
  expect(Object.values(data.get('bag')).reduce((n: number, k: any) => n + k, 0)).toBe(1)
  flushToasts($)
})

test('a research key of the wrong kind is read as none yet, its first save as quiet as a new one', async () => {
  for (const wrong of ['garbage', 7, [], { a: 1 }]) {
    fresh({ stats: { pidgeotto: { xp: xpAt(30), together: { days: 12 } }, pidgey: { xp: xpAt(30), together: { days: 12 } } } })
    const { $, data, toasts } = store({ research: wrong, dex: { pidgey: { seen: 1, caught: 1, catches: 3, shiny: true }, pidgeotto: { seen: 2, caught: 2 } }, evolved: { pidgey: 'pidgeotto' } })
    for (const event of ['pet', 'pet', 'pet', 'pet', 'pet', 'berry', 'win', 'move', 'perch', 'ranch', 'night', 'rain']) researchSaw('pidgey', event)
    await settleResearch($)
    await settled()
    expect(toasts).toEqual([])
    expect(data.get('research').pidgey.n.pet).toBe(5)
  }
})

test('the first save of the research reads what the save knows, telling none of it; what is seen after is added, a kind researched told once, and ten of them by Professor Oak', async () => {
  fresh({ stats: { pidgeotto: { xp: xpAt(30), together: { days: 12 } }, pidgey: { xp: xpAt(30), together: { days: 12 } } } })
  const { $, data, toasts } = store({ dex: { pidgey: { seen: 1, caught: 1, catches: 3, shiny: true }, pidgeotto: { seen: 2, caught: 2 } }, evolved: { pidgey: 'pidgeotto' } })
  await settleResearch($)
  await settled()
  expect(data.get('research')).toEqual({
    pidgey: { n: { seen: 1, caught: 3, level: 30, evolve: 1, days: 12 }, places: [], days: {} },
    pidgeotto: { n: { seen: 1, caught: 1, level: 30, days: 12 }, places: [], days: {} },
  })
  expect(toasts).toEqual([])
  expect(data.get('journal') ?? []).toEqual([])
  // Pets, a berry, a battle, Gust seen, a perch, a day on the Ranch, and a catch at night in the rain
  // bring Pidgey to fifteen points: told, in the Journal too, and a Rare Candy with it
  for (const event of ['pet', 'pet', 'pet', 'pet', 'pet', 'berry', 'win', 'move', 'perch', 'ranch', 'night', 'rain']) researchSaw('pidgey', event)
  await settleResearch($)
  await settled()
  await journalSettled()
  flushToasts($)
  expect(researchOf('pidgey', data.get('research').pidgey).points).toBe(15)
  expect(toasts).toEqual(['🔬 Pidgey is researched! Its Pokédex entry shows a ★, and its shinies come twice as often.', 'You found a Rare Candy for researching Pidgey! The Bag tab holds it.'])
  expect(data.get('journal').filter((e: any) => e.kind === 'research').map((e: any) => [e.text, e.mon])).toEqual([['Researched Pidgey', 'pidgey']])
  expect(bagOf(data.get('bag'))['Rare Candy']).toBe(1)
  expect(S.researchDue).toEqual([])
  // Nothing new, nothing told again nor written
  data.set('research', { ...data.get('research'), marker: true })
  await settleResearch($)
  flushToasts($)
  expect(toasts.length).toBe(2)
  expect(data.get('research').marker).toBe(true)
  // Nine more a berry short, researched at once: the tenth Professor Oak speaks of
  const nine = ['rattata', 'spearow', 'ekans', 'sandshrew', 'oddish', 'paras', 'venonat', 'diglett', 'meowth']
  data.set('research', { ...data.get('research'), ...Object.fromEntries(nine.map((key) => [key, { n: { caught: 10, pet: 30, berry: 14, days: 30, win: 5 } }])) })
  await settleResearch($)
  expect(researchedKeys(data.get('research'))).toEqual(['pidgey'])
  for (const key of nine) researchSaw(key, 'berry')
  await settleResearch($)
  await settled()
  expect(data.get('loreTold')).toEqual(['research10'])
  expect(researchedKeys(data.get('research')).length).toBe(10)
  flushToasts($)
  // More than a few at once, in one toast
  expect(toasts.filter((text) => text.startsWith('🔬')).slice(1)).toEqual(['🔬 9 kinds researched: ' + nine.map((key) => key[0].toUpperCase() + key.slice(1)).join(', ') + '!'])
  expect(bagOf(data.get('bag'))['Rare Candy']).toBe(10)
  // Never told again, ten or more as it stays
  researchSaw('pidgey', 'pet')
  await settleResearch($)
  await settled()
  expect(data.get('loreTold')).toEqual(['research10'])
})

test("this session's saves of the research go one after another, none losing another's; the Pokédex drawn again only as what it shows changed", async () => {
  fresh()
  const { $, data } = store({ dex: { pidgey: { seen: 1 } }, research: { pidgey: { n: { seen: 1 } } } })
  researchSaw('pidgey', 'pet')
  const first = settleResearch($)
  researchSaw('pidgey', 'pet')
  const second = settleResearch($)
  await Promise.all([first, second])
  expect(data.get('research').pidgey.n.pet).toBe(2)
  // With another kind opened, a pet more changes nothing the Pokédex shows; a ★ newly shown does
  const draws = () => S.tabDraws.get('pokedex') ?? 0
  S.dexPicked = 'rattata'
  researchSaw('pidgey', 'pet')
  await settleResearch($)
  const before = draws()
  researchSaw('pidgey', 'pet')
  await settleResearch($)
  expect(draws()).toBe(before)
  data.set('research', { pidgey: { n: { seen: 1, pet: 30, berry: 14, move: 15, level: 50, days: 30 }, days: DAYS } })
  researchSaw('pidgey', 'berry')
  await settleResearch($)
  expect(researchedKeys(data.get('research'))).toEqual(['pidgey'])
  expect(draws()).toBe(before + 1)
  // Pidgey opened, its counts show, so a battle won more draws it again; a pet past its last tier
  // changes nothing
  S.dexPicked = 'pidgey'
  researchSaw('pidgey', 'win')
  await settleResearch($)
  expect(draws()).toBe(before + 2)
  researchSaw('pidgey', 'pet')
  await settleResearch($)
  expect(draws()).toBe(before + 2)
  researchSaw('pidgey', 'win')
  await settleResearch($)
  expect(draws()).toBe(before + 3)
  flushToasts($)
})

test('a kind with every tier reached is told with a gold star', async () => {
  fresh()
  const { $, data, toasts } = store({ dex: { caterpie: { seen: 1, caught: 1, catches: 10, shiny: true } } })
  const all = { seen: 1, caught: 10, night: 1, rain: 1, places: 3, pet: 30, berry: 15, level: 50, evolve: 1, days: 30, ranch: 15, win: 15, move: 15, oak: 10, type: 4, told: 1 }
  data.set('research', { caterpie: { n: all, days: DAYS } })
  await settleResearch($)
  expect(perfectKeys(data.get('research'))).toEqual([])
  const candy = bagOf(data.get('bag'))['Rare Candy'] ?? 0
  // Its fifth friend on the Ranch
  data.set('ranchPals', { 'caterpie+pidgey': 20, 'caterpie+rattata': 20, 'caterpie+spearow': 20, 'caterpie+ekans': 20, 'caterpie+oddish': 20 })
  await settleResearch($)
  await settled()
  await journalSettled()
  flushToasts($)
  expect(perfectKeys(data.get('research'))).toEqual(['caterpie'])
  expect(toasts.filter((text) => !text.startsWith('You found'))).toEqual(['⭐ Every research task of Caterpie done! Its shinies come four times as often.'])
  // A Rare Candy for it, no evolution stone from 1.4.5
  expect(bagOf(data.get('bag'))['Rare Candy']).toBe(candy + 1)
  expect(Object.keys(bagOf(data.get('bag'))).filter((item) => STONES.includes(item))).toEqual([])
  expect(data.get('research').caterpie.n.told).toBe(2)
  // More after, nothing told again
  const told = toasts.length
  researchSaw('caterpie', 'pet')
  await settleResearch($)
  flushToasts($)
  expect(toasts.length).toBe(told)
})

test("a kind researched as the research is first saved is told by no one", async () => {
  // Eevee caught ten times, at Lv. 50, 30 days with you, evolved, its three evolutions caught, and
  // five friends on the Ranch: fifteen points and more from the save alone
  fresh({ stats: { eevee: { xp: xpAt(50), together: { days: 30 } } } })
  const caught = { seen: 1, caught: 1, catches: 10 }
  const pals = Object.fromEntries(['pidgey', 'rattata', 'spearow', 'ekans', 'oddish'].map((name) => ['eevee+' + name, PAL_MOMENTS]))
  const { $, data, toasts } = store({ dex: { eevee: caught, vaporeon: caught, jolteon: caught, flareon: caught }, evolved: { eevee: 'vaporeon' }, ranchPals: pals })
  await settleResearch($)
  expect(researchedKeys(data.get('research'))).toEqual(['eevee'])
  researchSaw('eevee', 'pet')
  await settleResearch($)
  await settled()
  flushToasts($)
  expect(data.get('research').eevee.n.pet).toBe(1)
  expect(data.get('loreTold') ?? []).toEqual([])
  expect(toasts).toEqual([])
})

test('a restore under way, or landed since the research was read, has nothing written over it', async () => {
  fresh({ restoredSeen: null })
  const { $, data } = store({ dex: { pidgey: { seen: 1 } }, [RESTORED_AT_KEY]: { restoring: NOON } })
  researchSaw('pidgey', 'pet')
  await settleResearch($)
  expect(data.has('research')).toBe(false)
  // The seen is dropped, never saved over the backup put back
  expect(S.researchDue).toEqual([])
  // One landing between the read and the write
  data.delete(RESTORED_AT_KEY)
  const get = $.store.get
  let reads = 0
  $.store.get = async (key: string) => {
    if (key === RESTORED_AT_KEY && ++reads === 3) data.set(RESTORED_AT_KEY, { restoring: NOON })
    return get(key)
  }
  await settleResearch($)
  expect(data.has('research')).toBe(false)
})

test('/pokemon research tells a mon\'s tasks, or the research in short; one not seen, not known, or before the Pokédex opens, says so', async ($, on) => {
  const research = { pidgey: { n: { pet: 6 } }, rattata: DONE }
  const { saved } = await startedWith($, on, { dex: { pidgey: { seen: 1, caught: 1 }, rattata: { seen: 1, caught: 1 } }, research })
  const text = await run($, 'research pidgey')
  expect(text.split('\n').slice(0, 2)).toEqual(['Pidgey', '🔬 Research Lv. 3 / 15  ▰▰▰▱▱▱▱▱▱▱▱▱▱▱▱'])
  expect(text).toContain('💗 Times petted  ●○○  6 / 15')
  expect(text).toContain('🕊️ Perched on the barn or a treetop  ○○○  0 / 1')
  expect(text).toContain('💥 Seen using Gust  ○○○  0 / 1')
  expect(await run($, 'research pidgeotto')).toBe('Pidgeotto: not seen yet, so its research waits.')
  expect(await run($, 'research foo')).toBe('Unknown mon "foo". See /pokemon list for every mon.')
  expect(await run($, 'research pichu')).toBe("Pichu isn't in the Pokédex. Only gen 1 mons appear in the wild.")
  expect((await run($, 'research')).split('\n')).toEqual([
    '🔬 Researched 1 of 151 kinds, every task done for 0.',
    'Your rank: Research Assistant.',
    'Nearest: Pidgey 3/15.',
    '/pokemon research <mon> shows its tasks.',
  ])
  expect(saved.loreTold).toContain('research')
})

test('/pokemon research waits for Trainer Lv. 4, after the Pokédex, and is set aside in Cozy mode', async ($, on) => {
  await startedWith($, on, { mode: 'trainer', trainerLevel: 3, dex: { pidgey: { seen: 1 } } })
  expect(await run($, 'research pidgey')).toBe('🔒 That opens at Trainer Lv. 4. /pokemon trainer shows what each level opens.')
  expect(await run($, 'dex pidgey')).not.toContain('🔒')
  await run($, 'mode cozy')
  expect(await run($, 'research')).toBe('The research tasks are set aside in Cozy mode. /pokemon mode trainer brings them back as they were.')
})

test("the Pokédex marks a kind researched with a ★, one with every tier a ⭐, and a mon opened shows its research, Professor Oak telling of it the first time", async ($, on) => {
  const all = { seen: 1, caught: 10, shiny: 1, night: 1, rain: 1, places: 3, pet: 30, berry: 15, level: 50, evolve: 1, days: 30, ranch: 15, win: 15, move: 15, oak: 10, perch: 15 }
  const research = { pidgey: { n: all }, rattata: DONE }
  const { saved, clock } = await startedWith($, on, { dex: { pidgey: { seen: 1, caught: 1 }, rattata: { seen: 1, caught: 1 }, spearow: { seen: 1 } }, research })
  const view = await mount($, 'pokedex', 'Pokédex')
  const drawn = textOf(await view.drawn())
  expect(drawn).toContain('#016 ⭐')
  expect(drawn).toContain('#019 ★')
  expect(drawn).not.toContain('#021 ★')
  await clickSpot(view, 'dex-pick-rattata')
  await clock.advance(100)
  const opened = textOf(await view.drawn())
  expect(opened).toContain('🔬 Research Lv. 15 / 15  ▰▰▰▰▰▰▰▰▰▰▰▰▰▰▰ ★')
  expect(opened).toContain('💗 Times petted\n●●●\n30 ✓')
  // Each task's words in a column as wide as the widest, its dots after it, and the entry, the
  // research, and the types each framed
  const nodes = nodesOf(await view.drawn())
  const labels = nodes.filter((n: any) => n.type === 'Box' && n.props?.width && textOf(n).match(/^\S+ (Times petted|Seen using Hyper Fang)$/))
  expect(labels.map((n: any) => n.props.width)).toEqual([labels[0].props.width, labels[0].props.width])
  // The widest's cells and two to spare, its emoji two cells; free to give way in a narrow pane
  expect(labels[0].props.width).toBe(cellsOf('🐾 Made friends on the Ranch') + 2)
  expect(labels[0].props.width).toBe('Made friends on the Ranch'.length + 5)
  expect(labels.every((n: any) => n.props.flexShrink === undefined)).toBe(true)
  const frames = nodes.filter((n: any) => n.type === 'Box' && n.props?.borderStyle === 'round' && n.props.borderColor === 'inactive')
  expect(frames.some((n: any) => textOf(n).startsWith('#019 Rattata'))).toBe(true)
  expect(frames.some((n: any) => textOf(n).startsWith('🔬 Research Lv.'))).toBe(true)
  expect(saved.loreTold).toContain('research')
  // Pidgey's widest words lead with a dove drawn two cells wide, its variation selector none
  await clickSpot(view, 'dex-pick-pidgey')
  await clock.advance(100)
  const perch = nodesOf(await view.drawn()).find((n: any) => n.type === 'Box' && n.props?.width && textOf(n).endsWith('Perched on the barn or a treetop'))
  expect(perch.props.width).toBe('Perched on the barn or a treetop'.length + 5)
})

test('the research in short counts the kinds researched and those with every task, and lists the nearest, five at most', () => {
  fresh()
  const research = Object.fromEntries(['pidgey', 'rattata', 'spearow', 'ekans', 'sandshrew', 'oddish', 'paras'].map((key, i) => [key, entryOf({ n: { pet: [5, 15, 30, 30, 30, 30, 30][i], berry: i } })]))
  const lines = researchSummary({ ...research, mew: entryOf(DONE) }, { dex: {}, evolved: {}, records: {} })
  expect(lines[0]).toBe('🔬 Researched 1 of 151 kinds, every task done for 0.')
  // The most points first, ties in the Pokédex's order
  expect(lines[2]).toBe('Nearest: Oddish 5/15, Paras 5/15, Spearow 4/15, Ekans 4/15, Sandshrew 4/15.')
  expect(researchSummary({}, { dex: {}, evolved: {}, records: {} })).toEqual(['🔬 Researched 0 of 151 kinds, every task done for 0.', '/pokemon research <mon> shows its tasks.'])
})

test('the research is saved once a minute as the session runs, a pet on the way counted, and what was seen last as the session ends', async ($, on) => {
  on('session.end', () => ({ sessionId: 's' }))
  const { saved, clock } = await startedWith($, on, { dex: { haunter: { seen: 1, caught: 1 } } })
  await clock.advance(61000)
  expect(saved.research.haunter.n).toMatchObject({ seen: 1, caught: 1, level: 27 })
  await run($, 'pet')
  await clock.advance(61000)
  expect(saved.research.haunter.n.pet).toBe(1)
  await run($, 'pet')
  await clock.advance(10000)
  expect(saved.research.haunter.n.pet).toBe(1)
  await $.session.end({ reason: 'other' })
  expect(saved.research.haunter.n.pet).toBe(2)
})

test("the Trainer Card names your rank of research, and its records count the kinds researched", async ($, on) => {
  const ten = ['pidgey', 'rattata', 'spearow', 'ekans', 'sandshrew', 'oddish', 'paras', 'venonat', 'diglett', 'meowth']
  await startedWith($, on, { research: Object.fromEntries(ten.map((key) => [key, DONE])), trainer: 'Ash' })
  const card = textOf(await (await mount($, 'card', 'Trainer Card')).drawn())
  expect(card).toContain('🔬 Field Researcher')
  expect(card).toContain('Researched\n10 / 151')
})

test('a Trainer Card with no kind researched names no rank', async ($, on) => {
  await startedWith($, on, { research: { pidgey: { n: { pet: 5 } } }, trainer: 'Ash' })
  const card = textOf(await (await mount($, 'card', 'Trainer Card')).drawn())
  expect(card).not.toContain('🔬')
  expect(card).toContain('Researched\n0 / 151')
})

test("25 kinds researched earn a researcher's field coat, a top in khaki with its tails to the knees", async () => {
  fresh({ outfitFacts: null })
  const { $, data } = store({ research: Object.fromEntries(DEX.slice(0, 24).map((key) => [key, DONE])) })
  await readOutfitFacts($)
  expect(isEarned('research')).toBe(false)
  expect(nextToEarn(Infinity).find((goal: any) => goal.name === "A researcher's field coat")).toMatchObject({ have: 24, need: 25 })
  data.set('research', Object.fromEntries(DEX.slice(0, 25).map((key) => [key, DONE])))
  await readOutfitFacts($)
  expect(isEarned('research')).toBe(true)
  expect(OUTFITS.research).toEqual(['top:fieldcoat'])
  const tops = LOOK_PARTS.find(([part]) => part === 'top')[2]
  expect(choicesOpen('top', tops, []).map(([value]) => value)).not.toContain('fieldcoat')
  expect(choicesOpen('top', tops, ['research']).map(([value]) => value)).toContain('fieldcoat')
  // The jacket's pixels khaki, and the legs under the torso too, down to the knees
  const body = (top: string, size: string) => trainerStamps({ ...DEFAULT_LOOK, cap: 'none', top }, size).find((s: any) => s.rows.some((row: string) => /[jq]/.test(row))).rows
  const coat = body('fieldcoat', 'big')
  expect(coat.slice(14, 22).every((row: string) => row.includes('q') && !row.includes('j'))).toBe(true)
  expect(coat.slice(22, 27).every((row: string) => row.startsWith('....qqqqq') && row.endsWith('qqqqq....'))).toBe(true)
  expect(coat[27]).not.toContain('q')
  // A pocket each side, two rows tall
  expect(coat.filter((row: string) => row[8] === 'Q' && row[15] === 'Q').length).toBe(2)
  expect(body('fieldcoat', 'small').slice(11, 13).every((row: string) => row.includes('q'))).toBe(true)
  expect(body('fieldcoat', 'small')[13]).not.toContain('q')
})

test("a wild foe's move and a buddy's are seen as they start, its kind's signature one for its research", () => {
  // A foe picks among its moves that reach: Pidgey's Gust seen each time it's picked, never Abra's
  // Confusion, its signature being Teleport
  expect(movesOf('abra').filter(aimsAhead).map((move) => move.name)).toEqual(['Confusion'])
  for (const mon of ['pidgey', 'abra']) {
    fresh({ mon: 'haunter', variant: 'default', stats: { haunter: { xp: 125 } }, foesFight: true, attack: null })
    let picked = 0
    for (let k = 0; k < 40; k++) {
      S.wild = { mon, variant: 'default', phase: 'battle', hp: 10, foeNextAt: 0 }
      stepDefense(store().$)
      if (S.wild.attack.move.name === SIGNATURE_MOVES[mon]) picked++
    }
    expect(due()).toEqual(Array(picked).fill(mon + ':move'))
    if (mon === 'pidgey') expect(picked).toBeGreaterThan(0)
  }
  fresh({ wild: null, buddies: [] })
  const buddy = { name: 'squirtle', slot: 0, crew: [], shown: true }
  startBuddyAttack(buddy, movesOf('squirtle')[0])
  expect(due()).toEqual([])
  startBuddyAttack(buddy, signatureOf('squirtle'))
  expect(due()).toEqual(['squirtle:move'])
})

test('a wild mon caught is seen caught at night and where it was caught', async ($, on) => {
  const saved: Record<string, any> = {}
  const { clock, toasts } = await inBattle($, on, saved)
  await wearOut($, clock, toasts)
  await run($, 'catch')
  await clock.advance(70000)
  expect(toasts).toContain('Gotcha! Pidgey was caught! It joined your box.')
  // The session's clock starts at midnight, by the test's own zone at night or not
  const hour = new Date(0).getHours()
  expect(saved.research.pidgey.n.night).toBe(hour >= 22 || hour < 6 ? 1 : undefined)
  expect(saved.research.pidgey.places).toEqual(saved.dex.pidgey.caughtAt ? [saved.dex.pidgey.caughtAt] : [])
})

test('on the scene a pet and a favorite berry eaten are seen for the research, another berry not', async () => {
  fresh({ mon: 'haunter', stats: { haunter: { xp: 125 } }, owed: [], paying: 0, pettingFills: null, buddies: [], quests: null })
  const { $ } = store({ stats: { haunter: { xp: 125 } } })
  const other = BERRIES.find((berry) => berry.name !== favoriteBerryOf('haunter')).name
  S.owed.push(fedOwed('haunter', 1, null, favoriteBerryOf('haunter')), fedOwed('haunter', 1, null, other), { name: 'haunter', happiness: 5, friendship: 3 })
  stepOwed($)
  await settled()
  expect(due()).toEqual(['haunter:pet', 'haunter:berry'])
})

test("a kind researched comes shiny twice as often, one with every tier four times", () => {
  fresh()
  const research = { pidgey: DONE, rattata: { n: { pet: 5 } }, caterpie: { n: { seen: 1, caught: 10, night: 1, rain: 1, places: 3, pet: 30, berry: 15, level: 50, evolve: 1, days: 30, ranch: 15, win: 15, move: 15, oak: 10, type: 5 } } }
  expect(['pidgey', 'rattata', 'caterpie', 'oddish'].map((key) => researchRolls(research, key))).toEqual([1, 0, 3, 0])
  // Each roll another 1 in 128 on top of the wild mon's own: none for a kind not researched
  const pick = { variant: 'default' }
  const under = (rolls: number) => () => SHINY_ODDS * (rolls - 0.5)
  expect(shinyRolled(pick, {}, under(1), researchRolls(research, 'rattata'))).toBe(false)
  expect(shinyRolled(pick, {}, under(1), researchRolls(research, 'pidgey'))).toBe(true)
  expect(shinyRolled(pick, {}, under(3), researchRolls(research, 'pidgey'))).toBe(false)
  expect(shinyRolled(pick, {}, under(3), researchRolls(research, 'caterpie'))).toBe(true)
})

test('a wild mon gets the rolls of the research as last saved', async () => {
  fresh()
  const { $, data } = store({ research: { pidgey: DONE } })
  expect([await researchRollsOf($, 'pidgey'), await researchRollsOf($, 'rattata')]).toEqual([1, 0])
  data.delete('research')
  expect(await researchRollsOf($, 'pidgey')).toBe(0)
})

test('each tier of the research reached is a point of Trainer XP from the Trainer level that opens it, Cozy mode setting it aside till another mode is back', () => {
  fresh()
  const save = { trainerLevel: 4, research: { pidgey: DONE, rattata: { n: { pet: 5 } } } }
  const points = researchOf('pidgey', DONE).points + researchOf('rattata', { n: { pet: 5 } }).points
  expect(points).toBe(20)
  expect(trainerXp(save) - trainerXp({ trainerLevel: 4 })).toBe(points * RESEARCH_XP)
  expect(trainerXp({ ...save, trainerLevel: 3 })).toBe(trainerXp({ trainerLevel: 3 }))
  expect(trainerXp({ ...save, mode: 'cozy' })).toBe(trainerXp({ trainerLevel: 4 }))
  expect(trainerXp({ ...save, mode: 'free' })).toBe(trainerXp(save))
  expect(TRAINER_KEYS).toContain('research')
  expect(TRAINER_KEYS).toContain('mode')
})

test('a special mon, never shiny of its own, comes shiny by its research alone: one roll researched, three with every tier', async () => {
  fresh()
  const all = { seen: 1, caught: 1, pet: 30, berry: 15, level: 50, days: 30, ranch: 15, win: 15, move: 15, oak: 10, blink: 15 }
  const { $ } = store({ research: { snorlax: DONE, mewtwo: { n: all } } })
  const snorlax = { mon: 'snorlax', key: 'snorlax', variant: 'default', asleep: true }
  const under = (rolls: number) => () => SHINY_ODDS * (rolls - 0.5)
  expect(await researchShiny($, snorlax, under(1))).toEqual({ ...snorlax, variant: 'shiny' })
  expect((await researchShiny($, snorlax, under(2))).variant).toBe('default')
  expect((await researchShiny($, { mon: 'lapras', key: 'lapras', variant: 'default' }, () => 0)).variant).toBe('default')
  expect(researchOf('mewtwo', { n: all }).perfect).toBe(true)
  expect((await researchShiny($, { mon: 'mewtwo', key: 'mewtwo', variant: 'default' }, under(3))).variant).toBe('shiny')
  // How each kind's research brings its shinies; Ditto, only ever in another's guise, none
  expect(['pidgey', 'snorlax', 'mewtwo', 'charizard', 'hitmonlee', 'ditto'].map(shinyWay)).toEqual(['wild', 'special', 'special', 'none', 'none', 'none'])
})

test('a special mon comes shiny by its research alone wherever it comes, its own rolls and the Shiny Charm none; any other by both', async () => {
  fresh()
  const charm = Object.fromEntries(DEX.map((key) => [key, { seen: 1, caught: 1 }]))
  const { $, data } = store({ research: {} })
  const pick = (key: string) => ({ mon: key, key, variant: 'default' })
  const under = (rolls: number) => () => SHINY_ODDS * (rolls - 0.5)
  // A legend at its place, or Dratini by the rod: never shiny unresearched, however many rolls of its own
  expect(await shinyRoll($, pick('zapdos'), charm, { own: 5, random: () => 0 })).toBe(false)
  expect(await shinyRoll($, pick('dratini'), charm, { random: () => 0 })).toBe(false)
  data.set('research', { zapdos: DONE })
  expect(await shinyRoll($, pick('zapdos'), charm, { own: 5, random: under(1) })).toBe(true)
  expect(await shinyRoll($, pick('zapdos'), charm, { own: 5, random: under(2) })).toBe(false)
  // Any other: its own rolls, the research's, and the Charm's two
  expect(await shinyRoll($, pick('pidgey'), {}, { own: 1, random: under(1) })).toBe(true)
  expect(await shinyRoll($, pick('pidgey'), {}, { own: 1, random: under(2) })).toBe(false)
  expect(await shinyRoll($, pick('pidgey'), charm, { own: 1, random: under(3) })).toBe(true)
  data.set('research', { pidgey: DONE })
  expect(await shinyRoll($, pick('pidgey'), charm, { own: 1, random: under(4) })).toBe(true)
})

test("a kind's toasts say what its research does for its shinies: more often in the wild, at all for a special one, nothing for one never wild", async () => {
  fresh()
  const short = { n: { caught: 1, pet: 30, berry: 15, level: 50, days: 30, win: 5 } }
  const { $, data, toasts } = store({ research: { snorlax: short, charizard: short, pidgey: { n: { caught: 10, pet: 30, berry: 14, days: 30, win: 5 } } } })
  for (const key of ['snorlax', 'charizard', 'pidgey']) researchSaw(key, key === 'pidgey' ? 'berry' : 'move')
  await settleResearch($)
  await settled()
  flushToasts($)
  expect(toasts.filter((text) => text.startsWith('🔬'))).toEqual([
    '🔬 Charizard is researched! Its Pokédex entry shows a ★.',
    '🔬 Pidgey is researched! Its Pokédex entry shows a ★, and its shinies come twice as often.',
    '🔬 Snorlax is researched! Its Pokédex entry shows a ★, and one may come shiny now.',
  ])
  expect(bagOf(data.get('bag'))['Rare Candy']).toBe(3)
})

test("a kind's rewards before the Bag opens are owed, handed over once it does", async () => {
  // Trainer Lv. 4 opens the research, Lv. 5 the Bag
  fresh({ trainerLevel: 4 })
  const { $, data } = store({ research: { pidgey: { n: { caught: 10, pet: 30, berry: 14, days: 30, win: 5 } }, rattata: { n: { caught: 10, pet: 30, berry: 14, days: 30, win: 5 } } } })
  researchSaw('pidgey', 'berry')
  researchSaw('rattata', 'berry')
  await settleResearch($)
  await settled()
  expect(data.get('bag') ?? null).toBeNull()
  expect(data.get('itemsOwed')).toEqual([{ item: 'Rare Candy', from: 'for researching Pidgey' }, { item: 'Rare Candy', from: 'for researching Rattata' }])
  flushToasts($)
})

test('many kinds researched at once are told in one toast and one line of the Journal, their items given together', async () => {
  fresh()
  const five = ['pidgey', 'rattata', 'spearow', 'ekans', 'sandshrew']
  const { $, data, toasts } = store({ research: Object.fromEntries(five.map((key) => [key, { n: { caught: 10, pet: 30, berry: 14, days: 30, win: 5 } }])) })
  for (const key of five) researchSaw(key, 'berry')
  await settleResearch($)
  await settled()
  await journalSettled()
  flushToasts($)
  expect(toasts).toEqual(['🔬 5 kinds researched: Pidgey, Rattata, Spearow, Ekans, Sandshrew!', 'You found Rare Candy ×5 for your research! The Bag tab holds them.'])
  expect(data.get('journal').map((e: any) => [e.kind, e.text])).toEqual([['research', '🔬 5 kinds researched: Pidgey, Rattata, Spearow, Ekans, Sandshrew!'], ['item', 'Found Rare Candy ×5 for your research']])
  expect(bagOf(data.get('bag'))['Rare Candy']).toBe(5)
  // Three told one by one, each with its own
  const three = store({ research: Object.fromEntries(five.slice(0, 3).map((key) => [key, { n: { caught: 10, pet: 30, berry: 14, days: 30, win: 5 } }])) })
  for (const key of five.slice(0, 3)) researchSaw(key, 'berry')
  await settleResearch(three.$)
  await settled()
  flushToasts(three.$)
  expect(three.toasts.filter((text) => text.startsWith('🔬')).length).toBe(3)
  expect(three.toasts.filter((text) => text.startsWith('You found a Rare Candy for researching')).length).toBe(3)
  expect(bagOf(three.data.get('bag'))['Rare Candy']).toBe(3)
})

test('a kind told by another session between the read and the write is told by this one no more', async () => {
  fresh()
  const { $, data, toasts } = store({ research: { pidgey: { n: { caught: 10, pet: 30, berry: 14, days: 30, win: 5 } } } })
  researchSaw('pidgey', 'berry')
  const get = $.store.get
  let reads = 0
  $.store.get = async (key: string) => {
    // The other session's save lands just after this one's first read
    if (key === 'research' && ++reads === 2) data.set('research', { pidgey: { n: { caught: 10, pet: 30, berry: 15, told: 1 } } })
    return get(key)
  }
  await settleResearch($)
  await settled()
  flushToasts($)
  expect(toasts).toEqual([])
  expect(data.get('bag') ?? null).toBeNull()
  // Its berry, past the last tier now, counts no more on top of the other's
  expect(data.get('research').pidgey.n).toMatchObject({ berry: 15, told: 1 })
})

test("a task's count stops at its last tier, so a night owl's ways change the save no more", () => {
  const full = withDue({ pidgey: entryOf({ n: { perch: 15 } }) }, [{ key: 'pidgey', event: 'perch' }])
  expect(full.pidgey.n.perch).toBe(15)
  expect(withDue({ pidgey: entryOf({ n: { perch: 14 } }) }, [{ key: 'pidgey', event: 'perch' }]).pidgey.n.perch).toBe(15)
  // An event two tasks count goes on while either still wants it
  expect(withDue({ machop: entryOf({ n: { spar: 15 } }) }, [{ key: 'machop', event: 'train' }]).machop.n.train).toBe(undefined)
  expect(withDue({ machop: entryOf({ n: { spar: 10 } }) }, [{ key: 'machop', event: 'train' }]).machop.n.train).toBe(1)
})

test('a gold star once reached stays, whatever tasks the weather brings back after, its Rare Candy given once', async () => {
  fresh({ weatherOn: false })
  const { $, data, toasts } = store({ dex: { caterpie: { seen: 1, caught: 1, catches: 10 } } })
  const all = { seen: 1, caught: 10, night: 1, places: 3, pet: 30, berry: 15, level: 50, evolve: 1, days: 30, ranch: 15, win: 15, move: 15, oak: 10, type: 4, told: 1 }
  data.set('research', { caterpie: { n: all, days: DAYS } })
  data.set('ranchPals', { 'caterpie+pidgey': 20, 'caterpie+rattata': 20, 'caterpie+spearow': 20, 'caterpie+ekans': 20, 'caterpie+oddish': 20 })
  await settleResearch($)
  await settled()
  expect(data.get('research').caterpie.n.perfect).toBe(1)
  const candy = bagOf(data.get('bag'))['Rare Candy']
  // The weather back on brings the rain's task back: still gold, and a catch in the rain after
  // brings nothing again
  fresh()
  expect(researchOf('caterpie', data.get('research').caterpie).perfect).toBe(true)
  expect(researchRolls(data.get('research'), 'caterpie')).toBe(3)
  researchSaw('caterpie', 'rain')
  await settleResearch($)
  await settled()
  flushToasts($)
  expect(toasts.filter((text) => text.startsWith('⭐'))).toEqual(['⭐ Every research task of Caterpie done! Its shinies come four times as often.'])
  expect(bagOf(data.get('bag'))['Rare Candy']).toBe(candy)
})

test('the research counts quietly before Trainer Lv. 4 and in Cozy mode, telling and showing nothing; what it reached meanwhile is told as it shows', async () => {
  fresh({ trainerLevel: 3 })
  const { $, data, toasts } = store({ research: { pidgey: { n: { caught: 10, pet: 30, berry: 14, days: 30, win: 5 } }, rattata: { n: { caught: 10, pet: 30, berry: 14, days: 30, win: 5 } } } })
  researchSaw('pidgey', 'berry')
  await settleResearch($)
  await settled()
  flushToasts($)
  expect(data.get('research').pidgey.n).toEqual({ caught: 10, pet: 30, berry: 15, days: 30, win: 5 })
  expect(toasts).toEqual([])
  expect(researchRolls(data.get('research'), 'pidgey')).toBe(0)
  // Cozy mode the same
  fresh({ cozy: true })
  researchSaw('rattata', 'berry')
  await settleResearch($)
  await settled()
  flushToasts($)
  expect(data.get('research').rattata.n.berry).toBe(15)
  expect(toasts).toEqual([])
  expect(researchRolls(data.get('research'), 'pidgey')).toBe(0)
  // Shown again, the two reached meanwhile told at the next save, each once
  fresh({ trainerLevel: 4 })
  researchSaw('pidgey', 'pet')
  await settleResearch($)
  await settled()
  flushToasts($)
  expect(toasts.filter((text) => text.startsWith('🔬'))).toEqual([
    '🔬 Pidgey is researched! Its Pokédex entry shows a ★, and its shinies come twice as often.',
    '🔬 Rattata is researched! Its Pokédex entry shows a ★, and its shinies come twice as often.',
  ])
  expect([data.get('research').pidgey.n.told, data.get('research').rattata.n.told]).toEqual([1, 1])
  expect(researchRolls(data.get('research'), 'pidgey')).toBe(1)
  researchSaw('pidgey', 'pet')
  await settleResearch($)
  flushToasts($)
  expect(toasts.filter((text) => text.startsWith('🔬')).length).toBe(2)
})

test('the Trainer Card names no rank, counts no research, and the field coat waits, before the research opens and in Cozy mode', async () => {
  const save = { research: Object.fromEntries(DEX.slice(0, 25).map((key) => [key, DONE])) }
  fresh({ trainerLevel: 4 })
  expect(cardSummary(save, NOON).rank.name).toBe('Senior Researcher')
  expect(cardSummary(save, NOON).rows.map(([label]: any) => label)).toContain('Researched')
  for (const extra of [{ trainerLevel: 3 }, { cozy: true }]) {
    fresh(extra)
    expect(cardSummary(save, NOON).rank).toBeNull()
    expect(cardSummary(save, NOON).rows.map(([label]: any) => label)).not.toContain('Researched')
    const { $ } = store(save)
    S.outfitFacts = null
    await readOutfitFacts($)
    expect(isEarned('research')).toBe(false)
    expect(nextToEarn(99).map((outfit: any) => outfit.name)).not.toContain("A researcher's field coat")
  }
  fresh({ trainerLevel: 4 })
  const { $ } = store({ research: { pidgey: DONE } })
  S.outfitFacts = null
  await readOutfitFacts($)
  expect(nextToEarn(99).map((outfit: any) => outfit.name)).toContain("A researcher's field coat")
})

test("a kind's task nearest its next tier, by what it still takes", () => {
  fresh()
  // Charizard seen and caught: pets 2 short, berries 2 short, the Ranch's day 1, the first of those 1 short
  const facts = { dex: { charizard: { seen: 1, caught: 1 } }, evolved: {}, records: {} }
  expect(nearestTask(researchOf('charizard', { n: { pet: 13, berry: 3 } }, facts))).toMatchObject({ task: { key: 'ranch' }, left: 1 })
  expect(nearestTask(researchOf('charizard', { n: { pet: 14, berry: 3, ranch: 1, win: 1, move: 1, perch: 1 } }, facts))).toMatchObject({ task: { key: 'pet' }, left: 1 })
  expect(nearestTask({ tasks: [{ reached: 1, tiers: [1], count: 1 }] })).toBeNull()
})

test("the ranks' perks: the kinds nearest ★ named from 25, a wild kind of the day shiny twice as often from 50, a chain growing two a catch from 100", async () => {
  const done = (n: number) => Object.fromEntries(DEX.slice(0, n).map((key) => [key, DONE]))
  fresh()
  const facts = { dex: { mew: { seen: 1 }, pidgey: { seen: 1 }, rattata: { seen: 1 } }, evolved: {}, records: {} }
  const short = { mew: { n: { pet: 30 } } }
  expect(researchGoals({ ...done(24), ...short }, facts)).toEqual(['🔬 ███░░░░░░░░░░░░░░░░░ 24 of 151 researched'])
  const at25 = researchGoals({ ...done(25), ...short }, facts)
  expect(at25[1]).toBe('Nearest to ★: Mew 4/15.')
  expect(at25.length).toBe(2)
  // The kind of the day, the same all day, among the wild kinds seen
  const day = shinyOfDay(facts.dex, '2026-11-20')
  expect(['pidgey', 'rattata']).toContain(day)
  expect(shinyOfDay(facts.dex, '2026-11-20')).toBe(day)
  expect(shinyOfDay({}, '2026-11-20')).toBeNull()
  expect(new Set(['2026-11-20', '2026-11-21', '2026-11-22', '2026-11-23'].map((d) => shinyOfDay(facts.dex, d))).size).toBe(2)
  expect(researchGoals(done(50), { ...facts, shinyDay: day })).toContain('✨ Professor Oak says shiny ' + day[0].toUpperCase() + day.slice(1) + ' are about today: they come twice as often.')
  const { $, data } = store({ research: done(49), dex: facts.dex })
  S.nowMs = new Date('2026-11-20T12:00:00').getTime()
  const own = (n: number) => (DEX.slice(0, n).includes(day) ? 1 : 0)
  expect(await researchRollsOf($, day)).toBe(own(49))
  data.set('research', done(50))
  expect(await researchRollsOf($, day)).toBe(own(50) + 1)
  // Kept for the day: a kind seen later that day moves it nowhere, the next day picks afresh
  data.set('dex', Object.fromEntries(WILD.map((key) => [key, { seen: 1 }])))
  expect(await shinyKindToday($, data.get('dex'))).toBe(day)
  expect(data.get('shinyDay')).toEqual({ day: '2026-11-20', key: day })
  S.nowMs = new Date('2026-11-21T12:00:00').getTime()
  expect(await shinyKindToday($, data.get('dex'))).toBe(shinyOfDay(data.get('dex'), '2026-11-21'))
  S.nowMs = new Date('2026-11-20T12:00:00').getTime()
  // None of it while the research doesn't show
  fresh({ cozy: true, nowMs: S.nowMs })
  expect(hasPerk(done(151), 'chain')).toBe(false)
  // From 100 a catch of the chain's own counts two, a count stepped over told all the same
  fresh()
  const chained = store({ research: done(100), catchChain: { key: 'pidgey', n: 4 } })
  await chainCaught(chained.$, { mon: 'pidgey', key: 'pidgey', variant: 'default' })
  expect(chained.data.get('catchChain')).toEqual({ key: 'pidgey', n: 6 })
  flushToasts(chained.$)
  expect(chained.toasts).toContain('🔗 A chain of 6 Pidgey! Its shinies now come 2× as often.')
  const plain = store({ research: done(99), catchChain: { key: 'pidgey', n: 4 } })
  await chainCaught(plain.$, { mon: 'pidgey', key: 'pidgey', variant: 'default' })
  expect(plain.data.get('catchChain')).toEqual({ key: 'pidgey', n: 5 })
})

test("the Pokédex counts the kinds researched under its goals, and its filters show those still to research or researched, but while the research doesn't show", async ($, on) => {
  const { saved } = await startedWith($, on, { dex: { pidgey: { seen: 1, caught: 1 }, rattata: { seen: 1, caught: 1 } }, research: { rattata: { n: { ...DONE.n, told: 1 } } } })
  const view = await mount($, 'pokedex', 'Pokédex')
  expect(textOf(await view.drawn())).toContain('1 of 151 researched')
  await view.press({ key: 'dex-filter-researched', in: 'dex-filter' })
  const researched = textOf(await view.drawn())
  expect(researched).toContain('#019')
  expect(researched).not.toContain('#016')
  await view.press({ key: 'dex-filter-unresearched', in: 'dex-filter' })
  const still = textOf(await view.drawn())
  expect(still).toContain('#016')
  expect(still).not.toContain('#019')
  expect(saved.dexShow).toBe('unresearched')
  expect(JSON.stringify(await view.drawn())).toContain('dex-order-research')
  await run($, 'mode cozy')
  const cozy = JSON.stringify(await view.drawn())
  expect(cozy).not.toContain('dex-filter-researched')
  expect(cozy).not.toContain('dex-order-research')
  expect(cozy).not.toContain('researched')
  expect(textOf(await view.drawn())).toContain('#016')
})

test('a filter of the research with no kind to show says so', async ($, on) => {
  await startedWith($, on, { dex: { pidgey: { seen: 1, caught: 1 } } })
  const view = await mount($, 'pokedex', 'Pokédex')
  await view.press({ key: 'dex-filter-researched', in: 'dex-filter' })
  expect(textOf(await view.drawn())).toContain('None researched yet.')
})

test("a kind's research shows more of it as it grows: its favorite berry from 3, its signature move to play from 5, a field note from 7, its shiny colors once researched", async ($, on) => {
  const fetched: string[] = []
  on('http.fetch', ($, e) => {
    fetched.push(e.url)
    const newer = e.url.endsWith('/2') ? 'Its first entry.' : 'A newer\nnote.'
    const species = { flavor_text_entries: [{ language: { name: 'en' }, version: { name: 'red' }, flavor_text: 'Its first entry.' }, { language: { name: 'en' }, version: { name: 'x' }, flavor_text: newer }] }
    return { value: { status: 200, ok: true, text: JSON.stringify(species) } }
  })
  const seen = { seen: 1 }
  const research = { pidgey: { n: { pet: 5, berry: 1 } }, rattata: { n: { pet: 30, berry: 1 } }, raticate: { n: { pet: 30, berry: 15 } }, ivysaur: { n: { pet: 30, berry: 15 } }, pidgeotto: { n: { ...DONE.n, told: 1 } } }
  const { clock, saved } = await startedWith($, on, { dex: { pidgey: seen, rattata: seen, raticate: seen, ivysaur: seen, pidgeotto: seen }, research })
  const view = await mount($, 'pokedex', 'Pokédex')
  const open = async (key: string) => {
    await clickSpot(view, 'dex-pick-' + key)
    await clock.advance(100)
    return textOf(await view.drawn())
  }
  const pidgey = await open('pidgey')
  expect(pidgey).toContain('🔬 Research Lv. 3 / 15')
  expect(pidgey).toContain('🍓 Favorite berry: ' + berryTitle(favoriteBerryOf('pidgey')))
  expect(pidgey).not.toContain('💥 Signature move')
  const rattata = await open('rattata')
  expect(rattata).toContain('💥 Signature move: Hyper Fang')
  expect(rattata).not.toContain('📝')
  expect(fetched).toEqual([])
  // Played in its entry a while, its picture gone after
  const playing = async () => nodesOf(await view.drawn()).some((n: any) => n.type === 'Svg' && (n.props ?? n).alt === 'Rattata using Hyper Fang')
  expect(await playing()).toBe(false)
  await view.press({ key: 'dex-move', in: 'dex-move' })
  await clock.advance(100)
  expect(await playing()).toBe(true)
  await clock.advance(10000)
  expect(await playing()).toBe(false)
  const raticate = await open('raticate')
  expect(raticate).toContain('📝 A newer note.')
  expect(fetched).toEqual(['https://pokeapi.co/api/v2/pokemon-species/20'])
  expect(raticate).not.toContain('✨ Its shiny colors')
  // One with no note of its own shows none, kept as none, never asked for again
  expect(await open('ivysaur')).not.toContain('📝')
  expect(saved.dexNote.ivysaur).toBe('')
  await open('raticate')
  await open('ivysaur')
  expect(fetched).toEqual(['https://pokeapi.co/api/v2/pokemon-species/20', 'https://pokeapi.co/api/v2/pokemon-species/2'])
  const pidgeotto = await open('pidgeotto')
  expect(pidgeotto).toContain('✨ Its shiny colors')
  expect(nodesOf(await view.drawn()).some((n: any) => n.type === 'Svg' && (n.props ?? n).alt === 'Shiny Pidgeotto')).toBe(true)
})

test("a field note is the newest English entry saying other than the Pokédex's, or none", () => {
  const entry = (version: string, text: string, language = 'en') => ({ language: { name: language }, version: { name: version }, flavor_text: text })
  expect(noteFrom({ flavor_text_entries: [entry('red', 'First.'), entry('gold', 'Second.'), entry('x', 'Third.'), entry('y', 'Dritte.', 'de')] })).toBe('Third.')
  expect(noteFrom({ flavor_text_entries: [entry('red', 'Same.'), entry('blue', 'Same.')] })).toBeNull()
  expect(noteFrom({})).toBeNull()
})

test("counts saved before a task was counted once a day are cut to one, its day today, a gold star resting on them worked out anew", () => {
  fresh()
  const saved = {
    mewtwo: entryOf({ n: { seen: 1, caught: 1, level: 50, move: 5, blink: 18, ranch: 1, berry: 4, perfect: 1, told: 1 }, days: { ranch: '2026-11-25' } }),
    machop: entryOf({ n: { spar: 3, train: 2 } }),
    magikarp: entryOf({ n: { leap: 1 } }),
    pidgey: entryOf({ n: { perch: 9 }, days: { type: '2026-11-24' } }),
  }
  const next = dailyTrimmed(saved, '2026-11-25')
  // Its move and its teleports one each, the days on the Ranch already daily as they were
  expect(next.mewtwo.n).toEqual({ seen: 1, caught: 1, level: 50, move: 1, blink: 1, ranch: 1, berry: 4, told: 1 })
  expect(next.mewtwo.days).toEqual({ ranch: '2026-11-25', move: '2026-11-25', type: '2026-11-25' })
  expect(researchOf('mewtwo', next.mewtwo)).toMatchObject({ points: 8, done: false })
  // Two events of one task, one left; one at one only marked
  expect(Object.values(next.machop.n).reduce((a: number, b: any) => a + b, 0)).toBe(1)
  expect(next.magikarp).toEqual({ n: { leap: 1 }, places: [], days: { fav: '2026-11-25' } })
  // Counted once a day already: as it was
  expect(next.pidgey).toBe(saved.pidgey)
  expect(dailyTrimmed(next, '2026-11-26')).toEqual(next)
})

test("the research saved is trimmed so as it's next settled, the cut ★ left told, nothing given again", async () => {
  fresh({ nowMs: new Date('2026-11-25T12:00:00').getTime() })
  const { $, data, toasts } = store({ dex: { mewtwo: { seen: 1, caught: 1 } }, research: { mewtwo: { n: { seen: 1, caught: 1, level: 50, move: 5, blink: 18, ranch: 1, berry: 4, told: 1 }, days: { ranch: '2026-11-25' } } } })
  await settleResearch($)
  await settled()
  flushToasts($)
  expect(data.get('research').mewtwo.n).toMatchObject({ move: 1, blink: 1, told: 1 })
  expect(researchedKeys(data.get('research'))).toEqual([])
  expect(toasts.filter((text) => /^(🔬|⭐|You found)/u.test(text))).toEqual([])
  expect(data.get('bag') ?? null).toBeNull()
})

test("a cell's ★ shows the research as saved, not one the save's facts reach before it's told", async () => {
  // Pidgey's own record would bring it to its ★ now, the research saved not yet
  fresh({ stats: { pidgey: { xp: xpAt(50), together: { days: 30 } } } })
  const { $ } = store({ dex: { pidgey: { seen: 1, caught: 1, catches: 10 } }, research: { pidgey: { n: { pet: 30, berry: 15 } } } })
  expect(researchOf('pidgey', { n: { pet: 30, berry: 15 } }, await researchFacts($)).done).toBe(true)
  const page = await dexPaneProps($, 40)
  expect(page.marks.pidgey).toBe('')
})

test('the Pokédex by research lists those seen short of their ★ first, most points first, then those researched, those with every tier, and those not seen, each by number', () => {
  fresh()
  const seen = { seen: 1 }
  const dex = { pidgey: seen, rattata: seen, spearow: seen, ekans: seen, caterpie: seen }
  const research = { pidgey: { n: { pet: 5 } }, rattata: { n: { pet: 30 } }, spearow: DONE, ekans: { n: { pet: 5 } }, caterpie: { n: { ...DONE.n, perfect: 1 } } }
  const ranked = researchOrder(research, dex)
  expect(ranked.slice(0, 6)).toEqual(['rattata', 'pidgey', 'ekans', 'spearow', 'caterpie', 'bulbasaur'])
  expect([...ranked].sort()).toEqual([...DEX].sort())
  const page = dexPage(dex, 40, null, () => null, PAGE_BUDGET, { order: 'research', ranked })
  expect(page.entries.slice(0, 3).map((m: any) => m.key)).toEqual(['rattata', 'pidgey', 'ekans'])
})

test('a kind with every tier has its entry framed in gold and a gold spark on its picture', async ($, on) => {
  await startedWith($, on, { dex: { pidgey: { seen: 1 }, rattata: { seen: 1 } }, research: { pidgey: { n: { ...DONE.n, perfect: 1, told: 2 }, days: DAYS } } })
  const view = await mount($, 'pokedex', 'Pokédex')
  const svgOf = async (alt: string) => nodesOf(await view.drawn()).find((n: any) => n.type === 'Svg' && (n.props ?? n).alt === alt)
  expect(JSON.stringify(await svgOf('Pidgey'))).toContain('#ffd84a')
  expect(JSON.stringify(await svgOf('Rattata'))).not.toContain('#ffd84a')
  await clickSpot(view, 'dex-pick-pidgey')
  const framed = nodesOf(await view.drawn()).filter((n: any) => n.type === 'Box' && (n.props ?? n).borderColor === 'warning')
  expect(framed.some((n: any) => textOf(n).includes('Pidgey'))).toBe(true)
  await clickSpot(view, 'dex-pick-rattata')
  expect(nodesOf(await view.drawn()).filter((n: any) => n.type === 'Box' && (n.props ?? n).borderColor === 'warning' && textOf(n).includes('Rattata'))).toEqual([])
})

test('the ranks after the field coat bring round glasses at 50, a magnifying glass at 100, and Professor Oak\'s lab coat at 151', async () => {
  for (const [n, earned] of [[49, []], [50, ['research50']], [100, ['research50', 'research100']], [151, ['research50', 'research100', 'research151']]] as const) {
    fresh({ trainerLevel: 4 })
    const { $ } = store({ research: Object.fromEntries(DEX.slice(0, n).map((key) => [key, DONE])) })
    S.outfitFacts = null
    await readOutfitFacts($)
    expect(['research50', 'research100', 'research151'].filter(isEarned)).toEqual([...earned])
  }
  expect([OUTFITS.research50, OUTFITS.research100, OUTFITS.research151]).toEqual([['extra:specs'], ['packStyle:lens'], ['top:oakcoat']])
  for (const [part, value] of [['extra', 'specs'], ['packStyle', 'lens'], ['top', 'oakcoat']]) {
    for (const size of ['big', 'small']) expect(trainerSvg({ ...DEFAULT_LOOK, [part]: value }, size)).not.toBe(trainerSvg(DEFAULT_LOOK, size))
  }
})

test('every kind researched brings the Oval Charm, an Egg counting every other step twice', async () => {
  fresh({ researchedCount: 150 })
  expect(hasKey('oval')).toBe(false)
  S.researchedCount = DEX.length
  expect(hasKey('oval')).toBe(true)
  fresh({ researchedCount: DEX.length, cozy: true })
  expect(hasKey('oval')).toBe(false)
  fresh({ researchedCount: DEX.length, ovalTwice: false, eggSteps: 0, hatching: false, egg: { mon: 'pichu', key: 'pichu', tier: 'common', variant: 'default', steps: 0, total: 300 } })
  const { $ } = store()
  try {
    for (let i = 0; i < 4; i++) await eggStep($)
    expect(S.egg.steps).toBe(6)
    S.researchedCount = 0
    for (let i = 0; i < 4; i++) await eggStep($)
    expect(S.egg.steps).toBe(10)
  } finally {
    Object.assign(S, { egg: null, researchedCount: 0 })
  }
})

test('the research settled counts the kinds researched for the Oval Charm', async () => {
  fresh({ researchedCount: 0 })
  const { $ } = store({ research: { pidgey: DONE, rattata: DONE } })
  await settleResearch($)
  expect(S.researchedCount).toBe(2)
})

test('a special mon an event or the full moon brings rolls as any other; one coming of itself by its research alone', async () => {
  fresh()
  const { $ } = store({ research: {} })
  const under = (rolls: number) => () => SHINY_ODDS * (rolls - 0.5)
  expect(await shinyRoll($, { mon: 'porygon', key: 'porygon', variant: 'default', event: true }, {}, { own: 1, random: under(1) })).toBe(true)
  expect(await shinyRoll($, { mon: 'lapras', key: 'lapras', variant: 'default', moon: true }, {}, { own: 1, random: under(1) })).toBe(true)
  expect(await shinyRoll($, { mon: 'porygon', key: 'porygon', variant: 'default' }, {}, { own: 1, random: under(1) })).toBe(false)
})

test('the Oval Charm counts the kinds researched as saved, and is never told of as coming while the research is out of sight', () => {
  fresh({ researchedCount: 0, trainerLevel: 4 })
  countResearched(Object.fromEntries(DEX.map((key) => [key, DONE])))
  expect(S.researchedCount).toBe(DEX.length)
  expect(hasKey('oval')).toBe(true)
  fresh({ researchedCount: 0, trainerLevel: 4 })
  expect(keyItemsComing().some((line) => line.startsWith('Oval Charm'))).toBe(true)
  for (const extra of [{ trainerLevel: 3 }, { cozy: true }]) {
    fresh({ researchedCount: 0, ...extra })
    expect(keyItemsComing().some((line) => line.startsWith('Oval Charm'))).toBe(false)
  }
  S.researchedCount = 0
})

test('the Oval Charm is in the Bag from the start of a session, the research not settled yet', async ($, on) => {
  await startedWith($, on, { trainerLevel: 20, research: Object.fromEntries(DEX.map((key) => [key, { ...DONE, days: DAYS }])) })
  expect(await run($, 'bag')).toContain('Oval Charm')
})

test("as the session ends, the research is saved with none told nor rewarded, the next session telling it", async () => {
  fresh()
  const { $, data, toasts } = store({ research: { pidgey: { n: { caught: 10, pet: 30, berry: 14, days: 30, win: 5 } } } })
  flushToasts($)
  toasts.length = 0
  researchSaw('pidgey', 'berry')
  await settleResearch($, true)
  await settled()
  flushToasts($)
  expect(data.get('research').pidgey.n).toMatchObject({ berry: 15 })
  expect(data.get('research').pidgey.n.told).toBeUndefined()
  expect(toasts.filter((text) => text.startsWith('🔬'))).toEqual([])
  expect(data.get('bag') ?? null).toBeNull()
  await settleResearch($)
  await settled()
  flushToasts($)
  expect(toasts.filter((text) => text.startsWith('🔬'))).toHaveLength(1)
  expect(data.get('research').pidgey.n.told).toBe(1)
})

test('the Pokédex stays on the page of the mon opened as the order moves under it', () => {
  fresh()
  const dex = Object.fromEntries(DEX.map((key) => [key, { seen: 1 }]))
  const late = DEX[DEX.length - 1]
  const page = dexPage(dex, 20, DEX[0], () => null, PAGE_BUDGET, { keep: late })
  expect(page.entries.map((m: any) => m.key)).toContain(late)
  expect(dexPage(dex, 20, DEX[0], () => null, PAGE_BUDGET, { keep: 'missingno' }).entries[0].key).toBe(DEX[0])
})

test("a kind's move stops playing as another is opened", () => {
  fresh({ dexMove: { mon: 'pidgey', drawn: 0, attack: { start: 0, ticks: 60 } }, dexPicked: 'rattata', tick: 3 })
  stepDexMove()
  expect(S.dexMove).toBeNull()
})

test("Professor Oak's words of the research wait out Cozy mode, which never shows it", () => {
  for (const id of ['research', 'research10', 'research25', 'research50', 'research100', 'research151']) expect(loreOf(id)?.cozy).toBe(false)
})

test("a field note PokéAPI couldn't be asked for says so, offline as with a refusal", async ($, on) => {
  on('http.fetch', () => {
    throw new Error('offline')
  })
  const { clock } = await startedWith($, on, { dex: { pidgey: { seen: 1 } }, research: { pidgey: { n: { pet: 30, berry: 15, win: 5, move: 1 }, days: DAYS } } })
  const view = await mount($, 'pokedex', 'Pokédex')
  await clickSpot(view, 'dex-pick-pidgey')
  await clock.advance(100)
  expect(textOf(await view.drawn())).toContain("Its field note couldn't be read. Click it to try again.")
})

test('a ball that caught the foe lands, a run waiting for it', async ($, on) => {
  const saved: Record<string, any> = {}
  const { clock, toasts } = await inBattle($, on, saved)
  await wearOut($, clock, toasts)
  await run($, 'catch')
  expect(await run($, 'run')).toBe('Wait for the move to end.')
  await clock.advance(70000)
  expect(toasts).toContain('Gotcha! Pidgey was caught! It joined your box.')
})

test("a legend caught is caught at its own place in Johto, wherever the day's wild mons come from as the ball lands", async () => {
  fresh({ mon: 'haunter', stats: { haunter: { xp: 125, caught: true } }, buddies: [], attack: null, wild: null, evolving: null, evolveDue: null })
  const { $, data } = store({ mon: 'haunter', stats: { haunter: { xp: 125, caught: true } }, dex: {} })
  const wild = { ...newWild({ ...encounterOf('lugia', 40), place: '🌀 Whirl Islands', onTrip: true }, 7), x: 10, phase: 'battle', hp: 0 }
  S.wild = thrownWild(wild, S.tick, 0, Infinity)
  for (let k = 0; k < 60 && !(data.get('dex') as any)?.lugia?.caught; k++) {
    S.tick++
    stepWildPhase($)
    await settled()
  }
  expect((data.get('dex') as any).lugia.caughtAt).toBe('Whirl Islands')
})
