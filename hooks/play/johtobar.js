// The gold bar atop the desktop's pane while Johto waits for its Champion: a word of it and the
// button to the Johto tab, where the S.S. Aqua sets off, till you set off or close it with its ✕,
// every session keeping it closed.

import { S } from '../state.js'
import { buttonRowCells, cellsOf, wrappedRows } from '../cells.js'
import { buttonsClient, FRAME_GOLD, FRAME_ROWS } from './buttons.js'
import { canDepart } from './departing.js'
import { panesChanged } from './panes.js'
import { WRAP_ROOM } from './today.js'
import { t } from '../i18n.js'
import { JOHTO_BAR_CLOSED_KEY } from '../storekeys.js'

// Its margin on the left, its frame, and its padding, and the gap between two of what's in it
const BAR_EDGES = 2 + 2 + 2
const BAR_GAP = 2
// The fewest columns its words take beside the title and the buttons, else they go under them
const WORDS_BESIDE = 24

export const johtoBarShown = (desktop) => desktop && canDepart() && !S.johtoBarClosed

const title = () => [t('Johto'), t('waits!')]
const words = () => t('Professor Elm calls from New Bark Town, and your S.S. Aqua Ticket takes you.')
const barButtons = () => [{ key: 'johto-go', label: t('⛵ Open Johto'), variant: 'primary', frame: FRAME_GOLD }, { key: 'johtobar-close', label: '✕' }]

// Where its words go within columns less right on its right: beside the title and the buttons
// while they have WORDS_BESIDE columns there, else on a row of their own under them, across it
function wordsPlace(columns, right) {
  const inner = columns - BAR_EDGES - right
  const left = inner - (cellsOf('⛵') + 1 + Math.max(...title().map(cellsOf))) - buttonRowCells(barButtons()) - 2 * BAR_GAP
  return left >= WORDS_BESIDE ? { under: false, columns: left } : { under: true, columns: inner }
}

// The rows it takes, the gap under it too: its frame's two, the title's two or its framed
// button's three, and its words wrapped beside or under them
export function johtoBarRows(columns, right) {
  const place = wordsPlace(columns, right)
  const lines = wrappedRows(words(), Math.floor(place.columns * WRAP_ROOM))
  // Its framed button's rows, its label's and its frame's, read here as buttons.js loads after this
  const top = Math.max(title().length, 1 + FRAME_ROWS)
  return 2 + (place.under ? top + lines : Math.max(top, lines)) + 1
}

// The bar within columns, clear on its right of what stands over the pane's top right corner
export function johtoBar(elements, columns, right) {
  const { Box, Text } = elements
  // The ship in a narrow column, Johto over its waiting beside it
  const heading = Box({
    flexDirection: 'row',
    gap: 1,
    flexShrink: 0,
    children: [Text({ children: ['⛵'] }), Box({ flexDirection: 'column', children: title().map((line) => Text({ bold: true, color: FRAME_GOLD, children: [line] })) })],
  })
  const said = Text({ dimColor: true, children: [words()] })
  const buttons = buttonsClient(elements, 'johto-bar', barButtons())
  const under = wordsPlace(columns, right).under
  return Box({
    flexDirection: under ? 'column' : 'row',
    alignItems: under ? 'stretch' : 'center',
    gap: under ? 0 : BAR_GAP,
    borderStyle: 'round',
    borderColor: FRAME_GOLD,
    paddingX: 1,
    marginLeft: 2,
    marginRight: right,
    marginBottom: 1,
    children: under
      ? [Box({ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', children: [heading, buttons] }), said]
      : [heading, Box({ flexGrow: 1, flexShrink: 1, minWidth: 0, children: [said] }), buttons],
  })
}

export async function closeJohtoBar($) {
  S.johtoBarClosed = true
  await $.store.set(JOHTO_BAR_CLOSED_KEY, true)
  panesChanged()
  $.ui.invalidate('ui.render')
}
