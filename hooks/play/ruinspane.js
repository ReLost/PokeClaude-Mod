// The Ruins of Alph atop Professor Elm's tab: the scene, its hour and weather, the chambers awake
// or sealed, a niche open behind each wall whose word is read, and the letters you caught floating
// over the grass; under it how far the Ruins are read, a chamber picked by its door or its button,
// and that chamber's wall with its word in Unown. In a terminal, the same in words.
import { DESKTOP_CELL_PX, TICK_MS } from '../constants.js'
import { buttonsClient, FRAME_GOLD, radioButtons } from '../clients.js'
import { fullDate } from '../dates.js'
import { itemName, t } from '../i18n.js'
import { displayName } from '../names.js'
import { CHAMBERS, FLOATING_MOST, RUINS_SIZE, ruinsRoom, WALL_SIZE, wallSvg } from '../ruins-art.js'
import { STONE } from '../alph-art.js'
import { floatingLetters, panelOf, ruinsOpen, wordCaught, wordOf, WORDS, wordSoFar, wordsOf } from '../ruins.js'
import { S } from '../state.js'
import { LETTERS, lettersCaught, panelOpen } from '../unown.js'
import { isRaining, skyOf } from '../weather.js'
import { elmShows, readAlph, riddleShown } from './alph.js'
import { panelCluesOf } from './unown.js'
import { frameUndrawn, roomLayers, tabChangedAlone } from './panes.js'
import { ELM_PANE_ID } from './paneids.js'
import { ALPH_WORDS_KEY } from '../storekeys.js'

// The scene moves on a frame every RUINS_FRAME_TICKS while the tab is open, its letters bobbing
const RUINS_FRAME_TICKS = 2000 / TICK_MS
// A wall drawn at most this many CSS pixels a pixel
const WALL_PX = 3
const SANDSTONE = '#' + STONE.toString(16).padStart(6, '0')
const DOOR_PRESS = 'ruins-door:'

// What the tab shows, read from the save: Elm's riddle and puzzle out of Cozy mode, the Report, a
// preview's in its place, and the words read
export async function ruinsData($, withClues = false) {
  if (!S.cozy) await readAlph($)
  S.alphWords = wordsOf(await $.store.get(ALPH_WORDS_KEY))
  return { report: S.unownPreview ?? S.unown, words: S.alphWords, clues: withClues ? await panelCluesOf($) : null }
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

// The scene, columns wide, a whole number of CSS pixels a pixel
export function ruinsPicture(elements, data, columns) {
  const room = ruinsRoom(ruinsScene(data))
  S.ruinsSent = room
  return elements.Box({ alignSelf: 'center', children: [roomLayers(elements, room, { alt: t('The Ruins of Alph'), columns, size: RUINS_SIZE, touch: { key: 'ruins-doors', spots: doorSpots() } })] })
}

// Under the scene: how far the Ruins are read, the chambers' buttons, and the wall picked
export function ruinsSection(elements, data, columns) {
  const { Box, Text } = elements
  const scene = ruinsScene(data)
  const picked = wordOf(S.ruinsWall) ? S.ruinsWall : null
  const choices = WORDS.map(({ mon }) => ({ key: DOOR_PRESS + mon, label: displayName(mon) }))
  return Box({
    flexDirection: 'column',
    gap: 1,
    children: [
      Text({ dimColor: true, children: [statusLine(data, scene)] }),
      Box({ flexDirection: 'column', children: [buttonsClient(elements, 'ruins-walls', radioButtons(choices, picked ? DOOR_PRESS + picked : null)), ...(picked ? [] : [Text({ dimColor: true, children: [t("Click a chamber's door, or its button, to see its wall.")] })])] }),
      ...(picked ? [wallSection(elements, data, scene, picked, columns)] : []),
    ],
  })
}

// A chamber's wall: its word in Unown, the letters you caught lit, as read so far, and sealed,
// filling, or read with what its niche held
const itemsWords = (items) => Object.entries(items).map(([item, n]) => itemName(item) + (n > 1 ? ' ×' + n : '')).join(', ')
function wallLines(data, scene, entry) {
  const { mon, word } = entry
  const panel = panelOf(mon)
  const soFar = t('The wall reads: {word}', { word: wordSoFar(word, data.report) })
  if (data.words[word]) {
    return [
      soFar,
      t('Read on {date}. A niche opened behind it, holding {items}.', { date: fullDate(new Date(data.words[word])), items: itemsWords(entry.items) }),
      ...(entry.carving ? [t('A carving of Ho-Oh came with them; it hangs in your room now.')] : []),
    ]
  }
  if (!scene.chambers[mon].awake) {
    return [soFar, S.cozy && panel.cozyByLetters ? t('Sealed. Its panel wakes once every other letter is in your Unown Report.') : t('Sealed. Its panel wakes once you catch {mon}.', { mon: displayName(mon) })]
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
  return [t('🗿 The Ruins of Alph'), statusLine(data, scene), ...WORDS.map(chamber), ...riddle].join('\n')
}
