import { test, expect } from '../tests/kit.ts'
import { ANSWERED, run } from '../tests/helpers.ts'
import { mount, startedWith, textOf } from '../tests/desktop.ts'
import { roomOf } from '../tests/labscene.ts'
import { assignmentLine, assignmentNow, catchAdvice, incubatorPerks, INCUBATOR_MS, labTrophies, pickAssignment, pickSpecimen, workDaysKept, workLines, workWeeks, KEPT_DAYS } from './labwork.js'
import { xpAt } from './levels.js'
import { ROUTES } from './routes.js'
import { DEX } from './dex.js'
import { S } from './state.js'
import { ranchCandidates } from './ranch.js'
import { canWork } from './team.js'

// Professor Oak's Lab at work: the day's assignment, what to catch next, his study of your week,
// your trophies, the mon he borrows for a day, and his incubator

const NOON = new Date(2026, 10, 20, 12).getTime()
const facts = (dex: Record<string, unknown>) => ({ dex, evolved: {}, records: {}, pals: {} })

test("the day's assignment is the task nearest its next tier among the Box's kinds, chance's tasks left out", () => {
  // Pidgey's rain catch would be one away, but it's left to chance; its pets are two away
  const research = { pidgey: { n: { seen: 1, pet: 3, berry: 1, win: 1, move: 1, ranch: 1, perch: 1 }, places: [], days: {} } }
  const picked = pickAssignment(research, facts({ pidgey: { seen: 1, caught: 1 } }), ['pidgey'], '2026-11-20')
  expect(picked).toEqual({ day: '2026-11-20', key: 'pidgey', task: 'pet', target: 5 })
  const now = assignmentNow(picked, research, facts({ pidgey: { seen: 1, caught: 1 } }))
  expect(now.left).toBe(2)
  expect(assignmentLine(picked, now)).toBe('Pidgey: 💗 Times petted, 2 to go')
  // None with the Box's kinds researched, or no kind at all
  expect(pickAssignment(research, facts({}), [], '2026-11-20')).toBeNull()
})

test('a task counted once a day is assigned only one short of its tier and not counted today; the done line has no count', () => {
  const research = { pikachu: { n: { seen: 1, ranch: 4, pet: 1, berry: 1, win: 1, move: 1, chore: 1 }, places: [], days: { ranch: '2026-11-20' } } }
  const today = pickAssignment(research, facts({ pikachu: { seen: 1, caught: 1 } }), ['pikachu'], '2026-11-20')
  expect(today?.task).not.toBe('ranch')
  expect(pickAssignment(research, facts({ pikachu: { seen: 1, caught: 1 } }), ['pikachu'], '2026-11-21')).toMatchObject({ task: 'ranch', target: 5 })
  const done = { day: '2026-11-21', key: 'pikachu', task: 'ranch', target: 5 }
  const reached = { pikachu: { n: { ...research.pikachu.n, ranch: 5 }, places: [], days: {} } }
  expect(assignmentLine(done, assignmentNow(done, reached, facts({})))).toBe('Pikachu: 🏡 Days on the Ranch')
})

test('what to catch next: the kinds at today\'s place still to catch, the evolutions near, and the stones, a short line each', () => {
  Object.assign(S, { stats: { charmander: { xp: xpAt(14) }, squirtle: { xp: xpAt(10) }, eevee: { xp: xpAt(20) } }, nowMs: NOON })
  const place = ROUTES.find((p) => p.name === 'Route 1')
  // Squirtle, 6 levels short, is too far to name
  const lines = catchAdvice({ dex: { pidgey: { seen: 1, caught: 1 } }, place, names: ['charmander', 'squirtle', 'eevee'], bag: { 'Water Stone': 1 }, now: NOON })
  // A short line each: the place's, the evolutions', and the stones', ✓ for one in the Bag
  expect(lines).toHaveLength(3)
  expect(lines[0]).toMatch(/^🗺️ Route 1: /)
  expect(lines[0]).not.toContain('Pidgey')
  expect(lines[1]).toBe('🧬 Charmander +2 → Charmeleon')
  expect(lines[2]).toBe('💎 Eevee: Water Stone ✓ · Eevee: Thunder Stone · Eevee: Fire Stone')
  // One evolving into a kind owned already is left out
  Object.assign(S, { stats: { charmander: { xp: xpAt(14) }, charmeleon: { xp: xpAt(16) } } })
  expect(catchAdvice({ dex: {}, place: null, names: ['charmander'], bag: {}, now: NOON }).some((line) => line.includes('Charmander'))).toBe(false)
})

test("his study of your week: this week's and last week's work, the hour you work most, your tools, and his word", () => {
  const day = (workMs: number, hour: number, tools: Record<string, number>) => ({ workMs, turns: 10, hours: { [hour]: 10 }, tools })
  // 2026-11-20 is a Friday; its week starts on Monday the 16th
  const days = { '2026-11-12': day(3600000, 10, { Read: 9 }), '2026-11-17': day(7200000, 22, { Bash: 5, Edit: 9 }), '2026-11-20': day(3600000, 22, { Bash: 6 }) }
  const weeks = workWeeks(days, '2026-11-20')
  expect(weeks.now).toMatchObject({ workMs: 10800000, turns: 20 })
  expect(weeks.last).toMatchObject({ workMs: 3600000, turns: 10 })
  expect(weeks.hour).toBe(22)
  expect(weeks.tools).toEqual(['Bash', 'Edit'])
  const lines = workLines(weeks, 4)
  expect(lines).toContain('The hour you work most: 22:00.')
  expect(lines).toContain('Days of work in a row: 4.')
  expect(lines.at(-1)).toBe('“More work than last week! A night owl, like a Zubat! Mind you get your sleep.”')
  // No last week kept yet, none to compare with; and last week compared up to the same weekday
  expect(workWeeks({}, '2026-11-20').last).toBeNull()
  expect(workWeeks({ '2026-11-15': day(9000000, 9, {}) }, '2026-11-19').last).toBeNull()
  expect(workWeeks({ '2026-11-14': day(9000000, 9, {}), '2026-11-15': day(9000000, 9, {}) }, '2026-11-21').last).toMatchObject({ workMs: 9000000 })
  // Broken days left out
  expect(Object.keys(workDaysKept({ '2026-11-19': null, zz: day(1, 1, {}), '2026-11-18': { workMs: 'x' } }, '2026-11-20', { workMs: 5 }))).toEqual(['2026-11-18', '2026-11-20'])
  // The days kept, the last KEPT_DAYS of them, a broken save starting afresh
  const many = Object.fromEntries(Array.from({ length: 20 }, (_, i) => ['2026-10-' + String(i + 1).padStart(2, '0'), day(1, 1, {})]))
  expect(Object.keys(workDaysKept(many, '2026-11-20', { workMs: 5 }))).toHaveLength(KEPT_DAYS)
  expect(workDaysKept('garbage', '2026-11-20', { workMs: 5 })).toEqual({ '2026-11-20': { workMs: 5, turns: 0, hours: {}, tools: {} } })
})

test('the trophies his lab shows, and the picture they change', () => {
  const dex = Object.fromEntries(['omanyte', 'mew', ...DEX.filter((key) => key !== 'omanyte' && key !== 'mew').slice(0, 48)].map((key) => [key, { seen: 1, caught: 1 }]))
  const trophies = labTrophies({ gyms: { brock: { at: 1 }, misty: { at: 1 } }, champion: false, dex, researched: 30 })
  expect(trophies).toEqual({ badges: [true, true, false, false, false, false, false, false], champion: false, fossils: [true, false, false], legends: [false, false, false, false, true], photo: false, posters: [true, false, false], research: true, researched: 30 })
  expect(roomOf({ trophies }).back).not.toBe(roomOf().back)
})

test("the specimen's and the incubator's stations move a step a frame, the gauge filling with the Egg's warmth", () => {
  const specimen = { name: 'abra', variant: 'default' }
  expect(roomOf({ specimen, frame: 0 }).front).not.toBe(roomOf({ specimen, frame: 1 }).front)
  expect(roomOf({ specimen }).front).not.toBe(roomOf().front)
  const egg = { mon: 'pidgey', key: 'pidgey', tier: 'common', variant: 'default', steps: 0, total: 300 }
  const incubator = (share, level = 0) => ({ egg, share, level })
  expect(roomOf({ incubator: incubator(0.2) }).front).not.toBe(roomOf({ incubator: incubator(0.8) }).front)
  expect(roomOf({ incubator: { egg: null, share: 0, level: 0 } }).front).not.toBe(roomOf({ incubator: incubator(0) }).front)
})

test('the mon he asks to study: one whose kind is still to research before the rest, or none to spare', () => {
  const research = { pidgey: { n: { seen: 1, caught: 10, pet: 30, berry: 15, level: 50, days: 30, win: 15 } } }
  for (let d = 10; d < 30; d++) expect(pickSpecimen(['pidgey', 'rattata'], research, '2026-11-' + d)).toBe('rattata')
  expect(pickSpecimen(['pidgey'], research, '2026-11-20')).toBe('pidgey')
  expect(pickSpecimen([], research, '2026-11-20')).toBeNull()
})

test('every few days Professor Oak borrows a spare mon for a day, kept off the Ranch and the show, and sends it back with a gift', async ($, on) => {
  const stats = { haunter: { xp: xpAt(40) }, rattata: { xp: xpAt(20) } }
  const { saved, toasts } = await startedWith($, on, { trainerLevel: 10, showAll: false, mode: 'trainer', stats, bag: {} }, {}, { now: NOON })
  await $.turn.complete(ANSWERED)
  expect(saved.specimen).toMatchObject({ name: 'rattata', until: NOON + 24 * 60 * 60 * 1000 })
  expect(toasts).toContain("🧪 Rattata went to Professor Oak's Lab for a day of study.")
  // Its day up, it's back with his observations and a gift, and he asks again only days later
  saved.specimen = { ...saved.specimen, until: NOON }
  await $.turn.complete(ANSWERED)
  expect(toasts).toContain("🧪 Rattata is back from Professor Oak's Lab, studied from head to tail!")
  expect(Object.values(saved.bag).reduce((n: number, k: any) => n + k, 0)).toBe(1)
  expect(saved.specimen).toEqual({ last: '2026-11-20' })
  // Its photo up on his corkboard, with the day and his note
  expect(saved.specimens).toEqual([{ key: 'rattata', day: '2026-11-20', note: expect.stringContaining('{name}') }])
  const away = { ...saved.specimen, name: 'rattata', until: NOON }
  await $.turn.complete(ANSWERED)
  expect(saved.specimen.name ?? null).toBeNull()
  // Sent again, as a backup put back while it was away has it, its photo stays one
  saved.specimen = away
  await $.turn.complete(ANSWERED)
  expect(saved.specimens).toHaveLength(1)
})

test("a mon away at the Lab stands on no Ranch, works for no agent, and isn't put on show in another's place", () => {
  Object.assign(S, { stats: { haunter: { xp: xpAt(40) }, rattata: { xp: xpAt(20) } }, mon: 'haunter', buddies: [], labAway: 'rattata', tick: 0 })
  expect(ranchCandidates()).not.toContain('rattata')
  expect(canWork('rattata')).toBe(false)
  Object.assign(S, { labAway: null, tick: 1000 })
  expect(ranchCandidates()).toContain('rattata')
  expect(canWork('rattata')).toBe(true)
  // While Cozy mode sets his study aside, a mon away is about as any other
  Object.assign(S, { labAway: 'rattata', cozy: true, tick: 2000 })
  expect(canWork('rattata')).toBe(true)
  S.cozy = false
})

test('asked first, as Settings can say, he waits for the Lab\'s Send, the 🧪 marked meanwhile', async ($, on) => {
  const stats = { haunter: { xp: xpAt(40) }, rattata: { xp: xpAt(20) } }
  const { saved } = await startedWith($, on, { trainerLevel: 10, showAll: false, mode: 'trainer', stats, specimenAsk: true }, {}, { now: NOON })
  const view = await mount($, 'pokemon', 'Pokémon', 110)
  await $.turn.complete(ANSWERED)
  expect(saved.specimen).toEqual({ name: 'rattata', askedAt: NOON, last: '2026-11-20' })
  expect(JSON.stringify(await view.drawn())).toContain('"label":"🧪!"')
  const lab = await mount($, 'lab', "Professor Oak's Lab", 80)
  expect(textOf(await lab.drawn())).toContain('Professor Oak would like to study Rattata for a day.')
  await lab.press({ key: 'specimen-send', in: 'specimen-send' })
  expect(saved.specimen).toMatchObject({ name: 'rattata', last: '2026-11-20' })
  expect(saved.specimen.until).toBeGreaterThan(NOON)
  expect(await run($, 'specimen auto')).toBe('Professor Oak borrows a mon for his study by himself.')
  expect(saved.specimenAsk).toBe(false)
})

test('an ask not answered within a day lapses, and /pokemon specimen send sends one that waits', async ($, on) => {
  const stats = { haunter: { xp: xpAt(40) }, rattata: { xp: xpAt(20) } }
  const { saved } = await startedWith($, on, { trainerLevel: 10, showAll: false, mode: 'trainer', stats, specimenAsk: true, specimen: { name: 'rattata', askedAt: NOON - 25 * 60 * 60 * 1000, last: '2026-11-19' } }, {}, { now: NOON })
  await $.turn.complete(ANSWERED)
  expect(saved.specimen).toEqual({ last: '2026-11-19' })
  expect(await run($, 'specimen send')).toBe('Professor Oak asks for no mon now.')
  saved.specimen = { name: 'rattata', askedAt: NOON, last: '2026-11-20' }
  expect(await run($, 'specimen send')).toBe("🧪 Rattata went to Professor Oak's Lab for a day of study.")
  expect(saved.specimen.until).toBeGreaterThan(NOON)
})

test('a mon away put on show meanwhile comes back at once, with no gift and no photo', async ($, on) => {
  const stats = { haunter: { xp: xpAt(40) }, rattata: { xp: xpAt(20) } }
  const { saved, toasts } = await startedWith($, on, { trainerLevel: 10, showAll: false, mode: 'trainer', stats, mon: 'rattata', bag: {}, specimen: { name: 'rattata', until: NOON + 60 * 60 * 1000, last: '2026-11-20' } }, {}, { now: NOON })
  await $.turn.complete(ANSWERED)
  expect(toasts).toContain("🧪 Rattata came back early from Professor Oak's Lab.")
  expect(saved.specimen).toEqual({ last: '2026-11-20' })
  expect(Object.keys(saved.bag ?? {})).toHaveLength(0)
  expect(saved.specimens ?? null).toBeNull()
})

test("in Cozy mode the Lab's study is set aside: nothing moves on, and the incubator keeps its Egg as it was", async ($, on) => {
  const egg = { mon: 'pidgey', key: 'pidgey', tier: 'common', variant: 'default', steps: 0, total: 300 }
  const { saved } = await startedWith($, on, { trainerLevel: 10, showAll: false, mode: 'cozy', incubator: { egg, worked: 1000, empty: 0 }, specimen: { name: 'haunter', until: NOON - 1, last: '2026-11-19' } }, {}, { now: NOON })
  await $.turn.complete(ANSWERED)
  expect(saved.incubator).toEqual({ egg, worked: 1000, empty: 0 })
  expect(saved.specimen).toMatchObject({ name: 'haunter', until: NOON - 1 })
})

test("empty 40 turns, the incubator takes one of Oak's own Eggs, never rare; with one carried it takes the line's", async ($, on) => {
  const { saved, toasts } = await startedWith($, on, { trainerLevel: 10, showAll: false, mode: 'trainer', incubator: { egg: null, worked: 0, empty: 39 } }, {}, { now: NOON })
  await $.turn.complete(ANSWERED)
  expect(['common', 'uncommon']).toContain(saved.incubator.egg.tier)
  expect(toasts).toContain('🥚 Professor Oak put an Egg of his own in his incubator for you.')
  const carried = { mon: 'rattata', key: 'rattata', tier: 'common', variant: 'default', steps: 10, total: 300 }
  const waiting = { mon: 'onix', key: 'onix', tier: 'uncommon', variant: 'default', steps: 0, total: 500 }
  Object.assign(saved, { egg: carried, eggsWaiting: [waiting], incubator: { egg: null, worked: 0, empty: 0 } })
  await $.turn.complete(ANSWERED)
  expect(saved.incubator.egg).toEqual(waiting)
  expect(saved.eggsWaiting).toEqual([])
})

test("a finished day is kept for his study of your week as it's folded, and the terminal's room says it plainly", async ($, on) => {
  const stats = { haunter: { xp: xpAt(40) }, rattata: { xp: xpAt(20) } }
  const specimen = { name: 'rattata', until: NOON + 60 * 60 * 1000, last: '2026-11-20' }
  const { saved } = await startedWith($, on, { trainerLevel: 10, showAll: false, mode: 'trainer', stats, specimen, day: { day: '2026-11-19', turns: 7, workMs: 3600000, hours: { 9: 7 }, tools: { Bash: 4 } } }, {}, { now: NOON })
  await $.turn.complete(ANSWERED)
  expect(saved.workDays['2026-11-19']).toEqual({ workMs: 3600000, turns: 7, hours: { 9: 7 }, tools: { Bash: 4 } })
  const text = await run($, 'lab')
  expect(text).toContain('🔍 ')
  expect(text).not.toContain('🔍 🔍')
  expect(await run($, 'room')).toContain('This week:')
})

test('the incubator warms an Egg by your work, hands it over ready once you carry none, and never takes a rare one', async ($, on) => {
  const egg = { mon: 'pidgey', key: 'pidgey', tier: 'common', variant: 'default', steps: 0, total: 300 }
  const { saved, toasts } = await startedWith($, on, { trainerLevel: 10, showAll: false, mode: 'trainer', incubator: { egg, worked: INCUBATOR_MS.common - 1000, empty: 0 } }, {}, { now: NOON })
  await $.turn.complete(ANSWERED)
  expect(saved.egg).toMatchObject({ mon: 'pidgey', steps: 300, ready: true })
  expect(saved.incubator.egg).toBeNull()
  expect(toasts).toContain("🥚 The Egg from Professor Oak's incubator is yours, ready to hatch!")
  // A rare Egg waiting stays in the line
  const rare = { mon: 'dratini', key: 'dratini', tier: 'rare', variant: 'default', steps: 0, total: 800 }
  saved.eggsWaiting = [rare]
  await $.turn.complete(ANSWERED)
  expect(saved.eggsWaiting).toEqual([rare])
  expect(saved.incubator).toMatchObject({ egg: null, empty: 1 })
})

test("the incubator another session handed its Egg over from, after this one read it, is left as that session left it", async ($, on) => {
  const egg = { mon: 'pidgey', key: 'pidgey', tier: 'common', variant: 'default', steps: 0, total: 300 }
  const carried = { mon: 'rattata', key: 'rattata', tier: 'common', variant: 'default', steps: 10, total: 300 }
  const { saved } = await startedWith($, on, { trainerLevel: 10, showAll: false, mode: 'trainer', egg: carried }, {}, { now: NOON })
  // The first read of the incubator as the turn ends answers it full, the store then written as
  // another session handing its Egg over would
  let incubator: any = { egg, worked: INCUBATOR_MS.common + 5000, empty: 0 }
  let handed = false
  Object.defineProperty(saved, 'incubator', {
    get() {
      const value = incubator
      if (!handed) {
        handed = true
        incubator = { egg: null, worked: 0, empty: 0 }
      }
      return value
    },
    set(value) {
      incubator = value
    },
    enumerable: true,
    configurable: true,
  })
  await $.turn.complete(ANSWERED)
  expect(handed).toBe(true)
  expect(incubator.egg).toBeNull()
})

test('the incubator grows with the research: a better heater, Oak\'s Eggs sooner, the best heater, rare Eggs, and shinies', () => {
  expect(incubatorPerks(0)).toMatchObject({ level: 0, heat: 1, turns: 40, rare: false, shiny: false, next: { at: 10 } })
  expect(incubatorPerks(10)).toMatchObject({ level: 1, heat: 0.75, turns: 40 })
  expect(incubatorPerks(25)).toMatchObject({ level: 2, heat: 0.75, turns: 25 })
  expect(incubatorPerks(50)).toMatchObject({ level: 3, heat: 0.5, turns: 25, rare: false })
  expect(incubatorPerks(100)).toMatchObject({ level: 4, rare: true, shiny: false })
  expect(incubatorPerks(151)).toMatchObject({ level: 5, heat: 0.5, turns: 25, rare: true, shiny: true, next: null })
  // Each upgrade shows on the picture
  const egg = { mon: 'pidgey', key: 'pidgey', tier: 'common', variant: 'default', steps: 0, total: 300 }
  expect(new Set([0, 1, 2, 3, 4, 5].map((level) => roomOf({ incubator: { egg, share: 0.5, level } }).front)).size).toBe(6)
})

test('with 100 kinds researched the incubator takes a rare Egg, warmed twice as fast as it would be', async ($, on) => {
  const done = { n: { seen: 1, caught: 10, pet: 30, berry: 15, level: 50, days: 30, win: 15 } }
  const research = Object.fromEntries(DEX.slice(0, 100).map((key) => [key, done]))
  const carried = { mon: 'rattata', key: 'rattata', tier: 'common', variant: 'default', steps: 10, total: 300 }
  const rare = { mon: 'dratini', key: 'dratini', tier: 'rare', variant: 'default', steps: 0, total: 800 }
  const { saved } = await startedWith($, on, { trainerLevel: 10, showAll: false, mode: 'trainer', research, egg: carried, eggsWaiting: [rare], incubator: { egg: null, worked: 0, empty: 0 } }, {}, { now: NOON })
  await $.turn.complete(ANSWERED)
  expect(saved.incubator.egg).toMatchObject({ mon: 'dratini', tier: 'rare' })
  // 8 hours of work at half the time: ready after 4
  saved.egg = null
  saved.incubator = { ...saved.incubator, worked: INCUBATOR_MS.rare / 2 - 1000 }
  await $.turn.complete(ANSWERED)
  expect(saved.egg).toMatchObject({ mon: 'dratini', ready: true })
  const lab = textOf(await (await mount($, 'lab', "Professor Oak's Lab", 80)).drawn())
  expect(lab).toContain('⚙️ Incubator Lv. 4/5 · next at 151 kinds researched: shinies twice as often')
})

test('a ready Egg waits in the incubator while you carry one', async ($, on) => {
  const egg = { mon: 'pidgey', key: 'pidgey', tier: 'common', variant: 'default', steps: 0, total: 300 }
  const carried = { mon: 'rattata', key: 'rattata', tier: 'common', variant: 'default', steps: 10, total: 300 }
  const { saved } = await startedWith($, on, { trainerLevel: 10, showAll: false, mode: 'trainer', egg: carried, incubator: { egg, worked: INCUBATOR_MS.common, empty: 0 } }, {}, { now: NOON })
  await $.turn.complete(ANSWERED)
  expect(saved.egg.mon).toBe('rattata')
  expect(saved.incubator.egg.mon).toBe('pidgey')
})

test("the Lab shows the day's assignment, what to catch next, the specimen, and the incubator, and your room his study of your week", async ($, on) => {
  const stats = { haunter: { xp: xpAt(40) }, rattata: { xp: xpAt(20) }, charmander: { xp: xpAt(14) } }
  await startedWith($, on, { trainerLevel: 10, showAll: false, mode: 'trainer', stats }, {}, { now: NOON })
  const text = textOf(await (await mount($, 'lab', "Professor Oak's Lab", 80)).drawn())
  for (const title of ["TODAY'S ASSIGNMENT", 'WHAT TO CATCH NEXT', 'SPECIMEN', 'INCUBATOR']) expect(text).toContain(title)
  expect(text).toContain('🧬 Charmander +2 → Charmeleon')
  expect(text).not.toContain('This week:')
  // On your room's PC, and in its words
  expect(await run($, 'room')).toMatch(/This week: .* of work over \d+ turns\./)
})

test('below their levels the Lab has neither the specimen nor the incubator', async ($, on) => {
  await startedWith($, on, { trainerLevel: 5, showAll: false, mode: 'trainer' }, {}, { now: NOON })
  const text = textOf(await (await mount($, 'lab', "Professor Oak's Lab", 80)).drawn())
  expect(text).toContain('POKÉDEX RATING')
  expect(text).not.toContain('SPECIMEN')
  expect(text).not.toContain('INCUBATOR')
})

test('a save past Lv. 4 hears of the Lab\'s new work from Professor Oak once; one under it with its level', async ($, on) => {
  const { saved } = await startedWith($, on, { trainerLevel: 10, showAll: false, mode: 'trainer', labWorkTold: false })
  expect(saved.labWorkTold).toBe(true)
  expect(saved.oakNews).toContain('labWork')
})

test('a save under Lv. 4 is marked told of the Lab\'s work, its level telling it', async ($, on) => {
  const { saved } = await startedWith($, on, { trainerLevel: 2, showAll: false, mode: 'trainer', labWorkTold: false })
  expect(saved.labWorkTold).toBe(true)
  expect(saved.oakNews ?? []).not.toContain('labWork')
})
