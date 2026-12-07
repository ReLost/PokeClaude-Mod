import { test, expect } from '../tests/kit.ts'
import { ANSWERED, nodesOf, PANE, run, startedWith, toastsOf } from '../tests/helpers.ts'
import { mount, startedWith as desktopStart } from '../tests/desktop.ts'
import { aimOf, capsuleOf, catchesOn, isCapsuleDay, memoryDue, monthAfter, sentenceDue, withDay, withPhrase, withSentence } from './capsule.js'
import { backOffered, celebiOf, echoNow, ECHO_EVERY_MS, firstPartner, firstWeekCaught, firstWeekEchoes, holdsGsBall, kurtCallDue, KURT_DAYS, sepia, withKurtCall } from './celebi.js'
import { baseOf } from './egg.js'
import { xpAt } from './levels.js'
import { memoryRowRows } from './play/memoryrow.js'
import { kurtRang } from './play/celebi.js'
import { isFishing } from './fishing.js'
import { ROUTES } from './routes.js'
import { S } from './state.js'
import { dayKey } from './dates.js'

// Celebi, the GS Ball, the days in the past, and the time capsule they come from

const DAY = 24 * 60 * 60 * 1000
const HOUR_MS = 60 * 60 * 1000
const FULL = { value: 100, at: 0 }
// A Thursday, as Lapras's Friday opens no day in the past
const NOW = new Date(2026, 10, 12, 12).getTime()
const START = NOW - 60 * DAY
const stats = () => ({ haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true, met: START } })
const dex = () => ({ haunter: { seen: START, caught: START }, rattata: { seen: START + 2 * HOUR_MS }, pidgey: { seen: START + 2 * DAY }, onix: { seen: START + 9 * DAY } })
// A day's quests none of which waits on a wild mon
const calm = (at: number) => ({ day: dayKey(at), list: [{ kind: 'turns', goal: 15, done: 0 }, { kind: 'pets', goal: 3, done: 0 }, { kind: 'feeds', goal: 5, done: 0 }] })
// The scene's Svg markup as drawn now
const sceneSvg = async (view) => (nodesOf(await view.drawn()).find((n) => n.type === 'Svg' && (n.props ?? n).alt === 'Haunter').props ?? {}).source as string
// Whether every color of a picture is an old photograph's brown, red over green over blue
const allSepia = (svg: string) =>
  [...svg.matchAll(/fill="#([0-9a-f]{6})"/g)].every(([, hex]) => {
    const [r, g, b] = [0, 2, 4].map((i) => Number.parseInt(hex.slice(i, i + 2), 16))
    return r >= g && g >= b
  })

test('the time capsule aims at a weekday of each month and keeps the first day worked from it, the same in every session', () => {
  for (const month of ['2026-11', '2026-12', '2027-02']) {
    const aim = aimOf(month)
    expect(aim.startsWith(month)).toBe(true)
    expect([0, 6]).not.toContain(new Date(aim + 'T12:00').getDay())
    expect(aimOf(month)).toBe(aim)
  }
  const empty = capsuleOf(null)
  const aim = aimOf('2026-11')
  expect(isCapsuleDay(empty, '2026-11-01')).toBe(false)
  expect(isCapsuleDay(empty, aim)).toBe(true)
  const kept = withDay(empty, '2026-11-20', { mon: 'haunter' })
  expect(isCapsuleDay(kept, '2026-11-20')).toBe(true)
  expect(isCapsuleDay(kept, '2026-11-24')).toBe(false)
})

test('a day kept comes back a month after it, the latest first and one a month', () => {
  expect([monthAfter('2026-11-22'), monthAfter('2027-01-31')]).toEqual(['2026-12-22', '2027-02-28'])
  const capsule = withDay(withDay(capsuleOf(null), '2026-10-14', {}), '2026-11-22', {})
  expect(memoryDue(capsule, [], '2026-11-13')).toBe(null)
  expect(memoryDue(capsule, [], '2026-11-14')).toBe('2026-10-14')
  expect(memoryDue(capsule, [{ on: '2026-11-14', day: '2026-10-14' }], '2026-11-30')).toBe(null)
  expect(memoryDue(capsule, [{ on: '2026-11-14', day: '2026-10-14' }], '2026-12-22')).toBe('2026-11-22')
  // Days kept before Celebi joined wait behind the latest, so each comes back a month on
  expect(memoryDue(capsule, [], '2026-12-22')).toBe('2026-11-22')
  expect(memoryDue(capsule, [{ on: '2026-12-22', day: '2026-11-22' }], '2027-01-05')).toBe('2026-10-14')
})

test("a day in the past offers to go back once it has run its time, or at once on a later day", () => {
  const month = { on: dayKey(NOW), day: '2026-10-12', at: NOW }
  expect(backOffered(month, NOW + HOUR_MS)).toBe(false)
  expect(backOffered(month, NOW + 4 * HOUR_MS)).toBe(true)
  const late = { on: dayKey(NOW), day: 'first', at: new Date(2026, 10, 12, 17).getTime() }
  expect(backOffered(late, new Date(2026, 10, 12, 23).getTime())).toBe(false)
  expect(backOffered(late, new Date(2026, 10, 13, 9).getTime())).toBe(true)
})

test("a session's phrase is kept clean, and the day's sentence lets the phrases go", () => {
  const record = withPhrase(withPhrase({}, 'a', ' "PokéClaude Mod: Celebi." '), 'b', '   ')
  expect(record.phrases).toEqual({ a: 'PokéClaude Mod: Celebi' })
  expect(sentenceDue(record, '2026-11-20', '2026-11-20')).toBe(false)
  expect(sentenceDue(record, '2026-11-20', '2026-11-21')).toBe(true)
  expect(sentenceDue(record, '2026-11-20', '2026-12-01')).toBe(false)
  // Counted in days, the clocks changed between or not
  expect([sentenceDue(record, '2026-10-20', '2026-10-27'), sentenceDue(record, '2026-10-20', '2026-10-28')]).toEqual([true, false])
  expect([sentenceDue(record, '2027-03-25', '2027-04-01'), sentenceDue(record, '2027-03-25', '2027-04-02')]).toEqual([true, false])
  expect(withSentence(record, ' „dopieszczałem Celebi” ')).toEqual({ sentence: 'dopieszczałem Celebi' })
  const caught = catchesOn({ ponyta: { caught: new Date(2026, 10, 22, 19).getTime() }, magmar: { caught: 0, lastCaught: new Date(2026, 10, 22, 18).getTime() }, onix: { caught: 0 } }, '2026-11-22')
  expect(caught.map((c) => c.mon)).toEqual(['magmar', 'ponyta'])
})

test('Kurt calls once you are Champion, keeps the GS Ball for his study, and gives it back for the shrine', () => {
  let celebi = celebiOf(null)
  expect(kurtCallDue(celebi, false, NOW)).toBe(false)
  expect(kurtCallDue(celebi, true, NOW)).toBe(true)
  celebi = withKurtCall(celebi, NOW)
  expect(holdsGsBall(celebi)).toBe(false)
  expect(kurtCallDue(celebi, true, NOW + DAY)).toBe(false)
  expect(kurtCallDue(celebi, true, NOW + KURT_DAYS * DAY)).toBe(true)
  celebi = withKurtCall(celebi, NOW + KURT_DAYS * DAY)
  expect(holdsGsBall(celebi)).toBe(true)
  expect(kurtCallDue(celebi, true, NOW + 9 * DAY)).toBe(false)
})

test('your first week: the first partner in its first form, and its mons echoing by in turn', () => {
  expect([baseOf('gengar'), baseOf('raichu'), baseOf('onix')]).toEqual(['gastly', 'pikachu', 'onix'])
  expect(firstPartner({ onix: { met: 5 }, gengar: { met: 1 }, pidgey: {} })).toBe('gengar')
  expect(firstWeekCaught({ ...dex(), onix: { seen: START + 9 * DAY, caught: START + 9 * DAY } }, START)).toBe(1)
  const echoes = firstWeekEchoes(dex(), START)
  expect(echoes.map((e) => e.mon)).toEqual(['haunter', 'rattata', 'pidgey'])
  const memory = { on: '2026-11-13', day: 'first', at: NOW }
  expect(echoNow(echoes, memory, NOW)?.mon).toBe('haunter')
  expect(echoNow(echoes, memory, NOW + ECHO_EVERY_MS)?.mon).toBe('rattata')
  expect(echoNow(echoes, memory, NOW + ECHO_EVERY_MS - 1000)).toBe(null)
  expect([sepia(0xffffff), sepia(0x000000)]).toEqual([0xf4e4c4, 0x2c2016])
})

test('the day after Celebi comes out of the GS Ball, your first week opens in sepia, and going back with it in the evening, it joins you', { timeoutMs: 60000 }, async ($, on) => {
  const toasts = toastsOf(on)
  on('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = { mon: 'haunter', showAll: true, stats: stats(), dex: dex(), journeyStart: START, quests: calm(NOW), celebi: { kurtAt: NOW - 9 * DAY, ballAt: NOW - 5 * DAY, metAt: NOW - DAY } }
  const { clock } = await startedWith($, on, saved, NOW)
  await $.turn.complete(ANSWERED)
  await clock.advance(2000)
  expect(saved.celebi.memory).toMatchObject({ on: dayKey(NOW), day: 'first' })
  expect(saved.celebi.visits).toEqual([{ on: dayKey(NOW), day: 'first' }])
  expect(toasts.some((line) => line.includes('Celebi takes you back to'))).toBe(true)
  const view = await $.ui.mount({ ...PANE, requestId: 'pokemon', surface: 'desktop' })
  await clock.advance(200)
  const drawn = JSON.stringify(await view.drawn())
  expect(drawn).toContain('A day in the past')
  expect(drawn).toContain('my first week with Claude, and with you, Gastly')
  expect(drawn).not.toContain('memory-back')
  expect(allSepia(await sceneSvg(view))).toBe(true)
  // No wild mon comes while it shows
  expect(await run($, 'back')).toBe('Celebi wants to show you a little more of this day first.')
  // Its day all but over, Celebi offers to go back
  saved.celebi = { ...saved.celebi, memory: { ...saved.celebi.memory, at: NOW - 9 * HOUR_MS } }
  await $.turn.complete(ANSWERED)
  await clock.advance(2000)
  expect(JSON.stringify(await view.drawn())).toContain('memory-back')
  expect(toasts.some((line) => line.includes('it wants to take you back to today'))).toBe(true)
  await run($, 'back')
  await clock.advance(1000)
  expect(saved.celebi.memory).toBe(null)
  expect(Number.isFinite(saved.celebi.joinedAt)).toBe(true)
  expect(saved.stats.celebi).toBeDefined()
  expect(saved.celebiGiven).toMatchObject({ value: true })
  expect(JSON.stringify(await view.drawn())).not.toContain('A day in the past')
  expect(allSepia(await sceneSvg(view))).toBe(false)
})

test('Celebi that failed to reach the box waits in the day in the past, to be gone back with again', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const memory = { on: dayKey(NOW), day: 'first', at: NOW - 9 * HOUR_MS }
  let failing = true
  // The Pokédex written with Celebi in it fails while failing holds, as a full disk would
  const saved: Record<string, any> = new Proxy({ mon: 'haunter', showAll: true, stats: stats(), dex: dex(), journeyStart: START, quests: calm(NOW), celebi: { kurtAt: NOW - 9 * DAY, ballAt: NOW - 5 * DAY, metAt: NOW - DAY, memory, visits: [memory] } }, {
    set(store, key, value) {
      if (failing && key === 'dex' && value?.celebi) throw new Error('disk full')
      store[key] = value
      return true
    },
  })
  const { clock } = await startedWith($, on, saved, NOW)
  await run($, 'back')
  await clock.advance(1000)
  expect(saved.celebi.memory).toEqual(memory)
  expect(saved.celebi.joinedAt ?? null).toBe(null)
  expect(saved.celebiGiven).toBeUndefined()
  failing = false
  await run($, 'back')
  await clock.advance(1000)
  expect(saved.celebi.memory).toBe(null)
  expect(saved.stats.celebi).toBeDefined()
})

test('once Celebi joined, the day the capsule kept comes back a month on', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const kept = { place: { name: 'Route 1', icon: '🌿' }, mon: 'pidgey', level: 12, catches: [{ mon: 'rattata', at: NOW - 30 * DAY }], sentence: 'I was polishing the Ranch', dexCaught: 3 }
  const at = new Date(2026, 10, 14, 12).getTime()
  const saved: Record<string, any> = { mon: 'haunter', showAll: true, stats: stats(), dex: dex(), journeyStart: START, quests: calm(at), capsule: { days: { '2026-10-14': kept } }, celebi: { kurtAt: 1, ballAt: 2, metAt: 3, joinedAt: 4, visits: [{ on: '2026-10-01', day: 'first' }] } }
  const { clock } = await startedWith($, on, saved, at)
  await $.turn.complete(ANSWERED)
  await clock.advance(2000)
  expect(saved.celebi.memory).toMatchObject({ day: '2026-10-14' })
  const view = await $.ui.mount({ ...PANE, requestId: 'pokemon', surface: 'desktop' })
  await clock.advance(200)
  const drawn = JSON.stringify(await view.drawn())
  expect(drawn).toContain('I remember that day... I was polishing the Ranch')
  expect(drawn).toContain('Route 1')
})

test('a day in the past left open past its day stays, Celebi offering at once and telling it once, till its button takes you back', { timeoutMs: 60000 }, async ($, on) => {
  const toasts = toastsOf(on)
  on('turn.complete', () => ({ text: '' }))
  const yesterday = { on: dayKey(NOW - DAY), day: '2026-10-12', at: NOW - 2 * HOUR_MS }
  const saved: Record<string, any> = { mon: 'haunter', showAll: true, stats: stats(), journeyStart: START, celebi: { kurtAt: 1, ballAt: 2, metAt: 3, joinedAt: 4, memory: yesterday, visits: [{ on: yesterday.on, day: yesterday.day }] } }
  const { clock } = await startedWith($, on, saved, NOW)
  const view = await $.ui.mount({ ...PANE, requestId: 'pokemon', surface: 'desktop' })
  for (let i = 0; i < 2; i++) {
    await $.turn.complete(ANSWERED)
    await clock.advance(2000)
  }
  expect(saved.celebi.memory).toEqual(yesterday)
  expect(toasts.filter((line) => line.includes('it wants to take you back to today'))).toHaveLength(1)
  expect(JSON.stringify(await view.drawn())).toContain('memory-back')
  await view.press({ key: 'memory-back', in: 'memory' })
  await clock.advance(1000)
  expect(saved.celebi.memory).toBe(null)
  // Celebi given only after your first week
  expect(saved.stats.celebi).toBeUndefined()
  expect(toasts.some((line) => line.includes('you are back in today'))).toBe(true)
})

test('a day in the past ended in another session ends here within seconds, its sepia gone', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const open = { on: dayKey(NOW), day: '2026-10-12', at: NOW - HOUR_MS }
  const saved: Record<string, any> = { mon: 'haunter', showAll: true, stats: stats(), journeyStart: START, celebi: { kurtAt: 1, ballAt: 2, metAt: 3, joinedAt: 4, memory: open, visits: [{ on: open.on, day: open.day }] } }
  const { clock } = await startedWith($, on, saved, NOW)
  const view = await $.ui.mount({ ...PANE, requestId: 'pokemon', surface: 'desktop' })
  await clock.advance(200)
  expect(JSON.stringify(await view.drawn())).toContain('A day in the past')
  saved.celebi = { ...saved.celebi, memory: null }
  for (let i = 0; i < 12; i++) await clock.advance(1000)
  expect(JSON.stringify(await view.drawn())).not.toContain('A day in the past')
  expect(allSepia(await sceneSvg(view))).toBe(false)
})

test("a day in the past waits on Lapras's Friday", { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const friday = NOW + DAY
  const saved: Record<string, any> = { mon: 'haunter', showAll: true, stats: stats(), dex: dex(), journeyStart: START, quests: calm(friday), celebi: { kurtAt: 1, ballAt: 2, metAt: NOW - DAY } }
  const { clock } = await startedWith($, on, saved, friday)
  await $.turn.complete(ANSWERED)
  await clock.advance(2000)
  expect(saved.celebi.memory ?? null).toBe(null)
})

test('a day in the past waits while one of the day\'s quests needs a wild mon, and comes once it is done', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const quests = { day: dayKey(NOW), list: [{ kind: 'catch', goal: 3, done: 0 }, { kind: 'pets', goal: 3, done: 3 }, { kind: 'feeds', goal: 5, done: 5 }] }
  const saved: Record<string, any> = { mon: 'haunter', showAll: true, questing: true, stats: stats(), dex: dex(), journeyStart: START, quests, celebi: { kurtAt: 1, ballAt: 2, metAt: NOW - DAY } }
  const { clock } = await startedWith($, on, saved, NOW)
  await $.turn.complete(ANSWERED)
  await clock.advance(2000)
  expect(saved.celebi.memory ?? null).toBe(null)
  saved.quests = { ...saved.quests, list: saved.quests.list.map((q) => ({ ...q, done: q.goal })) }
  await $.turn.complete(ANSWERED)
  await clock.advance(2000)
  expect(saved.celebi.memory).toMatchObject({ day: 'first' })
})

test("Kurt's call rung out unanswered leaves his words in a toast", { timeoutMs: 60000 }, async ($, on) => {
  const noon = new Date(1970, 0, 1, 12).getTime()
  const { saved, clock, toasts } = await desktopStart($, on, { trainerLevel: 10, showAll: false, johtoLeague: { next: 0, run: [], fame: [{ at: noon - 2 * DAY, team: ['haunter'] }] } }, {}, { now: noon })
  await mount($, 'pokemon', 'Pokémon')
  await $.turn.complete(ANSWERED)
  expect(toasts).toContain('📞 Kurt is calling!')
  expect(saved.celebi.kurtAt).toBe(noon)
  for (let i = 0; i < 4; i++) await clock.advance(60 * 1000)
  expect(toasts.some((line) => line.startsWith('📞 Kurt: Kurt here, of Azalea Town.'))).toBe(true)
})

test('Kurt never rings in Cozy mode, which keeps Mom and Professor Oak alone on the phone', { timeoutMs: 60000 }, async ($, on) => {
  const noon = new Date(1970, 0, 1, 12).getTime()
  const { saved, toasts } = await desktopStart($, on, { trainerLevel: 10, showAll: false, mode: 'cozy', johtoLeague: { next: 0, run: [], fame: [{ at: noon - 2 * DAY, team: ['haunter'] }] } }, {}, { now: noon })
  await mount($, 'pokemon', 'Pokémon')
  await $.turn.complete(ANSWERED)
  expect(toasts).not.toContain('📞 Kurt is calling!')
  expect(saved.celebi?.kurtAt).toBeUndefined()
})

test("Kurt's call put off with Not now leaves his words in a toast too", { timeoutMs: 60000 }, async ($, on) => {
  const noon = new Date(1970, 0, 1, 12).getTime()
  const { clock, toasts } = await desktopStart($, on, { trainerLevel: 10, showAll: false, johtoLeague: { next: 0, run: [], fame: [{ at: noon - 2 * DAY, team: ['haunter'] }] } }, {}, { now: noon })
  const view = await mount($, 'pokemon', 'Pokémon')
  await $.turn.complete(ANSWERED)
  await clock.advance(100)
  expect(toasts).toContain('📞 Kurt is calling!')
  await view.press({ key: 'call-decline', in: 'call' })
  expect(toasts.some((line) => line.startsWith('📞 Kurt: Kurt here, of Azalea Town.'))).toBe(true)
})

test('the button back to today, stale as another session went back already, ends the day here with nothing told', { timeoutMs: 60000 }, async ($, on) => {
  const toasts = toastsOf(on)
  on('turn.complete', () => ({ text: '' }))
  const open = { on: dayKey(NOW), day: '2026-10-12', at: NOW - 5 * HOUR_MS }
  const saved: Record<string, any> = { mon: 'haunter', showAll: true, stats: stats(), journeyStart: START, celebi: { kurtAt: 1, ballAt: 2, metAt: 3, joinedAt: 4, memory: open, visits: [{ on: open.on, day: open.day }] } }
  const { clock } = await startedWith($, on, saved, NOW)
  const view = await $.ui.mount({ ...PANE, requestId: 'pokemon', surface: 'desktop' })
  await clock.advance(200)
  expect(JSON.stringify(await view.drawn())).toContain('memory-back')
  saved.celebi = { ...saved.celebi, memory: null }
  await view.press({ key: 'memory-back', in: 'memory' })
  await clock.advance(200)
  expect(toasts.some((line) => line.includes('you are back in today'))).toBe(false)
  expect(JSON.stringify(await view.drawn())).not.toContain('A day in the past')
})

test("the row of a day in the past takes the rows its words wrap to in a narrow pane", () => {
  const [view, celebi, columns] = [S.memoryView, S.celebi, S.paneColumns]
  try {
    S.celebi = { ...celebi, memory: { on: dayKey(NOW), day: '2026-10-12', at: NOW } }
    S.memoryView = { first: false, date: NOW - 31 * DAY, place: { name: 'Cinnabar Mansion', icon: '🔥' }, mon: null, echoes: [], sentence: 'I was polishing the Ranch: biomes, photos and speech bubbles over the mons, and in the evening Omanyte came at last from the lab.', dexThen: 3 }
    S.paneColumns = Infinity
    expect(memoryRowRows()).toBe(6)
    S.paneColumns = 44
    expect(memoryRowRows()).toBeGreaterThan(8)
  } finally {
    Object.assign(S, { memoryView: view, celebi, paneColumns: columns })
  }
})

test("on the capsule's day each session names its topic at its fifth turn", { timeoutMs: 90000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  on('session.id', () => ({ value: 'session-a' }))
  on('model.fork', () => ({ value: { isAnswered: true, text: 'Celebi and the time capsule', usage: {} } }))
  const aim = aimOf('2026-11')
  const [y, m, d] = aim.split('-').map(Number)
  const saved: Record<string, any> = { mon: 'haunter', showAll: true, stats: stats(), journeyStart: START }
  const { clock } = await startedWith($, on, saved, new Date(y, m - 1, d, 10).getTime())
  for (let i = 0; i < 4; i++) {
    await $.turn.complete(ANSWERED)
    await clock.advance(1000)
  }
  expect(saved.capsule.days[aim].mon).toBe('haunter')
  expect(saved.capsule.days[aim].phrases).toBeUndefined()
  await $.turn.complete(ANSWERED)
  await clock.advance(1000)
  expect(saved.capsule.days[aim].phrases).toEqual({ 'session-a': 'Celebi and the time capsule' })
})

test("the day after the capsule's day its phrases become one sentence, and its catches are read off the Pokédex", { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  on('model.complete', () => ({ value: { isAnswered: true, text: 'I was building Celebi and its time capsule.', usage: {} } }))
  const aim = aimOf('2026-11')
  const [y, m, d] = aim.split('-').map(Number)
  const at = new Date(y, m - 1, d, 10).getTime()
  const saved: Record<string, any> = { mon: 'haunter', showAll: true, stats: stats(), dex: { ...dex(), ponyta: { seen: at + HOUR_MS, caught: at + HOUR_MS } }, journeyStart: START, capsule: { days: { [aim]: { mon: 'haunter', phrases: { a: 'Celebi', b: 'the time capsule' } } } } }
  const { clock } = await startedWith($, on, saved, at + DAY)
  await $.turn.complete(ANSWERED)
  await clock.advance(2000)
  expect(saved.capsule.days[aim].sentence).toBe('I was building Celebi and its time capsule.')
  expect(saved.capsule.days[aim].phrases).toBeUndefined()
  expect(saved.capsule.days[aim].catches.map((c) => c.mon)).toEqual(['ponyta'])
})

test("the capsule turned off on its day, this session's phrase another session's write lost stays lost", { timeoutMs: 90000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  on('session.id', () => ({ value: 'session-a' }))
  on('model.fork', () => ({ value: { isAnswered: true, text: 'Celebi and the time capsule', usage: {} } }))
  const aim = aimOf('2026-11')
  const [y, m, d] = aim.split('-').map(Number)
  const saved: Record<string, any> = { mon: 'haunter', showAll: true, stats: stats(), journeyStart: START }
  const { clock } = await startedWith($, on, saved, new Date(y, m - 1, d, 10).getTime())
  for (let i = 0; i < 5; i++) {
    await $.turn.complete(ANSWERED)
    await clock.advance(1000)
  }
  expect(saved.capsule.days[aim].phrases).toEqual({ 'session-a': 'Celebi and the time capsule' })
  await run($, 'capsule')
  const { phrases, ...rest } = saved.capsule.days[aim]
  saved.capsule = { days: { [aim]: rest } }
  await $.turn.complete(ANSWERED)
  await clock.advance(1000)
  expect(saved.capsule.days[aim].phrases).toBeUndefined()
})

test('with the capsule setting off, its day is kept with no session asked', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  let forks = 0
  on('model.fork', () => {
    forks++
    return { value: { isAnswered: true, text: 'x', usage: {} } }
  })
  const aim = aimOf('2026-11')
  const [y, m, d] = aim.split('-').map(Number)
  const saved: Record<string, any> = { mon: 'haunter', showAll: true, stats: stats(), capsuleTopics: false }
  const { clock } = await startedWith($, on, saved, new Date(y, m - 1, d, 10).getTime())
  for (let i = 0; i < 5; i++) {
    await $.turn.complete(ANSWERED)
    await clock.advance(1000)
  }
  expect(saved.capsule.days[aim].mon).toBe('haunter')
  expect(forks).toBe(0)
})

test('in Cozy mode the GS Ball opens on its own 150 days into your journey', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = { mon: 'haunter', mode: 'cozy', stats: stats(), journeyStart: NOW - 151 * DAY }
  const { clock } = await startedWith($, on, saved, NOW)
  await $.turn.complete(ANSWERED)
  await clock.advance(2000)
  expect(saved.celebi.metAt).toBe(saved.celebi.ballAt)
  expect(Number.isFinite(saved.celebi.metAt)).toBe(true)
})

test('a session started in your first week shows the day your journey began, not 1970', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const open = { on: dayKey(NOW), day: 'first', at: NOW - HOUR_MS }
  const saved: Record<string, any> = { mon: 'haunter', showAll: true, stats: stats(), dex: dex(), journeyStart: START, celebi: { kurtAt: 1, ballAt: 2, metAt: 3, memory: open, visits: [{ on: open.on, day: open.day }] } }
  const { clock } = await startedWith($, on, saved, NOW)
  const view = await $.ui.mount({ ...PANE, requestId: 'pokemon', surface: 'desktop' })
  await clock.advance(200)
  const drawn = JSON.stringify(await view.drawn())
  expect(drawn).toContain('A day in the past')
  expect(drawn).not.toContain('1970')
})

test("Kurt's call rings the story on once, a second session's ring of the same call changing nothing", async () => {
  const saved: Record<string, any> = { celebi: { kurtAt: null } }
  const engine = { store: { get: async (key: string) => saved[key], set: async (key: string, value: any) => void (saved[key] = value) } }
  const before = S.celebi
  try {
    expect(await kurtRang(engine, NOW)).toBe(true)
    expect(await kurtRang(engine, NOW)).toBe(false)
    expect(saved.celebi).toMatchObject({ kurtAt: NOW, ballAt: null })
  } finally {
    S.celebi = before
  }
})

test('no fish bites in a day in the past, the line out at the harbor all the same', () => {
  const fields = ['memoryView', 'fishFrom', 'tick', 'route', 'regionMove', 'trip', 'wild', 'claimedPick', 'nowMs', 'lastFishAt', 'lastActive'] as const
  const before = Object.fromEntries(fields.map((key) => [key, (S as any)[key]]))
  try {
    Object.assign(S, { memoryView: null, fishFrom: 0, tick: 1e6, lastActive: 1e6, route: { index: ROUTES.findIndex((p) => p.name === 'Vermilion Harbor'), day: dayKey(NOW) }, regionMove: null, trip: null, wild: null, claimedPick: null, nowMs: NOW, lastFishAt: 0 })
    expect(isFishing()).toBe(true)
    S.memoryView = { first: true } as any
    expect(isFishing()).toBe(false)
  } finally {
    Object.assign(S, before)
  }
})
