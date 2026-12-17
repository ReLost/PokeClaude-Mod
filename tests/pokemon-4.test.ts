import { expect, test } from './kit.ts'
import { BUBBLE_SPAN } from '../hooks/art.js'
import { keptEyesOf } from '../hooks/eyes.js'
import { DIZZY_COLORS, faintedPalette, faintedRows } from '../hooks/faint.js'
import { SPRITES } from '../hooks/frames.js'
import { atCenter, CENTER_ROWS, centerPhase, centerSpan, centerStamps, JOY_COLORS, recallFlash, recallTint } from '../hooks/joy.js'
import {
  BAND, anotherSession, RASTER, paints, cellsIn, svgOf, started, HOUR, startedWith, shown, ANSWERED, toastsOf, bashTools, columnsIn, foeColor, BUG_APPEARED, isHereNow, calledBug, HP_GREEN, inBattle, movesIn, rasterPixels, wearOut, MINUTE, APPEARED, working, EMPTY, FAINTED, run, advanceMinutes, PANE, paneEngine,
} from './helpers.ts'

test('/pokemon wild spawns a mon only with debug on and a band it fits in', async ($, on) => {
  const saved: Record<string, any> = { wander: false }
  await startedWith($, on, saved, 0)
  const run = async (args: string) => (await $.command.run({ command: 'pokemon', args })).text
  expect(await run('wild pidgey')).toMatch(/^Unknown option "wild pidgey"\. /)
  saved.debug = true
  // No band drawn yet, so no battle fits
  expect(await run('wild pidgey')).toBe('The band is too narrow for a wild Pidgey. Widen the pane and try again.')
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect(await run('wild agumon')).toBe('Unknown mon "agumon". See /pokemon list for every mon.')
  expect(await run('wild pidgey')).toBe('A wild Pidgey is on its way.')
  expect(await run('wild rattata')).toBe('A wild Pidgey is already here.')
})

test('/pokemon kill faints the shown mon only with debug on, and loses it under nuzlocke', async ($, on) => {
  const toasts = toastsOf(on)
  const saved: Record<string, any> = { wander: false, stats: { abra: { nickname: 'Spoon' }, pidgey: {} } }
  await startedWith($, on, saved, 0)
  expect(await run($, 'kill')).toMatch(/^Unknown option "kill"\. /)
  saved.debug = true
  expect(await run($, 'kill')).toBe('Spoon fainted.')
  expect(toasts).toContain('Spoon fainted! /pokemon revive takes it to a Pokémon Center.')
  expect(saved.stats.abra.fainted).toEqual({ ms: 0, at: expect.any(Number) })
  expect(await run($, 'kill')).toBe('Spoon has fainted. /pokemon revive takes it to a Pokémon Center.')
  await run($, 'pidgey')
  // With Spoon fainted already, Nuzlocke asks first
  await run($, 'nuzlocke confirm')
  expect(await run($, 'kill')).toBe('Pidgey fainted for good.')
  expect(saved.stats.pidgey).toEqual({ dead: { at: expect.any(Number) } })
})

test('a wild mon walks in from the left, the strip widens to fit it, and the dex marks it seen', async ($, on) => {
  const toasts = toastsOf(on)
  const saved: Record<string, any> = { wander: false, debug: true }
  const { clock, blits, widths } = await startedWith($, on, saved, 0)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  await clock.advance(100)
  const seen = blits.length
  await $.command.run({ command: 'pokemon', args: 'wild pidgeot' })
  await clock.advance(10000)

  const color = foeColor('abra', 'pidgeot')
  const frames = blits.map((cells, i) => ({ cells, width: widths[i] })).slice(seen)
  const showing = frames.filter((f) => columnsIn(f.cells, f.width, color).length > 0)
  expect(showing.length).toBeGreaterThan(0)
  // Pidgeot is too wide to share 40 columns with Abra
  expect(showing.every((f) => f.width > RASTER)).toBe(true)
  // It first shows at the scene's left edge, and stands further right once it arrives
  const first = columnsIn(showing[0].cells, showing[0].width, color)
  const last = columnsIn(showing[showing.length - 1].cells, showing[showing.length - 1].width, color)
  expect(Math.min(...first)).toBe(0)
  expect(Math.max(...first)).toBeLessThan(4)
  expect(Math.min(...last)).toBeGreaterThan(0)

  expect(toasts).toEqual(['A wild Pidgeot (Lv. 36) appeared!'])
  expect(saved.dex).toEqual({ pidgeot: { seen: expect.any(Number) } })
  const status = await $.command.run({ command: 'pokemon', args: '' })
  expect(status.text).toContain(', a wild Pidgeot is here (')
})

test('a wild mon flees after its stay without a fight, six minutes for a kind still to catch, and the strip shrinks back', { timeoutMs: 40000 }, async ($, on) => {
  const toasts = toastsOf(on)
  const { clock, widths } = await startedWith($, on, { wander: false, debug: true }, 0)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  await $.command.run({ command: 'pokemon', args: 'wild pidgeot' })
  await clock.advance(10000)
  expect(widths[widths.length - 1]).toBeGreaterThan(RASTER)
  // Keep Abra awake meanwhile, since a sleeping mon sends the foe off too
  for (let k = 0; k < 6; k++) {
    // Still here after the 4 minutes a kind caught before stays
    if (k === 5) expect(toasts).not.toContain('Wild Pidgeot fled!')
    await $.command.run({ command: 'pokemon', args: 'stats' })
    await clock.advance(60 * 1000)
  }
  await clock.advance(10000)
  expect(toasts).toEqual(['A wild Pidgeot (Lv. 36) appeared!', 'Wild Pidgeot fled!'])
  expect(widths[widths.length - 1]).toBe(RASTER)
  const status = await $.command.run({ command: 'pokemon', args: '' })
  expect(status.text).not.toContain('wild')
})

test('/pokemon run sends the wild mon off, and the strip shrinks back', async ($, on) => {
  const toasts = toastsOf(on)
  const { clock, widths } = await startedWith($, on, { wander: false, debug: true }, 0)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  const run = async (args: string) => (await $.command.run({ command: 'pokemon', args })).text
  expect(await run('run')).toBe('There\'s no wild Pokémon here.')
  await run('wild pidgeot')
  await clock.advance(10000)
  expect(await run('run')).toBe('Got away safely!')
  expect(await run('run')).toBe('There\'s no wild Pokémon here.')
  await clock.advance(10000)
  expect(toasts).toEqual(['A wild Pidgeot (Lv. 36) appeared!'])
  expect(widths[widths.length - 1]).toBe(RASTER)
})

test('a failed command now and then calls a wild Bug, and calls that work wear it out', async ($, on) => {
  bashTools($, on)
  const toasts = toastsOf(on)
  const saved: Record<string, any> = { wander: false }
  const { clock } = await startedWith($, on, saved, 0)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  await calledBug($, clock)
  expect(toasts.filter((t) => t.includes('appeared!'))).toEqual([expect.stringMatching(BUG_APPEARED)])
  const bugs = ['caterpie', 'metapod', 'butterfree', 'weedle', 'kakuna', 'beedrill', 'paras', 'parasect', 'venonat', 'venomoth', 'scyther', 'pinsir']
  expect(Object.keys(saved.dex).every((key) => bugs.includes(key))).toBe(true)

  for (let k = 0; k < 15 && !toasts.some((t) => t.startsWith('Bug fixed! ')); k++) await $.tool.call({ tool: 'Bash', command: 'ok' })
  expect(toasts.find((t) => t.startsWith('Bug fixed! '))).toMatch(/^Bug fixed! Wild [A-Z][a-z]+ is worn out! Throw a ball with \/pokemon catch\.$/)
  // The mon may be mid-move on the work it banked, and the ball waits for the move to end
  let thrown = ''
  for (let k = 0; k < 20; k++) {
    thrown = (await $.command.run({ command: 'pokemon', args: 'catch' })).text
    if (thrown !== 'Wait for the move to end.') break
    await clock.advance(500)
  }
  expect(thrown).toBe('You threw a Poké Ball!')
})

test('a Bug grows stronger when a command fails again', async ($, on) => {
  bashTools($, on)
  const toasts = toastsOf(on)
  const { clock } = await startedWith($, on, { wander: false }, 0)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  await calledBug($, clock)
  await $.tool.call({ tool: 'Bash', command: 'false' })
  expect(toasts.at(-1)).toMatch(/^Another error! Wild [A-Z][a-z]+ grows stronger\.$/)
})

test('/pokemon bugs turns Bugs off and on, and off a failed command calls none', async ($, on) => {
  bashTools($, on)
  const saved: Record<string, any> = { wander: false }
  const { clock } = await startedWith($, on, saved, 0)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect((await $.command.run({ command: 'pokemon', args: 'bugs' })).text).toBe('Bugs are off. A failed command calls no Bug.')
  expect(saved.bugs).toBe(false)
  for (let k = 0; k < 30; k++) {
    await $.tool.call({ tool: 'Bash', command: 'false' })
    await clock.advance(200)
  }
  expect(await isHereNow($)).toBe(false)
  expect((await $.command.run({ command: 'pokemon', args: 'bugs' })).text).toBe('Bugs are on. A failed command may call a wild Bug-type mon.')
  await calledBug($, clock)
  expect(await isHereNow($)).toBe(true)
})

test('a Bug comes at most every ten minutes, and only for a failed command', { timeoutMs: 60000 }, async ($, on) => {
  bashTools($, on)
  on('tool.call', { tool: 'Read' }, () => ({ isError: true as const, result: 'File does not exist.', text: 'File does not exist.' }))
  const toasts = toastsOf(on)
  const { clock } = await startedWith($, on, { wander: false }, 0)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  for (let k = 0; k < 30; k++) await $.tool.call({ tool: 'Read', file_path: '/missing' })
  await clock.advance(10000)
  expect(await isHereNow($)).toBe(false)

  await calledBug($, clock)
  expect((await $.command.run({ command: 'pokemon', args: 'run' })).text).toBe('Got away safely!')
  await clock.advance(10000)
  for (let k = 0; k < 30; k++) {
    await $.tool.call({ tool: 'Bash', command: 'false' })
    await clock.advance(200)
  }
  expect(await isHereNow($)).toBe(false)

  // Keep the mon awake through the ten minutes, since a sleeping mon calls no foe
  for (let k = 0; k < 10; k++) {
    await $.command.run({ command: 'pokemon', args: 'stats' })
    await clock.advance(60 * 1000)
  }
  await calledBug($, clock)
  expect(toasts.filter((t) => BUG_APPEARED.test(t))).toHaveLength(2)
})

// The level a wild mon was met at, as its toast told it
const metAt = (toasts: string[]) => Number(toasts.find((t) => / appeared!/.test(t)).match(/\(Lv\. (\d+)\)/)[1])

test('a wild mon leaves when the shown mon goes to sleep', async ($, on) => {
  const toasts = toastsOf(on)
  const { clock } = await startedWith($, on, { wander: false, debug: true }, 0)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  await $.command.run({ command: 'pokemon', args: 'wild pidgey' })
  await clock.advance(10000)
  await $.command.run({ command: 'pokemon', args: 'sleep' })
  await clock.advance(100)
  // Nidoran♂, not Pidgey, is the mon of the day on the test clock's day
  expect(toasts).toEqual([expect.stringMatching(/^A wild Pidgey \(Lv\. \d+\) appeared!$/), 'Wild Pidgey fled!'])
})

test('the widest battles fit the desktop Svg in its size limit', { timeoutMs: 60000 }, async ($, on) => {
  const { clock } = await startedWith($, on, { wander: false, debug: true }, 0)
  const widest = ['gyarados', 'pidgeot', 'fearow', 'dragonair']
  for (const home of widest) {
    for (const foe of widest) {
      await $.command.run({ command: 'pokemon', args: home })
      const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
      expect((await $.command.run({ command: 'pokemon', args: 'wild ' + foe + ' shiny' })).text).toBe('A wild ' + foe.charAt(0).toUpperCase() + foe.slice(1) + ' is on its way.')
      await clock.advance(10000)
      const svg = await ui.find({ type: 'Svg' })
      expect(svg.props.alt).toBe(home.charAt(0).toUpperCase() + home.slice(1) + ' vs. wild ' + foe.charAt(0).toUpperCase() + foe.slice(1))
      expect(svgOf(svg).length).toBeLessThan(131072)
      await $.command.run({ command: 'pokemon', args: 'run' })
      await clock.advance(10000)
      await ui.unmount()
    }
  }
})

test('work during a battle fires a move at the foe, and the hit shrinks its HP bar', async ($, on) => {
  const { clock, blits, widths, toasts } = await inBattle($, on, {})
  const green = () => columnsIn(blits[blits.length - 1], widths[widths.length - 1], HP_GREEN).length
  // Pidgey's head is 13 pixels wide, so the bar takes 13 to sit in its middle
  expect(green()).toBe(13)
  await $.tool.call({ tool: 'Read', file_path: '/work/a.ts' })
  await clock.advance(100)
  // Teleport would leave the foe behind, so Confusion is the move that reaches it
  expect(movesIn(toasts)).toEqual(['Abra used Confusion!'])
  await clock.advance(5000)
  expect(green()).toBeLessThan(13)
})

// Both foes' heads keep their columns across their idle frames, so whichever frame shows,
// the bar's middle and the head's land on the same pixel
for (const foe of ['snorlax', 'raichu']) {
  test(`the HP bar sits centred over a wild ${foe}'s head`, async ($, on) => {
    const { blits, widths } = await inBattle($, on, {}, foe)
    const pixels = rasterPixels(blits[blits.length - 1], widths[widths.length - 1])
    const barRow = pixels.findIndex((row) => row.includes(HP_GREEN))
    const bar = pixels[barRow].flatMap((c, x) => (c === HP_GREEN ? [x] : []))
    // The head is the foe's top 8 rows, from wherever its idle bob puts them, the scene's
    // leftmost run of painted columns, well clear of the home mon
    const top = pixels.findIndex((row, y) => y > barRow && row.some((c) => c !== null))
    const painted = new Set(pixels.slice(top, top + 8).flatMap((row) => row.flatMap((c, x) => (c === null ? [] : [x]))))
    let [left, right] = [Math.min(...painted), Math.min(...painted)]
    while (painted.has(right + 1) || painted.has(right + 2)) right += painted.has(right + 1) ? 1 : 2
    expect(bar[0] + bar[bar.length - 1]).toBe(left + right)
  })
}

test('banked work fires one move at a time, at most one every six seconds', async ($, on) => {
  const { clock, toasts } = await inBattle($, on, {})
  for (let k = 0; k < 3; k++) await $.tool.call({ tool: 'Read', file_path: '/work/a.ts' })
  await clock.advance(100)
  expect(movesIn(toasts).length).toBe(1)
  await clock.advance(5800)
  expect(movesIn(toasts).length).toBe(1)
  await clock.advance(2200)
  expect(movesIn(toasts).length).toBe(2)
  // Work banks two moves at most
  await clock.advance(20000)
  expect(movesIn(toasts).length).toBe(2)
})

test('past the first four kinds caught a battle tells its first move alone, the rest in the scene', async ($, on) => {
  const dex = Object.fromEntries(['pidgey', 'rattata', 'caterpie', 'weedle'].map((mon) => [mon, { seen: 1, caught: 1 }]))
  const { clock, toasts } = await inBattle($, on, { dex })
  for (let k = 0; k < 3; k++) await $.tool.call({ tool: 'Read', file_path: '/work/a.ts' })
  await clock.advance(100)
  expect(movesIn(toasts).length).toBe(1)
  await clock.advance(8000)
  expect(movesIn(toasts).length).toBe(1)
})

test('a sleeping mon makes no moves, and the foe leaves', async ($, on) => {
  const { clock, toasts } = await inBattle($, on, {})
  await $.command.run({ command: 'pokemon', args: 'sleep' })
  await $.tool.call({ tool: 'Read', file_path: '/work/a.ts' })
  await clock.advance(10000)
  expect(movesIn(toasts)).toEqual([])
  expect(toasts).toContain('Wild Pidgey fled!')
})

test('an evolving mon makes no moves until it has evolved', async ($, on) => {
  const stats = { charmander: { xp: 16 ** 3 } }
  const { clock, toasts } = await inBattle($, on, { mon: 'charmander', autoEvolve: false, stats })
  await $.command.run({ command: 'pokemon', args: 'evolve' })
  await $.tool.call({ tool: 'Read', file_path: '/work/a.ts' })
  await clock.advance(6000)
  expect(movesIn(toasts)).toEqual([])
  await clock.advance(3000)
  expect(movesIn(toasts)).toEqual([expect.stringMatching(/^Charmeleon used /)])
})

test('/pokemon feed waits until the foe is gone', async ($, on) => {
  await inBattle($, on, {})
  const feed = await $.command.run({ command: 'pokemon', args: 'feed' })
  expect(feed.text).toBe('Not now, a wild Pidgey is right there!')
})

test('a foe at 0 HP is worn out, and leaves if no ball comes in time, half again for a kind still to catch', async ($, on) => {
  const { clock, toasts } = await inBattle($, on, {})
  const worn = 'Wild Pidgey is worn out! Throw a ball with /pokemon catch.'
  // A common foe takes three hits, give or take one
  for (let k = 0; k < 6 && !toasts.includes(worn); k++) {
    await $.tool.call({ tool: 'Read', file_path: '/work/a.ts' })
    await clock.advance(9000)
  }
  expect(toasts).toContain(worn)
  const moves = movesIn(toasts).length
  expect(moves).toBeGreaterThanOrEqual(2)
  expect(moves).toBeLessThanOrEqual(5)
  // Nothing left to hit, so work banks no more moves
  await $.tool.call({ tool: 'Read', file_path: '/work/a.ts' })
  await clock.advance(9000)
  expect(movesIn(toasts).length).toBe(moves)
  expect(toasts).not.toContain('Wild Pidgey fled!')
  // 90 s for a kind caught before, half again for one still to catch
  await clock.advance(90 * 1000)
  expect(toasts).not.toContain('Wild Pidgey fled!')
  await clock.advance(45 * 1000)
  expect(toasts).toContain('Wild Pidgey fled!')
})

test('a foe left uncaught for its main turns moves on, six for a kind still to catch', async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const { toasts } = await inBattle($, on, {})
  const aborted = { ...ANSWERED, reason: 'aborted', isAborted: true }
  for (let k = 0; k < 5; k++) await $.turn.complete(aborted)
  await $.turn.complete({ ...aborted, agentId: 'sub1' })
  expect(toasts).not.toContain('Wild Pidgey fled!')
  await $.turn.complete(aborted)
  expect(toasts).toContain('Wild Pidgey fled!')
})

test('a ball thrown at full HP always breaks free, and the foe fights on', async ($, on) => {
  const { clock, blits, widths, toasts } = await inBattle($, on, {})
  const run = async (args: string) => (await $.command.run({ command: 'pokemon', args })).text
  expect(await run('catch')).toBe('You threw a Poké Ball!')
  expect(await run('catch')).toBe('Wait for the move to end.')
  await clock.advance(4000)
  expect(toasts).toContain('Oh no! It broke free!')
  expect(columnsIn(blits[blits.length - 1], widths[widths.length - 1], foeColor('abra', 'pidgey')).length).toBeGreaterThan(0)
  expect(await run('')).toContain(', a wild Pidgey is here (')
})

// Desktop stops a running turn when you send it a message, so its band throws the ball
test('the desktop band attacks and throws a ball from buttons while a foe is in battle', async ($, on) => {
  const { clock, toasts } = await inBattle($, on, {})
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await ui.find({ key: 'catch', in: 'battle' })).toBeDefined()
  await ui.press({ key: 'catch' })
  expect(toasts).toContain('You threw a Poké Ball!')
  await clock.advance(100)
  expect(await ui.find({ key: 'battle' })).toBeUndefined()
  await clock.advance(4000)
  expect(toasts).toContain('Oh no! It broke free!')
  const before = toasts.length
  await ui.press({ key: 'attack' })
  expect(toasts.slice(before).some((text) => / used .+!/.test(text))).toBe(true)
})

test('the desktop battle buttons draw dim and only say why while the mon is busy', async ($, on) => {
  const { toasts } = await inBattle($, on, {})
  await $.command.run({ command: 'pokemon', args: 'pet' })
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect((await ui.find({ key: 'catch', in: 'battle' })).props.dimColor).toBe(true)
  await ui.press({ key: 'catch' })
  expect(toasts).toContain('Abra is enjoying the pets. Try again in a moment.')
  expect(toasts).not.toContain('You threw a Poké Ball!')
  await ui.press({ key: 'attack' })
  expect(toasts.filter((text) => / used .+!/.test(text))).toEqual([])
})

test('the terminal band has no battle buttons, as /pokemon catch runs there mid-turn', async ($, on) => {
  const { band } = await inBattle($, on, {})
  expect(await band.find({ key: 'catch' })).toBeUndefined()
})

test('/pokemon catch needs a foe in battle', async ($, on) => {
  await startedWith($, on, {}, 0)
  const answer = await $.command.run({ command: 'pokemon', args: 'catch' })
  expect(answer.text).toBe('There\'s no wild Pokémon here.')
})

test('a worn out foe is caught, joins the box parked at the level it was met at, and the strip shrinks back', async ($, on) => {
  const saved: Record<string, any> = {}
  const { clock, widths, toasts } = await inBattle($, on, saved)
  await wearOut($, clock, toasts)
  await $.command.run({ command: 'pokemon', args: 'catch' })
  await clock.advance(6000)
  expect(toasts).toContain('Gotcha! Pidgey was caught! It joined your box.')
  expect(saved.dex.pidgey).toEqual({ seen: expect.any(Number), caught: expect.any(Number), catches: 1, lastCaught: saved.dex.pidgey.caught })
  expect(saved.stats.pidgey).toEqual({ xp: metAt(toasts) ** 3, caught: true, met: expect.any(Number), joined: metAt(toasts), parked: true, ball: 'Poké Ball' })
  expect(widths[widths.length - 1]).toBe(RASTER)
  const status = await $.command.run({ command: 'pokemon', args: '' })
  expect(status.text).not.toContain('wild')
})

test('catching a species already in the box leaves its record as it was, but for the ball it was caught in', async ($, on) => {
  const pidgey = { xp: 20 ** 3, nickname: 'Pidge', parked: true, food: { value: 40, at: 0 } }
  const saved: Record<string, any> = { stats: { pidgey: structuredClone(pidgey) } }
  const { clock, toasts } = await inBattle($, on, saved)
  await wearOut($, clock, toasts)
  await $.command.run({ command: 'pokemon', args: 'catch' })
  await clock.advance(6000)
  expect(toasts).toContain('Gotcha! Pidgey was caught! Pidgey is already in your box, so it\'s marked in your Pokédex.')
  // In the party, as one picking itself has it, the ball it was caught in is kept for good
  expect(saved.stats.pidgey).toEqual({ ...pidgey, ball: 'Poké Ball', ballKept: true })
  expect(saved.dex.pidgey.caught).toEqual(expect.any(Number))
})

test('release keeps a caught species in the Pokédex, a mon of it shown again comes as a guest, and the box marks it when it comes back', async ($, on) => {
  const saved: Record<string, any> = {}
  const { clock, toasts } = await inBattle($, on, saved)
  await wearOut($, clock, toasts)
  await $.command.run({ command: 'pokemon', args: 'catch' })
  await clock.advance(6000)
  const run = async (args: string) => (await $.command.run({ command: 'pokemon', args })).text
  expect(await run('box')).toContain('\nPidgey ◓, Lv. ' + metAt(toasts))

  expect(await run('release pidgey')).toBe('You release Pidgey. Bye-bye, Pidgey! /pokemon release undo pidgey brings it back within a week.')
  expect(saved.stats.pidgey).toBeUndefined()
  expect(saved.dex.pidgey.caught).toEqual(expect.any(Number))

  await run('pidgey')
  expect(saved.stats.pidgey).toEqual({ guest: true })
  expect(await run('box')).not.toContain('Pidgey ◓')
  await run('release undo pidgey')
  await clock.advance(4000)
  expect(saved.stats.pidgey.guest).toBeUndefined()
  expect(await run('box')).toContain('\nPidgey ◓, Lv. ' + metAt(toasts))
})

test('a shiny foe paints the shiny palette, and catching it marks the Pokédex shiny', async ($, on) => {
  const saved: Record<string, any> = {}
  const { clock, blits, widths, toasts } = await inBattle($, on, saved, 'pidgey shiny')
  expect(toasts[0]).toMatch(/^A shiny wild Pidgey \(Lv\. \d+\) appeared!$/)
  const shiny = foeColor('abra', 'pidgey', 'shiny')
  expect(SPRITES.pidgey.variants.default.palette.map((hex) => parseInt(hex.slice(1), 16))).not.toContain(shiny)
  expect(columnsIn(blits[blits.length - 1], widths[widths.length - 1], shiny).length).toBeGreaterThan(0)
  await wearOut($, clock, toasts)
  await $.command.run({ command: 'pokemon', args: 'catch' })
  await clock.advance(6000)
  expect(saved.dex.pidgey.shiny).toBe(true)
  const dex = await $.command.run({ command: 'pokemon', args: 'dex' })
  expect(dex.text).toBe('Pokédex: seen 1, caught 1 of 151 (1 shiny).\n#016 Pidgey ◓ ✦\n🌟 Mon of the day: Nidoran♂, turning up more often today.')
})

test('a due encounter gate is claimed on a tool call, and the wild mon comes on the next check', async ($, on) => {
  const saved: Record<string, any> = { wildAt: { at: HOUR - MINUTE, by: 'other' } }
  const { clock, toasts, read } = await working($, on, saved)
  await read()
  const claim = saved.wildAt
  expect(claim.by).not.toBe('other')
  expect(claim.at).toBeGreaterThanOrEqual(HOUR + 20 * MINUTE)
  expect(claim.at).toBeLessThanOrEqual(HOUR + 40 * MINUTE)
  expect(toasts.filter((text) => APPEARED.test(text))).toEqual([])

  // Checks come at most every 30 seconds
  await read()
  await clock.advance(10000)
  expect(toasts.filter((text) => APPEARED.test(text))).toEqual([])
  await clock.advance(20000)
  await read()
  await clock.advance(10000)
  expect(toasts.filter((text) => APPEARED.test(text)).length).toBe(1)
  expect(saved.wildAt).toEqual(claim)
})

test('a claim another session took over brings no wild mon here', async ($, on) => {
  const saved: Record<string, any> = { wildAt: { at: HOUR - MINUTE, by: 'other' } }
  const { clock, toasts, read } = await working($, on, saved)
  await read()
  saved.wildAt = { at: HOUR + 30 * MINUTE, by: 'other' }
  await clock.advance(30000)
  await read()
  await clock.advance(10000)
  expect(toasts.filter((text) => APPEARED.test(text))).toEqual([])
  expect(saved.wildAt).toEqual({ at: HOUR + 30 * MINUTE, by: 'other' })
})

test('with no encounter gate yet, the first one is set five minutes out', async ($, on) => {
  const saved: Record<string, any> = { wildCaught: 1 }
  const { clock, toasts, read } = await working($, on, saved)
  await read()
  expect(saved.wildAt).toEqual({ at: HOUR + 5 * MINUTE, by: expect.any(String) })
  await clock.advance(30000)
  await read()
  await clock.advance(10000)
  expect(toasts.filter((text) => APPEARED.test(text))).toEqual([])
})

test('before the first wild catch, the first encounter comes a minute into the work, so the first longer turn brings it', async ($, on) => {
  const saved: Record<string, any> = {}
  const { clock, toasts, read } = await working($, on, saved)
  await read()
  expect(saved.wildAt).toEqual({ at: HOUR + MINUTE, by: expect.any(String) })
  for (let k = 0; k < 4 && !toasts.some((text) => APPEARED.test(text)); k++) {
    await clock.advance(30000)
    await read()
    await clock.advance(10000)
  }
  expect(toasts.filter((text) => APPEARED.test(text))).toHaveLength(1)
})

test('a subagent\'s tool calls don\'t check the encounter gate', async ($, on) => {
  const saved: Record<string, any> = { wildAt: { at: HOUR - MINUTE, by: 'other' } }
  const { read } = await working($, on, saved)
  await read('sub1')
  expect(saved.wildAt).toEqual({ at: HOUR - MINUTE, by: 'other' })
})

test('a mon faints after three hours of open time at empty meters, and closed time and a session\'s first ten minutes don\'t count', { timeoutMs: 60000 }, async ($, on) => {
  const toasts = toastsOf(on)
  // A minute short of three hours at empty meters, then four hours with Claude Code closed
  const saved: Record<string, any> = { stats: { abra: { food: EMPTY, happiness: EMPTY, starving: { ms: 3 * HOUR - MINUTE, at: 0 } } }, seenAt: 0 }
  const { clock } = await startedWith($, on, saved, 4 * HOUR)
  await advanceMinutes(clock, 9)
  expect(await run($, '')).not.toContain('fainted')
  expect(saved.stats.abra.starving.ms).toBe(3 * HOUR - MINUTE)
  await advanceMinutes(clock, 3)
  expect(await run($, '')).toMatch(/^Showing default Abra Lv\. 5, fainted, /)
  expect(toasts).toContain('Abra fainted! /pokemon revive takes it to a Pokémon Center.')
  // It faints a minute past the grace, so the runaway clock has counted the rest
  expect(saved.stats.abra.fainted).toEqual({ ms: expect.any(Number), at: expect.any(Number) })
  expect(saved.stats.abra.fainted.ms).toBeLessThanOrEqual(2 * MINUTE)
  expect(saved.stats.abra.starving).toBeUndefined()
})

test('in Cozy mode a mon at empty meters never faints', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { mode: 'cozy', stats: { abra: { food: EMPTY, happiness: EMPTY, starving: { ms: 3 * HOUR - MINUTE, at: 0 } } }, seenAt: 0 }
  const { clock } = await startedWith($, on, saved, 4 * HOUR)
  await advanceMinutes(clock, 15)
  expect(await run($, '')).not.toContain('fainted')
  expect(saved.stats.abra.fainted).toBeUndefined()
})

test('feeding a mon at empty meters resets its faint clock', async ($, on) => {
  const saved: Record<string, any> = { stats: { abra: { food: EMPTY, happiness: EMPTY, starving: { ms: 2 * HOUR, at: 0 } } } }
  const { clock } = await startedWith($, on, saved, 0)
  await run($, 'feed')
  await clock.advance(150 * 40 + 2000)
  expect(saved.stats.abra.starving).toEqual({ ms: 2 * HOUR, at: expect.any(Number) })
  await clock.advance(10 * 1000)
  expect(saved.stats.abra.starving).toBeUndefined()
  expect(await run($, '')).toContain('food 20%, happiness 5%')
})

test('a fainted mon lies still in its fainted colors, earns no XP, and pet, feed, attack, sleep, evolve, catch, and wild wait for a revive', async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = { debug: true, stats: { abra: { xp: 900, food: EMPTY, happiness: EMPTY, fainted: { ms: 0, at: 0 } } } }
  const { clock, blits } = await startedWith($, on, saved, 0)
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  await clock.advance(100)
  for (const args of ['pet', 'feed', 'attack', 'attack confusion', 'sleep', 'evolve', 'catch', 'wild pidgey']) expect(await run($, args)).toBe(FAINTED)
  expect(await run($, 'attack list')).toMatch(/^Abra knows /)
  expect(await run($, 'stats')).toContain('\n  Status      ' + FAINTED + '\n')
  await $.turn.complete(ANSWERED)
  expect(saved.stats.abra.xp).toBe(900)
  const cells = await shown(ui, blits)
  const fainted = faintedPalette(SPRITES.abra.variants.default.palette).map((hex) => parseInt(hex.slice(1), 16))
  expect(fainted.some((c) => paints(cells, c))).toBe(true)
  // It holds still while dizzy stars circle over it, so only the stars move
  const sent = blits.length
  await clock.advance(5000)
  const later = blits.slice(sent)
  expect(later.some((frame) => paints(frame, DIZZY_COLORS.y))).toBe(true)
  expect(later.some((frame) => frame !== cells)).toBe(true)
  expect(later.every((frame) => cellsIn(frame, fainted) === cellsIn(cells, fainted))).toBe(true)
})

test('a fainted mon keeps every row of its sprite, and the band grows to fit the stars over its head', async ($, on) => {
  const rows = SPRITES.snorlax.variants.default.idle[0].rows
  const fainted = faintedRows(rows, SPRITES.snorlax.variants.default.palette, keptEyesOf('snorlax', 'default', 'idle', 0).boxes)
  const opaque = (frame: string[]) => frame.map((row) => /[^.]/.test(row))
  expect(opaque(fainted)).toEqual(opaque(rows))
  expect(fainted).not.toEqual(rows)
  const saved: Record<string, any> = { sessions: anotherSession(), mon: 'snorlax' }
  const { clock } = await startedWith($, on, saved, 0)
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  await clock.advance(100)
  const standing = (await ui.find({ key: 'pokemon' })).props.rows
  saved.stats = { snorlax: { food: EMPTY, happiness: EMPTY, fainted: { ms: 0, at: 0 } } }
  await clock.advance(2000)
  expect((await ui.find({ key: 'pokemon' })).props.rows).toBeGreaterThan(standing)
})

test('a wild mon flees when the shown mon faints, here or in another session', async ($, on) => {
  const saved: Record<string, any> = { sessions: anotherSession() }
  const { clock, toasts } = await inBattle($, on, saved)
  saved.stats = { abra: { food: EMPTY, happiness: EMPTY, fainted: { ms: 0, at: 0 } } }
  await clock.advance(3000)
  // Toasts close together come out as one a moment later
  await clock.advance(1600)
  expect(toasts).toContain('Abra fainted! /pokemon revive takes it to a Pokémon Center.')
  expect(toasts).toContain('Wild Pidgey fled!')
})

test('a heal started in another session during this one\'s gap keeps its five minutes', { timeoutMs: 60000 }, async ($, on) => {
  // This session last beat three hours ago, and another one has been open since, took Abra
  // to the Pokémon Center two minutes ago, and marked the store seen moments ago
  const healing = { from: 3 * HOUR - 2 * MINUTE, until: 3 * HOUR + 3 * MINUTE }
  const saved: Record<string, any> = { stats: { abra: { food: EMPTY, happiness: EMPTY, fainted: { ms: 0, at: 0 }, healing } }, seenAt: 3 * HOUR - 5000 }
  await startedWith($, on, saved, 3 * HOUR)
  expect(saved.stats.abra.healing).toEqual(healing)
  expect(await run($, 'revive')).toBe('Abra is resting at the Pokémon Center. It\'s back in 3 min.')
})

test('time off only moves a heal on by the part of the gap it ran through', async ($, on) => {
  // Claude Code was closed for four hours, and the heal was set an hour before it closed
  const healing = { from: HOUR, until: HOUR + 5 * MINUTE }
  const saved: Record<string, any> = { stats: { abra: { food: EMPTY, happiness: EMPTY, fainted: { ms: 0, at: 0 }, healing } }, seenAt: HOUR + MINUTE }
  await startedWith($, on, saved, 5 * HOUR + MINUTE)
  const off = 4 * HOUR - 10 * 1000
  expect(saved.stats.abra.healing).toEqual({ from: HOUR + off, until: HOUR + 5 * MINUTE + off })
  expect(await run($, 'revive')).toBe('Abra is resting at the Pokémon Center. It\'s back in 4 min.')
})

test('/pokemon revive heals a fainted mon in a minute in Pallet Town, standing it up at half food and some happiness', { timeoutMs: 60000 }, async ($, on) => {
  const toasts = toastsOf(on)
  const saved: Record<string, any> = { stats: { abra: { food: EMPTY, happiness: EMPTY, fainted: { ms: 0, at: 0 } }, pikachu: { xp: 1000, parked: true } } }
  const { clock } = await startedWith($, on, saved, 0)
  const resting = 'Abra is resting at the Pokémon Center. It\'s back in 1 min.'
  expect(await run($, 'revive pikachu')).toBe('Pikachu hasn\'t fainted.')
  expect(await run($, 'revive')).toBe('You take Abra to a Pokémon Center. It\'ll be back on its feet in 1 minute.')
  expect(saved.stats.abra.healing).toEqual({ from: 0, until: MINUTE })
  expect(await run($, 'revive')).toBe(resting)
  expect(await run($, 'feed')).toBe(resting)
  expect(await run($, 'pikachu')).toBe(resting + ' Wait for it before switching.')
  expect(await run($, 'new mudkip')).toBe(resting + ' Wait for it before switching.')
  expect(await run($, 'abra')).toBe('Now showing default Abra.')
  expect(await run($, '')).toContain('Abra Lv. 5, healing, ')
  await clock.advance(MINUTE + 1000)
  expect(toasts).toContain('Abra is healed and back on its feet!')
  expect(await run($, '')).toContain('food 50%, happiness 30%')
  expect(saved.stats.abra.fainted).toBeUndefined()
  expect(saved.stats.abra.healing).toBeUndefined()
  expect(await run($, 'revive')).toBe('Abra hasn\'t fainted.')
  expect(await run($, 'pikachu')).toBe('Now showing default Pikachu.')
})

test('a revive takes the mon into its ball, shows Nurse Joy at her counter while the machine flashes, and ends with her bow', () => {
  const heal = { startTick: 0, endTick: 2000 }
  const where = { ground: 23, right: 39 }
  const phases = Array.from({ length: heal.endTick + 10 }, (_, t) => centerPhase(heal, t)?.phase ?? null)
  expect([...new Set(phases)]).toEqual(['recall', 'heal', 'bow', null])
  // It turns red, then goes in with a flash before the counter shows
  const recall = phases.lastIndexOf('recall')
  expect(recallTint(heal, 1)).toBeGreaterThan(0)
  expect(recallTint(heal, recall)).toBe(1)
  expect(recallFlash(heal, recall)).not.toBeNull()
  expect(centerStamps(heal, recall, where)).toEqual([])
  // At the counter, everything stands on the ground inside the strip, and the ball lights up with the chimes
  const shown = phases.indexOf('heal') + 40
  const stamps = centerStamps(heal, shown, where)
  expect(atCenter(heal, shown)).toBe(true)
  expect(Math.max(...stamps.map((s) => s.y + s.rows.length - 1))).toBe(where.ground)
  expect(Math.max(...stamps.map((s) => s.x + s.rows[0].length - 1))).toBe(where.right)
  expect(Math.min(...stamps.map((s) => s.x))).toBe(where.right - centerSpan() + 1)
  const ball = (t: number) => centerStamps(heal, t, where)[0].colors.R
  expect(new Set(Array.from({ length: 64 }, (_, k) => ball(shown + k))).size).toBe(2)
  // She bows with her eyes closed, a pixel lower
  const joy = (t: number) => centerStamps(heal, t, where)[1]
  const bowing = joy(phases.indexOf('bow') + 12)
  expect(bowing.rows[0]).toMatch(/^\.+$/)
  expect(bowing.rows).not.toEqual(joy(shown).rows)
  expect(centerStamps(heal, heal.endTick, where)).toEqual([])
})

test('Nurse Joy comes to heal a fainted mon and is gone once it\'s back on its feet', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { wander: false, stats: { abra: { food: EMPTY, happiness: EMPTY, fainted: { ms: 0, at: 0 } } } }
  const { clock, blits } = await startedWith($, on, saved, 0)
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  await clock.advance(100)
  expect(paints(await shown(ui, blits), JOY_COLORS.P)).toBe(false)
  await run($, 'revive')
  await clock.advance(5000)
  expect(paints(await shown(ui, blits), JOY_COLORS.P)).toBe(true)
  await clock.advance(5 * MINUTE)
  expect(paints(await shown(ui, blits), JOY_COLORS.P)).toBe(false)
})

test('a big mon goes to the Pokémon Center whole, with the band tall enough for the counter, and comes back out', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { mon: 'snorlax', stats: { snorlax: { food: EMPTY, happiness: EMPTY, fainted: { ms: 0, at: 0 } } } }
  const { clock, blits } = await startedWith($, on, saved, 0)
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  await clock.advance(100)
  // Its colors but black, which Joy's eyes and the ball share
  const own = SPRITES.snorlax.variants.default.palette.map((hex) => parseInt(hex.slice(1), 16)).filter((c) => c !== 0)
  const before = (await ui.find({ key: 'pokemon' })).props.rows
  await run($, 'revive')
  await clock.advance(5000)
  const cells = await shown(ui, blits)
  expect(paints(cells, JOY_COLORS.P)).toBe(true)
  expect(own.some((c) => paints(cells, c))).toBe(false)
  expect((await ui.find({ key: 'pokemon' })).props.rows).toBeGreaterThanOrEqual(Math.min(before, CENTER_ROWS))
  await clock.advance(5 * MINUTE)
  const back = await shown(ui, blits)
  expect(own.some((c) => paints(back, c))).toBe(true)
  // Back on its feet, it no longer needs room for the stars
  expect((await ui.find({ key: 'pokemon' })).props.rows).toBeLessThan(before)
})

test('/pokemon needs off stops the faint clock, and turning it back on doesn\'t revive a fainted mon', { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = {
    needs: false,
    stats: { abra: { food: EMPTY, happiness: EMPTY, starving: { ms: 3 * HOUR - MINUTE, at: HOUR } }, pidgey: { fainted: { ms: 0, at: 0 }, parked: true } },
  }
  const { clock } = await startedWith($, on, saved, HOUR)
  await advanceMinutes(clock, 12)
  expect(await run($, '')).not.toContain('fainted')
  expect(saved.stats.abra.starving.ms).toBe(3 * HOUR - MINUTE)
  await run($, 'pidgey')
  expect(await run($, 'needs')).toBe('Needs are on. Keep Pidgey fed and happy. It\'s still fainted, so /pokemon revive takes it to a Pokémon Center.')
  expect(await run($, '')).toContain('Pidgey Lv. 5, fainted, ')
})

test('a mon left fainted for a day of open time runs away, and the band shows the next mon in the box', { timeoutMs: 60000 }, async ($, on) => {
  const toasts = toastsOf(on)
  const abra = { xp: 35 ** 3, nickname: 'Spoon', food: EMPTY, happiness: EMPTY, fainted: { ms: 24 * HOUR - MINUTE, at: 0 } }
  const saved: Record<string, any> = { stats: { abra, pikachu: { xp: 10 ** 3, parked: true } }, seenAt: 0 }
  const { clock } = await startedWith($, on, saved, 4 * HOUR)
  await advanceMinutes(clock, 12)
  expect(toasts).toContain('Spoon ran away! It may turn up in the wild. Pikachu takes its place.')
  expect(saved.mon).toBe('pikachu')
  expect(saved.stats.abra).toEqual({
    xp: 35 ** 3, nickname: 'Spoon', food: expect.any(Object), happiness: expect.any(Object), ball: 'Poké Ball', ballKept: true, friendship: 0, ranAway: { at: expect.any(Number), variant: 'default' }, parked: true,
  })
  expect(await run($, 'abra')).toBe('Spoon ran away. It may turn up in the wild.')
  expect(await run($, 'box')).toBe('2 mons in your box:\nSpoon (Abra), Lv. 35 (ran away)\nPikachu, Lv. 10 ●●●●○ ♥♥♥♥♡ (active)')
})

test('with no other mon in the box, the band says the mon ran away', async ($, on) => {
  await startedWith($, on, { stats: { abra: { xp: 35 ** 3, ranAway: { at: 0, variant: 'default' } } } }, 0)
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect(await ui.find({ key: 'pokemon' })).toBeUndefined()
  expect(await ui.find({ type: 'Text', text: 'Abra ran away. It may turn up in the wild.' })).toBeDefined()
  expect(await run($, 'feed')).toBe('Abra ran away. It may turn up in the wild. /pokemon <mon> picks another.')
})

test('a mon that ran away in another session leaves this band too', async ($, on) => {
  const saved: Record<string, any> = { sessions: anotherSession(), stats: { abra: { xp: 900 }, pikachu: { xp: 1000, parked: true } } }
  const { clock } = await startedWith($, on, saved, 0)
  saved.stats = { ...saved.stats, abra: { xp: 900, ranAway: { at: 0, variant: 'default' }, parked: true } }
  await clock.advance(2000)
  expect(await run($, '')).toMatch(/^Showing default Pikachu /)
})

test('a mon that ran away is the first wild mon half an hour on, and catching it brings its record back', { timeoutMs: 120000 }, async ($, on) => {
  const abra = { xp: 35 ** 3, nickname: 'Spoon', parked: true, ranAway: { at: HOUR - 31 * MINUTE, variant: 'default' } }
  const saved: Record<string, any> = { mon: 'pikachu', wildAt: { at: HOUR - MINUTE, by: 'other' }, stats: { pikachu: { xp: 10 ** 3 }, abra } }
  const { clock, toasts, read } = await working($, on, saved)
  await read()
  await clock.advance(30000)
  await read()
  await clock.advance(10000)
  expect(toasts).toContain('A wild Abra (Lv. 35) appeared! It looks a lot like Spoon.')
  expect(saved.stats.abra.ranAway.met).toBe(true)
  const worn = 'Wild Abra is worn out! Throw a ball with /pokemon catch.'
  for (let k = 0; k < 12 && !toasts.includes(worn); k++) {
    await read()
    await clock.advance(9000)
  }
  expect(toasts).toContain(worn)
  // Even worn out, it breaks free half the time
  const back = 'Gotcha! Spoon came back to you.'
  for (let k = 0; k < 16 && !toasts.includes(back); k++) {
    await run($, 'catch')
    await clock.advance(5000)
  }
  expect(toasts).toContain(back)
  expect(saved.stats.abra).toEqual({ xp: 35 ** 3, nickname: 'Spoon', parked: true, food: { value: 50, at: expect.any(Number) }, happiness: { value: 30, at: expect.any(Number) } })
  expect(saved.dex.abra.caught).toEqual(expect.any(Number))
})

test('/pokemon nuzlocke makes a faint final: the mon is lost, marked † in the dex, and its species locked', async ($, on) => {
  const toasts = toastsOf(on)
  const abra = { xp: 35 ** 3, nickname: 'Spoon', food: EMPTY, happiness: EMPTY, fainted: { ms: 0, at: 0 } }
  const saved: Record<string, any> = { stats: { abra }, dex: { abra: { seen: 1, caught: 2 } } }
  const { clock } = await startedWith($, on, saved, 0)
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect(await run($, 'nuzlocke')).toBe('Nuzlocke would lose for good the mons fainted already: Spoon. /pokemon nuzlocke confirm turns it on.')
  expect(saved.nuzlocke).toBeUndefined()
  expect(await run($, 'nuzlocke confirm')).toBe(
    'Nuzlocke is on. A mon that faints is gone for good, with no revive and no coming back. Keep them fed and happy. Spoon has fainted already, so it\'s gone for good in a moment.',
  )
  expect(saved.nuzlocke).toBe(true)
  await clock.advance(11000)
  expect(toasts).toContain('Spoon fainted for good. Rest well.')
  expect(saved.stats.abra).toEqual({ dead: { at: expect.any(Number) } })
  expect(saved.graveyard).toEqual([{ mon: 'abra', level: 35, nickname: 'Spoon', at: expect.any(Number) }])
  expect(await ui.find({ type: 'Text', text: 'Abra fainted for good. Rest well.' })).toBeDefined()
  expect(await run($, 'abra')).toBe('Abra is gone. Catch a new one in the wild to raise it again.')
  expect(await run($, 'revive')).toBe('Abra fainted for good. Rest well. /pokemon <mon> picks another.')
  expect(await run($, 'dex')).toBe('Pokédex: seen 1, caught 1 of 151.\n#063 Abra ◓ †\nRest well: Spoon (Abra), Lv. 35, on Jan 1, 1970.\n🌟 Mon of the day: Nidoran♂, turning up more often today.')
  expect(await run($, 'release abra')).toBe('Abra isn\'t in your box.')
  expect(await run($, 'nuzlocke')).toBe('Nuzlocke is off. A mon that faints can be revived again. The ones you lost stay gone.')
  expect(await run($, 'abra')).toBe('Abra is gone. Catch a new one in the wild to raise it again.')
})

test('with nuzlocke on, a mon is lost where it would faint, and the band shows the next one', { timeoutMs: 60000 }, async ($, on) => {
  const toasts = toastsOf(on)
  const abra = { food: EMPTY, happiness: EMPTY, starving: { ms: 3 * HOUR - MINUTE, at: 0 } }
  const saved: Record<string, any> = { nuzlocke: true, stats: { abra, pikachu: { xp: 10 ** 3, parked: true } }, seenAt: 0 }
  const { clock } = await startedWith($, on, saved, 4 * HOUR)
  await advanceMinutes(clock, 12)
  expect(toasts).toContain('Abra fainted for good. Rest well. Pikachu takes its place.')
  expect(saved.stats.abra).toEqual({ dead: { at: expect.any(Number) } })
  expect(saved.mon).toBe('pikachu')
  expect(await run($, 'box')).toBe('1 mon in your box:\nPikachu, Lv. 10 ●●●●○ ♥♥♥♥♡ (active)\nOnly Pikachu so far. /pokemon <mon> picks another.')
})

test('a species lost in a nuzlocke comes back only by catching a new one, at the level it was met at', async ($, on) => {
  const saved: Record<string, any> = { nuzlocke: true, stats: { pidgey: { dead: { at: 0 } } }, graveyard: [{ mon: 'pidgey', level: 30, at: 0 }], dex: { pidgey: { seen: 0, caught: 0 } } }
  const { clock, toasts } = await inBattle($, on, saved)
  expect(await run($, 'pidgey')).toBe('Pidgey is gone. Catch a new one in the wild to raise it again.')
  expect(await run($, 'dex')).toBe('Pokédex: seen 1, caught 1 of 151.\n#016 Pidgey ◓ †\nRest well: Pidgey, Lv. 30, on Jan 1, 1970.\n🌟 Mon of the day: Nidoran♂, turning up more often today.')
  await wearOut($, clock, toasts)
  await run($, 'catch')
  await clock.advance(6000)
  expect(toasts).toContain('Gotcha! Pidgey was caught! It joined your box.')
  expect(saved.stats.pidgey).toEqual({ xp: metAt(toasts) ** 3, caught: true, met: expect.any(Number), joined: metAt(toasts), parked: true, ball: 'Poké Ball' })
  expect(await run($, 'dex')).toBe('Pokédex: seen 1, caught 1 of 151.\n#016 Pidgey ◓\nRest well: Pidgey, Lv. 30, on Jan 1, 1970.\n🌟 Mon of the day: Nidoran♂, turning up more often today.')
  expect(await run($, 'pidgey')).toBe('Now showing default Pidgey.')
})

test('/pokemon pane moves the scene from the band into a pane fitted to the mon', async ($, on) => {
  const saved: Record<string, unknown> = { mon: 'abra', pane: false }
  const { opened } = paneEngine(on)
  await startedWith($, on, saved, 0)
  const answer = await $.command.run({ command: 'pokemon', args: 'pane' })
  expect(answer.text).toContain('pane')
  expect(opened).toHaveLength(1)
  expect(opened[0].id).toBe('pokemon')
  // Abra's sprite, its five meter icons and their gap, and the bubble on its left
  expect(opened[0].columns).toBe(SPRITES.abra.width + 5 + 1 + BUBBLE_SPAN)
  expect(saved.pane).toBe(true)
  const pane = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect(await pane.find({ key: 'pokemon' })).toBeDefined()
  const band = await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect(await band.find({ key: 'pokemon' })).toBeUndefined()
})

test('/pokemon pane again brings the scene back to the band', async ($, on) => {
  const saved: Record<string, unknown> = { mon: 'abra', pane: false }
  const { closed } = paneEngine(on)
  await startedWith($, on, saved, 0)
  await $.command.run({ command: 'pokemon', args: 'pane' })
  const pane = await $.ui.mount({ ...PANE, surface: 'terminal' })
  const answer = await $.command.run({ command: 'pokemon', args: 'pane' })
  expect(answer.text).toContain('back above the prompt')
  expect(closed.map((e) => e.id)).toEqual(['pokemon'])
  expect(saved.pane).toBe(false)
  await pane.unmount()
  const band = await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect(await band.find({ key: 'pokemon' })).toBeDefined()
})

test('a session that left the scene in the pane opens it again on start, at its set width', async ($, on) => {
  const { opened } = paneEngine(on)
  await startedWith($, on, { mon: 'abra', pane: true, paneWidth: 90 }, 0)
  expect(opened.map((e) => [e.id, e.columns])).toEqual([['pokemon', 90]])
})

test('a session with no pane setting yet opens the pane on start', async ($, on) => {
  const { opened } = paneEngine(on)
  await startedWith($, on, { mon: 'abra' }, 0)
  expect(opened.map((e) => e.id)).toEqual(['pokemon'])
})
