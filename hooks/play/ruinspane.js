// The Ruins of Alph atop Professor Elm's tab: the scene, its hour and weather, the chambers awake
// or sealed, a niche open behind each wall whose word is read, and the letters you caught floating
// over the grass, and the dig site, its helper digging there; under it how far the Ruins are read,
// a chamber picked by its door or its button, that chamber's wall with its word in Unown, and the
// dig: how far to the next find, its helper picked, and what it found. In a terminal, the same in
// words.
import { DESKTOP_CELL_PX, TICK_MS } from '../constants.js'
import { buttonsClient, FRAME_GOLD, FRAME_GREY, radioButtons } from '../clients.js'
import { fullDate } from '../dates.js'
import { itemName, t } from '../i18n.js'
import { displayName } from '../names.js'
import { ORNAMENT_SIZE, ornamentSvg } from '../room-art.js'
import { layerOf, ORNAMENT_NAMES, ORNAMENTS } from '../ruinsdig.js'
import { CHAMBERS, DIG_LOOP_S, digSvg, FLOATING_MOST, RUINS_SIZE, ruinsRoom, WALL_SIZE, wallSvg } from '../ruins-art.js'
import { STONE } from '../alph-art.js'
import { floatingLetters, panelOf, ruinsOpen, wordCaught, wordOf, WORDS, wordSoFar, wordsOf } from '../ruins.js'
import { S } from '../state.js'
import { LETTERS, lettersCaught, panelOpen } from '../unown.js'
import { isRaining, skyOf } from '../weather.js'
import { elmShows, readAlph, riddleShown } from './alph.js'
import { panelCluesOf } from './unown.js'
import { COULD_HELP, digLines, digText, digView, helperLabel, helperLine, REGISTER_SORTS, registerFull, registerHead, registerLines } from './ruinsdig.js'
import { frameUndrawn, pictureGrid, roomLayers, tabChangedAlone } from './panes.js'
import { ELM_PANE_ID } from './paneids.js'
import { ALPH_WORDS_KEY } from '../storekeys.js'

// The scene moves on a frame every RUINS_FRAME_TICKS while the tab is open, its letters bobbing
const RUINS_FRAME_TICKS = 2000 / TICK_MS
// A wall drawn at most this many CSS pixels a pixel
const WALL_PX = 3
const SANDSTONE = '#' + STONE.toString(16).padStart(6, '0')
const DOOR_PRESS = 'ruins-door:'

// What the tab shows, read from the save: Elm's riddle and puzzle, the Report, a preview's in its
// place, the words read, and the dig
export async function ruinsData($, withClues = false) {
  await readAlph($)
  S.alphWords = wordsOf(await $.store.get(ALPH_WORDS_KEY))
  return { report: S.unownPreview ?? S.unown, words: S.alphWords, dig: await digView($), clues: withClues ? await panelCluesOf($) : null }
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
  return {
    frame: Math.floor(S.tick / RUINS_FRAME_TICKS),
    sky: skyOf(S.nowMs),
    rain: isRaining(),
    chambers: Object.fromEntries(WORDS.map(({ mon, word }) => [mon, { awake: awakeOf(mon, data.report), read: Boolean(data.words[word]) }])),
    letters: floatingLetters(data.report, S.nowMs, FLOATING_MOST),
    layer: layerOf(data.dig.found),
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
const SHARE_PLACES = 4
const share = (n, of) => Number((n / of).toFixed(SHARE_PLACES))
function doorSpots() {
  const [w, h] = RUINS_SIZE
  return CHAMBERS.map(({ mon, at: [x, y], size: [wide, tall] }) => ({
    press: DOOR_PRESS + mon,
    left: share(x, w),
    right: share(x + wide, w),
    top: share(y, h),
    bottom: share(y + tall, h),
    card: [t('🗿 The {chamber} chamber: click to see its wall', { chamber: displayName(mon) })],
  }))
}

const statusLine = (data, scene) =>
  t('🔤 Letters {letters}/{all} · 🚪 Chambers awake {awake}/{chambers} · 📜 Words read {read}/{chambers}', {
    letters: lettersCaught(data.report),
    all: LETTERS.length,
    awake: Object.values(scene.chambers).filter((chamber) => chamber.awake).length,
    read: Object.values(scene.chambers).filter((chamber) => chamber.read).length,
    chambers: WORDS.length,
  })

// The scene, columns wide, a whole number of CSS pixels a pixel; the helper digging moves on its
// own, its loop begun where the clock has it as the tab's data is read, and the same picture kept
// through the scene's frames, so they never start its loop over
function digPicture(data) {
  if (S.ruinsDigDrawn?.data !== data) S.ruinsDigDrawn = { data, svg: data.dig.helper ? digSvg(data.dig.helper, -((S.nowMs / 1000) % DIG_LOOP_S).toFixed(2)) : null }
  return S.ruinsDigDrawn.svg
}
export function ruinsPicture(elements, data, columns) {
  const room = ruinsRoom(ruinsScene(data))
  S.ruinsSent = room
  const dig = digPicture(data)
  return elements.Box({ alignSelf: 'center', children: [roomLayers(elements, { ...room, dig }, { alt: t('The Ruins of Alph'), columns, size: RUINS_SIZE, touch: { key: 'ruins-doors', spots: doorSpots() } })] })
}

// Under the scene: how far the Ruins are read, the chambers' buttons, each in its frame, the one
// picked in gold, and the wall picked
export function ruinsSection(elements, data, columns) {
  const { Box, Text } = elements
  const scene = ruinsScene(data)
  const picked = wordOf(S.ruinsWall) ? S.ruinsWall : null
  const choices = WORDS.map(({ mon }) => ({ key: DOOR_PRESS + mon, label: displayName(mon), ...(mon === picked ? { frame: FRAME_GOLD, variant: 'primary' } : { frame: FRAME_GREY }) }))
  return Box({
    flexDirection: 'column',
    gap: 1,
    children: [
      Text({ dimColor: true, children: [statusLine(data, scene)] }),
      Box({ flexDirection: 'column', children: [buttonsClient(elements, 'ruins-walls', choices), ...(picked ? [] : [Text({ dimColor: true, children: [t("Click a chamber's door, or its button, to see its wall.")] })])] }),
      ...(picked ? [wallSection(elements, data, scene, picked, columns)] : []),
      digSection(elements, data.dig),
      ...(Object.keys(data.dig.ornaments).length > 0 ? [ornamentsSection(elements, data.dig.ornaments)] : []),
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

// The register of the kinds that dig in a frame of its own, as the Unown Report, folded under its
// head until clicked open, sorted as picked with radio buttons, gold once every kind is in it
const SORT_PRESS = 'ruins-diggers-sort:'
const SORT_LABELS = { dex: '📖 Pokédex', power: '⛏️ Power', stamina: '💪 Stamina', rest: '😴 Rest', knack: '🎯 Knack', rank: '🏅 Rank' }
export function registerSection(elements, dig) {
  const { Box, Text } = elements
  const fold = buttonsClient(elements, 'ruins-diggers-fold', [{ key: 'ruins-diggers-fold', label: (S.ruinsDiggersOpen ? '▾ ' : '▸ ') + registerHead(dig), plain: true, bold: true }])
  const sorts = REGISTER_SORTS.map((by) => ({ key: SORT_PRESS + by, label: t(SORT_LABELS[by]) }))
  const sortRow = [Text({ dimColor: true, children: [t('Sort by:')] }), buttonsClient(elements, 'ruins-diggers-sort', radioButtons(sorts, SORT_PRESS + S.ruinsDiggersSort))]
  const lines = S.ruinsDiggersOpen ? [...sortRow, ...registerLines(dig, S.ruinsDiggersSort).map((line, i) => Text({ dimColor: i === 0, children: [line] }))] : []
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
  return [soFar, t('Catch the letters still missing, and the wall reads itself whole. Something waits behind it.')]
}
function wallSection(elements, data, scene, mon, columns) {
  const { Box, Svg, Text } = elements
  const entry = wordOf(mon)
  const width = Math.min(WALL_SIZE[0] * WALL_PX, Math.max(1, columns - 4) * DESKTOP_CELL_PX)
  const height = Math.round((width * WALL_SIZE[1]) / WALL_SIZE[0])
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

// In a terminal: how far, and each chamber's word as read so far, sealed, or read
export function ruinsText(data) {
  const scene = ruinsScene(data)
  const chamber = ({ mon, word }) => {
    const state = data.words[word] ? word.toUpperCase() + ' ✓' : scene.chambers[mon].awake ? wordSoFar(word, data.report) : t('sealed')
    return '  ' + t('The {chamber} chamber', { chamber: displayName(mon) }) + ': ' + state
  }
  const riddle = elmShows() && riddleShown() ? [t("Professor Elm's riddle waits: /pokemon unown read shows it.")] : []
  return [t('🗿 The Ruins of Alph'), statusLine(data, scene), ...WORDS.map(chamber), ...riddle, '', digText(data.dig)].join('\n')
}
