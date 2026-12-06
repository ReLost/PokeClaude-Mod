// Thanks and cheers: /pokemon thanks gives the code that thanks the friend whose Mystery box
// you opened today, /pokemon cheer <friend> one that cheers a friend on, once a day each, and
// /pokemon redeem opens one sent to you: your mon warms to you twice as fast a few turns, with
// a heart, and the bond with its sender grows. The codes are kudos.js's.

import { TICK_MS } from '../constants.js'
import { friendsOf } from '../friends.js'
import { SOOTHE_TURNS } from '../items.js'
import { KUDOS, kudosCode, readKudos } from '../kudos.js'
import { CODE_DAYS, dayNumber, openedCodesOf, readCode } from '../mystery.js'
import { nameOf } from '../records.js'
import { S } from '../state.js'
import { changeTurns } from './bag.js'
import { addBond, friendNumbered } from './bonds.js'
import { trainerIdOf } from './gifting.js'
import { t } from '../i18n.js'
import { DEBUG_KEY, FRIENDS_KEY, KUDOS_OPENED_KEY, REDEEMED_KEY, SOOTHE_KEY } from '../storekeys.js'

// The turns a thanks or cheer doubles friendship for, as a Soothe Bell does, added to any left
export const KUDOS_TURNS = 10
// How long the mon's bubble holds a heart for one
const HEART_TICKS = 20000 / TICK_MS

// Whether words typed to /pokemon redeem start as a thanks or a cheer
export const isKudos = (typed) => Object.values(KUDOS).some((k) => String(typed).trim().toUpperCase().startsWith(k.prefix))

const redeemLine = (code) => '/pokemon redeem ' + code

// The line thanking the friend whose box you opened today, or null with none opened
export async function thanksLine($) {
  const today = dayNumber(S.nowMs)
  const opened = openedCodesOf(await $.store.get(REDEEMED_KEY), today).findLast((r) => r.on === today)
  const box = opened ? readCode(opened.code) : null
  return box ? redeemLine(kudosCode('thanks', await trainerIdOf($), box.trainer, today)) : null
}

// The line cheering friend on, or null for none, or one whose code is from before codes
// carried trainer numbers
export async function cheerLine($, friend) {
  return friend?.trainer ? redeemLine(kudosCode('cheer', await trainerIdOf($), friend.trainer, dayNumber(S.nowMs))) : null
}

// /pokemon thanks
export async function thanksCommand($) {
  const line = await thanksLine($)
  if (!line) return { text: t("Open a friend's Mystery box first, and a thank-you goes back for it.") }
  return { text: t('💌 Send your friend this line to thank them for the box: {line} Opening it warms their mon to them for {turns} turns.', { line, turns: KUDOS_TURNS }) }
}

// /pokemon cheer <friend>
export async function cheerCommand($, typed) {
  const friends = friendsOf(await $.store.get(FRIENDS_KEY))
  if (!typed) return { text: t('Cheer whom? /pokemon cheer <friend>, a friend from /pokemon friend.') }
  const i = friends.findIndex((f) => f.name.toLowerCase() === typed.toLowerCase())
  if (i === -1) return { text: t('No friend named "{name}". /pokemon friend lists them.', { name: typed }) }
  const line = await cheerLine($, friends[i])
  if (!line) return { text: t("{name}'s code is from before cheers. Ask them for a new one: /pokemon friend gives it.", { name: friends[i].name }) }
  return { text: t('📣 Send {name} this line to cheer them on: {line} One a day, and opening it warms their mon to them for {turns} turns.', { name: friends[i].name, line, turns: KUDOS_TURNS }) }
}

// A thanks or cheer opened: one for another trainer, unless debug is on, one past its days, or
// one opened before, is turned down
let opening = false
export async function openKudos($, typed) {
  if (opening) return { text: t('Opening it already.') }
  opening = true
  try {
    return await openOne($, typed)
  } finally {
    opening = false
  }
}
async function openOne($, typed) {
  const found = readKudos(typed)
  const today = dayNumber(S.nowMs)
  if (!found || found.day > today + 1) return { text: t("That code doesn't look right. Check it against the one your friend sent.") }
  const mine = await trainerIdOf($)
  const debug = (await $.store.get(DEBUG_KEY)) === true
  if (found.to !== mine && !debug) return { text: t("That one's for another trainer.") }
  if (found.from === mine && !debug) return { text: t("That's your own. Send it to a friend.") }
  if (today - found.day > CODE_DAYS) return { text: t('That one ran out: it opens within {days} days of being sent.', { days: CODE_DAYS }) }
  const opened = openedCodesOf(await $.store.get(KUDOS_OPENED_KEY), today)
  if (opened.some((r) => r.code === found.code)) return { text: t('You opened that one already.') }
  await $.store.set(KUDOS_OPENED_KEY, [...opened, { code: found.code, on: today }])
  // Added up to a Soothe Bell's turns, never cutting more left from bells
  const turns = await changeTurns($, SOOTHE_KEY, (left) => Math.max(left, Math.min(SOOTHE_TURNS, left + KUDOS_TURNS)))
  S.sootheTurns = turns
  S.comfortUntil = S.tick + HEART_TICKS
  S.hopStart = S.tick
  await addBond($, found.from, found.kind)
  const who = (await friendNumbered($, found.from))?.name ?? t('A friend')
  const said = t(found.kind === 'thanks' ? '💌 {who} thanks you for the Mystery box!' : '📣 {who} cheers you on!', { who })
  return { text: said + t(' {name} warms to you twice as fast for {turns} turns.', { name: nameOf(S.mon), turns: KUDOS_TURNS }) }
}
