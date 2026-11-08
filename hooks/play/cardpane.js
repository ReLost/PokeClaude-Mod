// The Trainer Card tab beside the mon's on the desktop: the card simple, framed in its theme,
// the trainer's emblem, name, and level over the partner and the records, the badges, and how
// far along the achievements, medals, and ribbons are, with buttons to pick the theme, open the
// full card, and save either one to a file, these under the card. Then, set apart by a rule,
// the journey: how far along it is, and what comes next. A click on your trainer plays the next
// of its gestures, a few frames drawn anew as the tick moves them on.

import { ACHIEVEMENTS, CARD_THEMES, cardSummary, hearts, MEDAL_TIERS, RIBBONS } from '../card.js'
import { emblemSvg } from '../emblem.js'
import { lookOf } from '../trainer-art.js'
import { GESTURE_ORDER, GESTURES, POSE_FRAME_TICKS, poseSize, poseSvg } from '../trainer-poses.js'
import { BADGE_SIZE, badgeSvg } from '../gym-art.js'
import { GYMS } from '../gyms.js'
import { displayName } from '../names.js'
import { stillSvg } from '../paint.js'
import { SPRITES } from '../frames.js'
import { S } from '../state.js'
import { buttonsClient, FRAME_GOLD, FRAME_GREY, framedColumns, radioButtons } from './buttons.js'
import { journeyBars, nextGoals } from './journey.js'
import { CARD_PANE_ID, sectionBreak, tabChangedAlone } from './panes.js'
import { clientKey, clientsDown } from '../clients.js'
import { t } from '../i18n.js'

const EMBLEM_PX = 56
// The trainer beside the emblem, at twice its pixels
const TRAINER_PX = 2
const BADGE_PX = 3
const PARTNER_PX = 72
// The records the tab shows, of the card's, the rest on the full one
const RECORDS = ['Pokédex caught', 'Pokédex seen', 'Shiny caught', 'Pokémon raised', 'Highest level', 'Work streak', 'Best friend']

const heading = ({ Text }, words) => Text({ bold: true, children: [words.toUpperCase()] })

// A click on your trainer: the next gesture in turn, from its first frame
export function nextCardGesture() {
  S.cardGesture = { kind: GESTURE_ORDER[S.cardGestureNext], start: S.tick, drawn: 0 }
  S.cardGestureNext = (S.cardGestureNext + 1) % GESTURE_ORDER.length
  tabChangedAlone(CARD_PANE_ID)
}
const gestureFrame = (gesture) => Math.floor((S.tick - gesture.start) / POSE_FRAME_TICKS)

// Each tick: the card alone drawn anew as the gesture's frame moves on, and at rest once it's
// played
export function stepCardGesture() {
  const gesture = S.cardGesture
  if (!gesture) return
  const frame = gestureFrame(gesture)
  if (frame === gesture.drawn) return
  S.cardGesture = frame >= GESTURES[gesture.kind].length ? null : { ...gesture, drawn: frame }
  tabChangedAlone(CARD_PANE_ID)
}

// Your trainer as the card shows it, in the gesture's frame playing, with a spot over it for the
// click, as the starters' pictures have
function trainerPicture({ Box, Client, Svg }, look) {
  const gesture = S.cardGesture
  const [width, height] = poseSize()
  const touch = clientsDown() ? [] : [Client({ key: clientKey('card-trainer'), module: '../touch-client.js', width: '100%', height: '100%', props: { spots: [{ press: 'card-trainer', left: 0, right: 1, card: [] }] } })]
  return Box({
    position: 'relative',
    children: [
      Svg({ source: poseSvg(look, gesture?.kind ?? null, gesture?.drawn ?? 0), alt: t('Your trainer'), width: width * TRAINER_PX, height: height * TRAINER_PX }),
      Box({ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, children: touch }),
    ],
  })
}

export function cardScreen(elements, save, at, columns) {
  const { Box, Svg, Text } = elements
  const { s, level, fav, trainer, beaten, earned, fame, rows } = cardSummary(save, at)
  const theme = CARD_THEMES[save.cardTheme] ? save.cardTheme : 'default'
  const look = lookOf(save.trainerLook)
  const lookLabel = look ? t('🎨 Change look') : t('🎨 Make your trainer')
  const frame = theme === 'default' ? 'error' : CARD_THEMES[theme][0]
  const done = ACHIEVEMENTS.filter((a) => a.value(s) >= a.target).length
  const medals = MEDAL_TIERS.toReversed()
    .map((tier) => [tier, s.medals.filter((m) => m.tier === tier).length])
    .filter(([, n]) => n > 0)
    .map(([tier, n]) => t('{n} ' + tier, { n }))
  const ribbons = RIBBONS.filter((r) => r.earned(s)).length
  const sprite = fav ? SPRITES[fav.name] : null
  const partner = fav
    ? [
        Box({
          flexDirection: 'row',
          gap: 2,
          alignItems: 'center',
          children: [
            ...(sprite ? [Svg({ source: stillSvg(fav.name, 'default'), alt: displayName(fav.name), width: Math.round((sprite.width * PARTNER_PX) / sprite.height), height: PARTNER_PX })] : []),
            Box({
              flexDirection: 'column',
              children: [
                Text({ bold: true, children: [fav.nickname ?? displayName(fav.name)] }),
                Text({ children: ['Lv. ' + fav.level + ' · ' + hearts(fav.friendship)] }),
              ],
            }),
          ],
        }),
      ]
    : [Text({ dimColor: true, children: [t('No Pokémon raised yet.')] })]
  const records = rows.filter(([label]) => RECORDS.includes(label))
  const width = Math.max(...records.map(([label]) => t(label).length))
  const card = Box({
    flexDirection: 'column',
    gap: 1,
    borderStyle: 'round',
    borderColor: frame,
    paddingX: 2,
    paddingY: 1,
    children: [
      Box({
        flexDirection: 'row',
        gap: 2,
        alignItems: 'center',
        children: [
          ...(look ? [trainerPicture(elements, look)] : []),
          Svg({ source: emblemSvg(level, false, earned === GYMS.length, fame.length > 0), alt: t('Trainer emblem'), width: EMBLEM_PX, height: EMBLEM_PX }),
          Box({
            flexDirection: 'column',
            flexGrow: 1,
            flexShrink: 1,
            minWidth: 0,
            children: [Text({ bold: true, children: [trainer] }), Text({ dimColor: true, children: [t('Trainer Lv. {level} · Badges {n} / {total}', { level, n: earned, total: GYMS.length })] })],
          }),
          // The look changed from the card's top right corner, its icon one the desktop draws two
          // columns wide as the button's region is measured, which ✏ is not
          Box({ alignSelf: 'flex-start', flexShrink: 0, width: framedColumns(lookLabel), children: [buttonsClient(elements, 'card-look', [{ key: 'look-edit', label: lookLabel, variant: 'primary', frame: FRAME_GOLD }])] }),
        ],
      }),
      heading(elements, t('Partner')),
      ...partner,
      heading(elements, t('Records')),
      Box({ flexDirection: 'column', children: records.map(([label, value]) => Text({ children: [t(label).padEnd(width) + '  ' + value] })) }),
      heading(elements, t('Badges')),
      Box({ flexDirection: 'row', gap: 1, flexWrap: 'wrap', children: GYMS.map((g) => Svg({ source: badgeSvg(g.key, !beaten[g.key]), alt: beaten[g.key] ? t('{badge} Badge', { badge: g.badge }) : t('A badge still to win'), width: BADGE_SIZE * BADGE_PX, height: BADGE_SIZE * BADGE_PX })) }),
      Text({ children: [t('🏅 Achievements {done} / {achievements}   🎖 Type Medals {medals}   🎀 Ribbons {ribbons} / {allRibbons}', { done, achievements: ACHIEVEMENTS.length, medals: medals.length > 0 ? medals.join(', ') : t('none yet'), ribbons, allRibbons: RIBBONS.length })] }),
    ],
  })
  const themes = buttonsClient(elements, 'card-theme', radioButtons(['default', ...Object.keys(CARD_THEMES)].map((name) => ({ key: 'card-theme-' + name, label: t(name[0].toUpperCase() + name.slice(1)) })), 'card-theme-' + theme))
  return Box({
    flexDirection: 'column',
    gap: 1,
    paddingX: 1,
    children: [
      card,
      Text({ dimColor: true, children: [t("The card's frame:")] }),
      themes,
      buttonsClient(elements, 'card-actions', [
        { key: 'card-full', label: t('🌐 Open the full card'), variant: 'primary', frame: FRAME_GOLD },
        { key: 'card-save-simple', label: t('💾 Save the simple card'), frame: FRAME_GREY },
        { key: 'card-png', label: t('🖼 Save it as a picture'), frame: FRAME_GREY },
        { key: 'card-save-full', label: t('💾 Save the full card'), frame: FRAME_GREY },
        { key: 'card-folder', label: t('📂 Open the photos'), frame: FRAME_GREY },
      ]),
      sectionBreak(elements, t('🧭 JOURNEY'), columns),
      Box({ flexDirection: 'column', children: journeyBars().map((line) => Text({ children: [line] })) }),
      Box({ flexDirection: 'column', children: [Text({ bold: true, children: [t('Next')] }), ...nextGoals(S.bagRead?.bag ?? {}).map((line) => Text({ children: [line] }))] }),
    ],
  })
}
