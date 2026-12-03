import { test, expect } from '../tests/kit.ts'
import { ANSWERED, BAND, clickSpot, inBattle, nodesOf, oakSaid, propsOf, run, startedWith as startedInTerminal, toastsOf } from '../tests/helpers.ts'
import { clientIn, mount, startedWith, textOf } from '../tests/desktop.ts'
import { NEWS } from './news.js'

// The three ways to play, each for its own player: Trainer the story, every feature met one step
// at a time; Free any mon, a guest till caught, the rest at once if you like; Cozy as idle as it
// gets, asking nothing of you
const FULL = { value: 100, at: 0 }
const answer = ($) => $.turn.complete(ANSWERED)
const labelsIn = async (view, key: string) => (await clientIn(view, key)).props.buttons.map((b) => b.label)

test('Trainer mode opens every feature with the Trainer level alone: showall is left out of its help and Settings, a choice saved in Free waiting for it', async ($, on) => {
  const { saved } = await startedWith($, on, { mode: 'trainer', showAll: true, trainerLevel: 1 })
  expect(await run($, 'bag')).toMatch(/^🔒 That opens at Trainer Lv\. 5\./)
  expect(await run($, 'help all')).not.toContain('showall')
  expect(await run($, 'settings')).not.toContain('showall')
  expect(await run($, 'showall on')).toBe('In Trainer mode every feature opens with your Trainer level. /pokemon trainer shows which.')
  expect(saved.showAll).toBe(true)
  // Free mode finds the choice as it was saved, and can change it
  expect(await run($, 'mode free')).toContain('Open everything at once in Settings')
  expect(await run($, 'help all')).toContain('showall on|off')
  expect(await run($, 'bag')).not.toMatch(/^🔒/)
  expect(await run($, 'showall off')).toBe("Features open with your Trainer level again. Settings' Trainer section shows which.")
  expect(await run($, 'bag')).toMatch(/^🔒 That opens at Trainer Lv\. 5\./)
  expect(saved.showAll).toBe(false)
})

test("Free mode's welcome asks whether the features open step by step or all at once, saved with the partner", async ($, on) => {
  const { saved } = await startedWith($, on, { mode: 'trainer', mon: null, stats: null })
  const view = await mount($, 'pokemon', 'Pokémon')
  await view.press({ key: 'welcome-mode-free', in: 'welcome-mode' })
  await view.press({ key: 'welcome-next-oak', in: 'welcome-next' })
  expect(textOf(await view.drawn())).toContain('In Free mode any mon is yours to show from the start.')
  expect(await labelsIn(view, 'welcome-open')).toEqual(['● Step by step', '○ All at once'])
  // /pokemon showall answers the welcome's choice, as the radio buttons do
  expect(await run($, 'showall on')).toBe('Every feature is open, whatever your Trainer level.')
  expect(await labelsIn(view, 'welcome-open')).toEqual(['○ Step by step', '● All at once'])
  await run($, 'showall off')
  expect(await labelsIn(view, 'welcome-open')).toEqual(['● Step by step', '○ All at once'])
  await view.press({ key: 'welcome-open-all', in: 'welcome-open' })
  expect(await labelsIn(view, 'welcome-open')).toEqual(['○ Step by step', '● All at once'])
  await view.press({ key: 'welcome-next-open', in: 'welcome-next' })
  // Not the first question any more, so no "First,"
  expect(textOf(await view.drawn())).toContain('What is your name? It goes on your Trainer Card.')
  expect(textOf(await view.drawn())).not.toContain('First, what')
  expect(saved.showAll).toBeUndefined()
  await view.post({ trainerName: '' }, { in: 'trainer-name' })
  await view.press({ key: 'welcome-next-look', in: 'welcome-look-actions' })
  await view.press({ key: 'welcome-next-difficulty', in: 'welcome-next' })
  await view.press({ key: 'starter-pick-bulbasaur', in: 'starters' })
  expect(saved.mode).toBe('free')
  expect(saved.showAll).toBe(true)
})

test("the welcome asks how the features open in Free mode alone, and showall answers as the welcome's way to play has it", async ($, on) => {
  const { saved } = await startedWith($, on, { mode: 'trainer', mon: null, stats: null })
  const view = await mount($, 'pokemon', 'Pokémon')
  expect(await run($, 'showall on')).toBe('In Trainer mode every feature opens with your Trainer level. /pokemon trainer shows which.')
  await view.press({ key: 'welcome-mode-cozy', in: 'welcome-mode' })
  await view.press({ key: 'welcome-next-oak', in: 'welcome-next' })
  expect(textOf(await view.drawn())).not.toContain('Step by step')
  // Cozy mode opens everything at once too if you like, saved with the partner
  expect(await run($, 'showall on')).toBe('Every feature is open, whatever your Trainer level.')
  expect(saved.showAll).toBeUndefined()
  await view.press({ key: 'starter-pick-bulbasaur', in: 'starters' })
  expect([saved.mode, saved.showAll]).toEqual(['cozy', true])
})

test("Cozy mode's welcome is short: from Oak's greeting straight to the partner, your trainer's look rolled for you, and no name or birthday asked", async ($, on) => {
  const { saved } = await startedWith($, on, { mode: 'trainer', mon: null, stats: null, trainerLook: null, trainer: null })
  const view = await mount($, 'pokemon', 'Pokémon')
  await view.press({ key: 'welcome-mode-cozy', in: 'welcome-mode' })
  await view.press({ key: 'welcome-next-oak', in: 'welcome-next' })
  expect(textOf(await view.drawn())).not.toContain('is your name?')
  expect(await labelsIn(view, 'starters')).toEqual(['Bulbasaur', 'Charmander', 'Squirtle'])
  await view.press({ key: 'starter-pick-bulbasaur', in: 'starters' })
  expect(saved.mode).toBe('cozy')
  expect(saved.trainerLook).toBeTruthy()
  expect(saved.trainer ?? null).toBeNull()
  expect(saved.askBirthday).toBeUndefined()
  expect(JSON.stringify(saved.oakNews ?? [])).not.toContain('lore:look')
})

test("the welcome's Back goes to the step before, past those the way to play leaves out, keeping what was picked", async ($, on) => {
  await startedWith($, on, { mode: 'trainer', mon: null, stats: null })
  const view = await mount($, 'pokemon', 'Pokémon')
  // Oak's greeting, the first step, has none, and has the theme to play in the background
  expect(await labelsIn(view, 'welcome-next')).toEqual(['Next ▸'])
  const links = async () => nodesOf(await view.drawn()).filter((n) => n.type === 'Link').map((n) => propsOf(n))
  expect(await links()).toEqual([
    { href: 'https://www.youtube.com/watch?v=JuYeHPFR3f0', label: '▶ Pokémon Intro' },
    { href: 'https://www.youtube.com/watch?v=28IlKlu57yg', label: '▶ Another take' },
  ])
  // Each language with its own
  await view.press({ key: 'setting:language pl', in: 'welcome-language' })
  expect(await links()).toEqual([
    { href: 'https://www.youtube.com/watch?v=ferXnJM0GI8', label: '▶ Pokémon Intro' },
    { href: 'https://www.youtube.com/watch?v=q_7U7POeknI', label: '▶ Inna wersja' },
  ])
  await view.press({ key: 'setting:language en', in: 'welcome-language' })
  await view.press({ key: 'welcome-mode-free', in: 'welcome-mode' })
  await view.press({ key: 'welcome-next-oak', in: 'welcome-next' })
  expect(await labelsIn(view, 'welcome-back')).toEqual(['◂ Back'])
  expect(nodesOf(await view.drawn()).some((n) => n.type === 'Link')).toBe(false)
  await view.press({ key: 'welcome-open-all', in: 'welcome-open' })
  await view.press({ key: 'welcome-next-open', in: 'welcome-next' })
  expect(textOf(await view.drawn())).toContain('What is your name?')
  await view.press({ key: 'welcome-back-name', in: 'welcome-back' })
  expect(await labelsIn(view, 'welcome-open')).toEqual(['○ Step by step', '● All at once'])
  await view.press({ key: 'welcome-back-open', in: 'welcome-back' })
  expect(await labelsIn(view, 'welcome-mode')).toContain('● Free')
  // Cozy goes from the partner straight back to Oak's greeting
  await view.press({ key: 'welcome-mode-cozy', in: 'welcome-mode' })
  await view.press({ key: 'welcome-next-oak', in: 'welcome-next' })
  expect(await labelsIn(view, 'starters')).toEqual(['Bulbasaur', 'Charmander', 'Squirtle'])
  await view.press({ key: 'welcome-back-starter', in: 'welcome-back' })
  expect(await labelsIn(view, 'welcome-mode')).toContain('● Cozy')
})

test('in Free mode a mon not caught is a guest: it grows, but stays out of the box, the Trainer XP, and the gyms, and Trainer mode shows the box again', async ($, on) => {
  const { saved } = await startedWith($, on, { mode: 'free', mon: 'pidgey', stats: { pidgey: { xp: 125, food: FULL, happiness: FULL } }, turnsTotal: 0 })
  expect(await run($, 'trainer')).toMatch(/^Trainer Lv\. 1, 0 XP/)
  expect(await run($, 'charizard')).toBe("Now showing default Charizard. It's a guest until you catch one.")
  expect(saved.mon).toBe('charizard')
  expect(saved.stats.charizard).toEqual({ guest: true })
  await answer($)
  expect(saved.stats.charizard.xp).toBeGreaterThan(0)
  expect(saved.stats.charizard.guest).toBe(true)
  expect(await run($, 'box')).not.toContain('Charizard')
  // A turn's 1 XP, and no evolved mon's 10
  expect(await run($, 'trainer')).toMatch(/^Trainer Lv\. 1, 1 XP/)
  expect(await run($, 'gym')).toBe("Leader Brock's gym opens once one of your mons reaches Lv. 12.")
  await run($, 'pidgey')
  expect(await run($, 'party add charizard')).toContain("isn't in your box")
  expect(await run($, 'trade charizard')).toContain("isn't in your box")
  await run($, 'charizard')
  expect(saved.stats.charizard.guest).toBe(true)
  // Trainer mode puts the box's best on show, and never the guest
  await run($, 'mode trainer')
  expect(saved.mon).toBe('pidgey')
  expect(await run($, 'charizard')).toContain("Charizard isn't in your box.")
})

const hasShow = async (view) => nodesOf(await view.drawn()).some((n) => n.type === 'Client' && (n.key ?? propsOf(n).key) === 'dex-show')
test('a Pokédex entry of a mon seen has a Show button in Free and Cozy mode, its mon a guest, but not in Trainer mode', async ($, on) => {
  on('http.fetch', () => ({ value: { status: 500, ok: false, headers: {}, text: '' } }))
  const { saved, clock } = await startedWith($, on, { mode: 'free', dex: { charmander: { seen: 1 } } })
  const view = await mount($, 'pokedex', 'Pokédex')
  // One never seen has none
  await clickSpot(view, 'dex-pick-bulbasaur')
  await clock.advance(100)
  expect(await hasShow(view)).toBe(false)
  await clickSpot(view, 'dex-pick-charmander')
  await clock.advance(100)
  expect(await labelsIn(view, 'dex-show')).toEqual(['Show'])
  await view.press({ key: 'dex-show-charmander', in: 'dex-show' })
  expect(saved.mon).toBe('charmander')
  expect(saved.stats.charmander).toEqual({ guest: true })
  await run($, 'mode trainer')
  await clickSpot(view, 'dex-pick-charmander')
  await clock.advance(100)
  expect(await hasShow(view)).toBe(false)
})

test('Cozy mode keeps its own autos and auto evolve, on till turned off there, a choice in another mode never reaching it', async ($, on) => {
  const saved: Record<string, any> = { mode: 'trainer', mon: 'abra', stats: { abra: { xp: 125 } }, autoCatch: false, autoFeed: false, autoEvolve: false }
  await startedInTerminal($, on, saved, 0)
  expect(await run($, 'settings')).toMatch(/autocatch\s+off/)
  expect(await run($, 'settings')).toMatch(/autoevolve\s+off/)
  await run($, 'mode cozy')
  const cozy = await run($, 'settings')
  expect(cozy).toMatch(/autocatch\s+on/)
  expect(cozy).toMatch(/autofeed\s+on/)
  expect(cozy).toMatch(/autoevolve\s+on/)
  expect(await run($, 'autopet')).toMatch(/^Auto pet is off/)
  expect(await run($, 'autofeed')).toMatch(/^Auto feed is off/)
  expect(await run($, 'autofeed')).toBe('Auto feed is on: a hungry mon eats a berry by itself, up to a berry short of full. That last berry is yours to give.')
  expect(saved.cozyAutos).toEqual({ pet: false, feed: true })
  expect(saved.autoPet).toBeUndefined()
  // Back in Trainer mode, its own choices as they were
  await run($, 'mode trainer')
  const trainer = await run($, 'settings')
  expect(trainer).toMatch(/autocatch\s+off/)
  expect(trainer).toMatch(/autopet\s+off/)
  expect(trainer).toMatch(/autoevolve\s+off/)
  await run($, 'mode cozy')
  expect(await run($, 'settings')).toMatch(/autopet\s+off/)
})

test('in Cozy mode a mon that waited at its level for you evolves on its own, in front of you', { timeoutMs: 30000 }, async ($, on) => {
  const toasts = toastsOf(on)
  const saved: Record<string, any> = { mode: 'cozy', mon: 'charmander', autoEvolve: false, stats: { charmander: { xp: 17 ** 3, food: FULL, happiness: FULL } } }
  const { clock } = await startedInTerminal($, on, saved, 0)
  await clock.advance(20000)
  expect(toasts).toContain('Congratulations! Your Charmander evolved into Charmeleon!')
  expect(saved.mon).toBe('charmeleon')
})

test('in Cozy mode a mon fainted in another mode goes to a Pokémon Center on its own, and a toast says so', { timeoutMs: 30000 }, async ($, on) => {
  const toasts = toastsOf(on)
  const fainted = { value: 0, at: 0 }
  const saved: Record<string, any> = { mode: 'cozy', mon: 'abra', stats: { abra: { xp: 1000, food: fainted, happiness: fainted, fainted: { ms: 0, at: 0 } } } }
  const { clock } = await startedInTerminal($, on, saved, 0)
  for (let k = 0; k < 20 && !saved.stats.abra.healing; k++) await clock.advance(5000)
  expect(saved.stats.abra.healing).toBeTruthy()
  expect(toasts.some((t) => t.startsWith('Abra is taken to a Pokémon Center, and will be back on its feet in'))).toBe(true)
  await clock.advance(2 * 60 * 1000)
  expect(saved.stats.abra.fainted).toBeUndefined()
  expect(saved.journal.some((e) => e.text === 'Abra went to a Pokémon Center')).toBe(true)
})

test('in Cozy mode a Trainer level tells its toast only for what Cozy has, and Professor Oak his news only for a while', { timeoutMs: 60000 }, async ($, on) => {
  // Haunter's levels and its evolution count 14 XP, so 56 more turns reach Lv. 3, whose Card,
  // Friends, and Gyms Cozy sets aside, and whose phone it has
  const { saved, toasts, clock } = await startedWith($, on, { mode: 'cozy', trainerLevel: 2, showAll: false, turnsTotal: 56, oakNews: ['lore:shiny'] })
  const view = await mount($, 'pokemon', 'Pokémon')
  expect(textOf(await view.drawn())).toContain('A shiny!')
  await clock.advance(31000)
  expect(saved.trainerLevel).toBe(3)
  expect(toasts).toContain('🎓 Trainer Lv. 3! Open now: 📞 The phone, to call Professor Oak and Mom.')
  // His news goes on its own after 3 minutes shown
  for (let k = 0; k < 8; k++) {
    await clock.advance(30000)
    await view.drawn()
  }
  // The shiny's gone; the Ranch the Box opened and the phone, told after it, still have their while
  expect(saved.oakNews).toEqual(expect.arrayContaining(['lore:ranchCozy', 'unlock:phone']))
  expect(saved.oakNews).not.toContain('lore:shiny')
  expect(textOf(await view.drawn())).not.toContain('A shiny!')
})

test("in Cozy mode What's new comes as a toast, and the Journal and the difficulty are set aside", async ($, on) => {
  const { toasts, opened, clock } = await startedWith($, on, { mode: 'cozy', newsSeen: '0.0.1', trainerLevel: 7, showAll: false, paneButtons: true })
  await clock.advance(1000)
  expect(opened).not.toContain('whatsnew')
  expect(toasts.some((t) => t.startsWith('PokéClaude Mod ' + NEWS[0].version + ':'))).toBe(true)
  const view = await mount($, 'pokemon', 'Pokémon')
  expect(JSON.stringify(await view.drawn())).not.toContain('open-journal')
  expect(await run($, 'journal')).toBe('The journal and its notes are set aside in Cozy mode. /pokemon mode trainer brings them back as they were.')
  expect(await run($, 'difficulty indigo')).toBe('Difficulty settings are set aside in Cozy mode. /pokemon mode trainer brings them back as they were.')
  expect(await run($, 'nuzlocke')).toBe('Difficulty settings are set aside in Cozy mode. /pokemon mode trainer brings them back as they were.')
  // Auto feed and auto pet say what they fill in Cozy mode
  const settings = await run($, 'settings')
  expect(settings).toContain('Feed a hungry mon a berry for you, up to a berry short of full; on by default in Cozy mode')
  expect(settings).toContain('Pet a lonely mon for you, up to a pet short of full; on by default in Cozy mode')
  expect(settings).not.toContain('up to half')
})

test("in Trainer mode a wild mon's first hit has Professor Oak tell what HP is and how it heals", { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { mode: 'trainer', foesFight: true, trainerLevel: 1, showAll: false, stats: { abra: { xp: 1000, food: FULL, happiness: FULL } } }
  const { clock } = await inBattle($, on, saved)
  for (let k = 0; k < 60 && !saved.stats.abra.hp; k++) await clock.advance(1000)
  expect(saved.loreTold).toContain('hit')
  expect(oakSaid(saved).some((text) => text.startsWith("A wild mon hit back! Each hit takes some of your mon's HP, shown over it in battle, and HP comes back"))).toBe(true)
})

test("the story's first battle has Professor Oak tell what the story is, in any save", { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { debug: true, mon: 'haunter', stats: { haunter: { xp: 40 ** 3, food: FULL, happiness: FULL, caught: true } } }
  const { clock } = await startedInTerminal($, on, saved, 0)
  expect(await run($, 'story rocket1')).toBe('You meet Team Rocket Grunt.')
  await clock.advance(10000)
  expect(saved.loreTold).toContain('story')
  expect(oakSaid(saved).some((text) => text.startsWith('Your rival Blue is on the road too'))).toBe(true)
})

test("a new trainer's first wild mon and first Egg name the autos that do it for you", { timeoutMs: 60000 }, async ($, on) => {
  const toasts = toastsOf(on)
  const saved: Record<string, any> = { mode: 'trainer', tutorial: true, guided: true, debug: true, wander: false, trainerLevel: 1, showAll: false, mon: 'pidgey', stats: { pidgey: { xp: 216, caught: true } } }
  const { clock } = await startedInTerminal($, on, saved, 0)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  await clock.advance(1000)
  await run($, 'wild rattata')
  await clock.advance(10000)
  expect(toasts).toContain('💡 Your work wears wild mons down, and /pokemon attack helps. Once one is worn out, /pokemon catch throws a ball, and /pokemon autocatch throws one for you.')
  await run($, 'trainerlevel 4')
  await clock.advance(3000)
  expect(toasts).toContain('💡 The Egg hatches by itself as you work. Once it is ready, /pokemon hatch hatches it, and /pokemon autohatch hatches it for you.')
})

test('an evolution due in Cozy mode waits again once Trainer mode, with auto evolve off, comes on', { timeoutMs: 30000 }, async ($, on) => {
  const saved: Record<string, any> = { mode: 'cozy', mon: 'charmander', autoEvolve: false, stats: { charmander: { xp: 16 ** 3 + 10, food: FULL, happiness: FULL, caught: true } } }
  const { clock } = await startedInTerminal($, on, saved, 0)
  expect(saved.stats.charmander.evolveOwed).toBe('charmeleon')
  await run($, 'mode trainer')
  await clock.advance(20000)
  expect(saved.mon).toBe('charmander')
  // Auto evolve turned on there, it evolves as it would
  await run($, 'autoevolve')
  await clock.advance(20000)
  expect(saved.mon).toBe('charmeleon')
})

test('/pokemon stop in Cozy mode holds the evolution back across mode switches, until the next level', { timeoutMs: 30000 }, async ($, on) => {
  const saved: Record<string, any> = { mode: 'cozy', mon: 'charmander', stats: { charmander: { xp: 16 ** 3 + 10, food: FULL, happiness: FULL, caught: true } } }
  const { clock } = await startedInTerminal($, on, saved, 0)
  expect(await run($, 'stop')).toBe('Huh? Charmander stopped evolving!')
  await clock.advance(1000)
  expect(saved.stats.charmander.evolveOwed).toBeUndefined()
  expect(saved.stats.charmander.evolveStopped).toBe('charmeleon')
  await run($, 'mode free')
  await run($, 'mode cozy')
  await clock.advance(20000)
  expect(saved.mon).toBe('charmander')
  expect(saved.stats.charmander.evolveOwed).toBeUndefined()
})

test("/pokemon mode free during the welcome makes it the welcome's way to play, the welcome going on to any partner", async ($, on) => {
  const saved: Record<string, any> = { mode: 'trainer', showAll: false }
  await startedInTerminal($, on, saved, 0)
  expect(await run($, 'mode free')).toMatch(/^Free mode is on/)
  // Saved with the partner, and till then the welcome waits as ever
  expect(saved.mode).toBe('trainer')
  expect(await run($, 'mode')).toMatch(/^Free mode is on/)
  expect(await run($, 'pet')).toBe('Choose your partner: /pokemon choose bulbasaur, charmander, squirtle, or any mon, like /pokemon choose eevee.')
  expect(await run($, 'showall on')).toBe('Every feature is open, whatever your Trainer level.')
  expect(await run($, 'choose eevee')).toContain('Eevee is your partner!')
  expect([saved.mode, saved.showAll, saved.mon]).toEqual(['free', true, 'eevee'])
  expect(saved.stats.eevee).toMatchObject({ xp: 125, caught: true })
  // No mon raised before the partner, as the default one once was
  expect(Object.keys(saved.stats)).toEqual(['eevee'])
})

test('a Trainer level passed quietly in Cozy mode gets its Journal line once Cozy ends', { timeoutMs: 60000 }, async ($, on) => {
  // 216 more turns reach Lv. 5, whose Bag Cozy sets aside
  const { saved, clock } = await startedWith($, on, { mode: 'cozy', trainerLevel: 4, showAll: false, turnsTotal: 216 })
  await clock.advance(31000)
  expect(saved.trainerLevel).toBe(5)
  expect((saved.journal ?? []).some((e) => e.text.startsWith('Trainer Lv. 5'))).toBe(false)
  await run($, 'mode trainer')
  await clock.advance(31000)
  expect((saved.journal ?? []).filter((e) => e.text.startsWith('Trainer Lv. 5'))).toHaveLength(1)
})

test("in Cozy mode Lv. 2's Box words leave trades out, and his news, gone on its own, stays in his notes", { timeoutMs: 60000 }, async ($, on) => {
  const BOX = 'Trainer Lv. 2! Your Box is open: it keeps every mon you raise, and a click on one shows it.'
  const { saved, clock } = await startedWith($, on, { mode: 'cozy', trainerLevel: 1, showAll: false, turnsTotal: 11, wildCaught: 0 })
  const view = await mount($, 'pokemon', 'Pokémon')
  await clock.advance(31000)
  expect(saved.trainerLevel).toBe(2)
  expect(textOf(await view.drawn())).toContain(BOX)
  expect(oakSaid(saved)).toContain(BOX)
  for (let k = 0; k < 8; k++) {
    await clock.advance(30000)
    await view.drawn()
  }
  expect(saved.oakNews).not.toContain('unlock:box')
  expect(oakSaid(saved)).toContain(BOX)
  expect(oakSaid(saved).some((text) => text.includes('trade'))).toBe(false)
})

test("the desktop app joining a session opens What's new as it did, whatever the session's surfaces read", async ($, on) => {
  on('session.attach', ($, e) => ({ clientId: e.clientId }))
  const { opened, clock } = await startedWith($, on, { newsSeen: '0.0.1' }, {}, { surfaces: ['terminal'] })
  await clock.advance(100)
  expect(opened).not.toContain('whatsnew')
  await $.session.attach({ surface: 'desktop', clientId: 'desktop:default' })
  expect(opened).toContain('whatsnew')
})
