import { test, expect, mock } from '../tests/kit.ts'
import { BAND, PANE, run, startedWith, THEIRS, toastsOf } from '../tests/helpers.ts'
import { movedDay } from './starters.js'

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
    'Charmander is your partner! Raise it, and catch more to show them too. When is your birthday? /pokemon birthday 07-29 saves it, for a party and a present, or /pokemon birthday skip.',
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
  // Professor Oak's greeting, your name, the difficulty, then the starters
  await view.press({ key: 'welcome-next', in: 'welcome-next' })
  expect(textOf(await view.drawn())).toContain('First, what is your name?')
  await view.post({ trainerName: '  Ash ' }, { in: 'trainer-name' })
  expect(saved.trainer).toBe('Ash')
  expect(toasts).toContain('Nice to meet you, Ash!')
  expect(textOf(await view.drawn())).toContain('How hard should your journey be?')
  await view.press({ key: 'welcome-next', in: 'welcome-next' })
  expect(textOf(await view.drawn())).toContain('Now choose your partner!')
  await view.press({ key: 'starter-pick-squirtle', in: 'starters' })
  expect(saved.mon).toBe('squirtle')
  expect(toasts.some((t) => t.startsWith('Squirtle is your partner!'))).toBe(true)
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
  expect(await run($, 'mode free')).toBe('Free mode is on: you can show any mon, and fetch more with /pokemon new.')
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
  expect(toasts.filter((t) => t.startsWith('💡 '))).toEqual(['💡 Click Charmander to pet it, and the berry by its meters feeds it. Keep both meters up and it stays happy.'])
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
  await view.press({ key: 'welcome-next', in: 'welcome-next' })
  await view.post({ trainerName: '' }, { in: 'trainer-name' })
  await view.press({ key: 'welcome-next', in: 'welcome-next' })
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

test("each starter's button stands centered under its picture, the row as wide as the grid", async ($, on) => {
  const saved: Record<string, any> = { mode: 'trainer' }
  await startedWith($, on, saved, 0)
  const view = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await view.press({ key: 'welcome-next', in: 'welcome-next' })
  await view.post({ trainerName: '' }, { in: 'trainer-name' })
  await view.press({ key: 'welcome-next', in: 'welcome-next' })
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
  for (const row of ['• Mons on show', '• Wild mons hit back', '• Mons can faint', '• Items, Eggs, quests']) expect(drawn).toContain(row)
  const modes = async () => (await view.drawn({ in: 'welcome-mode' })).children.map((b) => (b.props ?? b).label)
  expect(await modes()).toEqual(['● Trainer (recommended)', '○ Free', '○ Cozy'])
  await view.press({ key: 'welcome-mode-cozy', in: 'welcome-mode' })
  expect(await modes()).toEqual(['○ Trainer (recommended)', '○ Free', '● Cozy'])
  // Saved only with the partner, so a session starting before then starts the welcome again
  expect(saved.mode).toBe('trainer')
  // Still choosing: the name, then straight to the partner
  await view.press({ key: 'welcome-next', in: 'welcome-next' })
  await view.post({ trainerName: '' }, { in: 'trainer-name' })
  expect(textOf(await view.drawn())).toContain('Now choose your partner!')
  await view.press({ key: 'starter-pick-bulbasaur', in: 'starters' })
  expect(saved.mon).toBe('bulbasaur')
  expect(saved.mode).toBe('cozy')
  expect(await run($, 'bag')).toMatch(/set aside in Cozy mode/)
})

test('Cozy mode sets fights, fainting, items, Eggs, presents, and quests aside without touching the save, and Trainer mode finds them as they were', async ($, on) => {
  const saved: Record<string, any> = {
    mode: 'cozy', mon: 'pidgey', stats: { pidgey: { xp: 216, caught: true } },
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
  await startedWith($, on, { mode: 'cozy', mon: 'pidgey', stats: { pidgey: { xp: 216 } }, paneButtons: true }, 0)
  const settings = await $.ui.mount({ ...PANE, requestId: 'settings', surface: 'desktop' })
  const drawn = textOf(await settings.drawn())
  expect(drawn).toContain('Mode')
  for (const gone of ['🏆 Difficulty', '🥊 Wild mons hit back', '💀 Nuzlocke', "Today's three quests"]) expect(drawn).not.toContain(gone)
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

test("in Cozy mode a wild mon arriving is told, with the tip worded for Cozy mode's auto catch", async ($, on) => {
  const toasts = toastsOf(on)
  const saved: Record<string, any> = { mode: 'cozy', tutorial: true, guided: true, debug: true, wander: false, mon: 'pidgey', stats: { pidgey: { xp: 216, caught: true } } }
  const { clock } = await startedWith($, on, saved, 0)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  await clock.advance(1000)
  expect(await run($, 'wild rattata')).toBe('A wild Rattata is on its way.')
  await clock.advance(10000)
  expect(toasts.filter((t) => t.startsWith('A wild Rattata'))).toHaveLength(1)
  expect(toasts.some((t) => t.startsWith('💡 Your work wears wild mons down. Once one is worn out, Catch it with a ball, or auto catch throws one for you.'))).toBe(true)
  expect(saved.tipsSeen).toEqual(['wild'])
})

test('the mode waits for a present to finish opening, then Cozy sets the rest aside, an item found in it waiting in the bag', async ($, on) => {
  const saved: Record<string, any> = { mode: 'trainer', mon: 'pidgey', stats: { pidgey: { xp: 216, caught: true } }, egg: { ...PIDGEY_EGG }, presents: [{ event: 'Halloween' }, { event: 'Winter' }] }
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
  expect(await run($, 'nuzlocke')).toBe('No mon faints in Cozy mode, so Nuzlocke waits for another mode.')
  expect(saved.nuzlocke).toBeUndefined()
})

test('a mode another session switched to reaches this one', async ($, on) => {
  const saved: Record<string, any> = { mode: 'trainer', mon: 'pidgey', stats: { pidgey: { xp: 216, caught: true } }, bag: { Potion: 1 } }
  const { clock } = await startedWith($, on, saved, 0)
  expect(await run($, 'bag')).toContain('Potion ×1')
  saved.mode = 'cozy'
  await clock.advance(11000)
  expect(await run($, 'bag')).toMatch(/set aside in Cozy mode/)
})

test('in Cozy mode an Everstone held is left aside, so the mon evolves, and back in Trainer mode it holds again', async ($, on) => {
  const saved: Record<string, any> = { mode: 'cozy', mon: 'charmander', stats: { charmander: { xp: 4096, caught: true, everstone: true } } }
  await startedWith($, on, saved, 0)
  expect(await run($, 'stats')).toContain('An Everstone, which Cozy mode leaves aside')
  await run($, 'mode trainer')
  expect(await run($, 'evolve charmeleon')).toBe("Charmander holds an Everstone, so it won't evolve. /pokemon use everstone takes it back.")
  await run($, 'mode cozy')
  expect(await run($, 'evolve charmeleon')).toBe('You let Charmander evolve.')
})
