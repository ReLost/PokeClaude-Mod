// Professor Oak's lab as the Lab tab's picture, a room seen from above and in front, LAB_SIZE
// pixels: a back wall with the window, his research map and posters, the corkboard of the mons he
// studied, and the bookshelf; side walls going in; and a plank floor with his stations: the table
// with three Poké Balls, his desk with its PC and a mug of coffee, the incubator with its helpers
// from your Box, the examination table, and as the research grows the aquarium, the terrarium, and
// the telescope. Oak walks between them, a visitor drops by now and then, and the window shows the
// hour and the weather.
// It's drawn as a back layer that changes slowly, a front layer of what moves, and a light over
// both at night; each is kept once made. play/labroom.js moves the scene; this draws it.

import { KURT_BALLS } from './apricorns.js'
import { stamp } from './art.js'
import { EGG, eggColors } from './egg.js'
import { SPRITES } from './frames.js'
import { bigNpcArt } from './npc-art.js'
import { KANTO_ROUTES } from './routes.js'
import { block, kept, lift, lightSvg, MONITOR, ROOM, ROOM_INKS, ROOM_SIZE, shrunk, windowInks, windowRows, zsOver } from './rooms.js'
import { stampsSvg } from './svg.js'
import { glassColors } from './glass.js'
import { PAPER, SKETCH_INKS, sketchRows } from './sketch-art.js'

export const LAB_SIZE = ROOM_SIZE
const [W, H] = LAB_SIZE
// The Lab's inks, the room's and its own
const INKS = ROOM_INKS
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

// The mug on his desk
const MUG = ['CCCC.', 'CccCC', 'CccC.', 'CCCC.']
// The steam's three looks, rising
const STEAM = [
  ['.V..', '..V.', '.V..', 'V...', '.V..', '..V.'],
  ['..V.', '.V..', 'V...', '.V..', '..V.', '....'],
  ['....', '..V.', '.V..', 'V...', '.V..', '..V.'],
]
// Oak blinking, or asleep: his eyes' white and pupils gone to skin, a line left where they close
const blinking = (rows) => rows.map((row, y) => (y === 7 ? row.replaceAll('e', 's').replaceAll('k', 's') : row))
// The look a frame number shows: a blink one frame in BLINK_EVERY, at BLINK_AT, the steam in
// turn, the screen lit every other frame
const BLINK_EVERY = 7
const BLINK_AT = 3
export const labLook = (frame) => ({ blink: frame % BLINK_EVERY === BLINK_AT, steam: frame % STEAM.length, lit: frame % 2 === 0 })

// His research on the back wall: a map of Kanto, a pin at a place for every RESEARCH_PER_PIN kinds
// researched, in the journey's order; and his rating of your Pokédex as posters under it, bronze,
// silver, and gold at so many kinds caught, and blue with a star once enough are researched; from
// 1.4.7, once every ball of Kurt's rests in your Box, a ball rack under the window, his seven balls
// on it. Your trophies, the badges, the cup, the fossils, and the legends, stand in your room.
export const RESEARCH_PER_PIN = 6
const MAP_SIZE = [17, 9]
const POSTER = (mark) => ['ppppp', 'p111p', 'p1' + mark + '1p', 'p111p', 'ppppp']
const POSTER_INKS = [0xc08040, 0xc0c0c8, 0xe0b040]
const SHELF_AT = [118, 9]
const WINDOW_AT = [18, 6]
function researchMap(researched) {
  const [w, h] = MAP_SIZE
  const pins = new Set(KANTO_ROUTES.slice(0, Math.floor(researched / RESEARCH_PER_PIN)).map(({ at: [x, y] }) => 1 + Math.round((x * (w - 3)) / 100) + ',' + (1 + Math.round((y * (h - 3)) / 100))))
  return Array.from({ length: h }, (_, y) =>
    Array.from({ length: w }, (_, x) => (y === 0 || y === h - 1 || x === 0 || x === w - 1 ? 'B' : pins.has(x + ',' + y) ? 'R' : x + y < 5 || x > w - 4 + (y % 2) ? 'a' : 'o')).join(''),
  )
}
const RACK_AT = [14, 31]
const RACK = ['p'.repeat(36), 'q'.repeat(36), '.qq' + '.'.repeat(30) + 'qq.', '..q' + '.'.repeat(30) + 'q..']
const RACK_INKS = { p: 0xb07840, q: 0x7a5028 }
const RACK_BALL = ['.tt.', 'tmmt', 'zzzz', '.ww.']
function rackStamps() {
  const [x, y] = RACK_AT
  return [
    ...KURT_BALLS.map((ball, i) => stamp(x + 1 + i * 5, y, RACK_BALL, { t: ball.top, m: ball.mark, z: 0x313131, w: 0xf4f4f8 })),
    stamp(x, y + RACK_BALL.length, RACK, RACK_INKS),
  ]
}
// From 1.5.2, once you've worn out the Crystal Onix, a glass figurine of it atop his bookshelf
const FIGURINE_MOST = 9
const FIGURINE_X = SHELF_AT[0] + 15
function figurine() {
  const { rows, colors } = shrunk('onix', 'default', FIGURINE_MOST)
  const shown = rows.slice(0, rows.length - lift(rows))
  return { at: [FIGURINE_X, SHELF_AT[1] - shown.length], rows: shown, colors: glassColors(colors) }
}
const figureBox = () => {
  const { at, rows } = figurine()
  return [...at, rows[0].length, rows.length]
}
function trophyStamps(trophies) {
  if (!trophies) return []
  const { posters, research, researched, rack, crystal } = trophies
  const glass = crystal ? figurine() : null
  return [
    ...(rack ? rackStamps() : []),
    ...(glass ? [stamp(...glass.at, glass.rows, glass.colors)] : []),
    stamp(48, 6, researchMap(researched), INKS),
    ...posters.flatMap((up, i) => (up ? [stamp(49 + (i % 2) * 8, 18 + Math.floor(i / 2) * 7, POSTER('r'), { ...INKS, p: POSTER_INKS[i] })] : [])),
    ...(research ? [stamp(57, 25, POSTER('y'), { ...INKS, p: INKS.n })] : []),
  ]
}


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

// The incubator's helpers from your Box beside it, at its foot, each as big as its sprite up to
// HELPER_MOST: the Fire mon on its left, breathing a flame at the dome, and the Electric mon on its
// right, a spark jumping at it, each a frame bigger, the next smaller
const HELPER_MOST = 32
const FLAME = { a: 0xf08030, b: 0xf8d048, c: 0xd04020 }
const FLAMES = [['...b.', '..bb.', '.aab.', 'caab.', '.ca..'], ['.....', '..b..', '.ab..', 'caab.', '.ca..']]
const SPARK = { y: 0xf8e048, w: 0xfffff0 }
const SPARKS = [['...y.', '..yw.', '.yyy.', '..wy.', '..y..'], ['.....', '.....', '...y.', '..y..', '...y.']]
function helperStamps({ role, name, variant }, frame) {
  if (!SPRITES[name]) return []
  const mon = shrunk(name, variant, HELPER_MOST)
  const [x0, y0] = INCUBATOR_AT
  const x = role === 'fire' ? x0 - mon.rows[0].length : x0 + INCUBATOR_SIZE[0]
  const top = y0 + INCUBATOR_SIZE[1] - mon.rows.length + lift(mon.rows)
  const glow = role === 'fire' ? stamp(x0 - 1, y0 + 9, FLAMES[frame % 2], FLAME) : stamp(x0 + 19, y0 + 9, SPARKS[frame % 2], SPARK)
  return [glow, stamp(x, top, mon.rows, mon.colors)]
}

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
    stamp(...WINDOW_AT, windowRows({ sky: scene.sky, rain: scene.rain, moon: scene.growth.telescope }), windowInks(scene.sky)),
    stamp(0, 0, ROOM, INKS),
  ]
}
// What someone standing is drawn as: a mon of your team come by, shrunk, or a person's big art
const personArt = (who, shiny) => (who.mon ? shrunk(who.mon, variantIn(shiny, who.mon), 20) : bigNpcArt(who.npc))
// Someone standing at their feet's row: Oak, a visitor, or a mon of your team come by
function personStamps(who, { frame, shiny }) {
  if (who.mon) {
    if (!SPRITES[who.mon]) return []
    const mon = personArt(who, shiny)
    return [stamp(who.x, who.y - mon.rows.length + lift(mon.rows), mon.rows, mon.colors)]
  }
  const art = personArt(who, shiny)
  const asleep = who.nap || (who.npc === 'oak' && labLook(frame).blink)
  const bob = who.walking && frame % 2 ? 1 : 0
  return [
    ...(who.nap ? zsOver(who.x + 18, who.y - art.rows.length, frame) : []),
    stamp(who.x, who.y - art.rows.length - bob, asleep ? blinking(art.rows) : art.rows, art.colors),
  ]
}
// The front layer: what moves, and what stands on the floor among it, nearest first, so it's drawn
// over what's behind it
const HELPERS_Y = INCUBATOR_AT[1] + INCUBATOR_SIZE[1] - 4
// From 1.5.3, Tracey at his easel by the back wall's right once he's at the lab, his latest
// sketch on it, shrunk to its board, or the board bare before his first
const EASEL_AT = [119, 58]
const EASEL_BOARD = [16, 13]
const EASEL_LEGS = ['.w............w.', '.w............w.', '.w.....w......w.', 'w......w.......w', 'w......w.......w', 'w......w.......w', 'w......w.......w']
const EASEL_INKS = { w: 0x8a5a30, P: PAPER }
const EASEL_SKETCH_MOST = 11
const TRACEY_X = EASEL_AT[0] + EASEL_BOARD[0] + 1
const easelTop = () => EASEL_AT[1] - EASEL_LEGS.length - EASEL_BOARD[1]
function easelSketch(name) {
  const rows = sketchRows(name)
  const by = Math.max(1, Math.ceil(Math.max(rows.length, rows[0].length) / EASEL_SKETCH_MOST))
  const shown = rows.filter((_, y) => y % by === 0).map((row) => [...row].filter((_, x) => x % by === 0).join(''))
  const x = EASEL_AT[0] + Math.floor((EASEL_BOARD[0] - shown[0].length) / 2)
  return stamp(x, easelTop() + Math.floor((EASEL_BOARD[1] - shown.length) / 2), shown, SKETCH_INKS)
}
function traceyStamps({ sketch }) {
  const tracey = bigNpcArt('tracey')
  const board = Array.from({ length: EASEL_BOARD[1] }, () => 'P'.repeat(EASEL_BOARD[0]))
  return [
    stamp(TRACEY_X, EASEL_AT[1] - tracey.rows.length, tracey.rows, tracey.colors),
    ...(sketch && SPRITES[sketch] ? [easelSketch(sketch)] : []),
    stamp(EASEL_AT[0], easelTop(), board, EASEL_INKS),
    stamp(EASEL_AT[0], EASEL_AT[1] - EASEL_LEGS.length, EASEL_LEGS, EASEL_INKS),
  ]
}
// The easel and Tracey as a box, for the pointer
function traceyBox() {
  const { rows } = bigNpcArt('tracey')
  return [EASEL_AT[0], EASEL_AT[1] - rows.length, TRACEY_X + rows[0].length - EASEL_AT[0], rows.length]
}

function frontStamps(scene) {
  const { frame } = scene
  const look = labLook(frame)
  const placed = [
    ...[scene.oak, ...(scene.visitor ? [scene.visitor] : [])].map((who) => ({ y: who.y, stamps: personStamps(who, scene) })),
    ...(scene.incubator ? [{ y: INCUBATOR_AT[1] + INCUBATOR_SIZE[1], stamps: incubatorStamps(...INCUBATOR_AT, scene.incubator, frame) }] : []),
    // The helpers beside the incubator, behind Oak at it and a visitor passing
    ...(scene.incubator ? (scene.helpers ?? []).map((helper) => ({ y: HELPERS_Y, stamps: helperStamps(helper, frame) })) : []),
    ...(scene.specimen ? [{ y: EXAM_AT[1] + EXAM_TABLE.length, stamps: specimenStamps(scene.specimen, frame) }] : []),
    ...(scene.tracey ? [{ y: EASEL_AT[1], stamps: traceyStamps(scene.tracey) }] : []),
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
const LOOKS_EVERY = 120
const backs = new Map()
const fronts = new Map()
export function labRoom(scene) {
  const backKey = JSON.stringify([scene.sky, scene.rain, scene.board, scene.shiny, scene.trophies, scene.growth.telescope])
  const frame = scene.growth.aquarium?.length ? scene.frame : scene.frame % LOOKS_EVERY
  const frontKey = JSON.stringify([labLook(scene.frame), frame, scene.oak, scene.visitor, scene.incubator, scene.helpers, scene.specimen, scene.tracey, scene.growth, scene.shiny, scene.sky, scene.rain])
  return { back: kept(backs, backKey, () => stampsSvg(backStamps(scene), W, H)), front: kept(fronts, frontKey, () => stampsSvg(frontStamps(scene), W, H)), light: lightSvg(scene.sky) }
}

// What a pointer may rest on in the scene, each as a box, x, y, width and height, those in front
// first, as the first box the pointer is in takes it: each photo on the corkboard by its place, the
// telescope, the incubator, the mon on the examination table, the tanks, the desk, the table of Poké
// Balls, the Crystal Onix's figurine, Tracey at his easel, the bookshelf, the ball rack once it hangs, his map and posters, and the rest of the corkboard
export function labSpots(scene) {
  // Oak and a visitor first, as they stand in front of the stations
  const people = [['oak', scene.oak], ['visitor', scene.visitor]].filter(([, who]) => who && (!who.mon || SPRITES[who.mon])).map(([thing, who]) => {
    const { rows } = personArt(who, scene.shiny)
    return { thing, box: [who.x, who.y - rows.length, rows[0].length, rows.length] }
  })
  const photos = scene.board.slice(0, BOARD_MOST).flatMap((name, i) => (SPRITES[name] ? [{ thing: 'photo', photo: i, box: [BOARD_AT[0] + 2 + (i % 4) * 11, BOARD_AT[1] + 2 + Math.floor(i / 4) * 13, PHOTO[0].length, PHOTO.length + 1] }] : []))
  const tank = (at) => [...at, TANK[0], TANK[1] + STAND.length]
  return [
    ...people,
    ...photos,
    ...(scene.growth.telescope ? [{ thing: 'telescope', box: [...TELESCOPE_AT, TELESCOPE[0].length, TELESCOPE.length] }] : []),
    ...(scene.incubator ? [{ thing: 'incubator', box: [...INCUBATOR_AT, ...INCUBATOR_SIZE] }] : []),
    ...(scene.specimen ? [{ thing: 'exam', box: [EXAM_AT[0], EXAM_AT[1] - SPECIMEN_MOST, EXAM_TABLE[0].length, SPECIMEN_MOST + EXAM_TABLE.length] }] : []),
    ...(scene.growth.aquarium ? [{ thing: 'aquarium', box: tank(AQUARIUM_AT) }] : []),
    ...(scene.growth.terrarium ? [{ thing: 'terrarium', box: tank(TERRARIUM_AT) }] : []),
    { thing: 'desk', box: [DESK_AT[0], DESK_AT[1] - 12, TABLE[0].length, TABLE.length + 12] },
    { thing: 'balls', box: [BALL_TABLE_AT[0], BALL_TABLE_AT[1] - BALL.length, TABLE[0].length, TABLE.length + BALL.length] },
    ...(scene.trophies?.crystal ? [{ thing: 'crystal', box: figureBox() }] : []),
    ...(scene.tracey ? [{ thing: 'tracey', box: traceyBox() }] : []),
    { thing: 'shelf', box: [...SHELF_AT, BOOKSHELF[0].length, BOOKSHELF.length] },
    ...(scene.trophies?.rack ? [{ thing: 'rack', box: [...RACK_AT, RACK[0].length, RACK_BALL.length + RACK.length] }] : []),
    ...(scene.trophies ? [{ thing: 'wall', box: [48, 6, MAP_SIZE[0], 26] }] : []),
    { thing: 'board', box: [...BOARD_AT, BOARD[0].length, BOARD.length] },
  ]
}

// The stations Oak walks between, at his feet's row and his left, the growths' only once they're in
export const STATIONS = {
  desk: [94, 66],
  balls: [22, 64],
  board: [76, 62],
  incubator: [88, 92],
  exam: [80, 94],
  aquarium: [24, 84],
  terrarium: [112, 84],
  telescope: [56, 64],
}
