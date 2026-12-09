// The band above the prompt and the mon's pane on the desktop, drawn on each ui.render: the
// scene, the mon and its buddies, the buttons along the top, the Today strip, a gym's leader,
// the Egg's and a present's rows, the person of an errand and Professor Oak, and the focus
// corner. register.js has them hooked through registerScreen.

import { drawBuddies, festiveBackdrop, drawEggRow, drawPresentRow, drawScene, rowsWanted } from '../band.js'
import { birthdayPicker, welcomeLine, welcomeScreen } from './welcome.js'
import { S } from '../state.js'
import { nameOf } from '../records.js'
import { BAND_DRAW, drawTimed } from './drawperf.js'
import { partyRowRows, partySwitch, partySwitchRows } from './partyswitch.js'
import { backButtons, gymLeaderLine, gymLeaderRows, leaderStripRows, trainerStripRow, trainerBigRow, LEADER_ROWS, shownTrainerKey, switchPick, trainerRowRows, trainerTeamRows } from './gyms.js'
import { nextUpButtons } from './league.js'
import { readTab, sceneMoved } from './panes.js'
import { logOnce } from './errors.js'
import { TICK_MS } from '../constants.js'
import { frameDrawn, readFrame } from './blitting.js'
import { probeDraw } from './probe.js'
import { buttonIsNew, buttonName, BAND_BUTTON, battleButtons, cornerButton, cornerLabel, placedButtons, OAK_BUTTON, PANE_BUTTON, unfoldButton, bandCard, battleButtonsColumns, careButtons, careColumn, evolveButtons, paneButtons, topButtons, topRowRows, TOP_ROW_GAP, focusTip, sessionsButton, touchSpots } from './buttons.js'
import { bandLeft, cardRoom } from './bandfit.js'
import { bagNow } from './bag.js'
import { drawErrandRow, errandRows, sizeOak } from './errandpane.js'
import { drawMemoryRow } from './memoryrow.js'
import { drawSignalRow } from './alph.js'
import { focusLeft, focusOn } from '../focus.js'
import { drawTodayStrip, foldClearance, todayRows } from './today.js'
import { johtoBar, johtoBarRows, johtoBarShown } from './johtobar.js'
import { oakNow, oakWaiting } from './guide.js'
import { callShown } from './calling.js'
import { bandRows, paneRows } from '../layout.js'
import { seenOn } from '../surface.js'
import { ranchBand } from './ranch.js'
import { t } from '../i18n.js'
import { bandBusyLine, buttonsClient, clientKey, clientsBusyLine, clientsDown, FRAME_GOLD, FRAME_GREY, FRAME_ROWS } from '../clients.js'
import { buttonCells, buttonRowCells, cellsOf, wrapLines } from '../cells.js'
import { PANE_ID } from './paneids.js'

// The rows the gym battle's switch button takes over the scene
const SWITCH_ROWS = 2
// The row a line of the corner's buttons takes at the pane's foot
const FOCUS_ROWS = 1
// The columns a frame adds to a corner button
const FRAME_COLUMNS = buttonRowCells([{ label: '📞', frame: FRAME_GOLD }]) - buttonCells('📞')
// The cells a corner button and the column after it take, as cells.js counts a button, wider framed
const cornerCells = (key) => buttonCells(cornerLabel(key)) + 1 + (buttonIsNew(key) ? FRAME_COLUMNS : 0)
// The corner's buttons in the lines they wrap into within the pane, filled from the first on, as
// a wrapping row lays them out, the sessions' 🔗 on its left taking its room
function cornerLines(columns) {
  const sessions = S.sessionsOpen.length > 1 ? buttonCells('🔗 ' + S.sessionsOpen.length) + 2 : 0
  return wrapLines(placedButtons().corner, cornerCells, Math.max(1, columns - 4 - sessions))
}
// The corner's rows: a line each, two more for a line with a button framed in gold as new
const lineRows = (line) => FOCUS_ROWS + (line.some(buttonIsNew) ? FRAME_ROWS : 0)
// The corner's buttons, a row for each of its lines, each button in a box of its own, words over
// one ({ key, text, columns }) hung from its box, a row over the corner: ending over it, or moved
// right as far as they need to fit the pane, as the buttons after it are counted, and cut short
// only in a pane narrower than they are
function cornerBox(elements, lines, words) {
  const { Box, Text } = elements
  const hung = (line, i) => {
    const right = 2 + line.slice(line.indexOf(words.key) + 1).reduce((cells, key) => cells + cornerCells(key), 0)
    const end = Math.max(2, Math.min(right, words.columns - 2 - cellsOf(words.text)))
    // An unframed button stands in the middle of a line a framed one makes taller
    const above = lines.slice(0, i).reduce((rows, l) => rows + lineRows(l), 0) + (buttonIsNew(words.key) ? 0 : (lineRows(line) - FOCUS_ROWS) / 2)
    return Box({ position: 'absolute', top: -1 - above, right: end - right, width: Math.max(0, Math.min(cellsOf(words.text) + 2, words.columns - 2 - end)), flexDirection: 'row', justifyContent: 'flex-end', children: [Text({ dimColor: true, wrap: 'truncate-end', children: [words.text] })] })
  }
  const button = (key, line, i) => Box({ key: 'corner-wrap-' + key, children: [cornerButton(elements, key), ...(words?.key === key ? [hung(line, i)] : [])] })
  const row = (line, i) => Box({ flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', columnGap: 1, children: line.map((key) => button(key, line, i)) })
  return Box({ flexDirection: 'column', alignItems: 'flex-end', flexShrink: 1, minWidth: 0, children: lines.map(row) })
}
// What a corner button's words say over the corner under the pointer: the Lab, the Ranch, and the
// photo in full, the rest by their names
const CORNER_WORDS = { lab: "Professor Oak's Lab", elm: 'The Ruins of Alph', ranch: 'The Ranch', photo: 'Photo of the scene' }
// A mon's pane narrower than this draws compact
const NARROW_COLUMNS = 48
// A gym's leader while the battle lasts, and a moment after, as the pane and the band draw
// them: their row, and under it a button to switch to a mon of yours with the edge over the
// leader's mon standing, or, where the pane has the room, the Party's mons to switch in, in a
// section of their own under the rest, as pictures or a row of buttons (play/partyswitch.js).
// Between the battles of a run at the Plateau, the buttons are the
// next trainer's and a Potion's, from the bag given. With big, the pane has room for the
// trainer's big row under the rest, and they and their buttons go there instead, in row.
function gymSide(elements, bag, compact = false, big = false, columns = 0) {
  const section = compact || S.switchRows === 0 ? [] : partySwitch(elements, columns, S.switchRows)
  const pick = section.length > 0 ? null : switchPick()
  const label = () => (compact ? '🔁 ' + nameOf(pick) : t('🔁 Switch to {mon}, who has the edge', { mon: nameOf(pick) }))
  // The pane frames the next trainer's button and the Potion's, the band too short for frames
  // After a battle, the mon on show and the buddies as it began offered back, with a ✕ to wave it off
  const backs = pick ? [] : backButtons(compact)
  const coming = nextUpButtons(bag, compact)
  const nextUp = [...coming, ...(coming.length > 0 ? [] : backs)].map((b) => (compact ? b : { ...b, frame: b.key === 'gym-challenge' || b.key === 'tower-next' ? FRAME_GOLD : FRAME_GREY }))
  const client = pick ? buttonsClient(elements, 'gym-switch', [{ key: 'gym-switch-' + pick, label: label() }]) : nextUp.length > 0 ? buttonsClient(elements, 'gym-next', nextUp) : null
  if (big) return { leader: [], button: [], framed: false, row: trainerBigRow(elements, client ? [client] : []), section }
  const button = client ? [elements.Box({ paddingLeft: compact ? 1 : 2, flexShrink: 0, children: [client] })] : []
  return { leader: trainerStripRow(elements, compact), button, framed: !pick && nextUp.length > 0 && !compact, row: [], section }
}

// How long a pane whose draw failed waits before it's tried again
const PANE_RETRY_TICKS = 5000 / TICK_MS
let paneFailedAt = -Infinity

export function registerScreen(on) {
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const desktop = e.surface === 'desktop'
    seenOn(e.surface)
    if ((e.surface !== 'terminal' && !desktop) || e.props.hasSurvey) {
      if (!S.paneShown) S.bandId = null
      return next(e)
    }
    if (S.working !== e.props.isWorking) {
      S.working = e.props.isWorking
      // The pane hears of a turn through the band, so it draws again with it
      if (S.paneShown) S.tabsDirty.add('main')
    }
    if (!S.working) S.thinking = false
    // The mon in the pane, the band is free for the Ranch, if its tab put it there
    // No leader on the band while the mon is in the pane, so the pane's rows step aside for none
    if (S.paneShown) {
      S.rowsAside = false
      return desktop && S.ranchOnBand ? ranchBand($, e, next) : next(e)
    }
    probeDraw('band')
    frameDrawn()
    await readFrame($)
    await readTab($, 'main')
    // Timed from here, the engine's own drawing in next left out
    let drawStarted = Date.now()
    const elements = $.ui.resolve(e)
    const careButton = e.surface === 'desktop' ? careButtons(elements) : undefined
    const careColumnOf = e.surface === 'desktop' ? careColumn(elements) : undefined
    const touchSpot = e.surface === 'desktop' ? touchSpots(elements, true) : undefined
    // The terminal's band has no room of its own for the Egg or a present, so they're drawn in
    // the scene; the desktop's stands them at the band's left end, with their buttons
    S.eggInRow = false
    S.presentInRow = false
    const ready = desktop && S.egg?.ready && !S.hatching
    const hatchLabel = t('🥚 Hatch!')
    const hatch = ready ? { client: buttonsClient(elements, 'hatch', [{ key: 'hatch-egg', label: hatchLabel, variant: 'primary' }]), label: hatchLabel } : null
    const opens = desktop && S.presents.length > 0 && !S.opening && !S.opened
    const openLabel = t('🎁 Open!')
    const open = opens ? { client: buttonsClient(elements, 'open-present', [{ key: 'open-present', label: openLabel, variant: 'primary' }]), label: openLabel } : null
    const bag = desktop && !S.choosing ? await bagNow($) : {}
    // A gym's leader stands at the band's left end, its switch button under them
    const gym = desktop && !S.choosing ? gymSide(elements, bag, true) : { leader: [], button: [] }
    const leader = gym.leader.length > 0 || gym.button.length > 0 ? [elements.Box({ key: 'band-gym', flexDirection: 'column', flexShrink: 0, children: [...gym.leader, ...gym.button] })] : []
    // On the desktop a button at the band's right end, past the mon and its meters, moves the
    // mon back to its pane, and beside it a 💬 counts Professor Oak's news waiting there, a
    // press on it moving the mon to the pane too
    const news = oakWaiting()
    const oak = news > 0 && !S.choosing ? [{ ...OAK_BUTTON, label: OAK_BUTTON.label + ' ' + news, tip: t(OAK_BUTTON.tip) }] : []
    const toPaneButtons = [...oak, { ...PANE_BUTTON, tip: t(PANE_BUTTON.tip) }]
    // The meters' column as wide as the battle's buttons, so the mon stays put as they come
    const metersColumns = desktop ? battleButtonsColumns() : 0
    const fit = { bodyColumns: e.props.bodyColumns, metersColumns, toPane: toPaneButtons, hatch, open, bag }
    // While a leader stands there, the Egg, a present, and an evolution's button step aside,
    // kept out of the scene too, so the battle, the meters, and the battle buttons all fit
    const aside = leader.length > 0
    S.rowsAside = aside
    if (aside) {
      S.eggInRow = S.egg !== null
      S.presentInRow = S.presents.length > 0
    }
    // Drawn at the band's left end on the desktop only, so the terminal's scene keeps the Egg and
    // a present, and only as many as fit beside the scene, the rest in the scene too
    const others = aside || !desktop || S.choosing ? { parts: [], rows: 0, columns: 0 } : bandLeft(elements, fit)
    // The buttons paused, said so atop the band, the scene a row the shorter for it
    const busy = bandBusyLine(elements, e)
    const left = S.choosing ? [] : desktop ? [...leader, ...others.parts] : gymLeaderLine(elements)
    const leftRows = Math.max(others.rows, aside ? LEADER_ROWS + (gym.button.length > 0 ? SWITCH_ROWS : 0) : 0)
    // The band's card is one line over the picture, the room left of the meters its own but for
    // what stands at the band's left end
    const card = desktop ? { cardLine: bandCard, cardRoom: cardRoom(fit, others.columns) } : {}
    // Until a partner is chosen the band says how to choose one in place of the scene
    const corner = S.choosing
      ? [welcomeLine(elements)]
      : drawScene(elements, e, { maxRows: e.props.maxRows - busy.length, bodyColumns: e.props.bodyColumns, buttons: battleButtons(elements), careButton, careColumn: careColumnOf, touchSpot, metersColumns, ...card })
    const { Box } = elements
    const toPane = desktop ? [buttonsClient(elements, 'to-pane', toPaneButtons)] : []
    const nextAsked = Date.now()
    const theirs = await next(e)
    drawStarted += Date.now() - nextAsked
    // The scene, its meters, and its buttons keep their width; the terminal's welcome, lines of
    // words, wraps in the band's width instead
    const width = S.choosing && !desktop ? { flexShrink: 1, minWidth: 0 } : { flexShrink: 0 }
    const right = Box({ flexDirection: 'row', ...width, children: [...corner, ...toPane] })
    const backdrop = desktop && !S.choosing ? festiveBackdrop(elements) : []
    const middle = [...(theirs ? [Box({ flexGrow: 1, children: [theirs] })] : []), ...backdrop]
    // With nothing of the engine's there, the decorations run the band's whole room up to the
    // scene, and the gym's leader, the Egg, and a present stand over their left end, the band
    // as tall as they are, since they stand out of its flow
    const withBusy = (tree) => (busy.length > 0 ? Box({ flexDirection: 'column', children: [...busy, tree] }) : tree)
    if (backdrop.length > 0 && !theirs && left.length > 0) {
      return drawTimed(BAND_DRAW, drawStarted, withBusy(Box({
        position: 'relative',
        minHeight: leftRows,
        children: [
          Box({ flexDirection: 'row', justifyContent: 'space-between', flexGrow: 1, minWidth: 0, children: [...backdrop, right] }),
          Box({ position: 'absolute', top: 0, left: 0, flexDirection: 'row', children: left }),
        ],
      })))
    }
    return drawTimed(BAND_DRAW, drawStarted, withBusy(Box({
      flexDirection: 'row',
      justifyContent: theirs || left.length > 0 ? 'space-between' : 'flex-end',
      children: [...(left.length > 0 ? [Box({ flexDirection: 'row', children: left })] : []), ...middle, right],
    })))
  })

  // The pane's draw failing would leave the pane empty and, the pane still taken for drawn, the
  // band without the scene as well: the scene goes back to the band, the failure is logged, and
  // the pane is tried again a while later, so one that keeps failing never draws in a loop
  on('ui.render', { component: 'Pane', requestId: PANE_ID }, async ($, e, next) => {
    if (S.tick - paneFailedAt < PANE_RETRY_TICKS) return next(e)
    try {
      return await drawPane($, e, next)
    } catch (err) {
      logOnce($, err)
      paneFailedAt = S.tick
      S.paneShown = false
      sceneMoved()
      $.ui.invalidate('ui.render')
      return next(e)
    }
  })
}

// Docked, the pane runs floor to ceiling, and the scene sits at its top edge
async function drawPane($, e, next) {
  // A last draw of the pane as it closes leaves the scene on the band
  // Nor does it draw before the save is loaded, which would show the defaults, Abra
  if ((e.surface !== 'terminal' && e.surface !== 'desktop') || S.paneClosed || !S.saveLoaded) return next(e)
  seenOn(e.surface)
  probeDraw('pane')
  frameDrawn()
  await readFrame($)
  await readTab($, 'main')
  const drawStarted = Date.now()
  const wasShown = S.paneShown
  S.paneShown = true
  // The band stops drawing the scene once the pane does
  if (!wasShown) {
    sceneMoved()
    $.ui.invalidate('ui.render')
  }
  const elements = $.ui.resolve(e)
  const { Box } = elements
  // Narrow or not, as the welcome draws by it too
  S.narrow = e.surface === 'desktop' && e.props.bodyColumns < NARROW_COLUMNS
  if (S.choosing) return welcomeScreen(elements, e)
  // On the desktop the pane's image fills its width, so the mon grows and shrinks with it
  const desktop = e.surface === 'desktop'
  const careButton = desktop ? careButtons(elements) : undefined
  const careColumnOf = desktop ? careColumn(elements) : undefined
  const touchSpot = desktop ? touchSpots(elements) : undefined
  // An Egg ready to hatch waits for its button
  const ready = desktop && S.egg?.ready && !S.hatching
  const hatchButton = ready ? buttonsClient(elements, 'hatch', [{ key: 'hatch-egg', label: t('🥚 Hatch!'), variant: 'primary', frame: FRAME_GOLD }]) : null
  // A present waits for its button too
  const opens = desktop && S.presents.length > 0 && !S.opening && !S.opened
  const openButton = opens ? buttonsClient(elements, 'open-present', [{ key: 'open-present', label: t('🎁 Open!'), variant: 'primary', frame: FRAME_GOLD }]) : null
  // The desktop keeps a row of buttons along the pane's top, over the scene: the band's on
  // its left, the rest on its right. Folded, only ⋯ shows, in the corner over the scene.
  S.paneColumns = e.props.bodyColumns
  // The corner's lines at the pane's foot, and the rows they take, with one over them kept for
  // the minutes of focus left while it's on and the 🎧 stands there
  const lines = cornerLines(e.props.bodyColumns)
  const inCorner = (key) => lines.some((line) => line.includes(key))
  const focusRows = desktop && focusOn() && inCorner('focus') ? 1 : 0
  const footRows = lines.reduce((rows, line) => rows + lineRows(line), 0) + focusRows
  const unfolded = desktop && S.paneButtonsOpen
  // Worked out once, for the row and the rows it takes
  const topList = unfolded ? paneButtons() : []
  const topRow = unfolded ? [buttonsClient(elements, 'to-band', [{ ...BAND_BUTTON, tip: t(BAND_BUTTON.tip) }]), topButtons(elements, topList)] : []
  // ⇩ keeps a gap of its own from the rest, however they wrap beside it
  const top = unfolded ? [Box({ flexDirection: 'row', justifyContent: 'space-between', columnGap: TOP_ROW_GAP, paddingLeft: 2, paddingRight: 2, marginBottom: 1, children: topRow })] : []
  // The buttons paused, said so atop the pane
  const busy = clientsBusyLine(elements, e).map((line) => Box({ paddingX: 2, children: [line] }))
  // Folded, the button to unfold stands over the first row under the line
  const fold = desktop && !unfolded ? [Box({ position: 'absolute', top: busy.length, right: 2, children: [buttonsClient(elements, 'card', [unfoldButton()])] })] : []
  // Johto waiting for its Champion, in a gold bar atop the rest, clear of the folded ⋯
  const johtoRight = S.paneButtonsOpen ? 2 : foldClearance()
  const johto = johtoBarShown(desktop) ? [johtoBar(elements, e.props.bodyColumns, johtoRight)] : []
  const johtoRows = johto.length > 0 ? johtoBarRows(e.props.bodyColumns, johtoRight) : 0
  // The day at a glance, under the buttons along the top
  const today = desktop ? drawTodayStrip(elements) : []
  // A gym's leader stands over the scene, their switch button under them, or has a big row
  // under the rest when the rows the scene and those under it want leave room for it. That's
  // decided once a trainer, pane size, and the rows under the scene, so the row doesn't come and
  // go as their mons walk in, and is decided again as an Egg, a present, or a buddy row comes.
  const trainer = desktop ? shownTrainerKey() : null
  // Professor Oak big when the rows the scene and those under it want leave room for him
  const topRows = unfolded ? topRowRows(topList) : 0
  const over = topRows + johtoRows + todayRows(today) + busy.length
  // The pictures' rows as the pane draws them: on the desktop by the mon size's pixels
  const pictureRows = desktop ? paneRows : (rows) => rows
  const wanted = rowsWanted(pictureRows)
  // A trainer's leader line and button over the scene, the most they take
  const stripRows = trainer === null ? 0 : leaderStripRows(e.props.bodyColumns)
  const leaderMost = trainer === null ? 0 : stripRows + SWITCH_ROWS + FRAME_ROWS
  const room = e.props.scroll.bodyRows - footRows - over - wanted - leaderMost
  if (desktop) sizeOak(room, [e.props.scroll.bodyRows, e.props.bodyColumns, over, trainer, stripRows, footRows].join(' '))
  const others = over + (desktop ? errandRows() : 0)
  const switching = trainer === null ? 0 : partySwitchRows(e.props.bodyColumns)
  const switchRow = trainer === null ? 0 : partyRowRows(e.props.bodyColumns)
  const sized = [trainer, e.props.scroll.bodyRows, e.props.bodyColumns, others, switching, switchRow, wanted, footRows].join(' ')
  if (S.trainerRowFor !== sized) {
    const rows = trainer === null ? 0 : trainerRowRows(e.props.bodyColumns)
    // The scene as tall as the trainer's tallest mon makes it, whichever is out now
    const scene = trainer === null ? 0 : Math.max(0, pictureRows(trainerTeamRows()) - pictureRows(bandRows()))
    const spare = e.props.scroll.bodyRows - footRows - others - wanted - scene
    S.trainerRowFor = sized
    S.trainerRows = rows > 0 && spare >= 1 + rows ? rows : 0
    // The Party's section to switch in from under it, while the rows left hold it, its pictures
    // or else its row of buttons
    const left = spare - (S.trainerRows > 0 ? 1 + S.trainerRows : leaderStripRows(e.props.bodyColumns))
    const pictures = switching > 0 && S.switchRowPreview !== 'row' && (left >= switching || S.switchRowPreview === 'pictures')
    S.switchRows = pictures ? switching : switchRow > 0 && left >= switchRow ? switchRow : 0
    S.trainerFit = trainer === null ? null : rows + 1 + ' rows wanted, ' + spare + ' spare'
  }
  const big = trainer !== null && S.trainerRows > 0
  const gym = desktop ? gymSide(elements, await bagNow($), false, big, e.props.bodyColumns) : { leader: gymLeaderLine(elements), button: [], row: [], section: [] }
  const leader = [...gym.leader, ...gym.button]
  const leaderRows = desktop ? leaderStripRows(e.props.bodyColumns) : gymLeaderRows(e.props.bodyColumns)
  // Focus at hand in the bottom right corner, Cozy mode too, and a small DEBUG in the left one
  // while debug is on, a docked pane's spare rows pushing them down to the corners
  // The DEBUG word a button, five quick taps on it turning debug off; with debug off the empty
  // space where it stands takes the taps that turn it on
  const debugText = 'DEBUG' + (trainer !== null && S.trainerFit ? '  · trainer row: ' + S.trainerFit : '')
  const debugWords = clientsDown()
    ? S.probe ? [elements.Text({ dimColor: true, children: [debugText] })] : []
    : S.probe
      ? [buttonsClient(elements, 'debug-tap-off', [{ key: 'debug-tap-off', label: debugText, dimColor: true }])]
      : [elements.Client({ key: clientKey('debug-tap-on'), module: '../touch-client.js', flexGrow: 1, height: 1, props: { spots: [{ press: 'debug-tap-on', left: 0, right: 1, card: [] }] } })]
  // With more sessions open than this one, how many, their projects named under the pointer
  const sessions = S.sessionsOpen.length > 1 ? [sessionsButton(elements)] : []
  const debugMark = Box({ flexDirection: 'row', flexGrow: 1, gap: 2, alignItems: 'center', children: [...sessions, ...debugWords] })
  // Over the corner the words of a corner button while the pointer is over one, and else, over
  // the 🎧, the minutes of focus left while it's on, the corner's own Clients too small to hold
  // them; a button's words only while it stands there
  const cornerWords = inCorner(S.cornerHover) ? (CORNER_WORDS[S.cornerHover] ? t(CORNER_WORDS[S.cornerHover]) : buttonName(S.cornerHover)) : null
  const overFocus = cornerWords ?? (S.focusHover ? focusTip() : focusOn() ? focusLeft() + ' min' : null)
  const focusRow = focusRows > 0 ? [Box({ height: 1 })] : []
  const words = overFocus ? { key: cornerWords ? S.cornerHover : 'focus', text: overFocus, columns: e.props.bodyColumns } : null
  const focus = desktop ? [Box({ flexGrow: 1 }), ...focusRow, Box({ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingX: 2, children: [debugMark, cornerBox(elements, lines, words)] })] : []
  const maxRows = e.props.scroll.bodyRows - (desktop ? footRows : 0) - busy.length - topRows - johtoRows - todayRows(today) - (gym.leader.length > 0 ? leaderRows : 0) - (gym.button.length > 0 ? SWITCH_ROWS + (gym.framed ? FRAME_ROWS : 0) : 0) - (big ? 1 + S.trainerRows : 0) - (gym.section.length > 0 ? S.switchRows : 0)
  // An evolution the mon is ready for that waits for you has its button under the mon's meters
  const evolveButton = desktop ? evolveButtons(elements, await bagNow($), true) : null
  const site = { maxRows, bodyColumns: e.props.bodyColumns, buttons: battleButtons(elements), fill: desktop, careButton, careColumn: careColumnOf, touchSpot, hatchButton, openButton, evolveButton }
  const corner = drawScene(elements, e, site)
  // Each buddy gets a row of its own under the scene while the pane has room for it
  const buddies = drawBuddies(elements, e, site)
  // The desktop gives the Egg a row of its own under the buddies, when there's room
  const egg = desktop ? drawEggRow(elements, site) : []
  if (!desktop) S.eggInRow = false
  if (hatchButton && !S.eggInRow) egg.push(Box({ marginTop: 1, paddingLeft: 2, children: [hatchButton] }))
  // And a present one of its own under the Egg's
  const present = desktop ? drawPresentRow(elements, site) : []
  if (!desktop) S.presentInRow = false
  if (openButton && !S.presentInRow) present.push(Box({ marginTop: 1, paddingLeft: 2, children: [openButton] }))
  // And someone of an errand, with something to say or to pick, last, or while Professor Oak
  // has news, he and they right under the scene, where the band's 💬 leads
  const errand = desktop ? drawErrandRow(elements) : []
  // A day in the past's own row, right under the scene it shows in
  const memory = desktop ? drawMemoryRow(elements) : []
  // The strange radio signal's, while it lasts
  const signal = desktop ? drawSignalRow(elements) : []
  const oakFirst = desktop && (oakNow() !== null || callShown())
  const docked = e.props.placement === 'dock'
  return drawTimed(PANE_ID, drawStarted, Box({
    flexDirection: 'column',
    justifyContent: 'flex-start',
    position: 'relative',
    height: docked ? e.props.scroll.bodyRows : undefined,
    children: [...busy, ...top, ...johto, ...today, ...(desktop && S.askBirthday ? [birthdayPicker(elements)] : []), ...leader, Box({ flexDirection: 'row', justifyContent: 'flex-end', children: corner }), ...memory, ...signal, ...(oakFirst ? errand : []), ...buddies, ...egg, ...present, ...gym.row, ...gym.section, ...(oakFirst ? [] : errand), ...focus, ...fold],
  }))
}
