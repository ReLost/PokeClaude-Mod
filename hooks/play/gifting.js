// Mystery boxes between trainers: /pokemon gift makes today's code to send a friend, and
// /pokemon redeem opens a friend's code as a Mystery box, one a day.

import { CODE_DAYS, dayNumber, isTrainerId, makeCode, newTrainerId, openedCodesOf, readCode, withNote } from '../mystery.js'
import { MYSTERY } from '../present.js'
import { S } from '../state.js'
import { isOpen, opensAt } from '../trainerlevel.js'
import { bySurface } from '../surface.js'
import { readTrade } from '../trade.js'
import { isFriendCode } from '../friends.js'
import { addBond } from './bonds.js'
import { oakTells } from './guide.js'
import { openHint, wrap } from './presents.js'
import { claimedAsRead } from './saving.js'
import { markId } from './sessions.js'
import { logOnce } from './errors.js'
import { t } from '../i18n.js'
import { DEBUG_KEY, GIFT_CODE_KEY, GIFT_OPENED_KEY, HELD_BOXES_KEY, HELD_CLAIM_KEY, REDEEMED_KEY, TRAINER_ID_KEY, TRAINER_KEY } from '../storekeys.js'

const redeemHint = (code) => t('They open it with /pokemon redeem {code} within {days} days.', { code, days: CODE_DAYS })

// A note sent with a box: its words, no control characters, NOTE_MAX characters at most
const NOTE_MAX = 80
export const noteOf = (words) => [...String(words).replace(/\p{C}/gu, '')].slice(0, NOTE_MAX).join('').trim()

// The words of a note, NOTE_WORDS characters at most, the Friends tab counting them
export const NOTE_WORDS = 40
const noteWords = (words) => [...noteOf(words)].slice(0, NOTE_WORDS).join('').trim()

// The name a note goes under
async function noteName($) {
  const saved = await $.store.get(TRAINER_KEY)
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
  const saved = await $.store.get(TRAINER_ID_KEY)
  if (isTrainerId(saved)) return saved
  const trainer = newTrainerId(Math.random)
  await $.store.set(TRAINER_ID_KEY, trainer)
  // Another session making one at the same moment may have written last: its number is the save's
  const kept = await $.store.get(TRAINER_ID_KEY)
  return isTrainerId(kept) ? kept : trainer
}

// Today's code, made once a day and the same all day, under this trainer's number
// Today's line to send a friend, its note with it, or null with no box made today
export async function giftLine($) {
  const made = await $.store.get(GIFT_CODE_KEY)
  return made?.day === dayNumber(S.nowMs) && readCode(made.code) ? redeemLine(made.code, made.note) : null
}

// Today's code alone, its note hidden in it, or null with no box made today
export async function giftCodeToSend($) {
  const made = await $.store.get(GIFT_CODE_KEY)
  return made?.day === dayNumber(S.nowMs) && readCode(made.code) ? withNote(made.code, made.note) : null
}

// /pokemon gift [note]: words given go in today's box as a note, with your name before them,
// hidden in the code to send
export async function giftCommand($, words = '') {
  const today = dayNumber(S.nowMs)
  const made = await $.store.get(GIFT_CODE_KEY)
  const said = noteWords(words)
  const note = said ? noteOf((await noteName($)) + ': ' + said) : ''
  if (made?.day === today && readCode(made.code)) {
    if (note) await $.store.set(GIFT_CODE_KEY, { ...made, note })
    const kept = note || made.note
    const full = withNote(made.code, kept)
    return { text: t("Today's Mystery box for a friend is {code}. ", { code: full }) + redeemHint(full) + (kept ? t(HIDDEN) : '') + t(' A new one comes tomorrow.') }
  }
  const trainer = await trainerIdOf($)
  const code = makeCode(trainer, today, Math.floor(Math.random() * 0x10000))
  await $.store.set(GIFT_CODE_KEY, { day: today, code, ...(note ? { note } : {}) })
  const full = withNote(code, note)
  return { text: t('🎁 A Mystery box for a friend: {code}. ', { code: full }) + redeemHint(full) + t(note ? HIDDEN : bySurface(' The note field under it adds a note.', ' /pokemon gift <words> adds a note to it.')) + t(' One code a day.') }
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
  if (isFriendCode(typed)) return { text: t("That's a friend code: /pokemon friend <code> adds them as a friend.") }
  if (readTrade(typed)) return { text: t(bySurface("That's a trade code: paste it in the Box's Trades section to bring the mon in.", "That's a trade code: /pokemon trade import <code> brings the mon in.")) }
  const found = readCode(typed)
  const today = dayNumber(S.nowMs)
  if (!found || found.day > today + 1) return { text: t("That code doesn't look right. Check it against the one your friend sent.") }
  // With debug on, your own code opens too, to try a box and its note alone
  if (found.trainer === (await $.store.get(TRAINER_ID_KEY)) && (await $.store.get(DEBUG_KEY)) !== true) return { text: t("That's your own code. Send it to a friend, and they open the box.") }
  if (today - found.day > CODE_DAYS) return { text: t('That code ran out: a code opens within {days} days of being made.', { days: CODE_DAYS }) }
  const opened = openedCodesOf(await $.store.get(REDEEMED_KEY), today)
  if (opened.some((r) => r.code === found.code)) return { text: t('You opened that box already.') }
  if (opened.some((r) => r.on === today)) return { text: t('You opened a box from a friend today. One a day, so come back tomorrow.') }
  await $.store.set(REDEEMED_KEY, [...opened, { code: found.code, on: today }])
  await addBond($, found.trainer, 'gift')
  // Kept for good, for the Trainer Card, as the codes opened are forgotten after their days
  await $.store.set(GIFT_OPENED_KEY, true)
  const lost = found.noteLost ? t(" The note after its code didn't read, so it's left out.") : ''
  const note = noteOf(found.note ?? '')
  if (!isOpen('bag')) return { text: '🎁 ' + (await holdBox($, note)) + lost }
  return { text: '🎁 ' + (await wrap($, MYSTERY, note)) + t(openHint()) + lost }
}

// A box opened before the Bag, which holds what's inside: Mom keeps it, its note with it, till
// the Bag opens and she hands it over
const heldOf = (saved) => (Array.isArray(saved) ? saved.filter((box) => box && typeof box === 'object') : [])
async function holdBox($, note) {
  await $.store.set(HELD_BOXES_KEY, [...heldOf(await $.store.get(HELD_BOXES_KEY)), note ? { note } : {}])
  return t("A Mystery box came for you! Mom takes it in for now and keeps it safe till Trainer Lv. {level}, when your Bag comes to hold what's inside.", { level: opensAt('bag') }) + (note ? t(' A note came with it: you read it as you open the box.') : '')
}
// How many boxes Mom keeps for you now, none once the Bag is open, as she hands them over then
export async function boxesKept($) {
  return isOpen('bag') ? 0 : heldOf(await $.store.get(HELD_BOXES_KEY)).length
}
// Her word on the n boxes she keeps
export const keptWords = (n) => t(n === 1 ? 'Mom keeps a Mystery box from a friend for you.' : 'Mom keeps {n} Mystery boxes from friends for you.', { n })

// The boxes Mom kept, wrapped for you once the Bag is open, outside Cozy mode, which sets presents
// aside, and her word on them. Of two sessions at once, one hands them over: the claim is taken
// with her list as read, the list is then marked as this session's, so a session claiming after
// reads it changed, and the claim is read again, so one that claimed before the mark is seen and
// this session stops. As both can stop so, one that stopped tries once more HAND_OVER_RETRY_MS
// later, finding the list empty if the other handed them over. Each box leaves her list only once
// it's wrapped, so a write failing partway loses none.
const HAND_OVER_RETRY_MS = 5000
export async function handOverHeld($, retry = true) {
  if (S.cozy || !isOpen('bag')) return
  const saved = await $.store.get(HELD_BOXES_KEY)
  const held = heldOf(saved)
  if (held.length === 0) return
  if (!(await tookHeld($, held, saved))) {
    if (retry) $.clock.after(HAND_OVER_RETRY_MS, () => handOverHeld($, false).catch((err) => logOnce($, err)))
    return
  }
  for (const [i, box] of held.entries()) {
    await wrap($, MYSTERY, typeof box.note === 'string' ? box.note : null)
    await $.store.set(HELD_BOXES_KEY, held.slice(i + 1))
  }
  await oakTells($, HELD_NEWS + held.length)
}

// Whether this session has the boxes to hand over: the claim taken with her list as read, the list
// marked as this session's, and the claim still its own
async function tookHeld($, held, saved) {
  if (!(await claimedAsRead($, HELD_CLAIM_KEY, HELD_BOXES_KEY, saved))) return false
  const me = await markId($)
  await $.store.set(HELD_BOXES_KEY, held.map((box) => ({ ...box, by: me })))
  return (await $.store.get(HELD_CLAIM_KEY))?.by === me
}

// Mom's word on the boxes she kept, like "heldboxes:2"
export const HELD_NEWS = 'heldboxes:'
export function heldNewsOf(news) {
  const n = Number(news.slice(HELD_NEWS.length))
  if (!Number.isInteger(n) || n < 1) return null
  const says =
    n === 1
      ? t("Your Bag has come! Here's the Mystery box a friend sent you. I kept it safe till you had somewhere to put what's inside.")
      : t("Your Bag has come! Here are the {n} Mystery boxes your friends sent you. I kept them safe till you had somewhere to put what's inside.", { n })
  const open = n === 1 ? bySurface(" It's by your mon: press Open.", ' /pokemon open opens it.') : bySurface(" They're by your mon: press Open.", ' /pokemon open opens them.')
  return { cozy: false, from: 'mom', says: says + t(open) }
}
