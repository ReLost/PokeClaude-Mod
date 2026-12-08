// The dig site at the Ruins of Alph, open with the Ruins, out of Cozy mode: dug by your work's time,
// a find every DIG_FIND_MS of it, about three days of work, faster with a helper from your Box, a
// Ground or Rock mon out of your party, each kind with its own gifts: its power, how fast it digs;
// its stamina, how long before it tires; its rest, how soon it's rested again; and its knack, the
// finds it turns up twice as often. Hours dug raise its rank, a little faster each. The helpers take
// turns by themselves, the next rested one, the fastest, stepping in as one tires, unless one is
// picked by hand or none is.
// Mostly an evolution stone or Rare Candy, now and then a Helix or Dome Fossil or one of the ancient
// ornaments for your room till you have them all, rarely Old Amber, and very rarely a stone carved
// with a letter you miss, calling its Unown. The pit goes down through four layers as finds come,
// all but the clay turning up some finds more often. On the ancient floor each find uncovers a piece
// of a mosaic too, picked at random among those still hidden. It never ends. Saved under alphDig
// { worked, helper, finds, found, auto, helpers, mosaic }, found all it ever found, helpers each
// helper's { dug, at, total }, the work it dug since it last rested, when it last dug, and all it
// ever dug, mosaic the pieces uncovered, each { piece, at }, in the order they came; the ornaments
// under alphOrnaments.
import { dexKey } from './dex.js'
import { rnd } from './effects/draw.js'
import { weightedPick } from './weighted.js'

const HOUR_MS = 60 * 60 * 1000
export const DIG_FIND_MS = 20 * HOUR_MS
// The finds kept, newest last, each { item | ornament | letter, at }
export const FINDS_KEPT = 20

// The ornaments, in the order the case in your room shows them
export const ORNAMENTS = ['pot', 'tablet', 'bell', 'mask', 'kabuto', 'bowl', 'idol', 'feather']
export const ORNAMENT_NAMES = {
  pot: 'Clay pot',
  tablet: 'Stone tablet',
  bell: 'Bronze bell',
  mask: 'Stone mask',
  kabuto: 'Jade Kabuto',
  bowl: 'Clay bowl',
  idol: 'Golden Unown idol',
  feather: 'Golden feather',
}

// What a find may be, by weight out of 100: an ornament while one is still missing, a letter
// stone while a letter of the panels awake is, each weighed in again otherwise
const STONES = ['Fire Stone', 'Water Stone', 'Thunder Stone', 'Leaf Stone', 'Moon Stone', 'Sun Stone']
const FOSSILS = ['Helix Fossil', 'Dome Fossil', 'Old Amber']
const FINDS = [
  ...STONES.slice(0, 5).map((item) => ({ item, weight: 9 })),
  { item: 'Sun Stone', weight: 6 },
  { item: 'Rare Candy', weight: 18 },
  { item: 'Helix Fossil', weight: 6 },
  { item: 'Dome Fossil', weight: 6 },
  { ornament: true, weight: 14 },
  { item: 'Old Amber', weight: 3 },
  { letter: true, weight: 2 },
]
// A helper's knack: the finds it turns up twice as often
export const KNACKS = {
  stones: (find) => STONES.includes(find.item),
  fossils: (find) => FOSSILS.includes(find.item),
  ornaments: (find) => Boolean(find.ornament),
  candy: (find) => find.item === 'Rare Candy',
}
export const KNACK_NAMES = { stones: 'evolution stones', fossils: 'fossils', ornaments: 'ornaments', candy: 'Rare Candy' }

// The pit's layers, each reached once so many finds came up before it, and how much more or less
// often it turns up the finds of a knack, a letter stone, or Old Amber
const FAVOURED = { ...KNACKS, letters: (find) => Boolean(find.letter), amber: (find) => find.item === 'Old Amber' }
export const LAYERS = [
  { name: 'Sand', at: 0, odds: { stones: 1.5, candy: 1.5, ornaments: 0.5 }, favours: 'Evolution stones and Rare Candy turn up more often here, ornaments less often.' },
  { name: 'Clay', at: 3, odds: {}, favours: 'A little of everything turns up here.' },
  { name: 'Bedrock', at: 9, odds: { fossils: 2 }, favours: 'Fossils and Old Amber turn up twice as often here.' },
  { name: 'Ancient floor', at: 19, odds: { ornaments: 2, letters: 2, amber: 2 }, favours: 'Ornaments, letter stones and Old Amber turn up twice as often here.' },
]
// The layer dug, by all that was found before, as its place among them
export const layerOf = (found) => LAYERS.findLastIndex((layer) => found >= layer.at)

// The mosaic on the ancient floor, in pieces, each uncovered by a find dug there, picked at random
// among those still hidden, so every pit shows them in an order of its own
export const MOSAIC_PIECES = 12
export const MOSAIC_LAYER = LAYERS.length - 1
const pieceOf = (saved) => (Number.isInteger(saved?.piece) && saved.piece >= 0 && saved.piece < MOSAIC_PIECES && Number.isFinite(saved.at) ? { piece: saved.piece, at: saved.at } : null)
function mosaicOf(saved) {
  const pieces = Array.isArray(saved) ? saved.map(pieceOf).filter(Boolean) : []
  return pieces.filter((piece, i) => pieces.findIndex((other) => other.piece === piece.piece) === i)
}
export const isMosaicWhole = (mosaic) => mosaic.length === MOSAIC_PIECES
// The mosaic with one more piece uncovered at at, random a number from 0 up to 1, or as it was, whole
export function withPiece(mosaic, at, random) {
  const hidden = Array.from({ length: MOSAIC_PIECES }, (_, piece) => piece).filter((piece) => !mosaic.some((uncovered) => uncovered.piece === piece))
  return hidden.length === 0 ? mosaic : [...mosaic, { piece: hidden[Math.floor(random * hidden.length)], at }]
}
const oddsOf = (find, layer) => Object.entries(layer.odds).reduce((odds, [kind, times]) => (FAVOURED[kind](find) ? odds * times : odds), 1)

// The find random() picks, as what's still missing allows, a helper's knack twice as likely, and
// as the layer dug favours it
export function pickFind(random, { ornaments, letters }, knack = null, layer = LAYERS[1]) {
  const open = FINDS.filter((find) => (!find.ornament || ornaments) && (!find.letter || letters))
  return weightedPick(open.map((find) => [find, find.weight * (knack && KNACKS[knack](find) ? 2 : 1) * oddsOf(find, layer)]), random)
}
// The find dug up at a time, rolled from it: what it is, and which of the ornaments or the letters
// still missing
export function findAt(at, { ornaments, letters }, knack = null, layer = LAYERS[1]) {
  const find = pickFind(() => rnd(at, 1), { ornaments: ornaments.length > 0, letters: letters.length > 0 }, knack, layer)
  const oneOf = (list) => list[Math.floor(rnd(at, 2) * list.length)]
  if (find.ornament) return { ornament: oneOf(ornaments) }
  if (find.letter) return { letter: oneOf(letters) }
  return { item: find.item }
}
// A find told with a toast: Old Amber, an ornament, and a letter stone; the rest go to the Bag quietly
export const isRareFind = (find) => find.item === 'Old Amber' || Boolean(find.ornament) || Boolean(find.letter)

// Each Ground or Rock kind, in the Pokédex's order, by its gifts out of 5: power, stamina, and
// rest, and its knack
export const DIGGERS = {
  sandshrew: [3, 2, 3, 'ornaments'],
  sandslash: [4, 3, 3, 'ornaments'],
  nidoqueen: [3, 4, 2, 'candy'],
  nidoking: [4, 3, 2, 'stones'],
  diglett: [4, 1, 4, 'stones'],
  dugtrio: [5, 2, 4, 'stones'],
  geodude: [2, 3, 2, 'stones'],
  graveler: [3, 4, 2, 'stones'],
  golem: [4, 5, 2, 'stones'],
  onix: [3, 4, 3, 'fossils'],
  cubone: [2, 2, 3, 'ornaments'],
  marowak: [3, 3, 3, 'ornaments'],
  rhyhorn: [3, 3, 1, 'fossils'],
  rhydon: [4, 4, 1, 'fossils'],
  omanyte: [1, 3, 4, 'fossils'],
  omastar: [2, 4, 3, 'fossils'],
  kabuto: [2, 2, 4, 'fossils'],
  kabutops: [3, 3, 4, 'fossils'],
  aerodactyl: [3, 2, 5, 'fossils'],
  sudowoodo: [2, 4, 3, 'stones'],
  wooper: [2, 2, 5, 'candy'],
  quagsire: [3, 3, 5, 'candy'],
  gligar: [3, 2, 4, 'ornaments'],
  steelix: [4, 5, 2, 'fossils'],
  shuckle: [1, 5, 3, 'candy'],
  magcargo: [2, 3, 2, 'stones'],
  swinub: [2, 2, 3, 'candy'],
  piloswine: [3, 4, 2, 'candy'],
  corsola: [1, 3, 4, 'candy'],
  phanpy: [2, 3, 3, 'ornaments'],
  donphan: [4, 4, 2, 'ornaments'],
  larvitar: [2, 3, 2, 'stones'],
  pupitar: [2, 4, 1, 'stones'],
  tyranitar: [5, 5, 1, 'stones'],
}
export const GIFT_MOST = 5
// A mon that can help, and its gifts
export const canDig = (name) => Boolean(DIGGERS[dexKey(name)])
export function giftsOf(name) {
  const [power, stamina, rest, knack] = DIGGERS[dexKey(name)]
  return { power, stamina, rest, knack }
}

// The ranks hours dug bring, each a little faster
export const RANKS = [
  { name: 'Novice', at: 0, pace: 1 },
  { name: 'Digger', at: 20 * HOUR_MS, pace: 1.1 },
  { name: 'Archaeologist', at: 60 * HOUR_MS, pace: 1.2 },
]
export const rankOf = (dig, name) => RANKS.filter((rank) => (dig.helpers[name]?.total ?? 0) >= rank.at).at(-1)

// How much faster than you alone it digs, by its power and rank; how much of your work it digs
// before it tires; and how long it rests from its last dig
export const paceOf = (dig, name) => (1.25 + 0.15 * giftsOf(name).power) * rankOf(dig, name).pace
export const staminaOf = (name) => (4 + 2 * giftsOf(name).stamina) * HOUR_MS
export const restOf = (name) => (36 - 6 * giftsOf(name).rest) * HOUR_MS

// A helper's work dug since it last rested, none once its rest has gone by since it last dug, or
// once it last dug ahead of now, as a clock set wrong had it; spent, it rests till then
const dugOf = (dig, name, now) => {
  const helper = dig.helpers[name]
  return helper && now >= helper.at && now - helper.at < restOf(name) ? helper.dug : 0
}
export const isResting = (dig, name, now) => dugOf(dig, name, now) >= staminaOf(name)
export const strengthOf = (dig, name, now) => 1 - dugOf(dig, name, now) / staminaOf(name)

// The helper that takes over: the fastest of those rested, then the one with the most strength left
export function nextHelper(dig, diggers, now) {
  const rested = diggers.filter((name) => !isResting(dig, name, now))
  return rested.sort((a, b) => paceOf(dig, b) - paceOf(dig, a) || strengthOf(dig, b, now) - strengthOf(dig, a, now) || a.localeCompare(b))[0] ?? null
}

// The helpers taking turns: with none digging, none picked or the one picked resting or gone, the
// next rested one steps in, the one picked staying while none is rested
const canHelp = (dig, name, diggers, now) => Boolean(name) && diggers.includes(name) && !isResting(dig, name, now)
export function rotated(dig, diggers, now) {
  if (!dig.auto || canHelp(dig, dig.helper, diggers, now)) return dig
  return { ...dig, helper: nextHelper(dig, diggers, now) ?? dig.helper }
}
// The one that digs a turn's work, the helpers having taken turns
export function diggerOf(dig, diggers, now) {
  const turned = rotated(dig, diggers, now)
  return canHelp(turned, turned.helper, diggers, now) ? turned.helper : null
}

// A turn's work at the dig, those that may help given: dug at the helper's pace while it isn't
// resting, as far as its strength lasts and the rest at your own, the helper tiring by it and its
// hours growing, and with the helpers taking turns, the next stepping in before and after
export function digOn(dig, workMs, { diggers, now }) {
  const turned = rotated(dig, diggers, now)
  const helper = diggerOf(dig, diggers, now)
  if (!helper) return { ...turned, worked: turned.worked + workMs }
  const paced = Math.min(workMs, staminaOf(helper) - dugOf(turned, helper, now))
  const worked = turned.worked + paced * paceOf(turned, helper) + (workMs - paced)
  const dug = { dug: dugOf(turned, helper, now) + paced, at: now, total: (turned.helpers[helper]?.total ?? 0) + paced }
  return rotated({ ...turned, worked, helpers: { ...turned.helpers, [helper]: dug } }, diggers, now)
}

// The dig as saved, each part kept in range
const findOf = (find) => Number.isFinite(find?.at) && (typeof find.item === 'string' || ORNAMENTS.includes(find.ornament) || (typeof find.letter === 'string' && find.letter.length === 1))
const helperOf = (name, helper) => ({
  dug: Math.min(staminaOf(name), Math.max(0, helper.dug)),
  at: helper.at,
  total: Number.isFinite(helper.total) ? Math.max(0, helper.total) : 0,
})
const helpersOf = (saved) =>
  saved && typeof saved === 'object' && !Array.isArray(saved)
    ? Object.fromEntries(
        Object.entries(saved)
          .filter(([name, helper]) => canDig(name) && Number.isFinite(helper?.dug) && Number.isFinite(helper?.at))
          .map(([name, helper]) => [name, helperOf(name, helper)]),
      )
    : {}
// The work past a find carried on to the next, a turn finding one at most; all it ever found, at
// least the finds kept, as a dig saved before it was counted
export function digOf(saved) {
  const finds = Array.isArray(saved?.finds) ? saved.finds.filter(findOf).slice(-FINDS_KEPT) : []
  return {
    worked: Number.isFinite(saved?.worked) ? Math.max(0, saved.worked) : 0,
    helper: typeof saved?.helper === 'string' ? saved.helper : null,
    finds,
    found: Number.isInteger(saved?.found) ? Math.max(finds.length, saved.found) : finds.length,
    auto: saved?.auto !== false,
    helpers: helpersOf(saved?.helpers),
    mosaic: mosaicOf(saved?.mosaic),
  }
}
// The ornaments as saved, each with when it was found
export function ornamentsOf(saved) {
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return {}
  return Object.fromEntries(ORNAMENTS.filter((key) => Number.isFinite(saved[key]) && saved[key] > 0).map((key) => [key, saved[key]]))
}
