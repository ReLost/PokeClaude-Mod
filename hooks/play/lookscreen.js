// The trainer's creator, drawn: the trainer big beside a row of radio buttons for each part,
// and a 🎲 to roll a new look. The welcome shows it as its step after your name, and its own
// Your Trainer tab later, with the presets kept to wear again.

import { BIG_TRAINER_SIZE, choicesOpen, LOOK_PARTS, trainerSvg } from '../trainer-art.js'
import { S } from '../state.js'
import { bigNpcSvg, NPC_SIZE } from '../npc-art.js'
import { buttonsClient, FRAME_GOLD, FRAME_GREY, radioButtons } from './buttons.js'
import { isNewChoice, lookMade, PRESETS_MOST, sameLook } from './looking.js'
import { builtInPresets, nextToEarn, outfitsEarned } from './outfits.js'

const TRAINER_PX = 4
const PRESET_PX = 2
const OAK_PX = 4
// The part's title column beside its buttons
const TITLE_COLUMNS = 11
// The creator's sections, each a heading over its parts
const SECTIONS = [
  ['👤', 'Body', ['build', 'skin', 'eyes']],
  ['💇', 'Hair', ['hair', 'hairColor']],
  ['🧢', 'Cap', ['cap', 'capColor']],
  ['👕', 'Clothes', ['top', 'jacket', 'legs']],
  ['🎒', 'Backpack', ['pack', 'packStyle']],
  ['✨', 'Extras', ['extra', 'pin']],
]
// The cap's color, which a scarf and mittens wear too, shown only while something wears it
const capColorWorn = (look) => look.cap !== 'none' || look.extra === 'scarf' || look.extra === 'mittens'

// The trainer and the parts' buttons in their sections, the outfits' choices among them once
// earned, new ones with a ✨ in a gold frame till worn, a part with only one choice left out,
// and so a section with none, then the creator's own buttons, 🎲 Random and the actions given
// after it. Its Clients' keys start with prefix, so the welcome's and the tab's never share one.
export function lookBody(elements, actions, prefix = 'look-') {
  const { Box, Svg, Text } = elements
  const look = lookMade()
  const worn = outfitsEarned()
  const parts = LOOK_PARTS.map(([key, title, choices]) => [key, title, choicesOpen(key, choices, worn)]).filter(([key, , choices]) => choices.length > 1 && (key !== 'capColor' || capColorWorn(look)))
  const [width, height] = BIG_TRAINER_SIZE
  const trainer = Svg({ source: trainerSvg(look), alt: 'Your trainer', width: width * TRAINER_PX, height: height * TRAINER_PX })
  // Each part's title in a column of its own width, never wrapped, and its buttons in the rest of
  // the row, so they wrap within it
  const part = ([key, title, choices]) =>
    Box({
      flexDirection: 'row',
      alignItems: 'flex-start',
      children: [
        Box({ width: TITLE_COLUMNS, flexShrink: 0, children: [Text({ dimColor: true, wrap: 'truncate-end', children: [title] })] }),
        Box({
          flexGrow: 1,
          flexShrink: 1,
          minWidth: 0,
          children: [
            buttonsClient(
              elements,
              prefix + key,
              radioButtons(choices.map(([value, label]) => ({ key: 'look-' + key + '-' + value, label: (isNewChoice(key, value) ? '✨ ' : '') + label })), 'look-' + key + '-' + look[key]).map((b, i) => (isNewChoice(key, choices[i][0]) ? { ...b, frame: FRAME_GOLD } : b)),
              'grow',
            ),
          ],
        }),
      ],
    })
  const sections = SECTIONS.flatMap(([icon, title, keys]) => {
    const rows = parts.filter(([key]) => keys.includes(key))
    if (rows.length === 0) return []
    return [Box({ flexDirection: 'column', gap: 1, children: [Text({ bold: true, children: [icon + '  ' + title.toUpperCase()] }), ...rows.map(part)] })]
  })
  return [
    Box({ flexDirection: 'row', gap: 3, alignItems: 'flex-start', children: [Box({ flexShrink: 0, children: [trainer] }), Box({ flexDirection: 'column', flexGrow: 1, flexShrink: 1, minWidth: 0, gap: 2, children: sections })] }),
    buttonsClient(elements, prefix + 'actions', [{ key: 'look-random', label: '🎲 Random', frame: FRAME_GREY }, ...actions]),
  ]
}

// The presets: those built in first, Ash's and the ones earned, each named, then the ones kept,
// each the trainer small with a button to wear it, or a word that it's worn, and those kept one
// to drop it
function presetsSection(elements) {
  const { Box, Svg, Text } = elements
  const [width, height] = BIG_TRAINER_SIZE
  const worn = lookMade()
  const wear = (look, id) => (sameLook(look, worn) ? { key: 'look-wear-' + id, label: '● Worn', variant: 'primary' } : { key: 'look-wear-' + id, label: '✔ Wear' })
  const preset = (look, id, alt, buttons, name = null) =>
    Box({
      flexDirection: 'column',
      alignItems: 'center',
      children: [
        Svg({ source: trainerSvg(look), alt, width: width * PRESET_PX, height: height * PRESET_PX }),
        ...(name ? [Text({ dimColor: true, children: [name] })] : []),
        buttonsClient(elements, 'look-preset-' + id, buttons),
      ],
    })
  const kept = S.lookPresets.map((look, i) => preset(look, i, 'Preset ' + (i + 1), [wear(look, i), { key: 'look-forget-' + i, label: '✕', dimColor: true }]))
  const built = builtInPresets().map((p) => preset(p.look, p.id, p.name, [wear(p.look, p.id)], p.name))
  const hint = S.lookPresets.length === 0 ? [Text({ dimColor: true, children: ['💾 Keep as preset keeps the look you wear, to put on again with a press.'] })] : []
  return Box({
    flexDirection: 'column',
    gap: 1,
    children: [Text({ bold: true, children: ['PRESETS  ' + S.lookPresets.length + ' / ' + PRESETS_MOST + ' kept'] }), Box({ flexDirection: 'row', flexWrap: 'wrap', gap: 2, children: [...built, ...kept] }), ...hint],
  })
}

// The outfits nearest their goals, each with its goal and a bar of how far along it is
const NEXT_MOST = 4
const BAR_CELLS = 5
function nextSection({ Box, Text }) {
  const next = nextToEarn(NEXT_MOST)
  if (next.length === 0) return []
  const bar = (have, need) => {
    const full = Math.floor((have / need) * BAR_CELLS)
    return '▰'.repeat(full) + '▱'.repeat(BAR_CELLS - full)
  }
  const line = (n) => Text({ children: ['🔒 ' + n.name + ' · ' + n.goal + '  ' + bar(n.have, n.need) + ' ' + n.have + '/' + n.need] })
  return [Box({ flexDirection: 'column', gap: 1, children: [Text({ bold: true, children: ['NEXT TO EARN'] }), Box({ flexDirection: 'column', children: next.map(line) })] })]
}

// The creator in its tab, Professor Oak above it, and the presets and what's next to earn under it
export function lookScreen(elements) {
  const { Box, Svg, Text } = elements
  const oak = Svg({ source: bigNpcSvg('oak'), alt: 'Professor Oak', width: NPC_SIZE[0] * OAK_PX, height: NPC_SIZE[1] * OAK_PX })
  const says = Box({ flexDirection: 'column', flexGrow: 1, flexShrink: 1, minWidth: 0, children: [Text({ bold: true, children: ['Professor Oak'] }), Text({ children: ["Let me get a look at you! Pick each part, or roll the dice. You'll stand on your Trainer Card, and now and then beside your mon."] })] })
  return Box({
    flexDirection: 'column',
    gap: 1,
    paddingX: 1,
    children: [
      Box({ flexDirection: 'row', gap: 2, alignItems: 'center', children: [oak, says] }),
      ...lookBody(elements, [{ key: 'look-keep', label: '💾 Keep as preset', frame: FRAME_GREY }, { key: 'look-done', label: '✔ Done', variant: 'primary', frame: FRAME_GREY }]),
      presetsSection(elements),
      ...nextSection(elements),
    ],
  })
}
