// The birthday's month and day picked with arrows, as the welcome's picker and the Settings tab
// draw it, for play/buttons.js's buttonsClient: the date, the month between its arrows, the day
// between its, and the buttons given after them. Its presses are play/onboarding.js's.

import { cellsOf } from '../cells.js'
import { S } from '../state.js'
import { shortDate } from '../texts.js'
import { t } from '../i18n.js'

// The cells the widest date takes in the language picked, a two-digit day in each month, and one
// to spare for bold letters drawn a little wider, so the arrows after it stay put as it changes
const dateCells = () => Math.max(...Array.from({ length: 12 }, (_, i) => cellsOf(shortDate([i + 1, 28])))) + 1

export function birthdayButtons(ends) {
  // A part's name between its arrows, like "◀ Month ▶"
  const arrows = (part, name) => [
    { key: 'bday-' + part + '-prev', label: '◀', plain: true },
    { text: name, dimColor: true },
    { key: 'bday-' + part + '-next', label: '▶', plain: true },
  ]
  return [{ text: shortDate(S.birthdayDraft), bold: true, width: dateCells() }, ...arrows('month', t('Month')), { text: '│', dimColor: true }, ...arrows('day', t('Day')), ...ends]
}
