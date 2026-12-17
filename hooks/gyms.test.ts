import { test, expect } from '../tests/kit.ts'
import { ANSWERED, anotherSession, BAND, oakSaid, paneEngine, quickTools, startedWith, toastsOf } from '../tests/helpers.ts'
import { cardHtml, renamedUnlocks, trainerXp, unlocksOf } from './card.js'
import { emblemSvg } from './emblem.js'
import { bigLeaderSvg, leaderSvg } from './gym-art.js'
import { bigNpcSvg, npcSvg } from './npc-art.js'
import { firstStarter, GYMS, foeFor, gymHitTimes, gymMatch, gymsOf, leagueOf, leagueStateOf, nextGym, typeAdvice } from './gyms.js'
import { xpAt } from './levels.js'
import { matchup, MON_TYPES } from './types.js'

const run = async ($, args: string) => (await $.command.run({ command: 'pokemon', args })).text
const FULL = { value: 100, at: 0 }

// A session showing mon at level, its band drawn so a battle has room, its tools working
async function gymReady($, on, mon: string, level: number, extra: Record<string, any> = {}) {
  const toasts = toastsOf(on)
  quickTools(on)
  on('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = { mon, wander: false, journal: [], stats: { [mon]: { xp: xpAt(level), food: FULL, happiness: FULL, ball: 'Poké Ball', ballKept: true } }, ...extra }
  const { clock } = await startedWith($, on, saved, 0)
  const band = await $.ui.mount({ ...BAND, surface: 'terminal' })
  await clock.advance(1000)
  return { saved, toasts, clock, band }
}

// Work until done says so, or the work runs out
async function workUntil($, clock, done: () => boolean, rounds = 40) {
  for (let k = 0; k < rounds && !done(); k++) {
    await $.tool.call({ tool: 'Read', file_path: '/work/a.ts' })
    await $.turn.complete(ANSWERED)
    await clock.advance(8000)
  }
}

test('types hit as in Red and Blue, and a leader\'s mon is as tough as its level and the matchup make it', () => {
  const vs = (a: string, d: string) => matchup(MON_TYPES[a], MON_TYPES[d])
  expect([vs('squirtle', 'onix'), vs('pikachu', 'dugtrio'), vs('charmander', 'vileplume'), vs('rattata', 'gastly'), vs('dratini', 'dragonair')]).toEqual([4, 0, 2, 0, 2])
  const brock = GYMS[0]
  expect(foeFor(brock, 0, { name: 'squirtle', level: 12 })).toMatchObject({ mon: 'geodude', level: 12, hits: 2, trainer: { key: 'brock', index: 0 } })
  expect(foeFor(brock, 0, { name: 'abra', level: 12 }).hits).toBe(5)
  expect(foeFor(brock, 0, { name: 'rattata', level: 12 }).hits).toBe(10)
  expect(foeFor(brock, 1, { name: 'abra', level: 7 }).hits).toBe(10)
  expect(foeFor(brock, 0, { name: 'pikachu', level: 30 }).hits).toBe(Infinity)
  // Scaled, as in Indigo League, the leader's mon comes up to two levels short of yours
  expect(foeFor(brock, 1, { name: 'abra', level: 40, scaled: true })).toMatchObject({ level: 38, hits: 5 })
  expect(foeFor(brock, 1, { name: 'abra', level: 10, scaled: true }).level).toBe(14)
  expect(gymHitTimes('onix', 'charmander')).toBe(2)
  expect(gymsOf({ brock: { at: 5, mon: 'squirtle' }, misty: 'garbage', mewtwo: { at: 1 } })).toEqual({ brock: { at: 5, mon: 'squirtle' } })
  expect(gymsOf('garbage')).toEqual({})
  expect(nextGym({ brock: { at: 1 } })?.leader).toBe('Misty')
  expect(nextGym(Object.fromEntries(GYMS.map((g) => [g.key, { at: 1 }])))).toBeNull()
})

test('a challenge sends the leader\'s mons out one after another, and beating the last earns the badge, the leader\'s TM, an item, and Trainer XP', { timeoutMs: 120000 }, async ($, on) => {
  const { saved, toasts, clock } = await gymReady($, on, 'squirtle', 20)
  expect(await run($, 'gym')).toBe('You challenge Leader Brock of the Rock-type gym! Squirtle steps up.')
  await clock.advance(5000)
  expect(toasts).toContain('Leader Brock sent out Geodude (Lv. 12)! Squirtle has the edge!')
  expect(await run($, 'catch')).toBe("You can't catch a Gym Leader's Pokémon!")
  await workUntil($, clock, () => Boolean(saved.gyms?.brock))
  // Toasts close together come out as one a moment later
  await clock.advance(1600)
  expect(toasts).toContain("Leader Brock's Geodude fainted!")
  expect(toasts).toContain('Leader Brock sent out Onix (Lv. 14)! Squirtle has the edge!')
  expect(toasts).toContain('You beat Leader Brock and earned the Boulder Badge! 🏅 With their TM, Squirtle learned Bide. 💿')
  expect(saved.gyms.brock).toMatchObject({ mon: 'squirtle', tm: true })
  expect(oakSaid(saved).some((said) => said.startsWith('The Boulder Badge is yours'))).toBe(true)
  expect(saved.stats.squirtle.learned).toEqual(['Bide'])
  expect(saved.journal.some((e) => e.kind === 'tm' && e.text === "Squirtle learned Bide from Leader Brock's TM")).toBe(true)
  expect(Object.keys(saved.bag ?? {})).toHaveLength(1)
  expect(saved.journal.some((e) => e.kind === 'gym' && e.text === 'Beat Leader Brock with Squirtle: the Boulder Badge')).toBe(true)
  expect(await run($, 'gyms')).toContain('🏅 Boulder Badge, from Brock (Rock)')
  expect(await run($, 'gyms')).toContain('🏟 Next: Leader Misty, Water type. Opens once one of your mons reaches Lv. 21.')
  expect(await run($, 'gym')).toBe("Leader Misty's gym opens once one of your mons reaches Lv. 21.")
  // The battle won, a task of Squirtle's research, saved within the minute
  await clock.advance(61000)
  expect(saved.research.squirtle.n.win).toBe(1)
})

test('a mon that can\'t touch the leader\'s mons is told so, and losing leaves it on 1 HP with no badge', { timeoutMs: 120000 }, async ($, on) => {
  const { saved, toasts, clock } = await gymReady($, on, 'pikachu', 15, { difficulty: 'indigo' })
  saved.stats.pikachu.hp = { value: 3, at: 0 }
  await run($, 'gym')
  await clock.advance(5000)
  expect(toasts).toContain("Leader Brock sent out Geodude (Lv. 13)! Pikachu can't hurt it! Switch to another mon.")
  await workUntil($, clock, () => toasts.some((t) => t.includes('wins this time')))
  expect(toasts).toContain("Pikachu can't fight on! Leader Brock wins this time. Rest up, then challenge the gym again.")
  expect(toasts.some((t) => t.startsWith("It doesn't affect Geodude"))).toBe(true)
  expect(saved.stats.pikachu.hp.value).toBe(1)
  expect(saved.stats.pikachu.fainted).toBeUndefined()
  expect(saved.gyms).toBeUndefined()
})

test('/pokemon run gives a gym battle up', async ($, on) => {
  const { saved, clock } = await gymReady($, on, 'squirtle', 20)
  await run($, 'gym')
  await clock.advance(5000)
  expect(await run($, 'run')).toBe('You forfeit the battle with Leader Brock. Challenge the gym again any time.')
  expect(saved.gyms).toBeUndefined()
})

test('the gyms open with the Trainer Card at Trainer Lv. 3', async ($, on) => {
  const { saved } = await gymReady($, on, 'squirtle', 20, { showAll: false, trainerLevel: 2 })
  expect(await run($, 'gym')).toBe('🔒 That opens at Trainer Lv. 3. /pokemon trainer shows what each level opens.')
  expect(saved.gyms).toBeUndefined()
})

test('a Trainer level saved past the top comes down to the top, Lv. 20', async ($, on) => {
  const { saved } = await gymReady($, on, 'squirtle', 20, { showAll: false, trainerLevel: 21 })
  expect(saved.trainerLevel).toBe(20)
  expect(await run($, 'trainer')).toMatch(/^Trainer Lv\. 20, \d+ XP, the top level/)
})

test('the card\'s old badges are ribbons now, and one held already is not unlocked again', async ($, on) => {
  expect(renamedUnlocks(['Boulder Badge', 'Bronze Fire Medal', 'Earth Badge'])).toEqual(['First Catch Ribbon', 'Bronze Fire Medal', 'Great Collector Ribbon'])
  expect(unlocksOf({ dex: { pidgey: { seen: 1, caught: 1 } } })).toContain('First Catch Ribbon')
  const toasts = toastsOf(on)
  on('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = { dex: { pidgey: { seen: 1, caught: 1 } }, unlocked: ['Boulder Badge'] }
  await startedWith($, on, saved, 0)
  await $.turn.complete(ANSWERED)
  expect(saved.unlocked).toContain('First Catch Ribbon')
  expect(saved.unlocked).not.toContain('Boulder Badge')
  expect(toasts.some((t) => t.includes('First Catch Ribbon'))).toBe(false)
})

test('the Gyms tab shows the badges, the next gym, and its Challenge button once it\'s open', async ($, on) => {
  await gymReady($, on, 'squirtle', 20, { gyms: { brock: { at: 1, mon: 'squirtle' } } })
  await run($, 'squirtle')
  const tab = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'gyms', props: { title: 'Gyms', isFocused: false, bodyColumns: 60, placement: 'tab', scroll: { offset: 0, bodyRows: 40 }, view: {} } })
  const text = JSON.stringify(await tab.drawn())
  expect(text).toContain('Gyms · Badges 1 / 8')
  // The next leader in pixels, saying their piece, and each gym as its leader with its badge
  expect(text).toContain('"alt":"Leader Misty"')
  expect(text).toContain('My water Pokémon will wash you right out of my gym!')
  expect(text).toContain('Leader Brock, the Boulder Badge')
  expect(text).toContain('A gym still to beat')
  expect(text).toContain('Next: Leader Misty, Water type. Opens once one of your mons reaches Lv. 21.')
  expect(text).not.toContain('Challenge Misty')
})

test('in a gym battle the pane shows the leader over the scene, a ball for each of their mons', async ($, on) => {
  const { clock } = await gymReady($, on, 'squirtle', 20)
  const pane = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'pokemon', props: { title: 'Pokémon', isFocused: false, bodyColumns: 60, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} } })
  expect(JSON.stringify(await pane.drawn())).not.toContain('Leader Brock')
  await run($, 'gym')
  await clock.advance(5000)
  const drawn = JSON.stringify(await pane.drawn())
  expect(drawn).toContain('"alt":"Leader Brock"')
  expect(drawn).toContain('● ●  Rock type')
})

test('a mon taken to the Pokémon Center mid-battle ends it with a word, and a feed waits for the leader\'s mon', async ($, on) => {
  const { saved, toasts, clock } = await gymReady($, on, 'squirtle', 20)
  saved.stats.squirtle.hp = { value: 10, at: 0 }
  await run($, 'gym')
  await clock.advance(5000)
  expect(await run($, 'feed')).toBe("Not now, Leader Brock's Geodude is right there!")
  await run($, 'center')
  await clock.advance(500)
  expect(toasts).toContain("The battle with Leader Brock ends: Squirtle can't fight on. Challenge the gym again any time.")
  expect(saved.gyms).toBeUndefined()
})

test('the mon on show running away in another session mid-battle ends the battle as fainting does', async ($, on) => {
  const { saved, toasts, clock } = await gymReady($, on, 'squirtle', 20, { sync: true, sessions: anotherSession() })
  saved.stats.pidgey = { xp: xpAt(12), food: FULL, happiness: FULL }
  await run($, 'gym')
  await clock.advance(5000)
  saved.stats = { ...saved.stats, squirtle: { ...saved.stats.squirtle, ranAway: { at: 1, variant: 'default' } } }
  await clock.advance(3000)
  expect(toasts).toContain("The battle with Leader Brock ends: Squirtle can't fight on. Challenge the gym again any time.")
  expect(saved.gyms).toBeUndefined()
})

test('each gym tells the types strong and weak against its team, and how a mon would fare', () => {
  expect(typeAdvice(GYMS[0])).toEqual({ strong: ['Water', 'Grass', 'Ice'], weak: ['Electric', 'Poison', 'Normal'] })
  expect(typeAdvice(GYMS[1]).strong).toEqual(['Grass', 'Electric', 'Bug'])
  expect(gymMatch(GYMS[0], 'squirtle', 14).word).toBe('strong')
  expect(gymMatch(GYMS[0], 'rattata', 14).word).toBe('weak')
  expect(gymMatch(GYMS[0], 'abra', 14).word).toBe('even')
  expect(gymMatch(GYMS[0], 'pikachu', 14)).toEqual({ hits: Infinity, word: "can't hurt them all" })
})

test('the Gyms tab names your best mons for the next gym, a click shows one, and says how the one on show would fare', async ($, on) => {
  const stats = { pikachu: { xp: xpAt(20), food: FULL, happiness: FULL }, squirtle: { xp: xpAt(15), caught: true }, rattata: { xp: xpAt(30), caught: true } }
  await gymReady($, on, 'pikachu', 20, { stats })
  const tab = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'gyms', props: { title: 'Gyms', isFocused: false, bodyColumns: 60, placement: 'tab', scroll: { offset: 0, bodyRows: 40 }, view: {} } })
  let text = JSON.stringify(await tab.drawn())
  expect(text).toContain('Strong here: Water, Grass, Ice · weak here: Electric, Poison, Normal')
  expect(text).toContain('Squirtle Lv. 15 · strong')
  expect(text).toContain("On show: Pikachu Lv. 20, can't hurt them all.")
  // Squirtle first, then Rattata, and Pikachu, which can't touch Brock's mons, last
  expect(text.indexOf('Squirtle Lv. 15')).toBeLessThan(text.indexOf('Rattata Lv. 30'))
  expect(text.indexOf('Rattata Lv. 30')).toBeLessThan(text.indexOf('Pikachu Lv. 20 ·'))
  await tab.press({ key: 'gym-show-squirtle', in: 'gym-picks' })
  text = JSON.stringify(await tab.drawn())
  expect(text).toContain('On show: Squirtle Lv. 15, strong.')
  expect(text).toContain('Squirtle Lv. 15 · strong ★')
  expect(await run($, 'gyms')).toContain("Your best picks: Squirtle Lv. 15 (strong), Rattata Lv. 30 (weak), Pikachu Lv. 20 (can't hurt them all).")
})

test('a win leaves the leader over the scene a moment, saying their piece beside the badge, and in Indigo League their mons come up to yours', { timeoutMs: 120000 }, async ($, on) => {
  const { saved, toasts, clock } = await gymReady($, on, 'squirtle', 40, { difficulty: 'indigo' })
  const pane = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'pokemon', props: { title: 'Pokémon', isFocused: false, bodyColumns: 60, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} } })
  await run($, 'gym')
  await clock.advance(5000)
  expect(toasts).toContain('Leader Brock sent out Geodude (Lv. 38)! Squirtle has the edge!')
  await workUntil($, clock, () => Boolean(saved.gyms?.brock))
  const drawn = JSON.stringify(await pane.drawn())
  expect(drawn).toContain('Your Pokémon cracked my defense. The Boulder Badge is yours.')
  expect(drawn).toContain('"alt":"Boulder Badge"')
  await clock.advance(10000)
  expect(JSON.stringify(await pane.drawn())).not.toContain('Leader Brock')
})

test('a gym opening is told once, and its Challenge waits in the Gyms tab, not under the scene', async ($, on) => {
  const { saved, toasts, clock } = await gymReady($, on, 'squirtle', 20)
  await clock.advance(31000)
  // Told in a terminal, as the session is till a pane is mounted on the desktop, by its commands
  const told = "🏟 Leader Brock's gym is open! /pokemon gyms tells your best picks for it, and /pokemon gym challenges the leader."
  expect(toasts.filter((t) => t === told)).toHaveLength(1)
  expect(saved.gymOpenTold).toBe('brock')
  await clock.advance(31000)
  expect(toasts.filter((t) => t === told)).toHaveLength(1)
  const pane = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'pokemon', props: { title: 'Pokémon', isFocused: false, bodyColumns: 60, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} } })
  expect(JSON.stringify(await pane.drawn())).not.toContain('Challenge Brock')
  const tab = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'gyms', props: { title: 'Gyms', isFocused: false, bodyColumns: 60, placement: 'tab', scroll: { offset: 0, bodyRows: 40 }, view: {} } })
  await tab.press({ key: 'gym-challenge', in: 'gym-tab' })
  expect(toasts).toContain('You challenge Leader Brock of the Rock-type gym! Squirtle steps up.')
})

test("with the mon in its pane, the Gyms tab's Challenge brings the mon's tab to the front, and with it in the band it doesn't", async ($, on) => {
  const { opened } = paneEngine(on)
  const { clock } = await gymReady($, on, 'squirtle', 20)
  const tab = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'gyms', props: { title: 'Gyms', isFocused: false, bodyColumns: 60, placement: 'tab', scroll: { offset: 0, bodyRows: 40 }, view: {} } })
  await tab.press({ key: 'gym-challenge', in: 'gym-tab' })
  expect(opened.some((e) => e.id === 'pokemon' && e.focus)).toBe(false)
  await run($, 'run')
  await clock.advance(20000)
  const pane = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'pokemon', props: { title: 'Pokémon', isFocused: false, bodyColumns: 60, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} } })
  await pane.drawn()
  await tab.press({ key: 'gym-challenge', in: 'gym-tab' })
  expect(opened.some((e) => e.id === 'pokemon' && e.focus)).toBe(true)
})

test('on the desktop the pane\'s picture scales, so a gym battle takes the room it needs however narrow the pane is', { timeoutMs: 60000 }, async ($, on) => {
  const { toasts, clock } = await gymReady($, on, 'venomoth', 40)
  const pane = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'pokemon', props: { title: 'Pokémon', isFocused: false, bodyColumns: 30, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} } })
  await pane.drawn()
  expect(await run($, 'gym')).toBe('You challenge Leader Brock of the Rock-type gym! Venomoth steps up.')
  await clock.advance(5000)
  expect(toasts.some((t) => t.startsWith('Leader Brock sent out Geodude'))).toBe(true)
  expect(JSON.stringify(await pane.drawn())).toContain('"alt":"Leader Brock"')
})

test('a terminal band too narrow for the leader\'s mons says so', async ($, on) => {
  const saved: Record<string, any> = { mon: 'venomoth', wander: false, stats: { venomoth: { xp: xpAt(40), food: FULL, happiness: FULL } } }
  const { clock } = await startedWith($, on, saved, 0)
  await $.ui.mount({ ...BAND, surface: 'terminal', viewport: { columns: 30, rows: 40 }, props: { ...BAND.props, bodyColumns: 30 } })
  await clock.advance(500)
  expect(await run($, 'gym')).toBe('The band is too narrow for a gym battle. Widen it and try again.')
})

test('a big wild mon comes to a narrow desktop pane too, the picture scaling down for it', { timeoutMs: 60000 }, async ($, on) => {
  const { toasts, clock } = await gymReady($, on, 'venomoth', 40, { debug: true })
  const pane = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'pokemon', props: { title: 'Pokémon', isFocused: false, bodyColumns: 30, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} } })
  await pane.drawn()
  expect(await run($, 'wild onix')).toBe('A wild Onix is on its way.')
  await clock.advance(8000)
  expect(toasts.some((t) => t.startsWith('A wild Onix (Lv.'))).toBe(true)
})

test('in a gym battle a mon of yours with the edge is marked in the Party to switch in, a press sending it in, the battle going on', { timeoutMs: 120000 }, async ($, on) => {
  const stats = { pikachu: { xp: xpAt(20), food: FULL, happiness: FULL }, squirtle: { xp: xpAt(18), caught: true } }
  const { saved, toasts, clock } = await gymReady($, on, 'pikachu', 20, { stats })
  const pane = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'pokemon', props: { title: 'Pokémon', isFocused: false, bodyColumns: 60, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} } })
  await run($, 'gym')
  await clock.advance(5000)
  expect(JSON.stringify(await pane.drawn())).toContain('⭐ Squirtle')
  await pane.post({ press: 'gym-party-pick-squirtle' }, { in: 'gym-party-row-0' })
  expect(toasts.at(-1)).toMatch(/Squirtle/)
  expect(JSON.stringify(await pane.drawn())).not.toContain('⭐ Squirtle')
  await workUntil($, clock, () => Boolean(saved.gyms?.brock))
  expect(saved.gyms.brock).toMatchObject({ mon: 'squirtle' })
  // The battle over, the mon on show as it began is offered back
  for (let k = 0; k < 20 && !JSON.stringify(await pane.drawn()).includes('↩ Back to Pikachu'); k++) await clock.advance(1000)
  expect(JSON.stringify(await pane.drawn())).toContain('"label":"↩ Back to Pikachu"')
  await pane.press({ key: 'gym-back', in: 'gym-next' })
  expect(saved.mon).toBe('pikachu')
  await clock.advance(1000)
  expect(JSON.stringify(await pane.drawn())).not.toContain('Back to Pikachu')
})

test('a buddy switched in for a gym battle is offered back as a buddy once it is over, with the mon on show as it began', { timeoutMs: 120000 }, async ($, on) => {
  const stats = { pikachu: { xp: xpAt(20), food: FULL, happiness: FULL }, squirtle: { xp: xpAt(30), caught: true } }
  const { saved, clock } = await gymReady($, on, 'pikachu', 20, { stats, buddies: ['squirtle'] })
  const pane = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'pokemon', props: { title: 'Pokémon', isFocused: false, bodyColumns: 60, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} } })
  await run($, 'gym')
  await clock.advance(5000)
  // With the buddy's row under the scene the Party's section has no room, and the one button stands in
  await pane.press({ key: 'gym-switch-squirtle', in: 'gym-switch' })
  expect(saved.buddies).toEqual([])
  await workUntil($, clock, () => Boolean(saved.gyms?.brock))
  for (let k = 0; k < 20 && !JSON.stringify(await pane.drawn()).includes('↩ Back to Pikachu'); k++) await clock.advance(1000)
  await pane.press({ key: 'gym-back', in: 'gym-next' })
  expect(saved.mon).toBe('pikachu')
  expect(saved.buddies).toEqual(['squirtle'])
})

test("the welcome's Pikachu, a buddy sent into a gym battle, walks back out by itself as the mon on show comes back, nothing locked asked", { timeoutMs: 120000 }, async ($, on) => {
  const stats = { squirtle: { xp: xpAt(22), food: FULL, happiness: FULL }, pikachu: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true, wilful: true } }
  const { saved, toasts, clock } = await gymReady($, on, 'squirtle', 22, { stats, buddies: ['pikachu'], mode: 'trainer', trainerLevel: 5, gyms: { brock: { at: 1, mon: 'squirtle' } }, story: { beats: { rocket1: { step: 1, won: 1 } } } })
  const pane = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'pokemon', props: { title: 'Pokémon', isFocused: false, bodyColumns: 60, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} } })
  await run($, 'gym')
  await clock.advance(5000)
  await run($, 'pikachu')
  expect(saved.mon).toBe('pikachu')
  expect(saved.buddies).toEqual([])
  await workUntil($, clock, () => Boolean(saved.gyms?.misty))
  for (let k = 0; k < 20 && !JSON.stringify(await pane.drawn()).includes('↩ Back to Squirtle'); k++) await clock.advance(1000)
  await pane.press({ key: 'gym-back', in: 'gym-next' })
  expect(saved.mon).toBe('squirtle')
  expect(saved.buddies).toEqual(['pikachu'])
  expect(toasts.join(' ')).not.toContain('🔒')
})

test("the Gyms tab shows the next leader's team, a mon seen before with its level and one not seen yet as a shadow", async ($, on) => {
  await gymReady($, on, 'squirtle', 20, { dex: { geodude: { seen: 1 } } })
  const tab = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'gyms', props: { title: 'Gyms', isFocused: false, bodyColumns: 60, placement: 'tab', scroll: { offset: 0, bodyRows: 40 }, view: {} } })
  const text = JSON.stringify(await tab.drawn())
  expect(text).toContain('THEIR TEAM')
  // The fight ahead, in a gold frame over the rest, its button in it once it's open
  expect(text).toMatch(/"borderColor":"warning".*🏟  GYM 1 OF 8 · BROCK.*gym-challenge/)
  expect(text).toContain('"alt":"Geodude"')
  expect(text).toContain('Lv. 12')
  expect(text).toContain('A mon not seen yet')
  expect(text).not.toContain('"alt":"Onix"')
})

test('with the mon in the band, the desktop band shows the leader at its left end, the switch button under them, and no Catch', { timeoutMs: 60000 }, async ($, on) => {
  const stats = { pikachu: { xp: xpAt(20), food: FULL, happiness: FULL }, squirtle: { xp: xpAt(18), caught: true } }
  const saved: Record<string, any> = { mon: 'pikachu', wander: false, pane: false, journal: [], stats }
  quickTools(on)
  const toasts = toastsOf(on)
  const { clock } = await startedWith($, on, saved, 0)
  const band = await $.ui.mount({ ...BAND, surface: 'desktop' })
  await clock.advance(1000)
  expect(JSON.stringify(await band.drawn())).not.toContain('Leader Brock')
  await run($, 'gym')
  await clock.advance(5000)
  const drawn = JSON.stringify(await band.drawn())
  // Compact beside the scene and the Egg, keeping its width rather than wrapping a letter a line
  expect(drawn).toContain('"alt":"Leader Brock"')
  expect(drawn).toContain('"label":"🔁 Squirtle"')
  // A leader's mon can't be caught, so only Attack shows
  expect(drawn).toContain('"label":"Attack"')
  expect(drawn).not.toContain('"label":"Catch"')
  expect(drawn).toMatch(/"key":"band-gym"[^}]*"flexShrink":0/)
  await band.press({ key: 'gym-switch-squirtle', in: 'gym-switch' })
  expect(saved.mon).toBe('squirtle')
  expect(toasts.some((t) => t.startsWith('Leader Brock sent out Geodude'))).toBe(true)
})

test('the switch suggested in a battle is of your Party only, a mon of the box left out however it would fare', { timeoutMs: 60000 }, async ($, on) => {
  // Oddish's Grass wears Geodude out faster than Squirtle's Water, but only Squirtle is in the Party
  const stats = { pikachu: { xp: xpAt(20), food: FULL, happiness: FULL }, squirtle: { xp: xpAt(18), caught: true }, oddish: { xp: xpAt(40), caught: true } }
  const saved: Record<string, any> = { mon: 'pikachu', wander: false, pane: false, journal: [], stats, partyPicks: ['squirtle'] }
  quickTools(on)
  const { clock } = await startedWith($, on, saved, 0)
  const band = await $.ui.mount({ ...BAND, surface: 'desktop' })
  await run($, 'gym')
  await clock.advance(5000)
  const drawn = JSON.stringify(await band.drawn())
  expect(drawn).toContain('"label":"🔁 Squirtle"')
  expect(drawn).not.toContain('Oddish')
})

test("an event's decorations show in the desktop band beside the Egg", async ($, on) => {
  const egg = { mon: 'pidgey', key: 'pidgey', tier: 'common', variant: 'default', steps: 10, total: 300 }
  const saved: Record<string, any> = { mon: 'squirtle', wander: false, pane: false, events: true, egg, stats: { squirtle: { xp: xpAt(20), food: FULL, happiness: FULL } } }
  const { clock } = await startedWith($, on, saved, new Date(2026, 9, 30, 22).getTime())
  const band = await $.ui.mount({ ...BAND, surface: 'desktop' })
  await clock.advance(500)
  const drawn = JSON.stringify(await band.drawn())
  // The decorations and the Egg both show in the band
  expect(drawn).toContain('Event decorations')
  expect(drawn).toContain('band-egg')
})

test('in the desktop band a gym battle has the Egg step aside, and the scene and its meters keep their width', { timeoutMs: 60000 }, async ($, on) => {
  const egg = { mon: 'pidgey', key: 'pidgey', tier: 'common', variant: 'default', steps: 10, total: 300 }
  const saved: Record<string, any> = { mon: 'squirtle', wander: false, pane: false, egg, journal: [], stats: { squirtle: { xp: xpAt(20), food: FULL, happiness: FULL } } }
  quickTools(on)
  const { clock } = await startedWith($, on, saved, 0)
  const band = await $.ui.mount({ ...BAND, surface: 'desktop' })
  await clock.advance(1000)
  expect(JSON.stringify(await band.drawn())).toContain('band-egg')
  await run($, 'gym')
  await clock.advance(5000)
  const drawn = JSON.stringify(await band.drawn())
  expect(drawn).toContain('band-gym')
  expect(drawn).not.toContain('band-egg')
  expect(drawn).not.toContain('"alt":"Egg"')
  expect(drawn).toContain('"flexDirection":"row","flexShrink":0')
  await run($, 'run')
  await clock.advance(20000)
  expect(JSON.stringify(await band.drawn())).toContain('band-egg')
})

test("badges won before the gyms gave TMs bring theirs once, a move known already going to the bag as its TM", async ($, on) => {
  const stats = { squirtle: { xp: xpAt(25), food: FULL, happiness: FULL, learned: ['Bide'] } }
  const gyms = { brock: { at: 1, mon: 'squirtle' }, misty: { at: 2, mon: 'squirtle' } }
  const { saved, toasts, clock } = await gymReady($, on, 'squirtle', 25, { stats, gyms })
  await clock.advance(31000)
  expect(toasts).toContain('💿 Your badges brought their TMs: Squirtle learned Bubble Beam.')
  expect(toasts).toContain('You found a TM34 Bide from Leader Brock! /pokemon bag holds it.')
  expect(saved.stats.squirtle.learned).toEqual(['Bide', 'Bubble Beam'])
  expect(saved.bag['TM34 Bide']).toBe(1)
  expect(saved.gyms.brock.tm && saved.gyms.misty.tm).toBe(true)
  await clock.advance(31000)
  expect(toasts.filter((t) => t.startsWith('💿 Your badges'))).toHaveLength(1)
})

test("a gym won before the Bag opens keeps its TM owed when the mon knows the move, and gives it once the Bag opens", async ($, on) => {
  const stats = { squirtle: { xp: xpAt(25), food: FULL, happiness: FULL, learned: ['Bide'] } }
  const gyms = { brock: { at: 1, mon: 'squirtle', tm: false } }
  const { saved, toasts, clock } = await gymReady($, on, 'squirtle', 25, { stats, gyms, showAll: false, trainerLevel: 4, trainerXp: 60 })
  await clock.advance(31000)
  expect(saved.gyms.brock.tm).toBe(false)
  expect(saved.bag?.['TM34 Bide']).toBeUndefined()
  saved.trainerLevel = 7
  saved.trainerXp = 250
  await clock.advance(61000)
  expect(saved.bag['TM34 Bide']).toBe(1)
  expect(saved.gyms.brock.tm).toBe(true)
  expect(toasts).toContain('You found a TM34 Bide from Leader Brock! /pokemon bag holds it.')
})

test("a TM from the bag teaches its move to a mon that doesn't know it, and is used up", async ($, on) => {
  const stats = { squirtle: { xp: xpAt(20), food: FULL, happiness: FULL, learned: ['Bide'] }, pikachu: { xp: xpAt(18), caught: true } }
  const { saved } = await gymReady($, on, 'squirtle', 20, { stats, bag: { 'TM34 Bide': 1 } })
  expect(await run($, 'use tm34 bide')).toBe('Squirtle knows Bide already.')
  expect(await run($, 'use tm34 bide pikachu')).toBe('💿 Pikachu learned Bide from TM34 Bide!')
  expect(saved.stats.pikachu.learned).toEqual(['Bide'])
  expect(saved.bag['TM34 Bide']).toBeUndefined()
  expect(await run($, 'bag')).not.toContain('TM34')
})

test('the terminal band has the leader in a line of words beside the scene', { timeoutMs: 60000 }, async ($, on) => {
  const { clock, band } = await gymReady($, on, 'squirtle', 20)
  await run($, 'gym')
  await clock.advance(5000)
  const drawn = JSON.stringify(await band.drawn())
  expect(drawn).toContain('🏟 Leader Brock')
  expect(drawn).toContain('● ●  Rock type')
})

// Every gym's badge, as a save holding all eight has them
const ALL_BADGES = Object.fromEntries(GYMS.map((g) => [g.key, { at: 1, mon: 'dragonite', tm: true }]))

test("the Champion's last mon is the starter that beats yours, the starter family caught first", () => {
  expect(firstStarter({ charmander: { caught: 5 }, wartortle: { caught: 3 }, bulbasaur: { seen: 1 } })).toBe('squirtle')
  expect(firstStarter({ pidgey: { caught: 1 } })).toBeNull()
  expect(leagueOf('squirtle').at(-1).team.at(-1)[0]).toBe('venusaur')
  expect(leagueOf('bulbasaur').at(-1).team.at(-1)[0]).toBe('charizard')
  expect(leagueOf(null).at(-1).team.at(-1)[0]).toBe('blastoise')
  expect(leagueOf(null).map((m) => m.leader)).toEqual(['Lorelei', 'Bruno', 'Agatha', 'Lance', 'Blue'])
  expect(leagueStateOf({ next: 2, run: ['onix'] })).toMatchObject({ next: 0, run: [] })
  expect(leagueStateOf('garbage')).toEqual({ next: 0, run: [], fame: [] })
})

test('with all eight badges the Elite Four and then the Champion are battled in a run, and beating the Champion enters the Hall of Fame', { timeoutMs: 240000 }, async ($, on) => {
  paneEngine(on)
  const { saved, toasts, clock } = await gymReady($, on, 'dragonite', 100, { gyms: ALL_BADGES, gymOpenTold: 'giovanni' })
  const pane = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'pokemon', props: { title: 'Pokémon', isFocused: false, bodyColumns: 60, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} } })
  await clock.advance(31000)
  expect(toasts).toContain('🏆 The Elite Four await you at the Indigo Plateau! The Gyms tab says what they ask of your team.')
  for (const [k, who] of ['Elite Four Lorelei', 'Elite Four Bruno', 'Elite Four Agatha', 'Elite Four Lance'].entries()) {
    expect(await run($, 'gym')).toBe('You face ' + who + ' at the Indigo Plateau! Dragonite steps up.')
    await workUntil($, clock, () => saved.league?.next === k + 1, 80)
    // Toasts close together come out as one a moment later
    await clock.advance(1600)
    expect(toasts.some((t) => t.startsWith('You beat ' + who + '!'))).toBe(true)
  }
  expect(await run($, 'gyms')).toContain('This run: Lorelei, Bruno, Agatha, and Lance beaten.')
  expect(await run($, 'gym')).toBe('You face Champion Blue at the Indigo Plateau! Dragonite steps up.')
  await workUntil($, clock, () => saved.league?.fame?.length === 1, 80)
  await clock.advance(1600)
  expect(toasts).toContain('Champion Blue sent out Blastoise (Lv. 65)!')
  expect(toasts).toContain('🏆 You beat Champion Blue! Dragonite entered the Hall of Fame. You are the Champion now!')
  expect(oakSaid(saved).some((said) => said.startsWith('You are the Champion!'))).toBe(true)
  // Fireworks fly over the scene a while
  const sky: string[] = []
  for (let k = 0; k < 6; k++) {
    sky.push(JSON.stringify(await pane.drawn()))
    await clock.advance(300)
  }
  expect(sky.some((d) => /#(6ae0ff|c89aff|ff6a6a)/.test(d))).toBe(true)
  expect(saved.league).toMatchObject({ next: 0, run: [], fame: [{ team: ['dragonite', 'dragonite', 'dragonite', 'dragonite', 'dragonite'] }] })
  // The whole team kept with it too: the mon on show first, the party after it, six at most
  expect(saved.league.fame[0].party[0]).toBe('dragonite')
  expect(saved.league.fame[0].party.length).toBeLessThanOrEqual(6)
  expect(saved.bag['Max Revive']).toBe(1)
  expect(saved.bag['Rare Candy']).toBeGreaterThanOrEqual(1)
  expect(saved.journal.some((e) => e.text === 'Became Champion: Dragonite entered the Hall of Fame')).toBe(true)
})

test("a forfeit at the Plateau starts the run again from Lorelei, and a trainer's mon can't be caught", { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await gymReady($, on, 'dragonite', 100, { gyms: ALL_BADGES, league: { next: 2, run: ['dragonite', 'dragonite'] } })
  expect(await run($, 'gym')).toBe('You face Elite Four Agatha at the Indigo Plateau! Dragonite steps up.')
  await clock.advance(5000)
  expect(await run($, 'catch')).toBe("You can't catch a trainer's Pokémon!")
  expect(await run($, 'run')).toBe('You forfeit the battle with Elite Four Agatha, and the run starts again from Elite Four Lorelei.')
  expect(saved.league).toMatchObject({ next: 0, run: [] })
})

test('before eight badges the Plateau waits, and the Gyms tab shows its trainers grey; once in a run, the next one leads the tab', async ($, on) => {
  const { saved, clock } = await gymReady($, on, 'dragonite', 60, { gyms: { brock: { at: 1, mon: 'dragonite', tm: true } }, tabsOpen: ['gyms-indigo'] })
  const tab = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'gyms', props: { title: 'Gyms', isFocused: false, bodyColumns: 60, placement: 'tab', scroll: { offset: 0, bodyRows: 60 }, view: {} } })
  const before = JSON.stringify(await tab.drawn())
  expect(before).toContain('🏆 INDIGO PLATEAU')
  expect(before).toContain('wait for a trainer with all eight badges and a mon at Lv. 55')
  expect(before).not.toContain('"alt":"Elite Four Lorelei"')
  expect(await run($, 'gyms')).not.toContain('Indigo Plateau')
  saved.gyms = ALL_BADGES
  saved.league = { next: 1, run: ['dragonite'] }
  await clock.advance(61000)
  const during = JSON.stringify(await tab.drawn())
  expect(during).toContain('"alt":"Elite Four Lorelei"')
  expect(during).toContain('Next: Elite Four Bruno, Fighting type.')
  expect(during).toContain('🏆 Face Bruno')
  expect(during).toContain('"alt":"A trainer still to meet"')
})

test("the Trainer Card keeps the Hall of Fame, a Champion's emblem wears a laurel, and becoming Champion is worth 50 Trainer XP", () => {
  const save = { gyms: ALL_BADGES, trainerLevel: 10, stats: { dragonite: { xp: xpAt(70) } }, league: { next: 0, run: [], fame: [{ at: Date.UTC(2026, 10, 1), team: ['dragonite', 'gengar'] }] } }
  const html = cardHtml(save, Date.UTC(2026, 10, 2))
  expect(html).toContain('Hall of Fame · 1')
  expect(html).toContain('Nov 1, 2026')
  expect(html).toContain(emblemSvg(10, false, true, true))
  expect(emblemSvg(10, false, true, true)).not.toBe(emblemSvg(10, false, true))
  expect(trainerXp(save) - trainerXp({ ...save, league: undefined })).toBe(50)
})

test('a run at the Plateau starts only with a ready team: the mon on show and its party all Lv. 30 or more, one fully evolved', { timeoutMs: 60000 }, async ($, on) => {
  const stats = { dragonair: { xp: xpAt(60), food: FULL, happiness: FULL }, abra: { xp: xpAt(12), caught: true }, venomoth: { xp: xpAt(40), caught: true } }
  const { saved } = await gymReady($, on, 'dragonair', 60, { stats, gyms: ALL_BADGES, partyPicks: ['abra'] })
  expect(await run($, 'gym')).toBe('The Elite Four face only a ready team. Your team still needs Lv. 30 for Abra and a fully evolved mon. /pokemon party add or remove <mon> changes the party.')
  expect(await run($, 'gyms')).toContain('Next: Elite Four Lorelei, Ice type. Open once your team is ready.')
  await run($, 'party remove abra')
  await run($, 'party add venomoth')
  expect(saved.partyPicks).toEqual(['venomoth'])
  expect(await run($, 'gyms')).toContain('Your team is ready.')
  expect(await run($, 'gym')).toBe('You face Elite Four Lorelei at the Indigo Plateau! Dragonair steps up.')
})

test('Scyther counts as fully evolved for the Plateau, as in gen 1, though Gold and Silver evolve it', { timeoutMs: 60000 }, async ($, on) => {
  const stats = { dragonair: { xp: xpAt(60), food: FULL, happiness: FULL }, scyther: { xp: xpAt(40), caught: true } }
  await gymReady($, on, 'dragonair', 60, { stats, gyms: ALL_BADGES, partyPicks: ['scyther'] })
  expect(await run($, 'gyms')).toContain('Your team is ready.')
})

const PANE = { plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'pokemon', props: { title: 'Pokémon', isFocused: false, bodyColumns: 60, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} } }

test("between a run's battles the next trainer's button and a Potion wait by the trainer, and in battle the trainer shows the run's progress", { timeoutMs: 60000 }, async ($, on) => {
  const stats = { dragonite: { xp: xpAt(100), food: FULL, happiness: FULL, hp: { value: 50, at: 0 } } }
  const { saved, toasts, clock } = await gymReady($, on, 'dragonite', 100, { stats, gyms: ALL_BADGES, league: { next: 1, run: ['dragonite'] }, bag: { 'Super Potion': 1 } })
  const pane = await $.ui.mount(PANE)
  await clock.advance(500)
  const between = JSON.stringify(await pane.drawn())
  expect(between).toContain('"label":"🏆 Face Elite Four Bruno"')
  expect(between).toContain('"label":"🧪 Super Potion for Dragonite"')
  await pane.press({ key: 'gym-heal-superpotion', in: 'gym-next' })
  expect(saved.bag['Super Potion']).toBeUndefined()
  expect(saved.stats.dragonite.hp.value).toBeGreaterThan(50)
  await pane.press({ key: 'gym-challenge', in: 'gym-next' })
  expect(toasts).toContain('You face Elite Four Bruno at the Indigo Plateau! Dragonite steps up.')
  await clock.advance(5000)
  // The pane has room for the trainer's big row: which of the run they are by their name
  expect(JSON.stringify(await pane.drawn())).toContain('Elite Four Bruno  · 2/5')
})

test("in Cozy mode a run at the Plateau waits: no next trainer's button or Potion over the scene", { timeoutMs: 60000 }, async ($, on) => {
  const stats = { dragonite: { xp: xpAt(100), food: FULL, happiness: FULL, hp: { value: 50, at: 0 } } }
  const { clock } = await gymReady($, on, 'dragonite', 100, { stats, gyms: ALL_BADGES, league: { next: 1, run: ['dragonite'] }, bag: { 'Super Potion': 1 }, mode: 'cozy' })
  const pane = await $.ui.mount(PANE)
  await clock.advance(500)
  const drawn = JSON.stringify(await pane.drawn())
  expect(drawn).not.toContain('🏆 Face')
  expect(drawn).not.toContain('🧪 Super Potion')
})

test("the Gyms tab lists your team against the Plateau's rule, and a button swaps a mon short of it for the best spare one", { timeoutMs: 60000 }, async ($, on) => {
  const stats = { dragonair: { xp: xpAt(60), food: FULL, happiness: FULL }, abra: { xp: xpAt(12), caught: true }, venomoth: { xp: xpAt(40), caught: true }, gengar: { xp: xpAt(45), caught: true } }
  const { saved, clock } = await gymReady($, on, 'dragonair', 60, { stats, gyms: ALL_BADGES, partyPicks: ['abra'] })
  const tab = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'gyms', props: { title: 'Gyms', isFocused: false, bodyColumns: 60, placement: 'tab', scroll: { offset: 0, bodyRows: 60 }, view: {} } })
  const before = JSON.stringify(await tab.drawn())
  expect(before).toContain('✅ Dragonair Lv. 60 · can still evolve')
  expect(before).toContain('❌ Abra Lv. 12 · can still evolve')
  expect(before).toContain('"label":"Swap Abra → Gengar"')
  await tab.press({ key: 'league-swap-abra-to-gengar', in: 'league-fixes' })
  expect(saved.partyPicks).toEqual(['gengar'])
  await clock.advance(61000)
  const after = JSON.stringify(await tab.drawn())
  expect(after).toContain('Your team is ready.')
  expect(after).toContain('"label":"🏆 Face Lorelei"')
})

test("the Hall of Fame shows in the Gyms tab with the latest Champion team's pictures", async ($, on) => {
  await gymReady($, on, 'dragonite', 60, { gyms: ALL_BADGES, league: { next: 0, run: [], fame: [{ at: Date.UTC(2026, 10, 1, 12), team: ['dragonite', 'dragonite', 'gengar'] }] }, tabsOpen: ['gyms-indigo'] })
  const tab = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'gyms', props: { title: 'Gyms', isFocused: false, bodyColumns: 60, placement: 'tab', scroll: { offset: 0, bodyRows: 60 }, view: {} } })
  const drawn = JSON.stringify(await tab.drawn())
  expect(drawn).toContain('🏆 INDIGO PLATEAU · CHAMPION')
  expect(drawn).toContain('Hall of Fame: 1 time, the latest on Nov 1, 2026:')
  expect(drawn).toContain('"alt":"Gengar"')
})

// The picture cells of the grids in a drawn tab holding a picture alt, with how wide and how many
// lines name it
function cellsOf(drawn, alt: string) {
  const found = []
  const walk = (node) => {
    if (!node || typeof node !== 'object') return
    const kids = node.props?.children ?? node.children
    const list = Array.isArray(kids) ? kids : kids ? [kids] : []
    if (node.props?.width?.endsWith?.('%') && list.some((kid) => kid?.props?.alt === alt)) found.push({ width: node.props.width, lines: list.length - 1 })
    list.forEach(walk)
  }
  walk(drawn)
  return found
}
const gymsTab = (bodyColumns: number) => ({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'gyms', props: { title: 'Gyms', isFocused: false, bodyColumns, placement: 'tab', scroll: { offset: 0, bodyRows: 60 }, view: {} } })
const GYMS_TAB = gymsTab(100)

test('the gyms are drawn small, eight across in a wide tab and each named alone, once every badge is won, the Plateau still big ahead', async ($, on) => {
  await gymReady($, on, 'dragonite', 60, { gyms: ALL_BADGES, league: { next: 1, run: ['dragonite'] }, tabsOpen: ['gyms-indigo'] })
  const drawn = await (await $.ui.mount(GYMS_TAB)).drawn()
  expect(cellsOf(drawn, 'Leader Brock, the Boulder Badge')).toEqual([{ width: '12%', lines: 1 }])
  expect(cellsOf(drawn, 'Elite Four Lorelei')).toEqual([{ width: '20%', lines: 2 }])
})

test('the Plateau and the Hall of Fame are drawn small, eight across in a wide tab, once Champion', async ($, on) => {
  await gymReady($, on, 'dragonite', 60, { gyms: ALL_BADGES, league: { next: 0, run: [], fame: [{ at: Date.UTC(2026, 10, 1, 12), team: ['dragonite', 'gengar'] }] }, tabsOpen: ['gyms-indigo'] })
  const drawn = await (await $.ui.mount(GYMS_TAB)).drawn()
  expect(cellsOf(drawn, 'Elite Four Lorelei')).toEqual([{ width: '12%', lines: 1 }])
  expect(cellsOf(drawn, 'Gengar')).toEqual([{ width: '12%', lines: 1 }])
})

test('in a narrower tab a stage done has fewer across, so each name keeps a line, never more than while it was ahead', async ($, on) => {
  await gymReady($, on, 'dragonite', 60, { gyms: ALL_BADGES, league: { next: 0, run: [], fame: [{ at: Date.UTC(2026, 10, 1, 12), team: ['dragonite', 'gengar'] }] }, tabsOpen: ['gyms-indigo'] })
  const drawn = await (await $.ui.mount(gymsTab(60))).drawn()
  expect(cellsOf(drawn, 'Leader Brock, the Boulder Badge')).toEqual([{ width: '20%', lines: 1 }])
  expect(cellsOf(drawn, 'Elite Four Lorelei')).toEqual([{ width: '20%', lines: 1 }])
  expect(cellsOf(drawn, 'Gengar')).toEqual([{ width: '25%', lines: 1 }])
})

test("a Champion's run under way draws the Plateau big again, the beaten ones told", async ($, on) => {
  await gymReady($, on, 'dragonite', 60, { gyms: ALL_BADGES, league: { next: 2, run: ['dragonite', 'dragonite'], fame: [{ at: Date.UTC(2026, 10, 1, 12), team: ['dragonite'] }] }, tabsOpen: ['gyms-indigo'] })
  const drawn = await (await $.ui.mount(GYMS_TAB)).drawn()
  expect(cellsOf(drawn, 'Elite Four Lorelei')).toEqual([{ width: '20%', lines: 2 }])
  expect(JSON.stringify(drawn)).toContain('"beaten"')
})

test("Kanto's Champion off to Johto sees Johto's gyms and Plateau big, none of them done", async ($, on) => {
  await gymReady($, on, 'dragonite', 60, { gyms: ALL_BADGES, league: { next: 0, run: [], fame: [{ at: Date.UTC(1969, 11, 20), team: ['dragonite'] }] }, johto: { departed: '1969-12-27', starter: 'cyndaquil' }, region: { name: 'johto', day: '1969-12-28', from: 'kanto' }, tabsOpen: ['gyms-indigo'] })
  const drawn = await (await $.ui.mount(GYMS_TAB)).drawn()
  expect(new Set(cellsOf(drawn, 'A gym still to beat').map((cell) => cell.width))).toEqual(new Set(['25%']))
  expect(new Set(cellsOf(drawn, 'A trainer still to meet').map((cell) => cell.width))).toEqual(new Set(['20%']))
})

test('once Champion, between runs, the Gyms tab leads with a short frame to run the Plateau again, the whole panel back for a run under way', async ($, on) => {
  const fame = [{ at: Date.UTC(2026, 10, 1, 12), team: ['dragonite'] }]
  const props = { title: 'Gyms', isFocused: false, bodyColumns: 60, placement: 'tab', scroll: { offset: 0, bodyRows: 60 }, view: {} }
  await gymReady($, on, 'dragonite', 60, { gyms: ALL_BADGES, league: { next: 0, run: [], fame } })
  const tab = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'gyms', props })
  const between = JSON.stringify(await tab.drawn())
  expect(between).toContain('🏆 CHAMPION · THE PLATEAU WAITS FOR ANOTHER RUN')
  expect(between).not.toContain('THEIR TEAM')
  expect(between).not.toContain('YOUR BEST PICKS')
})

test('once Champion, a run under way at the Plateau shows the whole panel of the next trainer', async ($, on) => {
  const fame = [{ at: Date.UTC(2026, 10, 1, 12), team: ['dragonite'] }]
  const props = { title: 'Gyms', isFocused: false, bodyColumns: 60, placement: 'tab', scroll: { offset: 0, bodyRows: 60 }, view: {} }
  await gymReady($, on, 'dragonite', 60, { gyms: ALL_BADGES, league: { next: 1, run: ['dragonite'], fame } })
  const tab = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'gyms', props })
  const during = JSON.stringify(await tab.drawn())
  expect(during).not.toContain('THE PLATEAU WAITS FOR ANOTHER RUN')
  expect(during).toContain('THEIR TEAM')
})

test('Cozy mode sets the gyms aside: no Gyms button, tab, battle, or toast, and a battle under way keeps the mode as it is', { timeoutMs: 60000 }, async ($, on) => {
  // Its evolving on its own, as Cozy mode has it, turned off there so Squirtle stays as it is
  const { saved, toasts, clock } = await gymReady($, on, 'squirtle', 20, { mode: 'cozy', trainerLevel: 10, cozyAutos: { evolve: false } })
  await clock.advance(31000)
  expect(toasts.some((t) => t.includes('gym is open'))).toBe(false)
  expect(await run($, 'gym')).toBe('Gyms are set aside in Cozy mode. /pokemon mode trainer brings them back as they were.')
  const tab = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'gyms', props: { title: 'Gyms', isFocused: false, bodyColumns: 60, placement: 'tab', scroll: { offset: 0, bodyRows: 40 }, view: {} } })
  expect(JSON.stringify(await tab.drawn())).toContain('Gyms are set aside in Cozy mode.')
  await run($, 'mode trainer')
  expect(await run($, 'gym')).toBe('You challenge Leader Brock of the Rock-type gym! Squirtle steps up.')
  expect(await run($, 'mode cozy')).toBe('Finish the battle with the trainer first, or give it up with /pokemon run.')
  expect(saved.mode).toBe('trainer')
})

test('with room under the scene the trainer gets a big row of their own, saying their piece in a bubble, and the strip over the scene otherwise', { timeoutMs: 120000 }, async ($, on) => {
  const { clock } = await gymReady($, on, 'squirtle', 20)
  await run($, 'gym')
  await clock.advance(5000)
  const pane = (bodyRows: number) => $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'pokemon', props: { title: 'Pokémon', isFocused: false, bodyColumns: 60, placement: 'dock', scroll: { offset: 0, bodyRows }, view: {} } })
  const tall = await pane(60)
  await clock.advance(100)
  let drawn = JSON.stringify(await tall.drawn())
  expect(drawn).toContain('"key":"trainer-row"')
  expect(drawn).toContain(GYMS[0].says)
  await tall.unmount()
  const short = await pane(16)
  await clock.advance(100)
  drawn = JSON.stringify(await short.drawn())
  expect(drawn).not.toContain('"key":"trainer-row"')
  expect(drawn).toContain('Leader Brock')
  expect(drawn).not.toContain(GYMS[0].says)
})

test('the big row draws every trainer at twice the size, with eyes, brows, and shading the small pictures have no room for', () => {
  for (const key of ['brock', 'misty', 'surge', 'erika', 'koga', 'sabrina', 'blaine', 'giovanni', 'lorelei', 'bruno', 'agatha', 'lance', 'blue', 'grunt', 'jessie', 'james']) {
    expect(leaderSvg(key)).toContain('viewBox="0 0 12 17"')
    expect(bigLeaderSvg(key)).toContain('viewBox="0 0 24 34"')
  }
  for (const key of ['nerd', 'museum', 'lab', 'girl', 'karate', 'salesman']) {
    expect(npcSvg(key)).toContain('viewBox="0 0 12 17"')
    expect(bigNpcSvg(key)).toContain('viewBox="0 0 24 34"')
  }
  // The big ones have an eye's white the small pictures have no room for
  expect(bigLeaderSvg('jessie')).toContain('#ffffff')
  expect(leaderSvg('jessie')).not.toContain('#ffffff')
})

test("a pane with room shows the Party's mons to switch in, the super effective ones in gold with a ⭐, the helpless marked ✖", { timeoutMs: 120000 }, async ($, on) => {
  const stats = { pikachu: { xp: xpAt(20), food: FULL, happiness: FULL }, squirtle: { xp: xpAt(18), caught: true }, voltorb: { xp: xpAt(15), caught: true }, oddish: { xp: xpAt(12), caught: true, fainted: true } }
  const { saved, toasts, clock } = await gymReady($, on, 'pikachu', 20, { stats, partyPicks: ['squirtle', 'voltorb', 'oddish'] })
  const pane = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'pokemon', props: { title: 'Pokémon', isFocused: false, bodyColumns: 60, placement: 'dock', scroll: { offset: 0, bodyRows: 90 }, view: {} } })
  await run($, 'gym')
  await clock.advance(5000)
  const drawn = JSON.stringify(await pane.drawn())
  expect(drawn).toContain('🔁 Switch in from your Party (⭐ super effective):')
  // Squirtle's Water beats Geodude's Rock and Ground, and its frame is gold
  expect(drawn).toMatch(/"borderColor":"warning"[^]*?⭐ Squirtle/)
  expect(drawn).toContain('Lv. 18')
  // Voltorb's Electric can't touch Ground, and Oddish, fainted, is greyed with no press
  expect(drawn).toContain('✖ Voltorb')
  expect(drawn).toMatch(/Oddish[^]{0,300}?fainted/)
  expect(drawn).not.toContain('gym-party-pick-oddish')
  // The section takes the one button's place
  expect(drawn).not.toContain('🔁 Switch to Squirtle, who has the edge')
  await pane.post({ press: 'gym-party-pick-squirtle' }, { in: 'gym-party-row-0' })
  expect(toasts.at(-1)).toMatch(/Squirtle/)
  expect(saved.mon).toBe('squirtle')
  expect(JSON.stringify(await pane.drawn())).not.toContain('⭐ Squirtle')
})


test("a pane with too little room for the Party's pictures shows its mons fit to battle as a row of buttons, marked alike", { timeoutMs: 120000 }, async ($, on) => {
  const stats = { pikachu: { xp: xpAt(20), food: FULL, happiness: FULL }, squirtle: { xp: xpAt(18), caught: true }, voltorb: { xp: xpAt(15), caught: true }, oddish: { xp: xpAt(12), caught: true, fainted: true } }
  const { saved, clock } = await gymReady($, on, 'pikachu', 20, { stats, partyPicks: ['squirtle', 'voltorb', 'oddish'] })
  const pane = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'pokemon', props: { title: 'Pokémon', isFocused: false, bodyColumns: 60, placement: 'dock', scroll: { offset: 0, bodyRows: 32 }, view: {} } })
  await run($, 'gym')
  await clock.advance(5000)
  const drawn = JSON.stringify(await pane.drawn())
  // The section's title over the row, and no pictures
  expect(drawn).toContain('🔁 Switch in from your Party (⭐ super effective):')
  expect(drawn).not.toContain('gym-party-row-0')
  // Squirtle framed in gold, its ⭐ inside, Voltorb in grey
  expect(drawn).toContain('"key":"gym-switch-squirtle","label":"⭐ Squirtle","frame":"warning"}')
  expect(drawn).toContain('"key":"gym-switch-voltorb","label":"✖ Voltorb","frame":"inactive"}')
  // Oddish, fainted, is left out, and the row takes the one button's place
  expect(drawn).not.toContain('gym-switch-oddish')
  expect(drawn).not.toContain('who has the edge')
  await pane.press({ key: 'gym-switch-squirtle', in: 'gym-party-buttons' })
  expect(saved.mon).toBe('squirtle')
})

test("with debug, /pokemon switchrow has a pane with room for the Party's pictures show its row of buttons instead, off bringing the pictures back", { timeoutMs: 120000 }, async ($, on) => {
  const stats = { pikachu: { xp: xpAt(20), food: FULL, happiness: FULL }, squirtle: { xp: xpAt(18), caught: true } }
  const { clock } = await gymReady($, on, 'pikachu', 20, { stats, partyPicks: ['squirtle'], debug: true })
  const pane = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'pokemon', props: { title: 'Pokémon', isFocused: false, bodyColumns: 60, placement: 'dock', scroll: { offset: 0, bodyRows: 90 }, view: {} } })
  await run($, 'gym')
  await clock.advance(5000)
  expect(JSON.stringify(await pane.drawn())).toContain('gym-party-row-0')
  expect(await run($, 'switchrow')).toContain('/pokemon switchrow off ends it.')
  await clock.advance(1000)
  let drawn = JSON.stringify(await pane.drawn())
  expect(drawn).not.toContain('gym-party-row-0')
  expect(drawn).toContain('"key":"gym-switch-squirtle","label":"⭐ Squirtle","frame":"warning"}')
  await run($, 'switchrow off')
  await clock.advance(1000)
  drawn = JSON.stringify(await pane.drawn())
  expect(drawn).toContain('gym-party-row-0')
})

test("with debug, /pokemon switchrow pictures has a pane too short for the Party's pictures show them anyway", { timeoutMs: 120000 }, async ($, on) => {
  const stats = { pikachu: { xp: xpAt(20), food: FULL, happiness: FULL }, squirtle: { xp: xpAt(18), caught: true }, voltorb: { xp: xpAt(15), caught: true } }
  const { clock } = await gymReady($, on, 'pikachu', 20, { stats, partyPicks: ['squirtle', 'voltorb'], debug: true })
  const pane = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'pokemon', props: { title: 'Pokémon', isFocused: false, bodyColumns: 60, placement: 'dock', scroll: { offset: 0, bodyRows: 32 }, view: {} } })
  await run($, 'gym')
  await clock.advance(5000)
  expect(JSON.stringify(await pane.drawn())).not.toContain('gym-party-row-0')
  expect(await run($, 'switchrow pictures')).toContain("shows the Party's pictures")
  await clock.advance(1000)
  expect(JSON.stringify(await pane.drawn())).toContain('gym-party-row-0')
  expect(await run($, 'switchrow sideways')).toContain('switchrow pictures the pictures')
})

test("the pane counts its pictures' rows by the mon size, so at medium the Party's pictures fit where at big only the row does", { timeoutMs: 120000 }, async ($, on) => {
  const stats = { pikachu: { xp: xpAt(20), food: FULL, happiness: FULL }, squirtle: { xp: xpAt(30), caught: true, food: FULL, happiness: FULL }, voltorb: { xp: xpAt(15), caught: true } }
  const { saved, clock } = await gymReady($, on, 'pikachu', 20, { stats, buddies: ['squirtle'], partyPicks: ['squirtle', 'voltorb'], monSize: 'big', debug: true })
  const pane = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'pokemon', props: { title: 'Pokémon', isFocused: false, bodyColumns: 60, placement: 'dock', scroll: { offset: 0, bodyRows: 42 }, view: {} } })
  await run($, 'gym')
  await clock.advance(5000)
  let drawn = JSON.stringify(await pane.drawn())
  expect(drawn).toContain('gym-party-buttons')
  expect(drawn).not.toContain('gym-party-row-0')
  await run($, 'monsize medium')
  expect(saved.monSize).toBe('medium')
  await clock.advance(1000)
  drawn = JSON.stringify(await pane.drawn())
  expect(drawn).toContain('gym-party-row-0')
})

test("the Gyms tab shows its badges, then the fight ahead, and folds the Plateau till its title is pressed", async ($, on) => {
  const { saved, clock } = await gymReady($, on, 'dragonite', 60, { gyms: { brock: { at: 1, mon: 'dragonite', tm: true } } })
  const tab = await $.ui.mount({ plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'gyms', props: { title: 'Gyms', isFocused: false, bodyColumns: 60, placement: 'tab', scroll: { offset: 0, bodyRows: 60 }, view: {} } })
  let drawn = JSON.stringify(await tab.drawn())
  expect(drawn.indexOf('Leader Brock, the Boulder Badge')).toBeLessThan(drawn.indexOf('THEIR TEAM'))
  expect(drawn).toContain('▸ 🏆 INDIGO PLATEAU')
  expect(drawn).not.toContain('wait for a trainer with all eight badges')
  await tab.press({ key: 'tab-fold-gyms-indigo', in: 'tab-fold-gyms-indigo' })
  expect(saved.tabsOpen).toEqual(['gyms-indigo'])
  await clock.advance(100)
  drawn = JSON.stringify(await tab.drawn())
  expect(drawn).toContain('▾ 🏆 INDIGO PLATEAU')
  expect(drawn).toContain('wait for a trainer with all eight badges')
})
