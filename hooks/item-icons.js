// Each item's picture for the bag: the PokéAPI sprites in items-art.js, and the Link Cable,
// which has none there, drawn here in their style.

import { stamp } from './art.js'
import { BERRY_ITEMS, berryIcon } from './garden.js'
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

const ITEM_ICONS = { ...ITEM_ART, 'Link Cable': LINK_CABLE, ...Object.fromEntries(BERRY_ITEMS.map((berry) => [berry, berryIcon(berry)])) }

// An item's picture as SVG, kept once made, since the bag draws them all at a time
const itemSvgs = new Map()
export function itemSvg(item) {
  if (!itemSvgs.has(item)) {
    const { rows, colors } = ITEM_ICONS[item]
    itemSvgs.set(item, stampsSvg([stamp(0, 0, rows, colors)], rows[0].length, rows.length))
  }
  return itemSvgs.get(item)
}
