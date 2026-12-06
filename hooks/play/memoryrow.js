// The row under the scene on the desktop while a day in the past shows: its date and place, your
// trainer's thought of it, the mon echoing by or then against now, and Celebi's hint, then, once
// it offers, its button back to today.

import { backOffered, echoNow } from '../celebi.js'
import { wrappedRows } from '../cells.js'
import { clockTime } from '../journal.js'
import { displayName } from '../names.js'
import { inPast } from '../past-art.js'
import { S } from '../state.js'
import { t } from '../i18n.js'
import { fullDate, shortDate } from '../dates.js'
import { buttonsClient, FRAME_GREY } from '../clients.js'

const CELEBI_GREEN = '#7fd36b'
// The columns of the row's padding, either side
const PADDING = 2
const OFFER = 'Celebi circles you, restless: it wants to take you back to today.'

// Your thought of the day: the sentence the capsule kept of your work, or, with none, of the day
function thoughtOf(view) {
  if (view.first) return t('“I remember those days... my first week with Claude, and with you, {name}.”', { name: view.mon ? displayName(view.mon) : '' })
  if (view.sentence) return t('“I remember that day... {sentence}”', { sentence: view.sentence })
  return t('“I remember that day... {place}, and {name} at my side.”', { place: view.place?.name ?? '', name: view.mon ? displayName(view.mon) : '' })
}
// The mon echoing by, with when it was met then, or the day against today
function echoLine(view) {
  const echo = echoNow(view.echoes, S.celebi.memory, S.nowMs)
  if (echo) {
    const at = new Date(echo.at)
    const when = view.first ? shortDate([at.getMonth() + 1, at.getDate()]) + ', ' + clockTime(echo.at) : clockTime(echo.at)
    return t('Echo: {name}, {when}', { name: displayName(echo.mon), when })
  }
  return t('Then: {then} caught · Now: {now} caught', { then: view.dexThen ?? '?', now: S.caughtCount })
}

const titleOf = (view) => '🕰️ ' + t('A day in the past') + ' · ' + fullDate(new Date(view.date)) + (view.place ? ' · ' + view.place.icon + ' ' + view.place.name : '')

// The rows the row takes on the desktop, as the pane leaves room for it: its margin, the title and
// the thought as they wrap, the echo's line, and Celebi's offer and its button, the most they take
export function memoryRowRows() {
  if (!inPast()) return 0
  const view = S.memoryView
  const columns = (S.paneColumns ?? Infinity) - 2 * PADDING
  return 1 + wrappedRows(titleOf(view), columns) + wrappedRows('💭 ' + thoughtOf(view), columns) + 1 + wrappedRows('🍃 ' + t(OFFER), columns) + 1
}

export function drawMemoryRow(elements) {
  if (!inPast()) return []
  const { Box, Text } = elements
  const view = S.memoryView
  const offered = backOffered(S.celebi.memory, S.nowMs)
  const rows = [
    Text({ bold: true, children: [titleOf(view)] }),
    Text({ italic: true, children: ['💭 ' + thoughtOf(view)] }),
    Text({ dimColor: true, children: [echoLine(view)] }),
    Text({ color: CELEBI_GREEN, children: ['🍃 ' + t(offered ? OFFER : 'Something green flickers between the trees...')] }),
    ...(offered ? [buttonsClient(elements, 'memory', [{ key: 'memory-back', label: t('🍃 Back to today'), variant: 'primary', frame: FRAME_GREY }])] : []),
  ]
  return [Box({ key: 'memory-row', flexDirection: 'column', marginTop: 1, paddingLeft: PADDING, paddingRight: PADDING, children: rows })]
}
