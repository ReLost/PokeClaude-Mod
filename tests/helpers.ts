// What the main tests share: the sessions they start, the props they mount, and the
// checks they draw on. Split out so each part of them stays a file the runner finishes
// within its time.
import { expect, mock, test } from './kit.ts'
import { closedEyes, eyesOf } from '../hooks/eyes.js'
import { SPRITES } from '../hooks/frames.js'

export const BAND = {
  plugin: 'pokeclaude-mod',
  component: 'AbovePrompt',
  requestId: 'band',
  viewport: { columns: 120, rows: 40 },
  props: {
    hasSurvey: false,
    isWorking: false,
    maxRows: 20,
    bodyColumns: 120,
    scroll: { offset: 0, bodyRows: 20 },
    view: {},
  },
} as const

export const THEIRS = { type: 'Text', props: {}, children: ['drawn by Claude Code'] }

// The strip is 40 columns. The raster adds 12 empty ones on its left, room for a bubble,
// and 6 under the level and text meters on its right, or 11 under emoji meters.
export const MARGIN = 12
export const STRIP = 40
export const PANEL = 6
export const EMOJI_PANEL = 11
export const RASTER = MARGIN + STRIP + PANEL

export function codePoints(cells: string): number[] {
  const words = new Uint32Array(Uint8Array.fromBase64(cells).buffer)
  return Array.from(words).filter((_, i) => i % 3 === 0)
}

// Whether each cell paints anything: a glyph, or a space on a color of its own
export function paintedCells(cells: string): boolean[] {
  const words = new Uint32Array(Uint8Array.fromBase64(cells).buffer)
  const out: boolean[] = []
  for (let i = 0; i < words.length; i += 3) out.push(words[i] !== 0x20 || words[i + 2] !== 0x01000000)
  return out
}

// Whether any cell paints a given color, as a foreground or a background
export function paints(cells: string, color: number): boolean {
  const words = new Uint32Array(Uint8Array.fromBase64(cells).buffer)
  return Array.from(words).some((w, i) => i % 3 !== 0 && w === color)
}

// Each cell painting one of colors, as cell index and color, joined to compare frames
export function cellsIn(cells: string, colors: number[]): string {
  const words = new Uint32Array(Uint8Array.fromBase64(cells).buffer)
  return Array.from(words).flatMap((w, i) => (i % 3 !== 0 && colors.includes(w) ? [Math.floor(i / 3) + ':' + w] : [])).join(',')
}

// The desktop's Svg draws each pixel as a 4 px square, two pixel rows per band row
export const PIXEL_PX = 4

export function svgOf(element): string {
  return element.props.source
}

// The rightmost strip column that holds part of the sprite, ignoring the meters, in a raster
// columns wide, RASTER unless a big mon widens its strip
export function rightEdge(cells: string, raster = RASTER): number {
  let edge = -1
  paintedCells(cells).forEach((painted, i) => {
    const column = (i % raster) - MARGIN
    if (painted && column >= 0 && column < raster - MARGIN - PANEL) edge = Math.max(edge, column)
  })
  return edge
}

// Fire session.start with the stubs it needs, and collect every blit
export async function started($, on) {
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
  on('store.set', () => ({ value: undefined }))
  on('store.keys', () => ({ value: [] }))
  on('store.delete', () => ({ value: undefined }))
  return { clock, blits }
}

export const SPINNER = {
  plugin: 'pokeclaude-mod',
  component: 'Spinner',
  requestId: 'main',
  viewport: BAND.viewport,
  props: { word: 'Thinking', message: 'Thinking', suffix: '…', mode: 'thinking' },
} as const

// The mean strip column of the cells painting a color, or null when none does
export function meanColumn(cells: string, color: number): number | null {
  const words = new Uint32Array(Uint8Array.fromBase64(cells).buffer)
  const columns: number[] = []
  for (let i = 0; i < words.length; i += 3) {
    if (words[i + 1] === color || words[i + 2] === color) columns.push(((i / 3) % RASTER) - MARGIN)
  }
  return columns.length > 0 ? columns.reduce((a, b) => a + b, 0) / columns.length : null
}

// The bubble outline on a dark theme and on a light one
export const DARK_THEME_BUBBLE = 0xf0f0f0
export const LIGHT_THEME_BUBBLE = 0x4a4a58
export const BUBBLE_OUTLINE = DARK_THEME_BUBBLE
export const ENGINE = { plugin: 'engine', tier: 'core' } as const

// The Zs on the dark theme
export const Z_COLOR = 0xe8e8ff

// Whether any cell paints a berry's body color, as a foreground or a background
export const BERRY_BODIES = [0x4a63d8, 0xf48fb1, 0xd81b60, 0xfdd835]
export function hasBerry(cells: string): boolean {
  const words = new Uint32Array(Uint8Array.fromBase64(cells).buffer)
  return Array.from(words).some((w, i) => i % 3 !== 0 && BERRY_BODIES.includes(w))
}

export const HOUR = 3600 * 1000
// Another session's mark, as an open one keeps it under sessions, for a test whose store another
// session writes: alone, a session looks for none of another's writes
export const anotherSession = (at = 0) => ({ other: { at, place: 'other' } })

// A terminal known to draw Images, which the band tests run in unless they name another
export const GHOSTTY = { TERM_PROGRAM: 'ghostty' }

// Fire session.start with a saved store and a clock set to a given time
export async function startedWith($, on, saved: Record<string, unknown>, now: number, env: Record<string, string> = GHOSTTY, answer: (e: any) => object = () => ({}), hooks: (clock) => void = () => {}) {
  const clock = mock.clock(on, { now })
  const blits: string[] = []
  // Each blit's width in columns, and the blit itself, alongside blits
  const widths: number[] = []
  const sent: any[] = []
  on('ui.render', () => THEIRS)
  on('ui.blit', ($, e) => {
    const value = answer(e)
    if ('deny' in value || e.key !== 'pokemon') return { value }
    blits.push(e.cells ?? e.source.png)
    widths.push(e.columns)
    sent.push(e)
    return { value }
  })
  on('session.start', () => ({ cwd: '/work' }))
  on('session.surfaces', () => ({ value: ['terminal'] }))
  on('env.get', ($, e) => ({ value: env[e.name] }))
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
  hooks(clock)
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
  return { clock, blits, widths, sent }
}

// The lowest pixel row a frame paints, two pixel rows per cell
export function lowestPixel(cells: string): number {
  const words = new Uint32Array(Uint8Array.fromBase64(cells).buffer)
  let lowest = -1
  for (let i = 0; i < words.length; i += 3) {
    const cy = Math.floor(i / 3 / RASTER)
    const solid = words[i] === 0x20 && words[i + 2] !== 0x01000000
    if (solid || words[i] === 0x2584 || (words[i] === 0x2580 && words[i + 2] !== 0x01000000)) lowest = Math.max(lowest, cy * 2 + 1)
    else if (words[i] === 0x2580) lowest = Math.max(lowest, cy * 2)
  }
  return lowest
}

// The columns a mon at home keeps clear on its right, past the empty ones its frames leave:
// the fewest right of its idle and walk frames, or left of a walk frame, mirrored facing left
export function homeGapOf(mon: string): number {
  const { width, variants } = SPRITES[mon]
  const { idle, walk } = variants.default
  const rights = [...idle, ...walk].flatMap(({ rows }) => rows.map((row) => row.search(/[^.]\.*$/)))
  const lefts = walk.flatMap(({ rows }) => rows.map((row) => row.search(/[^.]/)).filter((left) => left >= 0))
  return Math.max(0, 3 - Math.min(width - 1 - Math.max(...rights), ...lefts))
}

// Every frame of every mon with its eyes shut
export function shutFrames() {
  const frames: any[] = []
  for (const [mon, sprite] of Object.entries(SPRITES)) {
    for (const [variant, sheet] of Object.entries(sprite.variants)) {
      for (const view of ['idle', 'walk']) {
        for (const [i, { rows }] of sheet[view].entries()) {
          const boxes = eyesOf(mon, variant, view, i)
          const where = `${mon} ${variant} ${view} ${i}`
          frames.push({ mon, where, rows, palette: sheet.palette, boxes, shut: closedEyes(rows, sheet.palette, boxes) })
        }
      }
    }
  }
  return frames
}

// The frame on screen: the last blit, or the drawn frame while every tick has repeated it
export async function shown(ui, blits: string[]): Promise<string> {
  return blits[blits.length - 1] ?? (await ui.find({ key: 'pokemon' })).props.cells
}

export const ANSWERED = { turnId: 't', answer: 'ok', durationMs: 30000, isAborted: false, reason: 'answer' } as const

// Mons start at Lv. 5, and Lv. n takes n ** 3 XP
export const START_XP = 125

// Collect every toast
export function toastsOf(on): string[] {
  const toasts: string[] = []
  on('ui.toast', ($, e) => {
    // A toast of several, as the mod groups a burst, counts as each of them
    toasts.push(...e.text.split('\n'))
    return { value: undefined }
  })
  return toasts
}

// Every color a blit paints, as a foreground or a background
export function colorsOf(cells: string): Set<number> {
  const words = new Uint32Array(Uint8Array.fromBase64(cells).buffer)
  return new Set(Array.from(words).filter((_, i) => i % 3 !== 0))
}

// An Image's PNG source by chunk type, read without inflating it
export function pngChunks(png: string): Map<string, Uint8Array> {
  const bytes = Uint8Array.fromBase64(png)
  const view = new DataView(bytes.buffer)
  const chunks = new Map<string, Uint8Array>()
  for (let at = 8; at < bytes.length; ) {
    const length = view.getUint32(at)
    chunks.set(String.fromCharCode(...bytes.subarray(at + 4, at + 8)), bytes.subarray(at + 8, at + 8 + length))
    at += 12 + length
  }
  return chunks
}

export function pngSize(png: string): { width: number; height: number } {
  const header = new DataView(pngChunks(png).get('IHDR').slice().buffer)
  return { width: header.getUint32(0), height: header.getUint32(4) }
}

// The opaque colors in an Image's PNG palette
export function imageColors(png: string): Set<number> {
  const chunks = pngChunks(png)
  const palette = chunks.get('PLTE')
  const alpha = chunks.get('tRNS')
  const colors = new Set<number>()
  for (let k = 0; k < palette.length / 3; k++) if (alpha[k] > 0) colors.add((palette[k * 3] << 16) | (palette[k * 3 + 1] << 8) | palette[k * 3 + 2])
  return colors
}

export function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff
  for (const byte of bytes) {
    c ^= byte
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  }
  return (c ^ 0xffffffff) >>> 0
}

export function adler32(bytes: number[]): number {
  let [a, b] = [1, 0]
  for (const byte of bytes) {
    a = (a + byte) % 65521
    b = (b + a) % 65521
  }
  return ((b << 16) | a) >>> 0
}

// Each chunk of a PNG, in order, with whether its CRC matches
export function pngParts(png: string): { type: string; data: Uint8Array; crcOk: boolean }[] {
  const bytes = Uint8Array.fromBase64(png)
  const view = new DataView(bytes.buffer)
  const parts = []
  for (let at = 8; at < bytes.length; ) {
    const length = view.getUint32(at)
    const type = String.fromCharCode(...bytes.subarray(at + 4, at + 8))
    const crcOk = crc32(bytes.subarray(at + 4, at + 8 + length)) === view.getUint32(at + 8 + length)
    parts.push({ type, data: bytes.subarray(at + 8, at + 8 + length), crcOk })
    at += 12 + length
  }
  return parts
}

// A small band lays out like a full-size one, its margin and panel included, at half
// the columns. Abra's 11 rows halve to 6, the full-size scene padded to 12 on top.
export const SMALL = (MARGIN + STRIP + 2 * PANEL) / 2

// The env.get stub for a terminal, by the names TERM_PROGRAM and TERM_PROGRAM_VERSION
export function terminalEnv(on, env: Record<string, string>) {
  on('env.get', ($, e) => ({ value: env[e.name] }))
}

// Start a session with the small size saved, each blit answered by answer
export async function startedSmall($, on, answer: (e: any) => object) {
  const clock = mock.clock(on)
  on('ui.render', () => THEIRS)
  on('ui.blit', ($, e) => ({ value: answer(e) }))
  on('ui.log', () => ({ value: undefined }))
  on('session.start', () => ({ cwd: '/work' }))
  on('session.surfaces', () => ({ value: ['terminal'] }))
  terminalEnv(on, GHOSTTY)
  on('command.register', () => ({ value: undefined }))
  on('store.get', ($, e) => ({ value: e.key === 'size' ? 'small' : undefined }))
  on('store.set', () => ({ value: undefined }))
  on('store.keys', () => ({ value: [] }))
  on('store.delete', () => ({ value: undefined }))
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
  return clock
}

// How many pixels paint a color, two per cell with half blocks
export function pixelCount(cells: string, color: number): number {
  const words = new Uint32Array(Uint8Array.fromBase64(cells).buffer)
  let count = 0
  for (let i = 0; i < words.length; i += 3) {
    const [cp, fg, bg] = [words[i], words[i + 1], words[i + 2]]
    const pair = cp === 0x2580 ? [fg, bg] : cp === 0x2584 ? [bg, fg] : cp === 0x20 ? [bg, bg] : []
    count += pair.filter((c) => c === color).length
  }
  return count
}

// The blit answer of a terminal that draws an Image as its alt, which then gets the small
// band in half blocks
export const DENY_IMAGES = { deny: 'the Image draws its alt here: the terminal draws no placeholder images' }

// The pixel rows a half-block raster columns wide paints in any of colors
export function rowsPainted(cells: string, columns: number, colors: number[]): number {
  const words = new Uint32Array(Uint8Array.fromBase64(cells).buffer)
  const rows = new Set<number>()
  for (let i = 0; i < words.length; i += 3) {
    const [cp, fg, bg] = [words[i], words[i + 1], words[i + 2]]
    const pair = cp === 0x2580 ? [fg, bg] : cp === 0x2584 ? [bg, fg] : cp === 0x20 ? [bg, bg] : []
    const row = Math.floor(i / 3 / columns) * 2
    pair.forEach((c, k) => colors.includes(c) && rows.add(row + k))
  }
  return rows.size
}

// A small band's rows with the home mon alone, as the second mon, and then beside a wild first
export async function smallBattleRows($, on, env: Record<string, string>, [first, second]: [string, string]) {
  const { clock } = await startedWith($, on, { mon: first, size: 'small', wander: false, debug: true }, 0, env)
  const run = async (args: string) => (await $.command.run({ command: 'pokemon', args })).text
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal', props: { ...BAND.props, bodyColumns: 120 } })
  const rows = async () => {
    await clock.advance(200)
    return (await ui.find({ key: 'pokemon' })).props.rows
  }
  const alone = await rows()
  await run(second)
  const home = await rows()
  expect(await run('wild ' + first)).toMatch(/^A wild .+ is on its way\.$/)
  await clock.advance(10000)
  return { alone, home, battle: await rows() }
}

// A wild Snorlax beside Jigglypuff in a 12 row band, which fits only Jigglypuff's 9 at full
// size, as the sprite's columns and rows at home and then in battle
export async function tallFoeShown($, on, surface: 'terminal' | 'desktop') {
  const { clock } = await startedWith($, on, { mon: 'jigglypuff', wander: false, debug: true }, 0)
  const run = async (args: string) => (await $.command.run({ command: 'pokemon', args })).text
  const ui = await $.ui.mount({ ...BAND, surface, props: { ...BAND.props, maxRows: 12 } })
  const shown = async () => {
    await clock.advance(200)
    if (surface === 'terminal') return (await ui.find({ key: 'pokemon' })).props
    const { width, height } = (await ui.find({ type: 'Svg' })).props
    return { columns: width / PIXEL_PX, rows: height / PIXEL_PX / 2 }
  }
  const home = await shown()
  expect(await run('wild snorlax')).toMatch(/^A wild .+ is on its way\.$/)
  await clock.advance(10000)
  return { home, battle: await shown() }
}

// The shell prompt and the pencil in the bubble, the thinking dots, the "!", a Poké Ball's
// red top and white bottom, and the +n label, on the dark theme
export const SHELL_ICON = 0x5fe08a
export const PENCIL_ICON = 0xffc83d
export const DISC_ICON = 0xd4d4e0
export const DOTS = 0x9a9ab0
export const ALERT = 0xff3d3d
export const BALL_TOP = 0xe03030
export const BALL_BOTTOM = 0xf0f0f4
export const PARTY_LABEL = 0xb4b4c8

// Answer every tool call two seconds later on the mocked clock, so a call stays in flight
export function slowTools(on, clock) {
  on('tool.call', async () => {
    await clock.sleep(2000)
    return { result: { stdout: 'ok', stderr: '', interrupted: false } }
  })
}

// Every color the bottom row of cells paints, where a ball rests on the ground
export function groundColors(cells: string): Set<number> {
  const words = Array.from(new Uint32Array(Uint8Array.fromBase64(cells).buffer)).slice(-RASTER * 3)
  return new Set(words.filter((_, i) => i % 3 !== 0))
}

export const SWEAT = 0x6ec8ff
export const REFUSAL = 'The user doesn\'t want to proceed with this tool use. The tool use was rejected (eg. if it was a file edit, the new_string was NOT written to the file).'

// Answer each Bash call as core does: `false` errors, `refused` is turned down at the
// dialog, `blocked` is denied by the permission check, `hooked` by a hook, and the rest run
export function bashTools($, on) {
  on('tool.check', (_, e) => ((e.input as any)?.command === 'blocked' ? { decision: 'deny', reason: 'Bash(blocked) is denied' } : { decision: 'allow' }))
  on('tool.call', { tool: 'Bash' }, async (_, e) => {
    const failed = (text: string) => ({ isError: true as const, result: text, text })
    if (e.command === 'false') return failed('Exit code 1')
    if (e.command === 'refused') return failed(REFUSAL)
    if (e.command === 'hooked') return { deny: 'Not here.' }
    if (e.command === 'blocked') {
      await $.tool.check({ tool: 'Bash', input: { command: e.command }, tool_use_id: e.tool_use_id })
      return failed('Permission to use Bash has been denied.')
    }
    return { result: { stdout: 'ok', stderr: '', interrupted: false } }
  })
}

// The Agent tool starting a subagent, as the engine raises it
export const spawnOf = (id: string) => ({
  tool_use_id: id,
  prompt: 'Count the files',
  description: 'Count files',
  subagentType: 'Explore',
  provider: { plugin: 'engine', tier: 'core' },
  parentModel: 'claude-opus-5-5',
  background: false,
})

// The engine's agent list, with every spawned agent still running
export function runningAgents(on) {
  const ids: string[] = []
  on('agent.spawn', ($, e) => {
    ids.push('agent-' + e.tool_use_id)
    return { model: 'claude-haiku-4-5', agentId: 'agent-' + e.tool_use_id }
  })
  on('agent.list', () => ({ value: ids.map((id) => ({ id, description: 'Count files', type: 'Explore', status: 'running' })) }))
}

// Pikachu's yellow and Charmander's orange, colors Abra and the balls don't paint
export const PIKACHU = 0xf8d050
export const CHARMANDER = 0xf88838
// A box beside Abra: Pikachu at Lv. 12 comes out first, then Charmander at Lv. 8
export const PARTY_BOX = { pikachu: { xp: 12 ** 3 }, charmander: { xp: 8 ** 3 } }
// The band's whole width while a party mon is out: the strip takes all the room
export const FULL = BAND.props.bodyColumns

// The strip columns where a color shows, as a foreground or a background
export function columnsPainting(cells: string, color: number): number[] {
  const words = new Uint32Array(Uint8Array.fromBase64(cells).buffer)
  const columns: number[] = []
  for (let i = 0; i < words.length; i += 3) {
    if (words[i + 1] === color || words[i + 2] === color) columns.push(((i / 3) % RASTER) - MARGIN)
  }
  return columns
}

export const CONFUSION = 0xd88aff

// Diglett's idle GIF, served for every file of a fetched mon
export const GIF = 'R0lGODlhIAAgAIMAAAAAAJh4OHBwcEBAQAAAAEAwEHBIIKioqJggSGgIKMjIyNBAaOhwmAAAAAAAAAAAACH/C05FVFNDQVBFMi4wAwEAAAAh+QQJHgAAACwAAAAAIAAgAAAIiQABCBxIsKDBgwgTKlzIsKHDhxAjSpxIsaLFixgzatzIsaPHjyBDihxJcmKBkyc1FgjAkmUBjCtbtnxpMabMADQrEjCgoKUCAwQsDti50wBQoAMoDhCwM8ECBgsSABWQNOJSAVQJINi6U8CBA1UfLj2AdSgBAljLCph41SvZAWDDKl06IOlShgEBACH5BAkeAAAALAAAAAAgACAAgwAAAHBwcJh4OEBAQEAwEAAAAHBIIKioqJggSGgIKMjIyNBAaOhwmAAAAAAAAAAAAAiLAAEIHEiwoMGDCBMqXMiwocOHECNKnEixosWLGDNq3Mixo8ePIEOKHHmRgEmTGgkIWLmSAEaVLFm6tAgzpoCZFQkYUMBSgQGcFAsYEGpg6FCLA4QmWMBgQYKhAygOCCC0AIKrVQNEjTg1QACdBcL+PHBAa0StAch29Xqg69azXcsOcHtR61yBUxkGBAA7'

// Answers GitHub and PokéAPI the way /pokemon new reads them. gens maps each generation
// to the mons in it, and status, when given, answers every GitHub request.
export function serveMons(on, gens: Record<number, string[]>, { status = 200, types = ['water'] } = {}) {
  const asked: string[] = []
  on('http.fetch', ($, e) => {
    asked.push(e.url)
    const reply = (code: number, body: unknown) => ({ value: { status: code, ok: code < 300, headers: {}, text: JSON.stringify(body) } })
    if (e.url.startsWith('https://pokeapi.co/')) return reply(200, { types: types.map((name) => ({ type: { name } })) })
    if (status !== 200) return reply(status, {})
    const [, gen, name] = e.url.match(/media\/gen(\d)(?:\/([^/]+))?/) ?? []
    if (!name) return reply(200, (gens[Number(gen)] ?? []).map((n) => ({ name: n, type: 'dir' })))
    return gens[Number(gen)]?.includes(name) ? reply(200, { content: GIF, encoding: 'base64' }) : reply(404, {})
  })
  return asked
}

// A store in memory the test can read back, answering $.store as the engine does
export function memoryStore(on, entries: Record<string, unknown> = {}) {
  const held = new Map<string, unknown>(Object.entries(entries))
  on('store.get', ($, e) => ({ value: held.get(e.key) }))
  on('store.set', ($, e) => {
    held.set(e.key, e.value)
    return { value: undefined }
  })
  on('store.keys', () => ({ value: [...held.keys()] }))
  on('store.delete', ($, e) => {
    held.delete(e.key)
    return { value: undefined }
  })
  return held
}

// Starts a session over the store, so its tick loop runs the cross-session sync
export async function startSession($, on) {
  on('ui.render', () => THEIRS)
  on('command.register', () => ({ value: undefined }))
  on('session.start', () => ({ cwd: '/work' }))
  on('session.surfaces', () => ({ value: ['terminal'] }))
  on('env.get', () => ({ value: undefined }))
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
}

// The raster columns painting a color, in a raster width columns wide
export function columnsIn(cells: string, width: number, color: number): number[] {
  const words = new Uint32Array(Uint8Array.fromBase64(cells).buffer)
  const columns: number[] = []
  for (let i = 0; i < words.length; i += 3) {
    if (words[i + 1] === color || words[i + 2] === color) columns.push((i / 3) % width)
  }
  return columns
}

// A color of the foe's palette that the home mon's lacks
export function foeColor(home: string, foe: string, variant = 'default'): number {
  const own = new Set(SPRITES[home].variants.default.palette.map((hex) => hex.toLowerCase()))
  const hex = SPRITES[foe].variants[variant].palette.find((c) => !own.has(c.toLowerCase()))
  return parseInt(hex.slice(1), 16)
}

// A Bug is shiny now and then, as any wild mon is
export const BUG_APPEARED = /^A (shiny )?wild [A-Z][a-z]+ \(Lv\. \d+\) appeared! It crawled out of that failed command\. Fix it to wear it out!$/
export const isHereNow = async ($) => (await $.command.run({ command: 'pokemon', args: '' })).text.includes(', a wild ')

// Fail commands until one calls a Bug, a third of the time each, then let it walk in
export async function calledBug($, clock) {
  for (let k = 0; k < 60 && !(await isHereNow($)); k++) {
    await $.tool.call({ tool: 'Bash', command: 'false' })
    await clock.advance(200)
  }
  await clock.advance(10000)
}

export const HP_GREEN = 0x48c858

// Answer every tool call at once
export function quickTools(on) {
  on('tool.call', () => ({ result: { stdout: 'ok', stderr: '', interrupted: false } }))
}

// Start a session with a wild foe standing in battle. saved is the store itself, so the
// test reads what the session writes.
export async function inBattle($, on, saved: Record<string, any>, foe = 'pidgey') {
  const toasts = toastsOf(on)
  quickTools(on)
  Object.assign(saved, { wander: false, debug: true, ...saved })
  const started = await startedWith($, on, saved, 0)
  const band = await $.ui.mount({ ...BAND, surface: 'terminal' })
  await $.command.run({ command: 'pokemon', args: 'wild ' + foe })
  await started.clock.advance(10000)
  return { ...started, toasts, band }
}

export const movesIn = (toasts: string[]) => toasts.filter((text) => / used .+!$/.test(text))

// The raster as pixel rows, a color or null per pixel, two to a half block cell
export function rasterPixels(cells: string, width: number): (number | null)[][] {
  const words = new Uint32Array(Uint8Array.fromBase64(cells).buffer)
  const rows: (number | null)[][] = []
  const shown = (c: number) => (c === 0x01000000 ? null : c)
  for (let i = 0; i < words.length; i += 3) {
    const [code, fg, bg] = [words[i], words[i + 1], words[i + 2]]
    const cell = i / 3
    const [cx, cy] = [cell % width, Math.floor(cell / width)]
    const [top, bottom] = code === 0x2580 ? [fg, bg] : code === 0x2584 ? [bg, fg] : [bg, bg]
    rows[cy * 2] ??= []
    rows[cy * 2 + 1] ??= []
    rows[cy * 2][cx] = shown(top)
    rows[cy * 2 + 1][cx] = shown(bottom)
  }
  return rows
}

export const WORN = 'Wild Pidgey is worn out! Throw a ball with /pokemon catch.'

// Bank work until the foe in battle is worn out
export async function wearOut($, clock, toasts: string[]) {
  for (let k = 0; k < 6 && !toasts.includes(WORN); k++) {
    await $.tool.call({ tool: 'Read', file_path: '/work/a.ts' })
    await clock.advance(9000)
  }
  expect(toasts).toContain(WORN)
}

export const MINUTE = 60 * 1000
// The mon of the day says so after it, as Nidoran♂ does on the test clock's day
export const APPEARED = /^A (shiny )?wild .+ \(Lv\. \d+\) appeared!( 🌟 The mon of the day!)?$/

// Start a session at an hour in with the band drawn and a turn running, so work can
// bring a wild mon
export async function working($, on, saved: Record<string, any>) {
  const toasts = toastsOf(on)
  quickTools(on)
  on('turn.start', ($, e) => ({ turnId: e.turnId }))
  Object.assign(saved, { wander: false, ...saved })
  const started = await startedWith($, on, saved, HOUR)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  await $.turn.start({ text: 'hi', turnId: 't' })
  const read = async (agentId?: string) => {
    await $.tool.call({ tool: 'Read', file_path: '/work/a.ts', ...(agentId ? { agentId } : {}) })
    await started.clock.advance(100)
  }
  return { ...started, toasts, read }
}

export const EMPTY = { value: 0, at: 0 }
export const FAINTED = 'Abra has fainted. /pokemon revive takes it to a Pokémon Center.'
export const run = async ($, args: string) => (await $.command.run({ command: 'pokemon', args })).text

// What Professor Oak told, as his notes keep it: a terminal's session tells his news in toasts
// once it has settled, so the queue under oakNews empties there
export const oakSaid = (saved) => (saved.oakNotes ?? []).map((note) => note.text)

// The mock clock runs at most 10000 waits per advance, so minutes of ticks and beats go
// in steps of three minutes
export async function advanceMinutes(clock, minutes: number) {
  for (let left = minutes; left > 0; left -= 3) await clock.advance(Math.min(left, 3) * MINUTE)
}

export const PANE = {
  plugin: 'pokeclaude-mod',
  component: 'Pane',
  requestId: 'pokemon',
  viewport: { columns: 200, rows: 50, isFullscreen: true },
  props: {
    title: 'Pokémon',
    isFocused: false,
    bodyColumns: 98,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 46 },
    view: {},
  },
} as const

// Answers the pane calls as a fullscreen terminal does, keeping what was asked
export function paneEngine(on) {
  const opened: any[] = []
  const closed: any[] = []
  on('ui.open', ($, e) => {
    opened.push(e)
    return { value: { isPlaced: true } }
  })
  on('ui.close', ($, e) => {
    closed.push(e)
    return { value: undefined }
  })
  return { opened, closed }
}

// Every element of a drawn tree, and an element's props
export function nodesOf(tree) {
  const nodes: any[] = []
  const walk = (node) => {
    if (!node || typeof node !== 'object') return
    nodes.push(node)
    for (const child of node.children ?? node.props?.children ?? []) walk(child)
  }
  walk(tree)
  return nodes
}
export const propsOf = (node) => node.props ?? node
// The mod's own tree in what a surface draws, the engine's own parts beside it
export function modTree(tree) {
  const mine = nodesOf(tree).find((n) => n.part?.plugin === 'pokeclaude-mod')
  if (!mine) throw new Error("The drawn tree has no node marked part.plugin pokeclaude-mod, as the engine marks the mod's own")
  return mine
}
// The row layer holding the spot that presses press, sized 40 columns, and the column at
// the middle of that spot
export async function spotFor(view, press: string) {
  const layer = nodesOf(await view.drawn()).find((n) => n.type === 'Client' && propsOf(n).props?.spots?.some((s) => s.press === press))
  const key = layer.key ?? propsOf(layer).key
  const spot = propsOf(layer).props.spots.find((s) => s.press === press)
  await view.resize({ columns: 40, rows: 6, in: key })
  return { key, x: Math.floor(((spot.left + spot.right) / 2) * 40) }
}
// A click on the Today strip's line, which strip-client.js takes anywhere along it
export async function unfoldToday(view) {
  const layer = nodesOf(await view.drawn()).find((n) => n.type === 'Client' && propsOf(n).props?.press === 'today-fold')
  const key = layer.key ?? propsOf(layer).key
  await view.pointer({ type: 'down', x: 2, y: 0, button: 'left', in: key })
  await view.pointer({ type: 'up', x: 2, y: 0, button: 'left', in: key })
}
// The rectangles of a path as stampsSvg drew it, each [left, top, width, height], its start
// told as where it stands or as a move from the last one's end
export function rectsOf(d: string) {
  const rects: number[][] = []
  let [x, y] = [0, 0]
  for (const [, move, a, b, width, height] of d.matchAll(/([Mm])(-?\d+) ?(-?\d+)h(\d+)v(\d+)h-\d+/g)) {
    ;[x, y] = move === 'M' ? [+a, +b] : [x + +a, y + +b]
    rects.push([x, y, +width, +height])
    y += +height
  }
  return rects
}

// A picture's pixels as stampsSvg drew it, each 'x,y' with the fill it shows: its colors are
// painted one over another, so a pixel shows the last to cover it
export function paintedOf(svg: string) {
  const painted = new Map<string, string>()
  for (const [, fill, d] of svg.matchAll(/<path fill="([^"]+)" d="([^"]*)"\/>/g))
    for (const [left, top, width, height] of rectsOf(d))
      for (let y = top; y < top + height; y++) for (let x = left; x < left + width; x++) painted.set(x + ',' + y, fill)
  return painted
}
// How many of a picture's pixels show a color
export const paintedIn = (svg: string, color: string) => [...paintedOf(svg).values()].filter((fill) => fill === color).length

export async function clickSpot(view, press: string) {
  const { key, x } = await spotFor(view, press)
  await view.pointer({ type: 'down', x, y: 3, button: 'left', in: key })
  await view.pointer({ type: 'up', x, y: 3, button: 'left', in: key })
}
