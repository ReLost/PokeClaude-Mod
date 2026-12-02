// Professor Oak's lab as the Lab tab's picture, a room seen from above and in front, LAB_SIZE
// pixels: a back wall with the window, the badge case and posters, the corkboard of the mons he
// studied, and the bookshelf; side walls going in; and a plank floor with his stations: the table
// with three Poké Balls, his desk with its PC and a mug of coffee, the incubator, the examination
// table, and as the research grows the aquarium, the terrarium, and the telescope. Oak walks
// between them, a visitor drops by now and then, and the window shows the hour and the weather.
// It's drawn as a back layer that changes slowly, a front layer of what moves, and a light over
// both at night; each is kept once made. play/labroom.js moves the scene; this draws it.

import { BIG_Z, SMALL_Z, stamp } from './art.js'
import { EGG, eggColors } from './egg.js'
import { SPRITES } from './frames.js'
import { bigNpcArt } from './npc-art.js'
import { stampsSvg } from './paint.js'
import { COLORS } from './sprites.js'

export const LAB_SIZE = [160, 96]
const [W, H] = LAB_SIZE
const WALL_BOTTOM = 40
const SIDE = 14

// A block of one ink, w by h
const block = (w, h, ink) => Array.from({ length: h }, () => ink.repeat(w))
const INKS = {
  W: 0xe8dcc0, w: 0xd4c4a0, v: 0xd0bf98, F: 0xb08050, f: 0x906838, K: 0x2a2a2a, R: 0xe03030, '1': 0xffffff,
  B: 0x7a4e2a, b: 0x5a3a20, T: 0xa0703a, t: 0x7a522a, G: 0xa8d8f0, g: 0xd8eef8,
  M: 0x3a3a48, S: 0x203040, L: 0x60d080, l: 0x40a060, C: 0x8a94a4, c: 0x6a3a1a, V: 0x7a8698,
  r: 0xc04848, y: 0xe0b040, n: 0x4878c0, p: 0x8a58a8, o: 0x58a058, k: 0xc89858, a: 0x5aa0d8, d: 0x6b4a2a,
}

// The walls and the floor: the back wall with its baseboard, the side walls going in at the floor's
// corners, and planks, a seam every 16 pixels
const ROOM = Array.from({ length: H }, (_, y) =>
  Array.from({ length: W }, (_, x) => {
    const side = y < WALL_BOTTOM ? SIDE : SIDE - (y - WALL_BOTTOM)
    if (x < side || x >= W - side) return 'v'
    if (y < WALL_BOTTOM - 1) return 'W'
    if (y === WALL_BOTTOM - 1) return 'w'
    return (y - WALL_BOTTOM) % 6 === 5 || (x + Math.floor((y - WALL_BOTTOM) / 6) * 7) % 16 === 0 ? 'f' : 'F'
  }).join(''),
)

// The window's sky by the hour: day, dawn, dusk, or night with its stars, and the moon once the
// telescope is in; rain falling past it in streaks
const SKIES = { day: [0xa8d8f0, 0xd8eef8], dawn: [0xf0b080, 0xf8d8b0], dusk: [0xd07070, 0xf0a080], night: [0x182040, 0x283060] }
const WINDOW_SIZE = [28, 22]
// The night's stars, scattered over the four panes as they fall, clear of the frame and the moon
const STARS = new Set(['9,1', '2,8', '11,6', '6,9', '17,2', '24,4', '20,8', '15,6', '26,9', '3,14', '10,13', '6,18', '12,20', '18,15', '24,13', '21,19', '16,20', '26,17'])
function windowRows({ sky, rain, growth }) {
  const [w, h] = WINDOW_SIZE
  return Array.from({ length: h }, (_, y) =>
    Array.from({ length: w }, (_, x) => {
      if (y === 0 || y === h - 1 || x === 0 || x === w - 1 || x === w / 2 || y === h / 2) return 'B'
      if (rain && (x + y * 2) % 7 === 0) return 'V'
      if (sky === 'night' && STARS.has(x + ',' + y)) return '1'
      if (sky === 'night' && growth.telescope && x >= 4 && x <= 6 && y >= 3 && y <= 5) return 'y'
      return y < 4 ? 'g' : 'G'
    }).join(''),
  )
}
const windowInks = (sky) => ({ ...INKS, G: SKIES[sky][0], g: SKIES[sky][1] })
// With the telescope in, on a clear night, a shooting star crosses the window once in SHOOT_EVERY
// frames, a frame at each of its SHOOT_AT places
const SHOOT_EVERY = 15
const SHOOT_AT = [[8, 2], [15, 4], [20, 6]]
const SHOOTING_STAR = ['11..', '..11']
function shootingStar({ sky, rain, growth, frame }) {
  const place = SHOOT_AT[frame % SHOOT_EVERY]
  if (sky !== 'night' || rain || !growth.telescope || !place) return []
  return [stamp(WINDOW_AT[0] + place[0], WINDOW_AT[1] + place[1], SHOOTING_STAR, INKS)]
}

// The bookshelf: its frame, four shelves of books of many colors, some shorter than the rest
const SPINES = ['rrnnyy.ppoorrnn.yypp', 'nnoo.yyrrppnnoo.rryy', 'yyppnnrr.oonnyy.ppoo', 'oorr.nnyyppoo.rrnnyy']
const SHELF_ROWS = 7
const BOOKSHELF = [
  'B'.repeat(24),
  ...SPINES.flatMap((spines) => [
    ...Array.from({ length: SHELF_ROWS - 1 }, (_, y) => 'BB' + [...spines].map((c, x) => (c === '.' || (y === 0 && x % 3 === 0) ? 'b' : c)).join('') + 'BB'),
    'B'.repeat(24),
  ]),
  'BB' + 'b'.repeat(20) + 'BB',
]

// The table with its three Poké Balls, the starters waiting, and his desk, of the same shape
const BALL = ['.KKK.', 'KRRRK', 'KK1KK', 'K111K', '.KKK.']
const TABLE = ['T'.repeat(22), 't'.repeat(22), ...block(2, 9, 't').map((legs) => legs + '.'.repeat(18) + legs)]

// The PC on the desk, its screen in two looks, and the mug
const MONITOR = (lit) => [
  'MMMMMMMMMMMMMM',
  ...Array.from({ length: 8 }, (_, y) => 'M' + (y % 2 === 0 ? (lit ? 'SLLLLLSLLLSS' : 'SlllSSSllSSS') : (lit ? 'SSLLLSSSLLLS' : 'SSSllSSlllSS')) + 'M'),
  'MMMMMMMMMMMMMM',
  '.....MMMM.....',
  '...MMMMMMMM...',
]
const MUG = ['CCCC.', 'CccCC', 'CccC.', 'CCCC.']
// The steam's three looks, rising
const STEAM = [
  ['.V..', '..V.', '.V..', 'V...', '.V..', '..V.'],
  ['..V.', '.V..', 'V...', '.V..', '..V.', '....'],
  ['....', '..V.', '.V..', 'V...', '.V..', '..V.'],
]
// Oak blinking, or asleep: his eyes' white and pupils gone to skin, a line left where they close
const blinking = (rows) => rows.map((row, y) => (y === 7 ? row.replaceAll('e', 's').replaceAll('k', 's') : row))
// His Zs asleep, as a sleeping mon's: small and big in turn, drifting up and out, two at a time
const Z_INKS = { z: 0x6a6ac0 }
const zsOver = (x, y, frame) =>
  [0, 2].map((lag) => {
    const step = (frame + lag) % 4
    const glyph = Math.floor((frame + lag) / 4) % 2 === lag / 2 ? SMALL_Z : BIG_Z
    return stamp(x + step, y - step * 3 - glyph.length, glyph, Z_INKS)
  })

// The look a frame number shows: a blink one frame in BLINK_EVERY, at BLINK_AT, the steam in
// turn, the screen lit every other frame
const BLINK_EVERY = 7
const BLINK_AT = 3
export const labLook = (frame) => ({ blink: frame % BLINK_EVERY === BLINK_AT, steam: frame % STEAM.length, lit: frame % 2 === 0 })

// The trophies on the back wall: the badges in a case, each in its gym's color, an empty slot for
// one to win; the Pokédex's posters under it, bronze, silver, and gold at so many kinds caught, and
// blue with a star once enough are researched; the League's cup and the fossils caught on top of the
// bookshelf; and a gem for each legend caught on the window's sill
const BADGE_INKS = [0x9a9aa2, 0x4aa0e0, 0xf0a030, 0x60c060, 0xe070b0, 0xd0b040, 0xe04030, 0x70a050]
const BADGE = ['.x.', 'xxx', '.x.']
const BADGE_CASE = ['B'.repeat(17), ...block(15, 7, 'b').map((row) => 'B' + row + 'B'), 'B'.repeat(17)]
const CUP = ['yyyyy', '.yyy.', '..y..', '.yyy.']
const FOSSILS = [
  { rows: ['hhh.', 'h.h.', 'hhhh'], colors: { h: 0xc8a060 } },
  { rows: ['.dd.', 'dddd', 'd..d'], colors: { d: 0x8a6a40 } },
  { rows: ['.aa', 'aaa', 'aa.'], colors: { a: 0xe09030 } },
]
const GEM = ['.g.', 'ggg', '.g.']
const LEGEND_INKS = [0x80c8f0, 0xf0d040, 0xf08030, 0xa080c0, 0xf0a0c0]
const POSTER = (mark) => ['ppppp', 'p111p', 'p1' + mark + '1p', 'p111p', 'ppppp']
const POSTER_INKS = [0xc08040, 0xc0c0c8, 0xe0b040]
const SHELF_AT = [118, 9]
const WINDOW_AT = [18, 6]
function trophyStamps(trophies) {
  if (!trophies) return []
  const { badges, champion, fossils, legends, posters, research } = trophies
  return [
    ...badges.flatMap((won, i) => (won ? [stamp(49 + (i % 4) * 4, 7 + Math.floor(i / 4) * 4, BADGE, { x: BADGE_INKS[i] })] : [])),
    stamp(48, 6, BADGE_CASE, INKS),
    ...posters.flatMap((up, i) => (up ? [stamp(49 + (i % 2) * 8, 18 + Math.floor(i / 2) * 7, POSTER('r'), { ...INKS, p: POSTER_INKS[i] })] : [])),
    ...(research ? [stamp(57, 25, POSTER('y'), { ...INKS, p: INKS.n })] : []),
    ...(champion ? [stamp(SHELF_AT[0] + 2, SHELF_AT[1] - CUP.length, CUP, INKS)] : []),
    ...fossils.flatMap((caught, i) => (caught ? [stamp(SHELF_AT[0] + 9 + i * 5, SHELF_AT[1] - 3, FOSSILS[i].rows, FOSSILS[i].colors)] : [])),
    ...legends.flatMap((caught, i) => (caught ? [stamp(WINDOW_AT[0] + 2 + i * 5, WINDOW_AT[1] + WINDOW_SIZE[1] - 1, GEM, { g: LEGEND_INKS[i] })] : [])),
  ]
}

// A mon's first idle frame shrunk to fit most pixels across and down, every so many pixels kept
function shrunk(name, variant, most) {
  const rows = SPRITES[name].variants[variant].idle[0].rows
  const by = Math.max(1, Math.ceil(Math.max(rows.length, rows[0].length) / most))
  return { rows: rows.filter((_, y) => y % by === 0).map((row) => [...row].filter((_, x) => x % by === 0).join('')), colors: COLORS[name][variant] }
}
const lift = (rows) => rows.length - 1 - rows.findLastIndex((row) => /[^.]/.test(row))

// A mon shown as your shiny one is, of the scene's shiny names
const variantIn = (shiny, name) => (shiny.includes(name) ? 'shiny' : 'default')

// The corkboard of the mons he studied, the newest BOARD_MOST: each a photo, a pin over it
export const BOARD_MOST = 8
const BOARD_AT = [68, 4]
const BOARD = ['B'.repeat(46), ...block(44, 26, 'k').map((row) => 'B' + row + 'B'), 'B'.repeat(46)]
const PHOTO = block(9, 9, '1')
function boardStamps(board, shiny) {
  return [
    ...board.slice(0, BOARD_MOST).flatMap((name, i) => {
      if (!SPRITES[name]) return []
      const x = BOARD_AT[0] + 2 + (i % 4) * 11
      const y = BOARD_AT[1] + 3 + Math.floor(i / 4) * 13
      const mon = shrunk(name, variantIn(shiny, name), 7)
      return [stamp(x + 4, y - 1, ['R'], INKS), stamp(x + 1, y + 1, mon.rows, mon.colors), stamp(x, y, PHOTO, INKS)]
    }),
    stamp(...BOARD_AT, BOARD, INKS),
  ]
}

// The aquarium, the terrarium, and the telescope, as the research brings them: a tank of water
// with a stand, its fish your caught Water kinds; a glass case of soil and leaves with your caught
// Grass kinds; and a telescope on its tripod by the window, the back's
const TANK = [26, 15]
const AQUARIUM_AT = [2, 58]
const TERRARIUM_AT = [132, 58]
const STAND = ['T'.repeat(26), ...block(2, 5, 't').map((legs) => legs + '.'.repeat(22) + legs)]
const glass = (fill) => ['C'.repeat(TANK[0]), ...Array.from({ length: TANK[1] - 2 }, (_, y) => 'C' + fill(y) + 'C'), 'C'.repeat(TANK[0])]
const WATER = glass((y) => (y < 2 ? 'g' : y > TANK[1] - 5 ? 'k' : 'a').repeat(TANK[0] - 2))
const SOIL = glass((y) => (y > TANK[1] - 6 ? 'd' : y > TANK[1] - 8 && y % 2 ? 'o' : 'g').repeat(TANK[0] - 2))
const TELESCOPE = ['........KK', '......KKK.', '....KKK...', '..KKKK....', '...KK.....', '...tt.....', '..t..t....', '.t....t...', 't......t..']
const TELESCOPE_AT = [48, 48]
// The tanks in, each placed at its stand's foot, as frontStamps sorts what stands on the floor
function tankPlaces({ growth, shiny, frame }) {
  const tank = (at, fill, mons, swim) => [
    ...mons.flatMap((name, i) => {
      const mon = shrunk(name, variantIn(shiny, name), 9)
      const room = TANK[0] - 2 - mon.rows[0].length
      const step = swim ? (frame + i * 4) % (room * 2) : i * 7
      const x = at[0] + 1 + Math.min(room, step > room ? room * 2 - step : step)
      // Fish at their depths in the water, kept under its surface; the rest on the soil
      const bottom = at[1] + TANK[1] - 2 + lift(mon.rows)
      const y = swim ? Math.min(bottom - mon.rows.length, at[1] + 3 + i * 3) : bottom - mon.rows.length
      return [stamp(x, y, mon.rows, mon.colors)]
    }),
    stamp(...at, fill, INKS),
    stamp(at[0], at[1] + TANK[1], STAND, INKS),
  ]
  const foot = (at) => at[1] + TANK[1] + STAND.length
  return [
    ...(growth.aquarium ? [{ y: foot(AQUARIUM_AT), stamps: tank(AQUARIUM_AT, WATER, growth.aquarium, true) }] : []),
    ...(growth.terrarium ? [{ y: foot(TERRARIUM_AT), stamps: tank(TERRARIUM_AT, SOIL, growth.terrarium, false) }] : []),
  ]
}

// The incubator: a glass dome on a metal base, the Egg in it on a heating pad that glows brighter
// every other frame, a gauge on the base filled as far as the Egg has come to hatching, and a light
// that turns green once it's ready; empty, the dome stands bare. Each upgrade adds to it, by its
// level: a blue lamp, brass feet, a brass rim, a gold star, and a gold dome.
export const INCUBATOR_SIZE = [24, 25]
const DOME_R = 11
const GAUGE = 16
function incubatorStamps(x, y, { egg, share, level }, frame) {
  const [w] = INCUBATOR_SIZE
  const filled = Math.round(Math.min(1, share) * GAUGE)
  const glow = frame % 2 === 0
  const dome = Array.from({ length: DOME_R + 2 }, (_, row) => {
    const half = Math.floor(Math.sqrt(Math.max(0, DOME_R * DOME_R - (DOME_R - row) * (DOME_R - row))))
    const from = 12 - half
    return '.'.repeat(Math.max(0, from)) + (half > 0 ? 'G' + 'g'.repeat(Math.max(0, half * 2 - 2)) + 'G' : '') + '.'.repeat(Math.max(0, w - from - Math.max(2, half * 2)))
  })
  const pad = '.'.repeat(6) + 'h'.repeat(12) + '.'.repeat(6)
  const base = [
    (level >= 3 ? 'y' : 'M').repeat(w),
    'M' + 'm'.repeat(w - 2) + 'M',
    'Mm' + (filled >= GAUGE ? 'LL' : 'rr') + 'm' + (level >= 1 ? 'nn' : 'mm') + 'm'.repeat(w - 13) + (level >= 4 ? 'mym' : 'mmm') + 'mmM',
    'Mm' + 'm'.repeat(w - 8) + (level >= 4 ? 'yyy' : 'mmm') + 'mmM',
    'Mmmm' + 'y'.repeat(filled) + 'b'.repeat(GAUGE - filled) + 'mmmM',
    'Mmmm' + 'y'.repeat(filled) + 'b'.repeat(GAUGE - filled) + 'mmmM',
    'M' + 'm'.repeat(w - 2) + 'M',
    'M'.repeat(w),
  ]
  return [
    ...(egg ? [stamp(x + 9, y + DOME_R + 2 - EGG.length, EGG, eggColors(egg))] : []),
    stamp(x, y + DOME_R + 2, [pad, pad], { h: glow ? 0xf09040 : 0xc06030 }),
    stamp(x, y, dome, level >= 5 ? { ...INKS, G: 0xe0b040 } : INKS),
    ...(level >= 2 ? [stamp(x + 2, y + DOME_R + 12, ['yy', 'yy'], INKS), stamp(x + w - 4, y + DOME_R + 12, ['yy', 'yy'], INKS)] : []),
    stamp(x, y + DOME_R + 4, base, { ...INKS, M: 0x707888, m: 0x9aa2b0, r: 0xc04848, L: 0x60d080, y: 0xf0b040, b: 0x3a3a48 }),
  ]
}
export const INCUBATOR_AT = [38, 70]

// The mon he studies, on his examination table, a magnifier passing over it a step a frame
const MAGNIFIER = ['.CCC..', 'C1..C.', 'C...C.', 'C...C.', '.CCC..', '....c.', '.....c']
const EXAM_TABLE = ['T'.repeat(30), 't'.repeat(30), ...block(2, 5, 't').map((legs) => '..' + legs + '.'.repeat(22) + legs + '..')]
export const EXAM_AT = [102, 88]
const SPECIMEN_MOST = 22
function specimenStamps({ name, variant }, frame) {
  if (!SPRITES[name]) return []
  const mon = shrunk(name, variant, SPECIMEN_MOST)
  const width = mon.rows[0].length
  const x = EXAM_AT[0] + Math.round((30 - width) / 2)
  const top = EXAM_AT[1] - mon.rows.length + lift(mon.rows)
  const glassX = x + Math.round(((frame % 3) * Math.max(0, width - MAGNIFIER[0].length)) / 2)
  return [stamp(glassX, top + Math.round(mon.rows.length / 3), MAGNIFIER, INKS), stamp(x, top, mon.rows, mon.colors), stamp(...EXAM_AT, EXAM_TABLE, INKS)]
}

// Where the furniture stands on the floor
const BALL_TABLE_AT = [20, 50]
const DESK_AT = [92, 50]

// The back layer: what changes only with the hour, the weather, a trophy, a growth, or a new photo
// on the board
function backStamps(scene) {
  return [
    ...boardStamps(scene.board, scene.shiny),
    ...trophyStamps(scene.trophies),
    ...(scene.growth.telescope ? [stamp(...TELESCOPE_AT, TELESCOPE, INKS)] : []),
    ...[0, 7, 14].map((x) => stamp(BALL_TABLE_AT[0] + 3 + x, BALL_TABLE_AT[1] - BALL.length, BALL, INKS)),
    stamp(...BALL_TABLE_AT, TABLE, INKS),
    stamp(DESK_AT[0] + 3, DESK_AT[1] - 12, MONITOR(false), INKS),
    stamp(...DESK_AT, TABLE, INKS),
    stamp(...SHELF_AT, BOOKSHELF, INKS),
    stamp(...WINDOW_AT, windowRows(scene), windowInks(scene.sky)),
    stamp(0, 0, ROOM, INKS),
  ]
}
// Someone standing at their feet's row: Oak, a visitor, or a mon of your team come by
function personStamps(who, { frame, shiny }) {
  if (who.mon) {
    if (!SPRITES[who.mon]) return []
    const mon = shrunk(who.mon, variantIn(shiny, who.mon), 20)
    return [stamp(who.x, who.y - mon.rows.length + lift(mon.rows), mon.rows, mon.colors)]
  }
  const art = bigNpcArt(who.npc)
  const asleep = who.nap || (who.npc === 'oak' && labLook(frame).blink)
  const bob = who.walking && frame % 2 ? 1 : 0
  return [
    ...(who.nap ? zsOver(who.x + 18, who.y - art.rows.length, frame) : []),
    stamp(who.x, who.y - art.rows.length - bob, asleep ? blinking(art.rows) : art.rows, art.colors),
  ]
}
// The front layer: what moves, and what stands on the floor among it, nearest first, so it's drawn
// over what's behind it
function frontStamps(scene) {
  const { frame } = scene
  const look = labLook(frame)
  const placed = [
    ...[scene.oak, ...(scene.visitor ? [scene.visitor] : [])].map((who) => ({ y: who.y, stamps: personStamps(who, scene) })),
    ...(scene.incubator ? [{ y: INCUBATOR_AT[1] + INCUBATOR_SIZE[1], stamps: incubatorStamps(...INCUBATOR_AT, scene.incubator, frame) }] : []),
    ...(scene.specimen ? [{ y: EXAM_AT[1] + EXAM_TABLE.length, stamps: specimenStamps(scene.specimen, frame) }] : []),
    ...tankPlaces(scene),
  ].toSorted((a, b) => b.y - a.y)
  return [
    ...placed.flatMap((one) => one.stamps),
    stamp(DESK_AT[0] + 17, DESK_AT[1] - 4, MUG, INKS),
    stamp(DESK_AT[0] + 18, DESK_AT[1] - 11, STEAM[look.steam], INKS),
    stamp(DESK_AT[0] + 3, DESK_AT[1] - 12, MONITOR(look.lit), INKS),
    ...shootingStar(scene),
  ]
}

// The three layers as SVG, each kept once made, up to KEPT_MOST of each: the back, the front, and
// the light, a tint at dusk, dawn, and night, or none by day. The front's looks come round every
// LOOKS_EVERY frames, as the steam, the screen, the shooting star, and his Zs asleep do, his blink
// kept apart; its fish swim on without, so with an aquarium in each frame is its own.
const KEPT_MOST = 200
const LOOKS_EVERY = 120
const backs = new Map()
const fronts = new Map()
const kept = (made, key, make) => {
  if (!made.has(key)) {
    if (made.size >= KEPT_MOST) made.clear()
    made.set(key, make())
  }
  return made.get(key)
}
const LIGHTS = { night: ['#0a1030', 0.38], dawn: ['#ff9a40', 0.12], dusk: ['#ff9a40', 0.12] }
export function labRoom(scene) {
  const backKey = JSON.stringify([scene.sky, scene.rain, scene.board, scene.shiny, scene.trophies, scene.growth.telescope])
  const frame = scene.growth.aquarium?.length ? scene.frame : scene.frame % LOOKS_EVERY
  const frontKey = JSON.stringify([labLook(scene.frame), frame, scene.oak, scene.visitor, scene.incubator, scene.specimen, scene.growth, scene.shiny, scene.sky, scene.rain])
  const light = LIGHTS[scene.sky]
  return { back: kept(backs, backKey, () => stampsSvg(backStamps(scene), W, H)), front: kept(fronts, frontKey, () => stampsSvg(frontStamps(scene), W, H)), light: light ? '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '"><rect width="' + W + '" height="' + H + '" fill="' + light[0] + '" opacity="' + light[1] + '"/></svg>' : null }
}

// The stations Oak walks between, at his feet's row and his left, the growths' only once they're in
export const STATIONS = {
  desk: [94, 66],
  balls: [22, 64],
  board: [76, 62],
  incubator: [64, 92],
  exam: [80, 94],
  aquarium: [24, 84],
  terrarium: [112, 84],
  telescope: [56, 64],
}
