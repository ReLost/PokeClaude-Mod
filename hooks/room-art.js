// Your room in Pallet Town as the Room tab's picture, ROOM_SIZE pixels, as Professor Oak's Lab is
// drawn: the door to the stairs, the window, posters, a shelf of plushes, a wardrobe; the TV on its
// cabinet with a console, the PC on its desk, the bed, a rug, a plant, and your trophies: the badges,
// the League's cup, the fossils, and the legends caught. Your trainer, your mon on
// show, and now and then Mom, in the doorway. The decorations are the ones you earned, as
// roomdecor.js tells; play/roompane.js puts the scene together; this draws it.

import { stamp } from './art.js'
import { SPRITES } from './frames.js'
import { bigNpcArt } from './npc-art.js'
import { stampsSvg } from './paint.js'
import { sleepingFrame } from './sprites.js'
import { BIG_TRAINER_SIZE, trainerStamps } from './trainer-art.js'
import { BADGE, BADGE_INKS, block, CUP, FLOOR_INKS, kept, lift, lightSvg, MONITOR, ROOM_INKS, ROOM_SIZE, roomRows, shrunk, WALL_INKS, WINDOW_SIZE, windowInks, windowRows, zsOver } from './rooms.js'

const [W, H] = ROOM_SIZE
const INKS = { ...ROOM_INKS, x: 0xf0f0f0, X: 0xd8d8e0, Q: 0xc84040, q: 0xa03030, u: 0x3a6aa0, Y: 0xf0d060 }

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
export const ROOM_SPOTS = { tv: [58, 74], desk: [68, 64], rug: [84, 84], bed: [128, 66], door: [15, 40] }
const PILLOW = [114, 56]
const HEAD_ROWS = 6

// The back: what changes only with the hour, the weather, and the decorations
function backStamps(scene) {
  const { decor, sky, rain } = scene
  return [
    ...(decor.plant ? [stamp(18, 78, BUSH, INKS), stamp(18, 83, POT, INKS)] : []),
    stamp(58, 72, rugRows(decor.rug), INKS),
    ...(decor.console ? [stamp(48, 51, CONSOLES[decor.console], INKS)] : []),
    stamp(90, 46, DESK, INKS),
    stamp(42, 26, TV(sky !== 'night'), INKS),
    stamp(40, 40, CABINET, INKS),
    ...decor.plushes.slice(0, PLUSH_AT.length).flatMap((name, i) => (SPRITES[name] ? [plushStamp(name, PLUSH_AT[i])] : [])),
    ...(decor.cup ? [stamp(118, SHELF_AT[1] - CUP.length, CUP, INKS)] : []),
    ...trophyStamps(scene.trophies),
    stamp(...SHELF_AT, SHELF, INKS),
    ...decor.posters.slice(0, POSTER_AT.length).flatMap((key, i) => posterStamps(key, POSTER_AT[i])).map((s) => ({ ...s, y: s.y + 3 })),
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
function monPlace({ name, variant, at, asleep }) {
  const mon = shrunk(name, variant, asleep ? 22 : 30, asleep ? sleepingFrame(name, 'idle', variant) : undefined)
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
// The front: who's in the room, nearest first, and the bed over a sleeper, the lamp lit by night
function frontStamps(scene) {
  const { frame, trainer, mon, mom } = scene
  const sleeping = trainer?.at === 'bed'
  const momArt = bigNpcArt('mom')
  return [
    ...(mon ? monStamps(mon, frame) : []),
    ...(sleeping ? [...trainerAt(trainer), stamp(112, 54, BED, INKS)] : []),
    ...(trainer && !sleeping ? trainerAt(trainer) : []),
    ...(mom ? [stamp(ROOM_SPOTS.door[0], ROOM_SPOTS.door[1] - momArt.rows.length, momArt.rows, momArt.colors)] : []),
    ...(sleeping ? [] : [stamp(112, 54, BED, INKS)]),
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
    ...(decor.plant ? box('plant', [18, 78, BUSH[0].length, BUSH.length + POT.length]) : []),
  ]
}

// The three layers as SVG, each kept once made: the back, the front, and the light. The front's
// looks come round every LOOKS_EVERY frames: the mon's hop, the screen, and the Zs
const LOOKS_EVERY = 24
const backs = new Map()
const fronts = new Map()
export function roomPicture(scene) {
  const backKey = JSON.stringify([scene.sky, scene.rain, scene.decor, scene.trophies])
  const frontKey = JSON.stringify([scene.frame % LOOKS_EVERY, scene.sky, scene.trainer, scene.mon, scene.mom])
  return { back: kept(backs, backKey, () => stampsSvg(backStamps(scene), W, H)), front: kept(fronts, frontKey, () => stampsSvg(frontStamps(scene), W, H)), light: lightSvg(scene.sky) }
}
