// The panes beside the mon's on the desktop: their titles, opening them, the tabs
// that open behind the mon's, the pane's width, the trees the tabs keep between redraws and
// when they draw again, and the picture grid they share.

import { hasKey } from '../keyitems.js'
import { legendRows } from './legends.js'
import { hpOf } from '../hp.js'
import { partyList } from '../team.js'
import { BUBBLE_SPAN } from '../art.js'
import { buddyNamed, endBuddyVisits } from '../buddy.js'
import { boxOf, CARD_WATCH_KEYS, hearts } from '../card.js'
import { DESKTOP_CELL_PX, DESKTOP_LINE_PX, TICK_MS } from '../constants.js'
import { dailyLine, monOfDay } from '../daily.js'
import { DEX, dexKey, dexNumber, isCaught } from '../dex.js'
import { MON_TYPES } from '../types.js'
import { flavorFrom, noteFrom } from '../dexinfo.js'
import { activeEvent } from '../events.js'
import { SPRITES } from '../frames.js'
import { meterColumns } from '../meters.js'
import { displayName } from '../names.js'
import { studiedDay, studiedOf } from '../labwork.js'
import { stillSvg } from '../paint.js'
import { dexPage, drawnLength, PAGE_BUDGET, REPORT_CHARS, RESEARCH_ORDERS, RESEARCH_SHOWS } from '../pokedex.js'
import { lettersCaught } from '../unown.js'
import { canEvolveNow, nameOf } from '../records.js'
import { forgeShare } from '../forgework.js'
import { S } from '../state.js'
import { heldApricorns, WORKSHOP_FOLD } from '../apricorns.js'
import { mapLegendSvg } from '../map-art.js'
import { mapRegion, regionMap } from './mapview.js'
import { goldSilver } from '../johto.js'
import { OPTIONS, settingsText } from '../texts.js'
import { buttonOrderOf, buttonPlacesOf } from '../buttonplaces.js'
import { yearView } from '../yearly.js'
import { clientKey, clientsDown } from '../clients.js'
import { fetchWithin } from './fetching.js'
import { saveHealth } from './checkup.js'
import { typeMedals } from '../card.js'
import { goldCount, herbariumOf } from '../herbarium.js'
import { drawTimed } from './drawperf.js'
import { t } from '../i18n.js'
import { seeOptions, tabOption } from './newoptions.js'
import { BOX_OPENED, DEX_OPENED, markStep } from './tips.js'
import { researchedKeys, researchFacts, researchFrom, researchGoals, researchMark, researchOf, researchOn, researchOrder, REVEALS } from '../research.js'
import { placeLine } from '../ahead.js'
import { DIARY_TITLE } from '../diary.js'
import { BAG_PANE_ID, BOX_PANE_ID, CARD_PANE_ID, DEX_PANE_ID, DIARY_PANE_ID, ELM_PANE_ID, FRIENDS_PANE_ID, GARDEN_PANE_ID, GYMS_PANE_ID, JOHTO_PANE_ID, JOURNAL_PANE_ID, LAB_PANE_ID, LOOK_PANE_ID, MAP_PANE_ID, NEWS_PANE_ID, PANE_ID, PARTY_PANE_ID, RANCH_BAND_ID, RANCH_PANE_ID, ROOM_PANE_ID, RUMOURS_PANE_ID, SETTINGS_PANE_ID, YEAR_PANE_ID } from './paneids.js'
import { ALPH_DIG_KEY, ALPH_NOTEBOOK_KEY, ALPH_ORNAMENTS_KEY, ALPH_PUZZLE_KEY, ALPH_RIDDLE_KEY, ALPH_WORDS_KEY, APRICORNS_KEY, BAG_KEY, BERRY_JUICE_KEY, BONDS_KEY, ICE_CREAM_KEY, BUDDIES_KEY, BUDDY_BONDS_KEY, BUTTON_ORDER_KEY, BUTTON_PLACES_KEY, CENTER_WORK_KEY, DOJO_WORK_KEY, FORGE_WORK_KEY, COURIER_WORK_KEY, DAY_KEY, DEX_FLAVOR_KEY, DEX_KEY, DIARY_KEY, DEX_NOTE_KEY, DEX_RATED_KEY, EVOLVED_KEY, FAVORITE_KEY, FRIENDS_KEY, GARDEN_WORK_KEY, GIFT_CODE_KEY, GYMS_KEY, HELD_BOXES_KEY, INCUBATOR_KEY, INCUBATOR_WORK_KEY, JOHTO_GYMS_KEY, JOHTO_KEY, JOHTO_LEAGUE_KEY, JOHTO_ROUTE_KEY, JOHTO_TOUR_KEY, JOURNAL_KEY, KADABRA_BINDER_KEY, LAST_YEAR_KEY, LEAGUE_KEY, LEGEND_TRAIL_KEY, LORE_QUIZ_SHELF_KEY, MOM_SANDWICH_KEY, OAK_NOTES_KEY, OAK_QUIZ_KEY, PANE_KEY, PANE_WIDTH_KEY, PARTY_AGENTS_KEY, PARTY_PICKS_KEY, PORYGON_TV_KEY, QUESTS_KEY, QUIZ_SHELF_KEY, RANCH_PALS_KEY, REDEEMED_KEY, RED_KEY, REGION_KEY, RELEASED_KEY, REMATCHES_KEY, RESEARCH_KEY, ROOM_CURTAINS_KEY, ROOM_QUIET_KEY, ROOM_SETUP_KEY, ROOM_SETUP_OPEN_KEY, ROOM_SNACK_KEY, ROOM_TAPPED_KEY, RUMOURS_KEY, ROUTE_KEY, RUINS_WORK_KEY, SKETCHES_KEY, SPECIMENS_KEY, SPECIMEN_KEY, STATS_KEY, STORY_KEY, STREAK_KEY, TOOL_TOTALS_KEY, TOUR_KEY, TOWER_KEY, TRADES_OUT_KEY, TRAINER_KEY, TRAINER_LEVEL_KEY, TRAINER_LOOK_KEY, TRIP_KEY, TROPHIES_KEY, TURNS_TOTAL_KEY, TYPE_QUIZ_SHELF_KEY, UNOWN_KEY, WORK_DAYS_KEY, YEAR_KEY, YEAR_SHOWN_KEY } from '../storekeys.js'

// The pane is wide enough for the mon, its meters, and the bubble on its left, unless
// /pokemon width set its columns. A width the person drags the dock to wins over both.
const fitPaneColumns = () => SPRITES[S.mon].width + meterColumns() + 1 + BUBBLE_SPAN
const paneWidthText = () => (S.paneWidth === null ? t('{n} columns (auto)', { n: fitPaneColumns() }) : t('{n} columns', { n: S.paneWidth }))

// The mon's tab wears the icon of the event on, widened as the other tabs are
export const paneTitle = (ms) => widened('Pokémon' + (activeEvent(ms) ? ' ' + activeEvent(ms).icon : ''))

// A tab opened for a command or a button asks to come to the front, focus true. The surface
// grants it only while the prompt holds the keys, so it's a request, not a promise.
const front = (focus) => (focus ? { focus: true } : {})

export async function openPane($, focus = false) {
  S.paneClosed = false
  S.paneTitle = paneTitle(await $.clock.now())
  const opened = await $.ui.open({ id: PANE_ID, title: S.paneTitle, columns: S.paneWidth ?? fitPaneColumns(), ...front(focus) })
  if (!opened.isPlaced) leavePane($)
  return opened
}

// The tabs whose first opening ticks a new trainer's first steps, and the mark each leaves, as
// their tab or, in a terminal, their command opens them
const OPENED_MARKS = { [DEX_PANE_ID]: DEX_OPENED, [BOX_PANE_ID]: BOX_OPENED }
export function markOpened($, id) {
  return OPENED_MARKS[id] ? markStep($, OPENED_MARKS[id]) : Promise.resolve(false)
}
// A tab beside the mon's opened, kept among the open ones until it closes
async function openTabbed($, options) {
  const opened = await $.ui.open({ ...options, title: tabTitle(options.id) })
  S.openTabs.add(options.id)
  // Its button, new, is seen
  await seeOptions($, [tabOption(options.id)])
  await markOpened($, options.id)
  $.ui.invalidate('ui.render')
  return opened
}

// Each tab's title, in English as the code keeps it, put in the language picked as it's drawn
const TAB_TITLES = {
  [LOOK_PANE_ID]: 'Your Trainer', [DEX_PANE_ID]: 'Pokédex', [BOX_PANE_ID]: 'Box', [BAG_PANE_ID]: 'Bag', [SETTINGS_PANE_ID]: 'Settings',
  [GARDEN_PANE_ID]: 'Garden', [GYMS_PANE_ID]: 'Gyms', [CARD_PANE_ID]: 'Trainer Card', [FRIENDS_PANE_ID]: 'Friends', [PARTY_PANE_ID]: 'Party',
  [MAP_PANE_ID]: 'Map', [NEWS_PANE_ID]: "What's new", [RANCH_PANE_ID]: 'Ranch', [LAB_PANE_ID]: "Professor Oak's Lab",
  [ROOM_PANE_ID]: 'Your room', [JOHTO_PANE_ID]: 'Johto', [ELM_PANE_ID]: 'Ruins of Alph', [RUMOURS_PANE_ID]: "Lenny's rumours", [DIARY_PANE_ID]: DIARY_TITLE,
}
// A tab narrower than the desktop's ✕ shows none on hover, so a title is widened with no-break
// spaces, which the desktop doesn't collapse: on its left one a letter short of MIN_TITLE but
// the first, and on its right one more, where the ✕ comes
const MIN_TITLE = 6
export function widened(title) {
  const short = Math.max(0, MIN_TITLE - [...title].length)
  return '\u00a0'.repeat(Math.max(0, short - 1)) + title + '\u00a0'.repeat(short + 1)
}
const tabTitle = (id) => widened(id === JOURNAL_PANE_ID ? journalTitle() : id === YEAR_PANE_ID ? t('{year} in review', { year: S.reviewYear }) : t(TAB_TITLES[id]))

// The open tabs' titles drawn again in the language picked now, those the engine kept open
// from before this load among them
export async function retitleTabs($) {
  for (const id of S.openTabs) if (Object.hasOwn(TAB_TITLES, id) || id === JOURNAL_PANE_ID || id === YEAR_PANE_ID) await $.ui.open({ id, title: tabTitle(id) })
}

export function openLookPane($) {
  return openTabbed($, { id: LOOK_PANE_ID, focus: true })
}

// The Pokédex grid in a pane of its own, a tab beside the mon's on the desktop, shown
// as /pokemon dex opens it
export function openDexPane($, focus = false) {
  return openTabbed($, { id: DEX_PANE_ID, ...front(focus) })
}

// The characters the journal pane's pictures may take, under the 100,000 a drawn tree may hold
export const JOURNAL_BUDGET = 70000

// /pokemon as the command menu lists it, in the language picked, registered again as it changes
export async function registerCommand($) {
  await $.command.register({
    name: 'pokemon',
    description: t('Pick the Pokémon above the prompt, pet it, feed it, put it to sleep, make it attack, list its moves, evolve it, or check your Pokédex'),
    argumentHint: '[' + OPTIONS.join('|') + ']',
    immediate: true,
  })
}

// The journal's pane, its tab counting the entries written since it was last shown
export const journalMark = () => (S.journalUnread > 0 ? ' (' + S.journalUnread + ')' : '')
const journalTitle = () => t('Journal') + journalMark()
export async function openJournalPane($, focus = false) {
  S.journalOpen = true
  return openTabbed($, { id: JOURNAL_PANE_ID, ...front(focus) })
}

export function openBoxPane($, focus = false) {
  return openTabbed($, { id: BOX_PANE_ID, ...front(focus) })
}

export function openBagPane($, focus = false) {
  return openTabbed($, { id: BAG_PANE_ID, ...front(focus) })
}

// The year in review's tab, for the year S.reviewYear
export function openSettingsPane($, focus = false) {
  return openTabbed($, { id: SETTINGS_PANE_ID, ...front(focus) })
}

export function openGardenPane($, focus = false) {
  return openTabbed($, { id: GARDEN_PANE_ID, ...front(focus) })
}

export function openGymsPane($, focus = false) {
  return openTabbed($, { id: GYMS_PANE_ID, ...front(focus) })
}

export function openCardPane($, focus = false) {
  return openTabbed($, { id: CARD_PANE_ID, ...front(focus) })
}

export function openFriendsPane($, focus = false) {
  return openTabbed($, { id: FRIENDS_PANE_ID, ...front(focus) })
}

export function openLabPane($, focus = false) {
  return openTabbed($, { id: LAB_PANE_ID, ...front(focus) })
}

export function openRoomPane($, focus = false) {
  return openTabbed($, { id: ROOM_PANE_ID, ...front(focus) })
}

export function openJohtoPane($, focus = false) {
  return openTabbed($, { id: JOHTO_PANE_ID, ...front(focus) })
}

export function openElmPane($, focus = false) {
  return openTabbed($, { id: ELM_PANE_ID, ...front(focus) })
}

export function openPartyPane($, focus = false) {
  return openTabbed($, { id: PARTY_PANE_ID, ...front(focus) })
}

export function openMapPane($, focus = false) {
  return openTabbed($, { id: MAP_PANE_ID, ...front(focus) })
}

export function openRanchPane($, focus = false) {
  return openTabbed($, { id: RANCH_PANE_ID, ...front(focus) })
}

export function openRumoursPane($, focus = false) {
  return openTabbed($, { id: RUMOURS_PANE_ID, ...front(focus) })
}

export function openDiaryPane($, focus = false) {
  return openTabbed($, { id: DIARY_PANE_ID, ...front(focus) })
}

export function openNewsPane($, focus = false) {
  return openTabbed($, { id: NEWS_PANE_ID, ...front(focus) })
}

export function openYearPane($) {
  return openTabbed($, { id: YEAR_PANE_ID })
}

// What the year in review reads from the store
export async function yearSave($) {
  return Object.fromEntries(await Promise.all([YEAR_KEY, LAST_YEAR_KEY, DAY_KEY, DEX_KEY, STATS_KEY].map(async (key) => [key, await $.store.get(key)])))
}

// The year a session starting at ms reviews once: from Dec 31 on, the year ending, and
// after it, the one before. Null once it was shown, or with nothing counted for it.
async function reviewDue($, ms) {
  const date = new Date(ms)
  const year = date.getMonth() === 11 && date.getDate() === 31 ? date.getFullYear() : date.getFullYear() - 1
  if (Number(await $.store.get(YEAR_SHOWN_KEY)) >= year) return null
  return yearView(await yearSave($), year) ? year : null
}

// With the mon's pane, as the session starts or the desktop joins it or with /pokemon pane,
// the year in review opens behind it once, the first session from Dec 31 on. The Pokédex,
// Journal, and Box open from the pane's buttons. The pane opened last is the one shown, so
// the mon's is closed and opened again after the review's, as /pokemon width does.
export async function openReviewBehind($) {
  const review = await reviewDue($, await $.clock.now())
  if (review === null) return
  S.reviewYear = review
  await $.store.set(YEAR_SHOWN_KEY, review)
  await openYearPane($)
  await $.ui.close({ id: PANE_ID })
  await openPane($)
}

// /pokemon width shows the pane's width, a number sets it, never below the mon's sprite,
// and auto fits it to the mon again
export async function widthCommand($, wanted) {
  if (!wanted) {
    const drawn = S.paneShown && S.lastBodyColumns !== (S.paneWidth ?? fitPaneColumns()) ? t(', drawn at {n}', { n: S.lastBodyColumns }) : ''
    return { text: t('Pane width: {width}{drawn}. Change it with /pokemon width <columns|auto>.', { width: paneWidthText(), drawn }) }
  }
  if (wanted === 'auto') {
    S.paneWidth = null
    await $.store.delete(PANE_WIDTH_KEY)
  } else {
    const asked = Number(wanted)
    if (!Number.isInteger(asked) || asked <= 0) return { text: t('Pane width must be a whole number of columns, or auto.') }
    S.paneWidth = Math.max(SPRITES[S.mon].width, asked)
    await $.store.set(PANE_WIDTH_KEY, S.paneWidth)
  }
  // Closed and opened anew, so the dock takes the new width
  if (S.paneOn) {
    await $.ui.close({ id: PANE_ID })
    await openPane($)
  }
  return { text: t('Pane width set to {width}.', { width: paneWidthText() }) }
}

// The band draws the scene again, and blits go to it
export function leavePane($) {
  if (!S.paneShown) return
  S.paneShown = false
  sceneMoved()
  for (const b of S.buddies) b.shown = false
  S.bandId = null
  $.ui.invalidate('ui.render')
}

// The scene moved between the pane and the band, its strip laid out anew. Buddies show in the
// pane alone, so every visit of theirs ends, as one cut short, and you walking in, placed for
// the strip left behind, are gone at once; a berry either brought falls from the sky, and the
// calls still waiting keep their turn.
export function sceneMoved() {
  endBuddyVisits()
  S.trainerWalk = null
}

// A session starting with the mon on the band, or the desktop joining it, says so on the
// desktop, where the band waits for that message. The desktop draws an empty band again only
// when its turn state changes, and no redraw the mod asks for brings it sooner, so the mon on
// the band shows once the next message is sent.
export async function sayBandWaits($) {
  if (S.paneOn || S.choosing || !(await $.session.surfaces()).includes('desktop')) return
  $.ui.toast(t('{name} is above the prompt, where it shows once you send your next message.', { name: nameOf(S.mon) }))
}

export async function paneCommand($, presentation) {
  if (S.paneOn) {
    S.paneOn = false
    await $.store.set(PANE_KEY, false)
    await $.ui.close({ id: PANE_ID })
    leavePane($)
    if (S.bandSurface === 'desktop') return { text: t('{name} is back above the prompt, where it shows once you send your next message.', { name: nameOf(S.mon) }) }
    return { text: t('{name} is back above the prompt.', { name: nameOf(S.mon) }) }
  }
  S.paneOn = true
  await $.store.set(PANE_KEY, true)
  const opened = await openPane($)
  if (opened.isPlaced && S.bandSurface === 'desktop') await openReviewBehind($)
  if (!opened.isPlaced) return { text: t("{name}'s pane is open but waits for a wider terminal. /pokemon pane brings it back to the band.", { name: nameOf(S.mon) }) }
  if (presentation?.isFullscreen === false) return { text: t('{name} moved to a pane above the prompt. It docks beside the transcript in the fullscreen layout. /pokemon pane brings it back to the band.', { name: nameOf(S.mon) }) }
  return { text: t('{name} moved to a pane beside the transcript. /pokemon pane brings it back to the band.', { name: nameOf(S.mon) }) }
}

// The Pokédex, Journal, and Box panes draw again only when what they show may have changed.
// Any invalidate draws every pane of the mod again, so each keeps the tree it drew last under
// S.paneVersion and its size. This mod's own writes and presses move the version on, and so
// does refreshTabs, for what other sessions wrote; the tick then asks for the redraw, as the
// scene's frames, drawn through $.state, no longer do.
export const PANE_REFRESH_TICKS = 5000 / TICK_MS
export const panesChanged = () => {
  S.paneVersion += 1
}

// What only some tabs show changed, as a journal entry or a mon's records: those tabs draw
// again, through their draw counts in $.state, and the pane and the band with them, not every
// tab as an invalidate would. Each tab keeps its tree under its own count too. A tab behind the
// one shown, as the last refresh saw it, is left as it is, to draw once brought to the front.
export function tabsChanged(ids) {
  for (const id of ids) tabChanged(id)
  S.tabsDirty.add('main')
}
// One tab alone drawn again, the pane and the band left as they are, held back while behind
export function tabChanged(id) {
  if (behindSeen.has(id)) changedBehind.add(id)
  else tabChangedAlone(id)
}
// A room tab's frame asked for and not drawn yet, as the desktop leaves a tab out of sight undrawn,
// holds the next back, till UNSEEN_TICKS let go of it: the Lab's and your room's
const UNSEEN_TICKS = 60000 / TICK_MS
export const frameUndrawn = (drawnAt, askedAt) => (drawnAt ?? -Infinity) < (askedAt ?? -Infinity) && S.tick - askedAt < UNSEEN_TICKS
// A room's picture in its layers, as the Ranch is drawn: the back, what moves over it, the
// night's light, and what glows through it, as the Ruins' doors, columns wide at a whole number of CSS pixels a pixel, up to ROOM_PX
const ROOM_PX = 4
// Given touch, { key, spots }, a click on one of its spots, as shares of the picture, posts its press,
// the region over the picture alone, as wide as it is
// The CSS pixels a pixel of a picture size wide takes in a tab columns wide, and the columns the
// picture takes then
const roomPx = (columns, size) => Math.max(1, Math.min(ROOM_PX, Math.floor((columns * DESKTOP_CELL_PX) / size[0])))
export const roomColumns = (columns, size) => (roomPx(columns, size) * size[0]) / DESKTOP_CELL_PX
export function roomLayers({ Box, Client, Svg }, room, { alt, columns, size, touch }) {
  const px = roomPx(columns, size)
  const [width, height] = size.map((n) => n * px)
  const over = (child) => Box({ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, children: [child] })
  const layer = (source) => over(Svg({ source, alt, width, height }))
  const spots = touch && !clientsDown() ? [over(Client({ key: clientKey(touch.key), module: '../touch-client.js', width: '100%', height: '100%', props: { spots: touch.spots, rows: height / DESKTOP_LINE_PX, columns: width / DESKTOP_CELL_PX } }))] : []
  const sized = touch ? { width: width / DESKTOP_CELL_PX } : {}
  // A picture that moves on its own, as a helper digging at the Ruins of Alph or the garden's helpers
  // at work, between the back and the front
  const moving = room.moving ? [over(Svg({ source: room.moving, alt, width, height, isInteractive: true }))] : []
  // And one over the front, as a courier flying across your room
  const above = room.above ? [over(Svg({ source: room.above, alt, width, height, isInteractive: true }))] : []
  return Box({ flexDirection: 'column', position: 'relative', ...sized, children: [Svg({ source: room.back, alt, width, height }), ...moving, layer(room.front), ...above, ...(room.light ? [layer(room.light)] : []), ...(room.glow ? [layer(room.glow)] : []), ...spots] })
}

// A touch spot over a picture size wide and tall from a box of it, x, y, width and height, in shares
// of the picture as roomLayers' touch takes them
const SHARE_PLACES = 4
const shareOf = (n, of) => Number((n / of).toFixed(SHARE_PLACES))
export const boxSpot = (press, [x, y, wide, tall], [w, h], card) => ({ press, left: shareOf(x, w), right: shareOf(x + wide, w), top: shareOf(y, h), bottom: shareOf(y + tall, h), card })

// What only one tab shows changed, as a gesture on the Trainer Card: that tab draws again
// alone, the pane and the band left as they are
export function tabChangedAlone(id) {
  S.tabDraws.set(id, (S.tabDraws.get(id) ?? 0) + 1)
  S.tabsDirty.add(id)
}
// Read as a tab, or the pane and the band as 'main', draws, so its count changing draws it
export function readTab($, id) {
  return id === 'main' || TAB_KEYS[id] ? $.state.get({ plugin: 'pokeclaude-mod', key: 'tab', id }) : null
}
// The counts changed since the last tick set, for what reads them to draw again
export function drawTabs($) {
  // The pane and the band have no count of their own moved on, so theirs moves on as written,
  // and two writes within a tick never write the same value
  if (S.tabsDirty.has('main')) S.tabDraws.set('main', (S.tabDraws.get('main') ?? 0) + 1)
  for (const id of S.tabsDirty) $.state.set({ plugin: 'pokeclaude-mod', key: 'tab', id }, (S.tabDraws.get(id) ?? 0) + S.tick).catch(() => null)
  S.tabsDirty.clear()
}
// The tabs that show a key, as a write of it changes them
export const tabsShowing = (key) => Object.keys(TAB_KEYS).filter((id) => TAB_KEYS[id].includes(key))

// Every PANE_REFRESH_TICKS, what the tabs show that another session may write, and the
// settings as a sync may have changed them: the tabs draw again only once it changed, as
// each draw sends them all to the desktop anew. However quiet, they draw again as the hour
// turns, for what time alone changes: a day turning over, or day and night at 6:00 and 18:00.
const TAB_KEYS = {
  [DEX_PANE_ID]: [DEX_KEY, ROUTE_KEY, TRIP_KEY, TOUR_KEY, STATS_KEY, LEGEND_TRAIL_KEY, JOHTO_ROUTE_KEY, JOHTO_TOUR_KEY, REGION_KEY, JOHTO_KEY, SPECIMENS_KEY],
  [BOX_PANE_ID]: [STATS_KEY, DEX_KEY, RELEASED_KEY, TRADES_OUT_KEY, BUDDIES_KEY, PARTY_PICKS_KEY, FAVORITE_KEY, BAG_KEY],
  [PARTY_PANE_ID]: [STATS_KEY, PARTY_PICKS_KEY, PARTY_AGENTS_KEY, BUDDIES_KEY, BAG_KEY, BUDDY_BONDS_KEY],
  [BAG_PANE_ID]: [BAG_KEY, BERRY_JUICE_KEY, ICE_CREAM_KEY, APRICORNS_KEY, STATS_KEY, QUESTS_KEY],
  // The garden is written as each call waters it, too often to draw the tabs again for: a plot that
  // looks different draws every tab, the room's bush too. Its Apricorn trees are written a turn's
  // end at most.
  [GARDEN_PANE_ID]: [BAG_KEY, APRICORNS_KEY],
  [GYMS_PANE_ID]: [GYMS_KEY, LEAGUE_KEY, STATS_KEY, BAG_KEY, DEX_KEY, PARTY_PICKS_KEY, JOHTO_KEY, REGION_KEY, JOHTO_GYMS_KEY, JOHTO_LEAGUE_KEY, RED_KEY, JOHTO_ROUTE_KEY, TRIP_KEY],
  [JOURNAL_PANE_ID]: [JOURNAL_KEY, OAK_NOTES_KEY, RUMOURS_KEY],
  [RUMOURS_PANE_ID]: [RUMOURS_KEY],
  [DIARY_PANE_ID]: [DIARY_KEY],
  [YEAR_PANE_ID]: [JOURNAL_KEY, STATS_KEY, YEAR_KEY, LAST_YEAR_KEY],
  [CARD_PANE_ID]: CARD_WATCH_KEYS,
  [FRIENDS_PANE_ID]: [FRIENDS_KEY, GIFT_CODE_KEY, BONDS_KEY, REDEEMED_KEY, HELD_BOXES_KEY, TRAINER_KEY, FAVORITE_KEY, STATS_KEY, DEX_KEY, GYMS_KEY, TRAINER_LEVEL_KEY],
  [LAB_PANE_ID]: [OAK_NOTES_KEY, DEX_KEY, RESEARCH_KEY, DEX_RATED_KEY, QUIZ_SHELF_KEY, OAK_QUIZ_KEY, TYPE_QUIZ_SHELF_KEY, LORE_QUIZ_SHELF_KEY, SKETCHES_KEY, SPECIMENS_KEY, SPECIMEN_KEY, INCUBATOR_KEY, INCUBATOR_WORK_KEY, STATS_KEY, EVOLVED_KEY, RANCH_PALS_KEY],
  [MAP_PANE_ID]: [ROUTE_KEY, TRIP_KEY, TOUR_KEY, DEX_KEY, LEGEND_TRAIL_KEY, JOHTO_ROUTE_KEY, JOHTO_TOUR_KEY, REGION_KEY, JOHTO_KEY],
  [JOHTO_PANE_ID]: [DEX_KEY, JOHTO_KEY, LEAGUE_KEY, JOHTO_LEAGUE_KEY],
  [ELM_PANE_ID]: [ALPH_RIDDLE_KEY, ALPH_PUZZLE_KEY, UNOWN_KEY, ALPH_WORDS_KEY, DEX_KEY, ALPH_DIG_KEY, ALPH_ORNAMENTS_KEY, ALPH_NOTEBOOK_KEY, RUINS_WORK_KEY],
  [ROOM_PANE_ID]: [DEX_KEY, GYMS_KEY, JOHTO_GYMS_KEY, LEAGUE_KEY, JOHTO_LEAGUE_KEY, TOWER_KEY, TOUR_KEY, STREAK_KEY, FAVORITE_KEY, TRAINER_LOOK_KEY, TRAINER_LEVEL_KEY, ROOM_SETUP_KEY, ROOM_SETUP_OPEN_KEY, ROOM_TAPPED_KEY, ROOM_SNACK_KEY, ROOM_CURTAINS_KEY, ROOM_QUIET_KEY, WORK_DAYS_KEY, TROPHIES_KEY, REMATCHES_KEY, STORY_KEY, HELD_BOXES_KEY, ALPH_WORDS_KEY, ALPH_ORNAMENTS_KEY, PORYGON_TV_KEY, KADABRA_BINDER_KEY, MOM_SANDWICH_KEY, ROUTE_KEY, JOHTO_ROUTE_KEY, TRIP_KEY, REGION_KEY],
  // The settings' own changes draw every tab; the Trainer XP it tells draws it alone
  [SETTINGS_PANE_ID]: [],
  // The creator's presses draw it again
  [LOOK_PANE_ID]: [],
  // The Ranch draws again as its meadow moves, on its own count, as play/ranch.js steps it
  [RANCH_PANE_ID]: [],
  [RANCH_BAND_ID]: [],
}
// The keys the tabs open show, none for a tab that shows none, as the pane on show or What's new
const openTabKeys = (behind) => [...new Set([...S.openTabs].filter((id) => !behind.has(id)).flatMap((id) => TAB_KEYS[id] ?? []))]
// The tabs behind the one shown, as the desktop draws none of them, have their keys left unread;
// one brought to the front is read at the next refresh, against what was seen before it went behind
let behindSeen = new Set()
// The tabs behind with something changed for them meanwhile
const changedBehind = new Set()
const MINUTE_TICKS = 60000 / TICK_MS
// The hour of the day the tabs were last drawn in, as the clock reads it here
const hourOf = (ms) => new Date(ms).toDateString() + ' ' + new Date(ms).getHours()
let hourSeen = null
let bagSeen = null
let hpSeen = null
let minuteSeen = null
// Keys written as work goes, a turn's or a tool call's, too often to draw a tab again for each:
// the tabs that show them look again once a minute
const MINUTE_KEYS = { [CARD_PANE_ID]: [TURNS_TOTAL_KEY, TOOL_TOTALS_KEY, GARDEN_WORK_KEY], [YEAR_PANE_ID]: [DAY_KEY], [ROOM_PANE_ID]: [DAY_KEY, GARDEN_WORK_KEY, COURIER_WORK_KEY], [PARTY_PANE_ID]: [CENTER_WORK_KEY], [GYMS_PANE_ID]: [DOJO_WORK_KEY], [BAG_PANE_ID]: [FORGE_WORK_KEY] }
// Of a key written with every tending, only what those tabs show of it: the herbarium's gold cards
// The couriers' work changes each turn one flies; the room shows who flies and how they're picked,
// the mailbox's flag, and the scout
const MINUTE_VIEWS = {
  [GARDEN_WORK_KEY]: (work) => goldCount(herbariumOf(work?.herbarium)),
  [COURIER_WORK_KEY]: (work) => [work?.roles?.flying?.helper, work?.roles?.flying?.auto, work?.day?.key, work?.day?.delivered, work?.scout],
  // Nurse Joy's helpers work each turn too; the Party tab shows who helps and how they're picked
  [CENTER_WORK_KEY]: (work) => [work?.roles?.normal?.helper, work?.roles?.normal?.auto],
  // The dojo's partner works each turn and its trainee grows; the Gyms tab shows who spars and trains
  [DOJO_WORK_KEY]: (work) => [work?.roles?.fighting?.helper, work?.roles?.fighting?.auto, work?.trainee],
  // Kurt's forge's helper works each turn too; the Bag's workshop shows who works and today's ball,
  // and how far the next has come while the workshop is open
  [FORGE_WORK_KEY]: (work) => [work?.roles?.steel?.helper, work?.roles?.steel?.auto, work?.made?.day, S.tabsOpen.includes(WORKSHOP_FOLD) ? forgeShare(work?.made) : null],
}
const minuteView = (key, value) => (Object.hasOwn(MINUTE_VIEWS, key) ? MINUTE_VIEWS[key](value) : value)
const minuteKeysSeen = new Map()
// Each open tab's keys as last read, and the settings and the tabs open
const tabsSeen = new Map()
// The keys a press here wrote, its tab drawn for them already, as written since the last refresh
const wroteHere = new Map()
export function wroteDrawn(key, value) {
  wroteHere.set(key, JSON.stringify(value))
}
export async function setDrawn($, key, value) {
  await $.store.set(key, value)
  wroteDrawn(key, value)
}
let sharedSeen = null
// Between refreshes, while a tab behind has something changed for it, which tabs are behind is
// asked every FRONTED_TICKS, so one brought to the front draws it soon; nothing asked otherwise
export const FRONTED_TICKS = 3000 / TICK_MS
export async function drawFronted($) {
  if (changedBehind.size === 0) return
  const panes = await $.ui.panes().catch(() => null)
  if (!panes) return
  const behind = new Set(panes.filter((pane) => pane.isShown === false).map((pane) => pane.id))
  for (const id of changedBehind) {
    if (behind.has(id)) continue
    changedBehind.delete(id)
    tabChangedAlone(id)
  }
}
export async function refreshTabs($) {
  // The tabs open now, as the engine keeps them, should the desktop have gone and come back
  const panes = await $.ui.panes().catch(() => null)
  const open = panes?.map((pane) => pane.id)
  if (open && JSON.stringify(open.toSorted()) !== JSON.stringify([...S.openTabs].sort())) S.openTabs = new Set(open)
  const behind = new Set((panes ?? []).filter((pane) => pane.isShown === false).map((pane) => pane.id))
  const fronted = new Set([...behindSeen].filter((id) => S.openTabs.has(id) && !behind.has(id)))
  behindSeen = behind
  const [placesBefore, orderBefore] = [S.buttonPlaces, S.buttonOrder]
  const keys = [...new Set([...openTabKeys(behind), BAG_KEY, BERRY_JUICE_KEY, ICE_CREAM_KEY, APRICORNS_KEY, BUDDY_BONDS_KEY, BUTTON_PLACES_KEY, BUTTON_ORDER_KEY])]
  const values = await Promise.all(keys.map((key) => $.store.get(key)))
  const valueOf = new Map(keys.map((key, i) => [key, JSON.stringify(values[i])]))
  // A setting, the tabs open, or the hour's turn draws every tab again; else the tabs whose
  // keys changed, as another session wrote them, draw again alone
  // Where the buttons stand, as another session may have moved them, unless a press here moved one
  // while they were read
  const places = buttonPlacesOf(values[keys.indexOf(BUTTON_PLACES_KEY)])
  const order = buttonOrderOf(values[keys.indexOf(BUTTON_ORDER_KEY)])
  const moved = JSON.stringify([places, order]) !== JSON.stringify([S.buttonPlaces, S.buttonOrder])
  if (moved && S.buttonPlaces === placesBefore && S.buttonOrder === orderBefore && S.pressesRunning === 0) {
    S.buttonPlaces = places
    S.buttonOrder = order
  }
  const shared = settingsText() + [...S.openTabs].sort().join() + JSON.stringify(S.buttonPlaces) + S.buttonOrder
  const changed = []
  for (const id of S.openTabs) {
    if (!TAB_KEYS[id] || behind.has(id)) continue
    const seen = TAB_KEYS[id].map((key) => valueOf.get(key))
    const before = tabsSeen.get(id)
    // One brought to the front with nothing seen of it before draws again, as it may hold a tree drawn before it went behind
    if (before ? seen.some((value, i) => value !== before[i] && value !== wroteHere.get(TAB_KEYS[id][i])) : fronted.has(id)) changed.push(id)
    else if (changedBehind.has(id)) changed.push(id)
    changedBehind.delete(id)
    tabsSeen.set(id, seen)
  }
  wroteHere.clear()
  // A party mon's HP, the mon on show's, or a buddy's comes back with time, so the Party tab
  // draws again as one's whole HP moves
  const hp = [S.mon, ...partyList(), ...S.buddies.map((b) => b.name)].map((name) => (S.stats[name] ? Math.floor(hpOf(name)) : null)).join()
  if (S.openTabs.has(PARTY_PANE_ID) && !changed.includes(PARTY_PANE_ID) && hpSeen !== null && hp !== hpSeen) changed.push(PARTY_PANE_ID)
  hpSeen = hp
  const minute = Math.floor(S.tick / MINUTE_TICKS)
  // A tab brought to the front looks at once at what its minute's check reads too
  if (minute !== minuteSeen || fronted.size > 0) await refreshByMinute($, changed, behind)
  minuteSeen = minute
  // The bonds as any session grew them, for the games picked and the Party tab
  const bonds = values[keys.indexOf(BUDDY_BONDS_KEY)]
  S.pairBonds = bonds && typeof bonds === 'object' ? bonds : {}
  // Another session's bag, Shuckle's juice, the stand's Ice Cream or the Apricorns: the bag kept for drawing is read
  // again, and the pane draws with it
  const bag = valueOf.get(BAG_KEY) + valueOf.get(BERRY_JUICE_KEY) + valueOf.get(ICE_CREAM_KEY) + valueOf.get(APRICORNS_KEY)
  const bagChanged = bagSeen !== null && bag !== bagSeen
  if (bagChanged) S.bagRead = null
  // Kurt's work as another session changed it, for the Bag's workshop and the next throw
  if (bagChanged) S.apricorns = heldApricorns(values[keys.indexOf(APRICORNS_KEY)])
  bagSeen = bag
  const now = await $.clock.now()
  const hour = hourOf(now)
  // A new hour, a new day's at midnight, draws every tab at the time it is, not the beat's seconds
  // behind it: Kurt's door, the night's glow, a study's day
  if (hour !== hourSeen) S.nowMs = Math.max(S.nowMs, now)
  if (shared !== sharedSeen || hour !== hourSeen) panesChanged()
  else if (changed.length > 0 || bagChanged) tabsChanged(changed)
  hourSeen = hour
  sharedSeen = shared
}
// Once a minute, the tabs open that show what work writes all the time, drawn again as it changed,
// and Settings as the save's health it tells, how long ago the newest backup was among it, changed
async function refreshByMinute($, changed, behind) {
  for (const [id, keys] of Object.entries(MINUTE_KEYS)) {
    if (!S.openTabs.has(id)) {
      minuteKeysSeen.delete(id)
      continue
    }
    if (behind.has(id)) continue
    const seen = JSON.stringify(await Promise.all(keys.map(async (key) => minuteView(key, await $.store.get(key)))))
    if (minuteKeysSeen.has(id) && seen !== minuteKeysSeen.get(id) && !changed.includes(id)) changed.push(id)
    minuteKeysSeen.set(id, seen)
  }
  if (!S.openTabs.has(SETTINGS_PANE_ID) || behind.has(SETTINGS_PANE_ID)) return
  const health = await saveHealth($)
  if (JSON.stringify(health) !== JSON.stringify(S.saveHealth?.health)) changed.push(SETTINGS_PANE_ID)
  S.saveHealth = { at: await $.clock.now(), language: S.language, health }
}
const paneKey = (e) => S.paneVersion + ' ' + (S.tabDraws.get(e.requestId) ?? 0) + ' ' + e.props.bodyColumns + ' ' + e.props.scroll.bodyRows
export function heldPane(e) {
  const key = paneKey(e)
  if (S.paneTrees.get(e.requestId)?.key === key) return drawTimed(e.requestId, Date.now(), S.paneTrees.get(e.requestId).tree)
  S.paneDrawing.set(e.requestId, key)
  S.drawStarts.set(e.requestId, Date.now())
  return null
}
// A fresh draw of a tab timed from now on, a slow read before it left out
export function timeDrawFromNow(e) {
  if (S.drawStarts.has(e.requestId)) S.drawStarts.set(e.requestId, Date.now())
}
export function holdPane(elements, e, tree) {
  const held = debugCorner(elements, e, tree)
  S.paneTrees.set(e.requestId, { key: S.paneDrawing.get(e.requestId) ?? paneKey(e), tree: held })
  S.paneDrawing.delete(e.requestId)
  drawTimed(e.requestId, S.drawStarts.get(e.requestId), held)
  S.drawStarts.delete(e.requestId)
  return held
}

// A tab's tree with a small DEBUG in its bottom left corner while debug is on, as the
// Pokémon tab has: the tab at least its rows tall, the rows the tree leaves pushing it down
export function debugCorner({ Box, Text }, e, tree) {
  if (!S.probe) return tree
  return Box({ flexDirection: 'column', minHeight: e.props.scroll.bodyRows, children: [tree, Box({ flexGrow: 1 }), Box({ paddingX: 2, children: [Text({ dimColor: true, children: ['DEBUG'] })] })] })
}

// A dim rule across the pane, columns wide, and a section's title under it, so the section
// reads apart from what is above it; given a color, both in it
export const sectionBreak = ({ Box, Text }, title, columns, color = null) =>
  Box({ flexDirection: 'column', children: [Text({ ...(color ? { color } : { dimColor: true }), wrap: 'truncate', children: ['─'.repeat(Math.max(1, columns))] }), Text({ bold: true, ...(color ? { color } : {}), children: [title] })] })

// A grid of pictures, across to a row: each cell an entry's picture over its lines. A row
// has one spot layer over it, which shows the alt of the cell under the pointer and takes a
// click, pressing <prefix>-pick-<key>: one Client a row, not one a cell, since the desktop
// drops every Client of the mod when one of many is slow to answer. The Pokédex and the box
// draw their mons so. A picture fills its cell, or with a size, [width, height], stands that
// big in its middle.
export function pictureGrid(elements, entries, across, prefix) {
  const { Box, Client, Svg, Text } = elements
  const share = Math.floor(100 / across)
  // An entry may come framed, frame its border's color, and off, with no press
  const cell = (m) =>
    Box({
      width: share + '%',
      flexDirection: 'column',
      paddingX: 1,
      ...(m.size ? { alignItems: 'center' } : {}),
      ...(m.frame ? { borderStyle: 'round', borderColor: m.frame } : {}),
      children: [
        Svg({ source: m.svg, alt: m.alt, ...(m.size ? { width: m.size[0], height: m.size[1] } : {}) }),
        // Centred by the cell, with a size; else by a row of its own
        ...m.lines.map((line) => (m.size ? Text({ dimColor: true, children: [line] }) : Box({ justifyContent: 'center', children: [Text({ dimColor: true, children: [line] })] }))),
      ],
    })
  const spots = (row) => row.flatMap((m, i) => (m.off ? [] : [{ press: prefix + '-pick-' + m.key, left: (i * share) / 100, right: ((i + 1) * share) / 100, card: [m.alt] }]))
  const rows = []
  for (let i = 0; i < entries.length; i += across) {
    const row = entries.slice(i, i + across)
    const layer = clientsDown() || spots(row).length === 0 ? [] : [Client({ key: clientKey(prefix + '-row-' + i / across), module: '../touch-client.js', width: '100%', height: '100%', props: { spots: spots(row) } })]
    rows.push(
      Box({
        flexDirection: 'row',
        alignItems: 'flex-end',
        position: 'relative',
        children: [...row.map(cell), Box({ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, children: layer })],
      }),
    )
  }
  return Box({ flexDirection: 'column', gap: 1, children: rows })
}

// The box pane's mons from their records as saved, highest level first, each with its
// level, its marks (★ the mon on show, ☆ a buddy, ◆ an Everstone held), and its friendship
// in hearts
// The box's orders, as its radio row names them: by level, as boxOf has them, then by
// Pokédex number, friendship, or the newest catch the Pokédex keeps, one never caught (chosen,
// hatched, or evolved) after the rest
const caughtAt = (dex, m) => dex[dexKey(m.name)]?.lastCaught ?? dex[dexKey(m.name)]?.caught ?? 0
export const BOX_ORDERS = {
  level: { label: 'Level', compare: () => 0 },
  dex: { label: 'Pokédex', compare: (a, b) => dexNumber(dexKey(a.name)) - dexNumber(dexKey(b.name)) },
  friendship: { label: 'Friendship', compare: (a, b) => b.friendship - a.friendship },
  newest: { label: 'Newest', compare: (a, b, dex) => caughtAt(dex, b) - caughtAt(dex, a) },
}

// The box's mons in the order picked, only those that could evolve now when its filter says
// so and of the type picked, marked ★ on show, ☆ buddy, ◆ holding an Everstone, and ✨ able to
// evolve now
export function boxEntries(stats, dex, bag) {
  const order = BOX_ORDERS[S.boxOrder] ?? BOX_ORDERS.level
  const mons = boxOf({ stats }).sort((a, b) => order.compare(a, b, dex))
  const typed = (m) => !S.boxType || MON_TYPES[dexKey(m.name)]?.includes(S.boxType)
  const ready = new Set(mons.filter((m) => canEvolveNow(m.name, bag)).map((m) => m.name))
  return mons.filter((m) => (S.boxFilter !== 'ready' || ready.has(m.name)) && typed(m)).map((m) => {
    const marks = [m.name === S.mon && '★', buddyNamed(m.name) && '☆', !S.cozy && S.partyPicks?.includes(m.name) && '⚑', stats[m.name]?.everstone && '◆', ready.has(m.name) && '✨'].filter(Boolean).join('')
    return {
      key: m.name,
      alt: m.nickname ? m.nickname + ' (' + displayName(m.name) + ')' : displayName(m.name),
      svg: stillSvg(m.name, 'default'),
      lines: ['Lv. ' + m.level + (marks ? ' ' + marks : ''), hearts(m.friendship)],
    }
  })
}

// A caught mon's Pokédex entry, and the field note its research earns, read from PokéAPI the first
// time it's opened, or its note due, and kept in the store after, while the pane says it's reading
export async function readFlavor($, key) {
  if (S.flavorReading === key) return
  S.flavorReading = key
  let noteDue = false
  let read = false
  try {
    const dex = await $.store.get(DEX_KEY)
    const flavors = await $.store.get(DEX_FLAVOR_KEY)
    const notes = await $.store.get(DEX_NOTE_KEY)
    const flavorDue = isCaught(dex?.[key]) && typeof flavors?.[key] !== 'string'
    noteDue = typeof notes?.[key] !== 'string' && researchOn() && researchOf(key, researchFrom(await $.store.get(RESEARCH_KEY))[key], await researchFacts($)).level >= REVEALS.note
    if (!flavorDue && !noteDue) return
    $.ui.invalidate('ui.render')
    const res = await fetchWithin($, 'https://pokeapi.co/api/v2/pokemon-species/' + dexNumber(key))
    const species = res.ok ? JSON.parse(res.text) : null
    const text = species && flavorDue ? flavorFrom(species) : null
    if (text) await keepText($, DEX_FLAVOR_KEY, key, text)
    // A kind with no note of its own kept as one with none, so it's never asked for again
    if (species && noteDue) await keepText($, DEX_NOTE_KEY, key, noteFrom(species) ?? '')
    read = Boolean(species)
  } finally {
    // Its note due and not had, as PokéAPI answered with none, too late, or not at all
    S.noteMissed = noteDue && !read ? key : null
    // Only its own reading is over: another entry opened meanwhile is still being read
    if (S.flavorReading === key) S.flavorReading = null
    panesChanged()
    $.ui.invalidate('ui.render')
  }
}

// A kind's text kept under storeKey, with what any session kept there meanwhile
async function keepText($, storeKey, key, text) {
  const saved = await $.store.get(storeKey)
  await $.store.set(storeKey, { ...(saved && typeof saved === 'object' ? saved : {}), [key]: text })
}

// The most an opened kind's research draws: its shiny colors, its move's biggest frame, and its words
const RESEARCH_ROOM = 16000
// A picture with a gold spark in its top right corner, as a kind with every research tier has, and
// the most that spark adds to a cell as drawn
const GLINT = '#ffd84a'
const GLINT_CHARS = 80
export function withGlint(svg) {
  const [, width] = svg.match(/viewBox="0 0 (\d+) \d+"/) ?? []
  if (!width) return svg
  const x = Number(width) - 3
  return svg.replace('</svg>', '<path fill="' + GLINT + '" d="M' + (x + 1) + ' 0h1v3h-1zM' + x + ' 1h3v1h-3z"/></svg>')
}

// A field note as the opened kind's entry shows it: kept, being read, missed, or not read yet
function noteShown(kept) {
  if (typeof kept === 'string') return kept || null
  if (S.flavorReading === S.dexPicked) return t('Reading its entry…')
  return S.noteMissed === S.dexPicked ? t("Its field note couldn't be read. Click it to try again.") : t('Click it to read its field note.')
}

// The Pokédex pane's page as last turned to, fit mons at most, from the dex as saved by any
// session
// A kind's ★ and ⭐ as its research was saved, so none shows before it's told
const doneAsSaved = ({ done, perfect }) => ({ done, perfect })
export async function dexPaneProps($, fit) {
  const saved = await $.store.get(DEX_KEY)
  const flavors = await $.store.get(DEX_FLAVOR_KEY)
  const flavorLine = (key) =>
    (flavors && typeof flavors[key] === 'string' ? flavors[key] : null) ??
    (S.flavorReading === key ? t('Reading its entry…') : t("Its entry couldn't be read. Click it to try again."))
  const dex = saved && typeof saved === 'object' ? saved : {}
  // The map of the routes once turned on, but not in Cozy mode, which sets it aside, and its
  // legend when open, taking their length of the page's budget
  const map = S.mapOn && !S.cozy ? regionMap(dex) : null
  const legend = map && S.mapLegendOpen ? mapLegendSvg(hasKey('radar'), mapRegion()) : null
  // Each species' research while it shows: a ★ or ⭐ on its cell, its filters, the count of those
  // researched with the rank's perks under the goals, and the tasks of the one opened
  const research = researchOn() ? researchFrom(await $.store.get(RESEARCH_KEY)) : null
  const researched = research ? researchedKeys(research) : []
  // The Unown Report's debug preview shows Johto's kinds, every one, as though Unown were clicked
  const show = S.unownPreview ? 'all' : research || !RESEARCH_SHOWS.includes(S.dexShow) ? S.dexShow : 'all'
  // Johto's kinds once Johto opens, in their numbers' order, as the habitats and the research
  // know Kanto's alone
  const region = S.unownPreview ? 'johto' : goldSilver() ? S.dexRegion : 'kanto'
  const order = region !== 'kanto' ? 'number' : research || !RESEARCH_ORDERS.includes(S.dexOrder) ? S.dexOrder : 'number'
  const ranked = order === 'research' ? researchOrder(research, dex) : DEX
  // The research's own room taken off the page's: the opened kind's section with its shiny and its
  // move playing, and a gold spark on every cell
  const room = research ? RESEARCH_ROOM + GLINT_CHARS * fit : 0
  const report = (S.dexPicked === 'unown' || S.unownPreview) && lettersCaught(S.unownPreview ?? S.unown) > 0 ? REPORT_CHARS : 0
  const page = dexPage(dex, fit, S.dexFirst, flavorLine, PAGE_BUDGET - drawnLength(map) - drawnLength(legend) - room - report, { show, order, researched, ranked, keep: S.dexPicked, region, plain: S.dexPlain })
  S.dexFirsts = page.firsts
  S.dexFirst = page.firsts[page.page]
  // The mon of the day under the goals, its cell marked
  const now = await $.clock.now()
  const daily = dailyLine(dex, now)
  // Today's place and the mons of it still to catch, but not in Cozy mode
  const place = S.cozy ? null : placeLine(dex)
  // Each type's species caught, as its Type Medal counts them, but not in Cozy mode
  const types = S.cozy ? null : typeMedals(dex)
  // The legends as the Legend Radar tells them, but not in Cozy mode
  const legends = S.cozy || !hasKey('radar') ? null : legendRows(dex)
  const facts = await researchFacts($)
  // The cells' ★ and ⭐ as saved, so none shows before it's told, those with every tier gold
  const asSaved = research ? Object.fromEntries(page.entries.map((m) => [m.key, researchOf(m.key, research[m.key])])) : {}
  const marks = Object.fromEntries(Object.entries(asSaved).map(([key, r]) => [key, researchMark(r)]))
  const gold = Object.keys(asSaved).filter((key) => asSaved[key].perfect)
  // The opened kind's tasks as they stand, its ★ and ⭐ as saved, as its cell's are, for Kanto's
  // kinds alone, which the research covers
  const studied = research && dex[S.dexPicked] && DEX.includes(S.dexPicked) ? { ...researchOf(S.dexPicked, research[S.dexPicked], facts), ...doneAsSaved(researchOf(S.dexPicked, research[S.dexPicked])) } : null
  const goals = [...page.goals, ...(daily ? [daily] : []), ...(research ? researchGoals(research, facts) : [])]
  // The opened kind's field note once its research earns it, none for one with no note of its own,
  // or how its reading goes
  const notes = await $.store.get(DEX_NOTE_KEY)
  const note = studied?.level >= REVEALS.note ? noteShown(notes?.[S.dexPicked]) : null
  // Professor Oak's latest study of the opened kind, but not in Cozy mode, which sets his Lab aside
  const study = S.dexPicked && !S.cozy ? studiedOf(await $.store.get(SPECIMENS_KEY)).findLast((one) => dexKey(one.key) === S.dexPicked) : null
  const oakStudy = study ? '📌 ' + t('Studied by Professor Oak on {date}: {note}', { date: studiedDay(study), note: t(study.note, { name: displayName(study.key) }) }) : null
  return { ...page, daily: monOfDay(dex, now), goals, place, map, types, legends, dex, marks, studied: studied && { ...studied, note }, show, order, gold, region, oakStudy }
}
