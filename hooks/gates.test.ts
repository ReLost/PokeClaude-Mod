import { test, expect } from '../tests/kit.ts'
import { run, startedWith, working } from '../tests/helpers.ts'
import { ERRANDS, errandToMeet } from './errands.js'
import { gateOpen, rushPlaces, storyPlaces } from './gates.js'
import { GYMS, TM_ITEMS, tmTeaches } from './gyms.js'
import { dayKey } from './journal.js'
import { KEY_ITEMS, keyItemsComing } from './keyitems.js'
import { xpAt } from './levels.js'
import { gymWhen } from './play/gyms.js'
import { ROUTES } from './routes.js'
import { S } from './state.js'
import { beatOpen, storyBeats } from './story.js'

// The leaders asking for more than a mon strong enough: the way the story opens, or a key item
const HOUR = 60 * 60 * 1000
const gym = (key: string) => GYMS.find((g) => g.key === key)
const won = (...keys: string[]) => ({ beats: Object.fromEntries(keys.map((key) => [key, { step: 1, won: 1 }])), jjAt: null, loot: [] })
const indexOf = (name: string) => ROUTES.findIndex((p) => p.name === name)
const keep = () => ({ gyms: S.gyms, story: S.story, stats: S.stats, errands: S.errands, gateWait: S.gateWait, caughtCount: S.caughtCount, route: S.route, cozy: S.cozy, flashGift: S.flashGift })

test("each leader but Brock and Giovanni waits on the story or a key item, said with the level they wait for", () => {
  const was = keep()
  try {
    Object.assign(S, { gyms: { brock: {} }, story: won(), stats: { pikachu: { xp: xpAt(30), caught: true } }, errands: {}, caughtCount: 3, cozy: false })
    expect(gateOpen(gym('brock'))).toBe(true)
    expect(gateOpen(gym('misty'))).toBe(false)
    expect(gymWhen(gym('misty'))).toBe('🔒 The clink of pickaxes echoes out of Mt. Moon. Someone digs there night and day, and nobody gets through to Cerulean while they do.')
    S.story = won('rocket1')
    expect(gymWhen(gym('misty'))).toBe('Open now: /pokemon gym, or Challenge.')
    // Strong enough, Lt. Surge waits on HM Cut alone; a level still to come says the gate too
    expect(gymWhen(gym('surge'))).toBe('🔒 A small, stubborn tree grows right in front of the gym\'s door. No hand will move it; something sharper might…')
    S.stats = { pikachu: { xp: xpAt(10), caught: true } }
    expect(gymWhen(gym('surge'))).toBe('Opens once one of your mons reaches Lv. 24. 🔒 A small, stubborn tree grows right in front of the gym\'s door. No hand will move it; something sharper might…')
    // HM Cut from the S.S. Anne, Flash at 10 kinds caught, the Poké Flute with the Tower, Silph Co., the Secret Key
    S.story = won('rocket1', 'rival3')
    expect(gateOpen(gym('surge'))).toBe(true)
    expect(gateOpen(gym('erika'))).toBe(false)
    S.caughtCount = 10
    expect(gateOpen(gym('erika'))).toBe(true)
    expect(gateOpen(gym('koga'))).toBe(false)
    S.story = won('rocket1', 'rival3', 'tower', 'silph')
    expect([gateOpen(gym('koga')), gateOpen(gym('sabrina')), gateOpen(gym('blaine'))]).toEqual([true, true, false])
    S.errands = { secretKey: { met: 1, done: 0, given: 2 } }
    expect(gateOpen(gym('blaine'))).toBe(true)
    expect(gateOpen(gym('giovanni'))).toBe(true)
  } finally {
    Object.assign(S, was)
  }
})

test("Bill's ticket lets your rival's S.S. Anne stop come, a rival met there before any ticket having had one", () => {
  const was = keep()
  try {
    Object.assign(S, { gyms: { brock: {}, misty: {} }, errands: {}, cozy: false, story: won() })
    const ticketComing = () => keyItemsComing().some((line) => line.startsWith('S.S. Ticket'))
    expect(ticketComing()).toBe(true)
    const anne = storyBeats('bulbasaur').find((beat) => beat.key === 'rival3')
    expect(beatOpen(won('rival1', 'rival2'), anne, 2)).toBe(false)
    expect(KEY_ITEMS.ticket.earned()).toBe(false)
    S.errands = { bill: { met: 1, done: 0, given: 2 } }
    expect(KEY_ITEMS.ticket.earned()).toBe(true)
    expect(beatOpen(won('rival1', 'rival2'), anne, 2)).toBe(true)
    // Won before there were tickets: the captain's HM Cut is yours, no ticket nor Bill needed any more
    S.errands = {}
    S.story = won('rival2', 'rival3')
    expect([KEY_ITEMS.ticket.earned(), KEY_ITEMS.cut.earned()]).toEqual([false, true])
    // A ticket no longer needed is no longer to come
    expect(ticketComing()).toBe(false)
    expect(errandToMeet({ giftCharmander: { met: 1, done: 0, given: 1 } }, 'Route 24', () => true, {})).toBe('tradeJynx')
  } finally {
    Object.assign(S, was)
  }
})

test('Bill waits past Nugget Bridge after your rival, the scientist in Cinnabar Mansion after Sabrina, Mr. Psychic once Silph Co. is freed with TM29', () => {
  const was = keep()
  try {
    const open = () => true
    const given = { met: 1, done: 0, given: 1 }
    Object.assign(S, { gyms: {}, story: won() })
    const route24 = { giftCharmander: given }
    expect(errandToMeet(route24, 'Route 24', open, {})).toBe('tradeJynx')
    S.story = won('rival2')
    expect(errandToMeet(route24, 'Route 24', open, {})).toBe('bill')
    const mansion = Object.fromEntries(Object.keys(ERRANDS).filter((k) => ERRANDS[k].at === 'Cinnabar Mansion' && k !== 'secretKey').map((k) => [k, given]))
    expect(errandToMeet(mansion, 'Cinnabar Mansion', open, {})).toBe(null)
    S.gyms = { sabrina: {} }
    expect(errandToMeet(mansion, 'Cinnabar Mansion', open, {})).toBe('secretKey')
    // Past Blaine, nobody brings a key no door needs
    S.gyms = { sabrina: {}, blaine: {} }
    expect(errandToMeet(mansion, 'Cinnabar Mansion', open, {})).toBe(null)
    expect(errandToMeet({ dojo: given }, 'Route 5', open, {})).toBe(null)
    S.story = won('silph')
    expect(errandToMeet({ dojo: given }, 'Route 5', open, {})).toBe('psychic')
    expect(TM_ITEMS).toContain('TM29 Psychic')
    expect(tmTeaches('TM29 Psychic')).toBe('Psychic')
  } finally {
    Object.assign(S, was)
  }
})

test("a gate waited on seven days of work brings its places' story and people to you, and Professor Oak his own HM Flash", () => {
  const was = keep()
  try {
    Object.assign(S, { gyms: { brock: {} }, story: won(), route: null, cozy: false, caughtCount: 3, gateWait: { gym: 'misty', days: 6 } })
    expect(rushPlaces()).toEqual([])
    S.gateWait = { gym: 'misty', days: 7 }
    expect(rushPlaces()).toEqual(['Mt. Moon'])
    expect(storyPlaces()).toContain('Mt. Moon')
    // Open, or the leader beaten, it brings nothing more
    S.story = won('rocket1')
    expect(rushPlaces()).toEqual([])
    Object.assign(S, { gyms: { brock: {}, misty: {}, surge: {} }, gateWait: { gym: 'erika', days: 7 }, flashGift: false })
    expect(KEY_ITEMS.flash.earned()).toBe(true)
    // Erika beaten, her wait gone, Oak's HM Flash stays yours as saved
    Object.assign(S, { gyms: { brock: {}, misty: {}, surge: {}, erika: {} }, gateWait: null })
    expect(KEY_ITEMS.flash.earned()).toBe(false)
    S.flashGift = true
    expect(KEY_ITEMS.flash.earned()).toBe(true)
  } finally {
    Object.assign(S, was)
  }
})

test("each new day of the journey counts the next leader's wait while your best mon is strong enough, and the seventh has Oak say what comes to you", async ($, hooks) => {
  hooks('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = {
    gyms: { brock: { at: 1 } }, gateWait: { gym: 'misty', days: 6 },
    stats: { pikachu: { xp: xpAt(30), caught: true } }, mon: 'pikachu',
    route: { index: indexOf('Route 2'), day: dayKey(HOUR - 24 * HOUR) },
  }
  await working($, hooks, saved)
  await $.turn.complete({ turnId: 't', answer: 'ok', durationMs: 1000, isAborted: false, reason: 'answer' })
  expect(saved.gateWait).toMatchObject({ gym: 'misty', days: 7 })
  expect(saved.loreTold).toContain('gate-rush:misty')
  // The same day, another turn counts nothing more
  await $.turn.complete({ turnId: 't2', answer: 'ok', durationMs: 1000, isAborted: false, reason: 'answer' })
  expect(saved.gateWait.days).toBe(7)
  expect(saved.flashGift).toBeUndefined()
})

test("Erika's gate waited on a week of work saves Professor Oak's HM Flash for good", async ($, hooks) => {
  hooks('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = {
    gyms: { brock: { at: 1 }, misty: { at: 1 }, surge: { at: 1 } }, gateWait: { gym: 'erika', days: 6 },
    stats: { pikachu: { xp: xpAt(40), caught: true } }, mon: 'pikachu',
    route: { index: indexOf('Route 2'), day: dayKey(HOUR - 24 * HOUR) },
  }
  await working($, hooks, saved)
  await $.turn.complete({ turnId: 't', answer: 'ok', durationMs: 1000, isAborted: false, reason: 'answer' })
  expect(saved.gateWait).toMatchObject({ gym: 'erika', days: 7 })
  expect(saved.flashGift).toBe(true)
})

test("/pokemon gym says what a strong enough leader still waits for, and Professor Oak tells it once", { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { gyms: { brock: { at: 1 } }, stats: { pikachu: { xp: xpAt(30), caught: true } }, mon: 'pikachu' }
  const { clock } = await startedWith($, on, saved, HOUR)
  expect(await run($, 'gym')).toBe('🔒 The clink of pickaxes echoes out of Mt. Moon. Someone digs there night and day, and nobody gets through to Cerulean while they do. Professor Oak may know more.')
  await clock.advance(31000)
  expect(saved.loreTold).toContain('gate:misty')
  expect(saved.gymOpenTold).toBeUndefined()
})

test('Bill, met past Nugget Bridge once your rival is beaten there, hands over the S.S. Ticket, told as a key item', { timeoutMs: 60000 }, async ($, hooks) => {
  hooks('turn.complete', () => ({ text: '' }))
  const given = { met: 1, done: 0, given: 1 }
  const saved: Record<string, any> = {
    story: won('rival1', 'rival2'), errands: { giftCharmander: given },
    route: { index: indexOf('Route 24'), day: dayKey(HOUR) },
  }
  const { toasts } = await working($, hooks, saved)
  await $.turn.complete({ turnId: 't', answer: 'ok', durationMs: 1000, isAborted: false, reason: 'answer' })
  expect(typeof saved.errands.bill?.given).toBe('number')
  expect(saved.keysTold).toContain('S.S. Ticket')
  expect(toasts.some((t) => t.startsWith('💬 Bill at'))).toBe(true)
})

test('with HM Cut, once a day of work at a place with grass, your mon cuts a bush and finds an item behind it', { timeoutMs: 60000 }, async ($, hooks) => {
  hooks('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = { story: won('rival3'), route: { index: indexOf('Route 2'), day: dayKey(HOUR) }, bag: {} }
  await working($, hooks, saved)
  const answer = () => $.turn.complete({ turnId: 't', answer: 'ok', durationMs: 1000, isAborted: false, reason: 'answer' })
  const held = () => Object.values(saved.bag as Record<string, number>).reduce((n, c) => n + c, 0)
  // A turn claims the day, and the next finds it while the claim still stands
  await answer()
  expect(saved.cutDay?.day).toBe(dayKey(HOUR))
  expect(held()).toBe(0)
  await answer()
  const found = held()
  expect(found).toBe(1)
  expect(saved.loreTold).toContain('cut')
  await answer()
  expect(held()).toBe(found)
})

test('a day of Cut another session claimed last finds nothing here', { timeoutMs: 60000 }, async ($, hooks) => {
  hooks('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = { story: won('rival3'), route: { index: indexOf('Route 2'), day: dayKey(HOUR) }, bag: {} }
  await working($, hooks, saved)
  const answer = () => $.turn.complete({ turnId: 't', answer: 'ok', durationMs: 1000, isAborted: false, reason: 'answer' })
  await answer()
  // Another session's claim landed over this one's as both ended their turns
  saved.cutDay = { day: dayKey(HOUR), by: 'other' }
  await answer()
  await answer()
  expect(Object.values(saved.bag as Record<string, number>).reduce((n, c) => n + c, 0)).toBe(0)
})
