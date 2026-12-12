import { test, expect } from '../tests/kit.ts'
import { HOUR, inBattle, MINUTE, nodesOf, PANE, paneEngine, run, startedWith, toastsOf, unfoldToday, working } from '../tests/helpers.ts'
import { flushToasts, replyToast, smallToast, toast } from './play/toasts.js'
import { tip } from './play/tips.js'
import { xpAt } from './levels.js'
import { S } from './state.js'
import { workWords } from './play/partypane.js'
import { halvedLine } from './texts.js'
import { wrappedRows } from './cells.js'
import { drawTodayStrip, todayRows } from './play/today.js'
import { dayKey } from './dates.js'

const FULL = { value: 100, at: 0 }

// A $ of the toasts alone, its grouping windows closed by hand
function toastsHere() {
  const shown: string[] = []
  const timers: (() => void)[] = []
  const $ = { ui: { toast: (text) => void shown.push(text) }, clock: { after: (ms, fn) => (timers.push(fn), { cancel: () => {} }) } }
  const close = () => {
    while (timers.length > 0) timers.shift()()
  }
  return { $, shown, close }
}

test('toasts close together come out as two at most: the first at once, the rest as one', () => {
  const { $, shown, close } = toastsHere()
  toast($, 'Gotcha!')
  toast($, 'You found a Potion!')
  toast($, 'Quest done!')
  expect(shown).toEqual(['Gotcha!'])
  close()
  expect(shown).toEqual(['Gotcha!', 'You found a Potion!\nQuest done!'])
  // Once the window closed, the next comes at once again
  toast($, 'Wild Pidgey fled!')
  expect(shown.at(-1)).toBe('Wild Pidgey fled!')
  close()
})

test('a turn, a command, or a click ending lets what waits out at once, and a reply comes after it', () => {
  const { $, shown, close } = toastsHere()
  toast($, 'What? Pikachu is evolving!')
  toast($, 'You found a Potion!')
  flushToasts($)
  expect(shown).toEqual(['What? Pikachu is evolving!', 'You found a Potion!'])
  toast($, 'A late one')
  replyToast($, 'You use a Thunder Stone on Pikachu.')
  expect(shown.slice(-2)).toEqual(['A late one', 'You use a Thunder Stone on Pikachu.'])
  close()
})

test('with only the important toasts, or while focus is on, a small toast is left out', () => {
  const { $, shown, close } = toastsHere()
  Object.assign(S, { cozy: false, toastsImportant: true, focusUntil: 0, nowMs: HOUR })
  smallToast($, 'You found a Potion!')
  expect(shown).toEqual([])
  Object.assign(S, { toastsImportant: false, focusUntil: HOUR + MINUTE })
  smallToast($, 'You found a Potion!')
  expect(shown).toEqual([])
  S.focusUntil = 0
  smallToast($, 'You found a Potion!')
  expect(shown).toEqual(['You found a Potion!'])
  close()
})

test('focus keeps wild mons away for its minutes in every session, and says when it is over', { timeoutMs: 120000 }, async ($, on) => {
  const saved: Record<string, any> = { wildAt: { at: HOUR - MINUTE, by: 'other' } }
  const { clock, toasts, read } = await working($, on, saved)
  expect(await run($, 'focus 45')).toBe('Focus for 30, 60, or 120 minutes, like /pokemon focus 60, or /pokemon focus off.')
  expect(await run($, 'focus 30')).toBe('🎧 Focus for 30 minutes: no wild mons, and only the important toasts. Your mon still grows with your work.')
  expect(saved.focus).toEqual({ until: HOUR + 30 * MINUTE, minutes: 30 })
  expect(await run($, 'settings')).toMatch(/ focus off\|30\|60\|120 +30 /)
  for (let k = 0; k < 4; k++) {
    await read()
    await clock.advance(30000)
  }
  expect(toasts.some((t) => / appeared!/.test(t))).toBe(false)
  for (let k = 0; k < 6; k++) await clock.advance(5 * MINUTE)
  expect(toasts).toContain('🎧 Focus is over: wild mons come again.')
  expect(await run($, 'toasts important')).toBe('Only the important toasts show now: a catch, a level, an evolution, a badge, the story. The journal keeps the rest.')
  expect(saved.toasts).toBe('important')
})

test('words wrap at their spaces into the rows they take, a word longer than a row broken across rows', () => {
  expect(wrappedRows('Lv. 2 with your first wild catch', 40)).toBe(1)
  expect(wrappedRows('Lv. 2 with your first wild catch', 12)).toBe(3)
  expect(wrappedRows('abcdefghij', 4)).toBe(3)
  // An emoji takes two cells
  expect(wrappedRows('👣 0/3', 4)).toBe(2)
})

test('a strip never folded nor unfolded goes back to folded once the first steps are done', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = {
    mon: 'haunter', journal: [], route: { index: 0, day: dayKey(HOUR) }, guided: true, tutorial: true,
    stats: { haunter: { xp: xpAt(5), food: FULL, happiness: FULL, caught: true } }, showAll: true,
  }
  const { clock } = await working($, on, saved)
  const view = await $.ui.mount({ ...PANE, requestId: 'pokemon', surface: 'desktop' })
  await clock.advance(100)
  const line = async () => texts(await view.drawn()).join('\n')
  expect(await line()).toContain('👣 First steps:')
  Object.assign(saved, { pets: 1, feeds: 1, wildCaught: 1, trainerLevel: 2, tipsSeen: ['dex-opened'] })
  await $.session.start({ cwd: '/work', surface: 'desktop', isInteractive: true })
  await clock.advance(100)
  expect(await line()).not.toContain('👣')
  const fold = nodesOf(await view.drawn()).find((n) => n.type === 'Client' && (n.props?.props ?? n.props)?.press === 'today-fold')
  expect((fold.props?.props ?? fold.props).arrow).toBe('▾')
  expect(saved.todayOpen).toBeUndefined()
})

test('the strip counts the rows its words wrap into, for the scene under it', () => {
  const was = { cozy: S.cozy, guided: S.guided, mon: S.mon, trainerLevel: S.trainerLevel, todayOpen: S.todayOpen, paneColumns: S.paneColumns, paneButtonsOpen: S.paneButtonsOpen, tipsSeen: S.tipsSeen, cared: S.cared }
  Object.assign(S, { cozy: false, guided: true, mon: 'pikachu', trainerLevel: 1, todayOpen: null, paneColumns: 40, paneButtonsOpen: true, tipsSeen: [], cared: { pet: false, feed: false } })
  try {
    const strip = drawTodayStrip({ Box: (p) => p, Text: (p) => p, Client: (p) => p })
    const drawn = strip[0].children
    // Its line, a row each line behind it, and the gap under: more, as the words wrap at 40
    expect(drawn.length).toBeGreaterThan(4)
    expect(todayRows(strip)).toBeGreaterThan(drawn.length + 1)
  } finally {
    Object.assign(S, was)
  }
})

test('a new trainer\'s Today strip starts unfolded on the first steps, the steps bright, till folded by hand for good', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = {
    mon: 'haunter', journal: [], route: { index: 0, day: dayKey(HOUR) }, guided: true, tutorial: true,
    stats: { haunter: { xp: xpAt(5), food: FULL, happiness: FULL, caught: true } }, showAll: true,
  }
  const { clock } = await working($, on, saved)
  const view = await $.ui.mount({ ...PANE, requestId: 'pokemon', surface: 'desktop' })
  await clock.advance(100)
  const line = async () => texts(await view.drawn()).join('\n')
  expect(await line()).toContain('👣 0/3')
  expect(await line()).toContain('👣 First steps:')
  const heading = nodesOf(await view.drawn()).find((n) => n.type === 'Text' && (n.children ?? n.props?.children ?? []).includes('👣 First steps:'))
  expect(heading.bold ?? heading.props?.bold).toBe(true)
  // A line longer than the pane wraps rather than being cut short
  expect(heading.wrap ?? heading.props?.wrap).toBe('wrap')
  // Folded by hand, it stays so, the count still on the strip's line
  await unfoldToday(view)
  await clock.advance(100)
  expect(saved.todayOpen).toBe(false)
  expect(await line()).not.toContain('👣 First steps:')
  expect(await line()).toContain('👣 0/3')
})

test("Cozy mode's strip shows a new trainer's first steps whole, and opening the Box ticks its step", { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = {
    mode: 'cozy', mon: 'haunter', journal: [], route: { index: 0, day: dayKey(HOUR) }, guided: true, tutorial: true, wildCaught: 1, trainerLevel: 2,
    stats: { haunter: { xp: xpAt(5), food: FULL, happiness: FULL, caught: true } }, tipsSeen: ['petted-by-hand', 'fed-by-hand', 'dex-opened'],
  }
  paneEngine(on)
  const { clock } = await working($, on, saved)
  const view = await $.ui.mount({ ...PANE, requestId: 'pokemon', surface: 'desktop' })
  await clock.advance(100)
  const line = async () => texts(await view.drawn()).join('\n')
  expect(await line()).toContain('👣 3/4')
  expect(await line()).toContain('👣 First steps:')
  expect(await line()).toContain('○ Open the Box, where your mons live')
  await run($, 'box')
  expect(saved.tipsSeen).toContain('box-opened')
  await clock.advance(100)
  expect(await line()).not.toContain('👣')
})

test('the Today strip tells the day at a glance on the Pokémon tab, its lines behind a click, and none in Cozy mode', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = {
    mon: 'haunter', journal: [], route: { index: 0, day: dayKey(HOUR) }, streak: { best: 4, run: 4, last: dayKey(HOUR) },
    errands: { dig: { met: 1, done: 12 } }, stats: { haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true } },
    // Every feature open, the day's quests among them
    showAll: true,
    quests: { day: dayKey(HOUR), list: [{ kind: 'catch', goal: 3, done: 3 }, { kind: 'turns', goal: 15, done: 4 }] },
  }
  const { clock } = await working($, on, saved)
  const view = await $.ui.mount({ ...PANE, requestId: 'pokemon', surface: 'desktop' })
  // The day's quests, turned on, come in with the next sync
  await run($, 'quests on')
  await clock.advance(11000)
  const line = async () => texts(await view.drawn()).join('\n')
  expect(await line()).toContain('🌿 Route 1  ·  📜 1/2  ·  🔥 4 days  ·  💬 Miguel 12/25')
  expect(await line()).not.toContain('Dig for fossils')
  await unfoldToday(view)
  await clock.advance(100)
  expect(await line()).toContain('💬 Super Nerd Miguel: Dig for fossils: 12/25 turns of work')
  // A quest done leaves the list, the strip's count keeping it
  expect(await line()).toContain('📜 Answer 15 turns 4/15')
  expect(await line()).not.toContain('Catch 3 wild mons')
  expect(saved.todayOpen).toBe(true)
  await run($, 'mode cozy')
  await clock.advance(100)
  expect(await line()).not.toContain('🔥 4 days')
})

test('on the Indigo League the strip shows a wild foe and how your mon fares by their types', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { difficulty: 'indigo', stats: { abra: { xp: xpAt(20), food: FULL, happiness: FULL } } }
  const { clock } = await inBattle($, on, saved)
  const view = await $.ui.mount({ ...PANE, requestId: 'pokemon', surface: 'desktop' })
  await clock.advance(100)
  expect(texts(await view.drawn()).join('\n')).toMatch(/⚔️ Wild Pidgey Lv\. \d+, Normal\/Flying · an even match/)
})

test('the Settings tab finds a setting as you type, and folds its sections away by their titles', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { settingsFolded: [] }
  const { clock } = await working($, on, saved)
  const view = await $.ui.mount({ ...PANE, requestId: 'settings', surface: 'desktop' })
  await view.post({ settingsFilter: 'Toasts' }, { in: 'settings-search' })
  await clock.advance(100)
  let drawn = texts(await view.drawn()).join('\n')
  expect(drawn).toContain('🔔 Toasts')
  expect(drawn).not.toContain('🍓 Food and happiness')
  expect(drawn).not.toContain('Trainer Lv.')
  await view.post({ settingsFilter: 'zzz' }, { in: 'settings-search' })
  await clock.advance(100)
  expect(texts(await view.drawn()).join('\n')).toContain('No setting has "zzz".')
  await view.post({ settingsFilter: '' }, { in: 'settings-search' })
  // The search draws the Settings tab again at the next tick
  await clock.advance(100)
  await view.press({ key: 'settings-fold-Care', in: 'settings-fold-Care' })
  await clock.advance(100)
  drawn = texts(await view.drawn()).join('\n')
  expect(drawn).not.toContain('🍓 Food and happiness')
  expect(drawn).toContain('Trainer Lv.')
  expect(saved.settingsFolded).toEqual(['Care'])
})

// Every string a tree draws
function texts(tree) {
  const out: string[] = []
  const walk = (node) => {
    if (typeof node === 'string') return out.push(node)
    if (!node || typeof node !== 'object') return
    // A Client's own words, as the Today strip's line hands them to strip-client.js
    if (node.type === 'Client' && typeof node.props?.props?.text === 'string') out.push(node.props.props.text)
    for (const child of node.children ?? node.props?.children ?? []) walk(child)
  }
  walk(tree)
  return out
}

test('one berry at a time: another waits until the mon eats it, and the feed counts once it is eaten', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = {
    mon: 'haunter', showAll: true, quests: { day: dayKey(HOUR), list: [{ kind: 'feeds', goal: 5, done: 0 }] },
    stats: { haunter: { xp: xpAt(30), food: { value: 20, at: HOUR }, happiness: FULL, caught: true } },
  }
  const { clock } = await working($, on, saved)
  await run($, 'quests on')
  expect(await run($, 'feed')).toMatch(/^You toss Haunter an? .+ berry/)
  expect(await run($, 'feed')).toBe('Haunter is busy eating. Try again in a moment.')
  // Thrown, not eaten yet: nothing counted
  expect(saved.feeds).toBeUndefined()
  for (let k = 0; k < 30 && saved.feeds === undefined; k++) await clock.advance(1000)
  expect(saved.feeds).toBe(1)
  expect(saved.quests.list[0].done).toBe(1)
})

test('the Focus button in the corner of the Pokémon tab starts focus for as long as last time, and stops it, Cozy mode too', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { mode: 'cozy', mon: 'haunter', stats: { haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true } } }
  const { clock } = await working($, on, saved)
  const view = await $.ui.mount({ ...PANE, requestId: 'pokemon', surface: 'desktop' })
  await clock.advance(100)
  expect(texts(await view.drawn()).join('\n')).not.toContain('min left')
  await view.press({ key: 'focus-start', in: 'focus' })
  expect(saved.focus).toEqual({ until: HOUR + 100 + 60 * MINUTE, minutes: 60 })
  await clock.advance(100)
  // A 🎧 alone, the minutes left over it, its words there while the pointer is, so it and the 📷 stay put
  expect(JSON.stringify(await view.drawn())).toContain('"label":"🎧"')
  expect(texts(await view.drawn()).join('\n')).toContain('60 min')
  expect(texts(await view.drawn()).join('\n')).not.toContain('min of focus left')
  await view.post({ hover: 'focus', over: true }, { in: 'focus' })
  await clock.advance(100)
  expect(texts(await view.drawn()).join('\n')).toContain('60 min of focus left, click to stop')
  await view.press({ key: 'focus-stop', in: 'focus' })
  expect(saved.focus).toEqual({ until: 0, minutes: 60 })
  // Once set for another while, the button starts it for that long
  await run($, 'focus 30')
  await run($, 'focus off')
  await view.press({ key: 'focus-start', in: 'focus' })
  expect(saved.focus.minutes).toBe(30)
})

test('a tip the quiet toasts would hide is kept for later, not marked as said', async () => {
  const { $, shown, close } = toastsHere()
  const stored: Record<string, any> = {}
  const $tip = { ...$, store: { get: async (k) => stored[k], set: async (k, v) => void (stored[k] = v) } }
  Object.assign(S, { tutorial: true, cozy: false, tipsSeen: [], toastsImportant: true, focusUntil: 0, nowMs: HOUR })
  await tip($tip, 'wild', 'Catch it with a ball.')
  expect(S.tipsSeen).toEqual([])
  S.toastsImportant = false
  await tip($tip, 'wild', 'Catch it with a ball.')
  expect(S.tipsSeen).toEqual(['wild'])
  expect(shown).toEqual(['💡 Catch it with a ball.'])
  close()
})

test('the Pokémon tab says DEBUG small in its bottom left corner while debug is on', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { mon: 'haunter', stats: { haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true } } }
  const { clock } = await working($, on, saved)
  const view = await $.ui.mount({ ...PANE, requestId: 'pokemon', surface: 'desktop' })
  await clock.advance(100)
  // The word a button of its own, five quick taps on it turning debug off
  const shown = async () => JSON.stringify(await view.drawn()).includes('"label":"DEBUG"')
  expect(await shown()).toBe(false)
  await run($, 'debug')
  await clock.advance(100)
  expect(await shown()).toBe(true)
  await run($, 'debug')
  await clock.advance(100)
  expect(await shown()).toBe(false)
})

test('Fast Travel opens once every place was worked a day at: one trip a day from the map, and back', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = {
    mon: 'haunter', showAll: true, route: { index: 0, day: dayKey(HOUR) }, tour: [0, 1, 2],
    stats: { haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true } },
  }
  const { clock } = await working($, on, saved)
  expect(await run($, 'travel seafoam islands')).toBe("✈ Fast Travel opens the first time a place you've worked a day at holds something for you, or once you've worked a day at each of Kanto's 25 places: 3 so far.")
  saved.tour = [...Array(25).keys()]
  await clock.advance(11000)
  // The Today strip has a ✈ for the trip still to take, a click away from the map
  const pane = await $.ui.mount({ ...PANE, props: { ...PANE.props, bodyColumns: 110 }, requestId: 'pokemon', surface: 'desktop' })
  await clock.advance(100)
  expect(JSON.stringify(await pane.drawn())).toContain('"key":"open-map","label":"✈ Trip"')
  // The Pokédex leaves the map out by default, a button opening it in a tab of its own
  const dex = await $.ui.mount({ ...PANE, requestId: 'pokedex', surface: 'desktop' })
  expect(JSON.stringify(await dex.drawn())).toContain('🗺 Map & Fast Travel')
  const map = await $.ui.mount({ ...PANE, requestId: 'map', surface: 'desktop' })
  // Today's place's card under the map at first, and a place clicked on the map has its own
  expect(JSON.stringify(await map.drawn())).toContain('Route 1 · 0/2 caught')
  await map.post({ press: 'travel-pick-15' }, { in: 'map-spots-map-kanto' })
  await clock.advance(100)
  expect(JSON.stringify(await map.drawn())).toContain('✈ Travel to')
  // The place picked has its card under the grid
  expect(JSON.stringify(await map.drawn())).toContain('🚲 Cycling Road · 0/3 caught')
  await map.press({ key: 'travel-go', in: 'travel-go-map' })
  expect(saved.trip).toEqual({ index: 15, day: dayKey(HOUR) })
  await clock.advance(100)
  expect(JSON.stringify(await pane.drawn())).not.toContain('✈ Trip')
  expect(await run($, 'travel route 1')).toMatch(/^✈ On a trip to .+ today\. \/pokemon travel back returns to the journey\.$/)
  expect(await run($, 'travel back')).toMatch(/^↩ Back on the journey at .+Route 1\. Another trip tomorrow\.$/)
  expect(await run($, 'travel viridian city')).toBe("Today's trip is over. Another tomorrow.")
})

test('the Party tab shows the mon on show, the party, and the buddies with their HP, orders the picks, heals, and gives a mon to an agent type', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = {
    mon: 'haunter', showAll: true, bag: { Potion: 2, Revive: 1 },
    stats: {
      haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true },
      abra: { xp: xpAt(20), food: FULL, happiness: FULL, caught: true, hp: { value: 10, at: HOUR } },
      pidgey: { xp: xpAt(15), food: FULL, happiness: FULL, caught: true },
      rattata: { xp: xpAt(12), food: FULL, happiness: FULL, caught: true, fainted: true },
    },
  }
  const { clock } = await working($, on, saved)
  const tab = await $.ui.mount({ ...PANE, requestId: 'party', surface: 'desktop' })
  await clock.advance(100)
  let drawn = JSON.stringify(await tab.drawn())
  expect(drawn).toContain('Haunter · Lv. 30')
  expect(drawn).toContain('Abra · Lv. 20')
  // Auto picks the box's best, so no order buttons yet
  expect(drawn).not.toContain('party-up-')
  await tab.press({ key: 'party-mode-picked', in: 'party-mode' })
  expect(saved.partyPicks).toEqual(['abra', 'pidgey'])
  await tab.press({ key: 'party-down-abra', in: 'party-order-abra' })
  expect(saved.partyPicks).toEqual(['pidgey', 'abra'])
  // Abra short of HP gets a Potion button
  drawn = JSON.stringify(await tab.drawn())
  expect(drawn).toContain('party-use-potion-abra')
  await tab.press({ key: 'party-use-potion-abra', in: 'party-row-abra' })
  expect(saved.bag.Potion).toBe(1)
  await tab.press({ key: 'party-assign-abra', in: 'party-row-abra' })
  await tab.press({ key: 'party-agent-explore', in: 'party-agents' })
  expect(saved.partyAgents).toEqual({ explore: 'abra' })
  await tab.press({ key: 'party-remove-pidgey', in: 'party-order-pidgey' })
  expect(saved.partyPicks).toEqual(['abra'])
  await tab.press({ key: 'party-mode-auto', in: 'party-mode' })
  expect(saved.partyPicks).toBe(null)
})

test('the Party tab tells how far each mon is from evolving, lists its moves, and teaches a TM from the Bag', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = {
    mon: 'pikachu', showAll: true, bag: { 'Thunder Stone': 1, 'TM34 Bide': 1 },
    stats: { pikachu: { xp: xpAt(20), food: FULL, happiness: FULL, caught: true }, charmander: { xp: xpAt(10), food: FULL, happiness: FULL, caught: true } },
  }
  const { clock } = await working($, on, saved)
  const tab = await $.ui.mount({ ...PANE, requestId: 'party', surface: 'desktop' })
  await clock.advance(100)
  let drawn = JSON.stringify(await tab.drawn())
  // A line this long is split in two near its middle, so the row's buttons stay close
  for (const half of halvedLine('✨ Evolves into Raichu with a Thunder Stone (one in your Bag), its button from Lv. 30')) expect(drawn).toContain(JSON.stringify(half))
  expect(drawn).toContain('✨ Evolves into Charmeleon in 6 levels')
  await tab.press({ key: 'party-moves-pikachu', in: 'party-row-pikachu' })
  drawn = JSON.stringify(await tab.drawn())
  expect(drawn).toMatch(/Knows [A-Z]/)
  expect(drawn).toContain('💿 TM34 Bide')
  await tab.press({ key: 'party-tm-0-pikachu', in: 'party-tms' })
  expect(saved.stats.pikachu.learned).toContain('Bide')
  expect(saved.bag['TM34 Bide']).toBeUndefined()
})

test('the 📷 saves a photo of the scene as a page under ~/.claude/pokemon-photos and opens it', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { mon: 'haunter', stats: { haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true } } }
  const written: Record<string, string> = {}
  const ran: string[][] = []
  on('fs.write', ($, e) => { written[e.path] = e.text; return { value: undefined } })
  on('process.run', ($, e) => { ran.push(e.argv ?? e.command ?? e); return { value: { exitCode: 0, stdout: '', stderr: '' } } })
  const { clock } = await startedWith($, on, saved, HOUR, { HOME: '/home/ash' })
  await $.ui.mount({ ...PANE, requestId: 'pokemon', surface: 'desktop' })
  await clock.advance(100)
  const reply = await run($, 'photo')
  expect(reply).toMatch(/^📷 Photo saved to .+\/pokemon-photos\/\d{4}-\d\d-\d\d_\d\d-\d\d-\d\d\.html and opened\.$/)
  const [path] = Object.keys(written).filter((p) => p.includes('pokemon-photos'))
  expect(written[path]).toContain('<svg')
  expect(written[path]).toContain('Haunter, Lv. 30')
  expect(ran.length).toBeGreaterThan(0)
})

test('a narrow Pokémon tab draws its top buttons as icons and the Today strip short', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = {
    mon: 'haunter', showAll: true, paneButtons: true, route: { index: 0, day: dayKey(HOUR) }, streak: { best: 4, run: 4, last: dayKey(HOUR) },
    stats: { haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true } },
  }
  const { clock } = await working($, on, saved)
  const narrow = await $.ui.mount({ ...PANE, props: { ...PANE.props, bodyColumns: 44 }, requestId: 'pokemon', surface: 'desktop' })
  await clock.advance(100)
  const drawn = JSON.stringify(await narrow.drawn())
  expect(drawn).toContain('"label":"📕"')
  expect(drawn).not.toContain('📕 Pokédex')
  expect(texts(await narrow.drawn()).join('\n')).toContain('🌿  ·  🔥 4')
})

test("the top buttons wrap onto a second line before they go as icons", { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { mon: 'haunter', showAll: true, paneButtons: true, stats: { haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true } } }
  const { clock } = await working($, on, saved)
  // Too wide for one line, the names take two
  const two = await $.ui.mount({ ...PANE, props: { ...PANE.props, bodyColumns: 72 }, requestId: 'pokemon', surface: 'desktop' })
  await clock.advance(100)
  expect(JSON.stringify(await two.drawn())).toContain('"label":"📕 Pokédex"')
  await two.unmount()
  // Too narrow for two, they go as icons
  const three = await $.ui.mount({ ...PANE, props: { ...PANE.props, bodyColumns: 50 }, requestId: 'pokemon', surface: 'desktop' })
  await clock.advance(100)
  expect(JSON.stringify(await three.drawn())).toContain('"label":"📕"')
})

test('while focus is on, the top buttons stay icons, each naming its tab as you point at it, and the Today strip shows only the minutes left', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = {
    mon: 'haunter', showAll: true, paneButtons: true, route: { index: 0, day: dayKey(HOUR) }, streak: { best: 4, run: 4, last: dayKey(HOUR) },
    stats: { haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true } },
  }
  const { clock } = await working($, on, saved)
  const view = await $.ui.mount({ ...PANE, props: { ...PANE.props, bodyColumns: 110 }, requestId: 'pokemon', surface: 'desktop' })
  await clock.advance(100)
  expect(JSON.stringify(await view.drawn())).toContain('"label":"📕 Pokédex"')
  await run($, 'focus 60')
  await clock.advance(100)
  const drawn = JSON.stringify(await view.drawn())
  expect(drawn).toContain('"label":"📕"')
  // Each icon with its tab's name, in a Client that shows it in a chip under the pointer
  expect(drawn).toContain('"tip":"Pokédex"')
  expect(drawn).toContain('icons-client.js')
  const line = async () => texts(await view.drawn()).join('\n')
  // The strip's word alone, the minutes left over the 🎧 in the corner
  expect(await line()).toContain('Today')
  expect(await line()).not.toContain('🎧 60 min')
  expect(await line()).toContain('60 min')
  expect(await line()).not.toContain('🔥 4 days')
  // The rest of the day behind the click
  await unfoldToday(view)
  await clock.advance(100)
  expect(await line()).toContain('🔥 4 days')
  await run($, 'focus off')
  await clock.advance(100)
  expect(JSON.stringify(await view.drawn())).toContain('"label":"📕 Pokédex"')
})

test('the Trainer Card tab shows the card simple, picks its frame, and saves the simple and the full card to files', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { mon: 'haunter', showAll: true, trainer: 'Ash', stats: { haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true } } }
  const written: Record<string, string> = {}
  on('fs.write', ($, e) => { written[e.path] = e.text; return { value: undefined } })
  const { clock } = await startedWith($, on, saved, HOUR, { HOME: '/home/ash' })
  const tab = await $.ui.mount({ ...PANE, requestId: 'card', surface: 'desktop' })
  await clock.advance(100)
  let drawn = JSON.stringify(await tab.drawn())
  expect(drawn).toContain('Ash')
  expect(drawn).toContain('Trainer Lv. ')
  expect(drawn).toContain('🏅 Achievements ')
  expect(drawn).toContain('"borderColor":"error"')
  await tab.press({ key: 'card-theme-blue', in: 'card-theme' })
  expect(saved.cardTheme).toBe('blue')
  await clock.advance(100)
  expect(JSON.stringify(await tab.drawn())).toContain('"borderColor":"#2f5fb8"')
  await tab.press({ key: 'card-png', in: 'card-actions' })
  await tab.press({ key: 'card-full', in: 'card-actions' })
  const file = (name: string) => written[Object.keys(written).find((path) => path.replaceAll('\\', '/').endsWith('/.claude/pokemon-photos/trainer-cards/' + name)) ?? '']
  expect(file('pokemon-trainer-card-simple.html')).toContain('Top of the box')
  expect(file('pokemon-trainer-card-simple.html')).not.toContain('Ribbons')
  expect(file('pokemon-trainer-card.html')).toContain('Ribbons')
  await tab.press({ key: 'card-theme-default', in: 'card-theme' })
  expect(saved.cardTheme).toBeUndefined()
})

test('a pick on show or a buddy takes no place in a full party, so another can join', { timeoutMs: 60000 }, async ($, on) => {
  const mons = ['haunter', 'abra', 'pidgey', 'rattata', 'zubat', 'geodude', 'onix']
  const saved: Record<string, any> = {
    mon: 'haunter', showAll: true, partyPicks: ['haunter', 'abra', 'pidgey', 'rattata', 'zubat'],
    stats: Object.fromEntries(mons.map((m) => [m, { xp: xpAt(20), food: FULL, happiness: FULL, caught: true }])),
  }
  await working($, on, saved)
  expect(await run($, 'party add onix')).toBe('Onix joins your party.')
  expect(saved.partyPicks).toEqual(['haunter', 'abra', 'pidgey', 'rattata', 'zubat', 'onix'])
  expect(await run($, 'party add geodude')).toBe('Your party is full at 5. Take one out with /pokemon party remove <mon> first.')
})

test("the Party tab tells the tool a working mon's agent runs, or its thinking", () => {
  S.crew = [{ mon: 'abra', endAt: null, thinking: false, tools: [{ call: 1, name: 'Read' }] }]
  expect(workWords('abra')).toBe('working: 🔍 Read')
  S.crew = [{ mon: 'abra', endAt: null, thinking: true, tools: [] }]
  expect(workWords('abra')).toBe('working: 💭 thinking')
  S.crew = [{ mon: 'abra', endAt: 5, thinking: false, tools: [] }]
  expect(workWords('abra')).toBe(null)
  S.crew = []
})

test("the Trainer Card tab folds the achievements, ribbons, and Type Medals, each opened by its title and kept so, one at a time", { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { mon: 'haunter', showAll: true, trainer: 'Ash', stats: { haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true } }, dex: { magikarp: { seen: 1, caught: 1 } }, toolTotals: { edits: 342, reads: 1200, tests: 0 } }
  const { clock } = await startedWith($, on, saved, HOUR)
  const tab = await $.ui.mount({ ...PANE, requestId: 'card', surface: 'desktop' })
  await clock.advance(100)
  let drawn = JSON.stringify(await tab.drawn())
  expect(drawn).toContain('"label":"▸ 🏅 Achievements · 0 / 11"')
  expect(drawn).toContain('"label":"▸ 🎀 Ribbons · ')
  expect(drawn).toMatch(/"label":"▸ 🎖 Type Medals · \d bronze"/)
  expect(drawn).not.toContain('Fix 25 Bugs')
  await tab.press({ key: 'card-fold-achievements', in: 'card-fold-achievements' })
  expect(saved.cardOpen).toEqual(['achievements'])
  await clock.advance(100)
  drawn = JSON.stringify(await tab.drawn())
  expect(drawn).toContain('"label":"▾ 🏅 Achievements · 0 / 11"')
  expect(drawn).toContain('· Bug Fixer · Fix 25 Bugs · 0 / 25')
  // One section open at a time: the medals opened shut the achievements
  await tab.press({ key: 'card-fold-medals', in: 'card-fold-medals' })
  expect(saved.cardOpen).toEqual(['medals'])
  await clock.advance(100)
  drawn = JSON.stringify(await tab.drawn())
  expect(drawn).toContain('"label":"▸ 🏅 Achievements · 0 / 11"')
  expect(drawn).toContain('🥉 Water · 1 / ')
  // Every ribbon, earned or not, waits folded still
  expect(drawn).not.toContain('Catch 50 Pokémon')
  await tab.press({ key: 'card-fold-medals', in: 'card-fold-medals' })
  expect(saved.cardOpen).toEqual([])
  // The work ribbons count on toward their goal, an earned one saying no count
  await tab.press({ key: 'card-fold-ribbons', in: 'card-fold-ribbons' })
  await clock.advance(100)
  drawn = JSON.stringify(await tab.drawn())
  expect(drawn).toContain('· Builder Ribbon · Make 1000 edits with Claude · 342 / 1000')
  expect(drawn).toContain('· Tester Ribbon · Run the tests 500 times with Claude · 0 / 500')
  expect(drawn).toContain('🎀 Explorer Ribbon · Read or search 1000 times with Claude"')
})

test("a folded section of the Trainer Card is marked ✨ once something new is unlocked in it, till it's opened", { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { mon: 'haunter', showAll: true, trainer: 'Ash', stats: { haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true } }, toolTotals: { edits: 999, reads: 0, tests: 0 } }
  const { clock } = await startedWith($, on, saved, HOUR)
  const tab = await $.ui.mount({ ...PANE, requestId: 'card', surface: 'desktop' })
  await clock.advance(100)
  // What a save has as it first meets the marks counts as seen
  expect(saved.cardSeen).not.toContain('Builder Ribbon')
  expect(JSON.stringify(await tab.drawn())).not.toContain('✨')
  saved.toolTotals = { edits: 1000, reads: 0, tests: 0 }
  await clock.advance(60000)
  expect(JSON.stringify(await tab.drawn())).toMatch(/"label":"▸ 🎀 Ribbons · \d+ \/ \d+  ✨"/)
  await tab.press({ key: 'card-fold-ribbons', in: 'card-fold-ribbons' })
  expect(saved.cardSeen).toContain('Builder Ribbon')
  await tab.press({ key: 'card-fold-ribbons', in: 'card-fold-ribbons' })
  await clock.advance(100)
  expect(JSON.stringify(await tab.drawn())).not.toContain('✨')
  // Unlocked while open, then shut as another section opens, one open at a time, it counts as seen
  await tab.press({ key: 'card-fold-ribbons', in: 'card-fold-ribbons' })
  saved.toolTotals = { edits: 1000, reads: 1000, tests: 0 }
  await clock.advance(60000)
  await tab.press({ key: 'card-fold-achievements', in: 'card-fold-achievements' })
  await clock.advance(100)
  expect(saved.cardOpen).toEqual(['achievements'])
  expect(saved.cardSeen).toContain('Explorer Ribbon')
  expect(JSON.stringify(await tab.drawn())).toMatch(/"label":"▸ 🎀 Ribbons · \d+ \/ \d+"/)
})

test('the Trainer Card offers the pick of the partner it shows in gold while none is picked, a pick told and the pick gone', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { mon: 'pikachu', showAll: true, trainer: 'Ash', stats: { pikachu: { xp: xpAt(20), food: FULL, happiness: FULL, caught: true }, abra: { xp: xpAt(9), caught: true } } }
  const toasts = toastsOf(on)
  const { clock } = await startedWith($, on, saved, HOUR)
  const tab = await $.ui.mount({ ...PANE, requestId: 'card', surface: 'desktop' })
  await clock.advance(100)
  let drawn = JSON.stringify(await tab.drawn())
  expect(drawn).toContain('⭐ Pick the partner your card shows')
  expect(drawn).toContain('"label":"○ Pikachu Lv. 20"')
  expect(drawn).toContain('"label":"○ Abra Lv. 9"')
  await tab.press({ key: 'card-fav-abra', in: 'card-fav' })
  expect(saved.favorite).toBe('abra')
  await clock.advance(500)
  expect(toasts).toContain('Abra is your partner on the card now. /pokemon favorite <mon> changes it.')
  drawn = JSON.stringify(await tab.drawn())
  expect(drawn).not.toContain('Pick the partner')
})

test("five quick taps on the corner's empty space turn debug on, five on its DEBUG word turn it off, slow ones count for nothing", async ($, on) => {
  const { clock } = await startedWith($, on, { mon: 'pikachu', mode: 'free', stats: { pikachu: { xp: 125, caught: true } } })
  const view = await $.ui.mount({ ...PANE, requestId: 'pokemon', surface: 'desktop' })
  await clock.advance(100)
  const drawn = async () => JSON.stringify(await view.drawn())
  const debugOn = async () => (await drawn()).includes('"debug-tap-off"')
  // A tap, its press handled before the next, a tick apart
  const tap = async (press: string) => {
    // Into whichever of the two is drawn, the DEBUG word's or the empty space's, as a tap left over
    // from before debug turned would come
    await view.post({ press }, { in: (await drawn()).includes('"debug-tap-off"') ? 'debug-tap-off' : 'debug-tap-on' })
    await clock.advance(50)
  }
  expect(await drawn()).toContain('"debug-tap-on"')
  // Four, then a pause past the moment: none of it counts
  for (let k = 0; k < 4; k++) await tap('debug-tap-on')
  await clock.advance(3500)
  await tap('debug-tap-on')
  expect(await debugOn()).toBe(false)
  for (let k = 0; k < 4; k++) await tap('debug-tap-on')
  expect(await debugOn()).toBe(true)
  await clock.advance(100)
  expect(await drawn()).toContain('"debug-tap-off"')
  expect(await drawn()).toContain('DEBUG')
  for (let k = 0; k < 5; k++) await tap('debug-tap-off')
  expect(await debugOn()).toBe(false)
  // Taps on the DEBUG word's side with debug off already change nothing, nor count toward the
  // empty space's: three of them and two there turn nothing on
  for (let k = 0; k < 5; k++) await tap('debug-tap-off')
  await clock.advance(3500)
  for (let k = 0; k < 3; k++) await tap('debug-tap-off')
  for (let k = 0; k < 2; k++) await tap('debug-tap-on')
  await clock.advance(100)
  expect(await debugOn()).toBe(false)
})
