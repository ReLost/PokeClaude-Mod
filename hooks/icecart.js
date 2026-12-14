// The ice cream stand's cart on the Ranch's meadow: a parasol in pink and white stripes on its pole,
// snowed on in winter, over a counter of tubs with a cone painted on its front, on two wheels; its
// server stands behind the counter, under the parasol, and a guest holds a cone.
import { stamp } from './art.js'

// The room the cart takes on the meadow, as its things are placed: as tall as it stands, and wider
// than it by CART_INSET either side, for the widest of its servers behind its counter
export const CART_INSET = 5
export const CART_ROOM = Array.from({ length: 25 }, () => '.'.repeat(20 + 2 * CART_INSET))
const CANOPY = [
  '.......HHWWHH.......',
  '....HHHWWHHWWHHH....',
  '..HHWWHHWWHHWWHHWW..',
  '.HWWHHWWHHWWHHWWHHW.',
  'HWHWHWHWHWHWHWHWHWHW',
  'H.H.H.H.H.H.H.H.H.H.',
]
const SNOW_TOP = ['.......nnnnnn.......', '....nnnnnnnnnnnn....']
const COUNTER = [
  'WWWWWWWWWWWWWWWWWWWW',
  'iIIIIIIIIIIIIIIIIIIi',
  'iIIIIIIII.f.IIIIIIIi',
  'iIIfIIyIIfffIIuIIHIi',
  'iIIIIIIIIoooIIIIIIIi',
  'iIIIIIIIII.o.IIIIIIi',
  'iiiiiiiiiiiiiiiiiiii',
  '..XXX..........XXX..',
  '..XXX..........XXX..',
]
export const CONE = ['.fff.', 'fffff', 'fffff', 'ooooo', '.opo.', '.ooo.', '..o..']
// Its colors by the theme, muted on the dark one like the rest of the meadow
export const CART_INKS = {
  dark: { H: 0xc87890, W: 0xd8d0c0, i: 0x4a72a8, I: 0x8aaed0, f: 0xc87898, y: 0xd8c060, u: 0x6aa8c8, X: 0x2a2020, o: 0xa87838, p: 0x8a6030, k: 0x5a4a3a, n: 0xc8d0dc },
  light: { H: 0xe890b0, W: 0xf4f0e8, i: 0x5a8ac8, I: 0x9ac4ec, f: 0xf0a0c0, y: 0xf0e080, u: 0x8ad0f0, X: 0x2a2a34, o: 0xc89048, p: 0xa8783a, k: 0x6a5a4a, n: 0xffffff },
}
// How far down its sprite the counter's top comes to on its server, so only its upper part shows;
// how high over the counter the parasol stands at least, and how far under its fringe a server's
// head stays, one with no eyes marked sinking further behind the counter the taller it is; and the
// counter's rows down to its wheels, a server cut off there
const HIDDEN_ROWS = 4
const CANOPY_HIGH = 16
const HEADROOM = 1
const SHOWN_MOST = CANOPY_HIGH - CANOPY.length - HEADROOM
const COUNTER_BODY = COUNTER.findIndex((row) => row.includes('X'))
// A server's rows over the counter: down to a row past its eyes, so they always show, the parasol
// standing as much higher, over the room its things keep, as the meadow always has room above it.
// Some stand a little higher yet: Seel, whose snout comes under its eyes, and Swinub and Piloswine,
// whose eyes their fur hides
export const SERVER_LIFTS = { seel: 2, swinub: 2, piloswine: 2 }
// The rows the parasol rises over the cart's room at most, as the meadow has above any room, under
// its fence, or as few as its place on the meadow leaves clear of the beds; a server taller yet
// sinks behind the counter as far
export const CART_RISE_MOST = 11
function shownRows(server, rise) {
  const sunk = Math.min(server.rows.length - HIDDEN_ROWS, SHOWN_MOST)
  const shown = !Number.isFinite(server.eyesBottom) ? sunk : Math.max(sunk, server.eyesBottom + 1)
  return Math.min(server.rows.length, shown + (server.lift ?? 0), SHOWN_MOST + Math.min(rise, CART_RISE_MOST))
}

// The cart's stamps, its counter's left column at left and its wheels' bottom on the row base, the one serving
// as its sprite's rows, colors, the row under its eyes, and how much higher it stands, or none, and snow on the parasol or not: the counter, over the
// server behind it, over the parasol and its pole
export function cartStamps({ left, base, server = null, snow = false, look = 'light', rise = CART_RISE_MOST }) {
  const inks = CART_INKS[look]
  const top = base - COUNTER.length + 1
  const shown = server ? shownRows(server, rise) : 0
  const serverTop = top - shown
  const canopyTop = top - Math.max(CANOPY_HIGH, shown + CANOPY.length + HEADROOM)
  const canopy = snow ? [...SNOW_TOP, ...CANOPY.slice(SNOW_TOP.length)] : CANOPY
  const pole = Array.from({ length: top - canopyTop - canopy.length }, () => 'k')
  return [
    stamp(left, top, COUNTER, inks),
    ...(server ? [stamp(left + Math.floor((COUNTER[0].length - server.rows[0].length) / 2), serverTop, server.rows.slice(0, top + COUNTER_BODY - serverTop), server.colors)] : []),
    stamp(left, canopyTop, canopy, inks),
    stamp(left + 2, canopyTop + canopy.length, pole, inks),
  ]
}

// A cone in a guest's hand, by the side of its sprite that far across and that tall, its feet at
// column x on the row ground, in the theme's look
export const coneStamp = (x, ground, [wide, tall], look = 'light') => stamp(x + wide - 2, ground - Math.round(tall * 0.6), CONE, CART_INKS[look])
