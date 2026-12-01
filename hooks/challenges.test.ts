import { test, expect } from '../tests/kit.ts'
import { ANSWERED, BAND, quickTools, startedWith, toastsOf } from '../tests/helpers.ts'
import { faceKeyAt, faceOf, finalForm, rematchOf, TOWER_STAGE, TOWER_TRAINERS, towerOf, towerTrainer } from './challenges.js'
import { GYMS, leagueOf } from './gyms.js'
import { xpAt } from './levels.js'
import { S } from './state.js'
import { sendOut } from './play/gyms.js'

// The challenges of Trainer Lv. 10: rematches with the trainers beaten, and the Battle Tower

const run = async ($, args: string) => (await $.command.run({ command: 'pokemon', args })).text
const FULL = { value: 100, at: 0 }
const LV10 = { trainerLevel: 10, showAll: false }
const BROCK_WON = { gyms: { brock: { at: 0, mon: 'squirtle', tm: true } } }

// A session showing mon at level, its band drawn so a battle has room, its tools working
async function ready($, on, mon: string, level: number, extra: Record<string, any> = {}) {
  const toasts = toastsOf(on)
  quickTools(on)
  on('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = { mon, wander: false, journal: [], stats: { [mon]: { xp: xpAt(level), food: FULL, happiness: FULL } }, ...extra }
  const { clock } = await startedWith($, on, saved, 0)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  await clock.advance(1000)
  return { saved, toasts, clock }
}
// Work until done says so, or the work runs out
async function workUntil($, clock, done: () => boolean, rounds = 40) {
  for (let k = 0; k < rounds && !done(); k++) {
    await $.tool.call({ tool: 'Read', file_path: '/work/a.ts' })
    await $.turn.complete(ANSWERED)
    await clock.advance(8000)
  }
}

test("a rematch has the trainer's team fully evolved at the level given, under a key of its own, drawn as them", () => {
  expect(rematchOf(GYMS[0], 65)).toMatchObject({ key: 'rematch-brock', rematch: 'brock', portraits: ['brock'], team: [['golem', 65], ['onix', 65]] })
  // No badge to win again, nor the first battle's words of it
  expect(rematchOf(GYMS[0], 65).badge).toBeUndefined()
  expect(rematchOf(GYMS[0], 65).beaten).not.toContain('Badge')
  expect([finalForm('pikachu'), finalForm('caterpie'), finalForm('tauros')]).toEqual(['raichu', 'butterfree', 'tauros'])
})

test("the Tower brings the faces you beat for its first battles, its own trainers next, then anyone, never one twice in a row, each a level stronger", () => {
  const beaten = [...GYMS, ...leagueOf('charmander')]
  const known = beaten.map((g) => g.key)
  const own = TOWER_TRAINERS.map((g) => g.key)
  for (let seed = 1; seed <= 40; seed++) {
    const tower = { seed, start: 30, streak: 0 }
    let before = null
    for (let n = 0; n < 3 * TOWER_STAGE; n++) {
      const trainer = towerTrainer(tower, n, beaten)
      const face = trainer.portraits[0]
      if (n < TOWER_STAGE) expect(known).toContain(face)
      else if (n < 2 * TOWER_STAGE) expect(own).toContain(face)
      expect(face).not.toBe(before)
      expect(trainer).toMatchObject({ key: 'battle-tower-' + n, tower: n, seed })
      expect(trainer.badge).toBeUndefined()
      expect(trainer.team).toHaveLength(3)
      expect(trainer.team.every(([, level]) => level === Math.min(100, 30 + n))).toBe(true)
      before = face
    }
  }
})

test('the face a run has at hand is the one it keeps, however many badges are won meanwhile', () => {
  const two = GYMS.slice(0, 2)
  const all = [...GYMS, ...leagueOf('charmander')]
  // A run just begun, with two badges to its name: seed 1 gives Misty for the first battle
  const face = faceKeyAt({ seed: 1 }, 0, two)
  expect(face).toBe('misty')
  // The chain worked out afresh with every badge won would give someone else entirely
  expect(faceKeyAt({ seed: 1 }, 0, all)).toBe('bruno')
  const run = towerOf({ run: { seed: 1, start: 30, streak: 0, face } }).run
  expect(run.face).toBe('misty')
  // Six more badges and the Plateau beaten: the battle at hand is still with Misty
  expect(faceOf(run, 0, all).key).toBe('misty')
  expect(towerTrainer(run, 0, all).portraits[0]).toBe('misty')
  // And the next one, settled as this is won, is never the one just met
  expect(faceKeyAt(run, 1, all, run.face)).not.toBe('misty')
})

test('a run saved before the face was written down keeps the one its chain was giving', () => {
  const two = GYMS.slice(0, 2)
  const all = [...GYMS, ...leagueOf('charmander')]
  const old = towerOf({ run: { seed: 1, start: 30, streak: 0 } }).run
  expect(old.face).toBeUndefined()
  // Adopted with the badges it was played with, it takes the face the chain was already giving
  const adopted = { ...old, face: faceOf(old, 0, two).key }
  expect(adopted.face).toBe('misty')
  // And from then on that face holds, as a run begun with it does
  expect(faceOf(adopted, 0, all).key).toBe('misty')
})

test('the Tower as saved: sound counts kept, a broken run dropped', () => {
  expect(towerOf(null)).toEqual({ best: 0, runs: 0, run: null })
  expect(towerOf({ best: 'x', runs: 2, run: { seed: 5, start: 40, streak: 3 } })).toEqual({ best: 3, runs: 2, run: { seed: 5, start: 40, streak: 3 } })
  expect(towerOf({ best: 9, run: { seed: 'x' } })).toEqual({ best: 9, runs: 0, run: null })
})

test('below Trainer Lv. 10 the rematches and the Tower are shut', async ($, on) => {
  const low = await ready($, on, 'squirtle', 20, { trainerLevel: 9, showAll: false, ...BROCK_WON })
  expect(await run($, 'rematch brock')).toContain('That opens at Trainer Lv. 10')
  expect(await run($, 'tower')).toContain('That opens at Trainer Lv. 10')
  expect(low.saved.tower).toBeUndefined()
})

test('in Cozy mode the rematches and the Tower are set aside', async ($, on) => {
  await ready($, on, 'squirtle', 20, { ...LV10, mode: 'cozy', ...BROCK_WON })
  expect(await run($, 'rematch')).toContain('set aside in Cozy mode')
  expect(await run($, 'tower')).toContain('set aside in Cozy mode')
})

test('a rematch with a leader whose badge is won comes once a day, their team fully evolved past your best mon, its win bringing an item', { timeoutMs: 120000 }, async ($, on) => {
  const { saved, toasts, clock } = await ready($, on, 'squirtle', 20, { ...LV10, ...BROCK_WON })
  expect(await run($, 'rematch')).toBe('Rematches open today, their mons fully evolved at Lv. 25: Leader Brock. /pokemon rematch <name> takes one on.')
  expect(await run($, 'rematch misty')).toBe('No rematch with "misty". /pokemon rematch lists the ones open today.')
  expect(await run($, 'rematch brock')).toMatch(/^A rematch! Leader Brock: “.+” Their mons are at Lv\. 25\.$/)
  await clock.advance(5000)
  expect(toasts.some((line) => line.startsWith('Leader Brock sent out Golem (Lv. 25)!'))).toBe(true)
  await workUntil($, clock, () => Boolean(saved.rematches?.brock))
  await clock.advance(1600)
  expect(toasts).toContain('You won the rematch with Leader Brock! 🏆')
  expect(saved.rematches.brock).toMatchObject({ wins: 1 })
  expect(Object.keys(saved.bag ?? {})).toHaveLength(1)
  expect(saved.journal.some((e) => e.kind === 'gym' && e.text === 'Won a rematch with Leader Brock, with Squirtle')).toBe(true)
  // The badge stays as it was, and the day's rematch is had
  expect(saved.gyms).toEqual(BROCK_WON.gyms)
  expect(await run($, 'rematch brock')).toBe('You won your rematch with Leader Brock today. Come back tomorrow.')
  expect(await run($, 'rematch')).toBe('You had every rematch today. Come back tomorrow.')
})

test('the Battle Tower goes battle after battle, a win carrying the streak on, and leaving keeps the best', { timeoutMs: 120000 }, async ($, on) => {
  const { saved, toasts, clock } = await ready($, on, 'alakazam', 50, { ...LV10, tower: { best: 2, runs: 1, run: { seed: 7, start: 5, streak: 2 } } })
  expect(await run($, 'tower')).toMatch(/^Battle Tower, battle 3! .+: “.+” Their mons are at Lv\. 7\.$/)
  await workUntil($, clock, () => saved.tower?.run?.streak === 3)
  const told = () => toasts.some((line) => line.endsWith('Battle Tower: 3 wins in a row. A new best! /pokemon tower for the next.'))
  for (let k = 0; k < 10 && !told(); k++) await clock.advance(500)
  expect(told()).toBe(true)
  expect(saved.tower).toMatchObject({ best: 3, runs: 1, run: { seed: 7, start: 5, streak: 3 } })
  expect(await run($, 'tower leave')).toBe('You leave the Battle Tower with a streak of 3.')
  expect(saved.tower).toEqual({ best: 3, runs: 2, run: null })
  await clock.advance(1000)
  expect(saved.journal.filter((e) => e.kind === 'gym').map((e) => e.text)).toContain('Battle Tower: a streak of 3')
  expect(await run($, 'tower leave')).toBe("You aren't in the Battle Tower. /pokemon tower starts a run.")
})

test('a Tower battle given up ends the run, its streak noted', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await ready($, on, 'alakazam', 50, { ...LV10, tower: { best: 5, runs: 1, run: { seed: 7, start: 5, streak: 4 } } })
  await run($, 'tower')
  await clock.advance(5000)
  expect(await run($, 'run')).toMatch(/^You forfeit the battle with .+\. Your Battle Tower streak ends at 4\.$/)
  await clock.advance(1000)
  expect(saved.tower).toEqual({ best: 5, runs: 2, run: null })
})

test("with no trainer beaten yet the Tower's own stand in for the faces you know", () => {
  const own = TOWER_TRAINERS.map((g) => g.key)
  for (let n = 0; n < 3 * TOWER_STAGE; n++) expect(own).toContain(towerTrainer({ seed: 3, start: 20, streak: 0 }, n, []).portraits[0])
})

test('a Tower battle ends only the run it was fought in, another session having started a new one meanwhile', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await ready($, on, 'alakazam', 50, { ...LV10, tower: { best: 5, runs: 1, run: { seed: 7, start: 5, streak: 4 } } })
  await run($, 'tower')
  await clock.advance(5000)
  // Another session leaves and starts a run of its own
  saved.tower = { best: 5, runs: 2, run: { seed: 9, start: 5, streak: 0 } }
  await run($, 'run')
  await clock.advance(1000)
  expect(saved.tower).toEqual({ best: 5, runs: 2, run: { seed: 9, start: 5, streak: 0 } })
})

const PANE = { plugin: 'pokeclaude-mod', surface: 'desktop', component: 'Pane', requestId: 'pokemon', props: { title: 'Pokémon', isFocused: false, bodyColumns: 60, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} } }

test("between the Tower's battles the next one, a Potion and a way out wait over the scene, the Gyms button marked", { timeoutMs: 60000 }, async ($, on) => {
  // At Lv. 10, short of Brock's gym, the Tower's run alone marks the Gyms button
  const stats = { abra: { xp: xpAt(10), food: FULL, happiness: FULL, hp: { value: 5, at: 0 } } }
  const { saved, clock } = await ready($, on, 'abra', 10, { ...LV10, stats, paneButtons: true, bag: { 'Super Potion': 1 }, tower: { best: 2, runs: 1, run: { seed: 7, start: 5, streak: 2 } } })
  const pane = await $.ui.mount(PANE)
  await clock.advance(500)
  const between = JSON.stringify(await pane.drawn())
  expect(between).toContain('"label":"🗼 Next Tower battle"')
  expect(between).toContain('"label":"🧪 Super Potion for Abra"')
  expect(between).toContain('"label":"Leave the Tower"')
  expect(between).toContain('"tip":"Streak 2 · best 2"')
  expect(between).toContain('"label":"🏟 Gyms (!)"')
  await pane.press({ key: 'tower-leave', in: 'gym-next' })
  expect(saved.tower).toEqual({ best: 2, runs: 2, run: null })
  await clock.advance(500)
  const after = JSON.stringify(await pane.drawn())
  expect(after).not.toContain('Next Tower battle')
  expect(after).not.toContain('Gyms (!)')
})

test('a rematch open today leaves the Gyms button unmarked, as one comes every day', { timeoutMs: 60000 }, async ($, on) => {
  await ready($, on, 'squirtle', 20, { ...LV10, ...BROCK_WON, paneButtons: true })
  const pane = await $.ui.mount(PANE)
  const drawn = JSON.stringify(await pane.drawn())
  expect(drawn).toContain('"label":"🏟 Gyms"')
  expect(drawn).not.toContain('Gyms (!)')
})

test("a battle outside the run kept, as a rematch after a Tower run left between battles, keeps its own start", () => {
  const was = { battleBefore: S.battleBefore, mon: S.mon, buddies: S.buddies, wild: S.wild }
  const fake = { ui: { invalidate: () => {} } }
  try {
    Object.assign(S, { battleBefore: { mon: 'gyarados', buddies: ['dragonite'], run: 'tower' }, mon: 'pikachu', buddies: [], wild: null })
    sendOut(fake, rematchOf(GYMS[0], 25))
    expect(S.battleBefore).toEqual({ mon: 'pikachu', buddies: [], run: null })
    // A battle of the run kept goes on from its start
    S.battleBefore = { mon: 'gyarados', buddies: [], run: 'tower' }
    S.wild = null
    sendOut(fake, { ...rematchOf(GYMS[0], 25), tower: 1 })
    expect(S.battleBefore).toEqual({ mon: 'gyarados', buddies: [], run: 'tower' })
  } finally {
    Object.assign(S, was)
  }
})
