// Evolving: started by a level, an item, or /pokemon evolve, played out, and the record
// moved over to the new form.

import { callBuddy, renamedPairs } from '../buddy.js'
import { moveKey } from '../commands.js'
import { evolutionsOf, timeOfDay } from '../evolutions.js'
import { SPRITES } from '../frames.js'
import { clampX, homeX, isHome } from '../layout.js'
import { startAttack } from '../motion.js'
import { displayName } from '../names.js'
import { downReply, EVOLVE_FRIENDSHIP, friendshipOf, levelOf, nameOf, ownsKind, RAN_AWAY_HELD, recordXp, xpOf } from '../records.js'
import { S } from '../state.js'
import { hasRunAway, isDead, isDown, isFree, isGuest } from '../status.js'
import { evolutionText, orList } from '../texts.js'
import { giveItem, takeItem, withArticle } from './bag.js'
import { logOnce } from './errors.js'
import { fetchedSprite } from './fetching.js'
import { note, tally } from './journaling.js'
import { freshen, markEvolved, saveCopy, saveMon, saveStats } from './saving.js'
import { renameSpecimen } from './labwork.js'
import { keptMoved, palsMoved } from './ranch.js'
import { toast } from './toasts.js'
import { loadPartyPicks } from './loading.js'
import { gymSwitched } from './gyms.js'
import { tip } from './tips.js'
import { t } from '../i18n.js'

// Play the evolve effect with the evolved mon swapped in, in a band grown to fit both
function startEvolution($, into, item = null) {
  toast($, t('What? {name} is evolving!', { name: nameOf(S.mon) }))
  tip($, 'evolve', t("An evolution plays out over the scene. /pokemon stop calls it off, if you'd rather your mon waited.")).catch((err) => logOnce($, err))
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
  // One due into a kind that came to the box meanwhile, or for a mon given an Everstone since, in
  // this session or another, is called off
  else if (S.evolveDue && (ownsKind(S.evolveDue) || S.stats[S.mon]?.everstone)) S.evolveDue = null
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
  toast($, t("Couldn't fetch {into}, so {name} waits to evolve. /pokemon evolve tries again.", { into: displayName(into), name: nameOf(S.mon) }))
}

// The evolved mon takes over the record as last saved, so XP earned elsewhere comes along, or as
// it was here when another session let it go meanwhile. 'evolved' is saved first, so another
// session showing the old mon finds it evolved, not released, as its record goes. One of the
// evolved kind another session brought to the box meanwhile keeps its record, unless this one
// has grown further. The record moves and its save is asked for with no wait between, as a sync
// or a freshen meanwhile would find the evolved kind missing from the store and drop it.
async function moveRecord($, from, into) {
  const before = S.stats[from]
  const evolved = (await $.store.get('evolved')) ?? {}
  await $.store.set('evolved', { ...evolved, [from]: into })
  await freshen($, [from, into])
  // The evolution owed is paid now, and one held back with /pokemon stop is past
  const { evolveOwed, evolveStopped, ...record } = S.stats[from] ?? before ?? {}
  const moving = S.stats[from] || before ? { ...record, xp: S.stats[from] ? xpOf(from) : record.xp } : null
  // A guest of the kind it becomes, shown in Free or Cozy mode, gives its place, as does the mark
  // of one of that kind lost for good, and a guest evolving never takes a box mon's
  const owned = isGuest(into) || isDead(into) ? null : S.stats[into]
  if (moving && !(owned && (moving.guest || recordXp(into, owned) >= moving.xp))) S.stats[into] = moving
  delete S.stats[from]
  await saveStats($, [from, into])
  await keptMoved($, from, into)
  await palsMoved($, from, into)
  // A pick and an agent type's mon go on as the evolved one
  await loadPartyPicks($)
  if (S.partyPicks?.includes(from)) await $.store.set('partyPicks', (S.partyPicks = S.partyPicks.map((pick) => (pick === from ? into : pick))))
  const tied = Object.keys(S.partyAgents).filter((type) => S.partyAgents[type] === from)
  for (const type of tied) S.partyAgents[type] = into
  if (tied.length > 0) await $.store.set('partyAgents', S.partyAgents)
  // The favorite, and its bonds with the buddies, too
  if ((await $.store.get('favorite')) === from) await $.store.set('favorite', into)
  // A mon at Professor Oak's Lab, or asked for, stays so as what it became
  await renameSpecimen($, from, into)
  const bonds = (await $.store.get('buddyBonds')) ?? {}
  if (Object.keys(bonds).some((key) => key.split('+').includes(from))) await $.store.set('buddyBonds', (S.pairBonds = renamedPairs(bonds, from, into)))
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
  markEvolved($, from, into, S.stats[from] ?? null, S.nowMs).catch((err) => logOnce($, err))
  // Its record is the evolved mon's at once, and waiting to be saved, so a turn's XP landing
  // before the move below is through adds to it, rather than starting a new one that could
  // then be kept over it, nickname, friendship, and all
  const { evolveOwed, evolveStopped, ...record } = S.stats[from] ?? {}
  // Waiting to be saved at once, so no sync meanwhile takes it for a mon released; a box mon of
  // that kind another session put in meanwhile is kept over it, moveRecord keeping the stronger
  if (S.stats[from] && (!S.stats[into] || isGuest(into) || isDead(into))) saveCopy($, into, record).catch((err) => logOnce($, err))
  // The mon saved, then its record moved: each rewrites 'evolved', so one after the other
  saveMon($)
    .catch((err) => logOnce($, err))
    .then(() => moveRecord($, from, into))
    .catch((err) => logOnce($, err))
  toast($, t('Congratulations! Your {name} evolved into {into}!', { name, into: displayName(into) }))
  note($, 'evolve', t('{name} evolved into {into}', { name, into: displayName(into) }), into)
  tally($, 'evolved')
  $.ui.invalidate('ui.render')
}

let startingEvolution = false

// Call off an evolution under way or due. The mon stays as it is.
export function stopEvolution($) {
  const name = nameOf(S.mon)
  if (!S.evolving && !S.evolveDue) return { text: t("{name} isn't evolving.", { name }) }
  const into = S.evolving?.into ?? S.evolveDue
  if (S.evolving) S.attack = null
  dropEvolution($)
  // The evolution owed, its level's or a trade's, is let go too, and remembered as held back, so
  // Cozy mode coming on or a session starting doesn't owe it again
  if (S.stats[S.mon]) {
    const { evolveOwed, ...record } = S.stats[S.mon]
    S.stats[S.mon] = { ...record, evolveStopped: into }
    saveStats($, [S.mon]).catch((err) => logOnce($, err))
  }
  $.ui.invalidate('ui.render')
  return { text: t('Huh? {name} stopped evolving!', { name }) }
}

// An evolution called off, as /pokemon stop, a faint, the mon leaving, or the session ending
// does: the stone or Link Cable it took goes back in the Bag, settled once the promise is
export function dropEvolution($) {
  const item = S.evolving?.item
  S.evolving = null
  S.evolveDue = null
  return item ? giveItem($, item, t('back, as the evolution stopped')).catch((err) => logOnce($, err)) : Promise.resolve()
}

// A stone, a trade, a level the mon has reached, or its friendship at the right time of day
// starts its evolution now. Several ways and none named get a list. A mon that came in a
// trade, traded, evolves by it with no Link Cable.
export async function evolveCommand($, wanted, { traded = false } = {}) {
  const name = nameOf(S.mon)
  const entries = evolutionsOf(S.mon)
  if (entries.length === 0) return { text: t("{name} doesn't evolve.", { name }) }
  if (isDown()) return downReply()
  if (S.attack || S.food) return { text: t('{name} is busy right now.', { name }) }
  const picked = wanted ? entries.filter((entry) => moveKey(entry.into) === moveKey(wanted)) : entries
  if (picked.length !== 1) {
    const example = entries[Math.floor(Math.random() * entries.length)].into
    return { text: t('{name} can become {list}. Try /pokemon evolve {example}.', { name, list: orList(entries.map(evolutionText)), example }) }
  }
  const [entry] = picked
  const into = displayName(entry.into)
  if (hasRunAway(entry.into)) return { text: t("{name} can't evolve into {into}: your {into} {held}.", { name, into, held: RAN_AWAY_HELD }) }
  if (ownsKind(entry.into)) return { text: t("{name} can't evolve into {into}: you have one already, and your box holds one of each kind. Trade or release yours first.", { name, into }) }
  // An Everstone holds in Cozy mode too, as an evolution can't be taken back; Cozy mode needs no
  // item for an evolution that takes one
  if (S.stats[S.mon]?.everstone) return { text: t("{name} holds an Everstone, so it won't evolve. /pokemon use everstone takes it back.", { name }) }
  const level = levelOf(S.mon)
  if (entry.level && level < entry.level) {
    return { text: t("{name} evolves into {into} at Lv. {need}. It's Lv. {level}.", { name, into, need: entry.level, level }) }
  }
  const now = timeOfDay(S.nowMs)
  if (entry.time && entry.time !== now) return { text: t("{name} becomes {into} only by {time}, and it's {now} now.", { name, into, time: entry.time, now }) }
  if (entry.friendship) {
    if (friendshipOf(S.mon) < EVOLVE_FRIENDSHIP) {
      return { text: t("{name} needs a friendship of {need} to evolve into {into}. It's {now}.", { name, need: EVOLVE_FRIENDSHIP, into, now: friendshipOf(S.mon) }) }
    }
    if (!(await fetchedSprite($, entry.into))) return { text: t("Couldn't fetch {into}. Check the connection and try again.", { into }) }
  }
  const needs = entry.item ?? (entry.trade ? 'Link Cable' : null)
  const taken = needs && !S.cozy && !traded
  // One press at a time takes its stone: a second, landing while the Bag is written, takes none
  if (startingEvolution) return { text: t('{name} is busy right now.', { name }) }
  startingEvolution = true
  try {
    if (taken && !(await takeItem($, needs))) {
      return { text: t('{name} needs {anItem} to evolve into {into}. Items turn up from catches, fixed Bugs, Eggs, and unlocks.', { name, anItem: withArticle(needs), item: needs, into }) }
    }
    startEvolution($, entry.into, taken ? needs : null)
  } finally {
    startingEvolution = false
  }
  if (traded) return { text: t('The trade sets something off: {name} is evolving!', { name }) }
  if (entry.item && S.cozy) return { text: t('{name} evolves without a {item}, as Cozy mode lets it.', { name, item: entry.item }) }
  if (entry.item) return { text: t('You use a {item} on {name}.', { item: entry.item, name }) }
  if (entry.trade) return { text: t('You trade {name} to a friend, and they trade it right back.', { name }) }
  if (entry.friendship) return { text: t('{name} looks at you, glowing with trust.', { name }) }
  return { text: t('You let {name} evolve.', { name }) }
}
