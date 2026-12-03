import { test, expect } from '../tests/kit.ts'
import { ANSWERED, BAND, quickTools, startedWith, toastsOf } from '../tests/helpers.ts'
import { CARD_KEYS, cardHtml } from './card.js'
import { itemUse } from './items.js'
import { journeyBars } from './play/journey.js'
import { CASE_KEYS } from './play/roompane.js'
import { dexText } from './texts.js'
import { trophyLines } from './trophies.js'
import { JOHTO_GYMS } from './gyms-johto.js'
import { dayKey } from './journal.js'
import { xpAt } from './levels.js'
import { JOHTO_ROUTES } from './routes-johto.js'
import { daysBetween, placeAfter, tourCountOf, tourPlaces } from './routes.js'
import { S } from './state.js'
import { dueBeats, storyBeats, storyOf } from './story.js'

const run = async ($, args: string) => (await $.command.run({ command: 'pokemon', args })).text
const FULL = { value: 100, at: 0 }
const DAY = 24 * 60 * 60 * 1000
const NOON = new Date(2026, 10, 2, 12).getTime()
const today = dayKey(NOON)
const yesterday = dayKey(NOON - DAY)
const SILVER = JOHTO_ROUTES.findIndex((p) => p.name === 'Mt. Silver')
const placeAt = (name: string) => JOHTO_ROUTES.findIndex((p) => p.name === name)
const KANTO_BADGES = Object.fromEntries(['brock', 'misty', 'surge', 'erika', 'koga', 'sabrina', 'blaine', 'giovanni'].map((k) => [k, { at: 1, mon: 'pikachu' }]))
const JOHTO_FAME = { next: 0, run: [], fame: [{ at: NOON - 2 * DAY, team: ['mewtwo'] }] }

// A Champion in Johto since yesterday, at place today, with mon at level, the work tools quick
function inJohto(mon: string, level: number, place: number, extra: Record<string, any> = {}): Record<string, any> {
  return {
    mon, wander: false, journal: [], gyms: structuredClone(KANTO_BADGES), gymOpenTold: 'giovanni',
    league: { next: 0, run: [], fame: [{ at: NOON - 9 * DAY, team: [mon] }] },
    johto: { departed: dayKey(NOON - 5 * DAY), starter: 'cyndaquil' }, region: { name: 'johto', day: dayKey(NOON - 4 * DAY), from: 'kanto' },
    johtoRoute: { index: place, day: today }, johtoTour: [...Array(place + 1).keys()].filter((i) => i !== SILVER),
    stats: { [mon]: { xp: xpAt(level), caught: true, food: FULL, happiness: FULL } },
    ...extra,
  }
}

async function started($, on, saved: Record<string, any>) {
  const toasts = toastsOf(on)
  quickTools(on)
  on('turn.complete', () => ({ text: '' }))
  const { clock } = await startedWith($, on, saved, NOON)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  await clock.advance(1000)
  return { toasts, clock }
}

// Work until done says so, or the work runs out
async function workUntil($, clock, done: () => boolean, rounds = 60) {
  for (let k = 0; k < rounds && !done(); k++) {
    await $.tool.call({ tool: 'Read', file_path: '/work/a.ts' })
    await $.turn.complete(ANSWERED)
    await clock.advance(8000)
  }
}

test("Mt. Silver comes last on Johto's route, skipped till you are Johto's Champion, and the tour counts the 26 places before it", () => {
  const before = S.johtoLeague
  try {
    expect(SILVER).toBe(JOHTO_ROUTES.length - 1)
    expect(tourPlaces('johto')).toHaveLength(26)
    expect(tourCountOf(new Set([0, 5, SILVER]), 'johto')).toBe(2)
    S.johtoLeague = { next: 0, run: [], fame: [] }
    expect(placeAfter(SILVER - 1, 'johto')).toBe(0)
    expect(daysBetween(0, SILVER, 'johto')).toBe(Infinity)
    S.johtoLeague = structuredClone(JOHTO_FAME)
    expect(placeAfter(SILVER - 1, 'johto')).toBe(SILVER)
    expect(placeAfter(SILVER, 'johto')).toBe(0)
    expect(daysBetween(SILVER - 1, 1, 'johto')).toBe(3)
  } finally {
    S.johtoLeague = before
  }
})

test("in Johto /pokemon gyms tells Johto's badges, Falkner first, and /pokemon gyms kanto Kanto's", { timeoutMs: 60000 }, async ($, on) => {
  await started($, on, inJohto('pikachu', 60, 1))
  const gyms = await run($, 'gyms')
  expect(gyms).toContain('Johto')
  expect(gyms).toContain('Falkner')
  expect(await run($, 'gyms kanto')).toContain('Boulder Badge')
  expect(await run($, 'gyms johto')).toBe(gyms)
})

test('before setting off /pokemon gyms johto is turned down', { timeoutMs: 60000 }, async ($, on) => {
  const saved = inJohto('pikachu', 60, 1)
  delete saved.johto
  delete saved.region
  delete saved.johtoRoute
  delete saved.johtoTour
  await started($, on, saved)
  expect(await run($, 'gyms johto')).toBe("Johto's gyms wait across the sea: /pokemon gyms shows Kanto's.")
})

test("beating Falkner in Johto earns the Zephyr Badge, kept with Johto's badges and not Kanto's, and Bugsy waits on the Slowpoke Well", { timeoutMs: 180000 }, async ($, on) => {
  const saved = inJohto('pikachu', 60, 1)
  const { toasts, clock } = await started($, on, saved)
  expect(await run($, 'gym')).toBe('You challenge Leader Falkner of the Flying-type gym! Pikachu steps up.')
  await workUntil($, clock, () => Boolean(saved.johtoGyms?.falkner))
  await clock.advance(1600)
  expect(saved.johtoGyms.falkner).toMatchObject({ mon: 'pikachu' })
  expect(Object.keys(saved.gyms)).toHaveLength(8)
  expect(toasts.some((t) => t.includes('Zephyr Badge'))).toBe(true)
  expect(await run($, 'gym')).toBe('🔒 Azalea Town is too quiet: its Slowpoke are gone, and Bugsy has gone looking for whoever took them. Professor Oak may know more.')
  expect(cardHtml(saved, NOON)).toContain('Johto badges · 1 / 8')
})

test("Morty's gym waits on a day at the Burned Tower", { timeoutMs: 60000 }, async ($, on) => {
  const won = Object.fromEntries(['falkner', 'bugsy', 'whitney'].map((k) => [k, { at: 1, mon: 'pikachu' }]))
  const ecruteak = placeAt('Ecruteak City')
  const saved = inJohto('pikachu', 62, ecruteak, { johtoGyms: won })
  await started($, on, saved)
  expect(await run($, 'gym')).toBe("🔒 Morty's gym is empty. A note on its door says he went to the old Burned Tower, to see what woke there. Professor Oak may know more.")
  expect(await run($, 'gyms')).toContain('Burned Tower')
})

test("Morty's gym is open once the journey has spent a day at the Burned Tower", { timeoutMs: 60000 }, async ($, on) => {
  const won = Object.fromEntries(['falkner', 'bugsy', 'whitney'].map((k) => [k, { at: 1, mon: 'pikachu' }]))
  const tower = placeAt('Burned Tower')
  await started($, on, inJohto('pikachu', 62, tower, { johtoGyms: won }))
  expect(await run($, 'gym')).toBe('You challenge Leader Morty of the Ghost-type gym! Pikachu steps up.')
})

test("once you are Johto's Champion, on a day at Mt. Silver Red waits at the top: beaten, he gives a Rare Candy the first time and waits again the next day there", { timeoutMs: 300000 }, async ($, on) => {
  const saved = inJohto('mewtwo', 100, SILVER, { johtoLeague: structuredClone(JOHTO_FAME), johtoGyms: Object.fromEntries(JOHTO_GYMS.map((g) => [g.key, { at: 1, mon: 'mewtwo' }])), johtoTour: [...Array(26).keys()] })
  const { toasts, clock } = await started($, on, saved)
  expect(await run($, 'gyms')).toContain('Red waits at the top today: /pokemon gym takes him on.')
  expect(await run($, 'gym')).toBe('You climb to the top of Mt. Silver. Red stands there, silent. Mewtwo steps up.')
  await workUntil($, clock, () => (saved.red?.wins ?? 0) > 0, 120)
  await clock.advance(1600)
  expect(saved.red).toMatchObject({ wins: 1, day: today })
  expect(saved.bag['Rare Candy']).toBeGreaterThanOrEqual(1)
  expect(toasts).toContain('🏔️ You beat Red at the top of Mt. Silver! He nods, once, and says nothing.')
  expect(await run($, 'gyms')).toContain('Beaten once. Red waits there again on your next day at Mt. Silver.')
  expect(cardHtml(saved, NOON)).toContain('Red beaten on Mt. Silver')
})

test("Johto's story counts Johto's badges: Team Rocket at the Slowpoke Well after Falkner, the Kimono Girls after four, and the Mahogany hideout after six and the Well", () => {
  const before = { johto: S.johto, johtoGyms: S.johtoGyms }
  const won = (n: number) => Object.fromEntries(JOHTO_GYMS.slice(0, n).map((g) => [g.key, { at: 1, mon: 'pikachu' }]))
  const due = (place: string, story = storyOf(null)) => dueBeats(story, storyBeats('charmander'), { places: [place], badges: 8, today }).map(({ beat }) => beat.key)
  const after = (...keys: string[]) => storyOf({ beats: Object.fromEntries(keys.map((key) => [key, { step: 3, won: 1 }])) })
  try {
    S.johto = null
    S.johtoGyms = {}
    expect(due('Slowpoke Well')).toEqual([])
    S.johto = { departed: yesterday, starter: null, rival: null }
    expect(due('Slowpoke Well')).toEqual([])
    S.johtoGyms = won(1)
    expect(due('Slowpoke Well')).toEqual(['slowpoke'])
    expect(due('Ecruteak City')).toEqual([])
    S.johtoGyms = won(4)
    expect(due('Ecruteak City')).toEqual(['kimono'])
    S.johtoGyms = won(6)
    expect(due('Mahogany Town')).toEqual([])
    expect(due('Mahogany Town', after('slowpoke'))).toEqual(['mahogany'])
  } finally {
    Object.assign(S, before)
  }
})

test("Morty's gate rushed by a week's wait is open in a session started on the day it opened", { timeoutMs: 60000 }, async ($, on) => {
  const won = Object.fromEntries(['falkner', 'bugsy', 'whitney'].map((k) => [k, { at: 1, mon: 'pikachu' }]))
  await started($, on, inJohto('pikachu', 62, placeAt('Ecruteak City'), { johtoGyms: won, gateWait: { gym: 'morty', days: 7, day: today } }))
  expect(await run($, 'gym')).toBe('You challenge Leader Morty of the Ghost-type gym! Pikachu steps up.')
})

test("Morty's gate rushed stays open on the next day of the journey, the wait counted on", { timeoutMs: 60000 }, async ($, on) => {
  const won = Object.fromEntries(['falkner', 'bugsy', 'whitney'].map((k) => [k, { at: 1, mon: 'pikachu' }]))
  const goldenrod = placeAt('Goldenrod City')
  const saved = inJohto('pikachu', 62, goldenrod, { johtoGyms: won, gateWait: { gym: 'morty', days: 7, day: yesterday }, johtoRoute: { index: goldenrod, day: yesterday } })
  await started($, on, saved)
  await $.turn.complete(ANSWERED)
  expect(saved.gateWait).toMatchObject({ gym: 'morty', days: 8, day: today })
  expect(await run($, 'gym')).toBe('You challenge Leader Morty of the Ghost-type gym! Pikachu steps up.')
})

test("with Johto's League run under way, /pokemon gym goes on with it while the Gyms tab shows Kanto", { timeoutMs: 60000 }, async ($, on) => {
  const saved = inJohto('mewtwo', 80, 1, { johtoGyms: Object.fromEntries(JOHTO_GYMS.map((g) => [g.key, { at: 1, mon: 'mewtwo' }])), johtoLeague: { next: 2, run: ['will', 'jkoga'], fame: [] } })
  await started($, on, saved)
  await run($, 'gyms kanto')
  expect(await run($, 'gym')).toBe('You face Elite Four Bruno at the Indigo Plateau! Mewtwo steps up.')
})

test('on a day at Mt. Silver with no mon of yours up to Red, /pokemon gym takes on the Johto League again', { timeoutMs: 60000 }, async ($, on) => {
  const saved = inJohto('mewtwo', 72, SILVER, { johtoLeague: structuredClone(JOHTO_FAME), johtoGyms: Object.fromEntries(JOHTO_GYMS.map((g) => [g.key, { at: 1, mon: 'mewtwo' }])), johtoTour: [...Array(26).keys()] })
  await started($, on, saved)
  expect(await run($, 'gyms')).toContain('Red waits at the top today, for a mon of yours at Lv. 75.')
  expect(await run($, 'gym')).toBe('You face Elite Four Will at the Indigo Plateau! Mewtwo steps up.')
})

test("with the journey moved back to Kanto for good, /pokemon gym takes on Johto's next leader, as its toast says, not Kanto's League again", { timeoutMs: 60000 }, async ($, on) => {
  const saved = inJohto('mewtwo', 80, 1, { region: { name: 'kanto', day: yesterday, from: 'johto' }, route: { index: 0, day: today }, tour: [0] })
  await started($, on, saved)
  expect(await run($, 'gym')).toBe('You challenge Leader Falkner of the Flying-type gym! Mewtwo steps up.')
})

test("Johto's Hall of Fame reaches the Trainer Card tab's and the room's trophy case, each reading the save by its keys", () => {
  const saved = inJohto('mewtwo', 80, SILVER, { johtoLeague: structuredClone(JOHTO_FAME) })
  for (const keys of [CARD_KEYS, CASE_KEYS]) {
    const lines = trophyLines(Object.fromEntries(keys.map((key) => [key, saved[key]])))
    expect(lines.map((line) => line.words).join('\n')).toContain("Johto's Hall of Fame × 1")
  }
})

test("once Johto opens, the Kanto Pokédex line counts Kanto's shinies alone, and the Sun Stone tells of Sunkern too", () => {
  const before = S.johto
  try {
    expect(itemUse('Sun Stone')).not.toContain('Sunkern')
    S.johto = { departed: yesterday, starter: 'cyndaquil' }
    const head = dexText({ sentret: { seen: 1, caught: 1, shiny: true }, pidgey: { seen: 1, caught: 1 } }, null, []).split('\n')[0]
    expect(head).toBe('Pokédex: seen 1, caught 1 of 151.')
    expect(itemUse('Sun Stone')).toContain('Sunkern')
  } finally {
    S.johto = before
  }
})

test("once in Johto, the Trainer Card's journey shows Johto's badges and story beside its places, the bars lined up", () => {
  const before = { cozy: S.cozy, trainerLevel: S.trainerLevel, johto: S.johto, johtoGyms: S.johtoGyms, storyBeats: S.storyBeats, story: S.story }
  try {
    Object.assign(S, { cozy: false, trainerLevel: 20, johto: { departed: yesterday, starter: 'cyndaquil' }, storyBeats: storyBeats('charmander') })
    S.johtoGyms = { falkner: { at: 1, mon: 'mewtwo' }, bugsy: { at: 1, mon: 'mewtwo' } }
    S.story = storyOf({ beats: { slowpoke: { step: 9, won: 1 } } })
    const bars = journeyBars()
    expect(bars.find((line) => line.startsWith('Johto badges'))).toMatch(/  2\/8$/)
    expect(bars.find((line) => line.startsWith('Johto story'))).toMatch(/  1\/3$/)
    expect(new Set(bars.map((line) => line.search(/[■□]/))).size).toBe(1)
  } finally {
    Object.assign(S, before)
  }
})
