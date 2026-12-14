import { test, expect } from '../tests/kit.ts'
import { ANSWERED, nodesOf, run, startedWith as terminalStart, toastsOf } from '../tests/helpers.ts'
import { mount, startedWith, STATS, textOf } from '../tests/desktop.ts'
import { blueFirst, BUDDY_ODDS, wasLate, busyLine, daisyFirst, daisySays, oakAfterBlue, oakAsleep, CALL_BACK_MS, isWrongNumber, wrongNumber, CALL_GAP_MS, callsOf, momBirthday, momBusy, momCall, momNight, oakAway, oakAwayUntil, oakCall, oakCallingBack, oakTooSoon, oakTopics, parcelItem, waitOf, whenFree } from './calls.js'
import { RIBBONS } from './card.js'
import { CONTACTS, contactWords, dayPool, metContacts, POOL_SIZE } from './contacts.js'
import { isBirthdayOn } from './events.js'
import { S } from './state.js'
import { callView } from './play/calling.js'
import { dayKey } from './dates.js'

// The phone: Professor Oak's tips and Mom's talk of your day, each once every 6 hours

const HOUR = 60 * 60 * 1000
// A random always giving the same, and one giving each of a list in turn
const always = (value: number) => () => value
const inTurn = (...values: number[]) => {
  let i = 0
  return () => values[i++ % values.length]
}
// Noon on the kit's first day, as Oak sleeps deep in the night and the kit's clock starts at 1:00
const NOON = new Date(1970, 0, 1, 12).getTime()
const DAY = { hour: 14, weekday: 3, workMs: 0, streak: 0, mon: null, wins: { badges: 0, shiny: 0, evolved: 0, caught: 0 }, parcel: null }

test('the calls as saved keep only what they should, and a contact is free CALL_GAP_MS after a call', () => {
  expect(callsOf(null)).toEqual({ oak: null, mom: null, parcel: null, back: null, night: null, birthday: null, today: null, momLate: null, sent: null, count: 0, dialed: 0, joy: false, joyPorygon: false })
  expect(callsOf({ oak: 5, mom: 'x', parcel: '2026-11-26', back: NaN, night: 3, birthday: 2026, today: 'x' })).toEqual({ oak: 5, mom: null, parcel: '2026-11-26', back: null, night: null, birthday: 2026, today: null, momLate: null, sent: null, count: 0, dialed: 0, joy: false, joyPorygon: false })
  expect(callsOf({ today: { day: '2026-11-26', pool: ['bill', 3], called: null } }).today).toEqual({ day: '2026-11-26', pool: ['bill'], called: [] })
  // A contact this version doesn't know, as a newer one may save, is left out
  expect(callsOf({ today: { day: '2026-11-26', pool: ['bill', 'nobody', 'toString'], called: ['nobody'] } }).today).toEqual({ day: '2026-11-26', pool: ['bill'], called: [] })
  const calls = callsOf({ mom: 0 })
  expect(waitOf(calls, 'mom', 0)).toBe(CALL_GAP_MS)
  expect(waitOf(calls, 'mom', CALL_GAP_MS)).toBe(0)
  expect(waitOf(calls, 'oak', 0)).toBe(0)
  // When to try again by the part of the day it falls in, never in hours
  const at = (hour: number, minute = 0) => new Date(2026, 10, 26, hour, minute).getTime()
  expect(whenFree(HOUR - 1, at(10))).toBe('in a little while')
  expect(whenFree(4 * HOUR, at(10))).toBe('in the afternoon')
  expect(whenFree(6 * HOUR, at(13))).toBe('in the evening')
  expect(whenFree(4 * HOUR, at(13, 30))).toBe('in the evening')
  expect(whenFree(4 * HOUR, at(12, 30))).toBe('in the afternoon')
  expect(whenFree(6 * HOUR, at(2))).toBe('in the morning')
  expect(whenFree(6 * HOUR, at(20))).toBe('late at night')
  expect(whenFree(3 * HOUR, at(20))).toBe('late at night')
  expect(whenFree(6 * HOUR, at(23))).toBe('tomorrow morning')
  expect(whenFree(6 * HOUR, at(23, 30))).toBe('tomorrow morning')
  expect(busyLine('mom', 4 * HOUR, at(10))).toBe('🕒 Try Mom in the afternoon')
  expect(busyLine('oak', 6 * HOUR, at(13))).toBe('🕒 Try Professor Oak in the evening')
  expect(oakTooSoon(6 * HOUR, at(23))).toBe('Ah, you again! Give me time to find something new. Call me tomorrow morning.')
  for (const text of [busyLine('mom', 5 * HOUR, at(9)), oakTooSoon(2 * HOUR, at(9))]) expect(text).not.toMatch(/\d+ ?h\b|min\b/)
})

test("Oak's topics go most useful first, any without its fact left out, and Another topic gives the rest", () => {
  const facts = {
    here: { place: '🌲 Viridian Forest', mons: ['pikachu', 'caterpie', 'weedle'] },
    nearest: { key: 'eevee', level: 12, total: 15, task: '◓ Catch', left: 2 },
    trainer: { level: 6, left: 40, opens: '🌱 Garden' },
    gym: { who: 'Leader Misty', kind: 'Water type', strong: 'Grass' },
    missing: 'Not many Ice types caught yet.',
  }
  const topics = oakTopics(facts)
  expect(topics).toEqual([
    'Today at 🌲 Viridian Forest you could find Pikachu and Caterpie, still missing from your Pokédex!',
    'Eevee is the nearest to its ★, 12 of 15. Next: ◓ Catch, 2 to go.',
    'Trainer Lv. 6 is 40 XP away. It brings 🌱 Garden.',
    'Leader Misty waits for you next: Water type. Bring Grass types!',
    'Not many Ice types caught yet.',
  ])
  expect(oakTopics({ ...facts, here: null, gym: { ...facts.gym, strong: null }, trainer: { first: true } })).toEqual([
    'Eevee is the nearest to its ★, 12 of 15. Next: ◓ Catch, 2 to go.',
    'Catch your first wild mon and you reach Trainer Lv. 2!',
    'Leader Misty waits for you next: Water type.',
    'Not many Ice types caught yet.',
  ])
  expect(oakTopics({ here: null, nearest: null, trainer: null, gym: null, missing: null })).toEqual([])
  // Mostly the first topic after his hello, the rest left; small talk about one call in four,
  // every topic left for after it; and small talk alone with no topic
  const tip = oakCall(['a', 'b'], always(0.5))
  expect(tip.says).toMatch(/ a$/)
  expect(tip.topics).toEqual(['b'])
  const small = oakCall(['a', 'b'], always(0.1))
  expect(small.says).not.toMatch(/ a$/)
  expect(small.topics).toEqual(['a', 'b'])
  expect(oakCall([], always(0.9)).topics).toEqual([])
})

test("Mom talks of your day, the first that fits, praises today's biggest win, and asks after your mon without one", () => {
  // No small talk, no joke
  const call = (facts) => momCall({ ...DAY, ...facts }, always(0.5))
  expect(call({ hour: 23 })).toContain('Go to bed, dear')
  expect(call({ hour: 2, workMs: 9 * HOUR })).toContain('Go to bed, dear')
  expect(call({ workMs: 9 * HOUR })).toContain('You have worked 9 h today')
  expect(call({ weekday: 6, workMs: HOUR / 2 })).toContain('Working on a weekend?')
  expect(call({ weekday: 6 })).not.toContain('Working on a weekend?')
  expect(call({ streak: 5 })).toContain('5 days of work in a row!')
  expect(call({ hour: 8 })).toContain('Did you have breakfast?')
  expect(call({ workMs: 2 * HOUR })).toContain('Already 2 h of work today')
  expect(call({})).toContain('Is work going well?')
  expect(call({ mon: 'Sparky' })).toContain('How is Sparky doing?')
  const won = call({ mon: 'Sparky', wins: { badges: 1, shiny: 1, evolved: 1, caught: 5 } })
  expect(won).toContain('A badge!')
  expect(won).not.toContain('A shiny one!')
  expect(won).not.toContain('How is Sparky doing?')
  expect(call({ wins: { badges: 0, shiny: 1, evolved: 1, caught: 5 } })).toContain('A shiny one!')
  expect(call({ wins: { badges: 0, shiny: 0, evolved: 1, caught: 5 } })).toContain('evolved today?')
  expect(call({ wins: { badges: 0, shiny: 0, evolved: 0, caught: 3 } })).toContain('You caught 3 today!')
  expect(call({ wins: { badges: 0, shiny: 0, evolved: 0, caught: 2 } })).not.toContain('You caught')
  expect(call({ parcel: 'Potion' })).toContain('I sent you a parcel: Potion.')
  expect(call({})).not.toContain('parcel')
  // Small talk in place of your day and its win, and the joke now and then
  const small = momCall({ ...DAY, hour: 23, wins: { badges: 1, shiny: 0, evolved: 0, caught: 0 } }, inTurn(0.1, 0.5, 0.5, 0.5))
  expect(small).not.toContain('Go to bed')
  expect(small).not.toContain('A badge!')
  expect(momCall(DAY, inTurn(0.5, 0.5, 0.01))).toContain('change your underwear')
  expect(momCall(DAY, always(0.5))).not.toContain('underwear')
})

test("Mom called too soon is busy but warm, or Mr. Mime picks up, and never says you just talked", () => {
  expect(momBusy(always(0.5))).toMatchObject({ mimey: false, says: expect.stringMatching(/later/) })
  expect(momBusy(always(0.1))).toMatchObject({ mimey: true, says: expect.stringContaining('Mr. Mime picks up') })
  // One 📞, the row's and the reply's own
  expect(momBusy(always(0.1)).says).not.toContain('📞')
  for (let i = 0; i < 20; i++) expect(momBusy(always(i / 20)).says).not.toMatch(/just talked|talked a moment ago/)
})

test("Mom's parcel is mostly a berry or a Potion, now and then better", () => {
  expect(parcelItem(always(0))).toBe('Oran Berry')
  expect(parcelItem(always(0.31))).toBe('Pecha Berry')
  expect(parcelItem(always(0.999))).toBe('Rare Candy')
})

// The English sentences of en still found in pl, said in Polish, names and numbers aside
const untranslated = (en: string, pl: string) => en.split(/(?<=[.!?…])\s+/).filter((sentence) => /[a-z]{3}\S*\s+\S*[a-z]{3}/.test(sentence) && pl.includes(sentence))
const inBoth = (make: () => string) => {
  S.language = 'en'
  const en = make()
  S.language = 'pl'
  const pl = make()
  S.language = 'en'
  return untranslated(en, pl)
}

test('every word of the calls has its Polish', () => {
  const steps = 24
  const at = (hour: number) => new Date(2026, 10, 26, hour).getTime()
  const facts = [
    {},
    { hour: 23 },
    { workMs: 9 * HOUR },
    { weekday: 6, workMs: HOUR },
    { streak: 6 },
    { hour: 8 },
    { workMs: 2 * HOUR },
    { mon: 'Sparky', parcel: 'Potion' },
    { wins: { badges: 1, shiny: 0, evolved: 0, caught: 0 } },
    { wins: { badges: 0, shiny: 1, evolved: 0, caught: 0 } },
    { wins: { badges: 0, shiny: 0, evolved: 1, caught: 0 } },
    { wins: { badges: 0, shiny: 0, evolved: 0, caught: 4 } },
  ]
  const topics = { here: { place: 'Route 1', mons: ['pidgey'] }, nearest: { key: 'eevee', level: 3, total: 15, task: 'x', left: 2 }, trainer: { level: 6, left: 40, opens: 'x' }, gym: { who: 'Misty', kind: 'x', strong: 'Grass' }, missing: null }
  const missed: string[] = []
  for (let i = 0; i < steps; i++) {
    const r = (i + 0.5) / steps
    missed.push(...inBoth(() => momBusy(always(r)).says))
    missed.push(...inBoth(() => oakCall([], always(r)).says))
    missed.push(...inBoth(() => busyLine(i % 2 ? 'mom' : 'oak', ((i % 23) + 1) * HOUR / 4, at(i % 24))))
    for (const f of facts) missed.push(...inBoth(() => momCall({ ...DAY, ...f }, inTurn(0.5, r, r, 0.01))), ...inBoth(() => momCall({ ...DAY, ...f }, inTurn(0.1, r, r, 0.5))))
  }
  missed.push(...inBoth(() => oakTopics(topics).join(' ')), ...inBoth(() => oakTopics({ ...topics, trainer: { first: true }, gym: { ...topics.gym, strong: null } }).join(' ')))
  missed.push(...inBoth(() => oakAway()), ...inBoth(() => oakCallingBack(null)), ...inBoth(() => momNight('2:14')), ...inBoth(() => momBirthday()), ...inBoth(() => oakTooSoon(2 * HOUR, at(9))))
  for (const key of Object.keys(CONTACTS)) for (let i = 0; i < CONTACTS[key].lines.length; i++) missed.push(...inBoth(() => contactWords(key, always((i + 0.5) / CONTACTS[key].lines.length), true)))
  expect([...new Set(missed)]).toEqual([])
})

test('the 📞 in the corner opens the contacts, Mom talks a while and sends her parcel once a day, and called again she is busy', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock, toasts } = await startedWith($, on, { trainerLevel: 10, showAll: false })
  const view = await mount($, 'pokemon', 'Pokémon')
  expect(textOf(await view.drawn())).not.toContain('Who would you like to call?')
  await view.press({ key: 'phone', in: 'phone' })
  expect(textOf(await view.drawn())).toContain('Who would you like to call?')
  // Both free, no line of time left
  expect(textOf(await view.drawn())).not.toContain('🕒')
  await view.press({ key: 'call-mom', in: 'phone-contacts' })
  expect(saved.calls).toMatchObject({ mom: 0, parcel: dayKey(0) })
  expect(toasts.some((toast) => toast.includes('from Mom'))).toBe(true)
  // A moment of ringing, then her words
  expect(textOf(await view.drawn())).toContain('Calling…')
  await clock.advance(2000)
  const talk = textOf(await view.drawn())
  expect(JSON.stringify(await view.drawn())).toContain('call-hangup')
  expect(talk).toContain('I sent you a parcel')
  await view.press({ key: 'call-hangup', in: 'call' })
  expect(JSON.stringify(await view.drawn())).not.toContain('call-hangup')
  // Not free for a while, her button says so, and called anyway she's busy, nothing saved
  await view.press({ key: 'phone', in: 'phone' })
  // As this machine's clock tells the part of the day
  expect(textOf(await view.drawn())).toContain(busyLine('mom', CALL_GAP_MS - 2000, 2000))
  await view.press({ key: 'call-mom', in: 'phone-contacts' })
  await clock.advance(2000)
  expect(textOf(await view.drawn())).toMatch(/later|Mr\. Mime picks up/)
  expect(saved.calls).toMatchObject({ mom: 0, parcel: dayKey(0) })
})

test("Mom's parcel comes once a day, and Cozy mode, which sets items aside, has none", { timeoutMs: 60000 }, async ($, on) => {
  // Free again, a parcel already sent today
  const { saved, clock, toasts } = await startedWith($, on, { trainerLevel: 10, showAll: false, calls: { mom: -7 * HOUR, parcel: dayKey(0) } })
  const view = await mount($, 'pokemon', 'Pokémon')
  await view.press({ key: 'phone', in: 'phone' })
  await view.press({ key: 'call-mom', in: 'phone-contacts' })
  await clock.advance(2000)
  expect(saved.calls.mom).toBe(0)
  expect(textOf(await view.drawn())).not.toContain('parcel')
  expect(toasts.some((toast) => toast.includes('from Mom'))).toBe(false)
})

test("Mom's parcel marked a month ahead, as a clock set wrong once leaves, is passed, and she sends today's", { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { trainerLevel: 10, showAll: false, calls: { mom: -7 * HOUR, parcel: dayKey(31 * 24 * HOUR) } })
  const view = await mount($, 'pokemon', 'Pokémon')
  await view.press({ key: 'phone', in: 'phone' })
  await view.press({ key: 'call-mom', in: 'phone-contacts' })
  await clock.advance(2000)
  expect(saved.calls.parcel).toBe(dayKey(0))
})

test('in Cozy mode Mom sends no parcel', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock, toasts } = await startedWith($, on, { trainerLevel: 10, showAll: false, mode: 'cozy' })
  const view = await mount($, 'pokemon', 'Pokémon')
  await view.press({ key: 'phone', in: 'phone' })
  await view.press({ key: 'call-mom', in: 'phone-contacts' })
  await clock.advance(2000)
  expect(saved.calls.mom).toBe(0)
  expect(saved.calls.parcel).toBeNull()
  expect(toasts.some((toast) => toast.includes('from Mom'))).toBe(false)
})

test('Oak is out in the field about one call in six, calling back within the hour, and never twice at once', () => {
  const calls = callsOf(null)
  expect(oakAwayUntil(calls, 1000, always(0.5))).toBeNull()
  expect(oakAwayUntil(callsOf({ back: 5 }), 1000, always(0))).toBeNull()
  const [least, most] = CALL_BACK_MS
  expect(oakAwayUntil(calls, 1000, inTurn(0.1, 0))).toBe(1000 + least)
  expect(oakAwayUntil(calls, 1000, inTurn(0.1, 0.999))).toBeLessThan(1000 + most)
  expect(oakAwayUntil(calls, 1000, inTurn(0.1, 0.999))).toBeGreaterThan(1000 + least)
})

test('with a call back owed Oak always picks up, the call counting and the call back let go', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { trainerLevel: 10, showAll: false, calls: { back: NOON + HOUR } }, {}, { now: NOON })
  const view = await mount($, 'pokemon', 'Pokémon')
  await view.press({ key: 'phone', in: 'phone' })
  await view.press({ key: 'call-oak', in: 'phone-contacts' })
  await clock.advance(2000)
  const talk = textOf(await view.drawn())
  expect(talk).toContain('📞 Professor Oak')
  expect(talk).not.toContain('out in the field')
  expect(saved.calls).toMatchObject({ oak: NOON, back: null })
})

test("deep in a night of work Mom rings at the turn's end, once a night, her words a toast off the desktop", { timeoutMs: 60000 }, async ($, on) => {
  const now = new Date(2026, 10, 26, 2, 14).getTime()
  const toasts = toastsOf(on)
  on('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = { mon: 'haunter', trainerLevel: 10, showAll: false, stats: { haunter: { xp: 20000 } }, day: { day: dayKey(now), turns: 20, caught: 0, hatched: 0, evolved: 0, levels: {} } }
  await terminalStart($, on, saved, now)
  await $.turn.complete(ANSWERED)
  expect(saved.calls.night).toBe(dayKey(now))
  expect(toasts).toContain('📞 Mom: Sweetie, it is 02:14! Still working? Go to bed, Claude needs rest too.')
  toasts.length = 0
  await $.turn.complete(ANSWERED)
  expect(toasts.filter((toast) => toast.startsWith('📞'))).toEqual([])
})

test('a few turns past midnight are not a night of work, and Mom stays quiet', { timeoutMs: 60000 }, async ($, on) => {
  const now = new Date(2026, 10, 26, 1, 30).getTime()
  const toasts = toastsOf(on)
  on('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = { mon: 'haunter', trainerLevel: 10, showAll: false, stats: { haunter: { xp: 20000 } } }
  await terminalStart($, on, saved, now)
  await $.turn.complete(ANSWERED)
  expect(saved.calls?.night ?? null).toBeNull()
  expect(toasts.filter((toast) => toast.startsWith('📞'))).toEqual([])
})

test('Oak calls back once due, ringing in his row on the desktop, and picked up the call counts as his', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock, toasts } = await startedWith($, on, { trainerLevel: 10, showAll: false, calls: { back: NOON - 1 } }, {}, { now: NOON })
  const view = await mount($, 'pokemon', 'Pokémon')
  await $.turn.complete(ANSWERED)
  expect(toasts).toContain('📞 Professor Oak is calling!')
  expect(saved.calls.back).toBeNull()
  await clock.advance(100)
  expect(JSON.stringify(await view.drawn())).toContain('call-answer')
  expect(textOf(await view.drawn())).toContain('Ring ring!')
  await view.press({ key: 'call-answer', in: 'call' })
  expect(textOf(await view.drawn())).toContain('Sorry I missed you, I was out in the field!')
  // Picked up a moment after it rang
  expect(saved.calls.oak).toBe(NOON + 100)
})

test('while a call rings, /pokemon call asks to answer it first and the ring stays', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { trainerLevel: 10, showAll: false, calls: { back: NOON - 1 } }, {}, { now: NOON })
  const view = await mount($, 'pokemon', 'Pokémon')
  await $.turn.complete(ANSWERED)
  expect(await run($, 'call mom')).toBe('Professor Oak is calling you right now: answer with the 📞 first.')
  expect(saved.calls.mom ?? null).toBeNull()
  await clock.advance(100)
  expect(textOf(await view.drawn())).toContain('Ring ring!')
})

test('a call coming in stops ringing after 3 minutes unanswered', { timeoutMs: 60000 }, async ($, on) => {
  const { clock } = await startedWith($, on, { trainerLevel: 10, showAll: false, calls: { back: NOON - 1 } }, {}, { now: NOON })
  const view = await mount($, 'pokemon', 'Pokémon')
  await $.turn.complete(ANSWERED)
  await clock.advance(100)
  expect(textOf(await view.drawn())).toContain('Ring ring!')
  await clock.advance(3 * 60 * 1000)
  expect(textOf(await view.drawn())).not.toContain('Ring ring!')
})

test('a call talked on, left untouched 10 minutes, hangs up by itself, its row freed', { timeoutMs: 60000 }, async ($, on) => {
  const { clock } = await startedWith($, on, { trainerLevel: 10, showAll: false, calls: { back: NOON - 1 } }, {}, { now: NOON })
  const view = await mount($, 'pokemon', 'Pokémon')
  await $.turn.complete(ANSWERED)
  await clock.advance(100)
  await view.press({ key: 'call-answer', in: 'call' })
  const minutes = async (n: number) => {
    for (let i = 0; i < n; i++) await clock.advance(60 * 1000)
  }
  await minutes(9)
  expect(textOf(await view.drawn())).toContain('Sorry I missed you')
  await minutes(2)
  expect(JSON.stringify(await view.drawn())).not.toContain('call-hangup')
})

test("Not now lets Oak's call back go without counting it as his call", { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { trainerLevel: 10, showAll: false, calls: { back: NOON - 1 } }, {}, { now: NOON })
  const view = await mount($, 'pokemon', 'Pokémon')
  await $.turn.complete(ANSWERED)
  await clock.advance(100)
  await view.press({ key: 'call-decline', in: 'call' })
  expect(saved.calls.oak ?? null).toBeNull()
})

test('a wild mon out holds a call coming in for a later turn, nothing used up', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, toasts } = await startedWith($, on, { trainerLevel: 10, showAll: false, debug: true, calls: { back: NOON - 1 } }, {}, { now: NOON })
  await mount($, 'pokemon', 'Pokémon')
  expect(await run($, 'wild pidgey')).toBe('A wild Pidgey is on its way.')
  await $.turn.complete(ANSWERED)
  expect(toasts).not.toContain('📞 Professor Oak is calling!')
  expect(saved.calls.back).toBe(NOON - 1)
})

test('/pokemon call places a call from the terminal and says what was said', { timeoutMs: 60000 }, async ($, on) => {
  await startedWith($, on, { trainerLevel: 10, showAll: false })
  expect(await run($, 'call mom')).toMatch(/^📞 Mom: /)
  expect(await run($, 'call mom')).toMatch(/^📞 (Mom|Mr\. Mime): /)
  expect(await run($, 'call bob')).toBe('Call whom? /pokemon call oak, mom.')
  for (const word of ['constructor', 'toString', '__proto__']) expect(await run($, 'call ' + word)).toBe('Call whom? /pokemon call oak, mom.')
})

test('the contacts met through the story: errand people once their errand gave, leaders by their badge, Blue once beaten', () => {
  expect(metContacts({ errands: {}, gyms: {}, beats: {} })).toEqual([])
  const met = metContacts({
    errands: { bill: { done: 0, given: 5 }, dig: { done: 25 }, revived: ['Helix Fossil'] },
    gyms: { brock: { at: 1 } },
    beats: { rival1: { won: 3 } },
  })
  expect(met.toSorted()).toEqual(['bill', 'blue', 'brock', 'labsci'])
  // A rival battle lost isn't him beaten
  expect(metContacts({ errands: {}, gyms: {}, beats: { rival1: { lost: 2 } } })).toEqual([])
})

test("a day's contacts are a few of those met, the same all day in every session, and change with the day", () => {
  const met = ['bill', 'blue', 'brock', 'misty', 'jenny', 'miguel', 'karate']
  const today = dayPool(met, '2026-11-26')
  expect(today).toHaveLength(POOL_SIZE)
  expect(dayPool(met, '2026-11-26')).toEqual(today)
  for (const key of today) expect(met).toContain(key)
  const days = ['2026-11-27', '2026-11-28', '2026-11-29', '2026-11-30'].map((day) => dayPool(met, day).join())
  expect(days.some((pool) => pool !== today.join())).toBe(true)
  expect(dayPool(['bill'], '2026-11-26')).toEqual(['bill'])
})

test('a leader on the phone asks you to a rematch once rematches are open; others never do', () => {
  expect(contactWords('brock', always(0), false)).toBe('Training hard? Rock types teach patience: take the hits, then hit back.')
  expect(contactWords('brock', always(0), true)).toMatch(/come for a rematch at my gym/)
  expect(contactWords('bill', always(0), true)).not.toMatch(/rematch/)
  expect(contactWords('blue', always(0.99), true)).toBe('Still working? Ha! I have caught twice as many mons as you by now.')
})

test('the phone opens at Trainer Lv. 3: no 📞 before it, and /pokemon call says when it opens', { timeoutMs: 60000 }, async ($, on) => {
  await startedWith($, on, { trainerLevel: 2, showAll: false, optionsSeen: [] })
  const view = await mount($, 'pokemon', 'Pokémon')
  expect(JSON.stringify(await view.drawn())).not.toContain('corner-phone')
  expect(await run($, 'call mom')).toMatch(/opens at Trainer Lv\. 3/)
})

test('once open the 📞 stands framed in gold as new, till first pressed', { timeoutMs: 60000 }, async ($, on) => {
  const { saved } = await startedWith($, on, { trainerLevel: 3, showAll: false, optionsSeen: ['tab:pokedex'] })
  const view = await mount($, 'pokemon', 'Pokémon')
  const phone = async () => JSON.stringify(nodesOf(await view.drawn()).find((n) => n.type === 'Client' && JSON.stringify(n).includes('corner-phone')))
  expect(await phone()).toContain('"frame":"warning"')
  await view.press({ key: 'phone', in: 'phone' })
  expect(saved.optionsSeen).toContain('corner:phone')
  expect(await phone()).not.toContain('"frame"')
})

test("a leader met is one of the day's contacts, called once, then gone till tomorrow", { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { trainerLevel: 10, showAll: false, gyms: { brock: { at: 1 } } })
  const view = await mount($, 'pokemon', 'Pokémon')
  await view.press({ key: 'phone', in: 'phone' })
  expect(saved.calls.today).toEqual({ day: dayKey(0), pool: ['brock'], called: [] })
  expect(JSON.stringify(await view.drawn())).toContain('call-brock')
  await view.press({ key: 'call-brock', in: 'phone-contacts' })
  await clock.advance(2000)
  expect(textOf(await view.drawn())).toContain('📞 Brock')
  expect(saved.calls.today.called).toEqual(['brock'])
  await view.press({ key: 'call-hangup', in: 'call' })
  await view.press({ key: 'phone', in: 'phone' })
  expect(JSON.stringify(await view.drawn())).not.toContain('call-brock')
  expect(await run($, 'call brock')).toBe("Brock isn't around today. Try again tomorrow! Today: oak, mom.")
})

test('/pokemon call reaches the day\'s contacts by name too', { timeoutMs: 60000 }, async ($, on) => {
  await startedWith($, on, { trainerLevel: 10, showAll: false, gyms: { misty: { at: 1 } } })
  expect(await run($, 'call')).toBe('Call whom? /pokemon call oak, mom, misty.')
  expect(await run($, 'call misty')).toMatch(/^📞 Misty: /)
})

test('Cozy mode keeps Mom and Oak alone on the phone', { timeoutMs: 60000 }, async ($, on) => {
  await startedWith($, on, { trainerLevel: 10, showAll: false, mode: 'cozy', gyms: { brock: { at: 1 } } })
  const view = await mount($, 'pokemon', 'Pokémon')
  await view.press({ key: 'phone', in: 'phone' })
  expect(JSON.stringify(await view.drawn())).not.toContain('call-brock')
  expect(await run($, 'call')).toBe('Call whom? /pokemon call oak, mom.')
  expect(await run($, 'call brock')).toBe('Cozy mode keeps Mom and Professor Oak alone on the phone.')
})

test("the day's few are topped up as you meet more, never past four", { timeoutMs: 60000 }, async ($, on) => {
  const full = { day: dayKey(0), pool: ['bill', 'blue', 'misty', 'surge'], called: ['bill'] }
  const { saved } = await startedWith($, on, { trainerLevel: 10, showAll: false, gyms: { brock: { at: 1 } }, calls: { today: full } })
  const view = await mount($, 'pokemon', 'Pokémon')
  await view.press({ key: 'phone', in: 'phone' })
  expect(saved.calls.today).toEqual(full)
})

test('a contact met later in the day joins the day\'s few while there is room', { timeoutMs: 60000 }, async ($, on) => {
  const { saved } = await startedWith($, on, { trainerLevel: 10, showAll: false, gyms: { brock: { at: 1 } }, calls: { today: { day: dayKey(0), pool: ['bill'], called: ['bill'] } } })
  const view = await mount($, 'pokemon', 'Pokémon')
  await view.press({ key: 'phone', in: 'phone' })
  expect(saved.calls.today).toEqual({ day: dayKey(0), pool: ['bill', 'brock'], called: ['bill'] })
})

test('/pokemon call names a contact by the key to type, and their name where it differs', { timeoutMs: 60000 }, async ($, on) => {
  await startedWith($, on, { trainerLevel: 10, showAll: false, gyms: { surge: { at: 1 } }, errands: { revived: ['Helix Fossil'] } })
  const reply = await run($, 'call')
  expect(reply).toMatch(/surge \(Lt\. Surge\)/)
  expect(reply).toMatch(/labsci \(Cinnabar Lab\)/)
})

test("an unknown contact saved for the day draws no button and breaks nothing", { timeoutMs: 60000 }, async ($, on) => {
  await startedWith($, on, { trainerLevel: 10, showAll: false, calls: { today: { day: dayKey(0), pool: ['nobody'], called: [] } } })
  const view = await mount($, 'pokemon', 'Pokémon')
  await view.press({ key: 'phone', in: 'phone' })
  const drawn = JSON.stringify(await view.drawn())
  expect(drawn).toContain('call-mom')
  expect(drawn).not.toContain('call-nobody')
})

test("Oak's word on the phone at Lv. 3 opens it from his row, the gold frame gone", { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { tutorial: true, guided: true, trainerLevel: 2, showAll: false, turnsTotal: 56, optionsSeen: [] })
  const view = await mount($, 'pokemon', 'Pokémon')
  await clock.advance(31000)
  expect(saved.trainerLevel).toBe(3)
  for (let k = 0; k < 8 && !textOf(await view.drawn()).includes('And a phone'); k++) {
    await view.press({ key: 'oak-ok', in: 'oak' })
    await clock.advance(100)
  }
  expect(textOf(await view.drawn())).toContain('And a phone')
  await view.press({ key: 'oak-show', in: 'oak' })
  await clock.advance(100)
  expect(textOf(await view.drawn())).toContain('Who would you like to call?')
  expect(saved.optionsSeen).toContain('corner:phone')
})

test("in Cozy mode the terminal's Lv. 3 toast names only the phone, Professor Oak's word after it its command", { timeoutMs: 60000 }, async ($, on) => {
  const toasts = toastsOf(on)
  const saved: Record<string, any> = { mon: 'haunter', stats: structuredClone(STATS), mode: 'cozy', trainerLevel: 2, showAll: false, turnsTotal: 56 }
  const { clock } = await terminalStart($, on, saved, 0)
  await clock.advance(31000)
  expect(saved.trainerLevel).toBe(3)
  // Toasts come one at a time
  for (let k = 0; k < 6; k++) await clock.advance(15 * 1000)
  expect(toasts).toContain('🎓 Trainer Lv. 3! Open now: 📞 The phone, to call Professor Oak and Mom.')
  expect(toasts).toContain('🧑‍🔬 Professor Oak: And a phone: /pokemon call oak or mom calls me or your mom.')
})

test('a call stamped ahead of now, as a clock set wrong leaves, keeps no one busy', () => {
  expect(waitOf(callsOf({ mom: 5 * HOUR }), 'mom', HOUR)).toBe(0)
  expect(waitOf(callsOf({ mom: HOUR }), 'mom', 2 * HOUR)).toBe(CALL_GAP_MS - HOUR)
})

async function birthdayTurn($, on, now: number) {
  const toasts = toastsOf(on)
  on('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = { mon: 'haunter', stats: structuredClone(STATS), trainerLevel: 10, showAll: false, birthday: [3, 14], eventsOn: false }
  await terminalStart($, on, saved, now)
  await $.turn.complete(ANSWERED)
  return { saved, rang: toasts.some((t) => t.startsWith('📞 Mom: Happy birthday')) }
}
test('Mom rings on your birthday itself, events on or off', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, rang } = await birthdayTurn($, on, new Date(2026, 2, 14, 12).getTime())
  expect(rang).toBe(true)
  expect(saved.calls.birthday).toBe(2026)
})
test('not the day before, though the birthday party has begun', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, rang } = await birthdayTurn($, on, new Date(2026, 2, 13, 12).getTime())
  expect(rang).toBe(false)
  expect(saved.calls?.birthday ?? null).toBeNull()
})

async function nightRings($, on, hour: number, minute: number) {
  const now = new Date(2026, 10, 26, hour, minute).getTime()
  const toasts = toastsOf(on)
  on('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = { mon: 'haunter', stats: structuredClone(STATS), trainerLevel: 10, showAll: false, day: { day: dayKey(now), turns: 30, caught: 0, hatched: 0, evolved: 0, levels: {} } }
  await terminalStart($, on, saved, now)
  await $.turn.complete(ANSWERED)
  return toasts.filter((t) => t.startsWith('📞'))
}
test('the night call keeps to its hours: none at 4:30, however much work', { timeoutMs: 60000 }, async ($, on) => {
  expect(await nightRings($, on, 4, 30)).toEqual([])
})
test('nor at 0:30', { timeoutMs: 60000 }, async ($, on) => {
  expect(await nightRings($, on, 0, 30)).toEqual([])
})

test('during Focus a call coming in waits, nothing used up', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, toasts } = await startedWith($, on, { trainerLevel: 10, showAll: false, calls: { back: -1 }, focus: { until: HOUR, minutes: 25 } })
  await $.turn.complete(ANSWERED)
  expect(toasts).not.toContain('📞 Professor Oak is calling!')
  expect(saved.calls.back).toBe(-1)
})

test('in Cozy mode off the desktop a call coming in still reaches you, as a toast quiet toasts let through', { timeoutMs: 60000 }, async ($, on) => {
  const now = new Date(2026, 10, 26, 12).getTime()
  const toasts = toastsOf(on)
  on('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = { mon: 'haunter', stats: structuredClone(STATS), trainerLevel: 10, showAll: false, mode: 'cozy', calls: { back: now - 1 } }
  await terminalStart($, on, saved, now)
  await $.turn.complete(ANSWERED)
  expect(toasts.some((t) => t.startsWith('📞 Professor Oak: Sorry I missed you'))).toBe(true)
})

test('Not now lets a call coming in go, and Another topic gives Oak\'s next', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { trainerLevel: 10, showAll: false, calls: { back: NOON - 1 } }, {}, { now: NOON })
  const view = await mount($, 'pokemon', 'Pokémon')
  await $.turn.complete(ANSWERED)
  await clock.advance(100)
  await view.press({ key: 'call-decline', in: 'call' })
  expect(textOf(await view.drawn())).not.toContain('Ring ring!')
  expect(saved.calls).toMatchObject({ back: null, oak: null })
  // Oak picks up with a call back owed, his topics at hand
  saved.calls = { back: NOON + HOUR }
  await view.press({ key: 'phone', in: 'phone' })
  await view.press({ key: 'call-oak', in: 'phone-contacts' })
  await clock.advance(2000)
  expect(JSON.stringify(await view.drawn())).toContain('call-more')
  const before = textOf(await view.drawn())
  await view.press({ key: 'call-more', in: 'call' })
  expect(textOf(await view.drawn())).not.toBe(before)
})

test("a new day's few replace yesterday's, and /pokemon call mama calls Mom", { timeoutMs: 60000 }, async ($, on) => {
  const { saved } = await startedWith($, on, { trainerLevel: 10, showAll: false, gyms: { brock: { at: 1 } }, calls: { today: { day: '1969-12-30', pool: ['bill'], called: ['bill'] } } })
  expect(await run($, 'call mama')).toMatch(/^📞 Mom: /)
  expect(saved.calls.today).toEqual({ day: dayKey(0), pool: ['brock'], called: [] })
})

test('a double press on Mom places one call and sends one parcel', { timeoutMs: 60000 }, async ($, on) => {
  const { toasts } = await startedWith($, on, { trainerLevel: 10, showAll: false })
  const view = await mount($, 'pokemon', 'Pokémon')
  await view.press({ key: 'phone', in: 'phone' })
  await Promise.all([view.press({ key: 'call-mom', in: 'phone-contacts' }), view.press({ key: 'call-mom', in: 'phone-contacts' })])
  expect(toasts.filter((toast) => toast.includes('from Mom'))).toHaveLength(1)
})

test('a save already past Lv. 3 hears of the phone from Oak once, as it first loads after', { timeoutMs: 60000 }, async ($, on) => {
  const { saved } = await startedWith($, on, { trainerLevel: 10, showAll: false, phoneTold: false })
  expect(saved.phoneTold).toBe(true)
  // In words of its own, as no level's news comes before it
  expect(saved.oakNews).toContain('phone')
})

test('one that heard of it already hears nothing more', { timeoutMs: 60000 }, async ($, on) => {
  const { saved } = await startedWith($, on, { trainerLevel: 10, showAll: false, phoneTold: true })
  expect(saved.oakNews ?? []).not.toContain('phone')
  expect(saved.oakNews ?? []).not.toContain('unlock:phone')
})

test('a Lv. 3 passed in Cozy mode before the phone gets its Journal line once Cozy ends, the phone told at load already', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { trainerLevel: 3, showAll: false, cozyLevels: [3], phoneTold: true })
  await clock.advance(31000)
  expect((saved.journal ?? []).filter((e) => e.text.startsWith('Trainer Lv. 3'))).toHaveLength(1)
  expect(saved.oakNews).toContain('cozylevels:3')
  expect(saved.oakNews).not.toContain('unlock:phone')
})

test('an old Cozy save past Lv. 3 hears of the phone at load, still in Cozy, and not again once Cozy ends', { timeoutMs: 60000 }, async ($, on) => {
  const { saved } = await startedWith($, on, { trainerLevel: 3, showAll: false, mode: 'cozy', cozyLevels: [3], phoneTold: false })
  expect(saved.phoneTold).toBe(true)
  expect(saved.oakNews).toContain('phone')
  // Heard and done with, then Cozy ends
  saved.oakNews = []
  expect(await run($, 'mode trainer')).toBeTruthy()
  await $.turn.complete(ANSWERED)
  expect(saved.cozyLevels).toBeUndefined()
  expect(saved.oakNews).not.toContain('unlock:phone')
  expect(saved.oakNews).not.toContain('phone')
})

test('a Lv. 3 told in Cozy mode gets no second Journal line, nor the phone again, once Cozy ends', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { trainerLevel: 3, showAll: false, cozyLevels: [3], cozyTold: [3], phoneTold: true })
  await clock.advance(31000)
  expect((saved.journal ?? []).some((e) => e.text.startsWith('Trainer Lv. 3'))).toBe(false)
  expect(saved.oakNews).toContain('cozylevels:3')
  expect(saved.oakNews).not.toContain('unlock:phone')
})

test('a Cozy level is judged told by what was kept as it came, not by what Cozy has today', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { trainerLevel: 5, showAll: false, cozyLevels: [5], cozyTold: [5], phoneTold: true })
  await clock.advance(31000)
  expect((saved.journal ?? []).some((e) => e.text.startsWith('Trainer Lv. 5'))).toBe(false)
})

test('the calls as saved keep the berry sent and the counts only as they should be', () => {
  expect(callsOf({ sent: { day: '2026-11-26', item: 'Oran Berry', thanked: 'yes' }, count: 3, dialed: -2, momLate: 7 })).toMatchObject({ sent: { day: '2026-11-26', item: 'Oran Berry', thanked: false }, count: 3, dialed: 0, momLate: null })
  expect(callsOf({ sent: { item: 'Oran Berry' }, count: 2.5 })).toMatchObject({ sent: null, count: 0 })
})

test('a wrong number comes every 30th call, Jessie, James, and Meowth in turn; Blue picks up first on some of Oak\'s', () => {
  expect([29, 30, 31, 60, 90, 120].map(isWrongNumber)).toEqual([false, true, false, true, true, true])
  expect([30, 60, 90, 120].map((n) => wrongNumber(n).who)).toEqual(['jessie', 'james', 'meowth', 'jessie'])
  expect(wrongNumber(30).says).toContain('Wrong number')
  expect([5, 15, 6, 0].map(blueFirst)).toEqual([true, true, false, false])
})

test('Mom greets your first call, your birthday, and the calendar\'s days, and thanks you for your berry', () => {
  const call = (facts, random = always(0.5)) => momCall({ ...DAY, ...facts }, random)
  expect(call({ first: true })).toMatch(/^Finally, you call!/)
  expect(call({ birthday: true, first: true })).toMatch(/^Happy birthday, sweetie!/)
  expect(call({ event: 'Winter' })).toContain('Merry Christmas, dear!')
  expect(call({ event: 'Birthday' })).not.toContain('undefined')
  expect(call({ thanks: 'Oran Berry' })).toContain('The Oran Berry you sent was delicious')
})

test('Mom remembers finding you up late, names the mon you caught today, and asks about the rain and your Ranch', () => {
  const call = (facts, random = always(0.5)) => momCall({ ...DAY, ...facts }, random)
  expect(call({ hour: 23, lastLate: true })).toContain('Up late again?!')
  expect(call({ hour: 14, lastLate: true })).toContain('Did you get some rest after that late night?')
  expect(call({ wins: { badges: 0, shiny: 0, evolved: 0, caught: 1 }, caughtName: 'Pikachu' })).toContain('I heard you caught Pikachu today!')
  expect(call({ wins: { badges: 0, shiny: 0, evolved: 0, caught: 4 }, caughtName: 'Pikachu' })).toContain('4 in all!')
  expect(call({ raining: true })).toContain('Is it raining where you are too?')
  // Small talk of the Ranch now and then, and never of an empty one
  expect(momCall({ ...DAY, ranch: 6 }, inTurn(0.1, 0.5, 0.5, 0.1, 0.5))).toContain('How is your Ranch? 6 mons there now')
  expect(momCall({ ...DAY, ranch: 0 }, inTurn(0.1, 0.5, 0.5, 0.1, 0.5))).not.toContain('Ranch')
})

test("Oak wishes you a happy birthday, and has a word for the calendar's days", () => {
  expect(oakCall(['a'], always(0.5), { birthday: true }).says).toMatch(/^Happy birthday! a$/)
  expect(oakCall(['a'], always(0.5), { event: 'Halloween' }).says).toContain('Happy Halloween!')
})

test('a leader now and then speaks of your strongest mon against their type, and all wish you a happy birthday', () => {
  const words = (team, key = 'misty') => contactWords(key, inTurn(0, 0.1), false, { team })
  expect(words({ name: 'Pikachu', types: ['Electric'] })).toBe('Your Pikachu worries me: it hits my Water types hard. I had better train!')
  expect(words({ name: 'Charmander', types: ['Fire'] })).toBe('Your Charmander? My Water types would love a battle with it!')
  expect(words({ name: 'Rattata', types: ['Normal'] })).toBe('Your Rattata looks strong. Bring it to my gym sometime!')
  expect(contactWords('bill', always(0), false, { birthday: true, team: { name: 'Pikachu', types: ['Electric'] } })).toMatch(/^Happy birthday! Hiya!/)
})

test("the phone's ribbons come at 10, 50, and 100 calls talked", () => {
  const ribbon = (name) => RIBBONS.find((r) => r.name === name)
  expect([ribbon('Phone Pal').earned({ calls: 9 }), ribbon('Phone Pal').earned({ calls: 10 })]).toEqual([false, true])
  expect(ribbon('Chatterbox').earned({ calls: 50 })).toBe(true)
  expect(ribbon('Hotline').earned({ calls: 99 })).toBe(false)
})

test('every 30th call a wrong number reaches Team Rocket, saving no call', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { trainerLevel: 10, showAll: false, calls: { dialed: 29 } })
  const view = await mount($, 'pokemon', 'Pokémon')
  await view.press({ key: 'phone', in: 'phone' })
  await view.press({ key: 'call-oak', in: 'phone-contacts' })
  await clock.advance(2000)
  const talk = textOf(await view.drawn())
  expect(talk).toContain('📞 Jessie')
  expect(talk).toContain('Wrong number!')
  expect(saved.calls).toMatchObject({ dialed: 30, oak: null, count: 0 })
})

test('now and then Blue picks up at the lab and shouts for Oak, who then comes on', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { trainerLevel: 10, showAll: false, calls: { dialed: 4, back: NOON + HOUR } }, {}, { now: NOON })
  const view = await mount($, 'pokemon', 'Pokémon')
  await view.press({ key: 'phone', in: 'phone' })
  await view.press({ key: 'call-oak', in: 'phone-contacts' })
  await clock.advance(2000)
  expect(textOf(await view.drawn())).toContain('📞 Blue')
  expect(textOf(await view.drawn())).toContain('GRAMPS!')
  await clock.advance(3500)
  expect(textOf(await view.drawn())).toContain('📞 Professor Oak')
  expect(textOf(await view.drawn())).toContain('what is his name again? Ah, Blue!')
  expect(saved.calls).toMatchObject({ dialed: 5, oak: NOON, count: 1 })
})

test('you can send Mom the berry you have most of, once a day, and she thanks you on her next call', { timeoutMs: 60000 }, async ($, on) => {
  // Today's parcel given already, as it may be a berry too
  const { saved, clock } = await startedWith($, on, { trainerLevel: 10, showAll: false, bag: { 'Oran Berry': 3, 'Pecha Berry': 1 }, calls: { parcel: dayKey(0) } })
  const view = await mount($, 'pokemon', 'Pokémon')
  await view.press({ key: 'phone', in: 'phone' })
  await view.press({ key: 'call-mom', in: 'phone-contacts' })
  await clock.advance(2000)
  expect(JSON.stringify(await view.drawn())).toContain('call-berry')
  await view.press({ key: 'call-berry', in: 'call' })
  expect(saved.bag['Oran Berry']).toBe(2)
  expect(saved.calls.sent).toEqual({ day: dayKey(0), item: 'Oran Berry', thanked: false })
  expect(textOf(await view.drawn())).toContain('Oh, an Oran Berry for me? Thank you, sweetie!')
  expect(JSON.stringify(await view.drawn())).not.toContain('call-berry')
  await view.press({ key: 'call-hangup', in: 'call' })
  // Free again the same day: her thanks, and no second berry that day
  saved.calls = { ...saved.calls, mom: -7 * HOUR }
  await view.press({ key: 'phone', in: 'phone' })
  await view.press({ key: 'call-mom', in: 'phone-contacts' })
  await clock.advance(2000)
  expect(textOf(await view.drawn())).toContain('The Oran Berry you sent was delicious, thank you!')
  expect(JSON.stringify(await view.drawn())).not.toContain('call-berry')
  expect(saved.calls.sent.thanked).toBe(true)
  expect(saved.calls.count).toBe(2)
})

test('Cozy mode, which sets items aside, sends Mom no berry', { timeoutMs: 60000 }, async ($, on) => {
  const { clock } = await startedWith($, on, { trainerLevel: 10, showAll: false, mode: 'cozy', bag: { 'Oran Berry': 3 } })
  const view = await mount($, 'pokemon', 'Pokémon')
  await view.press({ key: 'phone', in: 'phone' })
  await view.press({ key: 'call-mom', in: 'phone-contacts' })
  await clock.advance(2000)
  expect(JSON.stringify(await view.drawn())).not.toContain('call-berry')
})

test('Oak forgets his grandson\'s name a moment, and Daisy fetches him on some calls, with a word for your mon', () => {
  expect(oakAfterBlue()).toContain('what is his name again? Ah, Blue!')
  expect([8, 18, 5, 0].map(daisyFirst)).toEqual([true, true, false, false])
  expect(daisySays('Pikachu', always(0))).toBe('Oak residence, Daisy speaking! Grandpa is in the lab, I will get him. And give Pikachu a good brush from me!')
  expect(daisySays(null, always(0))).not.toContain('brush')
  expect(oakAsleep()).toContain('There is a time and place for everything, but not now!')
})

test('Mom hears your mon on the line now and then, speaks of your rival beaten, and of the season in her small talk', () => {
  const call = (facts, random) => momCall({ ...DAY, ...facts }, random)
  // Drawn last: not small, the hello, the joke, then your mon on the line
  expect(call({ mon: 'Pikachu', monAbout: 'Pikachu' }, inTurn(0.5, 0.5, 0.5, BUDDY_ODDS - 0.01))).toContain('Pikachu calls out a hello in the background. Is that Pikachu?')
  expect(call({ mon: 'Pikachu', monAbout: 'Pikachu' }, inTurn(0.5, 0.5, 0.5, BUDDY_ODDS))).toContain('How is Pikachu doing?')
  // Fainted or at the Pokémon Center, it calls out to no one, and she asks after it
  expect(call({ mon: 'Pikachu', monAbout: null }, inTurn(0.5, 0.5, 0.5, 0))).toContain('How is Pikachu doing?')
  expect(call({}, inTurn(0.5, 0.5, 0.5, 0))).not.toContain('calls out')
  expect(call({ rivalBeaten: true }, always(0.5))).toContain('I heard you beat that boy from the Professor\'s house!')
  // Small talk: small, the hello, its line, then the season
  expect(call({ month: 0 }, inTurn(0.1, 0.5, 0.5, 0.1))).toContain('Wear a scarf')
  expect(call({ month: 6 }, inTurn(0.1, 0.5, 0.5, 0.1))).toContain('Drink plenty of water')
  expect(call({ month: 9 }, inTurn(0.1, 0.5, 0.5, 0.1))).toContain('Take a jacket')
  expect(call({ month: 3 }, inTurn(0.1, 0.5, 0.5, 0.1))).toContain('Spring is here!')
  expect(call({ month: 0 }, inTurn(0.1, 0.5, 0.5, 0.9))).not.toContain('scarf')
})

test('Nurse Joy is a contact once a mon of yours has been to a Pokémon Center', () => {
  expect(metContacts({ errands: {}, gyms: {}, beats: {}, joy: false })).not.toContain('joy')
  expect(metContacts({ errands: {}, gyms: {}, beats: {}, joy: true })).toEqual(['joy'])
  expect(contactWords('joy', always(0), true)).toBe('Pokémon Center, Nurse Joy speaking! Oh, it is you. Is your team well?')
})

test('a mon taken to a Pokémon Center meets you with Nurse Joy, a contact from then on', { timeoutMs: 60000 }, async ($, on) => {
  const { saved } = await startedWith($, on, { trainerLevel: 10, showAll: false, stats: { haunter: { ...STATS.haunter, hp: { value: 1, at: 0 } } } })
  expect(await run($, 'center')).toContain('Pokémon Center')
  expect(saved.calls.joy).toBe(true)
  expect(await run($, 'call')).toContain('joy (Nurse Joy)')
})

test('deep in the night Oak, woken, says only that it is no time to call, saving no call', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { trainerLevel: 10, showAll: false, calls: { dialed: 4 } }, {}, { now: new Date(1970, 0, 1, 2).getTime() })
  const view = await mount($, 'pokemon', 'Pokémon')
  await view.press({ key: 'phone', in: 'phone' })
  await view.press({ key: 'call-oak', in: 'phone-contacts' })
  await clock.advance(5500)
  const talk = textOf(await view.drawn())
  expect(talk).toContain('time and place for everything')
  expect(talk).not.toContain('Blue')
  expect(saved.calls).toMatchObject({ dialed: 5, oak: null, count: 0 })
})

test('now and then Daisy fetches Oak, but not in Cozy mode', { timeoutMs: 60000 }, async ($, on) => {
  const { clock } = await startedWith($, on, { trainerLevel: 10, showAll: false, calls: { dialed: 7, back: NOON + HOUR } }, {}, { now: NOON })
  const view = await mount($, 'pokemon', 'Pokémon')
  await view.press({ key: 'phone', in: 'phone' })
  await view.press({ key: 'call-oak', in: 'phone-contacts' })
  await clock.advance(2000)
  expect(textOf(await view.drawn())).toContain('📞 Daisy')
  expect(textOf(await view.drawn())).toContain('And give Haunter a good brush from me!')
  await clock.advance(3500)
  expect(textOf(await view.drawn())).toContain('📞 Professor Oak')
})

test('Cozy mode has no Daisy at the lab', { timeoutMs: 60000 }, async ($, on) => {
  const { clock } = await startedWith($, on, { trainerLevel: 10, showAll: false, mode: 'cozy', calls: { dialed: 7, back: NOON + HOUR } }, {}, { now: NOON })
  const view = await mount($, 'pokemon', 'Pokémon')
  await view.press({ key: 'phone', in: 'phone' })
  await view.press({ key: 'call-oak', in: 'phone-contacts' })
  await clock.advance(2000)
  expect(textOf(await view.drawn())).toContain('📞 Professor Oak')
})

test('Mom speaks of your rival beaten since her last call', { timeoutMs: 60000 }, async ($, on) => {
  const story = (won) => ({ beats: { rival1: { step: 1, won } }, loot: [] })
  const { saved } = await startedWith($, on, { trainerLevel: 10, showAll: false, story: story(NOON - 6 * HOUR), calls: { mom: NOON - 7 * HOUR } }, {}, { now: NOON })
  expect(await run($, 'call mom')).toContain('I heard you beat that boy')
  expect(saved.calls.mom).toBe(NOON)
})

test('Mom says nothing more of a rival beaten before her last call', { timeoutMs: 60000 }, async ($, on) => {
  await startedWith($, on, { trainerLevel: 10, showAll: false, story: { beats: { rival1: { step: 1, won: NOON - 8 * HOUR } }, loot: [] }, calls: { mom: NOON - 7 * HOUR } }, {}, { now: NOON })
  expect(await run($, 'call mom')).not.toContain('I heard you beat that boy')
})

test('just before 1:00 Oak is still up and picks up', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { trainerLevel: 10, showAll: false, calls: { back: Date.UTC(1970, 0, 3) } }, {}, { now: new Date(1970, 0, 2, 0, 30).getTime() })
  const view = await mount($, 'pokemon', 'Pokémon')
  await view.press({ key: 'phone', in: 'phone' })
  await view.press({ key: 'call-oak', in: 'phone-contacts' })
  await clock.advance(2000)
  expect(textOf(await view.drawn())).not.toContain('time and place for everything')
  expect(saved.calls.count).toBe(1)
})

test("the call's row is sized for the longer words, Oak's or those of who picks up first", () => {
  const before = { call: S.call, tick: S.tick }
  S.tick = 10
  const long = 'Oak residence, Daisy speaking! Grandpa is in the lab, I will get him. And give Haunter a good brush from me!'
  S.call = { who: 'oak', mimey: false, says: 'Oak speaking!', topics: [], dialUntil: 0, ring: null, until: null, relay: { who: 'daisy', says: long }, relayUntil: 100, berry: null }
  expect(callView().sized.says).toBe(long)
  S.call = { ...S.call, relay: { who: 'blue', says: 'GRAMPS!' } }
  expect(callView().sized.says).toBe('Oak speaking!')
  S.call = before.call
  S.tick = before.tick
})

test('Oak, asleep deep in the night, calls back only once it is over', { timeoutMs: 60000 }, async ($, on) => {
  const now = new Date(2026, 10, 26, 2, 30).getTime()
  const toasts = toastsOf(on)
  on('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = { mon: 'haunter', stats: structuredClone(STATS), trainerLevel: 10, showAll: false, calls: { back: now - 1 } }
  await terminalStart($, on, saved, now)
  await $.turn.complete(ANSWERED)
  expect(toasts.some((t) => t.includes('Sorry I missed you'))).toBe(false)
  expect(saved.calls.back).toBe(now - 1)
})

test('Daisy has no word for a mon fainted or at the Pokémon Center', { timeoutMs: 60000 }, async ($, on) => {
  const { clock } = await startedWith($, on, { trainerLevel: 10, showAll: false, stats: { haunter: { ...STATS.haunter, fainted: true } }, calls: { dialed: 7, back: NOON + HOUR } }, {}, { now: NOON })
  const view = await mount($, 'pokemon', 'Pokémon')
  await view.press({ key: 'phone', in: 'phone' })
  await view.press({ key: 'call-oak', in: 'phone-contacts' })
  await clock.advance(2000)
  expect(textOf(await view.drawn())).toContain('📞 Daisy')
  expect(textOf(await view.drawn())).not.toContain('brush')
})

test("Oak's wait never ends in his sleep: a time he'd be free deep in the night reads as the morning", () => {
  const at = (day: number, hour: number) => new Date(2026, 10, day, hour).getTime()
  expect(busyLine('oak', 6 * HOUR, at(26, 20))).toBe('🕒 Try Professor Oak tomorrow morning')
  expect(oakTooSoon(5 * HOUR, at(26, 21))).toContain('Call me tomorrow morning.')
  expect(busyLine('oak', 6 * HOUR, at(26, 18))).toBe('🕒 Try Professor Oak late at night')
  expect(busyLine('mom', 6 * HOUR, at(26, 20))).toBe('🕒 Try Mom late at night')
})

test('Mom has a word for a Ranch of one mon, and the grandson joke comes once a call', () => {
  expect(momCall({ ...DAY, ranch: 1 }, inTurn(0.1, 0.5, 0.5, 0.1, 0.5))).toContain('How is your Ranch? A mon there now')
  for (let r = 0; r < 1; r += 0.05) expect(oakCall(['a'], inTurn(0, r), { blue: true }).says).not.toContain('what was his name')
  expect([0, 0.2, 0.4, 0.6, 0.8, 0.95].some((r) => oakCall(['a'], inTurn(0, r)).says.includes('what was his name'))).toBe(true)
})

test("each of those met comes up in the day's few about as often as the others", () => {
  const all = Object.keys(CONTACTS)
  const times = Object.fromEntries(all.map((key) => [key, 0]))
  for (let d = 0; d < 120; d++) for (const key of dayPool(all, new Date(2026, 10, 1 + d, 12).toISOString().slice(0, 10))) times[key] += 1
  const expected = (120 * POOL_SIZE) / all.length
  for (const key of all) expect(times[key]).toBeGreaterThan(expected / 2)
  for (const key of all) expect(times[key]).toBeLessThan(expected * 2)
})

test("the call's row is sized for Oak's longest topic to come, and for Mom's thanks while the berry is offered", () => {
  const before = { call: S.call, tick: S.tick }
  S.tick = 100
  const call = { who: 'oak', mimey: false, says: 'Oak speaking!', topics: ['A much longer topic to come, longer than the words now.'], dialUntil: 0, ring: null, until: null, relay: null, relayUntil: 0, berry: null }
  S.call = call
  expect(callView().sized.says).toBe(call.topics[0])
  S.call = { ...call, who: 'mom', topics: [], says: 'Hello, sweetie!', berry: 'Oran Berry' }
  expect(callView().sized.says).toBe('Hello, sweetie! Oh, an Oran Berry for me? Thank you, sweetie!')
  S.call = before.call
  S.tick = before.tick
})

test('in the terminal a wrong number names who picked up', { timeoutMs: 60000 }, async ($, on) => {
  await startedWith($, on, { trainerLevel: 10, showAll: false, calls: { dialed: 29 } }, {}, { now: NOON })
  expect(await run($, 'call oak')).toMatch(/^📞 Jessie: Team Rocket's hideout/)
})

test('in the terminal Blue picking up first comes before Oak', { timeoutMs: 60000 }, async ($, on) => {
  await startedWith($, on, { trainerLevel: 10, showAll: false, calls: { dialed: 4, back: NOON + HOUR } }, {}, { now: NOON })
  expect(await run($, 'call oak')).toMatch(/^📞 Blue: .*GRAMPS!.*\n📞 Professor Oak: Sorry about that, my grandson/)
})

test('while it rings the call shows who you dialed, whoever picks up', { timeoutMs: 60000 }, async ($, on) => {
  const { clock } = await startedWith($, on, { trainerLevel: 10, showAll: false, calls: { dialed: 29 } }, {}, { now: NOON })
  const view = await mount($, 'pokemon', 'Pokémon')
  await view.press({ key: 'phone', in: 'phone' })
  await view.press({ key: 'call-oak', in: 'phone-contacts' })
  const ringing = textOf(await view.drawn())
  expect(ringing).toContain('📞 Professor Oak')
  expect(ringing).not.toContain('Jessie')
  await clock.advance(2000)
  expect(textOf(await view.drawn())).toContain('📞 Jessie')
})

test("a call from the terminal with the pane out of sight is let go, so the rings aren't held up", { timeoutMs: 60000 }, async ($, on) => {
  const { toasts } = await startedWith($, on, { trainerLevel: 10, showAll: false, calls: { back: NOON - 1 } }, {}, { now: NOON + 1 })
  expect(await run($, 'call mom')).toMatch(/^📞 Mom: /)
  await $.turn.complete(ANSWERED)
  expect(toasts.some((t) => t.startsWith('📞 Professor Oak: Sorry I missed you'))).toBe(true)
})

test('a 29 February birthday is 1 March in other years, for Mom and the Ranch alike', () => {
  expect(isBirthdayOn([2, 29], new Date(2028, 1, 29, 12).getTime())).toBe(true)
  expect(isBirthdayOn([2, 29], new Date(2027, 2, 1, 12).getTime())).toBe(true)
  expect(isBirthdayOn([2, 29], new Date(2027, 1, 28, 12).getTime())).toBe(false)
  expect(isBirthdayOn(null, new Date(2027, 2, 1, 12).getTime())).toBe(false)
})

test('Mom remembers a late night past midnight the same morning, or the night before, and not one weeks old', () => {
  const morning = new Date(2026, 10, 27, 9).getTime()
  expect(wasLate('2026-11-27', morning)).toBe(true)
  expect(wasLate('2026-11-26', morning)).toBe(true)
  expect(wasLate('2026-11-01', morning)).toBe(false)
  expect(wasLate(null, morning)).toBe(false)
  // The night after the clocks go forward, yesterday is still the day before
  expect(wasLate('2026-03-29', new Date(2026, 2, 30, 0, 30).getTime())).toBe(true)
})

test("Mom's parcel isn't offered straight back to her", { timeoutMs: 60000 }, async ($, on) => {
  const { clock } = await startedWith($, on, { trainerLevel: 10, showAll: false, bag: {} }, {}, { now: NOON })
  const view = await mount($, 'pokemon', 'Pokémon')
  await view.press({ key: 'phone', in: 'phone' })
  await view.press({ key: 'call-mom', in: 'phone-contacts' })
  await clock.advance(2000)
  expect(JSON.stringify(await view.drawn())).not.toContain('call-berry')
})

test('Blue stands by 🆚 among the contacts', { timeoutMs: 60000 }, async ($, on) => {
  await startedWith($, on, { trainerLevel: 10, showAll: false, story: { beats: { rival1: { step: 1, won: 1 } }, loot: [] } }, {}, { now: NOON })
  expect(await run($, 'call')).toContain('blue')
  const view = await mount($, 'pokemon', 'Pokémon')
  await view.press({ key: 'phone', in: 'phone' })
  expect(JSON.stringify(await view.drawn())).toContain('🆚 Blue')
})

test("Cozy mode's help promises only what its phone has", { timeoutMs: 60000 }, async ($, on) => {
  await startedWith($, on, { trainerLevel: 10, showAll: false, mode: 'cozy' })
  const help = await run($, 'help all')
  expect(help).toContain('Call Professor Oak (oak) for a tip, or Mom (mom) for a chat; alone, who you can call')
  expect(help).not.toContain('parcel')
  expect(help).not.toContain("the day's other contacts")
})

test('a Cozy level from before the phone is kept as told when the next one comes, so it gets no second Journal line', { timeoutMs: 60000 }, async ($, on) => {
  const { saved } = await startedWith($, on, { trainerLevel: 2, turnsTotal: 70, showAll: false, mode: 'cozy', cozyLevels: [2], phoneTold: true })
  expect(saved.cozyTold ?? null).toBeNull()
  await $.turn.complete(ANSWERED)
  expect(saved.cozyLevels).toEqual([2, 3])
  expect(saved.cozyTold).toEqual([2, 3])
})

test('/pokemon stats and pet cope with a count saved as garbage', { timeoutMs: 60000 }, async ($, on) => {
  const { saved } = await startedWith($, on, { pets: 'abc', feeds: 'x' })
  expect(await run($, 'stats')).not.toContain('NaN')
  await run($, 'pet')
  expect(saved.pets).toBe(1)
})
