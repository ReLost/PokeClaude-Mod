// The Garden tab and /pokemon garden: the garden seen from above and in front, its beds as many as
// it has grown and each plant as far as it has, dressed for the season and the weather, your mon on
// its bench, a wild visitor at a plot in flower, the Spearow that snatched a berry; under it how
// many plots it has and the berries to its next, what the season and the weather do, the visitor,
// each plot in words, its Apricorn trees, how grown or bearing, planting and picking by hand with auto garden off, the herbarium's cards
// folded under its head, and the helpers in their four roles, how each role's helpers are picked with its radio buttons, by hand each one
// that may help with its own, the one working, and its register folded under its head. In a
// terminal, the same in words.
import { APRICORN_COLORS, apricornItem, ORCHARD_MOST, TREE_WATER, treeRipe, treeStage } from '../apricorns.js'
import { buttonsClient, FRAME_GOLD, FRAME_GREY } from '../clients.js'
import { BEDS_MOST, GARDEN_BERRIES, gardenOf, greenhouseOn, isRipe, plotText, savedGarden, toNextBed, waterText } from '../garden.js'
import { GARDEN_SIZE, gardenMovingSvg, gardenRoom, lanternSvg, MOVE_LOOP_S } from '../garden-art.js'
import { ROLES } from '../gardenwork.js'
import { roleFold } from './folds.js'
import { cardLines, herbariumHead, herbariumLines, isComplete, isGold } from '../herbarium.js'
import { itemSize, itemSvg } from '../item-icons.js'
import { dexGrid } from '../pokedex.js'
import { itemName, t } from '../i18n.js'
import { displayName } from '../names.js'
import { seeGuest } from './garden.js'
import { S } from '../state.js'
import { skyOf } from '../weather.js'
import { benchNow, guestNow, spearowNow, GARDEN_BOARD, GARDEN_JOB, gardenRoles, weatherNow } from './gardenwork.js'
import { pickHelper, pressHelpers, setHelperMode } from './jobwork.js'
import { isRolePress, pressesOf, roleCommand, roleSection as roleSectionOf, roleWords } from './jobroles.js'
import { pictureGrid, roomLayers } from './panes.js'

// The garden and its helpers as the tab and the command show them, read from the save, with the
// season and the weather over it, and whether Mom's scarecrow came
export async function gardenData($) {
  const roles = await gardenRoles($)
  const { picked, scarecrow, herbarium } = S.gardenWork
  const garden = gardenOf(await savedGarden($), picked)
  return { garden, picked, roles, weather: weatherNow(garden), scarecrow: scarecrow !== null, guest: guestNow(garden), herbarium }
}

// How many plots the garden has, and the berries to the next
export const bedsLine = ({ garden, picked }) => {
  const left = toNextBed(picked)
  const plots = '🌱 ' + t('Plots {n}/{all}', { n: garden.plots.length, all: BEDS_MOST })
  return plots + ' · ' + (left === null ? t('the garden is grown in full') : left === 1 ? t('one more berry picked grows the next') : t('{n} more berries picked grow the next', { n: left }))
}

// The wild visitor at the garden now, or nothing
const guestLines = ({ guest }) => (guest ? ['🌼 ' + t('A wild {mon} visits your garden.', { mon: displayName(guest.mon) })] : [])

// What the season and the weather do to the garden now, a line each
export function weatherLines({ weather, roles }) {
  const { season, beds, rain, snow, hot } = weather
  const seasonLine = {
    spring: t('🌸 Spring: the plots grow a little faster.'),
    autumn: t('🍂 Autumn: each ripe plot gives a berry more.'),
    winter: greenhouseOn(beds) ? t('🏡 Winter: the greenhouse keeps your garden growing as ever.') : t('❄️ Winter: the plots grow slower. Once grown in full, the garden keeps them warm in its greenhouse.'),
  }[season]
  const waterer = roles.some((view) => view.role === 'water' && view.working)
  return [
    seasonLine,
    rain && (snow ? t('🌨️ The snow melts into the plots: they grow faster.') : t('🌧️ The rain waters the plots: they grow faster.')),
    hot && (waterer ? t('🔥 A heat wave dries the soil: your waterer works twice as hard.') : t('🔥 A heat wave dries the soil: a waterer would work twice as hard.')),
  ].filter(Boolean)
}

// The herbarium in a frame of its own, folded under its head, gold once complete: a card for each
// berry, its picture over its words, framed grey till picked, green once stamped, gold once
// HERBARIUM_GOLD are picked
export const HERBARIUM_FOLD = 'herbarium'
const CARD_PX = 2
// A card pressed, not gold yet; the section's frame and padding, its cards' room the less by them
const FRAME_PRESSED = 'success'
const SECTION_EDGES = 4
function herbariumSection(elements, herbarium, columns) {
  const open = Boolean(S.gardenRegisterOpen[HERBARIUM_FOLD])
  const fold = buttonsClient(elements, 'garden-herbarium-fold', [{ key: pressesOf(GARDEN_BOARD).fold + HERBARIUM_FOLD, label: (open ? '▾ ' : '▸ ') + herbariumHead(herbarium), plain: true, bold: true }])
  const berries = Object.entries(GARDEN_BERRIES)
  const card = ([key, berry]) => ({
    key,
    alt: itemName(berry.item),
    svg: itemSvg(berry.item),
    size: itemSize(berry.item).map((n) => n * CARD_PX),
    off: true,
    frame: herbarium[key] ? (isGold(herbarium[key]) ? FRAME_GOLD : FRAME_PRESSED) : FRAME_GREY,
    lines: [itemName(berry.item), ...cardLines(herbarium[key])],
  })
  const cards = open ? [pictureGrid(elements, berries.map(card), Math.min(berries.length, dexGrid(columns - SECTION_EDGES, 0).across), 'garden-herbarium')] : []
  return elements.Box({ flexDirection: 'column', borderStyle: 'round', borderColor: isComplete(herbarium) ? FRAME_GOLD : FRAME_GREY, paddingX: 1, children: [fold, ...cards] })
}

// The scene, its helpers' moving picture begun where the clock has it as the tab's data is read, and
// kept so while the same helpers work, so a redraw never starts its loop over
function movingOf(data) {
  const workers = Object.fromEntries(data.roles.map((view) => [view.role, view.working]))
  const scene = { workers, rain: data.weather.rain, snow: data.weather.snow, beds: data.garden.plots.length, bench: benchNow(), guest: data.guest, spearow: spearowNow() }
  const key = JSON.stringify(scene)
  if (S.gardenMovingDrawn?.key !== key) S.gardenMovingDrawn = { key, svg: gardenMovingSvg(scene, -((S.nowMs / 1000) % MOVE_LOOP_S).toFixed(2)) }
  return S.gardenMovingDrawn.svg
}
function gardenPicture(elements, data, columns) {
  const { season, beds, hot } = data.weather
  const trees = S.apricorns.garden.filter((tree) => APRICORN_COLORS.includes(tree.color)).slice(0, ORCHARD_MOST).map((tree) => ({ color: tree.color, stage: treeStage(tree) }))
  const room = gardenRoom({ sky: skyOf(S.nowMs), plots: data.garden.plots, season, dry: hot, glass: greenhouseOn(beds), scarecrow: data.scarecrow, trees })
  // The night watch's lantern, lit at dusk and by night
  const watching = data.roles.some((view) => view.role === 'night' && view.working)
  const glow = watching ? lanternSvg(['dusk', 'night'].includes(skyOf(S.nowMs))) : null
  return elements.Box({ alignSelf: 'center', children: [roomLayers(elements, { ...room, moving: movingOf(data), glow }, { alt: t('Your garden'), columns, size: GARDEN_SIZE })] })
}

// The garden's Apricorn trees in words, like "  🌳 Red Apricorn tree: 1200/2500 💧" or "  🌳 Red
// Apricorn tree: bearing fruit"
const treeLines = () =>
  S.apricorns.garden.filter((tree) => APRICORN_COLORS.includes(tree.color)).map((tree) => t('  🌳 {item} tree: {tree}', { item: itemName(apricornItem(tree.color)), tree: treeRipe(tree) ? t('bearing fruit') : waterText(tree.water, TREE_WATER) }))

// The garden's presses: its roles' as play/jobroles.js has them, and the herbarium's fold among them
const roleSection = (elements, view) => roleSectionOf(elements, GARDEN_BOARD, view, { open: Boolean(S.gardenRegisterOpen[view.role]), sort: S.gardenRegisterSort[view.role] ?? 'dex' })

// The tab on the desktop
export function gardenPane(elements, data, columns) {
  const { Box, Text } = elements
  const { garden } = data
  const empty = garden.plots.some((p) => p.berry === null)
  const ripe = garden.plots.some(isRipe)
  const tending = S.autoGarden
    ? [Text({ dimColor: true, children: [t('Auto garden plants the empty plots and picks the ripe berries for you. Auto garden in Settings turns it off.')] }), buttonsClient(elements, 'garden-settings', [{ key: 'open-settings:Auto', label: t('⚙ Open Settings'), frame: FRAME_GREY }])]
    : [
        ...(empty ? [Text({ children: [t('Plant:')] }), buttonsClient(elements, 'garden-plant', Object.entries(GARDEN_BERRIES).map(([key, b]) => ({ key: 'garden-plant-' + key, label: b.emoji + ' ' + b.item, frame: FRAME_GREY })))] : []),
        ...(ripe ? [buttonsClient(elements, 'garden-harvest', [{ key: 'garden-harvest', label: t('🧺 Pick the ripe berries'), variant: 'primary', frame: FRAME_GREY }])] : []),
      ]
  return Box({
    flexDirection: 'column',
    gap: 1,
    paddingX: 1,
    children: [
      Text({ dimColor: true, children: [t('Each tool call that works waters every plot. Ripe berries go to the bag, and the next feed uses one: it fills twice as much.')] }),
      gardenPicture(elements, data, columns),
      Box({ flexDirection: 'column', children: [Text({ children: [bedsLine(data)] }), ...[...weatherLines(data), ...guestLines(data)].map((line) => Text({ children: [line] })), ...garden.plots.map((plot, i) => Text({ dimColor: plot.berry === null, children: [t('  Plot {n}: {plot}', { n: i + 1, plot: plotText(plot) })] })), ...treeLines().map((line) => Text({ children: [line] }))] }),
      ...tending,
      herbariumSection(elements, data.herbarium, columns),
      Text({ bold: true, children: [t('🧑‍🌾 Helpers from your Box')] }),
      ...data.roles.map((view) => roleSection(elements, view)),
    ],
  })
}

// The garden in words, as /pokemon garden and a terminal's tab say it
export const gardenText = (data, auto) =>
  [
    t('Your garden:'),
    bedsLine(data),
    ...weatherLines(data),
    ...guestLines(data),
    ...data.garden.plots.map((p, i) => t('  Plot {n}: {plot}', { n: i + 1, plot: plotText(p) })),
    ...treeLines(),
    ...herbariumLines(data.herbarium),
    t('Each tool call that works waters every plot. ') + (auto ? t('Auto garden plants and picks them for you; /pokemon autogarden turns it off.') : t('Plant and pick them in the Garden tab, or /pokemon autogarden does it for you.')),
    ...data.roles.flatMap((view) => roleWords(GARDEN_BOARD, view)),
  ].join('\n')

// /pokemon garden [water|grass|bug|night [auto|manual|none|<mon>|list [sort]]]: the garden, a role's
// helpers picked so, one picked, none, or its register sorted as asked
export async function gardenCommand($, typed) {
  const [role, ...rest] = typed.toLowerCase().split(' ')
  const asked = rest.join(' ')
  if (!role) {
    const data = await gardenData($)
    if (data.guest) await seeGuest($, data.guest)
    return { text: gardenText(data, S.autoGarden) }
  }
  if (!ROLES.includes(role)) return { text: t('The garden has four roles: {roles}.', { roles: ROLES.join(', ') }) }
  const acts = { view: async () => (await gardenRoles($)).find((view) => view.role === role), setMode: (mode) => setHelperMode($, GARDEN_JOB, role, mode), pick: (name) => pickHelper($, GARDEN_JOB, role, name) }
  return roleCommand(GARDEN_BOARD, role, { asked, typed: typed.split(' ').slice(1).join(' ') }, acts)
}

// The tab's own presses: a role's helpers picked so, one picked, its register or the herbarium
// folded, or a register sorted
export function pressGardenTab($, key) {
  return pressHelpers($, GARDEN_JOB, key, { folds: gardenFolds(), sortKey: 'gardenRegisterSort' })
}
export const isGardenPress = (key) => isRolePress(GARDEN_BOARD, key)

// The garden's folds, its roles' registers and the herbarium, one open at a time
export function gardenFolds() {
  return Object.fromEntries([...ROLES, HERBARIUM_FOLD].map((name) => [name, roleFold('gardenRegisterOpen', name)]))
}
