import { INKS, stamp } from './art.js'
import { ALL_LEGENDARY, dexKey } from './dex.js'
import { BABIES, evolutionsOf, preEvolutionOf } from './evolutions.js'
import { SPRITES } from './frames.js'
import { levelOf } from './records.js'
import { boxOf, COLORS } from './sprites.js'
import { S } from './state.js'
import { MON_TYPES } from './types.js'

// A mighty mon's trail: the last of a family of three, from Lv. 50, or a legend at any level,
// leaves specks of its types behind it as it walks, on the scene, in a buddy's row, and on the
// Ranch, each gone in a moment

export const MIGHTY_LEVEL = 50
// The forms before a mon, an Egg's baby leading into its family counted too, as Pichu's into
// Pikachu's, though the dex keeps it apart
const babyOf = (key) => BABIES.find((baby) => evolutionsOf(baby).some((entry) => entry.into === key)) ?? null
const formBefore = (key) => preEvolutionOf(key) ?? babyOf(key)
export const stagesUnder = (key) => (formBefore(key) ? 1 + stagesUnder(formBefore(key)) : 0)
// The first form of a mon's family, an Egg's baby counted
export const firstForm = (key) => (formBefore(key) ? firstForm(formBefore(key)) : key)
export function isMighty(name) {
  const key = dexKey(name)
  return ALL_LEGENDARY.includes(key) || (stagesUnder(key) >= 2 && Boolean(S.stats[name]) && levelOf(name) >= MIGHTY_LEVEL)
}

// Each type's specks: their color, then the dimmer one they fade to, and how they go: rising like
// embers, lying where they fell like dust, or flickering like sparks; the near-white ones darker
// on a light theme, so they show
const SPECKS = {
  Normal: { colors: [0xe8e0d0, 0xa8a090], drift: 'lie' },
  Fire: { colors: [0xffb030, 0xe04818], drift: 'rise' },
  Water: { colors: [0x60b8ff, 0x3070d0], drift: 'lie' },
  Grass: { colors: [0x78e060, 0x389838], drift: 'lie' },
  Electric: { colors: [0xfff060, 0xffffff], drift: 'flicker' },
  Ice: { colors: [0xd8f8ff, 0x80d0f0], drift: 'rise' },
  Fighting: { colors: [0xe09060, 0xa05830], drift: 'lie' },
  Poison: { colors: [0xc070e0, 0x8040a8], drift: 'rise' },
  Ground: { colors: [0xd0a868, 0x907040], drift: 'lie' },
  Flying: { colors: [0xf0f8ff, 0xa8c8e8], drift: 'rise' },
  Psychic: { colors: [0xff80c0, 0xc04888], drift: 'rise' },
  Bug: { colors: [0xc8e040, 0x88a020], drift: 'lie' },
  Rock: { colors: [0xb8a888, 0x786850], drift: 'lie' },
  Ghost: { colors: [0x9878d8, 0x584090], drift: 'rise' },
  Dragon: { colors: [0x8070ff, 0x4838c0], drift: 'flicker' },
  Dark: { colors: [0x705848, 0x403028], drift: 'lie' },
  Steel: { colors: [0xd0d0e0, 0x9090a8], drift: 'flicker' },
}
const ON_LIGHT = {
  Normal: [0x8a8070, 0x5a5248],
  Electric: [0xd0a800, 0x907400],
  Ice: [0x40a0d0, 0x2a78a8],
  Flying: [0x7090c0, 0x506890],
  Steel: [0x8080a0, 0x585870],
}
// How long a speck lasts; a speck a tick at most, so never more than as many at once
export const TRAIL_TICKS = 30
const RISE_TICKS = 6

// A step of a mon's trail, kept on what holds it (the scene's state, a buddy, a mon of the
// ranch) as its trail, the mon it's of, and the column it was last at: its old specks gone, and,
// the mon a step of a column on and mighty, a new one just past the edge of its body it walks
// away from, a pixel to three up from the ground it stands on (y, the ground's row on the Ranch,
// 0 elsewhere), as it's drawn turned (flipped, mirrored, as a mon walking left is, or one backing
// up for a move); a jump, as a move landing or a mon sent home, leaves none; another mon put in
// its place starts afresh
export function stepTrail(holder, name, x, y = 0, flipped = null) {
  if (holder.trailName !== name) Object.assign(holder, { trail: [], trailX: null, trailName: name })
  const kept = (holder.trail ?? []).filter((speck) => S.tick - speck.born < TRAIL_TICKS)
  const was = holder.trailX
  holder.trailX = x
  if (was === null || was === undefined || Math.abs(x - was) !== 1 || !SPRITES[name] || !isMighty(name)) {
    holder.trail = kept
    return
  }
  // Its walk as drawn: facing right as drawn, mirrored facing left, unless told how it's turned
  const box = boxOf(SPRITES[name].variants.default.walk[0].rows, COLORS[name].default)
  const width = SPRITES[name].width
  const types = MON_TYPES[dexKey(name)] ?? ['Normal']
  const mirrored = flipped ?? x < was
  const [left, right] = mirrored ? [width - 1 - box.right, width - 1 - box.left] : [box.left, box.right]
  const back = x > was ? x + left - 1 : x + right + 1
  const count = holder.trailCount ?? 0
  holder.trailCount = count + 1
  holder.trail = [...kept, { x: back, y, lift: 1 + (count % 3), born: S.tick, type: types[count % types.length], from: x, off: back - x, wide: width }]
}

// A trail's specks as stamps, each placed where at puts it, [column, row]: bright at first, then
// dimmer, and thinning out pixel by pixel over its last quarter; embers rising as they go, sparks
// flickering. A block of size pixels a side each, as a shrunk band needs, so the shrink keeps it.
export function trailStamps(trail, at, size = 1) {
  const out = []
  const light = S.ink === INKS.light
  const rows = Array.from({ length: size }, () => 's'.repeat(size))
  for (const speck of trail ?? []) {
    const age = S.tick - speck.born
    const { drift } = SPECKS[speck.type] ?? SPECKS.Normal
    const colors = (light && ON_LIGHT[speck.type]) || (SPECKS[speck.type] ?? SPECKS.Normal).colors
    if (age < 0 || age >= TRAIL_TICKS) continue
    // Three ticks on, three off, so frames four ticks apart, as a slow one draws, see them flicker too
    if (drift === 'flicker' && age % 6 >= 3) continue
    if (age >= (TRAIL_TICKS * 3) / 4 && (age + speck.lift) % 2 === 0) continue
    const [x, y] = at(speck)
    const half = Math.floor((size - 1) / 2)
    out.push(stamp(x - half, y - half - (drift === 'rise' ? Math.floor(age / RISE_TICKS) : 0), rows, { s: colors[age < TRAIL_TICKS / 2 ? 0 : 1] }))
  }
  return out
}

// The trails of the mon on show and of the buddies out in their rows, a step each tick
export function stepTrails() {
  // Backing up for a move it faces the way it'll strike, else the way it walks
  stepTrail(S, S.mon, S.x, 0, S.attack?.backing ? S.attack.side === 'left' : S.facing === 'left')
  for (const b of S.buddies) {
    const m = b.crew?.[0]
    if (m) stepTrail(b, b.name, m.x, 0, b.attack?.backing ? b.attack.side === 'left' : m.facing === 'left')
  }
}
