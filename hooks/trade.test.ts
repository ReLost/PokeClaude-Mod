import { test, expect } from '../tests/kit.ts'
import { BAND, clickSpot, startedWith, toastsOf } from '../tests/helpers.ts'
import { tallyParts } from './journal.js'
import { xpAt } from './levels.js'
import { readTrade, tradeCode } from './trade.js'
import { weekSummary } from './weekly.js'

const run = async ($, args: string) => (await $.command.run({ command: 'pokemon', args })).text
const FULL = { value: 100, at: 0 }
const KADABRA = { trainer: 4242, ot: 'Misty', nonce: 7, mon: 'kadabra', xp: xpAt(30), nickname: 'Spoony', learned: ['Psychic', 'Bide'] }

// A session showing Pikachu, with more of the save as given, its band drawn
async function trader($, on, extra: Record<string, any> = {}) {
  const toasts = toastsOf(on)
  on('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = { mon: 'pikachu', wander: false, journal: [], trainer: 'SEBA', trainerId: 99, ...extra, stats: { pikachu: { xp: xpAt(20), food: FULL, happiness: FULL }, ...extra.stats } }
  const { clock } = await startedWith($, on, saved, 0)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  await clock.advance(1000)
  return { saved, toasts, clock }
}

test('a trade code holds the mon, its XP, colors, nickname, TM moves, and who sent it, and a typo is caught', () => {
  const code = tradeCode({ ...KADABRA, shiny: true, nickname: 'Łyżka' })
  expect(code).toMatch(/^PKMN(-[0-9A-Z]{1,4})+$/)
  expect(readTrade(code)).toEqual({ code, trainer: 4242, ot: 'Misty', mon: 'kadabra', xp: xpAt(30), shiny: true, nickname: 'Łyżka', learned: ['Psychic', 'Bide'] })
  expect(readTrade(code.toLowerCase().replace(/-/g, ' '))?.mon).toBe('kadabra')
  expect(readTrade(code.slice(0, -1) + (code.endsWith('Z') ? 'Y' : 'Z'))).toBeNull()
  expect(readTrade(code.replace('PKMN', 'ABCD'))).toBeNull()
  expect(readTrade('garbage')).toBeNull()
})

test('a nickname or name of characters wider than a byte is cut between characters, so its code still reads', () => {
  for (const nickname of ['aあああああああああ', 'a😀😀😀😀😀😀', 'Łyżka😀']) {
    const code = tradeCode({ ...KADABRA, ot: 'ああああああああああああああ', nickname })
    const read = readTrade(code)
    expect(read?.mon).toBe('kadabra')
    expect(nickname.startsWith(read?.nickname ?? '-')).toBe(true)
    expect('ああああああああああああああ'.startsWith(read?.ot ?? '-')).toBe(true)
  }
})

test('one code a mon: letters added past its end or a last letter changed in its spare bits read as no code or the same one', () => {
  const code = tradeCode(KADABRA)
  expect(readTrade(code + '0000')).toBeNull()
  const last = code.slice(-1)
  for (const other of '0123456789ABCDEFGHJKMNPQRSTVWXYZ') {
    const read = readTrade(code.slice(0, -1) + other)
    if (read) expect(read.code).toBe(code)
  }
  expect(readTrade(code)?.code).toBe(code)
  expect(last).toMatch(/[0-9A-Z]/)
})

test('a kind whose mon ran away is still yours, as it comes back when one is caught, so a trade of it is turned away', { timeoutMs: 60000 }, async ($, on) => {
  const abra = { xp: xpAt(25), caught: true, nickname: 'Zip', ranAway: { at: 1, variant: 'default' } }
  const { saved } = await trader($, on, { stats: { abra } })
  const code = tradeCode({ ...KADABRA, mon: 'abra' })
  expect(await run($, 'trade import ' + code)).toBe('Your Abra ran away, and your box keeps its place until you catch it back or release it.')
  expect(saved.stats.abra).toEqual(abra)
})

test('a code brought in twice at once, as a double press sends it, comes in once', { timeoutMs: 60000 }, async ($, on) => {
  await trader($, on)
  const code = tradeCode({ ...KADABRA, mon: 'abra' })
  const replies = await Promise.all([run($, 'trade import ' + code), run($, 'trade import ' + code)])
  expect(replies.filter((reply) => reply.includes('arrived from Misty'))).toHaveLength(1)
  expect(replies).toContain('That mon came in already.')
})

test('words pasted after a code, like a thank-you, are left out', { timeoutMs: 60000 }, async ($, on) => {
  const { saved } = await trader($, on)
  const code = tradeCode({ ...KADABRA, mon: 'abra' })
  expect(await run($, 'trade import ' + code + ' thx a lot')).toContain('arrived from Misty')
  expect(saved.stats.abra).toBeDefined()
  expect(await run($, 'trade import ' + code)).toBe('That mon came in already.')
})

test('a trade confirmed twice at once sends the mon once, as one code', { timeoutMs: 60000 }, async ($, on) => {
  const stats = { kadabra: { xp: xpAt(30), caught: true, everstone: true } }
  const { saved } = await trader($, on, { stats })
  const replies = await Promise.all([run($, 'trade kadabra confirm'), run($, 'trade kadabra confirm')])
  expect(replies.filter((r) => /PKMN-/.test(r))).toHaveLength(1)
  expect(replies).toContain('A trade is on its way already.')
  expect(saved.tradesOut).toHaveLength(1)
  expect(saved.bag.Everstone).toBe(1)
})

test('trading a mon away asks first, then backs it out of the box as a code, an Everstone back to the bag', { timeoutMs: 60000 }, async ($, on) => {
  const stats = { kadabra: { xp: xpAt(30), caught: true, nickname: 'Spoony', learned: ['Psychic'], everstone: true } }
  const { saved } = await trader($, on, { stats })
  expect(await run($, 'trade pikachu')).toBe('Show another mon first: Pikachu is on show.')
  expect(await run($, 'trade kadabra')).toContain('takes it out of your box for good')
  expect(saved.stats.kadabra).toBeDefined()
  const sent = await run($, 'trade kadabra confirm')
  const code = sent.match(/PKMN[-0-9A-Z]+/)[0]
  expect(sent).toBe('🔁 Spoony is ready to travel: ' + code + '. Your friend brings it in with /pokemon trade import <code>.')
  expect(saved.stats.kadabra).toBeUndefined()
  expect(saved.bag).toEqual({ Everstone: 1 })
  expect(readTrade(code)).toMatchObject({ trainer: 99, ot: 'SEBA', mon: 'kadabra', nickname: 'Spoony', learned: ['Psychic'] })
  expect(saved.tradesOut[0]).toMatchObject({ code, mon: 'kadabra' })
  expect(await run($, 'trade')).toContain('Kadabra: ' + code)
  expect(saved.journal.some((e) => e.kind === 'trade' && e.text === 'Traded Spoony away')).toBe(true)
})

test('a mon brought in that evolves by trade goes on show and evolves, keeping its nickname and moves, and a code comes in once', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await trader($, on)
  const code = tradeCode(KADABRA)
  expect(await run($, 'trade import ' + code)).toBe('🔁 Spoony arrived from Misty! The trade sets something off: Spoony is evolving!')
  await clock.advance(20000)
  expect(saved.mon).toBe('alakazam')
  expect(saved.stats.kadabra).toBeUndefined()
  expect(saved.stats.alakazam).toMatchObject({ nickname: 'Spoony', learned: ['Psychic', 'Bide'], friendship: 70, traded: { from: 'Misty', trainer: expect.any(Number) } })
  expect(saved.dex.kadabra.caught).toBeDefined()
  expect(saved.journal.some((e) => e.text === 'Spoony came in a trade from Misty')).toBe(true)
  expect(await run($, 'trade import ' + code)).toBe('That mon came in already.')
})

test("a mon brought in that evolves by trade goes on show, the welcome's Pikachu walking out beside it rather than back in its ball", { timeoutMs: 60000 }, async ($, on) => {
  const { saved } = await trader($, on, { mode: 'trainer', wildCaught: 0, stats: { pikachu: { xp: xpAt(20), food: FULL, happiness: FULL, wilful: true } } })
  expect(await run($, 'trade import ' + tradeCode(KADABRA))).toContain("Pikachu won't go back in its Poké Ball! It walks beside Spoony")
  expect(saved.buddies).toEqual(['pikachu'])
})

test("a mon that doesn't evolve by trade joins the box, and one of a kind you have already is turned away", { timeoutMs: 60000 }, async ($, on) => {
  const { saved } = await trader($, on, { stats: { abra: { xp: xpAt(10), caught: true } } })
  expect(await run($, 'trade ' + tradeCode({ ...KADABRA, mon: 'abra', nickname: null, learned: [] }))).toBe('You have Abra already, and your box holds one of each kind. Trade or release yours first.')
  expect(await run($, 'trade import ' + tradeCode({ ...KADABRA, mon: 'gengar', nickname: null, shiny: true }))).toBe('🔁 Gengar arrived from Misty! It joined your box.')
  expect(saved.stats.gengar).toMatchObject({ caught: true, parked: true, variant: 'shiny' })
  expect(saved.dex.gengar.shiny).toBe(true)
  expect(saved.mon).toBe('pikachu')
})

test('an Onix brought in evolves holding a Metal Coat from the Bag, which the trade spends, and with none joins the box as it is', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await trader($, on, { bag: { 'Metal Coat': 1, 'Link Cable': 1 } })
  expect(await run($, 'trade import ' + tradeCode({ ...KADABRA, mon: 'onix', nickname: null, learned: [] }))).toBe('🔁 Onix arrived from Misty! The trade sets something off: Onix is evolving!')
  await clock.advance(20000)
  expect(saved.stats.steelix).toBeDefined()
  expect(saved.bag).toEqual({ 'Link Cable': 1 })
  expect(await run($, 'trade import ' + tradeCode({ ...KADABRA, mon: 'scyther', nickname: null, learned: [] }))).toBe('🔁 Scyther arrived from Misty! It joined your box.')
})

test('an Onix brought in while busy spends its Metal Coat as it comes, and /pokemon stop gives it back', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await trader($, on, { bag: { 'Metal Coat': 1 } })
  await run($, 'attack')
  expect(await run($, 'trade import ' + tradeCode({ ...KADABRA, mon: 'onix', nickname: null, learned: [] }))).toContain(' It evolves in the trade as soon as it is free.')
  expect(saved.stats.onix).toMatchObject({ evolveOwed: 'steelix', evolveHeld: 'Metal Coat' })
  expect(saved.bag?.['Metal Coat']).toBeUndefined()
  await clock.advance(4000)
  expect(await run($, 'stop')).toBe('Huh? Onix stopped evolving!')
  await clock.advance(1000)
  expect(saved.bag).toEqual({ 'Metal Coat': 1 })
  expect(saved.stats.onix.evolveHeld).toBeUndefined()
  expect(saved.stats.steelix).toBeUndefined()
})

test("an Onix's trade evolution cut short as the session ends keeps its Metal Coat spent, still owed for next time", { timeoutMs: 60000 }, async ($, on) => {
  on('session.end', () => ({ sessionId: 's' }))
  const { saved } = await trader($, on, { bag: { 'Metal Coat': 1 } })
  expect(await run($, 'trade import ' + tradeCode({ ...KADABRA, mon: 'onix', nickname: null, learned: [] }))).toContain('Onix is evolving!')
  await $.session.end({ reason: 'other' })
  expect(saved.bag?.['Metal Coat']).toBeUndefined()
  expect(saved.stats.onix).toMatchObject({ evolveOwed: 'steelix', evolveHeld: 'Metal Coat' })
})

test('an Onix traded away before its owed evolution plays gives its Metal Coat back', { timeoutMs: 60000 }, async ($, on) => {
  const { saved } = await trader($, on, { bag: { 'Metal Coat': 1 } })
  await run($, 'attack')
  await run($, 'trade import ' + tradeCode({ ...KADABRA, mon: 'onix', nickname: null, learned: [] }))
  expect(saved.bag?.['Metal Coat']).toBeUndefined()
  await run($, 'pikachu')
  expect(await run($, 'trade onix confirm')).toContain('PKMN-')
  expect(saved.bag).toEqual({ 'Metal Coat': 1 })
})

test('an Onix still owed its trade evolution, evolved by hand, spends nothing more from the Bag', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await trader($, on, { bag: { 'Metal Coat': 2, 'Link Cable': 1 } })
  await run($, 'attack')
  await run($, 'trade import ' + tradeCode({ ...KADABRA, mon: 'onix', nickname: null, learned: [] }))
  expect(saved.bag).toEqual({ 'Metal Coat': 1, 'Link Cable': 1 })
  await run($, 'pikachu')
  await clock.advance(4000)
  await run($, 'onix')
  expect(await run($, 'evolve steelix')).toBe('You trade Onix to a friend with a Metal Coat to hold, and they trade it right back.')
  await clock.advance(20000)
  expect(saved.stats.steelix).toBeDefined()
  expect(saved.bag).toEqual({ 'Metal Coat': 1, 'Link Cable': 1 })
})

test("a Slowpoke owed Slowking from a trade that evolves into Slowbro instead gives its King's Rock back", { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await trader($, on, { bag: { "King's Rock": 1 } })
  await run($, 'attack')
  await run($, 'trade import ' + tradeCode({ ...KADABRA, mon: 'slowpoke', xp: xpAt(40), nickname: null, learned: [] }))
  expect(saved.stats.slowpoke).toMatchObject({ evolveOwed: 'slowking', evolveHeld: "King's Rock" })
  await run($, 'pikachu')
  await clock.advance(4000)
  await run($, 'slowpoke')
  expect(await run($, 'evolve slowbro')).toBe('You let Slowpoke evolve.')
  await clock.advance(20000)
  expect(saved.stats.slowbro).toBeDefined()
  expect(saved.bag).toEqual({ "King's Rock": 1 })
})

test('an Onix released before its owed trade evolution plays gives its Metal Coat back, the record binned owing none', { timeoutMs: 60000 }, async ($, on) => {
  const { saved } = await trader($, on, { bag: { 'Metal Coat': 1 } })
  await run($, 'attack')
  await run($, 'trade import ' + tradeCode({ ...KADABRA, mon: 'onix', nickname: null, learned: [] }))
  await run($, 'pikachu')
  expect(await run($, 'release onix')).toContain('You release Onix')
  expect(saved.bag).toEqual({ 'Metal Coat': 1 })
  expect(saved.released[0].record).not.toHaveProperty('evolveHeld')
  expect(saved.released[0].record).not.toHaveProperty('evolveOwed')
})

test('your own code sent back to yourself is a trade too, so a Kadabra evolves', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await trader($, on, { stats: { kadabra: { xp: xpAt(30), caught: true } } })
  const code = (await run($, 'trade kadabra confirm')).match(/PKMN[-0-9A-Z]+/)[0]
  expect(await run($, 'trade import ' + code)).toBe('🔁 Kadabra arrived from SEBA! The trade sets something off: Kadabra is evolving!')
  await clock.advance(20000)
  expect(saved.stats.alakazam).toBeDefined()
})

test("the Box card's Trade button asks first, and Yes trades the mon away, its code on the clipboard", { timeoutMs: 60000 }, async ($, on) => {
  const copied: string[] = []
  on('ui.copy', ($, e) => {
    copied.push(e.text)
    return { value: { isCopied: true } }
  })
  const { saved, toasts, clock } = await trader($, on, { stats: { kadabra: { xp: xpAt(30), caught: true } } })
  const box = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'box', props: { title: 'Box', isFocused: false, bodyColumns: 60, placement: 'tab', scroll: { offset: 0, bodyRows: 40 }, view: {} } })
  await box.drawn()
  await clickSpot(box, 'box-pick-kadabra')
  await box.press({ key: 'box-trade-kadabra', in: 'box-trade' })
  expect(JSON.stringify(await box.drawn())).toContain('Trade Kadabra away for good?')
  await clock.advance(1000)
  await box.press({ key: 'box-tradeyes-kadabra', in: 'box-trade-ask' })
  expect(saved.stats.kadabra).toBeUndefined()
  expect(copied).toHaveLength(1)
  expect(toasts.at(-1)).toBe('🔁 Kadabra is ready to travel, its code on your clipboard: ' + copied[0] + '. Your friend brings it in with /pokemon trade import <code>.')
})

test("the day's and the week's summaries count the badges won and a Hall of Fame entry", () => {
  expect(tallyParts({ turns: 12, badges: 2, champions: 1 }, (n) => n).counts).toEqual(['12 turns', '2 badges', '🏆 Hall of Fame'])
  const week = { week: '2026-10-26', days: 3, turns: 40, badges: 1, champions: 2, levels: {} }
  expect(weekSummary(week, (n) => n)?.text).toBe('Week: 3 days, 40 turns, 1 badge, 🏆 Hall of Fame ×2')
})

test('a mon brought in that would evolve into one you have already joins the box as it is, your own kept', { timeoutMs: 60000 }, async ($, on) => {
  const gengar = { xp: xpAt(60), caught: true, friendship: 200 }
  const { saved } = await trader($, on, { stats: { gengar } })
  expect(await run($, 'trade import ' + tradeCode({ ...KADABRA, mon: 'haunter', nickname: null, learned: [] }))).toBe('🔁 Haunter arrived from Misty! It would evolve in a trade, but you have Gengar already, so it joined your box as it is.')
  expect(saved.stats.gengar).toEqual({ ...gengar, ball: 'Poké Ball', ballKept: true })
  expect(saved.stats.haunter).toMatchObject({ caught: true })
  expect(saved.mon).toBe('pikachu')
})

test("a code's XP comes in no higher than Lv. 100's, and its names come in cleaned as the mod's own are", { timeoutMs: 60000 }, async ($, on) => {
  const { saved } = await trader($, on)
  const crafted = tradeCode({ ...KADABRA, mon: 'gengar', xp: 0xffffff, ot: 'Evil\u001b[31m\nTrainer', nickname: 'Sp\nooky\u0007ghostname' })
  expect(await run($, 'trade import ' + crafted)).toBe('🔁 Spookyghostn arrived from Evil[31mTrainer! It joined your box.')
  expect(saved.stats.gengar.xp).toBe(xpAt(100))
  expect(saved.stats.gengar.nickname).toBe('Spookyghostn')
})

test('a mon sent away leaves the party picked and the agent types it was tied to, and one working for a subagent stays', { timeoutMs: 60000 }, async ($, on) => {
  const stats = { kadabra: { xp: xpAt(30), caught: true }, abra: { xp: xpAt(10), caught: true } }
  const { saved } = await trader($, on, { stats, partyPicks: ['kadabra', 'abra'], partyAgents: { explore: 'kadabra' } })
  await run($, 'trade kadabra confirm')
  expect(saved.partyPicks).toEqual(['abra'])
  expect(saved.partyAgents).toEqual({})
})

test("the Box tab brings a friend's mon in from its code field, copies a code sent again, and a traded mon's card says from whom", { timeoutMs: 60000 }, async ($, on) => {
  const copied: string[] = []
  on('ui.copy', ($, e) => {
    copied.push(e.text)
    return { value: { isCopied: true } }
  })
  const { saved, toasts, clock } = await trader($, on, { stats: { abra: { xp: xpAt(10), caught: true } } })
  const code = (await run($, 'trade abra confirm')).match(/PKMN[-0-9A-Z]+/)[0]
  const box = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'box', props: { title: 'Box', isFocused: false, bodyColumns: 60, placement: 'tab', scroll: { offset: 0, bodyRows: 60 }, view: {} } })
  const drawn = JSON.stringify(await box.drawn())
  expect(drawn).toContain('🔁 TRADES')
  expect(drawn).toContain('"label":"📋 Abra"')
  await box.press({ key: 'trade-copy-' + code, in: 'trade-sent' })
  expect(copied.at(-1)).toBe(code)
  expect(toasts.at(-1)).toBe("Abra's code is on your clipboard.")
  await box.post({ tradeCode: tradeCode({ ...KADABRA, mon: 'gengar', nickname: null, learned: [] }) }, { in: 'tradeCode' })
  expect(saved.stats.gengar.traded.from).toBe('Misty')
  expect(toasts.at(-1)).toBe('🔁 Gengar arrived from Misty! It joined your box.')
  // The tab draws again at the next tick
  await clock.advance(100)
  await clickSpot(box, 'box-pick-gengar')
  expect(JSON.stringify(await box.drawn())).toContain('Came in a trade from Misty')
})

test('Cozy mode sets trades aside: the command, the Box card button, and the Trades section', { timeoutMs: 60000 }, async ($, on) => {
  const { saved } = await trader($, on, { mode: 'cozy', stats: { abra: { xp: xpAt(10), caught: true } } })
  expect(await run($, 'trade abra confirm')).toBe('Trades are set aside in Cozy mode. /pokemon mode trainer brings them back as they were.')
  expect(saved.stats.abra).toBeDefined()
  const box = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'box', props: { title: 'Box', isFocused: false, bodyColumns: 60, placement: 'tab', scroll: { offset: 0, bodyRows: 60 }, view: {} } })
  await clickSpot(box, 'box-pick-abra')
  const drawn = JSON.stringify(await box.drawn())
  expect(drawn).not.toContain('🔁 Trade')
})

test("a Slowpoke owed Slowking from a trade gives its King's Rock back once a Slowking came to the box another way", { timeoutMs: 60000 }, async ($, on) => {
  const slowpoke = { xp: xpAt(40), caught: true, evolveOwed: 'slowking', evolveHeld: "King's Rock" }
  const { saved, clock } = await trader($, on, { stats: { slowpoke, slowking: { xp: xpAt(40), caught: true } } })
  await run($, 'slowpoke')
  await clock.advance(4000)
  expect(saved.bag).toEqual({ "King's Rock": 1 })
  expect(saved.stats.slowpoke).not.toHaveProperty('evolveHeld')
  expect(saved.stats.slowpoke).not.toHaveProperty('evolveOwed')
  expect(saved.stats.slowking).toBeDefined()
})
