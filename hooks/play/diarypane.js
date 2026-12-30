// The mon's diary, a tab of its own opened from the Journal, from 1.6.0: a page of paper at a time,
// the newest first, with its day and place, its writer's words, its drawing, a buddy's note in the
// margin, and its signature; and from 1.6.1 the star that keeps a page past the last ones

import { buttonsClient, FRAME_GOLD, FRAME_GREY, radioButtons } from '../clients.js'
import { DESKTOP_CELL_PX } from '../constants.js'
import { dexKey } from '../dex.js'
import { longDay } from '../dates.js'
import { diaryOf, diaryText, DIARY_TITLE, keptOf, NO_PAGES, pageHand, pagePlace } from '../diary.js'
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
const NOTE_PX = 22
const NOTE_INK = '#5a4a90'
// The columns a page's edges and padding take beside its drawing
const PAGE_EDGES = 6

// A page on its paper, its drawing no wider than columns leave it
function pageCard({ Box, Svg, Text }, page, columns) {
  const place = pagePlace(page)
  const name = displayName(page.mon)
  const at = page.place === null ? null : placeOfKey(page.place)
  const drawing = drawingOf(page.drawn, { night: page.night === true, kind: at?.kind, pink: at?.pink, hand: pageHand(page) })
  const px = Math.min(DRAWING_PX, ((columns - PAGE_EDGES) * DESKTOP_CELL_PX) / drawing.size[0])
  const ink = (text, style = {}) => Text({ color: INK, ...style, children: [text] })
  const face = (mon, px) => (Object.hasOwn(SPRITES, dexKey(mon)) ? [Svg({ source: stillSvg(dexKey(mon), 'default'), alt: displayName(mon), width: px, height: px })] : [])
  const note = page.note ? [Box({ flexDirection: 'row', gap: 1, alignItems: 'center', children: [...face(page.note.mon, NOTE_PX), Box({ flexShrink: 1, children: [ink(page.note.line, { color: NOTE_INK, italic: true })] })] })] : []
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
        ...face(page.mon, WRITER_PX),
        Box({ flexDirection: 'column', flexShrink: 1, children: [ink(longDay(page.day) + (page.star ? ' ⭐' : ''), { bold: true }), ...(place ? [ink(place, { color: FADED })] : [])] }),
      ] }),
      Box({ flexDirection: 'column', children: page.lines.map((line) => ink(line)) }),
      Svg({ source: drawing.svg, alt: t('A drawing by {name}', { name }), width: Math.round(drawing.size[0] * px), height: Math.round(drawing.size[1] * px) }),
      ...note,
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
    if (diary.pages.length === 0) return holdTab(elements, e, Text({ children: [t(NO_PAGES)] }))
    // Every page or those kept alone, asked once one is
    const kept = keptOf(diary)
    if (kept.length === 0) S.diaryKept = false
    const pages = S.diaryKept ? kept : diary.pages
    S.diaryPage = Math.min(S.diaryPage, pages.length - 1)
    const page = pages.at(-1 - S.diaryPage)
    const shows = [{ key: 'diary-all', label: t('All pages') }, { key: 'diary-kept', label: t('⭐ Kept ones') }]
    const filter = kept.length > 0 ? [buttonsClient(elements, 'diary-shows', radioButtons(shows, S.diaryKept ? 'diary-kept' : 'diary-all'))] : []
    const turn = pages.length > 1
      ? [
          buttonsClient(elements, 'diary-pager', [
            { key: 'diary-prev', label: '◀', plain: true },
            { key: 'diary-next', label: '▶', plain: true },
          ]),
          Text({ children: [t('Page {n} of {total}, newest first', { n: S.diaryPage + 1, total: pages.length })] }),
        ]
      : []
    const star = buttonsClient(elements, 'diary-star', [page.star ? { key: 'diary-star:' + page.day, label: t('⭐ Kept'), frame: FRAME_GOLD } : { key: 'diary-star:' + page.day, label: t('☆ Keep this page'), frame: FRAME_GREY }])
    const under = Box({ flexDirection: 'row', flexWrap: 'wrap', columnGap: 1, alignItems: 'center', children: [...turn, star] })
    return holdTab(elements, e, Box({ flexDirection: 'column', gap: 1, children: [...filter, pageCard(elements, page, e.props.bodyColumns - 2), under] }))
  })
}
