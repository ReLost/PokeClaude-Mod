import { test, expect, mock } from '../tests/kit.ts'
import { run } from '../tests/helpers.ts'
import { textOf } from '../tests/desktop.ts'
import { DEX } from './dex.js'
import { DIARY_MAX, diaryOf, withPage } from './diary.js'
import { stillSvg } from './paint.js'
import { CARD_KEYS } from './card.js'
import { NEWS } from './news.js'
import { dictionaryOf } from './ruinssky.js'
import { withDayFolded } from './periods.js'
import { GLYPHS } from './unown.js'
import { DIGGERS, ORNAMENTS } from './ruinsdig.js'
import { CENTER_JOBS } from './centerwork.js'
import { COURIER_JOBS } from './courierwork.js'
import { DOJO_JOBS } from './dojowork.js'
import { INCUBATOR_JOBS } from './incubatorwork.js'
import { RUINS_JOBS } from './ruinswork.js'
import { LORE_QUESTIONS } from './lorequestions.js'
import { ALL_TYPES } from './types.js'

// A drawn tree may hold 100,000 characters, as JSON. Each tab here stays under it with room to
// spare, in the save that draws it biggest: every mon caught, shiny, in Polish, its folds open.
const LIMIT = 100000
const MARGIN = 5000
const sizeOf = (tree) => JSON.stringify(tree).length
const SIZES = [[80, 60], [200, 120]]
const FLAVOR = 'Gdy się złości, wyrzuca z siebie płomienie, które potrafią stopić nawet żelazo. Żyje w górach, z dala od ludzi, i rzadko schodzi do dolin, chyba że szuka pożywienia zimą.'
const CAUGHT_AT = new Date(2026, 5, 1).getTime()

function everyMonCaught(extra: Record<string, unknown> = {}) {
  const dex = Object.fromEntries(DEX.map((key) => [key, { seen: CAUGHT_AT, caught: CAUGHT_AT, shiny: true }]))
  const stats = Object.fromEntries(DEX.map((key) => [key, { xp: 125000, caught: true, parked: true, friendship: 255, nickname: 'Pączuś Żółwik' }]))
  const dexFlavor = Object.fromEntries(DEX.map((key) => [key, FLAVOR]))
  return { mon: 'charizard', dex, stats, dexFlavor, kantoMap: true, mapLegendOpen: true, dexTypesOpen: true, language: 'pl', ...extra }
}

// A desktop session at now on the save, which it reads and writes; reads counts each key read
async function startedAt($, on, saved: Record<string, any>, now: number) {
  const reads = new Map<string, number>()
  const clock = mock.clock(on, { now })
  on('store.get', ($, e) => {
    reads.set(e.key, (reads.get(e.key) ?? 0) + 1)
    return { value: saved[e.key] }
  })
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
  on('http.fetch', () => ({ value: { status: 500, ok: false, headers: {}, text: '' } }))
  on('session.start', () => ({ cwd: '/' }))
  on('session.surfaces', () => ({ value: ['terminal', 'desktop'] }))
  on('command.register', () => ({ value: undefined }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.close', () => ({ value: undefined }))
  on('ui.toast', () => ({ value: undefined }))
  on('ui.log', () => ({ value: undefined }))
  on('ui.blit', () => ({ value: {} }))
  on('agent.list', () => ({ value: [] }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  return { clock, reads }
}

const mountTab = ($, requestId: string, [columns, rows]: number[]) =>
  $.ui.mount({
    plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId,
    props: { title: requestId, isFocused: false, bodyColumns: columns, placement: 'dock', scroll: { offset: 0, bodyRows: rows }, view: {} },
  })

test('every page of the Pokédex stays under the limit with every mon caught shiny, the map, its legend, and the types open, in Polish', { timeoutMs: 300000 }, async ($, on) => {
  const { clock } = await startedAt($, on, everyMonCaught(), new Date(2026, 11, 30, 15).getTime())
  for (const size of SIZES) {
    const view = await mountTab($, 'pokedex', size)
    await clock.advance(200)
    const total = Number(textOf(await view.drawn()).match(/Strona \d+ z (\d+)/)[1])
    const sizes: number[] = []
    for (let page = 0; page < total; page++) {
      // The page's first mon picked, its entry shown under the grid
      const first = JSON.stringify(await view.drawn()).match(/"press":"(dex-pick-[a-z-]+)"/)[1]
      await view.post({ press: first }, { in: 'dex-row-0' })
      await clock.advance(200)
      const tree = await view.drawn()
      expect(textOf(tree)).toContain(FLAVOR)
      sizes.push(sizeOf(tree))
      await view.press({ key: 'dex-next', in: 'dex-pager' })
      await clock.advance(200)
    }
    console.log('Pokédex ' + size.join('x') + ': ' + total + ' pages, the biggest ' + Math.max(...sizes))
    for (const drawn of sizes) expect(drawn).toBeLessThan(LIMIT - MARGIN)
    await view.unmount()
  }
})

test('the year in review draws as many new species as stay under the limit, with every mon new this year, the biggest first', { timeoutMs: 120000 }, async ($, on) => {
  const biggest = DEX.toSorted((a, b) => stillSvg(b, 'default').length - stillSvg(a, 'default').length)
  const dex = Object.fromEntries(biggest.map((key) => [key, { seen: CAUGHT_AT, caught: CAUGHT_AT }]))
  const saved = everyMonCaught({ dex, lastYear: withDayFolded(null, { day: '2026-11-02', turns: 9, levels: { charizard: 40 } }).tally })
  const { clock } = await startedAt($, on, saved, new Date(2027, 0, 3, 12).getTime())
  for (const size of SIZES) {
    const view = await mountTab($, 'year', size)
    await clock.advance(200)
    const tree = await view.drawn()
    const pictures = (JSON.stringify(tree).match(/"type":"Svg"/g) ?? []).length
    console.log('Year ' + size.join('x') + ': ' + sizeOf(tree) + ', ' + pictures + ' pictures')
    expect(pictures).toBeGreaterThan(3)
    expect(sizeOf(tree)).toBeLessThan(LIMIT - MARGIN)
    await view.unmount()
  }
})

// Every kind with every research tier, its notes read, the research shown
const ALL_TIERS = { seen: 1, caught: 10, night: 1, rain: 1, places: 3, pet: 30, berry: 15, level: 50, evolve: 1, days: 30, ranch: 15, win: 15, move: 15, oak: 10, type: 15, fav: 50, perfect: 1, told: 2 }
const researched = () => ({
  trainerLevel: 20,
  research: Object.fromEntries(DEX.map((key) => [key, { n: ALL_TIERS, days: { move: '2026-12-29', ranch: '2026-12-29', type: '2026-12-29', fav: '2026-12-29' } }])),
  dexNote: Object.fromEntries(DEX.map((key) => [key, FLAVOR])),
})

test('every page of the Pokédex stays under the limit with every kind researched, its opened kind playing its move', { timeoutMs: 300000 }, async ($, on) => {
  const { clock } = await startedAt($, on, everyMonCaught(researched()), new Date(2026, 11, 30, 15).getTime())
  const view = await mountTab($, 'pokedex', [80, 60])
  await clock.advance(200)
  const total = Number(textOf(await view.drawn()).match(/Strona \d+ z (\d+)/)[1])
  const sizes: number[] = []
  for (let page = 0; page < total; page++) {
    const drawn = JSON.stringify(await view.drawn())
    const picks = [...drawn.matchAll(/"press":"(dex-pick-[a-z-]+)"/g)].map((m) => m[1])
    // The biggest of the page opened, its move playing
    for (const press of picks.filter((p) => ['gyarados', 'dewgong', 'charizard'].some((key) => p.endsWith('-' + key))).concat(picks[0])) {
      await view.post({ press }, { in: 'dex-row-0' })
      await clock.advance(200)
      await view.press({ key: 'dex-move', in: 'dex-move' })
      await clock.advance(300)
      sizes.push(sizeOf(await view.drawn()))
    }
    await view.press({ key: 'dex-next', in: 'dex-pager' })
    await clock.advance(200)
  }
  console.log('Pokédex researched 80x60: ' + total + ' pages, the biggest ' + Math.max(...sizes))
  for (const drawn of sizes) expect(drawn).toBeLessThan(LIMIT - MARGIN)
  await view.unmount()
})

test("the Ruins of Alph stay under the limit at their fullest, each fold open in turn as they open one at a time: all 28 shiny, the relief open, the Report, the diggers' register of every kind with a helper picked by hand, the readers' register with a reader picked by hand, the ornaments, a year of the notebook with its whole dictionary, the whole mosaic, on a rainy night of the full moon, in Polish", { timeoutMs: 120000 }, async ($, on) => {
  const unown = { caught: Object.fromEntries(GLYPHS.map((glyph, i) => [glyph, CAUGHT_AT + i])), shown: 'a', fullAt: CAUGHT_AT, shiny: Object.fromEntries(GLYPHS.map((glyph) => [glyph, CAUGHT_AT])) }
  const WEEK = 7 * 24 * 60 * 60 * 1000
  const entry = (i: number) => ({ from: CAUGHT_AT + i * WEEK, to: CAUGHT_AT + (i + 1) * WEEK, finds: [{ item: 'Old Amber' }, { ornament: 'idol' }, { letter: 'q' }, { item: 'Thunder Stone' }, { item: 'Rare Candy' }, { item: 'Helix Fossil' }], letters: GLYPHS.slice(0, 6).map((letter) => ({ letter, shiny: true })), words: ['KOMPILACJA', 'SKAMIELINA', 'POWIETRZE', 'TAJEMNICA', 'DLACZEGO?', 'PODZIEMIA', 'LABIRYNT', 'BURSZTYN', 'MISTERIUM', 'ODKRYCIE', 'JASKINIA', 'MARZENIE'], theory: 19 })
  const alphNotebook = { since: CAUGHT_AT, entries: Array.from({ length: 52 }, (_, i) => entry(i)), seen: [], once: null, spelled: 0, theories: [], dictionary: dictionaryOf('pl') }
  const saved = everyMonCaught({ unown, alphNotebook, alphDig: { worked: 0, helper: 'gligar', auto: false, finds: [], found: 40, mosaic: Array.from({ length: 12 }, (_, piece) => ({ piece, at: CAUGHT_AT })) }, alphOrnaments: Object.fromEntries(ORNAMENTS.map((ornament) => [ornament, CAUGHT_AT])), innerChamberTold: { value: true, by: 'other' }, johto: { departed: '2026-01-01' }, weather: true })
  for (const kind of Object.keys(DIGGERS)) saved.stats[kind] ??= { xp: 125000, caught: true, parked: true, friendship: 255, nickname: 'Pączuś Żółwik' }
  // Every Psychic kind in the Box out of the party, Alakazam reading
  for (const kind of Object.keys(RUINS_JOBS.psychic.kinds)) saved.stats[kind] = { xp: 125000, caught: true, friendship: 255, nickname: 'Pączuś Żółwik' }
  Object.assign(saved, { partyPicks: [], specimen: { last: '2026-12-23' }, ruinsWork: { roles: { psychic: { helper: 'alakazam', auto: false, helpers: {} } } } })
  // Calls failing three times running bring the rain
  on('tool.call', { tool: 'Bash' }, () => ({ isError: true as const, result: 'Exit code 1', text: 'Exit code 1' }))
  const { clock } = await startedAt($, on, saved, new Date(2026, 11, 23, 23).getTime())
  for (let k = 0; k < 3; k++) await $.tool.call({ tool: 'Bash', command: 'make FAIL' })
  const FOLDS = [['ruins-report-fold', 'ruins-report-fold'], ['ruins-diggers-fold', 'ruins-diggers-fold'], ['ruins-reader-register-fold:psychic', 'ruins-reader-register-fold-psychic'], ['ruins-notebook-dictionary', 'ruins-notebook-dictionary'], ['ruins-mosaic-fold', 'ruins-mosaic-fold'], ['ruins-ornaments-fold', 'ruins-ornaments-fold']]
  const sizes: number[] = []
  for (const [i, size] of SIZES.entries()) {
    const view = await mountTab($, 'elm', size)
    await clock.advance(200)
    if (i === 0) {
      await view.press({ key: 'ruins-door:inner', in: 'ruins-inner' })
      await view.press({ key: 'ruins-notebook-older', in: 'ruins-notebook-pages' })
    }
    for (const [key, client] of FOLDS) {
      await view.press({ key, in: client })
      await clock.advance(200)
      const tree = JSON.stringify(await view.drawn())
      expect(tree).toContain('fff8d8')
      expect(tree).toContain('ruins-dig:gligar')
      expect(tree).toContain('ruins-rain')
      expect(tree).toContain('9058d0')
      expect(tree.includes('ruins-unown-row-3')).toBe(key === 'ruins-report-fold')
      // The one pressed open, every other folded
      for (const [other] of FOLDS) expect(tree).toContain('"key":"' + other + '","label":"' + (other === key ? '▾' : '▸'))
      sizes.push(tree.length)
    }
    await view.unmount()
  }
  console.log('Ruins of Alph: ' + sizes.join(', '))
  for (const drawn of sizes) expect(drawn).toBeLessThan(LIMIT - MARGIN)
})

test("Professor Oak's Lab stays under the limit at its fullest, each fold open in turn as they open one at a time: a year of each quiz shelf, every studied mon, his notes, the incubator's helpers with both registers of every kind, in Polish", { timeoutMs: 120000 }, async ($, on) => {
  const WEEK = 7 * 24 * 60 * 60 * 1000
  const week = (i: number) => new Date(CAUGHT_AT + i * WEEK).toISOString().slice(0, 10)
  const lore = Object.keys(LORE_QUESTIONS)
  const quizShelf = Array.from({ length: 52 }, (_, i) => ({ week: week(i), mon: DEX[i], right: i % 3 > 0 }))
  const typeQuizShelf = Array.from({ length: 52 }, (_, i) => ({ week: week(i), type: ALL_TYPES[i % ALL_TYPES.length], answer: ALL_TYPES[(i + 3) % ALL_TYPES.length], right: i % 2 > 0 }))
  const loreQuizShelf = Array.from({ length: 52 }, (_, i) => ({ week: week(i), question: lore[i % lore.length], right: i % 4 > 0 }))
  // Each with a note of his, as a save holds no other
  const specimens = DEX.map((key, i) => ({ key, day: week(i % 52), note: '{name} slept through every test. Fascinating.' }))
  const oakNotes = Array.from({ length: 100 }, (_, i) => ({ at: CAUGHT_AT + i * WEEK, text: FLAVOR }))
  const roles = { fire: { helper: 'charizard', auto: false, helpers: {} }, electric: { helper: 'raichu', auto: false, helpers: {} } }
  // Tracey at the lab, every kind sketched
  const orange = { set: '2026-11-01', ivy: 1, arrived: [], crew: Object.fromEntries(['cissy', 'danny', 'rudy', 'luana', 'drake'].map((key) => [key, { at: CAUGHT_AT, mon: 'steelix', buddy: 'gyarados' }])) }
  const sketches = { drawn: DEX.map((key, i) => ({ key, day: week(i % 52) })) }
  const saved = everyMonCaught({ ...researched(), orange, sketches, partyPicks: [], specimen: { last: '2026-12-23' }, quizShelf, typeQuizShelf, loreQuizShelf, specimens, oakNotes, incubator: { egg: { mon: 'vulpix', key: 'vulpix', tier: 'common', variant: 'default', steps: 0, total: 300 }, worked: 0, empty: 0 }, incubatorWork: { roles }, tabsOpen: ['lab-studied', 'lab-shelf', 'lab-quiz', 'lab-lorequiz', 'lab-notes'] })
  for (const kind of [...Object.keys(INCUBATOR_JOBS.fire.kinds), ...Object.keys(INCUBATOR_JOBS.electric.kinds)]) saved.stats[kind] ??= { xp: 125000, caught: true, parked: true, friendship: 255, nickname: 'Pączuś Żółwik' }
  const { clock } = await startedAt($, on, saved, new Date(2026, 11, 23, 12).getTime())
  const FOLDS = [['incubator-register-fold:fire', 'incubator-register-fold-fire'], ['incubator-register-fold:electric', 'incubator-register-fold-electric'], ...['lab-sketches', 'lab-studied', 'lab-shelf', 'lab-quiz', 'lab-lorequiz', 'lab-notes'].map((name) => ['tab-fold-' + name, 'tab-fold-' + name])]
  const sizes: number[] = []
  for (const size of SIZES) {
    const view = await mountTab($, 'lab', size)
    await clock.advance(200)
    // As a save from before the rule may have them, every section open at once
    sizes.push(sizeOf(await view.drawn()))
    for (const [key, client] of FOLDS) {
      await view.press({ key, in: client })
      await clock.advance(200)
      const tree = await view.drawn()
      expect(textOf(tree).includes('🔥 ciepło · 🪵 żar · 😴 regeneracja · 🎯 ulubione jajka')).toBe(key.endsWith(':fire'))
      if (key === 'tab-fold-lab-sketches') expect(textOf(tree)).toContain('I jeszcze ' + (DEX.length - 12) + ' na wcześniejszych stronach.')
      sizes.push(sizeOf(tree))
    }
    await view.unmount()
  }
  expect(sizes).toHaveLength(SIZES.length * (FOLDS.length + 1))
  console.log("Professor Oak's Lab: " + sizes.join(', '))
  for (const drawn of sizes) expect(drawn).toBeLessThan(LIMIT - MARGIN)
})

test("the mon's diary stays under the limit, its widest mons drawn on a page of every topic, in Polish", { timeoutMs: 60000 }, async ($, on) => {
  const moments = { 'lead:hooh': 900, 'badge:Misty': 1, 'shiny:lugia': 1, 'new:steelix': 1 }
  const page = withPage(diaryOf(null), { day: '2026-12-22', turns: 900, caught: 65, hours: { '01': 900 }, places: { '3': 900 }, moments })!.pages[0]
  const pages = Array.from({ length: DIARY_MAX }, (_, i) => ({ ...page, day: new Date(Date.UTC(2026, 8, 24 + i)).toISOString().slice(0, 10), hand: 3, star: i === DIARY_MAX - 1, note: { mon: 'dragonite', line: page.lines[0] } }))
  const { clock } = await startedAt($, on, everyMonCaught({ diary: { written: DIARY_MAX, pages } }), new Date(2026, 11, 23, 12).getTime())
  for (const size of SIZES) {
    const view = await mountTab($, 'diary', size)
    await clock.advance(200)
    const tree = await view.drawn()
    expect(textOf(tree)).toContain('Strona 1 z ' + DIARY_MAX)
    console.log("The mon's diary: " + sizeOf(tree))
    expect(sizeOf(tree)).toBeLessThan(LIMIT - MARGIN)
    await view.unmount()
  }
})

test("your room stays under the limit at its fullest, each fold open in turn as they open one at a time: every decoration, the couriers' register of every kind with a Sky courier picked by hand, its scouting's buttons, in Polish", { timeoutMs: 120000 }, async ($, on) => {
  const roles = { flying: { helper: 'pidgeot', auto: false, helpers: { pidgeot: { dug: 0, at: 0, total: 60 * 60 * 60 * 1000 } } } }
  const saved = everyMonCaught({ ...researched(), partyPicks: [], specimen: { last: '2026-12-23' }, route: { index: 0, day: '2026-12-23' }, trainerLevel: 60, courierWork: { roles } })
  for (const kind of Object.keys(COURIER_JOBS.flying.kinds)) saved.stats[kind] ??= { xp: 125000, caught: true, parked: true, friendship: 255, nickname: 'Pączuś Żółwik' }
  const { clock } = await startedAt($, on, saved, new Date(2026, 11, 23, 12).getTime())
  const FOLDS = [['room-courier-register-fold:flying', 'room-courier-register-fold-flying'], ['room-setup-fold', 'room-setup-fold']]
  const sizes: number[] = []
  for (const size of SIZES) {
    const view = await mountTab($, 'room', size)
    await clock.advance(200)
    sizes.push(sizeOf(await view.drawn()))
    for (const [key, client] of FOLDS) {
      await view.press({ key, in: client })
      await clock.advance(200)
      const tree = await view.drawn()
      expect(JSON.stringify(tree)).toContain('room-courier-scout:')
      expect(textOf(tree).includes('💨 szybkość · 🪽 skrzydła · 😴 regeneracja · 🎯 specjalność')).toBe(key.includes('courier'))
      sizes.push(sizeOf(tree))
    }
    await view.unmount()
  }
  console.log('Your room: ' + sizes.join(', '))
  for (const drawn of sizes) expect(drawn).toBeLessThan(LIMIT - MARGIN)
})

test("the Party tab stays under the limit at its fullest: a full party, Nurse Joy's helpers with their register of every kind open and one picked by hand, in Polish", { timeoutMs: 120000 }, async ($, on) => {
  const roles = { normal: { helper: 'blissey', auto: false, helpers: { blissey: { dug: 0, at: 0, total: 60 * 60 * 60 * 1000 } } } }
  const saved = everyMonCaught({ ...researched(), partyPicks: ['pikachu', 'bulbasaur', 'squirtle', 'mewtwo', 'tyranitar', 'lugia'], specimen: { last: '2026-12-23' }, route: { index: 0, day: '2026-12-23' }, trainerLevel: 60, centerWork: { roles } })
  for (const kind of Object.keys(CENTER_JOBS.normal.kinds)) saved.stats[kind] ??= { xp: 125000, caught: true, parked: true, friendship: 255, nickname: 'Pączuś Żółwik' }
  const { clock } = await startedAt($, on, saved, new Date(2026, 11, 23, 12).getTime())
  const sizes: number[] = []
  for (const size of SIZES) {
    const view = await mountTab($, 'party', size)
    await clock.advance(200)
    const folded = await view.drawn()
    sizes.push(sizeOf(folded))
    // The register's fold, kept open from the size before
    if (!JSON.stringify(folded).includes('party-joy-register-sort')) await view.press({ key: 'party-joy-register-fold:normal', in: 'party-joy-register-fold-normal' })
    await clock.advance(200)
    const tree = await view.drawn()
    expect(textOf(tree)).toContain('💗 troskliwość · 🍬 cierpliwość · 😴 regeneracja · 🎯 specjalność')
    sizes.push(sizeOf(tree))
    await view.unmount()
  }
  console.log('Party: ' + sizes.join(', '))
  for (const drawn of sizes) expect(drawn).toBeLessThan(LIMIT - MARGIN)
})

test("the Gyms tab stays under the limit with the dojo open: a Sensei picked by hand, the sparring partners' register of every kind open, a trainee picked, the sparring drawn, in Polish", { timeoutMs: 120000 }, async ($, on) => {
  const roles = { fighting: { helper: 'machamp', auto: false, helpers: { machamp: { dug: 0, at: 0, total: 60 * 60 * 60 * 1000 } } } }
  const saved = everyMonCaught({ ...researched(), specimen: { last: '2026-12-23' }, route: { index: 0, day: '2026-12-23' }, trainerLevel: 60, dojoWork: { roles, trainee: 'rattata' } })
  for (const kind of Object.keys(DOJO_JOBS.fighting.kinds)) saved.stats[kind] ??= { xp: 125000, caught: true, parked: true, friendship: 255, nickname: 'Pączuś Żółwik' }
  saved.stats.rattata = { xp: 125, caught: true, nickname: 'Pączuś Żółwik' }
  const { clock } = await startedAt($, on, saved, new Date(2026, 11, 23, 12).getTime())
  const sizes: number[] = []
  for (const size of SIZES) {
    const view = await mountTab($, 'gyms', size)
    await clock.advance(200)
    // The dojo's fold and its register's, kept open from the size before
    if (!JSON.stringify(await view.drawn()).includes('gyms-dojo-mode')) await view.press({ key: 'tab-fold-gyms-dojo', in: 'tab-fold-gyms-dojo' })
    await clock.advance(200)
    if (!JSON.stringify(await view.drawn()).includes('gyms-dojo-register-sort')) await view.press({ key: 'gyms-dojo-register-fold:fighting', in: 'gyms-dojo-register-fold-fighting' })
    await clock.advance(200)
    const tree = await view.drawn()
    expect(textOf(tree)).toContain('💪 siła · ⏱️ wytrzymałość · 😴 regeneracja · 🎯 specjalność')
    expect(textOf(tree)).toContain('Teraz trenuje: Pączuś Żółwik')
    sizes.push(sizeOf(tree))
    await view.unmount()
  }
  console.log('Gyms: ' + sizes.join(', '))
  for (const drawn of sizes) expect(drawn).toBeLessThan(LIMIT - MARGIN)
})

test("What's new draws the latest updates and a button for the rest, as /pokemon news all lists them all", { timeoutMs: 60000 }, async ($, on) => {
  const { clock } = await startedAt($, on, everyMonCaught(), new Date(2026, 11, 30, 15).getTime())
  const view = await mountTab($, 'whatsnew', [80, 60])
  await clock.advance(200)
  const tree = await view.drawn()
  const drawn = textOf(tree)
  console.log("What's new: " + sizeOf(tree))
  expect(drawn).toContain(NEWS[0].version)
  expect(drawn).not.toContain(NEWS.at(-1).version)
  expect(JSON.stringify(tree)).toContain('"news-all"')
  expect(sizeOf(tree)).toBeLessThan(LIMIT / 4)
  expect(await run($, 'news all')).toContain(NEWS.at(-1).version)
})

test("a gesture of your trainer on the Trainer Card draws the card alone, from the save read as it started", { timeoutMs: 60000 }, async ($, on) => {
  // The tabs drawn again, by id, 'main' for the mon's pane and the band
  const drawn: string[] = []
  on('state.set', ($, e, next) => {
    if (e.key === 'tab') drawn.push(e.id)
    return next(e)
  })
  const { clock, reads } = await startedAt($, on, { mon: 'pikachu', trainer: 'Ash', stats: { pikachu: { xp: 8000, caught: true } } }, new Date(2026, 11, 30, 15).getTime())
  await mountTab($, 'pokemon', [60, 30])
  const card = await mountTab($, 'card', [80, 60])
  await clock.advance(1000)
  await card.post({ press: 'card-trainer' }, { in: 'card-trainer' })
  await clock.advance(100)
  const theme = 'cardTheme'
  expect(CARD_KEYS).toContain(theme)
  const readsBefore = reads.get(theme) ?? 0
  drawn.length = 0
  // The gesture's frames, eight of them, and the card at rest after
  await clock.advance(3000)
  console.log('GESTURE tab draws ' + drawn.join(',') + ' reads of ' + theme + ' ' + ((reads.get(theme) ?? 0) - readsBefore))
  expect(drawn.filter((id) => id === 'card').length).toBeGreaterThan(4)
  expect(drawn).not.toContain('main')
  // Read once more at most, as the gesture ends
  expect((reads.get(theme) ?? 0) - readsBefore).toBeLessThan(2)
})
