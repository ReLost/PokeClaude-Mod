import { test, expect, mock } from '../tests/kit.ts'
import { BAND, run, startedWith, toastsOf } from '../tests/helpers.ts'
import { NEWS } from './news.js'

// A terminal's session with no desktop: the commands, the band, and toasts are all a player has.
// The kit answers a save's look, show-all, and mode for older tests, so a new save here says
// what a real one holds: Trainer mode, no look, features opening by the Trainer level.
const NEW_SAVE = { mode: 'trainer', trainerLook: null, showAll: false, outfitsTold: null, foesFight: true }
// As long as the session waits to see whether the desktop app joins it
const SETTLE_MS = 30 * 1000
const OAK = '🧑‍🔬 Professor Oak: '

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

test('the welcome says how to play, the difficulty, your name, the language, and the partner, a line each', async ($, on) => {
  await startedWith($, on, { ...NEW_SAVE }, 0)
  const band = await $.ui.mount({ ...BAND, surface: 'terminal' })
  const words = textOf(await band.drawn())
  // How to choose first, so a short band shows it
  expect(words.indexOf('Choose your partner: /pokemon choose bulbasaur, charmander, or squirtle.')).toBeGreaterThan(-1)
  expect(words.indexOf('Choose your partner')).toBeLessThan(words.indexOf('Welcome to the world'))
  expect(words).toContain('Welcome to the world of Pokémon! Professor Oak has three Pokémon for you.\nHow to play: Trainer')
  expect(words).toContain('/pokemon mode free or /pokemon mode cozy switches.')
  expect(words).toContain('/pokemon difficulty indigo picks it, and you can change it any time.')
  expect(words).toContain('Your name for your Trainer Card: /pokemon name Ash. Once your partner is chosen, /pokemon look girl or boy picks your gender. 🌐 Polski: /pokemon language pl')
  expect(words).toContain('Choose your partner: /pokemon choose bulbasaur, charmander, or squirtle.')
  // How the features open is Free mode's line alone
  expect(words).not.toContain('Free mode opens the features')
  // Cozy mode has no difficulty to pick
  await run($, 'mode cozy')
  expect(textOf(await band.drawn())).not.toContain('/pokemon difficulty')
  expect(textOf(await band.drawn())).not.toContain('Free mode opens the features')
  await run($, 'mode free')
  const free = textOf(await band.drawn())
  expect(free).toContain('Professor Oak has a partner for you: one of three starters, or any mon you like.')
  expect(free).toContain('Free mode opens the features with your Trainer level, as Trainer mode does, or all at once with /pokemon showall on.')
  await run($, 'mode trainer')
})

test('/pokemon name keeps your name, while choosing too, and says the one you have', async ($, on) => {
  const saved: Record<string, any> = { ...NEW_SAVE }
  await startedWith($, on, saved, 0)
  expect(await run($, 'name')).toBe('Give your name, like /pokemon name Ash, up to 24 characters.')
  expect(await run($, 'name   Misty Waterflower ')).toBe('Nice to meet you, Misty Waterflower! Your Trainer Card and your friend codes carry your name.')
  expect(saved.trainer).toBe('Misty Waterflower')
  expect(await run($, 'name')).toBe('You are Misty Waterflower. /pokemon name <name> changes it.')
})

test('/pokemon help while choosing lists the welcome\'s options, and help all every one', async ($, on) => {
  await startedWith($, on, { ...NEW_SAVE }, 0)
  const help = await run($, 'help')
  expect(help.split('\n')[0]).toBe('Getting started, /pokemon <option>:')
  expect(help).toContain('  choose ')
  expect(help).toContain('  name <name> ')
  expect(help.split('\n').at(-1)).toBe('/pokemon help all lists every option.')
  // What the welcome lets you pick now has no lock, though its level is far off
  expect(help.split('\n').find((line) => line.trim().startsWith('difficulty'))).not.toContain('🔒')
  expect((await run($, 'settings')).split('\n').find((line) => line.trim().startsWith('difficulty'))).not.toContain('🔒')
  expect((await run($, 'help all')).split('\n').length).toBeGreaterThan(80)
})

test('/pokemon help once a partner is chosen names the Pokédex, the Box, and the pane', async ($, on) => {
  await startedWith($, on, { stats: { pidgey: { xp: 125, caught: true } }, mon: 'pidgey' }, 0)
  const help = await run($, 'help')
  expect(help).toContain('  dex [mon] ')
  expect(help).toContain('  box ')
  expect(help).toContain('  pane ')
})

test('choosing in a terminal rolls a look at once, and the tips name the commands', async ($, on) => {
  const toasts = toastsOf(on)
  const saved: Record<string, any> = { ...NEW_SAVE }
  const { clock } = await startedWith($, on, saved, 0)
  expect(await run($, 'choose charmander')).toBe(
    'Charmander is your partner! Raise it, and catch more to show them too. 🎂 When is your birthday? /pokemon birthday 07-29 saves it, for a party, and a present once your Bag opens, or /pokemon birthday skip.',
  )
  expect(saved.trainerLook).toEqual(expect.objectContaining({ build: expect.any(String) }))
  await clock.advance(1000)
  expect(toasts).toContain("💡 Charmander's meters are its food and its happiness: /pokemon feed and /pokemon pet fill them. Keep both up and it stays happy.")
  // /pokemon look alone rolls nothing, and says how looks are made
  const first = saved.trainerLook
  expect(await run($, 'look')).toBe(
    'Your trainer is made on the desktop, where /pokemon look picks each part. Here /pokemon look roll rolls a new look, the same gender, and /pokemon look boy or girl picks the gender.',
  )
  expect(saved.trainerLook).toEqual(first)
})

test('/pokemon look roll keeps the look before as a preset and its gender, says when the presets are full, and boy or girl picks the gender', async ($, on) => {
  const saved: Record<string, any> = { ...NEW_SAVE, stats: { pidgey: { xp: 125, caught: true } }, mon: 'pidgey', lookPresets: [] }
  await startedWith($, on, saved, 0)
  expect(await run($, 'look girl')).toBe('Your trainer is a girl now.')
  const kept = saved.trainerLook
  expect(await run($, 'look roll')).toBe(
    'Your trainer has a new look, the same gender! The look before is kept as a preset, to wear again on the desktop. /pokemon look roll rolls another.',
  )
  expect(saved.lookPresets).toEqual([kept])
  expect(saved.trainerLook.build).toBe('girl')
  // Rolled again and again, the gender stays, and a full set of presets is never cut
  const looks = new Set([JSON.stringify(kept)])
  for (let k = 0; k < 8; k++) {
    await run($, 'look roll')
    expect(saved.trainerLook.build).toBe('girl')
    looks.add(JSON.stringify(saved.trainerLook))
  }
  expect(looks.size).toBeGreaterThan(2)
  expect(saved.lookPresets).toHaveLength(6)
  expect(saved.lookPresets[0]).toEqual(kept)
  expect(await run($, 'look roll')).toBe(
    'Your trainer has a new look, the same gender! Your presets are full, so the look before is replaced. /pokemon look roll rolls another.',
  )
  expect(saved.lookPresets).toHaveLength(6)
  const before = saved.trainerLook
  expect(await run($, 'look boy')).toBe('Your trainer is a boy now.')
  expect(saved.trainerLook).toEqual({ ...before, build: 'boy' })
})

// A session no terminal draws: a -p run, or the desktop app's before it joins
async function startedUnseen($, on, saved: Record<string, any>) {
  const clock = mock.clock(on, { now: 0 })
  on('ui.render', () => null)
  on('ui.blit', () => ({ value: undefined }))
  on('session.start', () => ({ cwd: '/work' }))
  on('session.surfaces', () => ({ value: [] }))
  on('env.get', () => ({ value: undefined }))
  on('command.register', () => ({ value: undefined }))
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
  await $.session.start({ surface: null, isInteractive: false, cwd: '/work' })
  return clock
}

test('a session nobody sees leaves Professor Oak\'s news, What\'s new, and the look to the desktop, and its words are the desktop\'s', async ($, on) => {
  const toasts = toastsOf(on)
  const saved: Record<string, any> = { stats: { pidgey: { xp: 125, caught: true } }, mon: 'pidgey', trainerLook: null, oakNews: ['lore:daily', 'lore:shiny'], newsSeen: '0.1.0' }
  const clock = await startedUnseen($, on, saved)
  await clock.advance(SETTLE_MS + 20 * 1000)
  // Nothing told, a save with no look adding Oak's word of it for the desktop
  expect(saved.oakNews).toEqual(['lore:daily', 'lore:shiny', 'lore:look'])
  expect(saved.newsSeen).toBe('0.1.0')
  expect(saved.trainerLook).toBeNull()
  expect(toasts.filter((line) => line.startsWith(OAK) || line.startsWith('PokéClaude Mod'))).toEqual([])
  // His word of the look, kept in his notes, in the desktop's words
  expect(await run($, 'oak')).toContain("Let me get a look at you! Make your trainer: your gender, hair, cap, clothes, and backpack.")
})

test("Professor Oak tells his news in toasts once the session settles, one at a time, each leaving the queue for his notes", async ($, on) => {
  const toasts = toastsOf(on)
  // The welcome's last word told already, so the look's comes alone; Mom's word of the console
  // Lv. 3 brings to your room too, as room.test.ts tells it
  const saved: Record<string, any> = { ...NEW_SAVE, loreTold: ['farewell-trainer'], roomTold: ['console-nes'] }
  const { clock } = await startedWith($, on, saved, 0)
  await run($, 'choose charmander')
  await clock.advance(1000)
  // Not before the desktop app would have joined
  expect(toasts.filter((line) => line.startsWith(OAK))).toEqual([])
  expect(saved.oakNews).toEqual(['lore:look'])
  await clock.advance(SETTLE_MS)
  expect(toasts.filter((line) => line.startsWith(OAK))).toEqual([
    OAK + "Let me get a look at you! There you are, ready for the road; you'll walk beside your mon now and then. /pokemon look roll rolls another look, and on the desktop /pokemon look lets you pick each part.",
  ])
  expect(saved.oakNews).toEqual([])
  // A level opening three things tells them a toast at a time
  saved.debug = true
  await run($, 'trainerlevel 3')
  // Oak's words after them name the commands, so the levels' toasts don't
  expect(toasts).toContain('🎓 Trainer Lv. 2! Open now: 📦 Box, 📕 Pokédex, and 👥 Party.')
  expect(toasts).toContain('🎓 Trainer Lv. 3! Open now: 🪪 Trainer Card, with its ribbons and long goals, 💌 Friends, 🏟 Gyms, the gyms opening as your mons grow strong enough, and 📞 the phone, to call Professor Oak, Mom, and people you meet.')
  await clock.advance(1000)
  expect(toasts.filter((line) => line.startsWith(OAK))).toHaveLength(1)
  for (let k = 0; k < 8; k++) await clock.advance(15 * 1000)
  const told = toasts.filter((line) => line.startsWith(OAK))
  expect(told).toHaveLength(9)
  expect(told[1]).toBe(OAK + 'Trainer Lv. 2! Your Box is open: /pokemon box lists every mon you raise, /pokemon <mon> shows one, and /pokemon trade <mon> trades one to a friend as a code.')
  expect(told[3]).toBe(OAK + 'And your Party: up to five mons of your Box come out of their Poké Balls to work beside yours as Claude starts a subagent. /pokemon party picks them.')
  expect(told[6]).toBe(OAK + 'And the Gyms: each opens once a mon of yours is strong enough, and /pokemon gyms tells who to bring.')
  expect(told[7]).toBe(OAK + 'And a phone: /pokemon call oak or mom calls me or your mom, and the people you meet on your journey give you their numbers too.')
  // An outfit the level brought, which a terminal's roll of a look may wear
  expect(told[8]).toBe(OAK + 'New hairstyles for a new Trainer level: messy, and braided. /pokemon look roll may bring the new look, and on the desktop /pokemon look lets you try it.')
  expect(saved.oakNews).toEqual([])
  expect(await run($, 'oak')).toContain('And the Gyms: each opens once a mon of yours is strong enough, and /pokemon gyms tells who to bring.')
  // His notes keep the desktop's words too, for the Journal there
  const gyms = saved.oakNotes.find((note) => note.text.startsWith('And the Gyms'))
  expect(gyms.text).toBe('And the Gyms: each opens once a mon of yours is strong enough, and the Gyms tab tells who to bring.')
  expect(gyms.term).toBe('And the Gyms: each opens once a mon of yours is strong enough, and /pokemon gyms tells who to bring.')
})

test('with nothing told yet, /pokemon oak says his news comes in toasts', async ($, on) => {
  await startedWith($, on, { stats: { pidgey: { xp: 125, caught: true } }, mon: 'pidgey' }, 0)
  expect(await run($, 'oak')).toBe('Professor Oak has told you nothing yet. His news comes in a toast as you play, and waits here for you.')
})

test("a command's first reply says its tab's first look, once", async ($, on) => {
  await startedWith($, on, { ...NEW_SAVE, tutorial: true, guided: true, stats: { pidgey: { xp: 125, caught: true } }, mon: 'pidgey', trainerLevel: 2 }, 0)
  const first = await run($, 'box')
  expect(first.split('\n')[0]).toBe('💡 Your Box: every mon you caught, hatched, or raised. /pokemon <mon> puts one on show.')
  expect(await run($, 'box')).not.toContain('💡')
  // One still shut tells nothing and keeps its first look
  expect(await run($, 'bag')).toBe('🔒 That opens at Trainer Lv. 5. /pokemon trainer shows what each level opens.')
})

test('a bare /pokemon says how to start, an unknown option points at help, and help lists the first options', async ($, on) => {
  await startedWith($, on, { ...NEW_SAVE, stats: { pidgey: { xp: 125, caught: true } }, mon: 'pidgey' }, 0)
  expect(await run($, '')).toMatch(/^Showing default Pidgey Lv\. 5.*\. New here\? \/pokemon help lists what to start with\.$/)
  expect(await run($, 'fly')).toBe('Unknown option "fly". /pokemon help lists the options to start with, /pokemon help all every one, and /pokemon list every mon.')
  const help = (await run($, 'help')).split('\n')
  expect(help.filter((line) => line.startsWith('  ')).map((line) => line.trim().split(' ')[0])).toEqual(['pet', 'feed', 'sleep', 'attack', 'catch', 'run', 'evolve', 'today', 'dex', 'box', 'pane', 'trainer', 'oak', 'name', 'mode', 'language'])
  expect(await run($, 'help all')).toContain('johto [go|intro|<mon>]')
})

test('/pokemon today tells the day at a glance and the next Trainer level', async ($, on) => {
  await startedWith($, on, { ...NEW_SAVE, stats: { pidgey: { xp: 125, caught: true } }, mon: 'pidgey' }, 0)
  const today = (await run($, 'today')).split('\n')
  expect(today[0]).toBe('Today:')
  expect(today.join('\n')).toContain('⭐ Lv. 2 with your first wild catch')
  expect(today.join('\n')).toContain('Wild mons turn up while Claude works: catch one')
})

test('a new trainer\'s first steps stand on Today, each ticked as done, till all three are', async ($, on) => {
  const saved: Record<string, any> = { ...NEW_SAVE, stats: { pidgey: { xp: 125, caught: true, nickname: 'Pip' } }, mon: 'pidgey', guided: true, tutorial: true, pets: 1 }
  await startedWith($, on, saved, 0)
  const today = async () => (await run($, 'today')).split('\n')
  const again = () => $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
  expect((await today())[1]).toContain('👣 0/3')
  // A pet alone leaves the care step open, a berry still to give
  expect(await today()).toEqual(expect.arrayContaining(['👣 First steps:', '  ○ Pet Pip and give it a berry', '  ○ Catch your first wild mon', '  ○ Open the Pokédex and look at your mons']))
  // The steps say what the Lv. 2 hint would, so it waits
  expect((await today()).join('\n')).not.toContain('Wild mons turn up while Claude works')
  saved.feeds = 1
  await again()
  expect(await today()).toContain('  ✓ Pet Pip and give it a berry')
  expect((await today())[1]).toContain('👣 1/3')
  // All three done, the steps are gone
  // The Pokédex's first look had, as /pokemon dex has it in a terminal
  Object.assign(saved, { wildCaught: 1, trainerLevel: 2 })
  await again()
  expect((await today())[1]).toContain('👣 2/3')
  expect(await run($, 'dex')).toMatch(/^💡 The Pokédex/)
  await again()
  expect((await today()).join('\n')).not.toContain('👣')
})

test('a feed in another session ticks the first steps here within moments', async ($, on) => {
  const saved: Record<string, any> = { ...NEW_SAVE, stats: { pidgey: { xp: 125, caught: true } }, mon: 'pidgey', guided: true, tutorial: true, pets: 1 }
  const { clock } = await startedWith($, on, saved, 0)
  expect(await run($, 'today')).toContain('  ○ Pet Pidgey and give it a berry')
  saved.feeds = 1
  await clock.advance(11000)
  expect(await run($, 'today')).toContain('  ✓ Pet Pidgey and give it a berry')
})

test('choosing a partner with the Pokédex open already says nothing of today\'s place', async ($, on) => {
  const toasts = toastsOf(on)
  const { clock } = await startedWith($, on, { ...NEW_SAVE, mode: 'free', showAll: true }, 0)
  await run($, 'choose charmander')
  await clock.advance(1000)
  expect(toasts.filter((t) => t.includes('Today you work by'))).toEqual([])
})

test('the birthday answered or skipped brings a new trainer\'s first wild mon at once', async ($, on) => {
  const toasts = toastsOf(on)
  const saved: Record<string, any> = { ...NEW_SAVE }
  const { clock } = await startedWith($, on, saved, 0)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  await run($, 'choose charmander')
  // The scene drawn, as it is long before anyone answers
  await clock.advance(1000)
  expect(saved.askBirthday).toBe(true)
  expect(await run($, 'birthday skip')).toBe('No birthday then. /pokemon birthday 07-29 saves one any time.')
  await clock.advance(10000)
  expect(toasts.filter((t) => /^A wild .+ appeared!/.test(t))).toHaveLength(1)
})

test('a birthday answered past the first wild catch brings no wild mon of its own', async ($, on) => {
  const toasts = toastsOf(on)
  const saved: Record<string, any> = { ...NEW_SAVE, stats: { pidgey: { xp: 125, caught: true } }, mon: 'pidgey', wildCaught: 1, askBirthday: true }
  const { clock } = await startedWith($, on, saved, 0)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  // The scene drawn, so a wild mon would have room
  await clock.advance(1000)
  await run($, 'birthday 07-29')
  await clock.advance(10000)
  expect(toasts.filter((t) => /^A wild .+ appeared!/.test(t))).toEqual([])
})

test('first steps are for a save the guide started', async ($, on) => {
  await startedWith($, on, { ...NEW_SAVE, stats: { pidgey: { xp: 125, caught: true } }, mon: 'pidgey', tutorial: true }, 0)
  expect(await run($, 'today')).not.toContain('👣')
})

test("Cozy mode's first steps are the last pet and berry given by hand, the first catch, and the Pokédex and the Box looked into", async ($, on) => {
  // Pets and feeds counted already, as Cozy's autos give them, tick nothing
  const saved: Record<string, any> = { ...NEW_SAVE, mode: 'cozy', stats: { pidgey: { xp: 125, caught: true, nickname: 'Pip' } }, mon: 'pidgey', guided: true, tutorial: true, pets: 3, feeds: 3 }
  const { clock } = await startedWith($, on, saved, 0)
  const today = async () => (await run($, 'today')).split('\n')
  const again = () => $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
  expect((await today())[1]).toContain('👣 0/4')
  expect(await today()).toEqual(expect.arrayContaining(['👣 First steps:', '  ○ Give Pip its last pet and berry yourself', '  ○ Catch your first wild mon', '  ○ Open the Pokédex and look at your mons', '  ○ Open the Box, where your mons live']))
  await run($, 'pet')
  await clock.advance(10000)
  expect(await today()).toContain('  ○ Give Pip its last pet and berry yourself')
  await run($, 'feed')
  await clock.advance(10000)
  expect(await today()).toContain('  ✓ Give Pip its last pet and berry yourself')
  expect(saved.tipsSeen).toEqual(expect.arrayContaining(['petted-by-hand', 'fed-by-hand']))
  Object.assign(saved, { wildCaught: 1, trainerLevel: 2 })
  await again()
  expect((await today())[1]).toContain('👣 2/4')
  await run($, 'dex')
  await run($, 'box')
  expect((await today()).join('\n')).not.toContain('👣')
})

test("Cozy mode's first steps are a new trainer's, gone from Trainer Lv. 5", async ($, on) => {
  await startedWith($, on, { ...NEW_SAVE, mode: 'cozy', stats: { pidgey: { xp: 125, caught: true } }, mon: 'pidgey', guided: true, tutorial: true, wildCaught: 9, trainerLevel: 5 }, 0)
  expect(await run($, 'today')).not.toContain('👣')
})

test("/pokemon settings lines its values up past the longest, and marks what's locked and the desktop's own", async ($, on) => {
  await startedWith($, on, { ...NEW_SAVE, stats: { pidgey: { xp: 125, caught: true } }, mon: 'pidgey' }, 0)
  const lines = (await run($, 'settings')).split('\n')
  const difficulty = lines.find((line) => line.trim().startsWith('difficulty'))
  expect(difficulty).toContain('Pallet Town  Pallet Town or Indigo League')
  // The difficulty is open from the start; Nuzlocke waits for Trainer Lv. 10's Challenge
  expect(difficulty).not.toContain('🔒')
  expect(lines.find((line) => line.trim().startsWith('nuzlocke')).endsWith(' 🔒 Lv. 10')).toBe(true)
  expect(lines.find((line) => line.trim().startsWith('monsize')).endsWith(' (desktop)')).toBe(true)
  // Every value starts in one column
  const at = (word) => lines.find((line) => line.trim().startsWith(word)).indexOf(word === 'difficulty' ? 'Pallet' : 'trainer ')
  expect(at('mode')).toBe(at('difficulty'))
})

test('/pokemon settings in Cozy mode marks the settings it sets aside', async ($, on) => {
  await startedWith($, on, { ...NEW_SAVE, mode: 'cozy', stats: { pidgey: { xp: 125, caught: true } }, mon: 'pidgey' }, 0)
  const lines = (await run($, 'settings')).split('\n')
  expect(lines.find((line) => line.trim().startsWith('difficulty')).endsWith(' (set aside in Cozy mode)')).toBe(true)
  expect(lines.find((line) => line.trim().startsWith('toasts')).endsWith(' (set aside in Cozy mode)')).toBe(false)
})

test("/pokemon news tells the latest update, news all every one, and a terminal hears of an update in a toast", async ($, on) => {
  const toasts = toastsOf(on)
  const saved: Record<string, any> = { ...NEW_SAVE, stats: { pidgey: { xp: 125, caught: true } }, mon: 'pidgey', newsSeen: '0.1.0' }
  const { clock } = await startedWith($, on, saved, 0)
  const latest = await run($, 'news')
  expect(latest).toContain(NEWS[0].version)
  expect(latest).not.toContain(NEWS[1].version)
  expect(latest.split('\n').at(-1)).toBe('/pokemon news all lists every update.')
  expect(await run($, 'news all')).toContain(NEWS[1].version)
  await clock.advance(SETTLE_MS + 2000)
  expect(toasts).toContain('PokéClaude Mod ' + NEWS[0].version + ': ' + NEWS[0].items[0].split(/(?<=[.!?])\s/)[0] + ' /pokemon news for more.')
  expect(saved.newsSeen).toBe(NEWS[0].version)
})

test('a hungry mon whose auto feed is off calls you over once', async ($, on) => {
  const toasts = toastsOf(on)
  const stats = { pidgey: { xp: 125, caught: true, food: { value: 20, at: 0 }, happiness: { value: 90, at: 0 } } }
  const saved: Record<string, any> = { ...NEW_SAVE, stats, mon: 'pidgey' }
  const { clock } = await startedWith($, on, saved, 0)
  await clock.advance(10 * 1000)
  const hungry = 'Pidgey is hungry: /pokemon feed feeds it, and /pokemon autofeed feeds it for you.'
  expect(toasts.filter((line) => line === hungry)).toHaveLength(1)
  await clock.advance(10 * 1000)
  expect(toasts.filter((line) => line === hungry)).toHaveLength(1)
  // Told once a dip for the save, so the next session says nothing more of it
  expect(saved.needsWarned).toEqual(['pidgey food'])
})

test('a hungry mon says nothing while a berry is on its way, and calls again once it has eaten and gone hungry anew', async ($, on) => {
  const toasts = toastsOf(on)
  const stats = { pidgey: { xp: 125, caught: true, food: { value: 20, at: 0 }, happiness: { value: 90, at: 0 } } }
  const saved: Record<string, any> = { ...NEW_SAVE, stats, mon: 'pidgey', needsWarned: ['pidgey food'] }
  const { clock } = await startedWith($, on, saved, 0)
  await clock.advance(10 * 1000)
  const hungry = 'Pidgey is hungry: /pokemon feed feeds it, and /pokemon autofeed feeds it for you.'
  // Told in a session before
  expect(toasts.filter((line) => line === hungry)).toHaveLength(0)
  await run($, 'feed')
  await clock.advance(30 * 1000)
  expect(saved.needsWarned).toEqual([])
  expect(toasts.filter((line) => line === hungry)).toHaveLength(0)
})

test('a wild mon in the first battles names the commands that fight and catch it', async ($, on) => {
  const toasts = toastsOf(on)
  const { clock } = await startedWith($, on, { ...NEW_SAVE, stats: { pidgey: { xp: 125, caught: true } }, mon: 'pidgey', debug: true, wander: false, tutorial: true }, 0)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  await clock.advance(1000)
  await run($, 'wild rattata')
  await clock.advance(10 * 1000)
  expect(toasts.find((line) => line.startsWith('A wild Rattata'))).toMatch(/ \/pokemon attack helps, and \/pokemon catch throws a ball once it is worn out\.$/)
})
