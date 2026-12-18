// Evolving: started by a level, an item, or /pokemon evolve, played out, and the record
// moved over to the new form.

import { callBuddy, renamedPairs } from '../buddy.js'
import { moveKey } from '../commands.js'
import { itemsFor, ownWaysOf, timeOfDay } from '../evolutions.js'
import { clampX, homeX, isHome } from '../layout.js'
import { startAttack } from '../motion.js'
import { displayName, orList } from '../names.js'
import { downReply, EVOLVE_FRIENDSHIP, friendshipOf, levelOf, nameOf, ownsKind, RAN_AWAY_HELD, recordXp, tradeHeld, xpOf } from '../records.js'
import { S } from '../state.js'
import { hasRunAway, isDead, isDown, isFree, isGuest } from '../status.js'
import { evolutionText, withBallRisen } from '../texts.js'
import { bagOf, STONES } from '../items.js'
import { giveItem, takeItems, withArticle } from './bag.js'
import { logOnce } from './errors.js'
import { note, tally } from './journaling.js'
import { claimOnce, freshen, markEvolved, saveCopy, saveMon, saveStats } from './saving.js'
import { renameSpecimen, warmersMoved } from './labwork.js'
import { keptMoved, palsMoved } from './ranch.js'
import { toast } from './toasts.js'
import { loadPartyPicks } from './loading.js'
import { gymSwitched } from './gyms.js'
import { tip } from './tips.js'
import { t } from '../i18n.js'
import { bySurface } from '../surface.js'
import { digMoved } from './ruinsdig.js'
import { readersMoved } from './ruinswork.js'
import { centerMoved } from './centerwork.js'
import { dojoMoved } from './dojowork.js'
import { iceMoved } from './icework.js'
import { forgeMoved } from './forgework.js'
import { couriersMoved } from './courierwork.js'
import { gardenMoved } from './gardenwork.js'
import { incubatorMoved } from './incubatorwork.js'
import { BAG_KEY, BUDDY_BONDS_KEY, EVOLVED_KEY, EVOLVE_TOLD_KEY, FAVORITE_KEY, PARTY_AGENTS_KEY, PARTY_PICKS_KEY } from '../storekeys.js'

// Play the evolve effect with the evolved mon swapped in, in a band grown to fit both
function startEvolution($, into, items = []) {
  toast($, t('What? {name} is evolving!', { name: nameOf(S.mon) }))
  tip($, 'evolve', t("An evolution plays out over the scene. /pokemon stop calls it off, if you'd rather your mon waited.")).catch((err) => logOnce($, err))
  startAttack({ effect: 'evolve', color: S.ink.silhouette })
  S.attack.swap = into
  S.evolving = { from: S.mon, into, ...(items.length > 0 ? { items } : {}) }
  // A buddy comes to watch it, and cheers once it's done
  callBuddy('cheer')
  S.evolveDue = null
  $.ui.invalidate('ui.render')
}

// Start a due evolution once the mon is free, and finish one whose effect is over
export function stepEvolution($) {
  if (S.evolving && !S.attack) finishEvolution($)
  // One due into a kind that came to the box meanwhile, or for a mon given an Everstone since, in
  // this session or another, is called off
  else if (S.evolveDue && (ownsKind(S.evolveDue) || S.stats[S.mon]?.everstone)) S.evolveDue = null
  else if (S.evolveDue && isFree() && !S.visitor?.buddy) startEvolution($, S.evolveDue)
  else giveBackHeld($)
}

// The item a trade took for an evolution into a kind that came to the box another way, in this
// session or another, goes back in the Bag, that evolution owed no more
function giveBackHeld($) {
  const record = S.stats[S.mon]
  if (!record?.evolveHeld || S.evolving || !ownsKind(record.evolveOwed)) return
  const { evolveOwed, evolveHeld, ...rest } = record
  S.stats[S.mon] = rest
  saveStats($, [S.mon]).catch((err) => logOnce($, err))
  giveItem($, evolveHeld, t('back, as {into} came to your box another way', { into: displayName(evolveOwed) })).catch((err) => logOnce($, err))
}

// The evolved mon takes over the record as last saved, so XP earned elsewhere comes along, or as
// it was here when another session let it go meanwhile. 'evolved' is saved first, so another
// session showing the old mon finds it evolved, not released, as its record goes. One of the
// evolved kind another session brought to the box meanwhile keeps its record, unless this one
// has grown further. The record moves and its save is asked for with no wait between, as a sync
// or a freshen meanwhile would find the evolved kind missing from the store and drop it.
async function moveRecord($, from, into) {
  const before = S.stats[from]
  const evolved = (await $.store.get(EVOLVED_KEY)) ?? {}
  await $.store.set(EVOLVED_KEY, { ...evolved, [from]: into })
  await freshen($, [from, into])
  // The evolution owed is paid now, with the item it held, and one held back with /pokemon stop
  // is past
  const { evolveOwed, evolveHeld, evolveStopped, ...record } = S.stats[from] ?? before ?? {}
  const moving = S.stats[from] || before ? { ...record, xp: S.stats[from] ? xpOf(from) : record.xp } : null
  // A guest of the kind it becomes, shown in Free or Cozy mode, gives its place, as does the mark
  // of one of that kind lost for good, and a guest evolving never takes a box mon's
  const owned = isGuest(into) || isDead(into) ? null : S.stats[into]
  // Of the two records of the kind, the one kept takes the other's prized ball over a plain one of
  // its own, from 1.4.8, as texts.js withBallRisen has it
  if (moving && !(owned && (moving.guest || recordXp(into, owned) >= moving.xp))) S.stats[into] = withBallRisen(moving, owned?.ball)
  else if (moving && owned) S.stats[into] = withBallRisen(owned, moving.ball)
  delete S.stats[from]
  await saveStats($, [from, into])
  await keptMoved($, from, into)
  await palsMoved($, from, into)
  // A pick and an agent type's mon go on as the evolved one
  await loadPartyPicks($)
  if (S.partyPicks?.includes(from)) await $.store.set(PARTY_PICKS_KEY, (S.partyPicks = S.partyPicks.map((pick) => (pick === from ? into : pick))))
  const tied = Object.keys(S.partyAgents).filter((type) => S.partyAgents[type] === from)
  for (const type of tied) S.partyAgents[type] = into
  if (tied.length > 0) await $.store.set(PARTY_AGENTS_KEY, S.partyAgents)
  // The favorite, and its bonds with the buddies, too
  if ((await $.store.get(FAVORITE_KEY)) === from) await $.store.set(FAVORITE_KEY, into)
  // A mon at Professor Oak's Lab, or asked for, stays so as what it became
  await renameSpecimen($, from, into)
  // The dig's, the readers', the garden's, the incubator's, the couriers', and the Pokémon Center's helpers after it, so the Lab's mon is what it became when the
  // helpers are settled
  await digMoved($, from, into)
  await readersMoved($, from, into)
  await gardenMoved($, from, into)
  await incubatorMoved($, from, into)
  await couriersMoved($, from, into)
  await centerMoved($, from, into)
  await dojoMoved($, from, into)
  await iceMoved($, from, into)
  await forgeMoved($, from, into)
  await warmersMoved($, from, into)
  const bonds = (await $.store.get(BUDDY_BONDS_KEY)) ?? {}
  if (Object.keys(bonds).some((key) => key.split('+').includes(from))) await $.store.set(BUDDY_BONDS_KEY, (S.pairBonds = renamedPairs(bonds, from, into)))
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
  const { evolveOwed, evolveHeld, evolveStopped, ...record } = S.stats[from] ?? {}
  // The item a trade took for another evolution than this one goes back in the Bag
  if (evolveHeld && evolveOwed !== into) giveItem($, evolveHeld, t('back, as {name} evolved another way', { name })).catch((err) => logOnce($, err))
  // Waiting to be saved at once, so no sync meanwhile takes it for a mon released; a box mon of
  // that kind another session put in meanwhile is kept over it, moveRecord keeping the stronger
  if (S.stats[from] && (!S.stats[into] || isGuest(into) || isDead(into))) saveCopy($, into, record).catch((err) => logOnce($, err))
  // The mon saved, then its record moved: each rewrites 'evolved', so one after the other
  saveMon($)
    .catch((err) => logOnce($, err))
    .then(() => moveRecord($, from, into))
    .catch((err) => logOnce($, err))
  toast($, t('Congratulations! Your {name} evolved into {into}!', { name, into: displayName(into) }))
  noteEvolved($, name, into, from + '>' + into + '@' + (record.met ?? '')).catch((err) => logOnce($, err))
  $.ui.invalidate('ui.render')
}

// The evolution in the journal and the counts, by the one session of two that played it at once
// that claims it, as two showing the same mon may
async function noteEvolved($, name, into, id) {
  if (!(await claimOnce($, EVOLVE_TOLD_KEY, (held) => held?.value === id, id))) return
  note($, 'evolve', t('{name} evolved into {into}', { name, into: displayName(into) }), into)
  tally($, 'evolved')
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
  // Cozy mode coming on or a session starting doesn't owe it again; the item a trade's spent as
  // the mon came in goes back in the Bag
  if (S.stats[S.mon]) {
    const { evolveOwed, evolveHeld, ...record } = S.stats[S.mon]
    S.stats[S.mon] = { ...record, evolveStopped: into }
    saveStats($, [S.mon]).catch((err) => logOnce($, err))
    if (evolveHeld) giveItem($, evolveHeld, t('back, as the evolution stopped')).catch((err) => logOnce($, err))
  }
  $.ui.invalidate('ui.render')
  return { text: t('Huh? {name} stopped evolving!', { name }) }
}

// An evolution called off, as /pokemon stop, a faint, the mon leaving, or the session ending
// does: the stone, Link Cable, or held item it took goes back in the Bag, settled once the promise is
export function dropEvolution($) {
  const items = S.evolving?.items ?? []
  S.evolving = null
  S.evolveDue = null
  const giveBack = async () => {
    for (const item of items) await giveItem($, item, t('back, as the evolution stopped'))
  }
  return giveBack().catch((err) => logOnce($, err))
}

// What an evolution lacks of the items it spends, as the bag holds them now
async function lackingWords($, needs, name, into) {
  const bag = bagOf(await $.store.get(BAG_KEY))
  const missing = needs.filter((item) => !bag[item])
  if (missing.length > 1) return t('{name} needs {anItem} and {another} to evolve into {into}. Items turn up from catches, fixed Bugs, Eggs, and unlocks.', { name, anItem: withArticle(missing[0]), item: missing[0], another: withArticle(missing[1]), other: missing[1], into })
  const item = missing[0] ?? needs[0]
  // A stone, rare from 1.4.5, is found at the places that have one
  if (STONES.includes(item)) return t('{name} needs {anItem} to evolve into {into}. Evolution stones are rare: your mon finds one now and then at a place that has it.', { name, anItem: withArticle(item), item, into })
  return t('{name} needs {anItem} to evolve into {into}. Items turn up from catches, fixed Bugs, Eggs, and unlocks.', { name, anItem: withArticle(item), item, into })
}

// A stone, a trade, a level the mon has reached, or its friendship at the right time of day
// starts its evolution now. Several ways and none named get a list. A mon that came in a
// trade, traded, evolves by it with nothing from the Bag: the item it holds was taken as it came,
// as it is for one still owed that evolution, evolved by hand.
export async function evolveCommand($, wanted, { traded = false } = {}) {
  const name = nameOf(S.mon)
  // The ways this mon itself may take, as one Tyrogue in three goes its balanced way alone
  const entries = ownWaysOf(S.mon, S.stats[S.mon])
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
  if (S.stats[S.mon]?.everstone) return { text: t(bySurface("{name} holds an Everstone, so it won't evolve. The Bag's Everstone takes it back.", "{name} holds an Everstone, so it won't evolve. /pokemon use everstone takes it back."), { name }) }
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
  }
  const needs = traded || tradeHeld(S.mon, entry) ? [] : itemsFor(entry)
  const taken = needs.length > 0 && !S.cozy
  // One press at a time takes its stone: a second, landing while the Bag is written, takes none
  if (startingEvolution) return { text: t('{name} is busy right now.', { name }) }
  startingEvolution = true
  try {
    if (taken && !(await takeItems($, needs))) return { text: await lackingWords($, needs, name, into) }
    startEvolution($, entry.into, taken ? needs : [])
  } finally {
    startingEvolution = false
  }
  if (traded) return { text: t('The trade sets something off: {name} is evolving!', { name }) }
  if (entry.item && S.cozy) return { text: t('{name} evolves without {anItem}, as Cozy mode lets it.', { name, anItem: withArticle(entry.item), item: entry.item }) }
  if (entry.trade && entry.item) return { text: t('You trade {name} to a friend with {anItem} to hold, and they trade it right back.', { name, anItem: withArticle(entry.item), item: entry.item }) }
  if (entry.item) return { text: t('You use a {item} on {name}.', { item: entry.item, name }) }
  if (entry.trade) return { text: t('You trade {name} to a friend, and they trade it right back.', { name }) }
  if (entry.friendship) return { text: t('{name} looks at you, glowing with trust.', { name }) }
  return { text: t('You let {name} evolve.', { name }) }
}
