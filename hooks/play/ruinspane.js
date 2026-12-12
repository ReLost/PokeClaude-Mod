// The Ruins of Alph atop Professor Elm's tab: the scene, its hour and weather, the chambers awake
// or sealed, a niche open behind each wall whose word is read, and the letters you caught floating
// over the grass, or spelling a word in the sky, the dig site, its helper digging there, and the
// inner chamber's entrance; under it how far the Ruins are read, a chamber picked by its door or its
// button, that chamber's wall with its word in Unown, or the inner chamber's with its niches and
// relief, the dig: how far to the next find, its helper picked, and what it found, and the
// researchers' notebook. In a terminal, the same in words.
import { DESKTOP_CELL_PX, TICK_MS } from '../constants.js'
import { buttonsClient, FRAME_GOLD, FRAME_GREY, radioButtons } from '../clients.js'
import { fullDate } from '../dates.js'
import { itemName, t } from '../i18n.js'
import { displayName } from '../names.js'
import { ORNAMENT_SIZE, ornamentSvg } from '../room-art.js'
import { isMosaicWhole, layerOf, MOSAIC_LAYER, ORNAMENT_NAMES, ORNAMENTS } from '../ruinsdig.js'
import { CHAMBERS, CIRCLING, FLOATING_MOST, INNER_DOOR, INNER_SIZE, innerWallSvg, MOSAIC_SIZE, mosaicSvg, movingSvg, RUINS_SIZE, ruinsRoom, WALL_SIZE, wallSvg } from '../ruins-art.js'
import { STONE } from '../alph-art.js'
import { isMoonNight } from '../moon.js'
import { floatingLetters, INNER_CHAMBER, innerState, panelOf, ruinsOpen, wordCaught, wordLetters, wordOf, WORDS, wordSoFar, wordsOf } from '../ruins.js'
import { S } from '../state.js'
import { hasGlyph, lettersCaught, panelOpen, reportGlyphs, SIGNS } from '../unown.js'
import { isRaining, skyOf } from '../weather.js'
import { elmShows, readAlph, riddleDone, riddleShown } from './alph.js'
import { panelCluesOf } from './unown.js'
import { COULD_HELP, digLines, digText, digView, helperLine, mosaicHead, registerFull, registerHead, registerParts } from './ruinsdig.js'
import { helperLabel, REGISTER_SORTS, registerRows } from './jobs.js'
import { roleSection, roleWords } from './jobroles.js'
import { readerRoles, readersOn, RUINS_BOARD } from './ruinswork.js'
import { notebookSection, notebookText, readNotebook, skyLine, skyNow } from './ruinsnotes.js'
import { boxSpot, frameUndrawn, pictureGrid, roomLayers, tabChangedAlone } from './panes.js'
import { ELM_PANE_ID } from './paneids.js'
import { ALPH_WORDS_KEY } from '../storekeys.js'

// The scene moves on a frame every RUINS_FRAME_TICKS while the tab is open, its letters bobbing
const RUINS_FRAME_TICKS = 2000 / TICK_MS
// A wall drawn at most this many CSS pixels a pixel
const WALL_PX = 3
const SANDSTONE = '#' + STONE.toString(16).padStart(6, '0')
const DOOR_PRESS = 'ruins-door:'

// What the tab shows, read from the save: Elm's riddle and puzzle, the Report, a preview's in its
// place, the words read, the dig, the readers, and the notebook
export async function ruinsData($, withClues = false) {
  await readAlph($)
  S.alphWords = wordsOf(await $.store.get(ALPH_WORDS_KEY))
  return { report: S.unownPreview ?? S.unown, words: S.alphWords, dig: await digView($), readers: readersOn() ? await readerRoles($) : [], notebook: await readNotebook($), clues: withClues ? await panelCluesOf($) : null }
}
// The same kept between the scene's frames, read again only once the tab is drawn for another
// reason: its draws counted, less those the frames made
export async function ruinsDataHeld($) {
  const key = S.paneVersion + ' ' + ((S.tabDraws.get(ELM_PANE_ID) ?? 0) - S.ruinsFrames)
  if (S.ruinsHeld?.key !== key) S.ruinsHeld = { key, data: await ruinsData($, S.ruinsReportOpen) }
  return S.ruinsHeld.data
}

const awakeOf = (mon, report) => panelOpen(panelOf(mon), S.caughtKinds, report)
function ruinsScene(data) {
  const word = skyNow(data.report)
  return {
    frame: Math.floor(S.tick / RUINS_FRAME_TICKS),
    sky: skyOf(S.nowMs),
    rain: isRaining(),
    chambers: Object.fromEntries(WORDS.map(({ mon, word }) => [mon, { awake: awakeOf(mon, data.report), read: Boolean(data.words[word]) }])),
    letters: floatingLetters(data.report, S.nowMs, FLOATING_MOST),
    word,
    moon: isMoonNight(S.nowMs, skyOf(S.nowMs)),
    layer: layerOf(data.dig.found),
    mosaic: data.dig.mosaic.map(({ piece }) => piece),
    inner: innerState(data.report),
    // The reader steps out of a word of two rows, which spans the sky where it floats
    reader: Boolean(S.readerWorking) && !(word?.rows.length > 1),
  }
}

// Each frame while the tab is open on the desktop: the scene drawn again, the picture's alone,
// once what it shows has changed
export function stepRuins() {
  if (!S.desktopOn || !S.openTabs.has(ELM_PANE_ID) || S.tick % RUINS_FRAME_TICKS !== 0 || !ruinsOpen()) return
  const data = S.ruinsHeld?.data
  if (!data) return
  // A frame asked for and not drawn yet holds the next back a while
  if (frameUndrawn(S.ruinsDrawnAt, S.ruinsAskedAt)) return
  const room = ruinsRoom(ruinsScene(data))
  if (room.back === S.ruinsSent?.back && room.front === S.ruinsSent?.front && room.light === S.ruinsSent?.light && room.glow === S.ruinsSent?.glow) return
  S.ruinsSent = room
  S.ruinsFrames += 1
  S.ruinsAskedAt = S.tick
  tabChangedAlone(ELM_PANE_ID)
}

// The chambers as spots for a click, shares of the picture
const INNER_CARDS = {
  sealed: "🗿 A stone slab with Unown's eye carved in it",
  open: '🗿 The inner chamber: click to see its wall',
  done: '🗿 The inner chamber: click to see its wall',
}
function doorSpots(scene) {
  const spot = (mon, [x, y], [wide, tall], card) => boxSpot(DOOR_PRESS + mon, [x, y, wide, tall], RUINS_SIZE, [card])
  return [
    ...CHAMBERS.map(({ mon, at, size }) => spot(mon, at, size, t('🗿 The {chamber} chamber: click to see its wall', { chamber: displayName(mon) }))),
    spot(INNER_CHAMBER, INNER_DOOR.at, INNER_DOOR.size, t(INNER_CARDS[scene.inner])),
  ]
}

const statusLine = (data, scene) =>
  t('🔤 Letters {letters}/{all} · 🚪 Chambers awake {awake}/{chambers} · 📜 Words read {read}/{chambers}', {
    letters: lettersCaught(data.report),
    all: reportGlyphs(data.report).length,
    awake: Object.values(scene.chambers).filter((chamber) => chamber.awake).length,
    read: Object.values(scene.chambers).filter((chamber) => chamber.read).length,
    chambers: WORDS.length,
  })

// The scene, columns wide, a whole number of CSS pixels a pixel; the helper digging and the reader
// move on their own, their loops begun where the clock has them as the tab's data is read, and the
// same picture kept through the scene's frames, so they never start their loops over; the reader
// has the floating letters circling it, none while they spell a word or parade under the moon
function movingPicture(data, scene) {
  const reader = scene.reader ? S.readerWorking : null
  const letters = !reader || scene.word || scene.moon ? [] : scene.letters.slice(0, CIRCLING)
  const key = JSON.stringify([data.dig.helper, reader, letters])
  if (S.ruinsDigDrawn?.data !== data || S.ruinsDigDrawn.key !== key) S.ruinsDigDrawn = { data, key, svg: movingSvg({ digger: data.dig.helper, reader, letters }, S.nowMs / 1000) }
  return S.ruinsDigDrawn.svg
}
export function ruinsPicture(elements, data, columns) {
  const scene = ruinsScene(data)
  const room = ruinsRoom(scene)
  S.ruinsSent = room
  return elements.Box({ alignSelf: 'center', children: [roomLayers(elements, { ...room, moving: movingPicture(data, scene) }, { alt: t('The Ruins of Alph'), columns, size: RUINS_SIZE, touch: { key: 'ruins-doors', spots: doorSpots(scene) } })] })
}

// Under the scene: how far the Ruins are read, the chambers' buttons, each in its frame, the one
// picked in gold, the inner chamber's on a row of its own, framed in its own color between
// trophies, the reward it is, and the wall picked; the trophies stand outside its frame, as the
// desktop may draw an emoji wider than counted, which would push the frame's side out of sight
const FRAME_INNER = 'merged'
const INNER_TROPHIES = ['✨ 🏆', '🏆 ✨']
const doorButton = (mon, label, picked, frame) => ({ key: DOOR_PRESS + mon, label, ...(mon === picked ? { frame: FRAME_GOLD, variant: 'primary' } : { frame }) })
export function ruinsSection(elements, data, columns) {
  const { Box, Text } = elements
  const scene = ruinsScene(data)
  const picked = wordOf(S.ruinsWall) || S.ruinsWall === INNER_CHAMBER ? S.ruinsWall : null
  const choices = WORDS.map(({ mon }) => doorButton(mon, displayName(mon), picked, FRAME_GREY))
  const [before, after] = INNER_TROPHIES
  const inner = scene.inner === 'sealed' ? [] : [buttonsClient(elements, 'ruins-inner', [{ text: before }, doorButton(INNER_CHAMBER, t('Inner chamber'), picked, FRAME_INNER), { text: after }])]
  const wall = picked === INNER_CHAMBER ? innerSection(elements, data, scene, columns) : picked ? wallSection(elements, data, scene, picked, columns) : null
  return Box({
    flexDirection: 'column',
    gap: 1,
    children: [
      Text({ dimColor: true, children: [statusLine(data, scene)] }),
      Box({ flexDirection: 'column', children: [buttonsClient(elements, 'ruins-walls', choices), ...inner, ...(picked ? [] : [Text({ dimColor: true, children: [t("Click a chamber's door, or its button, to see its wall.")] })])] }),
      ...(wall ? [wall] : []),
      digSection(elements, data.dig),
      ...data.readers.map((view) => roleSection(elements, RUINS_BOARD, view, { open: Boolean(S.readersRegisterOpen[view.role]), sort: S.readersRegisterSort[view.role] ?? 'dex' })),
      ...(Object.keys(data.dig.ornaments).length > 0 ? [ornamentsSection(elements, data.dig.ornaments)] : []),
      ...(layerOf(data.dig.found) === MOSAIC_LAYER ? [mosaicSection(elements, data.dig.mosaic, columns)] : []),
      notebookSection(elements, data.notebook),
    ],
  })
}

// The dig site: how far to the next find, how the helpers are picked with its radio buttons, by
// hand each one that may help with its own, the one digging and its strength, or what could help,
// and the latest finds; the layer dug and what it favours under how far
const DIG_PRESS = 'ruins-dig:'
const MODE_PRESS = 'ruins-mode:'
function digSection(elements, dig) {
  const { Box, Text } = elements
  const modes = [
    { key: MODE_PRESS + 'auto', label: t('🔄 Take turns by themselves') },
    { key: MODE_PRESS + 'manual', label: t('✋ Picked by hand') },
    { key: MODE_PRESS + 'none', label: t('🚫 No helper') },
  ]
  const picks = dig.helpers.map((helper) => ({ key: DIG_PRESS + helper.name, label: helperLabel(helper) }))
  const helperNow = helperLine(dig)
  const [progress, layer, favours, latest] = digLines(dig)
  return Box({
    flexDirection: 'column',
    borderStyle: 'round',
    borderColor: SANDSTONE,
    paddingX: 1,
    children: [
      Text({ bold: true, children: [t('⛏️ The dig site')] }),
      Text({ children: [progress] }),
      Text({ children: [layer] }),
      Text({ dimColor: true, children: [favours] }),
      dig.helpers.length > 0 ? buttonsClient(elements, 'ruins-mode', radioButtons(modes, MODE_PRESS + dig.mode)) : Text({ dimColor: true, children: [t(COULD_HELP)] }),
      ...(dig.mode === 'manual' && dig.helpers.length > 0 ? [buttonsClient(elements, 'ruins-dig', radioButtons(picks, DIG_PRESS + (dig.picked ?? '')))] : []),
      ...(helperNow ? [Text({ children: [helperNow] })] : []),
      Text({ children: [latest] }),
    ],
  })
}

// The ornaments dug up, from the first, in a frame of their own folded under its head until clicked
// open: each in its colors with its name, those still to dig up in shadow, gold once all are found
const ORNAMENTS_ACROSS = 4
const ORNAMENT_PX = 8
const ORNAMENT_SHADE = 0x4a4a5c
function ornamentsSection(elements, ornaments) {
  const { Box, Text } = elements
  const full = ORNAMENTS.every((key) => ornaments[key])
  const head = '🏺 ' + t('Ancient ornaments {n}/{all}', { n: Object.keys(ornaments).length, all: ORNAMENTS.length }) + (full ? ' ✓' : '')
  const fold = buttonsClient(elements, 'ruins-ornaments-fold', [{ key: 'ruins-ornaments-fold', label: (S.ruinsOrnamentsOpen ? '▾ ' : '▸ ') + head, plain: true, bold: true }])
  const cell = (key) => {
    const name = ornaments[key] ? t(ORNAMENT_NAMES[key]) : '?'
    return { key, svg: ornamentSvg(key, ornaments[key] ? null : ORNAMENT_SHADE), size: ORNAMENT_SIZE.map((n) => n * ORNAMENT_PX), alt: name, lines: [name], off: true }
  }
  const gallery = S.ruinsOrnamentsOpen ? [pictureGrid(elements, ORNAMENTS.map(cell), ORNAMENTS_ACROSS, 'ruins-ornaments'), Text({ dimColor: true, children: [t('Each one found stands in the glass case in your room too.')] })] : []
  return Box({ flexDirection: 'column', borderStyle: 'round', borderColor: full ? FRAME_GOLD : FRAME_GREY, paddingX: 1, children: [fold, ...gallery] })
}

// The mosaic on the ancient floor, from the time the pit reaches it, in a frame of its own folded
// under its head until clicked open: the pieces uncovered in their colors, the rest in shadow, gold
// once it's whole
const MOSAIC_PX = 6
function mosaicSection(elements, mosaic, columns) {
  const { Box, Svg, Text } = elements
  const whole = isMosaicWhole(mosaic)
  const head = mosaicHead(mosaic)
  const fold = buttonsClient(elements, 'ruins-mosaic-fold', [{ key: 'ruins-mosaic-fold', label: (S.ruinsMosaicOpen ? '▾ ' : '▸ ') + head, plain: true, bold: true }])
  const note = whole ? t('The whole mosaic is uncovered: an Unown eye between the waves, a sun at each end.') : t('Each find on the ancient floor uncovers a piece of it.')
  const picture = S.ruinsMosaicOpen ? [Svg({ source: mosaicSvg(mosaic.map(({ piece }) => piece)), alt: head, ...wallPx(MOSAIC_SIZE, columns, MOSAIC_PX) }), Text({ dimColor: true, children: [note] })] : []
  return Box({ flexDirection: 'column', borderStyle: 'round', borderColor: whole ? FRAME_GOLD : FRAME_GREY, paddingX: 1, children: [fold, ...picture] })
}

// The register of the kinds that dig in a frame of its own, as the Unown Report, folded under its
// head until clicked open, sorted as picked with radio buttons, the one digging framed in it, gold
// once every kind is in it
const SORT_PRESS = 'ruins-diggers-sort:'
const SORT_LABELS = { dex: '📖 Pokédex', power: '⛏️ Power', stamina: '💪 Stamina', rest: '😴 Rest', knack: '🎯 Knack', rank: '🏅 Rank' }
export function registerSection(elements, dig) {
  const { Box, Text } = elements
  const fold = buttonsClient(elements, 'ruins-diggers-fold', [{ key: 'ruins-diggers-fold', label: (S.ruinsDiggersOpen ? '▾ ' : '▸ ') + registerHead(dig), plain: true, bold: true }])
  const sorts = REGISTER_SORTS.map((by) => ({ key: SORT_PRESS + by, label: t(SORT_LABELS[by]) }))
  const sortRow = [Text({ dimColor: true, children: [t('Sort by:')] }), buttonsClient(elements, 'ruins-diggers-sort', radioButtons(sorts, SORT_PRESS + S.ruinsDiggersSort))]
  const lines = S.ruinsDiggersOpen ? [...sortRow, ...registerRows(elements, registerParts(dig, S.ruinsDiggersSort))] : []
  return Box({ flexDirection: 'column', borderStyle: 'round', borderColor: registerFull(dig) ? FRAME_GOLD : FRAME_GREY, paddingX: 1, children: [fold, ...lines] })
}

// A chamber's wall: its word in Unown, the letters you caught lit, as read so far, and sealed,
// filling, or read with what its niche held
const itemsWords = (items) => Object.entries(items).map(([item, n]) => itemName(item) + (n > 1 ? ' ×' + n : '')).join(', ')
function wallLines(data, scene, entry) {
  const { mon, word } = entry
  const soFar = t('The wall reads: {word}', { word: wordSoFar(word, data.report) })
  if (data.words[word]) {
    return [
      soFar,
      t('Read on {date}. A niche opened behind it, holding {items}.', { date: fullDate(new Date(data.words[word])), items: itemsWords(entry.items) }),
      ...(entry.carving ? [t('A carving of Ho-Oh came with them; it hangs in your room now.')] : []),
    ]
  }
  if (!scene.chambers[mon].awake) {
    return [soFar, t('Sealed. Its panel wakes once you catch {mon}.', { mon: displayName(mon) })]
  }
  if (wordLetters(word).every((letter) => hasGlyph(data.report, letter))) return [soFar, t('Every letter is caught: the wall reads itself in a moment.')]
  return [soFar, t('Catch the letters still missing, and the wall reads itself whole. Something waits behind it.')]
}
// A picture's width and height in CSS pixels, at most px a pixel, within the columns
function wallPx(size, columns, px = WALL_PX) {
  const width = Math.min(size[0] * px, Math.max(1, columns - 4) * DESKTOP_CELL_PX)
  return { width, height: Math.round((width * size[1]) / size[0]) }
}
function wallSection(elements, data, scene, mon, columns) {
  const { Box, Svg, Text } = elements
  const entry = wordOf(mon)
  const { width, height } = wallPx(WALL_SIZE, columns)
  return Box({
    flexDirection: 'column',
    borderStyle: 'round',
    borderColor: data.words[entry.word] ? FRAME_GOLD : SANDSTONE,
    paddingX: 1,
    children: [
      Text({ bold: true, children: [t('🗿 The {chamber} chamber', { chamber: displayName(mon) })] }),
      Svg({ source: wallSvg(entry.word, wordCaught(entry.word, data.report)), alt: wordSoFar(entry.word, data.report), width, height }),
      ...wallLines(data, scene, entry).map((line) => Text({ children: [line] })),
    ],
  })
}

// The inner chamber's wall: its two niches, each lit once its sign is caught, over the sealed
// stone, or the relief uncovered; sealed itself till the 26 are in, a slab that won't budge
const signsSoFar = (report) => SIGNS.map((sign) => (hasGlyph(report, sign) ? sign : '·')).join(' ')
function innerLines(data, scene) {
  if (scene.inner === 'sealed') return [t("A stone slab set in the grass, Unown's eye carved in it. It won't budge. Perhaps with every letter of the Unown Report caught...")]
  if (scene.inner === 'open') return [t('The niches hold: {signs}', { signs: signsSoFar(data.report) }), t("Two niches over a stone sealed with Unown's eye: the ! and the ? belong in them. Professor Elm's radio signal brings them, and now and then one turns up wild.")]
  return [t('The niches hold: {signs}', { signs: signsSoFar(data.report) }), t('The stone fell away from a relief of an old legend from far to the south: a titan of the land, who raised the continents under a blazing sun; a titan of the sea, who swelled the oceans with endless rain; and above them both, a great serpent of the sky, come down to end their clash. Professor Birch of Hoenn wrote to Professor Elm about it.')]
}
function innerSection(elements, data, scene, columns) {
  const { Box, Svg, Text } = elements
  const picture = scene.inner === 'sealed' ? [] : [Svg({ source: innerWallSvg(SIGNS.filter((sign) => hasGlyph(data.report, sign))), alt: t('The inner chamber'), ...wallPx(INNER_SIZE, columns) })]
  return Box({
    flexDirection: 'column',
    borderStyle: 'round',
    borderColor: scene.inner === 'done' ? FRAME_GOLD : SANDSTONE,
    paddingX: 1,
    children: [Text({ bold: true, children: [t('🗿 The inner chamber')] }), ...picture, ...innerLines(data, scene).map((line) => Text({ children: [line] }))],
  })
}

// In a terminal: how far, each chamber's word as read so far, sealed, or read, the inner chamber's
// niches once it's open, a word in the sky, the dig, and the notebook's latest entry
export function ruinsText(data) {
  const scene = ruinsScene(data)
  const chamber = ({ mon, word }) => {
    const state = data.words[word] ? word.toUpperCase() + ' ✓' : scene.chambers[mon].awake ? wordSoFar(word, data.report) : t('sealed')
    return '  ' + t('The {chamber} chamber', { chamber: displayName(mon) }) + ': ' + state
  }
  const inner = scene.inner === 'sealed' ? [] : ['  ' + t('The inner chamber') + ': ' + signsSoFar(data.report) + (scene.inner === 'done' ? ' ✓' : '')]
  const riddle = !elmShows() ? [] : riddleDone() ? [t("Professor Elm's riddle is done for this week; a new one comes on Monday.")] : riddleShown() ? [t("Professor Elm's riddle waits: /pokemon unown read shows it.")] : []
  const sky = scene.word ? [skyLine(scene.word)] : []
  const readers = data.readers.flatMap((view) => ['', ...roleWords(RUINS_BOARD, view)])
  return [t('🗿 The Ruins of Alph'), statusLine(data, scene), ...WORDS.map(chamber), ...inner, ...sky, ...riddle, '', digText(data.dig), ...readers, '', notebookText(data.notebook)].join('\n')
}
