// Mystery boxes between trainers: /pokemon gift makes today's code to send a friend, and
// /pokemon redeem opens a friend's code as a Mystery box, one a day.

import { CODE_DAYS, dayNumber, isTrainerId, makeCode, newTrainerId, openedCodesOf, readCode, withNote } from '../mystery.js'
import { MYSTERY } from '../present.js'
import { S } from '../state.js'
import { addBond } from './bonds.js'
import { openHint, wrap } from './presents.js'
import { t } from '../i18n.js'

const redeemHint = (code) => t('They open it with /pokemon redeem {code} within {days} days.', { code, days: CODE_DAYS })

// A note sent with a box: its words, no control characters, NOTE_MAX characters at most
const NOTE_MAX = 80
export const noteOf = (words) => [...String(words).replace(/\p{C}/gu, '')].slice(0, NOTE_MAX).join('').trim()

// The words of a note, NOTE_WORDS characters at most, the Friends tab counting them
export const NOTE_WORDS = 40
const noteWords = (words) => [...noteOf(words)].slice(0, NOTE_WORDS).join('').trim()

// The name a note goes under
async function noteName($) {
  const saved = await $.store.get('trainer')
  return typeof saved === 'string' && saved ? saved : 'A friend'
}

// The line a friend pastes to open the box, a note given hidden in its code
const redeemLine = (code, note) => '/pokemon redeem ' + withNote(code, note)
const HIDDEN = ' Your note is hidden in the code, read as the box opens.'

// This trainer's number, made the first time it's needed, which tells their Mystery box and
// trade codes apart from everyone else's
export async function trainerIdOf($) {
  if (isTrainerId(S.trainerId)) return S.trainerId
  // Asked again while the first ask awaits, it waits for that one, not making a second number
  S.trainerIdAsked ??= readTrainerId($)
  try {
    S.trainerId = await S.trainerIdAsked
  } finally {
    S.trainerIdAsked = null
  }
  return S.trainerId
}
async function readTrainerId($) {
  const saved = await $.store.get('trainerId')
  if (isTrainerId(saved)) return saved
  const trainer = newTrainerId(Math.random)
  await $.store.set('trainerId', trainer)
  // Another session making one at the same moment may have written last: its number is the save's
  const kept = await $.store.get('trainerId')
  return isTrainerId(kept) ? kept : trainer
}

// Today's code, made once a day and the same all day, under this trainer's number
// Today's line to send a friend, its note with it, or null with no box made today
export async function giftLine($) {
  const made = await $.store.get('giftCode')
  return made?.day === dayNumber(S.nowMs) && readCode(made.code) ? redeemLine(made.code, made.note) : null
}

// Today's code alone, its note hidden in it, or null with no box made today
export async function giftCodeToSend($) {
  const made = await $.store.get('giftCode')
  return made?.day === dayNumber(S.nowMs) && readCode(made.code) ? withNote(made.code, made.note) : null
}

// /pokemon gift [note]: words given go in today's box as a note, with your name before them,
// hidden in the code to send
export async function giftCommand($, words = '') {
  const today = dayNumber(S.nowMs)
  const made = await $.store.get('giftCode')
  const said = noteWords(words)
  const note = said ? noteOf((await noteName($)) + ': ' + said) : ''
  if (made?.day === today && readCode(made.code)) {
    if (note) await $.store.set('giftCode', { ...made, note })
    const kept = note || made.note
    const full = withNote(made.code, kept)
    return { text: t("Today's Mystery box for a friend is {code}. ", { code: full }) + redeemHint(full) + (kept ? t(HIDDEN) : '') + t(' A new one comes tomorrow.') }
  }
  const trainer = await trainerIdOf($)
  const code = makeCode(trainer, today, Math.floor(Math.random() * 0x10000))
  await $.store.set('giftCode', { day: today, code, ...(note ? { note } : {}) })
  const full = withNote(code, note)
  return { text: t('🎁 A Mystery box for a friend: {code}. ', { code: full }) + redeemHint(full) + t(note ? HIDDEN : ' /pokemon gift <words> adds a note to it.') + t(' One code a day.') }
}

// A friend's code wraps a Mystery box to open: one that's no code or this trainer's own,
// one past its days, one opened before, or a second one in a day, is turned down
let redeeming = false
export async function redeemCommand($, typed) {
  if (redeeming) return { text: t('Opening it already.') }
  redeeming = true
  try {
    return await redeem($, typed)
  } finally {
    redeeming = false
  }
}
async function redeem($, typed) {
  if (!typed) return { text: t('Type the code a friend sent you, like /pokemon redeem ABCD-EFGH-JKMN-PQRS.') }
  const found = readCode(typed)
  const today = dayNumber(S.nowMs)
  if (!found || found.day > today + 1) return { text: t("That code doesn't look right. Check it against the one your friend sent.") }
  // With debug on, your own code opens too, to try a box and its note alone
  if (found.trainer === (await $.store.get('trainerId')) && (await $.store.get('debug')) !== true) return { text: t("That's your own code. Send it to a friend, and they open the box.") }
  if (today - found.day > CODE_DAYS) return { text: t('That code ran out: a code opens within {days} days of being made.', { days: CODE_DAYS }) }
  const opened = openedCodesOf(await $.store.get('redeemed'), today)
  if (opened.some((r) => r.code === found.code)) return { text: t('You opened that box already.') }
  if (opened.some((r) => r.on === today)) return { text: t('You opened a box from a friend today. One a day, so come back tomorrow.') }
  await $.store.set('redeemed', [...opened, { code: found.code, on: today }])
  await addBond($, found.trainer, 'gift')
  // Kept for good, for the Trainer Card, as the codes opened are forgotten after their days
  await $.store.set('giftOpened', true)
  const lost = found.noteLost ? t(" The note after its code didn't read, so it's left out.") : ''
  return { text: '🎁 ' + (await wrap($, MYSTERY, noteOf(found.note ?? ''))) + t(openHint()) + lost }
}
