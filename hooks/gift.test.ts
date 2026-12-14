import { test, expect } from '../tests/kit.ts'
import { run, startedWith, toastsOf } from '../tests/helpers.ts'
import { unlocksOf } from './card.js'
import { giftsOf } from './events.js'
import { CODE_DAYS, dayNumber, makeCode, readCode, withNote } from './mystery.js'
import { MYSTERY } from './present.js'
import { tradeCode } from './trade.js'
import { friendCode } from './friends.js'

const at = (month: number, day: number, year = 2026) => new Date(year, month - 1, day, 12).getTime()
const FRIEND = 0x1234abcd
const PIDGEY_EGG = { mon: 'pidgey', key: 'pidgey', tier: 'common', variant: 'default', steps: 0, total: 300 }
const codeOn = (ms: number, trainer = FRIEND, nonce = 7) => makeCode(trainer, dayNumber(ms), nonce)
// Two minutes to midnight, so a few minutes on is the next day
const LATE = new Date(2026, 2, 10, 23, 58).getTime()
const PAST_MIDNIGHT = 3 * 60 * 1000

test('a code reads back as the trainer and day it was made for, in any case, and a typo makes it none', () => {
  const code = makeCode(FRIEND, 20750, 513)
  expect(code).toMatch(/^[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{4}$/)
  expect(readCode(code)).toEqual({ code, trainer: FRIEND, day: 20750 })
  expect(readCode(' ' + code.toLowerCase().replaceAll('-', ' ') + ' ')).toEqual({ code, trainer: FRIEND, day: 20750 })
  // O and I or L read as the digits they look like
  const zero = makeCode(1, 0, 0)
  expect(readCode(zero.replaceAll('0', 'O'))?.code).toBe(zero)
  const typo = code.slice(0, 5) + (code[5] === 'A' ? 'B' : 'A') + code.slice(6)
  expect(readCode(typo)).toBeNull()
  expect(readCode(code.slice(0, -1))).toBeNull()
  expect(readCode('not a code')).toBeNull()
})

test("/pokemon gift makes today's code under your own number, the same all day and a new one tomorrow", async ($, hooks) => {
  const saved: Record<string, any> = { events: false, journal: [] }
  const { clock } = await startedWith($, hooks, saved, LATE)
  const first = await run($, 'gift')
  const code = first.match(/[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{4}/)[0]
  expect(first).toBe('🎁 A Mystery box for a friend: ' + code + '. They open it with /pokemon redeem ' + code + ' within 7 days. /pokemon gift <words> adds a note to it. One code a day.')
  expect(readCode(code)).toEqual({ code, trainer: saved.trainerId, day: dayNumber(at(3, 10)) })
  expect(await run($, 'gift')).toBe("Today's Mystery box for a friend is " + code + '. They open it with /pokemon redeem ' + code + ' within 7 days. A new one comes tomorrow.')
  await clock.advance(PAST_MIDNIGHT)
  const next = await run($, 'gift')
  expect(next).not.toContain(code)
  expect(readCode(next.match(/[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{4}/)[0])?.trainer).toBe(saved.trainerId)
})

test("a friend's code wraps a Mystery box to open, one a day, each code once, and never your own or a stale one", async ($, hooks) => {
  const saved: Record<string, any> = { events: false, journal: [], egg: PIDGEY_EGG, trainerId: 99 }
  const { clock } = await startedWith($, hooks, saved, LATE)
  expect(await run($, 'redeem')).toBe('Type the code a friend sent you, like /pokemon redeem ABCD-EFGH-JKMN-PQRS.')
  expect(await run($, 'redeem ABCD-EFGH-JKMN-PQRS')).toBe("That code doesn't look right. Check it against the one your friend sent.")
  expect(await run($, 'redeem ' + codeOn(at(3, 10), 99))).toBe("That's your own code. Send it to a friend, and they open the box.")
  expect(await run($, 'redeem ' + codeOn(at(3, 10) - (CODE_DAYS + 1) * 86400000))).toBe('That code ran out: a code opens within 7 days of being made.')
  const code = codeOn(at(3, 8))
  expect(await run($, 'redeem ' + code.toLowerCase())).toBe('🎁 A Mystery box came for you! /pokemon open opens it.')
  expect(saved.presents).toEqual([{ event: MYSTERY }])
  expect(await run($, 'redeem ' + codeOn(at(3, 9), FRIEND, 8))).toBe('You opened a box from a friend today. One a day, so come back tomorrow.')
  // With an Egg carried, what's inside is one of the box's items, or an uncommon Egg that waits
  // in line for the one carried
  await run($, 'open')
  await clock.advance(6000)
  const waiting = saved.eggsWaiting ?? []
  expect(Object.keys(saved.bag ?? {}).length + waiting.length).toBe(1)
  if (waiting.length > 0) expect(waiting[0].tier).toBe('uncommon')
  else expect(giftsOf(MYSTERY).items).toContain(Object.keys(saved.bag)[0])
  expect(saved.egg).toEqual(PIDGEY_EGG)
  // The next day a new code opens, and the old one never again
  await clock.advance(PAST_MIDNIGHT)
  expect(await run($, 'redeem ' + code)).toBe('You opened that box already.')
  expect(await run($, 'redeem ' + codeOn(at(3, 9), FRIEND, 8))).toBe('🎁 A Mystery box came for you! /pokemon open opens it.')
})

test('a Mystery box holds everyday items, or an Egg of a common or uncommon base form or a gen 2 baby', () => {
  const gifts = giftsOf(MYSTERY)
  expect(gifts.items).toContain('Potion')
  expect(gifts.eggs).toContain('pidgey')
  expect(gifts.eggs).toContain('onix')
  expect(gifts.eggs).toContain('togepi')
  expect(gifts.eggs).not.toContain('pidgeotto')
  expect(gifts.eggs).not.toContain('dratini')
  expect(gifts.eggs).not.toContain('mewtwo')
})

test("the Mystery Gift achievement takes a gift made and a friend's opened, and Trader a mon traded away and one taken in", () => {
  expect(unlocksOf({ giftCode: { day: 1, code: 'ABCD' } })).not.toContain('Mystery Gift')
  expect(unlocksOf({ giftCode: { day: 1, code: 'ABCD' }, giftOpened: true })).toContain('Mystery Gift')
  // A code opened before the Trainer Card kept it counts as long as the store still has it
  expect(unlocksOf({ giftCode: { day: 1, code: 'ABCD' }, redeemed: [{ code: 'EFGH', on: 1 }] })).toContain('Mystery Gift')
  expect(unlocksOf({ tradesOut: [{ code: 'X', mon: 'abra', at: 1 }] })).not.toContain('Trader')
  expect(unlocksOf({ tradesOut: [{ code: 'X', mon: 'abra', at: 1 }], tradesIn: ['Y'] })).toContain('Trader')
})

test('a note hides in a code, read back whole, and a typo in it makes the code none', () => {
  const code = makeCode(FRIEND, 20750, 513)
  const hidden = withNote(code, 'Łucja: Powodzenia! 🍀')
  expect(hidden.startsWith(code + '-')).toBe(true)
  expect(hidden).not.toContain('Powodzenia')
  expect(readCode(hidden)).toEqual({ code, trainer: FRIEND, day: 20750, note: 'Łucja: Powodzenia! 🍀' })
  expect(readCode(hidden.toLowerCase())?.note).toBe('Łucja: Powodzenia! 🍀')
  expect(withNote(code, '')).toBe(code)
  // A typo in the note, or the note cut short, loses the note, not the box
  const typo = hidden.slice(0, -1) + (hidden.at(-1) === 'A' ? 'B' : 'A')
  expect(readCode(typo)).toEqual({ code, trainer: FRIEND, day: 20750, noteLost: true })
  expect(readCode(code + '-A')).toEqual({ code, trainer: FRIEND, day: 20750, noteLost: true })
})

test("a note goes with a box: your name and words hidden in the code, told as your friend opens it", async ($, hooks) => {
  const saved: Record<string, any> = { events: false, journal: [], trainer: 'Ash', egg: PIDGEY_EGG, trainerId: 99 }
  const toasts = toastsOf(hooks)
  const { clock } = await startedWith($, hooks, saved, LATE)
  const made = await run($, 'gift Good luck with the release!')
  const code = made.match(/[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{4}/)[0]
  expect(made).toContain('/pokemon redeem ' + withNote(code, 'Ash: Good luck with the release!') + ' within 7 days. Your note is hidden in the code, read as the box opens.')
  expect(made).not.toContain('Good luck')
  expect(saved.giftCode.note).toBe('Ash: Good luck with the release!')
  // Words past 40 characters are cut
  await run($, 'gift ' + 'x'.repeat(50))
  expect(saved.giftCode.note).toBe('Ash: ' + 'x'.repeat(40))
  await run($, 'gift Good luck with the release!')
  // A friend's code opens their box, its note inside
  const theirs = withNote(codeOn(at(3, 10)), 'Misty: You got this!')
  expect(await run($, 'redeem ' + theirs)).toBe('🎁 A Mystery box came for you! /pokemon open opens it.')
  expect(saved.presents).toEqual([{ event: MYSTERY, note: 'Misty: You got this!' }])
  // With debug on, your own code opens too, its note and all
  saved.debug = true
  saved.redeemed = []
  expect(await run($, 'redeem ' + withNote(code, 'Ash: Good luck with the release!'))).toBe('🎁 A Mystery box came for you! /pokemon open opens it.')
  expect(saved.presents.at(-1)).toEqual({ event: MYSTERY, note: 'Ash: Good luck with the release!' })
  saved.debug = false
  await run($, 'open')
  await clock.advance(6000)
  expect(toasts.some((t) => t.includes('💌 Misty: You got this!'))).toBe(true)
  expect(saved.journal.some((e) => e.text === 'A note in the Mystery box: Misty: You got this!')).toBe(true)
})

test("a friend's box opened before the Bag waits with Mom, its note kept, and comes as a present with her word once the Bag opens", async ($, hooks) => {
  const saved: Record<string, any> = { events: false, journal: [], trainerId: 99, trainerLevel: 3, wildCaught: 1, showAll: false, mode: 'free' }
  const toasts = toastsOf(hooks)
  const { clock } = await startedWith($, hooks, saved, LATE)
  await clock.advance(100)
  expect(await run($, 'redeem ' + withNote(codeOn(at(3, 8)), 'Misty: Hi!'))).toBe("🎁 A Mystery box came for you! Mom takes it in for now and keeps it safe till Trainer Lv. 5, when your Bag comes to hold what's inside. A note came with it: you read it as you open the box.")
  expect(saved.presents ?? []).toEqual([])
  expect(saved.heldBoxes).toEqual([{ note: 'Misty: Hi!' }])
  // Making one to send still waits for the Bag
  expect(await run($, 'gift')).toMatch(/^🔒 That opens at Trainer Lv\. 5\./)
  saved.trainerLevel = 5
  await clock.advance(31000)
  expect(saved.heldBoxes).toEqual([])
  expect(saved.presents).toEqual([{ event: MYSTERY, note: 'Misty: Hi!' }])
  // A terminal hears her word as a toast
  await clock.advance(16000)
  expect(toasts).toContain("👩 Mom: Your Bag has come! Here's the Mystery box a friend sent you. I kept it safe till you had somewhere to put what's inside. /pokemon open opens it.")
})

test('a box Mom keeps waits through Cozy mode, which sets presents aside, and comes as Cozy ends', async ($, hooks) => {
  const full = { value: 100, at: 0 }
  const stats = { pidgey: { xp: 1000, caught: true, food: full, happiness: full } }
  const saved: Record<string, any> = { events: false, journal: [], trainerId: 99, trainerLevel: 3, wildCaught: 1, showAll: false, mode: 'free', mon: 'pidgey', stats }
  const { clock } = await startedWith($, hooks, saved, LATE)
  await clock.advance(100)
  expect(await run($, 'redeem ' + codeOn(at(3, 8)))).not.toContain('note')
  expect(saved.heldBoxes).toEqual([{}])
  await run($, 'mode cozy')
  saved.trainerLevel = 5
  await clock.advance(31000)
  expect(saved.heldBoxes).toEqual([{}])
  await run($, 'mode free')
  expect(saved.heldBoxes).toEqual([])
  expect(saved.presents).toEqual([{ event: MYSTERY }])
})

test('a trade code given to /pokemon redeem says where it goes', async ($, hooks) => {
  const saved: Record<string, any> = { events: false, journal: [], trainerId: 99 }
  await startedWith($, hooks, saved, LATE)
  const code = tradeCode({ trainer: FRIEND, ot: 'Misty', nonce: 1, mon: 'psyduck', xp: 1000 })
  expect(await run($, 'redeem ' + code)).toBe("That's a trade code: /pokemon trade import <code> brings the mon in.")
  expect(await run($, 'redeem ' + friendCode({ name: 'Misty', mon: 'psyduck', variant: 'default' }))).toBe("That's a friend code: /pokemon friend <code> adds them as a friend.")
  expect(saved.redeemed).toBeUndefined()
})

test('a hand-over that loses its claim to another session stands back, then tries once more and hands the box over', async ($, hooks) => {
  const saved: Record<string, any> = { events: false, journal: [], trainerId: 99, trainerLevel: 3, wildCaught: 1, showAll: false, mode: 'free', sessions: { another: { at: LATE, place: 'other', mon: 'rattata' } } }
  // Another session's claim, read in place of this one's once, just as this one re-reads it
  let claim: any
  let reads = 0
  Object.defineProperty(saved, 'heldClaim', {
    enumerable: true,
    configurable: true,
    get: () => (++reads === 2 ? { by: 'another', at: 0 } : claim),
    set: (value) => (claim = value),
  })
  const { clock } = await startedWith($, hooks, saved, LATE)
  await clock.advance(100)
  await run($, 'redeem ' + codeOn(at(3, 8)))
  saved.trainerLevel = 5
  await clock.advance(31000)
  expect(saved.heldBoxes).toHaveLength(1)
  expect(saved.presents ?? []).toEqual([])
  await clock.advance(5000)
  expect(saved.heldBoxes).toEqual([])
  expect(saved.presents).toEqual([{ event: MYSTERY }])
})
