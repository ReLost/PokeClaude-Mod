import { test, expect, mock } from '../tests/kit.ts'
import { daySummary, filteredJournal, journalDays, journalPage, journalText, seededJournal, withEntry, JOURNAL_MAX } from './journal.js'
import { xpAt } from './levels.js'
import { nodesOf, propsOf } from '../tests/helpers.ts'

const STATS = { haunter: { xp: 21333, food: { value: 90, at: 0 }, happiness: { value: 90, at: 0 } } }
const PIDGEY_EGG = { mon: 'pidgey', key: 'pidgey', tier: 'common', variant: 'default', steps: 299, total: 300 }
// Noon on 28 October 2026, in the local time zone the journal's days and times are in
const NOON = new Date(2026, 9, 28, 12, 0).getTime()
const HOUR = 60 * 60 * 1000

// A session showing Haunter, on the desktop unless surfaces says otherwise. saved is the
// store, opened the titles of the panes opened, by id, in order.
async function startedWith($, on, extra: Record<string, unknown> = {}, surfaces = ['terminal', 'desktop']) {
  const saved: Record<string, any> = { mon: 'haunter', wander: false, bugs: false, stats: structuredClone(STATS), ...extra }
  const toasts: string[] = []
  const opened: string[][] = []
  const panes: { id: string; isShown: boolean }[] = []
  const clock = mock.clock(on, { now: NOON })
  on('store.get', ($, e) => ({ value: saved[e.key] }))
  on('store.set', ($, e) => {
    saved[e.key] = structuredClone(e.value)
    return { value: undefined }
  })
  on('store.keys', () => ({ value: Object.keys(saved) }))
  on('store.delete', ($, e) => {
    delete saved[e.key]
    return { value: undefined }
  })
  on('env.get', () => ({ value: undefined }))
  on('session.start', () => ({ cwd: '/' }))
  on('session.surfaces', () => ({ value: surfaces }))
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 1000, tokens: 100, percent: 10 }, rateLimits: [] } }))
  on('command.register', () => ({ value: undefined }))
  on('ui.open', ($, e) => {
    opened.push([e.id, e.title.trim()])
    return { value: { isPlaced: true } }
  })
  on('ui.close', () => ({ value: undefined }))
  on('ui.panes', () => ({ value: panes.map((p) => ({ ...p, title: p.id, isFocused: false, isPlaced: true })) }))
  on('ui.toast', ($, e) => {
    // A toast of several, as the mod groups a burst, counts as each of them
    toasts.push(...e.text.split('\n'))
    return { value: undefined }
  })
  on('ui.log', () => ({ value: undefined }))
  on('ui.blit', () => ({ value: {} }))
  on('turn.complete', () => ({ text: '' }))
  on('agent.list', () => ({ value: [] }))
  on('tool.call', { tool: 'Bash' }, () => ({ result: { stdout: 'ok', stderr: '', interrupted: false } }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await clock.advance(100)
  return { saved, toasts, opened, panes, clock }
}

const run = async ($, args: string) => (await $.command.run({ command: 'pokemon', args })).text
const answer = ($) => $.turn.complete({ turnId: 't', answer: 'ok', durationMs: 1000, isAborted: false, reason: 'answer' })
const texts = (saved) => (saved.journal ?? []).map((e) => e.text)

const mountJournal = ($, bodyRows = 60) =>
  $.ui.mount({
    plugin: 'pokeclaude-mod',
    surface: 'desktop',
    component: 'Pane',
    requestId: 'journal',
    props: { title: 'Journal', isFocused: false, bodyColumns: 60, placement: 'dock', scroll: { offset: 0, bodyRows }, view: {} },
  })
function textOf(tree) {
  const parts: string[] = []
  const walk = (node) => {
    if (typeof node === 'string') return parts.push(node)
    if (!node || typeof node !== 'object') return
    for (const child of node.children ?? node.props?.children ?? []) walk(child)
  }
  walk(tree)
  return parts.join('\n')
}

test('the journal groups its entries newest first under Today, Yesterday, or the date', () => {
  const journal = [
    { at: NOON - 30 * 24 * HOUR, kind: 'catch', text: 'Caught a wild Pidgey', mon: 'pidgey' },
    { at: NOON - 24 * HOUR, kind: 'egg', text: 'Haunter found an Egg!' },
    { at: NOON - HOUR, kind: 'hatch', text: 'A Tentacool hatched from the Egg', mon: 'tentacool' },
    { at: NOON, kind: 'unlock', text: 'Unlocked Boulder Badge' },
  ]
  const days = journalDays(journal, NOON)
  expect(days.map((d) => d.day)).toEqual(['Today', 'Yesterday', 'Sep 28'])
  expect(days[0].entries.map((e) => [e.time, e.icon, e.text])).toEqual([
    ['12:00', '🏅', 'Unlocked Boulder Badge'],
    ['11:00', '🐣', 'A Tentacool hatched from the Egg'],
  ])
  expect(journalText(journal, NOON, 3)).toBe(
    'Journal, latest first:\nToday:\n  12:00 🏅 Unlocked Boulder Badge\n  11:00 🐣 A Tentacool hatched from the Egg\nYesterday:\n  12:00 🥚 Haunter found an Egg!\n…and 1 older entries.',
  )
  expect(journalText([], NOON)).toBe('Your journal is empty. What happens to your mons shows up here.')
})

test('the journal keeps its latest entries only, and pages them newest first', () => {
  let journal: any[] = []
  for (let i = 0; i < JOURNAL_MAX + 5; i++) journal = withEntry(journal, { at: i, kind: 'catch', text: 'Entry ' + i })
  expect(journal).toHaveLength(JOURNAL_MAX)
  expect(journal[0].text).toBe('Entry 5')
  // 20 rows fit 4 entries a page, each page oldest first so its days read down from the newest
  const first = journalPage(journal, 18, 0, () => 0, 1000)
  expect(first.pages).toBe(Math.ceil(JOURNAL_MAX / 4))
  expect(first.entries.map((e) => e.text)).toEqual(['Entry 151', 'Entry 152', 'Entry 153', 'Entry 154'])
  // Past the last page is the last, and pictures over the budget start a new page
  expect(journalPage(journal, 18, 999, () => 0, 1000).page).toBe(first.pages - 1)
  expect(journalPage(journal, 18, 0, () => 600, 1000).entries).toHaveLength(1)
})

test('a save from before the journal starts it with each species\' first catch', async ($, on) => {
  const dex = { pidgey: { seen: 1, caught: 5 }, magnemite: { seen: 2, caught: 3, shiny: true }, rattata: { seen: 4 } }
  expect(seededJournal(dex)).toEqual([
    { at: 3, kind: 'shiny', text: 'Caught a shiny Magnemite', mon: 'magnemite' },
    { at: 5, kind: 'catch', text: 'Caught a wild Pidgey', mon: 'pidgey' },
  ])
  const { saved } = await startedWith($, on, { dex })
  expect(texts(saved)).toEqual(['Caught a shiny Magnemite', 'Caught a wild Pidgey'])
})

test('a journal the engine answers null for, as it does a key never set, is started too', async ($, on) => {
  const { saved } = await startedWith($, on, { journal: null, dex: { pidgey: { seen: 1, caught: 5 } } })
  expect(texts(saved)).toEqual(['Caught a wild Pidgey'])
})

test('a journal already started is left as it is', async ($, on) => {
  const journal = [{ at: 1, kind: 'egg', text: 'Haunter found an Egg!' }]
  const { saved } = await startedWith($, on, { journal, dex: { pidgey: { seen: 1, caught: 5 } } })
  expect(saved.journal).toEqual(journal)
})

test('an Egg hatching, a level milestone, friendship, and unlocks are written in the journal', { timeoutMs: 30000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { journal: [], egg: PIDGEY_EGG })
  await $.tool.call({ tool: 'Bash', command: 'ok' })
  await run($, 'hatch')
  await clock.advance(4000)
  expect(texts(saved)).toContain('The Egg is ready to hatch')
  expect(texts(saved)).toContain('A Pidgey hatched from the Egg')
  expect(saved.journal.find((e) => e.kind === 'hatch').mon).toBe('pidgey')
  // Haunter grows past Lv. 30 and warms to you on the next answered turn
  saved.stats.haunter.xp = xpAt(30) - 1
  saved.stats.haunter.friendship = 99
  await run($, 'stats')
  await answer($)
  await clock.advance(100)
  expect(texts(saved)).toContain('Haunter reached Lv. 30')
  expect(texts(saved)).toContain('Haunter is now getting used to you')
  // The unlocks so far were noted without a word on that turn, and a Fire-type caught is a new one
  saved.dex.charmander = { seen: 1, caught: 1 }
  await answer($)
  await clock.advance(100)
  expect(texts(saved).filter((t) => t.startsWith('Unlocked'))).toEqual(['Unlocked Bronze Fire Medal'])
})

test('on the desktop the Journal tab opens from the mon\'s pane, counts new entries until shown, and /pokemon journal lists them', { timeoutMs: 30000 }, async ($, on) => {
  const { saved, opened, panes, clock } = await startedWith($, on, { journal: [], egg: PIDGEY_EGG, paneButtons: true })
  expect(opened.map(([id]) => id)).toEqual(['pokemon'])
  const pane = await $.ui.mount({
    plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'pokemon',
    props: { title: 'Pokémon', isFocused: false, bodyColumns: 110, placement: 'dock', scroll: { offset: 0, bodyRows: 60 }, view: {} },
  })
  await pane.press({ key: 'open-journal', in: 'card' })
  expect(opened.at(-1)).toEqual(['journal', 'Journal'])
  await $.tool.call({ tool: 'Bash', command: 'ok' })
  await run($, 'hatch')
  await clock.advance(4000)
  // The Egg ready, its hatch, and the item it left
  expect(opened.at(-1)).toEqual(['journal', 'Journal (3)'])
  // Drawn while another tab is shown, the count stays
  panes.push({ id: 'journal', isShown: false })
  const view = await mountJournal($)
  expect(textOf(await view.drawn())).toContain('A Pidgey hatched from the Egg')
  expect(textOf(await view.drawn())).toContain('Today')
  expect(opened.at(-1)).toEqual(['journal', 'Journal (3)'])
  // Shown, it clears
  panes[0].isShown = true
  await view.redraw()
  await clock.advance(100)
  expect(opened.at(-1)).toEqual(['journal', 'Journal'])
  expect(await run($, 'journal')).toContain('🐣 A Pidgey hatched from the Egg')
  expect(saved.journal).toHaveLength(3)
})

test('a day\'s tally sums up as one entry at the end of that day, and entries keep their order by time', () => {
  const tally = { day: '2026-10-27', turns: 120, caught: 3, hatched: 1, evolved: 0, levels: { dragonair: 2, pidgey: 1 } }
  const summary = daySummary(tally, (name) => name[0].toUpperCase() + name.slice(1))
  expect(summary).toEqual({ at: new Date(2026, 9, 27, 23, 59, 59).getTime(), kind: 'day', text: 'Day: 120 turns, 3 caught, 1 hatched. Dragonair +2 lv, Pidgey +1 lv' })
  expect(daySummary({ day: '2026-10-27', turns: 0, caught: 0, hatched: 0, evolved: 0, levels: {} }, String)).toBe(null)
  const journal = withEntry([{ at: NOON, kind: 'egg', text: 'Today' }], summary)
  expect(journal.map((e) => e.kind)).toEqual(['day', 'egg'])
  expect(filteredJournal(journal, 'Days')).toEqual([summary])
  expect(filteredJournal(journal, 'All')).toHaveLength(2)
})

test('the first answered turn of a new day writes the last day\'s summary in the journal', async ($, on) => {
  // The day before's tally, as a session that day left it
  const yesterday = { day: '2026-10-27', turns: 2, caught: 0, hatched: 0, evolved: 0, levels: { haunter: 1 } }
  const { saved } = await startedWith($, on, { journal: [], day: yesterday }, ['terminal'])
  await answer($)
  expect(saved.journal.filter((e) => e.kind === 'day')).toEqual([{ at: new Date(2026, 9, 27, 23, 59, 59).getTime(), kind: 'day', text: 'Day: 2 turns. Haunter +1 lv' }])
  expect(saved.day).toMatchObject({ day: '2026-10-28', turns: 1 })
  await answer($)
  expect(saved.day).toMatchObject({ day: '2026-10-28', turns: 2 })
  expect(saved.journal.filter((e) => e.kind === 'day')).toHaveLength(1)
})

test('the journal pane\'s filters show only some kinds of entry', async ($, on) => {
  const journal = [
    { at: NOON - 2 * HOUR, kind: 'catch', text: 'Caught a wild Pidgey', mon: 'pidgey' },
    { at: NOON - HOUR, kind: 'hatch', text: 'A Tentacool hatched from the Egg', mon: 'tentacool' },
  ]
  await startedWith($, on, { journal })
  const view = await mountJournal($)
  expect(textOf(await view.drawn())).toContain('Caught a wild Pidgey')
  await view.press({ key: 'journal-filter-Eggs', in: 'journal-filters' })
  // A choice of one, as radio buttons: the one picked filled
  const filters = propsOf(nodesOf(await view.drawn()).find((n) => n.type === 'Client' && (n.key ?? propsOf(n).key).startsWith('journal-filters'))).props.buttons
  expect(filters.map((b) => b.label).slice(0, 3)).toEqual(['○ All', '● Eggs', '○ Catches'])
  const eggs = textOf(await view.drawn())
  expect(eggs).toContain('A Tentacool hatched from the Egg')
  expect(eggs).not.toContain('Caught a wild Pidgey')
  expect(eggs).toMatch(/Showing \d+ of \d+ entries\./)
  await view.press({ key: 'journal-filter-Unlocks', in: 'journal-filters' })
  expect(textOf(await view.drawn())).toContain('No entries of this kind yet. All shows every one.')
})
