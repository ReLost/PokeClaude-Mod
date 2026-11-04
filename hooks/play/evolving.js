// Evolving: started by a level, an item, or /pokemon evolve, played out, and the record
// moved over to the new form.

import { callBuddy, pairKey } from '../buddy.js'
import { moveKey } from '../commands.js'
import { DEX, dexKey } from '../dex.js'
import { evolutionsOf, timeOfDay } from '../evolutions.js'
import { SPRITES } from '../frames.js'
import { clampX, homeX, isHome } from '../layout.js'
import { startAttack } from '../motion.js'
import { displayName } from '../names.js'
import { downReply, EVOLVE_FRIENDSHIP, friendshipOf, levelOf, nameOf, ownsKind, RAN_AWAY_HELD, xpOf } from '../records.js'
import { S } from '../state.js'
import { hasRunAway, isDown, isFree } from '../status.js'
import { evolutionText, orList } from '../texts.js'
import { giveItem, takeItem, withArticle } from './bag.js'
import { logOnce } from './errors.js'
import { fetchedSprite } from './fetching.js'
import { note, tally } from './journaling.js'
import { freshen, markDex, saveMon, saveStats } from './saving.js'
import { toast } from './toasts.js'
import { loadPartyPicks } from './loading.js'
import { gymSwitched } from './gyms.js'

// Play the evolve effect with the evolved mon swapped in, in a band grown to fit both
function startEvolution($, into, item = null) {
  toast($, 'What? ' + nameOf(S.mon) + ' is evolving!')
  startAttack({ effect: 'evolve', color: S.ink.silhouette })
  S.attack.swap = into
  S.evolving = { from: S.mon, into, ...(item ? { item } : {}) }
  // A buddy comes to watch it, and cheers once it's done
  callBuddy('cheer')
  S.evolveDue = null
  $.ui.invalidate('ui.render')
}

// Start a due evolution once the mon is free and the mon it evolves into has its sprite,
// and finish one whose effect is over
export function stepEvolution($) {
  if (S.evolving && !S.attack) finishEvolution($)
  else if (S.evolveDue && !SPRITES[S.evolveDue]) fetchEvolution($, S.evolveDue).catch((err) => logOnce($, err))
  // One due into a kind that came to the box meanwhile is called off
  else if (S.evolveDue && ownsKind(S.evolveDue)) S.evolveDue = null
  else if (S.evolveDue && isFree() && !S.visitor?.buddy) startEvolution($, S.evolveDue)
}

// A due evolution waits for its sprite, and is called off when it can't be fetched
async function fetchEvolution($, into) {
  if (S.fetchingSprite) return
  S.fetchingSprite = true
  const fetched = await fetchedSprite($, into)
  S.fetchingSprite = false
  if (fetched || S.evolveDue !== into) return
  S.evolveDue = null
  toast($, "Couldn't fetch " + displayName(into) + ', so ' + nameOf(S.mon) + ' waits to evolve. /pokemon evolve tries again.')
}

// The evolved mon takes over the record as last saved, so XP earned elsewhere comes along.
// 'evolved' tells another session showing the old mon that it evolved rather than being released.
async function moveRecord($, from, into) {
  await freshen($, [from])
  S.stats[into] = { ...S.stats[from], xp: xpOf(from) }
  delete S.stats[from]
  await saveStats($, [from, into])
  const evolved = (await $.store.get('evolved')) ?? {}
  await $.store.set('evolved', { ...evolved, [from]: into })
  // A pick and an agent type's mon go on as the evolved one
  await loadPartyPicks($)
  if (S.partyPicks?.includes(from)) await $.store.set('partyPicks', (S.partyPicks = S.partyPicks.map((pick) => (pick === from ? into : pick))))
  const tied = Object.keys(S.partyAgents).filter((type) => S.partyAgents[type] === from)
  for (const type of tied) S.partyAgents[type] = into
  if (tied.length > 0) await $.store.set('partyAgents', S.partyAgents)
  // The favorite, and its bonds with the buddies, too
  if ((await $.store.get('favorite')) === from) await $.store.set('favorite', into)
  const bonds = (await $.store.get('buddyBonds')) ?? {}
  if (Object.keys(bonds).some((key) => key.split('+').includes(from))) {
    const moved = {}
    for (const [key, bond] of Object.entries(bonds)) {
      const to = pairKey(...key.split('+').map((n) => (n === from ? into : n)))
      moved[to] = Math.max(moved[to] ?? 0, bond)
    }
    await $.store.set('buddyBonds', (S.pairBonds = moved))
  }
}

// The mon becomes the evolved one. Its record moves along, so level, XP, and meters carry over.
function finishEvolution($) {
  const { from, into } = S.evolving
  const wasHome = isHome()
  S.evolving = null
  S.mon = into
  gymSwitched()
  if (wasHome) S.x = homeX()
  clampX()
  const name = nameOf(from)
  // A mon caught or hatched marks what it becomes as caught in the Pokédex, as in the games.
  // One only picked to show doesn't, or showing a mon would fill the Pokédex.
  if (S.stats[from]?.caught && DEX.includes(dexKey(into))) {
    markDex($, dexKey(into), { seen: S.nowMs, caught: S.nowMs, evolved: true }).catch((err) => logOnce($, err))
  }
  saveMon($).catch((err) => logOnce($, err))
  moveRecord($, from, into).catch((err) => logOnce($, err))
  toast($, 'Congratulations! Your ' + name + ' evolved into ' + displayName(into) + '!')
  note($, 'evolve', name + ' evolved into ' + displayName(into), into)
  tally($, 'evolved')
  $.ui.invalidate('ui.render')
}

// Call off an evolution under way or due. The mon stays as it is.
export function stopEvolution($) {
  const name = nameOf(S.mon)
  if (!S.evolving && !S.evolveDue) return { text: name + ' isn\'t evolving.' }
  if (S.evolving) S.attack = null
  dropEvolution($)
  $.ui.invalidate('ui.render')
  return { text: 'Huh? ' + name + ' stopped evolving!' }
}

// An evolution called off, as /pokemon stop, a faint, or the mon leaving does: the stone or Link
// Cable it took goes back in the Bag
export function dropEvolution($) {
  const item = S.evolving?.item
  S.evolving = null
  S.evolveDue = null
  if (item) giveItem($, item, 'back, as the evolution stopped').catch((err) => logOnce($, err))
}

// A stone, a trade, a level the mon has reached, or its friendship at the right time of day
// starts its evolution now. Several ways and none named get a list. A mon that came in a
// trade, traded, evolves by it with no Link Cable.
export async function evolveCommand($, wanted, { traded = false } = {}) {
  const name = nameOf(S.mon)
  const entries = evolutionsOf(S.mon)
  if (entries.length === 0) return { text: name + ' doesn\'t evolve.' }
  if (isDown()) return downReply()
  if (S.attack || S.food) return { text: name + ' is busy right now.' }
  const picked = wanted ? entries.filter((entry) => moveKey(entry.into) === moveKey(wanted)) : entries
  if (picked.length !== 1) {
    const example = entries[Math.floor(Math.random() * entries.length)].into
    return { text: name + ' can become ' + orList(entries.map(evolutionText)) + '. Try /pokemon evolve ' + example + '.' }
  }
  const [entry] = picked
  if (hasRunAway(entry.into)) return { text: name + " can't evolve into " + displayName(entry.into) + ': your ' + displayName(entry.into) + ' ' + RAN_AWAY_HELD + '.' }
  if (ownsKind(entry.into)) return { text: name + " can't evolve into " + displayName(entry.into) + ': you have one already, and your box holds one of each kind. Trade or release yours first.' }
  // Cozy mode, setting items aside, leaves an Everstone held aside too, and needs no item for
  // an evolution that takes one
  if (S.stats[S.mon]?.everstone && !S.cozy) return { text: name + " holds an Everstone, so it won't evolve. /pokemon use everstone takes it back." }
  const level = levelOf(S.mon)
  if (entry.level && level < entry.level) {
    return { text: name + ' evolves into ' + displayName(entry.into) + ' at Lv. ' + entry.level + '. It\'s Lv. ' + level + '.' }
  }
  const now = timeOfDay(S.nowMs)
  if (entry.time && entry.time !== now) return { text: name + ' becomes ' + displayName(entry.into) + ' only by ' + entry.time + ", and it's " + now + ' now.' }
  if (entry.friendship) {
    if (friendshipOf(S.mon) < EVOLVE_FRIENDSHIP) {
      return { text: name + ' needs a friendship of ' + EVOLVE_FRIENDSHIP + ' to evolve into ' + displayName(entry.into) + ". It's " + friendshipOf(S.mon) + '.' }
    }
    if (!(await fetchedSprite($, entry.into))) return { text: "Couldn't fetch " + displayName(entry.into) + '. Check the connection and try again.' }
  }
  const needs = entry.item ?? (entry.trade ? 'Link Cable' : null)
  const taken = needs && !S.cozy && !traded
  if (taken && !(await takeItem($, needs))) {
    return { text: name + ' needs ' + withArticle(needs) + ' to evolve into ' + displayName(entry.into) + '. Items turn up from catches, fixed Bugs, Eggs, and unlocks.' }
  }
  startEvolution($, entry.into, taken ? needs : null)
  if (traded) return { text: 'The trade sets something off: ' + name + ' is evolving!' }
  if (entry.item && S.cozy) return { text: name + ' evolves without a ' + entry.item + ', as Cozy mode lets it.' }
  if (entry.item) return { text: 'You use a ' + entry.item + ' on ' + name + '.' }
  if (entry.trade) return { text: 'You trade ' + name + ' to a friend, and they trade it right back.' }
  if (entry.friendship) return { text: name + ' looks at you, glowing with trust.' }
  return { text: 'You let ' + name + ' evolve.' }
}
