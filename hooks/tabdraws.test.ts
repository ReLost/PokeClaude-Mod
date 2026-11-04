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
