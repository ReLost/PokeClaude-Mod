// The Mystery box codes one trainer sends another: who made it and on which day, as 16
// letters and digits in four groups. With no server to ask, a code holds all there is to
// know of it, and its check catches a typo, not a code made up; the one a day it opens
// keeps that worth no more than a friend's.

// Crockford's base 32: no I, L, O, or U, so none is mistaken for another
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
const READ_AS = { O: '0', I: '1', L: '1' }

// How many days a code can be opened after the day it was made
export const CODE_DAYS = 7

// The local calendar day of ms, counted in whole days
export const dayNumber = (ms) => {
  const d = new Date(ms)
  return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000)
}

// A trainer's own number, which tells their codes apart from everyone else's
export const isTrainerId = (id) => Number.isInteger(id) && id > 0 && id <= 0xffffffff
export const newTrainerId = (random) => 1 + Math.floor(random() * 0xfffffffe)

// FNV-1a over the bytes, cut to 16 bits
export function checkOf(bytes) {
  let h = 0x811c9dc5
  for (const b of bytes) h = Math.imul(h ^ b, 0x01000193) >>> 0
  return (h ^ (h >>> 16)) & 0xffff
}

// The trainer's 4 bytes, the day's 2, and a 2 byte nonce, then their check's 2
const payloadOf = (trainer, day, nonce) => [trainer >>> 24, (trainer >>> 16) & 255, (trainer >>> 8) & 255, trainer & 255, (day >>> 8) & 255, day & 255, (nonce >>> 8) & 255, nonce & 255]

// Bytes as base 32 letters, the last ones padded with zero bits, and letters typed in any
// case, dashes and spaces anywhere, read back as their letters and bytes, or null when one
// isn't base 32. The trade codes share them (see trade.js).
export function toLetters(bytes) {
  let bits = 0
  let held = 0
  let letters = ''
  for (const b of bytes) {
    held = ((held << 8) | b) & 0xffff
    bits += 8
    while (bits >= 5) {
      bits -= 5
      letters += ALPHABET[(held >>> bits) & 31]
    }
  }
  return bits > 0 ? letters + ALPHABET[(held << (5 - bits)) & 31] : letters
}
export function fromLetters(typed) {
  const letters = [...String(typed).toUpperCase().replace(/[\s-]/g, '')].map((c) => READ_AS[c] ?? c)
  if (letters.some((c) => !ALPHABET.includes(c))) return null
  let bits = 0
  let held = 0
  const bytes = []
  for (const c of letters) {
    held = ((held << 5) | ALPHABET.indexOf(c)) & 0xffff
    bits += 5
    if (bits >= 8) {
      bits -= 8
      bytes.push((held >>> bits) & 255)
    }
  }
  return { letters: letters.join(''), bytes }
}

export function makeCode(trainer, day, nonce) {
  const payload = payloadOf(trainer, day, nonce)
  const check = checkOf(payload)
  return toLetters([...payload, check >>> 8, check & 255]).match(/.{4}/g).join('-')
}

// The code as typed, any case, dashes and spaces anywhere, read back as { code, trainer,
// day }, the code in its own form, or null when it isn't one
export function readCode(typed) {
  const read = fromLetters(typed)
  if (!read || read.letters.length !== 16) return null
  const { bytes } = read
  const letters = [...read.letters]
  const payload = bytes.slice(0, 8)
  if (checkOf(payload) !== ((bytes[8] << 8) | bytes[9])) return null
  const trainer = ((payload[0] << 24) | (payload[1] << 16) | (payload[2] << 8) | payload[3]) >>> 0
  const day = (payload[4] << 8) | payload[5]
  return { code: letters.join('').match(/.{4}/g).join('-'), trainer, day }
}

// The codes opened, as the store keeps them, { code, on } each, less those too old to
// open again
export const openedCodesOf = (saved, today) =>
  Array.isArray(saved) ? saved.filter((r) => r && typeof r.code === 'string' && Number.isInteger(r.on) && today - r.on <= CODE_DAYS + 1) : []
