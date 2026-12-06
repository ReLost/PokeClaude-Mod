// The Johto tab: what Johto brings in small frames, general rather than detailed: its mons to
// catch, the Dark and Steel types, what Gold and Silver change in the type chart, the Kanto mons
// that evolve further, the region, its places, leaders, and map, and what's left to do in Kanto.
// The banner atop the Gyms tab opens it to set off, its last frame asking if you're sure, so
// setting off is decided here; once you've set off, a button beside the Gyms tab's regions opens
// it, and /pokemon johto intro anywhere. It opens by itself once: as you set off, or in Cozy mode
// as gen 2 comes, where the region's frame, Kanto's, and the asking are left out, as Cozy mode has
// no journey.

import { AQUA_SIZE, aquaBannerSvg } from '../aqua-art.js'
import { DESKTOP_CELL_PX, TICK_MS } from '../constants.js'
import { DEX, isCaught, JOHTO_DEX } from '../dex.js'
import { everyEvolutionOf } from '../evolutions.js'
import { SPRITES } from '../frames.js'
import { gymsIn } from '../gyms.js'
import { departed, ELM_STARTERS, goldSilver } from '../johto.js'
import { dayKey } from '../journal.js'
import { mapSize, mapSvg } from '../map-art.js'
import { andList, displayName } from '../names.js'
import { stillSvg } from '../paint.js'
import { tourPlaces } from '../routes.js'
import { cellsOf } from '../cells.js'
import { WRAP_ROOM } from './today.js'
import { S } from '../state.js'
import { ALL_TYPES, GOLD_SILVER_CHANGES, matchup, TYPES } from '../types.js'
import { buttonsClient, FRAME_GOLD, FRAME_GREY, STRIPE } from './buttons.js'
import { canDepart } from './departing.js'
import { kantoLeftSections } from './kantoleft.js'
import { rosterIn } from './league.js'
import { openJohtoPane } from './panes.js'
import { claimOnce } from './saving.js'
import { t, typeName } from '../i18n.js'
import { DEX_KEY, JOHTO_INTRO_KEY } from '../storekeys.js'

const CHECK_TICKS = 60000 / TICK_MS
// The S.S. Aqua a whole number of CSS pixels a pixel, at most AQUA_PX
const AQUA_PX = 4
// Elm's three, PICTURE_PX CSS pixels a pixel
const PICTURE_PX = 2
// A pane this wide holds two frames to a row
const PAIRED_COLUMNS = 90
const NEW_TYPES = ALL_TYPES.filter((type) => !TYPES.includes(type))
// A frame's border and padding
const FRAME_EDGES = 4

// Whether there's a Johto to tell of: a Champion's, from setting off on, and Cozy mode's once gen
// 2 has come
export const johtoIntroOpen = () => canDepart() || departed() || (S.cozy && goldSilver())

// The S.S. Aqua at sea, its waves rolling, within columns
export function aquaPicture({ Svg }, columns) {
  const px = Math.max(1, Math.min(AQUA_PX, Math.floor((columns * DESKTOP_CELL_PX) / AQUA_SIZE[0])))
  return Svg({ source: aquaBannerSvg(), alt: t('The S.S. Aqua sailing west to Johto'), width: AQUA_SIZE[0] * px, height: AQUA_SIZE[1] * px, isInteractive: true })
}

// The new types' matchups as a table, a column each: what each hits hard, what hits it hard, and
// what can't touch it
function typeTable() {
  const named = (types) => (types.length > 0 ? types.map((other) => typeName(other)).join(', ') : '—')
  const row = (label, of) => [t(label), ...NEW_TYPES.map((type) => named(ALL_TYPES.filter((other) => of(type, other))))]
  return {
    head: ['', ...NEW_TYPES.map((type) => typeName(type))],
    rows: [
      row('Hits hard', (type, other) => matchup([type], [other]) > 1),
      row('Hit hard by', (type, other) => matchup([other], [type]) > 1),
      row('Nothing from', (type, other) => matchup([other], [type]) === 0),
    ],
  }
}

const times = (n) => '×' + (n === 0.5 ? '½' : n)

// Kanto's mons with a Johto evolution, each with how many ways it evolves in Kanto and in all
const evolvingFurther = () =>
  DEX.map((mon) => {
    const into = everyEvolutionOf(mon).map((entry) => entry.into)
    return { mon, kanto: into.filter((key) => !JOHTO_DEX.includes(key)).length, all: into.length }
  }).filter((evolving) => evolving.all > evolving.kanto)

// The evolutions frame: how many Kanto mons evolve further, never into what, one of each way told,
// as these three have them: more evolutions than it had, a second way where it had one, and a first
// evolution for one that had none; then that new babies hatch, not which
const EVOLUTION_EXAMPLES = ['eevee', 'slowpoke', 'chansey']
const exampleWords = (e) => (e.kanto === 0 ? '• {mon} gained an evolution.' : e.kanto === 1 ? '• {mon} can now evolve in different ways.' : '• {mon} has new evolutions.')
function evolutionsFrame() {
  const evolving = evolvingFurther()
  const examples = EVOLUTION_EXAMPLES.map((mon) => evolving.find((e) => e.mon === mon)).filter(Boolean)
  return {
    key: 'evolutions',
    title: t('🔁 Kanto mons evolve further'),
    lines: [
      t('{n} Kanto mons evolve further, in more ways than Kanto knew, among them:', { n: evolving.length }),
      ...examples.map((e) => t(exampleWords(e), { mon: displayName(e.mon) })),
      t('…and many more.'),
      t('A few new babies hatch from Eggs too.'),
    ],
  }
}

// A table as a terminal says it, each column as wide as its widest cell
function tableText({ head, rows }) {
  const widths = head.map((_, i) => Math.max(...[head, ...rows].map((row) => cellsOf(row[i]))))
  return [head, ...rows].map((row) => row.map((cell, i) => cell + ' '.repeat(widths[i] - cellsOf(cell))).join('  ').trimEnd())
}

// What's left to do in Kanto, in sections, or that Kanto is all done
function kantoFrame(dex) {
  const sections = kantoLeftSections(dex)
  return { key: 'kanto', title: t('📋 Left to do in Kanto'), lines: sections.length > 0 ? [] : [t('✔ Nothing left: Kanto is all done!')], sections, border: 'double' }
}

// Each frame's title, its words, a table under them, and sections, as the tab and /pokemon johto
// intro say them
function introFrames(dex) {
  const caught = JOHTO_DEX.filter((key) => isCaught(dex[key])).length
  const vars = { n: JOHTO_DEX.length, caught }
  const frames = [
    {
      key: 'mons',
      title: t('🐾 Pokémon to catch'),
      lines: [t(S.cozy ? '{n} Pokémon never seen in Kanto turn up in its wild now, some only by day and some only by night.' : '{n} Pokémon never seen in Kanto live in Johto, some only by day and some only by night.', vars), t('{caught} of {n} caught so far.', vars)],
    },
    { key: 'types', title: t('🌑 New types: {types}', { types: andList(NEW_TYPES.map((type) => typeName(type))) }), lines: [], table: typeTable() },
    {
      key: 'chart',
      title: t('📊 Type chart changes'),
      lines: [t("Johto's trainers know some types hit differently than Kanto's books say, and once Johto opens to you, so do yours:")],
      table: {
        head: [t('Attacking'), t('Defending'), 'Kanto', 'Johto'],
        rows: GOLD_SILVER_CHANGES.map((c) => [typeName(c.attacking), typeName(c.defending), times(c.before), times(c.now)]),
      },
    },
    evolutionsFrame(),
  ]
  if (S.cozy) return frames
  const roster = rosterIn('johto')
  const gyms = gymsIn('johto')
  return [
    ...frames,
    {
      key: 'region',
      title: t('🗺 The region'),
      lines: [
        t('{n} places to find, a place a day of work.', { n: tourPlaces('johto').length }),
        t('{n} gyms: {leaders}.', { n: gyms.length, leaders: andList(gyms.map((gym) => gym.leader)) }),
        t('Then the Johto League: {four}, and Champion {champion}.', { four: andList(roster.slice(0, -1).map((m) => m.leader)), champion: roster.at(-1).leader }),
      ],
    },
    kantoFrame(dex),
  ]
}

const SHUT_WORDS = () => (S.cozy ? t("Johto's Pokémon come to Kanto later in your journey.") : t('The S.S. Aqua takes a Champion to Johto: enter the Hall of Fame first.'))

// A frame as text, its words indented under its title, each section's further under its own
function frameText(frame, indent) {
  const lines = [...frame.lines, ...(frame.table ? tableText(frame.table) : [])].map((line) => indent + line)
  return [frame.title, ...lines, ...(frame.sections ?? []).flatMap((section) => frameText(section, indent).map((line) => indent + line))]
}

// The tab as text, for a terminal and /pokemon johto intro
export function johtoIntroText(dex) {
  if (!johtoIntroOpen()) return SHUT_WORDS()
  const frames = introFrames(dex).map((frame) => frameText(frame, '  ').join('\n'))
  const go = canDepart() ? ['⛵ ' + t('/pokemon johto go sets off, and the ship sails with the next day.')] : []
  return [t('Johto'), ...frames, ...go].join('\n')
}

// A table within width columns: its head in bold over a dim rule, each column as wide as its
// longest cell and a gap where they all fit, else the first so, at most a third of them, and the
// rest sharing what's left, a cell's words wrapping in it, every other row striped as Settings' are. A cell's cells are counted roomy, as the
// desktop's letters are drawn wider than a cell
const TABLE_GAP = 2
function tableBox({ Box, Text }, { head, rows }, width) {
  const natural = head.map((_, i) => Math.ceil(Math.max(...[head, ...rows].map((row) => cellsOf(row[i]))) / WRAP_ROOM) + TABLE_GAP)
  const first = Math.min(Math.floor(width / 3), natural[0])
  const rest = Math.floor((width - first) / (head.length - 1))
  const widths = natural.reduce((a, b) => a + b, 0) <= width ? natural : natural.map((_, i) => (i === 0 ? first : rest))
  const row = (cells, { bold = false, striped = false } = {}) =>
    Box({ flexDirection: 'row', ...(striped ? { backgroundColor: STRIPE } : {}), children: cells.map((cell, i) => Box({ width: widths[i], flexShrink: 0, paddingRight: 1, children: [Text({ bold: bold || i === 0, children: [cell] })] })) })
  return Box({ flexDirection: 'column', children: [row(head, { bold: true }), Text({ dimColor: true, wrap: 'truncate', children: ['─'.repeat(width)] }), ...rows.map((cells, i) => row(cells, { striped: i % 2 === 1 }))] })
}

// One frame: its title in bold over its words and its table, and on the desktop what it draws
// besides, in a round border or the one it asks for
function frameBox(elements, frame, width, extra = []) {
  const { Box, Text } = elements
  const table = frame.table ? [tableBox(elements, frame.table, width - FRAME_EDGES)] : []
  return Box({
    flexDirection: 'column',
    width,
    borderStyle: frame.border ?? 'round',
    borderColor: FRAME_GREY,
    paddingX: 1,
    children: [Text({ bold: true, children: [frame.title] }), ...frame.lines.map((line) => Text({ children: [line] })), ...table, ...extra],
  })
}

// The tab on the desktop, within columns
export function johtoIntroScreen(elements, dex, columns) {
  const { Box, Svg, Text } = elements
  const frames = introFrames(dex)
  const paired = columns >= PAIRED_COLUMNS
  const half = paired ? Math.floor((columns - 1) / 2) : columns
  // Elm's three in a gold frame of their own, its title over them
  const starters = Box({
    flexDirection: 'column',
    alignItems: 'center',
    alignSelf: 'flex-start',
    marginTop: 1,
    borderStyle: 'round',
    borderColor: FRAME_GOLD,
    paddingX: 2,
    children: [
      Text({ bold: true, color: FRAME_GOLD, children: [t("🧪 Professor Elm's Pokémon")] }),
      Box({
        flexDirection: 'row',
        gap: 2,
        children: ELM_STARTERS.map((mon) =>
          Box({ flexDirection: 'column', alignItems: 'center', children: [Svg({ source: stillSvg(mon, 'default'), alt: displayName(mon), width: SPRITES[mon].width * PICTURE_PX, height: SPRITES[mon].height * PICTURE_PX }), Text({ dimColor: true, children: [displayName(mon)] })] }),
        ),
      }),
    ],
  })
  // Johto's map under fog, as the Map tab has a place till you've worked there, centred in its frame
  const [fullWidth, fullHeight] = mapSize('johto')
  const mapWidth = Math.min(fullWidth, (columns - FRAME_EDGES) * DESKTOP_CELL_PX)
  const extras = {
    mons: [starters],
    region: [Box({ justifyContent: 'center', children: [Svg({ source: mapSvg(dex, { region: 'johto', known: () => false }), alt: t('Map of Johto'), width: mapWidth, height: Math.round((mapWidth * fullHeight) / fullWidth) })] })],
  }
  // The frames two to a row where they fit, the region's, its map in it, across the tab under them,
  // and what's left in Kanto last, in a double frame round its title and its sections' frames, two
  // to a row too, or saying Kanto is done
  const inRows = (boxes) => {
    const rows = []
    for (let i = 0; i < boxes.length; i += paired ? 2 : 1) rows.push(Box({ flexDirection: 'row', gap: 1, children: boxes.slice(i, i + (paired ? 2 : 1)) }))
    return rows
  }
  const rows = inRows(frames.filter((frame) => !['region', 'kanto'].includes(frame.key)).map((frame) => frameBox(elements, frame, half, extras[frame.key])))
  const region = frames.filter((frame) => frame.key === 'region').map((frame) => frameBox(elements, frame, columns, extras.region))
  const inner = paired ? Math.floor((columns - FRAME_EDGES - 1) / 2) : columns - FRAME_EDGES
  const kanto = frames
    .filter((frame) => frame.key === 'kanto')
    .map((frame) => frameBox(elements, frame, columns, frame.sections.length > 0 ? [Box({ flexDirection: 'column', gap: 1, marginTop: 1, children: inRows(frame.sections.map((section) => frameBox(elements, section, inner))) })] : []))
  const title = S.cozy ? t('🌿 Johto comes to Kanto') : t('⛵ Johto')
  const lead = S.cozy ? t("The Pokémon of Johto turn up in Kanto now, and Johto's ways with types come with them.") : t("Johto lies west of Kanto, and Professor Elm waits in New Bark Town. Here's what it brings.")
  return Box({
    flexDirection: 'column',
    gap: 1,
    children: [
      Box({ width: '100%', justifyContent: 'center', backgroundColor: FRAME_GOLD, children: [Text({ bold: true, color: 'inverseText', children: ['  ' + title.toUpperCase() + '  '] })] }),
      ...(S.cozy ? [] : [Box({ justifyContent: 'center', children: [aquaPicture(elements, columns)] })]),
      Text({ children: [lead] }),
      ...rows,
      ...region,
      ...kanto,
      ...(canDepart() ? [settingOff(elements)] : []),
    ],
  })
}

// The last frame while Johto waits, where setting off is decided
function settingOff(elements) {
  const { Box, Text } = elements
  return Box({
    flexDirection: 'column',
    alignItems: 'center',
    gap: 1,
    borderStyle: 'double',
    borderColor: FRAME_GOLD,
    paddingX: 2,
    paddingBottom: 1,
    children: [
      Text({ children: [t("Set off for Johto? The S.S. Aqua sails with the next day, and your journey goes on there, a place a day, Kanto waiting where you left it: the map takes you back for a day or for good. Johto's ways with types start at once: Dark and Steel join them.")] }),
      buttonsClient(elements, 'johto-intro', [
        { key: 'johto-sure', label: t('⛵ Yes, set off'), variant: 'primary', frame: FRAME_GOLD },
        { key: 'johto-not-yet', label: t('Not yet'), frame: FRAME_GREY },
      ], 'spread'),
    ],
  })
}

// The tab opened, in front, never then to open by itself
export async function openJohtoIntro($) {
  await claimOnce($, JOHTO_INTRO_KEY, Boolean, dayKey(S.nowMs))
  return openJohtoPane($, true)
}

// /pokemon johto intro: the tab's words, and on the desktop the tab too
export async function johtoIntroCommand($) {
  if (johtoIntroOpen() && S.bandSurface === 'desktop') await openJohtoIntro($)
  const saved = await $.store.get(DEX_KEY)
  return { text: johtoIntroText(saved && typeof saved === 'object' ? saved : {}) }
}

// Once a minute on the desktop, the tab opening by itself once a save: as you set off, or as
// gen 2 comes in Cozy mode
export async function stepJohtoIntro($) {
  if (S.tick % CHECK_TICKS !== 0 || S.choosing || !S.desktopOn || !(departed() || (S.cozy && goldSilver()))) return
  if (await claimOnce($, JOHTO_INTRO_KEY, Boolean, dayKey(S.nowMs))) await openJohtoPane($, true)
}
