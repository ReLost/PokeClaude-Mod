// The trainer's creator, drawn: the trainer big beside a row of radio buttons for each part,
// and a 🎲 to roll a new look. The welcome shows it as its step after your name, and its own
// Your Trainer tab later, with the presets kept to wear again.

import { BIG_TRAINER_SIZE, choicesOpen, LOOK_PARTS, trainerSvg, TYPE_COLORS, typeColorKey } from '../trainer-art.js'
import { S } from '../state.js'
import { asked } from './asks.js'
import { bigNpcSvg, NPC_SIZE } from '../npc-art.js'
import { isNewChoice, partShows, lookMade, lookMark, newChoices, PRESETS_MOST, sameLook } from './looking.js'
import { builtInPresets, nextToEarn, outfitsEarned } from './outfits.js'
import { t, typeName } from '../i18n.js'
import { buttonsClient, FRAME_GOLD, FRAME_GREY, radioButtons } from '../clients.js'
import { LOOK_PANE_ID } from './paneids.js'

const TRAINER_PX = 4
const PRESET_PX = 2
const OAK_PX = 4
// The part's title column beside its buttons
// The creator's sections, each a heading over its parts
const SECTIONS = [
  ['👤', 'Body', ['build', 'skin', 'eyes']],
  ['💇', 'Hair', ['hair', 'hairColor']],
  ['🧢', 'Cap', ['cap', 'capColor']],
  ['👕', 'Clothes', ['top', 'jacket', 'legs']],
  ['🎒', 'Backpack', ['pack', 'packStyle']],
  ['✨', 'Extras', ['extra', 'specsColor', 'pin']],
]
// The cap's color, which a scarf and mittens wear too, shown only while something wears it

// A choice's label: a gold Type Medal's color by its type's name, never through t, where 'Ghost'
// is the Pokémon Tower's ghost; any other by its words, the part told, as the Cap's Party is a
// party hat, not the Party
const typeColored = (value) => Object.keys(TYPE_COLORS).find((type) => typeColorKey(type) === value)
const choiceLabel = (part, value, label) => (typeColored(value) ? typeName(typeColored(value)) : t(label, { part }))

// The parts' titles' column, as wide as the longest title in the language picked, and one more
const titleColumns = () => Math.max(...LOOK_PARTS.map(([, title]) => t(title).length)) + 1

// The trainer and the parts' buttons in their sections, the outfits' choices among them once
// earned, new ones with a ✨ in a gold frame till worn, a part with only one choice left out,
// and so a section with none, then the creator's own buttons, 🎲 Random and the actions given
// after it. Its Clients' keys start with prefix, so the welcome's and the tab's never share one.
export function lookBody(elements, actions, prefix = 'look-') {
  const { Box, Svg, Text } = elements
  const look = lookMade()
  const worn = outfitsEarned()
  const parts = LOOK_PARTS.map(([key, title, choices]) => [key, title, choicesOpen(key, choices, worn)]).filter(([key, , choices]) => choices.length > 1 && partShows(key, look))
  const [width, height] = BIG_TRAINER_SIZE
  const trainer = Svg({ source: trainerSvg(look), alt: t('Your trainer'), width: width * TRAINER_PX, height: height * TRAINER_PX })
  // Each part's title in a column of its own width, never wrapped, and its buttons in the rest of
  // the row, so they wrap within it
  const part = ([key, title, choices]) =>
    Box({
      flexDirection: 'row',
      alignItems: 'flex-start',
      children: [
        Box({ width: titleColumns(), flexShrink: 0, children: [Text({ dimColor: true, wrap: 'truncate-end', children: [t(title)] })] }),
        Box({
          flexGrow: 1,
          flexShrink: 1,
          minWidth: 0,
          children: [
            buttonsClient(
              elements,
              prefix + key,
              radioButtons(choices.map(([value, label]) => ({ key: 'look-' + key + '-' + value, label: (isNewChoice(key, value) ? '✨ ' : '') + choiceLabel(key, value, label) })), 'look-' + key + '-' + look[key]).map((b, i) => (isNewChoice(key, choices[i][0]) ? { ...b, frame: FRAME_GOLD } : b)),
              'grow',
            ),
          ],
        }),
      ],
    })
  const sections = SECTIONS.flatMap(([icon, title, keys]) => {
    const rows = parts.filter(([key]) => keys.includes(key))
    if (rows.length === 0) return []
    return [Box({ flexDirection: 'column', gap: 1, children: [Text({ bold: true, children: [icon + '  ' + t(title).toUpperCase()] }), ...rows.map(part)] })]
  })
  return [
    Box({ flexDirection: 'row', gap: 3, alignItems: 'flex-start', children: [Box({ flexShrink: 0, children: [trainer] }), Box({ flexDirection: 'column', flexGrow: 1, flexShrink: 1, minWidth: 0, gap: 2, children: sections })] }),
    buttonsClient(elements, prefix + 'actions', [{ key: 'look-random', label: t('🎲 Random'), frame: FRAME_GREY }, ...actions]),
  ]
}

// The presets: those built in first, Ash's and the ones earned, each named, then the ones kept,
// each the trainer small with a button to wear it, or a word that it's worn, and those kept one
// to drop it
function presetsSection(elements) {
  const { Box, Svg, Text } = elements
  const [width, height] = BIG_TRAINER_SIZE
  const worn = lookMade()
  const wear = (look, id) => (sameLook(look, worn) ? { key: 'look-wear-' + id, label: t('● Worn'), variant: 'primary' } : { key: 'look-wear-' + id, label: t('○ Wear'), dimColor: true })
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
  const kept = S.lookPresets.map((look, i) => preset(look, i, t('Preset {n}', { n: i + 1 }), [wear(look, i), { key: 'look-ask-' + i + '-' + lookMark(look), label: '✕', dimColor: true }]))
  // A preset's ✕ asks first, the look gone for good once dropped
  const forgetting = asked(LOOK_PANE_ID, 'forget')
  const askedOf = forgetting === null ? -1 : S.lookPresets.findIndex((look) => forgetting.endsWith('-' + lookMark(look)))
  const ask = askedOf >= 0
    ? [
        Text({ color: 'warning', children: [t('Drop preset {n}? It cannot be put back.', { n: askedOf + 1 })] }),
        buttonsClient(elements, 'look-ask', [
          { key: 'look-forget-' + forgetting, label: t('✕ Yes, drop it'), variant: 'primary', frame: FRAME_GREY },
          { key: 'look-ask-none', label: t('Cancel'), plain: true },
        ]),
      ]
    : []
  const built = builtInPresets().map((p) => preset(p.look, p.id, p.name, [wear(p.look, p.id)], p.name))
  const hint = S.lookPresets.length === 0 ? [Text({ dimColor: true, children: [t('💾 Keep as preset keeps the look you wear, to put on again with a press.')] })] : []
  return Box({
    flexDirection: 'column',
    gap: 1,
    children: [Text({ bold: true, children: [t('PRESETS  {kept} / {most} kept', { kept: S.lookPresets.length, most: PRESETS_MOST })] }), Box({ flexDirection: 'row', flexWrap: 'wrap', gap: 2, children: [...built, ...kept] }), ...ask, ...hint],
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
  return [Box({ flexDirection: 'column', gap: 1, children: [Text({ bold: true, children: [t('NEXT TO EARN')] }), Box({ flexDirection: 'column', children: next.map(line) })] })]
}

// While choices are new, how many, and a button marking them all seen at once, rather than each
// worn in turn
function seenRow(elements) {
  const { Box, Text } = elements
  const fresh = newChoices().length
  if (fresh === 0) return []
  const button = buttonsClient(elements, 'look-seen', [{ key: 'look-seen', label: t('✔ Mark all as seen'), frame: FRAME_GREY }])
  return [Box({ flexDirection: 'row', gap: 2, alignItems: 'center', children: [Text({ children: [t('✨ {n} new to try', { n: fresh })] }), button] })]
}

// The creator in its tab, Professor Oak above it, and the presets and what's next to earn under it
export function lookScreen(elements) {
  const { Box, Svg, Text } = elements
  const oak = Svg({ source: bigNpcSvg('oak'), alt: t('Professor Oak'), width: NPC_SIZE[0] * OAK_PX, height: NPC_SIZE[1] * OAK_PX })
  const says = Box({ flexDirection: 'column', flexGrow: 1, flexShrink: 1, minWidth: 0, children: [Text({ bold: true, children: [t('Professor Oak')] }), Text({ children: [t("Let me get a look at you! Pick each part, or roll the dice. You'll stand on your Trainer Card, and now and then beside your mon.")] })] })
  return Box({
    flexDirection: 'column',
    gap: 1,
    paddingX: 1,
    children: [
      Box({ flexDirection: 'row', gap: 2, alignItems: 'center', children: [oak, says] }),
      ...seenRow(elements),
      ...lookBody(elements, [{ key: 'look-keep', label: t('💾 Keep as preset'), frame: FRAME_GREY }, { key: 'look-done', label: t('✔ Done'), variant: 'primary', frame: FRAME_GREY }]),
      presetsSection(elements),
      ...nextSection(elements),
    ],
  })
}
