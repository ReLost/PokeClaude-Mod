import { DEX, inPokedex, JOHTO_DEX } from './dex.js'
import { BERRY_ITEMS } from './garden.js'
import { evolutionsOf } from './evolutions.js'
import { errandLines, FOSSILS } from './errands.js'
import { errandsAhead, storyAhead } from './ahead.js'
import { lootLines } from './story.js'
import { rodText } from './fishing.js'
import { keyItemsComing, keyItemsHeld } from './keyitems.js'
import { GYMS, otherTmItems, TM_ITEMS, tmItem, tmTeaches } from './gyms.js'
import { JOHTO_GYMS } from './gyms-johto.js'
import { displayName } from './names.js'
import { waitingWords } from './egg.js'
import { S } from './state.js'
import { orList } from './texts.js'
import { itemName, plainLetters, t } from './i18n.js'
import { itemPl } from './lang/items-pl.js'

// The bag: items kept in the store as { name: count }. Stones, the Link Cable, and the items a
// trade evolution has the mon hold are spent on the evolutions that call for them, Rare Candy,
// the Lucky Egg, the Soothe Bell, the Potions, and the Revives when used, and the Everstone is
// held by a mon, stopping it from evolving, until taken back. A gym leader's TM, given to a mon
// that knew its move already, teaches it to another. Items turn up from catches, fixed Bugs,
// hatched Eggs, the Trainer Card's unlocks, quests, and birthdays.

export const STONES = ['Fire Stone', 'Water Stone', 'Thunder Stone', 'Leaf Stone', 'Moon Stone', 'Sun Stone']
// Gold and Silver's items a mon holds as it's traded, to evolve by it
export const TRADE_ITEMS = ["King's Rock", 'Metal Coat', 'Dragon Scale', 'Up-Grade']
// The items used on a mon to evolve it
export const EVOLUTION_ITEMS = [...STONES, 'Link Cable', ...TRADE_ITEMS]
export const ITEMS = [...EVOLUTION_ITEMS, 'Rare Candy', 'Lucky Egg', 'Soothe Bell', 'Everstone', 'Poké Flute', ...Object.keys(FOSSILS), 'Potion', 'Super Potion', 'Revive', 'Max Revive', ...BERRY_ITEMS, ...TM_ITEMS]

// The bag's kinds, each with its items in the order the bag shows them
export const ITEM_KINDS = [
  { name: 'Evolution', items: [...EVOLUTION_ITEMS, 'Everstone'] },
  { name: 'Medicine', items: ['Potion', 'Super Potion', 'Revive', 'Max Revive'] },
  { name: 'Training', items: ['Rare Candy', 'Lucky Egg', 'Soothe Bell'] },
  { name: 'TMs', items: TM_ITEMS },
  { name: 'Key items', items: ['Poké Flute', ...Object.keys(FOSSILS)] },
  { name: 'Berries', items: BERRY_ITEMS },
]

// The HP each Potion gives back, and the share of its HP each Revive wakes a fainted mon with
export const POTIONS = { Potion: 20, 'Super Potion': 60 }
export const REVIVES = { Revive: 0.5, 'Max Revive': 1 }

// How long a Lucky Egg doubles the XP and a Soothe Bell the friendship, in answered turns
export const LUCKY_TURNS = 20
export const LUCKY_XP = 2
export const SOOTHE_TURNS = 50
export const SOOTHE_FRIENDSHIP = 2

// The mons an evolution item evolves, by name, as the evolutions have them, of the kinds the Pokédex
// holds now: the Link Cable's those a plain trade does
const inDex = () => [...DEX, ...JOHTO_DEX].filter(inPokedex)
const evolvedBy = (item) =>
  inDex().filter((key) => evolutionsOf(key).some((e) => (item === 'Link Cable' ? e.trade && !e.item : e.item === item))).map(displayName)
// The mons a trade with an item to hold evolves, told after the Link Cable's own, as the cable takes
// part in it too
const heldTrades = () => {
  const mons = inDex().filter((key) => evolutionsOf(key).some((e) => e.trade && e.item)).map(displayName)
  return mons.length > 0 ? t(', and {mons} with an item to hold', { mons: orList(mons) }) : ''
}

// What each item does, for the bag's list and the Trainer Card
export const itemUse = (item) =>
  ({
    'Link Cable': t('Evolves {mons}, as a trade would', { mons: orList(evolvedBy(item)) }) + heldTrades(),
    ...Object.fromEntries(TRADE_ITEMS.map((held) => [held, t('Evolves {mons} in a trade, with a Link Cable', { mons: orList(evolvedBy(held)) })])),
    'Rare Candy': t('Raises a mon a level'),
    'Lucky Egg': t("Doubles the XP the mon on show earns, and its buddies' share of it, for {n} turns", { n: LUCKY_TURNS }),
    'Soothe Bell': t('Doubles the friendship the mon on show gains for {n} turns', { n: SOOTHE_TURNS }),
    Everstone: t('Held, it keeps a mon from evolving. Use it again to take it back'),
    'Poké Flute': t('Wakes a sleeping Snorlax, and plays on, never used up'),
    ...Object.fromEntries(Object.entries(FOSSILS).map(([fossil, mon]) => [fossil, t('The Cinnabar Lab brings it back to life as {mon}, on a Cinnabar Mansion day', { mon: displayName(mon) })])),
    Potion: t('Gives a mon back {hp} HP', { hp: POTIONS.Potion }),
    'Super Potion': t('Gives a mon back {hp} HP', { hp: POTIONS['Super Potion'] }),
    Revive: t('Wakes a fainted mon at once with half its HP, no Pokémon Center needed'),
    'Max Revive': t('Wakes a fainted mon at once with all its HP'),
    ...Object.fromEntries(BERRY_ITEMS.map((berry) => [berry, t('Grown in your garden. The next feed uses one, and it fills twice as much as a berry tossed from nowhere')])),
    ...Object.fromEntries([...GYMS, ...JOHTO_GYMS].map((gym) => [tmItem(gym), t("Leader {leader}'s TM. Teaches {move} to a mon that doesn't know it yet", { leader: gym.leader, move: tmTeaches(tmItem(gym)) })])),
    ...Object.fromEntries(otherTmItems().map(({ item, from }) => [item, t("{from}'s TM. Teaches {move} to a mon that doesn't know it yet", { from, move: tmTeaches(item) })])),
  })[item] ?? t('Evolves {mons}', { mons: orList(evolvedBy(item)) })

// The bag as saved, keeping only items it knows with a count above 0
export function bagOf(saved) {
  if (!saved || typeof saved !== 'object') return {}
  return Object.fromEntries(ITEMS.filter((item) => Number.isInteger(saved[item]) && saved[item] > 0).map((item) => [item, saved[item]]))
}

// The bag with count more of item, or fewer, dropping it at 0
export function withItem(bag, item, count = 1) {
  const left = (bag[item] ?? 0) + count
  const { [item]: _, ...rest } = bag
  return left > 0 ? { ...rest, [item]: left } : rest
}

// The item a name typed in any case and spacing stands for, like "rare candy" or "firestone", or
// its Polish name, like "poké flet"
const squeeze = plainLetters
export const itemNamed = (typed) => ITEMS.find((item) => [item, itemPl(item)].some((name) => squeeze(name) === squeeze(typed))) ?? null
// An item as a key for a button, which itemNamed reads back, like "pokeflute"
export const itemKey = (item) => squeeze(item)

// What each source may give, by the tier of the mon or Egg it came of. A catch gives one
// now and then; a fixed Bug, a hatched Egg, an unlock, a quest done, and a gym won always do. An
// event's present is drawn from its own, in events.js.
const CATCH_ODDS = 1 / 5
const many = (count, item) => Array(count).fill(item)
const BETTER = ['Rare Candy', 'Lucky Egg', 'Link Cable', ...TRADE_ITEMS, 'Everstone', 'Poké Flute']
const DROPS = {
  catch: { common: [...STONES, 'Potion'], uncommon: [...STONES, 'Rare Candy', 'Soothe Bell', 'Super Potion'], rare: [...BETTER, 'Revive'], legendary: [...BETTER, 'Max Revive'] },
  bug: { common: ['Rare Candy', 'Potion', ...STONES] },
  hatch: { common: STONES, uncommon: ['Rare Candy', 'Soothe Bell', 'Super Potion'], rare: ['Lucky Egg', 'Link Cable', ...TRADE_ITEMS, 'Revive'] },
  unlock: { common: ['Rare Candy', 'Lucky Egg', 'Soothe Bell', 'Link Cable', ...TRADE_ITEMS, 'Revive', ...STONES] },
  quest: { common: [...STONES, 'Rare Candy', 'Lucky Egg', 'Soothe Bell', 'Potion', 'Super Potion', 'Revive'] },
  gym: { common: ['Rare Candy', 'Rare Candy', 'Lucky Egg', 'Soothe Bell', 'Super Potion', 'Revive', ...STONES] },
  // Mostly berries and Potions, Rare Candy one time in twenty, as Pickup finds in the games
  pickup: { common: [...many(4, 'Oran Berry'), ...many(4, 'Pecha Berry'), ...many(3, 'Razz Berry'), ...many(4, 'Potion'), ...many(2, 'Sitrus Berry'), ...many(2, 'Super Potion'), 'Rare Candy'] },
  // A friend's partner leaves Pickup's berries and Potions, never a Rare Candy
  visit: { common: [...many(4, 'Oran Berry'), ...many(4, 'Pecha Berry'), ...many(3, 'Razz Berry'), ...many(4, 'Potion'), ...many(2, 'Sitrus Berry'), ...many(2, 'Super Potion')] },
}

// The item a source gives, or null. random() returns a number in [0, 1).
export function dropFor(source, tier, random) {
  if (source === 'catch' && random() >= CATCH_ODDS) return null
  const table = DROPS[source][tier] ?? DROPS[source].common
  return table[Math.floor(random() * table.length)]
}

// /pokemon bag's answer: each item held, its count, and what it does
// The key items as lines: the rod, the others held, and the ones still to come
function keyItemsText(bag) {
  const coming = keyItemsComing()
  return [rodText(), ...keyItemsHeld().map((item) => '🗝 ' + itemName(item.label ?? item.name) + ': ' + item.does + '.'), ...(coming.length > 0 ? [t('Still to come: {items}', { items: coming.join(', ') }) + '.'] : []), ...errandLines(), ...errandsAhead(bag), ...storyAhead(), ...lootLines()]
}

export function bagText(bag) {
  const held = ITEMS.filter((item) => bag[item])
  // The Eggs waiting in line, each starting as the one carried hatches
  const waiting = S.eggsWaiting > 0 ? ['🥚 ' + waitingWords(S.eggsWaiting)] : []
  if (held.length === 0) return [t('Your bag is empty. Items turn up from catches, fixed Bugs, hatched Eggs, and Trainer Card unlocks.'), ...waiting, ...keyItemsText(bag)].join('\n')
  const width = Math.max(...held.map((item) => itemName(item).length)) + 2
  const rows = held.map((item) => '  ' + (itemName(item) + ' ×' + bag[item]).padEnd(width + 3) + itemUse(item))
  return [t('Your bag:'), ...rows, t('/pokemon use <item> [mon] uses one.'), ...waiting, ...keyItemsText(bag)].join('\n')
}
