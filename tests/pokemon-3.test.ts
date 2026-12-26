import { expect, mock, test } from './kit.ts'
import { DOT_EYED, keptEyesOf, pupilsOf } from '../hooks/eyes.js'
import { SPRITES } from '../hooks/frames.js'
import { zoomedPixel } from '../hooks/zoom.js'
import {
  BAND, THEIRS, MARGIN, STRIP, PANEL, RASTER, paints, PIXEL_PX, svgOf, rightEdge, started, SPINNER, meanColumn, BUBBLE_OUTLINE, Z_COLOR, BERRY_BODIES, startedWith, shown, imageColors, SMALL, startedSmall, pixelCount, DENY_IMAGES, rowsPainted, smallBattleRows, tallFoeShown, SHELL_ICON, PENCIL_ICON, DISC_ICON, DOTS, ALERT, BALL_TOP, BALL_BOTTOM, PARTY_LABEL, slowTools, groundColors, SWEAT, bashTools, spawnOf, runningAgents, PIKACHU, CHARMANDER, PARTY_BOX, FULL, columnsPainting, CONFUSION, serveMons, memoryStore, startSession, working, run, anotherSession,
} from './helpers.ts'

// The "?" Claude's questions raise, as art.js paints it
const QUESTION = 0x5aa0ff

test('a terminal whose graphics are not ready yet gets the small band back as an Image', async ($, on) => {
  let ready = false
  const answers: boolean[] = []
  const clock = await startedSmall($, on, (e) => {
    if (e.cells) return {}
    answers.push(ready)
    return ready ? {} : { deny: 'the Image draws its alt here: kitty graphics not asked yet' }
  })
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  await clock.advance(200)
  expect((await ui.find({ key: 'pokemon' })).type).toBe('Raster')

  ready = true
  await clock.advance(3000)
  const image = await ui.find({ key: 'pokemon' })
  expect(image.type).toBe('Image')
  expect(image.props.columns).toBe(SMALL)
  const from = answers.length
  await clock.advance(2000)
  expect(answers.length).toBeGreaterThan(from)
  expect(answers.slice(from).every(Boolean)).toBe(true)

  // Once it has drawn Images, a deny is brief, so the Image comes back after the first wait
  // The deny comes with the next changed frame, well inside the 2 s wait
  ready = false
  await clock.advance(1000)
  expect((await ui.find({ key: 'pokemon' })).type).toBe('Raster')
  ready = true
  await clock.advance(3000)
  expect((await ui.find({ key: 'pokemon' })).type).toBe('Image')
})

test('only kitty, Ghostty, and iTerm2 builds whose Image swaps work draw the small band as an Image, and the rest draw half blocks no shorter than Diglett', async ($, on) => {
  const clock = mock.clock(on)
  const blits: any[] = []
  let env: Record<string, string> = {}
  on('ui.render', () => THEIRS)
  on('ui.blit', ($, e) => {
    if (e.key === 'pokemon') blits.push(e)
    return { value: {} }
  })
  on('session.start', () => ({ cwd: '/work' }))
  on('session.surfaces', () => ({ value: ['terminal'] }))
  on('env.get', ($, e) => ({ value: env[e.name] }))
  on('command.register', () => ({ value: undefined }))
  on('store.get', ($, e) => ({ value: e.key === 'size' ? 'small' : undefined }))
  on('store.set', () => ({ value: undefined }))
  on('store.keys', () => ({ value: [] }))
  on('store.delete', () => ({ value: undefined }))
  const iterm = (version?: string) => (version ? { TERM_PROGRAM: 'iTerm.app', TERM_PROGRAM_VERSION: version } : { TERM_PROGRAM: 'iTerm.app' })
  const cases: [Record<string, string>, boolean][] = [
    [iterm('3.7.3'), false],
    [iterm('3.7.20260901-nightly'), false],
    [iterm(), false],
    [iterm('3.7.20261008-nightly'), true],
    [iterm('3.8.0'), true],
    [{ TERM_PROGRAM: 'ghostty', TERM_PROGRAM_VERSION: '1.2.0' }, true],
    [{ TERM: 'xterm-kitty' }, true],
    [{ KITTY_WINDOW_ID: '1' }, true],
    [{ TERM_PROGRAM: 'vscode', TERM_PROGRAM_VERSION: '1.105.0' }, false],
    [{ TERM_PROGRAM: 'Apple_Terminal', TERM_PROGRAM_VERSION: '466' }, false],
    [{ TERM_PROGRAM: 'WezTerm' }, false],
    [{ TERM_PROGRAM: 'tmux' }, false],
    // Obsidian's terminal, xterm.js like VS Code's, sets no TERM_PROGRAM of its own
    [{ TERM: 'xterm-256color' }, false],
  ]
  for (const [terminal, image] of cases) {
    env = terminal
    const where = JSON.stringify(terminal)
    await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
    blits.length = 0
    const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
    await clock.advance(1000)
    const band = await ui.find({ key: 'pokemon' })
    expect({ where, type: band.type }).toEqual({ where, type: image ? 'Image' : 'Raster' })
    expect({ where, swaps: blits.length > 0 && blits.every((e) => (image ? e.source : e.cells)) }).toEqual({ where, swaps: true })
    // Abra's 11 rows halve to 6 in an Image, and stop at a full-size Diglett's 7 in half blocks
    expect({ where, rows: band.props.rows }).toEqual({ where, rows: image ? 6 : 7 })
    await ui.unmount()
  }
})

test('/pokemon images on and off override the terminal list, are saved, and auto goes back to it', async ($, on) => {
  const saved: Record<string, any> = { size: 'small' }
  const { clock } = await startedWith($, on, saved, 0, { TERM: 'xterm-256color' })
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  const drawn = async () => {
    await clock.advance(100)
    return [(await ui.find({ key: 'pokemon' })).type, (await ui.find({ key: 'hearts' }))?.type ?? 'Text']
  }
  expect(await drawn()).toEqual(['Raster', 'Text'])
  const run = async (args: string) => (await $.command.run({ command: 'pokemon', args })).text
  expect(await run('images')).toBe('Images are auto, so the band draws half blocks. Modes: auto, on, off.')

  expect(await run('images on')).toBe('Images are on, so the band draws images.')
  expect(saved.images).toBe('on')
  expect(await drawn()).toEqual(['Image', 'Image'])

  expect(await run('images auto')).toBe('Images are auto, so the band draws half blocks.')
  expect(await drawn()).toEqual(['Raster', 'Text'])
  expect(await run('images sixel')).toBe('Unknown mode "sixel". Try one of: auto, on, off.')
})

test('/pokemon images off draws half blocks and text hearts even where the terminal draws Images', async ($, on) => {
  const { clock } = await startedWith($, on, { size: 'small', images: 'off' }, 0)
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  await clock.advance(100)
  expect((await ui.find({ key: 'pokemon' })).type).toBe('Raster')
  expect(await ui.find({ type: 'Image' })).toBeUndefined()
  expect(await ui.find({ type: 'Text', text: '♥♥♥♥♡' })).toBeDefined()
})

test('a half block small band shrinks no shorter than a full-size Diglett', async ($, on) => {
  const { clock } = await startedWith($, on, { size: 'small' }, 0, { TERM_PROGRAM: 'Apple_Terminal' })
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  // Diglett stays at its full 7 rows, Bulbasaur's 10 stop at 7, and Gyarados's 17 halve to 9
  for (const [mon, rows] of [['diglett', 7], ['bulbasaur', 7], ['gyarados', 9]] as const) {
    await $.command.run({ command: 'pokemon', args: mon })
    await clock.advance(100)
    const band = await ui.find({ key: 'pokemon' })
    expect({ mon, type: band.type, rows: band.props.rows }).toEqual({ mon, type: 'Raster', rows })
  }
  const result = await $.command.run({ command: 'pokemon', args: 'size small' })
  expect(result.text).toBe('The band is small.')
})

test('a half block small band draws a smaller thought bubble around small icon art', async ($, on) => {
  const { clock } = await startedWith($, on, { mon: 'gyarados', size: 'small' }, 0, {}, (e) => (e.source ? DENY_IMAGES : {}))
  await $.ui.mount({ ...SPINNER, surface: 'terminal' })
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal', props: { ...BAND.props, isWorking: true } })
  await clock.advance(200)
  const raster = (await ui.find({ key: 'pokemon' })).props
  // The small 7 by 7 outline is 20 pixels, and the tail one more
  expect(pixelCount(raster.cells, BUBBLE_OUTLINE)).toBe(21)
  expect(paints(raster.cells, DOTS)).toBe(true)
})

test('a half block small band draws whole Zs and a small whole berry instead of specks', async ($, on) => {
  const { clock, blits } = await startedWith($, on, { mon: 'gyarados', size: 'small', wander: false }, 0, {}, (e) => (e.source ? DENY_IMAGES : {}))
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  await $.command.run({ command: 'pokemon', args: 'feed' })
  await clock.advance(1000)
  const falling = await shown(ui, blits)
  // The small berry's body is two pixels either side of its highlight
  expect(BERRY_BODIES.filter((c) => pixelCount(falling, c) === 2)).toHaveLength(1)

  await clock.advance(60 * 1000)
  await $.command.run({ command: 'pokemon', args: 'sleep' })
  await clock.advance(2000)
  // Each small Z is seven pixels, and two or three are in the air at once
  const zs = pixelCount(await shown(ui, blits), Z_COLOR)
  expect(zs).toBeGreaterThan(0)
  expect(zs).toBeLessThanOrEqual(3 * 7)
})

test('a shrunk mon with dot eyes keeps a pixel of every eye, facing you or walking, line eyes included', () => {
  const cases = [['pikachu', 'idle', 2], ['pidgey', 'idle', 2], ['wartortle', 'idle', 2], ['gyarados', 'idle', 2], ['snorlax', 'idle', 2], ['snorlax', 'walk', 1], ['abra', 'walk', 1]] as const
  for (const [mon, view, eyes] of cases) {
    const sprite = SPRITES[mon]
    const { palette } = sprite.variants.default
    const rows = sprite.variants.default[view][0].rows
    const colorOf = (x: number, y: number) => ((rows[y]?.[x] ?? '.') === '.' ? null : parseInt(palette[rows[y].charCodeAt(x) - 97].slice(1), 16))
    const pupils = pupilsOf(rows, palette, keptEyesOf(mon, 'default', view, 0))
    expect(pupils.length).toBe(eyes)
    const scale = 16 / sprite.height
    // Wherever the blocks fall as the mon walks, each eye's own zoomed pixel shows its pupil
    for (let dx = 0; dx < 3; dx++) {
      const columns = sprite.width + dx
      const pixelAt = (x: number, y: number) => (x < dx || x >= columns ? null : colorOf(x - dx, y))
      const shifted = pupils.map(([x, y]) => [x + dx, y, colorOf(x, y)] as const)
      const at = zoomedPixel(pixelAt, { columns, pixels: sprite.height, scale, pupils: shifted })
      // The zoomed pixel whose block holds full-size pixel v, cut as the zoom cuts them
      const cellOf = (v: number, size: number) => {
        const count = Math.round(size * scale)
        let t = 0
        while (t + 1 < count && Math.ceil(((t + 1) * size) / count) <= v) t++
        return t
      }
      for (const [x, y, color] of shifted) expect(at(cellOf(x, columns), cellOf(y, sprite.height))).toBe(color)
    }
  }
})

test('a shrunk mon with eyes bigger than a dot keeps the eyes the votes give it', () => {
  for (const mon of ['pikachu', 'bulbasaur', 'pidgey', 'snorlax', 'abra']) expect(DOT_EYED.has(mon)).toBe(true)
  for (const mon of ['jigglypuff', 'machoke', 'charizard', 'gengar']) {
    expect(DOT_EYED.has(mon)).toBe(false)
    const { palette } = SPRITES[mon].variants.default
    for (const view of ['idle', 'walk'] as const) {
      expect(pupilsOf(SPRITES[mon].variants.default[view][0].rows, palette, keptEyesOf(mon, 'default', view, 0))).toEqual([])
    }
  }
})

test("a shrunk Bulbasaur's eyes both show its dark pupil, not one glint and one gray", () => {
  const sprite = SPRITES.bulbasaur
  const { palette, idle } = sprite.variants.default
  const pupils = pupilsOf(idle[0].rows, palette, keptEyesOf('bulbasaur', 'default', 'idle', 0))
  expect(pupils.map(([x, y]) => idle[0].rows[y][x])).toEqual(['i', 'i'])
  // At the half block scale, wherever the blocks fall, each eye is one pupil pixel and
  // none of its glint or red is left beside it
  const colorOf = (l: string) => parseInt(palette[l.charCodeAt(0) - 97].slice(1), 16)
  const rows = idle[0].rows
  const scale = 0.7
  for (let dx = 0; dx < 4; dx++) {
    const columns = sprite.width + dx
    const pixelAt = (x: number, y: number) => {
      const l = x < dx || x >= columns ? '.' : (rows[y]?.[x - dx] ?? '.')
      return l === '.' ? null : colorOf(l)
    }
    const shifted = pupils.map(([x, y, box, skin, inked]) => [x + dx, y, colorOf('i'), [box[0] + dx, box[1], box[2], box[3], colorOf(skin), [...inked].map(colorOf)]])
    const at = zoomedPixel(pixelAt, { columns, pixels: sprite.height, scale, pupils: shifted })
    const shown = { i: 0, other: 0 }
    for (let ty = 0; ty < Math.round(sprite.height * scale); ty++) {
      for (let tx = 0; tx < Math.round(columns * scale); tx++) {
        const c = at(tx, ty)
        if (c === colorOf('i')) shown.i++
        else if (['h', 'j', 'k'].some((l) => colorOf(l) === c)) shown.other++
      }
    }
    expect(shown).toEqual({ i: 2, other: 0 })
  }
})

test('a small band keeps animating through an attack, a pet, and a feed', async ($, on) => {
  const { clock, sent } = await startedWith($, on, { size: 'small', wander: false }, 0)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  // The Image swaps over two seconds, and the colors they paint
  const swapsOver = async () => {
    const from = sent.length
    await clock.advance(2000)
    const swaps = sent.slice(from)
    expect(swaps.every((e) => e.source && e.key === 'pokemon')).toBe(true)
    return { pngs: new Set<string>(swaps.map((e) => e.source.png)), colors: new Set(swaps.flatMap((e) => [...imageColors(e.source.png)])) }
  }
  await clock.advance(5000)
  const idle = await swapsOver()

  await $.command.run({ command: 'pokemon', args: 'attack' })
  const attack = await swapsOver()
  expect([...attack.pngs].filter((png) => !idle.pngs.has(png)).length).toBeGreaterThan(3)

  await clock.advance(5000)
  await $.command.run({ command: 'pokemon', args: 'pet' })
  const pet = await swapsOver()
  expect(idle.colors.has(0xff4f8b)).toBe(false)
  expect(pet.colors.has(0xff4f8b)).toBe(true)

  await clock.advance(5000)
  await $.command.run({ command: 'pokemon', args: 'feed' })
  const feed = await swapsOver()
  expect(BERRY_BODIES.some((color) => idle.colors.has(color))).toBe(false)
  expect(BERRY_BODIES.some((color) => feed.colors.has(color))).toBe(true)
})

test('a short pane that shrinks a small band further lays it out no wider than large', async ($, on) => {
  await startedWith($, on, {}, 0)
  const columns: Record<string, number> = {}
  for (const size of ['large', 'small']) {
    await $.command.run({ command: 'pokemon', args: 'size ' + size })
    // Abra's 11 rows would halve to 6, so a 5 row pane shrinks either size to the same scale
    const ui = await $.ui.mount({ ...BAND, surface: 'terminal', props: { ...BAND.props, maxRows: 5 } })
    const band = (await ui.find({ key: 'pokemon' })).props
    expect(band.rows).toBe(5)
    columns[size] = band.columns
    expect(await ui.find({ type: 'Text', text: '●●●●○' })).toBeDefined()
    await ui.unmount()
  }
  expect(columns.small).toBeLessThanOrEqual(columns.large)
})

test('a battle that fits a large band fits a small one in the same pane', async ($, on) => {
  const { clock } = await startedWith($, on, { mon: 'charizard', emoji: true, wander: false, debug: true }, 0)
  const run = async (args: string) => (await $.command.run({ command: 'pokemon', args })).text
  for (const size of ['large', 'small']) {
    await run('size ' + size)
    // The narrowest band a large Charizard battles a Gyarados in, with emoji meters
    const ui = await $.ui.mount({ ...BAND, surface: 'terminal', props: { ...BAND.props, bodyColumns: 82 } })
    expect({ size, reply: await run('wild gyarados') }).toEqual({ size, reply: 'A wild Gyarados is on its way.' })
    await clock.advance(10000)
    expect((await ui.find({ key: 'pokemon' })).props.columns).toBeLessThanOrEqual(82)
    await run('run')
    await clock.advance(10000)
    await ui.unmount()
  }
})

test('a half block small band draws a short foe as tall as its own small band, no shorter than a large Diglett', async ($, on) => {
  const { clock, blits, widths } = await startedWith($, on, { mon: 'snorlax', wander: false, debug: true }, 0, { TERM_PROGRAM: 'Apple_Terminal' })
  const run = async (args: string) => (await $.command.run({ command: 'pokemon', args })).text
  // Diglett's colors from its head to its mound, all but the black and gray Snorlax paints
  const DIGLETT = [0x403010, 0x987838, 0x704820, 0xc8c8c8, 0x707070, 0x680828, 0xd04068, 0xe87098, 0x982048, 0xa8a8a8]
  const tall: Record<string, number> = {}
  for (const size of ['large', 'small']) {
    await run('size ' + size)
    const ui = await $.ui.mount({ ...BAND, surface: 'terminal', props: { ...BAND.props, bodyColumns: 120 } })
    expect(await run('wild diglett')).toBe('A wild Diglett is on its way.')
    await clock.advance(10000)
    const columns = widths[widths.length - 1] ?? (await ui.find({ key: 'pokemon' })).props.columns
    tall[size] = rowsPainted(await shown(ui, blits), columns, DIGLETT)
    await run('run')
    await clock.advance(10000)
    await ui.unmount()
  }
  // At half scale beside Snorlax, a 12 px Diglett would paint 6 rows. A small Diglett on
  // show stays full size in half blocks, so as a foe it paints as many as at large too,
  // give or take a row the shrink rounds off.
  expect(tall.small).toBeGreaterThanOrEqual(tall.large - 1)
  expect(tall.large).toBe(12)
})

test('a small band draws a foe as tall as it would be on show, growing the band for a big one', async ($, on) => {
  const { alone, home, battle } = await smallBattleRows($, on, {}, ['snorlax', 'jigglypuff'])
  expect(home).toBeLessThan(alone)
  expect(battle).toBe(alone)
})

test('a half block small band draws a big foe as tall as it would be on show too', async ($, on) => {
  const { alone, home, battle } = await smallBattleRows($, on, { TERM_PROGRAM: 'Apple_Terminal' }, ['snorlax', 'jigglypuff'])
  expect(home).toBeLessThan(alone)
  // Give or take a row the half blocks round off
  expect(Math.abs(battle - alone)).toBeLessThanOrEqual(1)
})

for (const surface of ['terminal', 'desktop'] as const) {
  test(`a foe too tall for a short band on ${surface} shrinks to fit it, and the home mon keeps its size`, async ($, on) => {
    const { home, battle } = await tallFoeShown($, on, surface)
    expect(home.rows).toBe(9)
    expect(battle.rows).toBe(12)
    // Shrinking the whole scene to fit Snorlax would take its columns down with it
    expect(battle.columns).toBeGreaterThanOrEqual(home.columns)
  })
}

test('a saved small size draws the band small from the start, and a short pane still shrinks it', async ($, on) => {
  await startedWith($, on, { size: 'small' }, 0)
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect((await ui.find({ type: 'Image' })).props.columns).toBe(SMALL)
  await ui.unmount()

  // Abra's 11 rows would halve to 6, so a 5 row pane shrinks it further
  const short = await $.ui.mount({ ...BAND, surface: 'terminal', props: { ...BAND.props, maxRows: 5 } })
  expect((await short.find({ type: 'Image' })).props.rows).toBe(5)
})

test('a small band on desktop draws every full-size pixel into a half-size Svg', async ($, on) => {
  await startedWith($, on, { size: 'small' }, 0)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  const svg = await ui.find({ type: 'Svg' })
  // No panel on desktop: the margin and the strip, at half the columns, the meters beside
  expect(svg.props.width).toBe(((MARGIN + STRIP) / 2) * PIXEL_PX)
  expect(svg.props.height).toBe(6 * 2 * PIXEL_PX)
  expect(svgOf(svg)).toMatch(/viewBox="0 0 52 24"/)
  expect(await ui.find({ type: 'Text', text: '●●●●○' })).toBeDefined()
})

test('/pokemon list names every mon, and the hint and status stay short', async ($, on) => {
  mock.clock(on)
  let hint = ''
  on('command.register', ($, e) => {
    hint = e.argumentHint
    return { value: undefined }
  })
  on('session.start', () => ({ cwd: '/work' }))
  on('session.surfaces', () => ({ value: ['terminal'] }))
  on('env.get', () => ({ value: undefined }))
  on('store.get', () => ({ value: undefined }))
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
  expect(hint).toBe('[<mon>|default|shiny|choose|pet|feed|sleep|stats|nickname|buddy|center|revive|joy|dojo|evolve|stop|attack|moves|catch|run|gym|gyms|rematch|tower|box|dex|unown|radio|dig|reader|courier|research|map|photo|back|travel|johto|party|favorite|card|trade|release|list|new|bag|use|garden|kurt|forge|icecream|hatch|incubator|open|gift|redeem|friend|thanks|cheer|event|birthday|quests|truck|pick|journal|oak|diary|rumours|lab|room|call|guess|today|name|year|trainer|look|news|backup|restore|check|settings|update|help|showall|difficulty|foes|mode|capsule|specimen|wander|needs|autogarden|autocatch|autohatch|autoopen|autofeed|autopet|emoji|size|monsize|images|motion|pane|width|sync|autoevolve|stones|bugs|events|weather|language|toasts|focus|bicycle|nuzlocke|updates]')

  const list = await $.command.run({ command: 'pokemon', args: 'list' })
  expect(list.text).toMatch(/^\d+ mons: abra, /)
  expect(list.text).toContain('charmander')
  const status = await $.command.run({ command: 'pokemon', args: '' })
  expect(status.text).not.toContain('charmander')
})

test('the bubble shows the main loop\'s running tool while Claude works', async ($, on) => {
  const { clock, blits } = await started($, on)
  slowTools(on, clock)
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
  await $.ui.mount({ ...SPINNER, surface: 'terminal' })
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal', props: { ...BAND.props, isWorking: true } })

  const bash = $.tool.call({ tool: 'Bash', command: 'ls' })
  await clock.advance(100)
  const running = await shown(ui, blits)
  expect(paints(running, SHELL_ICON)).toBe(true)
  expect(paints(running, DOTS)).toBe(false)
  await clock.advance(2000)
  await bash
  await clock.advance(100)
  const done = await shown(ui, blits)
  expect(paints(done, SHELL_ICON)).toBe(false)
  expect(paints(done, DOTS)).toBe(true)

  // A subagent's call shows as its Poké Ball, not in the bubble
  const sub = $.tool.call({ tool: 'Bash', command: 'ls', agentId: 'sub1' })
  await clock.advance(100)
  expect(paints(await shown(ui, blits), SHELL_ICON)).toBe(false)
  await clock.advance(2000)
  await sub

  const edit = $.tool.call({ tool: 'Edit', file_path: '/work/a.ts', old_string: 'a', new_string: 'b' })
  await clock.advance(100)
  expect(paints(await shown(ui, blits), PENCIL_ICON)).toBe(true)
  await clock.advance(2000)
  await edit
})

test('a skill shows a TM disc in the bubble, from the main loop or a subagent', async ($, on) => {
  on('command.run', (_, e) => ({ text: 'ran /' + e.command }))
  on('command.list', () => ({
    value: [
      { name: 'commit', description: 'Commit the work', source: 'user' },
      { name: 'compact', description: 'Compact the context', source: 'builtin' },
    ],
  }))
  const { clock, blits } = await started($, on)
  slowTools(on, clock)
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
  await $.ui.mount({ ...SPINNER, surface: 'terminal' })
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal', props: { ...BAND.props, isWorking: true } })

  const skill = $.tool.call({ tool: 'Skill', skill: 'commit' })
  await clock.advance(100)
  const running = await shown(ui, blits)
  expect(paints(running, DISC_ICON)).toBe(true)
  expect(paints(running, SHELL_ICON)).toBe(false)
  await clock.advance(2000)
  await skill
  await clock.advance(100)
  expect(paints(await shown(ui, blits), DISC_ICON)).toBe(false)

  // A subagent's skill shows the disc too, over the Agent call's Poké Ball
  const agent = $.tool.call({ tool: 'Agent', prompt: 'commit it' })
  await clock.advance(100)
  expect(paints(await shown(ui, blits), DISC_ICON)).toBe(false)
  const sub = $.tool.call({ tool: 'Skill', skill: 'commit', agentId: 'sub1' })
  await clock.advance(100)
  expect(paints(await shown(ui, blits), DISC_ICON)).toBe(true)
  await clock.advance(2000)
  await sub
  await agent
  await clock.advance(100)
  expect(paints(await shown(ui, blits), DISC_ICON)).toBe(false)

  // A skill typed as /name runs as a command with no Skill call, and shows the disc
  // for three seconds even while Claude isn't working. A built-in command doesn't.
  await ui.unmount()
  const idle = await $.ui.mount({ ...BAND, surface: 'terminal' })
  await $.command.run({ command: 'commit', args: '' })
  await clock.advance(100)
  expect(paints(await shown(idle, blits), DISC_ICON)).toBe(true)
  await clock.advance(2500)
  expect(paints(await shown(idle, blits), DISC_ICON)).toBe(true)
  await clock.advance(600)
  expect(paints(await shown(idle, blits), DISC_ICON)).toBe(false)
  await $.command.run({ command: 'compact', args: '' })
  await clock.advance(100)
  expect(paints(await shown(idle, blits), DISC_ICON)).toBe(false)
})

test('the sweat drop goes on the other side of the head from a bubble in the left margin', { timeoutMs: 30000 }, async ($, on) => {
  const BODY = 0x68d078
  bashTools($, on)
  const { clock, blits } = await startedWith($, on, { mon: 'bulbasaur', needs: false, bugs: false }, 0)
  await $.ui.mount({ ...SPINNER, surface: 'terminal' })
  await $.ui.mount({ ...BAND, surface: 'terminal', props: { ...BAND.props, isWorking: true } })
  // Pace left until the mon turns at the strip's left edge, where the bubble only fits in
  // the margin
  let lowest = Infinity
  for (let k = 0; k < 200; k++) {
    await clock.advance(150)
    // The terminal's frame is looked at every 100 ms, so the first may come after a step
    if (blits.length === 0) continue
    const now = meanColumn(blits[blits.length - 1], BODY) ?? Infinity
    if (now > lowest) break
    lowest = now
  }
  await $.tool.call({ tool: 'Bash', command: 'false' })
  await clock.advance(300)
  const cells = blits[blits.length - 1]
  const body = meanColumn(cells, BODY) as number
  expect(meanColumn(cells, BUBBLE_OUTLINE)).toBeLessThan(body)
  expect(meanColumn(cells, SWEAT)).toBeGreaterThan(body)
})

test('a mon released in another session stays released when this one switches to it, shown as a guest', async ($, on) => {
  const saved: Record<string, any> = { mon: 'abra', stats: { abra: { xp: 900 }, pikachu: { xp: 1728, nickname: 'Zappy' } } }
  await startedWith($, on, saved, 0)
  // Another session releases Pikachu after this one loaded it
  saved.stats = { abra: { xp: 900 } }
  await $.command.run({ command: 'pokemon', args: 'pikachu' })
  expect(saved.stats.pikachu).toEqual({ guest: true })
  expect((await $.command.run({ command: 'pokemon', args: 'stats' })).text).toMatch(/^Pikachu, Lv\. 5\n/)
  await $.command.run({ command: 'pokemon', args: 'abra' })
  expect((await $.command.run({ command: 'pokemon', args: 'box' })).text).not.toContain('Pikachu')
})

test('a failed tool call shakes the mon in place with a sweat drop for about a second', async ($, on) => {
  bashTools($, on)
  const { clock, blits } = await startedWith($, on, { wander: false, bugs: false }, 0)
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  await clock.advance(100)
  const home = rightEdge(await shown(ui, blits))
  expect(paints(await shown(ui, blits), SWEAT)).toBe(false)

  const failed = await $.tool.call({ tool: 'Bash', command: 'false' })
  expect(failed.isError).toBe(true)
  const seen = blits.length
  await clock.advance(500)
  const shaking = blits.slice(seen)
  expect(shaking.length).toBeGreaterThan(0)
  expect(shaking.every((cells) => paints(cells, SWEAT))).toBe(true)
  expect(shaking.some((cells) => rightEdge(cells) !== home)).toBe(true)
  await clock.advance(1000)
  expect(paints(await shown(ui, blits), SWEAT)).toBe(false)
  expect(rightEdge(await shown(ui, blits))).toBe(home)

  // A second failure mid-flinch starts it over, so the drop outlasts the first one
  await $.tool.call({ tool: 'Bash', command: 'false' })
  await clock.advance(600)
  await $.tool.call({ tool: 'Bash', command: 'false' })
  await clock.advance(900)
  expect(paints(await shown(ui, blits), SWEAT)).toBe(true)
  await clock.advance(500)
  expect(paints(await shown(ui, blits), SWEAT)).toBe(false)
})

test('a call turned down, denied, or run by a subagent leaves the mon calm', async ($, on) => {
  bashTools($, on)
  const { clock, blits } = await startedWith($, on, { wander: false, bugs: false }, 0)
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  const calm = async (call: Promise<unknown>) => {
    await call
    const seen = blits.length
    await clock.advance(500)
    return [await shown(ui, blits), ...blits.slice(seen)].every((cells) => !paints(cells, SWEAT))
  }
  expect(await calm($.tool.call({ tool: 'Bash', command: 'ls' }))).toBe(true)
  expect(await calm($.tool.call({ tool: 'Bash', command: 'refused' }))).toBe(true)
  expect(await calm($.tool.call({ tool: 'Bash', command: 'blocked', tool_use_id: 'blocked-1' }))).toBe(true)
  expect(await calm($.tool.call({ tool: 'Bash', command: 'hooked' }))).toBe(true)
  expect(await calm($.tool.call({ tool: 'Bash', command: 'false', agentId: 'sub1' }))).toBe(true)
  expect(await calm($.tool.call({ tool: 'Bash', command: 'false' }))).toBe(false)
})

test('a move under way or a "!" wins over the flinch', { timeoutMs: 30000 }, async ($, on) => {
  bashTools($, on)
  on('turn.complete', () => ({ text: '' }))
  const { clock, blits } = await startedWith($, on, { wander: false, bugs: false }, 0)
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })

  await $.command.run({ command: 'pokemon', args: 'attack confusion' })
  await clock.advance(100)
  await $.tool.call({ tool: 'Bash', command: 'false' })
  const seen = blits.length
  await clock.advance(1000)
  expect(blits.slice(seen).some((cells) => paints(cells, CONFUSION))).toBe(true)
  expect(blits.slice(seen).every((cells) => !paints(cells, SWEAT))).toBe(true)
  await clock.advance(3000)

  await $.turn.complete({ turnId: 't1', answer: 'ok', durationMs: 1000, isAborted: false, reason: 'answer' })
  await clock.advance(61 * 1000)
  await $.tool.call({ tool: 'Bash', command: 'false' })
  await clock.advance(300)
  const alerted = await shown(ui, blits)
  expect(paints(alerted, ALERT)).toBe(true)
  expect(paints(alerted, SWEAT)).toBe(false)
})

test('Claude asking you something shows a blue "?" by the mon, not the "!", till you answer', { timeoutMs: 30000 }, async ($, on) => {
  let answer = () => {}
  on('tool.call', { tool: 'AskUserQuestion' }, () => new Promise((done) => (answer = () => done({ result: 'Yes' }))))
  on('turn.complete', () => ({ text: '' }))
  const { clock, blits } = await startedWith($, on, { wander: false, bugs: false }, 0)
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  const asked = $.tool.call({ tool: 'AskUserQuestion', questions: [] })
  await clock.advance(300)
  const asking = await shown(ui, blits)
  expect([paints(asking, QUESTION), paints(asking, ALERT)]).toEqual([true, false])
  answer()
  await asked
  await clock.advance(300)
  expect(paints(await shown(ui, blits), QUESTION)).toBe(false)
})

test('a minute after a turn with no word from you, a "!" shows for two minutes', { timeoutMs: 30000 }, async ($, on) => {
  const { clock, blits } = await started($, on)
  on('turn.complete', () => ({ text: '' }))
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })

  await $.turn.complete({ turnId: 't1', answer: 'ok', durationMs: 1000, isAborted: false, reason: 'answer' })
  await clock.advance(55 * 1000)
  expect(paints(await shown(ui, blits), ALERT)).toBe(false)
  await clock.advance(10 * 1000)
  expect(paints(await shown(ui, blits), ALERT)).toBe(true)
  await clock.advance(2 * 60 * 1000)
  expect(paints(await shown(ui, blits), ALERT)).toBe(false)

  // A /pokemon command within the minute shows you're here, so no "!" comes
  await $.turn.complete({ turnId: 't2', answer: 'ok', durationMs: 1000, isAborted: false, reason: 'answer' })
  await $.command.run({ command: 'pokemon', args: '' })
  await clock.advance(70 * 1000)
  expect(paints(await shown(ui, blits), ALERT)).toBe(false)
})

test('a subagent drops a Poké Ball onto the ground, and it pops when its turn ends', async ($, on) => {
  runningAgents(on)
  on('turn.complete', () => ({ text: '' }))
  const { clock, blits } = await startedWith($, on, { wander: false }, 0)
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })

  await $.agent.spawn(spawnOf('t1'))
  await clock.advance(1000)
  const falling = await shown(ui, blits)
  expect(paints(falling, BALL_TOP)).toBe(true)
  expect(groundColors(falling).has(BALL_BOTTOM)).toBe(false)
  await clock.advance(2000)
  expect(groundColors(await shown(ui, blits)).has(BALL_BOTTOM)).toBe(true)

  await $.turn.complete({ turnId: 's1', answer: 'done', durationMs: 3000, isAborted: false, reason: 'answer', agentId: 'agent-t1' })
  await clock.advance(1000)
  const popped = await shown(ui, blits)
  expect(paints(popped, BALL_TOP)).toBe(false)
  expect(paints(popped, BALL_BOTTOM)).toBe(false)
})

test('a teammate in its own pane pops its ball once the agent list shows it idle', async ($, on) => {
  // A pane teammate's id is its address, and its turn never completes in this process
  let status = 'running'
  on('agent.spawn', () => ({ model: 'claude-opus-5-5', agentId: 'designer@team' }))
  on('agent.list', () => ({ value: [{ id: 'designer@team', teammateId: 'designer@team', description: 'Design', type: 'teammate', status }] }))
  const { clock, blits } = await startedWith($, on, { wander: false }, 0)
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })

  await $.agent.spawn(spawnOf('t1'))
  await clock.advance(6000)
  expect(groundColors(await shown(ui, blits)).has(BALL_BOTTOM)).toBe(true)

  status = 'idle'
  await clock.advance(4000)
  const popped = await shown(ui, blits)
  expect(paints(popped, BALL_TOP)).toBe(false)
  expect(paints(popped, BALL_BOTTOM)).toBe(false)
})

test('past five subagents, the last slot counts the rest as +n', async ($, on) => {
  runningAgents(on)
  const { clock, blits } = await startedWith($, on, { wander: false }, 0)
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })

  for (let k = 0; k < 5; k++) await $.agent.spawn(spawnOf('t' + k))
  await clock.advance(3000)
  expect(paints(await shown(ui, blits), PARTY_LABEL)).toBe(false)
  for (let k = 5; k < 8; k++) await $.agent.spawn(spawnOf('t' + k))
  await clock.advance(3000)
  expect(paints(await shown(ui, blits), PARTY_LABEL)).toBe(true)
})

test('a party mon steps out of a subagent\'s ball, and the strip widens to the whole band', async ($, on) => {
  runningAgents(on)
  const { clock, blits, widths } = await startedWith($, on, { wander: false, stats: PARTY_BOX }, 0)
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })

  await $.agent.spawn(spawnOf('t1'))
  await clock.advance(500)
  // The strip widens as the ball drops, and Pikachu waits in it until it lands
  expect(widths[widths.length - 1]).toBe(FULL)
  expect(paints(await shown(ui, blits), PIKACHU)).toBe(false)
  await clock.advance(3500)
  const out = await shown(ui, blits)
  expect(paints(out, PIKACHU)).toBe(true)
  expect(paints(out, CHARMANDER)).toBe(false)
})

test('party mons come out one after the other, each from a flash that shows before it does', async ($, on) => {
  runningAgents(on)
  const { clock, blits } = await startedWith($, on, { wander: false, stats: PARTY_BOX }, 0)
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  await $.agent.spawn(spawnOf('t1'))
  await $.agent.spawn(spawnOf('t2'))
  // Both balls have landed and Pikachu's has opened, but it's still inside its flash
  await clock.advance(2750)
  const flashing = await shown(ui, blits)
  expect(paints(flashing, PIKACHU)).toBe(false)
  expect(paints(flashing, CHARMANDER)).toBe(false)
  // Pikachu is out, and Charmander's ball waits its turn
  await clock.advance(250)
  const first = await shown(ui, blits)
  expect(paints(first, PIKACHU)).toBe(true)
  expect(paints(first, CHARMANDER)).toBe(false)
  await clock.advance(500)
  const both = await shown(ui, blits)
  expect(paints(both, PIKACHU)).toBe(true)
  expect(paints(both, CHARMANDER)).toBe(true)
})

test('the desktop draws a party mon in its Svg too', async ($, on) => {
  runningAgents(on)
  const { clock } = await startedWith($, on, { wander: false, stats: PARTY_BOX }, 0)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  await $.agent.spawn(spawnOf('t1'))
  await clock.advance(4000)
  expect(svgOf(await ui.find({ type: 'Svg' }))).toContain('fill="#f8d050"')
})

test('a party mon shows its own agent\'s tool in its bubble', async ($, on) => {
  runningAgents(on)
  const { clock, blits } = await startedWith($, on, { wander: false, stats: PARTY_BOX }, 0, {}, undefined, (clock) => slowTools(on, clock))
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  await $.agent.spawn(spawnOf('t1'))
  await clock.advance(4000)
  expect(paints(await shown(ui, blits), SHELL_ICON)).toBe(false)

  // Claude isn't working, so the lead shows no bubble: the prompt is Pikachu's
  const bash = $.tool.call({ tool: 'Bash', command: 'ls', agentId: 'agent-t1' })
  await clock.advance(100)
  expect(paints(await shown(ui, blits), SHELL_ICON)).toBe(true)
  await clock.advance(2000)
  await bash
  await clock.advance(100)
  expect(paints(await shown(ui, blits), SHELL_ICON)).toBe(false)

  const edit = $.tool.call({ tool: 'Edit', file_path: '/work/a.ts', old_string: 'a', new_string: 'b', agentId: 'agent-t1' })
  await clock.advance(100)
  expect(paints(await shown(ui, blits), PENCIL_ICON)).toBe(true)
  await clock.advance(2000)
  await edit
})

test('a party mon shows dots while its agent thinks', async ($, on) => {
  runningAgents(on)
  const { clock, blits } = await startedWith($, on, { wander: false, stats: PARTY_BOX }, 0, {}, undefined, (clock) => {
    on('turn.step', async function* (_, e) {
      yield { kind: 'thinking', index: 0, text: 'Counting' }
      await clock.sleep(2000)
      yield { kind: 'text', index: 1, text: 'Done' }
      yield { kind: 'stop', stopReason: 'end_turn', usage: null }
      return { turnId: e.turnId, index: e.index, answer: 'Done', toolUses: [], stopReason: 'end_turn', usage: null }
    })
  })
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  await $.agent.spawn(spawnOf('t1'))
  await clock.advance(4000)
  expect(paints(await shown(ui, blits), DOTS)).toBe(false)

  const step = $.turn.step({ turnId: 's1', index: 0, model: 'claude-haiku-4-5', messageCount: 1, agentId: 'agent-t1' })
  const read = (async () => {
    for await (const _ of step);
  })()
  await clock.advance(500)
  expect(paints(await shown(ui, blits), DOTS)).toBe(true)
  await clock.advance(2000)
  await read
  await clock.advance(100)
  expect(paints(await shown(ui, blits), DOTS)).toBe(false)
})

test('a party mon goes back into its ball when its agent finishes, and the strip shrinks back', async ($, on) => {
  runningAgents(on)
  on('turn.complete', () => ({ text: '' }))
  const { clock, blits, widths } = await startedWith($, on, { wander: false, stats: PARTY_BOX }, 0)
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  await $.agent.spawn(spawnOf('t1'))
  await clock.advance(4000)
  expect(paints(await shown(ui, blits), PIKACHU)).toBe(true)

  await $.turn.complete({ turnId: 's1', answer: 'done', durationMs: 3000, isAborted: false, reason: 'answer', agentId: 'agent-t1' })
  // It hops and turns red on its way in, and its ball stays until it's in
  await clock.advance(600)
  expect(paints(await shown(ui, blits), BALL_TOP)).toBe(true)
  await clock.advance(3000)
  const back = await shown(ui, blits)
  expect(paints(back, PIKACHU)).toBe(false)
  expect(paints(back, BALL_TOP)).toBe(false)
  expect(widths[widths.length - 1]).toBe(RASTER)
})

test('a subagent past the room keeps a closed ball, with its mon waiting inside', async ($, on) => {
  runningAgents(on)
  const { clock, blits } = await startedWith($, on, { wander: false, stats: PARTY_BOX }, 0)
  // 25 columns beside the lead's strip fit Pikachu's 16 column body and its gap, not Charmander's too
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal', props: { ...BAND.props, bodyColumns: PANEL + STRIP + 25 } })
  await $.agent.spawn(spawnOf('t1'))
  await $.agent.spawn(spawnOf('t2'))
  await clock.advance(4000)
  const cells = await shown(ui, blits)
  expect(paints(cells, PIKACHU)).toBe(true)
  expect(paints(cells, CHARMANDER)).toBe(false)
  expect(paints(cells, BALL_TOP)).toBe(true)
  const party = await $.command.run({ command: 'pokemon', args: 'party' })
  expect(party.text).toContain('Charmander, Lv. 8, working for Count files, waiting in its ball for room')
})

test('with no other mon in the box, a subagent is just a ball', async ($, on) => {
  runningAgents(on)
  const { clock, blits, widths } = await startedWith($, on, { wander: false, stats: { abra: { xp: 20 ** 3 } } }, 0)
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  await $.agent.spawn(spawnOf('t1'))
  await clock.advance(4000)
  const cells = await shown(ui, blits)
  expect(groundColors(cells).has(BALL_BOTTOM)).toBe(true)
  expect(widths.every((w) => w === RASTER)).toBe(true)
  const party = await $.command.run({ command: 'pokemon', args: 'party' })
  expect(party.text).toBe('Your party is empty. Raise or catch another mon, and it comes out of a subagent\'s Poké Ball to work beside Abra.')
})

test('/pokemon party lists the party, highest level first, and the agent each one works for', async ($, on) => {
  runningAgents(on)
  const stats = { ...PARTY_BOX, squirtle: { xp: 6 ** 3, nickname: 'Shelly' }, bulbasaur: { xp: 30 ** 3, fainted: { ms: 0, at: 0 } } }
  const { clock } = await startedWith($, on, { wander: false, stats }, 0)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  await $.agent.spawn(spawnOf('t1'))
  await clock.advance(4000)
  const party = await $.command.run({ command: 'pokemon', args: 'party' })
  expect(party.text).toBe(['3 mons in your party, beside Abra:', 'Pikachu, Lv. 12, working for Count files', 'Charmander, Lv. 8, free', 'Shelly (Squirtle), Lv. 6, free'].join('\n'))
})

test('/pokemon party add and remove pick who comes out, in the order added', async ($, on) => {
  runningAgents(on)
  const stats = { ...PARTY_BOX, squirtle: { xp: 6 ** 3 } }
  const { clock, blits } = await startedWith($, on, { wander: false, stats }, 0)
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  const party = async (args: string) => (await $.command.run({ command: 'pokemon', args })).text

  expect(await party('party remove pikachu')).toBe('Pikachu leaves your party.')
  expect(await party('party remove pikachu')).toBe('Pikachu isn\'t in your party.')
  expect(await party('party add pikachu')).toBe('Pikachu joins your party.')
  expect(await party('party add pikachu')).toBe('Pikachu is already in your party.')
  expect(await party('party add abra')).toBe('Abra is the mon on show. Pick another with /pokemon <mon> first.')
  expect(await party('party add mew')).toBe('Mew isn\'t in your box. Catch one, or pick it with /pokemon mew.')
  expect(await party('party add pidgey2')).toBe('Unknown mon "pidgey2". /pokemon box lists yours.')
  expect(await party('party')).toBe(['3 mons in your party, beside Abra:', 'Charmander, Lv. 8, free', 'Squirtle, Lv. 6, free', 'Pikachu, Lv. 12, free'].join('\n'))

  // Charmander, first in the picked order, comes out ahead of the higher level Pikachu
  await $.agent.spawn(spawnOf('t1'))
  await clock.advance(4000)
  const out = await shown(ui, blits)
  expect(paints(out, CHARMANDER)).toBe(true)
  expect(paints(out, PIKACHU)).toBe(false)
})

test('/pokemon party assign ties a mon to an agent type, and the rest of the party comes out for the others', async ($, on) => {
  runningAgents(on)
  const { clock, blits } = await startedWith($, on, { wander: false, stats: PARTY_BOX }, 0)
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  const party = async (args: string) => (await $.command.run({ command: 'pokemon', args })).text
  expect(await party('party assign explore charmander')).toBe('Charmander comes out for every explore subagent.')

  // Charmander comes out for Explore ahead of the higher level Pikachu
  await $.agent.spawn(spawnOf('t1'))
  await clock.advance(4000)
  let out = await shown(ui, blits)
  expect(paints(out, CHARMANDER)).toBe(true)
  expect(paints(out, PIKACHU)).toBe(false)

  // Another agent type gets the party, which no longer holds Charmander
  await $.agent.spawn({ ...spawnOf('t2'), subagentType: 'Plan' })
  await clock.advance(4000)
  out = await shown(ui, blits)
  expect(paints(out, PIKACHU)).toBe(true)
  expect(await party('party')).toBe(['2 mons in your party, beside Abra:', 'Charmander, Lv. 8, for explore, working for Count files', 'Pikachu, Lv. 12, working for Count files'].join('\n'))
})

test('a mon assigned to an agent type stays in its ball for other types', async ($, on) => {
  runningAgents(on)
  const { clock, blits } = await startedWith($, on, { wander: false, stats: PARTY_BOX, partyAgents: { explore: 'pikachu' } }, 0)
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  await $.agent.spawn({ ...spawnOf('t1'), subagentType: 'general-purpose' })
  await clock.advance(4000)
  const out = await shown(ui, blits)
  expect(paints(out, CHARMANDER)).toBe(true)
  expect(paints(out, PIKACHU)).toBe(false)
})

test('/pokemon party assign and unassign are saved, and a mon works for one agent type at a time', async ($, on) => {
  const saved: Record<string, any> = { wander: false, stats: PARTY_BOX }
  await startedWith($, on, saved, 0)
  const party = async (args: string) => (await $.command.run({ command: 'pokemon', args })).text
  expect(await party('party assign explore')).toBe('Name the agent type and the mon, like /pokemon party assign explore abra.')
  expect(await party('party assign explore abra')).toBe('Abra is the mon on show. Pick another with /pokemon <mon> first.')
  expect(await party('party assign explore mew')).toBe('Mew isn\'t in your box. Catch one, or pick it with /pokemon mew.')
  expect(await party('party assign explore pidgey2')).toBe('Unknown mon "pidgey2". /pokemon box lists yours.')
  expect(await party('party assign Explore pikachu')).toBe('Pikachu comes out for every explore subagent.')
  expect(saved.partyAgents).toEqual({ explore: 'pikachu' })
  expect(await party('party assign code-reviewer pikachu')).toBe('Pikachu comes out for every code-reviewer subagent. It no longer comes out for explore.')
  expect(saved.partyAgents).toEqual({ 'code-reviewer': 'pikachu' })
  expect(await party('party unassign explore')).toBe('No mon is assigned to explore.')
  expect(await party('party unassign code-reviewer')).toBe('Pikachu no longer comes out for code-reviewer.')
  expect(saved.partyAgents).toEqual({})
})

test('/pokemon party add refuses a sixth mon, and an emptied party stays empty', async ($, on) => {
  const stats = Object.fromEntries(['pikachu', 'charmander', 'squirtle', 'bulbasaur', 'pidgey', 'rattata'].map((name, i) => [name, { xp: (10 - i) ** 3 }]))
  await startedWith($, on, { wander: false, stats }, 0)
  const party = async (args: string) => (await $.command.run({ command: 'pokemon', args })).text
  expect(await party('party add rattata')).toBe('Your party is full at 5. Take one out with /pokemon party remove <mon> first.')
  for (const name of ['pikachu', 'charmander', 'squirtle', 'bulbasaur', 'pidgey']) await party('party remove ' + name)
  expect(await party('party')).toBe('Your party is empty. Add a mon from your box with /pokemon party add <mon>.')
})

test('a mon walking right near the right edge aims its move left, across the open strip', async ($, on) => {
  const { clock, blits } = await startedWith($, on, { wander: false }, 0)
  const idle = await $.ui.mount({ ...BAND, surface: 'terminal' })
  const home = rightEdge((await idle.find({ key: 'pokemon' })).props.cells)
  await idle.unmount()

  // Pace eight columns left while Claude works, then walk five of them back toward home
  const busy = await $.ui.mount({ ...BAND, surface: 'terminal', props: { ...BAND.props, isWorking: true } })
  await clock.advance(150 * 8)
  await busy.unmount()
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  await clock.advance(150 * 5)
  expect(rightEdge(await shown(ui, blits))).toBeLessThan(home)

  const answer = await $.command.run({ command: 'pokemon', args: 'attack confusion' })
  expect(answer.text).toBe('Abra used Confusion!')
  const seen = blits.length
  await clock.advance(50 * 50)
  // The vortex spins far out on the left, not squeezed against the right edge
  const purple = blits.slice(seen).flatMap((cells) => columnsPainting(cells, CONFUSION))
  expect(Math.min(...purple)).toBeLessThan(STRIP / 4)
})

test('a mon mid-strip backs up to the edge before its move shows, and stays busy meanwhile', async ($, on) => {
  const { clock, blits } = await startedWith($, on, { wander: false }, 0)
  const idle = await $.ui.mount({ ...BAND, surface: 'terminal' })
  const home = rightEdge((await idle.find({ key: 'pokemon' })).props.cells)
  await idle.unmount()

  // Pace eight columns left while Claude works, so the left side has more room
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal', props: { ...BAND.props, isWorking: true } })
  await clock.advance(150 * 8)
  expect(rightEdge(await shown(ui, blits))).toBeLessThan(home - 5)

  await $.command.run({ command: 'pokemon', args: 'attack confusion' })
  await clock.advance(50)
  const frames = [await shown(ui, blits)]
  const again = await $.command.run({ command: 'pokemon', args: 'attack' })
  expect(again.text).toBe('Abra is still attacking.')
  for (let k = 1; k < 20; k++) {
    await clock.advance(50)
    frames.push(await shown(ui, blits))
  }
  // Nothing is drawn while it steps back, and the move shows once it is home
  const first = frames.findIndex((cells) => paints(cells, CONFUSION))
  expect(first).toBeGreaterThan(4)
  expect(rightEdge(frames[first - 1])).toBeGreaterThan(home - 3)
})

test('/pokemon new fetches a mon from the generation that has it, saves it, and shows it', async ($, on) => {
  mock.clock(on)
  const store = memoryStore(on)
  const asked = serveMons(on, { 3: ['mudkip'] })
  await startSession($, on)
  const answer = await $.command.run({ command: 'pokemon', args: 'new mudkip' })
  expect(answer.text).toBe('Fetched gen 3 Mudkip. It knows Water Gun, Bubble Beam. Now showing default Mudkip.')
  expect(asked.some((url) => url.includes('/gen1/mudkip/'))).toBe(true)
  expect(store.get('mon')).toBe('mudkip')
  const saved = store.get('custom:mudkip') as { gen: number; sprite: typeof SPRITES.diglett }
  expect(saved.gen).toBe(3)
  // Decoded the way the build decodes Diglett's own idle GIF, on every sheet
  const { idle, palette } = SPRITES.diglett.variants.default
  expect(saved.sprite.variants.default.palette).toEqual(palette)
  expect(saved.sprite.variants.shiny.walk.map((f) => f.ms)).toEqual(idle.map((f) => f.ms))
  expect(saved.sprite.variants.default.idle.map((f) => f.rows.join('').replace(/\./g, ''))).toEqual(idle.map((f) => f.rows.join('').replace(/\./g, '')))
  expect((await $.command.run({ command: 'pokemon', args: 'attack list' })).text).toBe('Mudkip knows Water Gun, Bubble Beam.')
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect((await ui.find({ key: 'pokemon' })).props.rows).toBe(7)
})

test('a mon fetched in another session loads at session start', async ($, on) => {
  mock.clock(on)
  const sprite = SPRITES.diglett
  mock.store(on, { mon: 'torchic', 'custom:torchic': { gen: 3, sprite, moves: ['Ember', 'Tackle'] } })
  on('ui.render', () => THEIRS)
  on('command.register', () => ({ value: undefined }))
  on('session.start', () => ({ cwd: '/work' }))
  on('session.surfaces', () => ({ value: ['terminal'] }))
  on('env.get', () => ({ value: undefined }))
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
  expect((await $.command.run({ command: 'pokemon', args: '' })).text).toMatch(/^Showing default Torchic Lv\. /)
  expect((await $.command.run({ command: 'pokemon', args: 'list' })).text).toMatch(/, torchic$/)
  expect((await $.command.run({ command: 'pokemon', args: 'moves' })).text).toBe('Torchic knows Ember, Tackle.')
  expect((await $.command.run({ command: 'pokemon', args: 'dex torchic' })).text).toBe("Torchic isn't in the Pokédex. Only gen 1 mons appear in the wild.")
})

test('/pokemon new gen3 picks a gen 3 mon you do not have yet', async ($, on) => {
  mock.clock(on)
  mock.store(on, { 'custom:mudkip': { gen: 3, sprite: SPRITES.diglett, moves: ['Tackle'] } })
  serveMons(on, { 3: ['mudkip', 'treecko'] }, { types: ['grass'] })
  await startSession($, on)
  const answer = await $.command.run({ command: 'pokemon', args: 'new gen3' })
  expect(answer.text).toMatch(/^Fetched gen 3 Treecko\. It knows Vine Whip, Razor Leaf\./)
  expect((await $.command.run({ command: 'pokemon', args: 'new random gen3' })).text).toBe('You already have every gen 3 mon.')
})

test('/pokemon new explains a mon it cannot fetch', async ($, on) => {
  mock.clock(on)
  const store = memoryStore(on)
  serveMons(on, { 3: ['mudkip'] })
  await startSession($, on)
  expect((await $.command.run({ command: 'pokemon', args: 'new torchic' })).text).toBe(
    "Couldn't fetch torchic: No mon named \"torchic\" in generations 1, 2, 3, 4, 5.",
  )
  expect((await $.command.run({ command: 'pokemon', args: 'new pikachu' })).text).toBe('Pikachu is already here. /pokemon pikachu shows it.')
  expect(store.has('mon')).toBe(false)
})

test('/pokemon new fetches no more once the save passes 3 MiB, the store holding 4 at most', async ($, on) => {
  mock.clock(on)
  memoryStore(on, { mon: 'abra', journal: [{ at: 0, kind: 'catch', text: 'x'.repeat(3 * 1024 * 1024) }] })
  const asked = serveMons(on, { 3: ['mudkip'] })
  await startSession($, on)
  asked.length = 0
  expect((await $.command.run({ command: 'pokemon', args: 'new mudkip' })).text).toBe(
    'Your save is past 3 MiB, mostly mons fetched with /pokemon new, and holds 4 MiB at most, so no more can be fetched. Events still fetch the mons they need.',
  )
  expect(asked).toEqual([])
})

test('/pokemon new says when GitHub refuses for the hourly limit', async ($, on) => {
  mock.clock(on)
  mock.store(on)
  serveMons(on, {}, { status: 403 })
  await startSession($, on)
  expect((await $.command.run({ command: 'pokemon', args: 'new mudkip' })).text).toBe(
    "Couldn't fetch mudkip: GitHub's hourly limit for anonymous requests is used up. Try again in a while.",
  )
})

test('with sync on, a session follows the mon picked in another, fetched mons included', async ($, on) => {
  const clock = mock.clock(on)
  const store = memoryStore(on, { mon: 'abra', sessions: anotherSession() })
  await startSession($, on)
  expect((await $.command.run({ command: 'pokemon', args: 'sync' })).text).toBe(
    'Sync is on. Every open session shows Abra, and follows the next mon you pick.',
  )
  expect(store.get('sync')).toBe(true)
  // Another session picks Vulpix, then fetches Torchic
  store.set('mon', 'vulpix')
  await clock.advance(50 * 45)
  expect((await $.command.run({ command: 'pokemon', args: '' })).text).toMatch(/^Showing default Vulpix /)
  store.set('custom:torchic', { gen: 3, sprite: SPRITES.diglett, moves: ['Ember'] })
  store.set('mon', 'torchic')
  await clock.advance(50 * 45)
  expect((await $.command.run({ command: 'pokemon', args: '' })).text).toMatch(/^Showing default Torchic /)
})

test('with sync off, each session keeps its own mon', async ($, on) => {
  const clock = mock.clock(on)
  const store = memoryStore(on, { mon: 'abra' })
  await startSession($, on)
  store.set('mon', 'vulpix')
  await clock.advance(50 * 45)
  expect((await $.command.run({ command: 'pokemon', args: '' })).text).toMatch(/^Showing default Abra /)
  expect((await $.command.run({ command: 'pokemon', args: 'sync' })).text).toMatch(/^Sync is on/)
  expect((await $.command.run({ command: 'pokemon', args: 'sync' })).text).toBe('Sync is off. Each session keeps the mon picked in it.')
})
