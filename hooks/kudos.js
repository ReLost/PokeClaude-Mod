// Thanks and cheers between friends: a code from one trainer to another, on a day, that the
// one it's for opens once for a warm few turns. A thanks goes back for a Mystery box opened,
// a cheer to any friend whose code carries their trainer number. The commands are
// play/kudos.js's.

import { checkOf, fromLetters, toLetters } from './mystery.js'

// Each kind's start, and the byte its check counts it by, so one can't pass for the other
export const KUDOS = {
  thanks: { prefix: 'THANKS-', byte: 1 },
  cheer: { prefix: 'CHEER-', byte: 2 },
}

// The sender's 4 bytes, the one it's for's 4, and the day's 2
const payloadOf = (from, to, day) => [from >>> 24, (from >>> 16) & 255, (from >>> 8) & 255, from & 255, to >>> 24, (to >>> 16) & 255, (to >>> 8) & 255, to & 255, (day >>> 8) & 255, day & 255]
const numberAt = (bytes, at) => ((bytes[at] << 24) | (bytes[at + 1] << 16) | (bytes[at + 2] << 8) | bytes[at + 3]) >>> 0

// A kind's code from one trainer to another on a day: the payload and its check's 2, its kind
// counted in, in base 32 letters in fours after the kind's start
export function kudosCode(kind, from, to, day) {
  const payload = payloadOf(from, to, day)
  const check = checkOf([KUDOS[kind].byte, ...payload])
  return KUDOS[kind].prefix + toLetters([...payload, check >>> 8, check & 255]).match(/.{1,4}/g).join('-')
}

// A code as typed, any case, read back as { kind, from, to, day, code }, the code in its own
// form, or null when it isn't one
export function readKudos(typed) {
  const text = String(typed).trim().toUpperCase()
  const kind = Object.keys(KUDOS).find((k) => text.startsWith(KUDOS[k].prefix))
  if (!kind) return null
  const read = fromLetters(text.slice(KUDOS[kind].prefix.length))
  if (!read || read.bytes.length < 12) return null
  const payload = read.bytes.slice(0, 10)
  if (checkOf([KUDOS[kind].byte, ...payload]) !== ((read.bytes[10] << 8) | read.bytes[11])) return null
  const from = numberAt(payload, 0)
  const to = numberAt(payload, 4)
  const day = (payload[8] << 8) | payload[9]
  return { kind, from, to, day, code: kudosCode(kind, from, to, day) }
}
