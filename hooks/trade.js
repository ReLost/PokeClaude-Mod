// Trade codes: a mon sent to another trainer as text, like PKMN-ABCD-EFGH-…, to paste in any
// chat. A code holds the mon's species, XP, shiny colors, nickname, the moves TMs taught it,
// and the trainer who sent it, their number and name, with a check that catches a typo. With
// no server it can't tell a code made up from a real one, as a Mystery box code can't (see
// mystery.js, whose letters it shares).

import { DEX, dexNumber } from './dex.js'
import { checkOf, fromLetters, toLetters } from './mystery.js'

const VERSION = 1
const PREFIX = 'PKMN'

// Every move a TM teaches, from the tools and the gyms, in an order kept for good: a new
// one goes at the end, so the codes made before still read the same
const TRADE_MOVES = [
  'Psychic', 'Supersonic', 'Cut', 'Swift', 'Thunderbolt', 'Double Team', 'Fly', 'Focus Energy', 'Sing', 'Transform', 'Tri Attack',
  'Bide', 'Bubble Beam', 'Mega Drain', 'Toxic', 'Psywave', 'Fire Blast', 'Fissure',
]
const MOVE_BYTES = 3
const MAX_XP = 0xffffff
// The longest nickname and trainer name a code carries, in bytes of UTF-8
const MAX_NAME_BYTES = 24

// A name as UTF-8, as many whole characters as fit in MAX_NAME_BYTES
function utf8(text) {
  const bytes = []
  for (const char of String(text ?? '')) {
    const encoded = new TextEncoder().encode(char)
    if (bytes.length + encoded.length > MAX_NAME_BYTES) break
    bytes.push(...encoded)
  }
  return bytes
}
// A name read back, a character a code made before 0.64.1 cut in two left out
const fromUtf8 = (bytes) => new TextDecoder('utf-8').decode(new Uint8Array(bytes)).replaceAll('\uFFFD', '')

// A mon as a trade code: { trainer, ot, nonce, mon, xp, shiny, nickname, learned }, trainer
// the sender's number, ot their name, nonce telling two codes of one mon apart
export function tradeCode({ trainer, ot, nonce, mon, xp, shiny = false, nickname = null, learned = [] }) {
  const moves = learned.reduce((mask, move) => (TRADE_MOVES.includes(move) ? mask | (1 << TRADE_MOVES.indexOf(move)) : mask), 0)
  const xpKept = Math.max(0, Math.min(MAX_XP, Math.round(xp)))
  const [otBytes, nickBytes] = [utf8(ot), utf8(nickname)]
  const payload = [
    VERSION,
    trainer >>> 24, (trainer >>> 16) & 255, (trainer >>> 8) & 255, trainer & 255,
    (nonce >>> 8) & 255, nonce & 255,
    dexNumber(mon),
    shiny ? 1 : 0,
    xpKept >>> 16, (xpKept >>> 8) & 255, xpKept & 255,
    moves >>> 16, (moves >>> 8) & 255, moves & 255,
    otBytes.length, ...otBytes,
    nickBytes.length, ...nickBytes,
  ]
  const check = checkOf(payload)
  return [PREFIX, ...toLetters([...payload, check >>> 8, check & 255]).match(/.{1,4}/g)].join('-')
}

// A trade code as typed, read back as { code, trainer, ot, mon, xp, shiny, nickname, learned },
// or null when it isn't one: no PKMN at its start, letters not base 32, a check that fails,
// a version or a mon not known
export function readTrade(typed) {
  const read = fromLetters(typed)
  if (!read || !read.letters.startsWith(PREFIX)) return null
  const { bytes } = fromLetters(read.letters.slice(PREFIX.length))
  if (bytes.length < 19) return null
  const at = (i) => bytes[i] ?? 0
  const otLength = at(15)
  const nickAt = 16 + otLength
  const end = nickAt + 1 + at(nickAt)
  if (end + 2 !== bytes.length || otLength > MAX_NAME_BYTES || at(nickAt) > MAX_NAME_BYTES) return null
  const payload = bytes.slice(0, end)
  if (checkOf(payload) !== ((at(end) << 8) | at(end + 1)) || at(0) !== VERSION) return null
  const mon = DEX[at(7) - 1]
  if (!mon) return null
  const moves = (at(12) << 16) | (at(13) << 8) | at(14)
  const nickname = fromUtf8(bytes.slice(nickAt + 1, end))
  return {
    code: [PREFIX, ...toLetters(bytes).match(/.{1,4}/g)].join('-'),
    trainer: ((at(1) << 24) | (at(2) << 16) | (at(3) << 8) | at(4)) >>> 0,
    ot: fromUtf8(bytes.slice(16, nickAt)),
    mon,
    xp: (at(9) << 16) | (at(10) << 8) | at(11),
    shiny: (at(8) & 1) === 1,
    nickname: nickname || null,
    learned: TRADE_MOVES.filter((_, i) => moves & (1 << i)),
  }
}
