// The desktop's buttons and touch spots, each drawn by a Client, and what a press does.

import { METER_STYLES } from '../art.js'
import { WORKSHOP_FOLD } from '../apricorns.js'
import { goBack } from './celebi.js'
import { autoEvolves } from '../autopilot.js'
import { buddyNamed } from '../buddy.js'
import { isFriendCode } from '../friends.js'
import { attackCommand, battleWait } from '../commands.js'
import { JOURNAL_FILTERS } from '../journal.js'
import { filledIcons, STAT_ICONS } from '../meters.js'
import { eventBerry, feed, nextBerry, pet } from '../motion.js'
import { S } from '../state.js'
import { isOpen, shutReply } from '../trainerlevel.js'
import { inBox, isDown, isFainted, isGone, isHealing, losesFainted, markActive } from '../status.js'
import { isAtBuddy } from '../wild.js'
import { buttonsClient, clientKey, clientsDown, FRAME_GOLD, ofThisGeneration } from '../clients.js'
import { TICK_MS } from '../constants.js'
import { evolutionsOf, itemsFor } from '../evolutions.js'
import { bagOf, EVOLUTION_ITEMS, itemNamed } from '../items.js'
import { displayName } from '../names.js'
import { canEvolveNow, evolvesNowInto, nameOf, readyToEvolve, stoneEvolutionsReady, tradeHeld } from '../records.js'
import { monCard } from '../texts.js'
import { logOnce } from './errors.js'
import { catchUpBeat } from './sessions.js'
import { settingNow, settingsFolds } from './settings.js'
import { gardenBerryIn, gardenOn, harvestGarden, plantBerry } from './garden.js'
import { copySent } from './trading.js'
import { chooseStarter, chooseWelcomeMode, chooseWelcomeOpen, nextWelcomeStep, pickWelcomeMon, prevWelcomeStep, pressBirthday, tapForSecret, turnWelcomePage } from './onboarding.js'
import {
  openElmPane,
  openFriendsPane,
  openLabPane,
  openRoomPane,
  openBagPane,
  openBoxPane,
  openCardPane,
  openDexPane,
  openGardenPane,
  openGymsPane,
  openJournalPane,
  openPane,
  openPartyPane,
  openSettingsPane,
  paneCommand,
  panesChanged,
  readFlavor,
  tabChangedAlone,
  tabsChanged,
} from './panes.js'
import { debugTap, nicknameMon, pokemonCommand } from './pokemon.js'
import { cozyAside } from '../modes.js'
import { answerQuiz } from './quiz.js'
import { answerTypeQuiz } from './typequiz.js'
import { answerLoreQuiz } from './lorequiz.js'
import { probeFault } from './probe.js'
import { bringBack, challengeReady, challengeRegion, gymRegion, viewGyms } from './gyms.js'
import { challengeWaits } from './challenges.js'
import { backupCommand, cardPngCommand, cardThemeCommand, favoriteCommand, openCard, openFolderReply, restoreCommand } from './trainer.js'
import { photosDir } from './photo.js'
import { cardSectionFolds, cardTapped, nextCardFlourish, nextCardGesture, pressPartnerPick, seeCardUnlocks } from './cardpane.js'
import { flipFold, foldUp, openOnly, toggleOpen, unfold } from './folds.js'
import { dexFolds, gymsFolds } from './tabfolds.js'
import { backupDir, listBackups } from '../backups.js'
import { startDrawPerf, stopDrawPerf } from './drawperf.js'
import { lookInTurn, pressLook, saveLook } from './looking.js'
import { callBack, endTradeTry, pickCommand, pressTruck, sendOff } from './errands.js'
import { introSeen, oakAllDone, oakDone, todayOpenOf, todayUnfolded } from './guide.js'
import { DEX_ORDERS, DEX_PLAIN, DEX_REGIONS, DEX_SHINY, DEX_SHOWS, REGION_DEX } from '../pokedex.js'
import { dexKey } from '../dex.js'
import { flushToasts, replyToast } from './toasts.js'
import { ask, drop, yesCounts } from './asks.js'
import { FOCUS_FIRST, focusLeft, focusOn } from '../focus.js'
import { journalMark, openDiaryPane, openMapPane, openNewsPane, openRanchPane, openRumoursPane } from './panes.js'
import { isIncubatorPress, LAB_PHOTO, LAB_SPOT, labFolds, pressIncubatorTab } from './labpane.js'
import { sendAsked } from './labwork.js'
import { pressRoom } from './roompane.js'
import { changeSize, foldRanchSection, keepOnRanch, petOnRanch, RANCH_NOW, ranchLockedWords, ranchPhoto, relayRanch, setSizesMode, setStatues, setTerrain, showExtra, toggleRanchBand, toggleRanchStand, toggleRanchExtras, toggleRanchInfo, toggleRanchLevels } from './ranch.js'
import { travelCommand } from './routing.js'
import { depart, pickElmStarter } from './departing.js'
import { openJohtoIntro } from './johtointro.js'
import { regionPlaces } from '../routes.js'
import { mapPick, mapRegion } from './mapview.js'
import { inParty } from '../team.js'
import { typesOf } from '../team.js'
import { TM_ITEMS } from '../gyms.js'
import { photoCommand } from './photo.js'
import { phoneOpen, PHONE_OPTION, pressPhone } from './calling.js'
import { BUTTON_PLACES, buttonOrder, buttonPlacesOf, placeOf, setPlace, swapButtons, TOP_MOST } from '../buttonplaces.js'
import { ranchOpen } from '../ranch.js'
import { ownCode, removeFriendKeyed } from './friending.js'
import { friendKey, friendsOf } from '../friends.js'
import { giftCodeToSend, giftLine } from './gifting.js'
import { cheerLine, thanksLine } from './kudos.js'
import { itemName, t } from '../i18n.js'
import { bySurface } from '../surface.js'
import { buttonRowCells, cellsOf } from '../cells.js'
import { isNewOption, tabOption } from './newoptions.js'
import { updateFlagged } from './updates.js'
import { throwBall } from './battling.js'
import { oakExplains } from './lore.js'
import { researchOn } from '../research.js'
import { playDexMove } from './dexmove.js'
import { closeJohtoBar } from './johtobar.js'
import { pickLetter } from './unown.js'
import { elmShows, pressElm, tuneIn } from './alph.js'
import { INNER_CHAMBER, ruinsOpen, wordOf } from '../ruins.js'
import { DIG_MODES, pickHelper, setMode } from './ruinsdig.js'
import { isReaderPress, pressReaderTab } from './ruinswork.js'
import { isCenterPress, pressCenterTab } from './centerwork.js'
import { isDojoPress, pressDojoTab } from './dojowork.js'
import { starPage } from './journaling.js'
import { isIcePress, pressIceStand } from './icework.js'
import { isForgePress, pressForge } from './forgework.js'
import { colorOfKurtKey, pickKurtColor } from './apricorns.js'
import { isCourierPress, pressCourierTab } from './courierwork.js'
import { ruinsFolds } from './ruinsfolds.js'
import { isGardenPress, pressGardenTab } from './gardenpane.js'
import { REGISTER_SORTS } from './jobs.js'
import { DICTIONARY_FOLD, lastNotebookPage, NOTEBOOK_NEWER, NOTEBOOK_OLDER } from './ruinsnotes.js'
import { BAG_PANE_ID, BOX_PANE_ID, CARD_PANE_ID, DEX_PANE_ID, ELM_PANE_ID, FRIENDS_PANE_ID, GARDEN_PANE_ID, GYMS_PANE_ID, JOHTO_PANE_ID, JOURNAL_PANE_ID, LAB_PANE_ID, PANE_ID, PARTY_PANE_ID, ROOM_PANE_ID, SETTINGS_PANE_ID } from './paneids.js'
import { BAG_KEY, CARD_OPEN_KEY, DEBUG_KEY, DEX_LEGENDS_OPEN_KEY, DEX_ORDER_KEY, DEX_REGION_KEY, DEX_SHOW_KEY, DEX_TYPES_OPEN_KEY, FRIENDS_KEY, MAP_LEGEND_OPEN_KEY, PANE_BUTTONS_KEY, SETTINGS_FOLDED_KEY, TABS_FOLDED_KEY, TABS_OPEN_KEY, TODAY_OPEN_KEY } from '../storekeys.js'

// The Focus button in the pane's bottom right corner, a 🎧 alone, dim while focus is off, its
// words, focusTip's, shown over it by the pane under the pointer, so it and the 📷 stay put:
// off, it starts focus for as long as last time; on, it says the minutes left and stops it
// Professor Oak's Lab, framed in gold till its tab first opens; Cozy mode sets it aside
export const LAB_OPTION = tabOption(LAB_PANE_ID)
export const labOpen = () => isOpen('lab') && !S.cozy
export const labIsNew = () => labOpen() && isNewOption(LAB_OPTION)
// The Ruins of Alph, framed in gold till first drawn on the desktop, as Elm's tab grew into them
export const RUINS_OPTION = 'tab:ruins'
export const ruinsIsNew = () => ruinsOpen() && isNewOption(RUINS_OPTION)

// The mark of the sessions open, 🔗 and how many, dim, their projects named after it under the
// pointer, the bottom left corner leaving room for them to the right
export function sessionsButton(elements) {
  const counts = [...new Set(S.sessionsOpen)].map((place) => {
    const many = S.sessionsOpen.filter((p) => p === place).length
    return place + (many > 1 ? ' ×' + many : '')
  })
  return buttonsClient(elements, 'sessions', [{ key: 'sessions-info', label: '🔗 ' + S.sessionsOpen.length, tip: counts.join(', '), dimColor: true, plain: true }])
}

export const focusTip = () => (focusOn() ? t('{minutes} min of focus left, click to stop', { minutes: focusLeft() }) : t('Focus for {minutes} min', { minutes: S.focusMinutes || FOCUS_FIRST }))

export function focusButton(elements) {
  const on = focusOn()
  const buttons = [{ key: on ? 'focus-stop' : 'focus-start', label: '🎧', dimColor: !on }]
  if (clientsDown()) return buttonsClient(elements, 'focus', buttons)
  return elements.Client({ key: clientKey('focus'), props: { buttons, hoverKey: 'focus' }, module: '../buttons-client.js' })
}

// The desktop says when one of the mod's Clients failed (ui.fault): its module didn't load,
// as when the frame it runs in didn't start in time under a heavy load, it didn't draw in
// time, or it broke after. Every Client is then drawn anew under a new generation's keys, in a
// fresh frame if the old one is gone, the tabs' too. A fault within the wait after the last
// redraw waits for it to pass, the wait doubling while faults keep coming, up to
// FAULT_MAX_TICKS, and back to FAULT_TICKS after a calm spell or a turn's end, when the
// desktop that was busy with the turn has the time again. Meanwhile no Client is drawn.
const FAULT_TICKS = 3000 / TICK_MS
const FAULT_MAX_TICKS = 60000 / TICK_MS
export function clientFaulted($, phase, fault = null) {
  probeFault(fault)
  // The rest of a frame's Clients, failing with it, are drawn anew already
  if (typeof fault?.element === 'string' && !ofThisGeneration(fault.element)) return
  logOnce($, new Error('a desktop Client failed (' + phase + '), so they are drawn anew'))
  S.clientsFaulted = true
  stepClients($)
  if (!S.clientsFaulted) return
  panesChanged()
  $.ui.invalidate('ui.render')
}

// With debug on, /pokemon fault pauses the buttons as a second fault soon after a first would,
// until the wait passes, to see them paused without a desktop struggling; the debug probe counts
// no fault for it, as none happened
export async function faultCommand($) {
  if ((await $.store.get(DEBUG_KEY)) !== true) return null
  Object.assign(S, { clientsFaulted: true, clientsRedrawnAt: S.tick })
  panesChanged()
  $.ui.invalidate('ui.render')
  return { text: 'The buttons are paused, as a desktop fault pauses them, for ' + Math.round((S.clientsWait * TICK_MS) / 1000) + ' s.' }
}

// A turn's end draws the Clients again at once, if a fault left them out
export function retryClients() {
  if (S.clientsFaulted) S.clientsRedrawnAt = -Infinity
}
export function stepClients($) {
  if (!S.clientsFaulted || S.tick - S.clientsRedrawnAt < S.clientsWait) return
  S.clientsWait = S.tick - S.clientsRedrawnAt < 2 * S.clientsWait ? Math.min(FAULT_MAX_TICKS, S.clientsWait * 2) : FAULT_TICKS
  S.clientsFaulted = false
  S.clientsRedrawnAt = S.tick
  S.clientGen += 1
  // The Clients drawn anew say nothing of a pointer over them before
  S.focusHover = false
  S.cornerHover = null
  S.ranchTip = null
  panesChanged()
  $.ui.invalidate('ui.render')
}

// The desktop app stops the running turn when you send it a message, and a foe only
// fights mid-turn, so the desktop band attacks and throws the ball from buttons instead.
// They can't be disabled, so while the mon is evolving, busy or down they draw dim and a
// press only says why, as /pokemon catch and attack would. Out of a battle, the mon fainted
// has its way to a Pokémon Center there instead, but for one Nuzlocke keeps down, and while a foe
// at a buddy's row has the buttons under that buddy.
export function battleButtons(elements) {
  const center = isFainted(S.mon) && !isHealing(S.mon) && !losesFainted(S.mon) && !isAtBuddy(S.wild)
  if (S.wild?.phase !== 'battle') return center ? [buttonsClient(elements, 'center', [{ key: 'party-center', label: t('🏥 Center'), variant: 'primary' }])] : []
  // Nothing touches a ghost, so it has no buttons
  if (S.wild.ghost) return []
  const dimColor = battleWait() !== null
  // A foe asleep across the way wakes to the Poké Flute, one in the bag as the panes last read it
  const flute = S.wild.asleep && !S.cozy && isOpen('bag') && S.bagRead?.bag?.['Poké Flute'] > 0
  // A leader's mon can't be caught, so a gym battle has no Catch; Pinkan Island's protected ones have
  // it dim, a press saying why
  return [
    buttonsClient(elements, 'battle', [
      ...(flute ? [{ key: 'play-flute', label: '🎶 ' + itemName('Poké Flute'), variant: 'primary', dimColor }] : []),
      ...(S.wild.trainer ? [] : [{ key: 'catch', label: t('Catch'), ...(flute || S.wild.pink ? {} : { variant: 'primary' }), dimColor: dimColor || Boolean(S.wild.pink) }]),
      { key: 'attack', label: t('Attack'), dimColor },
    ]),
  ]
}

// The columns Catch and Attack take side by side, so the band's column of meters is always as
// wide and the mon beside it stays put as a battle comes and goes
export const battleButtonsColumns = () => buttonRowCells([{ label: t('Catch') }, { label: t('Attack') }])

// The buttons along the top of the mon's pane on the desktop: on its left the band above the
// prompt, where the mon moves back to, and on its right the Pokédex, Box, and Journal tabs,
// the Journal counting what's new, the settings, and the Trainer Card. They start unfolded, ⌃
// folds them away under ⋯ in the pane's corner, and ⋯ unfolds them, as last left in any session.
export const BAND_BUTTON = { key: 'to-band', label: '⇩', tip: 'Band', plain: true }
// It carries Settings' (!) while the buttons are folded, so a new version waiting is seen
export const unfoldButton = () => ({ key: 'fold-buttons', label: '⋯' + (updateFlagged() ? ' (!)' : ''), plain: true })
// In the band the tip shows under the arrow, so the mon and its meters beside it stay put
export const PANE_BUTTON = { key: 'to-pane', label: '⇧', tip: 'Pane', tipBelow: true, plain: true }
// Beside it, Professor Oak's news waiting in the pane, a 💬 and how many, its tip under it too
export const OAK_BUTTON = { key: 'to-pane-oak', label: '💬', tip: 'Oak', tipBelow: true, plain: true }
// The tab each of the pane's top buttons opens, its button left out while the tab is open
const TAB_OF = {
  'open-dex': DEX_PANE_ID,
  'open-box': BOX_PANE_ID,
  'open-bag': BAG_PANE_ID,
  'open-garden': GARDEN_PANE_ID,
  'open-gyms': GYMS_PANE_ID,
  'open-journal': JOURNAL_PANE_ID,
  'open-settings': SETTINGS_PANE_ID,
  'open-party': PARTY_PANE_ID,
  'open-card': CARD_PANE_ID,
  'open-friends': FRIENDS_PANE_ID,
  'open-room': ROOM_PANE_ID,
}

// A leader waiting for your challenge, or a Tower run on, marks the Gyms button
const gymsMarked = () => challengeReady(challengeRegion()) || challengeWaits()
// Each of the pane's buttons by its key in buttonplaces.js: whether it shows now, the key its press
// posts, its icon, its name, and the marks after its name on the top row and short beside its icon
// in the corner. Cozy mode sets aside the Party, the Bag, the Gyms, the Journal, Friends, the Card,
// and the Lab, as it does what they open.
const PANE_BUTTONS = {
  dex: { shown: () => isOpen('collection'), press: 'open-dex', icon: '📕', label: 'Pokédex' },
  box: { shown: () => isOpen('collection'), press: 'open-box', icon: '📦', label: 'Box', mark: () => (boxReady() ? ' (' + boxReady() + ')' : ''), short: () => boxReady() },
  party: { shown: () => isOpen('collection') && !S.cozy, press: 'open-party', icon: '👥', label: 'Party' },
  bag: { shown: () => !S.cozy && isOpen('bag'), press: 'open-bag', icon: '🎒', label: 'Bag' },
  garden: { shown: () => gardenOn(), press: 'open-garden', icon: '🌱', label: 'Garden' },
  gyms: { shown: () => !S.cozy && isOpen('gyms'), press: 'open-gyms', icon: '🏟', label: 'Gyms', mark: () => (gymsMarked() ? ' (!)' : ''), short: () => (gymsMarked() ? '!' : '') },
  journal: { shown: () => !S.cozy && isOpen('journal'), press: 'open-journal', icon: '📓', label: 'Journal', mark: journalMark, short: () => (S.journalUnread > 0 ? String(S.journalUnread) : '') },
  friends: { shown: () => !S.cozy && isOpen('card'), press: 'open-friends', icon: '💌', label: 'Friends' },
  card: { shown: () => !S.cozy && isOpen('card'), press: 'open-card', icon: '🪪', label: 'Card' },
  // A new version waiting to be installed marks Settings, where its button is
  settings: { shown: () => true, press: 'open-settings', icon: '⚙', label: 'Settings', mark: () => (updateFlagged() ? ' (!)' : ''), short: () => (updateFlagged() ? '!' : '') },
  ranch: { shown: () => ranchOpen(), press: 'open-ranch', icon: '🏡', label: 'Ranch' },
  // Marked while Professor Oak asks for a mon to study
  lab: { shown: () => labOpen(), press: 'open-lab', icon: '🧪', label: 'Lab', mark: () => (S.labAsking ? ' (!)' : ''), short: () => (S.labAsking ? '!' : '') },
  // The Ruins of Alph, Professor Elm's tab, from your first Unown letter caught, closed; marked
  // while his riddle or a panel's puzzle waits in it
  elm: { shown: () => ruinsOpen() && !S.openTabs.has(ELM_PANE_ID), press: 'open-elm', icon: '🗿', label: 'Ruins', mark: () => (elmShows() ? ' (!)' : ''), short: () => (elmShows() ? '!' : '') },
  // 📳 while a call comes in
  phone: { shown: () => phoneOpen(), press: 'phone', icon: () => (S.call?.ring ? '📳' : '📞'), label: 'Phone' },
  photo: { shown: () => true, press: 'photo', icon: '📷', label: 'Photo' },
  // Your room, from the start, set aside in Cozy mode
  room: { shown: () => !S.cozy, press: 'open-room', icon: '🏠', label: 'Room' },
  // On, its minutes left marked, kept beside its icon as the top row goes to icons while it's on
  focus: { shown: () => true, press: () => (focusOn() ? 'focus-stop' : 'focus-start'), icon: '🎧', label: 'Focus', mark: () => (focusOn() ? ' (' + focusLeft() + ' min)' : '') },
}
const valueOf = (v) => (typeof v === 'function' ? v() : v)
export const buttonShown = (key) => PANE_BUTTONS[key].shown()

// Oak's word of Settings' Buttons section once the pane first shows BUTTONS_TIP buttons, on the
// desktop alone, where they are, and not in Cozy mode, which has few
const BUTTONS_TIP = 12
let buttonsTipped = false
export function tipButtons($) {
  if (buttonsTipped || S.cozy || S.bandSurface !== 'desktop' || buttonOrder().filter(buttonShown).length < BUTTONS_TIP) return Promise.resolve()
  buttonsTipped = true
  return oakExplains($, 'buttons')
}
export const buttonLabel = (key) => t(PANE_BUTTONS[key].label)
export const buttonName = (key) => buttonLabel(key) + valueOf(PANE_BUTTONS[key].mark ?? '')
export const buttonIcon = (key) => valueOf(PANE_BUTTONS[key].icon)
const pressOf = (key) => valueOf(PANE_BUTTONS[key].press)
// The option a button is, framing it in gold while new: a tab's that a Trainer level opens, the
// Lab's, the Ruins', and the phone's; none for Settings, always there, nor the rest
const optionOfKey = (key) => (key === 'phone' ? PHONE_OPTION : key === 'lab' ? LAB_OPTION : key === 'elm' ? RUINS_OPTION : key !== 'settings' && TAB_OF[pressOf(key)] ? tabOption(TAB_OF[pressOf(key)]) : null)
export const buttonIsNew = (key) => optionOfKey(key) !== null && buttonShown(key) && isNewOption(optionOfKey(key))
// The buttons shown now as placed, in their order: TOP_MOST of those on the top row, Settings, the
// way in to this, never among those cut, and the corner's, those placed there and any the top row
// had no room for
export function placedButtons() {
  const shown = buttonOrder().filter(buttonShown)
  const placed = shown.filter((key) => placeOf(key) === 'top')
  const cut = placed.filter((key) => key !== 'settings').slice(TOP_MOST - (placed.includes('settings') ? 1 : 0))
  const top = placed.filter((key) => !cut.includes(key))
  return { top, corner: shown.filter((key) => placeOf(key) !== 'off' && !top.includes(key)) }
}
// Whether the top row holds all it may
export const topRowFull = () => placedButtons().top.length >= TOP_MOST
// A button in the corner: its icon, its marks short beside it, dim but while new or ringing,
// framed in gold while new, its name told over the corner under the pointer; the 🎧 its own
const CORNER_CLIENTS = { ranch: 'ranch-corner', lab: 'lab-corner', phone: 'phone', photo: 'photo' }
export const cornerLabel = (key) => buttonIcon(key) + valueOf(PANE_BUTTONS[key].short ?? '')
export function cornerButton(elements, key) {
  if (key === 'focus') return focusButton(elements)
  const fresh = buttonIsNew(key)
  const ringing = key === 'phone' && Boolean(S.call?.ring)
  return buttonsClient(elements, CORNER_CLIENTS[key] ?? 'corner-' + key, [{ key: pressOf(key), label: cornerLabel(key), dimColor: !fresh && !ringing, ...(fresh ? { frame: FRAME_GOLD } : {}) }], null, 'corner-' + key)
}
// The tabs' buttons a Trainer level opens shown now, wherever they stand, as new options
export function tabOptions() {
  return BUTTON_PLACES.map(([key]) => key).filter((key) => buttonShown(key) && key !== 'settings' && TAB_OF[pressOf(key)]).map(optionOfKey)
}
export function paneButtons() {
  const shown = tabButtons()
  // The names wrap onto a second line first, and only past that go as icons, as they do while
  // focus keeps the pane quiet; an icon names its tab as you point at it
  if (!focusOn() && rowLines(shown) <= TOP_ROW_LINES) return shown
  return shown.map((b) => {
    const name = b.label.split(' ').slice(1).join(' ')
    return { ...b, label: iconOf(b.label), ...(name ? { tip: name, tipLeft: true } : {}) }
  })
}
// The mons of the box that could evolve now, the one on show aside, as '✨2', or nothing; the
// top row drawn often, worked out again at most every BOX_READY_MS, or as another mon goes on show
const BOX_READY_MS = 5000
let boxReadyKept = { at: -Infinity, mon: null, words: '' }
function boxReady() {
  if (S.nowMs - boxReadyKept.at < BOX_READY_MS && boxReadyKept.mon === S.mon) return boxReadyKept.words
  const bag = S.bagRead?.bag ?? {}
  const ready = Object.keys(S.stats).filter((name) => name !== S.mon && inBox(name) && !isGone(name) && canEvolveNow(name, bag)).length
  boxReadyKept = { at: S.nowMs, mon: S.mon, words: ready > 0 ? '✨' + ready : '' }
  return boxReadyKept.words
}
// The top row's buttons as placed, each its icon and name, a new one framed in gold, and the fold
function tabButtons() {
  const button = (key) => ({ key: pressOf(key), label: buttonIcon(key) + ' ' + buttonName(key), plain: true, ...(buttonIsNew(key) ? { frame: FRAME_GOLD } : {}) })
  return [...placedButtons().top.map(button), { key: 'fold-buttons', label: '⌃', plain: true }]
}

const TOP_ROW_LINES = 2
// The gap between ⇩ Band and the rest of the top row
export const TOP_ROW_GAP = 2
const BAND_ROW_COLUMNS = 6 + TOP_ROW_GAP

// The lines buttons wrap into, the top row's beside ⇩ Band unless another room is given, each as
// wide as its label and two, and a frame's four
export function rowLines(buttons, room = S.paneColumns - BAND_ROW_COLUMNS) {
  let lines = 1
  let used = 0
  for (const { label, frame } of buttons) {
    const width = label.length + 2 + (frame ? 4 : 0)
    if (used > 0 && used + width > room) {
      lines++
      used = 0
    }
    used += width
  }
  return lines
}

// The lines icons-client.js wraps the icons into, counted as it counts them, as a Client module
// imports nothing: each icon its own cells, its label's, a column more for one with words after
// its icon, like "📓 3", two at least, ICON_GAP columns between; icons.test.ts holds the two alike
const ICON_GAP = 2
function iconLines(buttons) {
  const room = S.paneColumns - BAND_ROW_COLUMNS
  let lines = 0
  let used = 0
  for (const { label } of buttons) {
    const width = Math.max(2, cellsOf(label) + (label.includes(' ') ? 1 : 0))
    if (lines > 0 && used + ICON_GAP + width <= room) used += ICON_GAP + width
    else {
      lines++
      used = width
    }
  }
  return lines
}

// The rows the top row of buttons, as paneButtons gives them, takes: its lines and the empty one under them
export function topRowRows(buttons) {
  return (buttons.some((b) => b.tipLeft) ? iconLines(buttons) : rowLines(buttons)) + 1
}

// The pane's top buttons: by name, or as icons naming their tab under the pointer, in a Client
// as wide as the row's free room, so the name has room to the left of the first icon too; the
// buttons as paneButtons gives them
export function topButtons(elements, buttons) {
  if (!buttons.some((b) => b.tipLeft) || clientsDown()) return buttonsClient(elements, 'card', buttons, 'end')
  // A new tab's icon in gold, as its framed name is
  return elements.Client({ key: clientKey('card-icons'), flexGrow: 1, props: { buttons: buttons.map(({ tipLeft, frame, ...b }) => (frame ? { ...b, color: frame, bold: true } : b)) }, module: '../icons-client.js' })
}

// A button's label as its icon, with what its brackets say, like "📓 3" for "📓 Journal (3)"
function iconOf(label) {
  const said = label.match(/\(([^)]*)\)$/)?.[1]
  return label.split(' ')[0] + (said ? ' ' + said : '')
}

// Open the tab one of the pane's buttons stands for, asked to the front, and answer whether
// the key was one
async function openTab($, key) {
  if (key === 'open-dex') await openDexPane($, true)
  else if (key === 'open-box') await openBoxPane($, true)
  else if (key === 'open-bag') await openBagPane($, true)
  else if (key === 'open-garden') await openGardenPane($, true)
  else if (key === 'open-gyms') await openGymsPane($, true)
  // open-gyms:<section> opens it with that section unfolded, as his news asks
  else if (key.startsWith('open-gyms:')) {
    await unfoldOnly($, key.slice('open-gyms:'.length))
    await openGymsPane($, true)
  }
  else if (key === 'open-party') await openPartyPane($, true)
  else if (key === 'open-friends') await openFriendsPane($, true)
  else if (key === 'open-lab') await openLabPane($, true)
  else if (key === 'open-elm') await openElmPane($, true)
  else if (key === 'open-room') await openRoomPane($, true)
  else if (key === 'open-journal') await openJournalPane($, true)
  else if (key === 'open-settings') await openSettingsPane($, true)
  else return false
  return true
}

// A button for each evolution the mon on show is ready for and that waits for you, or null
// with none: a level's or friendship's while it doesn't evolve on its own, and a stone's or a
// trade's, given the bag, naming the item it takes. Beside the mon's meters, where the column
// is narrow, it names just the form it evolves into.
export function evolveButtons(elements, bag, beside = false) {
  const buttons = evolveSpecs(bag, beside)
  return buttons ? buttonsClient(elements, 'evolve', buttons) : null
}
// The evolution buttons' own props, or null with none; while an evolution plays, or is due to a mon
// not down, out of Cozy mode, its ✋ Stop
export function evolveSpecs(bag, beside = false) {
  if ((S.evolving || (S.evolveDue && !isDown())) && !S.cozy) return [{ key: 'evolve-stop', label: t('✋ Stop') }]
  const waiting = autoEvolves() ? null : readyToEvolve()
  const ready = [...(waiting ? [{ into: waiting }] : []), ...stoneEvolutionsReady(bag)]
  if (ready.length === 0) return null
  const takes = (e) => (S.cozy || itemsFor(e).length === 0 ? '' : ' (' + itemsFor(e).join(' + ') + ')')
  const label = (e) => (beside ? '✨ ' + displayName(e.into) : t('✨ Evolve into {mon}', { mon: displayName(e.into) }) + takes(e))
  return ready.map((e) => ({ key: 'evolve-into-' + e.into, label: label(e), variant: 'primary' }))
}

// On the desktop a meter that isn't full has a button beside it, pressed as /pokemon feed
// or pet <mon> is. The feed button shows the berry it tosses next: for the mon on show the
// garden's best in the bag as last read, as a feed takes it first, or the event's treat.

// The button that fills one of a mon's meters, or nothing where the meter is already full
function careButton(key, name) {
  if (filledIcons(key, name) === STAT_ICONS) return null
  const verb = key === 'food' ? 'feed' : 'pet'
  const berry = (name === S.mon && !eventBerry() && gardenBerryIn(S.bagRead?.bag)) || nextBerry(name)
  const label = key === 'food' ? berry.emoji : METER_STYLES.emoji.happiness.icon
  return { key: verb + '-' + name, label, plain: true }
}

export function careButtons(elements) {
  return (key, name) => {
    const button = clientsDown() ? null : careButton(key, name)
    return button ? buttonsClient(elements, 'care-' + button.key, [button]) : null
  }
}

// Both of a mon's care buttons in one Client, stacked to stand beside its two meter rows: a
// Client is a frame of its own for the desktop to start and draw again, and a scene full of
// mons was asking for two of them each. A meter already full keeps a blank line in its place,
// so the other button stays beside its own meter. Food goes first, as its row does.
export function careColumn(elements) {
  return (name) => {
    if (clientsDown()) return null
    const food = careButton('food', name)
    const happiness = careButton('happiness', name)
    if (!food && !happiness) return null
    return buttonsClient(elements, 'care-' + name, [food ?? { text: ' ' }, happiness ?? { text: ' ' }], 'column')
  }
}

// On the desktop a click on a mon pets it, as its pet button does, and the pointer over it
// shows its card. touch-client.js lies over the mon's image, in a Client for the same
// reason the buttons are in one; left and right are the share of the image the mon takes.
// The band's picture is short and narrow, and a Client's card is cut to it, so there the
// spot has no card, and band.js shows bandCard's line over the picture as the pointer is on it.
export function touchSpots({ Client }, onBand = false) {
  return (name, left, right) => {
    if (clientsDown()) return null
    const card = onBand ? [] : monCard(name, null, { final: false })
    return Client({ key: clientKey('touch-' + name), module: '../touch-client.js', width: '100%', height: '100%', props: { spots: [{ press: 'pet-' + name, left, right, card }] } })
  }
}
// The band's card, one line: the mon's name and level and its HP, like "Pikachu, Lv. 31 · HP 72/72"
export const bandCard = (name) => monCard(name).slice(0, 2).join(' · ')

// A press on one of the desktop's buttons, by its key, sent on by its prefix to the part of
// the mod it belongs to, each a function of its own, as the engine follows $ only into
// functions declared at the top of a file: the Trainer Card's, the save's, an errand's,
// travel's, Professor Oak's and the tabs' first looks, the garden's, the gyms', the Pokédex's
// and the journal's pages, and the welcome's. The rest are the pane's own: catch and attack
// act on the battle, feed-<mon> and pet-<mon> run as /pokemon feed or pet <mon>, open-<tab>
// opens a tab, play-flute plays the Poké Flute at a sleeping foe, fold-buttons folds the top
// row or unfolds it, and to-band and to-pane move the mon between the pane and the band, as
// /pokemon pane does.
// A press is the trainer at hand: a mon dozing from the quiet wakes, but for a pet, which
// leaves a sleeping mon asleep, as /pokemon pet does
export const pressWakes = (key) => !key.startsWith('pet-') && key !== 'room-thing:mon' && !key.startsWith('ranch-pet-') && !key.startsWith('ranch-look-') && !key.startsWith('debug-tap-')

// The folds of the tab a section of tabsOpen is in, the Gyms' or the Lab's
const tabFoldsOf = (name) => [gymsFolds(), labFolds()].find((folds) => Object.hasOwn(folds, name)) ?? {}
// A section of tabsOpen unfolded for a button that leads to it, the others of its tab shut
async function unfoldOnly($, name) {
  await unfold($, TABS_OPEN_KEY, name)
  await openOnly($, tabFoldsOf(name), name)
}
// A Settings section folded or not for every session, by fold given whether it was, the others as
// last saved by any
async function refold($, title, fold) {
  const saved = await $.store.get(SETTINGS_FOLDED_KEY)
  const folded = Array.isArray(saved) ? saved.filter((t) => typeof t === 'string') : S.settingsFolded
  const others = folded.filter((t) => t !== title)
  S.settingsFolded = fold(folded.includes(title)) ? [...others, title] : others
  await $.store.set(SETTINGS_FOLDED_KEY, S.settingsFolded)
  if (!S.settingsFolded.includes(title)) await openOnly($, settingsFolds(), title)
}

export async function pressButton($, key) {
  await catchUpBeat($).catch((err) => logOnce($, err))
  // What the press changes the tabs show once it's done, as register.js asks then: drawn once
  // for a press, not before it with what it is about to change and again after
  if (pressWakes(key)) markActive()
  // The sessions' mark only names them
  if (key === 'sessions-info') return
  // The corner's DEBUG word or the empty space where it stands, tapped
  if (key === 'debug-tap-on' || key === 'debug-tap-off') {
    const said = await debugTap($, key === 'debug-tap-on')
    if (said) replyToast($, said)
    return
  }
  if (key === 'update-now') return replyToast($, (await pokemonCommand($, { args: 'update' })).text)
  if (key === 'update-check') return replyToast($, (await pokemonCommand($, { args: 'update check' })).text)
  if (key === 'news-all') {
    S.newsAll = true
    panesChanged()
    return $.ui.invalidate('ui.render')
  }
  if (key.startsWith('friend-') || key.startsWith('gift-')) return pressFriends($, key)
  if (key.startsWith('box-ranch-')) return keepOnRanch($, key.slice('box-ranch-'.length))
  if (key.startsWith('box-')) return pressBox($, key)
  if (key.startsWith('bag-')) return pressBag($, key)
  // Nurse Joy's helpers in the Party tab picked so, one picked, or their register folded or sorted
  if (isCenterPress(key)) return pressCenterTab($, key)
  if (key.startsWith('party-')) return pressParty($, key)
  if (key.startsWith('bday-')) return pressBirthday($, key)
  if (key === 'open-card' || key.startsWith('card-')) return pressCard($, key)
  if (key.startsWith('backup-')) return pressSave($, key)
  if (key.startsWith('drawperf-')) return pressDrawPerf($, key)
  if (key.startsWith('look-')) return pressLook($, key)
  if (key.startsWith('errand-')) return pressErrand($, key)
  if (key === 'open-map' || key.startsWith('travel-')) return pressTravel($, key)
  if (key.startsWith('oak-') || key.startsWith('intro-ok-')) return pressGuide($, key)
  if (key.startsWith('garden-')) return pressGarden($, key)
  // Locked, it says how far off it is, a tab with that line alone being no use
  if (key === 'open-ranch') return ranchOpen() ? openRanchPane($, true) : replyToast($, ranchLockedWords())
  if (key === 'open-news') return openNewsPane($, true)
  if (key === 'open-rumours') return openRumoursPane($, true)
  if (key === 'diary-open') {
    S.diaryPage = 0
    S.diaryKept = false
    return openDiaryPane($, true)
  }
  if (key === 'truck-look') return pressTruck($)
  if (key.startsWith('ranch-pet-')) return petOnRanch($, key.slice('ranch-pet-'.length))
  if (key === 'ranch-band') return toggleRanchBand($)
  if (key === 'ranch-extras') return toggleRanchExtras()
  if (key === 'ranch-info') return toggleRanchInfo()
  if (key === 'ranch-stand') return toggleRanchStand()
  // The ice cream stand's servers in its frame over the meadow picked so, one picked, their register
  if (isIcePress(key)) return pressIceStand($, key)
  // The helpers at Kurt's forge in the Bag's workshop picked so, one picked, their register
  if (isForgePress(key)) return pressForge($, key)
  if (key === 'ranch-levels') return toggleRanchLevels($)
  if (key === 'ranch-photo') return replyToast($, (await ranchPhoto($)).text)
  if (key.startsWith('ranch-sizes:')) return setSizesMode($, key.slice('ranch-sizes:'.length))
  if (key.startsWith('ranch-fold:')) return foldRanchSection($, key.slice('ranch-fold:'.length))
  if (key.startsWith('ranch-grow:')) {
    const [biome, sign] = key.slice('ranch-grow:'.length).split(' ')
    return changeSize($, biome, sign === '+' ? 1 : -1)
  }
  if (key.startsWith('ranch-terrain:')) {
    const [biome, side] = key.slice('ranch-terrain:'.length).split(' ')
    return setTerrain($, biome, side)
  }
  if (key.startsWith('ranch-show:')) {
    const [extra, side] = key.slice('ranch-show:'.length).split(' ')
    return extra === 'statues' ? setStatues($, side) : showExtra($, extra, side === 'on')
  }
  // The barn's and the statues' spots only show their cards, and an Extras choice already made
  // changes nothing
  if (key === 'ranch-look-stand') return toggleRanchStand()
  if (key.startsWith('ranch-look-') || key.startsWith(RANCH_NOW)) return
  if (key === 'ranch-layout-new' || key === 'ranch-layout-first') return relayRanch($, key === 'ranch-layout-first')
  // A section open till folded, folded or opened again for every session
  if (key.startsWith('tab-shut-')) {
    await toggleOpen($, TABS_FOLDED_KEY, key.slice('tab-shut-'.length))
    return panesChanged()
  }
  if (key.startsWith('tab-fold-')) {
    const name = key.slice('tab-fold-'.length)
    await toggleOpen($, TABS_OPEN_KEY, name)
    // Kurt's workshop opened shuts an item's card in the Bag
    if (name === WORKSHOP_FOLD && S.tabsOpen.includes(name)) S.bagPicked = null
    if (S.tabsOpen.includes(name)) await openOnly($, tabFoldsOf(name), name)
    return panesChanged()
  }
  // The dojo's partners in the Gyms tab picked so, one picked, their register, or the trainee
  if (isDojoPress(key)) return pressDojoTab($, key)
  if (key.startsWith('gym-') || key.startsWith('league-')) return pressGym($, key)
  if (key.startsWith('gyms-region-')) return viewGyms(key.slice('gyms-region-'.length))
  if (key.startsWith('johto-')) return pressJohto($, key)
  if (key === 'johtobar-close') return closeJohtoBar($)
  if (key.startsWith('rematch-') || key.startsWith('tower-')) return pressChallenge($, key)
  if (key.startsWith('dex-') || key.startsWith('journal-') || key.startsWith('diary-')) return pressPages($, key)
  if (key.startsWith('welcome-') || key.startsWith('starter-pick-') || key === 'starter-secret') return pressWelcome($, key)
  // Waking the foe toasts it; only a flute that wakes nothing says so
  if (key === 'play-flute') {
    const reply = await pokemonCommand($, { args: 'use poké flute' })
    if (!S.wild || S.wild.asleep) replyToast($, reply.text)
    return
  }
  if (key.startsWith('trade-copy-')) {
    replyToast($, (await copySent($, key.slice('trade-copy-'.length))).text)
    return
  }
  if (key.startsWith('settings-fold-')) {
    // A search holds every section open, so a fold would only be seen once it's cleared
    if (S.settingsFilter !== '') return
    await refold($, key.slice('settings-fold-'.length), (folded) => !folded)
    panesChanged()
    $.ui.invalidate('ui.render')
    return
  }
  // Oak's button: Settings opened on its Buttons section
  // open-settings:<section> opens Settings with that section unfolded, as news and words leading
  // to it ask, arrange-buttons its Buttons; open-dex:legends the Pokédex with its legends
  if (key === 'arrange-buttons' || key.startsWith('open-settings:')) {
    await refold($, key === 'arrange-buttons' ? 'Buttons' : key.slice('open-settings:'.length), () => false)
    panesChanged()
    await openSettingsPane($, true)
    return
  }
  if (key === 'open-dex:legends') {
    S.dexLegendsOpen = true
    await $.store.set(DEX_LEGENDS_OPEN_KEY, true)
    await openOnly($, dexFolds(), 'legends')
    panesChanged()
    await openDexPane($, true)
    return
  }
  if (key === 'focus-start' || key === 'focus-stop') {
    replyToast($, (await pokemonCommand($, { args: key === 'focus-stop' ? 'focus off' : 'focus ' + (S.focusMinutes || FOCUS_FIRST) })).text)
    $.ui.invalidate('ui.render')
    return
  }
  if (key === 'radio-tune') {
    replyToast($, (await tuneIn($)).text)
    return
  }
  // A photo on Professor Oak's corkboard clicked: its mon's entry in the Pokédex, opened in front;
  // the rest of his Lab's scene only shows its words
  if (key.startsWith(LAB_PHOTO)) {
    const kind = dexKey(key.slice(LAB_PHOTO.length).split(':')[1])
    await showInDex($, kind)
    pickDexEntry($, kind)
    return openDexPane($, true)
  }
  if (key.startsWith(LAB_SPOT)) return
  if (isIncubatorPress(key)) return S.cozy ? replyToast($, cozyAside("Professor Oak's Lab and his tips").text) : pressIncubatorTab($, key)
  // A chamber's door at the Ruins of Alph clicked, or its button, the inner chamber's too: its wall
  // shown under the scene, or hidden again
  if (key.startsWith('ruins-door:')) {
    const mon = key.slice('ruins-door:'.length)
    if (!wordOf(mon) && mon !== INNER_CHAMBER) return
    S.ruinsWall = S.ruinsWall === mon ? null : mon
    return tabChangedAlone(ELM_PANE_ID)
  }
  // The Unown Report under the Ruins folded open or shut, and a letter clicked in it; each fold of
  // the Ruins opening shuts the others
  if (key === 'ruins-report-fold') {
    await flipFold($, ruinsFolds(), 'ruinsReportOpen')
    return tabChangedAlone(ELM_PANE_ID)
  }
  // The register of the kinds that dig folded open or shut
  if (key === 'ruins-diggers-fold') {
    await flipFold($, ruinsFolds(), 'ruinsDiggersOpen')
    return tabChangedAlone(ELM_PANE_ID)
  }
  // The register sorted as picked
  if (REGISTER_SORTS.some((by) => key === 'ruins-diggers-sort:' + by)) {
    S.ruinsDiggersSort = key.slice('ruins-diggers-sort:'.length)
    return tabChangedAlone(ELM_PANE_ID)
  }
  // The readers at the Ruins picked so, one picked, or their register folded or sorted
  if (isReaderPress(key)) return pressReaderTab($, key)
  // The couriers in your room picked so, one picked, their register folded or sorted, or one sent scouting
  if (isCourierPress(key)) return pressCourierTab($, key)
  // The gallery of the ornaments dug up folded open or shut
  if (key === 'ruins-ornaments-fold') {
    await flipFold($, ruinsFolds(), 'ruinsOrnamentsOpen')
    return tabChangedAlone(ELM_PANE_ID)
  }
  // The mosaic on the dig's ancient floor folded open or shut
  if (key === 'ruins-mosaic-fold') {
    await flipFold($, ruinsFolds(), 'ruinsMosaicOpen')
    return tabChangedAlone(ELM_PANE_ID)
  }
  // The researchers' notebook's older page of entries, or the newer
  if (key === NOTEBOOK_OLDER || key === NOTEBOOK_NEWER) {
    S.ruinsNotebookPage = Math.min(lastNotebookPage(S.alphNotebook), Math.max(0, S.ruinsNotebookPage + (key === NOTEBOOK_OLDER ? 1 : -1)))
    return tabChangedAlone(ELM_PANE_ID)
  }
  // The dictionary of the words the letters spelled folded open or shut
  if (key === DICTIONARY_FOLD) {
    await flipFold($, ruinsFolds(), 'ruinsDictionaryOpen')
    return tabChangedAlone(ELM_PANE_ID)
  }
  if (key.startsWith('ruins-unown-pick-')) return replyToast($, (await pickLetter($, key.slice('ruins-unown-pick-'.length))).text)
  // A helper for the dig at the Ruins of Alph picked, or none
  if (key.startsWith('ruins-dig:')) return pickHelper($, key.slice('ruins-dig:'.length) || null)
  if (DIG_MODES.some((mode) => key === 'ruins-mode:' + mode)) return setMode($, key.slice('ruins-mode:'.length))
  if (key.startsWith('elm-')) {
    // Answered on his call, which then ends; his tab's own buttons leave a call ringing be
    if (S.call?.who === 'elm' && (key.endsWith('-take') || key.endsWith('-pass'))) await pressPhone($, 'call-hangup')
    await pressElm($, key)
    // A tile slid draws his tab alone, as pressElm does
    if (!key.startsWith('elm-tile-pick-')) $.ui.invalidate('ui.render')
    return
  }
  if (key === 'memory-back') {
    await goBack($)
    return
  }
  if (key === 'photo') {
    replyToast($, (await photoCommand($)).text)
    return
  }
  if (key === 'phone' || key === 'phone-close' || key.startsWith('call-')) {
    await pressPhone($, key)
    $.ui.invalidate('ui.render')
    return
  }
  if (key === 'today-fold') {
    // Folded or unfolded from what it shows, as any session last left it, by hand for good
    S.todayOpen = !todayUnfolded(todayOpenOf(await $.store.get(TODAY_OPEN_KEY)))
    await $.store.set(TODAY_OPEN_KEY, S.todayOpen)
    $.ui.invalidate('ui.render')
    return
  }
  // Oak's word of the quests: the Today strip unfolded for good, on the mon's tab in front
  if (key === 'today-open') {
    S.todayOpen = true
    await $.store.set(TODAY_OPEN_KEY, true)
    await openPane($, true)
    $.ui.invalidate('ui.render')
    return
  }
  if (key === 'fold-buttons') {
    S.paneButtonsOpen = !S.paneButtonsOpen
    await $.store.set(PANE_BUTTONS_KEY, S.paneButtonsOpen)
    $.ui.invalidate('ui.render')
    return
  }
  if (await openTab($, key)) return
  // A press from a button drawn before the mon moved does nothing
  if ((key === 'to-band' && S.paneOn) || ((key === 'to-pane' || key === 'to-pane-oak') && !S.paneOn)) {
    replyToast($, (await paneCommand($)).text)
    return
  }
  // A setting's button runs its option as typed, and says what it did
  // A setting's choice already on, pressed again, changes nothing
  if (key.startsWith('setting-now:')) return
  if (key.startsWith('place:')) {
    const [name, place] = key.slice('place:'.length).split(' ')
    const full = place === 'top' && topRowFull() && !placedButtons().top.includes(name)
    if (buttonPlacesOf({ [name]: place })[name] === place && place !== placeOf(name) && !full) await setPlace($, name, place)
    panesChanged()
    $.ui.invalidate('ui.render')
    return
  }
  // The Lab's Send, for the mon Professor Oak asked for
  if (key === 'specimen-send') return replyToast($, S.cozy ? cozyAside("Professor Oak's Lab and his tips").text : (await sendAsked($)).text)
  // Your room set up as you like it
  if (key === 'room-setup-fold' || key.startsWith('room-set:') || key.startsWith('room-thing') || key.startsWith('room-go:') || key === 'room-photo') return pressRoom($, key)
  // Two buttons trading places in the order, as ▲ and ▼ ask, ▼ putting the button after the other
  if (key.startsWith('order:')) {
    const [name, other, way] = key.slice('order:'.length).split(' ')
    const top = placedButtons().top
    const cornered = [name, other].filter((k) => placeOf(k) === 'top' && !top.includes(k))
    if (name !== other && BUTTON_PLACES.some(([k]) => k === name) && BUTTON_PLACES.some(([k]) => k === other)) await swapButtons($, way === 'down' ? [other, name] : [name, other], cornered)
    panesChanged()
    $.ui.invalidate('ui.render')
    return
  }
  if (key.startsWith('setting-to:')) {
    const [name, side] = key.slice('setting-to:'.length).split(' ')
    if (settingNow(name) !== side) replyToast($, (await pokemonCommand($, { args: name })).text)
    // What it asks first, as Nuzlocke does, shows under its row
    tabsChanged([SETTINGS_PANE_ID])
    return
  }
  if (key === 'nuzlocke-no') {
    drop(SETTINGS_PANE_ID, 'nuzlocke')
    tabsChanged([SETTINGS_PANE_ID])
    return
  }
  if (key === 'setting:nuzlocke confirm' && !(await yesCounts($, SETTINGS_PANE_ID, 'nuzlocke'))) {
    tabsChanged([SETTINGS_PANE_ID])
    return
  }
  if (key.startsWith('setting:')) {
    replyToast($, (await pokemonCommand($, { args: key.slice('setting:'.length) })).text)
    panesChanged()
    $.ui.invalidate('ui.render')
    return
  }
  if (key === 'hatch-egg') {
    replyToast($, (await pokemonCommand($, { args: 'hatch' })).text)
    return
  }
  if (key === 'open-present') {
    replyToast($, (await pokemonCommand($, { args: 'open' })).text)
    return
  }
  if (key === 'evolve-stop') {
    replyToast($, (await pokemonCommand($, { args: 'stop' })).text)
    return
  }
  if (key.startsWith('evolve-into-')) {
    replyToast($, (await pokemonCommand($, { args: 'evolve ' + key.slice('evolve-into-'.length) })).text)
    return
  }
  const battle = { catch: () => throwBall($), attack: () => attackCommand('') }[key]
  let reply
  if (battle) {
    reply = battleWait() ?? battle()
    markActive()
  } else {
    const [verb, ...name] = key.split('-')
    if (verb !== 'feed' && verb !== 'pet') return
    reply = await pokemonCommand($, { args: verb + ' ' + name.join('-') })
  }
  if (reply?.text) replyToast($, reply.text)
  $.ui.invalidate('ui.render')
}

// The Trainer Card's buttons: its tab opened, the full card opened, saved, or taken as a
// picture, its frame's color, the photos' folder with the cards' in it, and a click on your
// trainer, which plays a gesture
async function pressCard($, key) {
  if (key === 'open-card') await openCardPane($, true)
  else if (key === 'card-trainer' || key.startsWith('card-partner-')) {
    if (key === 'card-trainer') nextCardGesture()
    else nextCardFlourish(key.slice('card-partner-'.length))
    await cardTapped($)
  } else if (key.startsWith('card-fav-')) {
    await pressPartnerPick($, key)
  } else if (key.startsWith('card-fold-')) {
    const name = key.slice('card-fold-'.length)
    await seeCardUnlocks($, name)
    await toggleOpen($, CARD_OPEN_KEY, name)
    if (S.cardOpen.includes(name)) {
      // Those it shuts seen as well, as folding them by hand would have
      for (const other of S.cardOpen) if (other !== name) await seeCardUnlocks($, other)
      await openOnly($, cardSectionFolds(), name)
    }
    panesChanged()
  }
  else if (key === 'card-full') replyToast($, (await openCard($)).text)
  else if (key === 'card-png') replyToast($, (await cardPngCommand($)).text)
  else if (key === 'card-folder') {
    const dir = await photosDir($)
    const reply = dir && !(await $.fs.exists(dir)) ? t('No photos yet: a 📷 or a saved card makes the folder.') : await openFolderReply($, dir, t('No home folder to keep pictures in.'))
    if (reply) replyToast($, reply)
  } else if (key.startsWith('card-theme-')) {
    replyToast($, (await cardThemeCommand($, key.slice('card-theme-'.length))).text)
    panesChanged()
    $.ui.invalidate('ui.render')
  }
}

// The Settings tab's Save section: a backup now, one brought back after its Restore and Yes, or
// Cancel taking the ask back, and the backups' folder opened
async function pressSave($, key) {
  if (key === 'backup-now') {
    drop(SETTINGS_PANE_ID, 'restore')
    await saveReply($, await backupCommand($))
  } else if (key.startsWith('backup-yes-')) {
    await restorePressed($, key.slice('backup-yes-'.length))
  } else if (key === 'backup-cancel') {
    drop(SETTINGS_PANE_ID, 'restore')
    tabsChanged([SETTINGS_PANE_ID])
  } else if (key.startsWith('backup-restore-')) {
    ask(SETTINGS_PANE_ID, 'restore', await $.clock.now(), key.slice('backup-restore-'.length))
    tabsChanged([SETTINGS_PANE_ID])
  } else if (key === 'backup-folder') {
    const reply = await openFolderReply($, await backupDir($), t('No home folder to keep backups in.'))
    if (reply) replyToast($, reply)
  }
}

// A backup's buttons name its slot and when it was made, as <slot>-<at>
function backupNamed(name) {
  const cut = name.lastIndexOf('-')
  return { slot: name.slice(0, cut), at: Number(name.slice(cut + 1)) }
}

// A Yes restores the backup its Restore asked of, named as its buttons name it, while the ask
// stands and the slot still holds that backup
async function restorePressed($, name) {
  if (!(await yesCounts($, SETTINGS_PANE_ID, 'restore', name))) {
    tabsChanged([SETTINGS_PANE_ID])
    return
  }
  const { slot, at } = backupNamed(name)
  const still = (await listBackups($, true, (name) => name === slot)).slots.some((b) => b.at === at)
  await saveReply($, still ? await restoreCommand($, slot) : { text: t('That backup was written over since. Pick one again.') })
}

async function saveReply($, reply) {
  S.saveHealth = null
  replyToast($, reply.text)
  panesChanged()
}

// The Settings tab's Drawing section: a measure started or stopped
async function pressDrawPerf($, key) {
  const now = await $.clock.now()
  if (key === 'drawperf-start') startDrawPerf(now)
  else stopDrawPerf(now)
  tabsChanged([SETTINGS_PANE_ID])
}

// The person of an errand under the scene or on the band: sent off till tomorrow by their ✕,
// errand-close-<key>, asked first with errand-ask-<key> while something of theirs waits and
// errand-ask-none taking that back, called back from the Bag by errand-back-<key>, or their
// pick or Take, errand-trade-no taking a trade's ask back, errand-try-off the Trader tried in debug
async function pressErrand($, key) {
  if (key === 'errand-try-off') {
    endTradeTry()
    $.ui.invalidate('ui.render')
  } else if (key.startsWith('errand-close-')) {
    // Their ✕ sends them off at once, or, where it asked first, its yes once it counts, a yes
    // too late saying so, the question then gone
    const person = key.slice('errand-close-'.length)
    const standing = S.asks[PANE_ID]
    if (standing?.kind !== 'close' || standing.of !== person) await sendOff($, person)
    else if (await yesCounts($, PANE_ID, 'close', person)) await sendOff($, person)
    else {
      panesChanged()
      $.ui.invalidate('ui.render')
    }
  } else if (key === 'errand-ask-none') {
    drop(PANE_ID, 'close')
    panesChanged()
    $.ui.invalidate('ui.render')
  } else if (key.startsWith('errand-ask-')) {
    ask(PANE_ID, 'close', await $.clock.now(), key.slice('errand-ask-'.length))
    panesChanged()
    $.ui.invalidate('ui.render')
  } else if (key.startsWith('errand-back-')) await callBack($, key.slice('errand-back-'.length))
  else if (key === 'errand-trade-no') {
    drop(PANE_ID, 'trade')
    panesChanged()
    $.ui.invalidate('ui.render')
  }
  // A trade's Yes, once it counts
  else if (key.startsWith('errand-pick-') && key.endsWith(' confirm') && !(await yesCounts($, PANE_ID, 'trade'))) {
    panesChanged()
    $.ui.invalidate('ui.render')
  }
  else if (key.startsWith('errand-pick-')) {
    const reply = await pickCommand($, key.slice('errand-pick-'.length))
    if (reply.told) flushToasts($)
    else replyToast($, reply.text)
  }
}

// The map: its tab opened, a place clicked on it, then the trip there, or back from one
async function pressTravel($, key) {
  if (key === 'open-map') await openMapPane($, true)
  else if (key.startsWith('travel-pick-')) {
    S.travelPick = { region: mapRegion(), index: Number(key.slice('travel-pick-'.length)) }
    panesChanged()
    $.ui.invalidate('ui.render')
  } else if (key.startsWith('travel-region-')) {
    S.mapRegion = key.slice('travel-region-'.length)
    S.travelPick = null
    panesChanged()
    $.ui.invalidate('ui.render')
  } else if (key === 'travel-back') replyToast($, (await travelCommand($, 'back')).text)
  else if (key === 'travel-go' || key === 'travel-stay') {
    // The place whose card the button is under, the day's trip's too when none was clicked
    const name = regionPlaces(mapRegion())[mapPick()]?.name ?? ''
    replyToast($, (await travelCommand($, (key === 'travel-stay' ? 'stay ' : '') + name)).text)
  }
}

// The Gyms tab's Johto banner and button opening the Johto tab, its asking whether to set off,
// and Elm's three
async function pressJohto($, key) {
  if (key === 'johto-go' || key === 'johto-intro') await openJohtoIntro($)
  else if (key === 'johto-not-yet') await $.ui.close({ id: JOHTO_PANE_ID })
  else if (key === 'johto-sure') replyToast($, (await depart($)).text)
  else if (key.startsWith('johto-starter-')) replyToast($, (await pickElmStarter($, key.slice('johto-starter-'.length))).text)
}

// Professor Oak's buttons, his news done with and the tab it's about opened, and a tab's
// first look's Got it
async function pressGuide($, key) {
  // His notes, in his Lab, unfolded
  if (key === 'oak-notes') {
    await unfoldOnly($, 'lab-notes')
    await openLabPane($, true)
  } else if (key.startsWith('oak-quiz:')) {
    replyToast($, (await answerQuiz($, key.slice('oak-quiz:'.length))).text)
    $.ui.invalidate('ui.render')
  } else if (key.startsWith('oak-typequiz:')) {
    replyToast($, (await answerTypeQuiz($, key.slice('oak-typequiz:'.length))).text)
    $.ui.invalidate('ui.render')
  } else if (key.startsWith('oak-lorequiz:')) {
    const [question, letter] = key.slice('oak-lorequiz:'.length).split(':')
    replyToast($, (await answerLoreQuiz($, letter ?? '', question)).text)
    $.ui.invalidate('ui.render')
  } else if (key.startsWith('oak-elm:')) {
    replyToast($, (await pickElmStarter($, key.slice('oak-elm:'.length))).text)
  } else if (key === 'oak-show' || key === 'oak-ok') {
    const tab = await oakDone($, key === 'oak-show')
    if (tab) await pressButton($, tab)
    // The buddy his offer made, in the Party tab where buddies are kept
    if (tab?.startsWith('party-buddy-') && isOpen('collection') && !S.cozy) await openPartyPane($, true)
    $.ui.invalidate('ui.render')
  } else if (key === 'oak-all') {
    await oakAllDone($)
    $.ui.invalidate('ui.render')
  } else if (key.startsWith('intro-ok-')) {
    await introSeen($, key.slice('intro-ok-'.length))
    panesChanged()
  }
}

// The garden's buttons, set aside in Cozy mode: a berry planted, the ripe ones picked, and its helpers
async function pressGarden($, key) {
  if (S.cozy) replyToast($, cozyAside('The garden and its berries').text)
  else if (!gardenOn()) replyToast($, shutReply('garden').text)
  else if (key.startsWith('garden-plant-')) replyToast($, (await plantBerry($, key.slice('garden-plant-'.length))).text)
  else if (key === 'garden-harvest') replyToast($, (await harvestGarden($)).text)
  else if (isGardenPress(key)) await pressGardenTab($, key)
}

// The challenges' buttons, a rematch with a trainer and the Battle Tower's, as their commands
async function pressChallenge($, key) {
  const asked = key.startsWith('rematch-') ? 'rematch ' + key.slice('rematch-'.length) : key === 'tower-leave' ? 'tower leave' : 'tower'
  replyToast($, (await pokemonCommand($, { args: asked })).text)
  // A rematch or a Tower battle begun brings the mon's tab to the front, as a gym's does
  if (S.wild?.trainer && S.paneShown) await openPane($, true)
}

// The gyms' buttons: a mon shown or switched in, a Potion between battles, the team readied for
// the Plateau through /pokemon party, and a challenge
async function pressGym($, key) {
  if (key === 'gym-back-no') S.backOffer = null
  else if (key === 'gym-back') replyToast($, await bringBack((args) => pokemonCommand($, { args })))
  else if (key.startsWith('gym-show-') || key.startsWith('gym-switch-')) replyToast($, (await pokemonCommand($, { args: key.slice(key.indexOf('-', 4) + 1) })).text)
  else if (key.startsWith('gym-party-pick-')) replyToast($, (await pokemonCommand($, { args: key.slice('gym-party-pick-'.length) })).text)
  else if (key.startsWith('gym-heal-') && itemNamed(key.slice('gym-heal-'.length))) replyToast($, (await pokemonCommand($, { args: 'use ' + itemNamed(key.slice('gym-heal-'.length)) })).text)
  else if (key.startsWith('league-swap-') && key.includes('-to-')) {
    const [from, to] = key.slice('league-swap-'.length).split('-to-')
    await pokemonCommand($, { args: 'party remove ' + from })
    replyToast($, (await pokemonCommand($, { args: 'party add ' + to })).text)
  } else if (key.startsWith('league-add-')) replyToast($, (await pokemonCommand($, { args: 'party add ' + key.slice('league-add-'.length) })).text)
  else if (key === 'gym-challenge') {
    replyToast($, (await pokemonCommand($, { args: 'gym ' + gymRegion() })).text)
    // A battle begun from the Gyms tab brings the mon's tab to the front, to be watched there
    if (S.wild?.trainer && S.paneShown) await openPane($, true)
  }
}

// The Pokédex's and the journal's pages: the Pokédex's types folded, its page turned or a
// mon's entry shown, and the journal's filter and its pages, newer or older
async function pressPages($, key) {
  if (key === 'dex-types-fold') {
    S.dexTypesOpen = (await $.store.get(DEX_TYPES_OPEN_KEY)) !== true
    await $.store.set(DEX_TYPES_OPEN_KEY, S.dexTypesOpen)
    if (S.dexTypesOpen) await openOnly($, dexFolds(), 'types')
    panesChanged()
  } else if (key === 'dex-legends-fold') {
    S.dexLegendsOpen = (await $.store.get(DEX_LEGENDS_OPEN_KEY)) !== true
    await $.store.set(DEX_LEGENDS_OPEN_KEY, S.dexLegendsOpen)
    if (S.dexLegendsOpen) await openOnly($, dexFolds(), 'legends')
    panesChanged()
  } else if (key === 'dex-legend-fold') {
    S.mapLegendOpen = (await $.store.get(MAP_LEGEND_OPEN_KEY)) !== true
    await $.store.set(MAP_LEGEND_OPEN_KEY, S.mapLegendOpen)
    // Among the Pokédex's folds only with the map there, else in a Map tab of its own, whose fold
    // shuts none of the Pokédex's
    if (S.mapLegendOpen) await openOnly($, dexFolds(), 'marks')
    panesChanged()
  } else if (key.startsWith('dex-unown-pick-')) {
    replyToast($, (await pickLetter($, key.slice('dex-unown-pick-'.length))).text)
  } else if (key.startsWith('dex-pick-')) pickDexEntry($, key.slice('dex-pick-'.length))
  else if (key.startsWith(DEX_PLAIN) || key.startsWith(DEX_SHINY)) {
    // The kind the row was drawn for, though another was opened since
    const kind = key.slice(key.indexOf(':') + 1)
    const others = S.dexPlain.filter((one) => one !== kind)
    S.dexPlain = key.startsWith(DEX_PLAIN) ? [...others, kind] : others
  } else if (key === 'dex-move' && S.dexPicked) {
    playDexMove(S.dexPicked)
  } else if (key.startsWith('dex-show-')) {
    replyToast($, (await pokemonCommand($, { args: key.slice('dex-show-'.length) })).text)
    panesChanged()
  } else if (key.startsWith('dex-filter-') && DEX_SHOWS.includes(key.slice('dex-filter-'.length))) {
    S.dexShow = key.slice('dex-filter-'.length)
    S.dexFirst = null
    S.dexPicked = null
    await $.store.set(DEX_SHOW_KEY, S.dexShow)
    panesChanged()
  } else if (key.startsWith('dex-region-') && DEX_REGIONS.includes(key.slice('dex-region-'.length))) {
    S.dexRegion = key.slice('dex-region-'.length)
    S.dexFirst = null
    S.dexPicked = null
    await $.store.set(DEX_REGION_KEY, S.dexRegion)
    panesChanged()
  } else if (key.startsWith('dex-order-') && DEX_ORDERS.includes(key.slice('dex-order-'.length))) {
    S.dexOrder = key.slice('dex-order-'.length)
    S.dexFirst = null
    S.dexPicked = null
    await $.store.set(DEX_ORDER_KEY, S.dexOrder)
    panesChanged()
  } else if (key === 'dex-prev' || key === 'dex-next') {
    const pages = S.dexFirsts.length
    const at = Math.max(0, S.dexFirsts.indexOf(S.dexFirst)) + (key === 'dex-next' ? 1 : -1)
    S.dexFirst = S.dexFirsts[(at + pages) % pages] ?? null
    S.dexPicked = null
  } else if (key.startsWith('journal-filter-') && Object.hasOwn(JOURNAL_FILTERS, key.slice('journal-filter-'.length))) {
    S.journalFilter = key.slice('journal-filter-'.length)
    S.journalPage = 0
  } else if (key === 'journal-prev' || key === 'journal-next') S.journalPage = Math.max(0, S.journalPage + (key === 'journal-next' ? 1 : -1))
  else if (key === 'diary-prev' || key === 'diary-next') S.diaryPage = Math.max(0, S.diaryPage + (key === 'diary-next' ? 1 : -1))
  else if (key === 'diary-all' || key === 'diary-kept') {
    S.diaryKept = key === 'diary-kept'
    S.diaryPage = 0
  } else if (key.startsWith('diary-star:')) {
    const full = await starPage($, key.slice('diary-star:'.length))
    if (full) replyToast($, full)
  } else return
  $.ui.invalidate('ui.render')
}

// A kind's entry opened in the Pokédex, its words read, and its research shown under it, Professor
// Oak telling of it the first time
// A kind opened from elsewhere shown though the Pokédex's filter or region hid it: every kind
// shown, as a kind studied is caught, and its own region, as saved
async function showInDex($, key) {
  if (!['all', 'caught'].includes(S.dexShow)) {
    S.dexShow = 'all'
    await $.store.set(DEX_SHOW_KEY, S.dexShow)
  }
  if (!REGION_DEX[S.dexRegion].includes(key)) {
    S.dexRegion = REGION_DEX.kanto.includes(key) ? 'kanto' : 'johto'
    await $.store.set(DEX_REGION_KEY, S.dexRegion)
  }
}

function pickDexEntry($, key) {
  S.dexPicked = key
  readFlavor($, key).catch((err) => logOnce($, err))
  if (researchOn()) oakExplains($, 'research').catch((err) => logOnce($, err))
}

// The welcome's buttons: on from the step its Next names, or back from the one its Back names,
// unless that step is behind it, as a
// second press finds it, the way to play, a mon picked from the list or its page turned, and
// the starter chosen
const NEXT = 'welcome-next-'
const BACK = 'welcome-back-'
async function pressWelcome($, key) {
  if (key.startsWith(NEXT)) {
    const step = key.slice(NEXT.length)
    if (step !== S.welcomeStep) return
    if (step === 'look') await lookInTurn(() => saveLook($))
    if (step === S.welcomeStep) nextWelcomeStep($)
    return
  }
  if (key.startsWith(BACK)) {
    if (key.slice(BACK.length) === S.welcomeStep) prevWelcomeStep($)
    return
  }
  if (key.startsWith('welcome-mode-')) return chooseWelcomeMode($, key.slice('welcome-mode-'.length))
  if (key === 'welcome-open-all' || key === 'welcome-open-steps') return chooseWelcomeOpen($, key === 'welcome-open-all')
  if (key.startsWith('welcome-any-pick-')) return pickWelcomeMon($, key.slice('welcome-any-pick-'.length))
  if (key === 'welcome-any-prev' || key === 'welcome-any-next') return turnWelcomePage($, key === 'welcome-any-next' ? 1 : -1)
  if (key.startsWith('starter-pick-')) replyToast($, (await chooseStarter($, key.slice('starter-pick-'.length))).text)
  if (key === 'starter-secret') tapForSecret($)
}

// A press in the bag pane: bag-kurt-<color> or bag-kurt-auto picks the color of Kurt's next ball,
// bag-filter-<kind> shows that kind or all, bag-<kind>-pick-<item> shows its card, shutting Kurt's
// workshop, and bag-use-<item>-<mon> uses it on the mon named, or bag-use-<item> on the
// mon on show, as /pokemon use does. A stone or the Link Cable evolves only the mon on show,
// so its mon goes on show first.
async function pressBag($, key) {
  if (key.startsWith('bag-kurt-')) await pickKurtColor($, colorOfKurtKey(key))
  else if (key.startsWith('bag-filter-')) S.bagFilter = key.slice('bag-filter-'.length)
  else if (key.includes('-pick-')) {
    S.bagPicked = itemNamed(key.slice(key.indexOf('-pick-') + '-pick-'.length)) ?? S.bagPicked
    if (S.tabsOpen.includes(WORKSHOP_FOLD)) await foldUp($, TABS_OPEN_KEY, WORKSHOP_FOLD)
  } else if (key.startsWith('bag-use-')) {
    const [slug, ...mon] = key.slice('bag-use-'.length).split('-')
    const item = itemNamed(slug)
    if (item) replyToast($, (await useFromBag($, item, mon.join('-'))).text)
  }
  panesChanged()
  $.ui.invalidate('ui.render')
}

// A mon of the box evolved from its card: put on show, and its evolution started there as its
// ✨ button would, the mon's tab brought to the front so it's watched as it plays
async function evolveFromBox($, name) {
  const into = evolvesNowInto(name, bagOf(await $.store.get(BAG_KEY)))
  if (!into) return null
  if (name !== S.mon) {
    const shown = await pokemonCommand($, { args: name })
    if (S.mon !== name) return shown
  }
  const reply = S.evolving ? null : await pokemonCommand($, { args: 'evolve ' + into })
  if (S.paneShown) await openPane($, true)
  return reply
}

async function useFromBag($, item, name) {
  if (name && name !== S.mon && EVOLUTION_ITEMS.includes(item)) {
    const turnedDown = await stoneTurnedDown($, item, name)
    if (turnedDown) return turnedDown
    const shown = await pokemonCommand($, { args: name })
    if (S.mon !== name) return shown
  }
  return pokemonCommand($, { args: 'use ' + item + (name ? ' ' + name : '') })
}

// What would turn an evolution item down for the mon named, before it goes on show: it or the
// other item its evolution spends missing from the bag, an Everstone held, the mon down, or the
// mon on show busy
async function stoneTurnedDown($, item, name) {
  const bag = bagOf(await $.store.get(BAG_KEY))
  const entry = evolutionsOf(name).find((e) => itemsFor(e).includes(item))
  const needs = entry && !tradeHeld(name, entry) ? itemsFor(entry) : [item]
  const missing = [item, ...needs].find((needed) => !bag[needed])
  if (missing) return { text: t(bySurface('You have no {item}.', 'You have no {item}. /pokemon bag lists your items.'), { item: itemName(missing) }) }
  if (S.stats[name]?.everstone) return { text: t("{name} holds an Everstone, so it won't evolve.", { name: nameOf(name) }) }
  if (isFainted(name) || isHealing(name)) return { text: t('{name} has to be back on its feet first.', { name: nameOf(name) }) }
  if (S.attack || S.evolving) return { text: t('{name} is busy right now. Try again in a moment.', { name: nameOf(S.mon) }) }
  return null
}

// A press in the box pane: box-pick-<mon> shows its card, box-prev and box-next turn the
// page, box-show-<mon> puts it on show, box-buddy-<mon> makes it a buddy, box-unbuddy-<mon> puts it away,
// box-trade-<mon> asks to trade it away, box-tradeyes-<mon> doing it, and box-back-<mon>
// brings a released mon back
// The Friends tab's copy buttons, what each says once it's copied, and what it copies
const COPIED = {
  'friend-copy': 'Your friend code is on your clipboard.',
  'gift-copy-line': 'The line to send is on your clipboard.',
  'gift-copy-code': 'The code to send is on your clipboard.',
  'gift-thanks': 'The thank-you to send is on your clipboard.',
  'friend-cheer': 'The cheer to send is on your clipboard.',
}
const copyKey = (key) => (key.startsWith('friend-cheer-') ? 'friend-cheer' : key)
async function copyOf($, key) {
  if (key === 'friend-copy') return ownCode($)
  if (key === 'gift-thanks') return thanksLine($)
  if (key.startsWith('friend-cheer-')) return cheerLine($, friendsOf(await $.store.get(FRIENDS_KEY)).find((f) => friendKey(f) === key.slice('friend-cheer-'.length)))
  return key === 'gift-copy-line' ? giftLine($) : giftCodeToSend($)
}

// A press in the Friends tab: a code or the line to send copied, today's box made, or a friend
// taken off, the rest run as the /pokemon command they stand for
async function pressFriends($, key) {
  let text = null
  if (COPIED[copyKey(key)]) {
    const what = await copyOf($, key)
    const copied = what ? await $.ui.copy({ text: what }).catch(() => ({ isCopied: false })) : { isCopied: false }
    text = !what ? t('Nothing to copy yet.') : copied.isCopied ? t(COPIED[copyKey(key)]) : what
  } else if (key === 'gift-make') text = (await pokemonCommand($, { args: 'gift' })).text
  else if (key.startsWith('friend-remove-')) ask(FRIENDS_PANE_ID, 'remove', await $.clock.now(), key.slice('friend-remove-'.length))
  else if (key === 'friend-removeno') drop(FRIENDS_PANE_ID)
  else if (key.startsWith('friend-removeyes-') && (await yesCounts($, FRIENDS_PANE_ID, 'remove', key.slice('friend-removeyes-'.length)))) {
    text = await removeFriendKeyed($, key.slice('friend-removeyes-'.length))
  }
  if (text) replyToast($, text)
  panesChanged()
  $.ui.invalidate('ui.render')
}

// The fields' commands, by the field's key, for what's typed in it; a friend's line may come
// with its command's start, as it was sent, and the Friends tab's one field adds a friend's code
// and opens anything else a friend sent
const FIELD_COMMANDS = {
  tradeCode: (text) => 'trade import ' + text.replace(/^\/?pokemon\s+trade\s+import\s+/i, ''),
  friendLine: (text) => {
    const code = text.replace(/^\/?pokemon\s+(friend|redeem)\s+/i, '')
    return (isFriendCode(code) ? 'friend ' : 'redeem ') + code
  },
  giftNote: (text) => 'gift ' + text,
  unownRead: (text) => 'unown read ' + text,
  cardName: (text) => 'name ' + text,
}
// A Box card's nickname field, answered for the mon of the card, which no command names
const BOX_NICKNAME = 'boxNickname'
export const isField = (key) => Object.hasOwn(FIELD_COMMANDS, key) || key === BOX_NICKNAME

// What's typed in a field, run as its command, the reply toasted
export async function sendField($, key, text) {
  if (text.trim() === '') return
  // A nickname for the mon picked, as long as it's still in the box
  if (key === BOX_NICKNAME && !inBox(S.boxPicked)) return
  const reply = key === BOX_NICKNAME ? await nicknameMon($, S.boxPicked, text.trim()) : await pokemonCommand($, { args: FIELD_COMMANDS[key](text.trim()) })
  replyToast($, reply.text)
}

// A press in the Party tab, most of them run as the /pokemon command they stand for
async function pressParty($, key) {
  const after = (prefix) => key.slice(prefix.length)
  let args = null
  if (key === 'party-center') args = 'center'
  else if (key === 'party-mode-auto' || key === 'party-mode-picked') args = 'party ' + after('party-mode-')
  else if (key.startsWith('party-use-')) {
    const [item, ...mon] = after('party-use-').split('-')
    args = 'use ' + item.replace(/_/g, ' ') + ' ' + mon.join('-')
  } else if (key.startsWith('party-show-')) args = after('party-show-')
  else if (key.startsWith('party-revive-')) args = 'revive ' + after('party-revive-')
  else if (key.startsWith('party-unbuddy-')) args = 'buddy off ' + after('party-unbuddy-')
  else if (key.startsWith('party-buddy-')) args = 'buddy ' + after('party-buddy-')
  else if (key.startsWith('party-moves-')) S.partyMovesOf = S.partyMovesOf === after('party-moves-') ? null : after('party-moves-')
  else if (key.startsWith('party-tm-')) {
    const [i, ...mon] = after('party-tm-').split('-')
    if (TM_ITEMS[i]) args = 'use ' + TM_ITEMS[i] + ' ' + mon.join('-')
  } else if (key.startsWith('party-assign-')) S.partyAssigning = S.partyAssigning === after('party-assign-') ? null : after('party-assign-')
  else if (key.startsWith('party-agent-') && S.partyAssigning) {
    const type = after('party-agent-')
    const mon = S.partyAssigning
    S.partyAssigning = null
    if (type) args = 'party assign ' + type + ' ' + mon
    else for (const held of typesOf(mon)) replyToast($, (await pokemonCommand($, { args: 'party unassign ' + held })).text)
  } else {
    const [verb, ...mon] = after('party-').split('-')
    if (['up', 'down', 'add', 'remove'].includes(verb)) args = 'party ' + verb + ' ' + mon.join('-')
  }
  if (args !== null) replyToast($, (await pokemonCommand($, { args })).text)
  panesChanged()
  $.ui.invalidate('ui.render')
}

async function pressBox($, key) {
  const [, verb, ...rest] = key.split('-')
  const name = rest.join('-')
  let reply = null
  if (verb === 'order') S.boxOrder = name
  else if (verb === 'filter') S.boxFilter = name
  else if (verb === 'type') S.boxType = name === 'all' ? null : name
  if (verb === 'order' || verb === 'filter' || verb === 'type') S.boxPage = 0
  // Another mon picked, an ask for the last one is gone
  if (verb === 'pick' && S.boxPicked !== name) drop(BOX_PANE_ID)
  if (verb === 'pick') S.boxPicked = name
  else if (verb === 'prev' || verb === 'next') S.boxPage = Math.max(0, S.boxPage + (verb === 'next' ? 1 : -1))
  else if (verb === 'show') reply = await pokemonCommand($, { args: name })
  else if (verb === 'evolve') reply = await evolveFromBox($, name)
  // Each says what it makes the mon, so a second press drawn before the first redrew does nothing
  else if (verb === 'buddy' && !buddyNamed(name)) reply = await pokemonCommand($, { args: 'buddy ' + name })
  else if (verb === 'unbuddy' && buddyNamed(name)) reply = await pokemonCommand($, { args: 'buddy off ' + name })
  else if (verb === 'party' && !inParty(name)) reply = await pokemonCommand($, { args: 'party add ' + name })
  else if (verb === 'unparty' && inParty(name)) reply = await pokemonCommand($, { args: 'party remove ' + name })
  else if (verb === 'trade' || verb === 'release') ask(BOX_PANE_ID, verb, await $.clock.now(), name)
  else if (verb === 'tradeno' || verb === 'releaseno') drop(BOX_PANE_ID)
  else if (verb === 'releaseyes' && (await yesCounts($, BOX_PANE_ID, 'release', name))) {
    reply = await pokemonCommand($, { args: 'release ' + name })
  }
  else if (verb === 'tradeyes' && (await yesCounts($, BOX_PANE_ID, 'trade', name))) {
    reply = await pokemonCommand($, { args: 'trade ' + name + ' confirm' })
  } else if (verb === 'back') reply = await pokemonCommand($, { args: 'release undo ' + name })
  else if (verb === 'partner') reply = await favoriteCommand($, name)
  if (['trade', 'tradeno', 'tradeyes', 'release', 'releaseno', 'releaseyes', 'party', 'unparty', 'partner'].includes(verb)) panesChanged()
  if (reply?.text) replyToast($, reply.text)
  $.ui.invalidate('ui.render')
}
