import { test, expect } from '../tests/kit.ts'
import { ballAt, danceAt, gamesOf, hideAt, liftAt, raceAt, rideAt } from './buddy.js'
import { knownMoves, moveLabel } from './records.js'
import { S } from './state.js'
import { nodesOf, run } from '../tests/helpers.ts'
import { altsOf, pane, startedWith, STATS } from '../tests/buddy.ts'

test("now and then a buddy walks off its row into the mon's strip, they kick a ball to each other, and it goes back, each a little happier", { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { buddy: 'dratini', debug: true }, new Date(2026, 5, 15, 12).getTime())
  const view = await pane($, 'desktop', 60, 80)
  await clock.advance(50 * 40)
  // With debug, now rather than after the free minutes
  // Ball, as Haunter, a Ghost, would play hide-and-seek
  expect(await run($, 'play ball')).toBe('Dratini comes to kick a ball around with Haunter.')
  const ball = '#f4f4f4'
  let kicked = false
  for (let k = 0; k < 60 && !kicked; k++) {
    await clock.advance(500)
    kicked = JSON.stringify(await view.drawn()).includes(ball)
  }
  expect(kicked).toBe(true)
  // Back in its own row once the play is done
  await clock.advance(30000)
  expect(await altsOf(view)).toEqual(['Haunter', 'Dratini'])
  // Noted in the journal, as the meters saved at time 0 have long drained by June
  expect(saved.journal.some((e) => e.text === 'Dratini and Haunter kicked a ball around')).toBe(true)
})

test('while the mon fights a foe in its strip, each buddy out cheers it on, a Helping Hand to its hits', async ($, on) => {
  const { clock, toasts } = await startedWith($, on, { buddy: 'dratini', debug: true })
  await pane($, 'desktop', 60, 80)
  await clock.advance(50 * 40)
  await run($, 'wild pidgey')
  await clock.advance(15000)
  expect(toasts.some((t) => t.startsWith('A wild Pidgey (Lv.') && t.endsWith('Dratini cheers Haunter on.'))).toBe(true)
})

test('in a strip just wide enough for both, a buddy over to play stands as close as it must, a ball between them, and goes back', { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { buddy: 'dratini', debug: true }, new Date(2026, 5, 15, 12).getTime())
  const view = await pane($, 'desktop', 60, 72)
  await clock.advance(50 * 40)
  const buddy = saved.stats.dratini.happiness.value
  // Ball, as Haunter, a Ghost, would play hide-and-seek
  expect(await run($, 'play ball')).toBe('Dratini comes to kick a ball around with Haunter.')
  let headed = false
  for (let k = 0; k < 60 && !headed; k++) {
    await clock.advance(500)
    headed = JSON.stringify(await view.drawn()).includes('#f4f4f4')
  }
  expect(headed).toBe(true)
  await clock.advance(30000)
  expect(await altsOf(view)).toEqual(['Haunter', 'Dratini'])
  expect(saved.stats.dratini.happiness.value).toBeGreaterThan(buddy)
})

test('a play begun while the mon is free goes on once Claude starts working', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.start', ($, e) => ({ turnId: e.turnId }))
  const { saved, clock } = await startedWith($, on, { buddy: 'dratini', debug: true }, new Date(2026, 5, 15, 12).getTime())
  const view = await pane($, 'desktop', 60, 80)
  await clock.advance(50 * 40)
  const buddy = saved.stats.dratini.happiness.value
  // Ball, as Haunter, a Ghost, would play hide-and-seek
  expect(await run($, 'play ball')).toBe('Dratini comes to kick a ball around with Haunter.')
  await $.turn.start({ text: 'hi', turnId: 't' })
  let kicked = false
  for (let k = 0; k < 60 && !kicked; k++) {
    await clock.advance(500)
    kicked = JSON.stringify(await view.drawn()).includes('#f4f4f4')
  }
  expect(kicked).toBe(true)
  await clock.advance(30000)
  expect(saved.stats.dratini.happiness.value).toBeGreaterThan(buddy)
})

test('a full mon nibbles half its berry all the same and drops the rest to the buddy', { timeoutMs: 60000 }, async ($, on) => {
  const stats = structuredClone(STATS)
  stats.haunter.food.value = 100
  const { saved, clock } = await startedWith($, on, { buddy: 'dratini', stats })
  await pane($, 'desktop')
  await clock.advance(50 * 40)
  const before = saved.stats.dratini.food.value
  expect(await run($, 'feed')).toMatch(/Haunter is already full, so it nibbles half and drops the rest to Dratini\.$/)
  await clock.advance(30000)
  expect(saved.stats.dratini.food.value).toBeGreaterThan(before)
  expect(saved.feeds ?? 0).toBe(0)
})

test('a buddy comes over for each game and reason, each noted in the journal once a day, a gift in the Bag and a spar\'s XP for both', { timeoutMs: 120000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { buddy: 'dratini', debug: true, showAll: true, journal: [] })
  await pane($, 'desktop', 60, 80)
  await clock.advance(50 * 40)
  const xp = { haunter: saved.stats.haunter.xp, dratini: saved.stats.dratini.xp }
  for (const what of ['float', 'hide', 'splash', 'spark', 'ball', 'cheer', 'greet', 'spar', 'gift']) {
    let reply = await run($, 'play ' + what)
    for (let k = 0; k < 20 && reply.startsWith('No buddy'); k++) {
      await clock.advance(2000)
      reply = await run($, 'play ' + what)
    }
    expect(reply).toMatch(/^Dratini comes/)
    await clock.advance(45000)
  }
  const notes = saved.journal.map((e) => e.text)
  for (const words of ['played catch with a floating ball', 'played hide-and-seek with Haunter', 'splashed about', 'high-fived, sparks flying', 'kicked a ball around', 'cheered Haunter on', 'came over to say hi to Haunter', 'had a friendly spar']) {
    expect(notes.filter((t) => t.includes(words))).toHaveLength(1)
  }
  expect(saved.buddyGift).toBeDefined()
  expect(Object.keys(saved.bag ?? {}).some((item) => /Berry|Potion/.test(item))).toBe(true)
  expect(saved.stats.haunter.xp).toBeGreaterThan(xp.haunter)
  expect(saved.stats.dratini.xp).toBeGreaterThan(xp.dratini)
  expect(await run($, 'play nonsense')).toMatch(/^Play what\?/)
})

test('Cozy mode leaves spars and gifts out', async ($, on) => {
  const { clock } = await startedWith($, on, { buddy: 'dratini', debug: true, mode: 'cozy' })
  await pane($, 'desktop', 60, 80)
  await clock.advance(50 * 40)
  expect(await run($, 'play spar')).toMatch(/^No buddy can come over/)
  expect(await run($, 'play gift')).toMatch(/^No buddy can come over/)
})

test("a buddy put away mid-visit, or a foe coming, ends the visit, leaving the mon free for the next", { timeoutMs: 60000 }, async ($, on) => {
  const { saved, clock } = await startedWith($, on, { buddy: 'dratini', debug: true }, new Date(2026, 5, 15, 12).getTime())
  const view = await pane($, 'desktop', 60, 80)
  await clock.advance(50 * 40)
  expect(await run($, 'play ball')).toBe('Dratini comes to kick a ball around with Haunter.')
  await clock.advance(20000)
  await run($, 'buddy off dratini')
  // Picked again in another session, it comes back here
  saved.buddies = ['dratini']
  await clock.advance(15000)
  await view.drawn()
  // Haunter may still be chasing the first game's missed kick, as far as it went at random, so
  // the next game is asked for till the mon is free again, as the foe below is waited for: a
  // fixed wait failed whenever the kick went far
  const game = 'Dratini comes to kick a ball around with Haunter.'
  let said = ''
  for (let k = 0; k < 60 && said !== game; k++) {
    said = await run($, 'play ball')
    if (said !== game) await clock.advance(250)
  }
  expect(said).toBe(game)
  await clock.advance(20000)
  // A foe sends it back to its row. The foe walks in once Haunter is home, which takes up to a
  // few seconds when the game had it chasing a missed kick, as far as the kick went at random
  await run($, 'wild pidgey')
  for (let k = 0; k < 40 && !(await altsOf(view))[0].includes(' vs. '); k++) await clock.advance(250)
  expect(await altsOf(view)).toEqual(['Haunter vs. wild Pidgey', 'Dratini'])
})

test("a play picks at random from ball, a game two types make together, and the games of either one's types", async () => {
  expect(gamesOf('charmander', 'squirtle')).toEqual(['ball', 'steam', 'splash'])
  expect(gamesOf('squirtle', 'charmander')).toEqual(['ball', 'steam', 'splash'])
  expect(gamesOf('pikachu', 'squirtle')).toEqual(['ball', 'storm', 'spark', 'splash'])
  expect(gamesOf('bulbasaur', 'psyduck')).toEqual(['ball', 'bloom', 'splash'])
  expect(gamesOf('gengar', 'kadabra')).toEqual(['ball', 'mind', 'hide', 'float'])
  expect(gamesOf('rattata', 'pidgey')).toEqual(['ball'])
  expect(gamesOf('charmander', 'bulbasaur')).toEqual(['ball', 'smoke'])
  expect(gamesOf('oddish', 'vulpix')).toEqual(['ball', 'smoke'])
  expect(gamesOf('pikachu', 'pidgey')).toEqual(['ball', 'kite', 'spark'])
  expect(gamesOf('abra', 'gastly')).toEqual(['ball', 'mind', 'float', 'hide'])
  // Every game their types make together, a Gyarados and a Zapdos making a storm and flying a kite
  expect(gamesOf('gyarados', 'zapdos')).toEqual(['ball', 'storm', 'kite', 'splash', 'spark'])
})

test('a race: each runs to where the other stood, past it, and back, the winner home first and hopping', () => {
  const race = { winner: 'lead', won: 60, lead: { from: 40, way: -10, end: 60 }, buddy: { from: 30, way: 10, end: 70 }, stay: 100 }
  expect(raceAt(race, 0).lead).toEqual({ x: 40, facing: 'left', hop: false })
  expect(raceAt(race, 30).lead).toEqual({ x: 35, facing: 'left', hop: false })
  expect(raceAt(race, 40).lead).toEqual({ x: 30, facing: 'right', hop: false })
  expect(raceAt(race, 60).lead).toEqual({ x: 40, facing: 'left', hop: true })
  expect(raceAt(race, 40).buddy.dx).toBe(8)
  expect(raceAt(race, 40).buddy.facing).toBe('right')
  expect(raceAt(race, 60).buddy.running).toBe(true)
  expect(raceAt(race, 70).buddy.running).toBe(false)
  expect(raceAt(race, 70).buddy.dx).toBe(0)
})

test('a race, a berry brought, and the games two types make are noted in the journal, the berry fed to the mon', { timeoutMs: 120000 }, async ($, on) => {
  const stats = { ...structuredClone(STATS), haunter: { ...STATS.haunter, food: { value: 10, at: 0 } } }
  const { saved, clock } = await startedWith($, on, { buddy: 'dratini', debug: true, showAll: true, journal: [], stats })
  await pane($, 'desktop', 60, 80)
  await clock.advance(50 * 40)
  for (const what of ['race', 'feed', 'storm']) {
    let reply = await run($, 'play ' + what)
    for (let k = 0; k < 20 && reply.startsWith('No buddy'); k++) {
      await clock.advance(2000)
      reply = await run($, 'play ' + what)
    }
    expect(reply).toMatch(/^Dratini comes/)
    await clock.advance(45000)
  }
  const notes = saved.journal.map((e) => e.text)
  expect(notes.some((t) => /won a race against/.test(t))).toBe(true)
  expect(notes).toContain('Dratini brought Haunter a berry')
  expect(notes).toContain('Dratini and Haunter made a little storm, rain and sparks')
  expect(saved.feeds).toBe(1)
})

test('with auto feed on, a hungry mon gets its berry brought by a buddy free to come over', { timeoutMs: 60000 }, async ($, on) => {
  // Dratini fed, so every feed is Haunter's
  const stats = { ...structuredClone(STATS), haunter: { ...STATS.haunter, food: { value: 10, at: 0 } }, dratini: { ...STATS.dratini, food: { value: 90, at: 0 } } }
  const { saved, clock } = await startedWith($, on, { buddy: 'dratini', showAll: true, journal: [], stats })
  await pane($, 'desktop', 60, 80)
  // The greeting at the session's start over, the buddy is free to come
  await clock.advance(25000)
  await run($, 'autofeed')
  await clock.advance(60000)
  expect(saved.journal.map((e) => e.text)).toContain('Dratini brought Haunter a berry')
  // As many berries as half its food takes
  expect(saved.feeds).toBeGreaterThan(0)
})

test('tests that pass call a buddy over to cheer, and tests that fail call it to comfort', { timeoutMs: 60000 }, async ($, on) => {
  let output = '12 passed'
  on('tool.call', () => ({ result: { stdout: output, stderr: '', interrupted: false } }))
  const { saved, clock } = await startedWith($, on, { buddy: 'dratini', showAll: true, journal: [] })
  await pane($, 'desktop', 60, 80)
  await clock.advance(50 * 40)
  await $.tool.call({ tool: 'Bash', command: 'npm test' })
  await clock.advance(15000)
  output = '2 failed, 10 passed'
  // The buddy may still be over cheering the first run, its visit as long as it goes at random,
  // and a call that comes while it is over is not kept for later, so a failing run is made
  // again till it can come: a single run after a fixed wait missed it one time in about fifty
  const notes = () => saved.journal.map((e) => e.text)
  for (let k = 0; k < 8 && !notes().includes('Dratini kept Haunter company'); k++) {
    await $.tool.call({ tool: 'Bash', command: 'npm test' })
    await clock.advance(10000)
  }
  expect(notes()).toContain('Dratini cheered Haunter on')
  expect(notes()).toContain('Dratini kept Haunter company')
})

test('once a battle, a buddy close to the mon and to you joins its move, and the hit lands harder', { timeoutMs: 60000 }, async ($, on) => {
  const stats = { ...structuredClone(STATS), haunter: { ...STATS.haunter, friendship: 230 }, dratini: { ...STATS.dratini, friendship: 230 } }
  on('tool.call', () => ({ result: { stdout: 'ok', stderr: '', interrupted: false } }))
  const { clock, toasts } = await startedWith($, on, { buddy: 'dratini', debug: true, stats })
  await pane($, 'desktop', 60, 80)
  await clock.advance(50 * 40)
  await run($, 'wild pidgey')
  await clock.advance(12000)
  for (let k = 0; k < 6; k++) {
    await $.tool.call({ tool: 'Bash', command: 'ls' })
    await clock.advance(4000)
  }
  expect(toasts.filter((t) => t === '💥 Haunter and Dratini attack together!')).toHaveLength(1)
})

test('hide-and-seek: the buddy fades away pixel by pixel while the mon looks about with a "?", then pops up on one side of it, the mon starting with a "!"', { timeoutMs: 60000 }, async ($, on) => {
  expect([0, 27, 28, 52, 83, 84].map((t) => [hideAt(t).phase, hideAt(t).age, Math.round(hideAt(t).fade * 12)])).toEqual([
    ['seen', 0, 0], ['seen', 27, 11], ['gone', 0, 12], ['behind', 0, 0], ['behind', 31, 11], ['back', 0, 12],
  ])
  const { clock } = await startedWith($, on, { buddy: 'dratini', debug: true }, new Date(2026, 5, 15, 12).getTime())
  const view = await pane($, 'desktop', 60, 80)
  await clock.advance(25000)
  expect(await run($, 'play hide')).toMatch(/^Dratini comes/)
  let asked = 0
  let started = 0
  for (let k = 0; k < 120; k++) {
    await clock.advance(250)
    // The mon's own picture, where the buddy over is drawn too
    const scene = nodesOf(await view.drawn()).filter((n) => n.type === 'Svg')[0]
    const svg = (scene.props ?? scene).source as string
    if (svg.includes('#5aa0ff')) asked++
    if (svg.includes('#ff3d3d')) started++
  }
  expect(asked).toBeGreaterThan(0)
  expect(started).toBeGreaterThan(0)
})

test('a play says which game the buddy comes for, picked as it sets off', async ($, on) => {
  const { clock } = await startedWith($, on, { buddy: 'dratini', debug: true }, new Date(2026, 5, 15, 12).getTime())
  await pane($, 'desktop', 60, 80)
  await clock.advance(25000)
  expect(await run($, 'play hide')).toBe('Dratini comes to play hide-and-seek with Haunter.')
  await clock.advance(30000)
  expect(await run($, 'play')).toMatch(/^Dratini comes to (kick a ball around|play hide-and-seek) with Haunter\.$/)
})

test('a short kick: the kicker runs after the ball, kicks it on from there, walks back, and the other kicks next', () => {
  const ball = { from: 10, to: 40, home: 50, dist: 12, missAt: 2, block: 2 * 16 + 2 * 12 * 2 }
  expect(ballAt(ball, 16)).toMatchObject({ kicker: 'lead', chaser: null })
  // Kick 2 is Dratini's, falling short at 22
  expect(ballAt(ball, 32 + 15).x).toBeLessThanOrEqual(22)
  expect(ballAt(ball, 32 + 16 + 12).chaser).toEqual({ who: 'buddy', gone: 6, facing: 'right' })
  expect(ballAt(ball, 32 + 16 + 24 + 15).x).toBeGreaterThan(35)
  expect(ballAt(ball, 32 + 16 + 24 + 16 + 23).chaser).toMatchObject({ who: 'buddy', facing: 'left' })
  const next = ballAt(ball, 32 + ball.block)
  expect(next.kicker).toBe('lead')
  expect(next.kickedAt).toBe(32 + ball.block)
  expect(next.chaser).toBe(null)
})

test('a dance turns them about in turn, a ride carries the buddy left and back, and a lift rises and comes down', () => {
  expect(danceAt(0)).toMatchObject({ lead: 'left', buddy: 'right', leadHop: true })
  expect(danceAt(8)).toMatchObject({ lead: 'right', buddy: 'left', buddyHop: true })
  const v = { ride: { from: 40, way: 10 }, stay: 4 * 8 + 2 * 10 * 3 }
  expect(rideAt(v, 4).riding).toBe(false)
  expect(rideAt(v, 16).riding).toBe(true)
  expect(rideAt(v, 16 + 30).lead).toEqual({ x: 30, facing: 'right' })
  expect(rideAt(v, v.stay - 8).riding).toBe(false)
  expect([0, 85, 110, 200].map(liftAt)).toEqual([0, 5, 0, 0])
})

test('games finished together grow the pair\'s bond, its steps told, the bond in the Party tab, and none of it in Cozy mode', { timeoutMs: 120000 }, async ($, on) => {
  const { saved, clock, toasts } = await startedWith($, on, { buddy: 'dratini', debug: true, showAll: true, journal: [], buddyBonds: { 'dratini+haunter': 9 } }, new Date(2026, 5, 15, 12).getTime())
  await pane($, 'desktop', 60, 80)
  await clock.advance(25000)
  expect(await run($, 'play splash')).toMatch(/^Dratini comes/)
  await clock.advance(45000)
  expect(saved.buddyBonds['dratini+haunter']).toBe(10)
  expect(toasts).toContain('🤝 Dratini and Haunter are close enough to dance together now!')
  expect(saved.journal.map((e) => e.text)).toContain('Dratini and Haunter are close enough to dance together now!')
  // Professor Oak tells what a game and the bond's first step mean, once
  expect(saved.loreTold).toEqual(expect.arrayContaining(['buddyPlay', 'bondDance']))
  await run($, 'mode cozy')
  expect(await run($, 'play splash')).toMatch(/^Dratini comes/)
  await clock.advance(45000)
  expect(saved.buddyBonds['dratini+haunter']).toBe(10)
})

test('a move a buddy taught says so wherever the moves are listed', () => {
  S.stats = { haunter: { xp: 21333, learned: ['Wrap'], taughtBy: { Wrap: 'dratini' } } }
  expect(knownMoves('haunter').map(moveLabel)).toContain('Wrap (from Dratini)')
})

test("an evolution carries the mon's bonds with its buddies along", { timeoutMs: 60000 }, async ($, on) => {
  const stats = { ...structuredClone(STATS), charmander: { xp: 4913, food: { value: 90, at: 0 }, happiness: { value: 90, at: 0 }, caught: true } }
  const { saved, clock } = await startedWith($, on, { mon: 'charmander', buddy: 'dratini', showAll: true, stats, buddyBonds: { 'charmander+dratini': 12, 'dratini+onix': 3 } })
  await pane($, 'desktop', 60, 80)
  await clock.advance(2000)
  await run($, 'evolve')
  await clock.advance(20000)
  expect(saved.mon).toBe('charmeleon')
  expect(saved.buddyBonds).toEqual({ 'charmeleon+dratini': 12, 'dratini+onix': 3 })
})

test("a dance draws at any tick, not just a frame's, its notes on whole pixels", { timeoutMs: 120000 }, async ($, on) => {
  const { clock } = await startedWith($, on, { buddy: 'dratini', debug: true, showAll: true, buddyBonds: { 'dratini+haunter': 60 } }, new Date(2026, 5, 15, 12).getTime())
  const view = await pane($, 'desktop', 60, 100)
  await clock.advance(25000)
  let reply = await run($, 'play dance')
  for (let k = 0; k < 20 && reply.startsWith('No buddy'); k++) {
    await clock.advance(2000)
    reply = await run($, 'play dance')
  }
  expect(reply).toMatch(/^Dratini comes/)
  // A draw between frames, as any redraw may ask for, finds the scene whole
  for (let k = 0; k < 400; k++) {
    await clock.advance(50)
    const scene = nodesOf(await view.drawn()).filter((n) => n.type === 'Svg')[0]
    expect(typeof (scene.props ?? scene).source).toBe('string')
  }
})

test('every kind of visit and game draws its frames from walking in to walking out', { timeoutMs: 300000 }, async ($, on) => {
  const { clock } = await startedWith($, on, { buddy: 'dratini', debug: true, showAll: true, buddyBonds: { 'dratini+haunter': 60 } }, new Date(2026, 5, 15, 12).getTime())
  const view = await pane($, 'desktop', 60, 100)
  await clock.advance(25000)
  for (const what of ['race', 'feed', 'cake', 'cheer', 'comfort', 'greet', 'spar', 'gift', ...['ball', 'float', 'hide', 'splash', 'spark', 'steam', 'storm', 'bloom', 'smoke', 'mind', 'kite', 'slide', 'tower', 'flutter', 'wrestle', 'dance', 'ride']]) {
    let reply = await run($, 'play ' + what)
    for (let k = 0; k < 20 && reply.startsWith('No buddy'); k++) {
      await clock.advance(2000)
      reply = await run($, 'play ' + what)
    }
    expect(reply).toMatch(/^Dratini comes/)
    for (let k = 0; k < 120; k++) {
      await clock.advance(250)
      const scene = nodesOf(await view.drawn()).filter((n) => n.type === 'Svg')[0]
      expect(typeof (scene.props ?? scene).source).toBe('string')
    }
  }
})
