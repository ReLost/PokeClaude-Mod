// A buddy's visits to the mon's strip, as buddy.js walks them, met here where the store is: a
// gift brought put in the Bag, once a day, a berry brought fed to the mon, a spar's XP paid,
// each visit noted in the journal
// once a day, and a buddy called over to greet you as a session starts.

import { bondOf, BOND_DANCE, BOND_RIDE, BOND_TEACH, callBuddy, pairKey } from '../buddy.js'
import { TICK_MS } from '../constants.js'
import { dayKey } from '../journal.js'
import { MOVE_FX } from '../moves.js'
import { knownMoves, knowsMove, nameOf } from '../records.js'
import { S } from '../state.js'
import { isOpen } from '../trainerlevel.js'
import { isAsleep, isDown } from '../status.js'
import { AUTO_UP_TO } from './autopilot.js'
import { giveItem } from './bag.js'
import { logOnce } from './errors.js'
import { oakExplains } from './lore.js'
import { sparXp } from './growth.js'
import { note } from './journaling.js'
import { freshen, saveRecords } from './saving.js'
import { toast } from './toasts.js'
import { feedMon } from './pokemon.js'

// The journal's words for each visit, with the buddy first and the mon on show second
const NOTES = {
  ball: (a, b) => a + ' and ' + b + ' kicked a ball around',
  float: (a, b) => a + ' and ' + b + ' played catch with a floating ball',
  hide: (a, b) => a + ' played hide-and-seek with ' + b,
  splash: (a, b) => a + ' and ' + b + ' splashed about',
  spark: (a, b) => a + ' and ' + b + ' high-fived, sparks flying',
  steam: (a, b) => a + ' and ' + b + ' made clouds of steam together',
  storm: (a, b) => a + ' and ' + b + ' made a little storm, rain and sparks',
  bloom: (a, b) => a + ' and ' + b + ' grew a flower together',
  race: (a, b, winner) => (winner === 'lead' ? b + ' won a race against ' + a : a + ' won a race against ' + b),
  feed: (a, b) => a + ' brought ' + b + ' a berry',
  dance: (a, b) => a + ' and ' + b + ' danced together',
  ride: (a, b) => a + ' had a piggyback ride with ' + b,
  spar: (a, b) => a + ' and ' + b + ' had a friendly spar',
  cheer: (a, b) => a + ' cheered ' + b + ' on',
  comfort: (a, b) => a + ' kept ' + b + ' company',
  greet: (a, b) => a + ' came over to say hi to ' + b,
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
  S.buddyGiftDue = !S.cozy && isOpen('bag') && (await $.store.get('buddyGift')) !== dayKey(S.nowMs)
}

// A game finished grows the pair's bond by one, outside Cozy mode, each step it reaches told
const BOND_STEPS = [
  [BOND_DANCE, (a, b) => a + ' and ' + b + ' are close enough to dance together now!', 'bondDance'],
  [BOND_RIDE, (a, b) => a + ' and ' + b + ' are close enough for piggyback rides now!', 'bondRide'],
  [BOND_TEACH, (a, b) => a + ' is close enough to ' + b + ' to teach it a move now and then!', 'bondTeach'],
]
async function growBond($, name, lead) {
  // A lead evolved or released meanwhile has no bond left to grow under that name
  if (S.cozy || !S.stats[lead]) return
  const saved = await $.store.get('buddyBonds')
  const bonds = saved && typeof saved === 'object' ? { ...saved } : {}
  const key = pairKey(lead, name)
  const was = bonds[key] ?? 0
  bonds[key] = was + 1
  await $.store.set('buddyBonds', bonds)
  S.pairBonds = bonds
  for (const [at, words, lore] of BOND_STEPS.filter(([at]) => was < at && bonds[key] >= at)) {
    const text = words(nameOf(name), nameOf(lead))
    toast($, '🤝 ' + text)
    await note($, 'buddy', text, name)
    oakExplains($, lore).catch((err) => logOnce($, err))
  }
}

// A mon new to the box has no bonds yet: any a released one of its kind left are dropped
export async function forgetBonds($, name) {
  const bonds = (await $.store.get('buddyBonds')) ?? {}
  if (!Object.keys(bonds).some((key) => key.split('+').includes(name))) return
  await $.store.set('buddyBonds', (S.pairBonds = Object.fromEntries(Object.entries(bonds).filter(([key]) => !key.split('+').includes(name)))))
}

// A buddy close enough teaches the lead a move it doesn't know, one of its own with a picture,
// on one game in TEACH_ODDS, once a day at most, in every session
const TEACH_ODDS = 3
async function maybeTeach($, name, lead) {
  if (lead !== S.mon || bondOf(name) < BOND_TEACH || Math.random() >= 1 / TEACH_ODDS) return
  const today = dayKey(S.nowMs)
  if ((await $.store.get('buddyTaught')) === today) return
  const moves = knownMoves(name).filter((m) => MOVE_FX[m.name] && m.effect !== 'transform' && !knowsMove(lead, m.name))
  if (moves.length === 0) return
  const move = moves[Math.floor(Math.random() * moves.length)].name
  // A lead evolved or released elsewhere meanwhile isn't written back under its old name
  await freshen($, [lead])
  if (lead !== S.mon || !S.stats[lead] || knowsMove(lead, move)) return
  await $.store.set('buddyTaught', today)
  const record = S.stats[lead]
  S.stats[lead] = { ...record, learned: [...(record.learned ?? []), move], taughtBy: { ...record.taughtBy, [move]: name } }
  await saveRecords($, [lead])
  toast($, '📖 ' + nameOf(name) + ' taught ' + nameOf(S.mon) + ' ' + move + '!')
  await note($, 'tm', nameOf(S.mon) + ' learned ' + move + ' from ' + nameOf(name), S.mon)
}

async function metVisit($, { kind, game, name, item, winner, lead }) {
  if (kind === 'fed') {
    if (!S.food && !isAsleep() && !isDown() && !S.evolving) await feedMon($, AUTO_UP_TO)
    return
  }
  if (kind === 'brought') {
    // Read again, as another session's buddy may have brought today's already
    if (S.cozy || (await $.store.get('buddyGift')) === dayKey(S.nowMs)) return
    await $.store.set('buddyGift', dayKey(S.nowMs))
    S.buddyGiftDue = false
    await giveItem($, item, 'that ' + nameOf(name) + ' brought ' + nameOf(S.mon))
    await oakExplains($, 'buddyGift')
    return
  }
  // A visit to a lead switched for another meanwhile pays and tells nothing more
  if (lead && lead !== S.mon) return
  if (['play', 'race', 'spar'].includes(kind)) oakExplains($, 'buddyPlay').catch((err) => logOnce($, err))
  if (kind === 'spar' && !S.cozy) await sparXp($, name)
  if ((kind === 'play' || kind === 'race') && lead) {
    await growBond($, name, lead)
    await maybeTeach($, name, lead)
  }
  // Noted once a day for each kind of visit, in every session, so the journal tells of them
  // without filling up
  const what = kind === 'play' ? game : kind
  const words = NOTES[what]
  if (!words) return
  const today = dayKey(S.nowMs)
  const saved = await $.store.get('buddyNoted')
  const noted = saved?.day === today && Array.isArray(saved.kinds) ? saved.kinds : []
  if (noted.includes(what)) return
  await $.store.set('buddyNoted', { day: today, kinds: [...noted, what] })
  await note($, 'buddy', words(nameOf(name), nameOf(S.mon), winner), name)
}
