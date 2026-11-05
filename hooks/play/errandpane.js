// The errands on the desktop: the person stands under the scene on the Pokémon tab while
// there's something to say or to pick, and on their place's day with how far along their task
// is, and small at the band's left end, as the Egg and a present do.

import { speechBubble } from '../band.js'
import { countOf, ERRANDS, FOSSILS, isFinished, isGiven, isPicking, pickLabel, pickShort, runningErrands, taskLine, tradeReady } from '../errands.js'
import { SPRITES } from '../frames.js'
import { itemSvg } from '../item-icons.js'
import { displayName } from '../names.js'
import { bigNpcSvg, NPC_SIZE, npcSvg } from '../npc-art.js'
import { stillSvg } from '../paint.js'
import { placesToday } from '../routes.js'
import { S } from '../state.js'
import { buttonsClient, FRAME_GOLD, FRAME_GREY } from './buttons.js'
import { whoAt } from './errands.js'

const NPC_PX = 2
const BAR_CELLS = 10

// How far along a running task is, as a bar of cells; null for one done or given
function errandBar({ Box, Text }, key, cells) {
  const record = S.errands[key]
  if (!record || isGiven(record) || isFinished(key, record)) return null
  const filled = Math.min(cells, Math.max(0, Math.floor((record.done / ERRANDS[key].goal) * cells)))
  return Box({ flexDirection: 'row', children: [Text({ color: 'success', children: ['■'.repeat(filled)] }), Text({ dimColor: true, children: ['□'.repeat(cells - filled)] })] })
}

// A trade's button: Trade, then, once asked, Yes to make it
function tradeButton(key) {
  const { wants } = ERRANDS[key].trade
  return S.npcTradeAsk?.key === key && S.nowMs < S.npcTradeAsk.until
    ? { key: 'errand-pick-' + wants + ' confirm', label: 'Yes, trade ' + displayName(wants), variant: 'primary', frame: FRAME_GOLD }
    : { key: 'errand-pick-' + wants, label: 'Trade ' + displayName(wants), variant: 'primary', frame: FRAME_GREY }
}

// The band's buttons of a pick, each by its short name, an "or" between them so they read as
// two choices, or a trade's
const bandPickButtons = (elements, key) =>
  buttonsClient(
    elements,
    'band-errand-pick',
    ERRANDS[key].trade
      ? [tradeButton(key)]
      : ERRANDS[key].picks.flatMap((pick, i) => [...(i > 0 ? [{ text: 'or', dimColor: true }] : []), { key: 'errand-pick-' + pick, label: pickShort(pick), variant: 'primary' }]),
  )

// The choices of a pick side by side, each in a column of its own: its picture, a fossil's
// from the Bag or a mon's still, its name, and its Take button under them, the buttons spread
// across the same columns so each stands under its own choice
const CHOICE_HEIGHT = 32
const CHOICE_COLUMNS = 18
function pickChoices(elements, key) {
  const { Box, Svg, Text } = elements
  const picks = ERRANDS[key].trade ? [ERRANDS[key].trade.gives] : ERRANDS[key].picks
  const picture = (pick) => {
    if (FOSSILS[pick]) return [Svg({ source: itemSvg(pick), alt: pick, width: CHOICE_HEIGHT, height: CHOICE_HEIGHT })]
    const sprite = SPRITES[pick]
    return sprite ? [Svg({ source: stillSvg(pick, 'default'), alt: displayName(pick), width: Math.round((sprite.width * CHOICE_HEIGHT) / sprite.height), height: CHOICE_HEIGHT })] : []
  }
  const choice = (pick) => Box({ width: CHOICE_COLUMNS, flexDirection: 'column', alignItems: 'center', children: [...picture(pick), Text({ bold: true, children: [pickLabel(pick)] })] })
  const take = ERRANDS[key].trade ? [tradeButton(key)] : picks.map((pick) => ({ key: 'errand-pick-' + pick, label: 'Take', variant: 'primary', frame: FRAME_GREY }))
  return Box({
    flexDirection: 'column',
    width: CHOICE_COLUMNS * picks.length,
    marginTop: 1,
    children: [Box({ flexDirection: 'row', children: picks.map(choice) }), buttonsClient(elements, 'errand-pick', take, 'spread')],
  })
}

// The person to show: one waiting on your pick, one who just spoke, or one of today's places'
// with a task running
function shownErrand() {
  if (S.cozy) return null
  const running = runningErrands(S.errands)
  // A trade waits on its place's day, not everywhere
  const picking = running.find((key) => isPicking(key, S.errands[key]) && !ERRANDS[key].trade)
  if (picking) return { key: picking, words: ERRANDS[picking].thanks }
  if (S.npcSaid && S.nowMs < S.npcSaid.until) return S.npcSaid
  const here = placesToday().map((place) => place.name)
  const order = (key) => (!ERRANDS[key].trade ? 1 : tradeReady(key) ? 0 : 2)
  const today = running.filter((key) => here.includes(ERRANDS[key].at)).toSorted((a, b) => order(a) - order(b))[0]
  return today ? { key: today, words: null } : null
}

// The rows the person's row takes, for the room under the scene: their picture beside their
// lines, and a pick's choices under them
const ERRAND_ROW_ROWS = 6
const PICK_ROWS = 6
export function errandRows() {
  const shown = shownErrand()
  return shown === null ? 0 : 1 + ERRAND_ROW_ROWS + (isPicking(shown.key, S.errands[shown.key]) ? PICK_ROWS : 0)
}

// The desktop's row under the scene for the person shown: their picture, who and where, what
// they say in a speech bubble, their task's bar, and the choices of a pick
export function drawErrandRow(elements) {
  const shown = shownErrand()
  if (!shown) return []
  const { Box, Svg, Text } = elements
  const errand = ERRANDS[shown.key]
  const record = S.errands[shown.key]
  const [width, height] = NPC_SIZE
  const bar = errandBar(elements, shown.key, BAR_CELLS)
  const lines = [
    Text({ bold: true, children: [whoAt(errand)] }),
    ...(shown.words ? [speechBubble(elements, shown.words)] : []),
    ...(bar ? [bar, Text({ dimColor: true, children: [taskLine(shown.key, record.done)] })] : []),
    ...(isPicking(shown.key, record) ? [pickChoices(elements, shown.key)] : []),
  ]
  return [
    Box({
      key: 'errand-row',
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: 1,
      paddingLeft: S.narrow ? 1 : 2,
      children: [Svg({ source: bigNpcSvg(errand.npc), alt: errand.who, width: width * NPC_PX, height: height * NPC_PX }), Box({ flexDirection: 'column', paddingLeft: 1, flexShrink: 1, minWidth: 0, children: lines })],
    }),
  ]
}

// On the desktop's band the person stands at its left end, small: their picture, their short
// name and count, a short bar, or the buttons of a pick, a fossil's by its first word
const BAND_BAR_CELLS = 6
export function drawBandErrand(elements) {
  const shown = shownErrand()
  if (!shown) return []
  const { Box, Svg, Text } = elements
  const errand = ERRANDS[shown.key]
  const record = S.errands[shown.key]
  const [width, height] = NPC_SIZE
  const bar = errandBar(elements, shown.key, BAND_BAR_CELLS)
  const lines = [
    Text({ bold: true, children: [errand.short + (bar ? ' ' + countOf(shown.key, record.done) : '')] }),
    ...(bar ? [bar] : []),
    ...(isPicking(shown.key, record) ? [bandPickButtons(elements, shown.key)] : []),
  ]
  return [
    Box({
      key: 'band-errand',
      flexDirection: 'row',
      alignItems: 'center',
      paddingLeft: 1,
      flexShrink: 0,
      children: [Svg({ source: npcSvg(errand.npc), alt: errand.who, width: width * NPC_PX, height: height * NPC_PX }), Box({ flexDirection: 'column', paddingLeft: 1, children: lines })],
    }),
  ]
}
