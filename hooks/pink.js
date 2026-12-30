import { ramped } from './festive.js'

// Pinkan Island's pink, from 1.6.3: each of a sprite's colors turned to a pink as light as it was,
// as the island's berries turn all who eat them

// The pinks, darkest first
const PINKS = [0x4a1c34, 0x8a3058, 0xb84878, 0xd86898, 0xf088b0, 0xf8a8c8, 0xfcc8dc, 0xfff0f6]
const pinked = new WeakMap()
export const pinkColors = (colors) => ramped(colors, PINKS, pinked)
