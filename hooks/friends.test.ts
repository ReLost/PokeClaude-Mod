import { test, expect } from '../tests/kit.ts'
import { BAND, HOUR, run, startedWith, toastsOf } from '../tests/helpers.ts'
import { BEST_FRIENDS_AT, friendCode, rankOf, readFriend, statsWords, visitorAt, VISIT_STAY_TICKS } from './friends.js'
import { unlocksOf } from './card.js'
import { kudosCode } from './kudos.js'
import { checkOf, dayNumber, makeCode, toLetters } from './mystery.js'
import { DEX } from './dex.js'

const DEX_NUMBER_PSYDUCK = DEX.indexOf('psyduck') + 1
import { xpAt } from './levels.js'
import { drawScene } from './band.js'
import { homeX, leadFloor } from './layout.js'
import { idleBox } from './sprites.js'
import { S } from './state.js'

const FULL = { value: 100, at: 0 }

test("a friend code carries the trainer's name and partner, in any case, and a typo makes it none", () => {
  const code = friendCode({ name: 'Łucja', mon: 'pikachu', variant: 'shiny' })
  expect(code).toMatch(/^FRND-[0-9A-Z]{1,4}(-[0-9A-Z]{1,4})*$/)
  expect(readFriend(code)).toEqual({ name: 'Łucja', mon: 'pikachu', variant: 'shiny' })
  expect(readFriend(' ' + code.toLowerCase() + ' ')).toEqual({ name: 'Łucja', mon: 'pikachu', variant: 'shiny' })
  const typo = code.slice(0, 7) + (code[7] === 'A' ? 'B' : 'A') + code.slice(8)
  expect(readFriend(typo)).toBeNull()
  expect(readFriend(code.slice('FRND-'.length))).toBeNull()
  expect(readFriend('ABCD-EFGH-JKMN-PQRS')).toBeNull()
})

test("a friend's partner walks in to its spot, stays a while, and walks back out", () => {
  expect(visitorAt(0, 20, 10)).toEqual({ x: -20, facing: 'right', staying: false })
  expect(visitorAt(60, 20, 10)).toEqual({ x: 10, facing: 'right', staying: true })
  expect(visitorAt(60 + VISIT_STAY_TICKS + 4, 20, 10)).toEqual({ x: 8, facing: 'left', staying: false })
  expect(visitorAt(60 + VISIT_STAY_TICKS + 60, 20, 10)).toBeNull()
})

test("/pokemon friend gives your code and adds a friend's, whose partner drops by once a day", { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { mon: 'haunter', trainer: 'Ash', stats: { haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true } } }
  const toasts = toastsOf(on)
  await startedWith($, on, saved, HOUR)
  const own = await run($, 'friend')
  const code = own.match(/FRND-[0-9A-Z-]+[0-9A-Z]/)[0]
  // Your code carries your trainer number, Trainer level, badges, and mons caught
  expect(readFriend(code)).toEqual({ name: 'Ash', mon: 'haunter', variant: 'default', trainer: saved.trainerId, level: expect.any(Number), badges: 0, caught: 0 })
  expect(await run($, 'friend ' + code)).toBe("That's your own code. Send it to a friend.")
  expect(await run($, 'friend nonsense')).toContain("doesn't look like a friend code")
  const misty = friendCode({ name: 'Misty', mon: 'psyduck', variant: 'default' })
  expect(await run($, 'friend ' + misty)).toBe('👥 Misty (Psyduck) is your friend now. Their partner drops by now and then while you work.')
  expect(saved.friends).toMatchObject([{ name: 'Misty', mon: 'psyduck', variant: 'default' }])
  expect(await run($, 'friend')).toContain('Your friends: Misty (Psyduck).')
  // With debug, a visit comes now, once a day, into the scene the band draws
  saved.debug = true
  await (await $.ui.mount({ ...BAND, surface: 'terminal' })).drawn()
  expect(await run($, 'visit')).toBe('Misty (Psyduck) drops by.')
  expect(toasts.some((t) => t === "👋 Misty's Psyduck came to say hi!")).toBe(true)
  expect(Object.values(saved.friendVisits)).toHaveLength(1)
  expect(await run($, 'friend remove misty')).toBe('Taken off your friends.')
  expect(saved.friends).toEqual([])
})

test('a code with a trainer number carries their stats too, read back whole, and the ranks of a bond', () => {
  const code = friendCode({ name: 'Misty', mon: 'psyduck', variant: 'shiny', trainer: 0x1234abcd, level: 7, badges: 5, caught: 82 })
  const misty = readFriend(code)
  expect(misty).toEqual({ name: 'Misty', mon: 'psyduck', variant: 'shiny', trainer: 0x1234abcd, level: 7, badges: 5, caught: 82 })
  expect(statsWords(misty)).toBe('Lv. 7 · 5 🏅 · 82 caught')
  expect(statsWords(readFriend(friendCode({ name: 'Old', mon: 'abra', variant: 'default' })))).toBe('')
  expect([0, 9, 10, 29, 30].map((p) => rankOf(p).name)).toEqual(['Acquaintance', 'Acquaintance', 'Pal', 'Pal', 'Best Friends'])
  expect(unlocksOf({ bonds: { 305441741: BEST_FRIENDS_AT - 1 } })).not.toContain('Friendship Ribbon')
  expect(unlocksOf({ bonds: { 305441741: BEST_FRIENDS_AT } })).toContain('Friendship Ribbon')
})

test("a friend's visit leaves a berry or a Potion and grows the bond; their box, thanks, and cheer grow it more", { timeoutMs: 60000 }, async ($, on) => {
  const MISTY = 0x1234abcd
  const saved: Record<string, any> = { mon: 'haunter', trainer: 'Ash', trainerId: 99, debug: true, showAll: true, stats: { haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true } } }
  const toasts = toastsOf(on)
  const { clock } = await startedWith($, on, saved, HOUR)
  await run($, 'friend ' + friendCode({ name: 'Misty', mon: 'psyduck', variant: 'default', trainer: MISTY, level: 7, badges: 5, caught: 82 }))
  expect(await run($, 'friend')).toContain('Your friends: Misty (Psyduck, Lv. 7 · 5 🏅 · 82 caught).')
  await (await $.ui.mount({ ...BAND, surface: 'terminal' })).drawn()
  await run($, 'visit')
  expect(Object.values(saved.bag ?? {}).reduce((n: number, c: any) => n + c, 0)).toBe(1)
  expect(Object.keys(saved.bag)[0]).toMatch(/Berry|Potion/)
  expect(saved.bonds).toEqual({ [MISTY]: 1 })
  // Her box opened: a thank-you to send back, to her
  const today = dayNumber(HOUR)
  await run($, 'redeem ' + makeCode(MISTY, today, 7))
  expect(saved.bonds).toEqual({ [MISTY]: 3 })
  expect(await run($, 'thanks')).toContain('/pokemon redeem ' + kudosCode('thanks', 99, MISTY, today))
  // Her cheer, from the line she'd send: your mon warms to you, with a heart, once per code
  saved.debug = false
  const soothe = Number(saved.soothe ?? 0)
  expect(await run($, 'redeem ' + kudosCode('cheer', MISTY, 99, today))).toBe('📣 Misty cheers you on! Haunter warms to you twice as fast for 10 turns.')
  expect(saved.soothe).toBe(soothe + 10)
  expect(saved.bonds).toEqual({ [MISTY]: 4 })
  expect(await run($, 'redeem ' + kudosCode('cheer', MISTY, 99, today))).toBe('You opened that one already.')
  expect(await run($, 'redeem ' + kudosCode('cheer', MISTY, 1234, today))).toBe("That one's for another trainer.")
  expect(await run($, 'redeem ' + kudosCode('thanks', MISTY, 99, today))).toBe('💌 Misty thanks you for the Mystery box! Haunter warms to you twice as fast for 10 turns.')
  expect(saved.bonds).toEqual({ [MISTY]: 6 })
  // A cheer of yours for her, as a line to send
  expect(await run($, 'cheer misty')).toContain('/pokemon redeem ' + kudosCode('cheer', 99, MISTY, today))
  expect(await run($, 'cheer brock')).toBe('No friend named "brock". /pokemon friend lists them.')
  // Enough of it makes you Pals, said once
  saved.bonds = { [MISTY]: 9 }
  expect(await run($, 'redeem ' + kudosCode('cheer', MISTY, 99, today + 1))).toContain('cheers you on')
  expect(saved.bonds).toEqual({ [MISTY]: 10 })
  await clock.advance(10000)
  expect(toasts).toContain('💞 You and Misty are Pals now!')
})

test('Cozy mode sets thanks and cheers aside, while a visit still leaves its gift', async ($, on) => {
  const saved: Record<string, any> = { mon: 'haunter', trainer: 'Ash', trainerId: 99, mode: 'cozy', showAll: true, stats: { haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true } } }
  await startedWith($, on, saved, HOUR)
  expect(await run($, 'cheer misty')).toContain('set aside in Cozy mode')
  expect(await run($, 'thanks')).toContain('set aside in Cozy mode')
  expect(await run($, 'redeem ' + kudosCode('cheer', 5, 99, dayNumber(HOUR)))).toContain('set aside in Cozy mode')
})

test("a friend is kept by their trainer number: a renamed code takes their place, two of one name stay two, and you bond with no one by yourself", async ($, on) => {
  const saved: Record<string, any> = { mon: 'haunter', trainer: 'Ash', trainerId: 99, debug: true, showAll: true, stats: { haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true } } }
  await startedWith($, on, saved, HOUR)
  const code = (name: string, trainer: number) => friendCode({ name, mon: 'psyduck', variant: 'default', trainer, level: 7, badges: 5, caught: 82 })
  await run($, 'friend ' + code('Misty', 1))
  await run($, 'friend ' + code('Kasumi', 1))
  expect(saved.friends.map((f) => f.name)).toEqual(['Kasumi'])
  await run($, 'friend ' + code('Ash', 2))
  await run($, 'friend ' + code('Ash', 3))
  expect(saved.friends.map((f) => f.trainer)).toEqual([1, 2, 3])
  // Your own box and thanks, as debug opens them, bond you with no one
  const today = dayNumber(HOUR)
  await run($, 'redeem ' + makeCode(99, today, 7))
  await run($, 'redeem ' + kudosCode('thanks', 99, 99, today))
  expect(saved.bonds ?? {}).toEqual({})
  saved.debug = false
  expect(await run($, 'redeem ' + kudosCode('cheer', 99, 99, today + 1))).toBe("That's your own. Send it to a friend.")
})

test('a code with bytes past Unicode reads with a stand-in, never throwing', () => {
  const bytes = [DEX_NUMBER_PSYDUCK, 0, 4, 0xf7, 0xbf, 0xbf, 0xbf]
  const code = 'FRND-' + toLetters([...bytes, checkOf(bytes) >>> 8, checkOf(bytes) & 255])
  expect(readFriend(code)?.name).toBe('�')
})

test("a name read from a friend's code loses what would draw nothing and is cut to 12", () => {
  const code = friendCode({ name: 'Ab\u001b[31mcdefghijklmnopq', mon: 'psyduck', variant: 'default' })
  expect(readFriend(code)?.name).toBe('Ab[31mcdefg')
})

test('thanks and cheers stack their turns no higher than a Soothe Bell gives', async ($, on) => {
  const saved: Record<string, any> = { mon: 'haunter', trainer: 'Ash', trainerId: 99, showAll: true, soothe: 45, stats: { haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true } } }
  await startedWith($, on, saved, HOUR)
  await run($, 'redeem ' + kudosCode('cheer', 5, 99, dayNumber(HOUR)))
  expect(saved.soothe).toBe(50)
})

test("a friend's partner comes only where the band draws it whole with room for it, the day's visit kept till then", { timeoutMs: 60000 }, async ($, on) => {
  const friends = [{ name: 'Misty', mon: 'psyduck', variant: 'default' }]
  const saved: Record<string, any> = { mon: 'snorlax', debug: true, friends, stats: { snorlax: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true } } }
  await startedWith($, on, saved, HOUR)
  // Snorlax takes 15 rows, so a band of 8 shrinks it and draws no partner
  const short = await $.ui.mount({ ...BAND, surface: 'terminal', props: { ...BAND.props, maxRows: 8 } })
  await short.drawn()
  expect(await run($, 'visit')).toContain('No friend can drop by now')
  await short.unmount()
  // A band too narrow for the partner beside the big mon
  const narrow = await $.ui.mount({ ...BAND, surface: 'terminal', props: { ...BAND.props, bodyColumns: 50 } })
  await narrow.drawn()
  expect(await run($, 'visit')).toContain('No friend can drop by now')
  await narrow.unmount()
  const band = await $.ui.mount({ ...BAND, surface: 'terminal' })
  await band.drawn()
  expect(await run($, 'visit')).toBe('Misty (Psyduck) drops by.')
  expect(Object.values(saved.friendVisits)).toHaveLength(1)
})

test("a friend's partner stands in columns of its own left of the mon's strip, the mon keeping clear of them, and goes once a narrower band has no room for it", () => {
  const el = new Proxy({}, { get: (_, k) => (props) => ({ k, props }) })
  const draw = (bodyColumns: number) => drawScene(el, { surface: 'terminal', requestId: 'band' }, { maxRows: 30, bodyColumns })
  Object.assign(S, { mon: 'snorlax', variant: 'default', visitor: null, wild: null, attack: null, evolving: null, crew: [], size: 'large', crewWidth: 0, x: 0 })
  S.stats = { ...S.stats, snorlax: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true } }
  draw(120)
  const strip = S.columns
  S.x = homeX()
  S.visitor = { name: 'Misty', mon: 'psyduck', variant: 'default', start: 0, stop: 0 }
  draw(120)
  const own = idleBox('psyduck', 'default')
  const lead = idleBox('snorlax', 'default')
  expect(S.columns).toBeGreaterThan(strip)
  expect(S.x).toBe(homeX())
  expect(S.visitor.stop + own.left).toBeGreaterThanOrEqual(0)
  // A gap between its body and the mon's, however far left the mon strolls
  expect(S.visitor.stop + own.right + 3).toBeLessThan(leadFloor() + lead.left)
  // The band too narrow for it now, as the pane left for a band can be, it goes
  draw(50)
  expect(S.visitor).toBeNull()
  S.visitor = null
})
