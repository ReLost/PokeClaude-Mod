import { test, expect } from '../tests/kit.ts'
import { ANSWERED, BAND, PANE, run, startedWith, toastsOf, working } from '../tests/helpers.ts'
import { WILD } from './dex.js'
import { dexInfoLines } from './dexinfo.js'
import { ERRANDS, errandLines, tradeHas, tradeReady } from './errands.js'
import { bandErrand, drawErrandRow, errandRows } from './play/errandpane.js'
import { S } from './state.js'
import { xpAt } from './levels.js'
import { ROUTES } from './routes.js'
import { dueBeats, spiritDue, storyBeats, storyOf } from './story.js'
import { storyAhead } from './ahead.js'
import { carryMissed } from './play/story.js'
import { WILD_TYPES } from './quests.js'
import { dayKey } from './dates.js'

const FULL = { value: 100, at: 0 }
const BEATS = storyBeats('charmander')
const won = (...keys: string[]) => storyOf({ beats: Object.fromEntries(keys.map((key) => [key, { step: 9, won: 1 }])) })
const mon = (level: number) => ({ xp: xpAt(level), food: FULL, happiness: FULL, caught: true })
const TRADES = Object.values(ERRANDS).filter((errand: any) => errand.trade) as any[]

test("the trades of Red and Blue wait at Kanto's places, and their trade-only mons never come wild", () => {
  expect(TRADES.map((errand) => errand.trade.wants + '>' + errand.trade.gives)).toEqual([
    'abra>mrmime', 'poliwhirl>jynx', 'spearow>farfetchd', 'nidorino>nidorina', 'slowbro>lickitung', 'raichu>electrode', 'ponyta>seel', 'venonat>tangela',
  ])
  for (const errand of TRADES) expect(ROUTES.some((place) => place.name === errand.at)).toBe(true)
  for (const key of ['mrmime', 'jynx', 'lickitung']) expect(WILD).not.toContain(key)
  expect(dexInfoLines({ mrmime: { seen: 1 } }, 'mrmime', () => null)).toContain('Traded for an Abra at Route 2')
})

test('a trade asks first, then your mon leaves the box and theirs joins at its level', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = {
    mon: 'pikachu', errands: { tradeMime: { met: 1, done: 0 } },
    stats: { pikachu: mon(20), abra: { ...mon(23), parked: true } },
  }
  const { clock, toasts } = await working($, on, saved)
  expect(await run($, 'pick abra')).toBe('Trading Abra away for Mr. Mime takes it out of your box for good. /pokemon pick abra confirm trades it.')
  expect(saved.stats.abra).toBeDefined()
  expect(await run($, 'pick abra confirm')).toBe('You traded Abra for Mr. Mime.')
  await clock.advance(1000)
  expect(saved.stats.abra).toBeUndefined()
  expect(saved.stats.mrmime).toMatchObject({ caught: true, xp: xpAt(23) })
  expect(saved.errands.tradeMime.given).toEqual(expect.any(Number))
  expect(toasts.some((t) => t.includes('Mr. Mime (Lv. 23) joined your box!'))).toBe(true)
  expect(await run($, 'pick abra')).toBe('Nobody is waiting on a pick of yours.')
})

test("a guest shown in Free or Cozy mode is none of yours to a Trader: neither the mon they want nor one like theirs", () => {
  S.stats = { poliwhirl: { guest: true } }
  expect(tradeReady('tradeJynx')).toBe(false)
  S.stats = { poliwhirl: mon(25), jynx: { guest: true } }
  expect(tradeHas('tradeJynx')).toBe(false)
  expect(tradeReady('tradeJynx')).toBe(true)
})

test("a Trader's trade asked of has Cancel beside its Yes", () => {
  const NOON = new Date(2026, 10, 2, 12).getTime()
  const node = (type: string) => (props: any) => ({ type, props })
  const elements = { Box: node('Box'), Text: node('Text'), Svg: node('Svg'), Client: node('Client') }
  Object.assign(S, { cozy: false, nowMs: NOON, trip: null, placeTried: null, npcSaid: null, errandsHidden: {} })
  S.route = { index: ROUTES.findIndex((p) => p.name === 'Route 2'), day: dayKey(NOON) }
  S.errands = { tradeMime: { met: 1, done: 0 } }
  S.stats = { pikachu: mon(20), abra: mon(23) }
  S.asks = { pokemon: { kind: 'trade', of: 'tradeMime', at: NOON } }
  const row = JSON.stringify(drawErrandRow(elements))
  expect(row).toContain('errand-pick-abra confirm')
  expect(row).toContain('errand-trade-no')
  S.asks = {}
  expect(JSON.stringify(drawErrandRow(elements))).not.toContain('errand-trade-no')
})

test("a Trader says what they want, shows what you give and what you get, and with the mon not in your box, no button but a line for it", () => {
  const NOON = new Date(2026, 10, 2, 12).getTime()
  const node = (type: string) => (props: any) => ({ type, props })
  const elements = { Box: node('Box'), Text: node('Text'), Svg: node('Svg'), Client: node('Client') }
  Object.assign(S, { cozy: false, nowMs: NOON, trip: null, placeTried: null, npcSaid: null, errandsHidden: {}, asks: {} })
  S.route = { index: ROUTES.findIndex((p) => p.name === ERRANDS.tradeJynx.at), day: dayKey(NOON) }
  S.errands = { tradeJynx: { met: 1, done: 0 } }
  S.stats = { pikachu: mon(20), poliwhirl: mon(25) }
  const row = JSON.stringify(drawErrandRow(elements))
  expect(row).toContain("I'm looking for a Poliwhirl. Trade me one, and my Jynx goes with you!")
  expect(row.indexOf('You give')).toBeLessThan(row.indexOf('You get'))
  expect(row.indexOf('"Poliwhirl"')).toBeLessThan(row.indexOf('"Jynx"'))
  expect(row).toContain('"label":"🔁 Make the trade"')
  expect(row).toContain('errand-pick-poliwhirl')
  expect(errandRows()).toBe(14)
  expect(JSON.stringify(bandErrand(elements)!.parts)).toContain('"label":"🔁 Poliwhirl ➜ Jynx"')
  // With no Poliwhirl, it stands grey with a line in the place of the button, and the band has none
  S.stats = { pikachu: mon(20) }
  const lacking = JSON.stringify(drawErrandRow(elements))
  expect(lacking).toContain("You don't have one yet. Catch one and come back, the Trader will wait.")
  expect(lacking).not.toContain('errand-pick-')
  expect(lacking).toContain('#9a9ab0')
  expect(errandRows()).toBe(14)
  const band = bandErrand(elements)!
  expect(JSON.stringify(band.parts)).not.toContain('errand-pick-')
  expect(band.waits).toBe(false)
  S.errands = {}
  S.stats = {}
  S.route = null
})

test('a Trader tried in debug shows their trade as if you could make it, in this session alone, and trades nothing', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = {
    debug: true, mon: 'pikachu', errands: { tradeJynx: { met: 1, done: 0, given: 2 } },
    stats: { pikachu: mon(20), jynx: mon(25) },
  }
  const { clock } = await working($, on, saved)
  const pane = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const before = JSON.stringify(saved.errands) + JSON.stringify(saved.stats)
  expect(await run($, 'errand try tradejynx')).toContain('as if you had Poliwhirl to trade')
  await clock.advance(100)
  const row = JSON.stringify(await pane.drawn())
  expect(row).toContain("I'm looking for a Poliwhirl.")
  expect(row).toContain('"label":"🔁 Make the trade"')
  expect(row).not.toContain('#9a9ab0')
  expect(await run($, 'pick poliwhirl')).toBe('A try: its Yes trades nothing.')
  await clock.advance(100)
  expect(JSON.stringify(await pane.drawn())).toContain('errand-pick-poliwhirl confirm')
  expect(await run($, 'pick poliwhirl confirm')).toBe('A try: nothing was traded. /pokemon errand try off ends it.')
  expect(await run($, 'errand try off')).toBe('The Trader tried is gone.')
  await clock.advance(100)
  expect(JSON.stringify(await pane.drawn())).not.toContain('Poliwhirl')
  // Their ✕ ends the try at once, sending no one off in the save
  await run($, 'errand try tradejynx')
  await clock.advance(100)
  expect(JSON.stringify(await pane.drawn())).toContain('errand-try-off')
  await pane.press({ key: 'errand-try-off', in: 'errand-close' })
  await clock.advance(100)
  expect(JSON.stringify(await pane.drawn())).not.toContain('Poliwhirl')
  expect(saved.errandsHidden).toBeUndefined()
  expect(JSON.stringify(saved.errands) + JSON.stringify(saved.stats)).toBe(before)
})

test('no trade of the mon on show, of one you lack, or for one you have already', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = {
    mon: 'abra', errands: { tradeMime: { met: 1, done: 0 }, tradeJynx: { met: 1, done: 0 }, tradeFarfetchd: { met: 1, done: 0 } },
    stats: { abra: mon(23), spearow: { ...mon(10), parked: true }, farfetchd: { ...mon(12), parked: true } },
  }
  await working($, on, saved)
  expect(await run($, 'pick abra confirm')).toBe('Show another mon first: Abra is on show.')
  expect(await run($, 'pick poliwhirl confirm')).toBe("Poliwhirl isn't in your box. Bring one to trade for Jynx.")
  expect(await run($, 'pick spearow confirm')).toBe("You have a Farfetch'd already, so the trade waits.")
  expect(saved.stats.abra).toBeDefined()
  expect(saved.stats.spearow).toBeDefined()
})

test('a trade checks the box as saved, so a kind caught in another session is not traded for', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = {
    mon: 'pikachu', errands: { tradeSeel: { met: 1, done: 0 } },
    stats: { pikachu: mon(20), ponyta: { ...mon(30), parked: true } },
  }
  await working($, on, saved)
  saved.stats = { ...saved.stats, seel: { ...mon(12), parked: true } }
  expect(await run($, 'pick ponyta confirm')).toBe('You have a Seel already, so the trade waits.')
  expect(saved.stats.ponyta).toBeDefined()
  expect(saved.errands.tradeSeel.given).toBeUndefined()
})

test('no trade for a kind whose mon ran away, which would only come back', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = {
    mon: 'pikachu', errands: { tradeMime: { met: 1, done: 0 } },
    stats: { pikachu: mon(20), abra: { ...mon(23), parked: true }, mrmime: { ...mon(5), parked: true, ranAway: 1 } },
  }
  await working($, on, saved)
  expect(await run($, 'pick abra confirm')).toBe('You have a Mr. Mime already, so the trade waits.')
  expect(saved.stats.abra).toBeDefined()
})

test("a nicknamed mon's trade is told by its kind in the Pokédex", { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = {
    mon: 'pikachu', errands: { tradeMime: { met: 1, done: 0 } },
    stats: { pikachu: mon(20), abra: { ...mon(23), parked: true, nickname: 'Sparky' } },
  }
  const { clock } = await working($, on, saved)
  expect(await run($, 'pick abra confirm')).toBe('You traded Sparky for Mr. Mime.')
  await clock.advance(1000)
  expect(saved.dex.mrmime.story).toBe('Traded for an Abra at Route 2')
  expect(saved.stats.abra).toBeUndefined()
  expect(saved.stats.mrmime).toMatchObject({ caught: true })
})

test('a trade is told of only once you can make it, and at its place one you can make comes first', () => {
  const NOON = new Date(2026, 10, 2, 12).getTime()
  S.cozy = false
  S.nowMs = NOON
  S.trip = null
  S.placeTried = null
  S.route = { index: ROUTES.findIndex((p) => p.name === 'Cinnabar Mansion'), day: dayKey(NOON) }
  S.errands = { lab: { met: 1, done: 0 }, tradeSeel: { met: 1, done: 0 } }
  S.stats = {}
  expect(errandLines().some((line) => line.includes('Trade'))).toBe(false)
  // The Lab at work is the one shown, with no choices under it
  expect(errandRows()).toBe(7)
  S.stats = { ponyta: mon(30) }
  expect(errandLines().some((line) => line.includes('Trade a Ponyta'))).toBe(true)
  // The trade you can make is shown, its two mons under it, a caption over each
  expect(errandRows()).toBe(14)
  S.errands = {}
  S.stats = {}
  S.route = null
})

test("Marowak's ghost waits at the Pokémon Tower once the Scope is yours, before Mr. Fuji", () => {
  const at = (places: string[], story = won('rocket1', 'hideout')) => spiritDue(story, BEATS, { places, badges: 4 })?.key ?? null
  expect(at(['Pokémon Tower'])).toBe('marowak')
  expect(at(['Route 1'])).toBe(null)
  expect(at(['Route 1', 'Pokémon Tower'])).toBe('marowak')
  expect(at(['Pokémon Tower'], won('rocket1'))).toBe(null)
  expect(at(['Pokémon Tower'], won('rocket1', 'hideout', 'marowak'))).toBe(null)
  // The Rockets and Mr. Fuji wait for the ghost to rest
  const tower = (story) => dueBeats(story, BEATS, { places: ['Pokémon Tower'], badges: 4, today: '2026-11-02' }).map(({ beat }) => beat.key)
  expect(tower(won('rocket1', 'hideout'))).not.toContain('tower')
  expect(tower(won('rocket1', 'hideout', 'marowak'))).toContain('tower')
})

test("Marowak's ghost isn't carried over like a trainer: it waits at the Tower, and the Rockets there wait on it", async () => {
  const NOON = new Date(2026, 10, 2, 12).getTime()
  S.cozy = false
  S.showAll = true
  S.nowMs = NOON
  S.trip = null
  S.placeTried = null
  S.route = { index: ROUTES.findIndex((p) => p.name === 'Pokémon Tower'), day: dayKey(NOON) }
  S.gyms = { a: {}, b: {}, c: {}, d: {} }
  S.storyBeats = BEATS
  const store: Record<string, any> = { story: { beats: { rocket1: { step: 1, won: 1 }, hideout: { step: 3, won: 1 } }, loot: [] } }
  const $ = { store: { get: async (key: string) => store[key], set: async (key: string, value: unknown) => void (store[key] = value) } }
  await carryMissed($, 'Pokémon Tower')
  expect(store.story.beats.marowak).toBeUndefined()
  // A save from before the ghost, with the Tower's Rockets begun, doesn't say they look for you
  S.story = storyOf({ beats: { ...store.story.beats, tower: { step: 1 } } })
  expect(storyAhead().some((line) => line.includes('looking for you'))).toBe(false)
  S.story = storyOf(null)
  S.storyBeats = []
  S.gyms = {}
  S.showAll = false
  S.route = null
})

test("a day's catch quest is of a type a wild mon of a first form has, so none waits on a catch first", () => {
  expect(WILD_TYPES).not.toContain('Dragon')
})

test('a mon both evolved into and traded for tells both ways', () => {
  expect(dexInfoLines({ electrode: { seen: 1 } }, 'electrode', () => null).some((line) => /^Evolve Voltorb .+, or traded for a Raichu at Cinnabar Mansion$/.test(line))).toBe(true)
})

test("Marowak's ghost can't be caught; worn out, it rests, and its Cubone goes with you", { timeoutMs: 240000 }, async ($, on) => {
  const saved: Record<string, any> = {
    debug: true, mon: 'pikachu', bag: {}, gyms: { a: {}, b: {}, c: {}, d: {} }, story: { beats: { rocket1: { step: 1, won: 1 }, hideout: { step: 3, won: 1 } }, loot: [] },
    stats: { pikachu: mon(60) },
  }
  const { clock, toasts } = await working($, on, saved)
  expect(await run($, 'story marowak')).toBe("Marowak's ghost is on its way.")
  await clock.advance(10000)
  expect(toasts.some((t) => t.startsWith("The ghost of Marowak (Lv. "))).toBe(true)
  expect(await run($, 'catch')).toBe("The ghost can't be caught. Wear it out, and it may find its rest.")
  for (let k = 0; k < 60 && !saved.story.beats.marowak?.won; k++) {
    await $.tool.call({ tool: 'Read', file_path: '/work/a.ts' })
    await clock.advance(9000)
  }
  expect(saved.story.beats.marowak).toMatchObject({ won: expect.any(Number) })
  expect(toasts.some((t) => t.startsWith("Marowak's ghost is at peace"))).toBe(true)
  expect(saved.stats.cubone).toMatchObject({ caught: true })
  expect(saved.stats.marowak).toBeUndefined()
})

test("the Crystal Onix waits on Sunburst Island once you set sail, the ghost keeping its own words", () => {
  const sailing = S.orange
  try {
    const at = (places: string[]) => spiritDue(storyOf(null), BEATS, { places, badges: 8 })?.key ?? null
    S.orange = { ...S.orange, set: null }
    expect(at(['Sunburst Island'])).toBe(null)
    S.orange = { ...S.orange, set: '2026-12-01' }
    expect(at(['Sunburst Island'])).toBe('crystal')
    expect(at(['Mikan Island'])).toBe(null)
    const spirit = (key: string) => BEATS.find((beat) => beat.key === key).spirit
    expect(spirit('marowak')).toMatchObject({ blocks: 'The ghost of {name} (Lv. {level}) blocks the way!', fades: 'The ghost of {name} faded away.', noted: 'Laid the ghost of {name} to rest at the {place}' })
    expect(spirit('crystal').look).toBe('glass')
  } finally {
    S.orange = sailing
  }
})

test("the Crystal Onix can't be caught; worn out, it slips back into the rocks, leaving no mon", { timeoutMs: 240000 }, async ($, on) => {
  const saved: Record<string, any> = {
    debug: true, mon: 'blastoise', bag: {}, gyms: Object.fromEntries('abcdefgh'.split('').map((key) => [key, {}])), story: { beats: {}, loot: [] },
    stats: { blastoise: mon(70) }, orange: { set: '2026-12-01', ivy: 1, arrived: ['Valencia Island'], crew: {}, stages: {} },
  }
  const { clock, toasts } = await working($, on, saved)
  expect(await run($, 'story crystal')).toBe('The Onix is on its way.')
  await clock.advance(10000)
  expect(toasts.some((t) => t.startsWith('A Crystal Onix (Lv. 50) rises out of the rocks'))).toBe(true)
  expect(await run($, 'catch')).toBe('A ball would only bounce off its glass body! No ball holds the Crystal Onix.')
  for (let k = 0; k < 60 && !saved.story.beats.crystal?.won; k++) {
    await $.tool.call({ tool: 'Read', file_path: '/work/a.ts' })
    await clock.advance(9000)
  }
  expect(saved.story.beats.crystal).toMatchObject({ won: expect.any(Number) })
  expect(toasts.some((t) => t.startsWith('Worn out, the Crystal Onix slips back into the rocks'))).toBe(true)
  expect(saved.stats.onix).toBeUndefined()
})

test('the starters come as gifts, as in Yellow: Bulbasaur for care, Charmander at once, Squirtle after the Thunder Badge', () => {
  const gift = (key: string) => (ERRANDS as any)[key]
  expect(gift('giftBulbasaur')).toMatchObject({ at: 'Route 4', on: 'care', goal: 15 })
  expect(gift('giftBulbasaur').gives()).toBe('bulbasaur')
  expect(gift('giftCharmander')).toMatchObject({ at: 'Route 24', goal: 0 })
  expect(gift('giftCharmander').gives()).toBe('charmander')
  expect(gift('giftSquirtle')).toMatchObject({ at: 'Vermilion Harbor', goal: 0, waits: "after Lt. Surge's badge" })
  expect(gift('giftSquirtle').gives()).toBe('squirtle')
})

test('Charmander, given at once, joins your box as it is met on Route 24', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.log', () => ({ value: undefined }))
  const toasts = toastsOf(on)
  const NOON = new Date(2026, 10, 2, 12).getTime()
  const saved: Record<string, any> = { mon: 'pikachu', wander: false, journal: [], bag: {}, route: { index: ROUTES.findIndex((p) => p.name === 'Route 24'), day: '2026-11-02' }, stats: { pikachu: mon(20) } }
  await startedWith($, on, saved, NOON)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  await $.turn.complete(ANSWERED)
  expect(saved.stats.charmander).toMatchObject({ caught: true })
  expect(saved.errands.giftCharmander.given).toEqual(expect.any(Number))
  expect(toasts.some((t) => t.includes('Charmander (Lv. 10) joined your box!'))).toBe(true)
})

test('a Trader met while you have their mon says you are set, not that they want yours', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.log', () => ({ value: undefined }))
  const toasts = toastsOf(on)
  const NOON = new Date(2026, 10, 2, 12).getTime()
  const saved: Record<string, any> = { mon: 'pikachu', wander: false, journal: [], bag: {}, route: { index: ROUTES.findIndex((p) => p.name === 'Route 2'), day: '2026-11-02' }, stats: { pikachu: mon(20), abra: mon(15), mrmime: mon(20) } }
  await startedWith($, on, saved, NOON)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  await $.turn.complete(ANSWERED)
  expect(saved.errands.tradeMime).toBeDefined()
  expect(toasts.some((t) => t.includes('Oh, you have a Mr. Mime of your own!'))).toBe(true)
  expect(toasts.some((t) => t.includes("I'm looking for an Abra"))).toBe(false)
})

test("a task's reward waiting for its Take leaves the pane to a trade you can make today, and comes after", () => {
  const NOON = new Date(2026, 10, 2, 12).getTime()
  const node = (type: string) => (props: any) => ({ type, props })
  const elements = { Box: node('Box'), Text: node('Text'), Svg: node('Svg'), Client: node('Client') }
  S.cozy = false
  S.nowMs = NOON
  S.trip = null
  S.placeTried = null
  S.npcSaid = null
  S.route = { index: ROUTES.findIndex((p) => p.name === 'Cinnabar Mansion'), day: dayKey(NOON) }
  S.errands = { amber: { met: 1, done: 3 }, tradeSeel: { met: 1, done: 0 } }
  S.stats = { ponyta: mon(30) }
  expect(JSON.stringify(drawErrandRow(elements))).toContain('Trader')
  S.stats = {}
  expect(JSON.stringify(drawErrandRow(elements))).toContain('Museum Scientist')
  S.errands = {}
  S.route = null
})

test("a Trader whose mon you have already says so kindly, with no button to trade, on the band too", () => {
  const NOON = new Date(2026, 10, 2, 12).getTime()
  const node = (type: string) => (props: any) => ({ type, props })
  const elements = { Box: node('Box'), Text: node('Text'), Svg: node('Svg'), Client: node('Client') }
  S.cozy = false
  S.nowMs = NOON
  S.trip = null
  S.placeTried = null
  S.npcSaid = null
  S.errandsHidden = {}
  S.route = { index: ROUTES.findIndex((p) => p.name === 'Vermilion Harbor'), day: dayKey(NOON) }
  S.errands = { tradeFarfetchd: { met: 1, done: 0 } }
  S.stats = { spearow: mon(10), farfetchd: mon(12) }
  const row = JSON.stringify(drawErrandRow(elements))
  expect(row).toContain("Oh, you have a Farfetch'd of your own! I was hoping to trade mine for a Spearow, but it looks like you're set. Take good care of it!")
  // Just met, what they said meeting you gives way to it
  S.npcSaid = { key: 'tradeFarfetchd', words: "I'm looking for a Spearow. Trade me one, and my Farfetch'd goes with you!", until: NOON + 60000 }
  const met = JSON.stringify(drawErrandRow(elements))
  expect(met).toContain("Oh, you have a Farfetch'd of your own!")
  expect(met).not.toContain("I'm looking for a Spearow")
  // Their thanks once traded stand, though you have theirs now
  S.errands = { tradeFarfetchd: { met: 1, done: 0, given: NOON } }
  S.npcSaid = { key: 'tradeFarfetchd', words: "Thanks, pal! Take good care of my Farfetch'd.", until: NOON + 60000 }
  expect(JSON.stringify(drawErrandRow(elements))).toContain('Thanks, pal!')
  S.errands = { tradeFarfetchd: { met: 1, done: 0 } }
  S.npcSaid = null
  expect(row).not.toContain('errand-pick-')
  expect(row).toContain('errand-close-tradeFarfetchd')
  expect(errandRows()).toBe(7)
  const band = JSON.stringify(bandErrand(elements)!.parts)
  expect(band).not.toContain('errand-pick-')
  expect(band).toContain('errand-close-tradeFarfetchd')
  // Once you have none, his Trade button is back
  S.stats = { spearow: mon(10) }
  expect(JSON.stringify(drawErrandRow(elements))).toContain('errand-pick-spearow')
  S.errands = {}
  S.stats = {}
  S.route = null
})
