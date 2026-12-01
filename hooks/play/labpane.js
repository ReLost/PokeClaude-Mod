// Professor Oak's Lab, a tab from Trainer Lv. 4 that Cozy mode sets aside: his lab drawn with him
// in it, moving gently, his tip of the day, his rating of your Pokédex and the next one, the
// research desk as the Pokédex's goals have it, the shelf of his Who's that Pokémon? mons, and
// his notes, newest first. In a terminal, the same in words but the picture and the notes,
// which /pokemon oak lists.

import { DESKTOP_CELL_PX, TICK_MS } from '../constants.js'
import { SPRITES } from '../frames.js'
import { dayKey, journalDays } from '../journal.js'
import { labSvg, LAB_SIZE } from '../lab-art.js'
import { displayName } from '../names.js'
import { tipOfDay } from '../oaktips.js'
import { stillSvg } from '../paint.js'
import { researchFacts, researchFrom, researchGoals, researchOn } from '../research.js'
import { S } from '../state.js'
import { oakNotesOf } from './guide.js'
import { RATED_AT, ratingWords } from './oakreports.js'
import { LAB_PANE_ID, sectionBreak, tabChangedAlone } from './panes.js'
import { quizShelfOf } from './quiz.js'
import { isOpen } from '../trainerlevel.js'
import { t } from '../i18n.js'

// The picture moves on a frame every LAB_FRAME_TICKS while the tab is open, drawn at most
// LAB_PX CSS pixels a pixel
export const LAB_FRAME_TICKS = 2000 / TICK_MS
const LAB_UNSEEN_TICKS = 60000 / TICK_MS
const LAB_PX = 4
// The shelf's mons, at this many CSS pixels a pixel, in cells this many columns wide
const SHELF_PX = 2
const SHELF_CELL_COLUMNS = 12
// The newest shown on the shelf, the rest counted, so the tab stays within what the desktop draws
const SHELF_SHOWN = 12
const SHADOW = '#4a4a5c'

// Each tick: the picture's next frame once LAB_FRAME_TICKS have passed, while the tab is open on
// the desktop, the picture's alone
export function stepLab() {
  // Closed, its frames start afresh, so it reopens with his eyes open
  if (!S.openTabs.has(LAB_PANE_ID)) S.labFrames = 0
  if (S.cozy || !S.desktopOn || !isOpen('lab') || !S.openTabs.has(LAB_PANE_ID) || S.tick % LAB_FRAME_TICKS !== 0) return
  // A frame asked for and not drawn yet, as the desktop leaves a tab out of sight undrawn, holds the
  // next back, till LAB_UNSEEN_TICKS let go of it
  if ((S.labDrawnAt ?? -Infinity) < (S.labAskedAt ?? -Infinity) && S.tick - S.labAskedAt < LAB_UNSEEN_TICKS) return
  S.labFrames += 1
  S.labAskedAt = S.tick
  tabChangedAlone(LAB_PANE_ID)
}

// What the tab shows, read from the save: the day's tip, the rating, the research desk's lines,
// the shelf newest first, this week's quiz mon while it waits for a guess, and his notes
export async function labData($) {
  const now = await $.clock.now()
  const day = dayKey(now)
  const research = researchOn() ? researchFrom(await $.store.get('research')) : null
  const quiz = await $.store.get('oakQuiz')
  return {
    now,
    tip: tipOfDay(day, isOpen),
    rated: Number(await $.store.get('dexRated')) || 0,
    caught: S.caughtCount,
    research: research ? researchGoals(research, await researchFacts($)) : [],
    shelf: quizShelfOf(await $.store.get('quizShelf')).toReversed(),
    waiting: quiz?.asked && !quiz.tried && !quiz.answered && !quiz.revealed && Object.hasOwn(SPRITES, quiz.mon) ? quiz.mon : null,
    notes: oakNotesOf(await $.store.get('oakNotes')),
  }
}
// The same kept between the picture's frames, read again only once the tab is drawn for another
// reason: its draws counted, less those the frames made
export async function labDataHeld($) {
  const key = S.paneVersion + ' ' + ((S.tabDraws.get(LAB_PANE_ID) ?? 0) - S.labFrames)
  if (S.labHeld?.key !== key) S.labHeld = { key, data: await labData($) }
  return S.labHeld.data
}

// His rating of your Pokédex, the latest, and the next one ahead, in lines: by the kinds caught as
// well as the rating saved, which a catch passing a step runs ahead of a while, a rating saved
// off its steps, as a broken save may hold, as none at all
function ratingLines({ rated, caught }) {
  const told = RATED_AT.includes(rated) ? rated : 0
  const reached = RATED_AT.filter((n) => n <= Math.max(told, caught)).at(-1) ?? 0
  const next = RATED_AT.find((n) => n > reached)
  return [
    reached > 0 ? '“' + ratingWords(reached) + '”' : t('No rating yet: Professor Oak rates your Pokédex at {n} kinds caught.', { n: RATED_AT[0] }),
    ...(next && reached > 0 ? [t('Next rating at {n} kinds: {left} to go.', { n: next, left: next - caught })] : []),
  ]
}

// The tab in a terminal: the tip, the rating, the research desk, and how full the shelf is
export function labText(data) {
  return [
    "🧪 " + t("Professor Oak's Lab"),
    '💡 ' + data.tip,
    ...ratingLines(data),
    ...data.research,
    t("Who's that Pokémon? shelf: {n} so far.", { n: data.shelf.length }),
    t('/pokemon oak lists his notes.'),
  ].join('\n')
}

// The shelf: each mon shown, with ✓ for a right guess, and this week's while it waits as a shadow
function shelfRows(elements, data, columns) {
  const { Box, Svg, Text } = elements
  const tiles = [
    ...(data.waiting ? [{ mon: data.waiting, shade: SHADOW, alt: t("Who's that Pokémon?"), line: '???' }] : []),
    ...data.shelf.slice(0, SHELF_SHOWN - (data.waiting ? 1 : 0)).map((q) => ({ mon: q.mon, shade: null, alt: displayName(q.mon), line: displayName(q.mon) + (q.right ? ' ✓' : '') })),
  ]
  const more = Math.max(0, data.shelf.length + (data.waiting ? 1 : 0) - SHELF_SHOWN)
  if (tiles.length === 0) return [Text({ dimColor: true, children: [t('Nothing on the shelf yet. Professor Oak asks once a week.')] })]
  const across = Math.max(1, Math.floor(columns / SHELF_CELL_COLUMNS))
  const cell = (tile) =>
    Box({
      width: SHELF_CELL_COLUMNS,
      flexDirection: 'column',
      alignItems: 'center',
      children: [
        Svg({ source: stillSvg(tile.mon, 'default', tile.shade), alt: tile.alt, width: SPRITES[tile.mon].width * SHELF_PX, height: SPRITES[tile.mon].height * SHELF_PX }),
        Text({ dimColor: true, wrap: 'truncate', children: [tile.line] }),
      ],
    })
  const rows = []
  for (let i = 0; i < tiles.length; i += across) rows.push(Box({ key: 'shelf-' + i / across, flexDirection: 'row', alignItems: 'flex-end', children: tiles.slice(i, i + across).map(cell) }))
  return [Box({ flexDirection: 'column', gap: 1, children: rows }), ...(more > 0 ? [Text({ dimColor: true, children: [t('And {n} more from earlier weeks.', { n: more })] })] : [])]
}

// His notes by day, newest first, each with its time
function noteRows({ Box, Text }, data) {
  if (data.notes.length === 0) return [Text({ dimColor: true, children: [t('Nothing here yet.')] })]
  return journalDays(data.notes, data.now).map(({ day, entries }) =>
    Box({ flexDirection: 'column', children: [Text({ bold: true, children: [day] }), ...entries.map((n) => Text({ children: [n.time + ' ' + n.text] }))] }),
  )
}

// The tab on the desktop, columns wide, the picture at frame, a whole number of CSS pixels a pixel
export function labScreen(elements, data, frame, columns) {
  const { Box, Svg, Text } = elements
  const px = Math.max(1, Math.min(LAB_PX, Math.floor((columns * DESKTOP_CELL_PX) / LAB_SIZE[0])))
  const [width, height] = LAB_SIZE.map((n) => n * px)
  return Box({
    flexDirection: 'column',
    gap: 1,
    paddingX: 1,
    children: [
      Text({ bold: true, children: ['🧪 ' + t("Professor Oak's Lab")] }),
      Svg({ source: labSvg(frame), alt: t('Professor Oak in his lab'), width, height }),
      Box({ flexDirection: 'column', children: [Text({ bold: true, children: ['💡 ' + t('Tip of the day')] }), Text({ children: [data.tip] })] }),
      Box({ flexDirection: 'column', children: [sectionBreak(elements, '📕 ' + t('POKÉDEX RATING'), columns), ...ratingLines(data).map((line) => Text({ children: [line] }))] }),
      ...(data.research.length > 0 ? [Box({ flexDirection: 'column', children: [sectionBreak(elements, '🔬 ' + t('RESEARCH DESK'), columns), ...data.research.map((line) => Text({ children: [line] }))] })] : []),
      Box({ flexDirection: 'column', gap: 1, children: [sectionBreak(elements, '❓ ' + t("WHO'S THAT POKÉMON?"), columns), ...shelfRows(elements, data, columns)] }),
      Box({ flexDirection: 'column', gap: 1, children: [sectionBreak(elements, '📜 ' + t('NOTES'), columns), ...noteRows(elements, data)] }),
    ],
  })
}
