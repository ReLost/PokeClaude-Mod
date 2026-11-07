// /pokemon use: an item from the bag held, spent on a bonus, or used to evolve a mon, and
// a Rare Candy.

import { evolutionsOf } from '../evolutions.js'
import { hpLine, hpOf, maxHpOf, withHp } from '../hp.js'
import { BERRY_ITEMS } from '../garden.js'
import { TM_ITEMS, tmTeaches } from '../gyms.js'
import { bagOf, itemNamed, itemUse, LUCKY_TURNS, POTIONS, REVIVES, SOOTHE_TURNS, withItem } from '../items.js'
import { homeX } from '../layout.js'
import { MAX_LEVEL, xpAt } from '../levels.js'
import { displayName } from '../names.js'
import { FRIENDSHIP, knowsMove, levelOf, nameOf, revivedMeters, xpOf } from '../records.js'
import { MONS } from '../sprites.js'
import { S } from '../state.js'
import { isFainted, isGone, isHealing, markActive } from '../status.js'
import { changeBag, takeItem, withArticle } from './bag.js'
import { wakeFoe } from './battling.js'
import { evolveCommand } from './evolving.js'
import { befriend, buddyGrew, learnMove, monGrew } from './growth.js'
import { freshen, saveRecords } from './saving.js'
import { FOSSILS } from '../errands.js'

// /pokemon use <item> [mon] uses an item from the bag, on the mon on show unless another in
// the box is named. A stone or the Link Cable evolves the mon on show that it evolves, Rare
// Candy raises a mon a level, a Lucky Egg or Soothe Bell works on the mon on show for some
// turns, the Everstone is given to a mon to hold, or taken back from one holding it, a
// Potion gives HP back, and a Revive wakes a fainted mon.
export async function useCommand($, wanted) {
  const words = wanted.split(/\s+/)
  const at = words.findLastIndex((_, i) => itemNamed(words.slice(0, i + 1).join(' ')))
  const item = at === -1 ? null : itemNamed(words.slice(0, at + 1).join(' '))
  if (!item) return { text: 'Use what? /pokemon bag lists your items.' }
  if (BERRY_ITEMS.includes(item)) return { text: 'Your garden\'s berries go to the next feed: /pokemon feed.' }
  // A fossil waits for the Cinnabar Lab
  if (FOSSILS[item]) return { text: itemUse(item) + '.' }
  // The Poké Flute plays for whatever is near, never used up
  if (item === 'Poké Flute') {
    if (!bagOf(await $.store.get('bag'))[item]) return { text: 'You have no Poké Flute. /pokemon bag lists your items.' }
    if (!S.wild?.asleep) return { text: 'You play the Poké Flute. A lovely tune, but nothing near is asleep.' }
    wakeFoe($, 'hears the Poké Flute')
    return { text: 'You play the Poké Flute.' }
  }
  const name = words.slice(at + 1).join('') || S.mon
  if (!MONS.includes(name) || !S.stats[name] || isGone(name)) return { text: displayName(name) + " isn't in your box." }
  await freshen($, [name])
  const held = Boolean(S.stats[name].everstone)
  if (item === 'Everstone' && held) {
    const { everstone, ...record } = S.stats[name]
    S.stats[name] = record
    await saveRecords($, [name])
    await changeBag($, (bag) => withItem(bag, item))
    return { text: 'You take the Everstone back from ' + nameOf(name) + '.' }
  }
  const bag = bagOf(await $.store.get('bag'))
  if (!bag[item]) return { text: 'You have no ' + item + '. /pokemon bag lists your items.' }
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
  if (knowsMove(name, move)) return { text: nameOf(name) + ' knows ' + move + ' already.' }
  if (!(await takeItem($, item))) return { text: 'You have no ' + item + '. /pokemon bag lists your items.' }
  if (!(await learnMove($, name, move, 'from ' + item))) {
    await changeBag($, (bag) => withItem(bag, item))
    return { text: displayName(name) + " isn't in your box." }
  }
  return { text: '💿 ' + nameOf(name) + ' learned ' + move + ' from ' + item + '!' }
}

// What's said of an item another session used up meanwhile
const noItem = (item) => ({ text: 'You have no ' + item + '. /pokemon bag lists your items.' })

// A Potion gives a mon that's on its feet some of its HP back
async function usePotion($, item, name) {
  if (isFainted(name)) return { text: nameOf(name) + ' has fainted. A Revive, or /pokemon revive, brings it back.' }
  if (isHealing(name)) return { text: nameOf(name) + ' is at the Pokémon Center already.' }
  const was = hpOf(name)
  if (was >= maxHpOf(name)) return { text: nameOf(name) + ' is in full health already.' }
  if (!(await takeItem($, item))) return noItem(item)
  await freshen($, [name])
  S.stats[name] = withHp(name, hpOf(name) + POTIONS[item])
  await saveRecords($, [name])
  return { text: 'You use ' + withArticle(item) + '. ' + nameOf(name) + ' is back to ' + hpLine(name) + '.' }
}

// A Revive wakes a fainted mon at once, with a share of its HP, and some food and happiness
// as the Pokémon Center leaves it; one on its way there comes straight back
async function useRevive($, item, name) {
  if (!isFainted(name)) return { text: nameOf(name) + " hasn't fainted." }
  if (S.nuzlockeOn) return { text: 'Under nuzlocke a fainted mon is gone for good. Nothing brings it back.' }
  if (!(await takeItem($, item))) return noItem(item)
  await freshen($, [name])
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
  return { text: 'You use ' + withArticle(item) + '. ' + nameOf(name) + ' is back on its feet with ' + hpLine(name) + '!' }
}

// The Everstone given to a mon to hold
async function holdEverstone($, name) {
  if (!(await takeItem($, 'Everstone'))) return noItem('Everstone')
  await freshen($, [name])
  if (name === S.mon) S.evolveDue = null
  S.stats[name] = { ...S.stats[name], everstone: true }
  await saveRecords($, [name])
  return { text: nameOf(name) + " holds the Everstone. It won't evolve until you take it back." }
}

// A Lucky Egg's double XP or a Soothe Bell's double friendship, for the mon on show's next turns,
// added to the turns one used before has left
async function useBonus($, item) {
  const [key, more] = item === 'Lucky Egg' ? ['lucky', LUCKY_TURNS] : ['soothe', SOOTHE_TURNS]
  if (!(await takeItem($, item))) return { text: 'You have no ' + item + '. /pokemon bag lists your items.' }
  const turns = (Number(await $.store.get(key)) || 0) + more
  await $.store.set(key, turns)
  if (key === 'lucky') S.luckyTurns = turns
  else S.sootheTurns = turns
  $.ui.invalidate('ui.render')
  const does = key === 'lucky' ? ' earns double the XP' : ' warms to you twice as fast'
  return { text: 'You use ' + withArticle(item) + '. ' + nameOf(S.mon) + does + ' for ' + turns + ' turns.' }
}

// A stone or the Link Cable, on the mon on show it evolves
function useEvolutionItem($, item, name) {
  if (name !== S.mon) return { text: 'Show ' + nameOf(name) + ' first, then use the ' + item + ': /pokemon ' + name + '.' }
  const entry = evolutionsOf(S.mon).find((e) => (item === 'Link Cable' ? e.trade : e.item === item))
  if (!entry) return { text: withArticle(item)[0].toUpperCase() + withArticle(item).slice(1) + ' does nothing for ' + nameOf(S.mon) + '.' }
  return evolveCommand($, entry.into)
}

// A Rare Candy raises the mon a level at once, as a turn's XP would, friendship and all
async function rareCandy($, name) {
  const was = levelOf(name)
  if (was >= MAX_LEVEL) return { text: nameOf(name) + ' is at the top level already.' }
  if (!(await takeItem($, 'Rare Candy'))) return noItem('Rare Candy')
  await freshen($, [name])
  S.stats[name] = { ...S.stats[name], xp: Math.max(xpOf(name), xpAt(was + 1)) }
  befriend($, name, FRIENDSHIP.level)
  await saveRecords($, [name])
  if (name === S.mon) monGrew($, was)
  else buddyGrew($, name, was)
  return { text: 'You give ' + nameOf(name) + ' a Rare Candy.' }
}
