// The Settings tab on the desktop: the settings /pokemon help lists in sections, each with its
// icon, a short name, what it does, and a button for each choice, a press running the option
// as typed. The difficulty's choice is drawn for the welcome too.

import { DIFFICULTIES, DIFFICULTY_ROWS } from '../difficulty.js'
import { COZY_SETTINGS, currentMode, MODE_INFO, MODE_ROWS, MODES } from '../modes.js'
import { cellsOf } from '../cells.js'
import { S } from '../state.js'
import { unlistedFold } from './folds.js'
import { SETTINGS_FOLDED_KEY } from '../storekeys.js'
import { EMBLEM_HEIGHT, EMBLEM_WIDTH, emblemSvg } from '../emblem.js'
import { GYMS } from '../gyms.js'
import { isOpen, levelProgress, OPENED_BY, roadmapLines, stillShut, TRAINER_LEVELS, levelUnlocks } from '../trainerlevel.js'
import { doesNow, hiddenNow, SETTINGS } from '../texts.js'
import { buttonIcon, buttonLabel, buttonShown, placedButtons, topRowFull } from './buttons.js'
import { asked } from './asks.js'
import { buttonOrder, OFFABLE, placeOf, TOP_MOST } from '../buttonplaces.js'
import { isNewOption, seeOptions, settingOption } from './newoptions.js'
import { birthdayButtons } from './birthday.js'
import { drawPerfRows, measuredMs, measureLeft, measuring } from './drawperf.js'
import { KEY_ITEMS } from '../keyitems.js'
import { buttonsClient, clientKey, clientsDown, FRAME_GOLD, FRAME_GREY, radioButtons, STRIPE } from '../clients.js'
import { LANGUAGES, t } from '../i18n.js'
import { failureHint, installedWords, managedInstall, managedWords, updateFlagged, updateWaiting } from './updates.js'
import { SETTINGS_PANE_ID } from './paneids.js'

// A choice of one, radio style, and under it a bulleted row for each thing that sets the
// choices apart, the one on bright and the others dim, so what changes shows at a glance. In
// columns wide enough the choices stand side by side; in fewer, each row lists them under it,
// one a line, as a narrow pane would squeeze side by side columns into one another. Each
// choice is { key, name, label }, and whatever its rows read.
// The widest the column of a table's row labels gets, a longer label wrapping in it
const LABEL_COLUMNS = 23
// The columns between a table's cells, and those its frame and padding take
const TABLE_GAP = 2
const TABLE_FRAME = 4
// A choice's name over its column, in the language picked, but for one given as it stays
const titleOf = (c) => c.title ?? t(c.name)
export function choiceTable(elements, { client, choices, chosen, rows, columns }) {
  const { Box, Text } = elements
  const buttons = radioButtons(choices.map((c) => ({ key: c.key, label: t(c.label ?? c.name) })), chosen)
  const cell = (c, text) => Text({ dimColor: c.key !== chosen, bold: c.key === chosen, children: [text] })
  // Side by side, a table in a frame as wide as its cells: each choice a column as wide as its
  // widest cell, the names on top, and a line's space between the rows; too narrow for it, each
  // row's values under it
  const labels = Math.min(LABEL_COLUMNS, Math.max(...rows.map(([label]) => t(label).length)) + TABLE_GAP)
  const widths = choices.map((c) => Math.max(titleOf(c).length, ...rows.map(([, value]) => t(value(c)).length)) + TABLE_GAP)
  const inner = labels + widths.reduce((a, b) => a + b, 0)
  const sideBySide = columns >= inner + TABLE_FRAME
  const row = (label, value, head = false) =>
    Box({
      flexDirection: 'row',
      alignItems: 'flex-start',
      children: [
        Box({ width: labels, flexShrink: 0, paddingRight: TABLE_GAP, children: [Text({ bold: head, children: [label] })] }),
        ...choices.map((c, i) => Box({ width: widths[i], flexShrink: 0, children: [cell(c, value(c))] })),
      ],
    })
  const stacked = ([label, value]) =>
    Box({
      flexDirection: 'column',
      children: [Text({ children: ['• ' + t(label)] }), ...choices.map((c) => Box({ paddingLeft: 2, children: [cell(c, titleOf(c) + ': ' + t(value(c)))] }))],
    })
  const lines = [row('', titleOf, true), ...rows.map(([label, value]) => row(t(label), (c) => t(value(c))))]
  const table = sideBySide
    ? [Box({ flexDirection: 'column', alignSelf: 'flex-start', gap: 1, borderStyle: 'round', borderColor: 'inactive', paddingX: 1, children: lines })]
    : rows.map(stacked)
  return Box({
    flexDirection: 'column',
    children: [
      Text({ dimColor: true, children: [t('Choose one:')] }),
      buttonsClient(elements, client, buttons),
      Box({ flexDirection: 'column', marginTop: 1, children: table }),
    ],
  })
}

// The difficulties, each pressed as /pokemon difficulty is, laid out in columns as wide, their
// buttons in the client named, so the welcome's and the Settings tab's never share one
export const difficultyChoice = (elements, columns, client = 'setting-difficulty') =>
  choiceTable(elements, {
    client,
    choices: Object.entries(DIFFICULTIES).map(([key, d]) => ({ ...d, key: 'setting:difficulty ' + key })),
    chosen: 'setting:difficulty ' + S.difficulty,
    rows: DIFFICULTY_ROWS,
    columns,
  })

// The modes, each key prefix and the mode's name, as Settings runs /pokemon mode and the
// welcome its first step, chosen the one lit, laid out in columns as wide
export const modeChoice = (elements, { client, prefix, chosen = currentMode(), columns }) =>
  choiceTable(elements, {
    client,
    // The modes' names stay as they are in every language, as their sentences say them
    choices: MODES.map((mode) => ({ ...MODE_INFO[mode], title: MODE_INFO[mode].name, key: prefix + mode })),
    chosen: prefix + chosen,
    rows: MODE_ROWS,
    columns,
  })

// A setting's choices from how /pokemon help writes it: "size small|large" has two, a
// toggle like "wander" none, and "width [n|auto]" takes a number, so none to press
const choicesOf = (usage) => {
  const [, choices] = usage.split(' ')
  return choices && !choices.startsWith('[') ? choices.split('|') : []
}

// The tab's sections, each setting in them by its option with its icon and short name. A
// setting no section names shows under Other.
const SECTIONS = [
  ['⚔️', 'Game', { showall: ['🔓', 'Open everything at once'], difficulty: ['🏆', 'Difficulty'], foes: ['🥊', 'Wild mons hit back'], nuzlocke: ['💀', 'Nuzlocke'], mode: ['🎮', 'Mode'], stones: ['💎', 'Stone evolution button'], quests: ['📜', 'Daily quests'], specimen: ['🔍', 'Specimen for Professor Oak'], focus: ['🎧', 'Focus'] }],
  ['🐾', 'Care', { needs: ['🍓', 'Food and happiness'], wander: ['👣', 'Wander while idle'] }],
  ['🤖', 'Auto', { autocatch: ['🎯', 'Auto catch'], autohatch: ['🥚', 'Auto hatch'], autoopen: ['🎁', 'Auto open'], autofeed: ['🫐', 'Auto feed'], autopet: ['💗', 'Auto pet'], autoevolve: ['✨', 'Evolve on its own'], autogarden: ['🌱', 'Auto garden'] }],
  ['🌍', 'World', { events: ['🎉', 'Calendar events'], weather: ['🌦️', 'Weather and night sky'], bugs: ['🐛', 'Bugs from failed commands'], capsule: ['🍃', 'Time capsule'], map: ['🗺️', 'Where the map is'], bicycle: ['🚲', 'Bicycle'] }],
  ['🖥️', 'Display', { pane: ['🪟', 'Docked pane'], width: ['↔️', 'Pane width'], size: ['🔍', 'Band size'], monsize: ['📏', 'Mon size'], emoji: ['😀', 'Emoji meters'], toasts: ['🔔', 'Toasts'], language: ['🌐', 'Language'] }],
  ['⚡', 'Performance', { motion: ['🎞️', 'Smoothness'], images: ['🖼️', 'Pixel images'] }],
  ['🔗', 'Sessions', { sync: ['🔄', 'Same mon in every session'] }],
]
const nameOf = ([usage]) => usage.split(' ')[0]
// Every section's title, folded away for a new player, who sees the titles alone till opening one
export const FOLDED_AT_START = [...SECTIONS.map(([, title]) => title), 'Other', 'Trainer', 'Buttons', 'Save', 'Backups', 'Birthday', 'Updates']
// Its sections' folds, one open at a time; the backups fold within the Save section's, left to it
export function settingsFolds() {
  return Object.fromEntries(FOLDED_AT_START.flatMap((title) => (title === 'Backups' ? [] : [[title, unlistedFold('settingsFolded', SETTINGS_FOLDED_KEY, title)]])))
}
// A setting's value now, by its name, as its row shows it
export const settingNow = (name) => SETTINGS.find((row) => nameOf(row) === name)?.[2]?.() ?? null
// A choice's button label where its option's word isn't one to show, as the languages' names
const CHOICE_LABELS = { language: LANGUAGES }
// On and off named for what they do, where the words alone don't say it
const SIDE_LABELS = { map: { on: 'In the Pokédex', off: 'A tab of its own' } }

// One setting's row: its icon and name over what it does, and its buttons on the right, or
// its value where it takes a number; a choice of one laid out in columns as wide
function settingRow(elements, [usage, does, value], [icon, label], columns) {
  const { Box, Text } = elements
  const name = nameOf([usage])
  const title = Text({ bold: true, children: [icon + ' ' + t(label)] })
  if (name === 'difficulty') return Box({ flexDirection: 'column', children: [title, difficultyChoice(elements, columns)] })
  if (name === 'mode') return Box({ flexDirection: 'column', children: [title, modeChoice(elements, { client: 'setting-mode', prefix: 'setting:mode ', columns })] })
  const choices = choicesOf(usage)
  const now = value()
  // Turned on and off by its name alone, or, as quests is, by on and off: one button either way
  const toggle = (now === 'on' || now === 'off') && (choices.length === 0 || choices.join('|') === 'on|off')
  const flip = choices.length > 0 ? ' ' + (now === 'on' ? 'off' : 'on') : ''
  // On and off as a choice of two, the one on marked: a press on it does nothing, and one on
  // the other turns the setting so, by its name alone or by on and off
  // One turned by its name alone flips, so its button says the side it's for, and a second click
  // on a button drawn before the first one's redraw finds it so already and does nothing
  const pair = ['on', 'off'].map((side) => ({ key: side === now ? 'setting-now:' + name : choices.length > 0 ? 'setting:' + name + flip : 'setting-to:' + name + ' ' + side, label: t(SIDE_LABELS[name]?.[side] ?? side) }))
  const buttons = toggle
    ? radioButtons(pair, 'setting-now:' + name)
    : radioButtons(choices.map((choice) => ({ key: choice === now ? 'setting-now:' + name : 'setting:' + name + ' ' + choice, label: CHOICE_LABELS[name]?.[choice] ?? t(choice) })), 'setting-now:' + name)
  // As wide as the section, so its buttons line up at the right edge however short its words
  const row = Box({
    flexDirection: 'row',
    width: '100%',
    gap: 1,
    alignItems: 'center',
    children: [
      Box({ flexDirection: 'column', flexGrow: 1, flexShrink: 1, minWidth: 0, children: [title, Text({ dimColor: true, children: [t(doesNow([usage, does]))] })] }),
      buttons.length > 0 ? buttonsClient(elements, 'setting-' + name, buttons) : Text({ children: [now] }),
    ],
  })
  return name === 'nuzlocke' && asked(SETTINGS_PANE_ID, 'nuzlocke') ? Box({ flexDirection: 'column', children: [row, ...nuzlockeAsk(elements)] }) : row
}

// Nuzlocke turned on with mons fainted already asks first, naming the mons it would lose
function nuzlockeAsk(elements) {
  const { Text } = elements
  return [
    Text({ color: 'warning', children: [t('Nuzlocke would lose for good the mons fainted already: {names}.', { names: asked(SETTINGS_PANE_ID, 'nuzlocke') })] }),
    buttonsClient(elements, 'nuzlocke-ask', [
      { key: 'setting:nuzlocke confirm', label: t('💀 Yes, turn it on'), variant: 'primary', frame: FRAME_GREY },
      { key: 'nuzlocke-no', label: t('Cancel'), plain: true },
    ]),
  ]
}

// A section: its icon and title, then its settings, a row each, indented within the columns
const SECTION_INDENT = 2

// Whether what's under a title shows: unless it was folded away, which is kept, and always while
// searching
const unfolded = (title) => S.settingsFilter !== '' || !S.settingsFolded.includes(title)
// A title as a button that folds what's under it away and opens it again, labeled as given
const foldTitle = (elements, title, label, bold = true) =>
  buttonsClient(elements, 'settings-fold-' + title, [{ key: 'settings-fold-' + title, label: (unfolded(title) ? '▾ ' : '▸ ') + label, plain: true, bold }])

// Its title a button that folds it away and opens it again, a search showing it open. A setting
// new since the tab last closed stands in a gold frame, its title marked so too while folded.
const NEW_FRAME = 4
function section(elements, [icon, title, named], rows, columns) {
  const { Box, Text } = elements
  const open = unfolded(title)
  const fresh = rows.some((row) => newSetting(nameOf(row)))
  const fold = foldTitle(elements, title, icon + '  ' + t(title).toUpperCase() + (fresh ? '  ✨' : ''))
  const shown = (row, i) => {
    const drawn = (width) => settingRow(elements, row, named[nameOf(row)] ?? ['⚙', nameOf(row)], width)
    const stripe = i % 2 === 1 ? { backgroundColor: STRIPE } : {}
    if (!newSetting(nameOf(row))) return Box({ paddingLeft: SECTION_INDENT, ...stripe, children: [drawn(columns - SECTION_INDENT)] })
    return Box({
      paddingLeft: SECTION_INDENT,
      ...stripe,
      children: [
        Box({
          flexDirection: 'column',
          flexGrow: 1,
          borderStyle: 'round',
          borderColor: FRAME_GOLD,
          paddingX: 1,
          children: [Text({ color: FRAME_GOLD, bold: true, children: [t('✨ New')] }), drawn(columns - SECTION_INDENT - NEW_FRAME)],
        }),
      ],
    })
  }
  // The rows drawn, for the tab's closing to know which were seen
  if (open) for (const row of rows) S.settingsDrawn.add(nameOf(row))
  return Box({ flexDirection: 'column', gap: 1, children: [fold, ...(open ? rows.map(shown) : [])] })
}

// Whether a setting answers the search: its name, its label, or what it does holds the text
const answersSearch = (row, label) => [nameOf(row), label, doesNow(row), t(label), t(doesNow(row))].some((words) => words.toLowerCase().includes(S.settingsFilter))

// The settings only the terminal heeds, which the desktop's tab leaves out: pixel images draw
// the terminal's band, and a pane dragged wider on the desktop wins over its width
const TERMINAL_ONLY = ['images', 'width']
// The settings of a key item, left out until it is earned
const EARNED_BY = { bicycle: () => KEY_ITEMS.bicycle.earned() }

// The settings the desktop's tab shows now
function shownSettings() {
  // A feature the trainer's level opens keeps its settings out until then, as it does their commands
  const shut = (name) => (OPENED_BY[name] && !isOpen(OPENED_BY[name])) || (EARNED_BY[name] && !EARNED_BY[name]())
  return SETTINGS.filter((row) => !TERMINAL_ONLY.includes(nameOf(row)) && !shut(nameOf(row)) && !(S.cozy && COZY_SETTINGS.includes(nameOf(row))) && !hiddenNow(row[0]))
}
// Those shown of the settings a level or a key item opens, as new options
const optionsOf = (names) => names.filter((name) => OPENED_BY[name] || EARNED_BY[name]).map(settingOption)
export function settingOptions() {
  return optionsOf(shownSettings().map(nameOf))
}
// Whether a setting a level or a key item opened is new
const newSetting = (name) => Boolean(OPENED_BY[name] || EARNED_BY[name]) && isNewOption(settingOption(name))
// The Settings tab closed: what it showed is seen
// Only those drawn, as a search or a folded section keeps the rest out of sight and new still
export function seeShownSettings($) {
  return seeOptions($, optionsOf(shownSettings().map(nameOf).filter((name) => S.settingsDrawn.has(name))))
}

// The Settings tab, columns wide: every setting, in its section
// The Save section, folded away as the others are: the save's health, a backup made now, the
// backups' folder opened, and the newest backups, folded away on their own, each brought back by
// Restore and then Yes, the save as it stands backed up first
function saveSection(elements, health) {
  const { Box, Text } = elements
  const asking = asked(SETTINGS_PANE_ID, 'restore')
  const restore = ({ slot, at, line }) =>
    Box({
      flexDirection: 'row',
      gap: 1,
      alignItems: 'center',
      children: [
        Text({ dimColor: true, children: [line] }),
        buttonsClient(elements, 'backup-' + slot, asking === slot + '-' + at ? [{ key: 'backup-yes-' + slot + '-' + at, label: t('Yes, restore'), variant: 'primary', frame: FRAME_GREY }, { key: 'backup-cancel', label: t('Cancel'), plain: true }] : [{ key: 'backup-restore-' + slot + '-' + at, label: t('Restore'), frame: FRAME_GREY }]),
      ],
    })
  const backups = [
    Text({ dimColor: true, children: [t('In {dir}:', { dir: health.dir })] }),
    ...health.backups.map(restore),
    ...(asking ? [Text({ color: 'warning', children: [t('Restoring brings back that backup in place of the save, after backing the save up as it stands.')] })] : []),
  ]
  const lines = [
    Text({ children: [(health.healthy ? t('✅ Healthy: ') : '⚠ ') + health.summary + '.'] }),
    ...health.problems.map((problem) => Text({ color: 'warning', children: [problem] })),
    ...(health.dir ? [buttonsClient(elements, 'backup-actions', [{ key: 'backup-now', label: t('💾 Back up now'), frame: FRAME_GREY }, { key: 'backup-folder', label: t('📂 Open the folder'), frame: FRAME_GREY }])] : []),
    ...(health.backups.length > 0
      ? [Box({ flexDirection: 'column', children: [foldTitle(elements, 'Backups', t('🗂  Newest backups'), false), ...(unfolded('Backups') ? [Box({ paddingLeft: SECTION_INDENT, flexDirection: 'column', children: backups })] : [])] })]
      : []),
  ]
  return Box({ flexDirection: 'column', gap: 1, children: [foldTitle(elements, 'Save', t('💾  SAVE')), ...(unfolded('Save') ? [Box({ paddingLeft: SECTION_INDENT, flexDirection: 'column', gap: 1, children: lines })] : [])] })
}

// The birthday, picked as the welcome's picker does, in every mode, so one skipped, or never
// asked as Cozy's short welcome asks none, can be saved any time. Once one is saved the section
// goes, /pokemon birthday changing or forgetting it from then on.
function birthdaySection(elements) {
  const { Box, Text } = elements
  const ends = [{ key: 'bday-save', label: t('Save'), variant: 'primary', frame: FRAME_GREY }]
  const body = Box({ paddingLeft: SECTION_INDENT, flexDirection: 'column', children: [Text({ dimColor: true, children: [t("No birthday saved. From the day before to the day after there's a party, and a present for you.")] }), buttonsClient(elements, 'settings-birthday', birthdayButtons(ends))] })
  return Box({ flexDirection: 'column', gap: 1, children: [foldTitle(elements, 'Birthday', '🎂  ' + t('BIRTHDAY')), ...(unfolded('Birthday') ? [body] : [])] })
}

// The Buttons section: the buttons shown now, those on the top row, then those in the corner, then
// those off, a row apart, each in its order there, with ▲ and ▼ to trade places with the one before
// or after, dim at the ends, and a choice of the top row, with its name, or the corner, as its icon,
// and for one of OFFABLE of neither, moving it last among the others there; the top row's choice
// greyed for those not on it once it holds TOP_MOST. Each row's name keeps a column of its own,
// every other row striped as the other sections' are, as wide as the longest name and a column.
const PLACE_WORDS = { top: 'Top', corner: 'Corner', off: 'Off' }
const placeName = (key) => buttonIcon(key) + ' ' + buttonLabel(key)
function placesSection(elements) {
  const { Box, Text } = elements
  const keys = buttonOrder().filter(buttonShown)
  const nameColumns = Math.max(...keys.map((key) => cellsOf(placeName(key)))) + 1
  const full = topRowFull()
  // One saved on the top row past its TOP_MOST stands in the corner, and is listed there
  const top = placedButtons().top
  const standing = (key) => (placeOf(key) === 'top' && !top.includes(key) ? 'corner' : placeOf(key))
  const groups = ['top', 'corner', 'off'].map((place) => keys.filter((key) => standing(key) === place)).filter((group) => group.length > 0)
  const row = (group, i) => {
    const key = group[i]
    const now = standing(key)
    // ▼'s key says so, as the button comes after the other once they trade
    const arrow = (label, other, way = '') => ({ key: 'order:' + key + ' ' + (other ?? key) + way, label, ...(other ? {} : { dimColor: true }) })
    const places = ['top', 'corner', ...(OFFABLE.includes(key) ? ['off'] : [])]
    const choices = radioButtons(places.map((place) => ({ key: 'place:' + key + ' ' + place, label: t(PLACE_WORDS[place]) })), 'place:' + key + ' ' + now)
    const greyed = choices.map((b, i) => (places[i] === 'top' && full && now !== 'top' ? { text: '○ ' + t(PLACE_WORDS.top), dimColor: true } : b))
    return buttonsClient(elements, 'place-' + key, [{ group: [{ text: placeName(key), width: nameColumns }, arrow('▲', group[i - 1]), arrow('▼', group[i + 1], ' down'), ...greyed] }])
  }
  const lines = [
    Text({ dimColor: true, children: [t('Where each button stands, and in what order: on the top row with its name, or in the corner at the foot of the pane as its icon, ▲ and ▼ moving it along its row. The Ranch, the Lab, your room, Friends, and the photo can be off.')] }),
    ...groups.flatMap((group, g) => [...(g > 0 ? [Box({ height: 1 })] : []), ...group.map((key, i) => Box({ ...(i % 2 === 1 ? { backgroundColor: STRIPE } : {}), children: [row(group, i)] }))]),
    ...(full ? [Text({ dimColor: true, children: [t('The top row is full: it holds {n} buttons at most.', { n: TOP_MOST })] })] : []),
  ]
  return Box({ flexDirection: 'column', gap: 1, children: [foldTitle(elements, 'Buttons', '🔘  ' + t('BUTTONS')), ...(unfolded('Buttons') ? [Box({ paddingLeft: SECTION_INDENT, flexDirection: 'column', children: lines })] : [])] })
}

// The setting the Updates section draws, with its icon and short name
const UPDATES_ROW = () => SETTINGS.find((row) => nameOf(row) === 'updates')
const UPDATES_LABEL = ['🔔', 'Tell me of new versions']
// Whether the Updates section answers the search: by its setting, for a mod installed from a
// marketplace, or by what it shows, its version and What's new
const updatesAnswer = () =>
  (S.update.install && answersSearch(UPDATES_ROW(), UPDATES_LABEL[1])) || [t('Version {version}', { version: S.update.own ?? '?' }), t("📰 What's new"), t('UPDATES')].some((words) => words.toLowerCase().includes(S.settingsFilter))
// The Updates section: the version running and a button to What's new; for a mod installed from a
// marketplace also a newer one found with its button, or the one installed for the next start, or
// a button to look now; whether its marketplace updates by itself, or how to have it do so; and
// whether Professor Oak tells of new versions
function updatesSection(elements, columns) {
  const { Box, Text } = elements
  const { own, latest, autoUpdate, installed, install, failed } = S.update
  const version = Text({ bold: true, children: [t('Version {version}', { version: own ?? '?' })] })
  const news = buttonsClient(elements, 'settings-news', [{ key: 'open-news', label: t("📰 What's new"), frame: FRAME_GREY }])
  const folded = (lines) => Box({ flexDirection: 'column', gap: 1, children: [foldTitle(elements, 'Updates', '⬇️  ' + t('UPDATES') + (updateFlagged() && !unfolded('Updates') ? ' (!)' : '')), ...(unfolded('Updates') ? [Box({ paddingLeft: SECTION_INDENT, flexDirection: 'column', gap: 1, children: lines })] : [])] })
  // A mod run from a folder of its own, as new as that folder, looks for nothing, nor does one its
  // organization manages
  if (!install) return folded([version, news])
  if (managedInstall()) return folded([version, Text({ children: [managedWords()] }), news])
  // A new version is always worth having, so its button always stands out in gold
  const found = updateWaiting()
    ? [Text({ children: [t('Version {version} is out!', { version: latest })] }), buttonsClient(elements, 'settings-update', [{ key: 'update-now', label: t('✨ Update to {version}', { version: latest }), variant: 'primary', frame: FRAME_GOLD }])]
    : installed
      ? [Text({ color: 'success', children: [installedWords(installed)] })]
      : failed && !autoUpdate
        ? [Text({ color: 'warning', children: [failed === 'unknown' ? failureHint(failed) : [t('The last look for a new version failed.'), failureHint(failed)].filter(Boolean).join(' ')] })]
        : autoUpdate
          ? []
          : [Text({ dimColor: true, children: [t('Looked for once a day; none newer so far.')] })]
  const auto = autoUpdate
    ? Text({ children: [t('Auto-update is on: a new version comes by itself at the next start of Claude Code.')] })
    : Text({ dimColor: true, children: [t('To have it update by itself: /plugin, then Marketplaces, {marketplace}, and Enable auto-update.', { marketplace: install.marketplace })] })
  // With no newer version waiting nor one installed, a look now, the gold Update button coming in
  // its place once one is found
  const check = updateWaiting() || installed ? [] : [buttonsClient(elements, 'settings-update-check', [{ key: 'update-check', label: S.update.checking ? t('🔍 Looking…') : t('🔍 Check now'), frame: FRAME_GREY }])]
  return folded([version, ...found, ...check, news, auto, settingRow(elements, UPDATES_ROW(), UPDATES_LABEL, columns - SECTION_INDENT)])
}

// While debug is on, how long each pane takes to draw, as drawperf.js times them
// Each draw timed while a measure runs, started by its button: how often, how long, and the size
// of its last tree, the last measure's numbers kept once it ends
function perfSection(elements) {
  const { Box, Text } = elements
  const rows = drawPerfRows(S.nowMs)
  const round = (n) => (n < 10 ? n.toFixed(1) : String(Math.round(n)))
  const lines = rows.map((r) => Text({ children: [r.name.padEnd(13) + round(r.perMinute) + '/min  ·  mean ' + round(r.meanMs) + ' ms  ·  max ' + r.maxMs + ' ms  ·  ' + round(r.kb) + ' KB'] }))
  const about = measuring()
    ? 'Timing each draw, ' + measureLeft(S.nowMs) + ' s left: how often, how long, and the size of its last tree.'
    : rows.length > 0
      ? 'Each draw over ' + Math.round(measuredMs(S.nowMs) / 1000) + ' s of measuring: how often, how long, and the size of its last tree.'
      : 'Nothing is timed till you measure: two minutes of each draw timed.'
  const button = measuring() ? { key: 'drawperf-stop', label: '⏹ Stop', frame: FRAME_GREY } : { key: 'drawperf-start', label: '⏱ Measure', frame: FRAME_GREY }
  return Box({ flexDirection: 'column', children: [Text({ bold: true, children: ['⏱  DRAWING'] }), Box({ paddingLeft: SECTION_INDENT, flexDirection: 'column', children: [Text({ dimColor: true, children: [about] }), buttonsClient(elements, 'drawperf', [button]), ...lines] })] })
}

export function settingsScreen(elements, columns, health = null) {
  const { Box, Svg, Text } = elements
  // With the Clients down there's no field to clear a search with, so none is kept
  if (clientsDown()) S.settingsFilter = ''
  S.settingsDrawn = new Set()
  const shown = shownSettings()
  // The Updates section draws its own setting
  const placed = new Set([...SECTIONS.flatMap(([, , named]) => Object.keys(named)), 'updates'])
  const others = shown.filter((row) => !placed.has(nameOf(row)))
  // Each section's settings that answer the search, a section with none left out
  const rowsOf = (s) => (s[1] === 'Other' ? others : Object.keys(s[2]).map((name) => shown.find((row) => nameOf(row) === name)).filter(Boolean)).filter((row) => answersSearch(row, s[2][nameOf(row)]?.[1] ?? ''))
  const sections = [...SECTIONS, ...(others.length > 0 ? [['⚙', 'Other', {}]] : [])].flatMap((s) => {
    const rows = rowsOf(s)
    return rows.length > 0 ? [section(elements, s, rows, columns - 2)] : []
  })
  const search = clientsDown() ? [] : [elements.Client({ key: clientKey('settings-search'), module: '../search-client.js', props: { value: S.settingsFilter, frame: FRAME_GREY, placeholder: t('Search settings') } })]
  const updates = S.settingsFilter === '' || updatesAnswer() ? [updatesSection(elements, columns - 2)] : []
  const nothing = S.settingsFilter !== '' && sections.length === 0 && updates.length === 0 ? [Text({ dimColor: true, children: [t('No setting has "{text}".', { text: S.settingsFilter })] })] : []
  // The trainer's level on top, its emblem beside it, then every level's emblem in a row, a
  // grey one until reached, and what the levels open, a word each, one still shut locked
  const reached = S.trainerLevel ?? 1
  const [level] = roadmapLines(reached, S.trainerXp)
  const progress = levelProgress(reached, S.trainerXp)
  const emblem = (at, px, crowned = false, laurel = false) => Svg({ source: emblemSvg(at, at > reached, crowned, laurel), alt: t('Trainer emblem') + ', Lv. ' + at, width: EMBLEM_WIDTH * px, height: EMBLEM_HEIGHT * px })
  const shut = (l) => l.level > reached && stillShut(l)
  const unlock = (l) => ([icon, word]) => Text({ dimColor: shut(l), children: [(shut(l) ? '🔒 ' : icon + ' ') + t(word) + (shut(l) ? ' Lv. ' + l.level : '')] })
  const tiers = Box({ flexDirection: 'row', flexWrap: 'wrap', gap: 1, children: TRAINER_LEVELS.map((l) => emblem(l.level, 1)) })
  const unlocks = Box({ flexDirection: 'row', flexWrap: 'wrap', columnGap: 3, children: TRAINER_LEVELS.flatMap((l) => levelUnlocks(l).map(unlock(l))) })
  const trainer = Box({
    flexDirection: 'column',
    children: [
      foldTitle(elements, 'Trainer', '🎓  ' + t('TRAINER') + (unfolded('Trainer') ? '' : '  ·  ' + t('Lv. {level}, {xp} XP', { level: reached, xp: S.trainerXp }))),
      ...(unfolded('Trainer') ? [Box({
        paddingLeft: 2,
        flexDirection: 'column',
        gap: 1,
        children: [Box({ flexDirection: 'row', gap: 2, alignItems: 'center', children: [emblem(reached, 4, Object.keys(S.gyms).length === GYMS.length, S.league.fame.length > 0), Box({ flexDirection: 'column', flexShrink: 1, minWidth: 0, children: [Text({ bold: true, children: [level] }), ...(progress ? [Text({ dimColor: true, children: [progress] })] : [])] })] }), tiers, unlocks],
      })] : []),
    ],
  })
  // While searching, the trainer's level steps aside for the settings found
  const save = health && S.settingsFilter === '' ? [saveSection(elements, health)] : []
  const birthday = S.settingsFilter === '' && !S.birthday ? [birthdaySection(elements)] : []
  const places = S.settingsFilter === '' ? [placesSection(elements)] : []
  const perf = S.probe && S.settingsFilter === '' ? [perfSection(elements)] : []
  return Box({ flexDirection: 'column', gap: 2, paddingX: 1, children: [...search, ...(S.settingsFilter === '' ? [trainer] : []), ...sections, ...places, ...birthday, ...save, ...updates, ...perf, ...nothing] })
}
