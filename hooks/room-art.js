// Your room in Pallet Town as the Room tab's picture, ROOM_SIZE pixels, as Professor Oak's Lab is
// drawn: the door to the stairs, the window with the season in it, posters, a shelf of plushes, a
// wardrobe; the TV on its cabinet with the day's show and a console, the PC on its desk, the bed in
// its bedding, a rug, the Pokédex's bookcase, a berry bush as grown as your garden, the day's
// happening, and your trophies: the badges, the League's cup, the fossils, and the legends caught.
// Your trainer, your mon on show about the room, your party mons resting, and now and then Mom, in
// the doorway, and her snack on the desk. The decorations are the ones you earned, as roomdecor.js
// tells; play/roompane.js puts the scene together; this draws it.

import { stamp } from './art.js'
import { SPRITES } from './frames.js'
import { bigNpcArt } from './npc-art.js'
import { stampsSvg } from './paint.js'
import { sleepingFrame } from './sprites.js'
import { BIG_TRAINER_SIZE, shade, TYPE_COLORS, trainerStamps } from './trainer-art.js'
import { BADGE, BADGE_INKS, block, CUP, FLOOR_INKS, kept, lift, lightSvg, MONITOR, ROOM_INKS, ROOM_SIZE, roomRows, shrunk, WALL_INKS, WINDOW_SIZE, windowInks, windowRows, zsOver } from './rooms.js'

const [W, H] = ROOM_SIZE
const INKS = { ...ROOM_INKS, x: 0xf0f0f0, X: 0xd8d8e0, Q: 0xc84040, q: 0xa03030, u: 0x3a6aa0, Y: 0xf0d060, E: 0xf4a0c8, O: 0xe8802a, j: 0x7a3a12 }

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
const spineStamps = (books) =>
  books.slice(0, DEX_SLOTS * 2).map((color, i) => {
    const tall = i % 3 === 0 ? 8 : 7
    return stamp(DEX_CASE_AT[0] + 1 + (i % DEX_SLOTS), DEX_CASE_AT[1] + 1 + Math.floor(i / DEX_SLOTS) * 10 + 9 - tall, block(1, tall, 'X'), { X: color })
  })
// The bedding: red as it comes, or a type's colors, its pattern a shade darker
const beddingInks = (bedding) => (TYPE_COLORS[bedding] ? { ...INKS, Q: TYPE_COLORS[bedding], q: shade(TYPE_COLORS[bedding]) } : INKS)
// The day's show on the TV's screen: its mon, small, in the middle of a lit screen
const SCREEN_AT = [44, 27]
const SCREEN = [16, 11]
const tvStamps = (tv) => {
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
  Winter: { at: [129, 74], rows: TREE },
  Halloween: { at: [128, 86], rows: PUMPKIN, more: [[138, 87]] },
  "Valentine's Day": { at: [44, 0], rows: HEART, more: [[52, 1], [60, 0]] },
  'Pokémon Day': { at: [84, 30], rows: BALLOON },
  'Fat Thursday': { at: [110, 43], rows: PLATE },
  'Dyngus Day': { at: [136, 82], rows: BUCKET, under: { at: [133, 89], rows: PUDDLE } },
  "Children's Day": { at: [100, 88], rows: BLOCKS },
  Birthday: { at: [110, 41], rows: CAKE },
}
const eventStamps = (event) => {
  const sparks = (SPARKS[event] ?? []).flatMap((ink, i) => SPARK_AT.filter((_, k) => k % SPARKS[event].length === i).map(([x, y]) => stamp(WINDOW_AT[0] + x, WINDOW_AT[1] + y, ['.' + ink + '.', ink + ink + ink, '.' + ink + '.'], INKS)))
  const prop = EVENT_PROPS[event]
  if (!prop) return sparks
  return [...sparks, ...[prop.at, ...(prop.more ?? [])].map((at) => stamp(...at, prop.rows, INKS)), ...(prop.under ? [stamp(...prop.under.at, prop.under.rows, INKS)] : [])]
}
// The season in the window: snowflakes in winter, blossoms in spring, falling leaves in autumn,
// none in summer, nor while it rains
const SEASON_SPECKS = { winter: ['1', '1'], spring: ['E', '1'], autumn: ['O', 'r'] }
const SPECK_AT = [[4, 3], [11, 7], [19, 4], [24, 8], [6, 14], [16, 13], [22, 17], [9, 19], [2, 8], [18, 9]]
const seasonStamps = (season, rain) => (rain || !SEASON_SPECKS[season] ? [] : SPECK_AT.map(([x, y], i) => stamp(WINDOW_AT[0] + x, WINDOW_AT[1] + y, [SEASON_SPECKS[season][i % 2]], INKS)))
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
// The posters: the League's cup, and a map of Kanto
const POSTER = (ink) => ['B'.repeat(14), ...block(12, 16, ink).map((row) => 'B' + row + 'B'), 'B'.repeat(14)]
const MAP = ['oooooooooooo', 'oaaaooooooao', 'oaoooyooooao', 'ooooooooaaao', 'oayooooooooo', 'ooooooyooooo', 'oooaaaoooooo', 'ooooooooyooo', 'oaaooooooooo', 'oooooooaaaoo', 'ooyoooooooao', 'oooooaaooooo', 'oooooooooooo', 'oaaooooyoooo', 'oooooooooooo', 'oooooooooooo']
function posterStamps(key, x) {
  if (key === 'league') return [stamp(x + 4, 6, CUP, INKS), stamp(x, 0, POSTER('o'), INKS)]
  return [stamp(x + 1, 1, MAP, INKS), stamp(x, 0, POSTER('o'), INKS)]
}
const POSTER_AT = [90, 106]
// A poster's stamps upside down, as April Fools' hangs them
const upsideDown = (s) => ({ ...s, rows: s.rows.toReversed() })
const PLUSH_AT = [80, 89, 98, 107]
const SHELF_AT = [72, 30]

// Your trophies: the badges in a case, each in its gym's color, an empty slot for one to win; the
// League's cup on the shelf once you are Champion; the fossils caught on the wardrobe; and a gem
// for each legend caught on the window's sill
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
function trophyStamps({ badges, champion, fossils, legends }) {
  return [
    ...badges.flatMap((won, i) => (won ? [stamp(CASE_AT[0] + 1 + (i % 4) * 4, CASE_AT[1] + 1 + Math.floor(i / 4) * 4, BADGE, { x: BADGE_INKS[i] })] : [])),
    stamp(...CASE_AT, BADGE_CASE, INKS),
    ...(champion ? [stamp(SHELF_AT[0] + 1, SHELF_AT[1] - CUP.length, CUP, INKS)] : []),
    ...fossils.flatMap((caught, i) => (caught ? [stamp(131 + i * 5, 3, FOSSILS[i].rows, FOSSILS[i].colors)] : [])),
    ...legends.flatMap((caught, i) => (caught ? [stamp(WINDOW_AT[0] + 2 + i * 5, WINDOW_AT[1] + 21, GEM, { g: LEGEND_INKS[i] })] : [])),
  ]
}

// Where each stands, at its feet's row and its left: your trainer by the TV, by the PC as Claude
// works, or asleep in bed, your mon on the rug or curled up on the bed, Mom in the doorway
export const ROOM_SPOTS = { tv: [58, 74], desk: [68, 64], rug: [84, 84], bed: [128, 66], door: [15, 40], watch: [62, 95], shelf: [16, 95], bush: [36, 95], snack: [94, 74], rest1: [114, 64], rest2: [130, 64], rug1: [60, 90], rug2: [98, 92] }
// Where the party mons rest: on the bed, or with you in it, on the rug
const REST_SPOTS = { awake: ['rest1', 'rest2'], asleep: ['rug1', 'rug2'] }
const PILLOW = [114, 56]
const HEAD_ROWS = 6

// The back: what changes only with the hour, the weather, and the decorations
function backStamps(scene) {
  const { decor, sky, rain } = scene
  return [
    ...eventStamps(scene.event),
    ...seasonStamps(scene.season, rain),
    ...(decor.plant && scene.bush ? bushStamps(scene.bush) : []),
    ...spineStamps(scene.books ?? []),
    stamp(...DEX_CASE_AT, DEX_CASE, INKS),
    ...(sky !== 'night' ? tvStamps(scene.tv) : []),
    stamp(58, 72, rugRows(decor.rug), INKS),
    ...(decor.console ? [stamp(48, 51, CONSOLES[decor.console], INKS)] : []),
    stamp(90, 46, DESK, INKS),
    stamp(42, 26, TV(sky !== 'night'), INKS),
    stamp(40, 40, CABINET, INKS),
    ...decor.plushes.slice(0, PLUSH_AT.length).flatMap((name, i) => (SPRITES[name] ? [plushStamp(name, PLUSH_AT[i])] : [])),
    ...(decor.cup ? [stamp(118, SHELF_AT[1] - CUP.length, CUP, INKS)] : []),
    ...trophyStamps(scene.trophies),
    stamp(...SHELF_AT, SHELF, INKS),
    ...decor.posters.slice(0, POSTER_AT.length).flatMap((key, i) => posterStamps(key, POSTER_AT[i])).map((s) => ({ ...(scene.event === 'April Fools' ? upsideDown(s) : s), y: s.y + 3 })),
    stamp(130, 6, WARDROBE, INKS),
    stamp(...WINDOW_AT, windowRows({ sky, rain, moon: true }), windowInks(sky)),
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
function monStamps(shown, frame) {
  if (!SPRITES[shown.name]) return []
  const { mon, x, top } = monPlace(shown)
  const y = top - (!shown.asleep && frame % 6 === 3 ? 1 : 0)
  return [...(shown.asleep ? zsOver(x + mon.rows[0].length - 2, y + 2, frame) : []), stamp(x, y, mon.rows, mon.colors)]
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
  const asleep = scene.trainer?.at === 'bed'
  return (scene.resting ?? []).filter((one) => SPRITES[one.name]).slice(0, 2).map((one, i) => ({ ...one, at: REST_SPOTS[asleep ? 'asleep' : 'awake'][i], asleep, small: true }))
}
// Mom's snack on the desk, a plate of cookies while it lasts
const SNACK = ['.kjkj..', 'XXXXXXX', '.XXXXX.']
// The front: who's in the room, nearest first, and the bed over a sleeper, the lamp lit by night
function frontStamps(scene) {
  const { frame, trainer, mon, mom } = scene
  const sleeping = trainer?.at === 'bed'
  const momArt = bigNpcArt('mom')
  const bed = stamp(112, 54, BED, beddingInks(scene.decor?.bedding))
  return [
    ...(scene.snack ? [stamp(90, 43, SNACK, INKS)] : []),
    ...(mon ? monStamps(mon, frame) : []),
    ...restingOf(scene).flatMap((one) => monStamps(one, frame + 3)),
    ...(sleeping ? [...trainerAt(trainer), bed] : []),
    ...(trainer && !sleeping ? trainerAt(trainer) : []),
    ...(mom ? [stamp(ROOM_SPOTS.door[0], ROOM_SPOTS.door[1] - momArt.rows.length, momArt.rows, momArt.colors)] : []),
    ...(sleeping ? [] : [bed]),
    ...(scene.sky === 'night' ? [stamp(108, 40, LAMP, INKS)] : []),
    stamp(96, 34, MONITOR(trainer?.at === 'desk' && frame % 2 === 0), INKS),
  ]
}

// What a click lands on, each thing with the box it takes, [x, y, w, h], the nearest first so the
// first a click is in takes it: who's in the room, then what's small before what's big
export function roomSpots(scene) {
  const { decor, trophies, trainer, mon, mom } = scene
  const momRows = mom ? bigNpcArt('mom').rows : null
  const shown = mon && SPRITES[mon.name] ? monPlace(mon) : null
  const box = (thing, at) => [{ thing, box: at }]
  const any = (list) => list.some(Boolean)
  return [
    ...(momRows ? box('mom', [ROOM_SPOTS.door[0], ROOM_SPOTS.door[1] - momRows.length, momRows[0].length, momRows.length]) : []),
    ...(trainer?.at === 'bed' ? box('trainer', [PILLOW[0], PILLOW[1], 12, HEAD_ROWS]) : trainer ? box('trainer', [ROOM_SPOTS[trainer.at][0], ROOM_SPOTS[trainer.at][1] - BIG_TRAINER_SIZE[1], ...BIG_TRAINER_SIZE]) : []),
    ...(shown ? box('mon', [shown.x, shown.top, shown.mon.rows[0].length, shown.mon.rows.length]) : []),
    ...restingOf(scene).flatMap((one) => {
      const place = monPlace(one)
      return box('rest', [place.x, place.top, place.mon.rows[0].length, place.mon.rows.length])
    }),
    ...eventSpots(scene.event).flatMap((at) => box('event', at)),
    ...(any(trophies.fossils) ? box('fossils', [131, 3, 14, 3]) : []),
    ...(trophies.champion ? box('league', [SHELF_AT[0] + 1, SHELF_AT[1] - CUP.length, CUP[0].length, CUP.length]) : []),
    ...(decor.cup ? box('tower', [118, SHELF_AT[1] - CUP.length, CUP[0].length, CUP.length]) : []),
    ...(decor.plushes.length > 0 ? box('plushes', [PLUSH_AT[0], SHELF_AT[1] - 9, PLUSH_AT.at(-1) + 9 - PLUSH_AT[0], 9]) : []),
    ...(any(trophies.legends) ? box('legends', [WINDOW_AT[0] + 2, WINDOW_AT[1] + 21, 25, GEM.length]) : []),
    ...box('badges', [...CASE_AT, BADGE_CASE[0].length, BADGE_CASE.length]),
    ...decor.posters.slice(0, POSTER_AT.length).flatMap((_, i) => box('posters', [POSTER_AT[i], 3, 14, 18])),
    ...(decor.console ? box('console', [48, 51, 10, 3]) : []),
    ...box('pc', [96, 34, MONITOR(false)[0].length, MONITOR(false).length]),
    ...box('pc', [90, 46, DESK[0].length, DESK.length]),
    ...box('tv', [42, 26, TV(true)[0].length, TV(true).length]),
    ...box('tv', [40, 40, CABINET[0].length, CABINET.length]),
    ...box('bed', [112, 54, BED[0].length, BED.length]),
    ...box('window', [...WINDOW_AT, ...WINDOW_SIZE]),
    ...box('wardrobe', [130, 6, WARDROBE[0].length, WARDROBE.length]),
    ...box('rug', [58, 72, 40, 14]),
    ...(decor.plant ? box('plant', [...BUSH_AT, BUSH[0].length, BUSH.length + POT.length]) : []),
    ...box('dexshelf', [...DEX_CASE_AT, DEX_CASE[0].length, DEX_CASE.length]),
  ]
}
// The boxes the day's happening takes in the room, the window's sparks being the window's
const eventSpots = (event) => {
  const prop = EVENT_PROPS[event]
  return prop ? [prop.at, ...(prop.more ?? [])].map((at) => [...at, prop.rows[0].length, prop.rows.length]) : []
}

// The three layers as SVG, each kept once made: the back, the front, and the light. The front's
// looks come round every LOOKS_EVERY frames: the mon's hop, the screen, and the Zs
const LOOKS_EVERY = 24
const backs = new Map()
const fronts = new Map()
export function roomPicture(scene) {
  const backKey = JSON.stringify([scene.sky, scene.rain, scene.decor, scene.trophies, scene.bush, scene.books, scene.tv, scene.event, scene.season])
  const frontKey = JSON.stringify([scene.frame % LOOKS_EVERY, scene.sky, scene.trainer, scene.mon, scene.mom, scene.snack, scene.resting, scene.decor?.bedding])
  return { back: kept(backs, backKey, () => stampsSvg(backStamps(scene), W, H)), front: kept(fronts, frontKey, () => stampsSvg(frontStamps(scene), W, H)), light: lightSvg(scene.sky) }
}
