// The errands on the desktop: the person stands under the scene on the Pokémon tab while
// there's something to say or to pick, and on their place's day with how far along their task
// is, and small at the band's left end, as the Egg and a present do.

import { hoverCard, speechBubble } from '../band.js'
import { buttonRowCells, cellsOf } from '../cells.js'
import { DESKTOP_CELL_PX, DESKTOP_LINE_PX } from '../constants.js'
import { countOf, ERRANDS, FOSSILS, isClaim, isFinished, isGiven, isPicking, pickHint, pickLabel, pickShort, picksWords, rewardsOf, rewardWords, runningErrands, taskLine, tradeHas, tradeReady } from '../errands.js'
import { SPRITES } from '../frames.js'
import { itemSvg } from '../item-icons.js'
import { displayName } from '../names.js'
import { bigNpcSvg, NPC_SIZE, npcSvg } from '../npc-art.js'
import { stillSvg } from '../paint.js'
import { storyPlaces } from '../gates.js'
import { S } from '../state.js'
import { isOpen } from '../trainerlevel.js'
import { buttonsClient, FRAME_GOLD, FRAME_GREY, FRAME_ROWS } from './buttons.js'
import { heldBack, isHidden, READY, TAKE_WORD, takeableFirst, whoAt } from './errands.js'
import { oakDrawn, oakMore, oakNow } from './guide.js'
import { itemName, t } from '../i18n.js'

const NPC_PX = 2
const BAR_CELLS = 10

// How far along a running task is, as a bar of cells; null for one done or given
function errandBar({ Box, Text }, key, cells) {
  const record = S.errands[key]
  if (!record || isGiven(record) || isFinished(key, record)) return null
  const filled = Math.min(cells, Math.max(0, Math.floor((record.done / ERRANDS[key].goal) * cells)))
  return Box({ flexDirection: 'row', children: [Text({ color: 'success', children: ['■'.repeat(filled)] }), Text({ dimColor: true, children: ['□'.repeat(cells - filled)] })] })
}

// A trade that waits while you have one of the kind it gives: its Trader says so, kindly, with
// no button to trade
const tradeWaits = (key) => Boolean(ERRANDS[key].trade) && tradeHas(key)
const waitWords = (key) => t(ERRANDS[key].owned, ERRANDS[key].vars)
// Whether a person shows the buttons of their pick, Take, or trade
const picksShown = (key) => isPicking(key, S.errands[key]) && !tradeWaits(key)

// A person's ✕, sending them off till tomorrow
const closeButton = (key) => ({ key: 'errand-close-' + key, label: '✕', plain: true })

// What a person's task asks and what it gives: a running task's words with its count and its
// reward, how to take, pick, or trade what's done, or why a trade waits; null for a task of
// none, or one given
function errandTip(key) {
  const record = S.errands[key]
  if (!record || isGiven(record)) return null
  if (tradeWaits(key)) return waitWords(key)
  if (isPicking(key, record)) return pickHint(key)
  const task = taskLine(key, record.done)
  if (!task) return null
  return t('{task}. In return: {reward}.', { task, reward: ERRANDS[key].picks ? picksWords(key) : rewardWords(key, S.errands) })
}

// The tip shown on the desktop while the pointer is on a person's picture, the picture alone
// its hover scope: a card the desktop reveals by itself, no hook running and nothing moving,
// standing over the picture with a row clear between, so a pointer leaving the picture never
// lands on it and keeps it open, wrapped to width. The band clips what's drawn past its edges,
// so there it stands at the picture's top, a column clear of its right side. A desktop row is
// taken as DESKTOP_ROW_PX at most, so the gap is never less.
const TIP_COLUMNS = 44
const DESKTOP_ROW_PX = 14
function withTip(elements, picture, { key, scope, px, width = TIP_COLUMNS, beside = false }) {
  const words = errandTip(key)
  if (!words) return picture
  const [pictureWidth, pictureHeight] = NPC_SIZE
  const place = beside ? { top: 0, left: Math.ceil((pictureWidth * px) / DESKTOP_CELL_PX) + 1 } : { bottom: Math.ceil((pictureHeight * px) / DESKTOP_ROW_PX) + 1, left: 0 }
  return elements.Box({ key: scope, position: 'relative', flexShrink: 0, children: [picture, hoverCard(elements, words, { ...place, width })] })
}

// A done task's one button, taking all it gives, saying so when that's more than one, as the
// Lab's fossils, so their pictures side by side never pass for a choice
const takeButton = (key) => {
  const n = rewardsOf(key, S.errands).length
  return { key: 'errand-pick-' + TAKE_WORD + ' ' + key, label: n > 2 ? t('🎁 Take all {n}', { n }) : n === 2 ? t('🎁 Take both') : t('🎁 Take'), variant: 'primary' }
}

// A trade's button: Trade, then, once asked, Yes to make it
function tradeButton(key) {
  const { wants } = ERRANDS[key].trade
  return S.npcTradeAsk?.key === key && S.nowMs < S.npcTradeAsk.until
    ? { key: 'errand-pick-' + wants + ' confirm', label: t('Yes, trade {mon}', { mon: displayName(wants) }), variant: 'primary', frame: FRAME_GOLD }
    : { key: 'errand-pick-' + wants, label: t('Trade {mon}', { mon: displayName(wants) }), variant: 'primary', frame: FRAME_GREY }
}

// The band's buttons of a pick, each by its short name, an "or" between them so they read as
// two choices, or a trade's
const bandPicks = (key) =>
  ERRANDS[key].trade
    ? [tradeButton(key)]
    : isClaim(key)
      ? [takeButton(key)]
      : ERRANDS[key].picks.flatMap((pick, i) => [...(i > 0 ? [{ text: t('or'), dimColor: true }] : []), { key: 'errand-pick-' + pick, label: pickShort(pick), variant: 'primary' }])

// The choices of a pick side by side, each in a column of its own: its picture, a fossil's
// from the Bag or a mon's still, its name, and its Take button under them, the buttons spread
// across the same columns so each stands under its own choice
const CHOICE_HEIGHT = 32
const CHOICE_COLUMNS = 18
// The narrowest a choice gets, and the columns the person's picture and padding take beside them
const CHOICE_MIN_COLUMNS = 12
const CHOICE_SIDE = 8
function pickChoices(elements, key) {
  const { Box, Svg, Text } = elements
  const picks = ERRANDS[key].trade ? [ERRANDS[key].trade.gives] : isClaim(key) ? rewardsOf(key, S.errands) : ERRANDS[key].picks
  const picture = (pick) => {
    if (FOSSILS[pick]) return [Svg({ source: itemSvg(pick), alt: itemName(pick), width: CHOICE_HEIGHT, height: CHOICE_HEIGHT })]
    const sprite = SPRITES[pick]
    return sprite ? [Svg({ source: stillSvg(pick, 'default'), alt: displayName(pick), width: Math.round((sprite.width * CHOICE_HEIGHT) / sprite.height), height: CHOICE_HEIGHT })] : []
  }
  const columns = Math.max(CHOICE_MIN_COLUMNS, Math.min(CHOICE_COLUMNS, Math.floor(((S.paneColumns ?? Infinity) - CHOICE_SIDE) / picks.length)))
  const choice = (pick) => Box({ width: columns, flexDirection: 'column', alignItems: 'center', children: [...picture(pick), Text({ bold: true, children: [itemName(pickLabel(pick))] })] })
  const take = ERRANDS[key].trade ? [tradeButton(key)] : isClaim(key) ? [{ ...takeButton(key), frame: FRAME_GOLD }] : picks.map((pick) => ({ key: 'errand-pick-' + pick, label: t('Take'), variant: 'primary', frame: FRAME_GREY }))
  return Box({
    flexDirection: 'column',
    width: columns * picks.length,
    marginTop: 1,
    children: [
      Box({ flexDirection: 'row', children: picks.map(choice) }),
      ...(isClaim(key) && picks.length > 1 ? [Text({ dimColor: true, children: [t('All of them are yours, with one Take.')] })] : []),
      buttonsClient(elements, 'errand-pick', take, 'spread'),
    ],
  })
}

// The person to show: one waiting on your pick, one who just spoke, a trade you can make at
// today's places, one whose task is done waiting for your Take, or one of today's places' with
// a task running; none sent off till tomorrow by their ✕
function shownErrand() {
  if (S.cozy) return null
  const running = runningErrands(S.errands).filter((key) => !isHidden(key))
  // A trade waits on its place's day, not everywhere
  const waiting = takeableFirst(running.filter((key) => isPicking(key, S.errands[key]) && !ERRANDS[key].trade))
  const picking = waiting.find((key) => !isClaim(key))
  if (picking) return { key: picking, words: t(ERRANDS[picking].thanks, ERRANDS[picking].vars) }
  // Their reward taken in another session, the words that it's ready go
  const said = S.npcSaid && S.nowMs < S.npcSaid.until && !isHidden(S.npcSaid.key) && !(S.npcSaid.ready && !waiting.includes(S.npcSaid.key)) ? S.npcSaid : null
  // Words said stand till they end, unless they'd hide a reward you can take now, not their own
  const takeNow = waiting.find((key) => !heldBack(key))
  if (said && (!takeNow || said.key === takeNow)) return said
  const here = storyPlaces()
  const order = (key) => (!ERRANDS[key].trade ? 1 : tradeReady(key) ? 0 : 2)
  const today = running.filter((key) => here.includes(ERRANDS[key].at)).toSorted((a, b) => order(a) - order(b))
  if (today[0] && order(today[0]) === 0) return { key: today[0], words: null }
  if (takeNow) return { key: takeNow, words: t(READY) }
  if (said) return said
  if (waiting[0]) return { key: waiting[0], words: t(READY) }
  return today[0] ? { key: today[0], words: null } : null
}

// The rows the person's row takes, for the room under the scene: their picture beside their
// lines, and a pick's choices under them
const ERRAND_ROW_ROWS = 6
const PICK_ROWS = 6
// Oak's row: its gap, his name, his words in a bubble wrapped to the room beside his picture,
// and his framed buttons, on two lines in a narrow pane; at least his picture's height. His
// picture is a trainer's size, big, when the pane has room for it, and an errand's else.
const OAK_SIDE = 11
const OAK_BIG_SIDE = 16
const OAK_BIG_PX = 5
const OAK_BIG_ROWS = 8
const BUBBLE_EDGES = 2
// His buttons' columns: each label framed, 4 more, with a gap between
const FRAMED_BUTTON = 4
// His notes a press away while the Journal is open, which Cozy mode sets aside
const notesShown = () => isOpen('journal') && !S.cozy
const oakButtonColumns = (told) => [told.show && t(told.show.label), t('Got it'), ...(notesShown() ? [t('📜 Notes')] : [])].filter(Boolean).reduce((sum, label) => sum + label.length + FRAMED_BUTTON + 1, 0)
function oakRows(told, big) {
  const width = Math.max(10, (S.paneColumns ?? 0) - (big ? OAK_BIG_SIDE : OAK_SIDE))
  // Words wrap at spaces, so a line of slack once they wrap at all
  const words = Math.ceil(told.says.length / width) + (told.says.length > width ? 1 : 0)
  const buttonLines = oakButtonColumns(told) > width ? 2 : 1
  // A quiz's picture, and its names, framed, on as many lines as they wrap to
  const picture = told.picture ? pictureRows(told.picture.mon) : 0
  const choices = told.choices ? Math.ceil(told.choices.reduce((sum, key) => sum + displayName(key).length + FRAMED_BUTTON + 1, 0) / width) * (1 + FRAME_ROWS) : 0
  return Math.max(big ? OAK_BIG_ROWS : 1 + ERRAND_ROW_ROWS, 2 + BUBBLE_EDGES + words + picture + choices + buttonLines * (1 + FRAME_ROWS))
}
// A mon Oak shows, its pixels QUIZ_PX CSS pixels each, with a row of air over and under it, and
// the rows it takes with them
const QUIZ_PX = 5
const QUIZ_AIR = 1
const pictureRows = (mon) => Math.ceil((SPRITES[mon].height * QUIZ_PX) / DESKTOP_LINE_PX) + 2 * QUIZ_AIR
// Whether Oak is big, given the rows the pane leaves under the scene and the rows over it,
// decided once for his news and the pane's size, so he doesn't grow and shrink as buddies come
// and go
export function sizeOak(room, sizedFor) {
  const told = oakNow()
  const shown = shownErrand()
  const under = waitsOnYou(shown) ? personRows(shown) : 0
  const sized = [told?.says, sizedFor, under].join(' ')
  if (S.oakSizedFor === sized) return
  S.oakSizedFor = sized
  S.oakBig = Boolean(told) && !S.narrow && room - under >= oakRows(told, true)
}
// While Oak tells his news he stands in the place of the person of an errand, who comes back
// once he's done; one waiting on your Take, pick, or trade stays, under him
const waitsOnYou = (shown) => shown !== null && isPicking(shown.key, S.errands[shown.key]) && (!ERRANDS[shown.key].trade || tradeReady(shown.key))
const personRows = (shown) => (shown === null ? 0 : 1 + ERRAND_ROW_ROWS + (waitsOnYou(shown) ? PICK_ROWS : 0))
export function errandRows() {
  const told = oakNow()
  const shown = shownErrand()
  if (!told) return personRows(shown)
  return oakRows(told, S.oakBig) + (waitsOnYou(shown) ? personRows(shown) : 0)
}

// The desktop's rows under the scene: Professor Oak telling his news, and the person shown if
// they wait on you, or else the person shown: their picture, who and where with their ✕, what
// they say in a speech bubble, their task's bar, and the choices of a pick
export function drawErrandRow(elements) {
  const told = oakNow()
  if (!told) return drawPersonRow(elements)
  return [...drawOakRow(elements, told), ...(waitsOnYou(shownErrand()) ? drawPersonRow(elements) : [])]
}

function drawPersonRow(elements) {
  const shown = shownErrand()
  if (!shown) return []
  const { Box, Text } = elements
  const errand = ERRANDS[shown.key]
  const record = S.errands[shown.key]
  const bar = errandBar(elements, shown.key, BAR_CELLS)
  const named = Box({ flexDirection: 'row', gap: 1, children: [Text({ bold: true, children: [whoAt(errand)] }), buttonsClient(elements, 'errand-close', [closeButton(shown.key)])] })
  const words = shown.words ?? (tradeWaits(shown.key) ? waitWords(shown.key) : null)
  // The tip as wide as the pane leaves it, its padding kept
  const tipWidth = Math.min(TIP_COLUMNS, Math.max(20, (S.paneColumns ?? TIP_COLUMNS) - rowPadding() - 2))
  return personRow(elements, 'errand-row', { npc: errand.npc, who: t(errand.who), px: NPC_PX }, [
    named,
    ...(words ? [speechBubble(elements, words)] : []),
    ...(bar ? [bar, Text({ dimColor: true, children: [taskLine(shown.key, record.done)] })] : []),
    ...(picksShown(shown.key) ? [pickChoices(elements, shown.key)] : []),
  ], { key: shown.key, width: tipWidth })
}

// Professor Oak telling his news: his words, a button to its tab, and Got it
function drawOakRow(elements, told) {
  oakDrawn()
  const notes = notesShown() ? [{ key: 'oak-notes', label: t('📜 Notes'), frame: FRAME_GREY }] : []
  // More news waiting: how many, and Got all to be done with them at once
  const more = oakMore()
  const all = more > 0 ? [{ key: 'oak-all', label: t('✔ Got all'), frame: FRAME_GREY }] : []
  const buttons = [...(told.show ? [{ key: 'oak-show', label: t(told.show.label), variant: 'primary', frame: FRAME_GOLD }] : []), { key: 'oak-ok', label: t('Got it'), frame: FRAME_GREY }, ...all, ...notes]
  const oak = { npc: 'oak', who: t('Professor Oak'), px: S.oakBig ? OAK_BIG_PX : NPC_PX }
  const title = elements.Text({ bold: true, children: [t('Professor Oak')] })
  const head = more > 0 ? elements.Box({ flexDirection: 'row', gap: 2, children: [title, elements.Text({ dimColor: true, children: [t('{n} more waiting', { n: more })] })] }) : title
  // A quiz's mon, a shadow until it's told, and the names to pick from
  const picture = told.picture ? [quizPicture(elements, told.picture)] : []
  const choices = told.choices ? [buttonsClient(elements, 'oak-quiz', told.choices.map((key) => ({ key: 'oak-quiz:' + key, label: displayName(key), frame: FRAME_GREY })))] : []
  return personRow(elements, 'oak-row', oak, [head, speechBubble(elements, told.says), ...picture, ...choices, buttonsClient(elements, 'oak', buttons)])
}

// The mon Oak shows: all one dark grey while it's a shadow, in its colors once told
const SHADOW = '#4a4a5c'
function quizPicture({ Box, Svg }, { mon, silhouette }) {
  const { width, height } = SPRITES[mon]
  const picture = Svg({ source: stillSvg(mon, 'default', silhouette ? SHADOW : null), alt: silhouette ? t("Who's that Pokémon?") : displayName(mon), width: width * QUIZ_PX, height: height * QUIZ_PX })
  // Its own air over and under, so it stands apart from the words and the names
  return Box({ marginTop: QUIZ_AIR, marginBottom: QUIZ_AIR, children: [picture] })
}

// The columns before a person's picture in their row
const rowPadding = () => (S.narrow ? 1 : 2)

// A person's row under the scene, by its key: their picture, drawn at twice its size, px CSS
// pixels a pixel, beside their lines, and a tip over them, if any
function personRow(elements, key, { npc, who, px }, lines, tip = null) {
  const { Box, Svg } = elements
  const [width, height] = NPC_SIZE
  const picture = Svg({ source: bigNpcSvg(npc), alt: who, width: width * px, height: height * px })
  return [
    Box({
      key,
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: 1,
      paddingLeft: rowPadding(),
      children: [tip ? withTip(elements, picture, { ...tip, scope: key + '-tip', px }) : picture, Box({ flexDirection: 'column', paddingLeft: 1, flexShrink: 1, minWidth: 0, children: lines })],
    }),
  ]
}

// On the desktop's band the person stands at its left end, small: their picture, their short
// name and count with their ✕, a short bar, or the buttons of a pick, a fossil's by its first
// word, and their task's tip as the pointer is on them; as play/bandfit.js takes it, with the
// columns and rows it takes, or null with no one to show
const BAND_BAR_CELLS = 6
const BAND_PADDING = 1
export function bandErrand(elements) {
  const shown = shownErrand()
  if (!shown) return null
  const { Box, Svg, Text } = elements
  const errand = ERRANDS[shown.key]
  const record = S.errands[shown.key]
  const [width, height] = NPC_SIZE
  const bar = errandBar(elements, shown.key, BAND_BAR_CELLS)
  const name = t(errand.short) + (bar ? ' ' + countOf(shown.key, record.done) : '')
  const picks = picksShown(shown.key) ? bandPicks(shown.key) : null
  const close = [closeButton(shown.key)]
  const named = Box({ flexDirection: 'row', gap: 1, children: [Text({ bold: true, children: [name] }), buttonsClient(elements, 'band-errand-close', close)] })
  const lines = [named, ...(bar ? [bar] : []), ...(picks ? [buttonsClient(elements, 'band-errand-pick', picks)] : [])]
  const parts = [
    Box({
      key: 'band-errand',
      flexDirection: 'row',
      alignItems: 'center',
      paddingLeft: BAND_PADDING,
      flexShrink: 0,
      children: [
        withTip(elements, Svg({ source: npcSvg(errand.npc), alt: t(errand.who), width: width * NPC_PX, height: height * NPC_PX }), { key: shown.key, scope: 'band-errand-tip', px: NPC_PX, beside: true }),
        Box({ flexDirection: 'column', paddingLeft: 1, children: lines }),
      ],
    }),
  ]
  const columns = BAND_PADDING + Math.ceil((width * NPC_PX) / DESKTOP_CELL_PX) + 1 + Math.max(cellsOf(name) + 1 + buttonRowCells(close), bar ? BAND_BAR_CELLS : 0, picks ? buttonRowCells(picks) : 0)
  const rows = Math.max(Math.ceil((height * NPC_PX) / DESKTOP_LINE_PX), lines.length)
  return { key: 'errand', parts, columns, rows, waits: Boolean(picks) }
}
