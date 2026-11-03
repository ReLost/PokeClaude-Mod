// Mystery boxes between trainers: /pokemon gift makes today's code to send a friend, and
// /pokemon redeem opens a friend's code as a Mystery box, one a day.

import { CODE_DAYS, dayNumber, isTrainerId, makeCode, newTrainerId, openedCodesOf, readCode } from '../mystery.js'
import { MYSTERY } from '../present.js'
import { S } from '../state.js'
import { OPEN_HINT, wrap } from './presents.js'

const redeemHint = (code) => 'They open it with /pokemon redeem ' + code + ' within ' + CODE_DAYS + ' days.'

// This trainer's number, made the first time it's needed, which tells their Mystery box and
// trade codes apart from everyone else's
export async function trainerIdOf($) {
  const saved = await $.store.get('trainerId')
  if (isTrainerId(saved)) return saved
  const trainer = newTrainerId(Math.random)
  await $.store.set('trainerId', trainer)
  return trainer
}

// Today's code, made once a day and the same all day, under this trainer's number
export async function giftCommand($) {
  const today = dayNumber(S.nowMs)
  const made = await $.store.get('giftCode')
  if (made?.day === today && readCode(made.code)) return { text: "Today's Mystery box for a friend is " + made.code + '. ' + redeemHint(made.code) + ' A new one comes tomorrow.' }
  const trainer = await trainerIdOf($)
  const code = makeCode(trainer, today, Math.floor(Math.random() * 0x10000))
  await $.store.set('giftCode', { day: today, code })
  return { text: '🎁 A Mystery box for a friend: ' + code + '. ' + redeemHint(code) + ' One code a day.' }
}

// A friend's code wraps a Mystery box to open: one that's no code or this trainer's own,
// one past its days, one opened before, or a second one in a day, is turned down
export async function redeemCommand($, typed) {
  if (!typed) return { text: 'Type the code a friend sent you, like /pokemon redeem ABCD-EFGH-JKMN-PQRS.' }
  const found = readCode(typed)
  const today = dayNumber(S.nowMs)
  if (!found || found.day > today + 1) return { text: "That code doesn't look right. Check it against the one your friend sent." }
  if (found.trainer === (await $.store.get('trainerId'))) return { text: "That's your own code. Send it to a friend, and they open the box." }
  if (today - found.day > CODE_DAYS) return { text: 'That code ran out: a code opens within ' + CODE_DAYS + ' days of being made.' }
  const opened = openedCodesOf(await $.store.get('redeemed'), today)
  if (opened.some((r) => r.code === found.code)) return { text: 'You opened that box already.' }
  if (opened.some((r) => r.on === today)) return { text: 'You opened a box from a friend today. One a day, so come back tomorrow.' }
  await $.store.set('redeemed', [...opened, { code: found.code, on: today }])
  // Kept for good, for the Trainer Card, as the codes opened are forgotten after their days
  await $.store.set('giftOpened', true)
  return { text: '🎁 ' + (await wrap($, MYSTERY)) + OPEN_HINT }
}
