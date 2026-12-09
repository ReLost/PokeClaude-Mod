import { test, expect } from '../tests/kit.ts'
import { HOUR, PANE, run, startedWith } from '../tests/helpers.ts'
import { friendCode, readFriend } from './friends.js'
import { xpAt } from './levels.js'

const FULL = { value: 100, at: 0 }
const SAVE = () => ({ mon: 'haunter', showAll: true, journal: [], stats: { haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true } }, dex: { haunter: { seen: 1, caught: 1 } } })
const MISTY = { ...readFriend(friendCode({ name: 'Misty', mon: 'psyduck', variant: 'default', trainer: 0x1234abcd, level: 7, badges: 5, caught: 82 })), added: 1 }

// The tabs open, as the engine answers for them
const openTabs = (on, ids: string[]) => () => on('ui.panes', () => ({ value: ids.map((id) => ({ id })) }))

test('a journal entry of this session draws the Journal tab again, the entry in it, with no command to draw every tab', { timeoutMs: 60000 }, async ($, on) => {
  // A buddy greets you as the session starts, noted once it walks back out, with no command
  const stats = { ...SAVE().stats, dratini: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true } }
  const saved: Record<string, any> = { ...SAVE(), stats, buddies: ['dratini'] }
  const { clock } = await startedWith($, on, saved, HOUR, undefined, undefined, openTabs(on, ['journal', 'box']))
  const pane = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const journal = await $.ui.mount({ ...PANE, requestId: 'journal', surface: 'desktop' })
  await pane.drawn()
  await journal.drawn()
  for (let k = 0; k < 45; k++) {
    await clock.advance(1000)
    await pane.drawn()
  }
  expect(saved.journal.some((e) => e.text === 'Dratini came over to say hi to Haunter')).toBe(true)
  expect(JSON.stringify(await journal.drawn())).toContain('Dratini came over to say hi to Haunter')
})

test("a tab behind the one shown has what it shows left unread, and brought to the front draws what another session wrote meanwhile", { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = SAVE()
  const shown = { journal: true }
  // The journal's reads counted as the store hands it out
  const reads = { journal: 0 }
  let journalSaved = saved.journal
  Object.defineProperty(saved, 'journal', {
    enumerable: true,
    get: () => (reads.journal++, journalSaved),
    set: (value) => (journalSaved = value),
  })
  const { clock } = await startedWith($, on, saved, HOUR, undefined, undefined, () =>
    on('ui.panes', () => ({ value: [{ id: 'journal', title: 'Journal', isShown: shown.journal, isFocused: false, isPlaced: true }, { id: 'friends', title: 'Friends', isShown: !shown.journal, isFocused: false, isPlaced: true }] })),
  )
  const journal = await $.ui.mount({ ...PANE, requestId: 'journal', surface: 'desktop' })
  await clock.advance(6000)
  await journal.drawn()
  // Half a minute shown, then as long behind Friends: each refresh reads it shown, none behind
  const shownFrom = reads.journal
  await clock.advance(30000)
  const readShown = reads.journal - shownFrom
  shown.journal = false
  await clock.advance(6000)
  const behindFrom = reads.journal
  saved.journal = [{ at: HOUR + 1000, kind: 'catch', text: 'Caught a Pidgey on Route 1' }]
  await clock.advance(30000)
  expect(reads.journal - behindFrom).toBeLessThanOrEqual(readShown - 6)
  shown.journal = true
  await clock.advance(6000)
  expect(JSON.stringify(await journal.drawn())).toContain('Caught a Pidgey on Route 1')
})

test("a mon's records changed here leave the Box tab behind another as it was, and brought to the front it draws them within 3 seconds", { timeoutMs: 60000 }, async ($, on) => {
  // Just short of a third heart, a pet's friendship, paid as its hearts fill, tips it over
  const saved: Record<string, any> = { ...SAVE(), stats: { haunter: { ...SAVE().stats.haunter, happiness: { value: 40, at: 0 }, friendship: 125 } } }
  const shown = { box: false }
  let asked = 0
  const { clock } = await startedWith($, on, saved, HOUR, undefined, undefined, () =>
    on('ui.panes', () => (asked++, { value: [{ id: 'box', title: 'Box', isShown: shown.box, isFocused: false, isPlaced: true }, { id: 'garden', title: 'Garden', isShown: !shown.box, isFocused: false, isPlaced: true }] })),
  )
  const box = await $.ui.mount({ ...PANE, requestId: 'box', surface: 'desktop' })
  await clock.advance(6000)
  expect(JSON.stringify(await box.drawn())).toContain('♥♥♡♡♡')
  // With nothing changed for a tab behind, which tabs are behind is asked only as the tabs refresh
  let from = asked
  await clock.advance(30000)
  const quiet = asked - from
  await run($, 'pet')
  for (let k = 0; k < 40 && saved.stats.haunter.friendship !== 128; k++) await clock.advance(1000)
  expect(saved.stats.haunter.friendship).toBe(128)
  expect(JSON.stringify(await box.drawn())).toContain('♥♥♡♡♡')
  // With it waiting, every 3 seconds too
  from = asked
  await clock.advance(30000)
  expect(asked - from).toBeGreaterThanOrEqual(quiet + 5)
  expect(JSON.stringify(await box.drawn())).toContain('♥♥♡♡♡')
  shown.box = true
  await clock.advance(3050)
  expect(JSON.stringify(await box.drawn())).toContain('♥♥♥♡♡')
})

test('what another session writes draws again the tabs that show it within a refresh, the journal among them', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = SAVE()
  const { clock } = await startedWith($, on, saved, HOUR, undefined, undefined, openTabs(on, ['journal', 'friends', 'card']))
  const journal = await $.ui.mount({ ...PANE, requestId: 'journal', surface: 'desktop' })
  const friends = await $.ui.mount({ ...PANE, requestId: 'friends', surface: 'desktop' })
  await clock.advance(6000)
  await journal.drawn()
  await friends.drawn()
  // Another session notes a catch and adds a friend
  saved.journal = [{ at: HOUR + 1000, kind: 'catch', text: 'Caught a Pidgey on Route 1' }]
  saved.friends = [MISTY]
  await clock.advance(6000)
  expect(JSON.stringify(await journal.drawn())).toContain('Caught a Pidgey on Route 1')
  expect(JSON.stringify(await friends.drawn())).toContain('Misty · Psyduck')
})

test('a quiet tab draws again as the hour turns, so a journal entry of today reads as yesterday past midnight', { timeoutMs: 60000 }, async ($, on) => {
  const midnight = new Date(2026, 5, 15, 24, 0, 0).getTime()
  const saved: Record<string, any> = { ...SAVE(), journal: [{ at: midnight - 120000, kind: 'catch', text: 'Caught a Pidgey on Route 1' }] }
  const { clock } = await startedWith($, on, saved, midnight - 60000, undefined, undefined, openTabs(on, ['journal']))
  const journal = await $.ui.mount({ ...PANE, requestId: 'journal', surface: 'desktop' })
  await clock.advance(6000)
  expect(JSON.stringify(await journal.drawn())).toContain('Today')
  await clock.advance(70000)
  const drawn = JSON.stringify(await journal.drawn())
  expect(drawn).toContain('Yesterday')
  expect(drawn).not.toContain('Today')
})

test("another session's bag reaches the Party tab within a refresh, not the bag kept from before", { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { ...SAVE(), bag: {} }
  const { clock } = await startedWith($, on, saved, HOUR, undefined, undefined, openTabs(on, ['party']))
  const party = await $.ui.mount({ ...PANE, requestId: 'party', surface: 'desktop' })
  await clock.advance(6000)
  await party.press({ key: 'party-moves-haunter', in: 'party-row-haunter' })
  await clock.advance(1000)
  expect(JSON.stringify(await party.drawn())).not.toContain('TM34 Bide')
  saved.bag = { 'TM34 Bide': 1 }
  await clock.advance(6000)
  expect(JSON.stringify(await party.drawn())).toContain('💿 TM34 Bide')
})
