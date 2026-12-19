// The errands on the desktop: the person stands under the scene on the Pokémon tab while
// there's something to say or to pick, and on their place's day with how far along their task
// is, and small at the band's left end, as the Egg and a present do.

import { hoverCard, speechBubble } from '../band.js'
import { buttonRowCells, cellsOf, wrapLines, wrappedRows } from '../cells.js'
import { DESKTOP_CELL_PX, DESKTOP_LINE_PX } from '../constants.js'
import { countOf, ERRANDS, FOSSILS, isClaim, isFinished, isGiven, isPicking, pickHint, pickLabel, pickShort, picksWords, rewardsOf, rewardWords, runningErrands, taskLine, tradeHas, tradeReady } from '../errands.js'
import { SPRITES } from '../frames.js'
import { itemSvg } from '../item-icons.js'
import { displayName } from '../names.js'
import { bigNpcSvg, NPC_SIZE, npcSvg } from '../npc-art.js'
import { stillSvg } from '../paint.js'
import { SEEN_SHADE } from '../pokedex.js'
import { storyPlaces } from '../gates.js'
import { S } from '../state.js'
import { asked } from './asks.js'
import { isOpen } from '../trainerlevel.js'
import { heldBack, isHidden, READY, TAKE_WORD, takeableFirst, whoAt } from './errands.js'
import { oakCovered, oakDrawn, oakMore, oakNow } from './guide.js'
import { callerName, callView, phoneView } from './calling.js'
import { busyLine } from '../calls.js'
import { CONTACTS } from '../contacts.js'
import { bigLeaderSvg } from '../gym-art.js'
import { itemName, t } from '../i18n.js'
import { buttonsClient, FRAME_GOLD, FRAME_GREY, FRAME_ROWS } from '../clients.js'
import { PANE_ID } from './paneids.js'
import { TRUCK_PLACE, truckHere } from '../truck.js'
import { TRUCK_SIZE, truckSvg } from '../truck-art.js'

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
const tradeWaits = (key) => Boolean(ERRANDS[key].trade) && tradeHas(key) && !tried(key)
const waitWords = (key) => t(ERRANDS[key].owned, ERRANDS[key].vars)
// Whether a person shows the buttons of their pick, Take, or trade
const picksShown = (key) => tried(key) || (isPicking(key, S.errands[key]) && !tradeWaits(key))
// The Trader /pokemon errand try shows, as if their trade could be made
const tried = (key) => S.tradeTried === key
const canTrade = (key) => tried(key) || tradeReady(key)

// A person's ✕, sending them off till tomorrow, asking first while something of theirs waits
// for you, then a yes and Cancel where their pick's choices stand
const askingClose = (key) => asked(PANE_ID, 'close') === key && picksShown(key)
// The Trader tried in debug goes at once, ending the try, never sent off in the save
const closeButtons = (key) => (tried(key) ? [{ key: 'errand-try-off', label: '✕', plain: true }] : askingClose(key) ? [] : [{ key: (picksShown(key) ? 'errand-ask-' : 'errand-close-') + key, label: '✕', plain: true }])
const sendOffButtons = (key) => [{ key: 'errand-close-' + key, label: t('✕ Send off'), frame: FRAME_GREY }, { key: 'errand-ask-none', label: t('Cancel'), plain: true }]
// A person's name with their ✕ beside it, none while their ask stands
const namedRow = (elements, words, key, client) => {
  const close = closeButtons(key)
  return elements.Box({ flexDirection: 'row', gap: 1, children: [elements.Text({ bold: true, children: [words] }), ...(close.length > 0 ? [buttonsClient(elements, client, close)] : [])] })
}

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
export const takeButton = (key) => {
  const n = rewardsOf(key, S.errands).length
  return { key: 'errand-pick-' + TAKE_WORD + ' ' + key, label: n > 2 ? t('🎁 Take all {n}', { n }) : n === 2 ? t('🎁 Take both') : t('🎁 Take'), variant: 'primary' }
}

// A trade's buttons: Trade, then, once asked, Yes to make it and Cancel; on the band, with no
// pictures of the two, Trade names both
function tradeButtons(key, onBand = false) {
  const { wants, gives } = ERRANDS[key].trade
  const label = onBand ? t('🔁 {wants} ➜ {gives}', { wants: displayName(wants), gives: displayName(gives) }) : t('🔁 Make the trade')
  return asked(PANE_ID, 'trade') === key
    ? [{ key: 'errand-pick-' + wants + ' confirm', label: t('Yes, trade {mon}', { mon: displayName(wants) }), variant: 'primary', frame: FRAME_GOLD }, { key: 'errand-trade-no', label: t('Cancel'), plain: true }]
    : [{ key: 'errand-pick-' + wants, label, variant: 'primary', frame: FRAME_GREY }]
}

// The band's buttons of a pick, each by its short name, an "or" between them so they read as
// two choices, or a trade's, none while the mon it wants isn't in your box
const bandPicks = (key) =>
  ERRANDS[key].trade
    ? canTrade(key) ? tradeButtons(key, true) : null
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
  const { Box, Text } = elements
  if (ERRANDS[key].trade) return tradeChoices(elements, key)
  const picks = isClaim(key) ? rewardsOf(key, S.errands) : ERRANDS[key].picks
  const columns = choiceColumns(picks.length)
  const choice = (pick) => Box({ width: columns, flexDirection: 'column', alignItems: 'center', children: [...choicePicture(elements, pick), Text({ bold: true, children: [itemName(pickLabel(pick))] })] })
  const take = isClaim(key) ? [{ ...takeButton(key), frame: FRAME_GOLD }] : picks.map((pick) => ({ key: 'errand-pick-' + pick, label: t('Take'), variant: 'primary', frame: FRAME_GREY }))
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
const choiceColumns = (n, side = CHOICE_SIDE) => Math.max(CHOICE_MIN_COLUMNS, Math.min(CHOICE_COLUMNS, Math.floor(((S.paneColumns ?? Infinity) - side) / n)))
// A choice's picture, a fossil's from the Bag or a mon's still, in shade for one you don't have
function choicePicture({ Svg }, pick, shade = null) {
  if (FOSSILS[pick]) return [Svg({ source: itemSvg(pick), alt: itemName(pick), width: CHOICE_HEIGHT, height: CHOICE_HEIGHT })]
  const sprite = SPRITES[pick]
  return sprite ? [Svg({ source: stillSvg(pick, 'default', shade), alt: displayName(pick), width: Math.round((sprite.width * CHOICE_HEIGHT) / sprite.height), height: CHOICE_HEIGHT })] : []
}
// A trade's two mons side by side, what you give and what you get, an arrow between, and its
// Trade under them; while the mon it wants isn't in your box, that one grey as the Pokédex
// shows one seen, and a line for it in the place of the button
const ARROW_COLUMNS = 3
function tradeChoices(elements, key) {
  const { Box, Text } = elements
  const { wants, gives } = ERRANDS[key].trade
  const ready = canTrade(key)
  const columns = choiceColumns(2, CHOICE_SIDE + ARROW_COLUMNS)
  const side = (mon, caption, shade = null) =>
    Box({ width: columns, flexDirection: 'column', alignItems: 'center', children: [Text({ dimColor: true, children: [caption] }), ...choicePicture(elements, mon, shade), Text({ bold: true, children: [displayName(mon)] })] })
  return Box({
    flexDirection: 'column',
    width: columns * 2 + ARROW_COLUMNS,
    marginTop: 1,
    children: [
      Box({ flexDirection: 'row', alignItems: 'center', children: [side(wants, t('You give'), ready ? null : SEEN_SHADE), Text({ children: [' ➜ '] }), side(gives, t('You get'))] }),
      ready ? buttonsClient(elements, 'errand-pick', tradeButtons(key)) : Text({ dimColor: true, children: [t("You don't have one yet. Catch one and come back, the Trader will wait.")] }),
    ],
  })
}

// The person to show: one waiting on your pick, one who just spoke, a trade you can make at
// today's places, one whose task is done waiting for your Take, or one of today's places' with
// a task running; none sent off till tomorrow by their ✕
function shownErrand() {
  if (S.cozy) return null
  if (S.tradeTried) return { key: S.tradeTried, words: null }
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
// His notes a press away while his Lab is open, which Cozy mode sets aside
const notesShown = () => isOpen('lab') && !S.cozy
// A call's row is sized as his, with the labels of its own buttons
const oakButtonColumns = (told) => (told.labels ?? [told.show && t(told.show.label), t('Got it'), ...(notesShown() ? [t('📜 Notes')] : [])].filter(Boolean)).reduce((sum, label) => sum + label.length + FRAMED_BUTTON + 1, 0)
// Words wrap at spaces, so a line of slack once they wrap at all
const wordRows = (says, width) => Math.ceil(says.length / width) + (says.length > width ? 1 : 0)
// Framed buttons' rows: whole buttons wrap, each line starting afresh, a column between two counted
// with each and the width a column wider for the last's; a label wider than the line wraps inside
// its frame, its line as tall as its tallest
function framedRows(labels, width) {
  const lines = wrapLines(labels, (label) => cellsOf(label) + FRAMED_BUTTON + 1, width + 1)
  return lines.reduce((sum, line) => sum + Math.max(...line.map((label) => wrappedRows(label, width - FRAMED_BUTTON))) + FRAME_ROWS, 0)
}
function oakRows(told, big) {
  const width = Math.max(10, (S.paneColumns ?? 0) - (big ? OAK_BIG_SIDE : OAK_SIDE) - (told.wider ? told.wider(big) : 0))
  const words = wordRows(told.says, width)
  const buttonLines = oakButtonColumns(told) > width ? 2 : 1
  // A quiz's picture, and its names, framed, on as many lines as they wrap to
  const picture = told.picture ? pictureRows(told.picture.mon) : 0
  const choices = told.choices ? framedRows(told.choices.map(({ label }) => label), width) : 0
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
  const told = topTold()
  const shown = shownErrand()
  const under = waitsOnYou(shown) ? personRows(shown) : 0
  const sized = [told?.says, sizedFor, under].join(' ')
  if (S.oakSizedFor === sized) return
  S.oakSizedFor = sized
  S.oakBig = Boolean(told) && !S.narrow && room - under >= oakRows(told, true)
}
// While Oak tells his news he stands in the place of the person of an errand, who comes back
// once he's done; one waiting on your Take, pick, or trade stays, under him
const waitsOnYou = (shown) => shown !== null && (tried(shown.key) || (isPicking(shown.key, S.errands[shown.key]) && (!ERRANDS[shown.key].trade || tradeReady(shown.key))))
// A trade's two mons, the one you lack too, each with a caption over it
const tradeShown = (shown) => Boolean(ERRANDS[shown.key].trade) && picksShown(shown.key)
// The truck at Vermilion Harbor under them, or in their place, sized as Oak's row is: its gap, its
// name, its words in a bubble wrapped beside its picture, wider than his, and its framed 🔍
const TRUCK_SIDE = OAK_SIDE + Math.ceil(((TRUCK_SIZE[0] - NPC_SIZE[0]) * NPC_PX) / DESKTOP_CELL_PX)
function truckRows() {
  const under = truckHere()
  if (!under) return 0
  const width = Math.max(10, (S.paneColumns ?? 0) - TRUCK_SIDE)
  return Math.max(1 + ERRAND_ROW_ROWS, 2 + BUBBLE_EDGES + wordRows(t(TRUCK_WORDS[under]), width) + 1 + FRAME_ROWS)
}
const personRows = (shown) => (shown === null ? 0 : 1 + ERRAND_ROW_ROWS + (tradeShown(shown) ? PICK_ROWS + 1 : waitsOnYou(shown) ? PICK_ROWS : 0)) + truckRows()
// Under the scene first: the phone's contacts, a call, or Oak's news, the call in the place of his,
// a mon's picture, Mr. Mime's or Meowth's, the columns wider it is drawn
const topTold = () => {
  const call = callView()
  if (!call) return oakNow()
  const mon = CALLER_PICTURES[call.caller]?.mon
  return mon ? { ...call.sized, wider: (big) => monWider(mon, big ? OAK_BIG_PX : NPC_PX) } : call.sized
}
const topRows = () => (contactsShown() ? phoneRows() : topTold() ? oakRows(topTold(), S.oakBig) : 0)
export function errandRows() {
  const shown = shownErrand()
  const top = topRows()
  if (top === 0) return personRows(shown)
  return top + (waitsOnYou(shown) ? personRows(shown) : 0)
}

// The desktop's rows under the scene: Professor Oak telling his news, and the person shown if
// they wait on you, or else the person shown: their picture, who and where with their ✕, what
// they say in a speech bubble, their task's bar, and the choices of a pick
export function drawErrandRow(elements) {
  const call = callView()
  const told = oakNow()
  const phone = contactsShown() ? drawPhoneRow(elements) : call ? drawCallRow(elements, call) : null
  if (phone && told) oakCovered()
  const top = phone ?? (told ? drawOakRow(elements, told) : null)
  if (!top) return drawPersonRow(elements)
  return [...top, ...(waitsOnYou(shownErrand()) ? drawPersonRow(elements) : [])]
}

function drawPersonRow(elements) {
  return [...drawShownRow(elements), ...drawTruckRow(elements)]
}
function drawShownRow(elements) {
  const shown = shownErrand()
  if (!shown) return []
  const { Box, Text } = elements
  const errand = ERRANDS[shown.key]
  const record = S.errands[shown.key]
  const bar = errandBar(elements, shown.key, BAR_CELLS)
  const named = namedRow(elements, whoAt(errand), shown.key, 'errand-close')
  const asking = [
    Text({ color: 'warning', children: [t('{who} still has something for you. Sent off, they come back tomorrow, and the Bag calls them back sooner.', { who: t(errand.who) })] }),
    buttonsClient(elements, 'errand-close', sendOffButtons(shown.key)),
  ]
  // A Trader whose mon you have says so over what they said meeting you, but not over their thanks
  const waits = tradeWaits(shown.key) && !isGiven(record) && !tried(shown.key)
  const words = waits ? waitWords(shown.key) : (shown.words ?? (errand.trade && picksShown(shown.key) ? t(errand.meet, errand.vars) : null))
  // The tip as wide as the pane leaves it, its padding kept
  const tipWidth = Math.min(TIP_COLUMNS, Math.max(20, (S.paneColumns ?? TIP_COLUMNS) - rowPadding() - 2))
  return personRow(elements, 'errand-row', { npc: errand.npc, who: t(errand.who), px: NPC_PX, tip: { key: shown.key, width: tipWidth } }, [
    named,
    ...(words ? [speechBubble(elements, words)] : []),
    ...(bar ? [bar, Text({ dimColor: true, children: [taskLine(shown.key, record.done)] })] : []),
    ...(askingClose(shown.key) ? asking : picksShown(shown.key) ? [pickChoices(elements, shown.key)] : []),
  ])
}

// The truck at Vermilion Harbor, under the person shown if any: what it looks like today, and 🔍
const TRUCK_WORDS = { bolt: 'An old truck stands by the pier. They say something hides under it...', mew: 'The old truck is back by the pier, and something pink glimmers under it!' }
const truckButtons = () => [{ key: 'truck-look', label: t('🔍 Look under the truck'), frame: FRAME_GREY }]
function drawTruckRow(elements) {
  const under = truckHere()
  if (!under) return []
  const { Text } = elements
  const [width, height] = TRUCK_SIZE
  return personRow(elements, 'truck-row', { svg: { source: truckSvg(under === 'mew'), width: width * NPC_PX, height: height * NPC_PX }, who: t('Truck') }, [
    Text({ bold: true, children: ['🚚 ' + whoAt({ who: 'Truck', at: TRUCK_PLACE })] }),
    speechBubble(elements, t(TRUCK_WORDS[under])),
    buttonsClient(elements, 'truck', truckButtons()),
  ])
}

// Professor Oak telling his news: his words, in a gold bubble for a turn of the story, a button to
// its tab, and Got it
function drawOakRow(elements, told) {
  oakDrawn()
  const notes = notesShown() ? [{ key: 'oak-notes', label: t('📜 Notes'), frame: FRAME_GREY }] : []
  // More news waiting: how many, and Got all to be done with them at once
  const more = oakMore()
  const all = more > 0 ? [{ key: 'oak-all', label: t('✔ Got all'), frame: FRAME_GREY }] : []
  const buttons = [...(told.show ? [{ key: 'oak-show', label: t(told.show.label), variant: 'primary', frame: FRAME_GOLD }] : []), { key: 'oak-ok', label: t('Got it'), frame: FRAME_GREY }, ...all, ...notes]
  // Mom's news of your room in her own row
  const who = told.from === 'mom' ? t('Mom') : t('Professor Oak')
  const oak = { npc: told.from ?? 'oak', who, px: S.oakBig ? OAK_BIG_PX : NPC_PX }
  const title = elements.Text({ bold: true, children: [who] })
  const head = more > 0 ? elements.Box({ flexDirection: 'row', gap: 2, children: [title, elements.Text({ dimColor: true, children: [t('{n} more waiting', { n: more })] })] }) : title
  // A quiz's mon, a shadow until it's told, and the names or the types to pick from
  const picture = told.picture ? [quizPicture(elements, told.picture)] : []
  const choices = told.choices ? [buttonsClient(elements, 'oak-quiz', told.choices.map((choice) => ({ ...choice, frame: FRAME_GREY })))] : []
  return personRow(elements, 'oak-row', oak, [head, speechBubble(elements, told.says, ...(told.story ? [FRAME_GOLD] : [])), ...picture, ...choices, buttonsClient(elements, 'oak', buttons)])
}

// A call on the line, in the place of Oak's news and his size: who, their words, and its buttons,
// Mr. Mime as its own sprite as tall as a person
// The picture of each caller: Oak and Mom, Mr. Mime, and the contacts met, a person or a leader
const CALLER_PICTURES = { oak: { npc: 'oak' }, mom: { npc: 'mom' }, kurt: { leader: 'kurt' }, elm: { npc: 'elm' }, mimey: { mon: 'mrmime' }, daisy: { npc: 'daisy' }, jessie: { leader: 'jessie' }, james: { leader: 'james' }, meowth: { mon: 'meowth' } }
const pictureOf = (caller) => CALLER_PICTURES[caller] ?? (CONTACTS[caller].npc ? { npc: CONTACTS[caller].npc } : { leader: CONTACTS[caller].leader })
function drawCallRow(elements, call) {
  const px = S.oakBig ? OAK_BIG_PX : NPC_PX
  const caller = { ...pictureOf(call.caller), who: callerName(call.caller), px }
  const buttons = call.buttons.map(({ key, label, primary }) => ({ key, label, frame: primary ? FRAME_GOLD : FRAME_GREY, ...(primary ? { variant: 'primary' } : {}) }))
  const title = elements.Text({ bold: true, children: ['📞 ' + callerName(call.caller)] })
  return personRow(elements, 'call-row', caller, [title, speechBubble(elements, call.says), buttonsClient(elements, 'call', buttons)])
}
// The contacts while no call is on: a ✕, each one's button, and the line of each not free yet
const contactsShown = () => S.phoneOpen && !S.call
// Its rows: its gap, title, and question, the contacts' buttons on as many lines as they wrap to,
// and a line for each not free
const phoneRows = () => {
  const { contacts, waits } = phoneView()
  const width = Math.max(10, (S.paneColumns ?? 0) - rowPadding() - 2)
  const words = [t('Who would you like to call?'), ...waits.map(([who, ms]) => busyLine(who, ms, S.nowMs))].reduce((sum, text) => sum + wrappedRows(text, width), 0)
  return 2 + words + framedRows(contacts.map(({ label }) => label), width)
}
function drawPhoneRow(elements) {
  const { Box, Text } = elements
  const { contacts, waits } = phoneView()
  const title = Box({ flexDirection: 'row', gap: 1, children: [Text({ bold: true, children: ['📞 ' + t('Phone')] }), buttonsClient(elements, 'phone-close', [{ key: 'phone-close', label: '✕', plain: true }])] })
  const buttons = buttonsClient(elements, 'phone-contacts', contacts.map((c) => ({ ...c, frame: FRAME_GREY })))
  const lines = waits.map(([who, ms]) => Text({ dimColor: true, children: [busyLine(who, ms, S.nowMs)] }))
  return [Box({ key: 'phone-row', flexDirection: 'column', marginTop: 1, paddingLeft: rowPadding(), children: [title, Text({ dimColor: true, children: [t('Who would you like to call?')] }), buttons, ...lines] })]
}

// The mon Oak shows: all one dark grey while it's a shadow, in its colors once told
const SHADOW = 0x4a4a5c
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
// A mon in a person's place, as tall as they would be: its width in CSS pixels, and the columns
// more than a person's it takes
const monWidth = (mon, px) => Math.round((SPRITES[mon].width * NPC_SIZE[1] * px) / SPRITES[mon].height)
const monWider = (mon, px) => Math.max(0, Math.ceil((monWidth(mon, px) - NPC_SIZE[0] * px) / DESKTOP_CELL_PX))
// A leader drawn as a gym's, at a person's size, a mon in a person's place as tall as they would be,
// and anything else by its own picture
function personRow(elements, key, { npc, leader, mon, svg, who, px, tip = null }, lines) {
  const { Box, Svg } = elements
  const [width, height] = NPC_SIZE
  const picture = svg
    ? Svg({ ...svg, alt: who })
    : mon
      ? Svg({ source: stillSvg(mon, 'default'), alt: who, width: monWidth(mon, px), height: Math.round(height * px) })
      : Svg({ source: leader ? bigLeaderSvg(leader) : bigNpcSvg(npc), alt: who, width: width * px, height: height * px })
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
  if (!shown) return bandTruck(elements)
  const { Box, Svg, Text } = elements
  const errand = ERRANDS[shown.key]
  const record = S.errands[shown.key]
  const [width, height] = NPC_SIZE
  const bar = errandBar(elements, shown.key, BAND_BAR_CELLS)
  const name = t(errand.short) + (bar ? ' ' + countOf(shown.key, record.done) : '')
  const picks = picksShown(shown.key) ? bandPicks(shown.key) : null
  const named = namedRow(elements, name, shown.key, 'band-errand-close')
  // The ask in the place of the pick, saying in its button what it does
  const asking = askingClose(shown.key)
  const choiceSpecs = asking ? sendOffButtons(shown.key) : picks
  const choices = choiceSpecs ? buttonsClient(elements, asking ? 'band-errand-close' : 'band-errand-pick', choiceSpecs) : null
  const lines = [named, ...(bar ? [bar] : []), ...(choices ? [choices] : [])]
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
  const columns = BAND_PADDING + Math.ceil((width * NPC_PX) / DESKTOP_CELL_PX) + 1 + Math.max(cellsOf(name) + 1 + buttonRowCells(closeButtons(shown.key)), bar ? BAND_BAR_CELLS : 0, choiceSpecs ? buttonRowCells(choiceSpecs) : 0)
  const rows = Math.max(Math.ceil((height * NPC_PX) / DESKTOP_LINE_PX), lines.length)
  return { key: 'errand', parts, columns, rows, waits: Boolean(picks) }
}

// The truck on the band, with no one else to show: its picture, its name, and 🔍
function bandTruck(elements) {
  const under = truckHere()
  if (!under) return null
  const { Box, Svg, Text } = elements
  const [width, height] = TRUCK_SIZE
  const name = t('🚚 Truck')
  const buttons = truckButtons()
  const lines = [Text({ bold: true, children: [name] }), buttonsClient(elements, 'truck', buttons)]
  const parts = [
    Box({
      key: 'band-truck',
      flexDirection: 'row',
      alignItems: 'center',
      paddingLeft: BAND_PADDING,
      flexShrink: 0,
      children: [Svg({ source: truckSvg(under === 'mew'), alt: t('Truck'), width: width * NPC_PX, height: height * NPC_PX }), Box({ flexDirection: 'column', paddingLeft: 1, children: lines })],
    }),
  ]
  const columns = BAND_PADDING + Math.ceil((width * NPC_PX) / DESKTOP_CELL_PX) + 1 + Math.max(cellsOf(name), buttonRowCells(buttons))
  const rows = Math.max(Math.ceil((height * NPC_PX) / DESKTOP_LINE_PX), 2 + FRAME_ROWS)
  return { key: 'errand', parts, columns, rows, waits: false }
}
