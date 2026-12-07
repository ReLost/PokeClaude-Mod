// The Party's mons to switch in through a trainer's battle, as the pane shows them under the
// scene while it has the room, in place of the one button naming the Party's best: each with its
// picture, name, and level, framed in gold with a ⭐ where its type is super effective on the
// foe's mon standing, marked ✖ where it can't hurt it, and greyed, with why, while it can't
// battle. With too little room for the pictures, those fit to battle as a row of buttons by
// name, marked alike. A press switches it in, as /pokemon <mon> does.

import { cellsOf } from '../cells.js'
import { DESKTOP_LINE_PX, TICK_MS } from '../constants.js'
import { edgeOf } from '../gyms.js'
import { SPRITES } from '../frames.js'
import { displayName } from '../names.js'
import { stillSvg } from '../paint.js'
import { SEEN_SHADE } from '../pokedex.js'
import { conditionOf, levelOf, nameOf } from '../records.js'
import { S } from '../state.js'
import { partyList } from '../team.js'
import { switchable } from './gyms.js'
import { pictureGrid } from './panes.js'
import { rowLines } from './buttons.js'
import { t } from '../i18n.js'
import { buttonsClient, FRAME_GOLD, FRAME_GREY, FRAME_ROWS } from '../clients.js'

// Each mon's picture this tall, and the columns and rows a framed cell takes: the frame, the
// picture, and its two lines
const PICTURE_HEIGHT_PX = 32
const CELL_COLUMNS = 20
const CELL_ROWS = 2 + Math.ceil(PICTURE_HEIGHT_PX / DESKTOP_LINE_PX) + 2
// The section's title over the cells, as many rows as it wraps to, and the row left clear above it
const TITLE = '🔁 Switch in from your Party (⭐ super effective):'
const headRows = (columns) => 1 + Math.ceil(cellsOf(t(TITLE)) / Math.max(1, columns - 4))

// The mons to show, the one on show left out, while a trainer's mon stands and fights. The pane
// asks each time it draws, so they're kept for a second while the battle and the mon stay.
const KEPT_TICKS = 1000 / TICK_MS
let kept = { key: null, mons: [] }
function switchMons() {
  if (!S.wild?.trainer || S.wild.phase === 'fleeing') return []
  const key = [S.wild.mon, S.mon, Math.floor(S.tick / KEPT_TICKS)].join(' ')
  if (kept.key !== key) kept = { key, mons: partyList().filter((name) => name !== S.mon && SPRITES[name]) }
  return kept.mons
}
const across = (columns) => Math.max(1, Math.floor(columns / CELL_COLUMNS))

// The rows the section takes in a pane so many columns wide, or 0 with none to show
export function partySwitchRows(columns) {
  const count = switchMons().length
  if (count === 0) return 0
  const lines = Math.ceil(count / across(columns))
  return headRows(columns) + lines * CELL_ROWS + (lines - 1)
}

// The row of buttons in the pictures' place, under the section's title: the mons fit to battle,
// each by its mark and name, framed in gold where super effective and in grey else, a column
// clear on each side
function rowButtons() {
  return switchMons()
    .filter(switchable)
    .map((name) => {
      const { times } = edgeOf(name, S.wild.mon)
      return { key: 'gym-switch-' + name, label: markOf(times) + nameOf(name), frame: times >= 2 ? FRAME_GOLD : FRAME_GREY }
    })
}
const ROW_PAD = 2
// The rows the row of buttons takes, its title's and the lines it wraps into, each as tall as
// its frames make it, or 0 with none fit to battle
export function partyRowRows(columns) {
  const buttons = rowButtons()
  return buttons.length === 0 ? 0 : headRows(columns) + rowLines(buttons, columns - 2 * ROW_PAD) * (1 + FRAME_ROWS)
}
function partyRow({ Box, Text, ...elements }) {
  const buttons = rowButtons()
  if (buttons.length === 0) return []
  const title = Text({ dimColor: true, children: [t(TITLE)] })
  return [Box({ key: 'party-switch', flexDirection: 'column', marginTop: 1, paddingX: ROW_PAD, children: [title, buttonsClient({ Box, Text, ...elements }, 'gym-party-buttons', buttons)] })]
}

// A mon's mark by how hard its type hits the foe's mon: ⭐ super effective, ✖ not at all
const markOf = (times) => (times >= 2 ? '⭐ ' : times === 0 ? '✖ ' : '')

function cellOf(name) {
  const able = switchable(name)
  const { times } = edgeOf(name, S.wild.mon)
  const mark = markOf(times)
  const sprite = SPRITES[name]
  const scale = PICTURE_HEIGHT_PX / sprite.height
  return {
    key: name,
    alt: displayName(name),
    svg: able ? stillSvg(name, 'default') : stillSvg(name, 'default', SEEN_SHADE),
    size: [Math.round(sprite.width * scale), PICTURE_HEIGHT_PX],
    lines: [mark + nameOf(name), able ? 'Lv. ' + levelOf(name) : (conditionOf(name) ?? t("can't battle"))],
    frame: able && times >= 2 ? FRAME_GOLD : FRAME_GREY,
    off: !able,
  }
}

// The section, or none with no mon to show: the pictures, or the row of buttons where the rows
// given are too few for them
export function partySwitch(elements, columns, rows) {
  const mons = switchMons()
  if (mons.length === 0) return []
  if (rows < partySwitchRows(columns)) return partyRow(elements)
  const { Box, Text } = elements
  return [
    Box({
      key: 'party-switch',
      flexDirection: 'column',
      marginTop: 1,
      paddingX: 1,
      children: [
        Box({ paddingLeft: 1, children: [Text({ dimColor: true, children: [t(TITLE)] })] }),
        pictureGrid(elements, mons.map(cellOf), across(columns), 'gym-party'),
      ],
    }),
  ]
}
