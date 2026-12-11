// The Garden tab and /pokemon garden: the garden seen from above and in front, its beds as many as
// it has grown and each plant as far as it has, dressed for the season and the weather, your mon on
// its bench, a wild visitor at a plot in flower, the Spearow that snatched a berry; under it how
// many plots it has and the berries to its next, what the season and the weather do, the visitor,
// each plot in words, planting and picking by hand with auto garden off, the herbarium's cards
// folded under its head, and the helpers in their three roles, how each role's helpers are picked with its radio buttons, by hand each one
// that may help with its own, the one working, and its register folded under its head. In a
// terminal, the same in words.
import { buttonsClient, FRAME_GOLD, FRAME_GREY, radioButtons } from '../clients.js'
import { BEDS_MOST, GARDEN_BERRIES, gardenOf, greenhouseOn, isRipe, plotText, savedGarden, toNextBed } from '../garden.js'
import { GARDEN_SIZE, gardenMovingSvg, gardenRoom, MOVE_LOOP_S } from '../garden-art.js'
import { ROLES } from '../gardenwork.js'
import { cardLines, herbariumHead, herbariumLines, isComplete, isGold } from '../herbarium.js'
import { itemSize, itemSvg } from '../item-icons.js'
import { dexGrid } from '../pokedex.js'
import { itemName, t } from '../i18n.js'
import { nameOf } from '../records.js'
import { displayName } from '../names.js'
import { seeGuest } from './garden.js'
import { S } from '../state.js'
import { skyOf } from '../weather.js'
import { benchNow, guestNow, spearowNow, couldHelp, GARDEN_MODES, gardenRoles, pickGardenHelper, ROLE_WORDS, roleHead, roleLine, roleRegisterFull, roleRegisterHead, roleRegisterLines, setGardenMode, weatherNow } from './gardenwork.js'
import { helperLabel, REGISTER_SORTS } from './jobs.js'
import { pictureGrid, roomLayers, tabChangedAlone } from './panes.js'
import { GARDEN_PANE_ID } from './paneids.js'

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
  const fold = buttonsClient(elements, 'garden-herbarium-fold', [{ key: FOLD_PRESS + HERBARIUM_FOLD, label: (open ? '▾ ' : '▸ ') + herbariumHead(herbarium), plain: true, bold: true }])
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
  const room = gardenRoom({ sky: skyOf(S.nowMs), plots: data.garden.plots, season, dry: hot, glass: greenhouseOn(beds), scarecrow: data.scarecrow })
  return elements.Box({ alignSelf: 'center', children: [roomLayers(elements, { ...room, moving: movingOf(data) }, { alt: t('Your garden'), columns, size: GARDEN_SIZE })] })
}

// A role in a frame of its own: what it does, its helpers picked so with radio buttons, by hand each
// one that may help, the one working now, or what could help; and its register in a frame of its own
// within, folded under its head, sorted as picked, that frame gold once every kind is in it
const MODE_LABELS = { auto: '🔄 Take turns by themselves', manual: '✋ Picked by hand', none: '🚫 No helper' }
const SORT_LABELS = { dex: '📖 Pokédex', rest: '😴 Rest', knack: '🎯 Favorite', rank: '🏅 Rank' }
export const MODE_PRESS = 'garden-mode:'
export const HELP_PRESS = 'garden-help:'
export const FOLD_PRESS = 'garden-register-fold:'
export const SORT_PRESS = 'garden-register-sort:'
function roleSection(elements, view) {
  const { Box, Text } = elements
  const { role } = view
  const modes = GARDEN_MODES.map((mode) => ({ key: MODE_PRESS + role + ':' + mode, label: t(MODE_LABELS[mode]) }))
  const picks = view.helpers.map((helper) => ({ key: HELP_PRESS + role + ':' + helper.name, label: helperLabel(helper) }))
  const now = roleLine(view)
  const open = Boolean(S.gardenRegisterOpen[role])
  const sort = S.gardenRegisterSort[role] ?? 'dex'
  const fold = buttonsClient(elements, 'garden-register-fold-' + role, [{ key: FOLD_PRESS + role, label: (open ? '▾ ' : '▸ ') + roleRegisterHead(view), plain: true, bold: true }])
  const labels = { ...SORT_LABELS, ...ROLE_WORDS[role].sorts }
  const sorts = REGISTER_SORTS.map((by) => ({ key: SORT_PRESS + role + ':' + by, label: t(labels[by]) }))
  const register = open ? [Text({ dimColor: true, children: [t('Sort by:')] }), buttonsClient(elements, 'garden-register-sort-' + role, radioButtons(sorts, SORT_PRESS + role + ':' + sort)), ...roleRegisterLines(view, sort).map((line, i) => Text({ ...(i === 0 ? { dimColor: true } : {}), children: [line] }))] : []
  return Box({
    flexDirection: 'column',
    borderStyle: 'round',
    borderColor: FRAME_GREY,
    paddingX: 1,
    children: [
      Text({ bold: true, children: [roleHead(role)] }),
      view.helpers.length > 0 ? buttonsClient(elements, 'garden-mode-' + role, radioButtons(modes, MODE_PRESS + role + ':' + view.mode)) : Text({ dimColor: true, children: [couldHelp(role)] }),
      ...(view.mode === 'manual' && view.helpers.length > 0 ? [buttonsClient(elements, 'garden-help-' + role, radioButtons(picks, HELP_PRESS + role + ':' + (view.picked ?? '')))] : []),
      ...(now ? [Text({ children: [now] })] : []),
      ...(view.register.length > 0 ? [Box({ flexDirection: 'column', borderStyle: 'round', borderColor: roleRegisterFull(view) ? FRAME_GOLD : FRAME_GREY, paddingX: 1, children: [fold, ...register] })] : []),
    ],
  })
}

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
      Box({ flexDirection: 'column', children: [Text({ children: [bedsLine(data)] }), ...[...weatherLines(data), ...guestLines(data)].map((line) => Text({ children: [line] })), ...garden.plots.map((plot, i) => Text({ dimColor: plot.berry === null, children: [t('  Plot {n}: {plot}', { n: i + 1, plot: plotText(plot) })] }))] }),
      ...tending,
      herbariumSection(elements, data.herbarium, columns),
      Text({ bold: true, children: [t('🧑‍🌾 Helpers from your Box')] }),
      ...data.roles.map((view) => roleSection(elements, view)),
    ],
  })
}

// The garden in words, as /pokemon garden and a terminal's tab say it
const modeWords = (role, mode) =>
  mode === 'auto'
    ? t('🔄 They take turns by themselves; /pokemon garden {role} <mon> picks one by hand, /pokemon garden {role} none does without.', { role })
    : mode === 'manual'
      ? t('✋ Picked by hand; /pokemon garden {role} auto has them take turns, /pokemon garden {role} none does without.', { role })
      : t('🚫 No helper: /pokemon garden {role} auto has them take turns, or /pokemon garden {role} <mon> picks one.', { role })
// A role in words: what it does, the one at it, picked by hand and away, or every one resting, and
// how its helpers are picked, or what could help
const roleWords = (view) => [roleHead(view.role), roleLine(view), view.helpers.length > 0 ? modeWords(view.role, view.mode) : couldHelp(view.role)].filter(Boolean)
export const gardenText = (data, auto) =>
  [
    t('Your garden:'),
    bedsLine(data),
    ...weatherLines(data),
    ...guestLines(data),
    ...data.garden.plots.map((p, i) => t('  Plot {n}: {plot}', { n: i + 1, plot: plotText(p) })),
    ...herbariumLines(data.herbarium),
    t('Each tool call that works waters every plot. ') + (auto ? t('Auto garden plants and picks them for you; /pokemon autogarden turns it off.') : t('Plant and pick them in the Garden tab, or /pokemon autogarden does it for you.')),
    ...data.roles.flatMap(roleWords),
  ].join('\n')

// /pokemon garden [water|grass|bug [auto|manual|none|<mon>|list [sort]]]: the garden, a role's
// helpers picked so, one picked, none, or its register sorted as asked
export async function gardenCommand($, typed) {
  const [role, ...rest] = typed.toLowerCase().split(' ')
  const asked = rest.join(' ')
  if (!role) {
    const data = await gardenData($)
    if (data.guest) await seeGuest($, data.guest)
    return { text: gardenText(data, S.autoGarden) }
  }
  if (!ROLES.includes(role)) return { text: t('The garden has three roles: {roles}.', { roles: ROLES.join(', ') }) }
  if (asked === 'list' || asked.startsWith('list ')) {
    const by = asked.slice('list'.length).trim() || 'dex'
    if (!REGISTER_SORTS.includes(by)) return { text: t('The register sorts by {sorts}.', { sorts: REGISTER_SORTS.join(', ') }) }
    const view = (await gardenData($)).roles.find((v) => v.role === role)
    return { text: [roleRegisterHead(view), ...roleRegisterLines(view, by)].join('\n') }
  }
  if (GARDEN_MODES.includes(asked)) {
    await setGardenMode($, role, asked)
    const view = (await gardenData($)).roles.find((v) => v.role === role)
    if (asked !== 'none' && view.helpers.length === 0) return { text: couldHelp(role) }
    if (asked === 'manual' && view.picked) return { text: t('{name} keeps to the garden now, resting as it tires.', { name: nameOf(view.picked) }) }
    return { text: modeWords(role, view.mode) }
  }
  if (asked) {
    if (!(await pickGardenHelper($, role, asked))) return { text: t("{mon} can't help in that role now: a mon of the role's type in your Box can, while it's out of your party, off the show, at no other job, and not down.", { mon: typed.split(' ').slice(1).join(' ') }) }
    return { text: t('{name} helps in the garden now.', { name: nameOf(asked) }) }
  }
  return { text: roleWords((await gardenData($)).roles.find((v) => v.role === role)).join('\n') }
}

// The tab's own presses: a role's helpers picked so, one picked, its register or the herbarium
// folded, or a register sorted
export async function pressGardenTab($, key) {
  if (key.startsWith(MODE_PRESS)) {
    const [role, mode] = key.slice(MODE_PRESS.length).split(':')
    return setGardenMode($, role, mode)
  }
  if (key.startsWith(HELP_PRESS)) {
    const [role, name] = key.slice(HELP_PRESS.length).split(':')
    return pickGardenHelper($, role, name || null)
  }
  if (key.startsWith(FOLD_PRESS)) {
    const role = key.slice(FOLD_PRESS.length)
    S.gardenRegisterOpen = { ...S.gardenRegisterOpen, [role]: !S.gardenRegisterOpen[role] }
    return tabChangedAlone(GARDEN_PANE_ID)
  }
  if (key.startsWith(SORT_PRESS)) {
    const [role, by] = key.slice(SORT_PRESS.length).split(':')
    if (REGISTER_SORTS.includes(by)) S.gardenRegisterSort = { ...S.gardenRegisterSort, [role]: by }
    return tabChangedAlone(GARDEN_PANE_ID)
  }
}
export const isGardenPress = (key) => [MODE_PRESS, HELP_PRESS, FOLD_PRESS, SORT_PRESS].some((press) => key.startsWith(press))
