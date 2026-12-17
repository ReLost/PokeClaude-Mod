import { expect, mock, test } from './kit.ts'
import { SPRITES } from '../hooks/frames.js'
import { encodePng } from '../hooks/png.js'
import {
  BAND, THEIRS, RASTER, paints, rightEdge, started, BUBBLE_OUTLINE, HOUR, startedWith, shutFrames, shown, ANSWERED, START_XP, toastsOf, colorsOf, pngSize, imageColors, adler32, pngParts, SMALL, startedSmall, PIKACHU, startSession, run, anotherSession,
} from './helpers.ts'
import { dayKey } from '../hooks/dates.js'

// Today's route at the clock's 0, as saved by a turn before, so a first turn moves no further
const ROUTE_AT_0 = { index: 0, day: dayKey(0) }

test('shutting the eyes paints skin over each eye and a lid on its bottom row, and nothing else', async () => {
  const wrong: string[] = []
  for (const { where, rows, boxes: marked, shut } of shutFrames()) {
    const boxes = marked ?? []
    const inBox = (x, y) => boxes.some(([bx, by, w, h]) => x >= bx && x < bx + w && y >= by && y < by + h)
    for (const [y, row] of rows.entries()) {
      for (const [x, letter] of [...row].entries()) if (!inBox(x, y) && shut[y][x] !== letter) wrong.push(`${where} changed (${x}, ${y}) outside the eyes`)
    }
    for (const [bx, by, w, h] of boxes) {
      const skin = new Set()
      const lid = new Set()
      for (let y = by; y < by + h; y++) {
        for (let x = bx; x < bx + w; x++) if (shut[y][x] !== '.') (y === by + h - 1 ? lid : skin).add(shut[y][x])
      }
      if (skin.size > 1) wrong.push(`${where} left more than skin in the eye at (${bx}, ${by})`)
      if (lid.size !== 1 || skin.has([...lid][0])) wrong.push(`${where} has no lid on the eye at (${bx}, ${by})`)
    }
    if (boxes.length > 0 && shut.every((row, y) => row === rows[y])) wrong.push(`${where} didn't change`)
  }
  expect(wrong).toEqual([])
})

test('ghosts, dark and rocky bodies, and dot-eyed mons shut their eyes on every frame', async () => {
  const mons = ['gengar', 'gastly', 'haunter', 'charizard', 'golem', 'magnemite', 'voltorb', 'tangela', 'ditto']
  const open = shutFrames().filter(({ mon, rows, shut }) => mons.includes(mon) && shut.every((row, y) => row === rows[y]))
  expect(open.map(({ where }) => where)).toEqual([])
})

test('/pokemon sleep walks the mon home before it shuts its eyes', async ($, on) => {
  const EYE_WHITE = 0xe8e8f8
  const { clock, blits } = await startedWith($, on, { mon: 'pikachu', wander: false }, 0)
  const idle = await $.ui.mount({ ...BAND, surface: 'terminal' })
  const home = rightEdge((await idle.find({ key: 'pokemon' })).props.cells)
  await idle.unmount()

  const busy = await $.ui.mount({ ...BAND, surface: 'terminal', props: { ...BAND.props, isWorking: true } })
  await clock.advance(150 * 8)
  await busy.unmount()
  await $.command.run({ command: 'pokemon', args: 'sleep' })
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  await clock.advance(150)
  const walking = await shown(ui, blits)
  expect(rightEdge(walking)).toBeLessThan(home)
  expect(paints(walking, EYE_WHITE)).toBe(true)

  await clock.advance(150 * 40)
  const asleep = await shown(ui, blits)
  expect(rightEdge(asleep)).toBe(home)
  expect(paints(asleep, EYE_WHITE)).toBe(false)
})

test('/pokemon sleep again wakes the mon up', async ($, on) => {
  const saved: Record<string, any> = {}
  await startedWith($, on, saved, 0)
  await $.command.run({ command: 'pokemon', args: 'sleep' })
  const woken = await $.command.run({ command: 'pokemon', args: 'sleep' })
  expect(woken.text).toBe('Abra wakes up.')
  expect(saved.stats.abra.asleep).toBe(false)
})

test('/pokemon sleep works in an idle session while Claude works in another', async ($, on) => {
  // A fresh busy mark, as an earlier version left while its session was mid-turn
  const saved: Record<string, any> = { 'busy:other': 0 }
  await startedWith($, on, saved, 0)
  const slept = await $.command.run({ command: 'pokemon', args: 'sleep' })
  expect(slept.text).toMatch(/falls asleep/)
  expect(saved.stats.abra.asleep).toBe(true)
})

test('a save here lands on the XP and meters another session saved since the last sync', async ($, on) => {
  const saved: Record<string, any> = { mon: 'abra', stats: { abra: { xp: 100, food: { value: 50, at: 0 }, happiness: { value: 10, at: 0 } } } }
  const { clock } = await startedWith($, on, saved, 0)
  await $.command.run({ command: 'pokemon', args: 'pet' })
  // Before this session syncs, another one earns XP and feeds the same mon
  saved.stats = { abra: { xp: 900, food: { value: 70, at: 0 }, happiness: { value: 10, at: 0 } } }
  // The pet pays out once its hearts have floated away
  await clock.advance(4000)
  expect(saved.stats.abra.xp).toBe(900)
  expect(Math.round(saved.stats.abra.food.value)).toBe(70)
  expect(Math.round(saved.stats.abra.happiness.value)).toBe(35)
})

test('a session ending right after a turn, as a -p run does, first saves what the turn earned', async ($, on) => {
  mock.clock(on)
  on('turn.complete', () => ({ text: '' }))
  on('session.end', () => ({ sessionId: 's' }))
  const saved: Record<string, any> = {}
  let slow = false
  on('store.get', ($, e) => ({ value: saved[e.key] }))
  // Saving the records takes a while, so the turn's end is handed back before they land, long
  // enough that a machine busy with other suites still hands it back first
  on('store.set', async ($, e) => {
    if (slow && e.key === 'stats') await new Promise((resolve) => setTimeout(resolve, 2000))
    saved[e.key] = e.value
    return { value: undefined }
  })
  on('store.keys', () => ({ value: Object.keys(saved) }))
  on('store.delete', ($, e) => {
    delete saved[e.key]
    return { value: undefined }
  })
  await startSession($, on)
  slow = true
  await $.turn.complete(ANSWERED)
  expect(saved.stats?.abra?.xp ?? 0).toBeLessThanOrEqual(START_XP)
  await $.session.end({ reason: 'other' })
  expect(saved.stats.abra.xp).toBeGreaterThan(START_XP)
})

test('XP another session saves while a turn ends here is kept, the turn adding its own on top', async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const full = { value: 100, at: 0 }
  const store: Record<string, any> = { mon: 'abra', stats: { abra: { xp: 100, food: full, happiness: full } } }
  let armed = false
  // Another session earns 5000 XP for the same mon at the moment this turn reads its boosts
  const saved = new Proxy(store, {
    get(target, key) {
      if (armed && key === 'rested') {
        armed = false
        target.stats = { abra: { ...target.stats.abra, xp: target.stats.abra.xp + 5000 } }
      }
      return target[key as string]
    },
  })
  await startedWith($, on, saved, 0)
  armed = true
  await $.turn.complete(ANSWERED)
  expect(armed).toBe(false)
  expect(store.stats.abra.xp).toBeGreaterThan(5100)
})

test('put to bed in another session, the mon wakes as soon as Claude works here', async ($, on) => {
  const saved: Record<string, any> = { sessions: anotherSession() }
  on('turn.start', ($, e) => ({ turnId: e.turnId }))
  const { clock } = await startedWith($, on, saved, 0)
  await $.turn.start({ text: 'hi', turnId: 't' })
  // Another session tucks it in, as its /pokemon sleep would
  saved.stats = { abra: { asleep: true, food: { value: 80, at: 0 }, happiness: { value: 80, at: 0 } } }
  await clock.advance(3000)
  expect(saved.stats.abra.asleep).toBe(false)
})

test('feeding or petting in another session shows here within two seconds', async ($, on) => {
  const saved: Record<string, any> = { sessions: anotherSession(), mon: 'abra', stats: { abra: { food: { value: 30, at: 0 }, happiness: { value: 30, at: 0 } } } }
  const { clock } = await startedWith($, on, saved, 0)
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect(await ui.find({ type: 'Text', text: '●●○○○' })).toBeDefined()
  // Another session feeds it, as its /pokemon feed would
  saved.stats = { abra: { food: { value: 50, at: 0 }, happiness: { value: 35, at: 0 } } }
  await clock.advance(2100)
  expect(await ui.find({ type: 'Text', text: '●●●○○' })).toBeDefined()
})

test('a release keeps the records other sessions saved, and one in another session shows here', async ($, on) => {
  const saved: Record<string, any> = { sessions: anotherSession(), mon: 'abra', stats: { abra: { xp: 900, nickname: 'Spoon' }, pikachu: { xp: 1728 } } }
  const { clock } = await startedWith($, on, saved, 0)
  // Another session raises Bulbasaur after this one started
  saved.stats = { ...saved.stats, bulbasaur: { xp: 125 } }
  expect((await $.command.run({ command: 'pokemon', args: 'release pikachu' })).text).toBe('You release Pikachu. Bye-bye, Pikachu! /pokemon release undo pikachu brings it back within a week.')
  expect(Object.keys(saved.stats).sort()).toEqual(['abra', 'bulbasaur'])
  // Another session releases the shown mon
  saved.stats = { bulbasaur: { xp: 125 } }
  await clock.advance(2100)
  expect((await $.command.run({ command: 'pokemon', args: 'stats' })).text).toMatch(/^Abra, Lv\. 5\n/)
})

test('each feed adds exactly one food icon', async ($, on) => {
  const saved: Record<string, any> = { stats: { abra: { food: { value: 39, at: 0 }, happiness: { value: 50, at: 0 } } } }
  const { clock } = await startedWith($, on, saved, 0)
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect(await ui.find({ type: 'Text', text: '●●○○○' })).toBeDefined()
  await $.command.run({ command: 'pokemon', args: 'feed' })
  // The meter fills once the berry is eaten
  await clock.advance(15 * 1000)
  expect(await ui.find({ type: 'Text', text: '●●●○○' })).toBeDefined()
})

test('a mon picked in another session doesn\'t switch this one', async ($, on) => {
  const saved: Record<string, any> = { mon: 'abra', stats: { abra: { xp: 900 } } }
  const { clock } = await startedWith($, on, saved, 0)
  // Another session picks Seel, as its /pokemon seel would
  saved.mon = 'seel'
  saved.stats = { ...saved.stats, seel: { xp: 1728 } }
  await clock.advance(3000)
  const status = await $.command.run({ command: 'pokemon', args: '' })
  expect(status.text).toMatch(/^Showing default Abra Lv\. 9/)
})

test('a mon evolved in another session evolves here too, and picking the old one shows it again', async ($, on) => {
  const saved: Record<string, any> = { sessions: anotherSession(), mon: 'charmander', stats: { charmander: { xp: 3000, nickname: 'Embers' } } }
  const { clock } = await startedWith($, on, saved, 0)
  // Another session evolves it, as its moveRecord would
  saved.stats = { charmeleon: { xp: 4096, nickname: 'Embers' } }
  saved.evolved = { charmander: 'charmeleon' }
  await clock.advance(2100)
  expect((await $.command.run({ command: 'pokemon', args: 'stats' })).text).toMatch(/^Embers \(Charmeleon\), Lv\./)
  expect(saved.stats.charmander).toBeUndefined()

  await $.command.run({ command: 'pokemon', args: 'charmander' })
  expect(saved.evolved).toEqual({})
  await clock.advance(2100)
  expect((await $.command.run({ command: 'pokemon', args: 'stats' })).text).toMatch(/^Charmander, Lv\. 5\n/)
})

test('a new session starts with the mon last picked in any session, and old per-session keys are cleared', async ($, on) => {
  const saved: Record<string, any> = { mon: 'abra', 'mon:old-session': { name: 'ditto', at: 0 }, 'busy:old-session': 0, paneDebug: { render: {} } }
  await startedWith($, on, saved, 0)
  await $.command.run({ command: 'pokemon', args: 'ditto' })
  expect(saved.mon).toBe('ditto')
  saved.mon = 'bulbasaur'
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
  const status = await $.command.run({ command: 'pokemon', args: '' })
  expect(status.text).toMatch(/^Showing default Bulbasaur /)
  expect(Object.keys(saved).some((key) => key.startsWith('mon:') || key.startsWith('busy:') || key === 'paneDebug')).toBe(false)
})

test('put to bed in another session showing the same mon, it sleeps here too', async ($, on) => {
  const saved: Record<string, any> = { sessions: anotherSession(), mon: 'abra', stats: { abra: { food: { value: 80, at: 0 }, happiness: { value: 80, at: 0 } } } }
  const { clock } = await startedWith($, on, saved, 0)
  // Another session tucks it in, as its /pokemon sleep would
  saved.stats = { abra: { asleep: true, food: { value: 80, at: 0 }, happiness: { value: 80, at: 0 } } }
  await clock.advance(2100)
  const status = await $.command.run({ command: 'pokemon', args: '' })
  expect(status.text).toContain('Abra Lv. 5, asleep')
})

test('a mon parked by a session that switched away keeps draining while this one shows it', async ($, on) => {
  const full = { value: 100, at: 0 }
  const saved: Record<string, any> = { sessions: anotherSession(4 * HOUR), mon: 'abra', stats: { abra: { food: full, happiness: full } } }
  const { clock } = await startedWith($, on, saved, 4 * HOUR)
  // Another session showing Abra switches away, parking it at its meters as of now
  saved.stats = { abra: { food: { value: 50, at: 4 * HOUR }, happiness: { value: 200 / 3, at: 4 * HOUR }, parked: true } }
  await clock.advance(2100)
  expect(saved.stats.abra.parked).toBeUndefined()
  expect(saved.stats.abra.food).toEqual({ value: 50, at: 4 * HOUR })
  const status = await $.command.run({ command: 'pokemon', args: '' })
  expect(status.text).toContain('food 50%, happiness 67%')
})

test('saving this mon\'s meters keeps the records other sessions saved', async ($, on) => {
  const saved: Record<string, any> = { mon: 'abra' }
  const { clock } = await startedWith($, on, saved, 0)
  // Another session feeds its Seel after this one started
  saved.stats = { seel: { food: { value: 100, at: 0 }, happiness: { value: 90, at: 0 } } }
  await $.command.run({ command: 'pokemon', args: 'pet' })
  // The happiness is paid once the hearts have floated away
  await clock.advance(10 * 1000)
  expect(saved.stats.seel.food.value).toBe(100)
  expect(saved.stats.abra.happiness).toBeDefined()
})

test('a hungry idle mon shows a berry bubble until it is fed', async ($, on) => {
  const low = { value: 15, at: 0 }
  const fine = { value: 90, at: 0 }
  const { clock, blits } = await startedWith($, on, { stats: { abra: { food: low, happiness: fine } } }, 0)
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  await clock.advance(100)
  const hungry = await shown(ui, blits)
  expect(paints(hungry, BUBBLE_OUTLINE)).toBe(true)
  expect(paints(hungry, 0xd84040)).toBe(true)
  expect(paints(hungry, 0xf0609a)).toBe(false)

  await $.command.run({ command: 'pokemon', args: 'feed' })
  await $.command.run({ command: 'pokemon', args: 'feed' })
  await clock.advance(10 * 1000)
  expect(paints(blits[blits.length - 1], 0xd84040)).toBe(false)
})

test('a lonely idle mon shows a heart bubble', async ($, on) => {
  const low = { value: 10, at: 0 }
  const fine = { value: 90, at: 0 }
  const { clock, blits } = await startedWith($, on, { stats: { abra: { food: fine, happiness: low } } }, 0)
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  await clock.advance(100)
  expect(paints(await shown(ui, blits), 0xf0609a)).toBe(true)
})

test('a turn that ends with an answer earns XP and saves it, and other turns earn none', async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = {}
  await startedWith($, on, saved, 0)
  await $.turn.complete({ ...ANSWERED, reason: 'aborted', isAborted: true })
  await $.turn.complete({ ...ANSWERED, reason: 'error' })
  await $.turn.complete({ ...ANSWERED, agentId: 'sub1' })
  expect(saved.stats).toBeUndefined()
  await $.turn.complete(ANSWERED)
  expect(saved.stats.abra.xp).toBeGreaterThan(START_XP)
})

test('the end of a turn is handed back before what it earned is saved, so it waits on none of it', async ($, on) => {
  const order: string[] = []
  on('turn.complete', () => {
    order.push('handed back')
    return { text: '' }
  })
  const saved = new Proxy({} as Record<string, any>, {
    set(target, key, value) {
      order.push(String(key))
      target[key as string] = value
      return true
    },
  })
  await startedWith($, on, saved, 0)
  order.length = 0
  await $.turn.complete(ANSWERED)
  expect(order[0]).toBe('handed back')
  expect(order).toContain('turnsTotal')
  expect(saved.stats.abra.xp).toBeGreaterThan(START_XP)
})

test('care scales XP, so the same turn earns more at full meters than at empty ones', async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const full = { value: 100, at: 0 }
  const empty = { value: 0, at: 0 }
  const saved: Record<string, any> = { stats: { abra: { food: full, happiness: full }, bulbasaur: { food: empty, happiness: empty } } }
  await startedWith($, on, saved, 0)
  await $.turn.complete(ANSWERED)
  await $.command.run({ command: 'pokemon', args: 'bulbasaur' })
  await $.turn.complete(ANSWERED)
  expect(saved.stats.abra.xp - START_XP).toBeGreaterThan(saved.stats.bulbasaur.xp - START_XP)
})

test('a level-up evolves Charmander into Charmeleon, and its record moves along', { timeoutMs: 30000 }, async ($, on) => {
  const toasts = toastsOf(on)
  on('turn.complete', () => ({ text: '' }))
  // One XP short of Lv. 16, where Charmander evolves
  const saved: Record<string, any> = { mon: 'charmander', wander: false, route: ROUTE_AT_0, stats: { charmander: { xp: 16 ** 3 - 1 } } }
  const { clock, blits } = await startedWith($, on, saved, 0)
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect((await ui.find({ key: 'pokemon' })).props.rows).toBe(10)

  await $.turn.complete(ANSWERED)
  expect(toasts).toEqual(['Charmander grew to Lv. 16!'])
  // The evolution's toast follows the level's within the toasts' grouping window, the
  // evolution drawing meanwhile
  const seen = blits.length
  await clock.advance(1600)
  expect(toasts[1]).toBe('What? Charmander is evolving!')
  // The band grows to fit Charmeleon, the taller of the two
  const band = (await ui.find({ key: 'pokemon' })).props
  expect(band.rows).toBe(12)

  await clock.advance(5500)
  const frames = blits.slice(seen)
  expect(frames.length).toBeGreaterThan(50)
  expect(frames.every((cells) => cells.length === band.cells.length)).toBe(true)
  expect(toasts[2]).toBe('Congratulations! Your Charmander evolved into Charmeleon!')
  expect(saved.mon).toBe('charmeleon')
  expect(saved.stats.charmander).toBeUndefined()
  expect(saved.stats.charmeleon.xp).toBeGreaterThanOrEqual(16 ** 3)
  const status = await $.command.run({ command: 'pokemon', args: '' })
  expect(status.text).toMatch(/^Showing default Charmeleon Lv\. 16 \(food 80%, happiness 80%\)/)
})

test('with autoevolve off, a level-up waits for /pokemon evolve, and turning it back on evolves once idle', { timeoutMs: 30000 }, async ($, on) => {
  const toasts = toastsOf(on)
  on('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = { mon: 'charmander', wander: false, route: ROUTE_AT_0, stats: { charmander: { xp: 16 ** 3 - 1 } } }
  const { clock } = await startedWith($, on, saved, 0)
  const run = async (args: string) => (await $.command.run({ command: 'pokemon', args })).text
  expect(await run('autoevolve')).toBe('Charmander waits for /pokemon evolve when it reaches its evolution level.')
  expect(saved.autoEvolve).toBe(false)

  await $.turn.complete(ANSWERED)
  expect(toasts).toEqual(['Charmander grew to Lv. 16!', 'Charmander is ready to evolve into Charmeleon! /pokemon evolve lets it.'])
  await clock.advance(1000)
  expect(toasts).toHaveLength(2)
  expect(await run('stats')).toContain('Charmander, Lv. 16\n')
  expect(await run('stats')).toContain('\n  Evolution   Ready to evolve into Charmeleon. /pokemon evolve lets it\n')

  expect(await run('autoevolve')).toBe('Charmander evolves on its own once idle at its evolution level.')
  await clock.advance(1600)
  expect(toasts[2]).toBe('What? Charmander is evolving!')
})

test('/pokemon stop during the evolution keeps Charmander', { timeoutMs: 30000 }, async ($, on) => {
  const toasts = toastsOf(on)
  on('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = { mon: 'charmander', route: ROUTE_AT_0, stats: { charmander: { xp: 16 ** 3 - 1 } } }
  const { clock } = await startedWith($, on, saved, 0)
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  const stop = () => $.command.run({ command: 'pokemon', args: 'stop' })
  expect((await stop()).text).toBe('Charmander isn\'t evolving.')

  await $.turn.complete(ANSWERED)
  await clock.advance(2000)
  const pet = await $.command.run({ command: 'pokemon', args: 'pet' })
  expect(pet.text).toBe('Charmander is evolving! /pokemon stop cancels it.')
  expect((await stop()).text).toBe('Huh? Charmander stopped evolving!')
  expect((await ui.find({ key: 'pokemon' })).props.rows).toBe(10)

  await clock.advance(8000)
  expect(toasts).toEqual(['Charmander grew to Lv. 16!', 'What? Charmander is evolving!'])
  expect(saved.mon).toBe('charmander')
  expect(saved.stats.charmander.xp).toBeGreaterThanOrEqual(16 ** 3)
})

test('/pokemon evolve uses a stone or a trade, lists Eevee\'s choices, and says when a level evolution comes', { timeoutMs: 30000 }, async ($, on) => {
  const toasts = toastsOf(on)
  // Charmander at Lv. 9
  const saved: Record<string, any> = { mon: 'pikachu', bag: { 'Thunder Stone': 2, 'Link Cable': 1 }, stats: { charmander: { xp: 9 ** 3 } } }
  const { clock } = await startedWith($, on, saved, 0)
  const run = async (args: string) => (await $.command.run({ command: 'pokemon', args })).text

  expect(await run('evolve')).toBe('You use a Thunder Stone on Pikachu.')
  expect(await run('evolve')).toBe('Pikachu is busy right now.')
  await clock.advance(7100)
  expect(saved.mon).toBe('raichu')
  expect(toasts).toEqual(['What? Pikachu is evolving!', 'Congratulations! Your Pikachu evolved into Raichu!'])

  await run('eevee')
  const choices = 'Eevee can become Vaporeon with a Water Stone, Jolteon with a Thunder Stone, Flareon with a Fire Stone, Espeon with high friendship by day, or Umbreon with high friendship by night.'
  expect(await run('evolve')).toMatch(new RegExp('^' + choices.replace(/\./g, '\\.') + ' Try /pokemon evolve (vaporeon|jolteon|flareon|espeon|umbreon)\\.$'))
  expect(await run('evolve jolteon')).toBe('You use a Thunder Stone on Eevee.')
  await clock.advance(7100)
  expect(saved.mon).toBe('jolteon')

  await run('kadabra')
  expect(await run('evolve')).toBe('You trade Kadabra to a friend, and they trade it right back.')
  await clock.advance(7100)
  expect(saved.mon).toBe('alakazam')

  await run('charizard')
  expect(await run('evolve')).toBe('Charizard doesn\'t evolve.')
  await run('charmander')
  expect(await run('evolve')).toBe('Charmander evolves into Charmeleon at Lv. 16. It\'s Lv. 9.')
})

test('/pokemon shows the level in its status and above the meters', async ($, on) => {
  // Lv. 12
  await startedWith($, on, { mon: 'charmander', stats: { charmander: { xp: 12 ** 3 } } }, 0)
  const status = await $.command.run({ command: 'pokemon', args: '' })
  expect(status.text).toBe('Showing default Charmander Lv. 12, wandering (food 80%, happiness 80%). New here? /pokemon help lists what to start with.')
  const wide = await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect(await wide.find({ type: 'Text', text: 'Lv 12' })).toBeDefined()
  await wide.unmount()
  // Too narrow for the meters, the level line hides with them
  const tight = SPRITES.charmander.width + 5
  const narrow = await $.ui.mount({ ...BAND, surface: 'terminal', props: { ...BAND.props, bodyColumns: tight } })
  expect(await narrow.find({ type: 'Text', text: /^Lv/ })).toBeUndefined()
})

test('/pokemon needs hides the meters and the need bubbles, and turning it back on shows them', async ($, on) => {
  const saved: Record<string, any> = { stats: { abra: { food: { value: 10, at: 0 }, happiness: { value: 90, at: 0 } } } }
  const { clock, blits } = await startedWith($, on, saved, 0)
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  await clock.advance(100)
  expect(paints(await shown(ui, blits), 0xd84040)).toBe(true)

  const off = await $.command.run({ command: 'pokemon', args: 'needs' })
  expect(off.text).toBe('Needs are off. Abra won\'t get hungry or lonely.')
  expect(saved.needs).toBe(false)
  await clock.advance(100)
  expect(paints(await shown(ui, blits), 0xd84040)).toBe(false)
  expect(await ui.find({ type: 'Text', text: /●/ })).toBeUndefined()
  expect(await ui.find({ type: 'Text', text: 'Lv 5' })).toBeDefined()

  const on2 = await $.command.run({ command: 'pokemon', args: 'needs' })
  expect(on2.text).toBe('Needs are on. Keep Abra fed and happy.')
  expect(saved.needs).toBe(true)
  await clock.advance(100)
  expect(paints(await shown(ui, blits), 0xd84040)).toBe(true)
  expect(await ui.find({ type: 'Text', text: '●○○○○' })).toBeDefined()
})

test('png.js writes a valid paletted PNG, with every chunk checksummed', async () => {
  // Red, see-through, blue, red
  const rgba = new Uint8Array([255, 0, 0, 255, 9, 9, 9, 0, 0, 0, 255, 255, 255, 0, 0, 255])
  const png = encodePng(2, 2, rgba)
  expect(Array.from(Uint8Array.fromBase64(png).subarray(0, 8))).toEqual([137, 80, 78, 71, 13, 10, 26, 10])
  const parts = pngParts(png)
  expect(parts.map((part) => part.type)).toEqual(['IHDR', 'PLTE', 'tRNS', 'IDAT', 'IEND'])
  expect(parts.every((part) => part.crcOk)).toBe(true)
  expect(pngSize(png)).toEqual({ width: 2, height: 2 })
  // 8 bits per index, a palette of colors in order of first use, the see-through one black
  expect(Array.from(parts[0].data.subarray(8))).toEqual([8, 3, 0, 0, 0])
  expect(Array.from(parts[1].data)).toEqual([255, 0, 0, 0, 0, 0, 0, 0, 255])
  expect(Array.from(parts[2].data)).toEqual([255, 0, 255])
  // A zlib stream of one final fixed Huffman block, ending in the Adler-32 of the rows,
  // each filtered against the one above
  const idat = parts[3].data
  expect([idat[0], idat[1], idat[2] & 7]).toEqual([0x78, 0x01, 3])
  const sum = new DataView(idat.slice(-4).buffer).getUint32(0)
  expect(sum).toBe(adler32([2, 0, 1, 2, 2, 255]))
  expect(parts[4].data.length).toBe(0)

  // Past 256 colors, the pixels go out as RGBA
  const many = new Uint8Array(32 * 32 * 4).map((_, i) => [(i >> 2) & 255, i >> 10, 0, 255][i % 4])
  const rgbaParts = pngParts(encodePng(32, 32, many))
  expect(rgbaParts.map((part) => part.type)).toEqual(['IHDR', 'IDAT', 'IEND'])
  expect(rgbaParts[0].data[9]).toBe(6)
  expect(rgbaParts.every((part) => part.crcOk)).toBe(true)
})

test('png.js encodes a sprite frame the same way every time, in a small part of its RGBA', async () => {
  const { palette, idle } = SPRITES.gyarados.variants.default
  const [width, height, up] = [64, SPRITES.gyarados.height + 4, 4]
  const rgba = new Uint8Array(width * up * height * up * 4)
  idle[0].rows.forEach((row, y) =>
    [...row].forEach((letter, x) => {
      if (letter === '.') return
      const hex = parseInt(palette[letter.charCodeAt(0) - 97].slice(1), 16)
      for (let dy = 0; dy < up; dy++) {
        for (let dx = 0; dx < up; dx++) rgba.set([hex >> 16, (hex >> 8) & 255, hex & 255, 255], (((y + 2) * up + dy) * width * up + (x + 10) * up + dx) * 4)
      }
    }),
  )
  const png = encodePng(width * up, height * up, rgba)
  expect(encodePng(width * up, height * up, rgba)).toBe(png)
  expect(pngSize(png)).toEqual({ width: width * up, height: height * up })
  expect(pngParts(png).every((part) => part.crcOk)).toBe(true)
  expect(Uint8Array.fromBase64(png).length).toBeLessThan(rgba.length / 20)
})

test('/pokemon attack plays a random move, then ends', async ($, on) => {
  const { clock, blits } = await started($, on)
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  await clock.advance(100)
  const still = blits[blits.length - 1]

  const answer = await $.command.run({ command: 'pokemon', args: 'attack' })
  expect(answer.text).toMatch(/^Abra used (Teleport|Confusion)!$/)
  const seen = blits.length
  await clock.advance(1000)
  expect(blits.slice(seen).some((cells) => cells !== still)).toBe(true)

  await clock.advance(2000)
  const again = await $.command.run({ command: 'pokemon', args: 'attack' })
  expect(again.text).toMatch(/^Abra used /)
})

test('/pokemon attack while attacking says the mon is busy', async ($, on) => {
  await started($, on)
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
  await $.command.run({ command: 'pokemon', args: 'attack' })
  const busy = await $.command.run({ command: 'pokemon', args: 'attack' })
  expect(busy.text).toBe('Abra is still attacking.')
})

test('/pokemon attack <move> picks that move and draws it in its color', async ($, on) => {
  const { clock, blits } = await started($, on)
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
  await $.ui.mount({ ...BAND, surface: 'terminal' })

  const answer = await $.command.run({ command: 'pokemon', args: 'attack CON-fusion' })
  expect(answer.text).toBe('Abra used Confusion!')
  const seen = blits.length
  await clock.advance(1000)
  expect(blits.slice(seen).some((cells) => paints(cells, 0xd88aff))).toBe(true)
  await clock.advance(2000)
  expect(paints(blits[blits.length - 1], 0xd88aff)).toBe(false)

  const unknown = await $.command.run({ command: 'pokemon', args: 'attack flamethrower' })
  expect(unknown.text).toBe('Abra doesn\'t know "flamethrower". Its moves: Teleport, Confusion.')
})

test('Teleport blinks the mon to another spot in the strip', async ($, on) => {
  const { clock, blits } = await startedWith($, on, { wander: false }, 0)
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  const home = rightEdge((await ui.find({ key: 'pokemon' })).props.cells)

  const answer = await $.command.run({ command: 'pokemon', args: 'attack teleport' })
  expect(answer.text).toBe('Abra used Teleport!')
  // Past the sparkles and before it walks home, the mon stands somewhere new
  await clock.advance(50 * 34)
  const landed = blits[blits.length - 1]
  expect(rightEdge(landed)).toBeGreaterThan(-1)
  expect(rightEdge(landed)).not.toBe(home)
})

test('Transform shows another mon for a while, then turns back', async ($, on) => {
  const { clock, blits } = await startedWith($, on, { wander: false, mon: 'ditto' }, 0)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  await clock.advance(1000)
  const own = new Set(blits.flatMap((cells) => [...colorsOf(cells)]))

  const answer = await $.command.run({ command: 'pokemon', args: 'attack transform' })
  expect(answer.text).toBe('Ditto used Transform!')
  const seen = blits.length
  await clock.advance(3000)
  const during = blits.slice(seen, seen + 70)
  expect(during.some((cells) => [...colorsOf(cells)].some((c) => !own.has(c)))).toBe(true)

  await clock.advance(1000)
  expect([...colorsOf(blits[blits.length - 1])].every((c) => own.has(c))).toBe(true)
  // The band is back to its own size
  expect(blits[blits.length - 1].length).toBe(blits[0].length)
})

test('Transform can pick a mon taller than the caster, and the band grows to fit it', async ($, on) => {
  const { clock, blits } = await startedWith($, on, { wander: false, mon: 'ditto' }, 0)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  await clock.advance(1000)
  const own = blits[blits.length - 1].length

  // Almost every other mon is taller than Ditto, so a few tries all but surely land one
  let grew = false
  for (let i = 0; i < 5 && !grew; i++) {
    const seen = blits.length
    await $.command.run({ command: 'pokemon', args: 'attack transform' })
    await clock.advance(4000)
    grew = blits.slice(seen).some((cells) => cells.length > own)
  }
  expect(grew).toBe(true)
  expect(blits[blits.length - 1].length).toBe(own)
})

test('Splash just hops, and nothing happens', async ($, on) => {
  await started($, on)
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
  await $.command.run({ command: 'pokemon', args: 'magikarp' })
  const answer = await $.command.run({ command: 'pokemon', args: 'attack splash' })
  expect(answer.text).toBe('Magikarp used Splash!\nBut nothing happened!')
})

test('every move of every mon plays to the end without breaking a frame', { timeoutMs: 120000 }, async ($, on) => {
  const { clock, blits } = await started($, on)
  // A frame that throws is logged, so each line names the move that broke
  const broken: string[] = []
  let playing = ''
  on('ui.log', ($, e) => {
    broken.push(playing + ': ' + e.text)
    return { value: undefined }
  })
  // The pane opens on start, unplaced as on a terminal too narrow for it
  on('ui.open', () => ({ value: { isPlaced: false } }))
  // The context is read every few seconds through the long run, and stays near empty
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 1000, tokens: 10, percent: 1 }, rateLimits: [] } }))
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
  const list = await $.command.run({ command: 'pokemon', args: 'list' })
  const mons = list.text.replace(/^\d+ mons: /, '').split(', ')
  for (const mon of mons) {
    await $.command.run({ command: 'pokemon', args: mon })
    const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
    const size = (await ui.find({ key: 'pokemon' })).props.cells.length
    const help = await $.command.run({ command: 'pokemon', args: 'attack ?' })
    const moves = help.text.replace(/^.* Its moves: /, '').replace(/\.$/, '').split(', ')
    for (const move of moves) {
      playing = mon + ' ' + move
      const answer = await $.command.run({ command: 'pokemon', args: 'attack ' + move })
      expect(answer.text).toContain(' used ' + move + '!')
      const seen = blits.length
      await clock.advance(50 * 80)
      expect(broken).toEqual([])
      const frames = blits.slice(seen)
      expect(frames.length).toBeGreaterThan(0)
      // Transform grows the band to fit a taller mon, then shrinks it back
      if (move === 'Transform') expect(frames[frames.length - 1].length).toBe(size)
      else expect(frames.every((cells) => cells.length === size)).toBe(true)
    }
    await ui.unmount()
  }
})

test('display names read like the games', async ($, on) => {
  await started($, on)
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
  const switched = await $.command.run({ command: 'pokemon', args: 'nidoran_female' })
  expect(switched.text).toBe("Now showing default Nidoran♀. It's a guest until you catch one.")
  expect((await $.command.run({ command: 'pokemon', args: 'wander' })).text).toBe('Nidoran♀ is heading home.')
  expect((await $.command.run({ command: 'pokemon', args: 'attack' })).text).toMatch(/^Nidoran♀ used /)
})

test('/pokemon moves lists the moves of the mon shown or the one named, and so does attack list', async ($, on) => {
  await started($, on)
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
  await $.command.run({ command: 'pokemon', args: 'pikachu' })
  const own = await $.command.run({ command: 'pokemon', args: 'moves' })
  expect(own.text).toBe('Pikachu knows Thunderbolt, Quick Attack.')
  expect((await $.command.run({ command: 'pokemon', args: 'attack list' })).text).toBe(own.text)
  const other = await $.command.run({ command: 'pokemon', args: 'moves mrmime' })
  expect(other.text).toBe('Mr. Mime knows Barrier, Confusion.')
  expect((await $.command.run({ command: 'pokemon', args: 'moves torchic' })).text).toMatch(/^Unknown mon "torchic"/)
  // Listing moves doesn't play one
  expect((await $.command.run({ command: 'pokemon', args: 'attack' })).text).toMatch(/^Pikachu used /)
})

test('/pokemon stats shows the level, the XP to the next one, the evolution, the meters, and the counts', async ($, on) => {
  await startedWith($, on, { mon: 'charmander', pets: 3, feeds: 2 }, 0)
  const stats = await $.command.run({ command: 'pokemon', args: 'stats' })
  expect(stats.text).toBe(
    [
      'Charmander, Lv. 5',
      '  HP          20/20',
      '  XP          125, 91 to Lv. 6',
      '  Evolution   Can become Charmeleon at Lv. 16',
      '  Food        80%',
      '  Happiness   80%',
      '  Friendship  75/255, wary of you',
      '  Care        3 pets, 2 feeds',
    ].join('\n'),
  )
})

test('/pokemon box lists every raised mon by level, then name, with meters drained to now and the active one marked', async ($, on) => {
  const full = { value: 100, at: 0 }
  const low = { value: 10, at: 0 }
  const stats = {
    pikachu: { xp: 12 ** 3, food: full, happiness: full },
    charizard: { xp: 40 ** 3, food: low, happiness: { value: 50, at: 0 } },
    bulbasaur: { xp: 12 ** 3 },
    nidoran_female: { xp: 5 ** 3 },
  }
  await startedWith($, on, { mon: 'pikachu', stats }, 4 * HOUR)
  const box = await $.command.run({ command: 'pokemon', args: 'box' })
  expect(box.text).toBe(
    [
      '4 mons in your box:',
      'Charizard, Lv. 40 ○○○○○ ♥♡♡♡♡',
      'Bulbasaur, Lv. 12 ●●●●○ ♥♥♥♥♡',
      'Pikachu, Lv. 12 ●●●○○ ♥♥♥♥♡ (active)',
      'Nidoran♀, Lv. 5 ●●●●○ ♥♥♥♥♡',
    ].join('\n'),
  )
})

test('/pokemon box lists emoji meters once /pokemon emoji turns them on', async ($, on) => {
  const stats = { pikachu: { xp: 12 ** 3, food: { value: 50, at: 0 }, happiness: { value: 10, at: 0 } } }
  await startedWith($, on, { mon: 'pikachu', stats }, 0)
  await $.command.run({ command: 'pokemon', args: 'emoji' })
  const box = await $.command.run({ command: 'pokemon', args: 'box' })
  expect(box.text).toBe('1 mon in your box:\nPikachu, Lv. 12 🍓🍓🍓○ ○ 💗♡ ♡ ♡ ♡ (active)\nOnly Pikachu so far. /pokemon <mon> picks another.')
})

test('/pokemon box leaves out the meters with needs off', async ($, on) => {
  await startedWith($, on, { mon: 'pikachu', needs: false, stats: { pikachu: { xp: 12 ** 3 }, charizard: { xp: 40 ** 3 } } }, 0)
  const box = await $.command.run({ command: 'pokemon', args: 'box' })
  expect(box.text).toBe('2 mons in your box:\nCharizard, Lv. 40\nPikachu, Lv. 12 (active)')
})

test('/pokemon box marks the caught mons, an evolved catch included, in level order', async ($, on) => {
  const stats = {
    pikachu: { xp: 12 ** 3 },
    pidgeotto: { xp: 20 ** 3, caught: true },
    snorlax: { xp: 30 ** 3 },
    charizard: { xp: 40 ** 3 },
  }
  await startedWith($, on, { mon: 'pikachu', needs: false, stats, dex: { snorlax: { seen: 0, caught: 0 } } }, 0)
  const box = await $.command.run({ command: 'pokemon', args: 'box' })
  expect(box.text).toBe(
    [
      '4 mons in your box:',
      'Charizard, Lv. 40',
      'Snorlax ◓, Lv. 30',
      'Pidgeotto ◓, Lv. 20',
      'Pikachu, Lv. 12 (active)',
    ].join('\n'),
  )
})

test('/pokemon box says when the box is empty, or holds only the active mon', async ($, on) => {
  const saved: Record<string, any> = {}
  const { clock } = await startedWith($, on, saved, 0)
  const run = async () => (await $.command.run({ command: 'pokemon', args: 'box' })).text
  expect(await run()).toBe('Your box is empty. Pet or feed Abra, or finish a turn, to start raising it.')
  await $.command.run({ command: 'pokemon', args: 'pet' })
  // The pet pays out once its hearts have floated away
  await clock.advance(4000)
  expect(await run()).toBe('1 mon in your box:\nAbra, Lv. 5 ●●●●○ ♥♥♥♥♥ (active)\nOnly Abra so far. /pokemon <mon> picks another.')
})

test('/pokemon dex counts nothing before any wild mon turns up', async ($, on) => {
  await startedWith($, on, {}, 0)
  const run = async (args: string) => (await $.command.run({ command: 'pokemon', args })).text
  // The test clock's day, Jan 1 1970, has Nidoran♂ for its mon of the day
  expect(await run('dex')).toBe('Pokédex: seen 0, caught 0 of 151. No wild mons met yet.\n🌟 Mon of the day: Nidoran♂, turning up more often today.')
  expect(await run('dex pidgey')).toBe('#016 Pidgey, common. Not seen yet.')
  expect(await run('dex agumon')).toBe('Unknown mon "agumon". See /pokemon list for every mon.')
})

test('/pokemon dex lists caught mons in dex order, then the ones only seen', async ($, on) => {
  // Nidoran♂ is the mon of the day on the test clock's day, still to catch
  const DAY_LINE = '🌟 Mon of the day: Nidoran♂, turning up more often today.'
  // Only a caught entry's shiny flag counts
  const dex = {
    snorlax: { seen: 3, caught: 4 },
    pidgey: { seen: 1, caught: 2, shiny: true },
    rattata: { seen: 5, shiny: true },
    venusaur: { seen: 6 },
    agumon: { seen: 7, caught: 7 },
  }
  await startedWith($, on, { dex }, 0)
  const run = async (args: string) => (await $.command.run({ command: 'pokemon', args })).text
  expect(await run('dex')).toBe(
    ['Pokédex: seen 4, caught 2 of 151 (1 shiny).', '#016 Pidgey ◓ ✦', '#143 Snorlax ◓', 'Seen: Venusaur, Rattata', DAY_LINE].join('\n'),
  )
  expect(await run('dex pidgey')).toBe('#016 Pidgey, common. Caught ◓ ✦.')
  expect(await run('dex snorlax')).toBe('#143 Snorlax, rare. Caught ◓.')
  // A female sprite shares its base form's entry
  expect(await run('dex venusaur_female')).toBe('#003 Venusaur, rare. Seen, not caught yet.')
  expect(await run('dex mew')).toBe('#151 Mew, legendary. Not seen yet.')
})

test('/pokemon release drops a mon from the box, so it starts over at its first level with fresh meters', async ($, on) => {
  const low = { value: 10, at: 0 }
  const saved: Record<string, any> = { mon: 'pikachu', stats: { pikachu: { xp: 12 ** 3, food: low, happiness: low }, charizard: { xp: 40 ** 3 } } }
  await startedWith($, on, saved, 0)
  const run = async (args: string) => (await $.command.run({ command: 'pokemon', args })).text

  expect(await run('release')).toBe('Name the mon to release, like /pokemon release pikachu. /pokemon box lists yours.')
  expect(await run('release agumon')).toBe('Unknown mon "agumon". /pokemon box lists yours.')
  expect(await run('release bulbasaur')).toBe('Bulbasaur isn\'t in your box.')

  expect(await run('release charizard')).toBe('You release Charizard. Bye-bye, Charizard! /pokemon release undo charizard brings it back within a week.')
  expect(Object.keys(saved.stats)).toEqual(['pikachu'])

  expect(await run('release pikachu')).toBe('You release Pikachu. Bye-bye, Pikachu! A fresh Pikachu takes its place. /pokemon release undo pikachu brings it back within a week.')
  expect(saved.stats).toEqual({})
  expect(saved.mon).toBe('pikachu')
  expect(await run('box')).toBe('Your box is empty. Pet or feed Pikachu, or finish a turn, to start raising it.')
  expect(await run('')).toContain('Pikachu Lv. 5, wandering (food 80%, happiness 80%)')
})

test('/pokemon release waits while the mon evolves', async ($, on) => {
  await startedWith($, on, { mon: 'pikachu', bag: { 'Thunder Stone': 1 }, stats: { pikachu: { xp: 12 ** 3 } } }, 0)
  const run = async (args: string) => (await $.command.run({ command: 'pokemon', args })).text
  expect(await run('evolve')).toBe('You use a Thunder Stone on Pikachu.')
  expect(await run('release pikachu')).toBe('Pikachu is evolving! /pokemon stop cancels it.')
})

test('/pokemon nickname names the active mon, keeps its case, and its species name takes it away', async ($, on) => {
  const saved: Record<string, any> = { mon: 'pikachu', stats: { pikachu: { xp: 12 ** 3 } } }
  const { clock } = await startedWith($, on, saved, 0)
  const run = async (args: string) => (await $.command.run({ command: 'pokemon', args })).text

  expect(await run('nickname')).toBe('Name it with /pokemon nickname <name>, up to 12 characters.')
  expect(await run('nickname Sir Sparks A Lot')).toBe('That\'s too long. A nickname fits 12 characters.')
  expect(await run('nickname  Sparky ')).toBe('Pikachu is now Sparky!')
  // On show, its ball is kept, a Poké Ball from before mons kept theirs
  expect(saved.stats.pikachu).toEqual({ xp: 12 ** 3, ball: 'Poké Ball', ballKept: true, nickname: 'Sparky' })
  expect(await run('nickname')).toBe('Pikachu goes by Sparky. Name it with /pokemon nickname <name>, up to 12 characters.')
  expect(await run('nickname Zappy')).toBe('Sparky is now Zappy!')

  expect(await run('pet')).toMatch(/^Zappy /)
  // The pet pays out once its hearts have floated away
  await clock.advance(4000)
  expect(await run('stats')).toMatch(/^Zappy \(Pikachu\), Lv\. 12\n/)
  expect(await run('box')).toBe('1 mon in your box:\nZappy (Pikachu), Lv. 12 ●●●●○ ♥♥♥♥♥ (active)\nOnly Zappy so far. /pokemon <mon> picks another.')
  expect(await run('')).toContain('Zappy Lv. 12')

  expect(await run('nickname PIKACHU')).toBe('Zappy is just Pikachu again.')
  expect(saved.stats.pikachu.nickname).toBeUndefined()
  expect(await run('nickname pikachu')).toBe('Pikachu has no nickname.')
})

test('a nickname with no other record leaves no record behind when taken away, and release drops it', async ($, on) => {
  const saved: Record<string, any> = { mon: 'abra' }
  await startedWith($, on, saved, 0)
  const run = async (args: string) => (await $.command.run({ command: 'pokemon', args })).text

  await run('nickname Spoony')
  await run('nickname abra')
  expect(saved.stats).toEqual({})

  await run('nickname Spoony')
  expect(await run('release abra')).toBe('You release Spoony. Bye-bye, Spoony! A fresh Abra takes its place. /pokemon release undo abra brings it back within a week.')
  expect(saved.stats).toEqual({})
})

test('a nickname carries through evolution', { timeoutMs: 30000 }, async ($, on) => {
  const toasts = toastsOf(on)
  const saved: Record<string, any> = { mon: 'pikachu', bag: { 'Thunder Stone': 1 }, stats: { pikachu: { xp: 12 ** 3 } } }
  const { clock } = await startedWith($, on, saved, 0)
  const run = async (args: string) => (await $.command.run({ command: 'pokemon', args })).text

  await run('nickname Sparky')
  expect(await run('evolve')).toBe('You use a Thunder Stone on Sparky.')
  await clock.advance(7100)
  expect(toasts).toEqual(['What? Sparky is evolving!', 'Congratulations! Your Sparky evolved into Raichu!'])
  expect(saved.stats).toEqual({ raichu: { xp: 12 ** 3, ball: 'Poké Ball', ballKept: true, nickname: 'Sparky' } })
  expect(await run('nickname')).toBe('Raichu goes by Sparky. Name it with /pokemon nickname <name>, up to 12 characters.')
})

test('a refused frame, as when a resize remounts the band, asks for a redraw at most once a second', async ($, on) => {
  const clock = mock.clock(on)
  let renders = 0
  let refuse = false
  on('ui.render', () => {
    renders += 1
    return THEIRS
  })
  on('ui.blit', () => ({ value: refuse ? { deny: 'not mounted' } : {} }))
  on('ui.log', () => ({ value: undefined }))
  on('session.start', () => ({ cwd: '/work' }))
  on('session.surfaces', () => ({ value: ['terminal'] }))
  on('env.get', () => ({ value: undefined }))
  on('command.register', () => ({ value: undefined }))
  on('store.get', () => ({ value: undefined }))
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
  await $.ui.mount({ ...BAND, surface: 'terminal', props: { ...BAND.props, isWorking: true } })
  await clock.advance(500)
  const before = renders

  refuse = true
  await clock.advance(500)
  expect(renders).toBe(before + 1)
  await clock.advance(1000)
  expect(renders).toBe(before + 2)
})

test('a short pane shrinks the band to fit, and a very short one shows a one-line badge', async ($, on) => {
  const { clock, blits } = await started($, on)
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
  // Abra needs 11 rows, so 6 rows shrink the 40 column strip to 22
  const short = await $.ui.mount({ ...BAND, surface: 'terminal', props: { ...BAND.props, maxRows: 6 } })
  const raster = (await short.find({ key: 'pokemon' })).props
  expect(raster.rows).toBe(6)
  expect(raster.columns).toBe(22)
  expect(colorsOf(raster.cells).size).toBeGreaterThan(3)
  await clock.advance(2000)
  expect(blits.length).toBeGreaterThan(0)
  expect(blits.every((cells) => cells.length === raster.cells.length)).toBe(true)
  await short.unmount()

  const tiny = await $.ui.mount({ ...BAND, surface: 'terminal', props: { ...BAND.props, maxRows: 3 } })
  expect(await tiny.find({ key: 'pokemon' })).toBeUndefined()
  expect(await tiny.find({ type: 'Text', text: /^Abra Lv 5$/ })).toBeDefined()
  expect(await tiny.find({ type: 'Text', text: ' ●●●●○' })).toBeDefined()
})

test('/pokemon motion sets how often the frame is drawn, balanced unless picked, and saves it', async ($, on) => {
  const saved: Record<string, any> = {}
  const { clock, sent } = await startedWith($, on, saved, 0)
  await $.ui.mount({ ...BAND, surface: 'terminal', props: { ...BAND.props, isWorking: true } })
  const motion = async (args: string) => (await $.command.run({ command: 'pokemon', args })).text
  expect(await motion('motion')).toBe('Motion is balanced. Choices: smooth, balanced, saver.')
  expect(await motion('motion fast')).toBe('Unknown motion "fast". Try one of: smooth, balanced, saver.')
  // The pacing mon's frames sent over three seconds: up to twenty a second smooth, five saver
  const framesIn = async () => {
    const from = sent.length
    await clock.advance(3000)
    return sent.length - from
  }
  expect(await motion('motion smooth')).toBe('Motion is smooth.')
  const smooth = await framesIn()
  expect(await motion('motion saver')).toBe('Motion is saver.')
  expect(saved.motion).toBe('saver')
  const saver = await framesIn()
  expect(saver).toBeLessThanOrEqual(16)
  expect(smooth).toBeGreaterThan(saver)
})

test('a saved motion holds in the next session', async ($, on) => {
  await startedWith($, on, { motion: 'smooth' }, 0)
  expect((await $.command.run({ command: 'pokemon', args: 'motion' })).text).toBe('Motion is smooth. Choices: smooth, balanced, saver.')
})

test('/pokemon size small halves the band, saves it, and large brings it back', async ($, on) => {
  const saved: Record<string, any> = {}
  const { clock, sent } = await startedWith($, on, saved, 0)
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  const full = (await ui.find({ key: 'pokemon' })).props
  expect(full.columns).toBe(RASTER)

  const small = await $.command.run({ command: 'pokemon', args: 'size small' })
  expect(small.text).toBe('The band is small.')
  expect(saved.size).toBe('small')
  await clock.advance(100)
  // The terminal scales the Image, so it holds every full-size pixel, 4 wide and tall
  const image = await ui.find({ type: 'Image', key: 'pokemon' })
  expect(image.key).toBe('pokemon')
  expect(image.props.rows).toBe(Math.ceil(full.rows / 2))
  expect(image.props.columns).toBe(SMALL)
  expect(pngSize(image.props.source.png)).toEqual({ width: SMALL * 2 * 4, height: 12 * 2 * 4 })
  expect(imageColors(image.props.source.png).size).toBeGreaterThan(3)
  expect(await ui.find({ type: 'Text', text: '●●●●○' })).toBeDefined()

  // Later frames swap the one Image's source, as new frames do a Raster's cells
  const from = sent.length
  await clock.advance(2000)
  const swaps = sent.slice(from)
  expect(swaps.length).toBeGreaterThan(0)
  expect(swaps.every((e) => e.key === 'pokemon' && e.source && e.columns === SMALL && e.rows === image.props.rows)).toBe(true)
  expect(swaps.some((e, i) => i > 0 && e.source.png === swaps[i - 1].source.png)).toBe(false)
  expect(await ui.findAll({ type: 'Image', key: 'pokemon' })).toHaveLength(1)

  const status = await $.command.run({ command: 'pokemon', args: 'size' })
  expect(status.text).toBe('The band is small. Sizes: small, large.')
  const unknown = await $.command.run({ command: 'pokemon', args: 'size huge' })
  expect(unknown.text).toBe('Unknown size "huge". Try one of: small, large.')
  expect(saved.size).toBe('small')

  await $.command.run({ command: 'pokemon', args: 'size large' })
  expect(saved.size).toBe('large')
  await clock.advance(100)
  expect((await ui.find({ key: 'pokemon' })).props.columns).toBe(RASTER)
  expect(await ui.find({ type: 'Image', key: 'pokemon' })).toBeUndefined()
})

test('a terminal that draws an Image as its alt gets the small band in half blocks, asking again less and less often', async ($, on) => {
  const kinds: string[] = []
  const clock = await startedSmall($, on, (e) => {
    kinds.push(e.cells ? 'cells' : 'image')
    return e.cells ? {} : { deny: 'the Image draws its alt here: the terminal draws no placeholder images' }
  })
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect(await ui.find({ type: 'Image' })).toBeDefined()

  await clock.advance(200)
  const raster = await ui.find({ key: 'pokemon' })
  expect(raster.type).toBe('Raster')
  expect(raster.props.columns).toBe(SMALL)
  expect(colorsOf(raster.props.cells).size).toBeGreaterThan(3)
  const asked = kinds.filter((kind) => kind === 'image').length
  expect(asked).toBeGreaterThan(0)
  await clock.advance(1000)
  expect(kinds.filter((kind) => kind === 'image')).toHaveLength(asked)
  expect(kinds).toContain('cells')

  // The waits go 2, 4, 8, 16, and 32 seconds, so a minute holds only a few asks
  await clock.advance(60 * 1000)
  const retries = kinds.filter((kind) => kind === 'image').length - asked
  expect(retries).toBeGreaterThanOrEqual(3)
  expect(retries).toBeLessThanOrEqual(8)
  expect((await ui.find({ key: 'pokemon' })).type).toBe('Raster')
})
