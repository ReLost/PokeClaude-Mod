import { expect, mock, test } from './kit.ts'
import { SPRITES } from '../hooks/frames.js'
import { OPTIONS } from '../hooks/texts.js'
import { PET_SLEEP_LINES } from '../hooks/petlines.js'
// A mon asleep, petted: one of its lines
const ASLEEP_PET = new RegExp('^Abra (' + PET_SLEEP_LINES.join('|') + ') ♥')
import {
  BAND, THEIRS, MARGIN, STRIP, PANEL, EMOJI_PANEL, RASTER, codePoints, paintedCells, paints, PIXEL_PX, svgOf, rightEdge, started, SPINNER, meanColumn, DARK_THEME_BUBBLE, LIGHT_THEME_BUBBLE, BUBBLE_OUTLINE, ENGINE, Z_COLOR, hasBerry, HOUR, GHOSTTY, startedWith, lowestPixel, homeGapOf, shutFrames, shown, pngSize, imageColors, DENY_IMAGES, DOTS, startSession, working, run,
} from './helpers.ts'

test('draws Abra by default as a half-block raster in the terminal band', async ($, on) => {
  on('ui.render', () => THEIRS)
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  const raster = await ui.find({ key: 'pokemon' })
  expect(raster).toBeDefined()
  expect(raster.props.columns).toBe(RASTER)
  expect(raster.props.rows).toBe(11)
  expect(codePoints(raster.props.cells)).toContain(0x2580)
})

test('cells one color top and bottom are spaces on that color, so no font can leave seams', async ($, on) => {
  on('ui.render', () => THEIRS)
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  const words = new Uint32Array(Uint8Array.fromBase64((await ui.find({ key: 'pokemon' })).props.cells).buffer)
  let solid = 0
  for (let i = 0; i < words.length; i += 3) {
    if (words[i] === 0x20 && words[i + 2] !== 0x01000000) solid += 1
    // A half block never has the same color on both halves
    if (words[i] === 0x2580) expect(words[i + 1]).not.toBe(words[i + 2])
  }
  expect(solid).toBeGreaterThan(20)
})

test('leaves the band alone during a survey, on either surface', async ($, on) => {
  on('ui.render', () => THEIRS)
  for (const surface of ['terminal', 'desktop'] as const) {
    const survey = await $.ui.mount({ ...BAND, surface, props: { ...BAND.props, hasSurvey: true } })
    expect(await survey.find({ key: 'pokemon' })).toBeUndefined()
    expect(await survey.find({ type: 'Svg' })).toBeUndefined()
    await survey.unmount()
  }
})

test('draws Abra as pixels in an Svg on desktop, with the level and meters beside it as text', async ($, on) => {
  await startedWith($, on, {}, 0)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  const svg = await ui.find({ type: 'Svg' })
  expect(svg).toBeDefined()
  expect(await ui.find({ key: 'pokemon' })).toBeUndefined()
  // No panel on desktop: the scene is the margin and the strip, the meters beside it
  expect(svg.props.width).toBe((MARGIN + STRIP) * PIXEL_PX)
  expect(svg.props.height).toBe(11 * 2 * PIXEL_PX)
  expect(svg.props.alt).toBe('Abra')
  const source = svgOf(svg)
  // Its own size the largest it is drawn at, 7.92 CSS pixels a pixel, so a wider pane leaves the room on its left
  expect(source).toMatch(/^<svg width="412" height="174" xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 52 22"/)
  const abra = SPRITES.abra.variants.default.palette
  expect(abra.some((hex) => source.includes(`fill="${hex.toLowerCase()}"`))).toBe(true)
  expect(await ui.find({ type: 'Text', text: '●●●●○' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /^Lv ?\d+$/ })).toBeDefined()
})

test('the desktop draws the band again as the mon paces', async ($, on) => {
  const { clock } = await started($, on)
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work' })
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop', props: { ...BAND.props, isWorking: true } })
  // The frame's key, pokemon-<n>, counting up from the last one found
  let n = 0
  const keyNow = async () => {
    for (let k = n; k < n + 100; k++) {
      if (await ui.find({ key: 'pokemon-' + k })) {
        n = k
        return k
      }
    }
    return undefined
  }
  const frames = [svgOf(await ui.find({ type: 'Svg' }))]
  const keys = [await keyNow()]
  for (let i = 0; i < 10; i++) {
    await clock.advance(150)
    frames.push(svgOf(await ui.find({ type: 'Svg' })))
    keys.push(await keyNow())
  }
  expect(keys.every((k) => k !== undefined)).toBe(true)
  expect(new Set(frames).size).toBeGreaterThan(3)
  // The desktop shows an Svg's first frame until its place in the tree changes, so each
  // new frame goes under a new key
  frames.forEach((frame, i) => {
    if (i > 0 && frame !== frames[i - 1]) expect(keys[i]).not.toBe(keys[i - 1])
  })
})

test('every mon fits the desktop Svg in its size limit', { timeoutMs: 60000 }, async ($, on) => {
  await startedWith($, on, {}, 0)
  for (const name of Object.keys(SPRITES)) {
    await $.command.run({ command: 'pokemon', args: name })
    const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
    expect(svgOf(await ui.find({ type: 'Svg' })).length).toBeLessThan(131072)
    await ui.unmount()
  }
})

test('leaves the band alone on surfaces without one of its own', async ($, on) => {
  on('ui.render', () => THEIRS)
  for (const surface of ['vscode', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BAND, surface })
    expect(await ui.find({ type: 'Svg' })).toBeUndefined()
    await ui.unmount()
  }
})

test('paces while Claude works', async ($, on) => {
  const clock = mock.clock(on)
  const blits: string[] = []
  on('ui.render', () => THEIRS)
  on('ui.blit', ($, e) => {
    if (e.key === 'pokemon') blits.push(e.cells ?? e.source.png)
    return { value: {} }
  })
  on('session.start', () => ({ cwd: '/work' }))
  on('session.surfaces', () => ({ value: ['terminal'] }))
  on('env.get', () => ({ value: undefined }))
  on('command.register', () => ({ value: undefined }))
  on('store.get', () => ({ value: undefined }))

  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal', props: { ...BAND.props, isWorking: true } })
  const drawn = (await ui.find({ key: 'pokemon' })).props.cells
  await clock.advance(50 * 30)
  expect(new Set(blits).size).toBeGreaterThan(5)
  // A tick that repeats the frame on screen sends nothing
  const frames = [drawn, ...blits]
  expect(frames.some((cells, i) => i > 0 && cells === frames[i - 1])).toBe(false)
})

test('/pokemon switches the mon and the variant, and saves both', async ($, on) => {
  mock.clock(on)
  const saved = new Map<string, unknown>()
  on('store.get', ($, e) => ({ value: saved.get(e.key) }))
  on('store.set', ($, e) => {
    saved.set(e.key, e.value)
    return { value: undefined }
  })
  on('store.keys', () => ({ value: [...saved.keys()] }))
  await startSession($, on)

  const mon = await $.command.run({ command: 'pokemon', args: 'bulbasaur' })
  expect(mon.text).toBe("Now showing default Bulbasaur. It's a guest until you catch one.")
  const shiny = await $.command.run({ command: 'pokemon', args: 'shiny' })
  expect(shiny.text).toBe('Now showing shiny Bulbasaur.')
  expect(saved.get('mon')).toBe('bulbasaur')
  expect(saved.get('variant')).toBe('shiny')

  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect((await ui.find({ key: 'pokemon' })).props.rows).toBe(10)
})

test('/pokemon rejects an unknown name', async ($, on) => {
  mock.clock(on)
  mock.store(on)
  await startSession($, on)
  const answer = await $.command.run({ command: 'pokemon', args: 'torchic' })
  expect(answer.text).toMatch(/^Unknown option "torchic"/)
  expect(answer.text).not.toContain('bulbasaur')
})

test('/pokemon help all lists every option in groups, with each setting\'s value', async ($, on) => {
  mock.clock(on)
  mock.store(on)
  await startSession($, on)
  const help = async () => (await $.command.run({ command: 'pokemon', args: 'help all' })).text.split('\n')
  const lines = await help()
  expect(lines[0]).toBe('Usage: /pokemon <option>')
  expect(lines).toContain('Your mon')
  expect(lines).toContain('Battles and gyms')
  expect(lines).toContain('  pet                             Pet it')
  expect(lines).toContain('  attack [move]                   Use a random move, or the one named')
  // The values start two columns past the longest of them, Pallet Town
  const setting = (usage, value, does) => '  ' + usage.padEnd(32) + value.padEnd(13) + does
  expect(lines).toContain(setting('wander', 'on', 'Your mon walks about the scene while Claude is idle; off, it waits in its place'))
  expect(lines).toContain(setting('size small|large', 'large', 'The band above the prompt at half size or full size'))
  expect(lines).toContain(setting('images auto|on|off', 'auto', 'In the terminal, the band and the hearts as pixel images or half blocks; auto picks by the terminal'))
  await $.command.run({ command: 'pokemon', args: 'wander' })
  expect(await help()).toContain(setting('wander', 'off', 'Your mon walks about the scene while Claude is idle; off, it waits in its place'))
  // Every option /pokemon takes is in the help, an option listed twice, as quests is to show
  // them and to turn them on or off, counting once
  const listed = lines.filter((line) => line.startsWith('  ')).map((line) => line.trim().split(' ')[0])
  expect([...new Set(listed)]).toEqual(OPTIONS)
})

test('the hidden /pokemon debug turns debug on and off, saved', async ($, on) => {
  const saved: Record<string, any> = {}
  await startedWith($, on, saved, 0)
  expect((await $.command.run({ command: 'pokemon', args: 'debug' })).text).toBe('Debug is on. /pokemon help all lists its options first, the probe samples how drawing goes every 5 s and saves the samples once a minute, and /pokemon debug turns it off.')
  expect(saved.debug).toBe(true)
  expect((await $.command.run({ command: 'pokemon', args: 'debug' })).text).toBe('Debug is off. The probe stopped, its samples cleared from the save.')
  expect(saved.debug).toBeUndefined()
})

test('/pokemon help all puts the debug options first, only while debug is on', async ($, on) => {
  const saved: Record<string, any> = {}
  await startedWith($, on, saved, 0)
  const help = async () => (await $.command.run({ command: 'pokemon', args: 'help all' })).text.split('\n')
  expect(await help()).not.toContain('Debug')
  saved.debug = true
  const lines = await help()
  expect(lines.slice(0, 36)).toEqual([
    'Usage: /pokemon <option>',
    '',
    'Debug',
    '  wild [mon]                      Call a wild mon now, or the one named; add shiny for its shiny colors, pink for one as pink as on Pinkan Island, or buddy to send it to a buddy; an Unown takes a letter, ! or ? too once the 26 are in, as wild unown q',
    '  kill                            Faint the mon now, or lose it under nuzlocke',
    '  fault                           Pause the desktop buttons as a fault would, until the wait passes',
    '  letter                          Have your rival Blue write a letter now, into the Journal',
    "  grandparents                    Have Grandparents' Day's couple drop by now, Machoke and all",
    '  past [day]                      Have Celebi take you back now to your first week, or to a day the time capsule kept, ready to go back at once',
    '  teamvisit [mon]                 Have a team mon drop by now, or the one named, with its gag',
    "  quiz                            Have Professor Oak ask this week's Who's that Pokémon? now",
    "  typequiz                        Have Professor Oak ask this week's type quiz now",
    "  lorequiz                        Have Professor Oak ask this week's lore quiz now",
    "  visit                           A friend's partner drops by now",
    '  play [kind|game]                A buddy comes to play with the mon now, or over for a spar, gift, race, feed, cheer, comfort, or greet, or to play ball, float, hide, splash, spark, steam, storm, bloom, smoke, mind, kite, slide, tower, flutter, or wrestle, or two come to play tag, circle, or triangle',
    '  uncatch <mon> [mon…]            Release mons from the box to the bin, and have the Pokédex forget they were caught, seen only',
    '  met <mon> <YYYY-MM-DD>          Set the day you met a mon, for its anniversary',
    '  installed [folder]              Take the mod as installed at that folder, as Claude Code installs it from a marketplace, so its updates are looked for; with no folder, as it runs',
    "  anniversary [mon]               Show the mon's anniversary now, the named one's, or with journey your journey's, with nothing kept",
    "  alph riddle|puzzle|signal       Bring Professor Elm's riddle, a panel's puzzle, or the strange radio signal now, in Johto or not, for a try this session",
    "  alph notebook                   Have the researchers at the Ruins of Alph write their notebook's entry up to now",
    "  unown spell <word> [word]       Have the Unown letters over the Ruins of Alph spell a word in the sky for 10 minutes, a second under the buildings, in this session alone",
    "  unown preview [full|whole|off]  Show a Report of a dozen Unown letters, with full all 26 and the room's frame, or with whole all 28 and a shiny K, in the Pokédex and here, for this session alone, nothing saved; off ends it",
    "  switchrow [pictures|off]        Have a trainer's battle show the Party's row of buttons in the pane even where its pictures have room, or with pictures its pictures even with no room, for this session alone; off ends it",
    '  trainerlevel <n>                Set the Trainer level, each level up to it told as if reached; never under what your XP counts',
    "  present [event]                 Wrap an event's present now, the one on unless you name another",
    "  place <name>|off                Try a place in this session, its scenery, mood, legend, and fishing; the save's journey stays as it is",
    "  fish [old|good|super]           A bite on the line now at the place you're at, on the rod in hand or the one named, your trainer coming with it",
    '  story <beat>|off <beat>         Battle a beat of the story now, your rival or Team Rocket at the step it has come to, the ghost of Marowak, or jj for Jessie and James, jjmotto with their whole motto; off sets a beat aside as if never met',
    "  guide [level]|off               Show Professor Oak telling a Trainer level, or with travel, key, call, rating, or queue Fast Travel, a key item, this week's call, his rating of the Pokédex, or three news in turn, and each tab's first look, in this session; off puts them away",
    '  errand <name>|off <name>        Meet an errand now, a turn or a minute short of its goal, or set one met aside as if never met: dig, dig2, amber, lab, eevee, dojo, magikarp, giftBulbasaur, giftCharmander, giftSquirtle, bill, secretKey, psychic, tradeMime, tradeJynx, tradeFarfetchd, tradeNidorina, tradeLickitung, tradeElectrode, tradeSeel, tradeTangela',
    "  errand try <trade>|try off      Show a Trader in this session as if you could trade with them, to see their trade; its buttons trade nothing, and the save stays as it is",
    "  courier test                    Let any courier scout for a mon in this session, whatever its rank, once a day as ever",
    "  kurt preview [what]|off         Show Kurt's workshop in the Bag as though his box were yours, for this session alone, nothing of Kurt's saved; what is any of slowpoke, study (the GS Ball), night, doze (no Apricorn), and a season (spring, summer, autumn, winter); off ends it",
    '  debug                           Turn debug off',
    '',
  ])
  expect(lines[36]).toBe('Your mon')
})

test('/pokemon charmander draws Charmander', async ($, on) => {
  mock.clock(on)
  on('store.get', () => ({ value: undefined }))
  on('store.set', () => ({ value: undefined }))
  on('store.keys', () => ({ value: [] }))
  await startSession($, on)
  const answer = await $.command.run({ command: 'pokemon', args: 'charmander' })
  expect(answer.text).toBe("Now showing default Charmander. It's a guest until you catch one.")
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect((await ui.find({ key: 'pokemon' })).props.rows).toBe(10)
})

test('with wandering off, walks back to the right edge after a turn and idles there', async ($, on) => {
  const clock = mock.clock(on)
  const blits: string[] = []
  on('ui.render', () => THEIRS)
  on('ui.blit', ($, e) => {
    if (e.key === 'pokemon') blits.push(e.cells)
    return { value: {} }
  })
  on('session.start', () => ({ cwd: '/work' }))
  on('session.surfaces', () => ({ value: ['terminal'] }))
  on('env.get', () => ({ value: undefined }))
  on('command.register', () => ({ value: undefined }))
  on('store.get', ($, e) => ({ value: e.key === 'wander' ? false : undefined }))
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })

  const idle = await $.ui.mount({ ...BAND, surface: 'terminal' })
  const home = rightEdge((await idle.find({ key: 'pokemon' })).props.cells)
  await idle.unmount()

  const busy = await $.ui.mount({ ...BAND, surface: 'terminal', props: { ...BAND.props, isWorking: true } })
  await clock.advance(150 * 10)
  expect(rightEdge(blits[blits.length - 1])).toBeLessThan(home)
  await busy.unmount()

  await $.ui.mount({ ...BAND, surface: 'terminal' })
  await clock.advance(150 * 40)
  expect(rightEdge(blits[blits.length - 1])).toBe(home)
})

test('every mon at home leaves a gap of at least three columns before the level and meters', { timeoutMs: 60000 }, async ($, on) => {
  await startedWith($, on, { wander: false }, 0)
  // Lugia and Ho-Oh, too wide for it yet, fit once they come, in 0.97.1
  for (const name of Object.keys(SPRITES).filter((one) => !['lugia', 'hooh'].includes(one))) {
    await $.command.run({ command: 'pokemon', args: name })
    const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
    // A big mon's strip is wider than STRIP, with room for your trainer beside it
    const { cells, columns } = (await ui.find({ key: 'pokemon' })).props
    const edge = rightEdge(cells, columns)
    expect({ name, ok: columns - MARGIN - PANEL - 1 - edge >= 3 }).toEqual({ name, ok: true })
    await ui.unmount()
  }
})

test('the thought bubble leads on the side the pacing mon walks toward', { timeoutMs: 30000 }, async ($, on) => {
  // Bulbasaur's wide head leaves the bubble room on both sides for only a short stretch of
  // the strip, so this needs the margin on the left and the early turn on the right
  const BODY = 0x68d078
  const { clock, blits } = await startedWith($, on, { mon: 'bulbasaur', needs: false }, 0)
  await $.ui.mount({ ...SPINNER, surface: 'terminal' })
  await $.ui.mount({ ...BAND, surface: 'terminal', props: { ...BAND.props, isWorking: true } })
  await clock.advance(30000)
  let left = 0
  let right = 0
  for (let k = 1; k < blits.length; k++) {
    const was = meanColumn(blits[k - 1], BODY)
    const now = meanColumn(blits[k], BODY)
    const bubble = meanColumn(blits[k], BUBBLE_OUTLINE)
    if (was === null || now === null || bubble === null || Math.abs(now - was) < 0.5) continue
    // Only a real step counts: the body's mean moves by about a column
    if (Math.abs(now - was) > 2) continue
    if (now < was) {
      left += 1
      expect(bubble).toBeLessThan(now)
    } else {
      right += 1
      expect(bubble).toBeGreaterThan(now)
    }
  }
  expect(left).toBeGreaterThan(3)
  expect(right).toBeGreaterThan(3)
})

test('shows a thought bubble while Claude thinks', async ($, on) => {
  await started($, on)
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
  await $.ui.mount({ ...SPINNER, surface: 'terminal' })
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal', props: { ...BAND.props, isWorking: true } })
  const cells = (await ui.find({ key: 'pokemon' })).props.cells
  expect(paints(cells, BUBBLE_OUTLINE)).toBe(true)
  expect(paints(cells, DOTS)).toBe(true)
})

test('a light theme draws a dark bubble, and switching to a dark theme draws it light again', async ($, on) => {
  const { clock, blits } = await started($, on)
  on('config.list', () => ({
    value: [{ key: 'theme', label: 'Theme', kind: 'choice', value: 'light', provider: ENGINE, isLocked: false }],
  }))
  on('config.set', ($, e) => ({ value: e.value }))
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
  await $.ui.mount({ ...SPINNER, surface: 'terminal' })
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal', props: { ...BAND.props, isWorking: true } })
  const light = (await ui.find({ key: 'pokemon' })).props.cells
  expect(paints(light, LIGHT_THEME_BUBBLE)).toBe(true)
  expect(paints(light, DARK_THEME_BUBBLE)).toBe(false)

  const set = await $.config.set({ key: 'theme', value: 'dark', previous: 'light', provider: ENGINE, origin: { kind: 'composer' } })
  expect(set.value).toBe('dark')
  const seen = blits.length
  await clock.advance(1000)
  const dark = blits.slice(seen)
  expect(dark.length).toBeGreaterThan(0)
  expect(dark.every((cells) => paints(cells, DARK_THEME_BUBBLE) && !paints(cells, LIGHT_THEME_BUBBLE))).toBe(true)
})

test('hops when a turn ends', async ($, on) => {
  await started($, on)
  on('turn.complete', () => ({ text: '' }))
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
  const before = await $.ui.mount({ ...BAND, surface: 'terminal' })
  const still = (await before.find({ key: 'pokemon' })).props.cells
  await before.unmount()

  await $.turn.complete({ turnId: 't', answer: 'ok', durationMs: 1000, isAborted: false, usage: null })
  const after = await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect((await after.find({ key: 'pokemon' })).props.cells).not.toBe(still)
})

test('falls asleep after five idle minutes', { timeoutMs: 30000 }, async ($, on) => {
  const { clock, blits } = await started($, on)
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  await clock.advance(4 * 60 * 1000)
  expect(paints(blits[blits.length - 1], Z_COLOR)).toBe(false)
  // Out wandering, it walks home first, a column every 150 ms
  await clock.advance(66 * 1000)
  expect(paints(blits[blits.length - 1], Z_COLOR)).toBe(true)
})

test('a pet leaves a sleeping mon asleep, napping or tucked in, and still fills its happiness', { timeoutMs: 30000 }, async ($, on) => {
  const saved: Record<string, any> = { wander: false, stats: { abra: { food: { value: 50, at: 0 }, happiness: { value: 50, at: 0 } } } }
  const { clock, blits } = await startedWith($, on, saved, 0)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  const run = async (args: string) => (await $.command.run({ command: 'pokemon', args })).text

  // Napping after five idle minutes
  await clock.advance(5 * 60 * 1000 + 1000)
  expect(paints(blits[blits.length - 1], Z_COLOR)).toBe(true)
  expect(await run('pet')).toMatch(ASLEEP_PET)
  await clock.advance(4000)
  expect(paints(blits[blits.length - 1], Z_COLOR)).toBe(true)
  // 50, less five minutes' drain, plus the pet's 25
  expect(Math.round(saved.stats.abra.happiness.value)).toBe(74)

  // Tucked in with /pokemon sleep
  await run('sleep')
  expect(await run('pet')).toMatch(ASLEEP_PET)
  await clock.advance(4000)
  expect(paints(blits[blits.length - 1], Z_COLOR)).toBe(true)
  expect(saved.stats.abra.asleep).toBe(true)
})

test('after five idle minutes, a mon out wandering walks home before it falls asleep', { timeoutMs: 30000 }, async ($, on) => {
  const { clock, blits } = await started($, on)
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  const home = rightEdge((await ui.find({ key: 'pokemon' })).props.cells)
  await clock.advance(5 * 60 * 1000 + 6000)
  // Every frame with Zs shows it at home
  const zs = blits.filter((cells) => paints(cells, Z_COLOR))
  expect(zs.length).toBeGreaterThan(0)
  expect(zs.every((cells) => rightEdge(cells) === home)).toBe(true)
  expect(blits.some((cells) => rightEdge(cells) < home)).toBe(true)
})

test('wanders while idle by default, and /pokemon wander sends it home', async ($, on) => {
  const { clock, blits } = await started($, on)
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  const home = rightEdge((await ui.find({ key: 'pokemon' })).props.cells)

  await clock.advance(30 * 1000)
  expect(blits.some((cells) => rightEdge(cells) < home)).toBe(true)

  const answer = await $.command.run({ command: 'pokemon', args: 'wander' })
  expect(answer.text).toBe('Abra is heading home.')
  await clock.advance(10 * 1000)
  expect(rightEdge(blits[blits.length - 1])).toBe(home)
})

test('/pokemon pet sends hearts up, then they fade', async ($, on) => {
  const { clock, blits } = await started($, on)
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
  await $.ui.mount({ ...BAND, surface: 'terminal' })

  const answer = await $.command.run({ command: 'pokemon', args: 'pet' })
  expect(answer.text).toMatch(/^Abra .+ ♥$/)
  const hearty = (cells: string) => paints(cells, 0xff4f8b)
  await clock.advance(400)
  expect(hearty(blits[blits.length - 1])).toBe(true)
  await clock.advance(8000)
  expect(hearty(blits[blits.length - 1])).toBe(false)
})

test('/pokemon feed drops a random berry, the mon walks over and eats it, then says yum', async ($, on) => {
  const { clock, blits } = await started($, on)
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
  await $.ui.mount({ ...BAND, surface: 'terminal' })

  const answer = await $.command.run({ command: 'pokemon', args: 'feed' })
  expect(answer.text).toMatch(/^You toss Abra (an oran|a pecha|a razz|a sitrus) berry \S+$/u)
  const busy = await $.command.run({ command: 'pokemon', args: 'feed' })
  expect(busy.text).toBe('Abra is busy eating. Try again in a moment.')

  await clock.advance(1000)
  expect(hasBerry(blits[blits.length - 1])).toBe(true)

  // Long enough to land, walk the whole strip, eat, and say "yum!"
  const seen = blits.length
  await clock.advance(150 * 40 + 2000)
  const later = blits.slice(seen)
  expect(later.some((cells) => paints(cells, 0xffd54f))).toBe(true)
  expect(hasBerry(blits[blits.length - 1])).toBe(false)
})

test('a walking mon stands on the same ground as an idle one', async ($, on) => {
  // Bulbasaur's walk frames leave one more empty row under its feet than its idle frames
  const { clock, blits } = await startedWith($, on, { mon: 'bulbasaur', wander: false, needs: false }, 0)
  const idle = await $.ui.mount({ ...BAND, surface: 'terminal' })
  await clock.advance(3000)
  const idleFrames = [(await idle.find({ key: 'pokemon' })).props.cells, ...blits]
  await idle.unmount()
  blits.length = 0
  const busy = await $.ui.mount({ ...BAND, surface: 'terminal', props: { ...BAND.props, isWorking: true } })
  await clock.advance(3000)
  expect(blits.length).toBeGreaterThan(5)
  const ground = Math.max(...idleFrames.map(lowestPixel))
  expect(Math.max(...blits.map(lowestPixel))).toBe(ground)
  await busy.unmount()
})

test('a sleeping mon lies on the same ground as an idle one', async ($, on) => {
  // Bulbasaur sleeps in its first idle frame, which leaves an empty row under its feet
  const { clock, blits } = await startedWith($, on, { mon: 'bulbasaur', wander: false, needs: false }, 0)
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  await clock.advance(3000)
  const ground = Math.max(...[(await ui.find({ key: 'pokemon' })).props.cells, ...blits].map(lowestPixel))
  await $.command.run({ command: 'pokemon', args: 'sleep' })
  blits.length = 0
  await clock.advance(3000)
  expect(blits.length).toBeGreaterThan(0)
  expect(blits.every((cells) => lowestPixel(cells) === ground)).toBe(true)
})

test('draws food circles and happiness hearts at the right edge as text', async ($, on) => {
  await startedWith($, on, {}, 0, { TERM_PROGRAM: 'Apple_Terminal' })
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  // A new mon starts at 80%: four filled icons and one empty in each meter
  expect(await ui.find({ type: 'Text', text: '●●●●○' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: '♥♥♥♥♡' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /🍓|💗/ })).toBeUndefined()
  expect(await ui.find({ type: 'Image' })).toBeUndefined()
})

test('a terminal that draws Images shows the hearts as pixel hearts', async ($, on) => {
  const { clock } = await startedWith($, on, {}, 0)
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  // One cell per heart, each 14 pixels wide and 28 tall, 4 image pixels to a pixel
  const hearts = await ui.find({ type: 'Image', key: 'hearts' })
  expect(hearts.props.columns).toBe(5)
  expect(hearts.props.rows).toBe(1)
  expect(hearts.props.alt).toBe('♥♥♥♥♡')
  expect(pngSize(hearts.props.source.png)).toEqual({ width: 5 * 14 * 4, height: 28 * 4 })
  expect(imageColors(hearts.props.source.png)).toEqual(new Set([0xff5f9e]))
  expect(await ui.find({ type: 'Text', text: '♥♥♥♥♡' })).toBeUndefined()
  expect(await ui.find({ type: 'Text', text: '●●●●○' })).toBeDefined()
  await clock.advance(100)
  expect((await ui.find({ key: 'hearts' })).type).toBe('Image')
})

test('a terminal that draws an Image as its alt gets the hearts as text', async ($, on) => {
  const { clock } = await startedWith($, on, {}, 0, GHOSTTY, (e) => (e.cells ? {} : DENY_IMAGES))
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  await clock.advance(100)
  expect(await ui.find({ type: 'Image', key: 'hearts' })).toBeUndefined()
  expect(await ui.find({ type: 'Text', text: '♥♥♥♥♡' })).toBeDefined()
})

test('emoji meters keep their hearts as emoji where the terminal draws Images', async ($, on) => {
  const { clock } = await startedWith($, on, { emoji: true }, 0)
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  await clock.advance(100)
  expect(await ui.find({ type: 'Image', key: 'hearts' })).toBeUndefined()
  expect(await ui.find({ type: 'Text', text: '💗💗💗💗♡ ' })).toBeDefined()
})

test('/pokemon emoji swaps the meters for emoji in a wider panel, saves it, and swaps them back', async ($, on) => {
  const saved: Record<string, any> = {}
  const { clock } = await startedWith($, on, saved, 0)
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect((await ui.find({ key: 'pokemon' })).props.columns).toBe(RASTER)

  const emoji = await $.command.run({ command: 'pokemon', args: 'emoji' })
  expect(emoji.text).toBe('The meters show emoji: 🍓🍓🍓🍓○ 💗💗💗💗♡')
  expect(saved.emoji).toBe(true)
  await clock.advance(100)
  expect(await ui.find({ type: 'Text', text: '🍓🍓🍓🍓○ ' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: '💗💗💗💗♡ ' })).toBeDefined()
  expect((await ui.find({ key: 'pokemon' })).props.columns).toBe(MARGIN + STRIP + EMOJI_PANEL)

  const text = await $.command.run({ command: 'pokemon', args: 'emoji' })
  expect(text.text).toBe('The meters show text icons: ●●●●○ ♥♥♥♥♡')
  expect(saved.emoji).toBe(false)
  await clock.advance(100)
  expect(await ui.find({ type: 'Text', text: '●●●●○' })).toBeDefined()
  expect((await ui.find({ key: 'pokemon' })).props.columns).toBe(RASTER)
})

test('a saved emoji choice draws emoji meters from the start', async ($, on) => {
  await startedWith($, on, { emoji: true }, 0)
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect(await ui.find({ type: 'Text', text: '🍓🍓🍓🍓○ ' })).toBeDefined()
  expect((await ui.find({ key: 'pokemon' })).props.columns).toBe(MARGIN + STRIP + EMOJI_PANEL)
})

test('narrows the strip to keep the meters, and hides them when even the mon barely fits', async ($, on) => {
  await startedWith($, on, {}, 0)
  const narrow = await $.ui.mount({ ...BAND, surface: 'terminal', props: { ...BAND.props, bodyColumns: 44 } })
  expect((await narrow.find({ key: 'pokemon' })).props.columns).toBe(44)
  expect(await narrow.find({ type: 'Text', text: /●/ })).toBeDefined()
  await narrow.unmount()
  const tight = SPRITES.abra.width + 5
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal', props: { ...BAND.props, bodyColumns: tight } })
  expect((await ui.find({ key: 'pokemon' })).props.columns).toBe(tight)
  expect(await ui.find({ type: 'Text', text: /●/ })).toBeUndefined()
})

test('emoji meters need their wider panel to show beside a narrow strip, with the mon kept 3 columns clear', async ($, on) => {
  await startedWith($, on, { emoji: true }, 0)
  const fits = SPRITES.abra.width + homeGapOf('abra') + EMOJI_PANEL
  const wide = await $.ui.mount({ ...BAND, surface: 'terminal', props: { ...BAND.props, bodyColumns: fits } })
  expect(await wide.find({ type: 'Text', text: /🍓/ })).toBeDefined()
  await wide.unmount()
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal', props: { ...BAND.props, bodyColumns: fits - 1 } })
  expect(await ui.find({ type: 'Text', text: /🍓/ })).toBeUndefined()
})

test('a small band keeps the mon at home 3 columns clear of the meters on screen, as a large one does', async ($, on) => {
  const { clock } = await startedWith($, on, { mon: 'charizard', size: 'small', wander: false }, 0, { TERM_PROGRAM: 'Apple_Terminal' })
  for (const mon of ['charizard', 'dewgong']) {
    await $.command.run({ command: 'pokemon', args: mon })
    const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
    await clock.advance(300)
    const { columns, cells } = (await ui.find({ key: 'pokemon' })).props
    const painted = paintedCells(cells)
    let right = -1
    for (let i = 0; i < painted.length; i++) if (painted[i]) right = Math.max(right, i % columns)
    // The panel takes the band's last PANEL columns, and its text starts a column in
    const empty = columns - PANEL + 1 - right - 1
    expect({ mon, clear: empty >= 3 }).toEqual({ mon, clear: true })
    await ui.unmount()
  }
})

test('a mon walking right stays 3 columns clear of the meters, large or small', { timeoutMs: 60000 }, async ($, on) => {
  const { clock, blits } = await startedWith($, on, { mon: 'tauros', wander: true }, 0, { TERM_PROGRAM: 'Apple_Terminal' })
  for (const size of ['large', 'small']) {
    await $.command.run({ command: 'pokemon', args: 'size ' + size })
    // The ones whose walk frames reached closest to the meters before
    for (const mon of ['tauros', 'arcanine', 'persian']) {
      await $.command.run({ command: 'pokemon', args: mon })
      const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
      await clock.advance(200)
      const band = (await ui.find({ key: 'pokemon' })).props
      blits.length = 0
      await clock.advance(90000)
      let right = -1
      for (const cells of [band.cells, ...blits]) {
        const painted = paintedCells(cells)
        for (let i = 0; i < painted.length; i++) if (painted[i]) right = Math.max(right, i % band.columns)
      }
      // The panel takes the band's last PANEL columns, and its text starts a column in
      expect({ size, mon, clear: band.columns - PANEL - right >= 3 }).toEqual({ size, mon, clear: true })
      await ui.unmount()
    }
  }
})

test('a bubble beside the head floats over the meters column instead of being cut off', async ($, on) => {
  const low = { value: 10, at: 0 }
  const { clock, blits } = await startedWith($, on, { wander: false, stats: { abra: { food: low, happiness: low } } }, 0)
  // A strip barely wider than Abra and its gap, so the bubble has no room on the left and goes right
  const strip = SPRITES.abra.width + homeGapOf('abra')
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal', props: { ...BAND.props, bodyColumns: strip + PANEL } })
  const raster = await ui.find({ key: 'pokemon' })
  expect(raster.props.columns).toBe(strip + PANEL)
  expect(await ui.find({ type: 'Text', text: /●/ })).toBeDefined()
  await clock.advance(100)
  const painted = paintedCells(await shown(ui, blits))
  const width = strip + PANEL
  const meterTop = raster.props.rows - 3
  const past = painted.filter((p, i) => p && i % width >= strip)
  const underMeters = painted.filter((p, i) => p && i % width >= strip && Math.floor(i / width) >= meterTop)
  expect(past.length).toBeGreaterThan(0)
  expect(underMeters.length).toBe(0)
})

test('food and happiness drain over real time while a session runs', async ($, on) => {
  const full = { value: 100, at: 0 }
  // Another session marked the store seen moments ago, so the whole time counts
  await startedWith($, on, { stats: { abra: { food: full, happiness: full } }, seenAt: 4 * HOUR - 5000 }, 4 * HOUR)
  const status = await $.command.run({ command: 'pokemon', args: '' })
  expect(status.text).toContain('food 50%, happiness 67%')
})

test('time with Claude Code closed or the laptop off drains at a quarter speed', async ($, on) => {
  const full = { value: 100, at: 0 }
  const saved: Record<string, any> = { stats: { abra: { food: full, happiness: full }, pikachu: { food: { value: 40, at: 0 } } }, seenAt: 0 }
  await startedWith($, on, saved, 4 * HOUR)
  // 4 hours closed count as 1, plus the 10 s beat before the gap at full speed
  const status = await $.command.run({ command: 'pokemon', args: '' })
  expect(status.text).toContain('food 87%, happiness 92%')
  // Every mon's meters moved on and were saved, and the store is marked seen now
  expect(saved.stats.pikachu.food.at).toBe(0.75 * (4 * HOUR - 10 * 1000))
  expect(saved.stats.pikachu.food.value).toBe(40)
  expect(saved.seenAt).toBe(4 * HOUR)
})

test('switching away parks a mon, and its meters pick up where they stopped when it comes back', async ($, on) => {
  const full = { value: 100, at: 0 }
  const saved: Record<string, any> = { stats: { abra: { food: full, happiness: full } }, seenAt: 0 }
  await startedWith($, on, saved, 0)
  await $.command.run({ command: 'pokemon', args: 'bulbasaur' })
  expect(saved.stats.abra.parked).toBe(true)
  expect(saved.stats.abra.food.value).toBe(100)
})

test('a parked mon loses nothing while another one is shown, even across sessions', async ($, on) => {
  // Abra was parked at 60% food 8 hours ago, and another session has run since
  const saved: Record<string, any> = {
    mon: 'bulbasaur',
    stats: { abra: { food: { value: 60, at: 0 }, happiness: { value: 70, at: 0 }, parked: true } },
    seenAt: 8 * HOUR - 5000,
  }
  await startedWith($, on, saved, 8 * HOUR)
  await $.command.run({ command: 'pokemon', args: 'abra' })
  const status = await $.command.run({ command: 'pokemon', args: '' })
  expect(status.text).toContain('food 60%, happiness 70%')
  expect(saved.stats.abra.parked).toBeUndefined()
  expect(saved.stats.abra.food.at).toBe(8 * HOUR)
})

test('an open session keeps the store marked seen', async ($, on) => {
  const saved: Record<string, any> = {}
  const { clock } = await startedWith($, on, saved, 0)
  await clock.advance(30 * 1000)
  expect(saved.seenAt).toBeGreaterThanOrEqual(20 * 1000)
})

test('feeding fills food, petting fills happiness, and both are saved once the mon has eaten and enjoyed it', async ($, on) => {
  const saved: Record<string, any> = { stats: { abra: { food: { value: 10, at: 0 }, happiness: { value: 10, at: 0 } } } }
  const { clock } = await startedWith($, on, saved, 0)
  await $.command.run({ command: 'pokemon', args: 'feed' })
  // Nothing fills while the berry falls
  const before = await $.command.run({ command: 'pokemon', args: '' })
  expect(before.text).toContain('food 10%, happiness 10%')
  // Long enough to land, walk the whole strip, and eat
  await clock.advance(150 * 40 + 2000)
  const fed = await $.command.run({ command: 'pokemon', args: '' })
  expect(fed.text).toContain('food 30%, happiness 15%')
  expect(Math.round(saved.stats.abra.food.value)).toBe(30)
  await $.command.run({ command: 'pokemon', args: 'pet' })
  // Nothing fills while the hearts float
  const petting = await $.command.run({ command: 'pokemon', args: '' })
  expect(petting.text).toContain('food 30%, happiness 15%')
  await clock.advance(4000)
  const after = await $.command.run({ command: 'pokemon', args: '' })
  expect(after.text).toContain('food 30%, happiness 40%')
  expect(Math.round(saved.stats.abra.happiness.value)).toBe(40)
})

test('while it eats or enjoys a pet, commands that change it wait, and the ones that only show something run', async ($, on) => {
  const saved: Record<string, any> = { mon: 'abra', stats: { abra: { xp: 900 } } }
  const { clock } = await startedWith($, on, saved, 0)
  const run = async (args: string) => (await $.command.run({ command: 'pokemon', args })).text
  await run('feed')
  for (const args of ['pet', 'feed', 'release abra', 'pikachu', 'sleep', 'nickname Spoon', 'attack', 'shiny']) {
    expect(await run(args)).toBe('Abra is busy eating. Try again in a moment.')
  }
  expect(await run('stats')).toMatch(/^Abra, Lv\. 9\n/)
  expect(await run('box')).toMatch(/^1 mon in your box:/)
  expect(await run('moves')).toMatch(/^Abra knows /)
  await clock.advance(150 * 40 + 2000)
  await run('pet')
  expect(await run('release abra')).toBe('Abra is enjoying the pets. Try again in a moment.')
  await clock.advance(4000)
  expect(await run('release abra')).toMatch(/^You release Abra\./)
  expect(saved.stats.abra).toBeUndefined()
})

test('a mon as happy as can be still enjoys a pet, but it fills no meter and doesn\'t count as one', async ($, on) => {
  const saved: Record<string, any> = { pets: 5, stats: { abra: { food: { value: 50, at: 0 }, happiness: { value: 90, at: 0 } } } }
  await startedWith($, on, saved, 0)
  const answer = await $.command.run({ command: 'pokemon', args: 'pet' })
  expect(answer.text).toMatch(/♥ Abra is already as happy as can be\.$/)
  const status = await $.command.run({ command: 'pokemon', args: '' })
  expect(status.text).toContain('food 50%, happiness 90%')
  expect(saved.pets).toBe(5)
})

test('a full mon still eats the berry, but it fills no meter and doesn\'t count as a feed', async ($, on) => {
  const saved: Record<string, any> = { feeds: 4, stats: { abra: { food: { value: 90, at: 0 }, happiness: { value: 50, at: 0 } } } }
  await startedWith($, on, saved, 0)
  const answer = await $.command.run({ command: 'pokemon', args: 'feed' })
  expect(answer.text).toMatch(/Abra is already full, so it just nibbles it\.$/)
  const status = await $.command.run({ command: 'pokemon', args: '' })
  expect(status.text).toContain('food 90%, happiness 50%')
  expect(saved.feeds).toBe(4)
})

test('/pokemon sleep slows both meters, even between sessions, and shows in the status', async ($, on) => {
  const full = { value: 100, at: 0 }
  await startedWith($, on, { stats: { abra: { food: full, happiness: full, asleep: true } } }, 8 * HOUR)
  const status = await $.command.run({ command: 'pokemon', args: '' })
  expect(status.text).toContain('food 50%, happiness 83%')
  expect(status.text).toContain('Abra Lv. 5, asleep')
})

test('/pokemon sleep tucks the mon in until Claude starts working, and saves the meters at each switch', async ($, on) => {
  const saved: Record<string, any> = { stats: { abra: { food: { value: 100, at: 0 }, happiness: { value: 100, at: 0 } } } }
  on('turn.start', ($, e) => ({ turnId: e.turnId }))
  const { clock } = await startedWith($, on, saved, 4 * HOUR)
  const tucked = await $.command.run({ command: 'pokemon', args: 'sleep' })
  expect(tucked.text).toContain('falls asleep')
  expect(saved.stats.abra.asleep).toBe(true)
  expect(saved.stats.abra.food).toEqual({ value: 50, at: 4 * HOUR })

  await $.ui.mount({ ...BAND, surface: 'terminal' })
  await clock.advance(60 * 1000)
  expect(saved.stats.abra.asleep).toBe(true)

  await $.turn.start({ text: 'hi', turnId: 't' })
  await clock.advance(100)
  expect(saved.stats.abra.asleep).toBe(false)
  expect(saved.stats.abra.food.at).toBeGreaterThan(4 * HOUR)

  const busy = await $.command.run({ command: 'pokemon', args: 'sleep' })
  expect(busy.text).toContain("can't sleep while Claude is working")
})

test('/pokemon sleep goes by the turn events, not the band\'s isWorking', async ($, on) => {
  const saved: Record<string, any> = {}
  on('turn.start', ($, e) => ({ turnId: e.turnId }))
  on('turn.complete', () => ({ text: '' }))
  await startedWith($, on, saved, 0)
  await $.ui.mount({ ...BAND, surface: 'terminal', props: { ...BAND.props, isWorking: true } })
  const tucked = await $.command.run({ command: 'pokemon', args: 'sleep' })
  expect(tucked.text).toContain('falls asleep')
  await $.command.run({ command: 'pokemon', args: 'sleep' })

  await $.turn.start({ text: 'hi', turnId: 't' })
  const busy = await $.command.run({ command: 'pokemon', args: 'sleep' })
  expect(busy.text).toContain("can't sleep while Claude is working")
  await $.turn.complete({ turnId: 't', answer: 'ok', durationMs: 1000, isAborted: false, usage: null })
  const after = await $.command.run({ command: 'pokemon', args: 'sleep' })
  expect(after.text).toContain('falls asleep')
})

test('a sleeping mon shuts its eyes', async ($, on) => {
  const EYE_WHITE = 0xe8e8f8
  const saved: Record<string, any> = { mon: 'pikachu' }
  await startedWith($, on, saved, 0)
  const awake = await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect(paints((await awake.find({ key: 'pokemon' })).props.cells, EYE_WHITE)).toBe(true)
  await awake.unmount()
  await $.command.run({ command: 'pokemon', args: 'sleep' })
  const asleep = await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect(paints((await asleep.find({ key: 'pokemon' })).props.cells, EYE_WHITE)).toBe(false)
})

test('a sleeping Gengar shuts its eyes, which have no white highlight', async ($, on) => {
  const EYE_PINK = 0xf8a8a0
  await startedWith($, on, { mon: 'gengar' }, 0)
  const awake = await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect(paints((await awake.find({ key: 'pokemon' })).props.cells, EYE_PINK)).toBe(true)
  await awake.unmount()
  await $.command.run({ command: 'pokemon', args: 'sleep' })
  const asleep = await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect(paints((await asleep.find({ key: 'pokemon' })).props.cells, EYE_PINK)).toBe(false)
})

test('shutting the eyes keeps every frame\'s size and palette', { timeoutMs: 30000 }, async () => {
  for (const { rows, palette, shut } of shutFrames()) {
    expect(shut.length).toBe(rows.length)
    for (const [y, row] of shut.entries()) {
      expect(row.length).toBe(rows[y].length)
      for (const letter of row) if (letter !== '.') expect(letter.charCodeAt(0) - 97).toBeLessThan(palette.length)
    }
  }
})

test('every frame of every mon has its eyes marked', async () => {
  expect(shutFrames().filter(({ boxes }) => !Array.isArray(boxes)).map(({ where }) => where)).toEqual([])
})
