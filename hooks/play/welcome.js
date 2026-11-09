// Trainer mode's start, drawn: the welcome, on the desktop Professor Oak a step at a time
// ending with the three starters to choose from as pictures with buttons, in the terminal as
// words, and on the desktop the birthday picker over the scene once the partner is chosen.

import { clientKey, clientsDown } from '../clients.js'
import { TICK_MS } from '../constants.js'
import { dexKey } from '../dex.js'
import { SPRITES } from '../frames.js'
import { displayName } from '../names.js'
import { bigNpcSvg, NPC_SIZE } from '../npc-art.js'
import { soloSvg } from '../paint.js'
import { MOVE_FX, movesOf } from '../moves.js'
import { prepareAttack } from '../attacks.js'
import { SECRET_STARTER, SHOWN_MOVES, STARTERS } from '../starters.js'
import { S } from '../state.js'
import { shortDate } from '../texts.js'
import { MON_TYPES } from '../types.js'
import { buttonsClient, FRAME_GOLD, FRAME_GREY } from './buttons.js'
import { chooseHint, welcomeMode } from './onboarding.js'
import { pictureGrid } from './panes.js'
import { difficultyChoice, modeChoice } from './settings.js'
import { lookBody } from './lookscreen.js'
import { LANGUAGES, t, typeName } from '../i18n.js'

const WELCOME = 'Welcome to the world of Pokémon! Professor Oak has three Pokémon for you.'
// The terminal's welcome says, a line each, how to pick the way to play, the difficulty, which
// waits for Trainer Lv. 10 once the partner is chosen, your name and the language, and the partner
const MODE_HINT = 'How to play: Trainer, the full story (recommended); Free, any mon; or Cozy, idle and with no fights. /pokemon mode free or /pokemon mode cozy switches.'
const DIFFICULTY_HINT = 'Pallet Town is gentle, Indigo League a challenge: /pokemon difficulty indigo picks it now, or later at Trainer Lv. 10.'
const NAME_HINT = 'Your name for your Trainer Card: /pokemon name Ash.'
function welcomeWords() {
  const other = S.language === 'pl' ? 'en' : 'pl'
  return [
    chooseHint(),
    t(WELCOME),
    t(MODE_HINT),
    ...(welcomeMode() === 'cozy' ? [] : [t(DIFFICULTY_HINT)]),
    t(NAME_HINT) + ' 🌐 ' + LANGUAGES[other] + ': /pokemon language ' + other,
  ]
}

// Professor Oak, as npc-art.js draws him
const OAK_PX = 4

// What Professor Oak says at each of the welcome's steps
const OAK_SAYS = {
  oak: 'Hello there! Welcome to the world of Pokémon! My name is Oak, and I have three Pokémon for you. Your partner will work beside you, grow with your work, and meet wild mons along the way. First, how would you like to play? You can change it any time in Settings.',
  name: 'First, what is your name? It goes on your Trainer Card.',
  look: "Let me get a look at you! Pick each part, or roll the dice. You'll stand on your Trainer Card, and now and then beside your partner.",
  difficulty: 'How hard should your journey be? You can change it any time in Settings.',
  starter: 'Now choose your partner! It joins your box, and in Trainer mode only the mons you catch and raise can join it.',
}

// The starters to choose from: the three, and Pikachu once the secret is found
const startersShown = () => (S.secretStarter ? [...STARTERS, SECRET_STARTER] : STARTERS)

// The starters stand breathing, and every SHOW_MS the next shows off its move, each in a row
// as wide and tall as the widest and tallest needs, so they all draw at one scale
const SHOW_MS = 2000
// The rows of the empty spot under the starters' buttons
const SECRET_ROWS = 3
const SHOW_TICKS = SHOW_MS / TICK_MS
const MOVE_ROOM = 18
const HEAD_ROOM = 3
const SHOWN = [...STARTERS, SECRET_STARTER]
const SHOW_COLUMNS = Math.max(...SHOWN.map((key) => SPRITES[key].width)) + MOVE_ROOM
const SHOW_ROWS = Math.max(...SHOWN.map((key) => Math.ceil(SPRITES[key].height / 2))) + HEAD_ROOM
// The move playing in the turn under way, made once a turn
let shown = null
function showing() {
  const turn = Math.floor(S.tick / SHOW_TICKS)
  const starters = startersShown()
  if (shown?.turn !== turn || shown.count !== starters.length) {
    const mon = starters[turn % starters.length]
    // Its own move as it knows it, or one of the moves' it doesn't, as Pikachu's
    const move = movesOf(mon).find((m) => m.name === SHOWN_MOVES[mon]) ?? { name: SHOWN_MOVES[mon], ...MOVE_FX[SHOWN_MOVES[mon]] }
    shown = { turn, mon, count: starters.length, attack: { ...prepareAttack(move, { side: 'right', seed: turn, x: 0, home: 0 }), start: turn * SHOW_TICKS } }
  }
  const playing = S.tick - shown.attack.start < shown.attack.ticks
  return playing ? shown : null
}
const starterSvg = (key) => {
  const now = showing()
  return soloSvg(key, now?.mon === key ? now.attack : null, SHOW_COLUMNS, SHOW_ROWS)
}

// The welcome's next step, as a button
// Its key names the step it moves on from, so a second press after the step moved on does nothing
const nextKey = () => 'welcome-next-' + S.welcomeStep
const next = (elements) => buttonsClient(elements, 'welcome-next', [{ key: nextKey(), label: t('Next ▸'), variant: 'primary', frame: FRAME_GREY }])

// Pikachu found, centered under the three and a little bigger, its types and move under it, a
// click on it or its gold-framed button choosing it
const SECRET_SHARE = '40%'
function secretStarter(elements, m) {
  const { Box, Client, Svg, Text } = elements
  const touch = clientsDown() ? [] : [Client({ key: clientKey('starter-secret-pick'), module: '../touch-client.js', width: '100%', height: '100%', props: { spots: [{ press: 'starter-pick-' + m.key, left: 0, right: 1, card: [m.alt] }] } })]
  return Box({
    flexDirection: 'column',
    alignItems: 'center',
    marginTop: 1,
    children: [
      Box({
        width: SECRET_SHARE,
        flexDirection: 'column',
        alignItems: 'center',
        position: 'relative',
        children: [
          Svg({ source: m.svg, alt: m.alt }),
          ...m.lines.map((line) => Text({ dimColor: true, children: [line] })),
          Box({ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, children: touch }),
        ],
      }),
      // Its region across the whole row, the button centered in it, as the three's are, so the
      // frame is never cut by a region fit too close
      buttonsClient(elements, 'starter-secret-pick-button', [{ key: 'starter-pick-' + m.key, label: m.alt, variant: 'primary', frame: FRAME_GOLD }], 'spread'),
    ],
  })
}

// What the welcome's step asks for under Oak's words, columns wide
function stepBody(elements, columns) {
  if (S.welcomeStep === 'oak') return [modeChoice(elements, { client: 'welcome-mode', prefix: 'welcome-mode-', chosen: welcomeMode(), columns }), next(elements)]
  if (S.welcomeStep === 'name') return [elements.Client({ key: clientKey('trainer-name'), module: '../name-client.js', props: { frame: FRAME_GREY, placeholder: t('Your name'), skip: t('Skip'), submit: t('save') } })]
  if (S.welcomeStep === 'look') return lookBody(elements, [{ key: nextKey(), label: t('Next ▸'), variant: 'primary', frame: FRAME_GREY }], 'welcome-look-')
  if (S.welcomeStep === 'difficulty') return [difficultyChoice(elements, columns, 'welcome-difficulty'), next(elements)]
  const entry = (key) => ({ key, alt: displayName(key), svg: starterSvg(key), lines: [MON_TYPES[dexKey(key)].map((type) => typeName(type)).join(' / '), '✨ ' + SHOWN_MOVES[key]] })
  // Under the buttons, an empty spot that takes clicks and shows nothing, till Pikachu comes and
  // stands there, a little bigger than the three
  const secret = S.secretStarter ? [secretStarter(elements, entry(SECRET_STARTER))] : clientsDown() ? [] : [elements.Client({ key: clientKey('starter-secret'), module: '../touch-client.js', width: '100%', height: SECRET_ROWS, props: { spots: [{ press: 'starter-secret', left: 0, right: 1, card: [] }] } })]
  return [
    pictureGrid(elements, STARTERS.map(entry), STARTERS.length, 'starter'),
    buttonsClient(elements, 'starters', STARTERS.map((key) => ({ key: 'starter-pick-' + key, label: displayName(key), variant: 'primary', frame: FRAME_GREY })), 'spread'),
    ...secret,
  ]
}

// The welcome in the mon's pane: in the terminal the words, on the desktop Professor Oak a
// step at a time, his greeting, your name, your look, the difficulty, then the starters, a click on one
// or its button choosing it
export function welcomeScreen(elements, e) {
  const { Box, Svg, Text } = elements
  if (e.surface !== 'desktop') return Text({ children: [welcomeWords().join('\n')] })
  const oak = Svg({ source: bigNpcSvg('oak'), alt: t('Professor Oak'), width: NPC_SIZE[0] * OAK_PX, height: NPC_SIZE[1] * OAK_PX })
  const says = Box({ flexDirection: 'column', flexGrow: 1, flexShrink: 1, minWidth: 0, children: [Text({ bold: true, children: [t('Professor Oak')] }), Text({ children: [t(OAK_SAYS[S.welcomeStep])] })] })
  // The language in the top right corner, a press switching to the other
  const other = S.language === 'pl' ? 'en' : 'pl'
  const language = Box({ alignSelf: 'flex-start', flexShrink: 0, children: [buttonsClient(elements, 'welcome-language', [{ key: 'setting:language ' + other, label: '🌐 ' + LANGUAGES[other], frame: FRAME_GREY }])] })
  return Box({
    flexDirection: 'column',
    gap: 1,
    paddingX: 1,
    children: [Box({ flexDirection: 'row', gap: 2, alignItems: 'center', children: [oak, says, language] }), ...stepBody(elements, e.props.bodyColumns - 2)],
  })
}

// The band's words while no partner is chosen, as the terminal's pane has them
export const welcomeLine = ({ Text }) => Text({ children: [welcomeWords().join('\n')] })

// The birthday picker, a month and a day moved with arrows, then saved or skipped. Its words
// stop short of the Card button in the pane's top right corner.
const CARD_ROOM = 10
// The whole row is one Client, its words between the buttons, since every Client must draw
// within the desktop's time and a step drawing many at once courts one missing it
export function birthdayPicker(elements) {
  const { Box, Text } = elements
  // A part's name between its arrows, like "◀ Month ▶"
  const arrows = (part, name) => [
    { key: 'bday-' + part + '-prev', label: '◀', plain: true },
    { text: name, dimColor: true },
    { key: 'bday-' + part + '-next', label: '▶', plain: true },
  ]
  return Box({
    flexDirection: 'column',
    paddingLeft: 1,
    paddingRight: CARD_ROOM,
    marginBottom: 1,
    children: [
      Text({ children: [t("When is your birthday? From the day before to the day after there's a party, and a present for you.")] }),
      buttonsClient(elements, 'birthday', [
        { text: shortDate(S.birthdayDraft), bold: true },
        ...arrows('month', t('Month')),
        { text: '│', dimColor: true },
        ...arrows('day', t('Day')),
        { key: 'bday-save', label: t('Save'), variant: 'primary' },
        { key: 'bday-skip', label: t('Skip') },
      ]),
    ],
  })
}
