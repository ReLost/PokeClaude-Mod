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

// Text as its UTF-8 bytes, and back, the module having no TextEncoder
export function utf8Bytes(text) {
  const bytes = []
  for (const ch of text) {
    const c = ch.codePointAt(0)
    if (c < 0x80) bytes.push(c)
    else if (c < 0x800) bytes.push(0xc0 | (c >> 6), 0x80 | (c & 63))
    else if (c < 0x10000) bytes.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63))
    else bytes.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63))
  }
  return bytes
}
export function utf8Text(bytes) {
  let text = ''
  for (let i = 0; i < bytes.length; ) {
    const b = bytes[i]
    const size = b < 0x80 ? 1 : b < 0xe0 ? 2 : b < 0xf0 ? 3 : 4
    let c = size === 1 ? b : b & (0xff >> (size + 1))
    for (let k = 1; k < size; k++) c = (c << 6) | ((bytes[i + k] ?? 0) & 63)
    text += c <= 0x10ffff ? String.fromCodePoint(c) : '\ufffd'
    i += size
  }
  return text
}

export function makeCode(trainer, day, nonce) {
  const payload = payloadOf(trainer, day, nonce)
  const check = checkOf(payload)
  return toLetters([...payload, check >>> 8, check & 255]).match(/.{4}/g).join('-')
}

// A note hidden in a code: its UTF-8 bytes and their check's 2, as base 32 letters in fours
// after the code's own 16, so it's read only as the box opens
export function withNote(code, note) {
  if (typeof note !== 'string' || !note) return code
  const bytes = utf8Bytes(note)
  const check = checkOf(bytes)
  return code + '-' + toLetters([...bytes, check >>> 8, check & 255]).match(/.{1,4}/g).join('-')
}

// The note in the letters after a code's 16, or null when they aren't one
function noteIn(letters) {
  const { bytes } = fromLetters(letters)
  const note = bytes.slice(0, -2)
  if (note.length === 0 || checkOf(note) !== ((bytes.at(-2) << 8) | bytes.at(-1))) return null
  return utf8Text(note)
}

// The code as typed, any case, dashes and spaces anywhere, read back as { code, trainer,
// day }, the code in its own form, with { note } when one is hidden in it, or { noteLost }
// when letters after it don't read as one, or null when it isn't one
export function readCode(typed) {
  const read = fromLetters(typed)
  if (!read || read.letters.length < 16) return null
  const { bytes } = read
  const letters = read.letters.slice(0, 16)
  const payload = bytes.slice(0, 8)
  if (checkOf(payload) !== ((bytes[8] << 8) | bytes[9])) return null
  const note = read.letters.length > 16 ? noteIn(read.letters.slice(16)) : ''
  const trainer = ((payload[0] << 24) | (payload[1] << 16) | (payload[2] << 8) | payload[3]) >>> 0
  const day = (payload[4] << 8) | payload[5]
  return { code: letters.match(/.{4}/g).join('-'), trainer, day, ...(note ? { note } : note === null ? { noteLost: true } : {}) }
}

// The codes opened, as the store keeps them, { code, on } each, less those too old to
// open again
export const openedCodesOf = (saved, today) =>
  Array.isArray(saved) ? saved.filter((r) => r && typeof r.code === 'string' && Number.isInteger(r.on) && today - r.on <= CODE_DAYS + 1) : []
