// The truck by the pier at Vermilion Harbor in pixels, as wide as three of the errands' people and
// as tall: k its outline, W and w its white and grey, B its stripe, g and G the windscreen, y and r
// its lights, t, d, and h its wheels, x the shadow under it, and p, P, and q a pink glimmer there
// once something waits under it. Its photo, for a poster in your room, is the same in small.

import { stamp } from './art.js'
import { stampsSvg } from './svg.js'

const TRUCK = [
  '............kkkkkkkkkkkkkkkkkkkkkk',
  '............kWWWWWWWWWWWWWWWWWWWWk',
  '............kWWWWWWWWWWWWWWWWWWWWk',
  '....kkkkkkkkkWWWWWWWWWWWWWWWWWWWWk',
  '...kGGgggWWWkWWWWWWWWWWWWWWWWWWWWk',
  '...kgggggWWWkBBBBBBBBBBBBBBBBBBBBk',
  'kkkggggggWWWkBBBBBBBBBBBBBBBBBBBBk',
  'kWWWWWWWWWWWkWWWWWWWWWWWWWWWWWWWWk',
  'yWWWWWWWWWWWkWWWWWWWWWWWWWWWWWWWWr',
  'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
  'kwwwwtttwwwwwwwwwwwwwwwwwwtttwwwwk',
  'kkkkttdttkkkkkkkkkkkkkkkkttdttkkkk',
  '...tthhhtt..............tthhhtt...',
  '...tthhhtt..............tthhhtt...',
  '...xttdttxxxxxxxxxxxxxxxxttdttxx..',
  '...xxtttxxxxxxxxxxxxxxxxxxtttxxx..',
  '..................................',
]
// The glimmer under it, as [x, y, ink]
const GLIMMER = [[14, 12, 'p'], [17, 12, 'q'], [20, 12, 'q'], [17, 13, 'p'], [15, 14, 'q'], [16, 14, 'p'], [17, 14, 'P'], [18, 14, 'p'], [19, 14, 'q'], [17, 15, 'p'], [21, 15, 'p'], [17, 16, 'q']]
const INKS = { k: 0x2a2a2a, W: 0xf2f2f2, w: 0xc4c6d0, B: 0x3a6ab0, g: 0x9ad0ec, G: 0xd8f0fa, y: 0xffd84a, r: 0xd04040, t: 0x303034, d: 0x5a5a64, h: 0x9a9aa4, x: 0x3a3a44, p: 0xff9ed0, P: 0xffd6ec, q: 0xc0789a }

export const TRUCK_SIZE = [TRUCK[0].length, TRUCK.length]

const glimmering = () => TRUCK.map((row, y) => [...row].map((ink, x) => GLIMMER.find((g) => g[0] === x && g[1] === y)?.[2] ?? ink).join(''))
const svgs = new Map()
export function truckSvg(glimmer) {
  if (!svgs.has(glimmer)) svgs.set(glimmer, stampsSvg([stamp(0, 0, glimmer ? glimmering() : TRUCK, INKS)], ...TRUCK_SIZE))
  return svgs.get(glimmer)
}

// The photo: the sky, the truck, and the glimmer under it, 12 by 16, filling a poster's frame
export const TRUCK_PHOTO = [
  'aaaaaaaaaaaa', 'aaaaaaaaaaaa', 'aaaaaaaaaaaa', 'aaaaaaaaaaaa', 'aaaaaaaaaaaa', 'aaaakkkkkkkk', 'aaaakWWWWWWk', 'akkkkBBBBBBk', 'kgWWkWWWWWWk',
  'kWWWWWWWWWWk', 'kkdkkkkkkdkk', 'ssdssPsssdss', 'ssssPpPsssss', 'sssssPssssss', 'ssssssssssss', 'ssssssssssss',
]
export const TRUCK_PHOTO_INKS = { a: 0xa8d8f0, k: 0x2a2a2a, W: 0xf2f2f2, B: 0x3a6ab0, g: 0x9ad0ec, d: 0x5a5a64, s: 0x8a8a94, p: 0xff9ed0, P: 0xffd6ec }
