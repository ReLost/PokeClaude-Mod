// Trainer mode's start, drawn: the welcome, on the desktop Professor Oak a step at a time
// ending with the three starters to choose from as pictures with buttons, in the terminal as
// words, and on the desktop the birthday picker over the scene once the partner is chosen.

import { stamp } from '../art.js'
import { clientKey } from '../clients.js'
import { TICK_MS } from '../constants.js'
import { dexKey } from '../dex.js'
import { SPRITES } from '../frames.js'
import { displayName } from '../names.js'
import { stampsSvg, stillSvg } from '../paint.js'
import { STARTERS } from '../starters.js'
import { S } from '../state.js'
import { shortDate } from '../texts.js'
import { MON_TYPES } from '../types.js'
import { buttonsClient, FRAME_GREY } from './buttons.js'
import { CHOOSE_HINT, welcomeMode } from './onboarding.js'
import { pictureGrid } from './panes.js'
import { difficultyChoice, modeChoice } from './settings.js'

const WELCOME = 'Welcome to the world of Pokémon! Professor Oak has three Pokémon for you.'
// The terminal's welcome says how to pick the difficulty too
const DIFFICULTY_HINT = 'Pallet Town is gentle, Indigo League a challenge: /pokemon difficulty indigo picks it.'

// Professor Oak in pixels: h hair, s skin, k eyes and shoes, m mouth, w lab coat, r shirt,
// b trousers
const OAK = [
  '...hhhhhh...', '..hhhhhhhh..', '..hssssssh..', '..skssssks..', '..ssssssss..', '...sssmss...', '....ssss....',
  '..wwwrrwww..', '.wwwwrrwwww.', 'wwwwwrrwwwww', 'swwwwrrwwwws', 'swwwwkkwwwws', '.wwwwbbwwww.', '.wwwbbbbwww.',
  '..wbb..bbw..', '...bb..bb...', '...kk..kk...',
]
const OAK_COLORS = { h: 0x9e8e7e, s: 0xf2c9a0, k: 0x2a2a2a, m: 0xb05040, w: 0xf0f0f0, r: 0xc0392b, b: 0x6d4c41 }
const OAK_PX = 4
const oakSvg = stampsSvg([stamp(0, 0, OAK, OAK_COLORS)], OAK[0].length, OAK.length)

// What Professor Oak says at each of the welcome's steps
const OAK_SAYS = {
  oak: 'Hello there! Welcome to the world of Pokémon! My name is Oak, and I have three Pokémon for you. Your partner will work beside you, grow with your work, and meet wild mons along the way. First, how would you like to play? You can change it any time in Settings.',
  name: 'First, what is your name? It goes on your Trainer Card.',
  difficulty: 'How hard should your journey be? You can change it any time in Settings.',
  starter: 'Now choose your partner! It joins your box, and in Trainer mode only the mons you catch and raise can join it.',
}

// The starters stand breathing, each idle frame for its own time, as the scene plays them
const starterFrame = (key) => {
  const idle = SPRITES[key].variants.default.idle
  return Math.floor((S.tick * TICK_MS) / idle[0].ms) % idle.length
}

// The welcome's next step, as a button
const next = (elements) => buttonsClient(elements, 'welcome-next', [{ key: 'welcome-next', label: 'Next ▸', variant: 'primary', frame: FRAME_GREY }])

// What the welcome's step asks for under Oak's words, columns wide
function stepBody(elements, columns) {
  if (S.welcomeStep === 'oak') return [modeChoice(elements, { client: 'welcome-mode', prefix: 'welcome-mode-', chosen: welcomeMode(), columns }), next(elements)]
  if (S.welcomeStep === 'name') return [elements.Client({ key: clientKey('trainer-name'), module: '../name-client.js', props: { frame: FRAME_GREY } })]
  if (S.welcomeStep === 'difficulty') return [difficultyChoice(elements, columns), next(elements)]
  const starters = STARTERS.map((key) => ({ key, alt: displayName(key), svg: stillSvg(key, 'default', null, starterFrame(key)), lines: [MON_TYPES[dexKey(key)].join(' / ')] }))
  return [
    pictureGrid(elements, starters, STARTERS.length, 'starter'),
    buttonsClient(elements, 'starters', STARTERS.map((key) => ({ key: 'starter-pick-' + key, label: displayName(key), variant: 'primary', frame: FRAME_GREY })), 'spread'),
  ]
}

// The welcome in the mon's pane: in the terminal the words, on the desktop Professor Oak a
// step at a time, his greeting, your name, the difficulty, then the starters, a click on one
// or its button choosing it
export function welcomeScreen(elements, e) {
  const { Box, Svg, Text } = elements
  if (e.surface !== 'desktop') return Text({ children: [WELCOME + ' ' + DIFFICULTY_HINT + ' ' + CHOOSE_HINT] })
  const oak = Svg({ source: oakSvg, alt: 'Professor Oak', width: OAK[0].length * OAK_PX, height: OAK.length * OAK_PX })
  const says = Box({ flexDirection: 'column', flexGrow: 1, flexShrink: 1, minWidth: 0, children: [Text({ bold: true, children: ['Professor Oak'] }), Text({ children: [OAK_SAYS[S.welcomeStep]] })] })
  return Box({
    flexDirection: 'column',
    gap: 1,
    paddingX: 1,
    children: [Box({ flexDirection: 'row', gap: 2, alignItems: 'center', children: [oak, says] }), ...stepBody(elements, e.props.bodyColumns - 2)],
  })
}

// The band's line while no partner is chosen
export const welcomeLine = ({ Text }) => Text({ children: [CHOOSE_HINT] })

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
      Text({ children: ["When is your birthday? From the day before to the day after there's a party, and a present for you."] }),
      buttonsClient(elements, 'birthday', [
        { text: shortDate(S.birthdayDraft), bold: true },
        ...arrows('month', 'Month'),
        { text: '│', dimColor: true },
        ...arrows('day', 'Day'),
        { key: 'bday-save', label: 'Save', variant: 'primary' },
        { key: 'bday-skip', label: 'Skip' },
      ]),
    ],
  })
}
