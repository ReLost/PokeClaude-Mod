// The Ruins of Alph as Professor Elm's tab's picture, RUINS_SIZE pixels, seen from above and in
// front: the sky and far hills, a grass field crossed by dirt paths, the Research Center with Elm
// at its door, the four chambers carved with the panels' mons (Kabuto, Omastar, Aerodactyl, and
// Ho-Oh, the biggest), dark till their panel wakes and lit after, a niche open once its wall's word
// is read; the dig site; and the letters you caught floating over the grass.
// It's drawn as a back layer that changes slowly, a front layer of what moves, a light over both
// at night, and the chambers' glow over that, each kept once made.

import { stamp } from './art.js'
import { bigNpcArt } from './npc-art.js'
import { kept, lightSvg, shrunk } from './rooms.js'
import { stampsSvg } from './svg.js'
import { letterKey } from './unown-art.js'

export const RUINS_SIZE = [160, 96]
const [W, H] = RUINS_SIZE

const INKS = {
  S: 0xa8d8f0, s: 0xd8eef8, H: 0x6a9a5a, j: 0x58884a,
  G: 0x88c060, g: 0x6aa848, h: 0xa8d878, z: 0x5f9440,
  p: 0xdcc89a, P: 0xc4ac7c,
  '-': 0xe0d0a8, '=': 0xc8b48a, '#': 0x8a7650, k: 0x6a5a3a,
  d: 0x2a2420, Y: 0xfff0a0, O: 0xf0c050, o: 0xe0b040,
  R: 0xb05040, r: 0x8a3a30, W: 0xf0e6cc, w: 0xd8c8a4, B: 0x7a4e2a, b: 0x5a3a20, A: 0xa8d8f0, '1': 0xffffff,
  u: 0x9a7448, U: 0x6a4a2a, c: 0x9aa2b0, C: 0x707888, n: 0x4878c0, q: 0xd8b878, V: 0x9ab0d0,
}
const SKIES = { day: [0xa8d8f0, 0xd8eef8, 0x6a9a5a], dawn: [0xf0b080, 0xf8d8b0, 0x6a8a5a], dusk: [0xd07070, 0xf0a080, 0x5a7a4a], night: [0x182040, 0x283060, 0x2a4030] }
const inksFor = (sky) => ({ ...INKS, S: SKIES[sky][0], s: SKIES[sky][1], H: SKIES[sky][2] })

// Rows of a picture of width by height, each spot as at(x, y) gives its ink, or '.'
const rowsOf = (width, height, at) => Array.from({ length: height }, (_, y) => Array.from({ length: width }, (_, x) => at(x, y)).join(''))
const inside = (x, y, [left, top, right, bottom]) => x >= left && x <= right && y >= top && y <= bottom

// The paths: one along the field under the back row, one up from the foot of the picture, and one
// to each door
const SKY_BOTTOM = 16
const PATHS = [[10, 46, 152, 50], [76, 50, 83, 95], [19, 42, 25, 46], [67, 42, 73, 46], [101, 42, 107, 46], [135, 42, 141, 46], [129, 50, 135, 58], [52, 72, 76, 76]]
const STARS = new Set(['12,3', '30,8', '47,2', '66,6', '88,3', '104,9', '121,4', '140,7', '153,2', '22,11', '78,10', '133,12'])
function fieldInk(sky) {
  return (x, y) => {
    if (y < SKY_BOTTOM) {
      if (sky === 'night' && STARS.has(x + ',' + y)) return '1'
      const hill = 12 + Math.round(2 * Math.sin(x / 9) + Math.sin(x / 4))
      if (y >= hill) return (x + y) % 5 === 0 ? 'j' : 'H'
      return y < 4 ? 's' : 'S'
    }
    const path = PATHS.find((rect) => inside(x, y, rect))
    if (path) return inside(x, y, [path[0] + 1, path[1] + 1, path[2] - 1, path[3] - 1]) || path[3] - path[1] < 3 ? 'p' : 'P'
    if ((x * 7 + y * 13) % 29 === 0) return 'g'
    if ((x * 11 + y * 5) % 37 === 0) return 'h'
    return 'G'
  }
}

// A chamber: a stone hut seen from above and in front, its top slab lit, its front of blocks,
// its panel's mon carved over the door, gold once the panel is awake; its door dark, or glowing
// once awake; a niche open on its side with something gold in it once its word is read; and its
// shadow on the grass
export const CHAMBERS = [
  { mon: 'kabuto', at: [56, 16], size: [30, 28] },
  { mon: 'omastar', at: [90, 16], size: [30, 28] },
  { mon: 'aerodactyl', at: [124, 16], size: [30, 28] },
  { mon: 'hooh', at: [112, 56], size: [40, 32] },
]
const SLAB = 6
// Cracks down a chamber's front, each from x, y for so many rows, stepping right every other row
const CRACKS = [[4, 7, 6], [21, 13, 5]]
const DOOR = [10, 11]
function chamberInk([w, h], { awake, read }) {
  const doorLeft = Math.floor((w - DOOR[0]) / 2)
  const doorTop = h - DOOR[1]
  return (x, y) => {
    if (y < SLAB) return y === 0 || y === SLAB - 1 || x === 0 || x === w - 1 ? '#' : '-'
    const dx = x - doorLeft
    const dy = y - doorTop
    const arch = dy === 0 ? dx >= 2 && dx < DOOR[0] - 2 : dy === 1 ? dx >= 1 && dx < DOOR[0] - 1 : dy >= 2 && dx >= 0 && dx < DOOR[0]
    if (dy >= 0 && arch) {
      if (!awake) return 'd'
      const edge = Math.min(dx, DOOR[0] - 1 - dx, dy)
      return edge === 0 ? 'O' : 'Y'
    }
    if (read && x >= w - 6 && x <= w - 3 && y >= SLAB + 4 && y <= SLAB + 8) return x === w - 5 && y === SLAB + 7 ? 'o' : 'd'
    if (x === 0) return '-'
    if (x === w - 1) return '#'
    if (CRACKS.some(([cx, cy, n]) => y - cy >= 0 && y - cy < n && x === cx + Math.floor((y - cy) / 2))) return 'k'
    const block = Math.floor((y - SLAB) / 5)
    if ((y - SLAB) % 5 === 4) return '#'
    return (x + (block % 2) * 5) % 10 === 0 ? '#' : '='
  }
}
function chamberStamps({ mon, at: [x, y], size }, state) {
  const [w, h] = size
  const carving = shrunk(mon, 'default', w > 30 ? 16 : 11)
  const carved = carving.rows.map((row) => row.replace(/[^.]/g, state.awake ? 'o' : 'k'))
  const cw = carved[0].length
  const doorTop = h - DOOR[1]
  const cy = y + SLAB + Math.max(1, Math.floor((doorTop - SLAB - carved.length) / 2))
  const shadow = rowsOf(4, h - 4, () => 'z')
  return [
    stamp(x + Math.floor((w - cw) / 2), cy, carved, INKS),
    stamp(x, y, rowsOf(w, h, chamberInk(size, state)), INKS),
    stamp(x + w, y + 4, shadow, INKS),
    stamp(x + 2, y + h, rowsOf(w, 2, () => 'z'), INKS),
  ]
}
// The Research Center's windows lit, over the night's light, shining about Elm where he stands
// before one
const WINDOWS_LIT = [[4, 3, 15, 10], [29, 3, 36, 8]]
const litWindowStamps = () => WINDOWS_LIT.map(([l, t, r, b]) => {
  const [left, top] = [CENTER_AT[0] + l, CENTER_AT[1] + 10 + t]
  const lit = (x, y) => (x === 0 || y === 0 || x === r - l || y === b - t || x === (r - l) / 2 || (l === 4 && x === 5) || (l === 4 && y === 3) ? 'b' : 'Y')
  return stamp(left, top, rowsOf(r - l + 1, b - t + 1, (x, y) => (elmBefore(left + x, top + y) ? '.' : lit(x, y))), INKS)
})
// Professor Elm at the Research Center, and whether he stands over a pixel of the picture
const elmAt = (elm) => [CENTER_AT[0] + 30, 52 - elm.rows.length]
function elmBefore(x, y) {
  const elm = bigNpcArt('elm')
  const [left, top] = elmAt(elm)
  return elm.colors[elm.rows[y - top]?.[x - left]] != null
}
// A chamber's door glowing, drawn again over the night's light so it shines through
function doorGlow({ at: [x, y], size: [w, h] }) {
  const left = x + Math.floor((w - DOOR[0]) / 2)
  const top = y + h - DOOR[1]
  return [stamp(left, top, rowsOf(DOOR[0], DOOR[1], (dx, dy) => (dy === 0 && (dx < 2 || dx >= DOOR[0] - 2)) || (dy === 1 && (dx < 1 || dx >= DOOR[0] - 1)) ? '.' : Math.min(dx, DOOR[0] - 1 - dx, dy) === 0 ? 'O' : 'Y'), INKS)]
}

// The Research Center: a red roof, cream walls, a window, and its door
const CENTER_AT = [2, 10]
const CENTER = [
  ...rowsOf(40, 10, (x, y) => (y === 9 ? 'r' : (x + y * 3) % 6 === 0 ? 'r' : 'R')),
  ...rowsOf(40, 24, (x, y) => {
    if (y === 23) return 'w'
    if (inside(x, y, [4, 3, 15, 10])) return x === 4 || x === 15 || y === 3 || y === 10 || x === 9 || y === 6 ? '1' : 'A'
    if (inside(x, y, [19, 10, 26, 23])) return x === 25 && y === 17 ? 'o' : x === 19 || x === 26 || y === 10 ? 'b' : 'B'
    if (inside(x, y, [29, 3, 36, 8])) return x === 29 || x === 36 || y === 3 || y === 8 ? '1' : 'A'
    return 'W'
  }),
]

// The dig site: posts and a rope about it, the pit in layers with stones in it, a pile of dirt
// with a shovel stuck in it, and a bucket
const DIG_AT = [6, 58]
const DIG = rowsOf(52, 34, (x, y) => {
  const post = (x <= 1 || (x >= 50)) && (y <= 6 || y >= 27)
  if (post) return 'B'
  if ((y === 2 || y === 29) && x > 1 && x < 50) return 'q'
  if ((x === 0 || x === 51) && y > 6 && y < 27) return 'q'
  const pit = inside(x, y, [8, 10, 40, 26]) && !((x < 11 || x > 37) && (y < 12 || y > 24))
  if (pit) {
    if (y <= 11 || x <= 9 || x >= 39) return 'u'
    if ((x * 5 + y * 3) % 23 === 0) return 'c'
    return y > 20 ? 'U' : (x + y) % 4 === 0 ? 'u' : 'U'
  }
  return '.'
})
const PILE = ['....uu....', '..uuuuu...', '.uuuUuuuu.', 'uuuuuuuuuu']
const SHOVEL = ['..b', '.b.', '.b.', 'b..', 'CC.', 'CC.']
const BUCKET = ['nnnnn', 'n...n', '.nnn.', '.nnn.']

// The letters you caught, floating over the grass at these places, each bobbing up and down in
// turn
const FLOATS = [[96, 66], [64, 66], [104, 84], [62, 92], [90, 95], [50, 58], [144, 54], [110, 56]]
export const FLOATING_MOST = FLOATS.length
const BOB = [0, -1, -2, -1]
// The front's frames, as the letters bob, each kept
const FRAMES = BOB.length
const LETTER_MOST = 15

// Stones fallen from the ruins, lying in the grass
const RUBBLE = [['.-=.', '-==#', '=##.'], ['-=', '=#'], ['.--=.', '-===#', '.=##.']]
const RUBBLE_AT = [[48, 38, 0], [88, 40, 1], [154, 42, 2], [104, 92, 0], [70, 52, 1], [44, 92, 2]]
function backStamps(scene) {
  const inks = inksFor(scene.sky)
  return [
    ...RUBBLE_AT.map(([x, y, kind]) => stamp(x, y, RUBBLE[kind], INKS)),
    ...CHAMBERS.flatMap((chamber) => chamberStamps(chamber, scene.chambers[chamber.mon] ?? {})),
    stamp(DIG_AT[0] + 42, DIG_AT[1] + 22, PILE, INKS),
    stamp(DIG_AT[0] + 46, DIG_AT[1] + 16, SHOVEL, INKS),
    stamp(DIG_AT[0] + 2, DIG_AT[1] + 22, BUCKET, INKS),
    stamp(...DIG_AT, DIG, INKS),
    stamp(...CENTER_AT, CENTER, INKS),
    stamp(CENTER_AT[0] + 40, CENTER_AT[1] + 12, rowsOf(3, 22, () => 'z'), INKS),
    stamp(0, 0, rowsOf(W, H, fieldInk(scene.sky)), inks),
  ]
}
// Rain streaks, moving down a quarter of their spacing each frame, so the four frames kept come
// round whole
const RAIN_EVERY = 40
const rainAt = (x, y, frame) => (x * 3 + y * 5 + (FRAMES - 1 - (frame % FRAMES)) * (RAIN_EVERY / FRAMES)) % RAIN_EVERY < 2
function frontStamps(scene) {
  const { frame } = scene
  const elm = bigNpcArt('elm')
  const rain = scene.rain ? [stamp(0, 0, rowsOf(W, H, (x, y) => (rainAt(x, y, frame) ? 'V' : '.')), INKS)] : []
  return [
    ...rain,
    ...scene.letters.slice(0, FLOATS.length).map((letter, i) => {
      const { rows, colors } = shrunk(letterKey(letter), 'default', LETTER_MOST)
      const [x, y] = FLOATS[i]
      return stamp(x, y - rows.length + BOB[(frame + i) % BOB.length], rows, colors)
    }),
    stamp(...elmAt(elm), elm.rows, elm.colors),
  ]
}
// The layers as SVG: the back, the front, the light at dusk, dawn, and night, and the awake
// chambers' glow over that light, at night and dusk alone
const backs = new Map()
const fronts = new Map()
const glows = new Map()
export function ruinsRoom(scene) {
  const backKey = JSON.stringify([scene.sky, scene.chambers])
  const frontKey = JSON.stringify([scene.sky, scene.rain, scene.frame % FRAMES, scene.letters])
  const glowKey = JSON.stringify([scene.sky, CHAMBERS.filter((chamber) => scene.chambers[chamber.mon]?.awake).map((chamber) => chamber.mon)])
  return {
    back: kept(backs, backKey, () => stampsSvg(backStamps(scene), W, H)),
    front: kept(fronts, frontKey, () => stampsSvg(frontStamps(scene), W, H)),
    light: lightSvg(scene.sky),
    glow: kept(glows, glowKey, () => {
      const glow = glowStamps(scene)
      return glow.length ? stampsSvg(glow, W, H) : null
    }),
  }
}
// What shines over the night's light: the awake chambers' doors at dusk and night, and the
// Research Center's windows at night
function glowStamps(scene) {
  const dark = scene.sky === 'night' || scene.sky === 'dusk'
  return [...(dark ? CHAMBERS.filter((chamber) => scene.chambers[chamber.mon]?.awake).flatMap(doorGlow) : []), ...(scene.sky === 'night' ? litWindowStamps() : [])]
}

// A chamber's wall, as clicking its door shows it: blocks of stone with its word carved in Unown,
// each letter you caught in its colors and the rest dark in the stone
export const WALL_SIZE = [160, 34]
const WORD_GAP = 4
const walls = new Map()
export const wallSvg = (word, caught) => kept(walls, word + ' ' + caught.join(''), () => stampsSvg(wallStamps(word, caught), ...WALL_SIZE))
function wallStamps(word, caught) {
  const glyphs = [...word.toLowerCase()].map((ch) => (ch === '-' ? { dash: true, w: 7 } : { ch, ...shrunk(letterKey(ch), 'default', LETTER_MOST) }))
  const across = glyphs.reduce((sum, g) => sum + (g.dash ? g.w : g.rows[0].length), 0) + WORD_GAP * (glyphs.length - 1)
  let x = Math.floor((WALL_SIZE[0] - across) / 2)
  const stamps = glyphs.map((g) => {
    const at = x
    x += (g.dash ? g.w : g.rows[0].length) + WORD_GAP
    if (g.dash) return stamp(at, 16, ['kkkkkkk', 'kkkkkkk'], INKS)
    const lit = caught.includes(g.ch)
    return stamp(at, 10, lit ? g.rows : g.rows.map((row) => row.replace(/[^.]/g, 'k')), lit ? g.colors : INKS)
  })
  const wall = rowsOf(...WALL_SIZE, (wx, wy) => (wy === 0 || wy === WALL_SIZE[1] - 1 ? '#' : wy % 8 === 7 || (wx + (Math.floor(wy / 8) % 2) * 9) % 18 === 0 ? '#' : wy % 8 === 0 ? '-' : '='))
  return [...stamps, stamp(0, 0, wall, INKS)]
}
