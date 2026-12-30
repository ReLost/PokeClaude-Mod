import { ALERT_ICON, BERRY, BUBBLE_ICONS, INKS, PLAY_BALL, PLAY_BALL_COLORS, shrunkBubble, SMALL_ZS, SPARKLE, SPARKLES, stamp, stampPixel } from './art.js'
import { arriveTicks, visitorAt } from './friends.js'
import { ringRow, teleported, TELEPORT_TICKS } from './teleport.js'
import { TEAM_STAY } from './teamgags.js'
import { attackFrame, attackPose } from './attacks.js'
import { bubbleIcon, bubbleStamps, sleepStamps, sweatStamps } from './bubble.js'
import { ballAt, buddyRows, circleAt, danceAt, hideAt, hideBefore, hideBehind, isBuddyNapping, kickAt, liftAt, passAt, raceAt, rideAt, rideRise, secondAt, slideAt, tagAt, towerAt, visitBerryAt, visitedBuddy } from './buddy.js'
import { FLINCH_TICKS, HEAD_PIXELS, SHAKE_TICKS, TICK_MS } from './constants.js'
import { ballOpen, crewFlash, crewHidden, crewHopping, crewPhase, crewRed, crewWalking, isShown } from './crew.js'
import { EGG, eggArt, eggColors, eggWobble } from './egg.js'
import { PRESENT, presentColors, presentShake } from './present.js'
import { dizzyStamps } from './faint.js'
import { digIcon, digStamps } from './dig.js'
import { isDozing, isYawning } from './fatigue.js'
import { festiveStamps, hatStamps, recolored, wildColors } from './festive.js'
import { glassColors, glinted } from './glass.js'
import { pinkColors } from './pink.js'
import { cutUnder, islandStamps } from './island-art.js'
import { spiritOf } from './story.js'
import { SPRITES } from './frames.js'
import { hpOf, maxHpOf } from './hp.js'
import { idleFade, idleJolt, idleMoveNow, idleStamps } from './idlemoves.js'
import { atCenter, centerStamps, RECALL_RED, recallFlash, recallTint, sparkleStamps } from './joy.js'
import {
  bandRows, bandZoom, centerHelperName, crewFloor, DANNY_ROOM, foeBox, foeMiddle, foeName, homeXOf, isSmall, helperFits, homeX, leadWild, sceneColumns, stripColumns, waitingX, wildAt,
} from './layout.js'
import { berryPixel, flinchJolt, foodPixel, heartStamps, isWalking, smallBerryStamp } from './motion.js'
import { BALL, BALL_COLORS, FLASH, LEANS, LIGHT_COLORS, OPEN, partyStamps } from './party.js'
import { ballNamed } from './keyitems.js'
import { healTicks } from './records.js'
import {
  bodyOf, boxOf, COLORS, eyeBoxesAt, faintedColors, faintedFrame, frameAt, gapOf, gapUnder, headOf, idleBox, pupilsAt, sleepingFrame, WALK_DROP,
} from './sprites.js'
import { S } from './state.js'
import { trailStamps } from './trail.js'
import { isAsleep, isBackingUp, isDown, isFainted, isHealing, isHopping, isShaking, isWincing } from './status.js'
import { bobberStamps } from './fishing.js'
import { walkStamps } from './trainerwalk.js'
import { inPast, pastAt, pastStamps, scenePlace } from './past-art.js'
import { moodStamps, placeSky, sceneryStamp, SHORE_AT, snowTop } from './scenery.js'
import { crewWon, DANNY_STEPS, FIRST_TRIES, geyserShows, onLapras, onSled, pinkAt, rideLift, sledLead } from './orange.js'
import { leaderStamp, LEADER_SIZE } from './gym-art.js'
import { waitingPartner } from './gyms-orange.js'
import { kurtOpen, treeAt } from './apricorns.js'
import { notedBall, ordinal } from './texts.js'
import { t } from './i18n.js'
import { celebrationStamps, dryUnder, heatStamps, rainbowStamps, rainStamps, skyStamps } from './weather.js'
import { legendFlash, legendShake, legendSince, legendSparkles } from './legendcome.js'
import { foeBlinks, foeJolt, foeX, HP_BAR, hpBar, isAtBuddy, isHere, isOnStage, isWaking, THROW_TICKS, throwStage, wakeHop } from './wild.js'
import { zoomedAt, zoomedPixel } from './zoom.js'
import { crewIcon } from './team.js'

// One frame of the scene put together: the mon as its pose and move leave it, the foe,
// the ball, and every stamp over and under them

// The Egg you carry, on the ground just left of the mon's home, behind the mon, so the mon
// walks in front of it, unless the desktop's pane has a row of its own for it. It cracks
// and rocks more as it nears hatching.
function eggStamps(rows) {
  if (!S.egg || S.eggInRow) return []
  const x = Math.max(0, homeXOf(S.mon) - EGG[0].length - 1) + eggWobble(S.egg, S.hatching, S.tick)
  return [stamp(x, rows * 2 - EGG.length, eggArt(S.egg, S.hatching), eggColors(S.egg))]
}

// A present waiting to be opened, on the ground left of the Egg in the scene or of the mon's
// home, unless the desktop's pane has a row of its own for it. It shakes as it opens.
function presentStamps(rows) {
  if (S.presents.length === 0 || S.presentInRow) return []
  const eggRoom = S.egg && !S.eggInRow ? EGG[0].length + 1 : 0
  const x = Math.max(0, homeXOf(S.mon) - eggRoom - PRESENT[0].length - 1) + presentShake(S.opening, S.tick)
  return [stamp(x, rows * 2 - PRESENT.length, PRESENT, presentColors(S.presents[0]))]
}

// The strip columns the top of the sprite covers, so a bubble can sit right beside it
function headColumns(pixel, width, x) {
  let left = width
  let right = -1
  for (let py = 0; py < HEAD_PIXELS; py++) {
    for (let px = 0; px < width; px++) {
      if (pixel(px, py) === null) continue
      left = Math.min(left, px)
      right = Math.max(right, px)
    }
  }
  return right < 0 ? [x, x + width - 1] : [x + left, x + right]
}

// Nurse Joy's helper from your Box, as your own one looks, while the lead's strip, right of the
// party mons, has the room for her longer counter
function centerHelper() {
  const name = centerHelperName()
  return name && helperFits(S.columns - S.crewWidth) ? { name, variant: S.stats[name].variant === 'shiny' ? 'shiny' : 'default' } : null
}

// Going to the Pokémon Center, the fainted mon turns red on its way into its ball, as in joy.js
const mixed = (c, to, k) => {
  const at = (shift) => Math.round(((c >> shift) & 255) * (1 - k) + ((to >> shift) & 255) * k)
  return (at(16) << 16) | (at(8) << 8) | at(0)
}

const RELEASE_BEAT = 3
function flashStamps(heal, body) {
  const k = S.releasedAt === null ? -1 : Math.floor((S.tick - S.releasedAt) / RELEASE_BEAT)
  return flashAt(heal ? recallFlash(heal, S.tick) : k >= 0 && k < FLASH.length ? FLASH[k] : null, body)
}

// A FLASH frame over the middle of a body, or nothing without one
function flashAt(art, body) {
  if (!art) return []
  const half = Math.floor(art.length / 2)
  const x = Math.round((body.left + body.right) / 2) - half
  const y = Math.round((body.top + body.bottom) / 2) - half
  return [stamp(x, Math.max(0, y), art, LIGHT_COLORS)]
}

const NO_POSE = { view: 'front', stride: false, swap: false, asleep: false }
// Backing up for a move: side on and striding, facing the target
const BACKING_POSE = { ...NO_POSE, view: 'side', stride: true }
const NO_EFFECT = {
  dots: [], under: [], ghosts: [], hidden: false,
  dx: 0, dy: 0, sx: 1, sy: 1, flipX: false, flipY: false, skew: null, shade: null, shake: [0, 0],
}
const STRIDE_TICKS = 2
const NO_STAMPS = { over: [], under: [] }

// Where the sprite stands in strip pixels, for aiming an attack: the lead's in its strip,
// or with columns and attack given, the buddy's in its row. A move at a foe aims at the
// foe wherever its visit is, as layout.js places it.
function attackGeometry(sprite, frame, colors, flip, at, top, rows, pixel, { columns = S.columns, attack = S.attack, target = null } = {}) {
  const box = boxOf(frame, colors)
  return {
    x: at,
    left: at + (flip ? sprite.width - 1 - box.right : box.left),
    right: at + (flip ? sprite.width - 1 - box.left : box.right),
    top: top + box.top,
    bottom: top + box.bottom,
    columns,
    pixels: rows * 2,
    side: attack.side === 'left' ? -1 : 1,
    body: bodyOf(frame, colors),
    solid: (cx, py) => pixel(cx - at, py - top) !== null,
    foe: target ?? (attack.atFoe && isHere(S.wild) ? foeBox(rows) : null),
  }
}

// A frame's color at a pixel of the sprite, read mirrored or not, or null
const framePixel = (sprite, frame, colors, mirror) => (px, py) => {
  if (px < 0 || px >= sprite.width || py < 0) return null
  const row = frame[py]
  if (!row) return null
  return colors[row[mirror ? sprite.width - 1 - px : px]] ?? null
}

// A mon's frame this tick, as a move poses it or as it walks or stands, and how it's
// drawn: side on or not, mirrored, and lowered drop pixel rows. A move faces its target
// side on, with the walk frames held still unless it strides. Facing out, the sprite
// stays unmirrored like the idle mon, so it doesn't jump when the move ends. A sleeping
// mon holds one frame with its eyes shut and a fainted one lies still with X eyes, each
// lowered so its feet rest where the idle ones do.
function posedFrame(name, variant, { attack, age, pose, walking, facing, asleep, knockedOut = false }) {
  const sheet = SPRITES[name].variants[variant]
  const sideOn = attack ? pose.view === 'side' : walking
  const anim = sideOn ? sheet.walk : sheet.idle
  let frame = frameAt(anim, S.tick * TICK_MS)
  if (knockedOut) frame = faintedFrame(name)
  else if (asleep) frame = sleepingFrame(name, sideOn ? 'walk' : 'idle', variant)
  else if (attack && sideOn) frame = anim[pose.stride ? Math.floor(age / STRIDE_TICKS) % anim.length : 0].rows
  const flip = attack ? sideOn && attack.side === 'left' : walking && facing === 'left'
  const drop = asleep || knockedOut ? gapOf(frame) - gapUnder(sheet.idle) : sideOn ? WALK_DROP[name][variant] : 0
  return { frame, sideOn, flip, drop }
}

// The mon as a move's effect leaves it, standing at baseX and baseTop in a scene width
// columns wide: the effect's pixels over and under the scene, the body moved, scaled,
// turned, and recolored, and its afterimages, each a color per strip pixel or null, with
// where the body stands. dx and dy move the body further, as a flinch or a hop does.
function effectLayers(effect, { sprite, frame, colors, flip, baseX, baseTop, rows, width, dx = 0, dy = 0 }) {
  const box = boxOf(frame, colors)
  const top = baseTop + effect.dy + dy
  const left = baseX + effect.dx + dx
  const mirrored = flip !== effect.flipX
  return {
    box,
    top,
    left,
    mirrored,
    overlay: overlayOf(effect.dots, rows, width),
    underlay: overlayOf(effect.under, rows, width),
    body: bodyPixel(effect, framePixel(sprite, frame, colors, mirrored), box, sprite.width, mirrored, left, top),
    ghost: ghostPixel(effect.ghosts, framePixel(sprite, frame, colors, flip), box, sprite.width, flip, baseX, baseTop),
  }
}

// The attack's pixels as one color per strip pixel, -1 where it draws nothing
function overlayOf(dots, rows, width) {
  if (dots.length === 0) return null
  const pixels = rows * 2
  const overlay = new Int32Array(width * pixels).fill(-1)
  for (let k = 0; k < dots.length; k += 3) {
    const cx = dots[k]
    const py = dots[k + 1]
    if (cx >= 0 && cx < width && py >= 0 && py < pixels) overlay[py * width + cx] = dots[k + 2]
  }
  return overlay
}

// The sprite as the effect left it: moved to left, top, each row slid by skew, then
// scaled around the middle of its feet, turned upside down, and recolored. A color
// per strip pixel, or null.
function bodyPixel(effect, pixel, box, width, mirrored, left, top) {
  const scaled = effect.sx !== 1 || effect.sy !== 1
  const sx = Math.max(0.01, effect.sx)
  const sy = Math.max(0.01, effect.sy)
  const ax = mirrored ? width - (box.left + box.right + 1) / 2 : (box.left + box.right + 1) / 2
  const ay = box.bottom + 1
  return (cx, py) => {
    let px = cx - left - (effect.skew ? Math.round(effect.skew(py)) : 0)
    let qy = py - top
    if (scaled) {
      px = Math.floor(ax + (px + 0.5 - ax) / sx)
      qy = Math.floor(ay + (qy + 0.5 - ay) / sy)
    }
    if (effect.flipY) qy = box.top + box.bottom - qy
    const c = pixel(px, qy)
    return c === null || !effect.shade ? c : effect.shade(cx, py, c)
  }
}

// The effect's afterimages, a color per strip pixel or null. A flipped ghost mirrors
// within the sprite's opaque box, so at dx 0 it covers the body; a turned one mirrors across
// the sprite's whole width, as the body does with flipX, so it stands where the body stood
// turned that way.
function ghostPixel(ghosts, pixel, box, width, flip, baseX, baseTop) {
  const span = flip ? 2 * width - 2 - box.left - box.right : box.left + box.right
  return (cx, py) => {
    for (const g of ghosts) {
      const px = cx - baseX - g.dx
      const c = pixel(g.turned ? width - 1 - px : g.flip ? span - px : px, py - baseTop - g.dy)
      const k = c === null || !g.shade ? c : g.shade(c, cx, py)
      if (k !== null) return k
    }
    return null
  }
}

// The HP bar, a pixel row centred over the standing foe's head with a row of space
// between, so a tail or an arm out to one side doesn't pull it off. It takes a pixel more
// over a head an odd number of pixels wide, so it can sit exactly in the middle.
function hpStamps(rows) {
  if (S.wild.phase !== 'battle') return []
  const box = foeBox(rows)
  const head = headOf(foeName(), S.wild.variant)
  const at = foeX(S.wild, wildAt())
  const span = head.right - head.left + 1
  const bar = hpBar(S.wild, S.ink.hpEmpty, HP_BAR + ((span - HP_BAR) & 1))
  const left = at + head.left + (span - bar.width) / 2
  return [stamp(left, Math.max(0, box.top - 2), bar.rows, bar.colors)]
}

// The HP bar over the head of the mon the foe fights, your mon or a buddy, while it can hit
// back, as wide as the foe's
function fighterHpStamps(name, box, head) {
  if (S.wild.phase !== 'battle' || !S.foesFight) return []
  const bar = hpBar({ hp: hpOf(name), maxHp: maxHpOf(name) }, S.ink.hpEmpty)
  const left = Math.round((head[0] + head[1]) / 2 - bar.width / 2)
  return [stamp(left, Math.max(0, box.top - 2), bar.rows, bar.colors)]
}
const ownHpStamps = (box, head) => (isAtBuddy(S.wild) ? [] : fighterHpStamps(S.mon, box, head))

// The foe as a color per strip pixel or null: walk frames on the way in, idle frames in
// battle, and walk frames mirrored on the way out. A hit jolts it and makes it blink.
// A ball that opens on it shades it red and shrinks it into the ball, and it stays
// inside until it breaks out.
// A ghost the Silph Scope hasn't shown, every color of it one haunting shade
const GHOST_SHADE = 0x7a6a9a
const ghosted = new WeakMap()
const ghostColors = (colors) => recolored(colors, () => GHOST_SHADE, ghosted)

// Your mons' and your friends' colors as the scene shows them, all pink on Pinkan Island
const tinted = (colors) => (pinkAt(scenePlace()) ? pinkColors(colors) : colors)
const shownColors = (name, variant) => tinted(COLORS[name][variant])

// The "!" beside a woken foe's head, on its side facing your mon
const wokeStamp = (body, rows) => stamp(body.right + 2, body.top, rows, ALERT_ICON.colors)

function foePixel(rows, target, columns = stripColumns()) {
  if (foeBlinks(S.wild, S.tick)) return () => null
  const held = S.wild.phase === 'throw' ? throwStage(S.wild.throw, S.tick) : null
  if (held && !['arc', 'open'].includes(held.stage) && !(held.stage === 'breakout' && held.t >= THROW_TICKS.open)) return () => null
  const foe = foeName()
  const sprite = SPRITES[foe]
  const sheet = sprite.variants[S.wild.variant]
  const teleporting = S.wild.phase === 'fleeing' && S.wild.teleportAt != null
  const walking = S.wild.phase === 'entering' || (S.wild.phase === 'fleeing' && !teleporting)
  const frame = frameAt(walking ? sheet.walk : sheet.idle, S.tick * TICK_MS)
  // The Crystal Onix in glass, glinting
  const glass = Boolean(S.wild.spirit) && spiritOf(S.wild.spirit)?.look === 'glass'
  const colors = S.wild.ghost ? ghostColors(COLORS[foe][S.wild.variant]) : glass ? glassColors(COLORS[foe][S.wild.variant]) : S.wild.pink ? pinkColors(COLORS[foe][S.wild.variant]) : wildColors(COLORS[foe][S.wild.variant], S.nowMs)
  const flip = S.wild.phase === 'fleeing' && !teleporting
  const top = rows * 2 - sprite.height + (walking ? WALK_DROP[foe][S.wild.variant] : 0) + wakeHop(S.wild, S.tick)
  const left = foeX(S.wild, wildAt()) + foeJolt(S.wild, S.tick)
  const pixel = (cx, py) => {
    const px = cx - left
    if (py < top || px < 0 || px >= sprite.width) return null
    const row = frame[py - top]
    if (!row) return null
    const ink = colors[row[flip ? sprite.width - 1 - px : px]] ?? null
    return glass ? glinted(ink, px, py - top, S.tick) : ink
  }
  if (teleporting) return ringed(pixel, frame, colors, { x: left, top, flip, width: sprite.width }, { done: Math.min(1, (S.tick - S.wild.teleportAt) / TELEPORT_TICKS), coming: false })
  if (S.wild.attack && !held && !walking) return foeMovePixel(sprite, frame, colors, { left, top, rows, target, columns })
  if (held?.stage !== 'open') {
    pixel.pupils = S.wild.ghost ? [] : pupilsAt(foe, S.wild.variant, walking ? 'walk' : 'idle', frame, { left, top, mirrored: flip, colors })
    return pixel
  }
  const scale = 1 - (held.t + 1) / (THROW_TICKS.open + 1)
  const { x: bx, y: by } = foeMiddle(rows)
  return (cx, py) => {
    const c = pixel(Math.floor(bx + (cx + 0.5 - bx) / scale), Math.floor(by + (py + 0.5 - by) / scale))
    return c === null ? null : reddened(c)
  }
}

// The foe playing its move at your mon, its box target: its body as the move leaves it, with
// the move's pixels over and under the scene as its overlay and underlay
function foeMovePixel(sprite, frame, colors, { left, top, rows, target, columns }) {
  const attack = S.wild.attack
  const g = attackGeometry(sprite, frame, colors, false, left, top, rows, framePixel(sprite, frame, colors, false), { attack, target, columns })
  const effect = attackFrame(attack, S.tick - attack.start, g)
  const layers = effectLayers(effect, { sprite, frame, colors, flip: false, baseX: left, baseTop: top, rows, width: columns })
  const pixel = effect.hidden ? () => null : layers.body
  pixel.overlay = layers.overlay
  pixel.underlay = layers.underlay
  return pixel
}

// A color pulled most of the way to red, as a ball's beam takes the foe in
const reddened = (c) => (((c >> 16) * 0.3 + 0xff * 0.7) << 16) | (((c >> 8) & 255) * 0.3 + 0x30 * 0.7) << 8 | ((c & 255) * 0.3 + 0x30 * 0.7)

const BALL_HALF = Math.floor(BALL[0].length / 2)
const ARC_PIXELS = 8

// A party ball in the colors of the ball its mon was caught in, from 1.4.5, a Poké Ball's for a
// mon with no ball told or a ball no mon is set to come out of yet
function partyShell(id) {
  const mon = S.crew.find((m) => m.id === id)?.mon
  const ball = mon ? notedBall(S.stats[mon]) : null
  if (!ball) return null
  const { top: R, mark: h } = ballNamed(ball)
  return { R, h }
}

// The ball's stamps this tick of a throw: flying in an arc from
// the home mon's head to the foe, opening on it, dropping to the ground with a bounce,
// rocking a shake at a time, then still with sparkles or bursting open in a flash.
// The ball in the air goes over the scene, and on the ground under it.
function throwStamps(rows, from) {
  if (S.wild?.phase !== 'throw') return { over: [], under: [] }
  const { stage, t } = throwStage(S.wild.throw, S.tick)
  const mid = foeMiddle(rows)
  const rest = rows * 2 - BALL.length
  const top = mid.y - Math.floor(BALL.length / 2)
  // In the colors of the ball thrown
  const { top: R, mark: h } = ballNamed(S.wild.ball)
  const shell = { ...BALL_COLORS, R, h }
  const light = { ...LIGHT_COLORS, R, h }
  const at = (y, art, colors = shell) => stamp(mid.x - BALL_HALF, y, art, colors)
  if (stage === 'arc') {
    const u = (t + 1) / THROW_TICKS.arc
    const x = Math.round(from.x + (mid.x - from.x) * u)
    const y = Math.round(from.y + (top - from.y) * u - ARC_PIXELS * 4 * u * (1 - u))
    return { over: [stamp(x - BALL_HALF, Math.max(0, y), BALL, shell)], under: [] }
  }
  if (stage === 'open') {
    const art = OPEN[Math.min(t, OPEN.length - 1)]
    return { over: [at(top - (art.length - BALL.length), art, light)], under: [] }
  }
  if (stage === 'drop') {
    const since = t - S.wild.throw.drop
    const y = since < 0 ? top + t : since >= 1 && since < 3 ? rest - 1 : rest
    return { over: [], under: [at(Math.min(rest, y), BALL)] }
  }
  if (stage === 'wobble') {
    const k = Math.floor((t % THROW_TICKS.shake) / 3)
    return { over: [], under: [at(rest, LEANS[[0, 1, 2, 1][k]])] }
  }
  if (stage === 'caught') {
    const twinkle = t < 12 ? SPARKLES.filter((_, i) => (i + Math.floor(t / 2)) % 2 === 0) : []
    const sparks = twinkle.map(([dx, dy]) => stamp(mid.x - BALL_HALF + dx, rest + dy, ['.s.', 'sws', '.s.'], SPARKLE))
    return { over: sparks, under: [at(rest, BALL)] }
  }
  if (stage === 'breakout') {
    if (t < THROW_TICKS.open) {
      const art = OPEN[Math.min(t, OPEN.length - 1)]
      return { over: [at(rest - (art.length - BALL.length), art, light)], under: [] }
    }
    const flash = FLASH[Math.min(FLASH.length - 1, Math.floor((t - THROW_TICKS.open) / 2))]
    return { over: [at(rest - (flash.length - BALL.length), flash, light)], under: [] }
  }
  return { over: [], under: [] }
}

// A party mon as drawn this tick, its feet on the ground of a band rows tall: its pixels,
// its frame's pupils, its head and body, and where its bubble leads. Inside the flash its
// body stays out of sight, so the flash reads as it coming and going. frameFor can swap
// the frame drawn for another of the same view, lowered drop pixel rows, as the buddy's
// blink and sleep do.
function mateDrawn(m, rows, { frameFor = (frame) => frame, drop = 0 } = {}) {
  const sprite = SPRITES[m.mon]
  const walking = crewWalking(m, S.tick, FLINCH_TICKS)
  const view = walking ? 'walk' : 'idle'
  const frame = frameFor(frameAt(sprite.variants[m.variant][view], S.tick * TICK_MS), view)
  const colors = shownColors(m.mon, m.variant)
  const flip = walking && m.facing === 'left'
  const red = crewRed(m, S.tick)
  const hidden = crewHidden(m, S.tick)
  const since = m.flinchAt === null ? Infinity : S.tick - m.flinchAt
  const shaking = since < SHAKE_TICKS ? (Math.floor(since / 2) % 2 === 0 ? -1 : 1) : 0
  const left = m.x + shaking
  const top = rows * 2 - sprite.height + (walking ? WALK_DROP[m.mon][m.variant] : drop) - (crewHopping(m, S.tick) ? 2 : 0)
  const local = (px, py) => {
    if (py < 0 || px < 0 || px >= sprite.width) return null
    const row = frame[py]
    if (!row) return null
    return colors[row[flip ? sprite.width - 1 - px : px]] ?? null
  }
  const pixel = (cx, py) => {
    if (hidden) return null
    const c = local(cx - left, py - top)
    return c === null || red === 0 ? c : mixed(c, RECALL_RED, red * 0.8)
  }
  const box = boxOf(frame, colors)
  const [boxLeft, boxRight] = flip ? [sprite.width - 1 - box.right, sprite.width - 1 - box.left] : [box.left, box.right]
  const body = { left: left + boxLeft, right: left + boxRight, top: top + box.top, bottom: top + box.bottom }
  const head = headColumns(local, sprite.width, left)
  const pupils = red === 0 && !hidden ? pupilsAt(m.mon, m.variant, view, frame, { left, top, mirrored: flip, colors }) : []
  return { m, pixel, pupils, head, body, side: walking ? m.facing : 'left', since, icon: crewIcon(m) }
}

// Where a pixel falls in a sprite's fading away, 0 to 1, scattered over the sprite
export const fadeOrder = (px, py) => (((px * 73856093) ^ (py * 19349663)) >>> 0) % 997 / 997

// A friend's partner on its visit, drawn as a party mon is, hopping now and then with a heart
// in its bubble, away from the mon on show, while it stays, or null with none or once it's gone.
// A buddy over draws what it came for instead, as buddyVisit gives it.
const VISIT_HEART = BUBBLE_ICONS.happiness
function visitorDrawn(rows) {
  const v = S.visitor
  const sprite = v && SPRITES[v.mon]
  if (!sprite) return null
  const at = visitorAt(S.tick - v.start, sprite.width, v.stop, v.stay, v.teleport)
  if (!at) return null
  const stayed = S.tick - v.start - arriveTicks(v, sprite.width)
  const visit = !at.staying ? null : v.team ? teamVisit(v, rows, stayed) : !v.buddy ? null : v.second ? trioVisit(v, rows, stayed) : buddyVisit(v, rows, stayed)
  if (visit?.hidden) return { pixel: () => null, bubble: visit.stamps }
  const hop = !at.staying ? 0 : v.buddy || v.team ? (visit?.hop ? 2 : 0) : Math.floor((S.tick - v.start) / 6) % 4 === 0 ? 2 : 0
  // Ditto over, turned into your mon, is drawn as it
  const shape = visit?.asMon ?? v.mon
  const one = walkerDrawn(shape, visit?.asMon ? S.variant : v.variant, at, visit, hop, rows)
  // A friend's partner hearts the mon; a team mon over is hearted by it instead
  const hearted = at.staying && !v.team && (!v.buddy || v.kind === 'comfort')
  const heart = hearted ? bubbleStamps(VISIT_HEART, one.head, 'left') : []
  const bubble = [...heart, ...(visit?.stamps ?? []), ...berryCarriedIn(v, rows, one.x)]
  // The second of two buddies over, walking in behind the first, behind it where they cross
  const secondly = v.second && secondAt(v, S.tick - v.start)
  const second = secondly ? walkerDrawn(v.second.mon, v.second.variant, secondly, visit?.second, visit?.second?.hop ? 2 : 0, rows) : null
  // The one looking on in a round of tag stands behind the two running, the lead too
  const [front, back] = visit?.bystander === 'buddy' && second ? [second, one] : [one, second]
  const pixel = second ? (cx, py) => front.pixel(cx, py) ?? back.pixel(cx, py) : one.pixel
  return { chars: visit?.chars ?? [], pixel, bubble, heart, under: visit?.under ?? [], overLead: visit?.bystander === 'lead' }
}

// One mon over as drawn, at where its walk has it, moved, turned, hopping hop pixels, lifted, and
// faded as its visit has it, walking while it walks in or out or runs: its left column, its head's
// columns, and a color per strip pixel or null
function walkerDrawn(mon, variant, at, visit, hop, rows) {
  const sprite = SPRITES[mon]
  const walking = (!at.staying && !at.still) || Boolean(visit?.running)
  const view = walking ? 'walk' : 'idle'
  const frame = frameAt(sprite.variants[variant][view], S.tick * TICK_MS)
  const colors = shownColors(mon, variant)
  const flip = (visit?.facing ?? at.facing) === 'left'
  const x = at.x + (visit?.dx ?? 0)
  const top = rows * 2 - sprite.height + (walking ? WALK_DROP[mon][variant] : 0) - hop - (visit?.rise ?? 0)
  const local = (px, py) => {
    if (py < 0 || px < 0 || px >= sprite.width) return null
    const row = frame[py]
    return row ? (colors[row[flip ? sprite.width - 1 - px : px]] ?? null) : null
  }
  const fade = visit?.fade ?? 0
  const shown = fade > 0 ? (px, py) => (fadeOrder(px, py) < fade ? null : local(px, py)) : local
  const drawn = (cx, py) => shown(cx - x, py - top)
  return { x, head: headColumns(local, sprite.width, x), pixel: at.ring ? ringed(drawn, frame, colors, { x, top, flip, width: sprite.width }, at.ring) : drawn }
}

// A body's pixels in its teleport's ring, as teleport.js draws it, the body's box taken from
// its frame, mirrored as it's drawn, at x and top on the strip
function ringed(pixel, frame, colors, { x, top, flip, width }, { done, coming }) {
  const box = boxOf(frame, colors)
  const [left, right] = flip ? [width - 1 - box.right, width - 1 - box.left] : [box.left, box.right]
  const body = { left: x + left, right: x + right, top: top + box.top, bottom: top + box.bottom }
  return teleported(pixel, body, ringRow(body, done, coming))
}

// The lead's berry a buddy over carries in, held up over its head as it walks in and stands
// there, till it puts it down in front of the lead
function berryCarriedIn(v, rows, x) {
  if (!v.buddy || v.kind !== 'feed' || !S.food?.carried) return []
  const held = visitBerryAt(v, rows, x)
  return [stamp(held.x, held.top, S.food.berry.rows ?? BERRY, S.food.berry.colors)]
}

// What a buddy over to the mon's strip draws stayed ticks into its stay, as buddy.js steps it:
// the ball kicked along the ground, or headed over them standing close; a ball floating
// between them for a Psychic; drops splashed for a Water; a spark at each high five for an
// Electric; a Ghost hiding and popping up nearer, the mon starting; the games two types make
// together, steam, a storm, a flower, smoke rings over a campfire, a mind game, a kite, an ice
// slide, a tower of stones, a butterfly over a flower, and a play fight; a
// spar's lunges and hits; hops and stars as they celebrate or greet; and the gift it brought,
// rising between them. As { stamps, hop, dx, hidden }, with under for what lies behind them.
const FLOAT_BALL_COLORS = { w: 0xe8c8ff, b: 0x9050d0 }
const DROPS = ['d.', '.d']
const DROP_COLORS = { d: 0x4aa8ff }
const STAR = ['.s.', 'sws', '.s.']
// Steam puffing up between a Fire and a Water, and a flower a Grass and a Water grow, stage by
// stage over the stay
// An anniversary's cake of two tiers, its candle lit, and the words over it, in the gold of
// its flame
export const CAKE = ['....f....', '....w....', '..ccccc..', '..ppppp..', '..cyccy..', 'ccccccccc', 'ppppppppp', 'cycccccyc', 'ccccccccc']
export const CAKE_COLORS = { f: 0xffb300, w: 0xf5f5f5, c: 0xfff3e0, p: 0xf06292, y: 0xffd54f }
const CAKE_WORDS = 0xffd54f
const PUFF = ['.p.', 'ppp']
// A music note rising as they dance, and how high a floating ball is lobbed between heads
const NOTE = ['.nn', '.n.', 'nn.']
const NOTE_COLORS = { n: 0xffd54f }
const FLOAT_LOB = 6
const PUFF_COLORS = { p: 0xe8ecf4 }
const BLOOM = [['g'], ['.g.', 'g.g', '.g.'], ['.r.', 'rwr', '.g.', 'ggg'], ['r.r', '.w.', 'r.r', '.g.', 'ggg']]
const BLOOM_COLORS = { g: 0x3c9a3c, r: 0xf06292, w: 0xfff59d }
// A campfire a Fire and a Grass light, flickering, and the rings of its smoke they blow
const CAMPFIRE = [['..o..', '.oyo.', 'oyyyo', 'bBbBb'], ['.o...', '.oo.o', 'oyyyo', 'bBbBb']]
const CAMPFIRE_COLORS = { o: 0xff7a1a, y: 0xffd84a, b: 0x8a5a2b, B: 0x5e3a1a }
const SMOKE_RING = ['.ss.', 's..s', '.ss.']
const SMOKE_COLORS = { s: 0xb4b4bc }
// The spoon a Ghost and a Psychic float to each other with a ball, its round bowl up, h its
// shine, and the faint glow round each
const SPOON = ['.ss.', 'shss', 'ssss', '.ss.', '.s..', 's...']
const SPOON_COLORS = { s: 0xc8c8dc, h: 0xf4f4ff }
const GLOW = ['.g.g.', 'g...g', '.....', 'g...g', '.g.g.']
const GLOW_COLORS = { g: 0x7a5aa8 }
// The kite an Electric and a Flying fly, its tail flapping, and its line
const KITE = [
  ['..r..', '.rkr.', 'rkwkr', '.rkr.', '..r..', '...t.', '..t..', '...t.'],
  ['..r..', '.rkr.', 'rkwkr', '.rkr.', '..r..', '..t..', '...t.', '..t..'],
]
const KITE_COLORS = { r: 0xffd84a, k: 0xe84848, w: 0xfff3c0, t: 0x7ec8ff }
// How far over their heads the kite flies, its line running up to it
const KITE_LINE = 8
// An ice slide an Ice and a Water freeze along the ground between them, a glint running along it
const ICE_COLORS = { i: 0xbfe8ff, w: 0xffffff }
// A tower of stones a Rock and a Ground stack between them, the Rock's grey and the Ground's
// brown in turn, S the darker shade under each
const STONE = ['.sss.', 'sssss', '.SSS.']
const STONE_COLORS = [
  { s: 0x8a8a90, S: 0x5e5e66 },
  { s: 0xb8865a, S: 0x7a5634 },
]
// A butterfly a Bug and a Grass watch circle the flower they grow, its wings open and shut, b
// its body
const BUTTERFLY = [['yy.yy', 'yybyy', '.y.y.'], ['.y.y.', '.yby.', '..b..']]
const BUTTERFLY_COLORS = { y: 0xffb74d, b: 0x3a3a44 }
// The dust cloud a play fight raises where the two meet, wide twice as it's tall, its edge
// ragged, each size kept once drawn
const clouds = new Map()
function cloudArt(tall) {
  if (clouds.has(tall)) return clouds.get(tall)
  const wide = 2 * tall
  const art = Array.from({ length: tall }, (_, y) =>
    Array.from({ length: wide }, (_, x) => {
      const r = ((x + 0.5 - wide / 2) / (wide / 2)) ** 2 + ((y + 0.5 - tall / 2) / (tall / 2)) ** 2
      return r <= 1 && !(r > 0.6 && (x + 2 * y) % 3 === 0) ? 'p' : '.'
    }).join(''),
  )
  clouds.set(tall, art)
  return art
}
// The ball passed round a triangle, its top half red, so it shows apart from the sparkle a header
// gives it
const RED_TOP_BALL = ['.r.', 'rbr', '.w.']
const RED_TOP_BALL_COLORS = { r: 0xe03838, w: 0xf4f4f4, b: 0x303030 }
const BUTTERFLY_LANDS = 8
const LINE_COLORS = { l: 0xb8b8b8 }
// A line of pixels dx across and dy down from its first pixel, as art from its top-left corner,
// each kept once drawn
const lines = new Map()
function lineArt(dx, dy) {
  const key = dx + ',' + dy
  if (lines.has(key)) return lines.get(key)
  const steps = Math.max(Math.abs(dx), Math.abs(dy), 1)
  const rows = Array.from({ length: Math.abs(dy) + 1 }, () => Array(Math.abs(dx) + 1).fill('.'))
  for (let k = 0; k <= steps; k++) rows[Math.round((dy * k) / steps) - Math.min(0, dy)][Math.round((dx * k) / steps) - Math.min(0, dx)] = 'l'
  const art = rows.map((row) => row.join(''))
  lines.set(key, art)
  return art
}
// What flies over heads whose top is at heads goes there with the rows for it, and in a strip with
// few rows over them, over their faces: the top row of something tall over them
const overHeads = (heads, tall) => (heads >= tall + 2 ? heads - tall - 1 : heads + 2)
// A team mon over to say hi, stayed ticks into its stay, as teamgags.js names its gag: what it
// draws around it, how it moves, and how it looks. Gengar's line fades, hides, and pops up at
// your mon's side; Voltorb's line sits still as a Poké Ball till it sparks; Magikarp splashes
// high for nothing; Ditto turns into your mon and back; Abra's line blinks from spot to spot;
// Psyduck's line wobbles, sweating; Snorlax yawns; Machop's line flexes in a sparkle; and
// Jigglypuff's line sings notes till your mon nods off; Slowpoke dips its tail and waits;
// Mr. Mime feels its way along a wall that isn't there, as tall as it is; Meowth drops a coin at
// your mon's feet; Onix rears its head, the rest of it left on the ground; two of Exeggcute's
// heads roll out of the bunch and back; Porygon's pixels tear and snap back; Farfetch'd swings
// its leek; and Clefairy dances in a ring of stars. The notes and the drops' colors are the ones
// drawn above. A gag that steps toward your mon keeps a column clear of it, as toLead has it.
// The mon it plays to is target, your mon on show unless the Ranch names a neighbor of its own.
const DROP = ['.d.', 'ddd', '.d.']
const YAWN_ART = ['.....', '.y...', 'y.y.y', '...y.']
const ZZ = ['zzz.', '..z.', '.z..', 'zzz.']
const ZZ_COLORS = { z: 0xa0a0d0 }
const SWEAT_DROP = ['.d.', 'ddd', 'ddd']
const COIN = ['.cc.', 'cCCc', 'cCCc', '.cc.']
const COIN_COLORS = { c: 0xc8960a, C: 0xf0c850 }
const WALL_COLORS = { w: 0xbfd8ff }
// The wall Mr. Mime feels along, as tall as the mon before it
const wallOf = (height) => Array.from({ length: Math.max(3, height) }, () => 'w')
// A head of Exeggcute's bunch, rolled out of it
const HEAD = ['.hh.', 'hHHh', 'hHHh', '.hh.']
const HEAD_COLORS = { h: 0xc8a050, H: 0xf0d8a0 }
const LEEK = ['...g', '..g.', '.g..', 'LL..', 'L...']
const LEEK_COLORS = { g: 0x5aa83a, L: 0xeaf0d0 }
const TORN = ['pppp', '....', 'pppp']
const TORN_COLORS = { p: 0x7ad0f0 }
export function teamVisit(v, rows, stayed, target = { mon: S.mon, variant: S.variant, x: S.x }) {
  const own = idleBox(v.mon, v.variant)
  const lead = idleBox(target.mon, target.variant)
  const ground = rows * 2
  const top = Math.max(0, ground - SPRITES[v.mon].height + own.top)
  const leadTop = Math.max(0, ground - SPRITES[target.mon].height + lead.top)
  const left = v.stop + own.left
  const right = v.stop + own.right
  const at = (art, x, y, colors) => stamp(x, Math.max(0, y), art, colors)
  // How far right it may step, its right side a column short of your mon's left
  const toLead = Math.max(0, target.x + lead.left - 2 - right)
  switch (v.gag) {
    case 'prank':
      if (stayed < 60) return { stamps: [], hop: stayed % 24 < 4 }
      if (stayed < 100) return { stamps: [], fade: (stayed - 60) / 40 }
      if (stayed < 140) return { hidden: true, stamps: [] }
      return { stamps: stayed < 170 ? [at(SWEAT_DROP, target.x + lead.right + 1, leadTop, { d: 0x9ad0ff })] : [], dx: toLead, fade: Math.max(0, 1 - (stayed - 140) / 10) }
    case 'ball':
      if (stayed < 120) return { stamps: [] }
      return { stamps: stayed % 8 < 4 ? [at(STAR, left - 2, top - 2, SPARKLE), at(STAR, right, top - 2, SPARKLE)] : [], hop: stayed < 130 }
    case 'splash': {
      const up = stayed % 16 < 8
      return { stamps: up ? [at(DROP, left - 3, ground - 4, DROP_COLORS), at(DROP, right + 1, ground - 4, DROP_COLORS)] : [], rise: up ? 3 : 0 }
    }
    case 'copy':
      if (stayed < 60) return { stamps: [], hop: stayed % 24 < 4 }
      if (stayed < 80) return { stamps: [], fade: 0.5 }
      return { stamps: [], asMon: stayed < TEAM_STAY - 40 ? target.mon : null }
    case 'teleport': {
      const spot = Math.floor(stayed / 50)
      if (stayed % 50 < 6) return { hidden: true, stamps: [] }
      return { stamps: [], dx: [0, Math.min(6, toLead), 0, Math.min(10, toLead), 0][spot % 5] }
    }
    case 'headache':
      return { stamps: stayed % 20 < 10 ? [at(SWEAT_DROP, right + 1, top, { d: 0x9ad0ff })] : [], dx: stayed % 16 < 8 ? 0 : Math.min(1, toLead) }
    case 'yawn':
      return { stamps: (stayed >= 60 && stayed < 100) || (stayed >= 160 && stayed < 200) ? [at(YAWN_ART, right - 2, top - 5, { y: 0xc8c8d8 })] : [] }
    case 'flex':
      return { stamps: stayed % 12 < 6 ? [at(STAR, stayed % 24 < 12 ? left - 3 : right + 1, top, SPARKLE)] : [], hop: stayed % 12 < 3 }
    case 'sing': {
      const notes = [0, 1, 2].map((i) => at(NOTE, left + 2 + i * 4, top - 5 - ((stayed + i * 7) % 20) / 4, NOTE_COLORS))
      const asleep = stayed >= 80 && stayed < TEAM_STAY - 20 ? [at(ZZ, target.x + lead.right + 1, leadTop - 3 - (stayed % 30) / 10, ZZ_COLORS)] : []
      return { stamps: [...notes, ...asleep] }
    }
    case 'fish': {
      // Its tail dipped in a puddle of its own, a drop rising now and then, and nothing biting
      const splash = stayed % 40 < 4 ? [at(DROP, left - 3, ground - 5, DROP_COLORS)] : []
      return { stamps: [at(DROP, left - 4, ground - 2, DROP_COLORS), at(DROP, left - 2, ground - 2, DROP_COLORS), ...splash], facing: 'left' }
    }
    case 'wall': {
      // Feeling its way along a wall that isn't there, a hand's width further each time
      const along = Math.min(toLead, Math.floor(stayed / 30) % 3)
      return { stamps: [at(wallOf(SPRITES[v.mon].height), right + 2 + along, top, WALL_COLORS)], dx: along }
    }
    case 'coin': {
      // A coin found, held up, then dropped at your mon's feet
      if (stayed < 60) return { stamps: [], hop: stayed % 20 < 3 }
      if (stayed < 150) return { stamps: [at(COIN, right + 1, top - 3, COIN_COLORS)], hop: stayed % 30 < 4 }
      return { stamps: [at(COIN, Math.max(0, target.x + lead.left - 4), ground - 4, COIN_COLORS)] }
    }
    case 'long': {
      // Too long for the strip: it rears its head, the rest of it left on the ground, so its
      // own pixels stand in for the body it rises from
      const up = stayed % 60 < 30 ? Math.floor((stayed % 60) / 6) : Math.floor((60 - (stayed % 60)) / 6)
      const body = Array.from({ length: up + 1 }, () => 'o')
      return { stamps: up > 0 ? [at(body, v.stop + Math.floor((own.left + own.right) / 2), ground - up - 1, { o: 0x8a8a9a })] : [], rise: up }
    }
    case 'heads': {
      // Two of its heads roll out of the bunch, hang there, and roll back
      const out = Math.max(0, Math.min(5, Math.floor((stayed - 60) / 6), Math.floor((180 - stayed) / 6)))
      return { stamps: out > 0 ? [at(HEAD, left - 1 - out, ground - 4, HEAD_COLORS), at(HEAD, right - 2 + out, ground - 4, HEAD_COLORS)] : [], hop: stayed % 16 < 3 }
    }
    case 'glitch': {
      // Its pixels tear and snap back, the tear moving down it
      const torn = stayed % 50 < 6
      return { stamps: torn ? [at(TORN, left, top + ((stayed * 3) % Math.max(1, SPRITES[v.mon].height - 4)), TORN_COLORS)] : [], dx: torn ? Math.min(1, toLead) : 0 }
    }
    case 'leek':
      // Its leek swung up and down, a cut of air after it
      return { stamps: [at(LEEK, right + 1, top - 2 + (stayed % 20 < 10 ? 0 : 2), LEEK_COLORS)], hop: stayed % 20 === 0 }
    case 'dance': {
      // A ring of stars turning about it, as it dances in place
      const spots = [[left - 3, top], [right + 1, top], [left - 3, top + 6], [right + 1, top + 6]]
      const lit = spots[Math.floor(stayed / 5) % spots.length]
      return { stamps: [at(STAR, lit[0], lit[1], SPARKLE)], hop: stayed % 10 < 5, facing: stayed % 20 < 10 ? 'left' : 'right' }
    }
    default:
      return { stamps: [], hop: stayed % 30 < 4 }
  }
}

function buddyVisit(v, rows, stayed) {
  const own = idleBox(v.mon, v.variant)
  if (v.kind === 'race') {
    const { buddy } = raceAt(v.race, stayed)
    return { stamps: [], dx: Math.min(buddy.dx, S.columns - 1 - own.right - v.stop), facing: buddy.facing, running: buddy.running, hop: buddy.hop }
  }
  const lead = idleBox(S.mon, S.variant)
  const ground = rows * 2
  const heads = Math.min(ground - SPRITES[v.mon].height + own.top, ground - SPRITES[S.mon].height + lead.top)
  const from = v.stop + own.right + 1
  const to = S.x + lead.left - PLAY_BALL[0].length
  const middle = (box, x) => x + Math.floor((box.left + box.right) / 2) - 1
  const between = Math.round((from + to) / 2)
  const turn = to > from ? kickAt(stayed, from, to, v.stay) : kickAt(stayed, middle(own, v.stop), middle(lead, S.x), v.stay)
  if (!turn) return null
  const since = stayed - turn.kickedAt
  const hop = turn.kicker === 'buddy' && since < 4
  const over = (tall) => overHeads(heads, tall)
  // Along the ground with room, over their heads standing close
  const y = to > from ? ground - PLAY_BALL.length - turn.rise : Math.max(0, over(PLAY_BALL.length + 4) + 4 - 2 * turn.rise)
  const star = (x, top) => stamp(x, Math.max(0, top), STAR, SPARKLE)
  if (v.kind === 'cheer') return { stamps: stayed % 12 < 6 && !S.evolving ? [star(v.stop + own.left + 2, over(STAR.length))] : [], hop: !S.evolving && stayed % 12 < 4 }
  if (v.kind === 'greet') return { stamps: [], hop: stayed < 6 || (stayed >= 18 && stayed < 24) }
  if (v.kind === 'comfort') return { stamps: [] }
  if (v.kind === 'feed') return { stamps: [], hop: stayed === 0 }
  if (v.kind === 'cake') {
    // A cake with its candle lit, held up between them, and which anniversary it is over it
    const rise = Math.min(6, Math.floor(stayed / 3))
    const top = Math.max(2, ground - CAKE.length - 2 - rise)
    const words = t('{nth} anniversary', { nth: ordinal(S.cakeYears), n: S.cakeYears })
    const row = Math.max(0, Math.floor(top / 2) - 2)
    const chars = [...words].flatMap((ch, i) => [between - Math.floor(words.length / 2) + i, row, ch.codePointAt(0), CAKE_WORDS])
    return { stamps: [stamp(between - Math.floor(CAKE[0].length / 2), top, CAKE, CAKE_COLORS)], hop: stayed < 6 || (stayed >= 30 && stayed < 36), chars }
  }
  if (v.kind === 'gift') {
    // Rising from between their bodies
    const icon = digIcon(v.item)
    const rise = Math.min(8, Math.floor(stayed / 3))
    return { stamps: stayed < 60 ? [stamp(between - 1, Math.max(0, Math.round(ground * 0.55) - icon.rows.length - rise), icon.rows, icon.colors)] : [], hop: stayed < 6 }
  }
  if (v.kind === 'spar') {
    // Its turn, it lunges at the mon, and each turn's first ticks a hit sparks between them
    return { stamps: since < 4 ? [star(between, heads + 4)] : [], dx: turn.kicker === 'buddy' && since < 6 ? 2 : 0 }
  }
  if (v.game === 'float') {
    // Lobbed from head to head, bouncing off each with a sparkle, and the one lifted sparkling
    const ball = stamp(turn.x, Math.max(0, heads - PLAY_BALL.length - Math.round(FLOAT_LOB * Math.sin(Math.PI * turn.t))), PLAY_BALL, FLOAT_BALL_COLORS)
    const bounce = since < 3 ? [star(turn.x, Math.max(0, heads - PLAY_BALL.length - 1))] : []
    const lifted = liftAt(stayed)
    const glow = v.lift && lifted > 0 && stayed % 6 < 3 ? [star(v.lift === 'buddy' ? v.stop + own.left - 2 : S.x + lead.right + 1, Math.max(0, heads - 2))] : []
    return { stamps: [ball, ...bounce, ...glow], rise: v.lift === 'buddy' ? lifted : 0 }
  }
  if (v.game === 'dance') {
    // Turning about in turn, hopping, notes rising between them
    const steps = danceAt(stayed)
    const note = stamp(between - 1 + (Math.floor(stayed / 8) % 2 === 0 ? -2 : 2), Math.max(0, over(NOTE.length) - Math.floor((stayed % 16) / 4)), NOTE, NOTE_COLORS)
    return { stamps: [note], facing: steps.buddy, hop: steps.buddyHop }
  }
  if (v.game === 'ride') {
    // On the lead's back, or floating over it, facing its way, hopping on and off
    const { riding, lead: carrier } = rideAt(v, stayed)
    if (!riding) return { stamps: [], hop: stayed < 6 || stayed > v.stay - 6 }
    const middleOf = (box) => Math.floor((box.left + box.right) / 2)
    return { stamps: [], dx: Math.min(S.x + middleOf(lead) - middleOf(own), S.columns - 1 - own.right) - v.stop, rise: rideRise(v.mon, own, lead, stayed), facing: carrier.facing }
  }
  if (v.game === 'splash') return { stamps: [stamp(turn.x, y, DROPS, DROP_COLORS), stamp(turn.x + (turn.kicker === 'buddy' ? -2 : 2), y + 1, DROPS, DROP_COLORS)], hop }
  if (v.game === 'spark') return { stamps: since < 6 && turn.kicker === 'buddy' ? [star(between, heads + 2)] : [], hop }
  if (v.game === 'steam') return { stamps: since < 12 ? [stamp(between - 1, Math.max(0, over(PUFF.length) - Math.floor(since / 3)), PUFF, PUFF_COLORS)] : [], hop }
  if (v.game === 'storm') {
    const drops = [stamp(turn.x, y, DROPS, DROP_COLORS), stamp(turn.x + 2, y + 1, DROPS, DROP_COLORS)]
    return { stamps: [...drops, ...(since < 6 ? [star(between, heads + 2)] : [])], hop }
  }
  if (v.game === 'bloom') {
    const stage = BLOOM[Math.min(BLOOM.length - 1, Math.floor((stayed * BLOOM.length) / v.stay))]
    return { stamps: [stamp(between - 1, ground - stage.length, stage, BLOOM_COLORS), ...(turn.kicker === 'buddy' && since < 6 ? [stamp(between, ground - stage.length - 3, DROPS, DROP_COLORS)] : [])], hop }
  }
  if (v.game === 'smoke') {
    // A campfire between them, and at each turn a ring of its smoke drifting up toward the one
    // not blowing it
    const fire = CAMPFIRE[Math.floor(stayed / 3) % 2]
    const toward = turn.kicker === 'buddy' ? 1 : -1
    const ring = stamp(between - 2 + toward * Math.floor(since / 2), Math.max(0, ground - fire.length - SMOKE_RING.length - Math.floor(since / 2)), SMOKE_RING, SMOKE_COLORS)
    return { stamps: [stamp(between - 2, ground - fire.length, fire, CAMPFIRE_COLORS), ring], hop }
  }
  if (v.game === 'mind') {
    // A ball and a spoon float over their heads and swap places at each turn, the ball arcing
    // over the spoon, each in a faint glow now and then
    const swap = kickAt(stayed, middle(own, v.stop), middle(lead, S.x), v.stay)
    const base = over(SPOON.length + 4) + 4
    const things = [
      stamp(swap.x, Math.max(0, base - swap.rise), PLAY_BALL, FLOAT_BALL_COLORS),
      stamp(middle(own, v.stop) + middle(lead, S.x) - swap.x, Math.max(0, base + Math.floor(swap.rise / 2)), SPOON, SPOON_COLORS),
    ]
    const glows = Math.floor(stayed / 4) % 2 === 0 ? things.map((s) => stamp(s.x - 1, s.y - 1, GLOW, GLOW_COLORS)) : []
    return { stamps: [...things, ...glows], hop }
  }
  if (v.game === 'kite') {
    // Flown on a line from the buddy's front, tugged up at each turn, a spark running up the line
    const tug = since < 4 ? 2 : since < 8 ? 1 : 0
    const art = KITE[Math.floor(stayed / 3) % 2]
    const kite = { x: between - 2 + Math.round(2 * Math.sin(stayed / 7)), y: Math.max(0, over(art.length + KITE_LINE) - tug) }
    const hand = { x: v.stop + own.right + 1, y: ground - SPRITES[v.mon].height + Math.round((own.top + own.bottom) / 2) }
    const knot = { x: kite.x + 2, y: kite.y + 4 }
    const spark = { x: Math.round(hand.x + (knot.x - hand.x) * turn.t), y: Math.round(hand.y + (knot.y - hand.y) * turn.t) }
    const line = stamp(Math.min(hand.x, knot.x), Math.min(hand.y, knot.y), lineArt(knot.x - hand.x, knot.y - hand.y), LINE_COLORS)
    return { stamps: [stamp(kite.x, kite.y, art, KITE_COLORS), star(spark.x - 1, spark.y - 1), line], hop }
  }
  if (v.game === 'slide') {
    // Ice frozen along the whole strip's ground, under their feet, a glint running along it; the
    // two slide on it in turn as buddy.js glides them, a sparkle at the slider's feet as it sets off
    const ice = stamp(0, ground - 1, ['i'.repeat(S.columns)], ICE_COLORS)
    const glint = stamp(stayed % S.columns, ground - 1, ['w'], ICE_COLORS)
    const slid = slideAt(v.slide, stayed)
    const feet = slid.slider === 'buddy' ? middle(own, v.stop + slid.buddy.dx) : middle(lead, S.x)
    const spark = slid.slider && slid.since < 6 ? [star(feet, ground - 4)] : []
    return { stamps: spark, under: [glint, ice], dx: slid.buddy.dx, facing: slid.buddy.facing, running: slid.buddy.walking }
  }
  if (v.game === 'tower') {
    // A stone stacked between them at each turn, each a little off the one under it, in front of
    // them, as many as the band has the rows for; toppled, it tips to its side and the stones lie
    // along the ground that way, a stone's width and a column apart, the row kept in the strip
    const tower = towerAt(v.tower, stayed)
    const stones = Math.min(tower.stones, Math.floor(ground / STONE.length))
    const wide = STONE[0].length
    const way = v.tower.side === 'left' ? -1 : 1
    const base = Math.max(0, Math.min(S.columns - wide - 1, between - 3))
    const row = (stones - 1) * (wide + 1)
    const first = Math.max(way < 0 ? row : 0, Math.min(S.columns - wide - (way > 0 ? row : 0), base))
    const along = (a, z) => Math.round(a + (z - a) * tower.tip)
    const fallen = Array.from({ length: stones }, (_, i) =>
      stamp(along(base + (i % 2), first + way * i * (wide + 1)), along(ground - STONE.length * (i + 1), ground - STONE.length), STONE, STONE_COLORS[i % 2]),
    )
    return { stamps: fallen, hop: tower.buddyHop }
  }
  if (v.game === 'flutter') {
    // A flower between them and a butterfly circling over it, landing on it at each turn
    const flower = BLOOM.at(-1)
    const top = ground - flower.length
    const landed = since < BUTTERFLY_LANDS
    const wings = BUTTERFLY[landed ? 0 : Math.floor(stayed / 2) % 2]
    const x = between - 1 + (landed ? 0 : Math.round(4 * Math.cos(stayed / 4)))
    const y = Math.max(0, top - (landed ? 2 : 6 - Math.round(2 * Math.sin(stayed / 4))))
    return { stamps: [stamp(between - 1, top, flower, BLOOM_COLORS), stamp(x, y, wings, BUTTERFLY_COLORS)], hop }
  }
  if (v.game === 'wrestle') {
    // On its turns the buddy tumbles into the mon till their bodies touch, a cloud of dust a third
    // of the shorter one's height over the two of them where they meet, stars popping round it, no
    // hits taken, and on the mon's turns both hop
    const tumbling = turn.kicker === 'buddy' && since < 10
    const meet = Math.max(0, S.x + lead.left - (v.stop + own.right + 1))
    const shorter = Math.min(own.bottom - own.top, lead.bottom - lead.top) + 1
    const tall = Math.max(3, Math.round(shorter / 3))
    const cloud = { x: S.x + lead.left - tall, y: Math.max(0, ground - Math.round(shorter / 2) - Math.floor(tall / 2)) }
    const pops = [[-2, -1], [2 * tall, 0], [tall - 1, -3], [-2, tall - 1], [2 * tall - 1, tall]]
    const [px, py] = pops[Math.floor(since / 2) % pops.length]
    const dust = tumbling && since >= 3 ? [star(cloud.x + px - 1, cloud.y + py - 1), stamp(cloud.x, cloud.y, cloudArt(tall), PUFF_COLORS)] : []
    return { stamps: dust, dx: tumbling ? Math.round(meet * Math.min(1, since / 3)) : 0, hop: turn.kicker === 'lead' && since < 4 }
  }
  if (v.game === 'hide') {
    // Fading away pixel by pixel, gone while the lead looks about, then popping up behind it,
    // half hidden by its body, on the round's side, facing it, as far as the strip lets it
    const { round, phase, age, fade } = hideAt(stayed)
    if (phase === 'gone' || phase === 'back') return { stamps: [], hidden: true }
    if (phase === 'seen') return { stamps: [], hop: false, fade }
    const right = v.hideSides[round % v.hideSides.length] === 'right'
    const spot = right ? Math.min(hideBehind(S.x, own, lead), S.columns - 1 - own.right) : Math.max(-own.left, hideBefore(S.x, own, lead))
    return { stamps: [], dx: spot - v.stop, facing: right ? 'left' : 'right', hop: age >= 4 && age < 10, fade }
  }
  if (v.ball) {
    // Kicked along the ground between the spots they stood at, a short one chased by its kicker
    const kick = ballAt(v.ball, stayed)
    const chased = kick.chaser?.who === 'buddy' ? { dx: kick.chaser.gone, facing: kick.chaser.facing, running: true } : {}
    return { stamps: [stamp(kick.x, ground - PLAY_BALL.length - kick.rise, PLAY_BALL, PLAY_BALL_COLORS)], hop: kick.kicker === 'buddy' && stayed - kick.kickedAt < 4, ...chased }
  }
  return { stamps: [stamp(turn.x, y, PLAY_BALL, PLAY_BALL_COLORS)], hop }
}

// What two buddies over draw stayed ticks into a game of three with the mon, as buddy.js steps
// it: tag, all three running, a star where the one "it" tags another; a ring dance, hopping in
// turn left to right and turning about, a note rising over the one hopping; or a ball passed
// round a triangle, kicked up from the far one to the near one, headed on by it with a sparkle to
// the mon, and lobbed by the mon back over the near one's head to the far one. As buddyVisit gives
// the near one's, with second for the far one's.
function trioVisit(v, rows, stayed) {
  const s = v.second
  const own = idleBox(v.mon, v.variant)
  const far = idleBox(s.mon, s.variant)
  const lead = idleBox(S.mon, S.variant)
  const ground = rows * 2
  const headTop = (name, box) => ground - SPRITES[name].height + box.top
  const heads = Math.min(headTop(v.mon, own), headTop(s.mon, far), headTop(S.mon, lead))
  const middle = (box, x) => x + Math.floor((box.left + box.right) / 2) - 1
  const star = (x, top) => stamp(x, Math.max(0, top), STAR, SPARKLE)
  // Each one's body and where it stands, moved by its run in tag
  const bodiesAt = (dx = {}) => ({
    second: { box: far, x: s.stop + (dx.second ?? 0), top: headTop(s.mon, far) },
    buddy: { box: own, x: v.stop + (dx.buddy ?? 0), top: headTop(v.mon, own) },
    lead: { box: lead, x: S.x, top: headTop(S.mon, lead) },
  })
  if (v.tag) {
    // A star on the one tagged, at its edge facing the one "it", high on its body
    const now = tagAt(v.tag, stayed)
    const bodies = bodiesAt({ second: now.second.dx, buddy: now.buddy.dx })
    const tagged = now.tagged && bodies[now.tagged.who]
    const by = now.tagged && bodies[now.tagged.by]
    const edge = tagged && (middle(by.box, by.x) < middle(tagged.box, tagged.x) ? tagged.x + tagged.box.left - 1 : tagged.x + tagged.box.right - 1)
    return { stamps: tagged ? [star(edge, tagged.top + 1)] : [], ...now.buddy, second: now.second, bystander: now.by }
  }
  if (v.game === 'circle') {
    // A note rising over whoever's turn it is to hop, or with no room over their heads, beside the
    // hopper's head, on the side the strip has room for
    const ring = circleAt(stayed)
    const hopper = bodiesAt()[ring.hopper]
    const rise = Math.floor(ring.beat / 2)
    const right = hopper.x + hopper.box.right + 1
    const beside = right + NOTE[0].length <= S.columns ? right : hopper.x + hopper.box.left - NOTE[0].length - 1
    const roomy = heads >= NOTE.length + 2
    const note = roomy ? stamp(middle(hopper.box, hopper.x), Math.max(0, overHeads(heads, NOTE.length) - rise), NOTE, NOTE_COLORS) : stamp(beside, Math.max(0, hopper.top + 2 - rise), NOTE, NOTE_COLORS)
    return { stamps: [note], ...ring.buddy, second: ring.second }
  }
  // The triangle's corners: the far one's feet, the top of the near one's head, and the mon's feet
  const { kicker, t, since } = passAt(stayed)
  const low = ground - PLAY_BALL.length
  const corners = [
    { x: s.stop + far.right + 1, y: low },
    { x: middle(own, v.stop), y: Math.max(0, headTop(v.mon, own) - PLAY_BALL.length) },
    { x: S.x + lead.left - PLAY_BALL[0].length, y: low },
  ]
  const k = ['second', 'buddy', 'lead'].indexOf(kicker)
  const [a, z] = [corners[k], corners[(k + 1) % 3]]
  // An arc a few pixels high, and the mon's lob high enough to clear the near one's head where it
  // passes over it
  const across = Math.max(0.2, Math.min(0.8, (corners[1].x - a.x) / (z.x - a.x || 1)))
  const clear = Math.ceil((a.y + (z.y - a.y) * across - corners[1].y + 2) / (4 * across * (1 - across)))
  const high = kicker === 'lead' ? Math.max(4, clear) : 4
  const ball = stamp(Math.round(a.x + (z.x - a.x) * t), Math.max(0, Math.round(a.y + (z.y - a.y) * t - 4 * high * t * (1 - t))), RED_TOP_BALL, RED_TOP_BALL_COLORS)
  const header = kicker === 'buddy' && since < 3 ? [star(corners[1].x, corners[1].y - 2)] : []
  return {
    stamps: [ball, ...header],
    hop: kicker === 'buddy' && since < 4,
    facing: kicker === 'second' ? 'left' : 'right',
    second: { hop: kicker === 'second' && since < 4, facing: 'right' },
  }
}

// The buddy blinks for BLINK_TICKS every BLINK_EVERY while it stands
const BLINK_EVERY = 90
const BLINK_TICKS = 3

// The buddy as its move poses and paints it this tick, as frameNow draws the lead's move:
// its pixels and afterimages, the move's own pixels over and under the row, and where
// its body and head stand
function buddyMoveDrawn(m, attack, rows, columns) {
  const age = S.tick - attack.start
  const pose = attackPose(attack, age)
  const sprite = SPRITES[m.mon]
  const colors = shownColors(m.mon, m.variant)
  const { frame, flip, drop } = posedFrame(m.mon, m.variant, { attack, age, pose, walking: false, facing: m.facing, asleep: pose.asleep })
  const baseTop = rows * 2 - sprite.height + drop
  const pixel = framePixel(sprite, frame, colors, flip)
  const effect = attackFrame(attack, age, attackGeometry(sprite, frame, colors, flip, m.x, baseTop, rows, pixel, { columns, attack }))
  const { box, top, left, overlay, underlay, body, ghost } = effectLayers(effect, { sprite, frame, colors, flip, baseX: m.x, baseTop, rows, width: columns })
  const [boxLeft, boxRight] = flip ? [sprite.width - 1 - box.right, sprite.width - 1 - box.left] : [box.left, box.right]
  return {
    effect,
    pixel: effect.hidden ? () => null : body,
    ghost,
    overlay,
    underlay,
    body: { left: left + boxLeft, right: left + boxRight, top: top + box.top, bottom: top + box.bottom },
    head: headColumns(pixel, sprite.width, left),
  }
}

// A mon alone in a row columns wide and rows tall, at its left end facing right: playing
// attack when one is given, its move's pixels over and under it and its afterimages, or
// standing in its idle frame. A color per pixel, or null, as the welcome shows a starter's move.
export function soloFrame(mon, attack, columns, rows) {
  const sprite = SPRITES[mon]
  const colors = COLORS[mon].default
  const age = attack ? S.tick - attack.start : 0
  const pose = attack ? attackPose(attack, age) : null
  const { frame, flip, drop } = posedFrame(mon, 'default', { attack, age, pose, walking: false, facing: 'right', asleep: pose?.asleep ?? false })
  const baseTop = rows * 2 - sprite.height + drop
  const effect = attack ? attackFrame(attack, age, attackGeometry(sprite, frame, colors, flip, 0, baseTop, rows, framePixel(sprite, frame, colors, flip), { columns, attack })) : NO_EFFECT
  const { overlay, underlay, body, ghost } = effectLayers(effect, { sprite, frame, colors, flip, baseX: 0, baseTop, rows, width: columns })
  return (cx, py) => {
    const i = cx >= 0 && cx < columns && py >= 0 && py < rows * 2 ? py * columns + cx : -1
    if (i < 0) return null
    if (overlay && overlay[i] >= 0) return overlay[i]
    const c = effect.hidden ? null : body(cx, py)
    if (c !== null) return c
    const g = effect.ghosts.length > 0 ? ghost(cx, py) : null
    if (g !== null) return g
    return underlay && underlay[i] >= 0 ? underlay[i] : null
  }
}

// The buddy standing or walking this tick: asleep with its eyes shut, lowered as the
// mon's sleeping frame is, or now and then blinking
function buddyDrawn(m, rows, asleep) {
  const closed = asleep || S.tick % BLINK_EVERY < BLINK_TICKS
  const shut = closed && sleepingFrame(m.mon, 'idle', m.variant)
  const drop = asleep ? gapOf(shut) - gapUnder(SPRITES[m.mon].variants[m.variant].idle) : 0
  const mate = mateDrawn(m, rows, { frameFor: (frame, view) => (closed && view === 'idle' ? shut : frame), drop })
  return { effect: NO_EFFECT, pixel: mate.pixel, ghost: () => null, overlay: null, underlay: null, body: mate.body, head: mate.head }
}

// Today's place behind a scene columns wide and pixels tall, the margin left of it given: its
// mood in front of its scenery, and the sky the farthest back, a night mood keeping the night
// sky all day; the moon in it, and the Apricorn tree of a place with one once they are yours, but
// out at sea, only in the lead's scene. The role says whose: 'lead', a buddy's 'row', or the desktop band's
// 'backdrop' left of the scene, which shows an island's open sea, so its beach isn't drawn twice.
export function placeStamps(columns, pixels, margin, role) {
  const lead = role === 'lead'
  const place = scenePlace()
  const mood = S.weatherOn && place?.mood ? moodStamps(place.mood, columns, pixels, S.tick) : []
  const sky = !S.weatherOn ? [] : skyStamps(columns, S.nowMs, S.tick, lead, placeSky(S.nowMs))
  // Riding Lapras, the open sea instead of the place's own scenery, and Danny's slope instead of his
  // island's beach while the geyser freezes and the sleds race
  const slope = onSled(place) || geyserShows(place)
  const kind = slope ? (role === 'backdrop' ? 'snowtop' : 'snow') : onLapras(place) || (role === 'backdrop' && place?.kind === 'beach') ? 'water' : place?.kind
  const ferry = lead && onLapras(place) ? laprasStamps(columns, pixels) : []
  const tree = lead && place && !onLapras(place) && kurtOpen() ? treeAt(place.name) : null
  const trial = lead && place?.trial && kind === 'beach' ? trialStamps(place.trial, columns, pixels) : []
  const race = !lead || !slope ? [] : onSled(place) ? raceStamps(columns, pixels) : geyserStamps(columns, pixels)
  return [...mood, ...trial, ...race, ...(lead ? partnerStamps(pixels) : []), ...ferry, ...(place ? [sceneryStamp({ kind, tree }, margin, columns, pixels)] : []), ...sky]
}

// What today's island has of its own, on its beach alone, cut away under the bubbles over it, its boxes
// covers, so what a bubble says stays plain
function islandUnder(pixels, covers) {
  const place = scenePlace()
  return onLapras(place) || inPast() ? [] : cutUnder(islandStamps(place, S.columns, pixels), covers)
}
// A stamp's box in the scene's pixels, one drawn over a shrunk scene as the pixels it covers there
const coverOf = (s, scale = 1, margin = 0) => ({ left: Math.floor(s.x / scale) - margin, right: Math.ceil((s.x + s.rows[0].length) / scale) - margin, top: Math.floor(s.y / scale), base: Math.ceil((s.y + s.rows.length) / scale) })

// A trial's props on its island till it's won, in the strip's columns:
// Cissy's buoys just off the shore, a splash for each one hit, and Water Gun's arc a moment after a
// shot; and Danny's peak on the sand with its path lit up its flank as far as you've climbed, and its
// flag
const TRIAL_INKS = {
  dark: { r: 0xd04040, w: 0xf0f0f0, b: 0x5a4030, s: 0xbfe6ff, m: 0x6a6258, n: 0xf2f2f2, d: 0xf0e070, e: 0x2e2a28, f: 0xe04848, p: 0xdddddd },
  light: { r: 0xd04040, w: 0x9a9a9a, b: 0x7a5a40, s: 0x4a8ad0, m: 0xa89c8c, n: 0xc8d0dc, d: 0xb08a30, e: 0x8a8078, f: 0xe04848, p: 0x707070 },
}
const trialInks = () => TRIAL_INKS[S.ink === INKS.light ? 'light' : 'dark']
const BUOY = ['.r.', 'rwr', '.r.', 'bbb']
const SPLASH = ['s.s.s', '.sss.', 's.s.s']
const WATER_GUN = ['....ssss....', '..ss....ss..', '.s........s.', 's..........s']
const FLAG = ['.f.', 'fff', '.p.', '.p.']
const SHOT_TICKS = 2000 / TICK_MS
const PEAK_LEFT = 14
const PATH_DOTS = 8
function trialStamps(key, columns, pixels) {
  if (crewWon(key)) return []
  if (key === 'cissy') return targetStamps(columns, pixels)
  if (key === 'danny') return peakStamps(columns, pixels)
  return []
}
function targetStamps(columns, pixels) {
  const { shots, hits } = S.orange.stages.cissy
  const from = Math.floor(columns * SHORE_AT) + 3
  const spots = Array.from({ length: FIRST_TRIES }, (_, k) => from + k * 6).filter((x) => x + 5 <= columns)
  const inks = trialInks()
  const props = spots.map((x, k) => stamp(x, pixels - 6 - (k % 2) * 3, k < hits ? SPLASH : BUOY, inks))
  const shot = S.trialShotAt !== null && S.tick - S.trialShotAt < SHOT_TICKS && shots > 0 && spots.length > 0
  return [...props, ...(shot ? [stamp(Math.max(0, spots[0] - WATER_GUN[0].length), pixels - 18, WATER_GUN, inks)] : [])]
}
// The peak as tall as the band allows, and narrow enough to end before where your mon rests
function peakStamps(columns, pixels) {
  const room = Math.min(columns, homeXOf(S.mon)) - PEAK_LEFT - 1
  const tall = Math.min(pixels - 6, 24, Math.floor(room / 3))
  if (tall < 8) return []
  const flank = (y) => Math.floor(tall * 1.5) - Math.floor(y * 1.5)
  const rows = Array.from({ length: tall }, (_, y) => '.'.repeat(flank(y)) + (y < 4 ? 'n' : 'm').repeat(Math.floor(y * 1.5) * 2 + 1) + '.'.repeat(flank(y)))
  const top = pixels - 2 - tall
  const climbed = S.orange.stages.danny.steps / DANNY_STEPS
  // Each dot a step higher up the left flank, just inside it
  const path = Array.from({ length: PATH_DOTS }, (_, k) => {
    const y = tall - 1 - Math.floor(((k + 1) * tall) / (PATH_DOTS + 1))
    return { x: PEAK_LEFT + flank(y) + 1, y: top + y, lit: (k + 1) / PATH_DOTS <= climbed }
  })
  const inks = trialInks()
  return [
    ...path.map(({ x, y, lit }) => stamp(x, y, [lit ? 'd' : 'e'], inks)),
    stamp(PEAK_LEFT + Math.floor(tall * 1.5) - 1, top - FLAG.length, FLAG, inks),
    stamp(PEAK_LEFT, top, rows, inks),
  ]
}
// Danny's slope: the geyser at the top, steaming as the beam of the mon that froze it, left of it or your
// mon on show itself, reaches it, then ice; and the race down, your mon on its sled and Danny on his, his
// behind yours or ahead by the stretches won, gliding from one to the other as a stretch is run, and a
// flag for each stretch, gold for one won, grey for one lost, and red for one still to run
const SLED_INKS = { i: 0xbfe6ff, b: 0x7fb8e0, d: 0x4a86b8, w: 0xf2f6fa, g: 0xf2c94c, x: 0x7a7a86, r: 0xe04848, p: 0x9a9aa4 }
const GEYSER = ['..iwi..', '.iwwwi.', 'iwwiwwi', '.iwwwi.', '..iwi..', '..iwi..', '..iwb..', '..iwi..', '..bwi..', '..iwi..', '..iwb..', '.iiwib.', '.iwwwi.', 'iiwwwib']
const STEAM = { ...SLED_INKS, i: 0x8ab8d8, b: 0x5a90c0, w: 0xdfe8f2 }
const BEAM_TICKS = 4000 / TICK_MS
const RUN_TICKS = 2000 / TICK_MS
const DANNY_SLED = 20
const flagRows = (ink) => [ink + ink + '.', ink.repeat(3), ink + ink + '.', 'p..', 'p..']
const sledRows = (width) => ['i'.repeat(width - 1) + 'b', 'b'.repeat(width - 1) + 'i', '.d' + '.'.repeat(width - 4) + 'd.', 'd'.repeat(width)]
const sledStamp = (x, bottom, width) => stamp(x, bottom - 4, sledRows(width), SLED_INKS)
function geyserStamps(columns, pixels) {
  const { at, mon } = S.geyser
  // In the middle, or on a narrow strip just left of your mon at home
  const x = Math.max(0, Math.min(Math.floor(columns / 2), homeX() - GEYSER[0].length - 1))
  const top = snowTop(x, columns, pixels) + 2 - GEYSER.length
  const beaming = S.tick - at < BEAM_TICKS
  const own = mon === S.mon
  const name = mon ?? 'lapras'
  const { width } = SPRITES[name]
  // On a narrow strip the helper stands partly past its left edge, never over the geyser
  const left = Math.min(x - width, Math.max(0, x - 24 - width))
  const from = own ? x + GEYSER[0].length : left + width - 4
  const length = own ? Math.max(0, S.x - from + 4) : x - from
  const beam = ['iiw', 'wwi'].map((dash) => dash.repeat(Math.ceil(length / 3)).slice(0, length))
  const helper = own ? [] : [stamp(left, pixels - 2 - SPRITES[name].height, SPRITES[name].variants.default.idle[0].rows, COLORS[name].default)]
  return [...helper, ...(beaming && length > 0 ? [stamp(from, top + 4, beam, SLED_INKS)] : []), stamp(x, top, GEYSER, beaming ? STEAM : SLED_INKS)]
}
// Danny's column with you so far ahead of him
const dannyAt = (ahead, columns) => (ahead < 0 ? columns - DANNY_SLED : Math.max(0, homeX() - DANNY_ROOM - 4 - 8 * Math.min(3, ahead)))
function raceStamps(columns, pixels) {
  const { runs, wins } = S.orange.stages.danny
  const flags = Array.from({ length: FIRST_TRIES }, (_, k) => stamp(3 + k * 6, 2, flagRows(k < wins ? 'g' : k < runs ? 'x' : 'r'), SLED_INKS))
  const age = S.sled ? S.tick - S.sled.at : RUN_TICKS
  const x = Math.round(dannyAt(S.sled?.from ?? 0, columns) + (dannyAt(sledLead(), columns) - dannyAt(S.sled?.from ?? 0, columns)) * Math.min(1, age / RUN_TICKS))
  const bottom = Math.min(pixels, snowTop(x + DANNY_SLED / 2, columns, pixels) + 4)
  // Wind past both sleds while a stretch is run
  const wind = age < RUN_TICKS ? Array.from({ length: 5 }, (_, k) => stamp((k * 29 + 200 - age * 2) % columns, pixels - 18 - (k % 3) * 4, ['iiiii'], SLED_INKS)) : []
  const danny = homeX() < DANNY_ROOM ? [] : [leaderStamp('danny', false, x + 4, bottom - 4 - LEADER_SIZE[1]), sledStamp(x, bottom, DANNY_SLED)]
  return [sledStamp(S.x - 2, pixels, SPRITES[S.mon].width + 4), ...danny, ...flags, ...wind]
}
// Luana's next mon waiting left of the one she has out, in her trial or a rematch, in the room layout.js
// keeps for it
function partnerStamps(pixels) {
  const partner = S.wild?.phase === 'battle' ? waitingPartner() : null
  const sprite = partner && SPRITES[partner]
  if (!sprite) return []
  const x = waitingX(foeX(S.wild, wildAt()) + idleBox(foeName(), S.wild.variant).left)
  return x < 0 ? [] : [stamp(x, pixels - sprite.height, sprite.variants.default.idle[0].rows, COLORS[partner].default)]
}

// Lapras, your ferry while you sail the Orange Islands, up to its shell, only while it carries your
// mon: under it and within the strip, reaching an island or in Rudy's trial on the water
const LAPRAS_SHOWN_ROWS = 19
function laprasStamps(columns, pixels) {
  const { width, variants } = SPRITES.lapras
  const x = Math.max(0, Math.min(columns - width, S.x + Math.floor((SPRITES[S.mon].width - width) / 2)))
  return [stamp(x, pixels - LAPRAS_SHOWN_ROWS, variants.default.idle[0].rows.slice(0, LAPRAS_SHOWN_ROWS), COLORS.lapras.default)]
}

// The buddy's row as drawn this tick, rows tall and columns wide, as frameNow draws the
// lead's strip: a color or null per pixel, and its move's glyphs by cell. The buddy stands
// on the row's ground with the flash it comes out in, its pets' hearts, and its Zs over it,
// its berry in front of it, and you behind it bringing the berry. A foe in its row is drawn as the lead's is, behind the
// buddy, with its HP bar over it and the ball thrown from the buddy's head. Behind them stand
// the season's decorations and today's place, as in the lead's scene.
export function buddyFrame(b) {
  const m = b.crew[0]
  if (!m || !isShown(m, S.tick)) return emptyRow(b)
  const rows = buddyRows(b)
  const columns = b.columns
  const asleep = !b.attack && isBuddyNapping(b)
  const drawn = b.attack ? buddyMoveDrawn(m, b.attack, rows, columns) : buddyDrawn(m, rows, asleep)
  // Put away, a Psychic buddy teleports out of its row
  const leaving = S.buddiesLeaving.find((l) => l.b === b)
  const mon = leaving ? { ...drawn, pixel: teleported(drawn.pixel, drawn.body, ringRow(drawn.body, Math.min(1, (S.tick - leaving.at) / TELEPORT_TICKS))) } : drawn
  const visit = isOnStage(S.wild) && visitedBuddy() === b
  // The foe's moves aim at the buddy's body, played across its row
  const foe = visit ? foePixel(rows, mon.body, columns) : null
  const ball = visit ? throwStamps(rows, { x: Math.round((mon.head[0] + mon.head[1]) / 2), y: mon.body.top }) : NO_STAMPS
  const over = [
    ...ball.over,
    ...(visit ? [...hpStamps(rows), ...fighterHpStamps(b.name, mon.body, mon.head)] : []),
    ...flashAt(crewFlash(m, S.tick), mon.body),
    ...heartStamps(b.hearts),
    ...(asleep ? sleepStamps(mon.body) : []),
  ]
  const food = b.food
  const pixels = rows * 2
  // You walking in with its berry stand behind the buddy and in front of the rest
  const walk = S.trainerWalk?.buddy === b.name && S.look ? walkStamps(S.trainerWalk, S.look, rows, S.tick) : []
  const under = [...ball.under, ...walk, ...trailStamps(b.trail, (speck) => [speck.x, pixels - 1 - speck.lift]), ...rowDecorations(b, columns, pixels)]
  const colorAt = (cx, py) => {
    if (py < 0 || py >= pixels) return null
    const i = cx >= 0 && cx < columns ? py * columns + cx : -1
    if (mon.overlay && i >= 0 && mon.overlay[i] >= 0) return mon.overlay[i]
    if (foe?.overlay && i >= 0 && foe.overlay[i] >= 0) return foe.overlay[i]
    for (const s of over) {
      const h = stampPixel(s, cx, py)
      if (h !== null) return h
    }
    const berry = food ? berryPixel(food, pixels, cx, py) : null
    if (berry !== null) return berry
    const c = mon.pixel(cx, py)
    if (c !== null) return c
    const w = foe ? foe(cx, py) : null
    if (w !== null) return w
    if (mon.effect.ghosts.length > 0) {
      const g = mon.ghost(cx, py)
      if (g !== null) return g
    }
    if (mon.underlay && i >= 0 && mon.underlay[i] >= 0) return mon.underlay[i]
    if (foe?.underlay && i >= 0 && foe.underlay[i] >= 0) return foe.underlay[i]
    for (const s of under) {
      const u = stampPixel(s, cx, py)
      if (u !== null) return u
    }
    return null
  }
  // The move shakes the whole row, as it does the lead's scene
  const [shakeX, shakeY] = mon.effect.shake
  const at = (cx, py) => (cx - shakeX < 0 || cx - shakeX >= columns ? null : colorAt(cx - shakeX, py - shakeY))
  return { at: pastAt(at), glyphs: new Map() }
}

// A buddy's decorations of its own, apart from the lead's and the other buddies'
function rowDecorations(b, columns, pixels) {
  const salt = 2 + S.buddies.indexOf(b)
  return [...festiveStamps(columns, pixels, S.tick, S.nowMs, { upTo: columns, salt }), ...placeStamps(columns, pixels, 0, 'row')]
}

// A buddy's row with the buddy in its ball, or over in the lead's strip to play: its
// decorations alone, so the row shows standing empty
function emptyRow(b) {
  const columns = b.columns
  const pixels = buddyRows(b) * 2
  const under = [...trailStamps(b.trail, (speck) => [speck.x, pixels - 1 - speck.lift]), ...rowDecorations(b, columns, pixels)]
  const at = (cx, py) => {
    if (py < 0 || py >= pixels || cx < 0 || cx >= columns) return null
    for (const s of under) {
      const u = stampPixel(s, cx, py)
      if (u !== null) return u
    }
    return null
  }
  return { at: pastAt(at), glyphs: new Map() }
}

// Each party mon on stage as drawn this tick, as mateDrawn gives it, with its stamps in
// front of the scene, the sweat of a flinch and the flash it comes and goes in. Its
// bubble keeps between its neighbors' heads, the last one's short of limit.
function crewDrawn(rows, limit) {
  const mates = S.crew
    .filter((m) => isShown(m, S.tick))
    .map((m) => mateDrawn(m, rows))
    .sort((a, b) => a.head[0] - b.head[0])
  return mates.map((mate, i) => {
    const room = [i > 0 ? mates[i - 1].head[1] + 1 : -S.margin, i + 1 < mates.length ? mates[i + 1].head[0] : limit]
    const wincing = mate.since < FLINCH_TICKS && crewPhase(mate.m, S.tick) === 'out'
    const sweat = wincing ? sweatStamps(mate.head, mate.body.top, mate.side, { since: mate.since, room }) : []
    return { ...mate, room, front: [...sweat, ...flashAt(crewFlash(mate.m, S.tick), mate.body)] }
  })
}

// The current frame, zoomed to the band or at full size: a color or null per pixel, two
// pixel rows per cell, and the effects' glyphs by cell
export function frameNow(full = false) {
  const playing = S.attack !== null && !isBackingUp()
  const age = S.attack ? S.tick - S.attack.start : 0
  const pose = playing ? attackPose(S.attack, age) : S.attack ? BACKING_POSE : NO_POSE
  const shown = pose.swap ? S.attack.swap : S.mon
  const sprite = SPRITES[shown]
  const walking = isWalking()
  // Dozing from a full context, it sleeps as it does when asleep, and a yawn only shuts its eyes
  const asleep = isAsleep() || pose.asleep || (isDozing() && !playing)
  const eyesShut = asleep || (isYawning() && !playing)
  // A swapped-in mon stands on the same ground and stays inside the strip. An evolving
  // mon at home keeps to the right edge in either shape.
  const baseX = Math.max(0, Math.min(S.evolving && S.x >= homeX() ? homeXOf(shown) : S.x, S.columns - sprite.width))
  // A fainted mon lies still in one frame with X eyes, in its fainted palette. Healing,
  // it's in its ball at the Pokémon Center, and once the heal is over it's back on its feet.
  const down = isDown()
  const healing = down && isHealing(S.mon)
  const heal = healing ? healTicks() : null
  const red = healing ? recallTint(heal, S.tick) : 0
  const away = healing && (atCenter(heal, S.tick) || red >= 1)
  // Taken to the Pokémon Center unfainted, it goes into its ball on its feet
  const knockedOut = isFainted(S.mon) && !(healing && S.tick >= heal.endTick)
  const { frame, sideOn, flip, drop } = posedFrame(shown, S.variant, { attack: S.attack, age, pose, walking, facing: S.facing, asleep: eyesShut, knockedOut })
  const colors = knockedOut ? tinted(faintedColors(shown)) : shownColors(shown, S.variant)
  const rows = bandRows()
  // Riding Lapras, or a sled, the mon stands over its back, and so do its moves
  const baseTop = rows * 2 - SPRITES[shown].height + drop - rideLift(scenePlace())
  const pixel = framePixel(sprite, frame, colors, flip)
  let effect = NO_EFFECT
  if (playing) effect = attackFrame(S.attack, age, attackGeometry(sprite, frame, colors, flip, baseX, baseTop, rows, pixel))
  else if (away) effect = { ...NO_EFFECT, hidden: true }
  else if (red > 0) effect = { ...NO_EFFECT, shade: (cx, py, c) => mixed(c, RECALL_RED, red * 0.8) }
  // An idle move of its types, as idlemoves.js plays it, a Fighting's punches jolting it
  const idle = playing || down ? null : idleMoveNow()
  const jolt = flinchJolt(baseX, sprite.width) + (idle ? Math.max(-baseX, Math.min(S.columns - sprite.width - baseX, idleJolt(idle, S.facing))) : 0)
  const hopUp = !S.attack && !down && !isShaking() && isHopping() && Math.floor((S.tick - S.hopStart) / 3) % 2 === 0
  const width = stripColumns()
  const { box, top, left, mirrored, overlay, underlay, body, ghost } = effectLayers(effect, {
    sprite, frame, colors, flip, baseX, baseTop, rows, width, dx: jolt, dy: (hopUp ? -2 : 0) - S.leadLift,
  })
  const head = headColumns(pixel, sprite.width, left)
  // With a foe on stage the bubble has no room, so only the "!" shows, over the foe. A
  // foe in the buddy's row is drawn there instead.
  const onStage = isOnStage(leadWild())
  // The frame's box as drawn, mirrored along with the sprite
  const [boxLeft, boxRight] = flip ? [sprite.width - 1 - box.right, sprite.width - 1 - box.left] : [box.left, box.right]
  const sleeper = { left: left + boxLeft, right: left + boxRight, top: top + box.top, bottom: top + box.bottom }
  const idleArt = idle ? idleStamps(idle, sleeper, S.facing) : null
  // A Ghost's fading to half and back, pixel by pixel
  const fade = idle ? idleFade(idle) : 0
  const shownBody = fade > 0 ? (cx, py) => (fadeOrder(cx - left, py - top) < fade ? null : body(cx, py)) : body
  // A foe's move aims at the mon's box
  const foe = onStage ? foePixel(rows, sleeper) : null
  // A party mon's bubble stops short of the foe's columns, or else the lead's head
  const mates = crewDrawn(rows, onStage ? S.crewWidth : head[0] - 1)
  const wanted = bubbleIcon()
  const icon = onStage && wanted !== ALERT_ICON ? null : wanted
  const bubbleSide = walking ? S.facing : 'left'
  // A foe asleep across the way has its Zs, and one just woken its "!"
  const foeBody = onStage ? foeBox(rows) : null
  const foeAsleep = onStage && S.wild.asleep && S.wild.phase === 'battle'
  const foeWoken = onStage && isWaking(S.wild, S.tick)
  // A legend just come flashes and shakes the scene, sparkling in its color
  const legend = legendSince()
  // The Pokémon Center stands on the ground at the right of the mon's columns, clear of the panel,
  // Nurse Joy's helper behind her counter while the strip has the room
  const center = { ground: rows * 2 - 1, right: S.columns - 1, helper: centerHelper() }
  // Stars circle over a fainted mon until it goes to the Pokémon Center
  const dizzy = knockedOut && !healing
  // A shrunk band draws the bubble, the Zs, and the berry over the shrunk scene in its own
  // pixels, so they stay whole
  const scene = sceneColumns()
  const zoom = (!full && bandZoom()) || { scale: 1, columns: scene, rows }
  const shrunk = zoom.scale < 1
  const bubble = icon && !shrunk ? bubbleStamps(icon, head, bubbleSide) : []
  // The head's zoomed columns, from the first its left column covers to the last its right one does
  const [headLeft, headRight] = head.map((c) => c + S.margin)
  const zoomedHead = [zoomedAt(headLeft, zoom.scale), Math.max(zoomedAt(headRight, zoom.scale), zoomedAt(headRight + 1, zoom.scale) - 1)]
  // It keeps clear of the meters drawn over the small band's right end
  const bubbleRoom = [0, zoom.columns - (isSmall() ? Math.round(S.panel * zoom.scale) : 0)]
  const zoomedBubble = shrunk && icon ? bubbleStamps(icon, zoomedHead, bubbleSide, bubbleRoom, shrunkBubble(icon)) : []
  const visitor = shrunk ? null : visitorDrawn(rows)
  // You walking in, the scene's own, not a buddy's row's, nor shrunk
  const youWalk = S.trainerWalk && !S.trainerWalk.buddy && S.look && !shrunk
  const mateBubbles = shrunk ? [] : mates.flatMap((m) => (m.icon ? bubbleStamps(m.icon, m.head, m.side, m.room) : []))
  const ball = onStage ? throwStamps(rows, { x: Math.round((head[0] + head[1]) / 2), y: top + box.top }) : NO_STAMPS
  const over = [
    ...ball.over,
    ...(onStage ? [...bubble, ...hpStamps(rows), ...ownHpStamps(sleeper, head)] : []),
    ...heartStamps(),
    ...(idleArt?.over ?? []),
    ...(shrunk ? [] : digStamps(rows * 2)),
    ...(isWincing() ? sweatStamps(head, top + box.top, bubbleSide) : []),
    ...mates.flatMap((m) => m.front),
    ...mateBubbles,
    ...(visitor?.bubble ?? []),
    // Your rod, its line, float, and "!", in front of the mons, a big one hooked never hiding them
    ...(youWalk ? walkStamps(S.trainerWalk, S.look, rows, S.tick, true) : []),
    ...(asleep && !shrunk ? sleepStamps(sleeper) : []),
    ...(foeAsleep && !shrunk ? sleepStamps(foeBody) : []),
    ...(foeWoken && !shrunk ? [wokeStamp(foeBody, ALERT_ICON.rows)] : []),
    ...(onStage ? legendSparkles(legend, S.wild.key, foeBody) : []),
    ...(dizzy && !shrunk ? dizzyStamps(S.tick, sleeper, { light: S.ink === INKS.light }) : []),
    ...flashStamps(heal, sleeper),
    ...(away && !shrunk ? sparkleStamps(heal, S.tick, center, { light: S.ink === INKS.light }) : []),
    ...(away ? centerStamps(heal, S.tick, center) : []),
    ...(playing || away ? [] : hatStamps(S.nowMs, { pixel, width: sprite.width, height: sprite.height, left, top, head, eyes: () => eyeBoxesAt(shown, S.variant, sideOn ? 'walk' : 'idle', frame, { left, top, mirrored: flip }) })),
  ]
  const still = new Set(S.crew.filter((m) => m.outAt !== null).map((m) => m.id))
  const open = new Set(S.crew.filter((m) => ballOpen(m, S.tick)).map((m) => m.id))
  const balls = partyStamps(S.party, S.tick, { columns: S.columns, ground: rows * 2 - 1, label: S.ink.party, still, open, shellOf: partyShell })
  // The rain and a rainbow fall in front of today's place
  // None falling through a bubble
  const rain = !S.weatherOn ? [] : [...dryUnder(rainStamps(S.columns, rows * 2, S.tick, S.nowMs), [...bubble, ...mateBubbles, ...(visitor?.heart ?? [])]), ...rainbowStamps(S.columns, rows * 2), ...heatStamps(S.columns, rows * 2, S.tick)]
  // You walking in stand behind the mon and in front of the rest
  const walk = youWalk ? walkStamps(S.trainerWalk, S.look, rows, S.tick) : []
  // What a buddy over puts on the ground, as an ice slide or a tower of stones, lies behind the
  // mons and in front of the rest
  // The trail of a mighty mon behind what lies on the ground and the balls, in front of the
  // scenery; on a shrunk band in blocks the shrink keeps, still behind the mon
  const trail = trailStamps(S.trail, (speck) => [speck.x, rows * 2 - 1 - speck.lift], shrunk ? 2 * Math.ceil(1 / zoom.scale) - 1 : 1)
  const island = islandUnder(rows * 2, [...[...bubble, ...mateBubbles].map((s) => coverOf(s)), ...zoomedBubble.map((s) => coverOf(s, zoom.scale, S.margin))])
  const under = [...(visitor?.under ?? []), ...(idleArt?.under ?? []), ...walk, ...pastStamps(rows * 2, crewFloor()), ...ball.under, ...(onStage ? [] : bubble), ...balls, ...trail, ...eggStamps(rows), ...presentStamps(rows), ...festiveStamps(S.columns, rows * 2, S.tick, S.nowMs, { upTo: homeXOf(S.mon) - 1, salt: 0 }), ...bobberStamps(S.columns, rows * 2, S.tick), ...rain, ...island, ...placeStamps(S.columns, rows * 2, S.margin, 'lead'), ...celebrationStamps(S.columns, S.tick)]
  const pixels = rows * 2
  const colorAt = (cx, py) => {
    if (py < 0 || py >= pixels) return null
    const i = cx >= 0 && cx < width ? py * width + cx : -1
    if (overlay && i >= 0 && overlay[i] >= 0) return overlay[i]
    if (foe?.overlay && i >= 0 && foe.overlay[i] >= 0) return foe.overlay[i]
    for (const s of over) {
      const h = stampPixel(s, cx, py)
      if (h !== null) return h
    }
    // The berry sits in front of the mon, so it stays in sight while it's eaten
    const f = shrunk ? null : foodPixel(cx, py)
    if (f !== null) return f
    const v = visitor ? visitor.pixel(cx, py) : null
    if (v !== null && visitor.overLead) return v
    const c = effect.hidden ? null : shownBody(cx, py)
    if (c !== null) return c
    for (const m of mates) {
      const p = m.pixel(cx, py)
      if (p !== null) return p
    }
    if (v !== null) return v
    const w = foe ? foe(cx, py) : null
    if (w !== null) return w
    if (effect.ghosts.length > 0) {
      const g = ghost(cx, py)
      if (g !== null) return g
    }
    if (underlay && i >= 0 && underlay[i] >= 0) return underlay[i]
    if (foe?.underlay && i >= 0 && foe.underlay[i] >= 0) return foe.underlay[i]
    for (const s of under) {
      const u = stampPixel(s, cx, py)
      if (u !== null) return u
    }
    return null
  }

  // Shake the full-size scene, then shrink it to the band's size on screen. The scene's
  // columns start at the margin's left edge, the strip's at the margin's right.
  const [legendX, legendY] = legendShake(legend)
  const [shakeX, shakeY] = [effect.shake[0] + legendX, effect.shake[1] + legendY]
  const placed = (cx, py) => (cx - shakeX < 0 || cx - shakeX >= scene ? null : colorAt(cx - shakeX - S.margin, py - shakeY))
  const flash = legendFlash(legend)
  const shaken = flash > 0 ? (cx, py) => {
    const c = placed(cx, py)
    return c === null ? null : mixed(c, 0xffffff, flash)
  } : placed
  // The eyes kept through the shrink: the mon's, unless a move hides or reshapes it, and the foe's
  const reshaped = effect.hidden || effect.sx !== 1 || effect.sy !== 1 || effect.skew || effect.flipY
  // A fainted mon's eyes are Xs, with no pupils to keep
  const own = shrunk && !reshaped && !knockedOut ? pupilsAt(shown, S.variant, sideOn ? 'walk' : 'idle', frame, { left, top, mirrored, colors }) : []
  const pupils = [...own, ...(shrunk ? [...(foe?.pupils ?? []), ...mates.flatMap((m) => m.pupils)] : [])].map(([px, py, c, eye]) => [px + S.margin + shakeX, py + shakeY, c, eye && [eye[0] + S.margin + shakeX, eye[1] + shakeY, ...eye.slice(2)]])
  const zoomed = zoomedPixel(shaken, { columns: scene, pixels, scale: zoom.scale, pupils })
  const zoomedSpan = ([l, r]) => [zoomedAt(l + S.margin, zoom.scale), Math.max(zoomedAt(r + S.margin, zoom.scale), zoomedAt(r + S.margin + 1, zoom.scale) - 1)]
  const zoomedMates = shrunk
    ? mates.flatMap((m) => (m.icon ? bubbleStamps(m.icon, zoomedSpan(m.head), m.side, zoomedSpan(m.room), shrunkBubble(m.icon)) : []))
    : []
  // The Zs and the berry, in front of the shrunk scene as they are at full size
  const zoomedX = (c) => zoomedAt(c + S.margin + shakeX, zoom.scale)
  const zoomedY = (py) => zoomedAt(py + shakeY, zoom.scale)
  const zoomedBox = (b) => ({ left: zoomedX(b.left), right: zoomedX(b.right), top: zoomedY(b.top), bottom: zoomedY(b.bottom) })
  const zoomedSleeper = zoomedBox(sleeper)
  const front = shrunk
    ? [
        ...(asleep ? sleepStamps(zoomedSleeper, SMALL_ZS) : []),
        ...(foeAsleep ? sleepStamps(zoomedBox(foeBody), SMALL_ZS) : []),
        ...(foeWoken ? [wokeStamp(zoomedBox(foeBody), ALERT_ICON.small)] : []),
        ...(dizzy ? dizzyStamps(S.tick, zoomedSleeper, { light: S.ink === INKS.light, small: true }) : []),
        ...(S.food ? [smallBerryStamp(zoom.scale, S.margin + shakeX)] : []),
      ]
    : []
  const stampsAt = (stamps) => (tx, ty) => {
    for (const s of stamps) {
      const b = stampPixel(s, tx, ty)
      if (b !== null) return b
    }
    return null
  }
  const frontAt = stampsAt(front)
  const sceneAt = front.length === 0 ? zoomed : (tx, ty) => frontAt(tx, ty) ?? zoomed(tx, ty)
  // As at full size, the lead's bubble sits behind the scene, and over it while a foe is
  // on stage, and the party mons' sit over it, where a cramped one can't hide behind a neighbor
  const overAt = stampsAt(onStage ? [...zoomedMates, ...zoomedBubble] : zoomedMates)
  const behindAt = stampsAt(onStage ? [] : zoomedBubble)
  const drawn = zoomedBubble.length + zoomedMates.length === 0 ? sceneAt : (tx, ty) => overAt(tx, ty) ?? sceneAt(tx, ty) ?? behindAt(tx, ty)
  // A small band of an odd number of rows has a half row to spare, left on top so the
  // mon keeps its feet on the band's bottom edge
  const spare = zoom.rows * 2 - Math.round(pixels * zoom.scale)
  const at = spare > 0 ? (tx, ty) => drawn(tx, ty - spare) : drawn
  const glyphs = new Map()
  // Words a buddy over brings, as an anniversary's
  const words = visitor?.chars ?? []
  for (let k = 0; k < words.length; k += 4) glyphs.set(words[k] + S.margin + ',' + words[k + 1], [words[k + 2], words[k + 3]])
  return { at: pastAt(at), glyphs, zoom }
}
