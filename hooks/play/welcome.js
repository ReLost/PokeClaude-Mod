// Trainer mode's start, drawn: the welcome, on the desktop Professor Oak a step at a time
// ending with the three starters to choose from as pictures with buttons, in Free and Cozy mode
// every gen 1 mon in pages under them, in the terminal as words, and on the desktop the birthday
// picker over the scene once the partner is chosen.

import { cellsOf } from '../cells.js'
import { buttonsClient, clientKey, clientsDown, FRAME_GOLD, FRAME_GREY, radioButtons } from '../clients.js'
import { TICK_MS } from '../constants.js'
import { dexKey, dexNumber } from '../dex.js'
import { SPRITES } from '../frames.js'
import { displayName } from '../names.js'
import { bigNpcSvg, NPC_SIZE } from '../npc-art.js'
import { soloSvg, stillSvg } from '../paint.js'
import { colorPages, dexGrid } from '../pokedex.js'
import { MOVE_FX, movesOf } from '../moves.js'
import { prepareAttack } from '../attacks.js'
import { SECRET_STARTER, SHOWN_MOVES, STARTERS } from '../starters.js'
import { S } from '../state.js'
import { MON_TYPES } from '../types.js'
import { bigLeaderSvg } from '../gym-art.js'
import { glitchSvg } from '../glitch.js'
import { glitchSeed } from './secretwelcome.js'
import { greeting } from './trainer.js'
import { speechBubble } from '../band.js'
import { anyPartner, chooseHint, oversleptNow, WELCOME_STEPS, welcomeMode } from './onboarding.js'
import { pictureGrid, sectionBreak } from './panes.js'
import { choiceTable, difficultyChoice, modeChoice } from './settings.js'
import { lookBody } from './lookscreen.js'
import { birthdayButtons } from './birthday.js'
import { LANGUAGES, t, typeName } from '../i18n.js'
import { opensAt } from '../trainerlevel.js'

const WELCOME = 'Welcome to the world of Pokémon! Professor Oak has three Pokémon for you.'
// In Free and Cozy mode, where any mon may be the partner
const WELCOME_ANY = 'Welcome to the world of Pokémon! Professor Oak has a partner for you: one of three starters, or any mon you like.'
// The terminal's welcome says, a line each, how to pick the way to play, the difficulty, which
// can change any time, your name and the language, and the partner
const MODE_HINT = 'How to play: Trainer, the full story (recommended); Free, any mon; or Cozy, idle and with no fights. /pokemon mode free or /pokemon mode cozy switches.'
const OPEN_HINT = 'Free mode opens the features with your Trainer level, as Trainer mode does, or all at once with /pokemon showall on.'
const DIFFICULTY_HINT = 'Pallet Town is gentle, Indigo League a challenge: /pokemon difficulty indigo picks it, and you can change it any time.'
const NAME_HINT = 'Your name for your Trainer Card: /pokemon name Ash.'
// A terminal's welcome has no look step, so it says how to pick a girl's look
const GENDER_HINT = 'Once your partner is chosen, /pokemon look girl or boy picks your gender.'
function welcomeWords() {
  const other = S.language === 'pl' ? 'en' : 'pl'
  return [
    chooseHint(),
    t(anyPartner() ? WELCOME_ANY : WELCOME),
    t(MODE_HINT),
    // How the features open is Free mode's choice alone
    ...(welcomeMode() === 'free' ? [t(OPEN_HINT)] : []),
    ...(welcomeMode() === 'cozy' ? [] : [t(DIFFICULTY_HINT)]),
    // Cozy mode's short welcome asks for no name
    (welcomeMode() === 'cozy' ? '' : t(NAME_HINT) + ' ' + t(GENDER_HINT) + ' ') + '🌐 ' + LANGUAGES[other] + ': /pokemon language ' + other,
  ]
}

// Professor Oak, as npc-art.js draws him, and Meowth popping up at the motto's end
const OAK_PX = 4
const MEOWTH_PX = 2
// Who a pose of the motto's is, as story.js's JJ_MOTTO names them, jessie-up being Jessie
const ROCKET_NAMES = { jessie: 'Jessie', james: 'James' }
const rocketName = (pose) => ROCKET_NAMES[pose.split('-')[0]]

// What Professor Oak says at each of the welcome's steps
const OAK_SAYS = {
  oak: 'Hello there! Welcome to the world of Pokémon! My name is Oak, and I have three Pokémon for you. Your partner will work beside you, grow with your work, and meet wild mons along the way. First, how would you like to play? You can change it any time in Settings.',
  open: 'In Free mode any mon is yours to show from the start. And the rest? Shall it open one step at a time as your Trainer level grows, as in Trainer mode, or all at once? You can change it any time in Settings.',
  name: 'What is your name? It goes on your Trainer Card.',
  look: "Let me get a look at you! Pick each part, or roll the dice. You'll stand on your Trainer Card, and now and then beside your partner.",
  difficulty: 'How hard should your journey be? You can change it any time in Settings.',
  starter: 'Now choose your partner! It joins your box, and in Trainer mode only the mons you catch and raise can join it.',
}
// What he says to a trainer named Ash, who overslept the three, as the show has it
const OVERSLEPT_SAYS = {
  late: 'Ash! There you are at last... I am afraid you overslept. The other trainers came at dawn, and all three Pokémon are gone. There is nothing left for you.',
  one: '...Well. Now that I think of it, there is one more. It is a little wilful, and it does not care for its Poké Ball, but it is yours if you want it.',
}
// What he says once the taps found Pikachu
const SECRET_SAYS = 'Oh? Where did that Pikachu come from? It must have slipped out of its Poké Ball again. It is a little wilful, and it does not care for its ball, but it seems to have taken a liking to you. It is yours if you want it.'
// What he says instead in Free and Cozy mode, where any mon may be the partner, its name step
// coming in Free mode after how the features open
const ANY_SAYS = {
  oak: 'Hello there! Welcome to the world of Pokémon! My name is Oak, and any Pokémon can be your partner. It will work beside you, grow with your work, and meet wild mons along the way. First, how would you like to play? You can change it any time in Settings.',
  name: 'What is your name? It goes on your Trainer Card.',
  starter: 'Now choose your partner: one of the three, or any mon below! It joins your box, and the mons you catch join it too.',
}
// An Ash at the starter step hears he overslept the three, and a moment later of the one left.
// The one left is there once S.secretStarter is on, which play/onboarding.js turns on after the
// wait, so his word for it and what is drawn under him always say the same thing.
const AGAIN_SAYS = 'All your Pokémon have fainted for good... Let them rest. Your journey goes on: choose a new partner to travel with.'
const oakSays = (step) => (S.partnerAgain ? AGAIN_SAYS : oversleptNow() ? (S.secretStarter ? OVERSLEPT_SAYS.one : OVERSLEPT_SAYS.late) : (anyPartner() && ANY_SAYS[step]) || (step === 'starter' && S.secretStarter && SECRET_SAYS) || OAK_SAYS[step])

// The starters to choose from: the three, and in Trainer mode Pikachu once the secret is found
const startersShown = () => (oversleptNow() ? [SECRET_STARTER] : S.secretStarter && !anyPartner() ? [...STARTERS, SECRET_STARTER] : STARTERS)

// The starters stand breathing, and every SHOW_MS the next shows off its move, each in a row
// as wide and tall as the widest and tallest needs, so they all draw at one scale
const SHOW_MS = 2000
// The rows of the empty spot under the starters' buttons
const SECRET_ROWS = 6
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
// In Free and Cozy mode, over the list of every mon, they stand still, see play/ticking.js
const starterSvg = (key) => {
  const now = anyPartner() ? null : showing()
  return glitched(soloSvg(key, now?.mon === key ? now.attack : null, SHOW_COLUMNS, SHOW_ROWS))
}
// A picture of the welcome's as MissingNo.'s glitch has it while it's on
const glitched = (svg) => {
  const seed = glitchSeed()
  return seed === null ? svg : glitchSvg(svg, seed)
}

// The welcome's next step, as a button
// Its key names the step it moves on from, so a second press after the step moved on does nothing
const nextKey = () => 'welcome-next-' + S.welcomeStep
const next = (elements) => buttonsClient(elements, 'welcome-next', [{ key: nextKey(), label: t('Next ▸'), variant: 'primary', frame: FRAME_GREY }])

// The three gone, their places left as dimmed Poké Balls with nobody in them
const EMPTY_PLACE = '◌'
const emptyPlaces = ({ Box, Text }) =>
  Box({
    flexDirection: 'row',
    justifyContent: 'center',
    columnGap: 4,
    children: STARTERS.map((key) => Text({ key, dimColor: true, children: [EMPTY_PLACE] })),
  })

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

// Free mode's two ways for the features to open, radio style, each with what it means
const OPEN_CHOICES = [
  { key: 'welcome-open-steps', name: 'Step by step', features: 'A few open at each Trainer level', best: 'Learning the game as you go' },
  { key: 'welcome-open-all', name: 'All at once', features: 'All open from the start', best: 'Knowing the game already' },
]
const OPEN_ROWS = [
  ['Features', (c) => c.features],
  ['Best for', (c) => c.best],
  ['Change it later', () => 'In Settings'],
]
// Free mode's choice of how the features open, laid out as the ways to play are, a table of
// what sets them apart under the radio buttons
const openChoice = (elements, columns) =>
  choiceTable(elements, { client: 'welcome-open', choices: OPEN_CHOICES, chosen: S.welcomeAllOpen ? 'welcome-open-all' : 'welcome-open-steps', rows: OPEN_ROWS, columns })

// On Oak's greeting, the theme to play in the background, and beside it a version a little
// different: framed links, as no button opens a page, each language with its own
const INTRO_URLS = { en: 'https://www.youtube.com/watch?v=JuYeHPFR3f0', pl: 'https://www.youtube.com/watch?v=ferXnJM0GI8' }
const OTHER_INTRO_URLS = { en: 'https://www.youtube.com/watch?v=28IlKlu57yg', pl: 'https://www.youtube.com/watch?v=q_7U7POeknI' }
function introMusic({ Box, Link, Text }) {
  const language = S.language === 'pl' ? 'pl' : 'en'
  const framed = (href, label) => Box({ borderStyle: 'round', borderColor: FRAME_GREY, paddingX: 1, children: [Text({ bold: true, children: [Link({ href, label })] })] })
  return Box({
    flexDirection: 'column',
    alignItems: 'flex-start',
    children: [
      Text({ children: [t('To get into the Pokémon mood, a short soundtrack full of memories to play in the background:')] }),
      Box({
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        columnGap: 2,
        children: [framed(INTRO_URLS[language], '▶ Pokémon Intro'), Text({ children: [t('Or in a slightly different version:')] }), framed(OTHER_INTRO_URLS[language], t('▶ Another take'))],
      }),
    ],
  })
}

// What the welcome's step asks for under Oak's words, columns wide
function stepBody(elements, columns) {
  if (S.welcomeStep === 'oak') return [introMusic(elements), modeChoice(elements, { client: 'welcome-mode', prefix: 'welcome-mode-', chosen: welcomeMode(), columns }), next(elements)]
  if (S.welcomeStep === 'open') return [openChoice(elements, columns), next(elements)]
  if (S.welcomeStep === 'name' && clientsDown()) return [elements.Text({ dimColor: true, children: [t(NAME_HINT)] }), next(elements)]
  if (S.welcomeStep === 'name') return [elements.Client({ key: clientKey('trainer-name'), module: '../name-client.js', props: { frame: FRAME_GREY, placeholder: t('Your name'), skip: t('Skip'), submit: t('save') } })]
  if (S.welcomeStep === 'look') return lookBody(elements, [{ key: nextKey(), label: t('Next ▸'), variant: 'primary', frame: FRAME_GREY }], 'welcome-look-')
  if (S.welcomeStep === 'difficulty') return [difficultyChoice(elements, columns, 'welcome-difficulty'), next(elements)]
  // The move each shows off named under it, in Trainer mode, where they show it off
  const entry = (key) => ({ key, alt: displayName(key), svg: starterSvg(key), lines: [typesOf(key), ...(anyPartner() ? [] : ['✨ ' + SHOWN_MOVES[key]])] })
  // An Ash overslept the three, so they are gone from their places, which stand empty under his
  // word for it; once the one left comes, the row is its own, as three empty places beside it
  // would only read as the dots of a list with pages
  const starters = oversleptNow()
    ? (S.secretStarter ? [] : [emptyPlaces(elements)])
    : [
        pictureGrid(elements, STARTERS.map(entry), STARTERS.length, 'starter'),
        buttonsClient(elements, 'starters', STARTERS.map((key) => ({ key: 'starter-pick-' + key, label: displayName(key), variant: 'primary', frame: FRAME_GREY })), 'spread'),
      ]
  // Under the buttons, an empty spot that takes clicks and shows nothing, till Pikachu comes and
  // stands there, a little bigger than the three; an Ash has it without the clicks, and in
  // every mode, as it is all he is offered
  const secret = S.secretStarter ? [secretStarter(elements, entry(SECRET_STARTER))] : clientsDown() || oversleptNow() ? [] : [elements.Client({ key: clientKey('starter-secret'), module: '../touch-client.js', width: '100%', height: SECRET_ROWS, props: { spots: [{ press: 'starter-secret', left: 0, right: 1, card: [] }] } })]
  if (anyPartner()) return [...starters, ...anyMonList(elements, columns)]
  return [...starters, ...secret]
}

const typesOf = (key) => MON_TYPES[dexKey(key)].map((type) => typeName(type)).join(' / ')

// In Free and Cozy mode, under the three, every gen 1 mon in Pokédex order, a page at a time
// as the Pokédex turns them, the one clicked framed in gold under the page with its button to
// choose it, whichever page is shown
const PICK_PX = 96
function anyMonList(elements, columns) {
  const { Box, Text } = elements
  const pages = colorPages()
  const cells = pages[S.welcomePage].map((key) => ({ key, alt: displayName(key), svg: glitched(stillSvg(key, 'default')), lines: [displayName(key)] }))
  const pager = buttonsClient(elements, 'welcome-any-pager', [
    { key: 'welcome-any-prev', label: '◀', plain: true },
    { key: 'welcome-any-next', label: '▶', plain: true },
  ])
  return [
    sectionBreak(elements, t('📖 OR ANY MON'), columns),
    pictureGrid(elements, cells, dexGrid(columns, 0).across, 'welcome-any'),
    Box({ flexDirection: 'row', gap: 1, alignItems: 'center', children: [pager, Text({ children: [t('Page {n} of {total}', { n: S.welcomePage + 1, total: pages.length })] })] }),
    S.welcomePick ? pickedMon(elements, S.welcomePick) : Text({ dimColor: true, children: [t('Click a mon to see it here, with its button to choose it.')] }),
  ]
}
function pickedMon(elements, key) {
  const { Box, Svg, Text } = elements
  const { width, height } = SPRITES[key]
  return Box({
    flexDirection: 'column',
    alignItems: 'center',
    borderStyle: 'round',
    borderColor: FRAME_GOLD,
    paddingX: 2,
    children: [
      Svg({ source: stillSvg(key, 'default'), alt: displayName(key), width: Math.round((width * PICK_PX) / height), height: PICK_PX }),
      Text({ bold: true, children: [displayName(key)] }),
      Text({ dimColor: true, children: ['#' + String(dexNumber(key)).padStart(3, '0') + ' · ' + typesOf(key)] }),
      buttonsClient(elements, 'welcome-any-choose', [{ key: 'starter-pick-' + key, label: t('✔ Choose {mon}', { mon: displayName(key) }), variant: 'primary', frame: FRAME_GOLD }], 'spread'),
    ],
  })
}

const BACK_ROOM = 6
// The welcome in the mon's pane: in the terminal the words, on the desktop Professor Oak a
// step at a time, his greeting, your name, your look, the difficulty, then the starters, a click on one
// or its button choosing it
export function welcomeScreen(elements, e) {
  const { Box, Svg, Text } = elements
  if (e.surface !== 'desktop') return Text({ children: [welcomeWords().join('\n')] })
  // Team Rocket's motto, for a Jessie or a James, stands in Oak's place till it's said, his
  // words for the step kept under it; a narrow pane shows the one speaking alone
  const beat = S.welcomeMotto?.beat ?? null
  const picture = (svg, alt, width, height) => Svg({ source: glitched(svg), alt, width, height })
  const portrait = (svg, alt) => picture(svg, alt, NPC_SIZE[0] * OAK_PX, NPC_SIZE[1] * OAK_PX)
  const meowth = () => picture(stillSvg('meowth', 'default'), displayName('meowth'), SPRITES.meowth.width * MEOWTH_PX, SPRITES.meowth.height * MEOWTH_PX)
  const oak = beat
    ? Box({ flexDirection: 'row', gap: 1, alignItems: 'center', flexShrink: 0, children: S.narrow ? [portrait(bigLeaderSvg(beat.portraits[0]), rocketName(beat.portraits[0]))] : [...beat.portraits.map((key) => portrait(bigLeaderSvg(key), rocketName(key))), ...(beat.prop ? [Text({ children: [beat.prop] })] : []), ...(beat.meowth ? [meowth()] : [])] })
    : portrait(bigNpcSvg('oak'), t('Professor Oak'))
  // Under his words for the step, his word for the name you gave, once given, to the welcome's end
  // Each in a speech bubble of its own, as the trainers' are, so the two read apart
  // Not while an Ash's own scene of oversleeping has Oak speak to him already
  const named = S.welcomeName && !oversleptNow() ? [Box({ marginTop: 1, children: [speechBubble(elements, greeting(S.welcomeName, true))] })] : []
  const oakWords = [Text({ bold: true, children: [t('Professor Oak')] }), speechBubble(elements, t(oakSays(S.welcomeStep))), ...named]
  const mottoWords = beat ? [Box({ flexDirection: 'column', marginBottom: 1, children: [Text({ bold: true, children: [t('Team Rocket')] }), Text({ children: [t(beat.says)] })] })] : []
  const says = Box({ flexDirection: 'column', flexGrow: 1, flexShrink: 1, minWidth: 0, children: [...mottoWords, ...oakWords] })
  // The language in the top right corner, the two as a choice, the one on marked
  const languages = Object.keys(LANGUAGES).map((code) => ({ key: code === S.language ? 'setting-now:language' : 'setting:language ' + code, label: LANGUAGES[code] }))
  const language = Box({ alignSelf: 'flex-start', flexShrink: 0, children: [buttonsClient(elements, 'welcome-language', radioButtons(languages, 'setting-now:language'))] })
  // Back to the step before in the top left corner, on every step but Oak's greeting, its key
  // naming the step it goes back from, as Next's does. Its region as wide as the label, frame,
  // and a little room, as the desktop's letters run wider than the cells they're counted in and
  // a wide one like Wstecz's W would cut the frame.
  const backLabel = t('◂ Back')
  const back =
    S.welcomeStep === WELCOME_STEPS[0] || S.partnerAgain
      ? []
      : [Box({ alignSelf: 'flex-start', flexShrink: 0, width: cellsOf(backLabel) + BACK_ROOM, children: [buttonsClient(elements, 'welcome-back', [{ key: 'welcome-back-' + S.welcomeStep, label: backLabel, frame: FRAME_GREY }], 'grow')] })]
  return Box({
    flexDirection: 'column',
    gap: 1,
    paddingX: 1,
    children: [Box({ flexDirection: 'row', gap: 2, alignItems: 'center', children: [...back, oak, says, language] }), ...stepBody(elements, e.props.bodyColumns - 2)],
  })
}

// The band's words while no partner is chosen, as the terminal's pane has them
export const welcomeLine = ({ Text }) => Text({ children: [welcomeWords().join('\n')] })

// The birthday picker, a month and a day moved with arrows, then saved or skipped. Its words
// stop short of the Card button in the pane's top right corner.
const CARD_ROOM = 10
// The whole row is one Client, its words between the buttons, since every Client must draw
// within the desktop's time and a step drawing many at once courts one missing it. It stands in
// a gold frame, its Save and Skip framed buttons, so it stands out over the scene.
export function birthdayPicker(elements) {
  const { Box, Text } = elements
  return Box({
    paddingLeft: 1,
    paddingRight: CARD_ROOM,
    marginBottom: 1,
    children: [
      Box({
        flexDirection: 'column',
        flexGrow: 1,
        borderStyle: 'round',
        borderColor: FRAME_GOLD,
        paddingX: 1,
        children: [
          Text({ bold: true, children: ['🎂 ' + t("When is your birthday? From the day before to the day after there's a party, and a present for you once your Bag opens at Trainer Lv. {level}.", { level: opensAt('bag') })] }),
          buttonsClient(elements, 'birthday', birthdayButtons([
            { key: 'bday-save', label: t('Save'), variant: 'primary', frame: FRAME_GOLD },
            { key: 'bday-skip', label: t('Skip'), frame: FRAME_GREY },
          ])),
        ],
      }),
    ],
  })
}
