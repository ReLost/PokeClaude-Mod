import { test, expect } from '../tests/kit.ts'
import { run, startedWith as startedInTerminal, toastsOf } from '../tests/helpers.ts'
import { mount, startedWith } from '../tests/desktop.ts'
import { DEFAULT_LOOK } from './trainer-art.js'
import { bigNpcSvg } from './npc-art.js'
import { glitchSvg } from './glitch.js'
import { S } from './state.js'
import { WELCOME_IDS } from './secretnames.js'
import { WELCOME_GREETINGS } from './play/trainer.js'
import { namedLook } from './play/outfits.js'
import { stepWelcomeSecrets, welcomeNamed } from './play/secretwelcome.js'

const FRESH = { mode: 'trainer', mon: null, stats: null, trainerLook: null, trainer: null }
const ASH = { cap: 'cap', capColor: 'red', hair: 'spiky', jacket: 'blue', legs: 'blue', pack: 'green' }
const MISTY = { build: 'girl', hair: 'side', top: 'suspenders', jacket: 'red', legs: 'blue', pack: 'yellow' }
const BROCK = { eyes: 'squint', hair: 'spiky', jacket: 'green', legs: 'black', pack: 'orange' }

// A fresh save's welcome on the desktop, up to its name given
async function named($, on, name: string) {
  const started = await startedWith($, on, { ...FRESH })
  const view = await mount($, 'pokemon', 'Pokémon')
  await view.press({ key: 'welcome-next-oak', in: 'welcome-next' })
  await view.post({ trainerName: name }, { in: 'trainer-name' })
  return { ...started, view }
}
// The welcome as drawn, Oak's word for the name among it
const drawnText = async (view) => JSON.stringify(await view.drawn())

test('a name given in the welcome is said once, as the Trainer Card field has a key of its own', async ($, on) => {
  const { toasts } = await named($, on, 'Leaf')
  expect(toasts.filter((toast) => toast.includes('Your Trainer Card and your friend codes carry your name.'))).toEqual([])
})

test("an Ash named in the welcome starts in Ash's look, which the look step keeps", async ($, on) => {
  const { saved, view } = await named($, on, ' ash ketchum ')
  expect(saved.trainerLook).toMatchObject(ASH)
  await view.press({ key: 'welcome-next-look', in: 'welcome-look-actions' })
  expect(saved.trainerLook).toMatchObject(ASH)
})

test("a Misty starts in her gym leader's look before its outfit is earned, and a part picked over it is kept", async ($, on) => {
  const { saved, view } = await named($, on, 'Misty')
  expect(saved.trainerLook).toMatchObject(MISTY)
  // Her outfit's choices are not tried yet, so they still shine as new once her gym is won
  expect(saved.looksTried ?? []).not.toContain('top:suspenders')
  await view.press({ key: 'look-jacket-green', in: 'welcome-look-jacket' })
  await view.press({ key: 'welcome-next-look', in: 'welcome-look-actions' })
  expect(saved.trainerLook).toMatchObject({ ...MISTY, jacket: 'green' })
  // Nor once the look step saves it again
  expect(saved.looksTried ?? []).not.toContain('top:suspenders')
  expect(saved.looksTried ?? []).not.toContain('hair:side')
})

test("a Brock starts in his gym leader's look", async ($, on) => {
  const { saved, view } = await named($, on, 'BROCK')
  expect(saved.trainerLook).toMatchObject(BROCK)
})

test("a name's look goes with the name: renamed in the welcome, the look step starts afresh", async ($, on) => {
  const { saved, view } = await named($, on, 'Ash')
  expect(saved.trainerLook).toMatchObject(ASH)
  await view.press({ key: 'welcome-back-look', in: 'welcome-back' })
  await view.post({ trainerName: 'Leaf' }, { in: 'trainer-name' })
  expect(saved.trainerLook ?? null).toBeNull()
  // A Misty after an Ash wears Misty's
  await view.press({ key: 'welcome-back-look', in: 'welcome-back' })
  await view.post({ trainerName: 'Misty' }, { in: 'trainer-name' })
  expect(saved.trainerLook).toMatchObject(MISTY)
})

test('a look you picked in the welcome stays, whatever name is given after it', async ($, on) => {
  const { saved, view } = await named($, on, 'Leaf')
  await view.press({ key: 'look-jacket-green', in: 'welcome-look-jacket' })
  await view.press({ key: 'welcome-next-look', in: 'welcome-look-actions' })
  const picked = saved.trainerLook
  expect(picked).toMatchObject({ jacket: 'green' })
  await run($, 'name Misty')
  expect(saved.trainer).toBe('Misty')
  expect(saved.trainerLook).toEqual(picked)
})

test('any other name leaves the look to the look step, none kept before it', async ($, on) => {
  const { saved, toasts, view } = await named($, on, 'Leaf')
  expect(saved.trainerLook ?? null).toBeNull()
  expect(await drawnText(view)).toContain('Nice to meet you, Leaf!')
})

test("a Brock named in Cozy mode's short welcome, by /pokemon name, starts in his look instead of one rolled", async ($, on) => {
  const { saved } = await startedWith($, on, { ...FRESH })
  const view = await mount($, 'pokemon', 'Pokémon')
  await view.press({ key: 'welcome-mode-cozy', in: 'welcome-mode' })
  await view.press({ key: 'welcome-next-oak', in: 'welcome-next' })
  await run($, 'name Brock')
  await view.press({ key: 'starter-pick-bulbasaur', in: 'starters' })
  expect(saved.mode).toBe('cozy')
  expect(saved.trainerLook).toMatchObject(BROCK)
})

test('a name given after the welcome leaves your look as it is', async ($, on) => {
  const look = { ...DEFAULT_LOOK, jacket: 'green' }
  const { saved } = await startedWith($, on, { mode: 'trainer', trainerLook: look })
  await run($, 'name Ash')
  expect(saved.trainer).toBe('Ash')
  expect(saved.trainerLook).toEqual(look)
})

test("Professor Oak greets a Red who says nothing, and can't place a Blue or a Gary, his grandson's name", async ($, on) => {
  const { toasts, view } = await named($, on, 'Red')
  expect(await drawnText(view)).toContain('Red! … … … Not much of a talker, are you? Nice to meet you all the same!')
  expect(await run($, 'name Gary')).toBe(
    "Nice to meet you, Gary! …Wait, Gary? That is my grandson's name! Or… what was his name again? Never mind, nice to meet you! Your Trainer Card and your friend codes carry your name.",
  )
  await run($, 'language pl')
  expect(await run($, 'name blue')).toBe(
    'Miło Cię poznać, blue! …Chwila, blue? Tak ma na imię mój wnuk! Albo… jak on miał na imię? Mniejsza z tym, miło Cię poznać! Twoje imię pojawi się na Karcie Trenera i w kodach znajomych.',
  )
  expect(await run($, 'name Redd')).toBe('Miło Cię poznać, Redd! Twoje imię pojawi się na Karcie Trenera i w kodach znajomych.')
})

test('in the welcome Professor Oak has a word for his own name, Gold and Silver, and Bill, and after it none', async ($, on) => {
  const { toasts, view } = await named($, on, 'Prof. Oak')
  expect(await drawnText(view)).toContain('Prof. Oak? Wait a moment… that is MY name! Well then, two Oaks in one lab. Nice to meet you!')
  expect(await run($, 'name Silver')).toBe(
    'Nice to meet you, Silver! That name reminds me of a region to the west of here… but that is a story for another day. Your Trainer Card and your friend codes carry your name.',
  )
  await run($, 'language pl')
  expect(await run($, 'name Bill')).toBe('Bill? Mam nadzieję, że nie ten Bill, który zamienił się w Clefairy! Miło Cię poznać! Twoje imię pojawi się na Karcie Trenera i w kodach znajomych.')
})

test('after the welcome the welcome-only names are greeted as any other', async ($, on) => {
  await startedWith($, on, { mode: 'trainer' })
  expect(await run($, 'name Bill')).toBe('Nice to meet you, Bill! Your Trainer Card and your friend codes carry your name.')
  expect(await run($, 'name James')).toBe('Nice to meet you, James! Your Trainer Card and your friend codes carry your name.')
})

test("a Jessie or a James named in the welcome hears Team Rocket's whole motto in Professor Oak's place, then Oak again", async ($, on) => {
  const { toasts, view, clock } = await named($, on, 'James')
  expect(await drawnText(view)).toContain('James? Why does that name make me think of trouble…?')
  const motto = JSON.stringify(await view.drawn())
  expect(motto).toContain('Prepare for trouble!')
  expect(motto).toContain('Team Rocket')
  // Oak's words for the step stay under it
  expect(motto).toContain('Let me get a look at you!')
  // Meowth pops up at its end
  await clock.advance(27000)
  expect(JSON.stringify(await view.drawn())).toContain("Meowth, that's right!")
  await clock.advance(5000)
  const after = JSON.stringify(await view.drawn())
  expect(after).toContain('Let me get a look at you!')
  expect(after).not.toContain('Prepare for trouble!')
})

test("a MissingNo. named in the welcome glitches its pictures for a minute, and they come back", async ($, on) => {
  const { toasts, view, clock } = await named($, on, 'MissingNo.')
  expect(await drawnText(view)).toContain('M… Mi… Missing…? Excuse me, my Pokédex seems to be acting up. Nice to meet you, MissingNo.!')
  const oak = JSON.stringify(bigNpcSvg('oak')).slice(1, -1)
  expect(JSON.stringify(await view.drawn())).not.toContain(oak)
  await clock.advance(61000)
  expect(JSON.stringify(await view.drawn())).toContain(oak)
})

test("MissingNo.'s glitch slips a run started by a move from the last one's end, as one started where it stands", () => {
  const svg = '<svg><path fill="#102030" d="M0 0h2v1h-2m0 1h2v1h-2m1 1h2v1h-2"/></svg>'
  const runs = Array.from({ length: 40 }, (_, seed) => glitchSvg(svg, seed).match(/ d="([^"]*)"/)?.[1])
  // Each run written where it stands, its row kept, the painter's pen left at a run's bottom left,
  // its colors turned inside out
  for (const d of runs) expect(d).toMatch(/^M-?\d+ 0h2v1h-2M-?\d+ 2h2v1h-2M-?\d+ 4h2v1h-2$/)
  expect(glitchSvg(svg, 0)).toContain('fill="#efdfcf"')
  // The rows a move reaches slip too, with some seed
  expect(runs.some((d) => !d?.includes('M1 4h2'))).toBe(true)
})

test('in the welcome the heroes of other games each get a nod of their own, in Polish too', async ($, on) => {
  const { toasts, view } = await named($, on, 'Mario')
  expect(await drawnText(view)).toContain('Mario? A plumber? Splendid, the tap in my lab happens to be leaking…')
  // On the desktop it stands in Oak's words, no toast of it
  expect(toasts).not.toContain('Mario? A plumber? Splendid, the tap in my lab happens to be leaking…')
  expect(await run($, 'name Princess Zelda')).toBe(
    'Princess Zelda? I bet people mix you up with that boy in the green cap all the time. Your Trainer Card and your friend codes carry your name.',
  )
  await run($, 'language pl')
  expect(await run($, 'name Geralt z Rivii')).toBe('Geralt z Rivii? Wiedźmin w Pallet Town? Hmm… Pokémony to nie potwory, pamiętaj. Twoje imię pojawi się na Karcie Trenera i w kodach znajomych.')
  // Each of them has its own words, none the plain greeting
  const heroes = ['Luigi', 'Link', 'Peach', 'Bowser', 'Yoshi', 'DK', 'Kirby', 'Samus', 'Ganon', 'Sonic', 'Pac-Man', 'Steve', 'Solid Snake', 'Master Chief', 'Gordon', 'Cloud', 'Kratos']
  for (const hero of heroes) {
    const said = await run($, 'name ' + hero)
    expect(said.startsWith(hero + '?')).toBe(true)
    expect(said).not.toContain('Miło Cię poznać, ' + hero + '!')
  }
})

test('a Blue starts in his look, and the faraway names dress you as Ash, Misty, Brock, or Blue', async ($, on) => {
  const { saved, toasts, view } = await named($, on, 'Blue')
  expect(saved.trainerLook).toMatchObject({ top: 'sweater', jacket: 'purple', pack: 'yellow' })
  expect(await drawnText(view)).toContain('Nice to meet you, Blue! …Wait, Blue?')
  for (const [name, look] of [['Satoshi', ASH], ['Kasumi', MISTY], ['Takeshi', BROCK]] as const) {
    expect(await run($, 'name ' + name)).toBe(name + '? Is that what they call you in faraway lands? Nice to meet you! Your Trainer Card and your friend codes carry your name.')
    expect(saved.trainerLook).toMatchObject(look)
  }
  // Shigeru is the rival's name from there, so Oak can't place it either
  expect(await run($, 'name Shigeru')).toContain("Wait, Shigeru? That is my grandson's name!")
  expect(saved.trainerLook).toMatchObject({ top: 'sweater' })
})

test('in the welcome a Pikachu, a Claude or Klaudiusz, a Janusz, a Lara, a Crash, and a mashed keyboard each get a word', async ($, on) => {
  const { toasts, view } = await named($, on, 'Klaudiusz')
  expect(await drawnText(view)).toContain('Klaudiusz? Like the assistant beside you? I hope it likes Pokémon too.')
  const said = async (name) => (await run($, 'name ' + name)).replace(' Your Trainer Card and your friend codes carry your name.', '')
  expect(await said('Claude')).toBe('Claude? Like the assistant beside you? I hope it likes Pokémon too.')
  expect(await said('Pikachu')).toBe("Pikachu? But that's a Pokémon, not a name! …Well, if you insist.")
  expect(await said('Lara Croft')).toBe('Lara Croft? Old tombs? Try the Pokémon Tower in Lavender Town.')
  expect(await said('Crash')).toBe("Crash? Just don't smash the crates in my lab!")
  expect(await said('asdf')).toBe('asdf? Did a Psyduck walk across your keyboard?')
  expect(await said('aaaa')).toBe('aaaa? Did a Psyduck walk across your keyboard?')
  // Two letters is a name, not a mash
  expect(await said('aa')).toBe('Nice to meet you, aa!')
  await run($, 'language pl')
  expect(await run($, 'name Janusz')).toBe('Janusz? Pewnie chodzi o darmowego Pokémona… To dobry adres! Twoje imię pojawi się na Karcie Trenera i w kodach znajomych.')
})

test("a look kept before the welcome stays whatever name is given, even one a name would give too", async ($, on) => {
  const { saved } = await startedWith($, on, { ...FRESH, trainerLook: namedLook('Ash') })
  const view = await mount($, 'pokemon', 'Pokémon')
  await view.press({ key: 'welcome-next-oak', in: 'welcome-next' })
  await view.post({ trainerName: 'Bob' }, { in: 'trainer-name' })
  expect(saved.trainer).toBe('Bob')
  expect(saved.trainerLook).toMatchObject(ASH)
})

test("a name's glitch or motto stops once another name is given in the welcome", async ($, on) => {
  const { view } = await named($, on, 'MissingNo.')
  const oak = JSON.stringify(bigNpcSvg('oak')).slice(1, -1)
  expect(JSON.stringify(await view.drawn())).not.toContain(oak)
  await view.press({ key: 'welcome-back-look', in: 'welcome-back' })
  await view.post({ trainerName: 'Leaf' }, { in: 'trainer-name' })
  expect(JSON.stringify(await view.drawn())).toContain(oak)
  await view.press({ key: 'welcome-back-look', in: 'welcome-back' })
  await view.post({ trainerName: 'Jessie' }, { in: 'trainer-name' })
  expect(JSON.stringify(await view.drawn())).toContain('Prepare for trouble!')
  await view.press({ key: 'welcome-back-look', in: 'welcome-back' })
  await view.post({ trainerName: 'Leaf' }, { in: 'trainer-name' })
  expect(JSON.stringify(await view.drawn())).not.toContain('Prepare for trouble!')
})

test('in the terminal a James hears the whole motto in a toast', async ($, on) => {
  const toasts = toastsOf(on)
  await startedInTerminal($, on, { ...FRESH }, 0)
  await run($, 'name James')
  expect(toasts.some((toast) => toast.startsWith('🚀 Prepare for trouble!') && toast.endsWith("Meowth, that's right!"))).toBe(true)
})

test('the motto and the glitch wait while the pane is put away, end with the welcome, and a terminal sees no glitch', async () => {
  const $ = { ui: { invalidate: () => {} } }
  const ticks = (n: number) => {
    for (let i = 0; i < n; i += 1) {
      S.tick += 1
      stepWelcomeSecrets($)
    }
  }
  const before = { choosing: S.choosing, paneShown: S.paneShown, terminalOn: S.terminalOn, tick: S.tick, welcomeMotto: S.welcomeMotto, glitchUntil: S.glitchUntil }
  try {
    Object.assign(S, { choosing: true, paneShown: false, tick: 0 })
    welcomeNamed($, 'James')
    ticks(800)
    expect(S.welcomeMotto?.beat?.says).toBe('Prepare for trouble!')
    S.paneShown = true
    ticks(800)
    expect(S.welcomeMotto).toBeNull()
    welcomeNamed($, 'MissingNo.')
    expect(S.glitchUntil).not.toBeNull()
    S.choosing = false
    ticks(1)
    expect(S.glitchUntil).toBeNull()
    Object.assign(S, { choosing: true, terminalOn: true })
    welcomeNamed($, 'MissingNo.')
    expect(S.glitchUntil).toBeNull()
  } finally {
    Object.assign(S, before)
  }
})

test('every kind of name the welcome knows has words of its own', async () => {
  for (const id of WELCOME_IDS) expect(typeof WELCOME_GREETINGS[id]).toBe('string')
})

test('Enter pressed twice on the name moves the welcome on once, to the look step', async ($, on) => {
  const started = await startedWith($, on, { ...FRESH })
  const view = await mount($, 'pokemon', 'Pokémon')
  await view.press({ key: 'welcome-next-oak', in: 'welcome-next' })
  await Promise.all([view.post({ trainerName: 'Misty' }, { in: 'trainer-name' }), view.post({ trainerName: 'Misty' }, { in: 'trainer-name' })])
  expect(started.saved.trainer).toBe('Misty')
  expect(JSON.stringify(await view.drawn())).toContain('welcome-look-actions')
})

test('switching to Cozy mode mid-welcome leaves no look step its short welcome skips', async ($, on) => {
  const { view } = await named($, on, 'Leaf')
  expect(JSON.stringify(await view.drawn())).toContain('welcome-look-actions')
  await run($, 'mode cozy')
  expect(JSON.stringify(await view.drawn())).not.toContain('welcome-look-actions')
})
