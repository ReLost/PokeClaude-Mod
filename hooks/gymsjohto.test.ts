import { test, expect } from '../tests/kit.ts'
import { ANSWERED, BAND, quickTools, startedWith, toastsOf } from '../tests/helpers.ts'
import { CARD_KEYS, cardHtml, TRAINER_KEYS, trainerXp } from './card.js'
import { itemUse } from './items.js'
import { journeyBars } from './play/journey.js'
import { CASE_KEYS } from './play/roompane.js'
import { dexText } from './texts.js'
import { trophyLines } from './trophies.js'
import { JOHTO_GYMS } from './gyms-johto.js'
import { hasKey, keyItemsComing } from './keyitems.js'
import { dayKey } from './journal.js'
import { xpAt } from './levels.js'
import { JOHTO_ROUTES } from './routes-johto.js'
import { daysBetween, placeAfter, tourCountOf, tourPlaces } from './routes.js'
import { S } from './state.js'
import { dueBeats, SIDES, storyBeats, storyOf } from './story.js'
import { stepBattleBack } from './play/gyms.js'
import { typeAdvice } from './gyms.js'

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

test("before setting off /pokemon gyms johto is turned down, and /pokemon gyms kanto shows Kanto's", { timeoutMs: 60000 }, async ($, on) => {
  const saved = inJohto('pikachu', 60, 1)
  delete saved.johto
  delete saved.region
  delete saved.johtoRoute
  delete saved.johtoTour
  await started($, on, saved)
  expect(await run($, 'gyms johto')).toBe("Johto's gyms wait across the sea: /pokemon gyms shows Kanto's.")
  expect(await run($, 'gyms kanto')).toBe(await run($, 'gyms'))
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

test("Silver waits at five stops by Johto's badges once Elm's pick is made, a red-haired boy till the first is won, his team the family of the one he took", () => {
  const before = { johto: S.johto, johtoGyms: S.johtoGyms, story: S.story }
  const won = (n: number) => Object.fromEntries(JOHTO_GYMS.slice(0, n).map((g) => [g.key, { at: 1, mon: 'pikachu' }]))
  const after = (...keys: string[]) => storyOf({ beats: Object.fromEntries(keys.map((key) => [key, { step: 3, won: 1 }])) })
  const due = (place: string, story = storyOf(null)) => dueBeats(story, storyBeats('charmander'), { places: [place], badges: 8, today }).map(({ beat }) => beat.key)
  const silver = (key: string) => storyBeats('charmander').find((beat) => beat.key === key)!.trainers[0]
  try {
    S.johtoGyms = {}
    S.johto = { departed: yesterday, starter: null, rival: null }
    expect(due('Cherrygrove City')).toEqual([])
    S.johto = { departed: yesterday, starter: 'chikorita', rival: 'cyndaquil' }
    expect(due('Cherrygrove City')).toEqual(['silver1'])
    expect(silver('silver1')).toMatchObject({ leader: '???', team: [['cyndaquil', 55]] })
    S.story = storyOf(null)
    expect(SIDES.silver.who).toBe('A red-haired boy')
    S.story = after('silver1')
    expect(SIDES.silver.who).toBe('Your rival Silver')
    expect(due('Azalea Town', after('silver1'))).toEqual([])
    S.johtoGyms = won(1)
    expect(due('Azalea Town', after('silver1'))).toEqual(['silver2'])
    S.johtoGyms = won(8)
    expect(due('Blackthorn City', after('silver1', 'silver2', 'silver3', 'silver4'))).toEqual(['silver5'])
    S.johto = { departed: yesterday, starter: 'cyndaquil', rival: 'totodile' }
    expect(silver('silver2').team.at(-1)).toEqual(['croconaw', 58])
    expect(silver('silver5').team).toHaveLength(6)
    expect(silver('silver5').team.at(-1)).toEqual(['feraligatr', 70])
    expect(silver('silver5').leader).toBe('Silver')
  } finally {
    Object.assign(S, before)
  }
})

test("Team Rocket takes the Radio Tower with Johto's seventh badge, after Mahogany, its four executives one after another, the director giving the Silver Wing, and the eighth badge brings the Rainbow Wing", () => {
  const before = { cozy: S.cozy, johto: S.johto, johtoGyms: S.johtoGyms, story: S.story }
  const won = (n: number) => Object.fromEntries(JOHTO_GYMS.slice(0, n).map((g) => [g.key, { at: 1, mon: 'pikachu' }]))
  const after = (...keys: string[]) => storyOf({ beats: Object.fromEntries(keys.map((key) => [key, { step: 9, won: 1 }])) })
  const due = (place: string, story = storyOf(null)) => dueBeats(story, storyBeats('charmander'), { places: [place], badges: 8, today }).map(({ beat }) => beat.key)
  try {
    Object.assign(S, { cozy: false, johto: { departed: yesterday, starter: 'chikorita', rival: 'cyndaquil' }, johtoGyms: won(6), story: storyOf(null) })
    expect(due('Goldenrod City', after('slowpoke', 'mahogany'))).toEqual([])
    S.johtoGyms = won(7)
    expect(due('Goldenrod City', after('slowpoke'))).toEqual([])
    expect(due('Goldenrod City', after('slowpoke', 'mahogany'))).toEqual(['radio'])
    const radio = storyBeats('charmander').find((beat) => beat.key === 'radio')!
    expect(radio.trainers.map((trainer) => trainer.leader)).toEqual(['Grunt', 'Grunt', 'Proton', 'Petrel', 'Ariana', 'Archer'])
    expect(radio.reward.key).toEqual({ name: 'Silver Wing', from: "the Radio Tower's director" })
    expect(keyItemsComing()).toContain("Silver Wing from the Radio Tower's director")
    S.story = after('slowpoke', 'mahogany', 'radio')
    expect(hasKey('silverWing')).toBe(true)
    expect(hasKey('rainbowWing')).toBe(false)
    S.johtoGyms = won(8)
    expect(hasKey('rainbowWing')).toBe(true)
    // Before setting off, neither is told of as coming
    Object.assign(S, { johto: null, johtoGyms: {}, story: storyOf(null) })
    expect(keyItemsComing().join(' ')).not.toContain('Wing')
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

test("a gate rushed stays rushed, the SecretPotion it brought kept, once your best mon is no longer up to its gym", { timeoutMs: 60000 }, async ($, on) => {
  const won = Object.fromEntries(['falkner', 'bugsy', 'whitney', 'morty', 'chuck'].map((k) => [k, { at: 1, mon: 'pikachu' }]))
  const olivine = placeAt('Olivine City')
  const saved = inJohto('pikachu', 20, olivine, { johtoGyms: won, gateWait: { gym: 'jasmine', days: 7, day: yesterday }, johtoRoute: { index: olivine, day: yesterday } })
  await started($, on, saved)
  await $.turn.complete(ANSWERED)
  expect(saved.gateWait).toMatchObject({ gym: 'jasmine', days: 8, day: today })
  expect(await run($, 'bag')).toContain('SecretPotion')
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

test("Johto's badges, Silver's stops, and becoming Johto's Champion are worth Trainer XP as Kanto's are, read by the level's keys", () => {
  const badges = Object.fromEntries(JOHTO_GYMS.map((g) => [g.key, { at: 1 }]))
  const silver = Object.fromEntries(['silver1', 'silver2'].map((key) => [key, { step: 1, won: 1 }]))
  expect(trainerXp({ johtoGyms: badges }) - trainerXp({})).toBe(8 * 20)
  expect(trainerXp({ story: { beats: silver } }) - trainerXp({})).toBe(2 * 10)
  expect(trainerXp({ johtoLeague: structuredClone(JOHTO_FAME) }) - trainerXp({})).toBe(50)
  for (const key of ['johtoGyms', 'johtoLeague', 'story']) expect(TRAINER_KEYS).toContain(key)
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
    expect(bars.find((line) => line.startsWith('Johto story'))).toMatch(/  1\/9$/)
    expect(new Set(bars.map((line) => line.search(/[■□]/))).size).toBe(1)
  } finally {
    Object.assign(S, before)
  }
})

test("after a look at /pokemon gyms kanto, /pokemon gym still takes on Johto's next leader, as its toasts mean", { timeoutMs: 60000 }, async ($, on) => {
  const saved = inJohto('mewtwo', 80, 1)
  await started($, on, saved)
  await run($, 'gyms kanto')
  expect(await run($, 'gym')).toBe('You challenge Leader Falkner of the Flying-type gym! Mewtwo steps up.')
})

test("the SecretPotion and HM Strength a rushed gate brought stay in the Bag once their gyms are won", { timeoutMs: 60000 }, async ($, on) => {
  const won = Object.fromEntries(['falkner', 'bugsy', 'whitney', 'morty', 'chuck', 'jasmine', 'pryce', 'clair'].map((k) => [k, { at: 1, mon: 'mewtwo' }]))
  const olivine = placeAt('Olivine City')
  const saved = inJohto('mewtwo', 80, olivine - 1, { johtoGyms: won })
  await started($, on, saved)
  const bag = await run($, 'bag')
  expect(bag).toContain('SecretPotion')
  expect(bag).toContain('HM Strength')
})

test("Mt. Silver before you are Johto's Champion is said to open then, not in a number of days", { timeoutMs: 60000 }, async ($, on) => {
  const saved = inJohto('mewtwo', 80, placeAt('Blackthorn City'), { johtoTour: [...JOHTO_ROUTES.keys()].filter((i) => i !== SILVER) })
  await started($, on, saved)
  expect(await run($, 'travel mt. silver')).toContain("isn't on your map yet: the journey comes there once you are Johto's Champion.")
})

test("between the battles of Johto's League run, the team it began with is kept to offer back at its end", () => {
  const before = { battleBefore: S.battleBefore, league: S.league, johtoLeague: S.johtoLeague, wild: S.wild, backOffer: S.backOffer }
  try {
    const start = { mon: 'mewtwo', buddies: ['onix'], run: 'league' }
    Object.assign(S, { battleBefore: start, league: { next: 0, run: [], fame: [{ at: 1, team: ['mewtwo'] }] }, johtoLeague: { next: 1, run: ['will'], fame: [] }, wild: null, backOffer: null })
    stepBattleBack(null)
    expect(S.battleBefore).toBe(start)
    expect(S.backOffer).toBe(null)
  } finally {
    Object.assign(S, before)
  }
})

test("a gym's type advice counts Dark and Steel too, under Gold and Silver's types", () => {
  const before = { johto: S.johto }
  try {
    S.johto = { departed: '2026-11-01' } as any
    expect(typeAdvice({ team: [['espeon', 30]] }).strong).toEqual(['Bug', 'Ghost', 'Dark'])
  } finally {
    Object.assign(S, before)
  }
})
