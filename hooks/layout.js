import { BUBBLE_SPAN } from './art.js'
import { waitingPartner } from './gyms-orange.js'
import { buddyBattleNeeds, buddyRows, buddyWildAt, visitedBuddy } from './buddy.js'
import { DESKTOP_CELL_PX, DESKTOP_LINE_PX, HEAD_ROWS, SCENE_MAX_PX, STRIP_COLUMNS } from './constants.js'
import { SPRITES } from './frames.js'
import { CENTER_ROWS, centerSpan } from './joy.js'
import { addSprite, dizzyRows, idleBox, resizedSprite, RIGHT_GAP, rowsOf, WALK_HEAD_RIGHT } from './sprites.js'
import { onSled, rideLift, sledLead } from './orange.js'
import { S } from './state.js'
import { isFainted, isHealing } from './status.js'
import { crewWanted } from './team.js'
import { walkBeside, walkRows } from './trainerwalk.js'
import { wildDrawn } from './unown-art.js'
import { battleColumns, foeSpotX, foeX, isAtBuddy, isOnStage } from './wild.js'
import { MON_SIZES, SIZES, zoomFor } from './zoom.js'
import { meterColumns } from './meters.js'
import { pastWidth, scenePlace } from './past-art.js'

// Where the band's parts go: its rows, columns, and scale, the strip, the mon's home at
// its right edge, and the foe's spot

// The wild visit when it's to the lead's strip, or null while there's none or it's to the
// buddy's row, which buddy.js lays out
export const leadWild = () => (isAtBuddy(S.wild) ? null : S.wild)

// The foe as drawn. In a small band it stands as tall on screen as it would as the mon on
// show, so a big foe makes the band taller rather than shrinking to the home mon. Only a
// half block band, whose scale goes by the mon, resizes it. Each size is resized once and
// kept under its own name, unlisted. A foe too tall for the room the home mon leaves in a
// short band, as on desktop, shrinks to fit it rather than shrinking the home mon with it. On the
// band none stands taller than FOE_MOST_PX, Johto's great birds drawn smaller to fit, while a
// picture filling the pane, which scales to fit, shows them whole.
const FOE_MOST_PX = 32
function foeAs(name) {
  const own = SPRITES[name].height
  const shown = SIZES[S.size] >= 1 ? own : Math.max(1, Math.round((own * bandScale(rowsOf(name))) / bandScale()))
  return sizedAs(name, Math.max(1, Math.min(shown, 2 * (foeRoom() - HEAD_ROWS), S.sceneFills ? Infinity : FOE_MOST_PX)))
}
// A mon's sprite as tall as height, by the name it's kept under
export function sizedAs(name, height) {
  if (height === SPRITES[name].height) return name
  const sized = name + '@' + height
  if (!SPRITES[sized]) addSprite(sized, resizedSprite(name, height), false)
  return sized
}
export const foeName = () => (isAtBuddy(S.wild) ? wildDrawn(S.wild) : foeAs(wildDrawn(S.wild)))

// While a mon evolves or transforms, the band is tall enough for both shapes, while it
// heals, for the Pokémon Center, and while it's fainted, for the stars over its head
const groundRows = () => {
  if (isHealing(S.mon)) return Math.max(rowsOf(S.mon), CENTER_ROWS)
  if (isFainted(S.mon)) return Math.max(rowsOf(S.mon), dizzyRows(S.mon))
  if (S.evolving) return Math.max(rowsOf(S.evolving.from), rowsOf(S.evolving.into))
  if (S.attack?.move.effect === 'transform') return Math.max(rowsOf(S.mon), rowsOf(S.attack.swap))
  // A ride or a lift needs the rows over the two of them
  if (S.visitor?.rows) return Math.max(rowsOf(S.mon), S.visitor.rows)
  // You walking in, whole, only while the band has the rows for it, and not into a buddy's row
  if (S.trainerWalk && !S.trainerWalk.buddy && walkFits()) return Math.max(rowsOf(S.mon), walkRows())
  return rowsOf(S.mon)
}
// The same with the rows for the mon lifted over Lapras's back as it rides to an island
const homeRows = () => groundRows() + Math.ceil(rideLift(scenePlace()) / 2)
// Whether the band has the rows for the trainer walking in, beside the mon and any party mon
// out, and draws the scene with you whole, as scene.js draws a walk
export const walkFits = () => showsWhole(Math.max(rowsOf(S.mon), walkRows(), crewRows()))
// Whether the pane has the rows for the trainer walking into a buddy's row, grown as tall as it
// takes, without a buddy under it losing its row
export const buddyWalkFits = (b) =>
  bandRows() + S.buddies.filter((o) => o.shown).reduce((rows, o) => rows + 1 + buddyRows(o), 0) + Math.max(0, walkRows() - buddyRows(b)) <= S.maxRows
// A foe on stage makes the band tall enough for it too, and so does a party mon out
const crewRows = () => Math.max(0, ...S.crew.filter((m) => m.outAt !== null).map((m) => rowsOf(m.mon)))
export const bandRows = () => Math.max(isOnStage(leadWild()) ? Math.max(homeRows(), rowsOf(foeName())) : homeRows(), crewRows())
// The band's size on screen, shrunk to fit a short pane, or null when only the badge fits
// A terminal known to lack Images draws the small band in half blocks, where a mon at
// half size loses too much to read. It shrinks no shorter than a full-size Diglett. The
// scale goes by the home mon, so a foe never shrinks it.
const HALF_BLOCK_MIN_ROWS = rowsOf('diglett')
const bandScale = (rows = homeRows()) => {
  const scale = SIZES[S.size]
  if (scale >= 1 || !S.noImages || S.bandSurface !== 'terminal') return scale
  return Math.min(1, Math.max(scale, HALF_BLOCK_MIN_ROWS / rows))
}
export const bandZoom = () => zoomFor({ columns: sceneColumns(), rows: bandRows(), maxRows: S.maxRows, size: bandScale() })
// Whether the band, rows tall, draws its scene whole, every figure in it, as the trainer walking
// in and a friend's partner need: a large band at its own size, not shrunk to fit, or one the
// surface scales whole, the desktop's picture, small or shrunk, and a small terminal's Image. A
// band in half blocks, or a terminal's large one shrunk, shrinks by the zoom's votes, which draw
// neither.
export function showsWhole(rows) {
  const scale = bandScale(rows)
  const zoom = zoomFor({ columns: 1, rows, maxRows: S.maxRows, size: scale })
  if (!zoom) return false
  if (scale < 1) return !(S.noImages && S.bandSurface === 'terminal')
  // The desktop scales a band shrunk to fit from the whole frame too
  return zoom.scale === 1 || S.bandSurface === 'desktop'
}
// The scene rows a foe can take without the band shrinking past the home mon's own fit
export const foeRoom = () => {
  const home = zoomFor({ columns: 1, rows: homeRows(), maxRows: S.maxRows, size: bandScale() })
  return home ? Math.floor(S.maxRows / home.scale + 1e-9) : Infinity
}
// The strip and the panel, in the strip's own columns, and the whole scene with the margin
export const stripColumns = () => S.columns + S.panel
export const sceneColumns = () => S.margin + S.columns + S.panel
// The rows the level and meters take at the bottom of the panel
const panelRows = () => (S.needsOn ? 3 : 1)

// The fewest empty columns on screen between a mon at home and the level and meters beside
// it. A small band shows the scene at its scale, so the gap takes more of its columns.
const HOME_GAP = 3
const homeGap = () => Math.ceil(HOME_GAP / bandScale() - 1e-9)
// The columns a mon's frame adds right of its body to keep the gap, past what it leaves empty
export const gapRightOf = (name) => Math.max(0, homeGap() - RIGHT_GAP[name][S.variant])
// The right edge of the strip, where the sprite idles, kept the gap clear of the meters
// whatever empty space the sprite's frame leaves on its right
export const homeXOf = (name) => Math.max(0, S.columns - SPRITES[name].width - gapRightOf(name))
export const homeX = () => homeXOf(S.mon)
// Whether it is at home, or where its sled holds in the race with Danny, so it falls asleep there too
export const isHome = () => S.x >= (sledSpot() ?? homeX())
// Where the lead's sled holds in the race with Danny, or null with none on: at home while it leads or is
// level with him, or on a strip too narrow to show his, and left of it by the room his takes while he does
export const DANNY_ROOM = 22
export const sledSpot = () => (!onSled(scenePlace()) ? null : sledLead() < 0 && homeX() >= DANNY_ROOM ? Math.max(leadFloor(), homeX() - DANNY_ROOM) : homeX())
// The lead keeps to the strip right of the party mons' columns while a party mon, its ball, or a
// friend's partner is there, and walks the whole strip otherwise, as a buddy does its row
const sharesStrip = () => S.crew.length > 0 || S.party.length > 0 || Boolean(S.visitor && !S.visitor.buddy)
export const crewFloor = () => (sharesStrip() ? Math.min(S.crewWidth, homeX()) : 0)
// and right of a day in the past's figures too, standing beside the party mons
export const leadFloor = () => Math.min(homeX(), crewFloor() + pastWidth())

// The strip edge behind a mon aiming at side, where it backs up to before the move
export const edgeBehind = (side) => (side === 'left' ? homeX() : leadFloor())

// The home mon's columns from its opaque left edge to the strip's right
const homeSpan = () => SPRITES[S.mon].width + gapRightOf(S.mon) - idleBox(S.mon, S.variant).left

// The pixel row your mon stands on, over Lapras's back while it rides
export const leadGround = () => bandRows() * 2 - rideLift(scenePlace())

// The strip columns a battle with this foe takes, beside the home mon at the strip's right
const battleNeeds = (foe, foeVariant) => battleColumns(homeSpan(), idleBox(foe, foeVariant))
// The columns left of the foe for the mon a double battle's leader has waiting, if any, and where
// that mon stands: a gap left of the foe's body
const WAITING_GAP = 2
const waitingColumns = () => (waitingPartner() ? idleBox(waitingPartner(), 'default').right - idleBox(waitingPartner(), 'default').left + 1 + WAITING_GAP : 0)
export const waitingX = (foeLeft) => foeLeft - WAITING_GAP - idleBox(waitingPartner(), 'default').right - 1

// Nurse Joy's helper from your Box, out of Cozy mode and still yours, or null; the scene draws it
// only in a lead's strip with the room for her longer counter, the room a heal asks for only where
// there is that much
export const centerHelperName = () => (S.centerWorking && !S.cozy && S.stats[S.centerWorking] ? S.centerWorking : null)
export const helperFits = (columns) => columns >= centerSpan(true)

// The strip columns a heal takes in room scene columns, with the Pokémon Center in place of the
// home mon, and Nurse Joy's helper behind her counter if there is room for it
const healNeeds = (room) => centerSpan(Boolean(centerHelperName()) && helperFits(room))

// The scene columns left of the panel in a band bodyColumns wide. The small band shows
// the scene at its scale, so each band column holds more than one of the scene's.
export function sceneRoom(bodyColumns) {
  const small = smallZoom()
  return (small ? Math.floor(bodyColumns / small.scale) : bodyColumns) - S.panel
}

// Whether a battle with foe fits the home mon's strip: always in a picture that fills the pane,
// as it scales down to fit, and in the band only with the columns for it
export const battleFits = (foe, foeVariant) => S.sceneFills || battleNeeds(foeAs(foe), foeVariant) <= sceneRoom(S.lastBodyColumns)

// The lead's own strip: STRIP_COLUMNS, and in the band at full size, or a pane drawn as the
// band is, as wide as a big mon takes for you to walk in on its left. A small band and a
// picture filling the pane keep theirs.
const leadStrip = () => (isSmall() || S.sceneFills ? STRIP_COLUMNS : Math.max(STRIP_COLUMNS, SPRITES[S.mon].width + gapRightOf(S.mon) + walkBeside()))

// The lead's strip in room scene columns, grown on the left while a foe is on stage or
// the mon heals at the Pokémon Center. A foe in a buddy's row grows it as wide as that
// battle, since a buddy's row is as wide as the scene.
export function baseStrip(room) {
  const strip = Math.max(SPRITES[S.mon].width, Math.min(leadStrip(), room))
  // A battle in a picture that fills the pane takes the room it needs, the picture scaling
  // down to fit, so a big foe stays whole however narrow the pane is, or grows
  const battleRoom = S.sceneFills ? Infinity : room
  if (isOnStage(S.wild) && isAtBuddy(S.wild) && visitedBuddy()) return Math.max(strip, Math.min(buddyBattleNeeds(visitedBuddy(), wildDrawn(S.wild), S.wild.variant), battleRoom))
  if (isOnStage(S.wild)) return Math.max(strip, Math.min(battleNeeds(foeName(), S.wild.variant) + waitingColumns(), battleRoom))
  return isHealing(S.mon) ? Math.max(strip, Math.min(healNeeds(room), room)) : strip
}

// The strip's width in a band bodyColumns wide. While a party mon is out, or one is due
// out and fits, it takes all the room the band has, the lead's strip and any foe's first,
// and while a friend's partner is over, the columns it takes left of the lead's strip.
// A picture filling a desktop pane wider than the scene at its largest takes the strip as wide
// as the pane has room for, on its left, so the ground and the decorations run on while the
// mons grow no bigger.
export function stripTarget(bodyColumns) {
  const wide = S.sceneFills ? wideStrip(bodyColumns) : 0
  const base = baseStrip(sceneRoom(bodyColumns))
  // A pane wide enough gives the party mons the widened strip, so they come at the scene's size
  const room = wide > base ? wide : sceneRoom(bodyColumns)
  const crewing = S.crew.some((m) => m.outAt !== null) || crewWanted(room - base).length > 0
  const partner = friendOver() ? Math.min(room, base + partnerColumns(S.visitor)) : base
  return Math.max(crewing ? Math.max(base, room) : partner, wide)
}

// A friend's partner over stands in columns of its own on the strip's left, as the party mons
// do, so the lead keeps its spot on screen and clear of it: its body, a gap from the lead's
// strip, and a column from the strip's edge. Its spot is worked out anew with each layout, so
// it keeps its place as the strip changes, as when the scene moves between the pane and the band.
const PARTNER_GAP = 3
const friendOver = () => (S.visitor && !S.visitor.buddy ? S.visitor : null)
const partnerBox = (v) => idleBox(v.mon, v.variant ?? 'default')
const partnerColumns = (v) => partnerBox(v).right - partnerBox(v).left + PARTNER_GAP + 2
export const partnerStop = (v) => S.crewWidth - PARTNER_GAP - 1 - partnerBox(v).right
// Whether the strip has the partner's room left of the lead's, its body never past the strip's
// left edge
export const partnerFits = (v) => partnerStop(v) + partnerBox(v).left >= 0
// Whether a partner can come now: the band draws it whole, and has the columns for it
export const partnerCanCome = (v) => showsWhole(bandRows()) && (S.sceneFills || baseStrip(sceneRoom(S.lastBodyColumns)) + partnerColumns(v) <= sceneRoom(S.lastBodyColumns))

// The strip columns a filling pane has room for at the scene's largest pixels, beside the
// meters' column at its widest, a meter's button or the battle's beside it, the pane's right
// margin, and the bubble's room, as near as the desktop's cell width tells; on a screen wider
// than WIDE_STRIP_MOST columns' worth the scene stops there, as each frame paints all of it
const METERS_SLACK = 8
const WIDE_STRIP_MOST = 480
const wideStrip = (bodyColumns) => Math.min(WIDE_STRIP_MOST, Math.floor(((bodyColumns - meterColumns() - METERS_SLACK - 3) * DESKTOP_CELL_PX) / sceneMaxPx()) - BUBBLE_SPAN)
// The most CSS pixels a scene's pixel takes on the desktop, at the chosen /pokemon monsize
export const sceneMaxPx = () => SCENE_MAX_PX * MON_SIZES[S.monSize]
// The rows of text a picture so many strip rows tall takes at most in the desktop's pane, two of
// its pixels a strip row, each sceneMaxPx: fewer at a smaller /pokemon monsize, more at large
export const paneRows = (rows) => Math.ceil((rows * 2 * sceneMaxPx()) / DESKTOP_LINE_PX)

// The foe's spot facing the home mon, and the column just out of sight past the scene's
// left edge, or in a buddy's row, facing that buddy at its home
export const wildAt = () =>
  isAtBuddy(S.wild)
    ? buddyWildAt()
    : {
        spot: foeSpotX(homeX() + idleBox(S.mon, S.variant).left, idleBox(foeName(), S.wild.variant)),
        offLeft: -S.margin - SPRITES[foeName()].width,
      }

// The foe's opaque box in strip pixels, as it stands in battle
export function foeBox(rows) {
  const foe = foeName()
  const box = idleBox(foe, S.wild.variant)
  const left = foeX(S.wild, wildAt())
  const top = rows * 2 - SPRITES[foe].height
  return { left: left + box.left, right: left + box.right, top: top + box.top, bottom: top + box.bottom }
}

export function foeMiddle(rows) {
  const box = foeBox(rows)
  return { x: Math.round((box.left + box.right) / 2), y: Math.round((box.top + box.bottom) / 2) }
}

// The cells left blank under the level and meters, which are drawn over them, as a test of a
// cell, its bounds worked out once for the frame's every cell
export function underPanel(zoom) {
  const left = isSmall() ? zoom.columns - Math.round(S.panel * zoom.scale) : S.margin + S.columns
  const top = zoom.rows - panelRows()
  return (cx, cy) => cx >= left && cy >= top
}

// The small band is the full-size scene drawn into a smaller box: an Image in the
// terminal, scaled by the terminal so no pixel is lost, and an Svg on the desktop. In
// half blocks, it takes the zoom's votes as a shrunk band does.
export const isSmall = () => bandScale() < 1

// The small band's zoom while it shows at its own size, laid out as a full-size scene.
// Null otherwise, as when a short pane shrinks it further, which lays it out like a
// shrunk large band so it's never the wider of the two.
export function smallZoom() {
  const zoom = isSmall() ? bandZoom() : null
  return zoom?.scale === bandScale() ? zoom : null
}

// Where a mon pacing right while Claude works turns back: before its bubble, which leads
// on the right, would run past the panel, or at home if it never would
export const workTurnX = () => Math.max(leadFloor(), Math.min(homeX(), stripColumns() - BUBBLE_SPAN - 1 - WALK_HEAD_RIGHT[S.mon][S.variant]))

// Keep the sprite inside the strip, right of any party mons
// Within the strip, a lead left of the party mons' columns as one comes out walking back right of
// them rather than jumping there
export function clampX() {
  S.x = Math.max(0, Math.min(homeX(), S.x))
}
