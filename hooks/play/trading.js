// Trades between trainers: /pokemon trade <mon> sends a mon of your box away as a code to paste
// to a friend, the mon leaving your box for good once you confirm, the save backed up first;
// /pokemon trade import <code> brings one in, your own sent back included. A mon that evolves
// by trade does as it arrives, as in the games. The codes sent and brought in are kept in the
// store, under tradesOut, so a code sent can be read again, and tradesIn, so one comes in once.

import { backUp } from '../backups.js'
import { buddyNamed } from '../buddy.js'
import { cleanNickname, NICKNAME_MAX } from '../commands.js'
import { isOut } from '../crew.js'
import { DEX, dexKey } from '../dex.js'
import { evolutionsOf, startLevel } from '../evolutions.js'
import { levelAt, MAX_LEVEL, xpAt } from '../levels.js'
import { bagOf } from '../items.js'
import { BALLS } from '../keyitems.js'
import { putBack, takeItem } from './bag.js'
import { displayName } from '../names.js'
import { heldItems, nameOf, ownsKind, RAN_AWAY_HELD, xpOf } from '../records.js'
import { S } from '../state.js'
import { hasRunAway, inBox, isAway, isDead, isFainted, isGone, isHealing } from '../status.js'
import { readTrade, tradeCode } from '../trade.js'
import { markDay } from './archiving.js'
import { logOnce } from './errors.js'
import { evolveCommand } from './evolving.js'
import { trainerIdOf } from './gifting.js'
import { dayMoment, note } from './journaling.js'
import { oakExplains, PORYGON_LORE } from './lore.js'
import { panesChanged } from './panes.js'
import { freshen, markDex, saveRecords } from './saving.js'
import { forgetBonds } from './buddyvisits.js'
import { showInstead } from './switching.js'
import { trainerNameOf } from './trainer.js'
import { t } from '../i18n.js'
import { bySurface } from '../surface.js'
import { keptMoved } from './ranch.js'
import { BAG_KEY, PARTY_AGENTS_KEY, PARTY_PICKS_KEY, TRADES_IN_KEY, TRADES_OUT_KEY, TRAINER_KEY } from '../storekeys.js'

// The friendship a mon comes in a trade with, as in the games
const TRADED_FRIENDSHIP = 70
// How many codes sent and brought in the store keeps
const KEPT_OUT = 10
const KEPT_IN = 100
// The most words a code pasted with spaces in it is read from, words after it left out
const CODE_WORDS = 20

const tradeHint = 'Trade a mon of your box away with /pokemon trade <mon>, or bring one in with /pokemon trade import <code>.'

// /pokemon trade: the codes sent lately, or a mon sent or brought in
export async function tradeCommand($, args) {
  const [first = '', ...rest] = args.split(/\s+/).filter(Boolean)
  if (first === 'import') return importMon($, rest)
  if (first.toUpperCase().startsWith('PKMN')) return importMon($, [first, ...rest])
  if (!first) return sentLately($)
  return sendMon($, first.toLowerCase(), rest[0] === 'confirm')
}

// The codes sent lately, newest first, so one lost in a chat can be found again
export async function tradesSent($) {
  const saved = await $.store.get(TRADES_OUT_KEY)
  return Array.isArray(saved) ? saved.filter((t) => typeof t?.code === 'string' && DEX.includes(t.mon)) : []
}
async function sentLately($) {
  const lines = (await tradesSent($)).map((t) => '  ' + displayName(t.mon) + ': ' + t.code)
  return { text: [t(tradeHint), ...(lines.length > 0 ? [t('Sent lately:'), ...lines] : [])].join('\n') }
}

// A code sent lately put on the clipboard again, found by the code its button carries, so
// another session sending one meanwhile can't shift the list under it
export async function copySent($, code) {
  const sent = (await tradesSent($)).find((t) => t.code === code)
  if (!sent) return { text: t('That code is gone from the list.') }
  const copied = await $.ui.copy({ text: sent.code }).catch(() => ({ isCopied: false }))
  return { text: t(copied.isCopied ? "{mon}'s code is on your clipboard." : "{mon}'s code is {code}.", { mon: displayName(sent.mon), code: sent.code }) }
}

// A mon of your box sent away: asked first, then on confirm the save is backed up, an
// Everstone it held goes back to the bag, and the mon leaves the box as a code, put on the
// clipboard where the surface lets it
let sending = false
async function sendMon($, name, confirmed) {
  if (sending) return { text: t('A trade is on its way already.') }
  sending = true
  let sent
  try {
    sent = await sendChecked($, name, confirmed)
  } finally {
    sending = false
  }
  if (!sent.code) return sent
  const copied = await $.ui.copy({ text: sent.code }).catch(() => ({ isCopied: false }))
  const said = copied.isCopied
    ? '🔁 {name} is ready to travel, its code on your clipboard: {code}. Your friend brings it in with /pokemon trade import <code>.'
    : '🔁 {name} is ready to travel: {code}. Your friend brings it in with /pokemon trade import <code>.'
  return { text: t(said, { name: sent.label, code: sent.code }) }
}
// Why a mon of your box can't leave it now, as a reply, or null when it can
export function leaveBlock(name) {
  if (!inBox(name) || isGone(name) || isDead(name) || hasRunAway(name)) return { text: t("{name} isn't in your box.", { name: displayName(name) }) }
  if (name === S.mon) return { text: t('Show another mon first: {name} is on show.', { name: nameOf(name) }) }
  if (buddyNamed(name)) return { text: t(bySurface('Put {name} away as a buddy first: its Unbuddy button in the Box.', 'Put {name} away as a buddy first: /pokemon buddy off {mon}.'), { name: nameOf(name), mon: name }) }
  if (isFainted(name) || isHealing(name)) return { text: t('{name} has to be back on its feet first.', { name: nameOf(name) }) }
  if (isAway(name)) return { text: t("{name} is at Professor Oak's Lab today. Wait till it is back.", { name: nameOf(name) }) }
  if (S.crew.some((m) => m.mon === name && isOut(m, S.tick))) return { text: t('{name} is out working for a subagent. Trade it once it is back.', { name: nameOf(name) }) }
  return null
}

// A mon traded away leaves the box for good, as read fresh: an Everstone it held and the item a
// trade evolution it was owed took back in the bag, and it out of the party picked and the agent
// types; false when it was gone already
export async function leaveBox($, name, words) {
  const record = S.stats[name]
  if (!record || isGone(name)) return false
  await putBack($, heldItems(record))
  delete S.stats[name]
  await saveRecords($, [name])
  await leaveParty($, name)
  await keptMoved($, name)
  note($, 'trade', words, name)
  panesChanged()
  return true
}

async function sendChecked($, name, confirmed) {
  const blocked = leaveBlock(name)
  if (blocked) return blocked
  if (!DEX.includes(name)) return { text: DEX.includes(dexKey(name)) ? t("Trade codes carry only the 151 kinds in their usual form, so {name} can't be traded.", { name: nameOf(name) }) : t('Only the 151 of gen 1 can be traded.') }
  if (!confirmed) return { text: t('Trading {name} away takes it out of your box for good: the code is the only way back. /pokemon trade {mon} confirm sends it.', { name: nameOf(name), mon: name }) }
  await backUp($).catch((err) => logOnce($, err))
  await freshen($, [name])
  const record = S.stats[name]
  if (!record || isGone(name)) return { text: t("{name} isn't in your box.", { name: displayName(name) }) }
  const label = nameOf(name)
  const code = tradeCode({
    trainer: await trainerIdOf($),
    ot: (await $.store.get(TRAINER_KEY)) ?? '',
    nonce: Math.floor(Math.random() * 0x10000),
    mon: name,
    xp: xpOf(name),
    shiny: record.variant === 'shiny',
    nickname: record.nickname ?? null,
    learned: record.learned ?? [],
  })
  if (readTrade(code)?.mon !== name) return { text: t('Something went wrong making the code, so {name} stays in your box.', { name: label }) }
  const sent = await $.store.get(TRADES_OUT_KEY)
  await $.store.set(TRADES_OUT_KEY, [{ code, mon: name, at: S.nowMs }, ...(Array.isArray(sent) ? sent : [])].slice(0, KEPT_OUT))
  await leaveBox($, name, 'Traded ' + label + ' away')
  return { code, label }
}

// The mon sent away taken out of the party picked and of the agent types it was tied to
async function leaveParty($, name) {
  if (S.partyPicks?.includes(name)) {
    S.partyPicks = S.partyPicks.filter((pick) => pick !== name)
    await $.store.set(PARTY_PICKS_KEY, S.partyPicks)
  }
  const tied = Object.keys(S.partyAgents).filter((type) => S.partyAgents[type] === name)
  if (tied.length === 0) return
  for (const type of tied) delete S.partyAgents[type]
  await $.store.set(PARTY_AGENTS_KEY, S.partyAgents)
}

// A mon brought in from a code: once a code, never over a mon of its kind in your box, and
// with a trade evolution it goes on show and evolves at once, unless you have the mon it
// would become already, whose record the evolution would take over. One after another, so a
// code sent twice at once finds itself come in already.
let importing = Promise.resolve()
function importMon($, words) {
  const reply = importing.then(() => importNow($, words))
  importing = reply.catch(() => null)
  return reply
}
async function importNow($, words) {
  const tried = words.slice(0, CODE_WORDS)
  const traded = tried.map((_, i) => readTrade(tried.slice(0, tried.length - i).join(''))).find(Boolean)
  if (!traded) return { text: t("That trade code doesn't look right. Check it against the one you were sent.") }
  const came = await $.store.get(TRADES_IN_KEY)
  const comeIn = Array.isArray(came) ? came.filter((c) => typeof c === 'string') : []
  if (comeIn.includes(traded.code)) return { text: t('That mon came in already.') }
  if (S.wild || S.evolving || S.hatching || S.choosing) return { text: t('Finish what is going on first, then bring the mon in.') }
  const { mon } = traded
  await freshen($, [mon])
  if (hasRunAway(mon)) return { text: t('Your {mon} {held}.', { mon: displayName(mon), held: RAN_AWAY_HELD }) }
  if (ownsKind(mon)) return { text: t('You have {mon} already, and your box holds one of each kind. Trade or release yours first.', { mon: displayName(mon) }) }
  const from = trainerNameOf(traded.ot) || 'a trainer'
  const nickname = [...cleanNickname(traded.nickname ?? '')].slice(0, NICKNAME_MAX).join('').trim()
  const xp = Math.min(traded.xp, xpAt(MAX_LEVEL))
  // The item a trade evolution has it hold is taken from the bag at once, kept on its record till
  // the evolution plays, so /pokemon stop gives it back; one taken by another session meanwhile
  // leaves it as it is
  const found = tradeEvolutionOf(mon, bagOf(await $.store.get(BAG_KEY)))
  const held = owedEvolution(found) && found.item && !S.cozy ? found.item : null
  const evolves = held && !(await takeItem($, held)) ? null : found
  S.stats[mon] = {
    xp,
    caught: true,
    // The levels it grew with its trainer before aren't yours: Trainer XP counts from here
    ...(levelAt(xp) > startLevel(mon) ? { joined: levelAt(xp) } : {}),
    // In place of a guest of its kind on show, it drains as the mon on show does
    ...(mon === S.mon ? {} : { parked: true }),
    friendship: TRADED_FRIENDSHIP,
    ...(traded.shiny ? { variant: 'shiny' } : {}),
    ...(nickname ? { nickname } : {}),
    ...(traded.learned.length > 0 ? { learned: traded.learned } : {}),
    traded: { from, at: S.nowMs, trainer: traded.trainer },
    met: S.nowMs,
    // A trade code carries no ball: it comes in a Poké Ball
    ball: BALLS[0].name,
    // The evolution the trade brings, owed till it plays, should the mon be busy as it arrives
    ...(owedEvolution(evolves) ? { evolveOwed: owedEvolution(evolves) } : {}),
    ...(held && evolves ? { evolveHeld: held } : {}),
  }
  await saveRecords($, [mon])
  // A new one of the kind starts its bonds over, whatever one traded or released before had
  await forgetBonds($, mon)
  await markDex($, mon, { seen: S.nowMs, caught: S.nowMs, ...(traded.shiny ? { shiny: true } : {}) })
  if (mon === 'porygon') oakExplains($, PORYGON_LORE).catch((err) => logOnce($, err))
  await $.store.set(TRADES_IN_KEY, [traded.code, ...comeIn].slice(0, KEPT_IN))
  await markDay($, 'tradeIn')
  dayMoment($, 'new', mon)
  note($, 'trade', t('{name} came in a trade from {from}', { name: nameOf(mon), from: trainerNameOf(traded.ot) || t('a trainer') }), mon)
  panesChanged()
  const arrived = t('🔁 {name} arrived from {from}!', { name: nameOf(mon), from: trainerNameOf(traded.ot) || t('a trainer') })
  if (!evolves) return { text: arrived + t(' It joined your box.') }
  if (ownsKind(evolves.into)) {
    const into = displayName(evolves.into)
    const held = hasRunAway(evolves.into) ? t('your {mon} {held}', { mon: into, held: RAN_AWAY_HELD }) : t('you have {mon} already', { mon: into })
    return { text: arrived + t(' It would evolve in a trade, but {held}, so it joined your box as it is.', { held }) }
  }
  const refused = await showInstead($, mon)
  const also = refused ? ' ' + refused : ''
  // Busy now, it evolves once free, as its record owes it
  if (S.attack || S.food) return { text: arrived + t(' It evolves in the trade as soon as it is free.') + also }
  const evolving = await evolveCommand($, evolves.into, { traded: true })
  return { text: arrived + ' ' + evolving.text + also }
}

// The evolution a mon coming in a trade takes: one with an item to hold only with the item in the
// bag, or none needed in Cozy mode
const tradeEvolutionOf = (mon, bag) => evolutionsOf(mon).find((e) => e.trade && (!e.item || S.cozy || bag[e.item] > 0)) ?? null
// The mon it evolves into, unless its evolved kind is owned already
const owedEvolution = (evolves) => (evolves && !ownsKind(evolves.into) ? evolves.into : null)
