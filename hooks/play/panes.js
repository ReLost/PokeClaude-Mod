// The panes beside the mon's on the desktop: their ids and titles, opening them, the tabs
// that open behind the mon's, the pane's width, the trees the tabs keep between redraws and
// when they draw again, and the picture grid they share.

import { BUBBLE_SPAN } from '../art.js'
import { buddyNamed } from '../buddy.js'
import { boxOf, hearts } from '../card.js'
import { TICK_MS } from '../constants.js'
import { dailyLine, monOfDay } from '../daily.js'
import { dexKey, dexNumber, isCaught } from '../dex.js'
import { MON_TYPES } from '../types.js'
import { flavorFrom } from '../dexinfo.js'
import { activeEvent } from '../events.js'
import { SPRITES } from '../frames.js'
import { meterColumns } from '../meters.js'
import { displayName } from '../names.js'
import { stillSvg } from '../paint.js'
import { dexPage, MAP_BUDGET, PAGE_BUDGET } from '../pokedex.js'
import { canEvolveNow, nameOf } from '../records.js'
import { S } from '../state.js'
import { mapSvg } from '../map-art.js'
import { nextPlaceIndex, placeLine, visitIndex } from '../routes.js'
import { someoneAt } from '../ahead.js'
import { settingsText } from '../texts.js'
import { yearView } from '../yearly.js'
import { clientKey, clientsDown } from '../clients.js'
import { fetchWithin } from './fetching.js'
import { typeMedals } from '../card.js'

// /pokemon pane moves the scene from the band into a pane, docked beside the transcript in
// the fullscreen layout so Claude's replies keep the rest of the screen. It's drawn there
// once the surface places it; until then the band goes on drawing it.
export const PANE_ID = 'pokemon'
// /pokemon dex on the desktop also opens the Pokédex in a pane of its own, as a grid
export const DEX_PANE_ID = 'pokedex'
// The journal of what happened to your mons, a pane of its own on the desktop too
export const JOURNAL_PANE_ID = 'journal'
// Your box as a grid on the desktop, where a click shows a mon or makes it a buddy
export const BOX_PANE_ID = 'box'
// The year in review, a tab of its own on the desktop
export const YEAR_PANE_ID = 'year'
// The bag's items as tiles, where a click uses one on a mon
export const BAG_PANE_ID = 'bag'
// Every setting with a button, a tab of its own on the desktop
export const SETTINGS_PANE_ID = 'settings'
// What the latest updates added, a tab of its own on the desktop
export const NEWS_PANE_ID = 'whatsnew'
// The berry garden's plots, a tab of its own on the desktop
export const GARDEN_PANE_ID = 'garden'
// The gyms and their badges, a tab of its own on the desktop
export const GYMS_PANE_ID = 'gyms'
// Kanto's map in a tab of its own, with Fast Travel, while the Pokédex leaves it out
export const MAP_PANE_ID = 'map'
// The party, the mon on show, and the buddies, with their HP and what they're up to
export const PARTY_PANE_ID = 'party'
// The Trainer Card, simple, with its theme and the full card a button away
export const CARD_PANE_ID = 'card'
// Friends and Mystery Gift, codes to copy and fields to paste a friend's in
export const FRIENDS_PANE_ID = 'friends'

// The pane is wide enough for the mon, its meters, and the bubble on its left, unless
// /pokemon width set its columns. A width the person drags the dock to wins over both.
const fitPaneColumns = () => SPRITES[S.mon].width + meterColumns() + 1 + BUBBLE_SPAN
const paneWidthText = () => (S.paneWidth === null ? fitPaneColumns() + ' columns (auto)' : S.paneWidth + ' columns')

// The mon's tab wears the icon of the event on
export const paneTitle = (ms) => 'Pokémon' + (activeEvent(ms) ? ' ' + activeEvent(ms).icon : '')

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

// A tab beside the mon's opened, kept among the open ones until it closes, so the pane's
// buttons leave out those open already
async function openTabbed($, options) {
  const opened = await $.ui.open(options)
  S.openTabs.add(options.id)
  $.ui.invalidate('ui.render')
  return opened
}

// The Pokédex grid in a pane of its own, a tab beside the mon's on the desktop, shown
// as /pokemon dex opens it
export function openDexPane($, focus = false) {
  return openTabbed($, { id: DEX_PANE_ID, title: 'Pokédex', ...front(focus) })
}

// The characters the journal pane's pictures may take, under the 100,000 a drawn tree may hold
export const JOURNAL_BUDGET = 70000

// The journal's pane, its tab counting the entries written since it was last shown
export const journalTitle = () => 'Journal' + (S.journalUnread > 0 ? ' (' + S.journalUnread + ')' : '')
export async function openJournalPane($, focus = false) {
  S.journalOpen = true
  return openTabbed($, { id: JOURNAL_PANE_ID, title: journalTitle(), ...front(focus) })
}

export function openBoxPane($, focus = false) {
  return openTabbed($, { id: BOX_PANE_ID, title: 'Box', ...front(focus) })
}

export function openBagPane($, focus = false) {
  return openTabbed($, { id: BAG_PANE_ID, title: 'Bag', ...front(focus) })
}

// The year in review's tab, for the year S.reviewYear
export function openSettingsPane($, focus = false) {
  return openTabbed($, { id: SETTINGS_PANE_ID, title: 'Settings', ...front(focus) })
}

export function openGardenPane($, focus = false) {
  return openTabbed($, { id: GARDEN_PANE_ID, title: 'Garden', ...front(focus) })
}

export function openGymsPane($, focus = false) {
  return openTabbed($, { id: GYMS_PANE_ID, title: 'Gyms', ...front(focus) })
}

export function openCardPane($, focus = false) {
  return openTabbed($, { id: CARD_PANE_ID, title: 'Trainer Card', ...front(focus) })
}

export function openFriendsPane($, focus = false) {
  return openTabbed($, { id: FRIENDS_PANE_ID, title: 'Friends', ...front(focus) })
}

export function openPartyPane($, focus = false) {
  return openTabbed($, { id: PARTY_PANE_ID, title: 'Party', ...front(focus) })
}

export function openMapPane($, focus = false) {
  return openTabbed($, { id: MAP_PANE_ID, title: 'Map', ...front(focus) })
}

export function openNewsPane($, focus = false) {
  return openTabbed($, { id: NEWS_PANE_ID, title: "What's new", ...front(focus) })
}

export function openYearPane($) {
  return openTabbed($, { id: YEAR_PANE_ID, title: S.reviewYear + ' in review' })
}

// What the year in review reads from the store
export async function yearSave($) {
  return Object.fromEntries(await Promise.all(['year', 'lastYear', 'day', 'dex', 'stats'].map(async (key) => [key, await $.store.get(key)])))
}

// The year a session starting at ms reviews once: from Dec 31 on, the year ending, and
// after it, the one before. Null once it was shown, or with nothing counted for it.
async function reviewDue($, ms) {
  const date = new Date(ms)
  const year = date.getMonth() === 11 && date.getDate() === 31 ? date.getFullYear() : date.getFullYear() - 1
  if (Number(await $.store.get('yearShown')) >= year) return null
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
  await $.store.set('yearShown', review)
  await openYearPane($)
  await $.ui.close({ id: PANE_ID })
  await openPane($)
}

// /pokemon width shows the pane's width, a number sets it, never below the mon's sprite,
// and auto fits it to the mon again
export async function widthCommand($, wanted) {
  if (!wanted) {
    const drawn = S.paneShown && S.lastBodyColumns !== (S.paneWidth ?? fitPaneColumns()) ? ', drawn at ' + S.lastBodyColumns : ''
    return { text: 'Pane width: ' + paneWidthText() + drawn + '. Change it with /pokemon width <columns|auto>.' }
  }
  if (wanted === 'auto') {
    S.paneWidth = null
    await $.store.delete('paneWidth')
  } else {
    const asked = Number(wanted)
    if (!Number.isInteger(asked) || asked <= 0) return { text: 'Pane width must be a whole number of columns, or auto.' }
    S.paneWidth = Math.max(SPRITES[S.mon].width, asked)
    await $.store.set('paneWidth', S.paneWidth)
  }
  // Closed and opened anew, so the dock takes the new width
  if (S.paneOn) {
    await $.ui.close({ id: PANE_ID })
    await openPane($)
  }
  return { text: 'Pane width set to ' + paneWidthText() + '.' }
}

// The band draws the scene again, and blits go to it
export function leavePane($) {
  if (!S.paneShown) return
  S.paneShown = false
  for (const b of S.buddies) b.shown = false
  S.bandId = null
  $.ui.invalidate('ui.render')
}

// The desktop draws an empty band again only when its turn state changes, and no redraw the
// mod asks for brings it sooner, so the mon on the band shows once the next message is sent
const BAND_WAITS = ', where it shows once you send your next message.'

// A session starting with the mon on the band, or the desktop joining it, says so on the
// desktop, where the band waits for that message
export async function sayBandWaits($) {
  if (S.paneOn || S.choosing || !(await $.session.surfaces()).includes('desktop')) return
  $.ui.toast(nameOf(S.mon) + ' is above the prompt' + BAND_WAITS)
}

export async function paneCommand($, presentation) {
  if (S.paneOn) {
    S.paneOn = false
    await $.store.set('pane', false)
    await $.ui.close({ id: PANE_ID })
    leavePane($)
    if (S.bandSurface === 'desktop') return { text: nameOf(S.mon) + ' is back above the prompt' + BAND_WAITS }
    return { text: nameOf(S.mon) + ' is back above the prompt.' }
  }
  S.paneOn = true
  await $.store.set('pane', true)
  const opened = await openPane($)
  if (opened.isPlaced && S.bandSurface === 'desktop') await openReviewBehind($)
  if (!opened.isPlaced) return { text: nameOf(S.mon) + "'s pane is open but waits for a wider terminal. /pokemon pane brings it back to the band." }
  if (presentation?.isFullscreen === false) return { text: nameOf(S.mon) + ' moved to a pane above the prompt. It docks beside the transcript in the fullscreen layout. /pokemon pane brings it back to the band.' }
  return { text: nameOf(S.mon) + ' moved to a pane beside the transcript. /pokemon pane brings it back to the band.' }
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

// Every PANE_REFRESH_TICKS, what the tabs show that another session may write, and the
// settings as a sync may have changed them: the tabs draw again only once it changed, as
// each draw sends them all to the desktop anew. However quiet, they draw again every
// PANE_REDRAW_TICKS, for what time alone changes, as a day turning over.
const TAB_KEYS = ['stats', 'dex', 'bag', 'journal', 'quests', 'gyms', 'league', 'tradesOut', 'released', 'route', 'trip', 'tour', 'cardTheme', 'trainer', 'partyPicks', 'partyAgents', 'buddies', 'friends', 'giftCode', 'favorite', 'bonds', 'redeemed']
const PANE_REDRAW_TICKS = 60000 / TICK_MS
let tabsSeen = null
export async function refreshTabs($) {
  // The tabs open now, as the engine keeps them, should the desktop have gone and come back
  const open = (await $.ui.panes().catch(() => null))?.map((pane) => pane.id)
  if (open && JSON.stringify(open.toSorted()) !== JSON.stringify([...S.openTabs].sort())) S.openTabs = new Set(open)
  const seen = JSON.stringify(await Promise.all(TAB_KEYS.map((key) => $.store.get(key)))) + settingsText() + [...S.openTabs].sort().join()
  if (seen !== tabsSeen || S.tick % PANE_REDRAW_TICKS === 0) panesChanged()
  tabsSeen = seen
}
const paneKey = (e) => S.paneVersion + ' ' + e.props.bodyColumns + ' ' + e.props.scroll.bodyRows
export const heldPane = (e) => (S.paneTrees.get(e.requestId)?.key === paneKey(e) ? S.paneTrees.get(e.requestId).tree : null)
export function holdPane(elements, e, tree) {
  const held = debugCorner(elements, e, tree)
  S.paneTrees.set(e.requestId, { key: paneKey(e), tree: held })
  return held
}

// A tab's tree with a small DEBUG in its bottom left corner while debug is on, as the
// Pokémon tab has: the tab at least its rows tall, the rows the tree leaves pushing it down
export function debugCorner({ Box, Text }, e, tree) {
  if (!S.probe) return tree
  return Box({ flexDirection: 'column', minHeight: e.props.scroll.bodyRows, children: [tree, Box({ flexGrow: 1 }), Box({ paddingX: 2, children: [Text({ dimColor: true, children: ['DEBUG'] })] })] })
}

// A grid of pictures, across to a row: each cell an entry's picture over its lines. A row
// has one spot layer over it, which shows the alt of the cell under the pointer and takes a
// click, pressing <prefix>-pick-<key>: one Client a row, not one a cell, since the desktop
// drops every Client of the mod when one of many is slow to answer. The Pokédex and the box
// draw their mons so.
export function pictureGrid(elements, entries, across, prefix) {
  const { Box, Client, Svg, Text } = elements
  const share = Math.floor(100 / across)
  const cell = (m) =>
    Box({
      width: share + '%',
      flexDirection: 'column',
      paddingX: 1,
      children: [
        Svg({ source: m.svg, alt: m.alt }),
        ...m.lines.map((line) => Box({ justifyContent: 'center', children: [Text({ dimColor: true, children: [line] })] })),
      ],
    })
  const spots = (row) => row.map((m, i) => ({ press: prefix + '-pick-' + m.key, left: (i * share) / 100, right: ((i + 1) * share) / 100, card: [m.alt] }))
  const rows = []
  for (let i = 0; i < entries.length; i += across) {
    const row = entries.slice(i, i + across)
    const layer = clientsDown() ? [] : [Client({ key: clientKey(prefix + '-row-' + i / across), module: '../touch-client.js', width: '100%', height: '100%', props: { spots: spots(row) } })]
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
  return mons.filter((m) => (S.boxFilter !== 'ready' || canEvolveNow(m.name, bag)) && typed(m)).map((m) => {
    const marks = [m.name === S.mon && '★', buddyNamed(m.name) && '☆', !S.cozy && S.partyPicks?.includes(m.name) && '⚑', stats[m.name]?.everstone && '◆', canEvolveNow(m.name, bag) && '✨'].filter(Boolean).join('')
    return {
      key: m.name,
      alt: m.nickname ? m.nickname + ' (' + displayName(m.name) + ')' : displayName(m.name),
      svg: stillSvg(m.name, 'default'),
      lines: ['Lv. ' + m.level + (marks ? ' ' + marks : ''), hearts(m.friendship)],
    }
  })
}

// A caught mon's Pokédex entry, read from PokéAPI the first time it's opened and kept in
// the store after, while the pane says it's reading it
export async function readFlavor($, key) {
  if (S.flavorReading === key) return
  S.flavorReading = key
  try {
    const dex = await $.store.get('dex')
    const flavors = await $.store.get('dexFlavor')
    if (!isCaught(dex?.[key]) || typeof flavors?.[key] === 'string') return
    $.ui.invalidate('ui.render')
    const res = await fetchWithin($, 'https://pokeapi.co/api/v2/pokemon-species/' + dexNumber(key))
    const text = res.ok ? flavorFrom(JSON.parse(res.text)) : null
    if (!text) return
    const saved = await $.store.get('dexFlavor')
    await $.store.set('dexFlavor', { ...(saved && typeof saved === 'object' ? saved : {}), [key]: text })
  } finally {
    S.flavorReading = null
    panesChanged()
    $.ui.invalidate('ui.render')
  }
}

// The Pokédex pane's page as last turned to, fit mons at most, from the dex as saved by any
// session
export async function dexPaneProps($, fit) {
  const saved = await $.store.get('dex')
  const flavors = await $.store.get('dexFlavor')
  const flavorLine = (key) =>
    (flavors && typeof flavors[key] === 'string' ? flavors[key] : null) ??
    (S.flavorReading === key ? 'Reading its entry…' : "Its entry couldn't be read. Click it to try again.")
  const dex = saved && typeof saved === 'object' ? saved : {}
  const mapShown = S.mapOn && !S.cozy
  const page = dexPage(dex, fit, S.dexFirst, flavorLine, PAGE_BUDGET - (mapShown ? MAP_BUDGET : 0))
  S.dexFirsts = page.firsts
  S.dexFirst = page.firsts[page.page]
  // The mon of the day under the goals, its cell marked
  const now = await $.clock.now()
  const daily = dailyLine(dex, now)
  // Today's place and the mons of it still to catch, and the map of the routes once turned
  // on, but not in Cozy mode, which sets them aside
  const place = S.cozy ? null : placeLine(dex)
  const map = mapShown ? mapSvg(dex, { today: visitIndex(), next: nextPlaceIndex(), waiting: someoneAt, picked: S.travelPick ?? visitIndex() }) : null
  // Each type's species caught, as its Type Medal counts them, but not in Cozy mode
  const types = S.cozy ? null : typeMedals(dex)
  return { ...page, daily: monOfDay(dex, now), goals: daily ? [...page.goals, daily] : page.goals, place, map, types, dex }
}
