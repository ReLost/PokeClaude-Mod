// The Ranch's tab, opened from the Box, and the band while it shows the ranch: the meadow drawn
// as it moves, its mons a layer over its ground, which stays as it is, filling the tab below its words, a card for the mon the pointer is over and a
// pet for the one clicked, as the scene has them for the mon on show; and
// what the ranch gives saved as it comes: friendship, an item in the grass, as many a day as the
// ranch's level allows, an Egg from a pair fond of you that spent a while side by side, once a
// day at most, as a Day Care pair's, and the points that raise the ranch's level, each level
// told as it comes. Cozy mode, which sets items aside and has its Eggs come otherwise, has the
// friendship and the levels.

import { buttonsClient, clientKey, clientsDown, FRAME_GOLD, FRAME_GREY, FRAME_ROWS, radioButtons } from '../clients.js'
import { buttonRowCells, cellsOf } from '../cells.js'
import { DESKTOP_CELL_PX, DESKTOP_LINE_PX, PIXEL_PX, TICK_MS } from '../constants.js'
import { petLineFor, sleepPetLine } from '../petlines.js'
import { BERRY_EVERY_TICKS, eggFound, favoriteWhere, nightOwl, oakGone, oakVisit, trainerGone, trainerVisit, visitorComes, nextOutOf, ranchCandidates, ranchLight, FRIEND_TICKS, NIGHT, RANCH_TURN_MS, RANCH_PIXELS, RANCH_SPECIES, ranchBandSvg, ranchNow, ranchOpen, ranchSights, ranchSpots, ranchSvg, stepRanch } from '../ranch.js'
import { terrainOvals, FIRST_SEED, freshPlaced, grewOnRanch, roomToGrow, stepsRoom, zoneOf, seedOf } from '../ranchlayout.js'
import { idOf, decorOf, earnedExtras, fameEntry, fameParty, fameTeam, groundFrame, groundWaiting, ranchBackSvg } from '../ranchmeadow.js'
import { GYMS } from '../gyms.js'
import { JOHTO_GYMS } from '../gyms-johto.js'
import { departed } from '../johto.js'
import { BERRY_SOONER, friendPairs, friendsOf, JOB_WORDS, jobOf, jobsOut, keptPals, PAL_MOMENTS, palKey, palsOf, visitorKind } from '../ranchlife.js'
import { renamedPairs } from '../buddy.js'
import { andList, displayName } from '../names.js'
import { BIOME_LEVELS, BIOMES, earnedAt, earnedTerrain, FRESH_BIOMES, handPoints, sizePool, sizesOf, terrainFrom, terrainNow } from '../terrain.js'
import { S } from '../state.js'
import { flagFold, flipFold, openOnly, unlistedFold } from './folds.js'
import { shortCard } from '../texts.js'
import { layeredShot, photoCorner, savePhoto, tipAfter } from './photo.js'
import { isOpen } from '../trainerlevel.js'
import { bandRows, sceneMaxPx } from '../layout.js'
import { SIZES, zoomFor } from '../zoom.js'
import { itemName, t } from '../i18n.js'
import { frameTicks } from './blitting.js'
import { lookAt } from '../paint.js'
import { heldPane, panesChanged, readTab, tabChangedAlone } from './panes.js'
import { holdTab, introRows, roomUnderIntro } from './guide.js'
import { drawTimed } from './drawperf.js'
import { smallToast, toast } from './toasts.js'
import { canBreed, DAYCARE_FRIENDSHIP, daycareEgg } from '../egg.js'
import { dropFor, STONES } from '../items.js'
import { dexKey } from '../dex.js'
import { SPRITES } from '../frames.js'
import { BAND_MINUTES, levelWords, pointsFor, progressOf, RANCH_LEVEL_MOST, RANCH_POINTS, ranchLevel, ranchLevelOf, ranchPerks } from '../ranchlevel.js'
import { note } from './journaling.js'
import { oakExplains } from './lore.js'
import { FRIENDSHIP, friendshipOf, nameOf } from '../records.js'
import { bagNow, giveItem } from './bag.js'
import { logOnce } from './errors.js'
import { befriend } from './growth.js'
import { iceCreamLine, iceOn, iceSection } from './icework.js'
import { givenEgg, savedEgg, savedWaiting } from './hatching.js'
import { claimOnce, freshen, restoreMark, restoreSettled, saveRecords } from './saving.js'
import { markId } from './sessions.js'
import { researchSaw } from '../research.js'
import { sawOnRanch } from './researching.js'
import { isRaining } from '../weather.js'
import { oakNoteOf } from '../oaknotes.js'
import { dayKey, fullDate } from '../dates.js'
import { RANCH_BAND_ID, RANCH_PANE_ID } from './paneids.js'
import { DEX_KEY, LORE_TOLD_KEY, RANCH_BERRY_KEY, RANCH_BIOMES_KEY, RANCH_BIOMES_TOLD_KEY, RANCH_DIGEST_KEY, RANCH_EGG_KEY, RANCH_FINDS_KEY, RANCH_FOLDED_KEY, RANCH_FRIEND_KEY, RANCH_HIDDEN_KEY, RANCH_KEPT_KEY, RANCH_LAST_OUT_KEY, RANCH_LEVEL_TOLD_KEY, RANCH_LOOKED_KEY, RANCH_MINUTE_KEY, RANCH_NEW_KEY, RANCH_OAK_KEY, RANCH_ON_BAND_KEY, RANCH_PALS_KEY, RANCH_PAL_KEY, RANCH_PETS_KEY, RANCH_PROGRESS_KEY, RANCH_SEED_KEY, RANCH_SIZES_KEY, RANCH_STATUE_TEAM_KEY, RANCH_VISIT_KEY } from '../storekeys.js'

// The columns of the tab the meadow leaves either side
const SIDE_COLUMNS = 2
// A pet's heart over the mon, for a moment
const HEART_TICKS = 40
// A minute, in milliseconds and in ticks, as the ranch's time is counted in its points
const MINUTE_MS = 60 * 1000
const MINUTE_TICKS = MINUTE_MS / TICK_MS
// The odds a find, once the ranch's level brings them, is an evolution stone, rare from 1.4.5
const STONE_ODDS = 1 / 24
// A tab not drawn for a second, as one out of sight isn't, asked to draw again once a second
const UNSEEN_TICKS = 20
// How often ⓘ's words in the meadow's place are asked to draw again
const LISTED_TICKS = 10000 / TICK_MS

// How far off the Ranch is while its species count is short, for its tab and its locked button
export const ranchLockedWords = () => t('🔒 The Ranch opens at {goal} species caught: {n}/{goal} so far. Each new species you catch brings it closer.', { goal: RANCH_SPECIES, n: S.caughtCount })

export function registerRanch(on) {
  on('ui.render', { component: 'Pane', requestId: RANCH_PANE_ID }, async ($, e) => {
    await readTab($, e.requestId)
    // The meadow itself looked at again after a while away, what happened since is told over it
    // for a while, the Extras over it too; ⓘ's words in its place look at nothing
    const meadowView = ranchOpen() && e.surface === 'desktop' && !S.ranchInfo && ranchCandidates().length > 0
    if (meadowView && S.tick - (S.ranchMeadowAt ?? -Infinity) > LOOKED_AWAY_TICKS) await tellSince($)
    S.ranchDrawnAt = S.tick
    if (meadowView) Object.assign(S, { ranchMeadowAt: S.tick, ranchLooked: S.nowMs })
    const elements = $.ui.resolve(e)
    const { Box, Client, Svg, Text } = elements
    if (e.surface !== 'desktop') return Text({ children: [t('The Ranch shows on the desktop.')] })
    if (!isOpen('collection')) return Text({ children: [t('🔒 The Ranch opens with your Box, at Trainer Lv. 2.')] })
    if (!ranchOpen()) return Text({ children: [ranchLockedWords()] })
    await ensureRanchSeed($)
    const held = heldPane(e)
    if (held) return held
    const columns = Math.max(20, e.props.bodyColumns - SIDE_COLUMNS)
    const width = (columns * DESKTOP_CELL_PX) / PIXEL_PX
    const height = Math.floor((meadowRows(e) * DESKTOP_LINE_PX) / PIXEL_PX)
    const ranch = ranchNow(S.nowMs, { width, height })
    const svg = ranchSvg()
    S.ranchSentSvg = svg
    // None of the box free to come out: the tab as ever, its words in the meadow's place
    const none = ranch.residents.length === 0
    // The Bag read for the stand's card, as its next Ice Cream goes by it
    if (S.iceCart) await bagNow($)
    if (none) S.ranchTip = S.ranchTip === 'photo' ? null : S.ranchTip
    const layer = clientsDown() ? [] : [Client({ key: clientKey('ranch-spots'), module: '../touch-client.js', width: '100%', height: '100%', props: { spots: touchSpotsFor('tab'), rows: (height * PIXEL_PX) / DESKTOP_LINE_PX, columns } })]
    // The ground, as it stays frame after frame, and over it the mons, then the spots a click lands on
    const sized = { width: columns * DESKTOP_CELL_PX, height: height * PIXEL_PX }
    const over = (children) => Box({ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, children })
    // The light of the hour over the ground and the mons: night's dark, dusk's and dawn's warmth
    const light = ranchLight(new Date(S.nowMs).getHours(), S.ranch.width, S.ranch.height)
    S.ranchSentLight = light
    const meadow = Box({
      flexDirection: 'column',
      position: 'relative',
      children: [Svg({ source: ranchBackSvg(), alt: t('The Ranch'), ...sized }), over([Svg({ source: svg, alt: t('The Ranch'), ...sized })]), ...(light ? [over([Svg({ source: light, alt: t('The Ranch'), ...sized })])] : []), over(layer)],
    })
    return holdTab(elements, e, Box({
      flexDirection: 'column',
      gap: 1,
      paddingX: 1,
      // As tall as the tab, so the 📷 stands at its very bottom, but for debug's DEBUG row under it
      minHeight: roomUnderIntro(e) - (S.probe ? DEBUG_MARK_ROWS : 0),
      children: [
        Box({ flexDirection: 'row', gap: 2, alignItems: 'center', children: [Text({ bold: true, children: ['🏡 ' + t('The Ranch')] }), Box({ flexDirection: 'column', children: ranchLevelLines().map((line) => Text({ dimColor: true, wrap: 'truncate-end', children: [line] })) }), ...(iconsAlone(e) ? [] : titleIcons(elements))] }),
        // On a narrow tab its icons in a row of their own, so none is pushed past its edge
        ...(iconsAlone(e) ? [Box({ flexDirection: 'row', gap: 2, children: titleIcons(elements) })] : []),
        // With debug on, its layout buttons in a row of their own, so the title row stays in the tab
        ...(S.probe ? [Box({ flexDirection: 'row', gap: 2, children: layoutButtons(elements) })] : []),
        // Two rows for it whatever it says, so a long one wraps and the meadow keeps its size
        Box({ height: SLOT_ROWS, overflow: 'hidden', children: [Text({ dimColor: true, children: [slotWords()] })] }),
        ...(S.ranchExtras ? [extrasBar(elements)] : []),
        ...(S.ranchStand && iceOn() ? await iceSection(elements, $) : []),
        S.ranchInfo ? infoList(elements) : none ? Text({ dimColor: true, children: [t('No mon of your box can come out right now: the one on show, buddies, and fainted or healing mons stay off the Ranch.')] }) : meadow,
        ...(none ? [] : [Box({ flexGrow: 1, flexDirection: 'column', justifyContent: 'flex-end', children: [photoCorner(elements, { key: 'ranch-photo', hover: RANCH_TIP + 'photo', words: S.ranchTip === 'photo' ? t('Photo of the Ranch') : null })] })]),
      ],
    }))
  })
}

// The tab's two rows of words over the meadow, cut past them so the meadow keeps its size and its
// things where they stand: the tip of the title row's button the pointer is over, else what
// happened since it was last looked at, for a while, else what the next level brings, or that all
// are reached
const slotWords = () =>
  S.ranchTip && RANCH_TIPS[S.ranchTip]
    ? RANCH_TIPS[S.ranchTip]()
    : S.ranchDigestShown && S.tick < S.ranchDigestShown.until
    ? S.ranchDigestShown.line
    : ranchLevel() < RANCH_LEVEL_MOST
      ? t('At Lv. {level}: {brings}.', { level: ranchLevel() + 1, brings: levelWords(ranchLevel() + 1) })
      : t("Every level of the Ranch reached.")
// ⓘ's words, in the meadow's place: what the next level brings in full, what the
// ranch is and gives, Cozy mode's the friendship alone, what the band shows while it's there, at
// night why all lie still, what earns points, and who comes out next
function infoList(elements) {
  const { Box, Text } = elements
  // A table of a label, bold, in a column of its own, and what it says beside it, wrapping
  const row = (label, value) =>
    Box({ flexDirection: 'row', gap: 2, children: [Box({ width: INFO_LABEL_COLUMNS, flexShrink: 0, children: [Text({ bold: true, children: [label] })] }), Box({ flexGrow: 1, flexShrink: 1, minWidth: 0, children: [value] })] })
  const words = (text) => Text({ dimColor: true, children: [text] })
  const points = Box({ flexDirection: 'column', children: pointsRows().map(([source, worth]) => Box({ flexDirection: 'row', gap: 2, children: [Box({ flexGrow: 1, flexShrink: 1, minWidth: 0, children: [words(source)] }), Text({ children: [worth] })] })) })
  const table = [
    ...(ranchLevel() < RANCH_LEVEL_MOST ? [row(t('Next level'), words(t('At Lv. {level}: {brings}.', { level: ranchLevel() + 1, brings: levelWords(ranchLevel() + 1) })))] : []),
    row(t('The Ranch'), words(t('Mons of your box live here, a few at a time. Point at one for its card, click to pet it.') + ' ' + (S.cozy ? t('While this tab is open they grow fonder of you.') : t('While this tab is open they grow fonder of you, and may find an item or an Egg.')))),
    ...(ranchLevel() < RANCH_LEVEL_MOST ? [row(t('Points'), points)] : []),
    ...(nextOutName() ? [row(t('Next out of the barn'), words(nameOf(nextOutName())))] : []),
    ...(friendPairs().length > 0 ? [row(t('Friendships'), words(friendPairs().map(([a, b]) => nameOf(a) + ' 🤝 ' + nameOf(b)).join(', ')))] : []),
    ...(S.ranchOnBand ? [row(t('On the band'), words(t('On the band too while your mon is in the pane: to look at and pet only.')))] : []),
    ...(NIGHT(new Date(S.nowMs).getHours()) ? [row(t('Night'), words(t('They sleep by the barn till 6:00.')))] : []),
  ]
  // What the levels hold, folded away till asked for: those reached as they are, the rest as hints
  const levels = S.ranchLevelsOpen ? levelsAhead().map(([level, text, reached]) => row(t('Lv. {level}', { level }), reached ? words(text) : Text({ italic: true, dimColor: true, children: [text] }))) : []
  const fold = buttonsClient(elements, 'ranch-levels', [{ key: 'ranch-levels', label: (S.ranchLevelsOpen ? '▾ ' : '▸ ') + t('What the levels hold'), frame: FRAME_GREY }])
  return Box({ flexDirection: 'column', gap: 1, children: [...table, fold, ...levels] })
}
const INFO_LABEL_COLUMNS = 22
// What earns the ranch its points, as rows of what and how many, Cozy mode's without the finds and
// Eggs it leaves out
const pts = (n) => t(n === 1 ? '{n} pt' : '{n} pts', { n })
const pointsRows = () => [
  [t('A minute by day with this tab open'), t(RANCH_POINTS.minute === 1 ? '{n} pt, a quarter as fast on the band' : '{n} pts, a quarter as fast on the band', { n: RANCH_POINTS.minute })],
  [t('A berry eaten'), pts(RANCH_POINTS.berry)],
  [t('A mon petted now and then'), pts(RANCH_POINTS.pet)],
  ...(S.cozy ? [] : [[t('A find'), pts(RANCH_POINTS.find)], [t('An Egg'), pts(RANCH_POINTS.egg)]]),
  [t('Each kind new to the Ranch'), pts(RANCH_POINTS.kind)],
]
// Each level, Lv. 2 to the last: one reached says what it brought, and the place for a new biome
// it gave; one ahead only hints, so what it holds is a little surprise
const LEVEL_HINTS = {
  2: () => t('🌷 Something colorful takes root, and one more comes out to play'),
  3: () => (S.cozy ? t('🪑 Somewhere to sit and watch, and the land stirs') : t('🪑 Somewhere to sit and watch, the grass gives up a little more, and the land stirs')),
  4: () => t('🫐 Something sweet to snack on, and the barn stretches'),
  5: () => t('🏡 One of them may stay for good, something glows warm at night, and the land stirs'),
  6: () => t('🪣 Water from deep down, and another friend comes out'),
  7: () => (S.cozy ? t('🐝 A busy buzzing, a tower by the barn, and the land stirs') : t('🐝 A busy buzzing, a tower by the barn, a more generous grass, and the land stirs')),
  8: () => t('🫐 The sweet thing grows sweeter'),
  9: () => (S.cozy ? t('🎃 Someone keeps watch over the field, one more comes out, and the land stirs') : t('🎃 Someone keeps watch over the field, the grass may hide what changes a mon, one more comes out, and the land stirs')),
  10: () => (S.cozy ? t('🌬 The wind gets to work, the barn is crowned, and one more comes out') : t('🌬 The wind gets to work, the barn is crowned, one more comes out, and the grass is at its most generous')),
}
function levelsAhead() {
  return Array.from({ length: RANCH_LEVEL_MOST - 1 }, (_, k) => k + 2).map((level) => {
    const reached = ranchLevel() >= level
    const plain = BIOME_LEVELS.includes(level) ? t('{words}, and a place for a new biome', { words: levelWords(level) }) : levelWords(level)
    return [level, reached ? plain : LEVEL_HINTS[level](), reached]
  })
}
export async function toggleRanchLevels($) {
  await flipFold($, ranchFolds(), 'levels')
  tabChangedAlone(RANCH_PANE_ID)
}
// The Ranch's folds, what the levels hold and the Extras' two sections, one open at a time
export function ranchFolds() {
  return { levels: flagFold('ranchLevelsOpen'), decor: unlistedFold('ranchFolded', RANCH_FOLDED_KEY, 'decor'), biomes: unlistedFold('ranchFolded', RANCH_FOLDED_KEY, 'biomes') }
}
// The one of the box who'd come out next, as the turns go round, none while all are out
const nextOutName = () => (S.ranch ? nextOutOf(ranchCandidates().filter((name) => !S.ranch.residents.some((r) => r.name === name))) : null)

// The button that unfolds the tab's words, or folds them away
const infoButton = (elements) => buttonsClient(elements, 'ranch-info', [{ key: 'ranch-info', label: 'ⓘ', frame: FRAME_GREY }], null, RANCH_TIP + 'info')
// The title row's buttons' tips, told in the row under it while the pointer is over one, so
// none widens its button and pushes the row past the tab
export const RANCH_TIP = 'ranch-tip:'
const RANCH_TIPS = {
  info: () => (S.ranchInfo ? t('Back to the meadow') : ranchLevel() < RANCH_LEVEL_MOST ? t('What the Ranch is, and what earns its points') : t('What the Ranch is, and who comes out next')),
  band: () => (S.ranchOnBand ? t('📌 Take off the band') : t('📌 Put on the band')) + ': ' + t('The Ranch on the band while your mon is in the pane'),
  extras: () => (S.ranchExtras ? t('🧺 Close the Extras') : t('🧺 Extras') + ': ' + t('Show or put away what the Ranch earned, and set its biomes')),
  stand: () => (S.ranchStand ? t('🍦 Close the ice cream stand') : t('🍦 Ice cream stand') + ': ' + t('Who serves at the cart, and how its Ice Cream comes along')),
}
// The 📷 in the corner tells its words over itself; the title row's, in the row under it
export function pointAtRanchButton(name, over) {
  const tip = tipAfter(S.ranchTip, name, over)
  if (tip === S.ranchTip) return
  S.ranchTip = tip
  tabChangedAlone(RANCH_PANE_ID)
}
export function toggleRanchInfo() {
  S.ranchInfo = !S.ranchInfo
  S.ranchExtras = false
  S.ranchStand = false
  tabChangedAlone(RANCH_PANE_ID)
}

// In Cozy mode the Ranch opens with the Box, no catch reaching its count to tell it: Professor
// Oak tells it once the Box is open, looked at every COZY_RANCH_TICKS till then, once a save is
// loaded, as he tells each thing once a save; never to one he told the Ranch already, as Trainer or
// Free mode's count had him
const COZY_RANCH_TICKS = 10000 / TICK_MS
export function stepCozyRanch($) {
  if (S.cozyRanchTold || S.tick % COZY_RANCH_TICKS !== 0 || !S.cozy || S.choosing || !isOpen('collection') || !ranchOpen()) return
  S.cozyRanchTold = true
  tellCozyRanch($).catch((err) => {
    S.cozyRanchTold = false
    logOnce($, err)
  })
}
async function tellCozyRanch($) {
  const told = await $.store.get(LORE_TOLD_KEY)
  if (Array.isArray(told) && told.includes('ranch')) return
  await oakExplains($, 'ranchCozy')
}

// The Ranch's 📷, a small thing, in the tab's bottom corner as the Pokémon tab's is, its words
// over it while the pointer is: the meadow as it's drawn now, its ground, its mons, and the hour's
// light, saved as a page
export function ranchPhoto($) {
  if (!S.ranch) return Promise.resolve({ text: t('Open the Ranch first.') })
  const light = ranchLight(new Date(S.nowMs).getHours(), S.ranch.width, S.ranch.height)
  return savePhoto($, [layeredShot(ranchBackSvg(), ranchSvg(), light)], ['🏡 ' + t('The Ranch') + ', Lv. ' + ranchLevel()])
}

// What happened on the ranch, kept a while under ranchDigest for its tab to tell once looked at
// again: the points it earned, the berries eaten, the items found, the Eggs, the kinds new to it
const LOOKED_AWAY_TICKS = 30000 / TICK_MS
const DIGEST_TICKS = 120000 / TICK_MS
const DIGEST_KEPT = 200
const DIGEST_MS = 2 * 24 * 60 * 60 * 1000
// What happens in a quarter of an hour goes in one entry, at its latest moment, unless the meadow
// was looked at since, so the list stays short, two days of it kept; and nothing goes in while
// this session's meadow is looked at, seen as it happens
const DIGEST_MERGE_MS = 15 * 60 * 1000
const viewingNow = () => S.ranchMeadowAt !== null && S.tick - S.ranchMeadowAt <= LOOKED_AWAY_TICKS
const DIGEST_COUNTS = ['points', 'berries', 'eggs', 'kinds', 'friends', 'visitors']
let digestWrites = Promise.resolve()
function noteDigest($, entry) {
  if (viewingNow()) return Promise.resolve()
  const run = digestWrites.then(() => digestNow($, entry))
  digestWrites = run.catch(() => null)
  return run
}
async function digestNow($, entry) {
  const saved = await $.store.get(RANCH_DIGEST_KEY)
  const now = S.nowMs
  const kept = (Array.isArray(saved) ? saved : []).filter((e) => e && Number.isFinite(e.at) && now - e.at < DIGEST_MS)
  const last = kept.at(-1)
  const looked = await lookedAt($)
  const merge = last && Math.floor(last.at / DIGEST_MERGE_MS) === Math.floor(now / DIGEST_MERGE_MS) && last.at > looked
  const sum = (field) => (Number(merge ? last[field] : 0) || 0) + (Number(entry[field]) || 0)
  const counts = Object.fromEntries(DIGEST_COUNTS.filter((field) => sum(field) > 0).map((field) => [field, sum(field)]))
  const finds = [...(merge && Array.isArray(last.finds) ? last.finds : []), ...(entry.find ? [entry.find] : [])]
  const fresh = { ...counts, ...(finds.length > 0 ? { finds } : {}), at: now }
  await $.store.set(RANCH_DIGEST_KEY, [...(merge ? kept.slice(0, -1) : kept), fresh].slice(-DIGEST_KEPT))
}
async function tellSince($) {
  const saved = await $.store.get(RANCH_DIGEST_KEY)
  // Since the meadow was last looked at, in this session or another, else in the last 12 hours
  const looked = await lookedAt($)
  const since = Number.isFinite(looked) ? looked : S.nowMs - DIGEST_MS / 4
  const fresh = (Array.isArray(saved) ? saved : []).filter((e) => e && Number.isFinite(e.at) && e.at > since)
  const sum = (field) => fresh.reduce((n, e) => n + (Number(e[field]) || 0), 0)
  const finds = fresh.flatMap((e) => (Array.isArray(e.finds) ? e.finds : [])).filter((item) => typeof item === 'string')
  // What matters most first, as the row is cut to fit: Eggs, finds, friendships, new kinds,
  // visitors, berries, points
  const parts = [
    ...(sum('eggs') > 0 ? [t(sum('eggs') === 1 ? 'an Egg' : '{n} Eggs', { n: sum('eggs') })] : []),
    ...(finds.length > 0 ? [t('found: {items}', { items: finds.map(itemName).join(' / ') })] : []),
    ...(sum('friends') > 0 ? [t(sum('friends') === 1 ? '{n} new friendship' : '{n} new friendships', { n: sum('friends') })] : []),
    ...(sum('kinds') > 0 ? [t(sum('kinds') === 1 ? '{n} new kind' : '{n} new kinds', { n: sum('kinds') })] : []),
    ...(sum('visitors') > 0 ? [t(sum('visitors') === 1 ? '{n} visitor' : '{n} visitors', { n: sum('visitors') })] : []),
    ...(sum('berries') > 0 ? [t(sum('berries') === 1 ? '{n} berry eaten' : '{n} berries eaten', { n: sum('berries') })] : []),
    ...(sum('points') > 0 ? [t(sum('points') === 1 ? '+{n} pt' : '+{n} pts', { n: sum('points') })] : []),
  ]
  // Nothing new, a line still on show stays its while
  if (parts.length === 0) return
  S.ranchDigestShown = { line: t('Since you last looked: {list}.', { list: andList(parts) }), until: S.tick + DIGEST_TICKS }
  // The look that told it saved at once, so a session closed now never tells it again
  S.ranchLookedSaved = null
  tabChangedAlone(RANCH_PANE_ID)
}
// The meadow's look saved for every session once a minute at most while it's looked at, the later
// kept, so a session started next tells only what came after
const LOOK_SAVE_MS = 60000
async function saveLooked($) {
  const looked = S.ranchLooked
  S.ranchLookedSaved = looked
  if (!(await restoreSettled($))) return
  const saved = Number(await $.store.get(RANCH_LOOKED_KEY)) || 0
  if (saved < looked || saved > S.nowMs) await $.store.set(RANCH_LOOKED_KEY, looked)
}
// When the meadow was last looked at, this session's or another's saved, one saved ahead of the
// clock, as a clock set back leaves, no look at all
async function lookedAt($) {
  const saved = Number(await $.store.get(RANCH_LOOKED_KEY)) || -Infinity
  return Math.max(S.ranchLooked ?? -Infinity, saved > S.nowMs ? -Infinity : saved)
}
// The rows the meadow fills: what the tab leaves under its title row with its framed button and
// its row of words, with debug on the layout buttons' framed row and its DEBUG row, a row between
// each, never fewer than the band's row takes; the busy line, up
// a while, pushes it down rather than shrinking it, so its things stay where they stand
const LEAST_ROWS = (RANCH_PIXELS * PIXEL_PX) / DESKTOP_LINE_PX
// The rows the 📷 takes at the tab's bottom: its own, and the one between it and the meadow
const PHOTO_ROWS = 2
// The DEBUG row debug's corner puts under every tab
const DEBUG_MARK_ROWS = 1
// The rows the words over the meadow take, always, a long line of what happened since wrapping
const SLOT_ROWS = 2
// The columns the title row needs for its words, its level, and its icons at their widest, on the
// band and one of the frames open, as only one is at a time, each framed, two between each and the
// tab's own edges; a tab narrower has the icons in a row under it, whichever are open, so opening
// one never moves the meadow's things
const TITLE_EDGES = 2
function titleColumns() {
  const icons = ['ⓘ', '📌 ' + t('On the band'), ...(iceOn() ? ['🍦'] : []), '🧺 ' + t('Close')]
  const parts = [cellsOf('🏡 ' + t('The Ranch')), Math.max(...ranchLevelLines().map(cellsOf)), ...icons.map((label) => buttonRowCells([{ label, frame: FRAME_GREY }]))]
  return parts.reduce((sum, cells) => sum + cells, 0) + 2 * (parts.length - 1) + TITLE_EDGES
}
const iconsAlone = (e) => e.props.bodyColumns < titleColumns()
const titleIcons = (elements) => [infoButton(elements), bandButton(elements), ...(iceOn() ? [standButton(elements)] : []), extrasButton(elements)]
function meadowRows(e) {
  const used = 1 + FRAME_ROWS + (iconsAlone(e) ? 1 + 1 + FRAME_ROWS : 0) + (S.probe ? 1 + FRAME_ROWS + 1 + DEBUG_MARK_ROWS : 0) + 1 + SLOT_ROWS + 1 + PHOTO_ROWS
  // The paused buttons' line pushes the meadow down rather than shrinking it, so its things stay put
  return Math.max(LEAST_ROWS, e.props.scroll.bodyRows - introRows(e.requestId, e.props.bodyColumns) - used)
}

// The button that puts the ranch on the band, or takes it off
// Its icon alone, so the title row fits the tab, framed gold and saying so while the Ranch is on the band
const bandLabel = () => (S.ranchOnBand ? '📌 ' + t('On the band') : '📌')
const bandButton = (elements) => buttonsClient(elements, 'ranch-band', [{ key: 'ranch-band', label: bandLabel(), frame: S.ranchOnBand ? FRAME_GOLD : FRAME_GREY }], null, RANCH_TIP + 'band')

// The button that opens the Extras over the meadow, or closes them, framed gold while they're open
const extrasLabel = () => (S.ranchExtras ? '🧺 ' + t('Close') : '🧺')
const extrasButton = (elements) => buttonsClient(elements, 'ranch-extras', [{ key: 'ranch-extras', label: extrasLabel(), frame: S.ranchExtras ? FRAME_GOLD : FRAME_GREY }], null, RANCH_TIP + 'extras')
export function toggleRanchExtras() {
  S.ranchExtras = !S.ranchExtras
  S.ranchInfo = false
  S.ranchStand = false
  tabChangedAlone(RANCH_PANE_ID)
}

// The button that opens the ice cream stand's frame over the meadow, or closes it, framed gold while
// it's open, there while the stand serves
const standLabel = () => (S.ranchStand ? '🍦 ' + t('Close') : '🍦')
const standButton = (elements) => buttonsClient(elements, 'ranch-stand', [{ key: 'ranch-stand', label: standLabel(), frame: S.ranchStand ? FRAME_GOLD : FRAME_GREY }], null, RANCH_TIP + 'stand')
export function toggleRanchStand() {
  S.ranchStand = !S.ranchStand
  S.ranchInfo = false
  S.ranchExtras = false
  tabChangedAlone(RANCH_PANE_ID)
}

// The things the ranch earned, each as the Extras call it: on as it comes, off putting it away for
// every session, under ranchHidden
const EXTRA_LABELS = {
  flowers: '🌷 Flower bed',
  bench: '🪑 Bench',
  bush: '🫐 Berry bush',
  campfire: '🔥 Campfire',
  well: '🪣 Well',
  hive: '🐝 Beehive',
  scarecrow: '🎃 Scarecrow',
  windmill: '🌬 Windmill',
  badges: '🏅 Badge cases on the barn',
  statues: '🗿 Hall of Fame statues',
}
// The Extras over the meadow, which stays as it was, so what a choice changes shows on it at
// once: each thing earned, the statues, and each biome in an even frame, its name over its radio
// buttons, the frames side by side in rows that wrap
function extrasBar(elements) {
  const { Box, Text } = elements
  // The chosen one's press does nothing, as Settings' does, so nothing is written for it
  const named = (label, choices, chosen) => ({ group: [{ text: label, bold: true }, ...radioButtons(choices, chosen).map((b) => (b.key === chosen ? { ...b, key: RANCH_NOW + chosen } : b))] })
  const sides = (prefix, list) => list.map((side) => ({ key: prefix + side, label: t(TERRAIN_SIDES[side]) }))
  const things = earnedExtras().filter((extra) => extra !== 'statues')
  const thingCards = things.map((extra) => named(t(EXTRA_LABELS[extra]), sides('ranch-show:' + extra + ' ', ['on', 'off']), 'ranch-show:' + extra + ' ' + (S.ranchHidden.includes(extra) ? 'off' : 'on')))
  // The statues the Hall of Fame's winners, its whole team, or none, in a frame beside the things';
  // the whole team asked for and none kept yet, said, the winners standing till one is
  const statueSide = S.ranchHidden.includes('statues') ? 'off' : S.ranchStatueTeam ? 'team' : 'winners'
  const statuesEarned = earnedExtras().includes('statues')
  const statueCards = statuesEarned ? [named(t(EXTRA_LABELS.statues), sides('ranch-show:statues ', ['winners', 'team', 'off']), 'ranch-show:statues ' + statueSide)] : []
  const decor = [
    ...(things.length === 0 ? [Text({ dimColor: true, children: [t("Nothing earned for the meadow yet: the Ranch's levels bring things for it.")] })] : []),
    ...(thingCards.length + statueCards.length > 0 ? [buttonsClient(elements, 'ranch-things', [...thingCards, ...statueCards], 'cards')] : []),
    ...(statuesEarned && statueSide === 'team' && !fameParty() ? [Text({ dimColor: true, children: [t('The whole team stands from your next Hall of Fame on; till then, the mons that won its battles.')] })] : []),
  ]
  // The biomes' sizes by the Pokédex, or set by hand from the steps they've grown, Cozy mode's by
  // the Pokédex alone; each biome's name and its choices, or when it comes, or that this ranch has
  // no room for it, each framed and named in the color of its ground on the meadow
  const byHand = handPoints() !== null
  const sizes = S.cozy
    ? []
    : [buttonsClient(elements, 'ranch-sizes', [
        named(t('Biome sizes'), [{ key: 'ranch-sizes:auto', label: t('By the Pokédex') }, { key: 'ranch-sizes:manual', label: t('By hand') }], 'ranch-sizes:' + (byHand ? 'manual' : 'auto')),
        ...(byHand ? [{ text: t('Points to share: {n} of {pool}', { n: pointsFree(), pool: sizePool(S.caughtKinds) }), dimColor: true }] : []),
      ])]
  const biomes = biomesToSet().map(({ key, sides: open, at }) => {
    const { group: [name, ...rest] } = open.length > 0
      ? byHand ? handGroup(key, named, sides) : named(t(BIOME_LABELS[key]), sides('ranch-terrain:' + key + ' ', open), 'ranch-terrain:' + key + ' ' + terrainSide(key))
      : { group: [{ text: t(BIOME_LABELS[key]), bold: true }, { text: at ? t('🔒 Comes at Ranch Lv. {level}', { level: at }) : t('No room for it on this Ranch'), dimColor: true }] }
    const frame = groundFrame(key)
    return { group: [{ ...name, color: frame }, ...rest], frame }
  })
  // Two sections, each under its title and its words: the things earned and the statues, then the
  // biomes, a row between; each folded by its title, as the Pokédex's types are, for every session
  const section = (which, title, words, rows) => {
    const open = !S.ranchFolded.includes(which)
    const fold = buttonsClient(elements, 'ranch-fold-' + which, [{ key: 'ranch-fold:' + which, label: (open ? '▾ ' : '▸ ') + title, plain: true, bold: true }])
    return Box({ flexDirection: 'column', children: [fold, ...(open ? [Text({ dimColor: true, children: [words] }), ...rows] : [])] })
  }
  return Box({
    flexDirection: 'column',
    gap: 1,
    children: [
      section('decor', t('🌷 Decorations'), t("What the Ranch earned shows by itself: turn each on or off here, the meadow below as it changes."), decor),
      section('biomes', t('🗺️ Biomes'), t("New biomes get a place at the Ranch's Lv. 3, 5, 7, and 9, off at first; they grow with your Pokédex, or by hand."), [...sizes, ...(biomes.length > 0 ? [buttonsClient(elements, 'ranch-terrain', biomes, 'cards')] : [])]),
    ],
  })
}
// A biome's size set by hand: a new one's on and off, then − and + about a dot for each step it's
// given of those its room allows, each pressable only while it may go so, the pool's free points
// for +; one with no room to grow says so
function handGroup(key, named, sides) {
  const label = t(BIOME_LABELS[key])
  const off = S.ranchHidden.includes(key)
  const onOff = FRESH_BIOMES.includes(key) ? named(label, sides('ranch-terrain:' + key + ' ', ['on', 'off']), 'ranch-terrain:' + key + ' ' + (off ? 'off' : 'on')).group : [{ text: label, bold: true }]
  const room = stepsRoom(key)
  if (off) return { group: onOff }
  const given = terrainNow()[key] ?? 0
  if (room === 0 && given === 0) return { group: [...onOff, { text: t('No room to grow'), dimColor: true }] }
  const step = (sign, may) => (may ? { key: 'ranch-grow:' + key + ' ' + sign, label: sign === '+' ? '+' : '−', variant: 'primary' } : { text: sign === '+' ? '+' : '−', dimColor: true })
  return { group: [...onOff, step('-', given > 0), { text: '●'.repeat(given) + '○'.repeat(Math.max(0, room - given)) }, step('+', given < room && pointsFree() > 0)] }
}
// The steps of the pool not given to any biome on the Ranch
const pointsFree = () => sizePool(S.caughtKinds) - Object.values(terrainNow()).reduce((n, steps) => n + steps, 0)
// The biomes there's a choice for, as the kinds caught brought them: a first one grown, with its
// start size or grown; a new one come, off, at its start size, or grown once it has; one with no
// room on this ranch's layout said so, with none
export const RANCH_NOW = 'ranch-now:'
const TERRAIN_SIDES = { off: 'Off', on: 'On', start: 'Start size', grown: 'Grown size', winners: 'Winners', team: 'Whole team' }
function biomesToSet() {
  const earned = earnedTerrain(S.caughtKinds)
  return BIOMES.flatMap(({ key, fresh }) => {
    const { steps } = earned[key]
    // A size to choose only where its room lets it grow; set by hand, every first one, so a step
    // given one is never out of reach
    if (!fresh) return handPoints() || (steps > 0 && roomToGrow(key)) ? [{ key, sides: ['start', 'grown'] }] : []
    if (steps === 0) return []
    if (!freshPlaced().includes(key)) return [{ key, sides: [] }]
    if (!S.ranchBiomes.includes(key)) return [{ key, sides: [], at: placeLevelOf(key) }]
    return [{ key, sides: steps > 1 && roomToGrow(key) ? ['start', 'grown', 'off'] : ['on', 'off'] }]
  })
}
function terrainSide(key) {
  if (S.ranchHidden.includes(key)) return 'off'
  if (FRESH_BIOMES.includes(key) && (earnedTerrain(S.caughtKinds)[key].steps < 2 || !roomToGrow(key))) return 'on'
  return S.ranchHidden.includes('grown:' + key) ? 'start' : 'grown'
}
// The things put away and the biomes set back or off, changed as read again just before it's
// written, for every session; answers whether it was written
async function changeHidden($, change) {
  if (!(await restoreSettled($))) return false
  const saved = await $.store.get(RANCH_HIDDEN_KEY)
  const now = change(Array.isArray(saved) ? saved.filter((name) => typeof name === 'string') : [])
  await $.store.set(RANCH_HIDDEN_KEY, now)
  S.ranchHidden = now
  tabChangedAlone(RANCH_PANE_ID)
  return true
}
// One shown or put away
export function showExtra($, extra, on) {
  return changeHidden($, (was) => (on ? was.filter((name) => name !== extra) : [...new Set([...was, extra])]))
}
// The statues shown as the Hall of Fame's winners or its whole team, saved for every session, or put away
export async function setStatues($, side) {
  if (side !== 'off' && (await restoreSettled($))) {
    S.ranchStatueTeam = side === 'team'
    await $.store.set(RANCH_STATUE_TEAM_KEY, S.ranchStatueTeam)
  }
  return showExtra($, 'statues', side !== 'off')
}
// A biome turned off, at its start size, or on, grown as far as the kinds caught take it
export function setTerrain($, key, side) {
  return changeHidden($, (was) => [...was.filter((name) => name !== key && name !== 'grown:' + key), ...(side === 'off' ? [key] : side === 'start' ? ['grown:' + key] : [])])
}
// One of the Extras' sections folded or unfolded, for every session, under ranchFolded
export async function foldRanchSection($, which) {
  if (!['decor', 'biomes'].includes(which)) return
  const saved = await $.store.get(RANCH_FOLDED_KEY)
  const was = Array.isArray(saved) ? saved.filter((name) => typeof name === 'string') : []
  S.ranchFolded = was.includes(which) ? was.filter((name) => name !== which) : [...was, which]
  await $.store.set(RANCH_FOLDED_KEY, S.ranchFolded)
  if (!S.ranchFolded.includes(which)) await openOnly($, ranchFolds(), which)
  tabChangedAlone(RANCH_PANE_ID)
}
// The biomes' sizes by the Pokédex, or set by hand, saved for every session under ranchSizes; set
// by hand the first time, each starts as big as it stands now, so the meadow stays as it is, no
// more than its room lets it grow, so no point lies where it can't show. In line with the Ranch's
// reads, so a read from before it never puts the sizes back.
export function setSizesMode($, mode) {
  return inLine(() => sizesModeNow($, mode))
}
async function sizesModeNow($, mode) {
  if (S.cozy || !(await restoreSettled($))) return
  const saved = sizesOf(await $.store.get(RANCH_SIZES_KEY))
  const standing = Object.fromEntries(Object.entries(terrainFrom(S.caughtKinds, S.ranchHidden, S.ranchBiomes)).map(([key, steps]) => [key, Math.min(steps, stepsRoom(key))]))
  const now = { manual: mode === 'manual', points: saved.points ?? standing }
  await $.store.set(RANCH_SIZES_KEY, now)
  S.ranchSizes = sizesOf(now)
  tabChangedAlone(RANCH_PANE_ID)
}
// A step more for a biome set by hand, while its room and the pool's free points allow, or one
// less, the steps saved as the meadow shows them, so none held past the pool comes back for it; in
// line with the Ranch's reads
export function changeSize($, key, delta) {
  return inLine(() => sizeNow($, key, delta))
}
async function sizeNow($, key, delta) {
  if (S.cozy || !(await restoreSettled($))) return
  const saved = sizesOf(await $.store.get(RANCH_SIZES_KEY))
  if (!saved.manual) return
  const given = terrainFrom(S.caughtKinds, S.ranchHidden, S.ranchBiomes, saved.points)
  if (!(key in given)) return
  const used = Object.values(given).reduce((n, steps) => n + steps, 0)
  const next = given[key] + delta
  if (next < 0 || next > stepsRoom(key) || (delta > 0 && used >= sizePool(S.caughtKinds))) return
  const now = { manual: true, points: { ...given, [key]: next } }
  await $.store.set(RANCH_SIZES_KEY, now)
  S.ranchSizes = sizesOf(now)
  tabChangedAlone(RANCH_PANE_ID)
}

// The biomes, as they're called in the list and in what's told of them
const BIOME_LABELS = {
  forest: '🌲 Forest',
  rocks: '🪨 Rocks',
  pond: '💧 Pond',
  snow: '❄️ Snow',
  volcano: '🌋 Volcano',
  beach: '🌊 Beach',
  city: '🏙️ City',
}
// What's told as a new biome comes, and as one grows a step, each in words of its own
const BIOME_GREW = {
  forest: '🌲 The forest on the Ranch grew, with {n} of its {total} kinds caught.',
  rocks: '🪨 The rocks on the Ranch spread, with {n} of their {total} kinds caught.',
  pond: '💧 The pond on the Ranch grew, with {n} of its {total} kinds caught.',
  snow: '❄️ The snow on the Ranch spread, with {n} of its {total} kinds caught.',
  volcano: '🌋 The volcano on the Ranch grew, with {n} of its {total} kinds caught.',
  beach: '🌊 The beach on the Ranch grew, with {n} of its {total} kinds caught.',
  city: '🏙️ The city on the Ranch grew, with {n} of its {total} kinds caught.',
}
// A catch that brings a biome to the Ranch or grows one, told in a toast and the Journal, Professor
// Oak telling of the first, before and after being the kinds caught as the catch's own write found
// and left them: nothing while the Ranch was shut, which opens with them so, nor for a biome
// turned off or set back; a new one only once the ranch's layout is known and has a place for it,
// and a growth only as the biome on it is bigger for it, one at the most its room allows not
export function terrainGrew($, before, after, wasOpen) {
  // The layout not known yet, as before the Ranch is first drawn, how a biome stands on it isn't
  if (!wasOpen || !ranchOpen() || S.ranchSeed == null) return Promise.resolve()
  const [was, now] = [earnedTerrain(before), earnedTerrain(after)]
  // Set by hand, no biome grows by itself: the step it would have is a point to share
  if (handPoints() && sizePool(after) > sizePool(before)) {
    const words = t('Your Pokédex earned the Ranch a biome point: share it out in 🧺 Extras.')
    smallToast($, words)
    note($, 'unlock', words)
  }
  for (const { key, fresh } of handPoints() ? [] : BIOMES) {
    if (now[key].steps <= was[key].steps || S.ranchHidden.includes(key)) continue
    // A new one comes as the Ranch's levels give it a place, told then; grown, only once there, as
    // grewOnRanch has it
    if (fresh && was[key].steps === 0) continue
    if (S.ranchHidden.includes('grown:' + key) || !grewOnRanch(key, before, after)) continue
    const words = t(BIOME_GREW[key], { n: now[key].n, total: now[key].total })
    smallToast($, words)
    note($, 'unlock', words)
    oakExplains($, 'terrain').catch((err) => logOnce($, err))
  }
  // A new biome earned may take a place the Ranch's levels hold for one, in line with the points'
  // writes and reads, which place them too; answered for a caller to wait on
  return inLine(() => placeBiomes($)).catch((err) => logOnce($, err))
}

// The new biomes given a place on the Ranch, one at each of its BIOME_LEVELS reached, the next
// earned by the Pokédex taking each, saved for every session under ranchBiomes, so they keep
// their order; each comes off, put away before it's placed so it's never drawn on, and is told
// in a toast and the Journal, to turn on in Extras, once across the sessions under
// ranchBiomesTold. A save from before this has none, so its new biomes come anew as its level
// allows. The ones still waiting kept in their turn, for when Extras says each comes.
export async function placeBiomes($) {
  const saved = await $.store.get(RANCH_BIOMES_KEY)
  const had = Array.isArray(saved) ? saved.filter((key) => FRESH_BIOMES.includes(key)) : []
  // Those placed as saved, as another session may have placed one
  if (Array.isArray(saved) && had.join() !== S.ranchBiomes.join()) {
    S.ranchBiomes = had
    panesChanged()
  }
  if (S.ranchSeed == null || !(await restoreSettled($))) return
  const room = BIOME_LEVELS.filter((level) => ranchLevel() >= level).length - had.length
  const waiting = await biomesWaiting($, had)
  const fresh = waiting.slice(0, Math.max(0, room))
  const now = [...had, ...fresh]
  S.ranchWaiting = waiting.slice(fresh.length)
  if (fresh.length === 0 && Array.isArray(saved)) return
  if (!(await changeHidden($, (was) => [...new Set([...was, ...fresh])])) || !(await restoreSettled($))) return
  await $.store.set(RANCH_BIOMES_KEY, now)
  S.ranchBiomes = now
  if (fresh.length > 0 && (await claimOnce($, RANCH_BIOMES_TOLD_KEY, (told) => fresh.every((key) => (Array.isArray(told?.value) ? told.value : []).includes(key)), now))) {
    for (const key of fresh) {
      const words = t('A new biome can come to the Ranch: {biome}. It starts off; turn it on in 🧺 Extras.', { biome: t(BIOME_LABELS[key]) })
      smallToast($, words)
      note($, 'unlock', words)
    }
  }
  panesChanged()
}
// The new biomes earned, with room on this ranch's layout, and not placed yet, the one whose
// kinds were caught first first; the Pokédex read only when there's an order to find
async function biomesWaiting($, placed) {
  const earned = earnedTerrain(S.caughtKinds)
  const waiting = FRESH_BIOMES.filter((key) => earned[key].steps > 0 && freshPlaced().includes(key) && !placed.includes(key))
  if (waiting.length < 2) return waiting
  // Put in their turn once for the kinds caught, as every sync asks
  const key = S.caughtKinds.length + '|' + waiting.join()
  if (biomeOrder.key !== key) {
    const dex = await $.store.get(DEX_KEY)
    biomeOrder = { key, order: waiting.toSorted((a, b) => earnedAt(a, dex) - earnedAt(b, dex)) }
  }
  return biomeOrder.order
}
let biomeOrder = { key: null, order: [] }
// The Ranch level a new biome earned but given no place yet comes at, its turn among those
// waiting, one not in line yet after them
function placeLevelOf(key) {
  const turn = S.ranchWaiting.includes(key) ? S.ranchWaiting.indexOf(key) : S.ranchWaiting.length
  return BIOME_LEVELS[S.ranchBiomes.length + turn] ?? null
}

// The cards of the meadow's things: the badges in their cases, and the Hall of Fame's statues
function sightCard(what) {
  if (what === 'stand') return standCard()
  if (what === 'badges') {
    const won = GYMS.filter((gym) => S.gyms[gym.key])
    const johto = JOHTO_GYMS.filter((gym) => S.johtoGyms[gym.key])
    return [
      t('🏅 Badges: {n} / {all}', { n: won.length, all: GYMS.length }),
      ...(won.length > 0 ? [andList(won.map((gym) => t('{badge} Badge', { badge: gym.badge })))] : []),
      ...(departed() ? [t('🏅 Johto badges: {n} / {all}', { n: johto.length, all: JOHTO_GYMS.length }), ...(johto.length > 0 ? [andList(johto.map((gym) => t('{badge} Badge', { badge: gym.badge })))] : [])] : []),
    ]
  }
  const at = new Date(fameEntry()?.at)
  const standing = decorOf(S.ranch.width, S.ranch.height).tall.filter((piece) => piece.brought === 'statues').map((piece) => piece.name)
  return [t('🗿 Hall of Fame'), ...(Number.isFinite(at.getTime()) ? [fullDate(at)] : []), andList(standing.map(nameOf))]
}

// The ice cream stand's card: who serves, what it makes and gives, how far the next Ice Cream is by the
// Bag as last read, and that a click opens its frame
const standCard = () => [
  t('🍦 Ice cream stand'),
  S.iceWorking ? t('{name} serves here', { name: nameOf(S.iceWorking) }) : S.iceResting ? t('Its servers are resting') : t('No one serves right now'),
  t('Ice mons from your Box make Ice Cream here while you work.'),
  t('The next time you pet your mon, it gets one: twice the happiness.'),
  iceCreamLine(S.bagRead?.bag ?? {}),
  t(S.ranchStand ? 'A click closes the stand' : 'Click to see its servers'),
]

// With debug on, buttons beside it to lay the ranch out afresh from a new seed, or as it was first
const layoutButtons = (elements) =>
  !S.probe
    ? []
    : [buttonsClient(elements, 'ranch-layout', [
        { key: 'ranch-layout-new', label: '🎲 New layout', tip: 'The ranch laid out from a new seed', frame: FRAME_GREY },
        { key: 'ranch-layout-first', label: '↩ First layout', tip: 'The ranch laid out as it was first', frame: FRAME_GREY },
      ])]

// The Ranch on the band, as its tab's 📌 button puts it there, while the mon on show is in the
// pane: its mons in a row, a click on one petting it, no card, as the band is short. They move
// as in its tab, but their time there gives nothing: friendship, finds, and Eggs come with the
// tab open. They are as big as the mon on show is on the band. Not open yet, or the band too
// short for it, the band is left as it is and the ranch not kept moving for it; what other
// plugins draw there stays under it.
export async function ranchBand($, e, next) {
  const pixel = ranchOpen() ? bandPixel(e.props.maxRows ?? e.props.scroll?.bodyRows) : null
  if (pixel === null) {
    S.ranchBandDrawnAt = null
    return next(e)
  }
  await ensureRanchSeed($)
  await readTab($, RANCH_BAND_ID)
  const started = Date.now()
  S.ranchBandDrawnAt = S.tick
  const { Box, Client, Svg } = $.ui.resolve(e)
  const columns = Math.max(20, e.props.bodyColumns - SIDE_COLUMNS)
  const pixels = columns * DESKTOP_CELL_PX
  const width = Math.round(pixels / pixel)
  S.ranchBandWidth = width
  const ranch = ranchNow(S.nowMs)
  const svg = ranchBandSvg(width)
  S.ranchBandSentSvg = svg
  const theirs = await next(e)
  if (ranch.residents.length === 0) return theirs
  const layer = clientsDown() ? [] : [Client({ key: clientKey('ranch-band-spots'), module: '../touch-client.js', width: '100%', height: '100%', props: { spots: touchSpotsFor('band', width) } })]
  const meadow = Box({
    flexDirection: 'column',
    position: 'relative',
    children: [Svg({ source: svg, alt: t('The Ranch'), width: pixels, height: Math.round((pixels * RANCH_PIXELS) / width) }), Box({ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, children: layer })],
  })
  return drawTimed(RANCH_BAND_ID, started, Box({ flexDirection: 'column', children: [Box({ paddingX: 1, children: [meadow] }), ...(theirs ? [theirs] : [])] }))
}

// The CSS pixels a pixel of the meadow takes on the band, as the scene draws the mon on show
// there: the most the chosen mon size lets one grow, at the scale the band's rows and Settings'
// size give the mon, no more than lets the whole meadow fit those rows; null with too few
function bandPixel(maxRows) {
  const size = SIZES[S.size]
  const mon = zoomFor({ columns: 1, rows: bandRows(), maxRows, size })
  const meadow = zoomFor({ columns: 1, rows: RANCH_PIXELS / 2, maxRows, size })
  return mon && meadow ? sceneMaxPx() * Math.min(mon.scale, meadow.scale) : null
}

// The spots a click lands on, the tab's with each mon's short card and the band's with none, made
// again once a second at most, or as the mons out change: a Client's props changing many times
// a second can make every Client of the mod late to answer
const SPOTS_TICKS = 20
const spotsMade = { tab: { key: null, spots: [] }, band: { key: null, spots: [] } }
// A mon's card on the ranch: who it is, the zone it lives in, how long till its turn in the barn or
// that it's kept there, and whether it grew fonder of you there today
const ZONE_LABELS = { meadow: '🌼 Meadow' }
function ranchCard(name) {
  const kept = S.ranchKept === name
  const going = S.ranch.residents.find((r) => r.name === name)?.mood === 'leave'
  const queue = S.ranch.residents.filter((r) => r.name !== S.ranchKept && r.mood !== 'leave').sort((a, b) => a.since - b.since)
  const place = queue.findIndex((r) => r.name === name)
  // A turn comes only with one of the box waiting in the barn to take it
  const waiting = ranchCandidates().some((other) => !S.ranch.residents.some((r) => r.name === other))
  const minutes = Math.max(1, Math.ceil((RANCH_TURN_MS - (S.nowMs - S.ranch.turnedAt) + Math.max(0, place) * RANCH_TURN_MS) / 60000))
  return [
    ...shortCard(name),
    t(BIOME_LABELS[zoneOf(name)] ?? ZONE_LABELS[zoneOf(name)]),
    t('📍 Favorite spot: {where}', { where: t(FAVORITE_WHERE[favoriteWhere(name)] ?? FAVORITE_WHERE.meadow) }),
    kept ? t('🏡 Kept on the Ranch for good') : going ? t('On its way into the barn') : NIGHT(new Date(S.nowMs).getHours()) ? (nightOwl(name) ? t('🌙 Up all night') : t('Asleep here till 6:00')) : waiting ? t('Back in the barn in about {n} min', { n: minutes }) : t('Stays out while none waits in the barn'),
    ...(S.ranchFonder.get(name) === dayKey(S.nowMs) ? [t('❤ Fonder of you today')] : []),
    ...(friendsOf(name).length > 0 ? [t('🤝 Friends with {names}', { names: andList(friendsOf(name).slice(0, 3).map(nameOf)) })] : []),
    ...(jobOf(name) ? [t(JOB_WORDS[jobOf(name)])] : []),
  ]
}
// Where a mon's favorite spot lies, by what it's nearest, else its zone
const FAVORITE_WHERE = {
  pond: 'by the pond',
  barn: 'by the barn',
  tree: 'under a tree',
  boulder: 'by a boulder',
  house: 'by a house',
  flowers: 'by the flower bed',
  bench: 'by the bench',
  bush: 'by the berry bush',
  campfire: 'by the campfire',
  well: 'by the well',
  hive: 'by the beehive',
  scarecrow: 'by the scarecrow',
  windmill: 'by the windmill',
  statues: 'by the statues',
  meadow: 'in the meadow',
  forest: 'in the forest',
  rocks: 'among the rocks',
  snow: 'in the snow',
  volcano: 'on the volcano',
  beach: 'on the beach',
  city: 'in the city',
}
// A wild visitor's card: who, from where, and that it's only dropping by
const visitorCard = (v) => [t('{name}, wild', { name: displayName(v.name) }), t(BIOME_LABELS[v.zone] ?? ZONE_LABELS[v.zone]), t('Just dropping by')]

function touchSpotsFor(where, rowWidth = null) {
  const { width, height, residents } = S.ranch
  // The stand's spot and card as its cart, its server, and its frame stand
  const stand = [Boolean(S.iceCart), S.iceWorking, S.iceResting, Boolean(S.ranchStand)]
  const key = [Math.floor(S.tick / SPOTS_TICKS), width, height, rowWidth, residents.map((r) => r.name).join(), ...stand].join('|')
  const made = spotsMade[where]
  if (made.key === key) return made.spots
  const spotOf = (s) => ({ press: s.visitor ? 'ranch-look-visitor' : 'ranch-pet-' + s.name, left: s.left, right: s.right, ...(s.top === undefined ? {} : { top: s.top, bottom: s.bottom }), card: where !== 'tab' ? [] : s.visitor ? visitorCard(S.ranch.visitor) : ranchCard(s.name) })
  const sights = where === 'tab' ? ranchSights().map((s) => ({ press: 'ranch-look-' + s.what, left: s.left, right: s.right, top: s.top, bottom: s.bottom, card: sightCard(s.what) })) : []
  return Object.assign(made, { key, spots: [...ranchSpots(rowWidth).map(spotOf), ...sights] }).spots
}

// Each tick while the tab is open or the band shows it, the ranch moves on, who may be out and
// whose turn it is kept up whether it's drawn or not, and a frame changed is drawn; what it
// gives comes with the tab open alone
const ranchOnBand = () => S.ranchOnBand && S.paneShown && S.ranchBandDrawnAt !== null
export function stepRanchTab($, random = Math.random) {
  const tab = S.openTabs.has(RANCH_PANE_ID)
  const band = ranchOnBand()
  // A wild visitor is the tab's alone, gone as it closes
  if (!tab && S.ranch?.visitor) S.ranch.visitor = null
  // Your trainer too
  if (!tab && S.ranch?.trainer) trainerGone(S.ranch)
  // And Professor Oak
  if (!tab && S.ranch?.oak) oakGone(S.ranch)
  if ((!tab && !band) || !S.ranch || !ranchOpen()) return
  // A minute of it by day earns the ranch a point, the band alone one in BAND_MINUTES; a kind out
  // with the tab open that never lived there before earns its own. At night, all asleep, the
  // minutes earn nothing, so an idle night changes nothing a backup holds; a fire mon warms the
  // night only for a tab in sight, so one left open overnight changes nothing either.
  // A tab out of sight, which the desktop leaves undrawn though asked to draw again, counts as the
  // band does; one shown, all its mons standing still, asked nothing, counts in full
  const drawnAt = S.ranchDrawnAt ?? -Infinity
  const seen = tab && (S.tick - drawnAt <= UNSEEN_TICKS || drawnAt >= (askedAt.get(RANCH_PANE_ID) ?? -Infinity))
  ranchNow(S.nowMs)
  stepRanch(new Date(S.nowMs).getHours(), random, tab, seen)
  const night = NIGHT(new Date(S.nowMs).getHours())
  // With no mon out, as all fainted or healing, nothing to watch: no points
  if (S.tick % MINUTE_TICKS === 0 && !night && S.ranch.residents.length > 0 && (seen || Math.floor(S.nowMs / MINUTE_MS) % BAND_MINUTES === 0)) S.ranch.events.push({ kind: 'minute', powered: jobsOut(S.ranch.residents).has('power'), every: seen ? 1 : BAND_MINUTES })
  // A wild mon dropping by, with the tab open, by day and dry, now and then, none while your
  // trainer or Professor Oak is there
  if (tab && !S.ranchInfo && !night && visitFree() && S.tick % MINUTE_TICKS === 0 && random() < VISIT_ODDS) visitNow($, random).catch((err) => logOnce($, err))
  // A day out on it, for each kind's research, with the tab open by day, as the band is to look at
  if (tab && !night && S.tick % MINUTE_TICKS === 0) sawOnRanch(S.ranch.residents.filter((r) => r.mood !== 'leave').map((r) => r.name), dayKey(S.nowMs))
  // Your trainer dropping by now and then, the same
  if (tab && !S.ranchInfo && S.tick % MINUTE_TICKS === 0) trainerVisit(S.ranch, S.look)
  // Professor Oak with his notebook now and then, the same, once the research shows
  if (tab && !S.ranchInfo && S.tick % MINUTE_TICKS === 0) oakVisit(S.ranch)
  const fresh = tab ? [...new Set(S.ranch.residents.map((r) => dexKey(r.name)))].filter((key) => !S.ranchKinds.includes(key)) : []
  if (fresh.length > 0) {
    S.ranchKinds = [...S.ranchKinds, ...fresh]
    S.ranch.events.push({ kind: 'kinds', keys: fresh })
  }
  if (S.ranch.events.length > 0 && !S.ranch.saving) {
    S.ranch.saving = true
    saveRanch($).finally(() => {
      if (S.ranch) S.ranch.saving = false
    })
  }
  // The meadow's look saved now and then, for the sessions after
  if (S.ranchLooked !== null && S.ranchLooked - (S.ranchLookedSaved ?? -Infinity) >= LOOK_SAVE_MS) saveLooked($).catch((err) => logOnce($, err))
  // ⓘ's words in the meadow's place, drawn for nothing the mons do, asked to draw
  // again now and then: so a tab out of sight counts as the band does, and ⓘ tells anew who comes
  // out next and whether it's night
  if (tab && S.ranchInfo && S.tick % LISTED_TICKS === 0) {
    askedAt.set(RANCH_PANE_ID, S.tick)
    tabChangedAlone(RANCH_PANE_ID)
  }
  // What happened since told long enough, it goes
  if (tab && S.ranchDigestShown && S.tick >= S.ranchDigestShown.until) {
    S.ranchDigestShown = null
    tabChangedAlone(RANCH_PANE_ID)
  }
  // The meadow, the Extras over it or not, drawn again as it moves; ⓘ's words in its place aren't
  if (tab && !S.ranchInfo) redrawWhenMoved(RANCH_PANE_ID, S.ranchDrawnAt, ranchTabMoved)
  if (band) redrawWhenMoved(RANCH_BAND_ID, S.ranchBandDrawnAt, () => ranchBandSvg(S.ranchBandWidth) !== S.ranchBandSentSvg)
}

// The meadow changed since it was sent: its mons, and, with any out, its ground made at last or
// the light's fireflies blinking
export const ranchTabMoved = () =>
  (S.ranch.residents.length > 0 && (groundWaiting() || ranchLight(new Date(S.nowMs).getHours(), S.ranch.width, S.ranch.height) !== S.ranchSentLight)) || ranchSvg() !== S.ranchSentSvg

// A meadow on show drawn again as it moved, on a count of its own so the rest stays as it is,
// as often as the scene's frames; out of sight, the desktop leaving it undrawn, once a second
// A frame asked for and not drawn yet holds the next back, as the scene's does, so a desktop slow
// to draw is never sent them faster than it draws them; one not drawn in UNSEEN_TICKS is let go of.
const askedAt = new Map()
function redrawWhenMoved(id, drawnAt, moved) {
  const unseen = S.tick - (drawnAt ?? -Infinity) > UNSEEN_TICKS
  if (S.tick % (unseen ? UNSEEN_TICKS : frameTicks('desktop')) !== 0) return
  const asked = askedAt.get(id) ?? -Infinity
  if ((drawnAt ?? -Infinity) < asked && S.tick >= asked && S.tick - asked < UNSEEN_TICKS) return
  if (!lookAt(moved)) return
  askedAt.set(id, S.tick)
  tabChangedAlone(id)
}

// The seed of the player's own ranch layout, kept in the save for every session: picked the first
// time the ranch shows, unless another session has picked it since, one gone wrong picked anew.
// The tab and the band asking at once share the one pick, and a save that fails to answer leaves
// it for the next draw, the ranch drawn meanwhile rather than not at all.
const newSeed = () => 1 + Math.floor(Math.random() * 2147483645)
let seeding = null
export function ensureRanchSeed($) {
  if (S.ranchSeed !== null) return null
  seeding ??= pickSeed($)
    .catch((err) => logOnce($, err))
    .finally(() => (seeding = null))
  return seeding
}
async function pickSeed($) {
  const kept = seedOf(await $.store.get(RANCH_SEED_KEY))
  const seed = kept ?? newSeed()
  if (kept === null) await $.store.set(RANCH_SEED_KEY, seed)
  S.ranchSeed = seed
}

// With debug on, the ranch laid out from a new seed, or as it was first, kept for every session;
// its mons, wherever they stood, off to spots of their own in it
export async function relayRanch($, first) {
  if (!S.probe) return
  S.ranchSeed = first ? FIRST_SEED : newSeed()
  await $.store.set(RANCH_SEED_KEY, S.ranchSeed)
  for (const r of S.ranch?.residents ?? []) if (r.mood !== 'leave') Object.assign(r, { mood: 'walk', target: null, toBed: false, berry: false, gagNext: false, atFire: false, chore: false, working: false, doing: null, greet: false, building: false, tag: null, lulled: null })
  if (S.ranch) S.ranch.berry = null
  tabChangedAlone(RANCH_PANE_ID)
  $.ui.invalidate('ui.render')
}

// The 📌 button pressed: the ranch on the band or off it, kept for every session
export async function toggleRanchBand($) {
  S.ranchOnBand = (await $.store.get(RANCH_ON_BAND_KEY)) !== true
  await $.store.set(RANCH_ON_BAND_KEY, S.ranchOnBand)
  tabChangedAlone(RANCH_PANE_ID)
  $.ui.invalidate('ui.render')
}

// A mon of the ranch clicked: petted, its heart over it, as the mon on show answers a pet, asleep
// or up, and fonder of you for the first pet of its time out, so clicks never add up, which earns
// the ranch its points too
export async function petOnRanch($, name) {
  const resident = S.ranch?.residents.find((r) => r.name === name)
  if (!resident) return
  resident.heartUntil = S.tick + HEART_TICKS
  toast($, nameOf(name) + ' ' + t(resident.mood === 'nap' ? sleepPetLine(name) : petLineFor(name)) + ' ♥')
  // Once a turn's time per mon, however often it goes and comes back, as a buddy picked and let
  // go, and however many sessions show it
  if (!(await petClaimed($, name))) return
  researchSaw(name, 'pet')
  await friendlier($, [name], FRIENDSHIP.pet)
  await addRanchPoints($, RANCH_POINTS.pet)
}

// The ranch's points, the kinds that have lived there, and the mon kept there, as saved, read as
// a session starts and again as the sessions keep up with each other; the tabs drawn again with
// a level another session reached
export function readRanchProgress($) {
  // In line with this session's own points, so a read from before one is written never takes it back
  return inLine(() => readProgressNow($))
}
// A value as saved that holds a record, not missing nor broken, as a lost file reads
const soundRecord = (saved) => Boolean(saved) && typeof saved === 'object' && !Array.isArray(saved)
async function readProgressNow($) {
  // Missing or broken, the session's own kept, its next write putting them back, never the
  // ranch started over
  const savedProgress = await $.store.get(RANCH_PROGRESS_KEY)
  const { points, kinds } = soundRecord(savedProgress) ? progressOf(savedProgress) : { points: S.ranchPoints, kinds: S.ranchKinds }
  const kept = await $.store.get(RANCH_KEPT_KEY)
  const hiddenNow = await $.store.get(RANCH_HIDDEN_KEY)
  const lastOut = await $.store.get(RANCH_LAST_OUT_KEY)
  const fresh = await $.store.get(RANCH_NEW_KEY)
  const was = [ranchLevel(), S.ranchKept, S.ranchHidden.join(), S.ranchStatueTeam]
  const first = !S.ranchRead
  S.ranchStatueTeam = (await $.store.get(RANCH_STATUE_TEAM_KEY)) === true
  const savedPals = await $.store.get(RANCH_PALS_KEY)
  const pals = soundRecord(savedPals) ? palsOf(savedPals) : S.ranchPals
  // The same kept as it was unchanged, as the friends worked out from it are kept by it
  if (JSON.stringify(pals) !== JSON.stringify(S.ranchPals)) S.ranchPals = pals
  const sizes = sizesOf(await $.store.get(RANCH_SIZES_KEY))
  const savedFolds = await $.store.get(RANCH_FOLDED_KEY)
  const folded = Array.isArray(savedFolds) ? savedFolds.filter((name) => typeof name === 'string') : []
  if (JSON.stringify(sizes) !== JSON.stringify(S.ranchSizes) || folded.join() !== S.ranchFolded.join()) panesChanged()
  // Each put in anew only as it changed, as the terrain kept for them is told apart by identity
  if (JSON.stringify(sizes) !== JSON.stringify(S.ranchSizes)) S.ranchSizes = sizes
  S.ranchFolded = folded
  S.ranchRead = true
  // Each mon's later time kept, this session's or another's
  if (lastOut && typeof lastOut === 'object') {
    for (const [name, at] of Object.entries(lastOut)) {
      // One ahead of the clock, as a clock set back leaves, is no time at all
      const when = Number(at)
      if (when <= S.nowMs && when > (S.ranchLastOut[name] ?? -Infinity)) S.ranchLastOut = { ...S.ranchLastOut, [name]: when }
    }
  }
  if (typeof fresh?.name === 'string' && Number.isFinite(fresh.at) && fresh.at > (S.ranchNew?.at ?? -Infinity)) S.ranchNew = fresh
  const hidden = Array.isArray(hiddenNow) ? hiddenNow.filter((name) => typeof name === 'string') : []
  if (hidden.join() !== S.ranchHidden.join()) S.ranchHidden = hidden
  S.ranchPoints = points
  S.ranchKinds = [...new Set([...S.ranchKinds, ...kinds])]
  S.ranchKept = typeof kept === 'string' && Object.hasOwn(SPRITES, kept) ? kept : null
  if (was[0] !== ranchLevel() || was[1] !== S.ranchKept || was[2] !== S.ranchHidden.join() || was[3] !== S.ranchStatueTeam) panesChanged()
  // The biomes placed as saved, and a place for a new one the level gives, or a save from before them
  await placeBiomes($)
  // A level another session reached, its confetti here too while the meadow is out, but for the
  // level as the session's first read finds it; what it brought shining from when it was brought
  if (!first && S.ranch && was[0] < ranchLevel()) cheer(ranchLevel(), S.ranchNew?.name === ranchPerksAt(ranchLevel()) ? S.ranchNew.at : S.nowMs)
}

// A mon's pet claimed for this turn's time, across the sessions, as kept under ranchPets as
// { name: at }, those of the last turn's time alone, so it never grows; a time ahead of the clock,
// as one set back leaves, holds nothing
async function petClaimed($, name) {
  const saved = await $.store.get(RANCH_PETS_KEY)
  const recent = Object.entries(soundRecord(saved) ? saved : {}).filter(([, at]) => Number.isFinite(at) && at <= S.nowMs && S.nowMs - at < RANCH_TURN_MS)
  if (recent.some(([kept]) => kept === name)) return false
  await $.store.set(RANCH_PETS_KEY, { ...Object.fromEntries(recent), [name]: S.nowMs })
  return (await $.store.get(RANCH_PETS_KEY))?.[name] === S.nowMs
}

// The mon kept on the ranch gone from the box, released or traded, is kept no more; one evolved
// is kept as what it became
export async function keptMoved($, from, into = null) {
  // The one kept as saved, as another session may have kept it since this one last read it
  if ((await $.store.get(RANCH_KEPT_KEY)) !== from || !(await restoreSettled($))) return
  S.ranchKept = into
  if (into) await $.store.set(RANCH_KEPT_KEY, into)
  else await $.store.delete(RANCH_KEPT_KEY)
}

// A mon of the box kept on the ranch, as its card's button in the Box keeps it, once the ranch's
// level brings that; pressed again it goes back to taking turns, and one kept for another lets
// the mon kept before take turns again. Kept for every session under ranchKept.
export async function keepOnRanch($, name) {
  if (!ranchOpen() || !ranchPerks().keep || !(await restoreSettled($))) return
  // As another session may have kept one since this one last read it
  const kept = await $.store.get(RANCH_KEPT_KEY)
  S.ranchKept = kept === name ? null : name
  if (S.ranchKept) await $.store.set(RANCH_KEPT_KEY, S.ranchKept)
  else await $.store.delete(RANCH_KEPT_KEY)
  panesChanged()
}

// Points for the ranch, and the kinds that lived there for the first time, saved one write after
// another: its level reached told as it comes, and the tab drawn again with them
let progressWrites = Promise.resolve()
export function addRanchPoints($, amount, kinds = []) {
  return inLine(() => pointsNow($, amount, kinds))
}
// One of the progress's reads and writes, after those before it
function inLine(work) {
  const run = progressWrites.then(work)
  progressWrites = run.catch(() => null)
  return run
}
// Each write of the points counts on from the one it read (seq) and says whose it is (by), so of
// two sessions writing from the same read the one written over sees it and adds its own anew
const PROGRESS_TRIES = 3
async function pointsNow($, amount, kinds) {
  if (!(await restoreSettled($))) return
  const mark = await restoreMark($)
  const me = await markId($)
  for (let tries = 0; tries < PROGRESS_TRIES; tries++) {
    // None in the store, as a lost file reads, the points this session holds go back in, never
    // the ranch started over
    const raw = await $.store.get(RANCH_PROGRESS_KEY)
    const saved = soundRecord(raw) ? progressOf(raw) : { points: S.ranchPoints, kinds: S.ranchKinds }
    const seq = Number(raw?.seq) || 0
    const fresh = kinds.filter((key) => !saved.kinds.includes(key))
    const points = saved.points + amount + fresh.length * RANCH_POINTS.kind
    if (points !== saved.points || fresh.length > 0 || !soundRecord(raw)) {
      // A restore landed since: nothing written over it
      if (mark === null || mark !== (await restoreMark($))) return
      await $.store.set(RANCH_PROGRESS_KEY, { points, kinds: [...saved.kinds, ...fresh], seq: seq + 1, by: me })
      // Another session's write from the same read over this one: these points go on top of its
      const back = await $.store.get(RANCH_PROGRESS_KEY)
      if (back?.by !== me && Number(back?.seq) === seq + 1) continue
    }
    S.ranchPoints = points
    S.ranchKinds = [...new Set([...S.ranchKinds, ...saved.kinds, ...fresh])]
    tabChangedAlone(RANCH_PANE_ID)
    for (let level = ranchLevelOf(saved.points) + 1; level <= ranchLevelOf(points); level++) await levelReached($, level)
    if (ranchLevelOf(points) > ranchLevelOf(saved.points)) await placeBiomes($)
    if (points > saved.points) await noteDigest($, { points: points - saved.points, kinds: fresh.length }).catch((err) => logOnce($, err))
    return
  }
}
// A level reached: confetti here, and, told once across the sessions under ranchLevelTold, a toast
// and a Journal line say what it brings, Professor Oak telling of the first ones; every tab draws it
async function levelReached($, level) {
  cheer(level, S.nowMs)
  if (!(await claimOnce($, RANCH_LEVEL_TOLD_KEY, (saved) => Number(saved?.value ?? saved) >= level, level))) return panesChanged()
  const decor = ranchPerksAt(level)
  if (decor) $.store.set(RANCH_NEW_KEY, { name: decor, at: S.nowMs }).catch((err) => logOnce($, err))
  const brings = levelWords(level)
  smallToast($, '🏡 ' + t('The Ranch is Lv. {level}! New: {brings}.', { level, brings }))
  note($, 'unlock', t('The Ranch reached Lv. {level}: {brings}', { level, brings }))
  if (level <= OAK_LEVELS) oakExplains($, 'ranch' + level).catch((err) => logOnce($, err))
  panesChanged()
}
const OAK_LEVELS = 3
// Confetti over the meadow a while for a level reached, and what it brought shining a day
const CHEER_TICKS = 6000 / TICK_MS
function cheer(level, at) {
  S.ranchCheer = { start: S.tick, until: S.tick + CHEER_TICKS }
  const decor = ranchPerksAt(level)
  if (decor) S.ranchNew = { name: decor, at }
  tabChangedAlone(RANCH_PANE_ID)
}
// The thing on the meadow a level brought, as the perks gained just there have it, or null
const ranchPerksAt = (level) => ranchPerks(level).decor.find((decor) => !ranchPerks(level - 1).decor.includes(decor)) ?? null

// A minute of the ranch's points, once a minute across the sessions, the minute counted kept
// under ranchMinute
// An electric mon powering the barn makes every other minute counted a point more, the band's
// counted one in every BAND_MINUTES
async function ranchMinute($, powered = false, every = 1) {
  const now = await $.clock.now()
  const other = Math.floor(Math.floor(now / MINUTE_MS) / every) % 2 === 0
  if (await minuteClaimed($, RANCH_MINUTE_KEY, now)) await addRanchPoints($, RANCH_POINTS.minute + (powered && other ? 1 : 0))
}

// The friendships' writes, one at a time, so a moment counted and an evolution's renaming never
// write over each other
let palWrites = Promise.resolve()
function onPals(change) {
  const run = palWrites.then(change)
  palWrites = run.catch(() => {})
  return run
}

// A moment two mons spent side by side, toward their friendship, saved for every session under
// ranchPals; the moment they become friends told in a small toast and the Journal
function palMoment($, pair) {
  return onPals(() => palMomentNow($, pair))
}
async function palMomentNow($, pair) {
  if (!(await restoreSettled($))) return
  const mark = await restoreMark($)
  const savedPals = await $.store.get(RANCH_PALS_KEY)
  const pals = soundRecord(savedPals) ? palsOf(savedPals) : S.ranchPals
  const key = palKey(...pair)
  if ((pals[key] ?? 0) >= PAL_MOMENTS) {
    S.ranchPals = pals
    return
  }
  const now = keptPals({ ...pals, [key]: (pals[key] ?? 0) + 1 })
  // A restore landed since: nothing written over it
  if (mark === null || mark !== (await restoreMark($))) return
  await $.store.set(RANCH_PALS_KEY, now)
  S.ranchPals = now
  if (!(now[key] >= PAL_MOMENTS)) return
  const [a, b] = key.split('+')
  const words = t('{a} and {b} became friends on the Ranch.', { a: nameOf(a), b: nameOf(b) })
  smallToast($, '🤝 ' + words)
  note($, 'friend', words)
  await noteDigest($, { friends: 1 }).catch((err) => logOnce($, err))
  spotsMade.tab.key = null
}

// A mon Professor Oak observed on the Ranch: seen for its kind's research, and a line of what he
// wrote of it in the Journal, quietly
function oakObserved($, { name, minute }) {
  researchSaw(name, 'oak')
  const words = t(oakNoteOf(name, idOf(name + ' ' + minute)), { name: displayName(name) })
  note($, 'research', t('📓 Professor Oak noted: {note}', { note: words }), dexKey(name))
}

// A mon evolving keeps its friendships on the Ranch under its new name, nothing written over a
// restore
export function palsMoved($, from, into) {
  return onPals(() => palsMovedNow($, from, into))
}
async function palsMovedNow($, from, into) {
  if (!(await restoreSettled($))) return
  const mark = await restoreMark($)
  const pals = palsOf(await $.store.get(RANCH_PALS_KEY))
  if (!Object.keys(pals).some((key) => key.split('+').includes(from))) return
  if (mark === null || mark !== (await restoreMark($))) return
  await $.store.set(RANCH_PALS_KEY, (S.ranchPals = renamedPairs(pals, from, into)))
}

// A wild mon dropping by: once in a VISIT_SLOT_MS across the sessions, one of a zone's kinds,
// told in a small toast and the Journal
const VISIT_ODDS = 1 / 20
const VISIT_SLOT_MS = 30 * 60 * 1000
// Whether the meadow has room for a visitor: none there, nor your trainer or Professor Oak, and dry
const visitFree = () => S.ranch && !S.ranch.visitor && !S.ranch.trainer && !S.ranch.oak && !isRaining()
async function visitNow($, random) {
  const slot = Math.floor(S.nowMs / VISIT_SLOT_MS)
  if (!visitFree()) return
  if (!(await claimOnce($, RANCH_VISIT_KEY, (saved) => (saved?.value ?? saved) === slot, slot))) return
  // Your trainer or Professor Oak may have come meanwhile
  if (!visitFree() || !S.openTabs.has(RANCH_PANE_ID) || S.ranchInfo) return
  const zones = ['meadow', ...Object.keys(terrainOvals())]
  const picked = visitorKind(zones, S.ranch.residents.map((r) => dexKey(r.name)), random)
  if (!picked) return
  visitorComes(S.ranch, picked.name, picked.zone, random)
  const where = t(BIOME_LABELS[picked.zone] ?? ZONE_LABELS[picked.zone])
  const words = t('A wild {name} dropped by the Ranch: {zone}.', { name: displayName(picked.name), zone: where })
  smallToast($, words)
  note($, 'wild', words)
  await noteDigest($, { visitors: 1 }).catch((err) => logOnce($, err))
}
// A minute claimed under key, once across the sessions, by the clock as it is now, as a session's
// own count of time drifts; one claimed a moment ahead, by a session a little ahead, is this one
async function minuteClaimed($, key, at = null) {
  return slotClaimed($, key, at ?? (await $.clock.now()), MINUTE_MS)
}
// The same for a span of slotMs: a berry's points once in the shortest time between berries, a grass
// mon tending them, so each of a session's counts while two sessions' drops count once
const BERRY_SLOT_MS = BERRY_EVERY_TICKS * BERRY_SOONER * TICK_MS
async function slotClaimed($, key, at, slotMs) {
  const slot = Math.floor(at / slotMs)
  return claimOnce($, key, (saved) => {
    const held = Number(saved?.value ?? saved)
    return Number.isFinite(held) && held >= slot && held - slot <= 2
  }, slot)
}

// The ranch's level as its tab's title row shows it: a bar of the way to the next, or that it's
// the highest; two lines, the level and its bar, then the points, so the title row never grows
export function ranchLevelLines() {
  const level = ranchLevel()
  if (level >= RANCH_LEVEL_MOST) return [t('Lv. {level}, the highest', { level })]
  const [from, to] = [pointsFor(level), pointsFor(level + 1)]
  const filled = Math.floor(((S.ranchPoints - from) / (to - from)) * BAR_CELLS)
  return [t('Lv. {level}', { level }) + '  ' + '▰'.repeat(filled) + '▱'.repeat(BAR_CELLS - filled), t('{points}/{goal} pts', { points: S.ranchPoints - from, goal: to - from })]
}
const BAR_CELLS = 10

// What the ranch gave since, saved: friendship, an item, an Egg, each on its own, so one gone
// wrong never drops the rest
export async function saveRanch($) {
  const events = S.ranch.events.splice(0)
  for (const event of events.filter((e) => e.kind !== 'out')) await saveEvent($, event).catch((err) => logOnce($, err))
  const outs = events.filter((e) => e.kind === 'out')
  if (outs.length > 0) await keepOut($, outs).catch((err) => logOnce($, err))
}
async function saveEvent($, event) {
  // Nothing goes in over a save a restore is writing back or brought back since
  if (!(await restoreSettled($))) return
  if (event.kind === 'friend') await (event.time ? timeTogether($, event.names, event.amount) : friendlier($, event.names, event.amount))
  // A berry's points once a minute across the sessions, as each with the tab open drops its own
  if (event.kind === 'points' && (!event.berry || event.visit || (await slotClaimed($, RANCH_BERRY_KEY, event.at, BERRY_SLOT_MS)))) {
    await addRanchPoints($, event.amount)
    if (event.berry) await noteDigest($, { berries: 1 }).catch((err) => logOnce($, err))
    // A favorite berry eaten, for its kind's research, once with its points
    if (event.favorite) researchSaw(event.favorite, 'berry')
  }
  if (event.kind === 'minute') await ranchMinute($, event.powered, event.every)
  if (event.kind === 'pal' && (await minuteClaimed($, RANCH_PAL_KEY))) await palMoment($, event.pair)
  if (event.kind === 'oak' && (await claimOnce($, RANCH_OAK_KEY, (saved) => (saved?.value ?? saved) === event.minute, event.minute))) oakObserved($, event)
  if (event.kind === 'kinds') await addRanchPoints($, 0, event.keys)
  if (event.kind === 'find' && (await findInGrass($, event.name))) await addRanchPoints($, RANCH_POINTS.find)
  if (event.kind === 'egg' && (await pairEgg($, event.pair))) await addRanchPoints($, RANCH_POINTS.egg)
}

// When a mon last went into the barn, saved for every session, the later time kept
async function keepOut($, outs) {
  if (!(await restoreSettled($))) return
  const saved = await $.store.get(RANCH_LAST_OUT_KEY)
  const was = saved && typeof saved === 'object' ? saved : {}
  // The later kept, one ahead of the clock written over
  const later = outs.filter((out) => (Number(was[out.name]) || 0) < out.at || Number(was[out.name]) > S.nowMs)
  if (later.length === 0) return
  await $.store.set(RANCH_LAST_OUT_KEY, { ...was, ...Object.fromEntries(later.map((out) => [out.name, out.at])) })
}

// The friendship of time on the ranch, once a FRIEND_TICKS span across the sessions, the span
// counted kept under ranchFriend, so two sessions with the ranch open grow it no faster
async function timeTogether($, names, amount) {
  const span = Math.floor(S.nowMs / (FRIEND_TICKS * TICK_MS))
  if (!(await claimOnce($, RANCH_FRIEND_KEY, (saved) => (saved?.value ?? saved) === span, span))) return
  await friendlier($, names, amount)
}

async function friendlier($, names, amount) {
  await freshen($, names)
  const kept = names.filter((name) => S.stats[name])
  if (kept.length === 0) return
  for (const name of kept) {
    const was = friendshipOf(name)
    befriend($, name, amount)
    if (friendshipOf(name) > was) S.ranchFonder.set(name, dayKey(S.nowMs))
  }
  // Its card says so from the next draw on
  spotsMade.tab.key = null
  await saveRecords($, kept)
}

// An item in the grass a berry was eaten in, as many a day at most as the ranch's level allows,
// counted under ranchFinds, rarely an evolution stone once the level brings them. Answers
// whether one was found.
export async function findInGrass($, name) {
  if (S.cozy) return false
  const { finds, stones } = ranchPerks()
  const day = dayKey(S.nowMs)
  const saved = await $.store.get(RANCH_FINDS_KEY)
  const n = saved?.day === day && Number.isInteger(saved.n) ? saved.n : 0
  if (n >= finds || !isOpen('bag')) return false
  // The day's count claimed first, so two sessions finding at once find one
  const me = await markId($)
  await $.store.set(RANCH_FINDS_KEY, { day, n: n + 1, by: me })
  if ((await $.store.get(RANCH_FINDS_KEY))?.by !== me) return false
  const item = stones && Math.random() < STONE_ODDS ? STONES[Math.floor(Math.random() * STONES.length)] : dropFor('pickup', 'common', Math.random)
  const given = await giveItem($, item, t('that {name} turned up in the grass of the Ranch', { name: nameOf(name) }))
  if (given) await noteDigest($, { find: item }).catch((err) => logOnce($, err))
  return given
}

// An Egg from a pair that spent a while side by side, both fond of you and able to breed, while
// none is carried nor waiting in line, once a day at most, the day kept under ranchEgg
// Answers whether one came.
export async function pairEgg($, pair) {
  if (S.cozy || !isOpen('eggs') || pair.some((name) => !S.stats[name] || friendshipOf(name) < DAYCARE_FRIENDSHIP || !canBreed(name))) return false
  const day = dayKey(S.nowMs)
  if ((await savedEgg($)) || (await savedWaiting($)).length > 0) return false
  if (!(await claimOnce($, RANCH_EGG_KEY, (saved) => (saved?.value ?? saved) === day, day))) return false
  const saved = await $.store.get(DEX_KEY)
  await givenEgg($, daycareEgg(pair, Math.random, { dex: saved && typeof saved === 'object' ? saved : {} }), t('{pair} got on so well on the Ranch that they found an Egg!', { pair: andList(pair.map(nameOf)) }))
  // The Egg on the grass between them a while
  eggFound(pair)
  await noteDigest($, { eggs: 1 }).catch((err) => logOnce($, err))
  return true
}
