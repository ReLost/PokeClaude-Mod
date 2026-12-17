// /pokemon use: an item from the bag held, spent on a bonus, or used to evolve a mon, and
// a Rare Candy.

import { evolutionsOf, itemsFor } from '../evolutions.js'
import { hpLine, hpOf, maxHpOf, withHp } from '../hp.js'
import { APRICORN_ITEMS, KURT_BALL_NAMES } from '../apricorns.js'
import { FEED_ITEMS } from '../garden.js'
import { ICE_CREAM_ITEM } from '../icework.js'
import { TM_ITEMS, tmTeaches } from '../gyms.js'
import { bagOf, itemNamed, itemUse, LUCKY_TURNS, POTIONS, REVIVES, SOOTHE_TURNS, withItem } from '../items.js'
import { homeX } from '../layout.js'
import { MAX_LEVEL, xpAt } from '../levels.js'
import { displayName } from '../names.js'
import { FRIENDSHIP, knowsMove, levelOf, nameOf, revivedMeters, xpOf } from '../records.js'
import { MONS } from '../sprites.js'
import { S } from '../state.js'
import { isFainted, isGone, isHealing, markActive } from '../status.js'
import { changeBag, changeTurns, takeItem, withArticle } from './bag.js'
import { wakeFoe } from './battling.js'
import { evolveCommand } from './evolving.js'
import { befriend, buddyGrew, evolutionDueNow, learnMove, monGrew } from './growth.js'
import { freshen, saveRecords } from './saving.js'
import { FOSSILS } from '../errands.js'
import { itemName, t } from '../i18n.js'
import { BAG_KEY } from '../storekeys.js'

// /pokemon use <item> [mon] uses an item from the bag, on the mon on show unless another in
// the box is named. A stone or the Link Cable evolves the mon on show that it evolves, Rare
// Candy raises a mon a level, a Lucky Egg or Soothe Bell works on the mon on show for some
// turns, the Everstone is given to a mon to hold, or taken back from one holding it, a
// Potion gives HP back, and a Revive wakes a fainted mon. Apricorns and Kurt's balls are his, told so.
export async function useCommand($, wanted) {
  const words = wanted.split(/\s+/)
  const at = words.findLastIndex((_, i) => itemNamed(words.slice(0, i + 1).join(' ')))
  const item = at === -1 ? null : itemNamed(words.slice(0, at + 1).join(' '))
  if (!item) return { text: t('Use what? /pokemon bag lists your items.') }
  if (FEED_ITEMS.includes(item)) return { text: t("Your garden's berries and Shuckle's juice go to the next feed: /pokemon feed.") }
  if (APRICORN_ITEMS.includes(item) || KURT_BALL_NAMES.includes(item)) return { text: t("Kurt makes his balls of Apricorns, and each is thrown by itself at a wild mon it suits: /pokemon kurt.") }
  if (item === ICE_CREAM_ITEM) return { text: t('The Ice Cream goes to your mon the next time you pet it: /pokemon pet.') }
  // A fossil waits for the Cinnabar Lab
  if (FOSSILS[item]) return { text: itemUse(item) + '.' }
  // The Poké Flute plays for whatever is near, never used up
  if (item === 'Poké Flute') {
    if (!bagOf(await $.store.get(BAG_KEY))[item]) return noItem(item)
    if (!S.wild?.asleep) return { text: t('You play the Poké Flute. A lovely tune, but nothing near is asleep.') }
    wakeFoe($, 'hears the Poké Flute')
    return { text: t('You play the Poké Flute.') }
  }
  const name = words.slice(at + 1).join('') || S.mon
  if (!MONS.includes(name) || !S.stats[name] || isGone(name)) return { text: t("{name} isn't in your box.", { name: displayName(name) }) }
  await freshen($, [name])
  // Released in another session since, as the fresh read found
  if (!S.stats[name]) return { text: t("{name} isn't in your box.", { name: displayName(name) }) }
  const held = Boolean(S.stats[name].everstone)
  if (item === 'Everstone' && held) {
    const { everstone, ...record } = S.stats[name]
    S.stats[name] = record
    await saveRecords($, [name])
    await changeBag($, (bag) => withItem(bag, item))
    if (name === S.mon) evolutionDueNow($)
    return { text: t('You take the Everstone back from {name}.', { name: nameOf(name) }) }
  }
  const bag = bagOf(await $.store.get(BAG_KEY))
  if (!bag[item]) return noItem(item)
  if (item === 'Everstone') return holdEverstone($, name)
  if (item === 'Rare Candy') return rareCandy($, name)
  if (item === 'Lucky Egg' || item === 'Soothe Bell') return useBonus($, item)
  if (POTIONS[item]) return usePotion($, item, name)
  if (REVIVES[item]) return useRevive($, item, name)
  if (TM_ITEMS.includes(item)) return useTm($, item, name)
  return useEvolutionItem($, item, name)
}

// A gym's TM teaches its move to a mon that doesn't know it yet, and is used up
async function useTm($, item, name) {
  const move = tmTeaches(item)
  if (knowsMove(name, move)) return { text: t('{name} knows {move} already.', { name: nameOf(name), move }) }
  if (!(await takeItem($, item))) return noItem(item)
  if (!(await learnMove($, name, move, t('from {item}', { item })))) return putBack($, item, name)
  return { text: t('💿 {name} learned {move} from {item}!', { name: nameOf(name), move, item }) }
}

// An item taken for a mon gone from the store meanwhile, as released or evolved in another
// session, put back in the Bag
async function putBack($, item, name) {
  await changeBag($, (bag) => withItem(bag, item))
  return { text: t("{name} isn't in your box.", { name: displayName(name) }) }
}

// What's said of an item another session used up meanwhile
const noItem = (item) => ({ text: t('You have no {item}. /pokemon bag lists your items.', { item: itemName(item) }) })

// A Potion gives a mon that's on its feet some of its HP back
async function usePotion($, item, name) {
  if (isFainted(name)) return { text: t('{name} has fainted. A Revive, or /pokemon revive, brings it back.', { name: nameOf(name) }) }
  if (isHealing(name)) return { text: t('{name} is at the Pokémon Center already.', { name: nameOf(name) }) }
  const was = hpOf(name)
  if (was >= maxHpOf(name)) return { text: t('{name} is in full health already.', { name: nameOf(name) }) }
  if (!(await takeItem($, item))) return noItem(item)
  await freshen($, [name])
  if (!S.stats[name]) return putBack($, item, name)
  S.stats[name] = withHp(name, hpOf(name) + POTIONS[item])
  await saveRecords($, [name])
  return { text: t('You use {anItem}. {name} is back to {hp}.', { anItem: withArticle(item), item, name: nameOf(name), hp: hpLine(name) }) }
}

// A Revive wakes a fainted mon at once, with a share of its HP, and some food and happiness
// as the Pokémon Center leaves it; one on its way there comes straight back
async function useRevive($, item, name) {
  if (!isFainted(name)) return { text: t("{name} hasn't fainted.", { name: nameOf(name) }) }
  if (S.nuzlockeOn) return { text: t('Under nuzlocke a fainted mon is gone for good. Nothing brings it back.') }
  if (!(await takeItem($, item))) return noItem(item)
  await freshen($, [name])
  if (!S.stats[name]) return putBack($, item, name)
  const { fainted, healing, starving, hp, ...record } = S.stats[name]
  S.stats[name] = { ...record, ...revivedMeters() }
  S.stats[name] = withHp(name, maxHpOf(name) * REVIVES[item])
  await saveRecords($, [name])
  if (name === S.mon) {
    S.x = homeX()
    S.hopStart = S.tick
    markActive()
  }
  $.ui.invalidate('ui.render')
  return { text: t('You use {anItem}. {name} is back on its feet with {hp}!', { anItem: withArticle(item), item, name: nameOf(name), hp: hpLine(name) }) }
}

// The Everstone given to a mon to hold
async function holdEverstone($, name) {
  if (!(await takeItem($, 'Everstone'))) return noItem('Everstone')
  await freshen($, [name])
  if (!S.stats[name]) return putBack($, 'Everstone', name)
  if (name === S.mon) S.evolveDue = null
  S.stats[name] = { ...S.stats[name], everstone: true }
  await saveRecords($, [name])
  return { text: t("{name} holds the Everstone. It won't evolve until you take it back.", { name: nameOf(name) }) }
}

// A Lucky Egg's double XP or a Soothe Bell's double friendship, for the mon on show's next turns,
// added to the turns one used before has left
async function useBonus($, item) {
  const [key, more] = item === 'Lucky Egg' ? ['lucky', LUCKY_TURNS] : ['soothe', SOOTHE_TURNS]
  if (!(await takeItem($, item))) return noItem(item)
  const turns = await changeTurns($, key, (left) => left + more)
  if (key === 'lucky') S.luckyTurns = turns
  else S.sootheTurns = turns
  $.ui.invalidate('ui.render')
  const said = key === 'lucky' ? 'You use {anItem}. {name} earns double the XP for {turns} turns.' : 'You use {anItem}. {name} warms to you twice as fast for {turns} turns.'
  return { text: t(said, { anItem: withArticle(item), item, name: nameOf(S.mon), turns }) }
}

// A stone, the Link Cable, or an item a trade holds, on the mon on show it evolves
function useEvolutionItem($, item, name) {
  if (name !== S.mon) return { text: t('Show {name} first, then use the {item}: /pokemon {mon}.', { name: nameOf(name), item, mon: name }) }
  const entry = evolutionsOf(S.mon).find((e) => itemsFor(e).includes(item))
  if (!entry) return { text: t('{anItem} does nothing for {name}.', { anItem: withArticle(item)[0].toUpperCase() + withArticle(item).slice(1), item, name: nameOf(S.mon) }) }
  return evolveCommand($, entry.into)
}

// A Rare Candy raises the mon a level at once, as a turn's XP would, friendship and all
async function rareCandy($, name) {
  const was = levelOf(name)
  if (was >= MAX_LEVEL) return { text: t('{name} is at the top level already.', { name: nameOf(name) }) }
  if (!(await takeItem($, 'Rare Candy'))) return noItem('Rare Candy')
  await freshen($, [name])
  if (!S.stats[name]) return putBack($, 'Rare Candy', name)
  // The level as it is now, as another candy given meanwhile may have raised it already, to the
  // top even, when this one goes back in the Bag
  const now = levelOf(name)
  if (now >= MAX_LEVEL) {
    await changeBag($, (bag) => withItem(bag, 'Rare Candy'))
    return { text: t('{name} is at the top level already.', { name: nameOf(name) }) }
  }
  S.stats[name] = { ...S.stats[name], xp: Math.max(xpOf(name), xpAt(now + 1)) }
  befriend($, name, FRIENDSHIP.level)
  await saveRecords($, [name])
  if (name === S.mon) monGrew($, now)
  else buddyGrew($, name, now)
  return { text: t('You give {name} a Rare Candy.', { name: nameOf(name) }) }
}
