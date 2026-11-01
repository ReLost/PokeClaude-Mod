// Each item's picture for the bag: the PokéAPI sprites in items-art.js, and the Link Cable
// and the gyms' TMs, which have none there, drawn here in their style.

import { stamp } from './art.js'
import { BERRY_ITEMS, berryIcon } from './garden.js'
import { GYMS, tmItem } from './gyms.js'
import { ITEM_ART } from './items-art.js'
import { stampsSvg } from './paint.js'

// o outline, w shine, g grey, d dark grey, p cable, q cable's light side
const LINK_CABLE = {
  rows: [
    '..ooooo.............',
    '..owwgo.............',
    '..owggo.............',
    '..oggdo.............',
    '..odddo.............',
    '...oqpo.............',
    '...oqpo.............',
    '..oqqpo.............',
    '.oqqpo..............',
    '.oqpo.........ooooo.',
    '.oqpo.........owwgo.',
    '.oqpo.........owggo.',
    '.oqqpo........oggdo.',
    '..oqqpo.......odddo.',
    '...oqqpo.......oqpo.',
    '....oqqpoo....oqqpo.',
    '.....ooqqppoooqqpo..',
    '.......ooqqqqqqpo...',
    '.........oooooo.....',
  ],
  colors: { o: 0x313131, w: 0xefefff, g: 0xb5b5c5, d: 0x7b7b8c, p: 0x8c63c5, q: 0xb59cef },
}

// A TM: a disc with a hole, a shine at its top left and a shade at its bottom right, in the
// color of its leader's type
const TM_SIZE = 17
const TM_TINTS = { Rock: 0xb8a058, Water: 0x5890e8, Electric: 0xf0c830, Grass: 0x68c050, Poison: 0xa058c0, Psychic: 0xf06898, Fire: 0xf07830, Ground: 0xc89850 }
function tmIcon(type) {
  const middle = (TM_SIZE - 1) / 2
  const pixel = (x, y) => {
    const far = Math.hypot(x - middle, y - middle)
    if (far > middle + 0.4 || far < 1.5) return '.'
    if (far > middle - 0.6 || far < 2.5) return 'o'
    if (x + y < middle + 2 && far > 3.5) return 'w'
    return x + y > 3 * middle - 2 && far > 3.5 ? 'd' : 'c'
  }
  const rows = Array.from({ length: TM_SIZE }, (_, y) => Array.from({ length: TM_SIZE }, (_, x) => pixel(x, y)).join(''))
  const tint = TM_TINTS[type]
  const shaded = (((tint >> 16) * 0.7) << 16) | ((((tint >> 8) & 0xff) * 0.7) << 8) | ((tint & 0xff) * 0.7)
  return { rows, colors: { o: 0x313131, w: 0xefefff, c: tint, d: shaded } }
}

const ITEM_ICONS = {
  ...ITEM_ART,
  'Link Cable': LINK_CABLE,
  ...Object.fromEntries(BERRY_ITEMS.map((berry) => [berry, berryIcon(berry)])),
  ...Object.fromEntries(GYMS.map((gym) => [tmItem(gym), tmIcon(gym.type)])),
}

// An item's picture as SVG, kept once made, since the bag draws them all at a time
const itemSvgs = new Map()
export function itemSvg(item) {
  if (!itemSvgs.has(item)) {
    const { rows, colors } = ITEM_ICONS[item]
    itemSvgs.set(item, stampsSvg([stamp(0, 0, rows, colors)], rows[0].length, rows.length))
  }
  return itemSvgs.get(item)
}
