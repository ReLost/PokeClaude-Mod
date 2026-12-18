// Apricorns and Kurt's balls. Each Johto place has an Apricorn tree of one color, and the day's
// route passing it has your mon pick some once a day; Kurt in Azalea Town makes a ball of one
// color a day from them, ready the next day. A ball of his is thrown by itself at a wild mon it
// suits, holding it better than the ball your badges give, or, the Friend Ball, making friends
// with it at once. Apricorn trees grow in your garden too, an Apricorn a day from each.
import { dexKey } from './dex.js'
import { baseOf } from './egg.js'
import { everyEvolutionOf, laterForms } from './evolutions.js'
import { growthStage } from './garden.js'
import { touredJohto } from './johto.js'
import { S } from './state.js'
import { isOpen } from './trainerlevel.js'
import { dayStill, farAhead } from './workdays.js'

// The colors, as the Apricorns are named, each with its fruit's inks: its color, shade and light
export const APRICORN_COLORS = ['Red', 'Blue', 'Yellow', 'Green', 'Pink', 'Black', 'White']
export const APRICORN_INKS = {
  Red: [0xe03a30, 0xa82420, 0xff9a8a],
  Blue: [0x3a78e0, 0x2450a8, 0xa8c8ff],
  Yellow: [0xf0c830, 0xc09018, 0xfff0a0],
  Green: [0x4ab050, 0x2e7a38, 0xb0e8a8],
  Pink: [0xf08ab8, 0xc85a8a, 0xffd0e4],
  Black: [0x3a3a44, 0x1e1e26, 0x8a8a98],
  White: [0xf0f0f0, 0xc0c0c8, 0xffffff],
}
export const apricornItem = (color) => color + ' Apricorn'
export const APRICORN_ITEMS = APRICORN_COLORS.map(apricornItem)

// The Moon Stone's families: a kind whose family evolves by one somewhere along it
const moonStoneOf = (mon) => everyEvolutionOf(mon).some((entry) => entry.item === 'Moon Stone')
const moonFamily = (mon) => [baseOf(mon), ...laterForms(baseOf(mon))].some(moonStoneOf)
// Kinds over 100 kg, for the Heavy Ball
const HEAVY = ['onix', 'steelix', 'snorlax', 'gyarados', 'lapras', 'golem', 'graveler', 'rhyhorn', 'rhydon', 'machamp', 'arcanine', 'dewgong', 'cloyster', 'dragonite', 'mantine', 'tyranitar', 'pupitar', 'donphan', 'ursaring', 'exeggutor', 'scizor', 'forretress', 'kingdra', 'meganium', 'entei', 'suicune', 'raikou', 'lugia', 'hooh', 'mewtwo']
// Kinds quick to be off, for the Fast Ball
const FAST = ['ponyta', 'rapidash', 'dodrio', 'jolteon', 'electrode', 'aerodactyl', 'crobat', 'persian', 'tauros', 'starmie', 'alakazam', 'dugtrio', 'sneasel', 'raikou', 'entei', 'suicune', 'jumpluff', 'pikachu', 'raichu', 'scyther']
// Kinds that evolve by friendship, for the Friend Ball
const friendly = (mon) => [mon, ...laterForms(mon)].some((kind) => everyEvolutionOf(kind).some((entry) => entry.friendship))

// Kurt's balls, by the Apricorn each is made of: its top's color and its marks' for its pictures,
// what it does, and how much better it holds a wild mon it suits, given { mon, fished, level,
// foeLevel, shown, fullMoon }: the wild kind, whether a rod hooked it, your mon's level and its, the
// kind of your mon fighting it, and whether the moon is full. The Level Ball, for any mon, is
// general, giving way to a ball made for the mon on a tie, as wild mons met far below your mon's
// level made its old four times beat every other. The Friend Ball holds no better, but the mon it
// holds starts with FRIEND_BALL_FRIENDSHIP.
export const FRIEND_BALL_FRIENDSHIP = 200
export const KURT_BALLS = [
  { name: 'Level Ball', apricorn: 'Red', top: 0x38383e, mark: 0xe03030, does: "Holds a mon of a lower level than your mon's twice as well, three times one of half its level or less", boost: ({ level, foeLevel }) => (level >= 2 * foeLevel ? 3 : level > foeLevel ? 2 : 1), general: true },
  { name: 'Lure Ball', apricorn: 'Blue', top: 0x2e8ad0, mark: 0xe03030, does: 'Holds a mon hooked by a rod three times as well', boost: ({ fished }) => (fished ? 3 : 1) },
  { name: 'Moon Ball', apricorn: 'Yellow', top: 0x3a4a80, mark: 0xf0d040, does: "Holds a mon of the Moon Stone's families four times as well, six under a full moon", boost: ({ mon, fullMoon }) => (moonFamily(mon) ? (fullMoon ? 6 : 4) : 1) },
  { name: 'Friend Ball', apricorn: 'Green', top: 0x3ca050, mark: 0xd03030, does: 'The mon it holds is friends with you at once', boost: () => 1, friend: ({ mon }) => friendly(mon) },
  { name: 'Love Ball', apricorn: 'Pink', top: 0xf08ab8, mark: 0xd02050, does: 'Holds a mon of the same family as yours fighting it four times as well', boost: ({ mon, shown }) => (baseOf(mon) === baseOf(shown) ? 4 : 1) },
  { name: 'Heavy Ball', apricorn: 'Black', top: 0x9aa2ac, mark: 0x2a3448, does: 'Holds a heavy mon, over 100 kg, three times as well', boost: ({ mon }) => (HEAVY.includes(dexKey(mon)) ? 3 : 1) },
  { name: 'Fast Ball', apricorn: 'White', top: 0xf0ecdc, mark: 0xe04020, does: 'Holds a quick mon four times as well', boost: ({ mon }) => (FAST.includes(dexKey(mon)) ? 4 : 1) },
]
export const KURT_BALL_NAMES = KURT_BALLS.map((ball) => ball.name)
export const ballOfApricorn = (color) => KURT_BALLS.find((ball) => ball.apricorn === color)

// The ball of Kurt's held that suits a wild mon best: the one holding it best, a general one giving
// way on a tie, if better than the badges' ball's hold, else the Friend Ball for a kind that evolves
// by friendship; null for none
// Holding better first, a general ball after one made for the mon on a tie
const byHold = (a, b) => b.boost - a.boost || (a.ball.general ? 1 : 0) - (b.ball.general ? 1 : 0)
export function kurtBallFor(held, wild, badgeBoost) {
  const have = KURT_BALLS.filter((ball) => (held[ball.name] ?? 0) > 0)
  const best = have.map((ball) => ({ ball, boost: ball.boost(wild) })).filter(({ boost }) => boost > badgeBoost).sort(byHold)[0]
  if (best) return { ball: best.ball, boost: best.boost }
  const friend = have.find((ball) => ball.friend?.(wild))
  return friend ? { ball: friend, boost: badgeBoost } : null
}

// Each Johto place's tree, by the place's name: none in a cave, a tower, or by the sea, nor at home
const APRICORN_TREES = {
  'Route 29': 'Green',
  'Route 30': 'Blue',
  'Route 31': 'Black',
  'Ruins of Alph': 'Yellow',
  'Azalea Town': 'White',
  'Ilex Forest': 'Green',
  'National Park': 'Red',
  'Ecruteak City': 'Pink',
  'Mahogany Town': 'Red',
  'Blackthorn City': 'Black',
}
export const treeAt = (place) => (Object.hasOwn(APRICORN_TREES, place) ? APRICORN_TREES[place] : null)

// Whether Apricorns and Kurt's balls are yours: out of Cozy mode, with the Bag open, once you have
// been to Azalea Town
export const kurtOpen = () => !S.cozy && isOpen('bag') && touredJohto('Azalea Town')
// Kurt's workshop's fold in the Bag, open as tabsOpen lists it: it and an item's card each shut the
// other as they open (play/buttons.js), as both at once could draw past what a drawing may hold
export const WORKSHOP_FOLD = 'bag-workshop'
// Kurt's workshop as the Bag shows it, and his forge's helpers at work: once he gave you his box
export const workshopShown = () => kurtOpen() && S.apricorns.met !== null
// One or two picked from a tree a day, two one time in PICK_TWO_ODDS
const PICK_TWO_ODDS = 3
export const apricornsPicked = (random) => (random() < 1 / PICK_TWO_ODDS ? 2 : 1)

// The Apricorns and Kurt's balls, kept under APRICORNS_KEY apart from the Bag, which a version
// before them would drop them from, as { met, box, balls, made, picked, kurt }: the day Kurt gave
// you the box; the Apricorns held by color, the balls by name, and those he ever made, each a
// count; the day each place's tree was last picked; and Kurt's
// work, { next, making }: the color picked by hand for his next ball, or null for the one held
// most, and the ball he is making, { ball, day }, ready the day after; and, from 1.4.3, the
// Apricorn trees of your garden as orchardOf has them; each sound, none at first.
// A later version's colors, balls and places are kept as saved, used only where they are known.
const countsOf = (saved) => (isRecord(saved) ? Object.fromEntries(Object.entries(saved).filter(([, n]) => Number.isInteger(n) && n > 0)) : {})
const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
export function apricornsOf(saved) {
  const kept = isRecord(saved) ? saved : {}
  const picked = isRecord(kept.picked) ? Object.fromEntries(Object.entries(kept.picked).filter(([, day]) => typeof day === 'string')) : {}
  const kurt = isRecord(kept.kurt) ? kept.kurt : {}
  const making = isRecord(kurt.making) && typeof kurt.making.ball === 'string' && typeof kurt.making.day === 'string' ? { ball: kurt.making.ball, day: kurt.making.day } : null
  return {
    ...kept,
    met: typeof kept.met === 'string' ? kept.met : null,
    box: countsOf(kept.box),
    balls: countsOf(kept.balls),
    made: countsOf(kept.made),
    picked,
    kurt: { ...kurt, next: APRICORN_COLORS.includes(kurt.next) ? kurt.next : null, making },
    garden: orchardOf(kept.garden),
  }
}
// The Apricorn trees of your garden, from 1.4.3: one planted by itself at a turn's end, of a color
// held PLANT_AT times or more that no tree of it has, the one held most, its Apricorn spent; the
// first once the garden and Kurt's box are yours, each next once the last bears fruit, ORCHARD_MOST
// at the most. Each grows with the waterings of your work, TREE_WATER of them, then gives an
// Apricorn a day. Kept as [{ color, water, picked }], picked the day it was last picked or null;
// each sound, a color twice kept once, a later version's colors kept as saved.
export const ORCHARD_MOST = 3
export const PLANT_AT = 5
export const TREE_WATER = 2500
export const treeRipe = (tree) => tree.water >= TREE_WATER
// How far a tree has grown, as a plot of the garden does: 1 a sapling, 2 a young tree, 3 in flower,
// 4 bearing fruit
export const treeStage = (tree) => (treeRipe(tree) ? 4 : growthStage(tree.water / TREE_WATER))
// The garden's trees as saved, sound, as kept above
function orchardOf(saved) {
  const trees = Array.isArray(saved) ? saved.filter((tree) => isRecord(tree) && typeof tree.color === 'string') : []
  return trees
    .filter((tree, i) => trees.findIndex((one) => one.color === tree.color) === i)
    .map((tree) => ({ ...tree, water: Math.min(TREE_WATER, Math.max(0, Number(tree.water) || 0)), picked: typeof tree.picked === 'string' ? tree.picked : null }))
}
// The color the garden's next tree is planted of, or null with none due
function colorToPlant({ box, garden }) {
  if (garden.length >= ORCHARD_MOST || (garden.length > 0 && !treeRipe(garden[garden.length - 1]))) return null
  const free = APRICORN_COLORS.filter((color) => box[color] >= PLANT_AT && !garden.some((tree) => tree.color === color))
  return free.sort((a, b) => box[b] - box[a])[0] ?? null
}
// A turn's end in your garden on the day, given the waterings of your work since the last: each tree
// not bearing yet grows with them, each bearing gives its Apricorn once a day, a later version's
// color left as it is, and the next is planted when due. As { record, told }, told holding { ripe }, { fruit } and { planted }, the
// colors, or null with nothing changed.
export function orchardDay(saved, { day, water }) {
  const told = []
  const fruit = []
  let box = saved.box
  let garden = saved.garden.map((tree) => {
    if (!APRICORN_COLORS.includes(tree.color)) return tree
    if (!treeRipe(tree)) {
      const grown = { ...tree, water: Math.min(TREE_WATER, tree.water + water) }
      if (treeRipe(grown)) told.push({ ripe: tree.color })
      return grown
    }
    if (dayStill(tree.picked, day)) return tree
    box = counted(box, tree.color, 1)
    fruit.push(tree.color)
    return { ...tree, picked: day }
  })
  if (fruit.length > 0) told.push({ fruit })
  const color = colorToPlant({ box, garden })
  if (color) {
    box = counted(box, color, -1)
    garden = [...garden, { color, water: 0, picked: null }]
    told.push({ planted: color })
  }
  const grew = garden.some((tree, i) => tree.water !== saved.garden[i]?.water)
  return told.length > 0 || grew ? { record: { ...saved, box, garden }, told } : null
}
// The color held whose ball the wild mons ahead want most, given ahead as { wants, badgeBoost }: the
// wild mons, each as a ball's boost takes it, and the badges' ball's hold. Each wants the ball of
// Kurt's that would be thrown at it were every one held, the Friend Ball among them; a color held
// counts the wants for its ball less the balls of it held and the one Kurt is making, the most held
// first on a tie. As { color, n }, the wants not met, or null when every want is met.
const EVERY_BALL = Object.fromEntries(KURT_BALLS.map((ball) => [ball.name, 1]))
export function suitedColor({ box, balls, kurt }, { wants, badgeBoost }) {
  const due = {}
  for (const wild of wants) {
    const ideal = kurtBallFor(EVERY_BALL, wild, badgeBoost)
    if (ideal) due[ideal.ball.name] = (due[ideal.ball.name] ?? 0) + 1
  }
  const had = (ball) => (balls[ball] ?? 0) + (kurt.making?.ball === ball ? 1 : 0)
  const scored = APRICORN_COLORS.filter((color) => box[color] > 0).map((color) => ({ color, n: (due[ballOfApricorn(color).name] ?? 0) - had(ballOfApricorn(color).name) }))
  const best = scored.sort((a, b) => b.n - a.n || box[b.color] - box[a.color])[0]
  return best?.n > 0 ? best : null
}
// The color Kurt makes his next ball of: the one picked by hand while one is held, else the one
// suiting the wild mons ahead best when ahead is given, else the one held most, the first of the
// colors on a tie; null with none held
export function nextColor(apricorns, ahead = null) {
  const { box, kurt } = apricorns
  if (kurt.next && box[kurt.next] > 0) return kurt.next
  const suited = ahead ? suitedColor(apricorns, ahead) : null
  if (suited) return suited.color
  const most = Math.max(0, ...APRICORN_COLORS.map((color) => box[color] ?? 0))
  return most > 0 ? APRICORN_COLORS.find((color) => box[color] === most) : null
}
// The balls of Kurt's he ever made, of those this version knows, for the Ball Maker achievement
export const ballsMade = (apricorns) => KURT_BALL_NAMES.filter((name) => apricorns.made[name] > 0).length

// The count of name in counts n more or fewer, dropping it at 0, as items.js changes the Bag
function counted(counts, name, n) {
  const { [name]: had = 0, ...rest } = counts
  return had + n > 0 ? { ...rest, [name]: had + n } : rest
}
// A ball the helper at Kurt's forge has him make at once, of nextColor for the mons ahead, the
// Apricorn kept when spared: the record and the ball's name, or null with no Apricorn held
export function forgedBall(saved, spared, ahead = null) {
  const color = nextColor(saved, ahead)
  if (!color) return null
  const ball = ballOfApricorn(color).name
  return { record: { ...saved, box: spared ? saved.box : counted(saved.box, color, -1), balls: counted(saved.balls, ball, 1), made: counted(saved.made, ball, 1) }, ball }
}
// A turn's end on day at the Johto places with a tree named, as the record as saved has it: Kurt's
// box given the first time, each tree not picked today picked, one or two by random, the ball Kurt
// made on a day before put among yours, and his next one started of nextColor for the mons ahead,
// ahead as nextColor takes it or null. The record changed and what to tell of it, in order, or null
// with nothing to change. A day saved is today still as dayStill takes it, so a clock set back past
// midnight picks no tree again, nor gives Kurt's ball early, while a day far ahead, as a clock set
// wrong once leaves, is passed.
export function apricornDay(saved, { trees, day, random, ahead = null }) {
  const told = saved.met ? [] : [{ met: true }]
  let { box, balls, made, picked, kurt } = saved
  for (const place of trees.filter((one) => !dayStill(picked[one], day))) {
    const n = apricornsPicked(random)
    box = counted(box, treeAt(place), n)
    picked = { ...picked, [place]: day }
    told.push({ place, color: treeAt(place), n })
  }
  if (kurt.making && (kurt.making.day < day || farAhead(kurt.making.day, day))) {
    balls = counted(balls, kurt.making.ball, 1)
    made = counted(made, kurt.making.ball, 1)
    told.push({ ball: kurt.making.ball })
    kurt = { ...kurt, making: null }
  }
  const color = kurt.making ? null : nextColor({ box, kurt, balls }, ahead)
  if (color) {
    box = counted(box, color, -1)
    kurt = { ...kurt, making: { ball: ballOfApricorn(color).name, day } }
  }
  return told.length > 0 || color ? { record: { ...saved, met: saved.met ?? day, box, balls, made, picked, kurt }, told } : null
}
// The record held in this session: as saved, less the balls thrown since and not spent from the
// save yet
export const heldApricorns = (saved) => {
  const record = apricornsOf(saved)
  return { ...record, balls: S.kurtThrown.reduce((balls, ball) => counted(balls, ball, -1), record.balls) }
}
