import { SPARKLE, stamp } from './art.js'
import { ALL_LEGENDARY, CHARM_ROLLS, DEX, dexKey, hasShinyCharm, isCaught, MASUDA_ROLLS, pickWild, SPECIAL, tierOf } from './dex.js'
import { BABIES, preEvolutionOf } from './evolutions.js'
import { MONS } from './sprites.js'
import { t } from './i18n.js'

// The Egg, kept as plain data in the store, so every session carries the same one. The mon
// on show finds one every EGG_TURNS answered turns while you carry none. As in the games,
// where an Egg hatches after so many steps, it hatches after so many tool calls that work,
// more for a rarer mon. Inside is a gen 1 base form or a gen 2 baby you haven't caught, if any
// is left.
// What's inside stays a secret until it hatches, so how many steps it takes is never shown,
// only how far along it is. Its last step leaves it ready, and it hatches when you say so. Its shell shows how rare it is, though: cream for a common mon,
// blue for an uncommon one, and gold for a rare one, the rarer the livelier.

export const EGG_TURNS = 40
export const EGG_STEPS = { common: 300, uncommon: 500, rare: 800 }
const EGG_SHINY_ODDS = 1 / 64

// An Egg's shiny or not, with the Shiny Charm's rolls and, for an Egg from a mon another
// trainer sent, the Masuda method's
export const eggVariant = (dex, random, odds = EGG_SHINY_ODDS, masuda = false) =>
  random() < odds * (1 + (hasShinyCharm(dex) ? CHARM_ROLLS : 0) + (masuda ? MASUDA_ROLLS : 0)) ? 'shiny' : 'default'
// How long the Egg shakes before it bursts, and how long the burst takes
export const HATCH_TICKS = 60
const BURST_TICKS = 16
// How long a step's hop and sparkles last
const STEP_TICKS = 12

// o outline, e shell, g spots, h shine. The cracks run deeper as it nears hatching.
export const EGG = ['..oo..', '.oeho.', 'oeeheo', 'ogeego', 'oeegeo', 'ogeeeo', 'oeegeo', '.oooo.']
const CRACKS = [
  [0.5, ['..oo..', '.oeho.', 'oeeheo', 'ogeogo', 'oeegeo', 'ogeeeo', 'oeegeo', '.oooo.']],
  [0.8, ['..oo..', '.oeho.', 'oeoheo', 'ogeogo', 'oeoeeo', 'ogeeeo', 'oeegeo', '.oooo.']],
  [0.95, ['..oo..', '.oeho.', 'oeoheo', 'ogeogo', 'oeoeoo', 'ogeoeo', 'oeegeo', '.oooo.']],
]
// Each rarity's look: its shell's colors (c a crack, l the shell lit from inside), the
// sparks it throws off, and the flash it bursts in
const flashOf = (color) => ({ o: color, e: color, g: color, h: color, c: color, l: color })
const EGG_LOOKS = {
  common: {
    colors: { o: 0x7a6a48, e: 0xf3ead2, g: 0x76b852, h: 0xffffff, c: 0x4a3a28, l: 0xfff6c8 },
    spark: SPARKLE,
    flash: flashOf(0xffffff),
  },
  uncommon: {
    colors: { o: 0x35557f, e: 0xa9d2f5, g: 0xe2e8ef, h: 0xffffff, c: 0x22385a, l: 0xe4f2ff },
    spark: { s: 0xdfe6ef, w: 0xffffff },
    flash: flashOf(0xffffff),
  },
  rare: {
    colors: { o: 0x8a6510, e: 0xf2c43c, g: 0x8448c4, h: 0xfff6d0, c: 0x5a3a08, l: 0xfff0a8 },
    spark: { s: 0xffd54f, w: 0xffffff },
    flash: flashOf(0xfff3a0),
  },
}
const lookOf = (egg) => EGG_LOOKS[egg.tier] ?? EGG_LOOKS.common
export const eggColors = (egg) => lookOf(egg).colors
// A piece of shell thrown off as it bursts
const SHARD = ['oe', 'ee']
const SPARK = ['.s.', 'sws', '.s.']

// The Egg as saved, or null when what's saved isn't one
export const eggOf = (saved) =>
  saved && typeof saved === 'object' && MONS.includes(saved.mon) && Number.isFinite(saved.steps) && Number.isFinite(saved.total) ? saved : null

// The uncommon and rare Eggs given while one is carried wait in line for it to hatch, oldest
// first, saved as a list of Eggs; anything in it that isn't one is left out
export const eggsWaitingOf = (saved) => (Array.isArray(saved) ? saved.map(eggOf).filter(Boolean) : [])
// The one that starts next: the first rare one, else the oldest
export const nextWaiting = (waiting) => waiting.find((egg) => egg.tier === 'rare') ?? waiting[0] ?? null

// Every mon an Egg can hold: gen 1's base forms, but a legendary or a mon that comes only for
// a reason, and gen 2's babies, uncommon, each its own entry
export const EGG_MONS = [...DEX.filter((key) => preEvolutionOf(key) === null && !SPECIAL.includes(key)), ...BABIES]
// Of mons an Egg may hold, those it may now: gen 2's babies only once Johto has opened, so no Egg
// tells of Johto before
export const eggsFor = (mons, johto) => (johto ? mons : mons.filter((key) => !BABIES.includes(key)))

// A new Egg: a mon of EGG_MONS not caught yet, by the wild's odds of its tier, or any of them
// once every one is caught, the babies only once Johto has opened
export function newEgg(dex, random, johto = true) {
  const mons = eggsFor(EGG_MONS, johto)
  const uncaught = mons.filter((key) => !isCaught(dex[key]))
  const { mon, key, tier } = pickWild(random, uncaught.length > 0 ? uncaught : mons)
  return { mon, key, tier, variant: eggVariant(dex, random), steps: 0, total: EGG_STEPS[tier] }
}

// An Egg of one of the mons given, one not caught yet when there is one; null with none given
export function eggAmong(dex, mons, random) {
  if (mons.length === 0) return null
  const uncaught = mons.filter((key) => !isCaught(dex[key]))
  const pool = uncaught.length > 0 ? uncaught : mons
  const mon = pool[Math.floor(random() * pool.length)]
  const tier = tierOf(mon)
  return { mon, key: mon, tier, variant: eggVariant(dex, random), steps: 0, total: EGG_STEPS[tier] }
}
// An Egg of the tier given as a gift: one of EGG_MONS of that rarity, one not caught yet when
// there is one, the babies only once Johto has opened
export const tierEgg = (dex, tier, random, johto = true) => eggAmong(dex, eggsFor(EGG_MONS, johto).filter((key) => tierOf(key) === tier), random)

// An event's present: an Egg holding one of its mons, one not caught yet when there is one
export function giftEgg(mons, dex, random) {
  const uncaught = mons.filter((key) => !isCaught(dex[key]))
  const pool = uncaught.length > 0 ? uncaught : mons
  const mon = pool[Math.floor(random() * pool.length)]
  const tier = tierOf(mon)
  return { mon, key: mon, tier, variant: eggVariant(dex, random), steps: 0, total: EGG_STEPS[tier] }
}

// Two buddies out together, both at DAYCARE_FRIENDSHIP or more, find an Egg every
// DAYCARE_TURNS answered turns they spend so while no Egg is carried, as the Day Care's
// pairs do in the games. Inside is the base form of one of their families, at twice the
// odds of a shiny, and more when one of them came from another trainer. A legendary mon
// never breeds.
export const DAYCARE_TURNS = 20
export const DAYCARE_FRIENDSHIP = 150
const DAYCARE_SHINY_ODDS = 1 / 32

// The first of a mon's family, as the Pokédex keys it
export function baseOf(name) {
  let base = dexKey(name)
  while (preEvolutionOf(base) !== null) base = preEvolutionOf(base)
  return base
}

export const canBreed = (name) => !ALL_LEGENDARY.includes(baseOf(name))

export function daycareEgg(pair, random, { dex = {}, masuda = false } = {}) {
  const mon = baseOf(pair[Math.floor(random() * pair.length)])
  const tier = tierOf(mon)
  return { mon, key: dexKey(mon), tier, variant: eggVariant(dex, random, DAYCARE_SHINY_ODDS, masuda), steps: 0, total: EGG_STEPS[tier], daycare: true }
}

// How far along it is, from 0 to 1
export const eggShare = (egg) => Math.min(1, egg.steps / egg.total)

// What checking on it tells, the nearer to hatching the more it stirs, as in the games
const EGG_WORDS = [
  [0.95, "Sounds come from inside! It's going to hatch soon!"],
  [0.8, 'It wobbles now and then. It may be close to hatching.'],
  [0.4, 'It moves around inside sometimes.'],
  [0, 'It looks like it will take a while to hatch.'],
]
export const eggWords = (egg, hatching) =>
  hatching ? t('Oh? It is hatching!') : egg.ready ? t("It's ready to hatch!") : t(EGG_WORDS.find(([at]) => eggShare(egg) >= at)[1])

// The Eggs waiting in line behind the one carried, as a sentence, or '' for none
export const waitingWords = (count) => (count === 0 ? '' : count === 1 ? t('1 Egg waits its turn, starting as the one you carry hatches.') : t('{n} Eggs wait their turn, each starting as the one you carry hatches.', { n: count }))

export const eggArt = (egg, hatching) => (hatching ? CRACKS.at(-1)[1] : CRACKS.findLast(([at]) => eggShare(egg) >= at)?.[1] ?? EGG)

// How far the Egg rocks this tick: still at first, then a pixel to either side now and then,
// more often the closer it is, and back and forth fast while it hatches
const WOBBLE_EVERY = [[0.95, 20], [0.8, 40], [0.5, 80]]
export function eggWobble(egg, hatching, tick) {
  if (hatching) return Math.floor(tick / 2) % 2 === 0 ? -1 : 1
  const every = WOBBLE_EVERY.find(([at]) => eggShare(egg) >= at)?.[1]
  if (!every) return 0
  const beat = tick % every
  return beat === 0 || beat === 2 ? -1 : beat === 1 || beat === 3 ? 1 : 0
}

// The big Egg the desktop's row draws, BIG_WIDTH by BIG_HEIGHT pixels, wider at the bottom.
// Its crack runs from the top down a pixel at a time as the steps go by, so how far along it
// is shows on the shell, and close to hatching the shell pulses with a light from inside.
// c crack, l the shell lit from inside. sheen, when not null, is where a band of shine
// slanting across the shell is, along x + y / 2.
const BIG_WIDTH = 12
const BIG_HEIGHT = 16
const CRACK = [[7, 2], [6, 3], [6, 4], [7, 5], [8, 6], [8, 7], [7, 8], [6, 9], [5, 9], [4, 10], [4, 11], [5, 12], [6, 13], [7, 13]]
const SPOTS = ['3,6', '4,6', '3,7', '8,10', '9,10', '8,11', '4,13', '5,13', '8,3', '8,4']
const SHINE = ['4,2', '3,3', '3,4']
const GLOW_SHARE = 0.9
const bigEggs = new Map()
function bigEgg(cracked, lit, sheen = null) {
  const id = cracked + ' ' + lit + ' ' + sheen
  if (bigEggs.has(id)) return bigEggs.get(id)
  const crack = new Set(CRACK.slice(0, cracked).map(([x, y]) => x + ',' + y))
  const inside = (x, y) => {
    const dy = (y - 9.5) / (y < 9.5 ? 9.5 : 6.5)
    const dx = (x - 5.5) / (y < 9.5 ? 4.6 + y * 0.1 : 5.6)
    return dx * dx + dy * dy <= 1
  }
  const rows = []
  for (let y = 0; y < BIG_HEIGHT; y++) {
    let row = ''
    for (let x = 0; x < BIG_WIDTH; x++) {
      const at = x + ',' + y
      if (!inside(x, y)) row += '.'
      else if (!inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1)) row += 'o'
      else if (crack.has(at)) row += 'c'
      else if (SHINE.includes(at)) row += 'h'
      else if (SPOTS.includes(at)) row += 'g'
      else if (sheen !== null && Math.abs(x + y / 2 - sheen) < 1) row += 'h'
      else row += lit ? 'l' : 'e'
    }
    rows.push(row)
  }
  bigEggs.set(id, rows)
  return rows
}

// It sways a pixel either way every so often, more often the closer it is to hatching
const SWAY = [-1, -1, 0, 1, 1, 0]
const SWAY_EVERY = [[0.8, 30], [0.5, 60], [0, 100]]
function sway(egg, tick) {
  const every = SWAY_EVERY.find(([at]) => eggShare(egg) >= at)[1]
  return SWAY[tick % every] ?? 0
}

// An uncommon or rare Egg's shine sweeps across it every so many ticks, faster than it goes
// round for a rare one, taking SHEEN_TICKS, a pixel and a half further each tick
const SHEEN_EVERY = { uncommon: 120, rare: 70 }
const SHEEN_TICKS = 16
function sheenAt(egg, tick) {
  const every = SHEEN_EVERY[egg.tier]
  if (!every || tick % every >= SHEEN_TICKS) return null
  return (tick % every) * 1.5 - 2
}

// A rare Egg twinkles: a spark by it in turn, each for half of TWINKLE_TICKS
const TWINKLES = [[-3, 2], [12, 4], [-2, 10], [13, 11], [5, -3]]
const TWINKLE_TICKS = 12
function twinkleStamps(egg, x, ground, tick) {
  if (egg.tier !== 'rare' || tick % TWINKLE_TICKS >= TWINKLE_TICKS / 2) return []
  const [dx, dy] = TWINKLES[Math.floor(tick / TWINKLE_TICKS) % TWINKLES.length]
  return [stamp(x + dx, Math.max(0, ground + dy), SPARK, lookOf(egg).spark)]
}

// The burst throws more shell and sparks off a rarer Egg, and a rare one flashes longer
const BURST = {
  common: { shards: 3, sparks: 5, flash: 4 },
  uncommon: { shards: 4, sparks: 8, flash: 4 },
  rare: { shards: 5, sparks: 12, flash: 7 },
}
const BURST_SPARKS = [[-7, -2], [9, -1], [1, -4], [-4, 6], [10, 7], [-8, 9], [12, 3], [4, -5], [-6, 1], [11, 10], [-2, -4], [7, 12]]

// The Egg row's picture, ROW_WIDTH by ROW_HEIGHT pixels, as stamps: the big Egg on the
// ground in the middle, swaying, hopping with sparkles for a step, then shaking as it
// hatches and bursting at the end in a flash, its shell flying off. An uncommon or rare one
// also shines now and then, and a rare one twinkles.
export const ROW_WIDTH = 24
export const ROW_HEIGHT = 20
export function eggRowStamps(egg, { hatching, tick, steppedAt }) {
  const x = Math.floor((ROW_WIDTH - BIG_WIDTH) / 2)
  const ground = ROW_HEIGHT - BIG_HEIGHT
  const look = lookOf(egg)
  if (hatching) {
    const age = tick - hatching.start
    const bursting = age - (HATCH_TICKS - BURST_TICKS)
    const whole = bigEgg(CRACK.length, Math.floor(tick / 3) % 2 === 0)
    if (bursting < 0) return [stamp(x + eggWobble(egg, hatching, tick), ground, whole, look.colors), ...twinkleStamps(egg, x, ground, tick)]
    const burst = BURST[egg.tier] ?? BURST.common
    const flash = bursting < burst.flash ? [stamp(x, ground, whole, look.flash)] : []
    const shards = [-1, 1].flatMap((side) =>
      Array.from({ length: burst.shards }, (_, k) =>
        stamp(x + 5 + side * (bursting + k * 2), ground + 4 + (k % 3) * 4 - Math.floor(bursting / (k + 2)), SHARD, look.colors),
      ),
    )
    const sparks = BURST_SPARKS.slice(0, burst.sparks).map(([dx, dy]) => stamp(x + 4 + dx, Math.max(0, ground + dy), SPARK, look.spark))
    return [...flash, ...sparks, ...shards]
  }
  const share = eggShare(egg)
  const lit = share >= GLOW_SHARE && Math.floor(tick / 10) % 2 === 0
  const since = tick - steppedAt
  const stepping = since >= 0 && since < STEP_TICKS
  const hop = stepping && since < 6 ? -2 : 0
  const sparks = stepping ? [-6, 6, 0].map((dx, k) => stamp(x + 4 + dx, Math.max(0, ground + 2 - Math.floor(since / 2) - k * 2), SPARK, look.spark)) : []
  const shell = bigEgg(Math.floor(share * CRACK.length), lit, sheenAt(egg, tick))
  return [stamp(x + sway(egg, tick), ground + hop, shell, look.colors), ...sparks, ...twinkleStamps(egg, x, ground, tick)]
}
