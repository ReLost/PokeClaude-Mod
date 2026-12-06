import { test, expect, mock } from '../tests/kit.ts'
import { BAND, oakSaid, PANE, rectsOf, run, startedWith, THEIRS, toastsOf } from '../tests/helpers.ts'
import { movedDay } from './starters.js'
import { S } from './state.js'
import { choicesOpen, DEFAULT_LOOK, LOOK_PARTS, lookOf, trainerSvg } from './trainer-art.js'
import { partShows, sameLook } from './play/looking.js'
import { walkAt, walkKindAt, walkRows } from './trainerwalk.js'
import { callForCaught, callTrainerScene, callTrainerWalk, SCENE_WAIT_MS, stepTrainerWalk } from './play/trainerwalking.js'
import { nextToEarn } from './play/outfits.js'
import { birthdayButtons } from './play/birthday.js'
import { firstStarter } from './gyms.js'
import { DEX } from './dex.js'
import { homeX } from './layout.js'
import { rowsOf } from './sprites.js'

const answer = ($) => $.turn.complete({ turnId: 't', answer: 'ok', durationMs: 1000, isAborted: false, reason: 'answer' })
const HINT = 'Choose your partner: /pokemon choose bulbasaur, charmander, or squirtle.'
const BOX = { abra: { xp: 1000 }, pidgey: { xp: 216, caught: true } }

function textOf(tree) {
  const texts: string[] = []
  const walk = (node) => {
    if (typeof node === 'string') return texts.push(node)
    if (!node || typeof node !== 'object') return
    for (const child of node.children ?? node.props?.children ?? []) walk(child)
  }
  walk(tree)
  return texts.join('\n')
}

test('the birthday picker moves a month round the year and a day round its month', () => {
  expect(movedDay([12, 31], 'month', 1)).toEqual([1, 31])
  expect(movedDay([1, 31], 'month', 1)).toEqual([2, 29])
  expect(movedDay([1, 1], 'day', -1)).toEqual([1, 31])
  expect(movedDay([2, 29], 'day', 1)).toEqual([2, 1])
})

test('a save with no mon starts in Trainer mode by choosing a partner, and the game waits until then', async ($, on) => {
  hooksForTurns(on)
  const saved: Record<string, any> = { mode: 'trainer' }
  await startedWith($, on, saved, 0)
  expect(await run($, '')).toBe(HINT)
  expect(await run($, 'pet')).toBe(HINT)
  expect(await run($, 'pikachu')).toBe(HINT)
  // A turn answered meanwhile raises no mon
  await answer($)
  expect(saved.stats).toBeUndefined()
  expect(await run($, 'choose pikachu')).toBe(HINT)
  expect(await run($, 'choose charmander')).toBe(
    'Charmander is your partner! Raise it, and catch more to show them too. 🎂 When is your birthday? /pokemon birthday 07-29 saves it, for a party, and a present once your Bag opens, or /pokemon birthday skip.',
  )
  expect(saved.mon).toBe('charmander')
  expect(saved.stats.charmander).toMatchObject({ xp: 125, caught: true })
  expect(saved.dex.charmander.caught).toEqual(expect.any(Number))
  expect(await run($, 'choose squirtle')).toBe('You chose your partner already. /pokemon box lists your mons.')
  expect(await run($, 'birthday skip')).toBe('No birthday then. /pokemon birthday 07-29 saves one any time.')
})

test('a save the engine answers null for, as it does a key never set, starts by choosing too', async ($, on) => {
  await startedWith($, on, { mode: 'trainer', mon: null }, 0)
  expect(await run($, '')).toBe(HINT)
})

test('on the desktop the pane welcomes you with the starters, a press chooses one, and then asks your birthday', async ($, on) => {
  hooksForTurns(on)
  const toasts = toastsOf(on)
  const saved: Record<string, any> = { mode: 'trainer' }
  await startedWith($, on, saved, 0)
  const view = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(textOf(await view.drawn())).toContain('Welcome to the world of Pokémon!')
  // Professor Oak's greeting, your name, your look, the difficulty, then the starters
  await view.press({ key: 'welcome-next-oak', in: 'welcome-next' })
  expect(textOf(await view.drawn())).toContain('What is your name?')
  await view.post({ trainerName: '  Leaf ' }, { in: 'trainer-name' })
  expect(saved.trainer).toBe('Leaf')
  // Oak's word for it stands under his own on the next steps, no toast of it on the desktop
  expect(textOf(await view.drawn())).toContain('Nice to meet you, Leaf!')
  expect(toasts).not.toContain('Nice to meet you, Leaf!')
  // Your look, rolled at random to start from, each part picked by its row's buttons
  expect(textOf(await view.drawn())).toContain('Let me get a look at you!')
  await view.press({ key: 'look-random', in: 'welcome-look-actions' })
  await view.press({ key: 'look-hair-ponytail', in: 'welcome-look-hair' })
  await view.press({ key: 'look-jacket-green', in: 'welcome-look-jacket' })
  await view.press({ key: 'welcome-next-look', in: 'welcome-look-actions' })
  expect(saved.trainerLook).toMatchObject({ hair: 'ponytail', jacket: 'green' })
  expect(textOf(await view.drawn())).toContain('How hard should your journey be?')
  await view.press({ key: 'welcome-next-difficulty', in: 'welcome-next' })
  expect(textOf(await view.drawn())).toContain('Now choose your partner!')
  await view.press({ key: 'starter-pick-squirtle', in: 'starters' })
  expect(saved.mon).toBe('squirtle')
  expect(toasts.some((t) => t.startsWith('Squirtle is your partner!'))).toBe(true)
  // The picker asks on the pane, the toast naming no commands for it
  expect(toasts.some((t) => t.includes('/pokemon birthday'))).toBe(false)
  expect(textOf(await view.drawn())).toContain('When is your birthday?')
  // The picker is one Client, its date and part names among its buttons
  const clients = []
  const walk = (node) => {
    if (!node || typeof node !== 'object') return
    if (node.type === 'Client') clients.push((node.props ?? node).key)
    for (const child of node.children ?? node.props?.children ?? []) walk(child)
  }
  walk(await view.drawn())
  expect(clients.filter((key) => key.startsWith('birthday'))).toEqual(['birthday'])
  await view.press({ key: 'bday-month-next', in: 'birthday' })
  await view.press({ key: 'bday-day-prev', in: 'birthday' })
  expect(textOf(await view.drawn({ in: 'birthday' }))).toContain('Feb 29')
  expect(textOf(await view.drawn({ in: 'birthday' }))).toContain('Month')
  await view.press({ key: 'bday-save', in: 'birthday' })
  expect(saved.birthday).toEqual([2, 29])
  expect(textOf(await view.drawn())).not.toContain('When is your birthday?')
})

test('in Trainer mode only mons from the box show, none is fetched, and shiny waits on a shiny caught', async ($, on) => {
  const saved: Record<string, any> = { mode: 'trainer', mon: 'abra', stats: structuredClone(BOX) }
  await startedWith($, on, saved, 0)
  expect(await run($, 'charizard')).toBe("Charizard isn't in your box. In Trainer mode you show only the mons you've caught, hatched, or raised: /pokemon box lists them.")
  expect(saved.mon).toBe('abra')
  await run($, 'pidgey')
  expect(saved.mon).toBe('pidgey')
  expect(await run($, 'new mudkip')).toBe('Fetching mons is for free mode. In Trainer mode new mons come from the wild and from Eggs. /pokemon mode free switches.')
  expect(await run($, 'shiny')).toBe('In Trainer mode a mon shows shiny only once you caught or hatched one shiny. Pidgey stays in its colors.')
  saved.dex = { pidgey: { seen: 1, caught: 1, shiny: true } }
  await run($, 'shiny')
  expect(saved.variant).toBe('shiny')
  // Abra was never caught shiny, so it shows in its colors
  await run($, 'abra')
  expect(saved.variant).toBe('default')
})

test('/pokemon mode switches between Trainer and free mode, saved', async ($, on) => {
  const saved: Record<string, any> = { mode: 'trainer', mon: 'abra', stats: structuredClone(BOX) }
  await startedWith($, on, saved, 0)
  expect(await run($, 'mode')).toBe('Trainer mode is on: you show only the mons in your box. /pokemon mode free lets you show any mon.')
  expect(await run($, 'mode free')).toBe('Free mode is on: you can show any mon, as a guest until you catch one, and fetch more with /pokemon new. Features open with your Trainer level, or all at once with /pokemon showall on.')
  expect(saved.mode).toBe('free')
  await run($, 'charizard')
  expect(saved.mon).toBe('charizard')
  expect(await run($, 'mode trainer')).toBe('Trainer mode is on: you show only the mons in your box.')
  expect(await run($, 'mode wild')).toBe('Pick trainer, free, or cozy, like /pokemon mode trainer.')
})

test('a Trainer mode session showing a mon not in the box shows the highest level one that is', async ($, on) => {
  const saved: Record<string, any> = { mode: 'trainer', mon: 'mewtwo', stats: structuredClone(BOX) }
  await startedWith($, on, saved, 0)
  expect(saved.mon).toBe('abra')
})

function hooksForTurns(on) {
  on('turn.complete', () => ({ text: '' }))
}

test("a save started with the welcome hears each tip the first time it comes up, and keeps that it did", async ($, on) => {
  const toasts = toastsOf(on)
  const saved: Record<string, any> = { mode: 'trainer', debug: true, wander: false }
  const { clock } = await startedWith($, on, saved, 0)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  await run($, 'choose charmander')
  expect(saved.tutorial).toBe(true)
  expect(toasts.filter((t) => t.startsWith('💡 '))).toEqual(["💡 Charmander's meters are its food and its happiness: /pokemon feed and /pokemon pet fill them. Keep both up and it stays happy."])
  await run($, 'birthday skip')
  // The band draws the scene once the partner is chosen
  await clock.advance(1000)
  expect(await run($, 'wild pidgey')).toBe('A wild Pidgey is on its way.')
  await clock.advance(10000)
  expect(toasts.filter((t) => t.startsWith('A wild Pidgey'))).toHaveLength(1)
  expect(toasts.filter((t) => t.startsWith('💡 Your work wears wild mons down'))).toHaveLength(1)
  // Each said is kept, so it isn't said again, in this session or another
  expect(saved.tipsSeen).toEqual(['care', 'wild'])
})

test('a save from before the welcome hears no tips', async ($, on) => {
  const toasts = toastsOf(on)
  const saved: Record<string, any> = { debug: true, wander: false, stats: BOX }
  const { clock } = await startedWith($, on, saved, 0)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  await run($, 'wild pidgey')
  await clock.advance(10000)
  expect(toasts.some((t) => t.startsWith('A wild Pidgey'))).toBe(true)
  expect(toasts.some((t) => t.startsWith('💡 '))).toBe(false)
})

test("the welcome's starters breathe, their pictures changing with their idle frames", async ($, on) => {
  const saved: Record<string, any> = { mode: 'trainer' }
  const { clock } = await startedWith($, on, saved, 0)
  const view = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await view.press({ key: 'welcome-next-oak', in: 'welcome-next' })
  await view.post({ trainerName: '' }, { in: 'trainer-name' })
  await view.press({ key: 'welcome-next-look', in: 'welcome-look-actions' })
  await view.press({ key: 'welcome-next-difficulty', in: 'welcome-next' })
  const pictures = async () => {
    const found: string[] = []
    const walk = (node) => {
      if (!node || typeof node !== 'object') return
      if (node.type === 'Svg' && (node.props ?? node).alt !== 'Professor Oak') found.push((node.props ?? node).source)
      for (const child of node.children ?? node.props?.children ?? []) walk(child)
    }
    walk(await view.drawn())
    return found.join('|')
  }
  const seen = new Set<string>()
  for (let k = 0; k < 8; k++) {
    seen.add(await pictures())
    await clock.advance(150)
  }
  expect(seen.size).toBeGreaterThan(1)
})

test('every 2 seconds the next starter shows off its move, named under its picture', async ($, on) => {
  const saved: Record<string, any> = { mode: 'trainer' }
  const { clock } = await startedWith($, on, saved, 0)
  const view = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await view.press({ key: 'welcome-next-oak', in: 'welcome-next' })
  await view.post({ trainerName: '' }, { in: 'trainer-name' })
  await view.press({ key: 'welcome-next-look', in: 'welcome-look-actions' })
  await view.press({ key: 'welcome-next-difficulty', in: 'welcome-next' })
  const drawn = textOf(await view.drawn())
  for (const move of ['✨ Vine Whip', '✨ Ember', '✨ Water Gun']) expect(drawn).toContain(move)
  const picture = async (alt) => {
    let found = ''
    const walk = (node) => {
      if (!node || typeof node !== 'object') return
      if (node.type === 'Svg' && (node.props ?? node).alt === alt) found = (node.props ?? node).source
      for (const child of node.children ?? node.props?.children ?? []) walk(child)
    }
    walk(await view.drawn())
    return found
  }
  // A move's pixels reach past where the starter stands, which its still picture leaves bare
  const widest = async (alt) => {
    let most = 0
    for (let k = 0; k < 60; k++) {
      const xs = [...(await picture(alt)).matchAll(/ d="([^"]*)"/g)].flatMap((m) => rectsOf(m[1]).map(([x]) => x))
      most = Math.max(most, ...xs)
      await clock.advance(150)
    }
    return most
  }
  expect(await widest('Bulbasaur')).toBeGreaterThan(30)
})

test("each starter's button stands centered under its picture, the row as wide as the grid", async ($, on) => {
  const saved: Record<string, any> = { mode: 'trainer' }
  await startedWith($, on, saved, 0)
  const view = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await view.press({ key: 'welcome-next-oak', in: 'welcome-next' })
  await view.post({ trainerName: '' }, { in: 'trainer-name' })
  await view.press({ key: 'welcome-next-look', in: 'welcome-look-actions' })
  await view.press({ key: 'welcome-next-difficulty', in: 'welcome-next' })
  const find = (node, wanted) => {
    if (!node || typeof node !== 'object') return null
    if (wanted(node)) return node
    for (const child of node.children ?? node.props?.children ?? []) {
      const hit = find(child, wanted)
      if (hit) return hit
    }
    return null
  }
  const drawn = await view.drawn()
  const client = find(drawn, (n) => n.type === 'Client' && (n.props ?? n).key === 'starters')
  expect((client.props ?? client).width).toBe('100%')
  // The grid's cells take a third each, and so do the buttons' columns
  expect(find(drawn, (n) => n.type === 'Box' && (n.props ?? n).width === '33%')).not.toBeNull()
  const columns = (await view.drawn({ in: 'starters' })).children
  expect(columns.map((c) => [(c.props ?? c).width, (c.props ?? c).justifyContent])).toEqual([['33%', 'center'], ['33%', 'center'], ['33%', 'center']])
  // Under each picture only its types, its name being on its button
  const texts = (text) => find(drawn, (n) => n.type === 'Text' && (n.children ?? n.props?.children ?? []).includes(text))
  expect(texts('Grass / Poison')).not.toBeNull()
  expect(texts('Bulbasaur')).toBeNull()
})

test('the birthday picker keeps its date as wide whatever the day, so its arrows stay put', () => {
  const dateOf = (draft) => {
    S.birthdayDraft = draft
    return birthdayButtons([])[0]
  }
  const narrow = dateOf([1, 1])
  const wide = dateOf([9, 29])
  expect(narrow.width).toBe(wide.width)
  expect(wide.width).toBeGreaterThan(wide.text.length)
})

test('the birthday skipped on the desktop after a long break wakes the dozing mon, and the first wild mon comes', { timeoutMs: 60000 }, async ($, on) => {
  const toasts = toastsOf(on)
  const saved: Record<string, any> = { mode: 'trainer' }
  const { clock } = await startedWith($, on, saved, new Date(2026, 10, 20, 11, 0).getTime())
  await run($, 'choose bulbasaur')
  const view = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await view.press({ key: 'oak-ok', in: 'oak' })
  // Ten quiet minutes, the mon dozing off
  for (let k = 0; k < 20; k++) await clock.advance(30000)
  await view.drawn()
  await view.press({ key: 'bday-skip', in: 'birthday' })
  await clock.advance(10000)
  expect(toasts.filter((t) => /^A wild .+ appeared!/.test(t))).toHaveLength(1)
})

test('a partner chosen on the desktop with the pane closed asks the birthday in words, as no picker shows', async ($, on) => {
  const saved: Record<string, any> = { mode: 'trainer' }
  await startedWith($, on, saved, 0)
  await $.session.start({ cwd: '/work', surface: 'desktop', isInteractive: true })
  expect(await run($, 'choose bulbasaur')).toContain('/pokemon birthday 07-29')
})

test('the birthday question stays until saved or skipped, a new session asking again', async ($, on) => {
  const saved: Record<string, any> = { mode: 'trainer' }
  await startedWith($, on, saved, 0)
  await run($, 'choose bulbasaur')
  expect(saved.askBirthday).toBe(true)
  await $.session.start({ cwd: '/work', surface: 'desktop', isInteractive: true })
  const view = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(textOf(await view.drawn())).toContain('When is your birthday?')
  await view.press({ key: 'bday-skip', in: 'birthday' })
  expect(saved.askBirthday).toBeUndefined()
  expect(textOf(await view.drawn())).not.toContain('When is your birthday?')
})

// A session whose start holds at its first call until a turn has ended, as when the mod is
// turned on as a turn ends
async function startedAfterATurn($, on, saved: Record<string, any>) {
  const clock = mock.clock(on, { now: 0 })
  on('ui.render', () => THEIRS)
  on('session.start', () => ({ cwd: '/work' }))
  on('session.surfaces', () => ({ value: ['desktop'] }))
  on('env.get', () => ({ value: undefined }))
  on('turn.complete', () => ({ text: '' }))
  on('store.get', ($, e) => ({ value: saved[e.key] }))
  on('store.set', ($, e) => {
    saved[e.key] = e.value
    return { value: undefined }
  })
  on('store.keys', () => ({ value: Object.keys(saved) }))
  on('store.delete', ($, e) => {
    delete saved[e.key]
    return { value: undefined }
  })
  let release = () => {}
  const held = new Promise<void>((resolve) => {
    release = resolve
  })
  on('command.register', async () => {
    await held
    return { value: undefined }
  })
  const starting = $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work' })
  await answer($)
  release()
  await starting
  await clock.advance(1000)
  return clock
}

test('a new save whose first turn ends before it loads still chooses its partner, the turn counting for none', async ($, on) => {
  const saved: Record<string, any> = { mode: 'trainer' }
  await startedAfterATurn($, on, saved)
  expect(saved.stats).toBeUndefined()
  expect(await run($, '')).toBe(HINT)
  const view = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(textOf(await view.drawn())).toContain('Professor Oak')
})

test('a turn ending before the save loads counts once it has, for the mon on show, not the default Abra', async ($, on) => {
  const saved: Record<string, any> = { mode: 'trainer', mon: 'pidgey', stats: { pidgey: { xp: 216, caught: true } } }
  await startedAfterATurn($, on, saved)
  expect(Object.keys(saved.stats)).toEqual(['pidgey'])
  expect(saved.stats.pidgey.xp).toBeGreaterThan(216)
})

const PIDGEY_EGG = { mon: 'pidgey', key: 'pidgey', tier: 'common', variant: 'default', steps: 10, total: 300 }

test("the welcome's first step picks how to play, Trainer lit as recommended, and Cozy needs no difficulty", async ($, on) => {
  const saved: Record<string, any> = { mode: 'trainer' }
  await startedWith($, on, saved, 0)
  const view = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const drawn = textOf(await view.drawn())
  expect(drawn).toContain('First, how would you like to play?')
  for (const row of ['Type of play', 'full story', 'sandbox', 'idle', 'Mons on show', 'Wild mons hit back', 'Mons can faint', 'Items, Eggs, presents, quests']) expect(drawn).toContain(row)
  const modes = async () => (await view.drawn({ in: 'welcome-mode' })).children.map((b) => (b.props ?? b).label)
  expect(await modes()).toEqual(['● Trainer (recommended)', '○ Free', '○ Cozy'])
  await view.press({ key: 'welcome-mode-cozy', in: 'welcome-mode' })
  expect(await modes()).toEqual(['○ Trainer (recommended)', '○ Free', '● Cozy'])
  // Saved only with the partner, so a session starting before then starts the welcome again
  expect(saved.mode).toBe('trainer')
  // Still choosing, and Cozy mode's short welcome goes straight to the partner
  await view.press({ key: 'welcome-next-oak', in: 'welcome-next' })
  expect(textOf(await view.drawn())).toContain('Now choose your partner: one of the three, or any mon below!')
  await view.press({ key: 'starter-pick-bulbasaur', in: 'starters' })
  expect(saved.mon).toBe('bulbasaur')
  expect(saved.mode).toBe('cozy')
  expect(await run($, 'bag')).toMatch(/set aside in Cozy mode/)
})

test('Cozy mode sets fights, fainting, items, Eggs, presents, and quests aside without touching the save, and Trainer mode finds them as they were', async ($, on) => {
  const saved: Record<string, any> = {
    mode: 'cozy', mon: 'pidgey', stats: { pidgey: { xp: 216, caught: true } }, trainerLevel: 10,
    bag: { Potion: 2 }, egg: { ...PIDGEY_EGG }, presents: [{ event: 'Halloween' }], foesFight: true, questing: true,
  }
  const before = structuredClone(saved)
  await startedWith($, on, saved, 0)
  const aside = (things: string) => things + ' are set aside in Cozy mode. /pokemon mode trainer brings them back as they were.'
  expect(await run($, 'bag')).toBe(aside('Items'))
  expect(await run($, 'use potion')).toBe(aside('Items'))
  expect(await run($, 'hatch')).toBe(aside('Eggs'))
  expect(await run($, 'open')).toBe(aside('Presents'))
  expect(await run($, 'gift')).toBe(aside('Mystery boxes'))
  expect(await run($, 'redeem ABCD-EFGH-JKMN-PQRS')).toBe(aside('Mystery boxes'))
  expect(await run($, 'quests')).toBe(aside('Quests'))
  expect(await run($, 'foes')).toBe('Wild mons never hit back in Cozy mode.')
  expect(await run($, 'mode')).toMatch(/^Cozy mode is on: any mon/)
  for (const key of ['bag', 'egg', 'presents', 'foesFight', 'questing']) expect(saved[key]).toEqual(before[key])
  expect(await run($, 'mode trainer')).toBe('Trainer mode is on: you show only the mons in your box.')
  expect(await run($, 'bag')).toContain('Potion ×2')
  expect(await run($, 'hatch')).not.toContain('Cozy')
  expect(await run($, 'quests')).not.toContain('Cozy')
})

test('in Cozy mode Settings leaves out what it sets aside, and the pane\'s top row has no Bag, Journal, or Card', async ($, on) => {
  await startedWith($, on, { mode: 'cozy', mon: 'pidgey', stats: { pidgey: { xp: 216 } }, paneButtons: true, settingsFolded: [] }, 0)
  const settings = await $.ui.mount({ ...PANE, requestId: 'settings', surface: 'desktop' })
  const drawn = textOf(await settings.drawn())
  expect(drawn).toContain('Mode')
  for (const gone of ['🏆 Difficulty', '🥊 Wild mons hit back', '💀 Nuzlocke', 'Three small goals a day, like catching a Water type, each paying an item and all three a Rare Candy too']) expect(drawn).not.toContain(gone)
  expect((await settings.drawn({ in: 'setting-mode' })).children.map((b) => (b.props ?? b).label)).toEqual(['○ Trainer (recommended)', '○ Free', '● Cozy'])
  const pane = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const find = (node, wanted) => {
    if (!node || typeof node !== 'object') return null
    if (wanted(node)) return node
    for (const child of node.children ?? node.props?.children ?? []) {
      const hit = find(child, wanted)
      if (hit) return hit
    }
    return null
  }
  const row = find(await pane.drawn(), (n) => n.type === 'Client' && (n.props ?? n).key === 'card')
  expect((row.props ?? row).props.buttons.map((b) => b.label)).toEqual(['📕 Pokédex', '📦 Box', '⚙ Settings', '⌃'])
})

test("in Cozy mode a wild mon arriving goes untoasted, with the tip worded for Cozy mode's auto catch", async ($, on) => {
  const toasts = toastsOf(on)
  const saved: Record<string, any> = { mode: 'cozy', tutorial: true, guided: true, debug: true, wander: false, mon: 'pidgey', stats: { pidgey: { xp: 216, caught: true } } }
  const { clock } = await startedWith($, on, saved, 0)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  await clock.advance(1000)
  expect(await run($, 'wild rattata')).toBe('A wild Rattata is on its way.')
  await clock.advance(10000)
  // A plain wild mon is a small toast, which Cozy mode leaves out; the tip still comes
  expect(toasts.filter((t) => t.startsWith('A wild Rattata'))).toHaveLength(0)
  expect(toasts.some((t) => t.startsWith('💡 Your work wears wild mons down. Once one is worn out, /pokemon catch throws a ball, and with /pokemon autocatch on, one is thrown for you.'))).toBe(true)
  expect(saved.tipsSeen).toEqual(['wild'])
})

test('the mode waits for a present to finish opening, then Cozy sets the rest aside, an item found in it waiting in the bag', async ($, on) => {
  const saved: Record<string, any> = { mode: 'trainer', trainerLevel: 10, mon: 'pidgey', stats: { pidgey: { xp: 216, caught: true } }, egg: { ...PIDGEY_EGG }, presents: [{ event: 'Halloween' }, { event: 'Winter' }] }
  const { clock } = await startedWith($, on, saved, 0)
  expect(await run($, 'open')).toBe('You untie the ribbon...')
  expect(await run($, 'mode cozy')).toBe('Wait for the present to finish opening.')
  await clock.advance(8000)
  expect(await run($, 'mode cozy')).toMatch(/^Cozy mode is on/)
  // The present opened gave what was inside, and the other waits in the save
  expect(saved.presents).toEqual([{ event: 'Winter' }])
  expect(Object.keys(saved.bag ?? {})).toHaveLength(1)
  expect(saved.egg).toEqual(PIDGEY_EGG)
})

test('in Cozy mode a Lucky Egg\'s turns wait, a stone\'s evolution needs no stone, and Nuzlocke waits', async ($, on) => {
  hooksForTurns(on)
  const saved: Record<string, any> = { mode: 'cozy', mon: 'pikachu', stats: { pikachu: { xp: 8000, caught: true } }, lucky: 5, bag: { 'Thunder Stone': 1 } }
  await startedWith($, on, saved, 0)
  await answer($)
  expect(saved.lucky).toBe(5)
  expect(await run($, 'evolve raichu')).toBe('Pikachu evolves without a Thunder Stone, as Cozy mode lets it.')
  expect(saved.bag).toEqual({ 'Thunder Stone': 1 })
  expect(await run($, 'nuzlocke')).toBe('Difficulty settings are set aside in Cozy mode. /pokemon mode trainer brings them back as they were.')
  expect(saved.nuzlocke).toBeUndefined()
})

test('a mode another session switched to reaches this one', async ($, on) => {
  const saved: Record<string, any> = { mode: 'trainer', trainerLevel: 10, mon: 'pidgey', stats: { pidgey: { xp: 216, caught: true } }, bag: { Potion: 1 } }
  const { clock } = await startedWith($, on, saved, 0)
  expect(await run($, 'bag')).toContain('Potion ×1')
  saved.mode = 'cozy'
  await clock.advance(11000)
  expect(await run($, 'bag')).toMatch(/set aside in Cozy mode/)
})

test("an Everstone held holds the evolution back in Cozy mode too, as an evolution can't be taken back", async ($, on) => {
  const saved: Record<string, any> = { mode: 'cozy', mon: 'charmander', stats: { charmander: { xp: 4096, caught: true, everstone: true } } }
  await startedWith($, on, saved, 0)
  expect(await run($, 'stats')).toContain("An Everstone, so it won't evolve")
  expect(await run($, 'evolve charmeleon')).toBe("Charmander holds an Everstone, so it won't evolve. /pokemon use everstone takes it back.")
  await run($, 'mode trainer')
  expect(await run($, 'evolve charmeleon')).toBe("Charmander holds an Everstone, so it won't evolve. /pokemon use everstone takes it back.")
})

test('you walk onto the strip with a coffee the first turn of a morning and a torch of an evening, once a day each, and walk off after', async () => {
  const at = (hour) => new Date(2026, 10, 6, hour).getTime()
  expect([3, 7, 13, 21].map((hour) => walkKindAt(at(hour)))).toEqual([null, 'coffee', null, 'torch'])
  const store: Record<string, any> = {}
  const $ = { store: { get: async (key) => store[key], set: async (key, value) => { store[key] = value } } }
  Object.assign(S, { cozy: false, nowMs: at(7), tick: 0, trainerCalls: [], trainerWalk: null, walksHad: null, choosing: false, maxRows: Infinity, look: DEFAULT_LOOK, x: 30, columns: 60, mon: 'pikachu', visitor: null, wild: null, attack: null })
  await callTrainerWalk($)
  expect(S.trainerCalls.map((c) => c.kind)).toEqual(['coffee'])
  expect(store.trainerWalks).toEqual({ coffee: '2026-11-06' })
  stepTrainerWalk()
  expect(S.trainerWalk).toMatchObject({ kind: 'coffee', stop: 15 })
  // The walk over, it's gone, and the morning brings no second one
  S.tick = 10000
  stepTrainerWalk()
  expect(S.trainerWalk).toBeNull()
  await callTrainerWalk($)
  expect(S.trainerCalls).toEqual([])
  S.nowMs = at(21)
  await callTrainerWalk($)
  expect(S.trainerCalls.map((c) => c.kind)).toEqual(['torch'])
})

test('a badge won brings you over for a high five, the mon hopping as it lands, and a legend caught raises its ball', () => {
  Object.assign(S, { cozy: false, tick: 0, look: DEFAULT_LOOK, x: 30, columns: 60, mon: 'pikachu', visitor: null, wild: null, attack: null, trainerWalk: null, trainerCalls: [], choosing: false, hopStart: -100 })
  callTrainerScene('highfive')
  stepTrainerWalk()
  expect(S.trainerWalk).toMatchObject({ kind: 'highfive', stop: 15 })
  for (; S.tick < 200 && !S.trainerWalk.hopped; S.tick++) stepTrainerWalk()
  expect(S.hopStart).toBeGreaterThan(0)
  for (; S.trainerWalk && S.tick < 2000; S.tick++) stepTrainerWalk()
  expect(S.trainerWalk).toBeNull()
  callForCaught({ mon: 'pidgey', variant: 'default' }, false)
  expect(S.trainerCalls).toEqual([])
  callForCaught({ mon: 'mewtwo', variant: 'default', ball: 'Master Ball' }, false)
  expect(S.trainerCalls).toMatchObject([{ kind: 'catch', legend: true, ball: { top: 0x8a3ab8 } }])
})

test('through a battle with a trainer you stand beside the mon cheering, and walk off as it ends', () => {
  Object.assign(S, { cozy: false, tick: 0, look: DEFAULT_LOOK, x: 30, columns: 60, mon: 'pikachu', visitor: null, attack: null, trainerWalk: null, trainerCalls: [], choosing: false, wild: { trainer: { key: 'brock', index: 0 }, phase: 'battle' } })
  stepTrainerWalk()
  // Half behind the mon at its home, where it fights, past its right, as the foe takes its left
  expect(S.trainerWalk).toMatchObject({ kind: 'cheer' })
  expect(S.trainerWalk.stop).toBeGreaterThan(homeX())
  for (; S.tick < 3000; S.tick++) stepTrainerWalk()
  expect(S.trainerWalk?.kind).toBe('cheer')
  S.wild = null
  stepTrainerWalk()
  expect(S.trainerWalk.stay).toBeGreaterThan(0)
  for (const end = S.tick + 2000; S.trainerWalk && S.tick < end; S.tick++) stepTrainerWalk()
  expect(S.trainerWalk).toBeNull()
})

test('what is next to earn: the outfits nearest their goals, most of the way first, with how far along each is', () => {
  Object.assign(S, { trainerLevel: 3, gyms: { brock: {} }, streakBest: 9, nowMs: Date.now(), stats: {}, cozy: false, outfitFacts: null })
  expect(nextToEarn(3).map((n) => [n.name, n.have, n.need])).toEqual([
    ['Pink, teal, and grey', 3, 4],
    ['A bike helmet', 9, 15],
    ['Sunglasses', 3, 6],
  ])
  // Cozy mode leaves out what it can't earn
  S.cozy = true
  S.trainerLevel = 10
  expect(nextToEarn(20).some((n) => n.goal.startsWith('Beat '))).toBe(false)
})

test("five clicks on the empty spot under the starters' buttons bring Pikachu to choose too, as Yellow gave it", async ($, on) => {
  const saved: Record<string, any> = { mode: 'trainer' }
  await startedWith($, on, saved, 0)
  const view = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await view.press({ key: 'welcome-next-oak', in: 'welcome-next' })
  await view.post({ trainerName: '' }, { in: 'trainer-name' })
  await view.press({ key: 'welcome-next-look', in: 'welcome-look-actions' })
  await view.press({ key: 'welcome-next-difficulty', in: 'welcome-next' })
  expect(await run($, 'choose pikachu')).toBe(HINT)
  // The spot is a touch layer, which posts its press as a click on it does
  for (let tap = 0; tap < 4; tap++) await view.post({ press: 'starter-secret' }, { in: 'starter-secret' })
  expect(textOf(await view.drawn())).not.toContain('Thunder Shock')
  await view.post({ press: 'starter-secret' }, { in: 'starter-secret' })
  const drawn = textOf(await view.drawn())
  expect(drawn).toContain('✨ Thunder Shock')
  expect(drawn).toContain('Electric')
  // Professor Oak wonders where it came from, and that it doesn't care for its ball
  expect(drawn).toContain('Where did that Pikachu come from?')
  // Under the three, in a row of its own
  expect(JSON.stringify(await view.drawn({ in: 'starters' }))).not.toContain('starter-pick-pikachu')
  await view.press({ key: 'starter-pick-pikachu', in: 'starter-secret-pick-button' })
  expect(saved.mon).toBe('pikachu')
  // Marked as the welcome's own, which won't go back in its ball
  expect(saved.stats.pikachu.wilful).toBe(true)
})

test('a walk comes only while the band has the rows for it, and ends as the band loses them', () => {
  // The rows for you and the mon both, so the band draws you at its own size
  const rows = Math.max(walkRows(), rowsOf('pikachu'))
  Object.assign(S, { cozy: false, tick: 0, look: DEFAULT_LOOK, x: 30, columns: 60, mon: 'pikachu', visitor: null, wild: null, attack: null, trainerWalk: null, trainerCalls: [], choosing: false, size: 'large', crew: [], maxRows: rows - 1 })
  callTrainerScene('catch')
  stepTrainerWalk()
  expect(S.trainerWalk).toBeNull()
  expect(S.trainerCalls.map((c) => c.kind)).toEqual(['catch'])
  S.maxRows = rows
  stepTrainerWalk()
  expect(S.trainerWalk).toMatchObject({ kind: 'catch' })
  S.maxRows = rows - 1
  stepTrainerWalk()
  expect(S.trainerWalk).toBeNull()
  S.maxRows = Infinity
})

test('a badge won while you cheer turns the cheer into the high five, where you stand already', () => {
  Object.assign(S, { cozy: false, tick: 0, look: DEFAULT_LOOK, x: 30, columns: 60, mon: 'pikachu', visitor: null, attack: null, trainerWalk: null, trainerCalls: [], choosing: false, hopStart: -100, maxRows: Infinity, wild: { trainer: { key: 'brock', index: 0 }, phase: 'battle' } })
  stepTrainerWalk()
  for (; S.tick < 300; S.tick++) stepTrainerWalk()
  const { start, stop } = S.trainerWalk
  S.wild = null
  callTrainerScene('highfive')
  expect(S.trainerCalls).toEqual([])
  expect(S.trainerWalk).toMatchObject({ kind: 'highfive', start, stop })
  stepTrainerWalk()
  expect(S.hopStart).toBe(S.tick)
  for (const end = S.tick + 2000; S.trainerWalk && S.tick < end; S.tick++) stepTrainerWalk()
  expect(S.trainerWalk).toBeNull()
  expect(S.tick).toBeLessThan(800)
})

test("a friend's partner or a wild mon coming sends you off the strip", () => {
  for (const coming of [{ visitor: { mon: 'eevee' } }, { wild: { mon: 'pidgey', phase: 'arriving' } }]) {
    Object.assign(S, { cozy: false, tick: 0, look: DEFAULT_LOOK, x: 30, columns: 60, mon: 'pikachu', visitor: null, wild: null, attack: null, trainerWalk: null, trainerCalls: [{ kind: 'coffee', at: 0 }], choosing: false, nowMs: new Date(2026, 10, 6, 7).getTime(), maxRows: Infinity })
    stepTrainerWalk()
    for (; S.tick < 300; S.tick++) stepTrainerWalk()
    expect(S.trainerWalk.stay).toBeUndefined()
    Object.assign(S, coming)
    stepTrainerWalk()
    expect(S.trainerWalk.stay).toBeGreaterThan(0)
    for (const end = S.tick + 2000; S.trainerWalk && S.tick < end; S.tick++) stepTrainerWalk()
    expect(S.trainerWalk).toBeNull()
    expect(S.tick).toBeLessThan(800)
  }
  Object.assign(S, { visitor: null, wild: null })
})

test("a save loaded on a day not your birthday earns no party hat, the day read as it loads", async ($, on) => {
  const now = new Date(2026, 10, 6, 12).getTime()
  const saved: Record<string, any> = { mon: 'pikachu', stats: { pikachu: { xp: 1000, met: now } }, events: true, birthday: [1, 1], outfitsTold: [] }
  await startedWith($, on, saved, now)
  expect(saved.outfitsTold).not.toContain('birthday')
})

test('a save loaded on your birthday earns the party hat as it loads', async ($, on) => {
  const now = new Date(2026, 10, 6, 12).getTime()
  const saved: Record<string, any> = { mon: 'pikachu', stats: { pikachu: { xp: 1000, met: now } }, events: true, birthday: [11, 6], outfitsTold: [] }
  await startedWith($, on, saved, now)
  expect(saved.outfitsTold).toContain('birthday')
})

test("a high five or a ball raised goes ahead of the day's walk still waiting, which keeps its turn after it", () => {
  const morning = new Date(2026, 10, 6, 9).getTime()
  Object.assign(S, { cozy: false, nowMs: morning, tick: 0, look: DEFAULT_LOOK, x: 30, columns: 60, mon: 'pikachu', visitor: null, attack: null, trainerWalk: null, choosing: false, maxRows: Infinity, wild: { mon: 'pidgey', phase: 'arriving' }, trainerCalls: [{ kind: 'coffee', at: morning }] })
  callTrainerScene('highfive')
  callTrainerScene('catch')
  expect(S.trainerCalls.map((c) => c.kind)).toEqual(['highfive', 'catch', 'coffee'])
  S.wild = null
  stepTrainerWalk()
  expect(S.trainerWalk.kind).toBe('highfive')
  expect(S.trainerCalls.map((c) => c.kind)).toEqual(['catch', 'coffee'])
})

test("a call goes stale once its moment has passed: a high five or a ball raised after a while, the day's walk with its hours", () => {
  const morning = new Date(2026, 10, 6, 11, 59).getTime()
  Object.assign(S, { cozy: false, nowMs: morning, tick: 0, look: DEFAULT_LOOK, x: 30, columns: 60, mon: 'pikachu', visitor: null, attack: null, trainerWalk: null, choosing: false, maxRows: Infinity, wild: { mon: 'pidgey', phase: 'arriving' }, trainerCalls: [{ kind: 'coffee', at: morning }] })
  callTrainerScene('catch')
  stepTrainerWalk()
  expect(S.trainerCalls.map((c) => c.kind)).toEqual(['catch', 'coffee'])
  // Noon ends the morning's walk, and the ball raised waits no more than its while
  S.nowMs = morning + 60 * 1000
  stepTrainerWalk()
  expect(S.trainerCalls.map((c) => c.kind)).toEqual(['catch'])
  S.nowMs = morning + SCENE_WAIT_MS
  stepTrainerWalk()
  expect(S.trainerCalls).toEqual([])
  S.wild = null
  stepTrainerWalk()
  expect(S.trainerWalk).toBeNull()
})

test('the welcome keeps the walks away, a look made in it or not', async () => {
  const store: Record<string, any> = {}
  const $ = { store: { get: async (key) => store[key], set: async (key, value) => { store[key] = value } } }
  Object.assign(S, { cozy: false, nowMs: new Date(2026, 10, 6, 7).getTime(), tick: 0, look: DEFAULT_LOOK, x: 30, columns: 60, mon: 'pikachu', visitor: null, wild: null, attack: null, trainerWalk: null, trainerCalls: [], walksHad: null, maxRows: Infinity, choosing: true })
  await callTrainerWalk($)
  callTrainerScene('highfive')
  stepTrainerWalk()
  expect([S.trainerCalls, S.trainerWalk, store.trainerWalks]).toEqual([[], null, undefined])
  S.choosing = false
})

test('a partner chosen with no look made, as the terminal chooses, has Professor Oak ask for one', async ($, on) => {
  const saved: Record<string, any> = { mode: 'trainer', trainerLook: null }
  await startedWith($, on, saved, 0)
  await run($, 'choose charmander')
  // After the welcome's last word
  expect(saved.oakNews).toEqual(['lore:farewell-trainer', 'lore:look'])
})

test("Next pressed twice moves the welcome on once, the difficulty still asked", async ($, on) => {
  const saved: Record<string, any> = { mode: 'trainer' }
  await startedWith($, on, saved, 0)
  const view = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await view.press({ key: 'welcome-next-oak', in: 'welcome-next' })
  await view.post({ trainerName: '' }, { in: 'trainer-name' })
  await Promise.all([view.press({ key: 'welcome-next-look', in: 'welcome-look-actions' }), view.press({ key: 'welcome-next-look', in: 'welcome-look-actions' })])
  expect(textOf(await view.drawn())).toContain('How hard should your journey be?')
})

test('two turns starting together call the day\'s walk once', async () => {
  const store: Record<string, any> = {}
  const $ = { store: { get: async (key) => store[key], set: async (key, value) => { store[key] = value } } }
  Object.assign(S, { cozy: false, nowMs: new Date(2026, 10, 6, 7).getTime(), look: DEFAULT_LOOK, x: 30, columns: 60, mon: 'pikachu', maxRows: Infinity, trainerWalk: null, trainerCalls: [], walksHad: null, choosing: false })
  await Promise.all([callTrainerWalk($), callTrainerWalk($)])
  expect(S.trainerCalls.map((c) => c.kind)).toEqual(['coffee'])
})

test('a strip with room beside the mon on neither side keeps the trainer away, the call waiting', () => {
  Object.assign(S, { cozy: false, nowMs: new Date(2026, 10, 6, 9).getTime(), tick: 0, look: DEFAULT_LOOK, x: 3, columns: 30, mon: 'pikachu', visitor: null, wild: null, attack: null, trainerWalk: null, choosing: false, maxRows: Infinity, trainerCalls: [] })
  callTrainerScene('catch')
  stepTrainerWalk()
  expect(S.trainerWalk).toBeNull()
  expect(S.trainerCalls.map((c) => c.kind)).toEqual(['catch'])
  S.columns = 60
  stepTrainerWalk()
  expect(S.trainerWalk).toMatchObject({ kind: 'catch' })
  expect(S.trainerWalk.stop + 12).toBeLessThanOrEqual(60)
})

test("a session whose band can't show the walk leaves the day's walk to the others", async () => {
  const store: Record<string, any> = {}
  const $ = { store: { get: async (key) => store[key], set: async (key, value) => { store[key] = value } } }
  Object.assign(S, { cozy: false, nowMs: new Date(2026, 10, 6, 7).getTime(), look: DEFAULT_LOOK, x: 30, columns: 60, mon: 'pikachu', trainerWalk: null, trainerCalls: [], walksHad: null, choosing: false, maxRows: walkRows() - 1 })
  await callTrainerWalk($)
  expect([S.trainerCalls, store.trainerWalks]).toEqual([[], undefined])
  S.maxRows = Infinity
})

test('a walk already walking out goes on walking out as a wild mon comes, and a badge then brings the high five after it', () => {
  Object.assign(S, { cozy: false, nowMs: new Date(2026, 10, 6, 9).getTime(), tick: 0, look: DEFAULT_LOOK, x: 30, columns: 60, mon: 'pikachu', visitor: null, wild: null, attack: null, choosing: false, maxRows: Infinity, trainerCalls: [], trainerWalk: { kind: 'coffee', start: 0, stop: 15 } })
  for (; S.tick < 3000; S.tick++) {
    stepTrainerWalk()
    const at = walkAt(S.trainerWalk, S.tick)
    if (at.facing === 'left' && at.x < 15) break
  }
  const before = walkAt(S.trainerWalk, S.tick).x
  expect(before).toBeLessThan(15)
  S.wild = { mon: 'pidgey', phase: 'arriving' }
  stepTrainerWalk()
  S.tick++
  expect(walkAt(S.trainerWalk, S.tick).x).toBeLessThanOrEqual(before)
  // A cheer walking out after its battle turns into no high five; the high five comes after it
  Object.assign(S, { cozy: false, tick: 0, wild: { trainer: { key: 'brock', index: 0 }, phase: 'battle' }, trainerWalk: null, trainerCalls: [] })
  stepTrainerWalk()
  for (; S.tick < 400; S.tick++) stepTrainerWalk()
  S.wild = null
  for (const end = S.tick + 20; S.tick < end; S.tick++) stepTrainerWalk()
  callTrainerScene('highfive')
  expect(S.trainerWalk.kind).toBe('cheer')
  expect(S.trainerCalls.map((c) => c.kind)).toEqual(['highfive'])
})

test("a Pikachu start keeps its rival, a starter caught after it changing nothing", () => {
  expect(firstStarter({ pikachu: { caught: 1 }, bulbasaur: { caught: 2 } })).toBe('pikachu')
  expect(firstStarter({ charmander: { caught: 1 }, pikachu: { caught: 2 } })).toBe('charmander')
})

test('a partner chosen twice at once is chosen once', async ($, on) => {
  const saved: Record<string, any> = { mode: 'trainer' }
  await startedWith($, on, saved, 0)
  const replies = await Promise.all([run($, 'choose charmander'), run($, 'choose squirtle')])
  expect(Object.keys(saved.stats)).toEqual(['charmander'])
  expect(replies[1]).toBe('You chose your partner already. /pokemon box lists your mons.')
})

test('spaces run together in a command read as one', async ($, on) => {
  await startedWith($, on, { mon: 'pikachu', stats: { pikachu: { xp: 1000, caught: true } } }, 0)
  const doubled = await run($, 'toasts  important')
  expect(doubled).not.toContain('Unknown option')
  expect(doubled).toBe(await run($, 'toasts important'))
})

test('a new save leaves its evolutions for you to start, autoevolve off till turned on', async ($, on) => {
  await startedWith($, on, { autoEvolve: null, mon: 'pikachu', stats: { pikachu: { xp: 1000, caught: true } } }, 0)
  expect(await run($, 'autoevolve')).toBe('Pikachu evolves on its own once idle at its evolution level.')
})

const DAY_MS = 24 * 60 * 60 * 1000
const MONDAY = new Date(2026, 10, 9, 9).getTime()

test('early in the week Professor Oak calls about the week gone by, once, on one of its first five turns', async ($, on) => {
  hooksForTurns(on)
  const saved: Record<string, any> = {
    mon: 'pikachu',
    stats: { pikachu: { xp: 1000, caught: true } },
    dex: { pikachu: { seen: MONDAY - 3 * DAY_MS, caught: MONDAY - 3 * DAY_MS }, rattata: { seen: MONDAY - 20 * DAY_MS, caught: MONDAY - 20 * DAY_MS } },
  }
  await startedWith($, on, saved, MONDAY)
  for (let turn = 0; turn < 6; turn++) await answer($)
  const calls = (saved.oakNews ?? []).filter((news) => String(news).startsWith('call:'))
  expect(calls).toHaveLength(1)
  expect(calls[0]).toMatch(/^call:2026-11-09:1:2:/)
  expect(saved.oakCall).toMatchObject({ week: '2026-11-09', told: true })
  expect(saved.oakNotes.map((n) => n.text)).toContainEqual(expect.stringMatching(/^📞 Ah, 1 new kind last week, 2 in all! Good going\./))
})

test('the Pokédex is rated as its count passes 10, 25, 50, 75, 100, 125, and 151, a save past some hearing the highest alone', async ($, on) => {
  const caught = Object.fromEntries(DEX.slice(0, 80).map((key) => [key, { seen: 1, caught: 1 }]))
  const saved: Record<string, any> = { mon: 'pikachu', stats: { pikachu: { xp: 1000, caught: true } }, dex: caught }
  const { clock } = await startedWith($, on, saved, MONDAY)
  await clock.advance(31000)
  // Told in a toast in a terminal, once the session settles, and kept in his notes
  expect(oakSaid(saved).filter((said) => / kinds?!/.test(said))).toEqual([expect.stringMatching(/^75 kinds!/)])
  expect(saved.dexRated).toBe(75)
  expect(await run($, 'oak')).toMatch(/^Professor Oak's notes, newest first:\n  11-09 09:0\d  75 kinds! That's half of Kanto\./)
})

test("/pokemon oak says when Professor Oak has told nothing yet, his news coming in toasts in a terminal", async ($, on) => {
  await startedWith($, on, { mon: 'pikachu', stats: { pikachu: { xp: 1000, caught: true } } }, 0)
  expect(await run($, 'oak')).toBe('Professor Oak has told you nothing yet. His news comes in a toast as you play, and waits here for you.')
})

test("the welcome's top right corner switches the language, Professor Oak speaking Polish at once", async ($, on) => {
  const saved: Record<string, any> = { mode: 'trainer' }
  await startedWith($, on, saved, 0)
  const view = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(JSON.stringify(await view.drawn())).toContain('"label":"○ Polski"')
  await view.press({ key: 'setting:language pl', in: 'welcome-language' })
  expect(saved.language).toBe('pl')
  const shown = textOf(await view.drawn())
  expect(shown).toContain('Witaj w świecie Pokémonów!')
  expect(JSON.stringify(await view.drawn())).toContain('"label":"○ English"')
})

test('a trainer named Ash overslept the three: Professor Oak says they are gone, then owns up to the one left, a Pikachu', { timeoutMs: 60000 }, async ($, on) => {
  hooksForTurns(on)
  const saved: Record<string, any> = { mode: 'trainer' }
  const { clock } = await startedWith($, on, saved, 0)
  const view = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await view.press({ key: 'welcome-next-oak', in: 'welcome-next' })
  await view.post({ trainerName: 'Ash' }, { in: 'trainer-name' })
  await view.press({ key: 'welcome-next-look', in: 'welcome-look-actions' })
  await view.press({ key: 'welcome-next-difficulty', in: 'welcome-next' })
  // The three are gone, and none of them is there to pick
  const late = textOf(await view.drawn())
  expect(late).toContain('I am afraid you overslept')
  // Oak speaks to the Ash already, so his word for the name gives way
  expect(late).not.toContain('Nice to meet you, Ash!')
  expect(late).not.toContain('Now choose your partner!')
  expect(JSON.stringify(await view.drawn())).not.toContain('starter-pick-squirtle')
  // Their three places stand empty while he says they are gone
  expect(JSON.stringify(await view.drawn())).toContain('◌')
  // A moment on, the one left
  await clock.advance(7000)
  const left = textOf(await view.drawn())
  expect(left).toContain('there is one more')
  expect(JSON.stringify(await view.drawn())).toContain('starter-pick-pikachu')
  // And the empty places go with his word for them: the row is the one left's own
  expect(JSON.stringify(await view.drawn())).not.toContain('◌')
  await view.press({ key: 'starter-pick-pikachu', in: 'starter-secret-pick' })
  expect(saved.mon).toBe('pikachu')
  // The one left is the welcome's own too
  expect(saved.stats.pikachu.wilful).toBe(true)
})

test('an Ash is told he overslept in the language picked, Polish too', { timeoutMs: 60000 }, async ($, on) => {
  hooksForTurns(on)
  const saved: Record<string, any> = { mode: 'trainer', language: 'pl' }
  const { clock } = await startedWith($, on, saved, 0)
  const view = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await view.press({ key: 'welcome-next-oak', in: 'welcome-next' })
  await view.post({ trainerName: 'Ash' }, { in: 'trainer-name' })
  await view.press({ key: 'welcome-next-look', in: 'welcome-look-actions' })
  await view.press({ key: 'welcome-next-difficulty', in: 'welcome-next' })
  // His word for it, and the one left a moment on, both in Polish: these two lines reach t()
  // through a table, which the PL check cannot follow
  expect(textOf(await view.drawn())).toContain('Obawiam się, że zaspałeś')
  await clock.advance(7000)
  const left = textOf(await view.drawn())
  expect(left).toContain('został jeszcze jeden')
  expect(left).not.toContain('there is one more')
})

test('an Ash in Free mode oversleeps nothing: the three are there and every mon under them, as the mode has it', { timeoutMs: 60000 }, async ($, on) => {
  hooksForTurns(on)
  const saved: Record<string, any> = { mode: 'trainer', mon: null, stats: null }
  const { clock } = await startedWith($, on, saved, 0)
  const view = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await view.press({ key: 'welcome-mode-free', in: 'welcome-mode' })
  await view.press({ key: 'welcome-next-oak', in: 'welcome-next' })
  await view.press({ key: 'welcome-next-open', in: 'welcome-next' })
  await view.post({ trainerName: 'Ash' }, { in: 'trainer-name' })
  await view.press({ key: 'welcome-next-look', in: 'welcome-look-actions' })
  await view.press({ key: 'welcome-next-difficulty', in: 'welcome-next' })
  await clock.advance(7000)
  const drawn = JSON.stringify(await view.drawn())
  expect(textOf(await view.drawn())).not.toContain('overslept')
  expect(drawn).toContain('starter-pick-squirtle')
  expect(drawn).toContain('welcome-any-next')
  expect(drawn).not.toContain('starter-pick-pikachu')
  // And any mon is his, as the mode promises
  expect(await run($, 'choose eevee')).not.toContain('overslept')
  expect(saved.mon).toBe('eevee')
})

test('a trainer renamed away from Ash takes the three back, with no Pikachu among them', { timeoutMs: 60000 }, async ($, on) => {
  hooksForTurns(on)
  const saved: Record<string, any> = { mode: 'trainer' }
  const { clock } = await startedWith($, on, saved, 0)
  const view = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await view.press({ key: 'welcome-next-oak', in: 'welcome-next' })
  await view.post({ trainerName: 'Ash' }, { in: 'trainer-name' })
  await view.press({ key: 'welcome-next-look', in: 'welcome-look-actions' })
  await view.press({ key: 'welcome-next-difficulty', in: 'welcome-next' })
  await clock.advance(7000)
  expect(JSON.stringify(await view.drawn())).toContain('starter-pick-pikachu')
  // Back to the name, renamed: the three are back and Pikachu is not among them
  await view.press({ key: 'welcome-back-starter', in: 'welcome-back' })
  await view.press({ key: 'welcome-back-difficulty', in: 'welcome-back' })
  await view.press({ key: 'welcome-back-look', in: 'welcome-back' })
  await view.post({ trainerName: 'Red' }, { in: 'trainer-name' })
  await view.press({ key: 'welcome-next-look', in: 'welcome-look-actions' })
  await view.press({ key: 'welcome-next-difficulty', in: 'welcome-next' })
  await clock.advance(1000)
  const again = JSON.stringify(await view.drawn())
  expect(again).toContain('starter-pick-squirtle')
  expect(again).not.toContain('starter-pick-pikachu')
})

test('a Pikachu found by the taps goes with the three when its trainer is renamed Ash, and comes back when Oak owns up', { timeoutMs: 60000 }, async ($, on) => {
  hooksForTurns(on)
  const saved: Record<string, any> = { mode: 'trainer' }
  const { clock } = await startedWith($, on, saved, 0)
  const view = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await view.press({ key: 'welcome-next-oak', in: 'welcome-next' })
  await view.post({ trainerName: 'Red' }, { in: 'trainer-name' })
  await view.press({ key: 'welcome-next-look', in: 'welcome-look-actions' })
  await view.press({ key: 'welcome-next-difficulty', in: 'welcome-next' })
  for (let tap = 0; tap < 5; tap++) await view.post({ press: 'starter-secret' }, { in: 'starter-secret' })
  expect(JSON.stringify(await view.drawn())).toContain('starter-pick-pikachu')
  // Renamed Ash: the three are gone, and the one the taps found goes with them while Oak says so
  await view.press({ key: 'welcome-back-starter', in: 'welcome-back' })
  await view.press({ key: 'welcome-back-difficulty', in: 'welcome-back' })
  await view.press({ key: 'welcome-back-look', in: 'welcome-back' })
  await view.post({ trainerName: 'Ash' }, { in: 'trainer-name' })
  await view.press({ key: 'welcome-next-look', in: 'welcome-look-actions' })
  await view.press({ key: 'welcome-next-difficulty', in: 'welcome-next' })
  await clock.advance(1000)
  const late = await view.drawn()
  expect(textOf(late)).toContain('I am afraid you overslept')
  expect(JSON.stringify(late)).not.toContain('starter-pick-pikachu')
  // None of the three may be typed for either, while he is telling you they are gone
  expect(await run($, 'choose squirtle')).toContain('overslept')
  // Oak owns up, and it is back, the only partner to be had
  await clock.advance(7000)
  expect(JSON.stringify(await view.drawn())).toContain('starter-pick-pikachu')
  expect(await run($, 'choose squirtle')).toContain('pikachu')
  await view.press({ key: 'starter-pick-pikachu', in: 'starter-secret-pick' })
  expect(saved.mon).toBe('pikachu')
})


test("the researcher's round glasses have a color of their own, offered only while they're worn; the plain ones are sunglasses", () => {
  const specs = { ...DEFAULT_LOOK, extra: 'specs' }
  expect(DEFAULT_LOOK.specsColor).toBe('yellow')
  expect([partShows('specsColor', DEFAULT_LOOK), partShows('specsColor', specs), partShows('extra', DEFAULT_LOOK)]).toEqual([false, true, true])
  expect(trainerSvg({ ...specs, specsColor: 'red' })).not.toBe(trainerSvg(specs))
  expect(trainerSvg({ ...specs, specsColor: 'red' })).toContain('#d03a2a')
  // Other glasses keep theirs, whatever the color picked
  expect(trainerSvg({ ...DEFAULT_LOOK, extra: 'glasses', specsColor: 'red' })).toBe(trainerSvg({ ...DEFAULT_LOOK, extra: 'glasses' }))
  // A look saved before the color comes in gold, as they were
  expect(lookOf({ ...DEFAULT_LOOK, specsColor: undefined, extra: 'specs' })?.specsColor).toBe('yellow')
  // The colors earned along the way open for them as for the clothes
  const colors = LOOK_PARTS.find(([part]) => part === 'specsColor')![2]
  expect(choicesOpen('specsColor', colors, []).map(([c]) => c)).not.toContain('gold')
  expect(choicesOpen('specsColor', colors, ['metals']).map(([c]) => c)).toContain('gold')
  expect(LOOK_PARTS.find(([part]) => part === 'extra')![2].find(([value]) => value === 'glasses')![1]).toBe('Sunglasses')
})

test('two looks are the same as they show, a part neither shows aside', () => {
  expect(sameLook({ ...DEFAULT_LOOK, specsColor: 'red' }, DEFAULT_LOOK)).toBe(true)
  expect(sameLook({ ...DEFAULT_LOOK, extra: 'specs', specsColor: 'red' }, { ...DEFAULT_LOOK, extra: 'specs' })).toBe(false)
  expect(sameLook({ ...DEFAULT_LOOK, top: 'suit' }, DEFAULT_LOOK)).toBe(false)
})
