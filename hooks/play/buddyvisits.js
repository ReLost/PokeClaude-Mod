// A buddy's visits to the mon's strip, as buddy.js walks them, met here where the store is: a
// gift brought put in the Bag, once a day, a spar's XP paid,
// each visit noted in the journal
// once a day, and a buddy called over to greet you as a session starts.

import { bondOf, BOND_DANCE, BOND_RIDE, BOND_TEACH, callBuddy } from '../buddy.js'
import { pairKey } from '../pairs.js'
import { TICK_MS } from '../constants.js'
import { MOVE_FX } from '../moves.js'
import { knownMoves, knowsMove, nameOf } from '../records.js'
import { S } from '../state.js'
import { isOpen } from '../trainerlevel.js'
import { giveItem } from './bag.js'
import { logOnce } from './errors.js'
import { oakExplains } from './lore.js'
import { sparXp } from './growth.js'
import { GAMES } from '../diarywords.js'
import { dayMoment, note } from './journaling.js'
import { freshen, saveRecords } from './saving.js'
import { smallToast } from './toasts.js'
import { t } from '../i18n.js'
import { dayKey } from '../dates.js'
import { BUDDY_BONDS_KEY, BUDDY_GIFT_KEY, BUDDY_NOTED_KEY, BUDDY_TAUGHT_KEY } from '../storekeys.js'

// The journal's words for each visit, with the buddy first and the mon on show second, or for a
// game of three, the two buddies first and the mon on show third
const NOTES = {
  tag: (a, b, c) => t('{a}, {b} and {c} played tag', { a, b, c }),
  circle: (a, b, c) => t('{a}, {b} and {c} danced in a ring', { a, b, c }),
  triangle: (a, b, c) => t('{a}, {b} and {c} passed a ball around in a triangle', { a, b, c }),
  ball: (a, b) => t('{a} and {b} kicked a ball around', { a, b }),
  float: (a, b) => t('{a} and {b} played catch with a floating ball', { a, b }),
  hide: (a, b) => t('{a} played hide-and-seek with {b}', { a, b }),
  splash: (a, b) => t('{a} and {b} splashed about', { a, b }),
  spark: (a, b) => t('{a} and {b} high-fived, sparks flying', { a, b }),
  steam: (a, b) => t('{a} and {b} made clouds of steam together', { a, b }),
  storm: (a, b) => t('{a} and {b} made a little storm, rain and sparks', { a, b }),
  bloom: (a, b) => t('{a} and {b} grew a flower together', { a, b }),
  smoke: (a, b) => t('{a} and {b} lit a campfire and watched its smoke rise in rings', { a, b }),
  mind: (a, b) => t('{a} and {b} played catch with their minds, things floating between them', { a, b }),
  kite: (a, b) => t('{a} and {b} flew a kite, sparks running up its line', { a, b }),
  slide: (a, b) => t('{a} and {b} slid along a strip of ice', { a, b }),
  tower: (a, b) => t('{a} and {b} stacked a tower of stones', { a, b }),
  flutter: (a, b) => t('{a} and {b} grew a flower and watched a butterfly land on it', { a, b }),
  wrestle: (a, b) => t('{a} and {b} had a play fight, rolling in a cloud of dust', { a, b }),
  race: (a, b, winner) => t('{winner} won a race against {loser}', winner === 'lead' ? { winner: b, loser: a } : { winner: a, loser: b }),
  feed: (a, b) => t('{a} brought {b} a berry', { a, b }),
  dance: (a, b) => t('{a} and {b} danced together', { a, b }),
  ride: (a, b) => t('{a} had a piggyback ride with {b}', { a, b }),
  spar: (a, b) => t('{a} and {b} had a friendly spar', { a, b }),
  cheer: (a, b) => t('{a} cheered {b} on', { a, b }),
  comfort: (a, b) => t('{a} kept {b} company', { a, b }),
  greet: (a, b) => t('{a} came over to say hi to {b}', { a, b }),
}

// How often whether today's gift is still to come is read
const GIFT_TICKS = 60000 / TICK_MS
// The ticks after a session starts that a buddy comes to greet you
const GREET_AT = 3000 / TICK_MS

export function stepBuddyVisits($) {
  if (S.tick === GREET_AT) callBuddy('greet')
  if (S.tick % GIFT_TICKS === 0) giftDue($).catch((err) => logOnce($, err))
  for (const visit of S.buddyVisits.splice(0)) metVisit($, visit).catch((err) => logOnce($, err))
}

// Today's gift waits while the Bag is open, out of Cozy mode, and none came yet today
async function giftDue($) {
  S.buddyGiftDue = !S.cozy && isOpen('bag') && (await $.store.get(BUDDY_GIFT_KEY)) !== dayKey(S.nowMs)
}

// A game finished grows the pair's bond by one, outside Cozy mode, each step it reaches told
const BOND_STEPS = [
  [BOND_DANCE, (a, b) => t('{a} and {b} are close enough to dance together now!', { a, b }), 'bondDance'],
  [BOND_RIDE, (a, b) => t('{a} and {b} are close enough for piggyback rides now!', { a, b }), 'bondRide'],
  [BOND_TEACH, (a, b) => t('{a} is close enough to {b} to teach it a move now and then!', { a, b }), 'bondTeach'],
]
async function growBond($, name, lead) {
  // A lead evolved or released meanwhile has no bond left to grow under that name
  if (S.cozy || !S.stats[lead]) return
  const saved = await $.store.get(BUDDY_BONDS_KEY)
  const bonds = saved && typeof saved === 'object' ? { ...saved } : {}
  const key = pairKey(lead, name)
  const was = bonds[key] ?? 0
  bonds[key] = was + 1
  await $.store.set(BUDDY_BONDS_KEY, bonds)
  S.pairBonds = bonds
  for (const [at, words, lore] of BOND_STEPS.filter(([at]) => was < at && bonds[key] >= at)) {
    const text = words(nameOf(name), nameOf(lead))
    smallToast($, '🤝 ' + text)
    await note($, 'buddy', text, name)
    oakExplains($, lore).catch((err) => logOnce($, err))
  }
}

// A mon new to the box has no bonds yet: any a released one of its kind left are dropped
export async function forgetBonds($, name) {
  const bonds = (await $.store.get(BUDDY_BONDS_KEY)) ?? {}
  if (!Object.keys(bonds).some((key) => key.split('+').includes(name))) return
  await $.store.set(BUDDY_BONDS_KEY, (S.pairBonds = Object.fromEntries(Object.entries(bonds).filter(([key]) => !key.split('+').includes(name)))))
}

// A buddy close enough teaches the lead a move it doesn't know, one of its own with a picture,
// on one game in TEACH_ODDS, once a day at most, in every session
const TEACH_ODDS = 3
async function maybeTeach($, name, lead) {
  if (S.cozy || lead !== S.mon || bondOf(name) < BOND_TEACH || Math.random() >= 1 / TEACH_ODDS) return
  const today = dayKey(S.nowMs)
  if ((await $.store.get(BUDDY_TAUGHT_KEY)) === today) return
  const moves = knownMoves(name).filter((m) => MOVE_FX[m.name] && m.effect !== 'transform' && !knowsMove(lead, m.name))
  if (moves.length === 0) return
  const move = moves[Math.floor(Math.random() * moves.length)].name
  // A lead evolved or released elsewhere meanwhile isn't written back under its old name
  await freshen($, [lead])
  if (lead !== S.mon || !S.stats[lead] || knowsMove(lead, move)) return
  await $.store.set(BUDDY_TAUGHT_KEY, today)
  const record = S.stats[lead]
  S.stats[lead] = { ...record, learned: [...(record.learned ?? []), move], taughtBy: { ...record.taughtBy, [move]: name } }
  await saveRecords($, [lead])
  smallToast($, '📖 ' + t('{a} taught {b} {move}!', { a: nameOf(name), b: nameOf(S.mon), move }))
  await note($, 'tm', t('{name} learned {move} from {from}', { name: nameOf(S.mon), move, from: nameOf(name) }), S.mon)
}

async function metVisit($, { kind, game, name, second, item, winner, lead }) {
  if (kind === 'brought') {
    // Read again, as another session's buddy may have brought today's already
    if (S.cozy || (await $.store.get(BUDDY_GIFT_KEY)) === dayKey(S.nowMs)) return
    await $.store.set(BUDDY_GIFT_KEY, dayKey(S.nowMs))
    S.buddyGiftDue = false
    await giveItem($, item, t('that {a} brought {b}', { a: nameOf(name), b: nameOf(S.mon) }))
    await oakExplains($, 'buddyGift')
    return
  }
  // A visit to a lead switched for another meanwhile pays and tells nothing more
  if (lead && lead !== S.mon) return
  if (['play', 'race', 'spar'].includes(kind)) oakExplains($, 'buddyPlay').catch((err) => logOnce($, err))
  if (kind === 'spar' && !S.cozy) await sparXp($, name)
  // Two over together each grow their bond with the lead
  if ((kind === 'play' || kind === 'race') && lead) {
    for (const buddy of second ? [name, second] : [name]) {
      await growBond($, buddy, lead)
      await maybeTeach($, buddy, lead)
    }
  }
  // Noted once a day for each kind of visit, in every session, so the journal tells of them
  // without filling up
  const what = kind === 'play' ? game : kind
  const words = NOTES[what]
  if (!words) return
  // Every one for the diary, by the mon on show, as another's game earlier isn't its own
  if (Object.hasOwn(GAMES, what)) dayMoment($, 'play', what + ':' + name + ':' + S.mon)
  const today = dayKey(S.nowMs)
  const saved = await $.store.get(BUDDY_NOTED_KEY)
  const noted = saved?.day === today && Array.isArray(saved.kinds) ? saved.kinds : []
  if (noted.includes(what)) return
  await $.store.set(BUDDY_NOTED_KEY, { day: today, kinds: [...noted, what] })
  await note($, 'buddy', second ? words(nameOf(name), nameOf(second), nameOf(S.mon)) : words(nameOf(name), nameOf(S.mon), winner), name)
}
