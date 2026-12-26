// The mon's diary, a tab of its own opened from the Journal, from 1.6.0: a page of paper at a time,
// the newest first, with its day and place, its writer's words, its drawing, and its signature

import { buttonsClient } from '../clients.js'
import { DESKTOP_CELL_PX } from '../constants.js'
import { dexKey } from '../dex.js'
import { longDay } from '../dates.js'
import { diaryOf, diaryText, DIARY_TITLE, NO_PAGES, pagePlace } from '../diary.js'
import { drawingOf, PRINT_SIZE, printSvg } from '../diary-art.js'
import { SPRITES } from '../frames.js'
import { t } from '../i18n.js'
import { cozyAside } from '../modes.js'
import { displayName } from '../names.js'
import { stillSvg } from '../paint.js'
import { placeOfKey } from '../routes.js'
import { S } from '../state.js'
import { DIARY_KEY } from '../storekeys.js'
import { holdTab } from './guide.js'
import { DIARY_PANE_ID } from './paneids.js'
import { heldPane, readTab } from './panes.js'

// Paper and ink, the same in a light and a dark theme
const [PAPER, INK, FADED] = ['#f3ead6', '#4a3c30', '#6f5e4c']
const WRITER_PX = 36
const DRAWING_PX = 2
const PRINT_PX = 3
// The columns a page's edges and padding take beside its drawing
const PAGE_EDGES = 6

// A page on its paper, its drawing no wider than columns leave it
function pageCard({ Box, Svg, Text }, page, columns) {
  const place = pagePlace(page)
  const name = displayName(page.mon)
  const drawing = drawingOf(page.drawn, { night: page.night === true, kind: page.place === null ? null : placeOfKey(page.place)?.kind })
  const px = Math.min(DRAWING_PX, ((columns - PAGE_EDGES) * DESKTOP_CELL_PX) / drawing.size[0])
  const ink = (text, style = {}) => Text({ color: INK, ...style, children: [text] })
  return Box({
    key: 'diary-' + page.day,
    flexDirection: 'column',
    gap: 1,
    borderStyle: 'round',
    borderColor: FADED,
    backgroundColor: PAPER,
    paddingX: 2,
    children: [
      Box({ flexDirection: 'row', gap: 1, alignItems: 'center', children: [
        ...(Object.hasOwn(SPRITES, dexKey(page.mon)) ? [Svg({ source: stillSvg(dexKey(page.mon), 'default'), alt: name, width: WRITER_PX, height: WRITER_PX })] : []),
        Box({ flexDirection: 'column', flexShrink: 1, children: [ink(longDay(page.day), { bold: true }), ...(place ? [ink(place, { color: FADED })] : [])] }),
      ] }),
      Box({ flexDirection: 'column', children: page.lines.map((line) => ink(line)) }),
      Svg({ source: drawing.svg, alt: t('A drawing by {name}', { name }), width: Math.round(drawing.size[0] * px), height: Math.round(drawing.size[1] * px) }),
      Box({ flexDirection: 'row', gap: 1, justifyContent: 'flex-end', alignItems: 'center', children: [
        ink(page.sign, { italic: true }),
        Svg({ source: printSvg(page.mon), alt: '', width: PRINT_SIZE[0] * PRINT_PX, height: PRINT_SIZE[1] * PRINT_PX }),
      ] }),
    ],
  })
}

export function registerDiary(on) {
  on('ui.render', { component: 'Pane', requestId: DIARY_PANE_ID }, async ($, e) => {
    await readTab($, e.requestId)
    const elements = $.ui.resolve(e)
    const { Box, Text } = elements
    if (S.cozy) return Text({ children: [cozyAside(DIARY_TITLE, 'is').text] })
    const desktop = e.surface === 'desktop'
    // A desktop tab drawn already is drawn again as it was, the diary not read for it
    const held = desktop ? heldPane(e) : null
    if (held) return held
    const diary = diaryOf(await $.store.get(DIARY_KEY))
    if (!desktop) return Text({ children: [diaryText(diary)] })
    const total = diary.pages.length
    if (total === 0) return holdTab(elements, e, Text({ children: [t(NO_PAGES)] }))
    S.diaryPage = Math.min(S.diaryPage, total - 1)
    const pager = total > 1
      ? [Box({ flexDirection: 'row', gap: 1, alignItems: 'center', children: [
          buttonsClient(elements, 'diary-pager', [
            { key: 'diary-prev', label: '◀', plain: true },
            { key: 'diary-next', label: '▶', plain: true },
          ]),
          Text({ children: [t('Page {n} of {total}, newest first', { n: S.diaryPage + 1, total })] }),
        ] })]
      : []
    return holdTab(elements, e, Box({ flexDirection: 'column', gap: 1, children: [pageCard(elements, diary.pages.at(-1 - S.diaryPage), e.props.bodyColumns - 2), ...pager] }))
  })
}
