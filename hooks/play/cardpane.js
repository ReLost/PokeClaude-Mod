// The Trainer Card tab beside the mon's on the desktop: the card simple, framed in its theme,
// the trainer's emblem, name, and level over the partner and the records, the badges, and how
// far along the achievements, ribbons, and Type Medals are, each folded under its title till
// opened, with buttons to pick the theme, open the full card, and save either one to a file,
// these under the card. Then, set apart by a rule,
// the journey: how far along it is, and what comes next. A click on your trainer plays the next
// of its gestures, and one on your partner a flourish of its type, a few frames drawn anew as the
// tick moves them on.

import { achievementProgress, ACHIEVEMENTS, CARD_THEMES, cardSummary, hearts, medalGoal, medalsWon, RIBBONS, themesOpen, trainerXp, unlocksIn } from '../card.js'
import { levelProgress, TOP_LEVEL } from '../trainerlevel.js'
import { emblemSvg } from '../emblem.js'
import { lookOf } from '../trainer-art.js'
import { GESTURE_ORDER, GESTURES, POSE_FRAME_TICKS, poseSize, poseSvg } from '../trainer-poses.js'
import { BADGE_SIZE, badgeSvg } from '../gym-art.js'
import { DEX, isCaught, LEGENDARY } from '../dex.js'
import { ROUTES } from '../routes.js'
import { fullDate } from '../texts.js'
import { GYMS } from '../gyms.js'
import { JOHTO_GYMS } from '../gyms-johto.js'
import { displayName } from '../names.js'
import { flourishSvg, partnerCanvas, signatureSvg } from '../paint.js'
import { prepareAttack } from '../attacks.js'
import { signatureOf } from '../moves.js'
import { sawMove } from '../research.js'
import { IDLE_MOVE_TICKS } from '../idlemoves.js'
import { MON_TYPES } from '../types.js'
import { SPRITES } from '../frames.js'
import { S } from '../state.js'
import { buttonsClient, FRAME_GOLD, FRAME_GREY, framedColumns, radioButtons } from './buttons.js'
import { favoriteCommand } from './trainer.js'
import { toast } from './toasts.js'
import { nameOf } from '../records.js'
import { journeyBars, nextGoals } from './journey.js'
import { CARD_PANE_ID, panesChanged, sectionBreak, tabChangedAlone } from './panes.js'
import { clientKey, clientsDown } from '../clients.js'
import { t, typeName } from '../i18n.js'
import { bySurface } from '../surface.js'

const EMBLEM_PX = 56
// The trainer beside the emblem, at twice its pixels
const TRAINER_PX = 2
const BADGE_PX = 3
const PARTNER_PX = 72
// The records the tab shows, of the card's, the rest on the full one
const RECORDS = ['Pokédex caught', 'Pokédex seen', 'Shiny caught', 'Unown Report', 'Researched', 'Pokémon raised', 'Highest level', 'Work streak', 'Best friend', 'Battle Tower']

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

// A click on your partner, in turn: a flourish of its types, as its idle moves play on the scene,
// with a hop as it starts, a mon of two types taking them in turn; then its signature move, as the
// welcome shows a starter's move, seen for its research
export function nextCardFlourish(mon) {
  const types = MON_TYPES[mon] ?? ['Normal']
  const played = S.cardFlourishes
  S.cardFlourishes += 1
  const signature = signatureOf(mon)
  const seed = Math.floor(Math.random() * 0x7fffffff)
  const play = { mon, start: S.tick, seed, drawn: 0 }
  S.cardFlourish =
    signature && played % 2 === 1
      ? { ...play, attack: { ...prepareAttack(signature, { side: 'right', seed, x: 0, home: 0 }), start: S.tick } }
      : { ...play, type: types[Math.floor(played / 2) % types.length] }
  if (S.cardFlourish.attack) sawMove(mon, signature)
  tabChangedAlone(CARD_PANE_ID)
}
// A frame of the flourish every so many ticks, and the hop's lift in its first frames
const FLOURISH_FRAME_TICKS = 2
const HOP = [1, 2, 3, 3, 2, 1]

// Each tick: the card alone drawn anew as the flourish's frame moves on, and at rest once it's
// played
export function stepCardFlourish() {
  const flourish = S.cardFlourish
  if (!flourish) return
  const frame = Math.floor((S.tick - flourish.start) / FLOURISH_FRAME_TICKS)
  if (frame === flourish.drawn) return
  S.cardFlourish = S.tick - flourish.start >= (flourish.attack?.ticks ?? IDLE_MOVE_TICKS) ? null : { ...flourish, drawn: frame }
  tabChangedAlone(CARD_PANE_ID)
}

// Till the first click on your trainer or partner, a word that they move when clicked, naming
// those the card shows; none while the Clients are down, as nothing there takes a click
function tapHint({ Text }, tapped, trainer, partner) {
  if (tapped || clientsDown() || (!trainer && !partner)) return []
  const words = trainer && partner ? t('👆 Click your trainer or your partner to see them move.') : trainer ? t('👆 Click your trainer to see them move.') : t('👆 Click your partner to see it move.')
  return [Text({ dimColor: true, children: [words] })]
}

// While no partner is picked for the card, the pick of one in a gold frame under the partner it
// shows meanwhile, the highest level: the PARTNER_CHOICES highest of the box. Once one is picked
// it goes, /pokemon favorite changing it from then on.
const PARTNER_CHOICES = 8
function partnerPick(elements, save, box) {
  const { Box, Text } = elements
  const picked = typeof save.favorite === 'string' && box.some((m) => m.name === save.favorite)
  if (picked || box.length === 0) return []
  const choices = box.slice(0, PARTNER_CHOICES).map((m) => ({ key: 'card-fav-' + m.name, label: (m.nickname ?? displayName(m.name)) + ' Lv. ' + m.level }))
  return [
    Box({
      flexDirection: 'column',
      borderStyle: 'round',
      borderColor: FRAME_GOLD,
      paddingX: 1,
      children: [Text({ color: FRAME_GOLD, bold: true, children: [t('⭐ Pick the partner your card shows')] }), buttonsClient(elements, 'card-fav', radioButtons(choices, null))],
    }),
  ]
}

// A pick of your partner, told with the command that changes it from then on
export async function pressPartnerPick($, key) {
  const mon = key.slice('card-fav-'.length)
  const reply = await favoriteCommand($, mon)
  toast($, (await $.store.get('favorite')) === mon ? t(bySurface("{name} is your partner on the card now. The ⭐ button on a mon's card in the Box changes it.", '{name} is your partner on the card now. /pokemon favorite <mon> changes it.'), { name: nameOf(mon) }) : reply.text)
}

// A picture with a spot over it for a click, as the starters' pictures have
function clickable({ Box, Client }, press, picture) {
  const touch = clientsDown() ? [] : [Client({ key: clientKey(press), module: '../touch-client.js', width: '100%', height: '100%', props: { spots: [{ press, left: 0, right: 1, card: [] }] } })]
  return Box({ position: 'relative', children: [picture, Box({ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, children: touch })] })
}

// Your trainer as the card shows it, in the gesture's frame playing, a click playing the next
function trainerPicture(elements, look) {
  const gesture = S.cardGesture
  const [width, height] = poseSize()
  return clickable(elements, 'card-trainer', elements.Svg({ source: poseSvg(look, gesture?.kind ?? null, gesture?.drawn ?? 0), alt: t('Your trainer'), width: width * TRAINER_PX, height: height * TRAINER_PX }))
}

// Your partner as the card shows it, its sprite PARTNER_PX tall, in the frame of its flourish or
// its signature move playing, a click playing the next
function partnerPicture(elements, mon) {
  const play = S.cardFlourish?.mon === mon ? S.cardFlourish : null
  const scale = PARTNER_PX / SPRITES[mon].height
  const [width, height] = partnerCanvas(mon)
  const svg = play?.attack ? signatureSvg(mon, play.attack) : flourishSvg(mon, 'default', play, play ? (HOP[play.drawn] ?? 0) : 0)
  return clickable(elements, 'card-partner-' + mon, elements.Svg({ source: svg, alt: displayName(mon), width: Math.round(width * scale), height: Math.round(height * scale) }))
}

// The achievements, the ribbons, and the Type Medals, every one with how far along it is, each
// kind under a title that folds it open and away, folded till opened, as any session last left it.
// A folded one holding something unlocked since it was last opened or folded is marked ✨.
function cardFolds(elements, s, seen, dex) {
  const { Text } = elements
  S.cardUnlocks = unlocksIn(s)
  const fresh = (name) => S.cardUnlocks[name].some((unlock) => !seen.includes(unlock))
  const done = ACHIEVEMENTS.filter((a) => achievementProgress(a, s).done).length
  const won = medalsWon(s.medals)
  const achievements = ACHIEVEMENTS.map((a) => {
    const progress = achievementProgress(a, s)
    return Text({ dimColor: !progress.done, bold: progress.done, children: [(progress.done ? '✓ ' : '· ') + t(a.name) + ' · ' + t(a.goal) + ' · ' + progress.words] })
  })
  // A ribbon counted toward, while not earned, says how far along it is
  const ribbonCount = (r) => (r.value && !r.earned(s) ? ' · ' + r.value(s) + ' / ' + r.n : '')
  const ribbons = RIBBONS.map((r) => Text({ dimColor: !r.earned(s), bold: r.earned(s), children: [(r.earned(s) ? '🎀 ' : '· ') + t('{ribbon} Ribbon', { ribbon: t(r.name) }) + ' · ' + t(r.goal, { n: r.n }) + ribbonCount(r)] }))
  const medals = s.medals.map((m) => Text({ dimColor: !m.tier, bold: Boolean(m.tier), children: [(MEDAL_ICONS[m.tier] ?? '· ') + typeName(m.type) + ' · ' + m.caught + ' / ' + m.total + ' · ' + medalGoal(m)] }))
  const legends = legendLines(dex).map(({ caught, words }) => Text({ dimColor: !caught, bold: caught, children: [words] }))
  // What the archive remembers, with since when the months count under it
  const history = s.history.length > 0
    ? [...s.history.map((line) => Text({ children: [line.words] })), ...(s.monthsSince ? [Text({ dimColor: true, children: [s.monthsSince] })] : [])]
    : [Text({ dimColor: true, children: ['· ' + t('Nothing counted yet: a month of work fills this in.')] })]
  // The mons longest at your side, and under them the ones let go for good
  const bonds = s.bonds.length > 0
    ? s.bonds.map((line) => Text({ children: [line.words] }))
    : [Text({ dimColor: true, children: ['· ' + t('No days counted yet: a mon out while you work builds its days with you.')] })]
  // The trophy case, with since when it counts what the save kept no record of before
  const trophies = s.trophies.length > 0
    ? [...s.trophies.map((line) => Text({ children: [line.words] })), ...(s.trophiesSince ? [Text({ dimColor: true, children: [s.trophiesSince] })] : [])]
    : [Text({ dimColor: true, children: ['· ' + t('No trophies yet: the Hall of Fame, the Battle Tower, rematches, and Team Rocket fill the case.')] })]
  return [
    cardFold(elements, 'achievements', '🏅 ' + t('Achievements · {done} / {total}', { done, total: ACHIEVEMENTS.length }), achievements, fresh),
    cardFold(elements, 'ribbons', '🎀 ' + t('Ribbons · {done} / {total}', { done: RIBBONS.filter((r) => r.earned(s)).length, total: RIBBONS.length }), ribbons, fresh),
    cardFold(elements, 'medals', '🎖 ' + t('Type Medals') + (won.length > 0 ? ' · ' + won.join(' · ') : ''), medals, fresh),
    cardFold(elements, 'legends', '⚡ ' + t('Legends · {done} / {total}', { done: s.legends.length, total: LEGENDARY.length }), legends, fresh),
    cardFold(elements, 'trophies', '🏆 ' + t('Trophies · {n}', { n: s.trophies.length }), trophies, fresh),
    cardFold(elements, 'bonds', '💗 ' + t('Bonds · {n}', { n: s.bonds.length }), bonds, fresh),
    ...(s.historyOff ? [] : [cardFold(elements, 'history', '📜 ' + t('Work rhythm · {n}', { n: s.history.length }), history, fresh)]),
  ]
}
const MEDAL_ICONS = { gold: '🥇 ', silver: '🥈 ', bronze: '🥉 ' }

// A region's eight badges, those won in their colors, the rest grey, as the card and your room's
// badge case show them
export const badgeRow = ({ Box, Svg }, beaten, gyms = GYMS) =>
  Box({ flexDirection: 'row', gap: 1, flexWrap: 'wrap', children: gyms.map((g) => Svg({ source: badgeSvg(g.key, !beaten[g.key]), alt: beaten[g.key] ? t('{badge} Badge', { badge: g.badge }) : t('A badge still to win'), width: BADGE_SIZE * BADGE_PX, height: BADGE_SIZE * BADGE_PX })) })

// Each legendary mon on the card: once caught, the day and the place it was caught, or met for
// one caught before that was kept; once seen, its name; else ???
export function legendLines(dex) {
  return LEGENDARY.map((key) => {
    const entry = dex[key]
    if (isCaught(entry)) {
      const at = new Date(entry.caught)
      const day = Number.isFinite(at.getTime()) ? ' · ' + t('caught {date}', { date: fullDate(at) }) : ''
      const place = ROUTES.find((p) => p.name === (entry.caughtAt ?? entry.at))
      const where = place ? ' · ' + place.icon + ' ' + place.name : ''
      return { caught: true, words: '✓ ' + displayName(key) + day + where }
    }
    return { caught: false, words: '· ' + (entry ? displayName(key) + ' · ' + t('seen, not caught yet') : '??? · ' + t('not met yet')) }
  })
}
function cardFold(elements, name, title, lines, fresh) {
  const { Box } = elements
  const open = S.cardOpen.includes(name)
  const fold = buttonsClient(elements, 'card-fold-' + name, [{ key: 'card-fold-' + name, label: (open ? '▾ ' : '▸ ') + title + (!open && fresh(name) ? '  ✨' : ''), plain: true, bold: true }])
  return Box({ flexDirection: 'column', children: [fold, ...(open ? [Box({ flexDirection: 'column', paddingLeft: 2, children: lines })] : [])] })
}

// A section opened or folded has its unlocks seen: those it drew last, added to the seen as saved
export async function seeCardUnlocks($, name) {
  const saved = await $.store.get('cardSeen')
  const seen = Array.isArray(saved) ? saved : []
  const unseen = (S.cardUnlocks?.[name] ?? []).filter((unlock) => !seen.includes(unlock))
  if (unseen.length > 0) await $.store.set('cardSeen', [...seen, ...unseen])
}

// The first click on your trainer or partner told, so the card's word of it goes
export async function cardTapped($) {
  if ((await $.store.get('cardTapped')) === true) return
  await $.store.set('cardTapped', true)
  panesChanged()
}

// The Card tab's sections unfolded as saved, as the sync and a press read them; whether they changed
export async function readCardOpen($) {
  const saved = await $.store.get('cardOpen')
  const open = Array.isArray(saved) ? saved.filter((name) => typeof name === 'string') : []
  const changed = open.join() !== S.cardOpen.join()
  S.cardOpen = open
  return changed
}

export function cardScreen(elements, save, at, columns) {
  const { Box, Svg, Text } = elements
  const { s, level, fav, trainer, beaten, johtoBeaten, redWins, earned, fame, rows, rank } = cardSummary(save, at)
  const theme = CARD_THEMES[save.cardTheme] ? save.cardTheme : 'default'
  const progress = levelProgress(level, trainerXp(save))
  const look = lookOf(save.trainerLook)
  const lookLabel = look ? t('🎨 Change look') : t('🎨 Make your trainer')
  // The Pokédex completed, the card is framed in double gold whatever its theme
  const master = s.caught >= DEX.length
  const frame = master ? FRAME_GOLD : theme === 'default' ? 'error' : CARD_THEMES[theme][0]
  const sprite = fav ? SPRITES[fav.name] : null
  const partner = fav
    ? [
        Box({
          flexDirection: 'row',
          gap: 2,
          alignItems: 'center',
          children: [
            ...(sprite ? [partnerPicture(elements, fav.name)] : []),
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
    borderStyle: master ? 'double' : 'round',
    borderColor: frame,
    paddingX: 2,
    paddingY: 1,
    children: [
      // Wrapping in a narrow pane, so the name and level keep room of their own
      Box({
        flexDirection: 'row',
        flexWrap: 'wrap',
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
            children: [
              Text({ bold: true, children: [trainer] }),
              Text({ dimColor: true, children: [t('Trainer Lv. {level} · Badges {n} / {total}', { level, n: earned, total: GYMS.length })] }),
              ...(progress ? [Text({ dimColor: true, children: [progress] })] : []),
              ...(rank ? [Text({ children: ['🔬 ' + t(rank.name)] })] : []),
              ...(master ? [Text({ bold: true, color: FRAME_GOLD, children: [t('🎓 Pokédex Master')] })] : []),
              ...(level >= TOP_LEVEL ? [Text({ bold: true, color: FRAME_GOLD, children: [t('🏆 Pokémon Master')] })] : []),
            ],
          }),
          // The look changed from the card's top right corner, its icon one the desktop draws two
          // columns wide as the button's region is measured, which ✏ is not
          Box({ alignSelf: 'flex-start', flexShrink: 0, width: framedColumns(lookLabel), children: [buttonsClient(elements, 'card-look', [{ key: 'look-edit', label: lookLabel, frame: FRAME_GOLD, emojiOut: true }])] }),
        ],
      }),
      ...tapHint(elements, save.cardTapped === true, Boolean(look), Boolean(sprite)),
      heading(elements, t('Partner')),
      ...partner,
      ...partnerPick(elements, save, s.box),
      heading(elements, t('Records')),
      Box({ flexDirection: 'column', children: records.map(([label, value]) => Text({ children: [t(label).padEnd(width) + '  ' + value] })) }),
      heading(elements, t('Badges')),
      badgeRow(elements, beaten),
      ...(johtoBeaten
        ? [
            heading(elements, t('Johto badges') + (redWins > 0 ? ' · ★ ' + t(redWins === 1 ? 'Red beaten on Mt. Silver' : 'Red beaten on Mt. Silver ×{n}', { n: redWins }) : '')),
            badgeRow(elements, johtoBeaten, JOHTO_GYMS),
          ]
        : []),
      ...cardFolds(elements, s, save.cardSeen ?? [], save.dex && typeof save.dex === 'object' ? save.dex : {}),
    ],
  })
  const themes = buttonsClient(elements, 'card-theme', radioButtons(['default', ...themesOpen(level)].map((name) => ({ key: 'card-theme-' + name, label: t(name[0].toUpperCase() + name.slice(1)) })), 'card-theme-' + theme))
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
        { key: 'card-png', label: t('🖼 Save it as a picture'), frame: FRAME_GREY },
        { key: 'card-folder', label: t('📂 Open the photos'), frame: FRAME_GREY },
      ]),
      sectionBreak(elements, t('🧭 JOURNEY'), columns),
      Box({ flexDirection: 'column', children: journeyBars().map((line) => Text({ children: [line] })) }),
      Box({ flexDirection: 'column', children: [Text({ bold: true, children: [t('Next')] }), ...nextGoals(S.bagRead?.bag ?? {}).map((line) => Text({ children: [line] }))] }),
    ],
  })
}
