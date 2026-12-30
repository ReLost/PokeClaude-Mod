// Your room in Pallet Town as the Room tab's picture, ROOM_SIZE pixels, as Professor Oak's Lab is
// drawn: the door to the stairs, the window with the season in it, posters, a shelf of plushes, a
// wardrobe; the TV on its cabinet with the day's show and a console, the PC on its desk, the bed in
// its bedding, a rug, the Pokédex's bookcase, a berry bush as grown as your garden, the day's
// happening, and your trophies: the badges, the League's cup, the fossils, and the legends caught.
// Your trainer, your mon on show about the room, your party mons resting, and now and then Mom, in
// the doorway, and her snack on the desk; the couriers' perch and mailbox in the corner by the bed,
// as courier-art.js draws them. The decorations are the ones you earned, as roomdecor.js
// tells; play/roompane.js puts the scene together; this draws it.

import { BIG_Z, SMALL_Z, stamp } from './art.js'
import { SPRITES } from './frames.js'
import { bigNpcArt } from './npc-art.js'
import { sleepingFrame } from './sprites.js'
import { BIG_TRAINER_SIZE, shade, TYPE_COLORS, trainerStamps } from './trainer-art.js'
import { ORNAMENTS } from './ruinsdig.js'
import { necklaceStamps } from './island-art.js'
import { BADGE, BADGE_INKS, block, CUP, FLOOR_INKS, kept, lift, lightSvg, MONITOR, ROOM_INKS, ROOM_SIZE, roomRows, shrunk, WALL_INKS, WINDOW_SIZE, windowInks, windowRows, zsOver } from './rooms.js'
import { stampsSvg } from './svg.js'
import { TRUCK_PHOTO, TRUCK_PHOTO_INKS } from './truck-art.js'
import { perchBoxes, perchStamps } from './courier-art.js'

const [W, H] = ROOM_SIZE
const INKS = { ...ROOM_INKS, x: 0xf0f0f0, X: 0xd8d8e0, Q: 0xc84040, q: 0xa03030, u: 0x3a6aa0, Y: 0xf0d060, E: 0xf4a0c8, O: 0xe8802a, j: 0x7a3a12, A: 0xe0c4a8, D: 0xc4a484, H: 0x8a3ab8, I: 0xf06898, s: 0xd8c890 }

// The furniture
const DOOR = ['B'.repeat(24), ...block(22, 36, 'd').map((row) => 'B' + row + 'B')]
const WARDROBE = ['B'.repeat(14), ...Array.from({ length: 32 }, (_, y) => 'B' + (y === 14 ? 'TTTTyTTyTTTT' : 'TTTTTtTTTTTT') + 'B'), 'B'.repeat(14)]
const SHELF = ['T'.repeat(56), 't'.repeat(56)]
const TV = (lit) => ['M'.repeat(20), ...Array.from({ length: 11 }, () => 'MM' + (lit ? 'G' : 'S').repeat(16) + 'MM'), 'M'.repeat(20), '.......MMMMMM.......']
const CABINET = ['B'.repeat(24), ...block(22, 8, 'T').map((row) => 'B' + row + 'B'), 'B'.repeat(24)]
const DESK = ['T'.repeat(26), 't'.repeat(26), ...block(2, 10, 't').map((legs) => legs + '.'.repeat(22) + legs)]
const LAMP = ['..YYYY..', '.YYYYYY.', 'YYYYYYYY', '...dd...', '...dd...', '..dddd..']
const BED = [
  'B'.repeat(36),
  'B' + 'b'.repeat(34) + 'B',
  'B' + 'b'.repeat(34) + 'B',
  'B'.repeat(36),
  ...Array.from({ length: 8 }, (_, y) => 'B' + (y < 4 ? 'x'.repeat(9) + 'XXX' : y === 4 ? 'X'.repeat(12) : 'x'.repeat(12)) + [...'Q'.repeat(22)].map((c, x) => ((x === 5 || x === 13) && y % 3 === 2 ? 'q' : c)).join('') + 'B'),
  'B' + 'q'.repeat(34) + 'B',
  'B'.repeat(36),
  'BB' + '.'.repeat(32) + 'BB',
  'BB' + '.'.repeat(32) + 'BB',
]
const POT = ['.dddddd.', '.dddddd.', '..dddd..']
const BUSH = ['..oooo..', '.oooroo.', 'oooooooo', 'oroooroo', '.oooooo.']
// The bush by the garden's stage: bare soil, a sprout, a bush, in flower, and ripe, its berries in
// the ripe berry's color
const BUSHES = [
  ['........', '........', '........', '........', '..kkkk..'],
  ['........', '........', '...o....', '...oo...', '....o...'],
  ['........', '..oooo..', '.oooooo.', 'oooooooo', '.oooooo.'],
  ['..oEoo..', '.oooooE.', 'oEoooooo', 'ooooEooo', '.oooooo.'],
  BUSH,
]
const BUSH_AT = [44, 78]
const bushStamps = ({ stage, berry }) => [stamp(...BUSH_AT, BUSHES[stage], { ...INKS, ...(berry ? { r: berry } : {}) }), stamp(BUSH_AT[0], BUSH_AT[1] + 5, POT, INKS)]
// The Pokédex's bookcase in the front left corner: two shelves of DEX_SLOTS spines each, a spine
// for every so many kinds caught, in its kind's first type's color, by turns taller and shorter
const DEX_CASE_AT = [16, 62]
export const DEX_SLOTS = 22
const DEX_CASE = ['B'.repeat(DEX_SLOTS + 2), ...Array.from({ length: 21 }, (_, y) => 'B' + (y === 10 || y === 20 ? 'T' : 'b').repeat(DEX_SLOTS) + 'B'), 'BB' + '.'.repeat(DEX_SLOTS - 2) + 'BB']
// The volumes at the lower shelf's right end, as tall as the tall books, the books stopping short
// of them: Mom's card binder, once sent, last, and your herbarium, once complete, before it
const VOLUMES = {
  herbarium: { rows: ['ggg', 'gfg', 'ggg', 'ggg', 'gfg', 'gfg', 'ggg', 'ggg'], inks: { g: 0x3f8f45, f: 0xe8d070 } },
  binder: { rows: ['ccc', 'cwc', 'cwc', 'ccc', 'ccc', 'cwc', 'ccc', 'ccc'], inks: { c: 0x3a5cc0, w: 0xf0e8d0 } },
}
const VOLUME_WIDTH = 3
const shelfVolumes = (scene) => Object.keys(VOLUMES).filter((volume) => scene[volume])
const volumeAt = (volumes, i) => [DEX_CASE_AT[0] + 1 + DEX_SLOTS - VOLUME_WIDTH * (volumes.length - i), DEX_CASE_AT[1] + 12]
const volumeStamps = (scene) => shelfVolumes(scene).map((volume, i, volumes) => stamp(...volumeAt(volumes, i), VOLUMES[volume].rows, VOLUMES[volume].inks))
// The books the bookcase has room for, so many volumes taking the last few slots of its lower shelf
export const bookRoom = (volumes) => DEX_SLOTS * 2 - volumes * VOLUME_WIDTH
const spineStamps = (books, volumes) =>
  books.slice(0, bookRoom(volumes)).map((color, i) => {
    const tall = i % 3 === 0 ? 8 : 7
    return stamp(DEX_CASE_AT[0] + 1 + (i % DEX_SLOTS), DEX_CASE_AT[1] + 1 + Math.floor(i / DEX_SLOTS) * 10 + 9 - tall, block(1, tall, 'X'), { X: color })
  })
// The bedding: red as it comes, or a type's colors, its pattern a shade darker
const beddingInks = (bedding) => (TYPE_COLORS[bedding] ? { ...INKS, Q: TYPE_COLORS[bedding], q: shade(TYPE_COLORS[bedding]) } : INKS)
// The day's show on the TV's screen: its mon, small, in the middle of a lit screen; or, once a
// Porygon is caught, the card of the episode that will not air: Porygon asleep on a still dark blue
// screen, its Zs over it, nothing on it moving or flashing
const SCREEN_AT = [44, 27]
const SCREEN = [16, 11]
export const PORYGON_CARD = 'porygon-card'
const CARD_INKS = { n: 0x24346e, z: 0xb8c4e8 }
function cardStamps() {
  const mon = shrunk('porygon', 'default', 8, sleepingFrame('porygon', 'idle', 'default'))
  return [
    stamp(SCREEN_AT[0] + 2, SCREEN_AT[1] + SCREEN[1] - mon.rows.length + lift(mon.rows), mon.rows, mon.colors),
    stamp(SCREEN_AT[0] + SCREEN[0] - 5, SCREEN_AT[1] + 1, BIG_Z, CARD_INKS),
    stamp(SCREEN_AT[0] + SCREEN[0] - 7, SCREEN_AT[1] + 6, SMALL_Z, CARD_INKS),
    stamp(...SCREEN_AT, block(SCREEN[0], SCREEN[1], 'n'), CARD_INKS),
  ]
}
const tvStamps = (tv) => {
  if (tv === PORYGON_CARD) return cardStamps()
  if (!tv || !SPRITES[tv]) return []
  const mon = shrunk(tv, 'default', 10)
  return [stamp(SCREEN_AT[0] + Math.floor((SCREEN[0] - mon.rows[0].length) / 2), SCREEN_AT[1] + SCREEN[1] - mon.rows.length + lift(mon.rows), mon.rows, mon.colors)]
}
// The day's happening in the room: the winter's tree, Halloween's pumpkins, Valentine's hearts,
// New Year's fireworks and Programmers' Day's bits in the window, a Pikachu balloon on Pokémon Day,
// the posters upside down on April Fools', a plate of pączki on Fat Thursday, a bucket on Dyngus
// Day, toy blocks on Children's Day, and your birthday's cake
const TREE = ['.....y.....', '....ooo....', '...ooroo...', '....ooo....', '...ooooo...', '..oonoooo..', '...ooooo...', '..ooooroo..', '.ooooooooo.', '..oyoooono.', '.ooooooooo.', 'ooooroooooo', '....jjj....', '....jjj....', '...TTTTT...']
const PUMPKIN = ['...l..', '.OOOO.', 'OKOOKO', 'OOOOOO', 'OKKKKO', '.OOOO.']
const HEART = ['E.E', 'EEE', '.E.']
const BALLOON = ['y...y', 'yyyyy', 'yKyKy', 'yyryy', '.yyy.', '..K..', '..K..', '..K..', '..K..', '..K..', '..K..']
const PLATE = ['.jOjOj.', 'XXXXXXX', '.XXXXX.']
const BUCKET = ['VaaaaV', 'VaaaaV', '.VVVV.', '.VVVV.']
const PUDDLE = ['..aaaa..', 'aaaaaaaa']
const BLOCKS = ['..nn...', '..nn...', 'rryy...', 'rryy...']
const CAKE = ['..y...', '..R...', 'xEEEEx', 'xxxxxx', 'EEEEEE']
const SPARKS = { 'New Year': ['R', 'y', 'n', 'E'], "Programmers' Day": ['L', 'l'] }
const SPARK_AT = [[5, 4], [20, 6], [9, 15], [23, 16], [3, 10], [17, 2], [12, 8], [24, 10]]
export const EVENT_PROPS = {
  Winter: { at: [124, 74], rows: TREE },
  Halloween: { at: [128, 86], rows: PUMPKIN, more: [[138, 87]] },
  "Valentine's Day": { at: [44, 0], rows: HEART, more: [[52, 1], [60, 0]] },
  'Pokémon Day': { at: [84, 30], rows: BALLOON },
  'Fat Thursday': { at: [90, 43], rows: PLATE },
  'Dyngus Day': { at: [136, 82], rows: BUCKET, under: { at: [133, 89], rows: PUDDLE } },
  "Children's Day": { at: [100, 88], rows: BLOCKS },
  Birthday: { at: [90, 41], rows: CAKE },
}
const eventStamps = (event, curtains, sandwich) => {
  const sparks = (curtains ? [] : (SPARKS[event] ?? [])).flatMap((ink, i) => SPARK_AT.filter((_, k) => k % SPARKS[event].length === i).map(([x, y]) => stamp(WINDOW_AT[0] + x, WINDOW_AT[1] + y, ['.' + ink + '.', ink + ink + ink, '.' + ink + '.'], INKS)))
  const prop = deskProp(event, sandwich)
  if (!prop) return sparks
  return [...sparks, ...[prop.at, ...(prop.more ?? [])].map((at) => stamp(...at, prop.rows, INKS)), ...(prop.under ? [stamp(...prop.under.at, prop.under.rows, INKS)] : [])]
}
// The season in the window, drifting down two or three pixels a step: snowflakes in winter, blossoms
// in spring, falling leaves in autumn, none in summer, nor while it rains; the rain falling three or
// four pixels a step. A step is every WEATHER_FRAMES frames, on the frames a hop draws the room anew
// anyway, your mon's or your party's resting, as each change sends the whole tab again. Kept off the window's bars, and gone behind drawn curtains
const WEATHER_FRAMES = 3
const weatherStep = (frame) => Math.floor(frame / WEATHER_FRAMES)
const SEASON_SPECKS = { winter: ['1', '1'], spring: ['E', '1'], autumn: ['O', 'r'] }
const SPECK_AT = [[4, 3], [11, 7], [19, 4], [24, 8], [6, 14], [16, 13], [22, 17], [9, 19], [2, 8], [18, 9]]
// The pane over the sill: the gems' row and below kept clear of the weather
const GEM_ROW = WINDOW_SIZE[1] - 2
const PANE_ROWS = GEM_ROW - 1
// The rain's lines repeat every 7 rows: it falls four of their spans in LOOKS_EVERY frames
const RAIN_SPAN = 28
const onBar = (x, y) => x === 0 || y === 0 || x === WINDOW_SIZE[0] - 1 || y === WINDOW_SIZE[1] - 1 || x === WINDOW_SIZE[0] / 2 || y === WINDOW_SIZE[1] / 2
function weatherStamps({ season, rain, curtains }, frame) {
  if (curtains) return []
  const turn = weatherStep(frame % LOOKS_EVERY)
  // How far it has fallen by this step, whole spans over the steps LOOKS_EVERY holds, so the last
  // step leads on to the first
  const fallen = (span) => Math.floor((turn * span) / (LOOKS_EVERY / WEATHER_FRAMES))
  if (rain) {
    const rows = Array.from({ length: WINDOW_SIZE[1] }, (_, y) => Array.from({ length: WINDOW_SIZE[0] }, (_, x) => (!onBar(x, y) && y <= PANE_ROWS && (x + (y - fallen(RAIN_SPAN)) * 2) % 7 === 0 ? 'V' : '.')).join(''))
    return [stamp(...WINDOW_AT, rows, INKS)]
  }
  if (!SEASON_SPECKS[season]) return []
  return SPECK_AT.flatMap(([x, y], i) => {
    const down = 1 + ((y - 1 + fallen(PANE_ROWS)) % PANE_ROWS)
    const across = x + ((turn + i) % 2)
    return onBar(across, down) ? [] : [stamp(WINDOW_AT[0] + across, WINDOW_AT[1] + down, [SEASON_SPECKS[season][i % 2]], INKS)]
  })
}
// The curtains: gathered at the window's sides, or drawn over it
const CURTAIN_OPEN = block(3, WINDOW_SIZE[1] + 2, 'A').map((row, y) => (y % 3 === 1 ? 'ADA' : row))
const CURTAIN_DRAWN = Array.from({ length: WINDOW_SIZE[1] + 2 }, () => Array.from({ length: WINDOW_SIZE[0] + 2 }, (_, x) => (x % 4 === 1 ? 'D' : 'A')).join(''))
const curtainStamps = (drawn) => (drawn ? [stamp(WINDOW_AT[0] - 1, WINDOW_AT[1] - 1, CURTAIN_DRAWN, INKS)] : [stamp(WINDOW_AT[0] - 2, WINDOW_AT[1] - 1, CURTAIN_OPEN, INKS), stamp(WINDOW_AT[0] + WINDOW_SIZE[0] - 1, WINDOW_AT[1] - 1, CURTAIN_OPEN, INKS)])
// Do not disturb: a sign hung on the door's knob
const SIGN = ['..K..', '.K.K.', 'xxxxx', 'xRRRx', 'xxxxx']
const SIGN_AT = [29, 16]
// The necklace of the islands' shells on the door, its cord's box, and the box a click on it takes
const NECKLACE_AT = [15, 6, 20, 25]
const NECKLACE_BOX = [14, 6, 22, 29]
// The bare door inside its loop, whose click hangs the sign still
const IN_NECKLACE = [20, 4, 11, 19]
// The things of your journey about the room: the Bicycle by the bed, the rod, the S.S. Ticket and
// the Safari Pass by the wardrobe, the Secret Key on the door, and on the bookcase the
// Silph Scope, the Legend Radar, a Master Ball, and the Oval Charm
// The Bicycle leaning along the right wall, seen from an angle, its far wheel the smaller
const BICYCLE = ['..K..........', '.KKKKK.K.KK..', '.K.KR...K....', 'K...RRR.K....', 'K..RR..RK....', 'K.R.R...K....', 'K.X.R...R....', 'K..RKR.RR....', 'K..RKRR.RKK..', 'K...RRR.RKKK.', '.K.KRRR.R..K.', '.KKK.R.KKR.KK', '..K....K.R..K', '.......K.R..K', '.......K.R..K', '.......K.X..K', '.......K....K', '.......K....K', '.......K....K', '.......KK..KK', '........K..K.', '........KKKK.', '.........KK..']
const RODS_INK = { 'Old Rod': 0x8a5a30, 'Good Rod': 0x3a6ab0, 'Super Rod': 0xd8a830 }
const ROD = ['......K', '.....z.', '....z..', '...z...', '..z....', '.z.....', 'z......', 'z......', 'z......', 'z......', 'z......', 'z......', 'z......', 'z......', 'z......', 'zz.....']
const TICKET = ['xxxxxx', 'xnnnnx', 'xxxxxx']
const PASS = ['ssssss', 'sooooS', 'ssssss']
const KEY = ['.y.', 'y.y', '.y.', '.y.', '.yy']
const SCOPE = ['.KK..', 'KVVKK', '.KK..']
const RADAR = ['KKKKK', 'KLlLK', 'KKKKK']
const MASTER = ['.HHH.', 'HIHIH', 'KKKKK', 'xxxxx', '.xxx.']
const OVAL = ['.y.', 'yYy', '.y.']
export const ITEM_PROPS = {
  bicycle: { at: [146, 37], rows: BICYCLE },
  rod: { at: [122, 6], rows: ROD },
  ticket: { at: [123, 23], rows: TICKET },
  safari: { at: [123, 27], rows: PASS },
  secretKey: { at: [32, 26], rows: KEY },
  scope: { at: [18, 59], rows: SCOPE },
  radar: { at: [24, 59], rows: RADAR },
  master: { at: [30, 57], rows: MASTER },
  oval: { at: [36, 59], rows: OVAL },
}
const itemStamps = (items, rod) => (items ?? []).filter((key) => ITEM_PROPS[key]).map((key) => stamp(...ITEM_PROPS[key].at, ITEM_PROPS[key].rows, { ...INKS, z: RODS_INK[rod] ?? RODS_INK['Old Rod'] }))
// A Mystery box from a friend that Mom keeps, wrapped on the floor by the rug till the Bag opens
const PRESENT = ['..Y.Y..', '...Y...', 'QQQYQQQ', 'QQQYQQQ', 'YYYYYYY', 'QQQYQQQ', 'qqqYqqq']
const PRESENT_AT = [100, 76]
// Your Egg in a nest under the desk, a little shake while it's ready to hatch, on the weather's steps
const NEST = ['.ss.', 'ssss']
const EGG = ['.xx.', 'xoxx', 'xxox', '.xx.']
const EGG_AT = [106, 52]
const eggStamps = (egg, frame) => (egg ? [stamp(EGG_AT[0] + (egg.ready && weatherStep(frame) % 2 === 0 ? 1 : 0), EGG_AT[1], EGG, INKS), stamp(EGG_AT[0], EGG_AT[1] + EGG.length, NEST, INKS)] : [])
// The rugs, an oval of the plain one or a ball's colors
const RUG_INKS = { plain: { top: 'k', bottom: 'k', ring: 'd' }, ball: { top: 'Q', bottom: 'x', ring: 'u' }, great: { top: 'n', bottom: 'x', ring: 'u' }, ultra: { top: 'K', bottom: 'x', ring: 'y' }, master: { top: 'p', bottom: 'x', ring: 'p' } }
function rugRows(kind) {
  const { top, bottom, ring } = RUG_INKS[kind]
  const ball = kind !== 'plain'
  return Array.from({ length: 14 }, (_, y) =>
    Array.from({ length: 40 }, (_, x) => {
      const dx = (x - 19.5) / 20
      const dy = (y - 6.5) / 7
      const d = dx * dx + dy * dy
      if (d > 1) return '.'
      if (d > 0.8) return ring
      if (ball && Math.abs(y - 6.5) < 1) return 'K'
      if (ball && d < 0.08) return d < 0.03 ? '1' : 'K'
      return y < 6.5 ? top : bottom
    }).join(''),
  )
}
// The consoles, by the Trainer level that brings each
const CONSOLES = {
  nes: ['CCCCCCCCCC', 'CXXXXXXrrC', 'CCCCCCCCCC'],
  snes: ['CCCCCCCCCC', 'CXXXCCrCpC', 'CCCCCCCCCC'],
  n64: ['MMMMMMMMMM', 'MMrMMyMMnM', 'MMMMMMMMMM'],
}
// The posters: the League's cup, a map of Kanto, and the photo of the truck at Vermilion Harbor
const POSTER = (ink) => ['B'.repeat(14), ...block(12, 16, ink).map((row) => 'B' + row + 'B'), 'B'.repeat(14)]
const MAP = ['oooooooooooo', 'oaaaooooooao', 'oaoooyooooao', 'ooooooooaaao', 'oayooooooooo', 'ooooooyooooo', 'oooaaaoooooo', 'ooooooooyooo', 'oaaooooooooo', 'oooooooaaaoo', 'ooyoooooooao', 'oooooaaooooo', 'oooooooooooo', 'oaaooooyoooo', 'oooooooooooo', 'oooooooooooo']
function posterStamps(key, x) {
  if (key === 'league') return [stamp(x + 4, 6, CUP, INKS), stamp(x, 0, POSTER('o'), INKS)]
  if (key === 'truck') return [stamp(x + 1, 1, TRUCK_PHOTO, { ...INKS, ...TRUCK_PHOTO_INKS }), stamp(x, 0, POSTER('o'), INKS)]
  return [stamp(x + 1, 1, MAP, INKS), stamp(x, 0, POSTER('o'), INKS)]
}
const POSTER_AT = [90, 106]
// A poster's stamps upside down, as April Fools' hangs them
const upsideDown = (s) => ({ ...s, rows: s.rows.toReversed() })
const PLUSH_AT = [80, 89, 98, 107]
const SHELF_AT = [72, 30]

// Your trophies: the badges in a case, each in its gym's color, an empty slot for one to win; the
// League's cup on the shelf once you are Champion; the fossils caught on the wardrobe; a gem for
// each legend caught on the window's sill; and once Celebi joined you, a photo in sepia at the
// shelf's end, from the day in the past it took you back to; and the Unown Report, every letter
// caught, in a gold frame on the wall under the shelf, and beside it the carving of Ho-Oh from the
// Ruins of Alph, a stone tablet; and the ornaments dug up there, in a glass case on the wall by the
// wardrobe, each on its shelf
const BADGE_CASE = ['B'.repeat(17), ...block(15, 7, 'b').map((row) => 'B' + row + 'B'), 'B'.repeat(17)]
const FOSSILS = [
  { rows: ['hhh.', 'h.h.', 'hhhh'], colors: { h: 0xc8a060 } },
  { rows: ['.dd.', 'dddd', 'd..d'], colors: { d: 0x8a6a40 } },
  { rows: ['.aa', 'aaa', 'aa.'], colors: { a: 0xe09030 } },
]
const GEM = ['.g.', 'ggg', '.g.']
const LEGEND_INKS = [0x80c8f0, 0xf0d040, 0xf08030, 0xa080c0, 0xf0a0c0]
const CASE_AT = [70, 6]
const WINDOW_AT = [40, 3]
// The legends' gems on the sill, clear of the TV under it
const GEM_Y = WINDOW_AT[1] + GEM_ROW
const PHOTO = ['fffff', 'fpPpf', 'fPPPf', 'fffff']
const PHOTO_INKS = { f: 0x6a4a2a, p: 0xe8d4a8, P: 0x8a6a48 }
const PHOTO_AT = [123, SHELF_AT[1] - PHOTO.length]
const REPORT = ['fffffffffff', 'fpkpkkpkkpf', 'fpppppppppf', 'fpkkpkpkpkf', 'fffffffffff']
const REPORT_INKS = { f: 0xd8a838, p: 0xe8d4a8, k: 0x404858 }
const REPORT_AT = [74, SHELF_AT[1] + 4]
const CARVING_INKS = { f: 0x8a7650, s: 0xc8b48a, k: 0x5a4a30 }
const CARVING_AT = [86, SHELF_AT[1] + 2]
const CARVING_MOST = 7
const CARVING_EDGE = 1
let carving = null
// The tablet and Ho-Oh cut in it, made once
function carvingOf() {
  if (carving) return carving
  const mon = shrunk('hooh', 'default', CARVING_MOST)
  const [w, h] = [mon.rows[0].length + 2 * CARVING_EDGE, mon.rows.length + 2 * CARVING_EDGE]
  const tablet = ['f'.repeat(w), ...block(w - 2, h - 2, 's').map((row) => 'f' + row + 'f'), 'f'.repeat(w)]
  carving = { tablet, cut: mon.rows.map((row) => row.replace(/[^.]/g, 'k')) }
  return carving
}
const carvingStamps = () => [stamp(CARVING_AT[0] + CARVING_EDGE, CARVING_AT[1] + CARVING_EDGE, carvingOf().cut, CARVING_INKS), stamp(...CARVING_AT, carvingOf().tablet, CARVING_INKS)]
// Professor Birch's postcard from Hoenn, pinned up under the badges' case: the sea, the sun, an
// island
const POSTCARD = ['....r....', 'wwwwwwwww', 'wSSSSSYSw', 'wSSSSYYYw', 'wSSgSSYSw', 'wSggggSSw', 'wnnnnnnnw', 'wwwwwwwww']
const POSTCARD_INKS = { r: 0xd03030, w: 0xf4efe0, S: 0x90c8f0, Y: 0xf8d040, g: 0x58a048, n: 0x3870c0 }
const POSTCARD_AT = [70, 16]
// The case: two ornaments a shelf, four shelves, each ornament in its own place, standing on its
// shelf
const rowsOf = (width, height, at) => Array.from({ length: height }, (_, y) => Array.from({ length: width }, (_, x) => at(x, y)).join(''))
const ORNAMENT_ART = {
  pot: { rows: ['.ccc.', '..c..', '.ccc.', 'cCccc', '.ccc.'], colors: { c: 0xc0703c, C: 0xe8a060 } },
  tablet: { rows: ['sssss', 'skkks', 'sssss', 'sksks', 'sssss'], colors: { s: 0xa8a090, k: 0x5a5448 } },
  bell: { rows: ['..b..', '.bbb.', '.bBb.', 'bbbbb', '..d..'], colors: { b: 0xc08a3a, B: 0xf0c870, d: 0x6a4a20 } },
  mask: { rows: ['.sss.', 'sksks', 'sssss', 'ssmss', '.sss.'], colors: { s: 0xc8c0a8, k: 0x302820, m: 0x8a3020 } },
  kabuto: { rows: ['.jjj.', 'jJjjj', 'jjjjj', 'jYjYj', '.j.j.'], colors: { j: 0x48a070, J: 0x90d8a8, Y: 0xf0e060 } },
  bowl: { rows: ['ccccc', 'cCCCc', '.ccc.', '..c..'], colors: { c: 0xb86a3a, C: 0x6a3818 } },
  idol: { rows: ['.ggg.', 'gwkwg', '.ggg.', '..g..', '.ggg.'], colors: { g: 0xe0b030, w: 0xfff8e0, k: 0x302820 } },
  feather: { rows: ['...rr', '..rO.', '.oO..', 'oy...', 'y....'], colors: { r: 0xd84030, O: 0xf0a030, o: 0xe8c040, y: 0xf8e070 } },
}
// In the order the dig keeps them
const ORNAMENT_SLOTS = ORNAMENTS
const [SLOT_W, SLOT_H] = [5, 5]
// An ornament alone, standing in a slot of the case's size, in its colors or in a shade
export const ORNAMENT_SIZE = [SLOT_W, SLOT_H]
export function ornamentSvg(key, shade = null) {
  const { rows, colors } = ORNAMENT_ART[key]
  const inks = shade === null ? colors : Object.fromEntries(Object.keys(colors).map((ink) => [ink, shade]))
  return stampsSvg([stamp(0, SLOT_H - rows.length, rows, inks)], SLOT_W, SLOT_H)
}
const ORNAMENT_CASE_AT = [146, 5]
const SHELVES = ORNAMENT_SLOTS.length / 2
const ORNAMENT_CASE = rowsOf(2 * SLOT_W + 3, SHELVES * (SLOT_H + 1) + 1, (x, y) => (x === 0 || x === 2 * SLOT_W + 2 || y % (SLOT_H + 1) === 0 ? 'f' : 'g'))
const ORNAMENT_CASE_INKS = { f: 0x6a4a2a, g: 0xd8ecf0 }
function ornamentStamps(ornaments) {
  const found = ORNAMENT_SLOTS.flatMap((key, i) => {
    if (!ornaments.includes(key)) return []
    const { rows, colors } = ORNAMENT_ART[key]
    const [x, y] = [ORNAMENT_CASE_AT[0] + 1 + (i % 2) * (SLOT_W + 1), ORNAMENT_CASE_AT[1] + (Math.floor(i / 2) + 1) * (SLOT_H + 1) - rows.length]
    return [stamp(x, y, rows, colors)]
  })
  return [...found, stamp(...ORNAMENT_CASE_AT, ORNAMENT_CASE, ORNAMENT_CASE_INKS)]
}
function trophyStamps({ badges, champion, fossils, legends, photo, report, carving, ornaments = [], postcard }) {
  return [
    ...badges.flatMap((won, i) => (won ? [stamp(CASE_AT[0] + 1 + (i % 4) * 4, CASE_AT[1] + 1 + Math.floor(i / 4) * 4, BADGE, { x: BADGE_INKS[i] })] : [])),
    stamp(...CASE_AT, BADGE_CASE, INKS),
    ...(champion ? [stamp(SHELF_AT[0] + 1, SHELF_AT[1] - CUP.length, CUP, INKS)] : []),
    ...fossils.flatMap((caught, i) => (caught ? [stamp(131 + i * 5, 3, FOSSILS[i].rows, FOSSILS[i].colors)] : [])),
    ...legends.flatMap((caught, i) => (caught ? [stamp(WINDOW_AT[0] + 2 + i * 5, GEM_Y, GEM, { g: LEGEND_INKS[i] })] : [])),
    ...(photo ? [stamp(...PHOTO_AT, PHOTO, PHOTO_INKS)] : []),
    ...(report ? [stamp(...REPORT_AT, REPORT, REPORT_INKS)] : []),
    ...(carving ? carvingStamps() : []),
    ...(ornaments.length > 0 ? ornamentStamps(ornaments) : []),
    ...(postcard ? [stamp(...POSTCARD_AT, POSTCARD, POSTCARD_INKS)] : []),
  ]
}

// Where each stands, at its feet's row and its left: your trainer by the TV, by the PC as Claude
// works, or asleep in bed, your mon on the rug or curled up on the bed, Mom in the doorway
export const ROOM_SPOTS = { tv: [58, 74], desk: [66, 64], rug: [84, 84], bed: [128, 66], door: [15, 40], watch: [62, 95], shelf: [16, 95], bush: [36, 95], snack: [94, 74], rest1: [114, 64], rest2: [130, 64], rug1: [60, 90], rug2: [98, 92], guest: [116, 94] }
// Where the party mons rest: on the bed, or with you in it, on the rug
const REST_SPOTS = { awake: ['rest1', 'rest2'], asleep: ['rug1', 'rug2'] }
const PILLOW = [114, 56]
const HEAD_ROWS = 6

// The back: what changes only with the hour, the weather, and the decorations
function backStamps(scene) {
  const { decor, sky } = scene
  return [
    ...eventStamps(scene.event, scene.curtains, scene.sandwich),
    ...curtainStamps(scene.curtains),
    ...(scene.quiet ? [stamp(...SIGN_AT, SIGN, INKS)] : []),
    ...necklaceStamps(scene.trophies.shells ?? [], NECKLACE_AT),
    ...itemStamps(scene.items, scene.rod),
    ...(scene.present ? [stamp(...PRESENT_AT, PRESENT, INKS)] : []),
    ...(decor.plant && scene.bush ? bushStamps(scene.bush) : []),
    ...volumeStamps(scene),
    ...spineStamps(scene.books ?? [], shelfVolumes(scene).length),
    stamp(...DEX_CASE_AT, DEX_CASE, INKS),
    ...(scene.asleep ? [] : tvStamps(scene.tv)),
    stamp(58, 72, rugRows(decor.rug), INKS),
    ...(decor.console ? [stamp(48, 51, CONSOLES[decor.console], INKS)] : []),
    stamp(90, 46, DESK, INKS),
    stamp(42, 26, TV(!scene.asleep), INKS),
    stamp(40, 40, CABINET, INKS),
    ...decor.plushes.slice(0, PLUSH_AT.length).flatMap((name, i) => (SPRITES[name] ? [plushStamp(name, PLUSH_AT[i])] : [])),
    ...(decor.cup ? [stamp(118, SHELF_AT[1] - CUP.length, CUP, INKS)] : []),
    ...trophyStamps(scene.trophies),
    stamp(...SHELF_AT, SHELF, INKS),
    ...decor.posters.slice(0, POSTER_AT.length).flatMap((key, i) => posterStamps(key, POSTER_AT[i])).map((s) => ({ ...(scene.event === 'April Fools' ? upsideDown(s) : s), y: s.y + 3 })),
    stamp(130, 6, WARDROBE, INKS),
    stamp(...WINDOW_AT, windowRows({ sky, rain: false, moon: true }), windowInks(sky)),
    stamp(13, 3, DOOR, INKS),
    stamp(0, 0, roomRows(decor.wall, decor.floor), { ...INKS, ...WALL_INKS[decor.wall], ...FLOOR_INKS[decor.floor] }),
  ]
}
const plushStamp = (name, x) => {
  const mon = shrunk(name, 'default', 8)
  return stamp(x, SHELF_AT[1] - mon.rows.length + lift(mon.rows), mon.rows, mon.colors)
}
// Your mon, standing, hopping now and then, or asleep with its Zs
function monPlace({ name, variant, at, asleep, small }) {
  const mon = shrunk(name, variant, small ? 18 : asleep ? 22 : 30, asleep ? sleepingFrame(name, 'idle', variant) : undefined)
  const [x, feet] = ROOM_SPOTS[at]
  return { mon, x, top: feet - mon.rows.length + lift(mon.rows) }
}
function monStamps(shown, frame, beat) {
  if (!SPRITES[shown.name]) return []
  const { mon, x, top } = monPlace(shown)
  const y = top - (!shown.asleep && (frame + beat) % 6 === 3 ? 1 : 0)
  return [...(shown.asleep ? zsOver(x + mon.rows[0].length - 2, y + 2, weatherStep(frame) + beat) : []), stamp(x, y, mon.rows, mon.colors)]
}
// Your trainer standing, or asleep in bed, the head alone on the pillow, eyes shut, the blanket
// over the rest
function trainerAt({ look, at }) {
  if (at === 'bed') {
    const head = trainerStamps({ ...look, eyes: 'squint' }, 'small', PILLOW[0], PILLOW[1])
    return head.map((s) => ({ ...s, rows: s.rows.slice(0, Math.max(0, HEAD_ROWS - (s.y - PILLOW[1]))) })).filter((s) => s.rows.length > 0)
  }
  const [x, feet] = ROOM_SPOTS[at]
  return trainerStamps(look, 'big', x, feet - 34)
}
// Your party mons resting, small, on the bed or by the rug, asleep while you are
const restingOf = (scene) => {
  const asleep = Boolean(scene.asleep)
  return (scene.resting ?? []).filter((one) => SPRITES[one.name]).slice(0, 2).map((one, i) => ({ ...one, at: REST_SPOTS[asleep ? 'asleep' : 'awake'][i], asleep, small: true }))
}
// Your mon, your party resting and a friend's partner visiting, each with its place, the nearest
// first, as the picture lays one over another and a click takes the first it's in; beat staggers
// their hops
function monsShown(scene) {
  const shown = [
    ...(scene.mon ? [{ thing: 'mon', one: scene.mon, beat: 0 }] : []),
    ...restingOf(scene).map((one) => ({ thing: 'rest', one, beat: 3 })),
    ...(scene.guest ? [{ thing: 'guest', one: { ...scene.guest, at: 'guest', asleep: false, small: true }, beat: 1 }] : []),
  ]
  return shown.filter(({ one }) => SPRITES[one.name]).toSorted((a, b) => ROOM_SPOTS[b.one.at][1] - ROOM_SPOTS[a.one.at][1])
}
// Mom's snack on the desk, a plate of cookies while it lasts
const SNACK = ['.kjkj..', 'XXXXXXX', '.XXXXX.']
// Mom's sandwich of a late night on its plate, her folded note by it, in the cookies' place
const SANDWICH = ['.kkkk....', 'kAAAAk...', 'oLQoLo...', 'kAAAAkxxx', 'XXXXXXxrx']
const SANDWICH_AT = [90, 41]
// An event's prop, none where Mom's sandwich stands over it on the desk, as a birthday's cake
const overlaps = ([x, y], rows, [x2, y2], rows2) => x < x2 + rows2[0].length && x2 < x + rows[0].length && y < y2 + rows2.length && y2 < y + rows.length
function deskProp(event, sandwich) {
  const prop = EVENT_PROPS[event]
  return prop && !(sandwich && overlaps(prop.at, prop.rows, SANDWICH_AT, SANDWICH)) ? prop : null
}
// The front: who's in the room, nearest first, and the bed over a sleeper, the lamp lit by night
function frontStamps(scene) {
  const { frame, trainer, mom } = scene
  const sleeping = trainer?.at === 'bed'
  const momArt = bigNpcArt('mom')
  const bed = stamp(112, 54, BED, beddingInks(scene.decor?.bedding))
  return [
    ...weatherStamps(scene, frame),
    ...(scene.snack ? [stamp(90, 43, SNACK, INKS)] : []),
    ...(scene.sandwich ? [stamp(...SANDWICH_AT, SANDWICH, INKS)] : []),
    ...monsShown(scene).flatMap(({ one, beat }) => monStamps(one, frame, beat)),
    ...(sleeping ? [...trainerAt(trainer), bed] : []),
    ...(trainer && !sleeping ? trainerAt(trainer) : []),
    ...eggStamps(scene.egg, frame),
    ...(mom ? [stamp(ROOM_SPOTS.door[0], ROOM_SPOTS.door[1] - momArt.rows.length, momArt.rows, momArt.colors)] : []),
    ...(sleeping ? [] : [bed]),
    ...(scene.sky === 'night' ? [stamp(108, 40, LAMP, INKS)] : []),
    stamp(96, 34, MONITOR(trainer?.at === 'desk' && weatherStep(frame) % 2 === 0), INKS),
    ...(scene.perch ? perchStamps(scene.flag) : []),
  ]
}

// What a click lands on, each thing with the box it takes, [x, y, w, h], the nearest first so the
// first a click is in takes it: who's in the room, then what's small before what's big
export function roomSpots(scene) {
  const { decor, trophies, trainer, mom } = scene
  const momRows = mom ? bigNpcArt('mom').rows : null
  const box = (thing, at) => [{ thing, box: at }]
  const any = (list) => list.some(Boolean)
  return [
    ...(momRows ? box('mom', [ROOM_SPOTS.door[0], ROOM_SPOTS.door[1] - momRows.length, momRows[0].length, momRows.length]) : []),
    ...monsShown(scene).flatMap(({ thing, one }) => {
      const place = monPlace(one)
      return box(thing, [place.x, place.top, place.mon.rows[0].length, place.mon.rows.length])
    }),
    ...(trainer?.at === 'bed' ? box('trainer', [PILLOW[0], PILLOW[1], 12, HEAD_ROWS]) : trainer ? box('trainer', [ROOM_SPOTS[trainer.at][0], ROOM_SPOTS[trainer.at][1] - BIG_TRAINER_SIZE[1], ...BIG_TRAINER_SIZE]) : []),
    ...eventSpots(scene.event, scene.sandwich).flatMap((at) => box('event', at)),
    ...(scene.egg ? box('egg', [...EGG_AT, NEST[0].length, EGG.length + NEST.length]) : []),
    ...(scene.present ? box('present', [...PRESENT_AT, PRESENT[0].length, PRESENT.length]) : []),
    // The plate, and the note by it, the monitor over the corner between them
    ...(scene.sandwich ? [...box('sandwich', [...SANDWICH_AT, 6, SANDWICH.length]), ...box('sandwich', [SANDWICH_AT[0] + 6, SANDWICH_AT[1] + 3, 3, 2])] : []),
    ...(scene.items ?? []).filter((key) => ITEM_PROPS[key]).flatMap((key) => box('keyitems', [...ITEM_PROPS[key].at, ITEM_PROPS[key].rows[0].length, ITEM_PROPS[key].rows.length])),
    ...(any(trophies.fossils) ? box('fossils', [131, 3, 14, 3]) : []),
    ...(trophies.champion ? box('league', [SHELF_AT[0] + 1, SHELF_AT[1] - CUP.length, CUP[0].length, CUP.length]) : []),
    ...(decor.cup ? box('tower', [118, SHELF_AT[1] - CUP.length, CUP[0].length, CUP.length]) : []),
    ...(trophies.photo ? box('photo', [...PHOTO_AT, PHOTO[0].length, PHOTO.length]) : []),
    ...(trophies.report ? box('report', [...REPORT_AT, REPORT[0].length, REPORT.length]) : []),
    ...(trophies.carving ? box('carving', [...CARVING_AT, carvingOf().tablet[0].length, carvingOf().tablet.length]) : []),
    ...(trophies.ornaments?.length > 0 ? box('ornaments', [...ORNAMENT_CASE_AT, ORNAMENT_CASE[0].length, ORNAMENT_CASE.length]) : []),
    ...(trophies.postcard ? box('postcard', [...POSTCARD_AT, POSTCARD[0].length, POSTCARD.length]) : []),
    ...(decor.plushes.length > 0 ? box('plushes', [PLUSH_AT[0], SHELF_AT[1] - 9, PLUSH_AT.at(-1) + 9 - PLUSH_AT[0], 9]) : []),
    // Drawn curtains cover the sill's gems, and their clicks go to the curtains
    ...(!scene.curtains && any(trophies.legends) ? box('legends', [WINDOW_AT[0] + 2, GEM_Y, 25, GEM.length]) : []),
    ...box('badges', [...CASE_AT, BADGE_CASE[0].length, BADGE_CASE.length]),
    ...decor.posters.slice(0, POSTER_AT.length).flatMap((_, i) => box('posters', [POSTER_AT[i], 3, 14, 18])),
    ...(decor.console ? box('console', [48, 51, 10, 3]) : []),
    ...box('pc', [96, 34, MONITOR(false)[0].length, MONITOR(false).length]),
    ...box('pc', [90, 46, DESK[0].length, DESK.length]),
    ...box('tv', [42, 26, TV(true)[0].length, TV(true).length]),
    ...box('tv', [40, 40, CABINET[0].length, CABINET.length]),
    ...box('bed', [112, 54, BED[0].length, BED.length]),
    // The couriers' perch over the bed's foot behind it, the bed, a season's things, and the key
    // items by it taking their clicks first
    ...(scene.perch ? perchBoxes(scene.courier).flatMap((at) => box('perch', at)) : []),
    ...box('window', [WINDOW_AT[0] - 2, WINDOW_AT[1] - 1, WINDOW_SIZE[0] + 4, WINDOW_SIZE[1] + 2]),
    // The sign takes its click back from the necklace it hangs over
    ...(scene.quiet ? box('door', [...SIGN_AT, SIGN[0].length, SIGN.length]) : []),
    ...(trophies.shells?.length > 0 ? [...box('door', IN_NECKLACE), ...box('necklace', NECKLACE_BOX)] : []),
    ...box('door', [13, 3, DOOR[0].length, DOOR.length]),
    ...box('wardrobe', [130, 6, WARDROBE[0].length, WARDROBE.length]),
    ...box('rug', [58, 72, 40, 14]),
    ...(decor.plant ? box('plant', [...BUSH_AT, BUSH[0].length, BUSH.length + POT.length]) : []),
    ...shelfVolumes(scene).flatMap((volume, i, volumes) => box(volume, [...volumeAt(volumes, i), VOLUME_WIDTH, VOLUMES[volume].rows.length])),
    ...box('dexshelf', [...DEX_CASE_AT, DEX_CASE[0].length, DEX_CASE.length]),
  ]
}
// The boxes the day's happening takes in the room, the window's sparks being the window's
const eventSpots = (event, sandwich) => {
  const prop = deskProp(event, sandwich)
  if (!prop) return []
  return [...[prop.at, ...(prop.more ?? [])].map((at) => [...at, prop.rows[0].length, prop.rows.length]), ...(prop.under ? [[...prop.under.at, prop.under.rows[0].length, prop.under.rows.length]] : [])]
}

// The three layers as SVG, each kept once made: the back, the front, and the light. The front's
// looks come round every LOOKS_EVERY frames: the mon's hop, the screen, and the Zs
const LOOKS_EVERY = 24
const backs = new Map()
const fronts = new Map()
export function roomPicture(scene) {
  const backKey = JSON.stringify([scene.sky, scene.asleep, scene.decor, scene.trophies, scene.bush, scene.books, scene.binder, scene.herbarium, scene.tv, scene.event, scene.sandwich, scene.curtains, scene.quiet, scene.items, scene.rod, scene.present])
  const frontKey = JSON.stringify([scene.frame % LOOKS_EVERY, scene.sky, scene.asleep, scene.trainer, scene.mon, scene.mom, scene.snack, scene.sandwich, scene.resting, scene.decor?.bedding, scene.rain, scene.season, scene.curtains, scene.egg, scene.guest, scene.perch, scene.flag])
  return { back: kept(backs, backKey, () => stampsSvg(backStamps(scene), W, H)), front: kept(fronts, frontKey, () => stampsSvg(frontStamps(scene), W, H)), light: roomLight(scene) }
}
// Drawn curtains dim the room, the night's dark the more; at dawn and dusk, with the curtains open
// and no rain, the low sun lays two warm shafts from the window across the floor
const DRAWN_DIM = 0.22
const RAYS = '#ffd890'
const RAYS_OPACITY = 0.22
function roomLight({ sky, curtains, rain }) {
  const night = lightSvg(sky)
  const rays = !curtains && !rain && (sky === 'dawn' || sky === 'dusk')
  if (!curtains && !rays) return night
  const [x, y] = WINDOW_AT
  const [w, h] = WINDOW_SIZE
  const shaft = (from, to) => '<polygon points="' + [[x + from, y + h], [x + to, y + h], [x + to + 30, H], [x + from + 30, H]].map((p) => p.join(',')).join(' ') + '" fill="' + RAYS + '" opacity="' + RAYS_OPACITY + '"/>'
  const shade = curtains ? '<rect width="' + W + '" height="' + H + '" fill="#0a1030" opacity="' + DRAWN_DIM + '"/>' : ''
  const inner = (night ? night.slice(night.indexOf('>') + 1, night.lastIndexOf('</svg>')) : '') + shade + (rays ? shaft(1, w / 2 - 1) + shaft(w / 2 + 1, w - 1) : '')
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '">' + inner + '</svg>'
}
