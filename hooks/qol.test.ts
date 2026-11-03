import { test, expect } from '../tests/kit.ts'
import { HOUR, inBattle, MINUTE, PANE, run, startedWith, working } from '../tests/helpers.ts'
import { flushToasts, replyToast, smallToast, toast } from './play/toasts.js'
import { tip } from './play/tips.js'
import { dayKey } from './journal.js'
import { xpAt } from './levels.js'
import { S } from './state.js'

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
  await view.press({ key: 'today-fold', in: 'today-fold' })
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
  const saved: Record<string, any> = {}
  const { clock } = await working($, on, saved)
  const view = await $.ui.mount({ ...PANE, requestId: 'settings', surface: 'desktop' })
  await view.post({ settingsFilter: 'Toasts' }, { in: 'settings-search' })
  await clock.advance(100)
  let drawn = texts(await view.drawn()).join('\n')
  expect(drawn).toContain('🔔 Toasts')
  expect(drawn).not.toContain('🍓 Food and happiness')
  expect(drawn).not.toContain('🎓  TRAINER')
  await view.post({ settingsFilter: 'zzz' }, { in: 'settings-search' })
  await clock.advance(100)
  expect(texts(await view.drawn()).join('\n')).toContain('No setting has "zzz".')
  await view.post({ settingsFilter: '' }, { in: 'settings-search' })
  await view.press({ key: 'settings-fold-Care', in: 'settings-fold-Care' })
  await clock.advance(100)
  drawn = texts(await view.drawn()).join('\n')
  expect(drawn).not.toContain('🍓 Food and happiness')
  expect(drawn).toContain('🎓  TRAINER')
  expect(saved.settingsFolded).toEqual(['Care'])
})

// Every string a tree draws
function texts(tree) {
  const out: string[] = []
  const walk = (node) => {
    if (typeof node === 'string') return out.push(node)
    if (!node || typeof node !== 'object') return
    for (const child of node.children ?? node.props?.children ?? []) walk(child)
  }
  walk(tree)
  return out
}

test('the Focus button in the corner of the Pokémon tab starts focus for as long as last time, and stops it, Cozy mode too', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { mode: 'cozy', mon: 'haunter', stats: { haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true } } }
  const { clock } = await working($, on, saved)
  const view = await $.ui.mount({ ...PANE, requestId: 'pokemon', surface: 'desktop' })
  await clock.advance(100)
  expect(texts(await view.drawn()).join('\n')).not.toContain('min left')
  await view.press({ key: 'focus-start', in: 'focus' })
  expect(saved.focus).toEqual({ until: HOUR + 100 + 60 * MINUTE, minutes: 60 })
  await clock.advance(100)
  // A 🎧 alone, its words as the tip the pointer shows to its left
  expect(JSON.stringify(await view.drawn())).toContain('"label":"🎧","tip":"60 min of focus left, click to stop","tipBefore":true')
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
  expect(texts(await view.drawn())).not.toContain('DEBUG')
  await run($, 'debug')
  await clock.advance(100)
  expect(texts(await view.drawn())).toContain('DEBUG')
  await run($, 'debug')
  await clock.advance(100)
  expect(texts(await view.drawn())).not.toContain('DEBUG')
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
  const two = await $.ui.mount({ ...PANE, props: { ...PANE.props, bodyColumns: 64 }, requestId: 'pokemon', surface: 'desktop' })
  await clock.advance(100)
  expect(JSON.stringify(await two.drawn())).toContain('"label":"📕 Pokédex"')
  await two.unmount()
  // Too narrow for two, they go as icons
  const three = await $.ui.mount({ ...PANE, props: { ...PANE.props, bodyColumns: 50 }, requestId: 'pokemon', surface: 'desktop' })
  await clock.advance(100)
  expect(JSON.stringify(await three.drawn())).toContain('"label":"📕"')
})
