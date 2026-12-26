// The tabs beside the mon's pane on the desktop, drawn: What's new, the Garden, Settings, the
// Pokédex, the year in review, the Box, the Bag, and the Journal, most kept between redraws.

import { hasKey } from '../keyitems.js'
import { legendsCaught } from './legends.js'
import { buddyNamed } from '../buddy.js'
import { boxOf, CARD_KEYS, unlocksOf } from '../card.js'
import { dexKey, isCaught } from '../dex.js'
import { MON_TYPES, typesNow } from '../types.js'
import { SPRITES } from '../frames.js'
import { bagOf } from '../items.js'
import { cozyAside } from '../modes.js'
import { givenRumours, rumoursOf } from '../rumours.js'
import { filteredJournal, JOURNAL_FILTERS, journalDays, journalOf, journalPage, journalText } from '../journal.js'
import { andList, displayName } from '../names.js'
import { pagesWithin } from '../pages.js'
import { stillSvg } from '../paint.js'
import { cellLength, DEX_ORDER_WORDS, DEX_ORDERS, DEX_PLAIN, DEX_REGION_WORDS, DEX_REGIONS, DEX_SHINY, DEX_SHOW_WORDS, DEX_SHOWS, dexGrid, PAGE_BUDGET, pageFit, RESEARCH_ORDERS, RESEARCH_SHOWS } from '../pokedex.js'
import { BANNER_PIXELS, habitatBanner, habitatColor } from '../habitat-art.js'
import { DESKTOP_CELL_PX, PIXEL_PX } from '../constants.js'
import { evolvesNowInto, favoriteBerryOf, nameOf } from '../records.js'
import { puzzleHint, readerNow, readLine, riddlePlacesRead } from './ruinswork.js'
import { hasRunAway, isDead } from '../status.js'
import { MONS } from '../sprites.js'
import { S } from '../state.js'
import { asked } from './asks.js'
import { isOpen, shutReply } from '../trainerlevel.js'
import { labDataHeld, labData, labScreen, labText } from './labpane.js'
import { RANCH_SPECIES, ranchOpen } from '../ranch.js'
import { ranchPerks } from '../ranchlevel.js'
import { holdTab, oakNotesOf, roomUnderIntro } from './guide.js'
import { gymTileSvg, LEADER_SIZE, leaderSvg } from '../gym-art.js'
import { foeFor, gymsIn, LEAGUE_OPENS_AT, leagueIn, regionOf, titled, wonIn } from '../gyms.js'
import { JOHTO_LEAGUE_OPENS_AT, RED } from '../gyms-johto.js'
import { beforeAt, beforeLabel, groupsOf, headlineOf, NEWS, newsFitting, newsText, sinceNews } from '../news.js'
import { bagText, berryTitle, caughtLine, diaryLines, diplomaLine, monCard, panelWords, settingsText, shownBall } from '../texts.js'
import { caughtShiny, GLYPHS, hasGlyph, isFull, LETTERS, letterName, lettersCaught, PANELS, reportGlyphs } from '../unown.js'
import { panelCluesOf } from './unown.js'
import { letterKey } from '../unown-art.js'
import { PUZZLE_SIDE, RIDDLE_TRIES, spelled } from '../alph.js'
import { BASE, baseSvg, CAPITAL, capitalSvg, panelSvg, STONE, STONE_DARK, STONE_LIGHT, STONE_SHADE, tileSize, tileSvg } from '../alph-art.js'
import { elmMissed, elmPuzzleThanks, elmRiddleThanks, elmShows, panelWanted, puzzleShown, puzzleWhole, riddleClue, riddleShown } from './alph.js'
import { challengeView } from './challenges.js'
import { favoriteOf, newSpecies, yearPairs, yearText, yearTitle, yearView } from '../yearly.js'
import { labelRows } from './labelrows.js'
import { bagScreen } from './bagpane.js'
import { tradesSent } from './trading.js'
import { binTakes, daysLeft, releasedLevel, releasedOf } from './releasing.js'
import { NICKNAME_MAX } from '../commands.js'
import { labIsNew, LAB_OPTION, rowLines, RUINS_OPTION, ruinsIsNew } from './buttons.js'
import { registerSection, ruinsData, ruinsDataHeld, ruinsPicture, ruinsSection, ruinsText } from './ruinspane.js'
import { ruinsOpen } from '../ruins.js'
import { seeOptions } from './newoptions.js'
import { friendsScreen } from './friendspane.js'
import { boxesKept } from './gifting.js'
import { lookScreen } from './lookscreen.js'
import { ownCode } from './friending.js'
import { bondsOf, friendsOf } from '../friends.js'
import { thanksLine } from './kudos.js'
import { dayNumber, readCode } from '../mystery.js'
import { buttonsClient, clientKey, clientsDown, fieldClient, FRAME_GOLD, FRAME_GREY, FRAME_RED, FRAME_ROWS, radioButtons } from '../clients.js'
import { logOnce } from './errors.js'
import {
  BOX_ORDERS,
  boxEntries,
  dexPaneProps,
  heldPane,
  holdPane,
  JOURNAL_BUDGET,
  openJournalPane,
  pictureGrid,
  readTab,
  withGlint,
  sectionBreak,
  timeDrawFromNow,
  yearSave,
} from './panes.js'
import { lookedAt, ROOM_ASIDE, roomData, roomDataHeld, roomScreen, roomText } from './roompane.js'
import { adviceLine, bestPicks, challengeReady, fighter, gymRegion, gymsText, loadGyms, nextFoe, nextGymLine, onShowLine, prizeWords, topLevel } from './gyms.js'
import { orangeLines } from './islands.js'
import { isChampion, isJohtoChampion, loadLeague, rosterIn, runRegion, teamFixes, teamRows, teamShortfall } from './league.js'
import { redLine } from './red.js'
import { settingsScreen } from './settings.js'
import { canTravelTo, fastTravelOpen, journeyRegion, placeOpen, reachable, realPlaceIndex, REGIONS, regionPlaces, tripPlace } from '../routes.js'
import { mapPick, mapRegion, placeClear, regionMap } from './mapview.js'
import { departed, ELM_STARTERS, goldSilver } from '../johto.js'
import { ORANGE_CREW } from '../gyms-orange.js'
import { crewWon, islandsKnown, orangeChampion } from '../orange.js'
import { canDepart, starterWaits } from './departing.js'
import { aquaPicture, johtoIntroOpen, johtoIntroScreen, johtoIntroText } from './johtointro.js'
import { mapLegendSvg, mapSize, mapSpots } from '../map-art.js'
import { foggedDetails, placeDetails, placeLine } from '../ahead.js'
import { saveHealth } from './checkup.js'
import { partyScreen, partyWork } from './partypane.js'
import { centerOn, centerRoles } from './centerwork.js'
import { dojoOn, dojoSection, dojoText, traineeLine } from './dojowork.js'
import { partyText } from './teams.js'
import { loadPartyPicks } from './loading.js'
import { inParty } from '../team.js'
import { bagNow, shownBag } from './bag.js'
import { cardScreen } from './cardpane.js'
import { tabFold } from './folds.js'
import { travelShut } from './routing.js'
import { itemName, t, typeName } from '../i18n.js'
import { hasItemIcon, itemSvg } from '../item-icons.js'
import { nearestTask, researchHead, researchOn, REVEALS, taskParts } from '../research.js'
import { dexMovePicture } from './dexmove.js'
import { SIGNATURE_MOVES } from '../moves.js'
import { buttonCells, cellsOf, wrapLines } from '../cells.js'
import { dayKey, fullDate } from '../dates.js'
import { BAG_PANE_ID, BOX_PANE_ID, CARD_PANE_ID, DEX_PANE_ID, ELM_PANE_ID, FRIENDS_PANE_ID, GARDEN_PANE_ID, GYMS_PANE_ID, JOHTO_PANE_ID, JOURNAL_PANE_ID, LAB_PANE_ID, LOOK_PANE_ID, MAP_PANE_ID, NEWS_PANE_ID, PARTY_PANE_ID, ROOM_PANE_ID, SETTINGS_PANE_ID, YEAR_PANE_ID } from './paneids.js'
import { gardenData, gardenPane, gardenText } from './gardenpane.js'
import { BAG_KEY, BONDS_KEY, CARD_SEEN_KEY, DEX_KEY, FAVORITE_KEY, FRIENDS_KEY, GIFT_CODE_KEY, JOURNAL_KEY, OAK_NOTES_KEY, RUMOURS_KEY, STATS_KEY } from '../storekeys.js'

// A leader's picture in the Gyms tab, as big as Professor Oak in the welcome, and the shade
// of a mon of theirs not seen yet, as the Pokédex draws one
const LEADER_TAB_PX = 4
// A stage done, every badge won or the Champion beaten, is drawn small, each named alone, so what
// comes next stands out: as many across as the columns give a name its own line, DONE_CELL_COLUMNS
// each, DONE_ACROSS at most, and never fewer than while it was ahead
const DONE_ACROSS = 8
const DONE_CELL_COLUMNS = 11
const doneAcross = (columns, ahead) => Math.max(ahead, Math.min(DONE_ACROSS, Math.floor(columns / DONE_CELL_COLUMNS)))
const UNSEEN = 0x4a4a5a
// How many codes sent lately the Box tab shows
const SENT_SHOWN = 5
// The characters a box page's pictures may take: the Pokédex's, less what the box draws
// under them that the Pokédex doesn't, the card, quests, trades, and the release bin
const BOX_BUDGET = PAGE_BUDGET - 10000

// The frame of the headline of an update that brought something big
const FRAME_FEATURE = '#6fa8dc'
// The frame of a headline by its update's rank, and whether its words take the frame's color
const RANK_FRAMES = { 1: { color: FRAME_GREY, style: 'round', tinted: false }, 2: { color: FRAME_FEATURE, style: 'round', tinted: true }, 3: { color: FRAME_GOLD, style: 'double', tinted: true } }

// A section's title, bold in capitals, as the Settings tab's are
const heading = ({ Text }, words) => Text({ bold: true, children: [words.toUpperCase()] })

// The fight to take on next, in a gold frame of its own over the rest: which it is, its type
// and prize or when it opens, its button once you can take it on, and how the mon on show
// would fare
// The challenges of Trainer Lv. 10, under the Plateau, as challengeView has them: a button for
// each rematch open today and those won today named, and the Battle Tower, its best streak, and
// the run on with the trainer it brings next
function challengeSection(elements, view) {
  if (!view) return []
  const { Text } = elements
  const rematches =
    view.all.length === 0
      ? [Text({ dimColor: true, children: [t("A leader you beat takes a rematch here, once a day; the Plateau's once you are Champion.")] })]
      : [
          Text({ dimColor: true, children: [t('Their mons fully evolved at Lv. {level}, once a day each, for an item.', { level: view.level })] }),
          view.open.length > 0
            ? buttonsClient(elements, 'rematches', view.open.map((g) => ({ key: 'rematch-' + g.key, label: '⚔️ ' + titled(g), frame: FRAME_GREY })))
            : Text({ children: [t('Every rematch won today. Back tomorrow.')] }),
          ...(view.done.length > 0 && view.open.length > 0 ? [Text({ dimColor: true, children: [t('Won today: {trainers}.', { trainers: andList(view.done.map(titled)) })] })] : []),
        ]
  const run = view.next
    ? [
        Text({ children: [t('On a streak of {n}. Next: {trainer}, their mons at Lv. {level}.', { n: view.tower.run.streak, trainer: titled(view.next), level: view.next.team[0][1] })] }),
        buttonsClient(elements, 'tower', [
          { key: 'tower-next', label: t('🗼 Next battle'), variant: 'primary', frame: FRAME_GOLD },
          { key: 'tower-leave', label: t('Leave the Tower'), frame: FRAME_GREY },
        ]),
      ]
    : [buttonsClient(elements, 'tower', [{ key: 'tower-next', label: t('🗼 Enter the Tower'), variant: 'primary', frame: FRAME_GOLD }])]
  // Folded, the rematches open today counted in the title, and a run on at the Tower kept in view
  const tower = Text({ dimColor: true, children: [t('Battle after battle, each trainer a level stronger, till one is lost: an item every 7 wins. Best streak {best}, in {runs} runs.', { best: view.tower.best, runs: view.tower.runs })] })
  return [
    tabFold(elements, { name: 'gyms-rematches', framed: true, title: t('⚔️ REMATCHES') + (view.open.length > 0 ? ' · ' + t('{n} open today', { n: view.open.length }) : '') }, rematches),
    view.next ? tabFold(elements, { name: 'gyms-tower', framed: true, title: t('🗼 BATTLE TOWER'), always: run }, [tower]) : tabFold(elements, { name: 'gyms-tower', framed: true, title: t('🗼 BATTLE TOWER') }, [tower, ...run]),
  ]
}

// Once Champion, between runs, the Plateau in a short frame of its own: the button to run it
// again, or what your team still lacks for it, with the buttons that fix that
function championCard(elements, ready, region) {
  const { Box, Text } = elements
  const lacks = teamShortfall(region)
  const fixes = lacks ? teamFixes(region) : []
  return Box({
    flexDirection: 'column',
    alignItems: 'center',
    gap: 1,
    borderStyle: 'round',
    borderColor: FRAME_GOLD,
    paddingX: 2,
    children: [
      Text({ bold: true, color: FRAME_GOLD, children: [t('🏆 Champion · the Plateau waits for another run').toUpperCase()] }),
      ...(ready ? [buttonsClient(elements, 'gym-tab', [{ key: 'gym-challenge', label: t('🏆 Face {leader}', { leader: ready.leader }), frame: FRAME_GOLD }])] : []),
      ...(lacks ? [Text({ dimColor: true, children: [lacks] })] : []),
      ...(fixes.length > 0 ? [buttonsClient(elements, 'league-fixes', fixes.map((f) => ({ ...f, frame: FRAME_GREY })))] : []),
    ],
  })
}

// Johto, atop the tab while it waits, in a double gold frame: its title on gold across it, the
// S.S. Aqua at sea, its waves rolling, and once Champion, Professor Elm's word and the button that
// opens the Johto tab, where setting off is decided; once the ship has sailed, his three to pick
// from till you do. The picture within the frame's columns.
const AQUA_FRAME_COLUMNS = 6
function johtoBanner(elements, columns) {
  const { Box, Text } = elements
  const picking = starterWaits()
  const buttons = picking
    ? ELM_STARTERS.map((key) => ({ key: 'johto-starter-' + key, label: displayName(key), variant: 'primary', frame: FRAME_GOLD }))
    : [{ key: 'johto-go', label: t('⛵ Open Johto'), variant: 'primary', frame: FRAME_GOLD }]
  const words = picking
    ? t('Professor Elm waits in his lab in New Bark Town with three Pokémon, and one is yours to keep.')
    : t('Professor Elm calls from New Bark Town, in Johto to the west: a hundred Pokémon not seen in Kanto live there. Your S.S. Aqua Ticket takes you.')
  return Box({
    flexDirection: 'column',
    alignItems: 'center',
    gap: 1,
    borderStyle: 'double',
    borderColor: FRAME_GOLD,
    paddingX: 2,
    paddingBottom: 1,
    children: [
      Box({ width: '100%', justifyContent: 'center', backgroundColor: FRAME_GOLD, children: [Text({ bold: true, color: 'inverseText', children: ['  ' + t(picking ? "🧪 Professor Elm's Pokémon" : '⛵ Johto waits').toUpperCase() + '  '] })] }),
      aquaPicture(elements, columns - AQUA_FRAME_COLUMNS),
      Text({ children: [words] }),
      buttonsClient(elements, 'johto', buttons, 'spread'),
    ],
  })
}

function challengeCard(elements, coming, ready) {
  const { Box, Text } = elements
  const region = regionOf(coming)
  const gyms = gymsIn(region)
  const gym = gyms.includes(coming)
  const which = gym
    ? t('🏟  Gym {n} of {total} · {leader}', { n: gyms.indexOf(coming) + 1, total: gyms.length, leader: coming.leader })
    : t('🏆  Indigo Plateau · {n} of {total} · {leader}', { n: leagueIn(region).next + 1, total: rosterIn(region).length, leader: coming.leader })
  const button = ready ? [buttonsClient(elements, 'gym-tab', [{ key: 'gym-challenge', label: t(gym ? '🏟 Challenge {leader}' : '🏆 Face {leader}', { leader: ready.leader }), variant: 'primary', frame: FRAME_GOLD }])] : []
  return Box({
    flexDirection: 'column',
    alignItems: 'center',
    gap: 1,
    borderStyle: 'round',
    borderColor: FRAME_GOLD,
    paddingX: 2,
    paddingY: 1,
    children: [
      Text({ bold: true, color: FRAME_GOLD, children: [which.toUpperCase()] }),
      Text({ dimColor: true, children: [nextGymLine(coming)] }),
      ...button,
      Text({ children: [onShowLine(coming)] }),
    ],
  })
}

// The Legend Radar's legends, each with where and when it may come, under a title that folds them
// away, as they start
function legendSection(elements, rows, dex) {
  const { Box, Text } = elements
  const fold = buttonsClient(elements, 'dex-legends-fold', [{ key: 'dex-legends-fold', label: (S.dexLegendsOpen ? '▾ ' : '▸ ') + t('Legends: {caught} of {total} caught', { caught: legendsCaught(dex), total: rows.length }), plain: true, bold: true }])
  if (!S.dexLegendsOpen) return [framed(elements, [fold])]
  return [framed(elements, [fold, Box({ flexDirection: 'column', paddingLeft: 2, children: rows.map((line) => Text({ children: [line] })) })])]
}

// The Unown Report under Unown's entry, and in the Ruins' tab: every letter, those caught in their
// colors, a shiny one in its own marked ✨, a click on one showing it on your Unown, framed in gold,
// those still to catch in shadow, and the panels' clues; the 26 nine a row, with ! and ? seven
const REPORT_ACROSS = { [LETTERS.length]: 9, [GLYPHS.length]: 7 }
const REPORT_PX = 3
const REPORT_SHADE = 0x4a4a5c
// A letter's picture, in its colors, shiny or not, or in shadow while it isn't lit
function letterPicture(letter, lit, variant = 'default') {
  const key = letterKey(letter)
  return { svg: stillSvg(key, variant, lit ? null : REPORT_SHADE), size: [SPRITES[key].width * REPORT_PX, SPRITES[key].height * REPORT_PX] }
}
// Its head: the letters caught of all, ✓ once the 26 are in
function reportHead(report) {
  return '🗿 ' + t('Unown Report: {n} of {total} letters', { n: lettersCaught(report), total: reportGlyphs(report).length }) + (isFull(report) ? ' ✓' : '')
}
// Its clicks posted under prefix, and head, given, in place of the bold one
function unownReport(elements, clues, prefix, head) {
  const { Text } = elements
  const report = S.unownPreview ?? S.unown
  const preview = S.unownPreview !== null
  const cell = (letter) => {
    const caught = hasGlyph(report, letter)
    const shiny = caughtShiny(report, letter)
    return { key: letter, ...letterPicture(letter, caught, shiny ? 'shiny' : 'default'), alt: letterName(letter), lines: [letter.toUpperCase() + (shiny ? ' ✨' : '')], off: preview || !caught, ...(letter === report.shown ? { frame: FRAME_GOLD } : {}) }
  }
  const glyphs = reportGlyphs(report)
  return [framed(elements, [
    head ?? Text({ bold: true, children: [reportHead(report)] }),
    pictureGrid(elements, glyphs.map(cell), REPORT_ACROSS[glyphs.length], prefix),
    ...PANELS.map((panel) => Text({ dimColor: true, children: [panelWords(panel, clues)] })),
    Text({ dimColor: true, children: [preview ? 'A preview, nothing saved: /pokemon unown preview off ends it.' : t('Click a letter you caught, and your Unown shows it.')] }),
  ], isFull(report) ? FRAME_GOLD : 'inactive')]
}
// In the Ruins' tab, folded under its head until clicked open
function ruinsReport(elements, clues) {
  const label = (S.ruinsReportOpen ? '▾ ' : '▸ ') + reportHead(S.unownPreview ?? S.unown)
  const fold = buttonsClient(elements, 'ruins-report-fold', [{ key: 'ruins-report-fold', label, plain: true, bold: true }])
  return S.ruinsReportOpen ? unownReport(elements, clues, 'ruins-unown', fold) : [framed(elements, [fold])]
}

// Professor Elm's riddle in his tab once taken on: the name in Unown, the letters caught in their
// colors and the rest in shadow, his clue, and a field to read it in; then, read or tried out,
// the name whole and his thanks
const hex = (color) => '#' + color.toString(16).padStart(6, '0')
const SANDSTONE = hex(STONE)
// What a reader at the Ruins read or points at, framed in its color
const HINT_FRAME = 'suggestion'
function riddleSection(elements, riddle) {
  const { Text } = elements
  const done = riddle.solved || riddle.tries >= RIDDLE_TRIES
  // The letters a reader at the Ruins read lit too, framed in its color
  const read = done ? [] : riddlePlacesRead(riddle)
  const glyph = (letter, i) => {
    const lit = done || Boolean(S.unown.caught[letter]) || read.includes(i)
    const shown = lit ? letter.toUpperCase() : '?'
    return { key: String(i), ...letterPicture(letter, lit), alt: shown, lines: [shown], off: true, ...(read.includes(i) ? { frame: HINT_FRAME } : {}) }
  }
  const letters = [...spelled(riddle.mon).toLowerCase()]
  const head = Text({ bold: true, children: ['🗿 ' + t("Professor Elm's riddle")] })
  const word = pictureGrid(elements, letters.map(glyph), letters.length, 'elm-riddle')
  if (done) return [framed(elements, [head, word, ...elmSays(elements, elmRiddleThanks(riddle), 'elm-riddle-close')], riddle.solved ? FRAME_GOLD : SANDSTONE)]
  return [framed(elements, [
    head,
    word,
    Text({ children: [riddleClue(riddle)] }),
    ...(read.length > 0 ? [Text({ children: [readLine(read.length)] })] : []),
    ...(elmMissed(riddle) ? elmSays(elements, elmMissed(riddle)) : []),
    fieldClient(elements, { key: 'unownRead', icon: '🗿', placeholder: t('The name, as you read it'), button: t('🔍 Read'), command: t('/pokemon unown read <name> answers it.') }),
    Text({ dimColor: true, children: [t('Tries left this week: {n}.', { n: RIDDLE_TRIES - riddle.tries })] }),
  ], SANDSTONE)]
}
// Elm's words in his tab, and the button that says goodbye to him, if one is given
function elmSays(elements, words, close = null) {
  const { Text } = elements
  return [
    Text({ bold: true, children: [t('Professor Elm')] }),
    Text({ italic: true, children: ['“' + words + '”'] }),
    ...(close ? [buttonsClient(elements, close, [{ key: close, label: t('👋 Bye, Professor!'), frame: FRAME_GREY }])] : []),
  ]
}

// A panel's puzzle in his tab once taken on, within columns: its tiles to slide back with the
// picture whole beside them, then, whole again, the letters it may call, and once one is picked his
// thanks
// A tile drawn about TILE_PX across in whole pixels of its own, and its cell square: as wide as the
// tile and its padding and border, a column each side, as it is tall with its border's two lines,
// the grid wide enough for its cells at the share of it each gets; the picture whole as wide as the
// grid beside it, PICTURE_GAP columns off, where there's room, else about half the tiles' size under it
const TILE_PX = 56
const CELL_EDGES_PX = 2 * DESKTOP_CELL_PX + 2 * DESKTOP_CELL_PX
const CELL_SHARE = Math.floor(100 / PUZZLE_SIDE) / 100
const PICTURE_GAP = 2
function puzzleSection(elements, puzzle, columns) {
  const { Box, Svg, Text } = elements
  const head = Text({ bold: true, children: ['🧩 ' + t('The {panel} panel', { panel: displayName(puzzle.panel) })] })
  if (!puzzle.solved) {
    const side = tileSize(puzzle.panel)
    const px = Math.max(1, Math.round(TILE_PX / side))
    // The tiles a reader at the Ruins points at framed in its color
    const hint = puzzleHint(puzzle.tiles)
    const tile = (tile, at) => ({ key: String(at), svg: tileSvg(puzzle.panel, tile), alt: tile === 0 ? t('The gap') : t('Tile {n}', { n: tile }), size: [side * px, side * px], lines: [], off: tile === 0, frame: hint.includes(tile) ? HINT_FRAME : FRAME_GREY })
    const gridColumns = Math.ceil((side * px + CELL_EDGES_PX) / CELL_SHARE / DESKTOP_CELL_PX)
    const big = Math.floor((gridColumns * DESKTOP_CELL_PX) / (PUZZLE_SIDE * side))
    const beside = big >= 1 && columns >= 2 * gridColumns + PICTURE_GAP
    const whole = PUZZLE_SIDE * side * (beside ? big : Math.max(1, Math.round(px / 2)))
    const grid = Box({ width: gridColumns, flexShrink: 0, children: [pictureGrid(elements, puzzle.tiles.map(tile), PUZZLE_SIDE, 'elm-tile')] })
    const picture = [Text({ dimColor: true, children: [t('Whole, it looks like this:')] }), Svg({ source: panelSvg(puzzle.panel), alt: displayName(puzzle.panel), width: whole, height: whole })]
    return [framed(elements, [
      head,
      Text({ dimColor: true, children: [t('Click a tile beside the gap to slide it in. Moves: {n}', { n: puzzle.moves })] }),
      ...(hint.length > 0 ? [Text({ children: ['🔮 ' + t(hint.length > 1 ? '{name} points at the next two tiles to slide, framed.' : '{name} points at the next tile to slide, framed.', { name: nameOf(readerNow()) })] })] : []),
      ...(beside ? [Box({ flexDirection: 'row', gap: PICTURE_GAP, children: [grid, Box({ flexDirection: 'column', width: gridColumns, flexShrink: 0, children: picture })] })] : [grid, ...picture]),
    ], SANDSTONE)]
  }
  if (puzzle.picked || puzzleWhole(puzzle)) return [framed(elements, [head, ...elmSays(elements, elmPuzzleThanks(puzzle), 'elm-puzzle-close')], FRAME_GOLD)]
  return [framed(elements, [
    head,
    Text({ children: [t('Whole again! Moves: {n}. The panel calls one of its letters: pick it.', { n: puzzle.moves })] }),
    buttonsClient(elements, 'elm-letters', panelWanted(puzzle).map((letter) => ({ key: 'elm-letter-' + letter, label: letterName(letter), frame: FRAME_GREY }))),
  ], FRAME_GOLD)]
}

// The Ruins of Alph about his tab: their scene over it all, and a low column either side of the
// sections, its shaft fluted and as tall as they are, while the pane is wide enough to spare them
// beside the widest puzzle
const COLUMN_PX = 2
const COLUMNS_FROM = 60
// A low column's width, in the pane's columns
const RUIN_COLUMNS = (CAPITAL[0] * COLUMN_PX) / DESKTOP_CELL_PX
// The columns within a section's frame, its border and padding two a side, the ruins' columns and
// their gaps beside it while they show
const FRAME_EDGES = 4
const sectionColumns = (bodyColumns) => (bodyColumns < COLUMNS_FROM ? bodyColumns - 2 : bodyColumns - 2 * RUIN_COLUMNS - 2) - FRAME_EDGES
const FLUTES = [STONE_LIGHT, STONE, STONE_SHADE, STONE_DARK].map(hex)
function ruins(elements, scene, sections, bodyColumns) {
  const { Box, Svg } = elements
  const body = Box({ flexDirection: 'column', flexGrow: 1, flexShrink: 1, gap: 1, children: sections })
  if (bodyColumns < COLUMNS_FROM) return Box({ flexDirection: 'column', gap: 1, paddingX: 1, children: [scene, body] })
  const piece = (source, [width, height]) => Svg({ source, alt: '', width: width * COLUMN_PX, height: height * COLUMN_PX })
  const column = (key) => Box({
    key,
    flexDirection: 'column',
    flexShrink: 0,
    width: RUIN_COLUMNS,
    children: [piece(capitalSvg(), CAPITAL), Box({ flexGrow: 1, flexDirection: 'row', paddingX: 1, children: FLUTES.map((color, i) => Box({ key: String(i), flexGrow: 1, backgroundColor: color })) }), piece(baseSvg(), BASE)],
  })
  return Box({ flexDirection: 'column', gap: 1, children: [scene, Box({ flexDirection: 'row', gap: 1, children: [column('left'), body, column('right')] })] })
}

// The Pokédex's species caught of each type, as a bar and a count beside its Type Medal, under
// a title that folds them away, as they start
const TYPE_BAR = 12
const MEDAL_MARKS = { bronze: '🥉', silver: '🥈', gold: '🥇' }
function typeProgress(elements, types) {
  const { Box, Text } = elements
  const caught = types.filter((t) => t.caught === t.total).length
  const fold = buttonsClient(elements, 'dex-types-fold', [{ key: 'dex-types-fold', label: (S.dexTypesOpen ? '▾ ' : '▸ ') + t('By type: {caught} of {total} complete', { caught, total: types.length }), plain: true, bold: true }])
  if (!S.dexTypesOpen) return [framed(elements, [fold])]
  const width = Math.max(...types.map((t) => cellsOf(typeName(t.type)))) + COLUMN_GAP
  const row = (t) => {
    const filled = Math.round((t.caught / t.total) * TYPE_BAR)
    return Box({
      flexDirection: 'row',
      gap: 1,
      children: [
        Box({ width, flexShrink: 0, children: [Text({ children: [typeName(t.type)] })] }),
        Text({ color: 'success', children: ['■'.repeat(filled)] }),
        Text({ dimColor: true, children: ['□'.repeat(TYPE_BAR - filled) + ' ' + t.caught + '/' + t.total] }),
        ...(t.tier ? [Text({ children: [MEDAL_MARKS[t.tier]] })] : []),
      ],
    })
  }
  return [framed(elements, [fold, ...types.map(row)])]
}

// The cells a column's words are given past their own: the desktop draws them in a font of its own,
// and an emoji wider than counted
const COLUMN_GAP = 2
// What the Pokédex's grid says with no kind to show, by what it shows
const EMPTY_WORDS = { missing: 'Every kind is caught!', unresearched: 'Every kind seen is researched!', researched: 'None researched yet.' }
// A section of the Pokédex's under a mon's cells, in a frame of its own
const framed = ({ Box }, children, color = 'inactive') => Box({ flexDirection: 'column', borderStyle: 'round', borderColor: color, paddingX: 1, children })

// A kind's research: its level, bold, then each task in a row, its words in a column as wide as the
// widest, so the tiers' dots of every task start at the same place
function researchSection(elements, research) {
  const { Box, Text } = elements
  const parts = research.tasks.map((task) => taskParts(task, research.key))
  const width = Math.max(...parts.map((part) => cellsOf(part.label))) + COLUMN_GAP
  // In a pane too narrow for it the words' column gives way, wrapping, rather than the row running
  // past its edge
  const row = ({ label, dots, count }) =>
    Box({ flexDirection: 'row', gap: 1, children: [Box({ width, children: [Text({ children: [label] })] }), Text({ children: [dots] }), Text({ dimColor: true, children: [count] })] })
  const next = nearestTask(research)
  const hint = next ? [Text({ dimColor: true, children: ['➜ ' + t('Next: {task}, {n} to go', { task: taskParts(next.task, research.key).label, n: next.left })] })] : []
  return framed(elements, [Text({ bold: true, children: [researchHead(research)] }), ...revealed(elements, research), ...parts.map(row), ...hint])
}

// What the research shows of a kind by its level, as REVEALS has it
function revealed(elements, research) {
  const { Box, Svg, Text } = elements
  const key = research.key
  const berry = research.level >= REVEALS.berry ? [Text({ children: ['🍓 ' + t('Favorite berry: {berry}', { berry: berryTitle(favoriteBerryOf(key)) })] })] : []
  const move = research.level >= REVEALS.signature
    ? [
        Box({ flexDirection: 'row', gap: 1, alignItems: 'center', flexWrap: 'wrap', children: [Text({ children: ['💥 ' + t('Signature move: {move}', { move: SIGNATURE_MOVES[key] })] }), buttonsClient(elements, 'dex-move', [{ key: 'dex-move', label: t('▶ Show it'), frame: FRAME_GREY }])] }),
        ...dexMovePicture(elements, key),
      ]
    : []
  const note = research.note ? [Text({ children: ['📝 ' + research.note] })] : []
  const scale = SHINY_PX / SPRITES[key].height
  const shiny = research.done
    ? [Box({ flexDirection: 'row', gap: 1, alignItems: 'center', children: [Svg({ source: stillSvg(key, 'shiny'), alt: t('Shiny {name}', { name: displayName(key) }), width: Math.round(SPRITES[key].width * scale), height: SHINY_PX }), Text({ children: [t('✨ Its shiny colors')] })] })]
    : []
  return [...berry, ...move, ...note, ...shiny]
}
const SHINY_PX = 48

// The map as wide as the pane has room for, under a region that names the place under the
// pointer and picks the one clicked, laid over it as the Pokédex's grid lays its spots, and
// what its marks mean under it, under a title that folds them away, as they start. Once you set
// off for Johto, a choice of Johto or Kanto over it.
function mapElement(elements, source, tab) {
  const { Box, Client, Svg } = elements
  const region = mapRegion()
  const spots = mapSpots(placeClear, region).map(({ i, ...spot }) => ({ ...spot, press: 'travel-pick-' + i }))
  const [width, height] = mapSize(region)
  const props = { spots, aspect: height / width, debug: Boolean(S.probe) }
  const layer = clientsDown() ? [] : [Client({ key: clientKey('map-spots-' + tab + '-' + region), module: '../map-client.js', width: '100%', height: '100%', props })]
  const map = Box({ flexDirection: 'column', position: 'relative', children: [Svg({ source, alt: t(region === 'kanto' ? 'Map of Kanto' : 'Map of Johto') }), Box({ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, children: layer })] })
  const regions = departed() ? [buttonsClient(elements, 'travel-region-' + tab, [{ group: radioButtons(['johto', 'kanto'].map((name) => ({ key: 'travel-region-' + name, label: REGIONS[name].name })), 'travel-region-' + region) }])] : []
  const fold = buttonsClient(elements, 'dex-legend-fold-' + tab, [{ key: 'dex-legend-fold', label: (S.mapLegendOpen ? '▾ ' : '▸ ') + t('What the marks on the map mean'), plain: true, bold: true }])
  const legend = S.mapLegendOpen ? [Svg({ source: mapLegendSvg(hasKey('radar'), region), alt: t('What the marks on the map mean') })] : []
  return Box({ flexDirection: 'column', children: [...regions, map, fold, ...legend] })
}

// Under the map the card of the place clicked on it, today's at first, and Fast Travel set
// apart, columns wide
function travelSection(elements, dex, tab, columns) {
  const { Box, Text } = elements
  const region = mapRegion()
  const journey = region === journeyRegion() ? realPlaceIndex() : -1
  const pick = mapPick()
  const card = pick === -1 ? [] : [placeCard(elements, placeClear(pick) ? placeDetails(pick, dex, region) : foggedDetails(pick, region))]
  return [
    Text({ dimColor: true, children: [t('A click on a place shows its card here, ringed in white on the map.')] }),
    ...card,
    sectionBreak(elements, t('✈ FAST TRAVEL'), columns),
    ...travelLines(elements, { region, pick, journey }, tab),
  ]
}

// A place's card: its title, its mons caught and those missing, each on a line of its own, the
// missing in the gold of what's still to do, or none missing in green, and its notes dim
function placeCard({ Box, Text }, { title, caught, missing, complete, notes }) {
  return Box({
    flexDirection: 'column',
    borderStyle: 'round',
    borderColor: FRAME_GREY,
    paddingX: 1,
    children: [
      Text({ bold: true, children: [title] }),
      Text({ color: 'success', children: [caught] }),
      Text({ color: complete ? 'success' : 'warning', children: [missing] }),
      ...notes.map((note) => Text({ dimColor: true, children: [note] })),
    ],
  })
}

// Fast Travel: when it opens, while closed; a trip today with its button back; or a button to
// go to the place picked. On the map of the region the journey isn't in, a place worked a day at
// there has a button that takes the journey back there for good too.
function travelLines(elements, { region, pick, journey }, tab) {
  const { Text } = elements
  const home = region === journeyRegion()
  const place = regionPlaces(region)[pick]
  const stay = !home && place && reachable(region, pick) && placeOpen(place) ? [buttonsClient(elements, 'travel-stay-' + tab, [{ key: 'travel-stay', label: t(region === 'kanto' ? '🏠 Back to Kanto for good' : '⛵ Back to Johto for good'), frame: FRAME_GREY }])] : []
  const away = home ? [] : [Text({ dimColor: true, children: [t(region === 'kanto' ? 'A day trip here, and the journey goes on in Johto the next day of work where it was; back for good, it goes on in Kanto from here, and Johto waits for you the same way.' : 'A day trip here, and the journey goes on in Kanto the next day of work where it was; back for good, it goes on in Johto from here, and Kanto waits for you the same way.')] })]
  if (home && !fastTravelOpen()) return [Text({ dimColor: true, children: [travelShut()] })]
  const trip = tripPlace()
  if (trip) {
    // The journey has no place yet the day it reaches a new region, before its first turn of work
    const here = regionPlaces()[realPlaceIndex()]
    const words = { trip: trip.icon + ' ' + trip.name, journey: here ? here.icon + ' ' + here.name : null }
    return [
      Text({ children: [here ? t('On a trip to {trip} today: its wild Pokémon and fishing, and the story and the errands waiting there. The journey waits at {journey}.', words) : t('On a trip to {trip} today: its wild Pokémon and fishing, and the story and the errands waiting there.', words)] }),
      buttonsClient(elements, 'travel-back-' + tab, [{ key: 'travel-back', label: t('↩ Back to the journey'), frame: FRAME_GREY }]),
      ...stay,
    ]
  }
  if (S.trip?.day === dayKey(S.nowMs)) return [Text({ dimColor: true, children: [t("Today's trip is over. Another tomorrow.")] }), ...stay]
  return [
    Text({ dimColor: true, children: [t("Once a day, travel to a place you've worked a day at; the others are pale on the map. Its wild Pokémon, fishing, story, and errands are yours till the day ends.")] }),
    ...away,
    ...(place && pick !== journey && canTravelTo(region, pick) ? [buttonsClient(elements, 'travel-go-' + tab, [{ key: 'travel-go', label: t('✈ Travel to {place}', { place: place.name }), variant: 'primary', frame: FRAME_GOLD }])] : []),
    ...stay,
  ]
}

const HEALTH_MS = 60 * 1000

// The save as the Card tab shows it, the keys it reads read together; while a gesture of your
// trainer or a flourish of your partner plays, the one read as it started, kept till a press or
// a refresh moves the panes' version on, as only their frames change
async function cardSave($) {
  const playing = Boolean(S.cardGesture || S.cardFlourish)
  if (playing && S.cardHeld?.version === S.paneVersion) return S.cardHeld.save
  const values = await Promise.all(CARD_KEYS.map((key) => $.store.get(key)))
  const save = Object.fromEntries(CARD_KEYS.map((key, i) => [key, values[i]]))
  // A save meeting the sections' ✨ first has seen all it unlocked till then
  if (!Array.isArray(save.cardSeen)) {
    save.cardSeen = unlocksOf(save)
    await $.store.set(CARD_SEEN_KEY, save.cardSeen)
  }
  S.cardHeld = playing ? { version: S.paneVersion, save } : null
  return save
}

// A tab's tree kept for its next draw, with, the first time it opens in a save the guide
// started, a framed line atop it on what it is for and its Got it
// By habitat, the header's row, its scenery's two, the gap under them, and the frame's top and
// bottom rows; and the frame's two sides, beside the grid
const HABITAT_ROWS = 6
// The Pokédex's button to the Lab, framed, and the gap under it
const DEX_LAB_ROWS = 1 + FRAME_ROWS + 1
const HABITAT_FRAME_COLUMNS = 2
const BANNER_SPARE_COLUMNS = 4
// A habitat's scenery, a strip two lines tall across the tab, as the band's scenery draws a place,
// named, as the desktop draws no picture without its words
function habitatStrip({ Svg }, habitat, columns) {
  const width = Math.max(1, columns - BANNER_SPARE_COLUMNS) * DESKTOP_CELL_PX
  return Svg({ source: habitatBanner(habitat.key, width / PIXEL_PX), alt: habitat.icon + ' ' + t(habitat.name), width, height: BANNER_PIXELS * PIXEL_PX })
}

export function registerTabs(on) {
  // The berry garden: its scene, its plots, planting and picking with auto garden off, and its
  // helpers, as play/gardenpane.js draws them
  on('ui.render', { component: 'Pane', requestId: GARDEN_PANE_ID }, async ($, e, next) => {
    await readTab($, e.requestId)
    const elements = $.ui.resolve(e)
    const { Text } = elements
    if (S.cozy) return Text({ children: [cozyAside('The garden and its berries').text] })
    if (!isOpen('garden')) return Text({ children: [shutReply('garden').text] })
    // A redraw with nothing changed sent as it was, the garden not read
    const held = e.surface === 'desktop' ? heldPane(e) : null
    if (held) return held
    const data = await gardenData($)
    if (e.surface !== 'desktop') return Text({ children: [gardenText(data, S.autoGarden)] })
    return holdTab(elements, e, gardenPane(elements, data, e.props.bodyColumns - 2))
  })

  // The gyms of a region, Kanto's or Johto's as the switch on top picks once you set off for
  // Johto: the next gym's leader in pixels, saying their piece, what the gym is and when
  // it opens, the types strong and weak against it, your best mons for it with a button to
  // show each, how the one on show would fare, and the Challenge button once you can take it
  // on; then each gym as its leader with the badge at their feet, in colors once won and
  // grey, a secret, till then. Under them the Indigo Plateau: its five trainers, grey till
  // all eight badges are won, the run so far, and the Hall of Fame. With the badges won, the
  // Plateau's next trainer is the one shown on top, as a gym's leader is. Johto's Champion
  // sees Mt. Silver under them, where Red waits, and Kanto's, once set sail for the Orange
  // Islands, the Orange Crew, a trial's button taking the Challenge button's place.
  on('ui.render', { component: 'Pane', requestId: GYMS_PANE_ID }, async ($, e, next) => {
    await readTab($, e.requestId)
    const elements = $.ui.resolve(e)
    const { Box, Svg, Text } = elements
    if (S.cozy) return Text({ children: [cozyAside('Gyms').text] })
    if (!isOpen('gyms')) return Text({ children: [shutReply('gyms').text] })
    const held = e.surface === 'desktop' ? heldPane(e) : null
    if (held) return held
    await loadGyms($)
    await loadLeague($)
    const challenges = await challengeView($)
    if (e.surface !== 'desktop') return Text({ children: [[gymsText(challenges), ...(await dojoText($)).map((line, i) => (i === 0 ? '\n' + line : line))].join('\n')] })
    const region = gymRegion()
    const johto = region === 'johto'
    const gyms = gymsIn(region)
    const won = wonIn(region)
    const badges = Object.keys(won).length === gyms.length
    const league = leagueIn(region)
    const roster = rosterIn(region)
    const champion = johto ? isJohtoChampion() : isChampion()
    const coming = nextFoe(region)
    const tiles = gyms.map((g) =>
      won[g.key] ? { key: g.key, alt: t('Leader {leader}, the {badge} Badge', { leader: g.leader, badge: g.badge }), svg: gymTileSvg(g.key, true), lines: badges ? [g.leader] : [g.badge, g.leader] } : { key: g.key, alt: t('A gym still to beat'), svg: gymTileSvg(g.key, false), lines: ['???'] },
    )
    // Red, on a day he waits, takes the Challenge button from the Plateau, shown on Mt. Silver
    const ready = challengeReady(region)
    const plateauReady = ready?.peak || ready?.orange ? null : ready
    const [width, height] = LEADER_SIZE
    // Before a run at the Plateau, your team checked against what it asks, with buttons to fix it
    const fixes = teamFixes(region)
    const checklist = coming && !gyms.includes(coming) && league.next === 0
      ? [
          heading(elements, t('Your team')),
          ...teamRows(region).map((m) => Text({ children: [(m.ready ? '✅ ' : '❌ ') + t(m.final ? '{mon} Lv. {level} · fully evolved' : '{mon} Lv. {level} · can still evolve', { mon: nameOf(m.name), level: m.level })] })),
          ...(fixes.length > 0 ? [buttonsClient(elements, 'league-fixes', fixes.map((f) => ({ ...f, frame: FRAME_GREY })))] : []),
        ]
      : []
    // The leader's team, a mon seen anywhere before shown with its level against yours, and one
    // not seen yet as a shadow
    const seen = (await $.store.get(DEX_KEY)) ?? {}
    const team = coming
      ? coming.team.map(([mon], i) =>
          seen[mon]
            ? { key: mon, alt: displayName(mon), svg: stillSvg(mon, 'default'), lines: [displayName(mon), 'Lv. ' + foeFor(coming, i, fighter()).level] }
            : { key: 'unseen-' + i, alt: t('A mon not seen yet'), svg: stillSvg(mon, 'default', UNSEEN), lines: ['???'] },
        )
      : []
    // Once Champion, with no run under way, the Plateau's next trainer is no news: a short frame
    const again = champion && coming && !gyms.includes(coming) && league.next === 0
    const ahead = again
      ? [championCard(elements, plateauReady, region)]
      : coming
      ? [
          Box({
            flexDirection: 'row',
            gap: 2,
            alignItems: 'center',
            children: [
              Svg({ source: leaderSvg(coming.key), alt: titled(coming), width: width * LEADER_TAB_PX, height: height * LEADER_TAB_PX }),
              Box({ flexDirection: 'column', flexGrow: 1, flexShrink: 1, minWidth: 0, children: [Text({ bold: true, children: [titled(coming)] }), Text({ children: [t(coming.says)] })] }),
            ],
          }),
          challengeCard(elements, coming, plateauReady),
          ...checklist,
          heading(elements, t('Their team')),
          pictureGrid(elements, team, team.length, 'gym-team'),
          Text({ dimColor: true, children: [adviceLine(coming)] }),
          heading(elements, t('Your best picks')),
          Text({ dimColor: true, children: [t('A click puts one on show:')] }),
          // Each in a frame, so the picks read as the buttons they are
          buttonsClient(elements, 'gym-picks', bestPicks(coming).map((p) => ({ key: 'gym-show-' + p.name, label: nameOf(p.name) + ' Lv. ' + p.level + ' · ' + p.word + (p.name === S.mon ? ' ★' : ''), frame: FRAME_GREY }))),
        ]
      : []
    // The Plateau's trainers, each in colors once met in a run or ever beaten, and grey till then;
    // small once Champion between runs, and big again for a run under way, its beaten ones told
    const met = (i) => champion || (badges && i <= league.next)
    const plateauDone = champion && league.next === 0
    const plateau = roster.map((m, i) =>
      met(i)
        ? { key: 'league-' + m.key, alt: titled(m), svg: leaderSvg(m.key), lines: plateauDone ? [m.leader] : [m.leader, i < league.next ? t('beaten') : t(m.title)] }
        : { key: 'league-' + m.key, alt: t('A trainer still to meet'), svg: leaderSvg(m.key, true), lines: ['???'] },
    )
    // The Hall of Fame: how many times, and the mons of the latest
    const fame = league.fame
    const famed = fame.length > 0 ? [...new Set(fame.at(-1).team)].filter((m) => MONS.includes(m)) : []
    const hall = fame.length > 0
      ? [
          Text({ children: [t(fame.length === 1 ? 'Hall of Fame: {n} time, the latest on {date}:' : 'Hall of Fame: {n} times, the latest on {date}:', { n: fame.length, date: fullDate(new Date(fame.at(-1).at)) })] }),
          pictureGrid(elements, famed.map((m) => ({ key: 'fame-' + m, alt: displayName(m), svg: stillSvg(m, 'default'), lines: [nameOf(m)] })), doneAcross(e.props.bodyColumns - 6, Math.max(1, famed.length)), 'fame'),
        ]
      : []
    const waits = johto
      ? t("Johto's Elite Four and its Champion wait for a trainer with Johto's eight badges and a mon at Lv. {level}.", { level: JOHTO_LEAGUE_OPENS_AT })
      : t('The Elite Four and the Champion wait for a trainer with all eight badges and a mon at Lv. {level}.', { level: LEAGUE_OPENS_AT })
    const indigo = tabFold(elements, { name: 'gyms-indigo', framed: true, title: (johto ? t('🏆 INDIGO PLATEAU · JOHTO') : '🏆 INDIGO PLATEAU') + (champion ? t(' · CHAMPION') : '') }, [
      Text({ dimColor: true, children: [badges ? t('The Elite Four, then the Champion, one after another. Your mons keep their HP between battles, and a loss starts the run again.') : waits] }),
      pictureGrid(elements, plateau, plateauDone ? doneAcross(e.props.bodyColumns - 6, plateau.length) : plateau.length, 'league'),
      ...hall,
    ])
    // Mt. Silver, for Johto's Champion: Red in colors once beaten, his word, and the button on a
    // day he waits, kept in view folded or not
    const silver = johto && champion
      ? [
          tabFold(elements, { name: 'gyms-silver', framed: true, title: '🏔️ MT. SILVER' + (S.red.wins > 0 ? ' · ★' : ''), always: ready?.peak ? [buttonsClient(elements, 'gym-tab', [{ key: 'gym-challenge', label: t('🏔️ Face Red'), variant: 'primary', frame: FRAME_GOLD }])] : [] }, [
          Box({
            flexDirection: 'row',
            gap: 2,
            alignItems: 'center',
            children: [
              Svg({ source: leaderSvg(RED.key, S.red.wins === 0), alt: 'Red', width: width * LEADER_TAB_PX, height: height * LEADER_TAB_PX }),
              Box({ flexDirection: 'column', flexGrow: 1, flexShrink: 1, minWidth: 0, children: [Text({ bold: true, children: ['Red'] }), Text({ children: [redLine()] })] }),
            ],
          }),
          ]),
        ]
      : []
    // The Orange Crew, once you set sail for the islands: each leader with their badge, Drake with
    // the Winner's Trophy and named once you reach Pummelo, in colors once beaten, the chapter in a
    // line, and the button on a trial's day, kept in view folded or not
    const crew = ORANGE_CREW.map((leader) =>
      crewWon(leader.key)
        ? { key: 'orange-' + leader.key, alt: t('{leader}, the {badge}', { leader: leader.leader, badge: prizeWords(leader) }), svg: gymTileSvg(leader.key, true), lines: [leader.leader] }
        : { key: 'orange-' + leader.key, alt: t(leader.trophy ? 'The Orange League still to win' : 'A trial still to win'), svg: gymTileSvg(leader.key, false), lines: [leader.trophy && !S.orange.arrived.includes(leader.island) ? '???' : leader.leader] },
    )
    const orange = !johto && islandsKnown()
      ? [
          tabFold(elements, { name: 'gyms-orange', framed: true, title: '🍊 ORANGE CREW' + (orangeChampion() ? ' · ★' : ''), always: ready?.orange ? [buttonsClient(elements, 'gym-tab', [{ key: 'gym-challenge', label: ready.trophy ? t('🏆 Face {leader}', { leader: ready.leader }) : t('🏝️ Take the trial'), variant: 'primary', frame: FRAME_GOLD }])] : [] }, [
            pictureGrid(elements, crew, crew.length, 'orange'),
            ...orangeLines(topLevel(), runRegion()).map((line) => Text({ children: [line] })),
          ]),
        ]
      : []
    // Johto's or Kanto's, once you've set off, and the Johto tab beside them
    const regions = departed()
      ? [buttonsClient(elements, 'gyms-region', [{ group: radioButtons(['johto', 'kanto'].map((name) => ({ key: 'gyms-region-' + name, label: REGIONS[name].name })), 'gyms-region-' + region) }, { key: 'johto-intro', label: t('📖 About Johto'), frame: FRAME_GREY }])]
      : []
    // The dojo by the gym, its partner sparring with its trainee, folded under its title with who
    // trains kept in view, its picture drawn only unfolded, inside the fold's frame
    const dojoOpen = S.tabsOpen.includes('gyms-dojo')
    const dojo = dojoOn()
      ? [tabFold(elements, { name: 'gyms-dojo', framed: true, title: '🥊 DOJO' + (S.dojoWorking ? ' · ' + nameOf(S.dojoWorking) : ''), always: dojoOpen ? [] : [Text({ dimColor: true, children: [traineeLine()] })] }, dojoOpen ? await dojoSection(elements, $, e.props.bodyColumns - 6) : [])]
      : []
    return holdTab(elements, e, Box({
      flexDirection: 'column',
      gap: 1,
      paddingX: 1,
      children: [
        ...(canDepart() || starterWaits() ? [johtoBanner(elements, e.props.bodyColumns - 2)] : []),
        Text({ bold: true, children: [t('Gyms · Badges {n} / {total}', { n: Object.keys(won).length, total: gyms.length })] }),
        ...regions,
        Text({ dimColor: true, children: [t("Your mon on show fights the leader's mons one by one with your work, and types matter: show one with the edge.")] }),
        // The badges first, small once all are won, then the fight ahead, then the rest folded under their titles
        pictureGrid(elements, tiles, badges ? doneAcross(e.props.bodyColumns - 2, 4) : 4, 'gyms'),
        ...ahead,
        indigo,
        ...orange,
        ...silver,
        ...challengeSection(elements, challenges),
        ...dojo,
      ],
    }))
  })

  // The Ruins of Alph, Professor Elm's tab, from your first Unown letter caught, out of Cozy mode:
  // their scene, the chambers' walls, his riddle or a panel's puzzle while one waits on him, and the
  // Unown Report folded
  on('ui.render', { component: 'Pane', requestId: ELM_PANE_ID }, async ($, e, next) => {
    await readTab($, e.requestId)
    const elements = $.ui.resolve(e)
    const { Text } = elements
    if (!ruinsOpen()) return Text({ dimColor: true, children: [S.cozy ? cozyAside('The Ruins of Alph').text : t('The Ruins of Alph open with your first Unown letter caught.')] })
    if (e.surface !== 'desktop') {
      S.ruinsTextMs = S.nowMs
      return Text({ children: [ruinsText(await ruinsData($))] })
    }
    // Drawn on the desktop, the 🗿's gold frame goes
    if (ruinsIsNew()) await seeOptions($, [RUINS_OPTION])
    S.ruinsDrawnAt = S.tick
    S.ruinsShownMs = S.nowMs
    const held = heldPane(e)
    if (held) return held
    const data = await ruinsDataHeld($)
    // A frame of the scene draws its picture anew, the sections under it as built for the same
    // data and width
    const key = S.ruinsHeld.key + ' ' + e.props.bodyColumns
    if (S.ruinsSections?.key !== key) {
      const columns = sectionColumns(e.props.bodyColumns)
      const waits = elmShows()
      const sections = [
        ruinsSection(elements, data, columns),
        ...(waits && riddleShown() ? riddleSection(elements, S.alphRiddle) : []),
        ...(waits && puzzleShown() ? puzzleSection(elements, S.alphPuzzle, columns) : []),
        ...ruinsReport(elements, data.clues),
        registerSection(elements, data.dig),
      ]
      S.ruinsSections = { key, sections }
    }
    return holdTab(elements, e, ruins(elements, ruinsPicture(elements, data, e.props.bodyColumns - 2), S.ruinsSections.sections, e.props.bodyColumns))
  })

  // What Johto brings, in small frames, and while it waits setting off for it
  on('ui.render', { component: 'Pane', requestId: JOHTO_PANE_ID }, async ($, e, next) => {
    await readTab($, e.requestId)
    const elements = $.ui.resolve(e)
    const held = e.surface === 'desktop' ? heldPane(e) : null
    if (held) return held
    const saved = await $.store.get(DEX_KEY)
    const dex = saved && typeof saved === 'object' ? saved : {}
    if (e.surface !== 'desktop' || !johtoIntroOpen()) return elements.Text({ children: [johtoIntroText(dex)] })
    return holdTab(elements, e, elements.Box({ flexDirection: 'column', paddingX: 1, children: [johtoIntroScreen(elements, dex, e.props.bodyColumns - 2)] }))
  })

  // Your trainer's look, made part by part, and its presets
  on('ui.render', { component: 'Pane', requestId: LOOK_PANE_ID }, async ($, e, next) => {
    await readTab($, e.requestId)
    const elements = $.ui.resolve(e)
    if (e.surface !== 'desktop') return elements.Text({ children: [t('Your trainer is made on the desktop.')] })
    const held = heldPane(e)
    if (held) return held
    return holdPane(elements, e, lookScreen(elements))
  })

  // What the updates since the version you had before added, newest first, a version's bullets
  // under it, a gold line under them naming that version, and under it the minor series you had,
  // x.y.0 up to it; with none since, or no version before, the latest alone; a button shows every
  // one, the gold line in its place among them
  on('ui.render', { component: 'Pane', requestId: NEWS_PANE_ID }, async ($, e, next) => {
    await readTab($, e.requestId)
    const elements = $.ui.resolve(e)
    const { Box, Text } = elements
    if (e.surface !== 'desktop') return Text({ children: [newsText(NEWS, S.newsBefore)] })
    // Changed only with the language, the version before, or its button
    const held = heldPane(e)
    if (held) return held
    // Each of an update's groups has its headline framed under its version, the frame by its
    // rank, and its items under it
    const headline = (n) => {
      const { color, style, tinted } = RANK_FRAMES[n.rank]
      return Box({ alignSelf: 'flex-start', borderStyle: style, borderColor: color, paddingX: 1, children: [Text({ bold: true, ...(tinted ? { color } : {}), children: [headlineOf(n)] })] })
    }
    // An entry under another opens with a short dim rule, short so it isn't the full one over the button
    const entry = (n, ruled = false) => Box({ flexDirection: 'column', children: [...(ruled ? [Text({ dimColor: true, children: ['─'.repeat(10)] })] : []), Text({ bold: true, children: [n.version] }), ...groupsOf(n).flatMap((g) => [headline(g), ...g.items.map((item) => Text({ children: ['• ' + t(item)] }))])] })
    const at = beforeAt(NEWS, S.newsBefore)
    // The updates since the version you had before, or every one, as many as a drawn tree holds, the
    // older ones left to /pokemon news all
    const shown = newsFitting(S.newsAll ? NEWS : sinceNews(NEWS, S.newsBefore), (n) => JSON.stringify(entry(n, true)).length)
    // The gold line under what came since it, so only while all of that shows
    const line = at > 0 && at <= shown.length ? sectionBreak({ Box, Text }, beforeLabel(S.newsBefore), e.props.bodyColumns - 2, FRAME_GOLD) : null
    const entries = shown.map((n, i) => entry(n, i > 0 && !(line && i === at)))
    if (line) entries.splice(at, 0, line)
    // A dim rule over the button, so it doesn't read as one more entry's headline frame
    const rule = Text({ dimColor: true, wrap: 'truncate', children: ['─'.repeat(Math.max(1, e.props.bodyColumns - 2))] })
    const older = NEWS.length === shown.length ? []
      : S.newsAll ? [Text({ dimColor: true, children: [t('Older updates: /pokemon news all lists every one.')] })]
      : [rule, buttonsClient(elements, 'news-all', [{ key: 'news-all', label: t('📜 Show every update'), frame: FRAME_GREY }])]
    return holdPane({ Box, Text }, e, Box({ flexDirection: 'column', gap: 1, paddingX: 1, children: [...entries, ...older] }))
  })

  // Every setting, a row each with its buttons; in the terminal the list /pokemon settings gives
  on('ui.render', { component: 'Pane', requestId: SETTINGS_PANE_ID }, async ($, e, next) => {
    await readTab($, e.requestId)
    const elements = $.ui.resolve(e)
    if (e.surface !== 'desktop') return elements.Text({ children: [settingsText()] })
    const held = heldPane(e)
    if (held) return held
    // The save's health read again a minute at most after the last, as it reads every backup, and
    // in the language of the moment
    const now = await $.clock.now()
    if (!S.saveHealth || now - S.saveHealth.at > HEALTH_MS || S.saveHealth.language !== S.language) S.saveHealth = { at: now, language: S.language, health: await saveHealth($) }
    timeDrawFromNow(e)
    return holdTab(elements, e, settingsScreen(elements, e.props.bodyColumns, S.saveHealth.health))
  })

  // The Pokédex, as many mons to a page as the pane has room for, each picture filling its
  // cell. A Client draws no Svg, so the pictures are the pane's own, and the arrows and the
  // spot over each picture that takes its click and shows its name are Clients.
  on('ui.render', { component: 'Pane', requestId: DEX_PANE_ID }, async ($, e, next) => {
    await readTab($, e.requestId)
    const elements = $.ui.resolve(e)
    const { Box, Text } = elements
    if (e.surface !== 'desktop') return Text({ children: [t('The Pokédex grid shows on the desktop. /pokemon dex lists it here.')] })
    const held = heldPane(e)
    if (held) return held
    // The order radio row over the grid, and by habitat its header with its scenery under it, the
    // gap under them, and the grid framed in the habitat's color
    const byHabitat = S.dexOrder === 'habitat'
    // The Lab's button under the goals, framed, and the gap under it, while the Lab is open
    const lab = isOpen('lab') && !S.cozy
    const grid = dexGrid(e.props.bodyColumns - (byHabitat ? HABITAT_FRAME_COLUMNS : 0), roomUnderIntro(e) - 2 - (byHabitat ? HABITAT_ROWS : 0) - (lab ? DEX_LAB_ROWS : 0))
    const page = await dexPaneProps($, pageFit(grid))
    const picked = page.entries.find((m) => m.key === S.dexPicked)
    const rows = page.entries.length > 0
      ? pictureGrid(elements, page.entries.map((m) => ({ ...m, svg: page.gold.includes(m.key) ? withGlint(m.svg) : m.svg, lines: [m.label + (m.key === page.daily ? ' 🌟' : '') + (page.marks[m.key] ?? '')] })), grid.across, 'dex')
      : Text({ dimColor: true, children: [t(EMPTY_WORDS[page.show] ?? 'None caught yet.')] })
    // All of them, those still to catch, or those caught, the row named as the Box's are
    // The research's two only while it shows
    const showsNow = DEX_SHOWS.filter((show) => researchOn() || !RESEARCH_SHOWS.includes(show))
    const shows = buttonsClient(elements, 'dex-filter', [{ group: [{ text: t('Filter:'), bold: true }, ...radioButtons(showsNow.map((show) => ({ key: 'dex-filter-' + show, label: t(DEX_SHOW_WORDS[show]) })), 'dex-filter-' + page.show)] }])
    // By number, or by habitat, the page's habitat named over it with how many of it are caught
    const ordersNow = DEX_ORDERS.filter((order) => researchOn() || !RESEARCH_ORDERS.includes(order))
    const orders = page.region === 'kanto' ? [buttonsClient(elements, 'dex-order', [{ group: [{ text: t('Order:'), bold: true }, ...radioButtons(ordersNow.map((order) => ({ key: 'dex-order-' + order, label: t(DEX_ORDER_WORDS[order]) })), 'dex-order-' + page.order)] }])] : []
    // Kanto's, Johto's, or both, once Johto opens
    const regions = goldSilver() ? [buttonsClient(elements, 'dex-region', [{ group: [{ text: t('Region:'), bold: true }, ...radioButtons(DEX_REGIONS.map((region) => ({ key: 'dex-region-' + region, label: t(DEX_REGION_WORDS[region]) })), 'dex-region-' + page.region)] }])] : []
    const habitat = page.habitat
      ? [Box({ flexDirection: 'column', children: [Text({ bold: true, children: [page.habitat.icon + ' ' + t(page.habitat.name) + ' · ' + t('{caught} of {total} caught', { caught: page.habitat.caught, total: page.habitat.total }) + (page.habitat.caught === page.habitat.total ? ' ✓' : '')] }), habitatStrip(elements, page.habitat, e.props.bodyColumns)] })]
      : []
    const arrows = buttonsClient(elements, 'dex-pager', [
      { key: 'dex-prev', label: '◀', plain: true },
      { key: 'dex-next', label: '▶', plain: true },
    ])
    const entry = picked ? [...picked.detail, ...(page.oakStudy ? [page.oakStudy] : [])] : [t('Click a mon to see its entry.')]
    // In Free and Cozy mode a mon seen goes on show from its entry, one not caught as a guest
    const seen = picked && page.dex[picked.key] && typeof page.dex[picked.key] === 'object'
    const show = seen && !S.trainerMode && MONS.includes(picked.key) && picked.key !== S.mon ? [buttonsClient(elements, 'dex-show', [{ key: 'dex-show-' + picked.key, label: t('Show'), variant: 'primary', frame: FRAME_GREY }])] : []
    // A kind caught shiny shown in its usual colors or its shiny ones, picked in a gold frame atop the
    // tab, where it doesn't get lost under the entry
    const colors = picked && isCaught(page.dex[picked.key]) && page.dex[picked.key].shiny
      ? [Box({ flexDirection: 'column', alignSelf: 'flex-start', borderStyle: 'round', borderColor: FRAME_GOLD, paddingX: 1, children: [buttonsClient(elements, 'dex-colors', [{ group: [{ text: t('{name} colors:', { name: displayName(picked.key) }), bold: true }, ...radioButtons([{ key: DEX_PLAIN + picked.key, label: t('Plain', { part: 'colors' }) }, { key: DEX_SHINY + picked.key, label: '✨ ' + t('Shiny') }], (S.dexPlain.includes(picked.key) ? DEX_PLAIN : DEX_SHINY) + picked.key)] }])] })]
      : []
    // Every one of a region's caught, Professor Oak's diploma or Elm's in a gold frame under the head
    const completed = (page.region === 'all' ? ['kanto', 'johto'] : [page.region]).map((region) => diplomaLine(page.dex, region)).filter(Boolean)
    const diploma = completed.length > 0
      ? [Box({ flexDirection: 'column', alignSelf: 'flex-start', borderStyle: 'double', borderColor: FRAME_GOLD, paddingX: 2, children: [Text({ bold: true, color: FRAME_GOLD, children: [t('🎓 Pokédex Diploma')] }), ...completed.map((line) => Text({ children: [line] }))] })]
      : []
    return holdTab(elements, e, Box({
      flexDirection: 'column',
      gap: 1,
      children: [
        ...colors,
        Text({ children: [page.head] }),
        ...diploma,
        ...page.goals.map((line) => Text({ dimColor: true, children: [line] })),
        // Professor Oak's Lab, his rating and research desk with it, which Cozy mode sets aside
        ...(lab ? [buttonsClient(elements, 'dex-lab', [{ key: 'open-lab', label: '🧪 ' + t("Professor Oak's Lab"), frame: FRAME_GREY }])] : []),
        ...regions,
        shows,
        ...orders,
        ...habitat,
        page.habitat ? Box({ flexDirection: 'column', borderStyle: 'round', borderColor: habitatColor(page.habitat.key), children: [rows] }) : rows,
        Box({ flexDirection: 'row', gap: 1, alignItems: 'center', children: [arrows, Text({ children: [t('Page {n} of {total}', { n: page.page + 1, total: page.pages })] })] }),
        picked ? framed(elements, entry.map((line) => Text({ children: [line] })), page.gold.includes(picked.key) ? FRAME_GOLD : 'inactive') : Text({ dimColor: true, children: [entry[0]] }),
        ...show,
        ...(picked && page.studied ? [researchSection(elements, page.studied)] : []),
        ...(picked?.key === 'unown' && lettersCaught(S.unownPreview ?? S.unown) > 0 ? unownReport(elements, await panelCluesOf($), 'dex-unown') : []),
        ...(page.types ? typeProgress(elements, page.types) : []),
        ...(page.legends ? legendSection(elements, page.legends, page.dex) : []),
        ...(page.place ? [sectionBreak(elements, '🗺 ' + REGIONS[journeyRegion()].name.toUpperCase(), e.props.bodyColumns), Text({ children: [page.place] })] : []),
        // The map here with Fast Travel under it, or a button that opens them in a tab of their own
        ...(page.map ? [mapElement(elements, page.map, 'dex'), ...travelSection(elements, page.dex, 'dex', e.props.bodyColumns)] : []),
        ...(page.place && !page.map ? [buttonsClient(elements, 'open-map', [{ key: 'open-map', label: t('🗺 Map & Fast Travel'), frame: FRAME_GREY }])] : []),
      ],
    }))
  })

  // Friends and Mystery Gift; Cozy mode sets the tab aside
  on('ui.render', { component: 'Pane', requestId: FRIENDS_PANE_ID }, async ($, e, next) => {
    await readTab($, e.requestId)
    const elements = $.ui.resolve(e)
    if (S.cozy) return elements.Text({ children: [cozyAside('The Friends tab', 'is').text] })
    // It opens with the Trainer Card, your code carrying the card's name
    if (!isOpen('card')) return elements.Text({ children: [shutReply('card').text] })
    if (e.surface !== 'desktop') return elements.Text({ children: [t('The Friends tab shows on the desktop. /pokemon friend and /pokemon gift do the same.')] })
    const held = heldPane(e)
    if (held) return held
    const made = await $.store.get(GIFT_CODE_KEY)
    const gift = made?.day === dayNumber(S.nowMs) && readCode(made.code) ? { code: made.code, note: typeof made.note === 'string' ? made.note : null } : null
    const thanks = Boolean(await thanksLine($))
    const data = { code: await ownCode($), friends: friendsOf(await $.store.get(FRIENDS_KEY)), bonds: bondsOf(await $.store.get(BONDS_KEY)), giftOpen: isOpen('bag'), held: await boxesKept($), gift, thanks, noteTyped: S.noteTyped }
    return holdTab(elements, e, friendsScreen(elements, { ...data, asking: asked(FRIENDS_PANE_ID, 'remove'), columns: e.props.bodyColumns }))
  })

  // Your room, from the start; Cozy mode sets it aside
  on('ui.render', { component: 'Pane', requestId: ROOM_PANE_ID }, async ($, e, next) => {
    await readTab($, e.requestId)
    const elements = $.ui.resolve(e)
    if (S.cozy) return elements.Text({ children: [cozyAside(ROOM_ASIDE).text] })
    if (e.surface !== 'desktop') {
      const data = await roomData($)
      lookedAt($, data)
      return elements.Text({ children: [roomText(data)] })
    }
    S.roomDrawnAt = S.tick
    const held = heldPane(e)
    if (held) return held
    return holdTab(elements, e, roomScreen(elements, await roomDataHeld($), e.props.bodyColumns - 2, roomUnderIntro(e) - (S.probe ? 1 : 0)))
  })

  // Professor Oak's Lab, opened at Trainer Lv. 4; Cozy mode sets it aside
  on('ui.render', { component: 'Pane', requestId: LAB_PANE_ID }, async ($, e, next) => {
    await readTab($, e.requestId)
    const elements = $.ui.resolve(e)
    if (S.cozy) return elements.Text({ children: [cozyAside("Professor Oak's Lab", 'is').text] })
    if (!isOpen('lab')) return elements.Text({ children: [shutReply('lab').text] })
    if (e.surface !== 'desktop') return elements.Text({ children: [labText(await labData($))] })
    // Drawn on the desktop, as one it kept open opens with no press, the 🧪's gold frame goes
    if (labIsNew()) await seeOptions($, [LAB_OPTION])
    S.labDrawnAt = S.tick
    const held = heldPane(e)
    if (held) return held
    return holdTab(elements, e, labScreen(elements, await labDataHeld($), e.props.bodyColumns - 2))
  })

  // The Trainer Card, simple, from the save as it stands; Cozy mode sets the card aside
  on('ui.render', { component: 'Pane', requestId: CARD_PANE_ID }, async ($, e, next) => {
    await readTab($, e.requestId)
    const elements = $.ui.resolve(e)
    if (S.cozy) return elements.Text({ children: [cozyAside('The Trainer Card tab', 'is').text] })
    if (!isOpen('card')) return elements.Text({ children: [shutReply('card').text] })
    if (e.surface !== 'desktop') return elements.Text({ children: [t('The Trainer Card shows on the desktop. /pokemon card saves it as a page.')] })
    const held = heldPane(e)
    if (held) return held
    return holdTab(elements, e, cardScreen(elements, await cardSave($), await $.clock.now(), e.props.bodyColumns - 2))
  })

  // The party, the mon on show, and the buddies; in the terminal the list /pokemon party gives.
  // Cozy mode sets the party's tab aside.
  on('ui.render', { component: 'Pane', requestId: PARTY_PANE_ID }, async ($, e, next) => {
    await readTab($, e.requestId)
    const elements = $.ui.resolve(e)
    if (S.cozy) return elements.Text({ children: [cozyAside('The Party tab', 'is').text] })
    if (e.surface !== 'desktop') return elements.Text({ children: [await partyText($)] })
    // What the party's mons work at changes this tab alone
    const work = partyWork()
    if (work !== S.partyWork) {
      S.partyWork = work
      S.paneTrees.delete(PARTY_PANE_ID)
    }
    const held = heldPane(e)
    if (held) return held
    await loadPartyPicks($)
    const helpers = centerOn() ? await centerRoles($) : []
    return holdTab(elements, e, partyScreen(elements, await bagNow($), e.props.bodyColumns - 2, helpers))
  })

  // Kanto's map in a tab of its own, today's place over it and Fast Travel under it, while the
  // Pokédex leaves the map out; Cozy mode sets the routes aside
  on('ui.render', { component: 'Pane', requestId: MAP_PANE_ID }, async ($, e, next) => {
    await readTab($, e.requestId)
    const elements = $.ui.resolve(e)
    const { Box, Text } = elements
    if (S.cozy) return Text({ children: [cozyAside('Routes and the map').text] })
    const held = e.surface === 'desktop' ? heldPane(e) : null
    if (held) return held
    const saved = await $.store.get(DEX_KEY)
    const dex = saved && typeof saved === 'object' ? saved : {}
    if (e.surface !== 'desktop') return Text({ children: [placeLine(dex)] })
    return holdTab(elements, e, Box({
      flexDirection: 'column',
      gap: 1,
      paddingX: 1,
      children: [
        Text({ children: [placeLine(dex)] }),
        mapElement(elements, regionMap(dex), 'map'),
        ...travelSection(elements, dex, 'map', e.props.bodyColumns - 2),
      ],
    }))
  })

  // The year in review: the year's favorite and its new species as pictures, over its
  // numbers, as /pokemon year has them
  on('ui.render', { component: 'Pane', requestId: YEAR_PANE_ID }, async ($, e, next) => {
    await readTab($, e.requestId)
    const elements = $.ui.resolve(e)
    const { Box, Text } = elements
    const held = e.surface === 'desktop' ? heldPane(e) : null
    if (held) return held
    const save = await yearSave($)
    const view = yearView(save, S.reviewYear)
    if (e.surface !== 'desktop' || !view) return Text({ children: [yearText(view, save.dex, nameOf)] })
    const favorite = favoriteOf(view)
    const fresh = newSpecies(save.dex, view.year).filter((key) => SPRITES[key] && key !== favorite?.name)
    const grid = dexGrid(e.props.bodyColumns, roomUnderIntro(e) - 12)
    // As many as the grid fits, their cells within a page of the Pokédex's budget
    const [shown] = pagesWithin([
      ...(favorite && SPRITES[favorite.name] ? [{ key: favorite.name, lines: [t('Favorite')] }] : []),
      ...fresh.map((key) => ({ key, lines: [t('New')] })),
    ].map((m) => ({ ...m, alt: nameOf(m.key), svg: stillSvg(m.key, 'default') })), pageFit(grid), (m) => cellLength(m.svg), PAGE_BUDGET)
    return holdTab(elements, e, Box({
      flexDirection: 'column',
      gap: 1,
      children: [
        Text({ bold: true, children: [yearTitle(view)] }),
        ...(shown.length > 0 ? [pictureGrid(elements, shown, grid.across, 'year')] : []),
        labelRows(elements, yearPairs(view, save.dex, nameOf)),
      ],
    }))
  })

  // The box pane: your mons as a grid, a page at a time, and the one clicked's card with
  // buttons to show it or make it a buddy
  on('ui.render', { component: 'Pane', requestId: BOX_PANE_ID }, async ($, e, next) => {
    await readTab($, e.requestId)
    const elements = $.ui.resolve(e)
    const { Box, Text } = elements
    if (e.surface !== 'desktop') return Text({ children: [t('The box grid shows on the desktop. /pokemon box lists it here.')] })
    const held = heldPane(e)
    if (held) return held
    const saved = await $.store.get(STATS_KEY)
    const stats = saved && typeof saved === 'object' ? saved : {}
    const savedDex = await $.store.get(DEX_KEY)
    const dex = savedDex && typeof savedDex === 'object' ? savedDex : {}
    const total = boxOf({ stats }).length
    if (total === 0) return Text({ children: [t('Your box is empty. Catch a wild mon, or finish a turn, to start raising one.')] })
    // The types of the mons in the box, to show only one; one none has any more shows all
    const boxTypes = boxOf({ stats }).map((m) => MON_TYPES[dexKey(m.name)] ?? [])
    const types = [{ key: 'box-type-all', label: t('All types') }, ...typesNow().filter((t) => boxTypes.some((ts) => ts.includes(t))).map((t) => ({ key: 'box-type-' + t, label: typeName(t) }))]
    if (S.boxType && !types.some((t) => t.key === 'box-type-' + S.boxType)) S.boxType = null
    const entries = boxEntries(stats, dex, bagOf(await $.store.get(BAG_KEY)))
    // How the mons are ordered, whether all show or only those that can evolve now, and their
    // type, each row named, the grid's room leaving the rows they wrap onto
    const orders = Object.entries(BOX_ORDERS).map(([key, o]) => ({ key: 'box-order-' + key, label: t(o.label) }))
    const filters = [{ key: 'box-filter-all', label: t('All') }, { key: 'box-filter-ready', label: t('✨ Can evolve') }]
    const rows = [
      ['box-order', t('Order:'), radioButtons(orders, 'box-order-' + (BOX_ORDERS[S.boxOrder] ? S.boxOrder : 'level'))],
      ['box-filter', t('Filter:'), radioButtons(filters, 'box-filter-' + (S.boxFilter === 'ready' ? 'ready' : 'all'))],
      ['box-type', t('Type:'), radioButtons(types, 'box-type-' + (S.boxType ?? 'all'))],
    ]
    const chooseLines = rows.reduce((n, [, label, buttons]) => n + rowLines([{ label }, ...buttons], e.props.bodyColumns), 0)
    const grid = dexGrid(e.props.bodyColumns, roomUnderIntro(e) - 5 - chooseLines)
    const pages = pagesWithin(entries, pageFit(grid), (m) => m.svg.length, BOX_BUDGET)
    S.boxPage = Math.max(0, Math.min(S.boxPage, pages.length - 1))
    const picked = entries.find((m) => m.key === S.boxPicked)
    // The card tells the story of a special mon's first catch, as the Pokédex keeps it
    const story = picked ? dex[dexKey(picked.key)]?.story : null
    // The partner the Trainer Card shows, picked here once the Card is open
    const partner = picked && !S.cozy && isOpen('card') ? ((await $.store.get(FAVORITE_KEY)) ?? null) : undefined
    const arrows = buttonsClient(elements, 'box-pager', [
      { key: 'box-prev', label: '◀', plain: true },
      { key: 'box-next', label: '▶', plain: true },
    ])
    // What the mon picked is, said once in words, its buttons left for what a press does
    const states = picked
      ? [...(picked.key === S.mon ? ['★ ' + t('On show')] : []), ...(buddyNamed(picked.key) ? ['☆ ' + t('Buddy')] : []), ...(partner === picked.key ? [t('⭐ Card partner')] : [])]
      : []
    const bag = picked ? await bagNow($) : null
    // What it can evolve into now, its button first on its card
    const into = picked ? evolvesNowInto(picked.key, bag) : null
    // A mon that may leave the box: not the one on show, nor a buddy, out of Cozy mode
    const letsGo = picked && picked.key !== S.mon && !buddyNamed(picked.key) && !S.cozy
    // Released lately, a click bringing one back as it was
    const released = S.cozy ? [] : await releasedOf($)
    // Whether a release of the mon picked would wait there, as releaseMon bins it
    const binned = letsGo && !isDead(picked.key) && !hasRunAway(picked.key) && binTakes(released, picked.key, S.stats[picked.key])
    const card = picked
      ? [
          ...boxCardBody(elements, picked.key, { bag, dex, story }),
          ...(states.length > 0 ? [Text({ color: 'success', children: [states.join(' · ')] })] : []),
          buttonsClient(elements, 'box-actions', [
            ...(into ? [{ key: 'box-evolve-' + picked.key, label: t('✨ Evolve into {mon}', { mon: displayName(into) }), variant: 'primary' }] : []),
            ...(picked.key === S.mon ? [] : [{ key: 'box-show-' + picked.key, label: t('Show'), ...(into ? {} : { variant: 'primary' }) }]),
            ...(isOpen('buddies') || buddyNamed(picked.key) ? [{ key: (buddyNamed(picked.key) ? 'box-unbuddy-' : 'box-buddy-') + picked.key, label: buddyNamed(picked.key) ? t('Unbuddy') : t('Buddy') }] : []),
            ...(picked.key !== S.mon && !buddyNamed(picked.key) && !S.cozy ? [{ key: (inParty(picked.key) ? 'box-unparty-' : 'box-party-') + picked.key, label: inParty(picked.key) ? t('➖ Party') : t('➕ Party') }] : []),
            ...(partner === undefined || partner === picked.key ? [] : [{ key: 'box-partner-' + picked.key, label: t('⭐ Make Card partner') }]),
            ...(ranchOpen() && ranchPerks().keep && picked.key !== S.mon && !buddyNamed(picked.key) ? [{ key: 'box-ranch-' + picked.key, label: S.ranchKept === picked.key ? t('🏡 Back to taking turns') : t('🏡 Keep on the Ranch') }] : []),
          ].map((b) => ({ ...b, frame: FRAME_GREY }))),
          // Its nickname, typed in, out of Cozy mode
          ...(S.cozy ? [] : [fieldClient(elements, { key: 'boxNickname', client: 'boxNickname-' + picked.key, icon: '✏️', placeholder: t('A nickname, up to {max} characters', { max: NICKNAME_MAX }), button: t('✏️ Set nickname'), command: t('/pokemon nickname <name> names the mon on show.') })]),
          // A trade or a release lets the mon go, so they stand apart from the rest, framed in red
          ...(letsGo
            ? [buttonsClient(elements, 'box-trade', [{ key: 'box-trade-' + picked.key, label: t('🔁 Trade'), frame: FRAME_RED }, { key: 'box-release-' + picked.key, label: t('🕊 Release'), frame: FRAME_RED }])]
            : []),
          // A release asked for waits for a yes, the mon back from Released lately within a week,
          // or said to be gone for good where the bin won't take it
          ...(letsGo && asked(BOX_PANE_ID, 'release') === picked.key
            ? [
                Text({ color: 'warning', children: [t(binned ? 'Release {mon}? Released lately, under the box, can bring it back within a week.' : "Release {mon} for good? It won't wait in Released lately, so there's no bringing it back.", { mon: nameOf(picked.key) })] }),
                buttonsClient(elements, 'box-release-ask', [
                  { key: 'box-releaseyes-' + picked.key, label: t('🕊 Yes, release'), variant: 'primary', frame: FRAME_GREY },
                  { key: 'box-releaseno-' + picked.key, label: t('Cancel'), plain: true },
                ]),
              ]
            : []),
          // A trade asked for waits for a yes, the mon leaving the box for good
          ...(letsGo && asked(BOX_PANE_ID, 'trade') === picked.key
            ? [
                Text({ color: 'warning', children: [t('Trade {mon} away for good? Its code, on your clipboard, is the only way back.', { mon: nameOf(picked.key) })] }),
                buttonsClient(elements, 'box-trade-ask', [
                  { key: 'box-tradeyes-' + picked.key, label: t('🔁 Yes, trade'), variant: 'primary', frame: FRAME_GREY },
                  { key: 'box-tradeno-' + picked.key, label: t('Cancel'), plain: true },
                ]),
              ]
            : []),
        ]
      : [Text({ dimColor: true, children: [t('Click a mon to see its card. ★ on show, ☆ buddy, ⚑ picked for the party, ◆ holds an Everstone, ✨ can evolve now.')] })]
    const choose = Box({
      flexDirection: 'column',
      children: rows.map(([key, label, buttons]) => buttonsClient(elements, key, [{ group: [{ text: label, bold: true }, ...buttons] }])),
    })
    const tiles = entries.length > 0 ? pictureGrid(elements, pages[S.boxPage], grid.across, 'box') : Text({ dimColor: true, children: [S.boxType ? t('No {type}-type mon in your box can evolve now.', { type: typeName(S.boxType) }) : t('No mon in your box can evolve now.')] })
    const bin = released.length === 0
      ? []
      : [
          Box({
            flexDirection: 'column',
            children: [
              sectionBreak(elements, t('↩ RELEASED LATELY'), e.props.bodyColumns),
              Text({ dimColor: true, children: [t('A click brings one back as it was.')] }),
              buttonsClient(elements, 'box-released', released.map((r) => ({ key: 'box-back-' + r.mon, label: '↩ ' + displayName(r.mon) + ' Lv. ' + releasedLevel(r) + ', ' + daysLeft(r.at), plain: true }))),
            ],
          }),
        ]
    // Trades: a field for a friend's code, and the codes sent lately, a click copying one again
    const sent = (await tradesSent($)).slice(0, SENT_SHOWN)
    const trades = Box({
      flexDirection: 'column',
      children: [
        sectionBreak(elements, t('🔁 TRADES'), e.props.bodyColumns),
        Text({ dimColor: true, children: [t("Paste a friend's code to bring their mon in. A mon's card has a Trade button to send one.")] }),
        fieldClient(elements, { key: 'tradeCode', icon: '🔑', placeholder: t('Paste a PKMN-… code'), button: t('📥 Bring in'), command: t('/pokemon trade import <code> brings a mon in.') }),
        ...(sent.length > 0
          ? [Text({ children: [t('Sent lately, a click copies the code again:')] }), buttonsClient(elements, 'trade-sent', sent.map((t) => ({ key: 'trade-copy-' + t.code, label: '📋 ' + displayName(t.mon), plain: true })))]
          : []),
      ],
    })
    return holdTab(elements, e, Box({
      flexDirection: 'column',
      gap: 1,
      children: [
        Box({ flexDirection: 'row', gap: 2, alignItems: 'center', children: [Text({ children: [t(total === 1 ? '{n} mon in your box.' : '{n} mons in your box.', { n: total })] }), buttonsClient(elements, 'open-ranch', [{ key: 'open-ranch', label: ranchOpen() ? t('🏡 Ranch') : t('🔒 Ranch · {n}/{goal} species', { n: S.caughtCount, goal: RANCH_SPECIES }), frame: FRAME_GREY }])] }),
        choose,
        tiles,
        ...(pages.length > 1 ? [Box({ flexDirection: 'row', gap: 1, alignItems: 'center', children: [arrows, Text({ children: [t('Page {n} of {total}', { n: S.boxPage + 1, total: pages.length })] })] })] : []),
        ...card,
        ...bin,
        ...(S.cozy ? [] : [trades]),
      ],
    }))
  })

  // The bag, a tile for each item held, and the one clicked with a button for each mon it
  // works on; in the terminal the list /pokemon bag gives
  on('ui.render', { component: 'Pane', requestId: BAG_PANE_ID }, async ($, e, next) => {
    await readTab($, e.requestId)
    const elements = $.ui.resolve(e)
    if (S.cozy) return elements.Text({ children: [cozyAside('Items').text] })
    if (!isOpen('bag')) return elements.Text({ children: [shutReply('bag').text] })
    if (e.surface !== 'desktop') return elements.Text({ children: [bagText(await shownBag($))] })
    return heldPane(e) ?? holdTab(elements, e, bagScreen(elements, e, await shownBag($)))
  })

  // The journal pane: the latest entries by day, a page at a time, each with its mon's
  // picture or its icon. Shown, it clears the count on its tab.
  on('ui.render', { component: 'Pane', requestId: JOURNAL_PANE_ID }, async ($, e, next) => {
    await readTab($, e.requestId)
    const elements = $.ui.resolve(e)
    const { Box, Svg, Text } = elements
    if (S.cozy) return Text({ children: [cozyAside('The journal and its notes').text] })
    if (!isOpen('journal')) return Text({ children: [shutReply('journal').text] })
    if (S.journalUnread > 0 && (await $.ui.panes()).find((p) => p.id === JOURNAL_PANE_ID)?.isShown) {
      S.journalUnread = 0
      openJournalPane($).catch((err) => logOnce($, err))
    }
    const held = e.surface === 'desktop' ? heldPane(e) : null
    if (held) return held
    // Professor Oak's notes among the entries, by when he told them, in the surface's words
    const notes = oakNotesOf(await $.store.get(OAK_NOTES_KEY)).map((n) => (e.surface === 'desktop' || typeof n.term !== 'string' ? n : { ...n, text: n.term }))
    const all = [...journalOf(await $.store.get(JOURNAL_KEY)), ...notes].toSorted((a, b) => a.at - b.at)
    const now = await $.clock.now()
    if (e.surface !== 'desktop' || all.length === 0) return Text({ children: [journalText(all, now)] })
    const journal = filteredJournal(all, S.journalFilter)
    const filters = buttonsClient(
      elements,
      'journal-filters',
      radioButtons(Object.keys(JOURNAL_FILTERS).map((name) => ({ key: 'journal-filter-' + name, label: t(name) })), 'journal-filter-' + S.journalFilter),
    )
    const picture = (entry) => (MONS.includes(entry.mon) ? stillSvg(entry.mon, entry.kind === 'shiny' ? 'shiny' : 'default') : null)
    // Lenny's notebook a button away once he has brought a rumour, and the mon's diary, after the
    // count, on lines of their own where the tab is too narrow, each line a frame taller
    const filtered = S.journalFilter !== 'All'
    const count = filtered ? t('Showing {n} of {total} entries.', { n: journal.length, total: all.length }) : t('{n} entries in your journal.', { n: all.length })
    const notebookShown = givenRumours(rumoursOf(await $.store.get(RUMOURS_KEY))).length > 0
    const books = [...(notebookShown ? [{ key: 'open-rumours', label: t("📓 Lenny's rumours"), frame: FRAME_GREY }] : []), { key: 'diary-open', label: t("📔 The mon's diary"), frame: FRAME_GREY }]
    const countLines = wrapLines([cellsOf(count), ...books.map((b) => buttonCells(b.label) + 2)], (cells) => cells + 2, e.props.bodyColumns).length
    const page = journalPage(journal, roomUnderIntro(e) - countLines * FRAME_ROWS - (countLines - 1), S.journalPage, (entry) => picture(entry)?.length ?? 0, JOURNAL_BUDGET)
    S.journalPage = page.page
    const row = (entry) => {
      const svg = picture(entry)
      return Box({
        flexDirection: 'row',
        gap: 1,
        alignItems: 'center',
        children: [
          Box({ width: 4, justifyContent: 'center', children: [svg ? Svg({ source: svg, alt: displayName(entry.mon), width: 28, height: 28 }) : Text({ children: [entry.icon] })] }),
          // Its icon beside its time only where a picture stands in the icon's place on the left
          Box({ flexDirection: 'column', flexShrink: 1, children: [Text({ dimColor: true, children: [svg ? entry.time + ' ' + entry.icon : entry.time] }), Text({ children: [entry.text] })] }),
        ],
      })
    }
    const days = journalDays(page.entries, now).map(({ day, entries }) => Box({ flexDirection: 'column', children: [Text({ bold: true, children: [day] }), ...entries.map(row)] }))
    const pager = page.pages > 1
      ? [Box({ flexDirection: 'row', gap: 1, alignItems: 'center', children: [
          buttonsClient(elements, 'journal-pager', [
            { key: 'journal-prev', label: '◀', plain: true },
            { key: 'journal-next', label: '▶', plain: true },
          ]),
          Text({ children: [t('Page {n} of {total}, newest first', { n: page.page + 1, total: page.pages })] }),
        ] })]
      : []
    const none = t(filtered ? 'No entries of this kind yet. All shows every one.' : 'Nothing here yet.')
    const shown = journal.length === 0 ? [Text({ dimColor: true, children: [none] })] : [...days, ...pager]
    const countRow = Box({ flexDirection: 'row', flexWrap: 'wrap', columnGap: 2, alignItems: 'center', children: [Text({ children: [count] }), ...books.map((b) => buttonsClient(elements, b.key, [b]))] })
    return holdTab(elements, e, Box({ flexDirection: 'column', gap: 1, children: [filters, countRow, ...shown] }))
  })
}

// The card of the mon picked, from 1.4.5: its name and level by the ball it was caught in, then how
// it is and what you've been through together, side by side, one under the other in a narrow pane
const CARD_COLUMN_CELLS = 28
function boxCardBody(elements, name, { bag, dex, story }) {
  const { Box, Text } = elements
  const [title, ...state] = monCard(name, bag)
  const together = [...diaryLines(name, dex, { ball: false }), ...(typeof story === 'string' ? [story] : [])]
  const caught = caughtLine(name)
  const column = (heading, lines) =>
    Box({ flexDirection: 'column', flexGrow: 1, flexShrink: 1, minWidth: CARD_COLUMN_CELLS, children: [Text({ bold: true, dimColor: true, children: [heading] }), ...lines.map((line) => Text({ children: [line] }))] })
  return [
    Box({ flexDirection: 'row', flexWrap: 'wrap', columnGap: 2, alignItems: 'center', children: [Text({ bold: true, children: [title] }), ...caughtBall(elements, shownBall(name)), ...(caught ? [Text({ dimColor: true, children: [caught] })] : [])] }),
    Box({ flexDirection: 'row', flexWrap: 'wrap', columnGap: 3, rowGap: 1, children: [column(t('📊 State'), state), ...(together.length > 0 ? [column(t('📖 Together'), together)] : [])] }),
  ]
}

// The ball a mon was caught in by its card, one with a picture of its own
const BALL_PX = 32
function caughtBall({ Svg }, ball) {
  return typeof ball === 'string' && hasItemIcon(ball) ? [Svg({ source: itemSvg(ball), alt: itemName(ball), width: BALL_PX, height: BALL_PX })] : []
}
