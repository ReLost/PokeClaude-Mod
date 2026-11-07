import { ALERT_ICON, BERRY, BERRY_SIZE, BUBBLE_ICONS, INKS, PLAY_BALL, PLAY_BALL_COLORS, shrunkBubble, SMALL_ZS, SPARKLE, SPARKLES, stamp, stampPixel } from './art.js'
import { visitorAt, walkInTicks } from './friends.js'
import { attackFrame, attackPose } from './attacks.js'
import { bubbleIcon, bubbleStamps, dotsIcon, sleepStamps, sweatStamps, toolIcon, toolKind } from './bubble.js'
import { ballAt, buddyRows, danceAt, FEED_DROP, hideAt, hideBefore, hideBehind, isBuddyNapping, kickAt, liftAt, raceAt, rideAt, rideRise, visitedBuddy } from './buddy.js'
import { FLINCH_TICKS, HEAD_PIXELS, SHAKE_TICKS, TICK_MS } from './constants.js'
import { ballOpen, crewFlash, crewHidden, crewHopping, crewPhase, crewRed, crewTool, crewWalking, isShown } from './crew.js'
import { EGG, eggArt, eggColors, eggWobble } from './egg.js'
import { PRESENT, presentColors, presentShake } from './present.js'
import { dizzyStamps } from './faint.js'
import { digIcon, digStamps } from './dig.js'
import { isDozing, isYawning } from './fatigue.js'
import { festiveStamps, hatStamps, recolored, wildColors } from './festive.js'
import { SPRITES } from './frames.js'
import { hpOf, maxHpOf } from './hp.js'
import { atCenter, centerStamps, RECALL_RED, recallFlash, recallTint, sparkleStamps } from './joy.js'
import {
  bandRows, bandZoom, foeBox, foeMiddle, foeName, homeXOf, isHome, isSmall, leadWild, sceneColumns, stripColumns, wildAt,
} from './layout.js'
import { berryPixel, flinchJolt, foodPixel, heartStamps, isWalking, nextBerry, smallBerryStamp } from './motion.js'
import { BALL, BALL_COLORS, FLASH, LEANS, LIGHT_COLORS, OPEN, partyStamps } from './party.js'
import { ballNamed } from './keyitems.js'
import { healTicks } from './records.js'
import {
  bodyOf, boxOf, COLORS, eyeBoxesAt, faintedColors, faintedFrame, frameAt, gapOf, gapUnder, headOf, idleBox, pupilsAt, sleepingFrame, WALK_DROP,
} from './sprites.js'
import { S } from './state.js'
import { isAsleep, isBackingUp, isDown, isFainted, isHealing, isHopping, isShaking, isWincing } from './status.js'
import { bobberStamps } from './fishing.js'
import { visitNow } from './routes.js'
import { walkStamps } from './trainerwalk.js'
import { moodStamps, placeSky, sceneryStamp } from './scenery.js'
import { ordinal } from './texts.js'
import { celebrationStamps, rainbowStamps, rainStamps, skyStamps } from './weather.js'
import { foeBlinks, foeJolt, foeX, HP_BAR, hpBar, isAtBuddy, isHere, isOnStage, isWaking, THROW_TICKS, throwStage, wakeHop } from './wild.js'
import { zoomedAt, zoomedPixel } from './zoom.js'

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
  dots: [], under: [], chars: [], ghosts: [], hidden: false,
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

// The "!" beside a woken foe's head, on its side facing your mon
const wokeStamp = (body, rows) => stamp(body.right + 2, body.top, rows, ALERT_ICON.colors)

function foePixel(rows, target, columns = stripColumns()) {
  if (foeBlinks(S.wild, S.tick)) return () => null
  const held = S.wild.phase === 'throw' ? throwStage(S.wild.throw, S.tick) : null
  if (held && !['arc', 'open'].includes(held.stage) && !(held.stage === 'breakout' && held.t >= THROW_TICKS.open)) return () => null
  const foe = foeName()
  const sprite = SPRITES[foe]
  const sheet = sprite.variants[S.wild.variant]
  const walking = S.wild.phase === 'entering' || S.wild.phase === 'fleeing'
  const frame = frameAt(walking ? sheet.walk : sheet.idle, S.tick * TICK_MS)
  const colors = S.wild.ghost ? ghostColors(COLORS[foe][S.wild.variant]) : wildColors(COLORS[foe][S.wild.variant], S.nowMs)
  const flip = S.wild.phase === 'fleeing'
  const top = rows * 2 - sprite.height + (walking ? WALK_DROP[foe][S.wild.variant] : 0) + wakeHop(S.wild, S.tick)
  const left = foeX(S.wild, wildAt()) + foeJolt(S.wild, S.tick)
  const pixel = (cx, py) => {
    const px = cx - left
    if (py < top || px < 0 || px >= sprite.width) return null
    const row = frame[py - top]
    if (!row) return null
    return colors[row[flip ? sprite.width - 1 - px : px]] ?? null
  }
  if (S.wild.attack && !held && !walking) return foeMovePixel(sprite, frame, colors, { left, top, rows, target, columns })
  if (held?.stage !== 'open') {
    pixel.pupils = S.wild.ghost ? [] : pupilsAt(foe, S.wild.variant, walking ? 'walk' : 'idle', frame, { left, top, mirrored: flip })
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

// What a party mon's bubble shows: its agent's running tool, or dots while it thinks
export function crewIcon(m) {
  if (crewPhase(m, S.tick) !== 'out') return null
  const tool = crewTool(m)
  if (tool !== null) return toolIcon(toolKind(tool))
  return m.thinking ? dotsIcon() : null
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
  const colors = COLORS[m.mon][m.variant]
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
  const pupils = red === 0 && !hidden ? pupilsAt(m.mon, m.variant, view, frame, { left, top, mirrored: flip }) : []
  return { m, pixel, pupils, head, body, side: walking ? m.facing : 'left', since, icon: crewIcon(m) }
}

// Where a pixel falls in a sprite's fading away, 0 to 1, scattered over the sprite
const fadeOrder = (px, py) => (((px * 73856093) ^ (py * 19349663)) >>> 0) % 997 / 997

// A friend's partner on its visit, drawn as a party mon is, hopping now and then with a heart
// in its bubble, away from the mon on show, while it stays, or null with none or once it's gone.
// A buddy over draws what it came for instead, as buddyVisit gives it.
const VISIT_HEART = BUBBLE_ICONS.happiness
function visitorDrawn(rows) {
  const v = S.visitor
  const sprite = v && SPRITES[v.mon]
  if (!sprite) return null
  const at = visitorAt(S.tick - v.start, sprite.width, v.stop, v.stay)
  if (!at) return null
  const stayed = S.tick - v.start - walkInTicks(sprite.width, v.stop)
  const visit = v.buddy && at.staying ? buddyVisit(v, rows, stayed) : null
  if (visit?.hidden) return { pixel: () => null, bubble: visit.stamps }
  const walking = !at.staying || Boolean(visit?.running)
  const view = walking ? 'walk' : 'idle'
  const frame = frameAt(sprite.variants[v.variant][view], S.tick * TICK_MS)
  const colors = COLORS[v.mon][v.variant]
  const flip = (visit?.facing ?? at.facing) === 'left'
  const hop = !at.staying ? 0 : v.buddy ? (visit?.hop ? 2 : 0) : Math.floor((S.tick - v.start) / 6) % 4 === 0 ? 2 : 0
  const x = at.x + (visit?.dx ?? 0)
  const top = rows * 2 - sprite.height + (walking ? WALK_DROP[v.mon][v.variant] : 0) - hop - (visit?.rise ?? 0)
  const local = (px, py) => {
    if (py < 0 || px < 0 || px >= sprite.width) return null
    const row = frame[py]
    return row ? (colors[row[flip ? sprite.width - 1 - px : px]] ?? null) : null
  }
  const head = headColumns(local, sprite.width, x)
  const hearted = at.staying && (!v.buddy || v.kind === 'comfort')
  const fade = visit?.fade ?? 0
  const shown = fade > 0 ? (px, py) => (fadeOrder(px, py) < fade ? null : local(px, py)) : local
  return { chars: visit?.chars ?? [], pixel: (cx, py) => shown(cx - x, py - top), bubble: [...(hearted ? bubbleStamps(VISIT_HEART, head, 'left') : []), ...(visit?.stamps ?? [])] }
}

// What a buddy over to the mon's strip draws stayed ticks into its stay, as buddy.js steps it:
// the ball kicked along the ground, or headed over them standing close; a ball floating
// between them for a Psychic; drops splashed for a Water; a spark at each high five for an
// Electric; a Ghost hiding and popping up nearer, the mon starting; a spar's lunges and hits;
// hops and stars as they celebrate or greet; and the gift it brought, rising between them.
// As { stamps, hop, dx, hidden }.
const FLOAT_BALL_COLORS = { w: 0xe8c8ff, b: 0x9050d0 }
const DROPS = ['d.', '.d']
const DROP_COLORS = { d: 0x4aa8ff }
const STAR = ['.s.', 'sws', '.s.']
// Steam puffing up between a Fire and a Water, and a flower a Grass and a Water grow, stage by
// stage over the stay
// An anniversary's cake of two tiers, its candle lit, and the words over it, in the gold of
// its flame
const CAKE = ['....f....', '....w....', '..ccccc..', '..ppppp..', '..cyccy..', 'ccccccccc', 'ppppppppp', 'cycccccyc', 'ccccccccc']
const CAKE_COLORS = { f: 0xffb300, w: 0xf5f5f5, c: 0xfff3e0, p: 0xf06292, y: 0xffd54f }
const CAKE_WORDS = 0xffd54f
const PUFF = ['.p.', 'ppp']
// A music note rising as they dance, and how high a floating ball is lobbed between heads
const NOTE = ['.nn', '.n.', 'nn.']
const NOTE_COLORS = { n: 0xffd54f }
const FLOAT_LOB = 6
const PUFF_COLORS = { p: 0xe8ecf4 }
const BLOOM = [['g'], ['.g.', 'g.g', '.g.'], ['.r.', 'rwr', '.g.', 'ggg'], ['r.r', '.w.', 'r.r', '.g.', 'ggg']]
const BLOOM_COLORS = { g: 0x3c9a3c, r: 0xf06292, w: 0xfff59d }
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
  // What flies over their heads goes there with the rows for it, and in a strip with few rows
  // over them, over their faces: the top row of something tall over them
  const over = (tall) => (heads >= tall + 2 ? heads - tall - 1 : heads + 2)
  // Along the ground with room, over their heads standing close
  const y = to > from ? ground - PLAY_BALL.length - turn.rise : Math.max(0, over(PLAY_BALL.length + 4) + 4 - 2 * turn.rise)
  const star = (x, top) => stamp(x, Math.max(0, top), STAR, SPARKLE)
  if (v.kind === 'cheer') return { stamps: stayed % 12 < 6 && !S.evolving ? [star(v.stop + own.left + 2, over(STAR.length))] : [], hop: !S.evolving && stayed % 12 < 4 }
  if (v.kind === 'greet') return { stamps: [], hop: stayed < 6 || (stayed >= 18 && stayed < 24) }
  if (v.kind === 'comfort') return { stamps: [] }
  if (v.kind === 'feed') {
    // Held up over its head till it drops it for the lead
    const berry = nextBerry(S.mon)
    return { stamps: stayed < FEED_DROP ? [stamp(v.stop + middle(own, 0) - BERRY_SIZE / 2 + 1, Math.max(0, over(BERRY_SIZE)), berry.rows ?? BERRY, berry.colors)] : [], hop: stayed === 0 }
  }
  if (v.kind === 'cake') {
    // A cake with its candle lit, held up between them, and which anniversary it is over it
    const rise = Math.min(6, Math.floor(stayed / 3))
    const top = Math.max(2, ground - CAKE.length - 2 - rise)
    const words = ordinal(S.cakeYears) + ' anniversary'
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
  const colors = COLORS[m.mon][m.variant]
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
// sky all day, the moon in it only where withMoon says, the lead's scene alone having it
function placeStamps(columns, pixels, margin, withMoon) {
  const place = visitNow()
  const mood = S.weatherOn && place?.mood ? moodStamps(place.mood, columns, pixels, S.tick) : []
  const sky = !S.weatherOn ? [] : skyStamps(columns, S.nowMs, S.tick, withMoon, placeSky(S.nowMs))
  return [...mood, ...(place ? [sceneryStamp(place.kind, margin, columns, pixels)] : []), ...sky]
}

// The buddy's row as drawn this tick, rows tall and columns wide, as frameNow draws the
// lead's strip: a color or null per pixel, and its move's glyphs by cell. The buddy stands
// on the row's ground with the flash it comes out in, its pets' hearts, and its Zs over it,
// and its berry in front of it. A foe in its row is drawn as the lead's is, behind the
// buddy, with its HP bar over it and the ball thrown from the buddy's head. Behind them stand
// the season's decorations and today's place, as in the lead's scene.
export function buddyFrame(b) {
  const m = b.crew[0]
  if (!m || !isShown(m, S.tick)) return emptyRow(b)
  const rows = buddyRows(b)
  const columns = b.columns
  const asleep = !b.attack && isBuddyNapping(b)
  const mon = b.attack ? buddyMoveDrawn(m, b.attack, rows, columns) : buddyDrawn(m, rows, asleep)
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
  const under = [...ball.under, ...rowDecorations(b, columns, pixels)]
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
  const glyphs = new Map()
  const chars = mon.effect.chars
  for (let k = 0; k < chars.length; k += 4) glyphs.set(chars[k] + shakeX + ',' + chars[k + 1], [chars[k + 2], chars[k + 3]])
  return { at, glyphs }
}

// A buddy's decorations of its own, apart from the lead's and the other buddies'
function rowDecorations(b, columns, pixels) {
  const salt = 2 + S.buddies.indexOf(b)
  return [...festiveStamps(columns, pixels, S.tick, S.nowMs, { upTo: columns, salt }), ...placeStamps(columns, pixels, 0, false)]
}

// A buddy's row with the buddy in its ball, or over in the lead's strip to play: its
// decorations alone, so the row shows standing empty
function emptyRow(b) {
  const columns = b.columns
  const pixels = buddyRows(b) * 2
  const under = rowDecorations(b, columns, pixels)
  const at = (cx, py) => {
    if (py < 0 || py >= pixels || cx < 0 || cx >= columns) return null
    for (const s of under) {
      const u = stampPixel(s, cx, py)
      if (u !== null) return u
    }
    return null
  }
  return { at, glyphs: new Map() }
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
  const baseX = Math.max(0, Math.min(S.evolving && isHome() ? homeXOf(shown) : S.x, S.columns - sprite.width))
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
  const colors = knockedOut ? faintedColors(shown) : COLORS[shown][S.variant]
  const rows = bandRows()
  const baseTop = rows * 2 - SPRITES[shown].height + drop
  const pixel = framePixel(sprite, frame, colors, flip)
  let effect = NO_EFFECT
  if (playing) effect = attackFrame(S.attack, age, attackGeometry(sprite, frame, colors, flip, baseX, baseTop, rows, pixel))
  else if (away) effect = { ...NO_EFFECT, hidden: true }
  else if (red > 0) effect = { ...NO_EFFECT, shade: (cx, py, c) => mixed(c, RECALL_RED, red * 0.8) }
  const jolt = flinchJolt(baseX, sprite.width)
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
  // The Pokémon Center stands on the ground at the right of the mon's columns, clear of the panel
  const center = { ground: rows * 2 - 1, right: S.columns - 1 }
  // Stars circle over a fainted mon until it goes to the Pokémon Center
  const dizzy = knockedOut && !healing
  // A shrunk band draws the bubble, the Zs, and the berry over the shrunk scene in its own
  // pixels, so they stay whole
  const scene = sceneColumns()
  const zoom = (!full && bandZoom()) || { scale: 1, columns: scene, rows }
  const shrunk = zoom.scale < 1
  const bubble = icon && !shrunk ? bubbleStamps(icon, head, bubbleSide) : []
  const visitor = shrunk ? null : visitorDrawn(rows)
  const mateBubbles = shrunk ? [] : mates.flatMap((m) => (m.icon ? bubbleStamps(m.icon, m.head, m.side, m.room) : []))
  const ball = onStage ? throwStamps(rows, { x: Math.round((head[0] + head[1]) / 2), y: top + box.top }) : NO_STAMPS
  const over = [
    ...ball.over,
    ...(onStage ? [...bubble, ...hpStamps(rows), ...ownHpStamps(sleeper, head)] : []),
    ...heartStamps(),
    ...(shrunk ? [] : digStamps(rows * 2)),
    ...(isWincing() ? sweatStamps(head, top + box.top, bubbleSide) : []),
    ...mates.flatMap((m) => m.front),
    ...mateBubbles,
    ...(visitor?.bubble ?? []),
    ...(asleep && !shrunk ? sleepStamps(sleeper) : []),
    ...(foeAsleep && !shrunk ? sleepStamps(foeBody) : []),
    ...(foeWoken && !shrunk ? [wokeStamp(foeBody, ALERT_ICON.rows)] : []),
    ...(dizzy && !shrunk ? dizzyStamps(S.tick, sleeper, { light: S.ink === INKS.light }) : []),
    ...flashStamps(heal, sleeper),
    ...(away && !shrunk ? sparkleStamps(heal, S.tick, center, { light: S.ink === INKS.light }) : []),
    ...(away ? centerStamps(heal, S.tick, center) : []),
    ...(playing || away ? [] : hatStamps(S.nowMs, { pixel, width: sprite.width, height: sprite.height, left, top, head, eyes: () => eyeBoxesAt(shown, S.variant, sideOn ? 'walk' : 'idle', frame, { left, top, mirrored: flip }) })),
  ]
  const still = new Set(S.crew.filter((m) => m.outAt !== null).map((m) => m.id))
  const open = new Set(S.crew.filter((m) => ballOpen(m, S.tick)).map((m) => m.id))
  const balls = partyStamps(S.party, S.tick, { columns: S.columns, ground: rows * 2 - 1, label: S.ink.party, still, open })
  // The rain and a rainbow fall in front of today's place
  const rain = !S.weatherOn ? [] : [...rainStamps(S.columns, rows * 2, S.tick, S.nowMs), ...rainbowStamps(S.columns, rows * 2)]
  // You walking in stand behind the mon and in front of the rest
  const walk = S.trainerWalk && S.look && !shrunk ? walkStamps(S.trainerWalk, S.look, rows, S.tick) : []
  const under = [...walk, ...ball.under, ...(onStage ? [] : bubble), ...balls, ...eggStamps(rows), ...presentStamps(rows), ...festiveStamps(S.columns, rows * 2, S.tick, S.nowMs, { upTo: homeXOf(S.mon) - 1, salt: 0 }), ...bobberStamps(S.columns, rows * 2, S.tick), ...rain, ...placeStamps(S.columns, rows * 2, S.margin, true), ...celebrationStamps(S.columns, S.tick)]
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
    const c = effect.hidden ? null : body(cx, py)
    if (c !== null) return c
    for (const m of mates) {
      const p = m.pixel(cx, py)
      if (p !== null) return p
    }
    const v = visitor ? visitor.pixel(cx, py) : null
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
  const [shakeX, shakeY] = effect.shake
  const shaken = (cx, py) => (cx - shakeX < 0 || cx - shakeX >= scene ? null : colorAt(cx - shakeX - S.margin, py - shakeY))
  // The eyes kept through the shrink: the mon's, unless a move hides or reshapes it, and the foe's
  const reshaped = effect.hidden || effect.sx !== 1 || effect.sy !== 1 || effect.skew || effect.flipY
  // A fainted mon's eyes are Xs, with no pupils to keep
  const own = shrunk && !reshaped && !knockedOut ? pupilsAt(shown, S.variant, sideOn ? 'walk' : 'idle', frame, { left, top, mirrored }) : []
  const pupils = [...own, ...(shrunk ? [...(foe?.pupils ?? []), ...mates.flatMap((m) => m.pupils)] : [])].map(([px, py, c, eye]) => [px + S.margin + shakeX, py + shakeY, c, eye && [eye[0] + S.margin + shakeX, eye[1] + shakeY, ...eye.slice(2)]])
  const zoomed = zoomedPixel(shaken, { columns: scene, pixels, scale: zoom.scale, pupils })
  // The head's zoomed columns, from the first its left column covers to the last its right one does
  const [headLeft, headRight] = head.map((c) => c + S.margin)
  const zoomedHead = [zoomedAt(headLeft, zoom.scale), Math.max(zoomedAt(headRight, zoom.scale), zoomedAt(headRight + 1, zoom.scale) - 1)]
  // It keeps clear of the meters drawn over the small band's right end
  const bubbleRoom = [0, zoom.columns - (isSmall() ? Math.round(S.panel * zoom.scale) : 0)]
  const zoomedBubble = shrunk && icon ? bubbleStamps(icon, zoomedHead, bubbleSide, bubbleRoom, shrunkBubble(icon)) : []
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
  for (let k = 0; k < effect.chars.length; k += 4) {
    const gx = zoomedAt(effect.chars[k] + shakeX + S.margin, zoom.scale)
    glyphs.set(gx + ',' + zoomedAt(effect.chars[k + 1], zoom.scale), [effect.chars[k + 2], effect.chars[k + 3]])
  }
  // Words a buddy over brings, as an anniversary's
  const words = visitor?.chars ?? []
  for (let k = 0; k < words.length; k += 4) glyphs.set(words[k] + S.margin + ',' + words[k + 1], [words[k + 2], words[k + 3]])
  return { at, glyphs, zoom }
}
