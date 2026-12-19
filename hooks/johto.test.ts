import { test, expect } from '../tests/kit.ts'
import { advanceMinutes, oakSaid, PANE, paneEngine, startedWith, toastsOf } from '../tests/helpers.ts'
import { aquaBannerSvg, AQUA_SIZE } from './aqua-art.js'
import { johtoBarRows } from './play/johtobar.js'
import { mapLegendSvg, mapSize, mapSvg } from './map-art.js'
import { everyEvolutionOf, evolutionsOf, levelEvolutionOf } from './evolutions.js'
import { xpAt } from './levels.js'
import { dueEvolution, readyToEvolve } from './records.js'
import { S } from './state.js'
import { JOHTO_ROUTES } from './routes-johto.js'
import { anyWild, journeyDay, placeWild, KANTO_COUNT, REGIONS, ROUTES, tripLeft, wildOf } from './routes.js'
import { matchup, MON_TYPES, typesNow } from './types.js'
import { DEX, JOHTO_DEX, JOHTO_IN_KANTO, JOHTO_LEGENDARY, JOHTO_WILD, LEGENDARY, PLACE_ONLY } from './dex.js'
import { ERRANDS } from './errands.js'
import { kantoLeftSections } from './play/kantoleft.js'
import { dexPage, PAGE_BUDGET } from './pokedex.js'
import { diplomaLine } from './texts.js'
import { dexInfoLines } from './dexinfo.js'
import { nextToEarn } from './play/outfits.js'
import { ELM_STARTERS } from './johto.js'
import { applyDex } from './play/saving.js'
import { MONS } from './sprites.js'
import { dayKey } from './dates.js'

const run = async ($, args: string) => (await $.command.run({ command: 'pokemon', args })).text
const FULL = { value: 100, at: 0 }
const DAY = 24 * 60 * 60 * 1000
const ONIX = { mon: 'onix', wander: false, stats: { onix: { xp: xpAt(32), caught: true, food: FULL, happiness: FULL } } }

// S as a unit test sets it for Cozy mode, put back after
async function inCozy(daysIn: number, check: () => void) {
  const before = { cozy: S.cozy, nowMs: S.nowMs, journeyStart: S.journeyStart, mon: S.mon, stats: S.stats }
  Object.assign(S, { cozy: true, nowMs: 100 * DAY, journeyStart: (100 - daysIn) * DAY })
  try {
    check()
  } finally {
    Object.assign(S, before)
  }
}

test("gen 2's mons met only in Johto stay out of the list and the scene till it opens, but /pokemon new brings one, in every session after", { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { mon: 'pikachu', wander: false, stats: { pikachu: { xp: xpAt(20), food: FULL, happiness: FULL } } }
  await startedWith($, on, saved, 0)
  const list = await run($, 'list')
  expect(list).toContain('steelix')
  expect(list).toContain('pichu')
  expect(list).not.toContain('lugia')
  expect(await run($, 'lugia')).toContain('Unknown option "lugia"')
  expect(await run($, 'new lugia')).toContain('Now showing')
  expect(saved['custom:lugia']).toEqual({ listed: true })
  expect(await run($, 'list')).toContain('lugia')
})

test('a gen 2 mon fetched before the mod had it is forgotten, one kept back till Johto staying shown', { timeoutMs: 60000 }, async ($, on) => {
  const fetched = { sprite: {}, moves: ['Tackle'] }
  const saved: Record<string, any> = { mon: 'pikachu', wander: false, stats: { pikachu: { xp: xpAt(20), food: FULL, happiness: FULL } }, 'custom:crobat': fetched, 'custom:lugia': fetched }
  const { clock } = await startedWith($, on, saved, 0)
  await clock.advance(1000)
  expect(saved['custom:crobat']).toBeUndefined()
  expect(saved['custom:lugia']).toEqual({ listed: true })
  expect(await run($, 'list')).toContain('lugia')
})

test('a Johto mon in the box stays your partner and in your party as a session starts, before Johto opens too', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { mon: 'chikorita', wander: false, partyPicks: ['chikorita', 'pikachu'], stats: { pikachu: { xp: xpAt(20), food: FULL, happiness: FULL, caught: true }, chikorita: { xp: xpAt(10), food: FULL, happiness: FULL, caught: true } } }
  await startedWith($, on, saved, 0)
  expect(await run($, '')).toMatch(/^Showing default Chikorita Lv\. 10/)
  expect(await run($, 'party')).toMatch(/^1 mon in your party, beside Chikorita:/)
})

test("Cozy mode has Gold and Silver's evolutions wait 60 days into the journey, and other modes never", async () => {
  await inCozy(59, () => expect(evolutionsOf('onix')).toEqual([]))
  await inCozy(60, () => expect(evolutionsOf('onix').map((e) => e.into)).toEqual(['steelix']))
  expect(evolutionsOf('gloom').map((e) => e.into)).toEqual(['vileplume', 'bellossom'])
})

test('an owed trade evolution whose item was taken plays even while Cozy mode has the rest wait', async () => {
  await inCozy(10, () => {
    Object.assign(S, { mon: 'onix', stats: { onix: { xp: xpAt(32), caught: true, evolveOwed: 'steelix', evolveHeld: 'Metal Coat' } } })
    expect(dueEvolution()).toBe('steelix')
    S.stats.onix = { xp: xpAt(32), caught: true, evolveOwed: 'steelix' }
    expect(dueEvolution()).toBeNull()
  })
})

test('in Cozy mode an Onix waits to become Steelix till 60 days from the day the journey began', { timeoutMs: 60000 }, async ($, on) => {
  await startedWith($, on, { ...structuredClone(ONIX), mode: 'cozy', journeyStart: 10 * DAY }, 69 * DAY)
  expect(await run($, 'evolve')).toBe("Onix doesn't evolve.")
})

test('in Cozy mode an Onix becomes Steelix 60 days from the day the journey began, no item needed', { timeoutMs: 60000 }, async ($, on) => {
  await startedWith($, on, { ...structuredClone(ONIX), mode: 'cozy', journeyStart: 10 * DAY }, 70 * DAY)
  expect(await run($, 'evolve')).toBe('Onix evolves without a Metal Coat, as Cozy mode lets it.')
})

test('your own Onix evolves with a Link Cable and a Metal Coat both, turned down without one, and /pokemon stop gives both back', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { ...structuredClone(ONIX), bag: { 'Link Cable': 1 } }
  const { clock } = await startedWith($, on, saved, 0)
  expect(await run($, 'evolve')).toBe('Onix needs a Metal Coat to evolve into Steelix. Items turn up from catches, fixed Bugs, Eggs, and unlocks.')
  saved.bag = { 'Link Cable': 1, 'Metal Coat': 1 }
  expect(await run($, 'evolve')).toBe('You trade Onix to a friend with a Metal Coat to hold, and they trade it right back.')
  expect(saved.bag).toEqual({})
  expect(await run($, 'stop')).toBe('Huh? Onix stopped evolving!')
  await clock.advance(1000)
  expect(saved.bag).toEqual({ 'Link Cable': 1, 'Metal Coat': 1 })
})

test("an Onix's own evolution cut short as the session ends gives its Link Cable and Metal Coat back", { timeoutMs: 60000 }, async ($, on) => {
  on('session.end', () => ({ sessionId: 's' }))
  const saved: Record<string, any> = { ...structuredClone(ONIX), bag: { 'Link Cable': 1, 'Metal Coat': 1 } }
  await startedWith($, on, saved, 0)
  expect(await run($, 'evolve')).toContain('Metal Coat to hold')
  await $.session.end({ reason: 'other' })
  expect(saved.bag).toEqual({ 'Link Cable': 1, 'Metal Coat': 1 })
  expect(saved.stats.steelix).toBeUndefined()
})

test("a /clear goes on in this process, so an Onix's evolution under way plays on, its items still held", { timeoutMs: 60000 }, async ($, on) => {
  on('session.end', () => ({ sessionId: 's' }))
  const saved: Record<string, any> = { ...structuredClone(ONIX), bag: { 'Link Cable': 1, 'Metal Coat': 1 } }
  await startedWith($, on, saved, 0)
  expect(await run($, 'evolve')).toContain('Metal Coat to hold')
  await $.session.end({ reason: 'clear' })
  expect(saved.bag).toEqual({})
  expect(await run($, 'stop')).toBe('Huh? Onix stopped evolving!')
})

// Johto as a region: setting off, Elm's starter, Gold and Silver's rules, the journey there
const NOON = new Date(2026, 10, 2, 12).getTime()
const today = dayKey(NOON)
const yesterday = dayKey(NOON - DAY)
const CHAMPION = { next: 0, run: [], fame: [{ at: NOON - 2 * DAY, team: ['pikachu'] }] }
// From 1.5.0 the S.S. Aqua Ticket comes with the Orange League won
const ORANGE_WON = { set: dayKey(NOON - 20 * DAY), ivy: NOON - 20 * DAY, arrived: [], crew: { drake: { at: NOON - 5 * DAY, mon: 'pikachu' } } }
const champion = (extra: Record<string, any> = {}): Record<string, any> => ({ mon: 'pikachu', wander: false, league: structuredClone(CHAMPION), orange: structuredClone(ORANGE_WON), route: { index: 3, day: yesterday }, tour: [0, 1, 2, 3], stats: { pikachu: { xp: xpAt(60), caught: true, food: FULL, happiness: FULL } }, ...extra })
// Set off in 1.4, before the Orange Islands, as a save in Johto may be
const sailed = (extra: Record<string, any> = {}) => champion({ orange: undefined, johto: { departed: yesterday }, region: { name: 'johto', day: today, from: 'kanto' }, ...extra })
const placeAt = (name: string) => JOHTO_ROUTES.find((p) => p.name === name)

test('a Champion sets off for Johto with /pokemon johto go, the ship sailing the next day, and one not yet Champion is told to enter the Hall of Fame first', { timeoutMs: 60000 }, async ($, on) => {
  const saved = champion()
  const { clock } = await startedWith($, on, saved, NOON)
  expect(await run($, 'johto')).toContain('Johto waits!')
  expect(await run($, 'johto go')).toMatch(/^⛵ The S\.S\. Aqua sails for Johto with the next day/)
  expect(saved.johto).toEqual({ departed: today })
  expect(saved.region).toEqual({ name: 'johto', day: dayKey(NOON + DAY), from: 'kanto' })
  // Elm tells of the babies Eggs may hold now
  await clock.advance(100)
  expect(saved.loreTold).toContain('johto-babies')
  expect(await run($, 'johto go')).toBe("You've set off for Johto already.")
  expect(await run($, 'johto')).toBe('⛵ The S.S. Aqua sails for Johto with the next day: your journey goes on at New Bark Town.')
  // Till the ship sails, Elm has nothing for you
  expect(await run($, 'johto chikorita')).toBe('Professor Elm waits for you in New Bark Town, once the S.S. Aqua has sailed.')
})

test('Elm tells of babies in Eggs as the save of a trainer who set off before he did loads, and not before setting off', { timeoutMs: 60000 }, async ($, on) => {
  const saved = sailed()
  await startedWith($, on, saved, NOON)
  expect(saved.loreTold).toContain('johto-babies')
  expect(oakSaid(saved)).toContain('Professor Elm called: Johto awaits! Eggs may hold baby Pokémon now too, the first forms of mons you know, like Pichu, Cleffa, and Igglybuff. Babies come only from Eggs, so keep one with you.')
})

test('a Champion not yet set off hears nothing of babies in Eggs', { timeoutMs: 60000 }, async ($, on) => {
  const saved = champion()
  await startedWith($, on, saved, NOON)
  expect(saved.loreTold ?? []).not.toContain('johto-babies')
})

test('once Johto opens, the entry of a Kanto kind with a baby names it, and Cozy mode, which sets Eggs aside, leaves it out', () => {
  const before = { johto: S.johto, cozy: S.cozy }
  const dex = { pikachu: { seen: 1, caught: 1 }, pidgey: { seen: 1, caught: 1 } }
  const baby = '🥚 Its baby Pichu hatches from Eggs'
  try {
    S.cozy = false
    S.johto = null
    expect(dexInfoLines(dex, 'pikachu', () => null)).not.toContain(baby)
    S.johto = { departed: today }
    expect(dexInfoLines(dex, 'pikachu', () => null)).toContain(baby)
    expect(dexInfoLines(dex, 'pidgey', () => null).join(' ')).not.toContain('🥚')
    S.cozy = true
    expect(dexInfoLines(dex, 'pikachu', () => null)).not.toContain(baby)
  } finally {
    S.johto = before.johto
    S.cozy = before.cozy
  }
})

test("a Champion not yet set off has Johto atop the Gyms tab, the S.S. Aqua rocking at sea, a gold bar atop the pane that its ✕ closes for good, and Professor Oak's word of it once", { timeoutMs: 60000 }, async ($, on) => {
  const saved = champion()
  const { clock } = await startedWith($, on, saved, NOON)
  const gyms = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'gyms', props: { title: 'Gyms', isFocused: false, bodyColumns: 100, placement: 'tab', scroll: { offset: 0, bodyRows: 40 }, view: {} } })
  await clock.advance(100)
  const tab = JSON.stringify(await gyms.drawn())
  expect(tab.indexOf('⛵ JOHTO WAITS')).toBeGreaterThan(-1)
  expect(tab.indexOf('⛵ JOHTO WAITS')).toBeLessThan(tab.indexOf('Gyms · Badges'))
  expect(tab).toContain('"isInteractive":true')
  expect(tab).toContain('The S.S. Aqua sailing west to Johto')
  const pane = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await clock.advance(100)
  expect(JSON.stringify(await pane.drawn())).toContain('"waits!"')
  await pane.press({ key: 'johtobar-close', in: 'johto-bar' })
  await clock.advance(100)
  expect(saved.johtoBarClosed).toBe(true)
  expect(JSON.stringify(await pane.drawn())).not.toContain('"waits!"')
  const elm = () => oakSaid(saved).filter((said) => said.startsWith('Champion, Professor Elm called from New Bark Town'))
  await advanceMinutes(clock, 2)
  expect(elm()).toHaveLength(1)
  await advanceMinutes(clock, 3)
  expect(elm()).toHaveLength(1)
})

test("the gold bar's words go under its title on a narrow pane and beside it on a wide one, its rows counted either way", () => {
  // Frame 2, then the framed button's three rows and the words' under them, or the most of the two beside, and the gap
  expect(johtoBarRows(60, 6)).toBeGreaterThan(johtoBarRows(120, 6))
  expect(johtoBarRows(120, 6)).toBe(6)
  expect(johtoBarRows(60, 6)).toBeGreaterThanOrEqual(6)
})

test("Johto's map has a frame of its own, further east than Kanto's, every place's dot, fog, and name within it, its way to Kanto at its edge", () => {
  expect(mapSize('kanto')).toEqual([360, 306])
  expect(mapSize('johto')).toEqual([426, 306])
  const svg = mapSvg({}, { region: 'johto', exit: true })
  expect(svg).toContain('viewBox="-10 0 142 102" width="426" height="306"')
  expect(svg).toContain('x2="130" y2="64"')
  expect(mapLegendSvg(false, 'johto')).toContain('viewBox="-10 0 142 ')
  // A dot's fog reaches 4.3 of the map's units each way, and a name about 1.6 a letter at the
  // map's font size, from where LABELS starts it
  const LETTER = 1.6
  for (const place of REGIONS.johto.places) {
    const [x] = place.at
    const named = place.name.length * LETTER
    const side = place.label ?? 'above'
    const [left, right] = side === 'right' ? [x + 4.4, x + 4.4 + named] : side === 'left' ? [x - 4.4 - named, x - 4.4] : [x - named / 2, x + named / 2]
    expect(Math.min(left, x - 4.3)).toBeGreaterThan(-10)
    expect(Math.max(right, x + 4.3)).toBeLessThan(132)
  }
})

test('the S.S. Aqua banner moves by its own SMIL, its waves rolling a tile and back, and fits what the desktop draws', () => {
  const svg = aquaBannerSvg()
  expect(svg).toMatch(/^<svg [^>]*viewBox="0 0 160 44"/)
  expect(svg.match(/<animateTransform /g)).toHaveLength(5)
  expect(svg.length).toBeLessThan(131072)
  expect(aquaBannerSvg()).toBe(svg)
  expect(AQUA_SIZE).toEqual([160, 44])
})

// A desktop tab of the mod's, as wide as columns
const tabMount = (requestId: string, title: string, columns = 100) => ({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId, props: { title, isFocused: false, bodyColumns: columns, placement: 'tab', scroll: { offset: 0, bodyRows: 80 }, view: {} } })

test("the banner's Set off opens the Johto tab, its frames telling what Johto brings, and setting off is decided at its foot: Not yet closes it, and Yes, set off sets off", { timeoutMs: 60000 }, async ($, on) => {
  const { opened, closed } = paneEngine(on)
  const saved = champion()
  const { clock } = await startedWith($, on, saved, NOON)
  const gyms = await $.ui.mount(tabMount('gyms', 'Gyms'))
  await gyms.press({ key: 'johto-go', in: 'johto' })
  expect(opened.some((e) => e.id === 'johtointro' && e.focus)).toBe(true)
  expect(saved.johto).toBeUndefined()
  expect(saved.johtoIntro).toBeTruthy()
  const intro = await $.ui.mount(tabMount('johtointro', 'Johto'))
  const tab = JSON.stringify(await intro.drawn())
  for (const words of ['🐾 Pokémon to catch', '🌑 New types: Dark and Steel', '📊 Type chart changes', '🔁 Kanto mons evolve further', '🗺 The region', 'Map of Johto', '⛵ Yes, set off', 'Not yet']) expect(tab).toContain(words)
  expect(tab).toContain(JOHTO_DEX.length + ' Pokémon never seen in Kanto live in Johto')
  // The types and the chart's changes in tables, the Kanto mons that evolve further named alone,
  // the map's places under fog
  for (const words of ["🧪 Professor Elm's Pokémon", 'Hits hard', 'Nothing from', 'Attacking', '×½', '10 Kanto mons evolve further', '• Eevee has new evolutions.', '• Slowpoke can now evolve in different ways.', '• Chansey gained an evolution.', '…and many more.', 'A few new babies hatch from Eggs too.', '26 places to find']) expect(tab).toContain(words)
  for (const words of ['Golbat', 'Pichu', 'as Gold and Silver changed', 'Togepi', 'Mt. Silver', 'Cherrygrove City', 'Ecruteak City']) expect(tab).not.toContain(words)
  // Every other row of a table striped
  expect(tab).toContain('"backgroundColor":"rgba(128, 128, 128, 0.12)"')
  expect(tab).toContain('Falkner')
  expect(tab).toContain('Champion Lance')
  await intro.press({ key: 'johto-not-yet', in: 'johto-intro' })
  expect(closed.some((e) => e.id === 'johtointro')).toBe(true)
  expect(saved.johto).toBeUndefined()
  await intro.press({ key: 'johto-sure', in: 'johto-intro' })
  expect(saved.johto).toEqual({ departed: today })
  await clock.advance(100)
  expect(JSON.stringify(await intro.drawn())).not.toContain('⛵ Yes, set off')
  // Once set off, a button beside the Gyms tab's regions opens it, and it opens by itself no more
  expect(JSON.stringify(await gyms.drawn())).toContain('📖 About Johto')
  const before = opened.filter((e) => e.id === 'johtointro').length
  await advanceMinutes(clock, 2)
  expect(opened.filter((e) => e.id === 'johtointro')).toHaveLength(before)
  await gyms.press({ key: 'johto-intro', in: 'gyms-region' })
  expect(opened.filter((e) => e.id === 'johtointro')).toHaveLength(before + 1)
})

test('/pokemon johto intro tells what Johto brings, opens by itself once on the desktop after setting off by command, and waits for the Hall of Fame', { timeoutMs: 60000 }, async ($, on) => {
  const { opened } = paneEngine(on)
  const saved = champion()
  const { clock } = await startedWith($, on, saved, NOON)
  const text = await run($, 'johto intro')
  expect(text).toContain('🗺 The region')
  expect(text).toMatch(/Attacking +Defending +Kanto +Johto/)
  expect(text).toContain('• Eevee has new evolutions.')
  expect(text).toContain('/pokemon johto go sets off')
  // What's left in Kanto, every beat of its story told as what to do
  expect(text).toContain('📋 Left to do in Kanto')
  expect(text).toContain("👻 Solve the mystery of the Pokémon Tower's restless ghost.")
  expect(text).toContain('🚀 Face Giovanni once more on Route 23.')
  expect(text).toMatch(/Blue waits for a battle at .*Route 5, and .*Route 22, one after another\./)
  for (const title of ['⚔️ Your rival', '🔍 Puzzles', '🚀 Team Rocket', '📕 Pokédex', '🔁 Trades and requests']) expect(text).toContain('  ' + title)
  expect(text).toContain('❔ 5 legendary Pokémon still hide somewhere in Kanto.')
  expect(text).toMatch(/📕 \d+ Kanto species still to catch\./)
  expect(text).toContain('🌫 ' + (KANTO_COUNT - 4) + ' places in Kanto still under fog.')
  expect(text).not.toContain('undefined')
  // The desktop seen as the pane draws there
  await (await $.ui.mount({ ...PANE, surface: 'desktop' })).drawn()
  await run($, 'johto go')
  await advanceMinutes(clock, 2)
  expect(opened.filter((e) => e.id === 'johtointro')).toHaveLength(1)
  await advanceMinutes(clock, 3)
  expect(opened.filter((e) => e.id === 'johtointro')).toHaveLength(1)
  expect(await run($, 'johto intro')).not.toContain('/pokemon johto go')
})

test('one not yet Champion has no Johto tab to see', { timeoutMs: 60000 }, async ($, on) => {
  await startedWith($, on, champion({ league: { next: 0, run: [], fame: [] } }), NOON)
  expect(await run($, 'johto intro')).toBe('The S.S. Aqua takes a Champion to Johto: enter the Hall of Fame first.')
})

test("in Cozy mode the Johto tab opens by itself once gen 2 comes, its frames those that fit, no region, map, or setting off", { timeoutMs: 60000 }, async ($, on) => {
  const { opened } = paneEngine(on)
  const saved: Record<string, any> = { mon: 'pikachu', mode: 'cozy', wander: false, journeyStart: NOON - 61 * DAY, stats: { pikachu: { xp: xpAt(20), caught: true, food: FULL, happiness: FULL } } }
  const { clock } = await startedWith($, on, saved, NOON)
  await (await $.ui.mount({ ...PANE, surface: 'desktop' })).drawn()
  await advanceMinutes(clock, 2)
  expect(opened.filter((e) => e.id === 'johtointro')).toHaveLength(1)
  const tab = JSON.stringify(await (await $.ui.mount(tabMount('johtointro', 'Johto'))).drawn())
  expect(tab).toContain('JOHTO COMES TO KANTO')
  expect(tab).toContain('🔁 Kanto mons evolve further')
  for (const words of ['🗺 The region', 'Map of Johto', 'Yes, set off', 'Falkner', '📋 Left to do in Kanto']) expect(tab).not.toContain(words)
  await advanceMinutes(clock, 3)
  expect(opened.filter((e) => e.id === 'johtointro')).toHaveLength(1)
})

test('one not yet Champion stays in Kanto', { timeoutMs: 60000 }, async ($, on) => {
  const saved = champion({ league: { next: 0, run: [], fame: [] } })
  await startedWith($, on, saved, NOON)
  expect(await run($, 'johto go')).toBe('The S.S. Aqua takes a Champion to Johto: enter the Hall of Fame first.')
  expect(saved.johto).toBeUndefined()
})

test("once the ship has sailed the journey is at New Bark Town, and Elm's pick gives a Lv. 5 starter, the rival running off with the one strong against it", { timeoutMs: 60000 }, async ($, on) => {
  const saved = sailed()
  await startedWith($, on, saved, NOON)
  const map = await run($, 'map')
  expect(map).toContain('Johto, a place for each day of work:')
  expect(map).toContain('Your journey starts at New Bark Town with your next turn of work.')
  expect(await run($, 'johto pikachu')).toBe("Pick one of Professor Elm's three: Chikorita, Cyndaquil, Totodile.")
  const picked = await run($, 'johto cyndaquil')
  expect(picked).toContain('Cyndaquil (Lv. 5) joined your box!')
  expect(picked).toContain('Totodile')
  expect(saved.johto.starter).toBe('cyndaquil')
  expect(saved.stats.cyndaquil.xp).toBe(xpAt(5))
  expect(await run($, 'johto totodile')).toBe('Professor Elm has no Pokémon waiting for you now.')
})

test("before setting off gen 2's kinds are not in the Pokédex, a Crobat had in Kanto too", { timeoutMs: 60000 }, async ($, on) => {
  await startedWith($, on, champion({ dex: { pikachu: { seen: 1, caught: 1 } } }), NOON)
  expect(await run($, 'dex crobat')).toContain("isn't in the Pokédex")
})

test("after setting off a Johto kind has its Pokédex entry, and research covers Kanto's kinds alone", { timeoutMs: 60000 }, async ($, on) => {
  const saved = sailed({ dex: { pikachu: { seen: 1, caught: 1 }, sentret: { seen: 1, caught: 1 } } })
  await startedWith($, on, saved, NOON)
  const entry = await run($, 'dex sentret')
  expect(entry).toContain('#161 Sentret')
  expect(entry).toContain('Caught')
  expect(await run($, 'research sentret')).toBe("Sentret is Johto's: Professor Oak's research covers Kanto's 151 kinds.")
})

test("in Johto a place worked at in Kanto is a trip away, and travel stay takes the journey back there for good", { timeoutMs: 60000 }, async ($, on) => {
  const saved = sailed({ johtoRoute: { index: 0, day: today }, johtoTour: [0] })
  await startedWith($, on, saved, NOON)
  expect(await run($, 'travel cerulean cave')).toContain("isn't on your map yet: you haven't worked a day there.")
  expect(await run($, 'travel stay route 22')).toMatch(/^🏠 Back in Kanto for good: the journey goes on from .*Route 22\./)
  expect(saved.region).toEqual({ name: 'kanto', day: today, from: 'johto' })
  expect(saved.route).toEqual({ index: 1, day: today })
  expect(await run($, 'map')).toContain('Kanto, a place for each day of work:')
})

test("travel stay as a day's first doing counts that day of the journey, as a turn of work first would", { timeoutMs: 60000 }, async ($, on) => {
  const saved = sailed({ johtoRoute: { index: 0, day: yesterday }, johtoTour: [0], legendRest: { left: 3, counted: yesterday } })
  await startedWith($, on, saved, NOON)
  expect(await run($, 'travel stay route 22')).toMatch(/^🏠 Back in Kanto for good/)
  expect(saved.legendRest).toEqual({ left: 2, counted: today })
  expect(saved.route).toEqual({ index: 1, day: today })
})

test("on a trip to Kanto before Johto's first turn of work the map draws, and its button takes the journey back to the trip's place for good", { timeoutMs: 60000 }, async ($, on) => {
  const saved = sailed()
  const { clock } = await startedWith($, on, saved, NOON)
  expect(await run($, 'travel route 22')).toMatch(/^✈ You fly to .*Route 22 for the day/)
  const map = await $.ui.mount({ ...PANE, requestId: 'map', surface: 'desktop' })
  await clock.advance(100)
  const drawn = JSON.stringify(await map.drawn())
  expect(drawn).toContain('the story and the errands waiting there.')
  expect(drawn).toContain('🏠 Back to Kanto for good')
  await map.press({ key: 'travel-stay', in: 'travel-stay-map' })
  expect(saved.region).toEqual({ name: 'kanto', day: today, from: 'johto' })
  expect(saved.route).toEqual({ index: 1, day: today })
})

test("back in Kanto before Johto's first day of work, New Bark Town still takes the journey back to Johto", { timeoutMs: 60000 }, async ($, on) => {
  const saved = sailed({ johto: { departed: yesterday, starter: 'cyndaquil' }, dex: { pikachu: { seen: 1, caught: 1 }, sentret: { seen: 1, caught: 1 } } })
  await startedWith($, on, saved, NOON)
  expect(await run($, 'dex')).toContain('Johto: seen 1, caught 1 of 100.')
  expect(await run($, 'travel stay route 22')).toMatch(/^🏠 Back in Kanto for good/)
  expect(await run($, 'johto')).toContain('Your journey is back in Kanto: /pokemon travel <place> takes you to Johto for a day')
  expect(await run($, 'travel stay new bark town')).toMatch(/^⛵ Back in Johto for good: the journey goes on from .*New Bark Town\./)
  expect(saved.region).toEqual({ name: 'johto', day: today, from: 'kanto' })
  expect(saved.johtoTour).toEqual([0])
})

test('before the ship sails New Bark Town is no trip away', { timeoutMs: 60000 }, async ($, on) => {
  await startedWith($, on, champion({ johto: { departed: today }, region: { name: 'johto', day: dayKey(NOON + DAY), from: 'kanto' } }), NOON)
  expect(await run($, 'travel new bark town')).toContain("isn't on your map yet")
  expect(await run($, 'dex')).toContain('Johto: seen 0, caught 0 of 100.')
})

test("before setting off the terminal's Pokédex counts Kanto's alone", { timeoutMs: 60000 }, async ($, on) => {
  await startedWith($, on, champion(), NOON)
  expect(await run($, 'dex')).not.toContain('Johto:')
})

test("Elm's gift in Cozy mode is his starter on setting off, so he offers no other", { timeoutMs: 60000 }, async ($, on) => {
  const saved = champion({ elmStarter: { value: 'totodile', by: 'another' } })
  await startedWith($, on, saved, NOON)
  await run($, 'johto go')
  expect(saved.johto).toEqual({ departed: today, starter: 'totodile' })
})

test("Silver's team, set off with Elm's gift from Cozy mode, grows from the one he took from Elm's lab", { timeoutMs: 60000 }, async ($, on) => {
  const toasts = toastsOf(on)
  const saved = champion({ elmStarter: { value: 'totodile', by: 'another' }, debug: true })
  const { clock } = await startedWith($, on, saved, NOON)
  await run($, 'johto go')
  expect(await run($, 'story silver1')).toMatch(/^You meet /)
  await clock.advance(30000)
  expect(toasts.join(' ')).toContain('Chikorita')
  expect(toasts.join(' ')).not.toContain('Cyndaquil')
})

test('once you have set off, Cozy mode sends no starter of its own, as Elm keeps his for the journey', { timeoutMs: 60000 }, async ($, on) => {
  const saved = sailed({ mode: 'cozy', journeyStart: NOON - 100 * DAY })
  const { clock } = await startedWith($, on, saved, NOON)
  await clock.advance(61000)
  expect(saved.elmStarter).toBeUndefined()
})

// Johto badges won, the first n leaders' as saved
const badges = (n: number) => Object.fromEntries(['falkner', 'bugsy', 'whitney', 'morty', 'chuck', 'jasmine', 'pryce', 'clair'].slice(0, n).map((key) => [key, { at: 1, mon: 'pikachu' }]))

test("Elm's two other starters come as Eggs, one after 4 Johto badges and the last after 8", { timeoutMs: 60000 }, async ($, on) => {
  const toasts = toastsOf(on)
  const saved = sailed({ johto: { departed: yesterday, starter: 'cyndaquil' }, elmEgg: { at: 1, by: 'another' }, johtoGyms: badges(8) })
  const { clock } = await startedWith($, on, saved, NOON)
  await clock.advance(61000)
  expect(saved.egg?.mon).toBe('chikorita')
  expect(toasts.some((text) => text.startsWith('Professor Elm called to cheer your 4 Johto badges, and sent you an Egg from his lab.'))).toBe(true)
  await clock.advance(60000)
  expect(saved.eggsWaiting?.map((egg) => egg.mon)).toEqual(['totodile'])
  expect(saved.elmStarterEggs.value).toEqual(['chikorita', 'totodile'])
})

test("Elm sends no starter's Egg before 4 Johto badges", { timeoutMs: 60000 }, async ($, on) => {
  const saved = sailed({ johto: { departed: yesterday, starter: 'cyndaquil' }, elmEgg: { at: 1, by: 'another' }, johtoGyms: badges(3) })
  const { clock } = await startedWith($, on, saved, NOON)
  await clock.advance(121000)
  expect(saved.egg).toBeUndefined()
  expect(saved.elmStarterEggs).toBeUndefined()
})

test("in Cozy mode Elm's two other starters hatch as they come, 30 and 60 days after his gift", { timeoutMs: 60000 }, async ($, on) => {
  const toasts = toastsOf(on)
  const saved = champion({ mode: 'cozy', journeyStart: NOON - 100 * DAY, elmEgg: { at: 1, by: 'another' }, elmStarter: { value: 'totodile', by: 'another' }, dex: { totodile: { seen: NOON - 31 * DAY, caught: NOON - 31 * DAY } }, stats: { pikachu: { xp: xpAt(60), caught: true, food: FULL, happiness: FULL }, totodile: { xp: xpAt(5), caught: true } } })
  const { clock } = await startedWith($, on, saved, NOON)
  await clock.advance(61000)
  expect(saved.stats.chikorita).toBeDefined()
  // Its toast, behind any open before it
  await clock.advance(10000)
  expect(toasts.some((text) => text.startsWith('Professor Elm called, glad to hear how well your Totodile is doing, and sent you an Egg from his lab.'))).toBe(true)
  expect(saved.stats.cyndaquil).toBeUndefined()
  expect(saved.elmStarterEggs.value).toEqual(['chikorita'])
})

test("the journey's day, and a trip left, go by the region the journey is in", () => {
  const before = { cozy: S.cozy, nowMs: S.nowMs, route: S.route, johto: S.johto, regionMove: S.regionMove, johtoJourney: S.johtoJourney, travelOpen: S.travelOpen, tourCount: S.tourCount, trip: S.trip }
  try {
    Object.assign(S, { cozy: false, nowMs: NOON, route: { index: 3, day: dayKey(NOON - 5 * DAY) }, johto: { departed: dayKey(NOON - 6 * DAY), starter: null, rival: null }, regionMove: { name: 'johto', day: dayKey(NOON - 5 * DAY), from: 'kanto' }, travelOpen: false, tourCount: 4, trip: null })
    S.johtoJourney = { ...before.johtoJourney, route: { index: 2, day: yesterday }, tourCount: 3 }
    expect(journeyDay()).toBe(yesterday)
    // In Kanto with its Fast Travel shut, a trip waits on Johto: a place worked a day at there, and
    // New Bark Town once the ship has sailed
    S.regionMove = null
    expect(journeyDay()).toBe(dayKey(NOON - 5 * DAY))
    S.johto = { ...S.johto, departed: today }
    S.johtoJourney = { ...S.johtoJourney, toured: new Set() }
    expect(tripLeft()).toBe(false)
    S.johtoJourney = { ...S.johtoJourney, toured: new Set([2]) }
    expect(tripLeft()).toBe(true)
    S.johto = { ...S.johto, departed: yesterday }
    S.johtoJourney = { ...S.johtoJourney, toured: new Set() }
    expect(tripLeft()).toBe(true)
  } finally {
    Object.assign(S, before)
  }
})

test("Gold and Silver's rules start on setting off: the chart, Magnemite's Steel, and Dark and Steel among the types", () => {
  const before = S.johto
  try {
    S.johto = null
    expect(matchup(['Ghost'], ['Psychic'])).toBe(0)
    expect(MON_TYPES.magnemite).toEqual(['Electric'])
    expect(typesNow()).not.toContain('Steel')
    S.johto = { departed: today, starter: null, rival: null }
    expect(matchup(['Ghost'], ['Psychic'])).toBe(2)
    expect(matchup(['Bug'], ['Poison'])).toBe(0.5)
    expect(MON_TYPES.magnemite).toEqual(['Electric', 'Steel'])
    expect(typesNow()).toEqual(expect.arrayContaining(['Dark', 'Steel']))
  } finally {
    S.johto = before
  }
})

test("Johto's day and night mons come by the mod's clock", () => {
  const before = S.nowMs
  try {
    S.nowMs = NOON
    expect(placeWild(placeAt('Route 29'), {})).toContain('pidgey')
    expect(placeWild(placeAt('Route 29'), {})).not.toContain('hoothoot')
    S.nowMs = NOON + 10 * 60 * 60 * 1000
    expect(placeWild(placeAt('Route 29'), {})).toContain('hoothoot')
    expect(placeWild(placeAt('Route 29'), {})).not.toContain('pidgey')
  } finally {
    S.nowMs = before
  }
})

test("the Pokédex counts Kanto's, Johto's, or both, each with its own diploma", () => {
  const dex = Object.fromEntries(JOHTO_DEX.map((key) => [key, { seen: 1, caught: 1 }]))
  expect(dexPage(dex, 40, null, () => null, PAGE_BUDGET, { region: 'johto' }).head).toContain('caught 100 of 100')
  expect(dexPage(dex, 40, null, () => null, PAGE_BUDGET, { region: 'all' }).head).toContain('caught 100 of 251')
  expect(diplomaLine(dex, 'johto')).toContain('Professor Elm certifies that you caught all 100 kinds of the Johto Pokédex')
  expect(diplomaLine(dex)).toBeNull()
})

test("a Johto kind's Pokédex entry tells how to get it, and Dark and Steel's medal outfits wait for Gold and Silver's rules", () => {
  const before = { johto: S.johto, outfitFacts: S.outfitFacts }
  try {
    S.johto = { departed: today, starter: null, rival: null }
    const lines = (key: string) => dexInfoLines({ [key]: { seen: 1 } }, key, () => null).join(' ')
    expect(lines('sentret')).toContain('Found in the wild in Johto')
    expect(lines('heracross')).toContain('Found in the wild in Johto')
    expect(lines('chikorita')).toContain('A gift from Professor Elm, one of his three')
    expect(lines('hitmontop')).toContain('Evolve Tyrogue into Hitmontop at Lv. 20, one in three')
    expect(lines('unown')).toContain('Found in the wild in Johto')
    S.outfitFacts = null
    expect(nextToEarn(99).map((o) => o.name)).toContain('The Dark color')
    S.johto = null
    expect(nextToEarn(99).map((o) => o.name)).not.toContain('The Dark color')
    expect(nextToEarn(99).map((o) => o.name)).not.toContain('The Steel color')
  } finally {
    Object.assign(S, before)
  }
})

test("what's left in Kanto names a legend met and its place, one on the trail by its place alone, Mew met, a person met, and a place's trades in one line, or nothing", () => {
  const before = { storyBeats: S.storyBeats, errands: S.errands, tourCount: S.tourCount, legendTrail: S.legendTrail, stats: S.stats }
  const all = Object.fromEntries([...DEX, ...LEGENDARY].map((mon) => [mon, { seen: 1, caught: 1 }]))
  const given = Object.fromEntries(Object.keys(ERRANDS).map((key) => [key, { met: 1, given: 1 }]))
  try {
    // A Seel of your own, so the Trader's for it never comes to pass
    Object.assign(S, { storyBeats: [], errands: given, tourCount: ROUTES.length, legendTrail: [], stats: { seel: { caught: true } } })
    expect(kantoLeftSections(all)).toEqual([])
    const trades = Object.keys(ERRANDS).filter((key) => ERRANDS[key].trade && ERRANDS[key].at === 'Cinnabar Mansion')
    expect(trades.length).toBeGreaterThan(1)
    Object.assign(S, { errands: { ...given, bill: { met: 1 }, ...Object.fromEntries(trades.map((key) => [key, { met: 1 }])) }, legendTrail: ['moltres'] })
    const sections = kantoLeftSections({ ...all, articuno: { seen: 1 }, moltres: undefined, mew: { seen: 1 } })
    expect(sections.map((section) => section.key)).toEqual(['pokedex', 'puzzles', 'errands'])
    expect(sections.flatMap((section) => section.lines)).toEqual([
      // The legends still to catch are species still to catch too
      '📕 3 Kanto species still to catch.',
      '❄️ Articuno still waits to be caught at ❄️ Seafoam Islands.',
      '🔥 A legendary Pokémon waits at ' + ROUTES.find((place) => place.legend === 'moltres').icon + ' ' + ROUTES.find((place) => place.legend === 'moltres').name + '.',
      '✨ Mew still roams free, coming by once in a great many answered turns.',
      '🔁 ' + ROUTES.find((place) => place.name === 'Cinnabar Mansion').icon + ' Cinnabar Mansion: Traders give Electrode for Raichu and Tangela for Venonat.',
      '💬 Bill at ' + ROUTES.find((place) => place.name === 'Route 24').icon + ' Route 24 still waits on your help.',
    ])
  } finally {
    Object.assign(S, before)
  }
})

test("every Johto kind can be caught: Unown at the Ruins of Alph alone, and Hitmontop from one Tyrogue in three", () => {
  const ruins = JOHTO_ROUTES.find((place) => place.name === 'Ruins of Alph')
  expect(wildOf(ruins)).toContain('unown')
  expect(anyWild()).not.toContain('unown')
  expect(levelEvolutionOf('tyrogue', NOON, { met: 3000 })?.into).toBe('hitmontop')
  expect(levelEvolutionOf('tyrogue', NOON, { met: 3001 })?.into).toBe('hitmonlee')
  const reached = new Set([...JOHTO_WILD, ...PLACE_ONLY, ...JOHTO_LEGENDARY, ...ELM_STARTERS, ...JOHTO_IN_KANTO])
  for (const key of [...reached]) for (const entry of everyEvolutionOf(key)) reached.add(entry.into)
  for (const key of [...reached]) for (const entry of everyEvolutionOf(key)) reached.add(entry.into)
  expect(JOHTO_DEX.filter((key) => !reached.has(key))).toEqual([])
})

test('/pokemon evolve takes a Tyrogue its own ways alone, so one not balanced never becomes Hitmontop', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { mon: 'tyrogue', wander: false, stats: { tyrogue: { xp: xpAt(25), caught: true, met: 3001, food: FULL, happiness: FULL } } }
  await startedWith($, on, saved, NOON)
  const reply = await run($, 'evolve hitmontop')
  expect(reply).toContain('can become')
  expect(reply).not.toContain('Hitmontop')
})

test("a gen 2 mon caught before Johto, as Winter's Delibird, is listed at once, to be shown and kept in the Box", () => {
  const before = { caughtCount: S.caughtCount, legendDex: S.legendDex, dexShiny: S.dexShiny, caughtKinds: S.caughtKinds }
  try {
    applyDex({ delibird: { seen: 1, caught: 1 } })
    expect(MONS).toContain('delibird')
  } finally {
    Object.assign(S, before)
  }
})

test("a mon owed a trade's evolution, its item held, waits for that one, not the level's", () => {
  const before = { mon: S.mon, stats: S.stats, evolving: S.evolving }
  try {
    Object.assign(S, { mon: 'slowpoke', evolving: false, stats: { slowpoke: { xp: xpAt(40), caught: true, food: FULL, happiness: FULL, evolveOwed: 'slowking', evolveHeld: "King's Rock" } } })
    expect(readyToEvolve()).toBe(null)
    S.stats = { slowpoke: { xp: xpAt(40), caught: true, food: FULL, happiness: FULL } }
    expect(readyToEvolve()).toBe('slowbro')
  } finally {
    Object.assign(S, before)
  }
})
